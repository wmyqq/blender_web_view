import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const object='Mat assign original target', peer='Mat assign independent mesh copy';
const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat03-cross-'));
const work=path.join(dir,'work'), source=path.join(dir,'source.blend'), saved=path.join(dir,'readback.blend');
const journal=path.join(work,'history.json'), library=path.join(dir,'mat03-external.blend');
const bin=process.env.BLENDER_BIN||'blender';
const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
  '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});

let child,done;
try{
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',b=>stderr=(stderr+b).slice(-8192));
  const origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),28000);
    child.stdout.on('data',b=>{
      stdout=(stdout+b).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+stderr));});
  });
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),headers:{...opts.headers,Connection:'close'}});
  async function json(route,opts={},status=200){
    const r=await local(route,opts), body=await r.json();
    assert.equal(r.status,status,JSON.stringify(body).slice(0,420));
    return body;
  }
  const state=()=>json('/api/state?object='+encodeURIComponent(object));
  const initial=await state();
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(op,data,status=200,at=revision){
    const result=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,revision:at,data})},status);
    if(status===200)assert.equal(result.revision,++revision);
    return result;
  }
  async function bytes(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  }
  async function reopen(buf){
    await fs.writeFile(saved,buf);
    const log=native([saved],['inspect',object,peer]);
    const matched=log.split('\n').find(s=>s.startsWith('MAT03_NATIVE '));
    assert.ok(matched,log);
    return JSON.parse(matched.slice('MAT03_NATIVE '.length));
  }
  async function sourceUV(){
    const q=new URLSearchParams({object,map:'UV active original',revision:String(revision),pins:'1'});
    const layout=await json('/api/uv?'+q,{headers:auth});
    assert.equal(layout.revision,revision);
    delete layout.revision;
    return layout;
  }
  const snapshot=async()=>({file:await bytes(),journal:await fs.readFile(journal),
    paths:(await fs.readdir(work)).sort(),revision:(await state()).revision});
  const start=await bytes(), original=await reopen(start);
  const startUV=await sourceUV(), archives=[start];
  const data=(index,ids)=>({mode:'f',index,ids});
  const change=async(index,fromIndex)=>{
    const result=await edit('material_slot_activate',{index,fromIndex});
    assert.deepEqual(result.materialSlotActivate,{index,fromIndex});
    assert.equal(result.mesh.materialSlotInfo.activeIndex,index);
    assert.deepEqual(result.mesh.materialSlotInfo.slots,initial.mesh.materialSlotInfo.slots);
    archives.push(await bytes());
    return result;
  };
  const assign=async(index,ids,count)=>{
    const result=await edit('material_slot_assign',data(index,ids));
    assert.deepEqual(result.materialSlotAssign,{index,selectedFaces:ids.length,changedFaces:count});
    assert.equal(result.mesh.materialSlotInfo.activeIndex,index);
    assert.deepEqual(result.mesh.materialSlotInfo.slots,initial.mesh.materialSlotInfo.slots);
    archives.push(await bytes());
    return result;
  };
  const index2=await change(2,1);
  assert.equal(index2.mesh.materialSlotInfo.slots[2].link,'DATA');
  assert.equal(index2.mesh.materialSlotInfo.slots[2].material,null);
  const checkpoint=await snapshot();
  await edit('material_slot_assign',data(1,[0,2]),409,initial.revision);
  await edit('material_slot_assign',data(1,[0,2]),422);
  assert.deepEqual(await snapshot(),checkpoint);
  await assign(2,[0,2],2);
  const index3=await change(3,2);
  assert.equal(index3.mesh.materialSlotInfo.slots[3].link,'OBJECT');
  assert.equal(index3.mesh.materialSlotInfo.slots[3].material,null);
  assert.equal(index3.mesh.materialSlotInfo.slots[3].dataMaterialName,'真实底层绿');
  await assign(3,[0,4],1);
  assert.deepEqual(await sourceUV(),startUV);

  const expected=structuredClone(original);
  expected[object].activeIndex=3;
  expected[object].activeMaterial=null;
  expected[object].raw=[3,1,2,4,3,32767];
  expected[object].attributes.material_index.values=expected[object].raw;
  assert.deepEqual(await reopen(archives.at(-1)),expected);
  for(const old of archives.slice(0,-1).reverse()){
    await edit('undo',{});
    assert.deepEqual(await bytes(),old);
  }
  for(const next of archives.slice(1)){
    await edit('redo',{});
    assert.deepEqual(await bytes(),next);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
  console.log(JSON.stringify({result:'MAT03_CROSS_PASS',activeSlots:[1,2,3],selectedAssignments:[2,1],
    rejectedPreviousSlot:['stale-revision','latest-revision-wrong-index'],raw:expected[object].raw,byteExactUndoRedo:4}));
}finally{
  if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
  if(done)await done;
  await fs.rm(dir,{recursive:true,force:true});
}

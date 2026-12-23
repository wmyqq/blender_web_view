import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const target='Mat create target with existing slots', first='Mat create first binding on raw zero faces';
const peer='Mat create neighboring independent mesh copy';
const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat06-cross-'));
const work=path.join(dir,'work'), source=path.join(dir,'source.blend'), saved=path.join(dir,'readback.blend');
const journal=path.join(work,'history.json'), library=path.join(dir,'mat06-external.blend');
const bin=process.env.BLENDER_BIN||'blender';
const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
  '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});

function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  assert.equal(faceColor.length,mesh.faces.length);
  return faceColor.map(k=>palette[k]);
}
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
  const local=(route,opts={})=>fetch(origin+route,
    {...opts,signal:AbortSignal.timeout(30000),headers:{...opts.headers,Connection:'close'}});
  async function json(route,opts={},status=200){
    const r=await local(route,opts), body=await r.json();
    assert.equal(r.status,status,JSON.stringify(body).slice(0,420));
    return body;
  }
  const state=object=>json('/api/state?object='+encodeURIComponent(object));
  const initial=await state(target);
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,op,data,status=200,at=revision){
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
    const log=native([saved],['inspect',target,first,peer]);
    const row=log.split('\n').find(s=>s.startsWith('MAT06_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT06_NATIVE '.length));
  }
  async function uv(object){
    const q=new URLSearchParams({object,map:'Original active UV',revision:String(revision),pins:'1'});
    const layout=await json('/api/uv?'+q,{headers:auth});
    assert.equal(layout.revision,revision);
    delete layout.revision;
    return layout;
  }
  const snapshot=async()=>({file:await bytes(),journal:await fs.readFile(journal),
    paths:(await fs.readdir(work)).sort(),revision:(await state(target)).revision});
  const start=await bytes(), original=await reopen(start), originalUV=await uv(target);
  const initialColors=faceColors(initial.mesh);
  assert.deepEqual(initialColors,[[.5,.125,.25],[.125,.625,.25],[.25,.5,.625],[.125,.625,.25]]);
  const emptyDefault=Array(4).fill(Array(3).fill(Math.fround(.8)));
  assert.deepEqual(faceColors((await state(first)).mesh),emptyDefault);
  const rgb=[.125,.75,.1875], rgbFirst=[1,.03125,.5];
  const name='MAT06 existing appended visible only after assign', nameFirst='MAT06 first binding carries original index zero';
  const change=await edit(target,'material_slot_create',{name,color:rgb});
  assert.deepEqual(change.materialSlotCreate,{name,index:3,diffuseColor:[...rgb,1]});
  assert.deepEqual(faceColors(change.mesh),initialColors,'Appending in the nonempty case does not color any face yet');
  const addedBytes=await bytes(), checkpoint=await snapshot();
  const added=await reopen(addedBytes);
  assert.deepEqual(added.objects[target].raw,original.objects[target].raw);
  assert.deepEqual(added.objects[target].attributes,original.objects[target].attributes);
  assert.deepEqual(added.objects[peer],original.objects[peer]);

  const assign=(index,ids)=>({index,ids,mode:'f'});
  await edit(target,'material_slot_assign',assign(1,[1,3]),409,initial.revision);
  await edit(target,'material_slot_assign',assign(1,[1,3]),422);
  assert.deepEqual(await snapshot(),checkpoint);
  const assigned=await edit(target,'material_slot_assign',assign(3,[1,3]));
  assert.deepEqual(assigned.materialSlotAssign,{index:3,selectedFaces:2,changedFaces:2});
  assert.deepEqual(faceColors(assigned.mesh),[initialColors[0],rgb,initialColors[2],rgb]);
  const assignedBytes=await bytes();
  const firstSlot=await edit(first,'material_slot_create',{name:nameFirst,color:rgbFirst});
  assert.deepEqual(firstSlot.materialSlotCreate,{name:nameFirst,index:0,diffuseColor:[...rgbFirst,1]});
  assert.deepEqual(faceColors(firstSlot.mesh),Array(4).fill(rgbFirst),'first native slot inherits old raw index 0');
  assert.deepEqual(await uv(target),originalUV);
  const firstBytes=await bytes();
  const final=await reopen(firstBytes);
  const expected=structuredClone(added.objects[target]);
  expected.raw=[0,3,2,3];
  expected.attributes.material_index.values=expected.raw;
  assert.deepEqual(final.objects[target],expected);
  const firstBefore=structuredClone(original.objects[first]);
  firstBefore.activeMat=final.objects[first].activeMat;
  firstBefore.slots.push([0,'DATA',firstBefore.activeMat]);
  firstBefore.data.push(firstBefore.activeMat);
  assert.deepEqual(final.objects[first],firstBefore);
  assert.equal(final.objects[first].attributes.material_index,undefined);
  assert.deepEqual(final.objects[peer],original.objects[peer]);
  const archives=[start,addedBytes,assignedBytes,firstBytes];
  for(const old of archives.slice(0,-1).reverse()){
    await edit(target,'undo',{});
    assert.deepEqual(await bytes(),old);
  }
  for(const next of archives.slice(1)){
    await edit(target,'redo',{});
    assert.deepEqual(await bytes(),next);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
  console.log(JSON.stringify({result:'MAT06_CROSS_PASS',existingAppendColoredFaces:0,
    explicitAssignmentColoredFaces:2,firstBindingInheritedFaces:4,
    firstFaceRawUnchanged:final.objects[first].raw,byteExactUndoRedo:3}));
}finally{
  if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
  if(done)await done;
  await fs.rm(dir,{recursive:true,force:true});
}

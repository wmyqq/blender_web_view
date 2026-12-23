import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const target='Mat recolor one active DATA target';
const peer='Mat recolor separate neighbor with another material';
const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat07-cross-'));
const work=path.join(dir,'work'), source=path.join(dir,'source.blend'), saved=path.join(dir,'download.blend');
const library=path.join(dir,'mat07-external.blend');
const bin=process.env.BLENDER_BIN||'blender';
const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
const native=(file,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...file,'--python-exit-code','13','--python',
  fixture,'--',...args],{env,encoding:'utf8',timeout:25000});

function colorRows(mesh){
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  return faceColor.map(k=>palette[k]);
}
let child,done,origin,auth,revision;
async function halt(){
  if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
  if(done)await done;
  child=done=null;
}
async function start(){
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',b=>stderr=(stderr+b).slice(-8192));
  origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),28000);
    child.stdout.on('data',b=>{
      stdout=(stdout+b).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+stderr));});
  });
  const initial=await state();
  auth={'x-modeler-token':initial.token};
  revision=initial.revision;
  return initial;
}
async function local(route,opts={}){
  return fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),headers:{...opts.headers,Connection:'close'}});
}
async function json(route,opts={},status=200){
  const r=await local(route,opts),body=await r.json();
  assert.equal(r.status,status,JSON.stringify(body).slice(0,420));
  return body;
}
function state(){return json('/api/state?object='+encodeURIComponent(target));}
async function edit(op,data,status=200){
  const headers={...auth,origin,'content-type':'application/json'};
  const body=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:target,revision,data})},status);
  if(status===200)assert.equal(body.revision,++revision);
  return body;
}
async function archive(){
  const r=await local('/api/download');
  assert.equal(r.status,200);
  return Buffer.from(await r.arrayBuffer());
}
async function nativeInspect(bytes){
  await fs.writeFile(saved,bytes);
  const log=native([saved],['inspect',target,peer]);
  const row=log.split('\n').find(s=>s.startsWith('MAT07_NATIVE '));
  assert.ok(row,log);
  return JSON.parse(row.slice('MAT07_NATIVE '.length));
}
try{
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const initial=await start();
  const beginning=await archive(), colors=colorRows(initial.mesh);
  const name='MAT07 newly created, assigned, reopened then recolored';
  const rgb=[.0625,.25,.5], newRGB=[.75,.5,.125];
  const created=await edit('material_slot_create',{name,color:rgb});
  assert.equal(created.materialSlotCreate.index,3);
  assert.deepEqual(colorRows(created.mesh),colors);
  const createdBytes=await archive();
  const assigned=await edit('material_slot_assign',{mode:'f',index:3,ids:[2]});
  assert.deepEqual(assigned.materialSlotAssign,{index:3,selectedFaces:1,changedFaces:1});
  assert.deepEqual(colorRows(assigned.mesh),[colors[0],colors[1],rgb,colors[3]]);
  const assignedBytes=await archive();
  const expected=await nativeInspect(assignedBytes);
  assert.deepEqual(expected.objects[target].raw,[0,1,3,1]);

  // Real archive reopen in a fresh worker; no just-allocated material survives in memory.
  const beforeRestart=revision;
  await halt();
  const restored=await start();
  assert.equal(revision,beforeRestart);
  assert.equal(restored.mesh.materialSlotColorBlock,null);
  assert.deepEqual(await archive(),assignedBytes);
  await edit('material_slot_color',{index:3,fromColor:[.75,.75,.125],color:newRGB},422);
  assert.deepEqual(await archive(),assignedBytes);
  const result=await edit('material_slot_color',{index:3,fromColor:rgb,color:newRGB});
  assert.deepEqual(result.materialSlotColor,{index:3,diffuseColor:[...newRGB,1]});
  assert.deepEqual(colorRows(result.mesh),[colors[0],colors[1],newRGB,colors[3]]);
  const end=await archive(), reopened=await nativeInspect(end);
  const material=expected.materials.find(m=>m.name===name);
  assert.equal(material.users,1);
  material.rgba=[...newRGB,1];
  material.nodes.find(n=>n.type==='ShaderNodeBsdfPrincipled').inputs['Base Color']=[...newRGB,1];
  assert.deepEqual(reopened,expected);
  const archives=[beginning,createdBytes,assignedBytes,end];
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit('undo',{});
    assert.deepEqual(await archive(),bytes);
  }
  for(const bytes of archives.slice(1)){
    await edit('redo',{});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
  console.log(JSON.stringify({result:'MAT07_CROSS_PASS',freshWorkerArchiveReopen:true,createdSlot:3,
    recoloredFaces:[2],raw:reopened.objects[target].raw,byteExactUndoRedo:3}));
}finally{
  await halt();
  await fs.rm(dir,{recursive:true,force:true});
}

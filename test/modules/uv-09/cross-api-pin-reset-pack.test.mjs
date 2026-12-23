import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../../',import.meta.url));
const fixture = fileURLToPath(new URL('./fixture.py',import.meta.url));
const active='图'.repeat(21), other=' 原生活动以外 · UV ', key='.pn.'+active;
const object='Reset mixed triangle quad pentagon';
const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-uv09-cross-'));
const source=path.join(dir,'source.blend'), saved=path.join(dir,'readback.blend'), work=path.join(dir,'work');
const journal=path.join(work,'history.json'),bin=process.env.BLENDER_BIN||'blender';
const env={...process.env, BLENDER_BIN:bin, BLEND_SOURCE:source, MODELER_DATA:work,
  PORT:'0', XDG_CONFIG_HOME:path.join(dir,'xdg')};
const native=(loaded,...args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',
  ...(loaded?[loaded]:[]),'--python-exit-code','13','--python',fixture,'--',...args],
  {env,encoding:'utf8',timeout:25000});
let child,done;
try{
  native(null,'create',source);
  const sourceBytes=await fs.readFile(source);
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',b=>stderr=(stderr+b).slice(-8192));
  const origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),28000);
    child.stdout.on('data',chunk=>{
      stdout=(stdout+chunk).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Startup '+code+': '+stderr));});
  });
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  async function json(route,opts={},status=200){
    const r=await local(route,opts),data=await r.json();
    assert.equal(r.status,status,JSON.stringify({route,data}).slice(0,400));
    return data;
  }
  const state=()=>json('/api/state?object='+encodeURIComponent(object));
  const initial=await state();
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  async function edit(op,data,status=200){
    const jsonBody=await json('/api/edit',{method:'POST',headers:{...auth,origin,'content-type':'application/json'},
      body:JSON.stringify({op,object,revision,data})},status);
    if(status===200)assert.equal(jsonBody.revision,++revision);
    return jsonBody;
  }
  async function download(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  }
  const snapshot=async()=>({bytes:await download(),record:await fs.readFile(journal),files:(await fs.readdir(work)).sort(),
    revision:(await state()).revision});
  const inspect=async bytes=>{
    await fs.writeFile(saved,bytes);
    const log=native(saved,'inspect',object);
    const row=log.split('\n').find(line=>line.startsWith('UV09_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('UV09_NATIVE '.length))[object];
  };
  const initialBytes=await download();
  const original=await inspect(initialBytes);
  assert.ok(!Object.hasOwn(original.attributes,key));

  const fixed=await edit('uv_pin',{uvMap:active,ids:[0],pin:true});
  assert.equal(fixed.uvPin.changedLoops,3);
  const pinned=await snapshot();
  const pinnedNative=await inspect(pinned.bytes);
  assert.deepEqual(pinnedNative.attributes[key].values,Array.from({length:12},(_,i)=>i<3));
  await edit('uv_reset',{uvMap:active,ids:[0,1]},422);
  await edit('uv_pack',{uvMap:active,margin:.02},422);
  assert.deepEqual(await snapshot(),pinned,'Pin prevents selected Reset and whole-layer Pack without writing');
  const unpinnedFaces=await edit('uv_reset',{uvMap:active,ids:[2,1]});
  assert.equal(unpinnedFaces.uvReset.changedLoops,9);
  const partialBytes=await download();
  const partialNative=await inspect(partialBytes);
  const expectedPartial=structuredClone(pinnedNative);
  expectedPartial.attributes[active].values.slice(0,3).forEach((uv,i)=>assert.deepEqual(uv,partialNative.attributes[active].values[i]));
  expectedPartial.attributes[active].values=partialNative.attributes[active].values;
  assert.deepEqual(partialNative,expectedPartial);

  const cleared=await edit('uv_pin',{uvMap:active,ids:[0],pin:false});
  assert.equal(cleared.uvPin.changedLoops,3);
  const clearedBytes=await download();
  const clearedNative=await inspect(clearedBytes);
  const expectedClear=structuredClone(partialNative);
  delete expectedClear.attributes[key];
  assert.deepEqual(clearedNative,expectedClear);

  const all=await edit('uv_reset',{uvMap:active,ids:[0,1,2]});
  assert.equal(all.uvReset.changedLoops,3);
  const resetBytes=await download();
  const resetNative=await inspect(resetBytes);
  const expectedReset=structuredClone(clearedNative);
  expectedReset.attributes[active].values=[[0,0],[1,0],[1,1],...clearedNative.attributes[active].values.slice(3)];
  assert.deepEqual(resetNative,expectedReset);

  const bbox=(state,id)=>{
    const face=state.topology.faces[id][1].map(i=>state.attributes[active].values[i]);
    return [0,1].map(axis=>[Math.min(...face.map(p=>p[axis])),Math.max(...face.map(p=>p[axis]))]);
  };
  function intersects(a,b){
    return [0,1].every(i=>Math.min(a[i][1],b[i][1])-Math.max(a[i][0],b[i][0])>1e-6);
  }
  assert.deepEqual(bbox(resetNative,0),bbox(resetNative,1));
  assert.ok(intersects(bbox(resetNative,0),bbox(resetNative,1)),'Reset places islands over one another, not Pack');
  const packed=await edit('uv_pack',{uvMap:active,margin:.02});
  assert.ok(packed.uvPack.changedLoops>0);
  const packedBytes=await download();
  const packedNative=await inspect(packedBytes);
  const expectedPacked=structuredClone(resetNative);
  expectedPacked.attributes[active].values=packedNative.attributes[active].values;
  assert.deepEqual(packedNative,expectedPacked);
  const packedBboxes=[0,1,2].map(i=>bbox(packedNative,i));
  assert.ok(packedBboxes.flat(2).every(c=>c>=-1e-6&&c<=1+1e-6));
  for(let i=0;i<3;i++) for(let j=i+1;j<3;j++)assert.ok(!intersects(packedBboxes[i],packedBboxes[j]),JSON.stringify(packedBboxes));
  const q=new URLSearchParams({object,map:active,revision:String(revision),pins:'1'});
  const layout=await json('/api/uv?'+q,{headers:auth});
  assert.deepEqual(layout.faces,packedNative.topology.faces.map((f,id)=>({id,uv:f[1].map(i=>packedNative.attributes[active].values[i])})));
  assert.deepEqual(packedNative.attributes[other],original.attributes[other]);
  const archives=[initialBytes,pinned.bytes,partialBytes,clearedBytes,resetBytes,packedBytes];
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit('undo',{});
    assert.deepEqual(await download(),bytes);
  }
  for(const bytes of archives.slice(1)){
    await edit('redo',{});
    assert.deepEqual(await download(),bytes);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  console.log(JSON.stringify({result:'UV09_CROSS_PASS',pinnedCorners:3,
    resetUnpinnedCorners:unpinnedFaces.uvReset.changedLoops,resetRemainingCorners:all.uvReset.changedLoops,
    packedCorners:packed.uvPack.changedLoops,packedSeparatedIslands:3,bytesExactUndoRedo:5}));
}finally{
  if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
  if(done)await done;
  await fs.rm(dir,{recursive:true,force:true});
}

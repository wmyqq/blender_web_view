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
const object='Cross UV pin, unwrap and pack';
const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-uv08-cross-'));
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
    const row=log.split('\n').find(line=>line.startsWith('UV08_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('UV08_NATIVE '.length))[object];
  };
  const initialBytes=await download();
  const original=await inspect(initialBytes);
  assert.ok(!Object.hasOwn(original.attributes,key));

  const fixed=await edit('uv_pin',{uvMap:active,ids:[0],pin:true});
  assert.equal(fixed.uvPin.changedLoops,4);
  const pinned=await snapshot();
  const pinnedNative=await inspect(pinned.bytes);
  assert.deepEqual(pinnedNative.attributes[key].values,[true,true,true,true,false,false,false,false,false,false,false,false]);
  assert.ok(fixed.mesh.uvPackBlock);
  assert.ok(fixed.mesh.uvAverageBlock);
  await edit('uv_pack',{uvMap:active,margin:.02},422);
  await edit('uv_average',{uvMap:active},422);
  assert.deepEqual(await snapshot(),pinned);

  const solved=await edit('uv_unwrap',{uvMap:active,mode:'f',ids:[0,1],method:'CONFORMAL'});
  const solvedBytes=await download();
  const solvedNative=await inspect(solvedBytes);
  const exactPinned=pinnedNative.attributes[active].values.slice(0,4);
  assert.deepEqual(solvedNative.attributes[active].values.slice(0,4),exactPinned);
  assert.deepEqual(solvedNative.attributes[key],pinnedNative.attributes[key]);
  const solvedIndices=solvedNative.attributes[active].values.flatMap((uv,i)=>{
    const old=pinnedNative.attributes[active].values[i];
    return uv[0]===old[0]&&uv[1]===old[1]?[]:[i];
  });
  assert.ok(solvedIndices.length>0&&solvedIndices.every(i=>i>=4&&i<=7));
  assert.equal(solved.uvUnwrap.changedLoops,solvedIndices.length);
  const verifyPins=async()=>{
    const q=new URLSearchParams({object,map:active,revision:String(revision),pins:'1'});
    return (await json('/api/uv?'+q,{headers:auth})).faces;
  };
  assert.deepEqual((await verifyPins())[0].pinned,[true,true,true,true]);

  const cleared=await edit('uv_pin',{uvMap:active,ids:[0],pin:false});
  assert.equal(cleared.uvPin.changedLoops,4);
  assert.equal(cleared.mesh.uvPackBlock,null);
  assert.equal(cleared.mesh.uvAverageBlock,null);
  assert.ok((await verifyPins()).every(face=>!Object.hasOwn(face,'pinned')));
  const clearedBytes=await download();
  const clearedNative=await inspect(clearedBytes);
  const expectedClear=structuredClone(solvedNative);
  delete expectedClear.attributes[key];
  assert.deepEqual(clearedNative,expectedClear);

  const packed=await edit('uv_pack',{uvMap:active,margin:.02});
  assert.ok(packed.uvPack.changedLoops>0);
  const packedBytes=await download();
  const packedNative=await inspect(packedBytes);
  const expectedPacked=structuredClone(clearedNative);
  expectedPacked.attributes[active].values=packedNative.attributes[active].values;
  assert.deepEqual(packedNative,expectedPacked);
  assert.deepEqual(packedNative.attributes[other],original.attributes[other]);
  const archives=[initialBytes,pinned.bytes,solvedBytes,clearedBytes,packedBytes];
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit('undo',{});
    assert.deepEqual(await download(),bytes);
  }
  for(const bytes of archives.slice(1)){
    await edit('redo',{});
    assert.deepEqual(await download(),bytes);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  console.log(JSON.stringify({result:'UV08_CROSS_PASS',pinnedCorners:4,
    unwrapChangedOnly:solvedIndices,packedCorners:packed.uvPack.changedLoops,
    pinPrevents:['uv_pack','uv_average'],bytesExactUndoRedo:4}));
}finally{
  if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
  if(done)await done;
  await fs.rm(dir,{recursive:true,force:true});
}

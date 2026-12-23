import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='精确面 ID · 原始签名索引';
const OBJECT_EMPTY='MAT08 actual empty OBJECT override';
const IMPLICIT_ZERO='MAT08 implicit zero with active first slot';
const IMPLICIT_OTHER='MAT08 implicit zero with active other slot';
const NO_SLOTS='MAT08 no native slots';
const NO_FACES='MAT08 existing slot and points only';
const ALL_HIDDEN='MAT08 none of the candidate faces visible';
const LOCKED='MAT08 visible collection select lock';
const READONLY='MAT08 directly unselectable';
const HIDDEN='MAT08 hidden original object';
const SHARED='MAT08 shared data object';
const SHARED_PEER='MAT08 shared data peer';
const LINKED='MAT08 actual linked source object';
const LINKED_MESH='MAT08 editable Object with linked Mesh';
const MODIFIED='MAT08 original before triangulate evaluation';
const KEYED='MAT08 original with shape key';
const CAP='MAT08 boundary 128 native slots';
const OVER_SLOTS='MAT08 unsupported 129 native slots';
const LARGE='MAT08 read bound more than 30000 points';
const CONTROL='MAT08 third originally active object';
const names=[TARGET,OBJECT_EMPTY,IMPLICIT_ZERO,IMPLICIT_OTHER,NO_SLOTS,NO_FACES,ALL_HIDDEN,LOCKED,READONLY,HIDDEN,
  SHARED,SHARED_PEER,LINKED,LINKED_MESH,MODIFIED,KEYED,CAP,OVER_SLOTS,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const route='/api/material-slot-faces';

function expectedIds(row,index){
  return row.polygons.filter(p=>row.raw[p.id]===index&&!p.hidden
    &&p.vertices.every(i=>!row.vertices[i][1])&&p.edges.every(i=>!row.edges[i][1])).map(p=>p.id);
}

test('MAT-08: original signed raw slot -> exact visible face IDs without changing the archive or native selection',{
  timeout:90000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat08-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat08-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  function witness(file,...args){
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT08_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT08_NATIVE '.length));
  }
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names);
  const measured=witness(source,'matrix');
  assert.deepEqual(measured.native,{'0':[0,3,13],'1':[2],'2':[5,12]});
  assert.deepEqual(original[TARGET].raw,measured.raw);
  assert.deepEqual(original[TARGET].raw,[0,1,1,0,1,2,65537,1,2147483647,-7,32767,65536,2,0]);
  assert.equal(measured.bmeshNarrower[6],1);
  assert.equal(measured.bmeshNarrower[11],0);
  assert.equal(original[TARGET].activeIndex,1);
  assert.equal(original[TARGET].slots[0][1],original[TARGET].slots[1][1]);
  assert.deepEqual(original[TARGET].slots[2],['DATA',null]);
  assert.deepEqual(original[OBJECT_EMPTY].slots[1],['OBJECT',null]);
  assert.ok(original[OBJECT_EMPTY].dataSlots[1]);
  assert.deepEqual(original[TARGET].polygons.filter(f=>f.selected).map(f=>f.id),[6,13]);
  assert.deepEqual(original[TARGET].polygons.filter(f=>f.hidden).map(f=>f.id),[1]);
  assert.deepEqual(original[TARGET].polygons.filter(f=>f.edges.some(e=>original[TARGET].edges[e][1])).map(f=>f.id),[4]);
  assert.deepEqual(original[TARGET].polygons.filter(f=>f.vertices.some(v=>original[TARGET].vertices[v][1])).map(f=>f.id),[7]);
  assert.equal(original[TARGET].activeObj,CONTROL);
  assert.deepEqual(original[TARGET].selectedObjs,[CONTROL]);
  assert.deepEqual(original[TARGET].meshSelectMode,[false,true,false]);
  assert.equal(original[LOCKED].objectVisible,true);
  assert.equal(original[LOCKED].directLock,false);
  assert.equal(original[LOCKED].selectable,false);
  assert.equal(original[IMPLICIT_ZERO].attrs.material_index,undefined);
  assert.equal(original[IMPLICIT_OTHER].attrs.material_index,undefined);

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
  const local=(uri,opts={})=>fetch(origin+uri,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  async function json(uri,opts={},status=200){
    const r=await local(uri,opts),json=await r.json();
    assert.equal(r.status,status,JSON.stringify({uri,json}).slice(0,620));
    return json;
  }
  async function state(object){
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  }
  async function archive(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  }
  async function reopen(bytes){
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...names);
  }
  async function stamp(){
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  const initial=await state(TARGET), initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes),original);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh.materialSlotSelectionBlock,null);
  assert.equal(initial.mesh.faceMaterialKeys[0],initial.mesh.faceMaterialKeys[2],
    'legacy same-Material-ID keys intentionally merge two distinct slots');
  assert.equal(initial.mesh.materialColors.faceColor[5],initial.mesh.materialColors.faceColor[6],
    'Workbench display clamps whereas this endpoint must never clamp');
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  const query=(object,index,at=revision)=>new URLSearchParams({object,index:String(index),revision:String(at)});
  const read=(object,index,{status=200,at=revision,headers:opts=auth}={})=>
    json(route+'?'+query(object,index,at),{headers:opts},status);
  async function verify(object,index,rows=original){
    const n=rows[object];
    const got=await read(object,index);
    assert.deepEqual(got,{object,index,faceCount:n.raw.length,ids:expectedIds(n,index),revision});
    return got;
  }
  const baseline=await stamp();
  assert.deepEqual((await verify(TARGET,1)).ids,[2]);
  assert.deepEqual((await verify(OBJECT_EMPTY,1)).ids,[0,2,3]);
  assert.deepEqual((await verify(IMPLICIT_ZERO,0)).ids,[0,1,2]);
  assert.deepEqual((await verify(IMPLICIT_OTHER,1)).ids,[]);
  assert.deepEqual((await verify(NO_FACES,0)).ids,[]);
  assert.deepEqual((await verify(ALL_HIDDEN,0)).ids,[]);
  assert.deepEqual((await verify(MODIFIED,1)).ids,[0]);
  assert.deepEqual((await verify(CAP,127)).ids,[0]);
  await verify(TARGET,1); // Switching reads must not contaminate current object/revision.
  await read(TARGET,1,{headers:{...auth,origin}});
  for(const [name,index] of [[NO_SLOTS,0],[LOCKED,0],[READONLY,0],[HIDDEN,0],[SHARED,0],[LINKED,0],[LINKED_MESH,0],
    [KEYED,0],[OVER_SLOTS,0],[LARGE,0]]){
    assert.ok((await state(name)).mesh.materialSlotSelectionBlock,name);
    await read(name,index,{status:422});
  }
  await read(TARGET+' ',1,{status:422});
  await read(TARGET,0,{status:422});
  await read(TARGET,2,{status:422});
  await read(TARGET,127,{status:422}); // legal query syntax but not current native active slot
  await read(TARGET,1,{status:403,headers:{}});
  await read(TARGET,1,{status:403,headers:{'x-modeler-token':'incorrect'}});
  for(const forbidden of ['https://example.com','null','https://localhost'])await read(TARGET,1,{status:403,headers:{...auth,origin:forbidden}});
  await json(route+'?'+query(TARGET,1),{method:'POST',headers},405);
  for(const name of ['', '\u0000', 'x'.repeat(257)])await read(name,1,{status:400});
  for(const idx of ['', '01','1.0','1e0','-1','+1',' 1','NaN','128','9007199254740992'])await read(TARGET,idx,{status:400});
  for(const v of ['', '00', '-1', '3.5','1e1','9007199254740992'])await read(TARGET,1,{at:v,status:400});
  for(const key of ['object','revision','index']){
    const q=query(TARGET,1);
    q.delete(key);
    await json(route+'?'+q,{headers:auth},400);
    const both=query(TARGET,1);
    both.append(key,both.get(key));
    await json(route+'?'+both,{headers:auth},400);
  }
  const unexpected=query(TARGET,1);
  unexpected.set('active','1');
  await json(route+'?'+unexpected,{headers:auth},400);
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:MODIFIED,revision,frame:3,sequence:2})});
  assert.equal(preview.sequence,2);
  assert.equal(preview.mesh.faces.length,4);
  assert.match(preview.mesh.materialSlotSelectionBlock,/预览/);
  // Subsequent ordinary read remains tied to the original archive, not evaluated preview cage.
  assert.deepEqual((await verify(MODIFIED,1)).ids,[0]);
  assert.deepEqual(await stamp(),baseline);
  assert.deepEqual(await reopen(await archive()),original);

  async function writer(op,data){
    const r=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:TARGET,revision,data})});
    assert.equal(r.revision,++revision);
    return r;
  }
  const checkpoints=[initialBytes];
  let priorIndex=1;
  for(const index of [0,2]){
    const priorRevision=revision;
    await writer('material_slot_activate',{index,fromIndex:priorIndex});
    const afterWrite=await stamp();
    assert.deepEqual((await verify(TARGET,index)).ids,measured.native[String(index)]);
    await read(TARGET,priorIndex,{status:409,at:priorRevision});
    await read(TARGET,priorIndex,{status:422});
    assert.deepEqual(await stamp(),afterWrite,'only deliberate MAT-02 activation writes, never a MAT-08 read');
    const expected=structuredClone(original);
    expected[TARGET].activeIndex=index;
    assert.deepEqual(await reopen(await archive()),expected);
    checkpoints.push(afterWrite.bytes);
    priorIndex=index;
  }
  for(const bytes of checkpoints.slice(0,-1).reverse()){
    await writer('undo',{});
    assert.deepEqual(await archive(),bytes);
  }
  for(const bytes of checkpoints.slice(1)){
    await writer('redo',{});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

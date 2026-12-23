import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='MAT10 middle empty slot and Object role higher';
const PEER='MAT10 independent peer of target';
const DUP='MAT10 duplicate same ID in two slots remove first';
const FAKE='MAT10 original fake user survives removal';
const SAFE_MAT='MAT10 Material retained by unchanged donor';
const DONOR='MAT10 unrelated donor keeps original Material';
const LAST='MAT10 last empty slot on zero faces';
const LAST_MAT='MAT10 last real slot on zero faces with other user';
const OBJECT_SAFE='MAT10 unused Object slot with two surviving Material references';
const OBJECT_EMPTY_SAFE='MAT10 empty Object slot with retained DATA backing';
const ORPHAN='MAT10 active slot has sole material user';
const OBJECT_ORPHAN='MAT10 empty Object slot hides exclusive base Material';
const DOUBLE_ORPHAN='MAT10 one Object slot holds two refs to same orphan ID';
const STALE_DATA='MAT10 DATA row with stale hidden Object pointer';
const LINKED_MAT='MAT10 local mesh with a linked affected Material';
const USED='MAT10 active occupied slot referenced by raw face';
const USED_EMPTY='MAT10 empty but referenced active slot';
const NO_SLOT='MAT10 already no slots';
const LOW_RAW='MAT10 original negative signed raw face';
const HIGH_RAW='MAT10 original invalid high raw face';
const SHARED='MAT10 actually shared mesh';
const SHARED_PEER='MAT10 second mesh user';
const LINKED='MAT10 actual linked Object and Mesh';
const LINKED_DATA='MAT10 local Object with true linked Mesh';
const OVERRIDDEN='MAT10 original library object override';
const HIDDEN='MAT10 hidden object';
const HIDDEN_FACE='MAT10 hidden element';
const LOCKED='MAT10 visible nonselectable collection';
const READONLY='MAT10 directly unselectable object';
const MODIFIED='MAT10 modifier already bound';
const KEYED='MAT10 shape keyed original mesh';
const ANIMATED='MAT10 animated original object';
const CAP='MAT10 exactly 128 original slots';
const CONTROL='MAT10 unrelated originally active object';
const MAT_ORPHAN='MAT10 original material with sole slot user';
const MAT_OBJECT_ORPHAN='MAT10 only underlying Data ID';
const MAT_DOUBLE_ORPHAN='MAT10 Object and Data both one ID';
const MAT_FAKE='MAT10 existing retained fake user Material';
const MAT_SAFE='MAT10 original complex material retained by another mesh';
const STALE_ID='MAT10 stale hidden Object material ID';

const names=[TARGET,PEER,DUP,FAKE,SAFE_MAT,DONOR,LAST,LAST_MAT,OBJECT_SAFE,OBJECT_EMPTY_SAFE,
  ORPHAN,OBJECT_ORPHAN,DOUBLE_ORPHAN,STALE_DATA,LINKED_MAT,USED,USED_EMPTY,NO_SLOT,LOW_RAW,HIGH_RAW,SHARED,SHARED_PEER,
  LINKED,LINKED_DATA,OVERRIDDEN,HIDDEN,HIDDEN_FACE,LOCKED,READONLY,MODIFIED,KEYED,ANIMATED,CAP,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(index=1,fromCount=4)=>({index,fromCount});
const wantedMaterial=(scene,id)=>{
  const key=JSON.stringify(id);
  const rows=scene.materials.filter(r=>JSON.stringify(r.id)===key);
  assert.equal(rows.length,1,key);
  return rows[0];
};
const simpleId=(name)=>[name,null,false];
function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
}
const faceBindings=ob=>ob.raw.map(i=>[ob.data[i],ob.slots[i][1],ob.slots[i][2]]);

test('MAT-10: remove only the current unused original slot without losing any Material ID',{
  timeout:170000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat10-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), earlier=path.join(dir,'prior.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat10-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000,maxBuffer:4*1024*1024});
  function witness(file,...args){
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT10_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT10_NATIVE '.length));
  }
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });

  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names), o=original.objects;
  const rawNative=witness(source,'matrix');
  const trap=witness(source,'orphan-archive',path.join(dir,'temporary-orphan-loss.blend'));
  assert.deepEqual(trap.archiveMaterialPresence,{[MAT_ORPHAN]:false,[MAT_OBJECT_ORPHAN]:false,[MAT_DOUBLE_ORPHAN]:false,
    [MAT_FAKE]:true,[STALE_ID]:false});
  assert.equal(trap.readBackFakeUser,true);
  assert.deepEqual(rawNative[TARGET].raw,[0,1,2,0]);
  assert.deepEqual(rawNative[DUP].raw,[0,0,0]);
  assert.equal(rawNative[LAST].activeIndex,null);
  assert.equal(rawNative[LAST].nativeRawActive,0);
  assert.equal(rawNative[CAP].activeIndex,126);
  assert.deepEqual(rawNative[DOUBLE_ORPHAN].users.map(x=>[x.before,x.after]),[[2,0]]);
  assert.ok(rawNative[STALE_DATA].users.some(x=>x.id[0]===STALE_ID&&x.before===1&&x.after===0));
  assert.deepEqual(o[TARGET].raw,[0,2,3,0]);
  assert.equal(o[TARGET].activeIndex,1);
  assert.equal(o[TARGET].slots[2][1],'OBJECT');
  assert.notDeepEqual(o[TARGET].data[2],o[TARGET].slots[2][2]);
  assert.deepEqual(o[OBJECT_ORPHAN].slots[1],[1,'OBJECT',null]);
  assert.deepEqual(o[OBJECT_ORPHAN].data[1],simpleId(MAT_OBJECT_ORPHAN));
  assert.deepEqual(o[DOUBLE_ORPHAN].data[1],o[DOUBLE_ORPHAN].slots[1][2]);
  assert.equal(o[STALE_DATA].slots[1][1],'DATA');
  assert.notEqual(o[STALE_DATA].slots[1][2][0],STALE_ID);
  assert.equal(wantedMaterial(original,simpleId(STALE_ID)).users,1);
  assert.equal(wantedMaterial(original,simpleId(MAT_FAKE)).fake,true);
  assert.equal(wantedMaterial(original,simpleId(MAT_SAFE)).users,5);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[LINKED_MAT].objLinked,false);
  assert.equal(o[LINKED_MAT].meshLinked,false);
  assert.ok(o[LINKED_MAT].data[1][1]);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].selectable,false);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);

  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',b=>stderr=(stderr+b).slice(-8192));
  const origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),30000);
    child.stdout.on('data',b=>{
      stdout=(stdout+b).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+stderr));});
  });
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  const json=async(route,opts={},status=200)=>{
    const r=await local(route,opts),body=await r.json();
    assert.equal(r.status,status,JSON.stringify({route,body}).slice(0,640));
    return body;
  };
  async function state(object){
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  }
  async function archive(){
    const r=await local('/api/download');assert.equal(r.status,200);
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
  const initial=await state(TARGET),initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes),original);
  assert.equal(initial.mesh.materialSlotRemoveBlock,null);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  async function edit(object,data,{status=200,op='material_slot_remove',at=revision}={}){
    const v=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})},status);
    if(status===200)assert.equal(v.revision,++revision);
    return v;
  }
  async function reject(object,input,opts={}){
    const before=await stamp();
    const v=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return v;
  }

  const conditions=[ORPHAN,OBJECT_ORPHAN,DOUBLE_ORPHAN,STALE_DATA,LINKED_MAT,USED,USED_EMPTY,NO_SLOT,
    LOW_RAW,HIGH_RAW,SHARED,LINKED,LINKED_DATA,OVERRIDDEN,HIDDEN,HIDDEN_FACE,LOCKED,READONLY,MODIFIED,KEYED,ANIMATED];
  for(const name of conditions){
    const v=(await state(name)).mesh;
    assert.ok(Object.hasOwn(v,'materialSlotRemoveBlock'),name);
    const relevant=o[name];
    const denial=await reject(name,command(relevant.activeIndex,relevant.slots.length));
    if([ORPHAN,OBJECT_ORPHAN,DOUBLE_ORPHAN].includes(name))assert.match(denial.error,/孤儿|丢失|最后|引用|用户/);
    if(name===STALE_DATA)assert.match(denial.error,/未知|引用|用户|残留|孤儿/);
    if([LOW_RAW,HIGH_RAW].includes(name))assert.match(denial.error,/负数|越界|索引/);
    if([USED,USED_EMPTY].includes(name))assert.match(denial.error,/面|引用|分配/);
  }
  for(const invalid of [
    command(0),command(3),command(4),command(-1),command(1.5),command(true),command('1'),command(null),
    command(1,0),command(1,3),command(1,129),command(1,-1),command(1,4.5),command(1,true),command(1,'4'),command(1,null),
    {index:1},{fromCount:4},{...command(),force:true},{...command(),orphanPolicy:'fake_user'}, {},
  ])await reject(TARGET,invalid);
  await reject(TARGET+' ',command());
  assert.deepEqual(await reopen(await archive()),original,'all candidate failure cases must retain native registry/geometry');
  const prePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh.materialSlotRemoveBlock,/预览/);
  assert.deepEqual(await stamp(),prePreview);

  const archives=[initialBytes];
  let previous=original;
  for(const object of [TARGET,DUP,FAKE,SAFE_MAT,LAST,LAST_MAT,OBJECT_SAFE,OBJECT_EMPTY_SAFE,CAP]){
    const old=previous.objects[object], index=old.activeIndex, fromCount=old.slots.length;
    const beforeMesh=(await state(object)).mesh;
    assert.equal(beforeMesh.materialSlotRemoveBlock,null,object);
    const oldColors=faceColors(beforeMesh);
    await fs.writeFile(earlier,archives.at(-1));
    const native=witness(earlier,'oracle',object);
    assert.equal(native.index,index);
    assert.equal(native.remainingCount,fromCount-1);
    const expected=structuredClone(previous);
    const updated=expected.objects[object];
    updated.activeIndex=native.nativeRawActive;
    updated.slots.splice(index,1);
    updated.slots.forEach((row,i)=>row[0]=i);
    updated.data.splice(index,1);
    updated.raw=native.raw;
    if(updated.attrs.material_index)updated.attrs.material_index.values=native.raw;
    assert.equal(native.remappedFaces,old.raw.filter(v=>v>index).length);
    assert.deepEqual(faceBindings(updated),faceBindings(old),'higher index compaction cannot change face bindings');
    for(const effect of native.users){
      const material=wantedMaterial(expected,effect.id);
      assert.equal(effect.before,material.users);
      material.users=effect.after;
      assert.ok(material.users>=1,'accepted removals must retain every original ID');
    }
    const v=await edit(object,command(index,fromCount));
    assert.equal(v.mesh.name,object);
    assert.deepEqual(v.materialSlotRemove,{index,remainingCount:native.remainingCount,activeIndex:native.activeIndex,
      remappedFaces:native.remappedFaces});
    const expectedSlots=structuredClone(beforeMesh.materialSlotInfo);
    expectedSlots.slots.splice(index,1);
    expectedSlots.slots.forEach((s,i)=>s.index=i);
    expectedSlots.activeIndex=native.activeIndex;
    assert.deepEqual(v.mesh.materialSlotInfo,expectedSlots);
    assert.deepEqual(v.objectSelection,initial.objectSelection);
    assert.deepEqual(faceColors(v.mesh),oldColors);
    assert.deepEqual(v.mesh.faces,beforeMesh.faces);
    assert.deepEqual(v.mesh.edges,beforeMesh.edges);
    assert.deepEqual(v.mesh.vertices,beforeMesh.vertices);
    const bytes=await archive(), actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only exact slot pair/reference counts, active index and valid raw index compaction can change');
    if(object===TARGET){
      await reject(TARGET,command(index,fromCount),{status:409,at:initial.revision});
      await reject(TARGET,command(index,fromCount)); // stale count with fresh scene revision
      await reject(TARGET,command(v.mesh.materialSlotInfo.activeIndex,v.mesh.materialSlotInfo.slots.length)); // new active slot is used
    }
    if(object===FAKE){
      const m=wantedMaterial(actual,simpleId(MAT_FAKE));
      assert.equal(m.users,1);
      assert.equal(m.fake,true);
    }
    if(object===DUP)assert.deepEqual(actual.objects[DUP].attrs.material_index.values,[0,0,0]);
    archives.push(bytes);
    previous=actual;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),original);
  for(const bytes of archives.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

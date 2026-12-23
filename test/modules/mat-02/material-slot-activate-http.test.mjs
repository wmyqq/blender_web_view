import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='Mat activate shared mesh original target';
const PEER='Mat activate other object using same mesh';
const CONTROL='Mat activate originally selected third object';
const EMPTY='Mat activate no slots';
const HIDDEN='Mat activate hidden object';
const READONLY='Mat activate directly unselectable object';
const LOCKED='Mat activate visible collection-lock';
const LINKED='Mat activate actual library object';
const LINKED_MESH='Mat activate local object with linked DATA';
const LINKED_MAT='Mat activate local object using linked material';
const OVERRIDDEN='Mat activate library object override';
const CAP='Mat activate 128 existing slots';
const TOO_MANY='Mat activate 129 existing slots';
const MODIFIED='Mat activate with existing mirror';
const ANIMATED='Mat activate with independent location animation';
const BLUE='槽位本地覆盖 · 蓝';
const RED=' 槽位原材质 · 红 ';
const GREEN='覆盖为 None 时底层保留';
const UV='UV active original';
const OBS=[TARGET,PEER,CONTROL,EMPTY,HIDDEN,READONLY,LOCKED,LINKED,LINKED_MESH,LINKED_MAT,OVERRIDDEN,CAP,TOO_MANY,MODIFIED,ANIMATED];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const data=(index,fromIndex)=>({index,fromIndex});

function slotMaterial(desc){
  return desc===null?null:{
    name:desc.name,diffuseColor:desc.diffuse,useNodes:desc.shader!==null,
    origin:desc.override?'OVERRIDE':desc.linked?'LINKED':'LOCAL',
  };
}
function expectedInfo(row){
  return {slots:row.slots.map(([i,link,description])=>({
    index:i,link,material:slotMaterial(description),dataMaterialName:row.dataSlots[i]?.name??null,
  })),activeIndex:row.slots.length>row.activeIndex?row.activeIndex:null,block:null};
}

test('MAT-02: selecting an existing original material slot changes only native active_material_index',{
  timeout:150000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat02-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), earlier=path.join(dir,'prior.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat02-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  const nativeOutput=(file,...args)=>{
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT02_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT02_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=nativeOutput(source,'inspect',...OBS);
  const measured=nativeOutput(source,'matrix');
  assert.deepEqual(measured.positive.map(v=>v.after),[4,3,2,0]);
  assert.deepEqual(measured.positive.map(v=>v.material?.name??null),[BLUE,null,null,RED]);
  assert.deepEqual([measured.nativeClampHigh.after,measured.nativeClampLow.after],[4,0],
    'native setter clamps invalid indices; request validation must never allow that');
  assert.equal(measured.cap.material,null);
  assert.equal(original[TARGET].activeObject,CONTROL);
  assert.deepEqual(original[TARGET].selectedObjects,[CONTROL]);
  assert.deepEqual(original[TARGET].selectMode,[false,false,true]);
  assert.equal(original[TARGET].activeIndex,1);
  assert.equal(original[PEER].activeIndex,4);
  assert.equal(original[TARGET].meshName,original[PEER].meshName);
  assert.equal(original[TARGET].meshUsers,2);
  assert.deepEqual(original[TARGET].faces.map(f=>f[1]),[0,1,4,32767]);
  assert.deepEqual(original[TARGET].faces.filter(f=>f[3]).map(f=>f[0]),[0,2]);
  assert.deepEqual(original[TARGET].faces.filter(f=>f[4]).map(f=>f[0]),[1]);
  assert.deepEqual(original[TARGET].uvRoles,[[UV,true,false,true],['Inactive UV',false,true,false]]);
  assert.deepEqual(original[TARGET].slots.map(r=>[r[0],r[1],r[2]?.name??null]),[
    [0,'DATA',RED],[1,'OBJECT',BLUE],[2,'DATA',null],[3,'OBJECT',null],[4,'DATA',BLUE],
  ]);
  assert.equal(original[TARGET].dataSlots[3].name,GREEN);
  assert.equal(original[LOCKED].visible,true);
  assert.equal(original[LOCKED].ownLock,false);
  assert.equal(original[LOCKED].selectable,false);
  assert.equal(original[LINKED].linked,true);
  assert.equal(original[LINKED_MESH].linked,false);
  assert.equal(original[LINKED_MESH].meshLinked,true);
  assert.equal(original[OVERRIDDEN].override,true);
  assert.deepEqual(original[ANIMATED].animation.curves.map(f=>f[0]),['location','location','location']);
  assert.deepEqual(original[ANIMATED].animation.curves[0][2].map(p=>p[0]),[[1,24],[8,27.5]]);
  assert.equal(original[TOO_MANY].slots.length,129);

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
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  async function state(object){
    const r=await local('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    const json=await r.json();
    assert.equal(r.status,200,JSON.stringify(json).slice(0,620));
    if(object)assert.equal(json.mesh.name,object);
    return json;
  }
  async function archive(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  }
  async function reopen(bytes){
    await fs.writeFile(saved,bytes);
    return nativeOutput(saved,'inspect',...OBS);
  }
  async function stamp(){
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  const initial=await state(TARGET), initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes),original);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh.editable,false,'mesh topology is shared, but object-local slot selection is supported');
  assert.equal(initial.mesh.materialSlotActivateBlock,null);
  assert.deepEqual(initial.mesh.materialSlotInfo,expectedInfo(original[TARGET]));
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,input,{status=200,op='material_slot_activate',at=revision}={}){
    const r=await local('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data:input,revision:at})});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({op,object,input,json}).slice(0,620));
    if(status===200)assert.equal(json.revision,++revision);
    return json;
  }
  async function reject(object,input,opts={}){
    const before=await stamp();
    const json=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return json;
  }
  const verifyRead=async(object,before)=>{
    const result=await state(object);
    assert.equal(result.revision,revision);
    assert.deepEqual(result.mesh.materialSlotInfo,expectedInfo(before));
    assert.deepEqual(result.objectSelection,initial.objectSelection);
    return result.mesh;
  };
  for (const name of [HIDDEN,READONLY,LOCKED,LINKED,OVERRIDDEN,EMPTY]){
    const meta=await verifyRead(name,original[name]);
    assert.ok(meta.materialSlotActivateBlock,name);
    await reject(name,data(1,0));
  }
  await reject(TOO_MANY,data(0,128));
  const excess=(await state(TOO_MANY)).mesh;
  assert.ok(excess.materialSlotActivateBlock);
  assert.equal(excess.materialSlotInfo.activeIndex,null);
  assert.deepEqual(excess.materialSlotInfo.slots,[]);
  for (const input of [
    data(-1,1),data(5,1),data(128,1),data(999,1),data('2',1),data(2.5,1),data(true,1),data(null,1),
    data(2,0),data(2,99),data(2,-1),data(2,'1'),data(2,1.5),data(2,true),data(2,null),
    {index:2},{fromIndex:1},{index:2,fromIndex:1,materialName:BLUE},{},data(1,1),
  ]) await reject(TARGET,input);
  await reject(TARGET+' ',data(2,1));
  assert.deepEqual(await archive(),initialBytes);

  const beforePreview=await stamp();
  const previewR=await local('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  const preview=await previewR.json();
  assert.equal(previewR.status,200,JSON.stringify(preview).slice(0,440));
  assert.equal(preview.mesh.name,TARGET);
  assert.equal(preview.frame,3);
  assert.match(preview.mesh.materialSlotActivateBlock,/预览/);
  assert.deepEqual(preview.mesh.materialSlotInfo,{slots:[],activeIndex:null,block:'预览帧不读取原始材质槽'});
  assert.deepEqual(await stamp(),beforePreview);

  const archives=[initialBytes];
  let previous=original;
  const actions=[
    // Same effective Material, different facing slot/OBJECT vs DATA link.
    [TARGET,4],[TARGET,3],[TARGET,2],[PEER,1],
    [LINKED_MAT,1],[CAP,127],[MODIFIED,1],[ANIMATED,1],[LINKED_MESH,1],
  ];
  for(const [object,index] of actions){
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=nativeOutput(earlier,'oracle',object,String(index));
    assert.equal(oracle.before,previous[object].activeIndex);
    assert.equal(oracle.after,index);
    const expected=structuredClone(previous);
    expected[object].activeIndex=index;
    expected[object].activeMaterial=oracle.material;
    const json=await edit(object,data(index,oracle.before));
    assert.equal(json.mesh.name,object);
    assert.equal(json.mesh.materialSlotActivateBlock,null);
    assert.deepEqual(json.materialSlotActivate,{index,fromIndex:oracle.before});
    assert.deepEqual(json.mesh.materialSlotInfo,expectedInfo(expected[object]));
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    const bytes=await archive();
    const actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only native target active_material_index and its derived active Material may change');
    for(const target of [TARGET,PEER])await verifyRead(target,actual[target]);
    if(object===TARGET&&index===4){
      await reject(TARGET,data(0,1),{status:409,at:initial.revision});
      await reject(TARGET,data(0,1)); // latest revision but incorrect original active index
      await reject(TARGET,data(4,4)); // cannot manufacture a history row for a no-op
    }
    archives.push(bytes);previous=actual;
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

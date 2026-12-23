import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET="MAT16 no original slots with implicit zero";
const EXPLICIT="MAT16 no original slots with explicit zero";
const DATA="MAT16 current occupied DATA";
const OBJECT="MAT16 current occupied OBJECT and different backing";
const EMPTY_OBJECT="MAT16 current empty OBJECT with occupied backing";
const EMPTY_DATA="MAT16 current empty DATA";
const EMPTY="MAT16 vertex-free typed empty material_index";
const POINT="MAT16 one point and no original slots";
const LINE="MAT16 one edge and current empty OBJECT";
const CAP127="MAT16 127 original slots";
const CAP128="MAT16 128 original slots";
const SHARED="MAT16 shared original Mesh";
const SHARED_PEER="MAT16 additional original Mesh owner";
const LATENT="MAT16 nonactive hidden Object pointer in DATA row";
const LATENT_ID="MAT16 existing dormant nonactive Object pointer";
const CUSTOM_REF="MAT16 Object property with direct Material ID";
const LINKED="MAT16 real linked original Object";
const LINKED_MESH="MAT16 local Object with linked Mesh";
const LIB_OVERRIDE="MAT16 real overridden Object";
const LINKED_MATERIAL="MAT16 real linked Material on local independent Mesh";
const OVERRIDE_MATERIAL="MAT16 real overridden Material on local independent Mesh";
const SIGNED_BAD="MAT16 existing invalid negative raw index";
const HIGH_BAD="MAT16 existing invalid high raw index";
const NO_SLOT_BAD="MAT16 original nonzero raw index with no slots";
const HIDDEN="MAT16 hidden original object";
const HIDDEN_FACE="MAT16 hidden original face";
const HIDDEN_POINT="MAT16 hidden original incident point";
const DIRECT_LOCK="MAT16 original direct selection lock";
const COLLECTION_LOCK="MAT16 original visible collection lock";
const MODIFIED="MAT16 original modifier stack";
const KEYED="MAT16 object with actual shape key";
const ANIMATED="MAT16 original Object animation";
const CONTROL="MAT16 original native active third object";
const UV="MAT16 native kept original UV";


const targets=[TARGET,EXPLICIT,DATA,OBJECT,EMPTY_OBJECT,EMPTY_DATA,EMPTY,POINT,LINE,CAP127];
const denied=[CAP128,SHARED,LATENT,CUSTOM_REF,LINKED,LINKED_MESH,LIB_OVERRIDE,LINKED_MATERIAL,OVERRIDE_MATERIAL,
  SIGNED_BAD,HIGH_BAD,NO_SLOT_BAD,HIDDEN,HIDDEN_FACE,HIDDEN_POINT,DIRECT_LOCK,COLLECTION_LOCK,MODIFIED,KEYED,ANIMATED];
const names=[...targets,...denied,SHARED_PEER,CONTROL];
const root=path.resolve(process.env.MAT16_APP_ROOT||fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(fromCount=0,fromIndex=null)=>({fromCount,fromIndex});
const block='materialSlotEmptyAddBlock';
const summary='materialSlotEmptyAdd';

const key=id=>JSON.stringify(id);
function infoFor(a, materials){
  const byId=new Map(materials.map(m=>[key(m.id),m]));
  return {slots:a.slots.map(([index,link,id])=>{
    const m=byId.get(key(id));
    return {index,link,dataMaterialName:a.data[index]?.[0]??null,
      material:m?{name:m.id[0],diffuseColor:m.rgba,useNodes:m.useNodes,origin:m.id[2]?'OVERRIDE':m.id[1]?'LINKED':'LOCAL'}:null};
  }),activeIndex:a.slots.length?a.activeIndex:null,block:null};
}

function renderSnapshot(mesh){
  const {faces,vertices,edges,tri,surfaceSource}=mesh;
  return {colors:faceColors(mesh),faces,vertices,edges,tri,surfaceSource};
}
function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
}

async function harness(t,createArgs=['create']){
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat16-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat16-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const line=log.split('\n').find(s=>s.startsWith('MAT16_NATIVE '));
    assert.ok(line,log);
    return JSON.parse(line.slice('MAT16_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],[createArgs[0],source,...createArgs.slice(1)]);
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
  const local=(url,opts={})=>fetch(origin+url,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  const json=async(url,opts={},status=200)=>{
    const r=await local(url,opts),v=await r.json();
    assert.equal(r.status,status,JSON.stringify({url,v}).slice(0,690));
    return v;
  };
  const state=async object=>{
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  };
  const initial=await state(TARGET);
  const auth={'x-modeler-token':initial.token},headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  const edit=async(object,data,{status=200,op='material_slot_add_empty',at=revision}={})=>{
    const result=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})},status);
    if(status===200)assert.equal(result.revision,++revision);
    return result;
  };
  const archive=async()=>{
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const reopen=async(bytes,targets)=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...targets);
  };
  const stamp=async()=>{
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  };
  const reject=async(object,input,opts={})=>{
    const before=await stamp();
    const v=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return v;
  };
  return {source,library,initial,auth,headers,json,state,edit,reject,archive,stamp,reopen,witness,revision:()=>revision};
}

async function selectedFaces(h,object,index,{status=200,at=h.revision()}={}){
  const q=new URLSearchParams({object,index:String(index),revision:String(at)});
  const before=await h.stamp();
  const result=await h.json('/api/material-slot-faces?'+q,{headers:h.auth},status);
  if(status===200)assert.equal(result.revision,at);
  assert.deepEqual(await h.stamp(),before,'MAT-08 remains read-only in the cross-feature sequence');
  return result;
}

test('MAT-16: Blender’s native + appends a genuinely empty tail, preserving original bindings and every retained archive',{
  timeout:175000,
},async t=>{
  const h=await harness(t);
  const {source,library,initial,headers,state,archive,reopen,stamp,json,edit,reject,witness}=h;
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names),o=original.objects;
  const nativeData=witness(source,'matrix','OBDATA');
  const nativeObject=witness(source,'matrix','OBJECT');
  const initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes,names),original);

  assert.deepEqual(o[TARGET].raw,[0,0,0,0]);
  assert.equal(o[TARGET].attrs.material_index,undefined);
  assert.deepEqual(o[EXPLICIT].attrs.material_index.values,[0,0,0,0]);
  assert.equal(o[EMPTY].points.length,0);
  assert.deepEqual(o[EMPTY].attrs.material_index.values,[]);
  assert.equal(o[POINT].points.length,1);
  assert.equal(o[LINE].edges.length,1);
  assert.equal(o[LINE].faces.length,0);
  assert.equal(o[CAP127].slots.length,127);
  assert.equal(o[CAP128].slots.length,128);
  assert.deepEqual(o[DATA].slots[1],[1,'DATA',o[DATA].data[1]]);
  assert.ok(o[DATA].data.every(Boolean));
  assert.equal(o[OBJECT].slots[1][1],'OBJECT');
  assert.ok(o[OBJECT].slots[1][2]&&o[OBJECT].data[1]);
  assert.notDeepEqual(o[OBJECT].slots[1][2],o[OBJECT].data[1]);
  assert.deepEqual(o[EMPTY_OBJECT].slots[1],[1,'OBJECT',null]);
  assert.ok(o[EMPTY_OBJECT].data[1]);
  assert.deepEqual(o[EMPTY_DATA].slots[1],[1,'DATA',null]);
  assert.equal(o[EMPTY_DATA].data[1],null);
  assert.equal(o[LINKED_MATERIAL].objLinked,false);
  assert.equal(o[LINKED_MATERIAL].meshLinked,false);
  assert.ok(o[LINKED_MATERIAL].data[1][1]);
  assert.equal(o[OVERRIDE_MATERIAL].data[1][2],true);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[COLLECTION_LOCK].visible,true);
  assert.equal(o[COLLECTION_LOCK].selectable,false);
  assert.ok(o[LATENT].slots.every(row=>row[1]==='DATA'&&row[2][0]!==LATENT_ID));
  assert.equal(original.materials.find(m=>m.id[0]===LATENT_ID).users,1);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh[block],null);
  assert.equal(initial.mesh.materialSlotInfo.activeIndex,null);
  assert.deepEqual(initial.mesh.materialSlotInfo.slots,[]);
  assert.deepEqual(faceColors(initial.mesh),Array.from({length:4},()=>Array(3).fill(Math.fround(.8))));

  for(const name of targets){
    const old=o[name], i=old.slots.length;
    const fallback=old.slots[old.activeIndex]?.[1];
    assert.deepEqual(nativeData[name],{index:i,count:i+1,link:fallback||'DATA'});
    assert.deepEqual(nativeObject[name],{index:i,count:i+1,link:fallback||'OBJECT'});
  }
  for(const object of denied){
    const v=await state(object),old=o[object],n=old.slots.length;
    assert.ok(v.mesh[block],object);
    const err=await reject(object,command(n,n?old.activeIndex:null));
    if([SIGNED_BAD,HIGH_BAD,NO_SLOT_BAD].includes(object))assert.match(err.error,/负数|越界/);
    if([LATENT,CUSTOM_REF].includes(object))assert.match(err.error,/引用|覆盖/);
    if([LINKED_MATERIAL,OVERRIDE_MATERIAL].includes(object))assert.match(err.error,/链接|覆盖/);
  }
  for(const invalid of [command(-1),command(129,0),command(0,0),command(0,true),command(0,'0'),
    command('0'),command(null),command(false),command(0.5),{fromCount:0},{fromIndex:null},
    {fromCount:1,fromIndex:null},command(1,-1),command(1,1),command(1,true),command(1,'0'),
    {...command(),link:'OBJECT'},{...command(),name:'No material is created'},{}]){
    await reject(TARGET,invalid);
  }
  await reject(TARGET+' ',command());
  await reject(TARGET,command(1,0)); // valid contract shape, stale original count
  await reject(DATA,command(3,0)); // valid contract shape, stale active index
  await reject(DATA,command(2,1)); // valid contract shape, stale original count
  assert.deepEqual(await reopen(await archive(),names),original);

  const stable=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh[block],/预览/);
  assert.deepEqual(await stamp(),stable);

  const archives=[initialBytes];
  let previous=original;
  for(const object of targets){
    const old=previous.objects[object],n=old.slots.length;
    const expected=structuredClone(previous),next=expected.objects[object];
    const oracle=nativeData[object];
    next.slots.push([n,oracle.link,null]);next.data.push(null);next.activeIndex=n;
    const before=(await state(object)).mesh;
    assert.equal(before[block],null,object);
    assert.deepEqual(before.materialSlotInfo,infoFor(old,previous.materials));
    const result=await edit(object,command(n,n?old.activeIndex:null));
    assert.equal(result.mesh.name,object);
    assert.deepEqual(result[summary],oracle);
    assert.deepEqual(result.mesh.materialSlotInfo,infoFor(next,previous.materials));
    assert.deepEqual(result.mesh.materialSlotInfo.slots.at(-1),{
      index:n,link:oracle.link,dataMaterialName:null,material:null,
    });
    assert.deepEqual(result.objectSelection,initial.objectSelection);
    assert.deepEqual(renderSnapshot(result.mesh),renderSnapshot(before),'no Solid material/geometry change, including the first slot');
    if(object===DATA){
      const oldDisplay=before.materialColors, display=result.mesh.materialColors;
      assert.deepEqual(display.palette,[...oldDisplay.palette,Array(3).fill(Math.fround(.8))]);
      assert.deepEqual(display.faceColor,oldDisplay.faceColor,'new default palette row is not used on any old face');
    }
    if(object===CAP127)assert.match(result.mesh[block],/128/);
    else assert.equal(result.mesh[block],null);
    const bytes=await archive();
    const actual=await reopen(bytes,names);
    assert.deepEqual(actual,expected,'the new real empty tail and active index are the only structural changes');
    archives.push(bytes);previous=actual;
    if(object===TARGET){
      await reject(object,command(),{status:409,at:initial.revision});
      await reject(object,command());
      assert.deepEqual((await selectedFaces(h,object,0)).ids,[0,1,2,3]);
      const q=new URLSearchParams({object,map:UV,revision:String(h.revision()),pins:'1'});
      const uv=await json('/api/uv?'+q,{headers:h.auth});
      assert.deepEqual(uv.faces,old.faces.map((face,id)=>({id,uv:face[1].map(k=>old.attrs[UV].values[k]),
        pinned:face[1].map(k=>old.attrs['.pn.'+UV].values[k])})));
    }
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),original);
  for(const bytes of archives.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

test('MAT-16 + MAT-08/14/10: two native empty slots remain selectable, sortable and safely removable',{
  timeout:100000,
},async t=>{
  const h=await harness(t);
  const {initial,state,archive,edit,reject,reopen}=h;
  const original=await archive();
  const base=await reopen(original,[TARGET,CONTROL]);
  const colors=renderSnapshot(initial.mesh);
  const checkpoints=[original];
  const first=await edit(TARGET,command());
  assert.deepEqual(first[summary],{index:0,count:1,link:'DATA'});
  checkpoints.push(await archive());
  assert.deepEqual((await selectedFaces(h,TARGET,0)).ids,[0,1,2,3]);
  await reject(TARGET,{index:0,fromCount:1},{op:'material_slot_remove'});
  const second=await edit(TARGET,command(1,0));
  assert.deepEqual(second[summary],{index:1,count:2,link:'DATA'});
  checkpoints.push(await archive());
  assert.deepEqual((await selectedFaces(h,TARGET,1)).ids,[]);
  const preMove=h.revision();
  const move=await edit(TARGET,{index:1,fromCount:2,direction:'UP'},{op:'material_slot_move'});
  assert.deepEqual(move.materialSlotMove,{index:1,fromCount:2,direction:'UP',activeIndex:0,remappedFaces:4});
  assert.deepEqual(renderSnapshot(move.mesh),colors);
  checkpoints.push(await archive());
  const moved=await reopen(checkpoints.at(-1),[TARGET,CONTROL]);
  assert.deepEqual(moved.materials,base.materials);
  assert.deepEqual(moved.objects[TARGET].raw,[1,1,1,1]);
  assert.deepEqual(moved.objects[TARGET].attrs.material_index,{type:'INT',domain:'FACE',values:[1,1,1,1]});
  assert.equal(moved.objects[TARGET].attrActive,base.objects[TARGET].attrActive);
  assert.deepEqual((await selectedFaces(h,TARGET,0)).ids,[]);
  await selectedFaces(h,TARGET,1,{status:409,at:preMove});
  const del=await edit(TARGET,{index:0,fromCount:2},{op:'material_slot_remove'});
  assert.deepEqual(del.materialSlotRemove,{index:0,remainingCount:1,activeIndex:0,remappedFaces:4});
  assert.deepEqual(renderSnapshot(del.mesh),colors);
  checkpoints.push(await archive());
  const final=await reopen(checkpoints.at(-1),[TARGET,CONTROL]);
  const expected=structuredClone(base);
  expected.objects[TARGET].slots=[[0,'DATA',null]];
  expected.objects[TARGET].data=[null];
  expected.objects[TARGET].attrs.material_index={type:'INT',domain:'FACE',values:[0,0,0,0]};
  assert.deepEqual(final,expected);
  assert.deepEqual((await selectedFaces(h,TARGET,0)).ids,[0,1,2,3]);
  await reject(TARGET,{index:0,fromCount:1},{op:'material_slot_remove'});
  for(const bytes of checkpoints.slice(0,-1).reverse()){
    await edit(TARGET,{},{op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  for(const bytes of checkpoints.slice(1)){
    await edit(TARGET,{},{op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual((await state(TARGET)).mesh.materialSlotInfo,del.mesh.materialSlotInfo);
});

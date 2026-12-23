import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='Mat recolor one active DATA target';
const PEER='Mat recolor separate neighbor with another material';
const FIRST='Mat recolor single slot with implicit raw zero';
const EMPTY_GEOMETRY='Mat recolor selected material on empty mesh';
const POINTS='Mat recolor selected material on point-only mesh';
const LINES='Mat recolor selected material on line-only mesh';
const SHARED_MAT='Mat recolor one material used by different meshes';
const SHARED_MAT_PEER='Mat recolor other mesh using that same material';
const DUP_SLOT='Mat recolor same existing material twice in slots';
const SHARED_MESH='Mat recolor shared mesh but exactly one Material user';
const SHARED_MESH_PEER='Mat recolor other object using that same mesh';
const OBJECT_LINK='Mat recolor effective Object-only material';
const FAKE='Mat recolor fake user';
const LINKED='Mat recolor linked material ID';
const OVERRIDDEN='Mat recolor override material ID';
const MISMATCH='Mat recolor diffuse and base differ by one ULP';
const NAN='Mat recolor source stores NaN';
const EXTRA='Mat recolor extra disconnected shader node';
const BASE_LINKED='Mat recolor Base Color linked from RGB';
const LINKED_ALPHA='Mat recolor live Alpha linked from value';
const DIFF_ALPHA='Mat recolor nonopaque display or base alpha';
const NODE_ALPHA='Mat recolor nonopaque Principled alpha';
const HIGH_COLOR='Mat recolor source outside unit range';
const NO_NODES='Mat recolor non-node display material';
const KEY_MAT='Mat recolor material has real color animation';
const DRIVER='Mat recolor node tree has real driver';
const DRIVER_CONSUMED='Mat recolor material used by an external driver';
const DRIVER_CONSUMER='Mat recolor external driver consumer untouched';
const HIDDEN='Mat recolor hidden object';
const HIDDEN_FACE='Mat recolor hidden face';
const LOCKED='Mat recolor collection makes object unselectable';
const MODIFIED='Mat recolor original object has modifier';
const KEYED='Mat recolor original mesh has shape keys';
const ANIMATED='Mat recolor original object has transform animation';
const NO_SLOT='Mat recolor no active material slot';
const EMPTY_SLOT='Mat recolor active DATA slot has no material';
const BAD_RAW='Mat recolor out of range original raw face';
const CONTROL='Mat recolor original unrelated active Object';

const MAT_NAME='原生单独纯色 · 原名';
const OLD=[.2,.4,.75];
const NEW=[.125,.75,.375];
const UV='Original active UV';
const NAMES=[TARGET,PEER,FIRST,EMPTY_GEOMETRY,POINTS,LINES,SHARED_MAT,SHARED_MAT_PEER,DUP_SLOT,SHARED_MESH,SHARED_MESH_PEER,
  OBJECT_LINK,FAKE,LINKED,OVERRIDDEN,MISMATCH,NAN,EXTRA,BASE_LINKED,LINKED_ALPHA,DIFF_ALPHA,NODE_ALPHA,HIGH_COLOR,NO_NODES,
  KEY_MAT,DRIVER,DRIVER_CONSUMED,DRIVER_CONSUMER,HIDDEN,HIDDEN_FACE,LOCKED,MODIFIED,KEYED,ANIMATED,NO_SLOT,EMPTY_SLOT,BAD_RAW,CONTROL];

const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const data=(index=1,fromColor=OLD,color=NEW)=>({index,fromColor,color});
const f32=rgb=>[...rgb.map(Math.fround),1];
const shader=material=>material.nodes.find(n=>n.type==='ShaderNodeBsdfPrincipled');
const materialByName=(scene,name,opts={})=>{
  const m=scene.materials.find(m=>m.name===name&&m.library===Boolean(opts.library)&&m.override===Boolean(opts.override));
  assert.ok(m,name);
  return m;
};
function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  assert.equal(faceColor.length,mesh.faces.length);
  return faceColor.map(i=>palette[i]);
}

test('MAT-07: recolor only the unique original active DATA material in two native color fields',{
  timeout:145000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat07-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), earlier=path.join(dir,'prior.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat07-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  function witness(file,...args){
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT07_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT07_NATIVE '.length));
  }
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...NAMES);
  const o=original.objects;
  const m=materialByName(original,MAT_NAME);
  const measured=witness(source,'matrix');
  assert.equal(measured.target.index,1);
  assert.equal(measured.target.name,MAT_NAME);
  assert.deepEqual(measured.target.rgba,f32(NEW));
  assert.equal(measured.first.index,0);
  assert.equal(measured.externalOwner.users,1);
  assert.deepEqual(measured.externalOwner.owners.map(r=>r[0]),['Material','Mesh']);
  assert.equal(m.users,1);
  assert.deepEqual(m.rgba,f32(OLD));
  assert.deepEqual(shader(m).inputs['Base Color'],f32(OLD));
  assert.equal(shader(m).inputs.Roughness,.6875);
  assert.equal(shader(m).inputs.Metallic,.4375);
  assert.equal(shader(m).inputs.IOR,1.25);
  assert.equal(shader(m).inputs['Coat Weight'],.125);
  assert.deepEqual(m.metadata,{fixture_identity:'Original same material ID'});
  assert.deepEqual(o[TARGET].raw,[0,1,2,1]);
  assert.equal(o[TARGET].activeIndex,1);
  assert.deepEqual(o[TARGET].slots[1],[1,'DATA',MAT_NAME]);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);
  assert.deepEqual(o[FIRST].raw,[0,0,0,0]);
  assert.equal(o[FIRST].attributes.material_index,undefined);
  assert.equal(o[SHARED_MESH].meshUsers,2);
  assert.equal(o[SHARED_MESH].meshName,o[SHARED_MESH_PEER].meshName);
  assert.equal(materialByName(original,o[SHARED_MESH].activeName).users,1);
  assert.equal(materialByName(original,o[SHARED_MAT].activeName).users,2);
  assert.equal(o[SHARED_MAT].activeName,o[SHARED_MAT_PEER].activeName);
  assert.equal(o[DUP_SLOT].slots[0][2],o[DUP_SLOT].slots[1][2]);
  assert.equal(o[OBJECT_LINK].slots[0][1],'OBJECT');
  assert.equal(o[OBJECT_LINK].dataNames[0],null);
  assert.equal(materialByName(original,o[NAN].activeName).rgba[0],'nan');
  assert.equal(materialByName(original,o[DRIVER].activeName).nodesAnimated,true);
  assert.equal(materialByName(original,o[KEY_MAT].activeName).animated,true);
  assert.equal(materialByName(original,o[LINKED].activeName,{library:true}).library,true);
  assert.equal(materialByName(original,o[OVERRIDDEN].activeName,{override:true}).override,true);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].selectable,false);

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
    return witness(saved,'inspect',...NAMES);
  }
  async function stamp(){
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  const initial=await state(TARGET), initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes),original);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh.materialSlotColorBlock,null);
  assert.deepEqual(initial.mesh.materialSlotInfo.slots[1].material.diffuseColor,f32(OLD));
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,input,{status=200,op='material_slot_color',at=revision}={}){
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
  const submitOnly=[BAD_RAW,DRIVER_CONSUMED];
  for(const name of [SHARED_MAT,DUP_SLOT,SHARED_MESH,OBJECT_LINK,FAKE,LINKED,OVERRIDDEN,MISMATCH,NAN,EXTRA,BASE_LINKED,
    LINKED_ALPHA,DIFF_ALPHA,NODE_ALPHA,HIGH_COLOR,NO_NODES,KEY_MAT,DRIVER,DRIVER_CONSUMED,HIDDEN,HIDDEN_FACE,LOCKED,
    MODIFIED,KEYED,ANIMATED,NO_SLOT,EMPTY_SLOT,BAD_RAW]){
    const read=(await state(name)).mesh;
    assert.ok(Object.hasOwn(read,'materialSlotColorBlock'),name);
    // Dependency and complete raw-index validation is submit-only to keep snapshots bounded.
    if(submitOnly.includes(name))assert.equal(read.materialSlotColorBlock,null,name);
    else assert.ok(read.materialSlotColorBlock,name);
    if(name===NAN)assert.equal(read.materialSlotInfo.slots[0].material.diffuseColor,null);
    const blocked=await reject(name,data(0));
    if(name===BAD_RAW)assert.match(blocked.error,/负数|越界|索引/);
    if(name===DRIVER_CONSUMED)assert.match(blocked.error,/引用|驱动|使用|依赖/);
  }
  for(const invalid of [
    data(0),data(-1),data(3),data('1'),data(true),data(1.25),data(null),
    data(1,[.20000001788139343,.4,.75]),data(1,[.125,.25,.375]),
    data(1,[0,0]),data(1,[null,0,1]),data(1,[true,0,1]),data(1,[-.001,0,1]),data(1,[1.001,0,1]),
    data(1,OLD,OLD),data(1,OLD,[.200000001,.4,.75]), // same actual binary32 values
    data(1,OLD,[0,0]),data(1,OLD,[0,0,0,1]),data(1,OLD,[true,0,1]),
    data(1,OLD,['.25',0,1]),data(1,OLD,[null,0,1]),data(1,OLD,[-.001,0,1]),data(1,OLD,[1.001,0,1]),
    {index:1,color:NEW},{index:1,fromColor:OLD},{fromColor:OLD,color:NEW},{}, {...data(),name:MAT_NAME},
  ])await reject(TARGET,invalid);
  await reject(TARGET+' ',data());
  assert.deepEqual(await reopen(await archive()),original);

  const beforePreview=await stamp();
  const previewR=await local('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  const preview=await previewR.json();
  assert.equal(previewR.status,200,JSON.stringify(preview).slice(0,440));
  assert.equal(preview.mesh.name,TARGET);
  assert.equal(preview.frame,3);
  assert.match(preview.mesh.materialSlotColorBlock,/预览/);
  assert.deepEqual(await stamp(),beforePreview);

  const archives=[initialBytes];
  let previous=original;
  const actions=[
    [TARGET,NEW],[FIRST,[1,0,.125]],[EMPTY_GEOMETRY,[.125,.25,.375]],[POINTS,[.25,.5,.75]],[LINES,[.5,.75,.125]],
    [TARGET,[.03125,.375,.875]],
  ];
  for(const [object,rgb] of actions){
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,...rgb.map(String));
    const previousObj=previous.objects[object];
    const oldMaterial=materialByName(previous,previousObj.activeName);
    assert.equal(oracle.index,previousObj.activeIndex);
    assert.equal(oracle.name,oldMaterial.name);
    assert.deepEqual(oracle.rgba,f32(rgb));
    const priorMesh=(await state(object)).mesh;
    const priorRead=faceColors(priorMesh);
    const expected=structuredClone(previous);
    const changed=materialByName(expected,oldMaterial.name);
    changed.rgba=oracle.rgba;
    shader(changed).inputs['Base Color']=oracle.rgba;
    assert.deepEqual(oracle.material,changed,'actual direct native operation preserves all noncolor shader inputs and ID payload');
    const json=await edit(object,data(oracle.index,oldMaterial.rgba.slice(0,3),rgb));
    assert.equal(json.mesh.name,object);
    assert.equal(json.mesh.materialSlotColorBlock,null);
    assert.deepEqual(json.materialSlotColor,{index:oracle.index,diffuseColor:oracle.rgba});
    const wantedSlots=structuredClone(priorMesh.materialSlotInfo);
    wantedSlots.slots[oracle.index].material.diffuseColor=oracle.rgba;
    assert.deepEqual(json.mesh.materialSlotInfo,wantedSlots);
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    assert.deepEqual(json.mesh.vertices,priorMesh.vertices);
    assert.deepEqual(json.mesh.edges,priorMesh.edges);
    assert.deepEqual(json.mesh.faces,priorMesh.faces);
    assert.deepEqual(json.mesh.tri,priorMesh.tri);
    assert.deepEqual(faceColors(json.mesh),priorRead.map((c,i)=>previousObj.raw[i]===oracle.index?oracle.rgba.slice(0,3):c));
    const bytes=await archive();
    const actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'use same ID and name, save only two RGB values, preserve every other material and mesh');
    if(object===TARGET&&archives.length===1){
      await reject(TARGET,data(1,OLD,[1,1,1]),{status:409,at:initial.revision});
      await reject(TARGET,data(1,OLD,[1,1,1]));
      await reject(TARGET,data(1,NEW,NEW));
      const q=new URLSearchParams({object,map:UV,revision:String(revision),pins:'1'});
      const uv=await local('/api/uv?'+q,{headers:auth});
      const body=await uv.json();
      assert.equal(uv.status,200,JSON.stringify(body).slice(0,440));
      assert.deepEqual(body.faces,o[TARGET].topology.faces.map((face,i)=>({id:i,
        uv:face[1].map(k=>o[TARGET].attributes[UV].values[k]),
        pinned:face[1].map(k=>o[TARGET].attributes['.pn.'+UV].values[k])})));
    }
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

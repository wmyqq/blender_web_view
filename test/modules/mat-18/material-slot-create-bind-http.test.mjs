import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET="MAT18 active empty DATA between occupied rows";
const IMPLICIT="MAT18 one empty DATA with implicit zero raw";
const UNUSED="MAT18 empty active DATA unused by any raw face";
const DUPLICATE="MAT18 new raw slot resolves same existing Material ID";
const CAPPED="MAT18 already 128 valid original slots";
const DONOR="MAT18 other object using source Material";
const EMPTY="MAT18 zero vertices with empty native slot";
const POINT="MAT18 one point with empty native slot";
const LINE="MAT18 one edge with empty native slot";
const NONEMPTY="MAT18 active DATA has a Material";
const OBJECT_NULL="MAT18 active OBJECT with empty effective and data";
const OBJECT_BACKED="MAT18 active OBJECT null but real DATA backing";
const OBJECT_FULL="MAT18 active OBJECT with material";
const OTHER_OBJECT="MAT18 nonactive existing visible OBJECT override";
const SHARED="MAT18 shared original Mesh";
const SHARED_PEER="MAT18 second original Mesh owner";
const LATENT="MAT18 existing hidden Object override pointer";
const LATENT_ID="MAT18 latent material still referenced";
const CUSTOM_REF="MAT18 existing direct Object Material property";
const MESH_DEP="MAT18 native Mesh with external weak driver consumer";
const MESH_WATCH="MAT18 external native driver";
const NO_SLOT="MAT18 target with no material slots";
const LINKED="MAT18 real linked Object";
const LINKED_MESH="MAT18 local Object with linked Mesh";
const LIB_OVERRIDE="MAT18 real Object library override";
const LINKED_OLD="MAT18 has existing linked backing";
const OVERRIDE_OLD="MAT18 has existing overridden backing";
const SIGNED_BAD="MAT18 original invalid negative raw";
const HIGH_BAD="MAT18 original invalid high raw";
const HIDDEN="MAT18 hidden object";
const HIDDEN_FACE="MAT18 hidden face";
const HIDDEN_POINT="MAT18 hidden incident point";
const DIRECT_LOCK="MAT18 direct selection lock";
const COLLECTION_LOCK="MAT18 visible locked collection";
const MODIFIED="MAT18 original modifier stack";
const KEYED="MAT18 existing native shape keys";
const ANIMATED="MAT18 existing object animation";
const CONTROL="MAT18 untouched original active object";
const UV="MAT18 native original active UV";
const EXACT=" 沙黄 e\u0301 🌿 ";
const EXACT_OTHER=" 沙黄 é 🌿 ";
const UNICODE="砂".repeat(21);
const FAKE="MAT18 existing unused fake user material";
const AMBIG="MAT18 same exact local and linked name";
const ONLY_LINKED="MAT18 linked-only name";
const ONLY_OVERRIDE="MAT18 override-only name";
const GP_ONLY="MAT18 native Grease Pencil-only material";
const NEW_EXACT="新建 e\u0301 砂岩";
const NEW_OTHER="新建 é 砂岩";
const NEW_CAP="铜".repeat(21);
const CAP_TARGET="MAT18 budget first existing empty slot";
const CAP_PEER="MAT18 budget remaining empty slot";
const OLD_UNIQUE="MAT18 unrelated existing Material at old slot";


const targets=[
  [TARGET,NEW_EXACT,[.123456789,.3125,.99999997]],
  [IMPLICIT,NEW_OTHER,[.125,.5,.75]],
  [UNUSED,'.Underscore test pure color',[0,1,.5]],
  [DUPLICATE,'MAT18 independent mint in old mixed table',[1,0,0]],
  [CAPPED,NEW_CAP,[.25,.75,.5]],
  [EMPTY,'MAT18 empty mesh opacity check',[0,0,0]],
  [POINT,'MAT18 point only pure white',[1,1,1]],
  [LINE,'MAT18 line only pure color',[.2,.4,.8]],
];
const freshBlank=[NO_SLOT,'MAT18 first blank slot now colored',[.25,.125,.75]];
const denied=[NONEMPTY,OBJECT_NULL,OBJECT_BACKED,OBJECT_FULL,OTHER_OBJECT,SHARED,LATENT,CUSTOM_REF,MESH_DEP,NO_SLOT,
  LINKED,LINKED_MESH,LIB_OVERRIDE,LINKED_OLD,OVERRIDE_OLD,SIGNED_BAD,HIGH_BAD,HIDDEN,HIDDEN_FACE,HIDDEN_POINT,
  DIRECT_LOCK,COLLECTION_LOCK,MODIFIED,KEYED,ANIMATED];
const names=[...targets.map(([ob])=>ob),...denied,SHARED_PEER,DONOR,CONTROL];
const root=path.resolve(process.env.MAT18_APP_ROOT||fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const faultFixture=fileURLToPath(new URL('./fault_after_binding.py',import.meta.url));
const command=(name=NEW_EXACT,index=1,fromCount=4,color=targets[0][2])=>({name,index,fromCount,color});
const block='materialSlotCreateBindBlock';
const summary='materialSlotCreateBind';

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

async function harness(t,createArgs=['create'],{injectAfterNative=false}={}){
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat18-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat18-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const line=log.split('\n').find(s=>s.startsWith('MAT18_NATIVE '));
    assert.ok(line,log);
    return JSON.parse(line.slice('MAT18_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],[createArgs[0],source,...createArgs.slice(1)]);
  let app=root;
  if(injectAfterNative){
    app=path.join(dir,'app-test-copy');
    await fs.cp(path.join(root,'server'),path.join(app,'server'),{recursive:true});
    // Copy the server's external shared JS import closure as well as its own
    // tree. Individual, Active Snap and Geometry Origin import Keep Offset's
    // binary32 primitives; keep the full source import closure and minimal dist entry.
    for(const file of ['src/blend-filename.mjs','src/modules/snap-keep-offset/keep-offset-contract.mjs','src/modules/snap-individual/individual-snap-contract.mjs','src/modules/snap-to-active/active-snap-contract.mjs','src/modules/geometry-origin/geometry-origin-contract.mjs','src/modules/core-21-auto-smooth/auto-smooth-contract.mjs','src/modules/core-21-auto-smooth/auto-smooth-ui.mjs','src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs','src/modules/core-23-origin-to-geometry/origin-to-geometry-contract.mjs','src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs','src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs','dist/index.html']){
      await fs.mkdir(path.dirname(path.join(app,file)),{recursive:true});
      await fs.copyFile(path.join(root,file),path.join(app,file));
    }
    const leaf=path.join(app,'server/modules/mat-18/material_slot_create_bind.py');
    const isolated=await fs.readFile(faultFixture,'utf8');
    assert.ok(isolated.includes('_test_original_set_slot'));
    await fs.appendFile(leaf,'\n'+isolated);
  }
  child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env,stdio:['ignore','pipe','pipe']});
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
  const initial=await state(createArgs[0]==='create-cap'?CAP_TARGET:TARGET);
  const auth={'x-modeler-token':initial.token},headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  const edit=async(object,data,{status=200,op='material_slot_create_bind',at=revision}={})=>{
    const result=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})},status);
    if(status===200)assert.equal(result.revision,++revision);
    return result;
  };
  const archive=async()=>{
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const reopen=async(bytes,targets,mode='inspect')=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,mode,...targets);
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

function named(original,name){
  const m=original.materials.filter(m=>m.id[0]===name);
  assert.equal(m.length,1,name);
  return m[0];
}
function opaqueNativeMaterial(m,expectedName,rgba,meshName){
  assert.deepEqual(m.id,[expectedName,null,false]);
  assert.deepEqual(m.rgba,rgba);
  assert.equal(m.fake,false);
  assert.equal(m.users,1);
  assert.deepEqual(m.owners,[meshName]);
  assert.equal(m.useNodes,true);
  assert.equal(m.nodes.length,2);
  const shader=m.nodes.find(n=>n[1]==='ShaderNodeBsdfPrincipled');
  const output=m.nodes.find(n=>n[1]==='ShaderNodeOutputMaterial');
  assert.ok(shader&&output);
  assert.deepEqual(m.links,[[shader[0],'BSDF',output[0],'Surface']]);
  assert.deepEqual(shader[4]['Base Color'],rgba);
  assert.equal(shader[4].Alpha,1);
  assert.equal(shader[4].Roughness,.5);
  assert.equal(shader[4].Metallic,0);
}

test('MAT-18: allocate exactly one opaque native Material in the current empty DATA slot, with full archive evidence',{
  timeout:175000,
},async t=>{
  const h=await harness(t);
  const {source,library,initial,auth,headers,state,archive,reopen,stamp,json,edit,reject,witness}=h;
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names),o=original.objects;
  const native=witness(source,'matrix');
  const initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes,names),original);
  assert.equal(NEW_EXACT.normalize('NFC'),NEW_OTHER);
  assert.notEqual(NEW_EXACT,NEW_OTHER);
  assert.equal(Buffer.byteLength(NEW_CAP,'utf8'),63);
  assert.ok(!original.materials.find(m=>m.id[0]===NEW_EXACT||m.id[0]===NEW_OTHER));
  const sourceMaterial=named(original,EXACT);
  assert.equal(sourceMaterial.useNodes,true);
  assert.equal(sourceMaterial.nodes.length,3);
  assert.deepEqual(sourceMaterial.rgba,[.125,.625,.25,.875]);
  const existingFake=named(original,FAKE);
  assert.equal(existingFake.users,1);assert.equal(existingFake.fake,true);
  assert.ok(named(original,GP_ONLY).isGp);
  assert.ok(named(original,ONLY_LINKED).id[1]);
  assert.equal(named(original,ONLY_OVERRIDE).id[2],true);
  assert.equal(original.materials.filter(m=>m.id[0]===AMBIG).length,2);
  assert.equal(o[TARGET].activeIndex,1);
  assert.deepEqual(o[TARGET].slots[1],[1,'DATA',null]);
  assert.deepEqual(o[TARGET].slots[3],[3,'OBJECT',null]);
  assert.ok(o[TARGET].data[3],'keep a different empty OBJECT slot with real local DATA backing');
  assert.deepEqual(o[TARGET].raw,[0,1,2,1,3]);
  assert.deepEqual(o[DONOR].slots[1],[1,'DATA',sourceMaterial.id]);
  assert.equal(o[IMPLICIT].attrs.material_index,undefined);
  assert.equal(o[CAPPED].slots.length,128);
  assert.equal(o[CAPPED].activeIndex,127);
  assert.deepEqual(o[EMPTY].attrs.material_index.values,[]);
  assert.equal(o[POINT].points.length,1);
  assert.equal(o[LINE].edges.length,1);
  assert.deepEqual(o[OBJECT_NULL].slots[1],[1,'OBJECT',null]);
  assert.deepEqual(o[OBJECT_BACKED].slots[1],[1,'OBJECT',null]);
  assert.ok(o[OBJECT_BACKED].data[1]);
  assert.deepEqual(o[OBJECT_FULL].slots[1],[1,'OBJECT',sourceMaterial.id]);
  assert.deepEqual(o[OTHER_OBJECT].slots[0],[0,'OBJECT',sourceMaterial.id]);
  assert.deepEqual(o[OTHER_OBJECT].slots[1],[1,'DATA',null]);
  assert.deepEqual(o[LATENT].directMaterialRefs,[[LATENT_ID,null,false,1]]);
  assert.deepEqual(o[CUSTOM_REF].directMaterialRefs,[[...sourceMaterial.id,1]]);
  assert.equal(o[MESH_DEP].meshUsers,1);
  assert.deepEqual(o[MESH_DEP].meshOwners,[MESH_DEP,MESH_WATCH].sort());
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[COLLECTION_LOCK].visible,true);
  assert.equal(o[COLLECTION_LOCK].selectable,false);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh[block],null);
  assert.deepEqual(initial.mesh.materialSlotInfo,infoFor(o[TARGET],original.materials));
  const donorView=renderSnapshot((await state(DONOR)).mesh);

  for(const object of denied){
    const v=(await state(object)).mesh, old=o[object];
    assert.ok(v[block],object);
    const err=await reject(object,command(NEW_EXACT,old.slots.length?old.activeIndex:0,old.slots.length||1));
    if([SIGNED_BAD,HIGH_BAD].includes(object))assert.match(err.error,/负数|越界/);
    if([LATENT,CUSTOM_REF,OTHER_OBJECT,MESH_DEP].includes(object))assert.match(err.error,/引用|覆盖/);
    if([LINKED_OLD,OVERRIDE_OLD].includes(object))assert.match(err.error,/链接|覆盖/);
  }
  for(const name of [OLD_UNIQUE,FAKE,AMBIG,ONLY_LINKED,ONLY_OVERRIDE,GP_ONLY]){
    assert.match((await reject(TARGET,command(name))).error,/同名/);
  }
  for(const name of ['',null,true,0,{},[],NEW_CAP+'a','bad\u0000name','bad\u0085name','\ud800',' left','right ','\u00a0name','name\u3000']){
    await reject(TARGET,command(name));
  }
  for(const invalid of [command(NEW_EXACT,-1),command(NEW_EXACT,1.5),command(NEW_EXACT,'1'),command(NEW_EXACT,null),
    command(NEW_EXACT,true),command(NEW_EXACT,5),command(NEW_EXACT,3),command(NEW_EXACT,0),command(NEW_EXACT,1,3),
    command(NEW_EXACT,1,0),command(NEW_EXACT,1,129),command(NEW_EXACT,1,'4'),command(NEW_EXACT,1,true),
    command(NEW_EXACT,1,3.5),{name:NEW_EXACT,index:1,fromCount:4},
    {...command(),force:true},{...command(),link:'OBJECT'},{}]){
    await reject(TARGET,invalid);
  }
  for(const color of [null,true,{},'blue',[],[.5],[.5,.5],[.5,.5,.5,.5],[1,0,-.000001],[1.0000001,0,1],
    [0,'0',1],[0,true,1],[NaN,0,1],[Infinity,0,1]]){
    await reject(TARGET,command(NEW_EXACT,1,4,color));
  }
  await reject(TARGET+' ',command());
  assert.deepEqual(await reopen(await archive(),names),original,'failed requests leave no new or auto-suffixed Material');
  const beforePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.match(preview.mesh[block],/预览/);
  assert.deepEqual(await stamp(),beforePreview);

  const checkpoints=[initialBytes];
  let previous=original;
  for(const [object,name,color] of [...targets,freshBlank]){
    if(object===NO_SLOT){
      const prior=previous.objects[object];
      assert.equal(prior.slots.length,0);
      assert.deepEqual(prior.raw,[0,0]);
      assert.equal(prior.attrs.material_index,undefined);
      const before=(await state(object)).mesh;
      const added=await edit(object,{fromCount:0,fromIndex:null},{op:'material_slot_add_empty'});
      assert.deepEqual(added.materialSlotEmptyAdd,{index:0,count:1,link:'DATA'});
      assert.deepEqual(renderSnapshot(added.mesh),renderSnapshot(before));
      const staged=structuredClone(previous);
      staged.objects[object].slots=[[0,'DATA',null]];staged.objects[object].data=[null];
      staged.objects[object].activeIndex=0;
      const bytes=await archive();
      assert.deepEqual(await reopen(bytes,names),staged);
      checkpoints.push(bytes);previous=staged;
      assert.deepEqual((await selectedFaces(h,object,0)).ids,[0,1]);
    }
    const old=previous.objects[object],i=old.activeIndex,count=old.slots.length;
    const before=(await state(object)).mesh;
    assert.equal(before[block],null,object);
    const expected=structuredClone(previous);
    const oracle=native[object],material=oracle.material;
    const updated=expected.objects[object];
    opaqueNativeMaterial(material,name,[...color.map(Math.fround),1],old.meshName);
    updated.data[i]=material.id;
    updated.slots[i]=[i,'DATA',material.id];
    const beforeMesh=renderSnapshot(before);
    assert.deepEqual(oracle.summary,{index:i,name,diffuseColor:material.rgba});
    assert.deepEqual(oracle.faceIds,old.raw.flatMap((v,j)=>v===i?[j]:[]));
    const result=await edit(object,command(name,i,count,color));
    assert.deepEqual(result[summary],oracle.summary);
    assert.equal(result.mesh.name,object);
    assert.deepEqual(result.objectSelection,initial.objectSelection);
    assert.deepEqual(result.mesh.materialSlotInfo,infoFor(updated,[...expected.materials,material]));
    assert.ok(result.mesh[block],'the slot has become occupied, no replacements allowed');
    const colors=beforeMesh.colors.map((oldColor,j)=>old.raw[j]===i?material.rgba.slice(0,3):oldColor);
    assert.deepEqual(renderSnapshot(result.mesh),{...beforeMesh,colors},'only faces already referencing this slot show the new native color');
    if(old.faces.length)assert.deepEqual((await selectedFaces(h,object,i)).ids,oracle.faceIds);
    const bytes=await archive(),actual=await reopen(bytes,names);
    assert.deepEqual(actual.objects,expected.objects);
    const newMaterial=named(actual,name);
    assert.deepEqual(newMaterial,material,'native default shader, exact opaque parameters and one Mesh owner');
    assert.deepEqual(actual.materials.filter(m=>m.id[0]!==name),expected.materials,'all prior Materials and ownership retained');
    assert.equal(actual.materials.length,expected.materials.length+1);
    checkpoints.push(bytes);previous=actual;
    if(object===TARGET){
      await reject(object,command(),{status:409,at:initial.revision});
      await reject(object,command('MAT18 may not replace the occupied slot'));
      await reject(IMPLICIT,command(name,0,1,color)); // exact repeat refused at a different vacant slot
      assert.deepEqual(renderSnapshot((await state(DONOR)).mesh),donorView);
      const uv=new URLSearchParams({object,map:UV,revision:h.revision(),pins:'1'});
      assert.deepEqual((await json('/api/uv?'+uv,{headers:auth})).faces,old.faces.map((face,id)=>({
        id,uv:face[1].map(k=>old.attrs[UV].values[k]),pinned:face[1].map(k=>old.attrs['.pn.'+UV].values[k]),
      })));
    }
  }
  for(const bytes of checkpoints.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),original);
  for(const bytes of checkpoints.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

test('MAT-18: 4095 retained native Materials may reach 4096, then further allocation is blocked',{
  timeout:100000,
},async t=>{
  const h=await harness(t,['create-cap','4095']);
  const {source,initial,state,archive,witness,reject,edit,reopen}=h;
  const sourceBytes=await fs.readFile(source),initialBytes=await archive();
  const name='MAT18 exactly final authorized Material ID';
  const inspect=bytes=>reopen(bytes,[name],'inspect-cap');
  const base=witness(source,'inspect-cap',name);
  assert.equal(base.materialCount,4095);
  assert.equal(base.special,null);
  assert.deepEqual(await inspect(initialBytes),base);
  assert.equal(initial.mesh[block],null);
  assert.equal((await state(CAP_PEER)).mesh[block],null);
  const color=[.125,.25,.5];
  const change=await edit(CAP_TARGET,command(name,0,1,color));
  assert.deepEqual(change[summary],{index:0,name,diffuseColor:[...color,1]});
  const bytes=await archive(),after=await inspect(bytes);
  assert.equal(after.materialCount,4096);
  const expected=structuredClone(base.target);
  expected.data=[[name,null,false]];expected.slots=[[0,'DATA',[name,null,false]]];
  assert.deepEqual(after.target,expected);
  assert.deepEqual(after.peer,base.peer);
  opaqueNativeMaterial(after.special,name,[...color,1],after.target.meshName);
  const peer=(await state(CAP_PEER)).mesh;
  assert.match(peer[block],/4096/);
  const refusal=await reject(CAP_PEER,command('MAT18 forbidden 4097th Material',0,1));
  assert.match(refusal.error,/4096/);
  assert.deepEqual(await inspect(await archive()),after);
  await edit(CAP_TARGET,{},{op:'undo'});
  assert.deepEqual(await archive(),initialBytes);
  assert.equal((await state(CAP_PEER)).mesh[block],null);
  await edit(CAP_TARGET,{},{op:'redo'});
  assert.deepEqual(await archive(),bytes);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
});

test('MAT-18: an injected fault after confirmed native binding leaves no pointer, orphan, archive or journal entry',{
  timeout:95000,
},async t=>{
  const h=await harness(t,['create'],{injectAfterNative:true});
  const {source,archive,stamp,reopen,reject,edit,witness}=h;
  const sourceBytes=await fs.readFile(source);
  const checks=[TARGET,DONOR,CONTROL];
  const before=await stamp(),original=witness(source,'inspect',...checks);
  const exact='MAT18 induced fault after native pointer';
  const failure=await reject(TARGET,command(exact));
  assert.match(failure.error,/confirmed native pointer cleared and new ID removed before worker recovery/);
  assert.deepEqual(await stamp(),before);
  assert.deepEqual(await reopen(await archive(),checks),original);
  const success=await edit(TARGET,command('MAT18 valid retry after cleanup'));
  assert.equal(success.revision,before.revision+1);
  const saved=await reopen(await archive(),checks);
  assert.ok(!saved.materials.some(m=>m.id[0]===exact));
  assert.equal(saved.materials.length,original.materials.length+1);
  assert.equal(saved.objects[TARGET].slots[1][2][0],'MAT18 valid retry after cleanup');
  await edit(TARGET,{},{op:'undo'});
  assert.deepEqual(await archive(),before.bytes);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET="MAT17 active empty DATA between occupied rows";
const IMPLICIT="MAT17 one empty DATA with implicit zero raw";
const UNUSED="MAT17 empty active DATA unused by any raw face";
const DUPLICATE="MAT17 new raw slot resolves same existing Material ID";
const CAPPED="MAT17 already 128 valid original slots";
const DONOR="MAT17 other object using source Material";
const EMPTY="MAT17 zero vertices with empty native slot";
const POINT="MAT17 one point with empty native slot";
const LINE="MAT17 one edge with empty native slot";
const NONEMPTY="MAT17 active DATA has a Material";
const OBJECT_NULL="MAT17 active OBJECT with empty effective and data";
const OBJECT_BACKED="MAT17 active OBJECT null but real DATA backing";
const OBJECT_FULL="MAT17 active OBJECT with material";
const OTHER_OBJECT="MAT17 nonactive existing visible OBJECT override";
const SHARED="MAT17 shared original Mesh";
const SHARED_PEER="MAT17 second original Mesh owner";
const LATENT="MAT17 existing hidden Object override pointer";
const LATENT_ID="MAT17 latent material still referenced";
const CUSTOM_REF="MAT17 existing direct Object Material property";
const MESH_DEP="MAT17 native Mesh with external weak driver consumer";
const MESH_WATCH="MAT17 external native driver";
const NO_SLOT="MAT17 target with no material slots";
const LINKED="MAT17 real linked Object";
const LINKED_MESH="MAT17 local Object with linked Mesh";
const LIB_OVERRIDE="MAT17 real Object library override";
const LINKED_OLD="MAT17 has existing linked backing";
const OVERRIDE_OLD="MAT17 has existing overridden backing";
const SIGNED_BAD="MAT17 original invalid negative raw";
const HIGH_BAD="MAT17 original invalid high raw";
const HIDDEN="MAT17 hidden object";
const HIDDEN_FACE="MAT17 hidden face";
const HIDDEN_POINT="MAT17 hidden incident point";
const DIRECT_LOCK="MAT17 direct selection lock";
const COLLECTION_LOCK="MAT17 visible locked collection";
const MODIFIED="MAT17 original modifier stack";
const KEYED="MAT17 existing native shape keys";
const ANIMATED="MAT17 existing object animation";
const CONTROL="MAT17 untouched original active object";
const UV="MAT17 native original active UV";
const EXACT=" 沙黄 e\u0301 🌿 ";
const EXACT_OTHER=" 沙黄 é 🌿 ";
const UNICODE="砂".repeat(21);
const FAKE="MAT17 existing unused fake user material";
const AMBIG="MAT17 same exact local and linked name";
const ONLY_LINKED="MAT17 linked-only name";
const ONLY_OVERRIDE="MAT17 override-only name";
const GP_ONLY="MAT17 native Grease Pencil-only material";
const CATALOG_PREFIX="ZZ MAT17 catalog truncation ";


const targets=[[TARGET,EXACT],[IMPLICIT,EXACT_OTHER],[UNUSED,FAKE],[DUPLICATE,EXACT],
  [CAPPED,UNICODE],[EMPTY,FAKE],[POINT,UNICODE],[LINE,EXACT]];
const denied=[NONEMPTY,OBJECT_NULL,OBJECT_BACKED,OBJECT_FULL,OTHER_OBJECT,SHARED,LATENT,CUSTOM_REF,MESH_DEP,NO_SLOT,
  LINKED,LINKED_MESH,LIB_OVERRIDE,LINKED_OLD,OVERRIDE_OLD,SIGNED_BAD,HIGH_BAD,HIDDEN,HIDDEN_FACE,HIDDEN_POINT,
  DIRECT_LOCK,COLLECTION_LOCK,MODIFIED,KEYED,ANIMATED];
const names=[...targets.map(([object])=>object),...denied,SHARED_PEER,DONOR,CONTROL];
const root=path.resolve(process.env.MAT17_APP_ROOT||fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(name=EXACT,index=1,fromCount=4)=>({name,index,fromCount});
const block='materialSlotBindBlock';
const summary='materialSlotBind';
const route='/api/material-library-bind';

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
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat17-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat17-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const line=log.split('\n').find(s=>s.startsWith('MAT17_NATIVE '));
    assert.ok(line,log);
    return JSON.parse(line.slice('MAT17_NATIVE '.length));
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
  const edit=async(object,data,{status=200,op='material_slot_bind',at=revision}={})=>{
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

test('MAT-17: bind one exact existing Material to an empty active native DATA slot, with full archive evidence',{
  timeout:175000,
},async t=>{
  const h=await harness(t);
  const {source,library,initial,auth,headers,state,archive,reopen,stamp,json,edit,reject,witness}=h;
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names),o=original.objects;
  const native=witness(source,'matrix');
  const initialBytes=await archive();
  const catalog=(object,q='',{status=200,at=h.revision(),requestHeaders=auth}={})=>
    json(route+'?'+new URLSearchParams({object,revision:String(at),q}),{headers:requestHeaders},status);
  assert.deepEqual(await reopen(initialBytes,names),original);
  const beforeCatalog=await stamp();
  const all=await catalog(TARGET);
  assert.equal(all.revision,initial.revision);
  assert.equal(all.object,TARGET);
  assert.equal(all.q,'');
  assert.equal(all.block,null);
  assert.equal(all.truncated,true);
  assert.equal(all.materials.length,128);
  const many=await catalog(TARGET,CATALOG_PREFIX);
  assert.equal(many.truncated,true);
  assert.deepEqual(many.materials,Array.from({length:128},(_,i)=>({name:CATALOG_PREFIX+String(i).padStart(3,'0')})));
  assert.ok(all.materials.every(row=>Object.keys(row).join(',')==='name'),'only names, not paths or shader data');
  assert.ok(all.materials.some(m=>m.name===EXACT)&&all.materials.some(m=>m.name===EXACT_OTHER));
  for(const excluded of [AMBIG,ONLY_LINKED,ONLY_OVERRIDE,GP_ONLY]){
    assert.ok(!all.materials.some(m=>m.name===excluded));
    assert.deepEqual((await catalog(TARGET,excluded)).materials,[]);
  }
  assert.deepEqual((await catalog(TARGET,EXACT)).materials,[{name:EXACT}]);
  assert.deepEqual((await catalog(TARGET,EXACT_OTHER)).materials,[{name:EXACT_OTHER}]);
  assert.deepEqual((await catalog(TARGET,UNICODE)).materials,[{name:UNICODE}]);
  assert.deepEqual((await catalog(TARGET,FAKE.toLowerCase())).materials,[]);
  assert.ok((await catalog(NONEMPTY)).block);
  assert.ok((await catalog(OBJECT_NULL)).block);
  assert.ok((await catalog(SHARED)).block);
  assert.equal((await catalog(CAPPED,UNICODE)).block,null,'binding does not add more than 128 slots');
  await catalog(TARGET,'',{status:403,requestHeaders:{}});
  const foreign={...auth,origin:'https://unrelated.invalid'};
  await catalog(TARGET,'',{status:403,requestHeaders:foreign});
  await catalog(TARGET,UNICODE+'a',{status:400});
  await catalog(TARGET,'bad\u0000query',{status:400});
  await json(route+'?'+new URLSearchParams({object:TARGET,revision:initial.revision}),{headers:auth},400);
  await json(route+'?'+new URLSearchParams({object:TARGET,revision:initial.revision,q:'x'})+'&q=y',{headers:auth},400);
  await catalog(TARGET+' ','',{status:422});
  assert.deepEqual(await stamp(),beforeCatalog);
  const exactMaterial=original.materials.find(m=>key(m.id)===key([EXACT,null,false]));
  const ambig=original.materials.filter(m=>m.id[0]===AMBIG);
  assert.equal(ambig.length,2);
  assert.ok(ambig.some(m=>m.id[1])&&ambig.some(m=>!m.id[1]));
  const fake=original.materials.find(m=>m.id[0]===FAKE);
  assert.equal(fake.users,1);assert.equal(fake.fake,true);
  assert.equal(EXACT.normalize('NFC'),EXACT_OTHER);
  assert.notEqual(EXACT,EXACT_OTHER);
  assert.notDeepEqual(exactMaterial.rgba,original.materials.find(m=>m.id[0]===EXACT_OTHER).rgba);
  assert.deepEqual(exactMaterial.rgba,[.125,.625,.25,.875]);
  assert.equal(Buffer.byteLength(UNICODE,'utf8'),63);
  assert.equal(o[TARGET].activeIndex,1);
  assert.deepEqual(o[TARGET].slots[1],[1,'DATA',null]);
  assert.deepEqual(o[TARGET].raw,[0,1,2,1,3]);
  assert.deepEqual(o[DUPLICATE].slots[0],[0,'DATA',exactMaterial.id]);
  assert.deepEqual(o[DONOR].slots[1],[1,'DATA',exactMaterial.id]);
  assert.equal(o[IMPLICIT].attrs.material_index,undefined);
  assert.equal(o[CAPPED].slots.length,128);
  assert.equal(o[CAPPED].activeIndex,127);
  assert.deepEqual(o[EMPTY].attrs.material_index.values,[]);
  assert.equal(o[POINT].points.length,1);
  assert.equal(o[LINE].edges.length,1);
  assert.deepEqual(o[OBJECT_NULL].slots[1],[1,'OBJECT',null]);
  assert.deepEqual(o[OBJECT_BACKED].slots[1],[1,'OBJECT',null]);
  assert.ok(o[OBJECT_BACKED].data[1]);
  assert.deepEqual(o[OBJECT_FULL].slots[1],[1,'OBJECT',exactMaterial.id]);
  assert.deepEqual(o[OTHER_OBJECT].slots[0],[0,'OBJECT',exactMaterial.id]);
  assert.deepEqual(o[OTHER_OBJECT].slots[1],[1,'DATA',null]);
  assert.ok(original.materials.find(m=>m.id[0]===GP_ONLY).isGp);
  assert.ok(o[LATENT].slots.every(s=>s[1]==='DATA'&&s[2]?.[0]!==LATENT_ID));
  assert.deepEqual(o[LATENT].directMaterialRefs,[[LATENT_ID,null,false,1]]);
  assert.deepEqual(o[CUSTOM_REF].directMaterialRefs,[[...exactMaterial.id,1]]);
  assert.equal(o[MESH_DEP].meshUsers,1);
  assert.deepEqual(o[MESH_DEP].meshOwners,[MESH_WATCH,MESH_DEP].sort());
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[COLLECTION_LOCK].visible,true);
  assert.equal(o[COLLECTION_LOCK].selectable,false);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh[block],null);
  assert.deepEqual(initial.mesh.materialSlotInfo,infoFor(o[TARGET],original.materials));
  const donorView=renderSnapshot((await state(DONOR)).mesh);
  const context=await state(CONTROL);
  assert.deepEqual(faceColors(context.context.find(x=>x.name===DONOR)),donorView.colors);

  for(const object of denied){
    const v=(await state(object)).mesh, old=o[object];
    assert.ok(v[block],object);
    if(!old.slots.length)await reject(object,command(EXACT,0,1));
    else {
      const err=await reject(object,command(EXACT,old.activeIndex,old.slots.length));
      if([SIGNED_BAD,HIGH_BAD].includes(object))assert.match(err.error,/负数|越界/);
      if([LATENT,CUSTOM_REF,OTHER_OBJECT,MESH_DEP].includes(object))assert.match(err.error,/引用|覆盖/);
      if([LINKED_OLD,OVERRIDE_OLD].includes(object))assert.match(err.error,/链接|覆盖/);
    }
  }
  for(const name of ['',null,true,0,{},[],EXACT.trim(),EXACT.slice(0,-1),UNICODE+'a','bad\u0000name','\ud800',
    FAKE.toLowerCase(),AMBIG,ONLY_LINKED,ONLY_OVERRIDE,GP_ONLY,'MAT17 not an existing Material']){
    await reject(TARGET,command(name));
  }
  for(const invalid of [command(EXACT,-1),command(EXACT,3.5),command(EXACT,'1'),command(EXACT,null),command(EXACT,true),
    command(EXACT,5),command(EXACT,3),command(EXACT,0),command(EXACT,1,3),command(EXACT,1,0),
    command(EXACT,1,129),command(EXACT,1,'4'),command(EXACT,1,true),command(EXACT,1,3.5),
    {name:EXACT,index:1},{name:EXACT,fromCount:4},{index:1,fromCount:4},
    {...command(),force:true},{...command(),link:'OBJECT'},{}]){
    await reject(TARGET,invalid);
  }
  await reject(TARGET+' ',command());
  assert.deepEqual(await reopen(await archive(),names),original);

  const beforePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.match(preview.mesh[block],/预览/);
  assert.deepEqual(await stamp(),beforePreview);

  const checkpoints=[initialBytes];
  let previous=original;
  for(const [object,name] of [...targets,[NO_SLOT,EXACT]]){
    if(object===NO_SLOT){
      const prior=previous.objects[object];
      assert.equal(prior.slots.length,0);
      assert.deepEqual(prior.raw,[0,0]);assert.equal(prior.attrs.material_index,undefined);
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
      assert.equal((await catalog(object,EXACT)).block,null);
      assert.deepEqual((await selectedFaces(h,object,0)).ids,[0,1]);
    }
    const old=previous.objects[object], i=old.activeIndex, count=old.slots.length;
    const before=(await state(object)).mesh;
    assert.equal(before[block],null,object);
    const expected=structuredClone(previous);
    const material=expected.materials.find(m=>key(m.id)===key([name,null,false]));
    const updated=expected.objects[object];
    updated.data[i]=material.id;
    updated.slots[i]=[i,'DATA',material.id];
    material.users++;
    const oracle=native[object];
    const beforeMesh=renderSnapshot(before);
    assert.deepEqual(oracle,{index:i,name,users:material.users,faceIds:old.raw.flatMap((x,j)=>x===i?[j]:[])});
    const result=await edit(object,command(name,i,count));
    assert.deepEqual(result[summary],{index:i,name});
    assert.equal(result.mesh.name,object);
    assert.deepEqual(result.objectSelection,initial.objectSelection);
    assert.deepEqual(result.mesh.materialSlotInfo,infoFor(updated,expected.materials));
    assert.ok(result.mesh[block], 'the just-bound slot is now occupied');
    const now=renderSnapshot(result.mesh);
    const wantedColors=beforeMesh.colors.map((color,j)=>old.raw[j]===i?material.rgba.slice(0,3):color);
    assert.deepEqual(now,{...beforeMesh,colors:wantedColors},'only original faces referencing the bound slot are recolored');
    if(old.faces.length)assert.deepEqual((await selectedFaces(h,object,i)).ids,oracle.faceIds);
    const bytes=await archive();
    const actual=await reopen(bytes,names);
    assert.deepEqual(actual,expected,'one exact pointer and its native user count, no mutation of the Material or any existing primitive');
    checkpoints.push(bytes);previous=actual;
    if(object===TARGET){
      await reject(object,command(),{status:409,at:initial.revision});
      await catalog(object,'',{status:409,at:initial.revision});
      const occupied=await catalog(object,EXACT);
      assert.ok(occupied.block);assert.deepEqual(occupied.materials,[]);
      const append=await json('/api/material-library?'+new URLSearchParams({object,revision:h.revision(),q:EXACT}),{headers:auth});
      assert.deepEqual(append.materials,[{name:EXACT}],'separate MAT-09 append catalog remains intact');
      await reject(object,command());
      assert.deepEqual(renderSnapshot((await state(DONOR)).mesh),donorView);
      assert.deepEqual(faceColors((await state(CONTROL)).context.find(x=>x.name===DONOR)),donorView.colors);
      const uv=new URLSearchParams({object,map:UV,revision:String(h.revision()),pins:'1'});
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

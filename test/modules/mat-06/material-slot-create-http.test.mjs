import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='Mat create target with existing slots';
const PEER='Mat create neighboring independent mesh copy';
const FIRST='Mat create first binding on raw zero faces';
const FIRST_EXPLICIT_ZERO='Mat create first binding with existing explicit zero indices';
const EMPTY_GEOMETRY='Mat create completely empty mesh';
const POINTS='Mat create point-only mesh';
const LINES='Mat create line-only mesh';
const LINKED_MAT='Mat create existing linked material on local data';
const FIRST_RAW_BAD='Mat create no slots but nonzero raw face';
const LOW_RAW='Mat create existing slots but negative raw face';
const HI_RAW='Mat create existing slots but out of range raw face';
const SHARED='Mat create shared mesh';
const SHARED_PEER='Mat create second user of shared mesh';
const LINKED='Mat create linked noneditable object';
const LINKED_MESH='Mat create local object with linked data';
const OVERRIDDEN='Mat create library object override';
const HIDDEN='Mat create hidden object';
const HIDDEN_FACE='Mat create hidden face';
const READONLY='Mat create directly unselectable object';
const LOCKED='Mat create visible collection-lock';
const MODIFIED='Mat create existing modifier';
const KEYED='Mat create shape keys';
const ANIMATED='Mat create existing animation';
const CAP='Mat create 127 existing slots';
const FULL='Mat create 128 existing slots';
const CONTROL='Mat create original unrelated active object';
const RED='Original red with shader different than viewport';
const GREEN='Original green data below empty override';
const EXTERNAL='Exact imported linked material collision';
const UNUSED='Existing unused exact local material';
const UNICODE='净'.repeat(21);
const SPACED='有意义  空格 · 原生 材质';
const COL=[.2,.4,.75];
const UV='Original active UV';
const NAMES=[TARGET,PEER,FIRST,FIRST_EXPLICIT_ZERO,EMPTY_GEOMETRY,POINTS,LINES,LINKED_MAT,FIRST_RAW_BAD,LOW_RAW,HI_RAW,SHARED,SHARED_PEER,
  LINKED,LINKED_MESH,OVERRIDDEN,HIDDEN,HIDDEN_FACE,READONLY,LOCKED,CAP,FULL,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const data=(name,color=COL)=>({name,color});
const f32=rgb=>[...rgb.map(Math.fround),1];

function nativeSlotInfo(obj){
  return {slots:obj.slots.map(([i,link,m])=>({
    index:i,link,dataMaterialName:obj.data[i]?.name??null,
    material:m===null?null:{
      name:m.name,diffuseColor:m.rgba,useNodes:m.useNodes,origin:m.override?'OVERRIDE':m.linked?'LINKED':'LOCAL',
    },
  })),activeIndex:obj.slots.length>obj.activeIndex?obj.activeIndex:null,block:null};
}
function sortedMaterials(items){
  // Python native witness sorts Unicode scalar sequences, not locale or grapheme.
  return [...items].sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:Number(a.linked)-Number(b.linked)||Number(a.override)-Number(b.override));
}

test('MAT-06: a new exact-name Principled material appends one DATA slot without changing raw FACE assignments',{
  timeout:145000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat06-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), earlier=path.join(dir,'prior.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat06-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  function witness(file,...args){
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT06_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT06_NATIVE '.length));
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
  const measured=witness(source,'matrix');
  assert.equal(Buffer.byteLength(UNICODE,'utf8'),63);
  assert.equal(measured.duplicateNativeByteLength,57,'native duplicate at length limit silently truncates instead of reliably suffixing');
  assert.equal(measured.exactLinkedDuplicateWouldProduce,EXTERNAL,'native may accept a local duplicate of a library ID');
  assert.equal(measured.existing.index,3);
  assert.equal(measured.first.index,0);
  assert.equal(measured.cap.index,127);
  assert.equal(measured.spaced.material.name,SPACED);
  assert.deepEqual(measured.existing.material.rgba,f32(COL));
  assert.deepEqual(measured.existing.material.base,f32(COL));
  assert.equal(measured.existing.material.alpha,1);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);
  assert.deepEqual(o[TARGET].raw,[0,1,2,1]);
  assert.deepEqual(o[TARGET].raw,o[PEER].raw);
  assert.deepEqual(o[TARGET].attributes,o[PEER].attributes);
  assert.notEqual(o[TARGET].meshName,o[PEER].meshName);
  assert.equal(o[TARGET].activeIndex,1);
  assert.deepEqual(o[TARGET].slots[1],[1,'OBJECT',null]);
  assert.equal(o[TARGET].data[1].name,GREEN);
  assert.equal(o[FIRST].slots.length,0);
  assert.deepEqual(o[FIRST].raw,[0,0,0,0]);
  assert.equal(o[FIRST].attributes.material_index,undefined);
  assert.deepEqual(o[FIRST_EXPLICIT_ZERO].attributes.material_index,{type:'INT',domain:'FACE',values:[0,0,0,0]});
  assert.deepEqual(o[FIRST_RAW_BAD].raw,[0,0,1,0]);
  assert.deepEqual(o[LOW_RAW].raw,[0,-7,2,1]);
  assert.deepEqual(o[HI_RAW].raw,[0,3,2,1]);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[LINKED].linked,true);
  assert.equal(o[LINKED_MESH].linked,false);
  assert.equal(o[LINKED_MESH].meshLinked,true);
  assert.equal(o[OVERRIDDEN].override,true);
  assert.equal(o[LINKED_MAT].slots[1][2].linked,true);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].ownLock,false);
  assert.equal(o[LOCKED].selectable,false);
  assert.ok(original.materials.some(m=>m.name===UNUSED&&m.fakeUser));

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
  assert.equal(initial.mesh.materialSlotCreateBlock,null);
  assert.deepEqual(initial.mesh.materialSlotInfo,nativeSlotInfo(o[TARGET]));
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,input,{status=200,op='material_slot_create',at=revision}={}){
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
  for(const name of [FIRST_RAW_BAD,LOW_RAW,HI_RAW,SHARED,LINKED,LINKED_MESH,OVERRIDDEN,HIDDEN,HIDDEN_FACE,READONLY,LOCKED,
    MODIFIED,KEYED,ANIMATED,FULL]){
    const meta=(await state(name)).mesh;
    const rawValidatedOnSubmit=[FIRST_RAW_BAD,LOW_RAW,HI_RAW].includes(name);
    if(rawValidatedOnSubmit)assert.equal(meta.materialSlotCreateBlock,null,name);
    else assert.ok(meta.materialSlotCreateBlock,name);
    if(Object.hasOwn(o,name))assert.deepEqual(meta.materialSlotInfo,nativeSlotInfo(o[name]));
    const blocked=await reject(name,data('Must leave no orphan material'));
    if(rawValidatedOnSubmit)assert.match(blocked.error,/非零|越界|负数/);
  }
  for(const n of ['', '   ', '\u00a0\u3000\ufeff',' Leading','Trailing ','\ufeffBOM','End nbsp\u00a0', 'bad\nname', 'bad\u0000name','bad\u007fname','bad\u0085name',
    '\ud800','净'.repeat(22), 'x'.repeat(64), true, null, EXTERNAL, UNUSED, RED]){
    await reject(TARGET,data(n));
  }
  for(const c of [[0,0],[0,0,0,1],[-.001,0,.25],[1.001,0,.25],[true,0,.25],['1',0,.25],[null,0,.25],null,
    {r:0,g:0,b:0},[]])await reject(TARGET,data('Must leave no orphan material',c));
  for(const invalid of [{name:'Missing color'},{color:COL},{...data('Added fields'),assign:true}, {}])await reject(TARGET,invalid);
  await reject(TARGET+' ',data('Unknown target cannot create an orphan'));
  assert.deepEqual(await reopen(await archive()),original);

  const beforePreview=await stamp();
  const previewR=await local('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  const preview=await previewR.json();
  assert.equal(previewR.status,200,JSON.stringify(preview).slice(0,440));
  assert.equal(preview.mesh.name,TARGET);
  assert.equal(preview.frame,3);
  assert.match(preview.mesh.materialSlotCreateBlock,/预览/);
  assert.deepEqual(await stamp(),beforePreview);

  const archives=[initialBytes];
  let previous=original;
  const actions=[
    [TARGET,UNICODE,COL,3],
    [FIRST,'首次绑定·低多边形',[1,0,.03125],0],
    [FIRST_EXPLICIT_ZERO,'First binding with existing index layer',[.5,.375,.25],0],
    [CAP,'The one remaining named slot',[0,0,1],127],
    [EMPTY_GEOMETRY,'Empty result',[.125,.25,.375],0],
    [POINTS,'Points result',[.125,.25,.375],0],
    [LINES,'Wire result',[.125,.25,.375],0],
    [LINKED_MAT,SPACED,[0,1,.5],2],
  ];
  for(const [object,name,rgb,index] of actions){
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,name,...rgb.map(String));
    assert.equal(oracle.index,index);
    assert.deepEqual(oracle.raw,previous.objects[object].raw);
    assert.equal(oracle.material.name,name);
    assert.deepEqual(oracle.material.rgba,f32(rgb));
    assert.deepEqual(oracle.material.base,f32(rgb));
    assert.equal(oracle.material.alpha,1);
    const expected=structuredClone(previous);
    const changed=expected.objects[object];
    changed.activeIndex=index;
    changed.activeMat=oracle.material;
    changed.slots.push([index,'DATA',oracle.material]);
    changed.data.push(oracle.material);
    expected.materials=sortedMaterials([...previous.materials,oracle.material]);
    const json=await edit(object,data(name,rgb));
    assert.equal(json.mesh.name,object);
    assert.deepEqual(json.materialSlotCreate,{name,index,diffuseColor:f32(rgb)});
    assert.deepEqual(json.mesh.materialSlotInfo,nativeSlotInfo(changed));
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    if(object===CAP)assert.match(json.mesh.materialSlotCreateBlock,/128/);
    else assert.equal(json.mesh.materialSlotCreateBlock,null);
    const bytes=await archive();
    const actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only one new datablock and one appended DATA slot (now active) can change');
    if(object===TARGET){
      await reject(FIRST,data('Stale new material'),{status:409,at:initial.revision});
      await reject(FIRST,data(UNICODE)); // Across objects, not only the new owning object.
      const q=new URLSearchParams({object,map:UV,revision:String(revision),pins:'1'});
      const uv=await local('/api/uv?'+q,{headers:auth});
      const body=await uv.json();
      assert.equal(uv.status,200,JSON.stringify(body).slice(0,440));
      assert.deepEqual(body.faces,o[TARGET].geometry.faces.map((face,i)=>({id:i,
        uv:face[1].map(k=>o[TARGET].attributes[UV].values[k]),
        pinned:face[1].map(k=>o[TARGET].attributes['.pn.'+UV].values[k])})));
    }
    if(object===CAP)await reject(CAP,data('One slot too many'));
    if(object===FIRST)assert.equal(actual.objects[FIRST].attributes.material_index,undefined);
    archives.push(bytes);
    previous=actual;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),original,'undo removes the new datablock as well as its slot');
  for(const bytes of archives.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

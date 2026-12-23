import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='MAT09 preexisting slots target';
const FIRST='MAT09 first binding';
const FIRST_ZERO='MAT09 first binding with explicit raw zeros';
const PURE_TARGET='MAT09 newly shares one simple material';
const PURE_DONOR='MAT09 initially exclusive simple material donor';
const DONOR='MAT09 complex original untouched donor';
const EMPTY_TARGET='MAT09 empty recipient mesh';
const POINTS='MAT09 points recipient';
const LINES='MAT09 lines recipient';
const NAN_TARGET='MAT09 receives original non-finite swatch';
const LOW_RAW='MAT09 old negative raw';
const HI_RAW='MAT09 old out of range raw';
const NO_SLOT_RAW='MAT09 material-less but nonzero raw';
const SHARED='MAT09 shared recipient';
const SHARED_PEER='MAT09 recipient second mesh user';
const LINKED_DEST='MAT09 local noneditable linked mesh';
const FULL='MAT09 already 128 slots';
const CAP='MAT09 exactly 127 existing';
const LOCKED='MAT09 visible collection forbidden select';
const HIDDEN='MAT09 hidden recipient';
const HIDDEN_FACE='MAT09 hidden element';
const MODIFIED='MAT09 recipient with modifier';
const KEYED='MAT09 recipient with shape keys';
const ANIMATED='MAT09 recipient animated';
const CONTROL='MAT09 unrelated originally active object';
const EXACT=' 砂黄 e\u0301 🌿 ';
const PURE='MAT09 original simple exclusive';
const UNUSED='MAT09 original unused local fake user';
const NAN_MAT='MAT09 existing nonfinite swatch';
const AMBIG='MAT09 exact local and linked ambiguity';
const TWO_LINKS='MAT09 two libraries identical name';
const ONLY_LINKED='MAT09 only linked material';
const ONLY_OVERRIDE='MAT09 only override material';
const UNICODE='砂'.repeat(21);
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const NAMES=[TARGET,FIRST,FIRST_ZERO,PURE_TARGET,PURE_DONOR,DONOR,EMPTY_TARGET,POINTS,LINES,NAN_TARGET,LOW_RAW,HI_RAW,NO_SLOT_RAW,
  SHARED,SHARED_PEER,LINKED_DEST,FULL,CAP,LOCKED,HIDDEN,HIDDEN_FACE,MODIFIED,KEYED,ANIMATED,CONTROL];
const route='/api/material-library';
const data=(name=EXACT,fromCount=2,fromIndex=1)=>({name,fromCount,fromIndex});
const targetMaterial=(scene,name)=>{
  const matches=scene.materials.filter(m=>m.identity[0]===name);
  assert.equal(matches.length,1,name);
  return matches[0];
};
const faceColors=mesh=>{
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
};

async function harness(t,prefix,createArgs=['create']){
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),prefix));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'inspection.blend');
  const lib1=path.join(dir,'mat09-library-1.blend'),lib2=path.join(dir,'mat09-library-2.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT09_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT09_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],createArgs[0]==='create'?['create',source]:[createArgs[0],source,...createArgs.slice(1)]);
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
  const json=async(uri,opts={},status=200)=>{
    const r=await local(uri,opts),result=await r.json();
    assert.equal(r.status,status,JSON.stringify({uri,status:r.status,result}).slice(0,640));
    return result;
  };
  const state=async object=>{
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  };
  const initial=await state(TARGET);
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  const query=(object,q='',at=revision)=>new URLSearchParams({object,revision:String(at),q});
  const read=(object,q='',{status=200,at=revision,headers:opts=auth}={})=>
    json(route+'?'+query(object,q,at),{headers:opts},status);
  const edit=async(object,input,{status=200,op='material_slot_attach',at=revision}={})=>{
    const body=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data:input,revision:at})},status);
    if(status===200)assert.equal(body.revision,++revision);
    return body;
  };
  const archive=async()=>{
    const r=await local('/api/download');assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const stamp=async()=>{
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  };
  const reject=async(object,input,opts={})=>{
    const before=await stamp();
    const result=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return result;
  };
  const reopen=async(bytes,names)=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...names);
  };
  return {source,saved,lib1,lib2,initial,auth,headers,origin,query,read,edit,state,stamp,reject,archive,reopen,witness,json,
    prior:path.join(dir,'prior.blend'),revision:()=>revision};
}

test('MAT-09: exact named reusable original Material catalog and one DATA append preserve project content',{
  timeout:150000,
},async t=>{
  const h=await harness(t,'blender-mat09-');
  const {initial,source,lib1,lib2,prior,witness,archive,reopen,read,edit,reject,state,stamp,auth,headers,origin,json,query}=h;
  const [sourceBytes,library1,library2]=await Promise.all([source,lib1,lib2].map(p=>fs.readFile(p)));
  const initialBytes=await archive(), original=witness(source,'inspect',...NAMES);
  assert.deepEqual(await reopen(initialBytes,NAMES),original);
  const o=original.objects,complex=targetMaterial(original,EXACT),pure=targetMaterial(original,PURE);
  const measured=witness(source,'matrix');
  assert.deepEqual(measured.indices,[0,2,3]);
  assert.deepEqual(measured.users,[2,3,4,5]);
  assert.equal(measured.exact,EXACT);
  assert.deepEqual(measured.rawFirst,[0,0,0,0]);
  assert.equal(complex.users,2);
  assert.ok(complex.fake);
  assert.equal(complex.animation.curves[0][2].length,2);
  assert.ok(complex.nodes.some(n=>n[1]==='ShaderNodeTexChecker'));
  assert.deepEqual(o[TARGET].raw,[0,1,0,1]);
  assert.equal(o[TARGET].activeIndex,1);
  assert.deepEqual(o[TARGET].slots[1],[1,'OBJECT',null]);
  assert.ok(o[TARGET].data[1]);
  assert.equal(o[FIRST].attrs.material_index,undefined);
  assert.deepEqual(o[FIRST_ZERO].attrs.material_index,{type:'INT',domain:'FACE',values:[0,0,0,0]});
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].selectable,false);
  assert.equal(o[LINKED_DEST].meshLinked,true);
  assert.equal(o[LINKED_DEST].objLinked,false);
  assert.equal(pure.users,1);
  assert.equal(initial.mesh.materialSlotAttachBlock,null);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal((await state(PURE_DONOR)).mesh.materialSlotColorBlock,null);

  const baseline=await stamp();
  function catalog(q,names,{truncated=false,block=null,object=TARGET,revision=h.revision()}={}){
    return {object,q,revision,materials:names.map(name=>({name})),truncated,block};
  }
  assert.deepEqual(await read(TARGET,EXACT),catalog(EXACT,[EXACT]));
  assert.deepEqual(await read(TARGET,'e\u0301 🌿'),catalog('e\u0301 🌿',[EXACT]));
  assert.deepEqual(await read(TARGET,'é'),catalog('é',['é composed standalone']));
  assert.deepEqual(await read(TARGET,'Witness Case'),catalog('Witness Case',['Witness Case exact']));
  assert.deepEqual(await read(TARGET,'witness case'),catalog('witness case',['witness case lower']));
  assert.deepEqual(await read(TARGET,UNICODE),catalog(UNICODE,[UNICODE]));
  assert.deepEqual(await read(TARGET,UNUSED),catalog(UNUSED,[UNUSED]));
  assert.deepEqual(await read(TARGET,NAN_MAT),catalog(NAN_MAT,[NAN_MAT]));
  for(const q of [AMBIG,TWO_LINKS,ONLY_LINKED,ONLY_OVERRIDE,'definitely missing']){
    assert.deepEqual(await read(TARGET,q),catalog(q,[]));
  }
  const knownTop=Array.from({length:128},(_,i)=>'Catalog Witness '+String(i).padStart(3,'0'));
  assert.deepEqual(await read(TARGET,'Catalog Witness '),catalog('Catalog Witness ',knownTop,{truncated:true}));
  assert.deepEqual(await read(TARGET,'Catalog Witness 134'),catalog('Catalog Witness 134',['Catalog Witness 134']));
  const all=await read(TARGET,'');
  assert.equal(all.materials.length,128);
  assert.equal(all.truncated,true);
  assert.equal(all.block,null);
  assert.ok(all.materials.every(x=>Object.keys(x).length===1&&typeof x.name==='string'));
  assert.deepEqual(await read(FIRST,EXACT),catalog(EXACT,[EXACT],{object:FIRST}));
  await read(TARGET,EXACT,{headers:{...auth,origin}});
  await read(TARGET,EXACT,{status:403,headers:{}});
  await read(TARGET,EXACT,{status:403,headers:{'x-modeler-token':'incorrect'}});
  await read(TARGET,EXACT,{status:403,headers:{...auth,origin:'https://example.com'}});
  for(const q of ['x'.repeat(64),'砂'.repeat(22),'x\u0000y'])await read(TARGET,q,{status:400});
  for(const object of ['','x'.repeat(257),'x\u0000y'])await read(object,EXACT,{status:400});
  for(const at of ['', '-1','00','1.0','1e2','9007199254740992'])await read(TARGET,EXACT,{at,status:400});
  await read(TARGET+' ',EXACT,{status:422});
  for(const key of ['object','q','revision']){
    const none=query(TARGET,EXACT);
    none.delete(key);
    await json(route+'?'+none,{headers:auth},400);
    const duplicate=query(TARGET,EXACT);
    duplicate.append(key,duplicate.get(key));
    await json(route+'?'+duplicate,{headers:auth},400);
  }
  const extra=query(TARGET,EXACT);
  extra.set('sort','name');
  await json(route+'?'+extra,{headers:auth},400);
  await json(route+'?'+query(TARGET,EXACT),{method:'POST',headers},405);
  assert.deepEqual(await stamp(),baseline,'catalogue reads cannot change history/selection or archive');
  for(const object of [SHARED,LINKED_DEST,FULL,LOCKED,HIDDEN,HIDDEN_FACE,MODIFIED,KEYED,ANIMATED]){
    const v=await state(object);
    assert.ok(v.mesh.materialSlotAttachBlock,object);
    const reply=await read(object,EXACT);
    assert.equal(typeof reply.block,'string');
    assert.deepEqual(reply,catalog(EXACT,[],{object,block:reply.block}));
    await reject(object,data(EXACT,v.mesh.materialSlotInfo.slots.length,v.mesh.materialSlotInfo.activeIndex));
  }
  for(const [object,fromCount,fromIndex] of [[LOW_RAW,1,0],[HI_RAW,1,0],[NO_SLOT_RAW,0,null]]){
    const result=await reject(object,data(EXACT,fromCount,fromIndex));
    assert.match(result.error,/负数|越界|非零/);
  }
  for(const invalid of [
    data(AMBIG),data(TWO_LINKS),data(ONLY_LINKED),data(ONLY_OVERRIDE),data('absent'),data(EXACT.trim()),
    data(EXACT.normalize('NFC')),data(EXACT.toUpperCase()),data(''),data('砂'.repeat(22)),data('\ud800'),data(null),data(true),
    data(EXACT,1,0),data(EXACT,2,0),data(EXACT,0,null),data(EXACT,2,null),data(EXACT,0,0),data(EXACT,-1,null),
    data(EXACT,128,0),data(EXACT,'2',1),data(EXACT,2,'1'),data(EXACT,2,true),data(EXACT,2.5,1),data(EXACT,2,2),
    {fromCount:2,fromIndex:1},{name:EXACT,fromIndex:1},{name:EXACT,fromCount:2},
    {...data(),color:[0,1,0]},{...data(),assign:true},
  ])await reject(TARGET,invalid);
  await reject(TARGET+' ',data());
  assert.deepEqual(await reopen(await archive(),NAMES),original);

  const prePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh.materialSlotAttachBlock,/预览/);
  assert.deepEqual(await stamp(),prePreview);

  const archives=[initialBytes];
  let previous=original;
  const actions=[[TARGET,EXACT],[TARGET,EXACT],[FIRST,EXACT],[FIRST_ZERO,UNUSED],[CAP,EXACT],
    [PURE_TARGET,PURE],[NAN_TARGET,NAN_MAT],[EMPTY_TARGET,UNUSED]];
  for(const [object,name] of actions){
    const obj=previous.objects[object], index=obj.slots.length, fromIndex=index?obj.activeIndex:null;
    await fs.writeFile(prior,archives.at(-1));
    const native=witness(prior,'oracle',object,name);
    const prevRead=(await state(object)).mesh;
    const colorsBefore=faceColors(prevRead);
    assert.equal(native.index,index);
    assert.equal(native.name,name);
    const expected=structuredClone(previous);
    const material=targetMaterial(expected,name);
    material.users++;
    assert.deepEqual(native.material,material);
    const changed=expected.objects[object];
    changed.activeIndex=index;
    changed.slots.push([index,'DATA',material.identity]);
    changed.data.push(material.identity);
    const applied=await edit(object,data(name,index,fromIndex));
    assert.equal(applied.mesh.name,object);
    assert.deepEqual(applied.materialSlotAttach,{name,index});
    assert.deepEqual(applied.objectSelection,initial.objectSelection);
    const expectedInfo=structuredClone(prevRead.materialSlotInfo);
    expectedInfo.activeIndex=index;
    expectedInfo.slots.push({index,link:'DATA',dataMaterialName:name,
      material:{name,diffuseColor:material.rgba.every(Number.isFinite)?material.rgba:null,useNodes:material.useNodes,origin:'LOCAL'}});
    assert.deepEqual(applied.mesh.materialSlotInfo,expectedInfo);
    if(index>0)assert.deepEqual(faceColors(applied.mesh),colorsBefore);
    else assert.deepEqual(faceColors(applied.mesh),Array(obj.raw.length).fill(
      material.rgba.slice(0,3).every(Number.isFinite)?material.rgba.slice(0,3):null));
    const bytes=await archive(), actual=await reopen(bytes,NAMES);
    assert.deepEqual(actual,expected,'existing ID, settings, graph, animation, other bindings and whole mesh stay untouched');
    if(object===TARGET&&index===2){
      await read(TARGET,EXACT,{status:409,at:initial.revision});
      await reject(TARGET,data(EXACT,2,1),{status:409,at:initial.revision});
      await reject(TARGET,data(EXACT,2,1)); // latest revision, wrong old slot count/index
      await reject(TARGET,data(EXACT,3,1)); // right count, wrong active index only
      assert.deepEqual(await read(TARGET,EXACT),catalog(EXACT,[EXACT]));
    }
    if(object===FIRST)assert.equal(actual.objects[FIRST].attrs.material_index,undefined);
    if(object===PURE_TARGET){
      for(const x of [PURE_TARGET,PURE_DONOR]){
        assert.match((await state(x)).mesh.materialSlotColorBlock,/共享|一个|引用/);
        await reject(x,{index:0,fromColor:[.125,.375,.625],color:[.75,.125,.375]},{op:'material_slot_color'});
      }
    }
    archives.push(bytes);
    previous=actual;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),NAMES),original);
  assert.equal((await state(PURE_DONOR)).mesh.materialSlotColorBlock,null);
  for(const bytes of archives.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),NAMES),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(lib1),library1);
  assert.deepEqual(await fs.readFile(lib2),library2);
});

test('MAT-09: global scanner accepts 4096 native IDs but refuses a 4097-ID project without partial reads',{
  timeout:80000,
},async t=>{
  const a=await harness(t,'blender-mat09-count-ok-',['create-cap','4096']);
  const b=await harness(t,'blender-mat09-count-block-',['create-cap','4097']);
  const beforeA=await a.stamp(), beforeB=await b.stamp();
  const q='Project scan material 0000';
  assert.deepEqual(await a.read(TARGET,q),{object:TARGET,revision:a.revision(),q,materials:[{name:q}],truncated:false,block:null});
  const result=await b.read(TARGET,q);
  assert.match(result.block,/4096/);
  assert.deepEqual(result,{object:TARGET,revision:b.revision(),q,materials:[],truncated:false,block:result.block});
  assert.match((await b.reject(TARGET,data(q,0,null))).error,/4096/);
  assert.deepEqual(await a.stamp(),beforeA);
  assert.deepEqual(await b.stamp(),beforeB);
});

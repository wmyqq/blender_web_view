import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='MAT15 nonempty backing and clear Object pointers';
const PEER='MAT15 independent peer using the same DATA Material';
const REVERSE='MAT15 nonempty backing initial empty OBJECT';
const EMPTY='MAT15 active original empty DATA slot';
const IMPLICIT='MAT15 original implicit zero indices';
const ZERO_FACES='MAT15 zero-face mesh still has native slot';
const LINKED_BACKING='MAT15 linked Material on original local Mesh';
const OVERRIDE_BACKING='MAT15 override Material on original local Mesh';
const SAME_OVERRIDE='MAT15 current Object pointer same as backing';
const OTHER_OVERRIDE='MAT15 nonactive visible Object override';
const LATENT='MAT15 nonactive hidden Object pointer in DATA row';
const LATENT_ID='MAT15 existing dormant nonactive Object pointer';
const CUSTOM_REF='MAT15 direct Object ID property referencing Material';
const OBJ_DEP='MAT15 Object directly used as parent of independent object';
const OBJ_CONSUMER='MAT15 child object that references slot owner';
const MESH_DEP='MAT15 Mesh referenced by outside weak driver';
const MESH_CONSUMER='MAT15 non-slot Mesh driver observer';
const SHARED='MAT15 shared original Mesh';
const SHARED_PEER='MAT15 additional original Mesh owner';
const LINKED='MAT15 actual linked original Object';
const LINKED_MESH='MAT15 local Object with actual linked Mesh';
const LIB_OVERRIDE='MAT15 actual library object override';
const SIGNED_BAD='MAT15 existing invalid negative raw index';
const HIGH_BAD='MAT15 existing invalid high raw index';
const NO_SLOT='MAT15 object with no existing slots';
const HIDDEN='MAT15 hidden original object';
const HIDDEN_FACE='MAT15 hidden original face';
const HIDDEN_POINT='MAT15 hidden original incident point';
const DIRECT_LOCK='MAT15 original direct selection lock';
const COLLECTION_LOCK='MAT15 original visible collection lock';
const MODIFIED='MAT15 linked DATA Mirror consumer';
const KEYED='MAT15 object with actual shape key';
const ANIMATED='MAT15 original Object animation';
const CONTROL='MAT15 original native active third object';
const UV='Native kept original active UV';
const names=[TARGET,PEER,REVERSE,EMPTY,IMPLICIT,ZERO_FACES,LINKED_BACKING,OVERRIDE_BACKING,
  SAME_OVERRIDE,OTHER_OVERRIDE,LATENT,CUSTOM_REF,OBJ_DEP,OBJ_CONSUMER,MESH_DEP,SHARED,SHARED_PEER,LINKED,LINKED_MESH,
  LIB_OVERRIDE,SIGNED_BAD,HIGH_BAD,NO_SLOT,HIDDEN,HIDDEN_FACE,HIDDEN_POINT,DIRECT_LOCK,COLLECTION_LOCK,MODIFIED,KEYED,ANIMATED,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(index=1,fromLink='DATA',link='OBJECT')=>({index,fromLink,link});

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
  const {materialColors,faces,vertices,edges,tri,surfaceSource}=mesh;
  return {materialColors,faces,vertices,edges,tri,surfaceSource};
}
function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
}

async function harness(t,createArgs=['create']){
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat15-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),prior=path.join(dir,'prior.blend'),saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat15-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const line=log.split('\n').find(s=>s.startsWith('MAT15_NATIVE '));
    assert.ok(line,log);
    return JSON.parse(line.slice('MAT15_NATIVE '.length));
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
  const edit=async(object,data,{status=200,op='material_slot_link_mode',at=revision}={})=>{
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
  return {source,prior,library,initial,auth,headers,json,state,edit,reject,archive,stamp,reopen,witness,revision:()=>revision};
}

test('MAT-15: only the active native linkage bit changes, with preserved Mesh backing and displayed fallback',{
  timeout:170000,
},async t=>{
  const h=await harness(t);
  const {source,library,prior,initial,auth,headers,state,archive,reopen,stamp,json,edit,reject,witness}=h;
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names),o=original.objects;
  const measured=witness(source,'matrix'),initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes,names),original);
  assert.equal(measured.targetToObject.effective,null);
  assert.deepEqual(measured.targetToObject.backing,measured.targetToData.effective);
  assert.equal(measured.emptyToObject.backing,null);
  assert.equal(measured.emptyToData.effective,null);
  assert.equal(measured.meshUsers,1);
  assert.equal(measured.meshOwners.length,2);
  assert.deepEqual(o[TARGET].raw,[0,1,2,3,1]);
  assert.equal(o[TARGET].activeIndex,1);
  assert.equal(o[TARGET].slots[3][1],'OBJECT');
  assert.equal(o[TARGET].slots[3][2],null);
  assert.ok(o[TARGET].data[3]);
  assert.deepEqual(o[TARGET].data[1],o[PEER].data[0]);
  assert.equal(o[TARGET].meshUsers,1);
  assert.notEqual(o[TARGET].meshName,o[PEER].meshName);
  assert.equal(o[REVERSE].slots[0][2],null);
  assert.ok(o[REVERSE].data[0]);
  assert.equal(o[EMPTY].slots[1][2],null);
  assert.equal(o[EMPTY].data[1],null);
  assert.equal(o[IMPLICIT].attrs.material_index,undefined);
  assert.equal(o[LINKED_BACKING].objLinked,false);
  assert.equal(o[LINKED_BACKING].meshLinked,false);
  assert.ok(o[LINKED_BACKING].data[0][1]);
  assert.equal(o[OVERRIDE_BACKING].data[0][2],true);
  assert.deepEqual(o[SAME_OVERRIDE].slots[1][2],o[SAME_OVERRIDE].data[1]);
  assert.ok(o[OTHER_OVERRIDE].slots[1][2]);
  assert.ok(o[LATENT].slots.every(s=>s[1]==='DATA'&&s[2][0]!==LATENT_ID));
  assert.equal(original.materials.find(m=>m.id[0]===LATENT_ID).users,1);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[COLLECTION_LOCK].visible,true);
  assert.equal(o[COLLECTION_LOCK].selectable,false);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);
  assert.equal(initial.mesh.materialSlotLinkModeBlock,null);
  assert.deepEqual(initial.mesh.materialSlotInfo,infoFor(o[TARGET],original.materials));
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  const initialDisplay=faceColors(initial.mesh);
  assert.deepEqual(initialDisplay,[[.125,.375,.625],[.75,.125,.25],Array(3).fill(Math.fround(.8)),[.125,.625,.25],[.75,.125,.25]]);
  const contextBefore=await state(CONTROL);
  const activeAsContext=contextBefore.context.find(x=>x.name===TARGET);
  const evaluatedNeighbor=contextBefore.context.find(x=>x.name===MODIFIED);
  assert.equal(activeAsContext.surfaceSource,'ORIGINAL');
  assert.deepEqual(faceColors(activeAsContext),initialDisplay);
  assert.equal(evaluatedNeighbor.surfaceSource,'EVALUATED');
  assert.equal(evaluatedNeighbor.materialColors.surfaceSource,'EVALUATED');
  assert.ok(faceColors(evaluatedNeighbor).length>o[MODIFIED].faces.length);
  const evaluatedBefore=renderSnapshot((await state(MODIFIED)).mesh.evaluated);

  for(const name of [SAME_OVERRIDE,OTHER_OVERRIDE,LATENT,CUSTOM_REF,OBJ_DEP,MESH_DEP,SHARED,LINKED,LINKED_MESH,LIB_OVERRIDE,
    SIGNED_BAD,HIGH_BAD,NO_SLOT,HIDDEN,HIDDEN_FACE,HIDDEN_POINT,DIRECT_LOCK,COLLECTION_LOCK,MODIFIED,KEYED,ANIMATED]){
    const meta=await state(name), a=o[name];
    assert.ok(meta.mesh.materialSlotLinkModeBlock,name);
    const fromLink=a.slots[a.activeIndex]?.[1]??'DATA';
    const err=await reject(name,command(a.activeIndex,fromLink,fromLink==='DATA'?'OBJECT':'DATA'));
    if([OBJ_DEP,MESH_DEP].includes(name))assert.match(err.error,/直接引用|其他数据/);
    if([LATENT,CUSTOM_REF].includes(name))assert.match(err.error,/直接引用|未显示|覆盖/);
    if([SAME_OVERRIDE,OTHER_OVERRIDE].includes(name))assert.match(err.error,/覆盖|OBJECT/);
    if([SIGNED_BAD,HIGH_BAD].includes(name))assert.match(err.error,/越界|负数/);
  }
  for(const invalid of [
    command(0),command(2),command(3),command(4),command(-1),command(1.25),command('1'),command(true),command(null),
    command(1,'OBJECT','DATA'),command(1,'DATA','DATA'),command(1,'object','DATA'),command(1,'data','OBJECT'),
    command(1,'DATA','object'),command(1,'DATA',' OBJECT'),command(1,'DATA','NONE'),command(1,'DATA',null),
    command(1,'DATA',true),command(1,'DATA',['OBJECT']),command(1,['DATA'],'OBJECT'),command(1,null,'OBJECT'),
    {index:1,fromLink:'DATA'},{index:1,link:'OBJECT'},{fromLink:'DATA',link:'OBJECT'},
    {...command(),force:true},{...command(),materialName:'Must never assign'}, {},
  ])await reject(TARGET,invalid);
  await reject(TARGET+' ',command());
  assert.deepEqual(await reopen(await archive(),names),original);

  const beforePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh.materialSlotLinkModeBlock,/预览/);
  assert.deepEqual(await stamp(),beforePreview);

  const archives=[initialBytes];
  let previous=original;
  const actions=[
    [TARGET,'OBJECT'],[TARGET,'DATA'],[REVERSE,'DATA'],[EMPTY,'OBJECT'],[EMPTY,'DATA'],
    [IMPLICIT,'OBJECT'],[ZERO_FACES,'OBJECT'],[LINKED_BACKING,'OBJECT'],[LINKED_BACKING,'DATA'],
    [OVERRIDE_BACKING,'OBJECT'],[OVERRIDE_BACKING,'DATA'],
  ];
  for(const [object,to] of actions){
    const a=previous.objects[object],i=a.activeIndex,from=a.slots[i][1];
    const before=(await state(object)).mesh;
    assert.equal(before.materialSlotLinkModeBlock,null,object);
    const beforeColors=renderSnapshot(before);
    await fs.writeFile(prior,archives.at(-1));
    const native=witness(prior,'oracle',object,to);
    assert.deepEqual({index:native.index,fromLink:native.fromLink,link:native.link},command(i,from,to));
    const expected=structuredClone(previous);
    expected.objects[object].slots[i]=[i,to,to==='OBJECT'?null:a.data[i]];
    assert.deepEqual(expected.objects[object].slots[i][2],native.effective);
    assert.deepEqual(a.data[i],native.backing);
    const v=await edit(object,command(i,from,to));
    assert.equal(v.mesh.name,object);
    assert.equal(v.mesh.materialSlotLinkModeBlock,null);
    assert.deepEqual(v.materialSlotLinkMode,command(i,from,to));
    assert.deepEqual(v.mesh.materialSlotInfo,infoFor(expected.objects[object],expected.materials));
    assert.deepEqual(v.objectSelection,initial.objectSelection);
    assert.deepEqual(renderSnapshot(v.mesh),beforeColors);
    const bytes=await archive();
    const actual=await reopen(bytes,names);
    assert.deepEqual(actual,expected,'the sole structural change is link plus the derived effective pointer view; every original DATA ID and user survives');
    if(object===TARGET&&to==='OBJECT'){
      await reject(TARGET,command(i,from,to),{status:409,at:initial.revision});
      await reject(TARGET,command(i,from,to)); // fresh revision but wrong old linkage bit
      await reject(TARGET,command(i,to,to)); // no-op cannot expand the history
      const contextAfter=await state(CONTROL);
      assert.deepEqual(renderSnapshot(contextAfter.context.find(x=>x.name===TARGET)),renderSnapshot(activeAsContext));
      assert.deepEqual(renderSnapshot(contextAfter.context.find(x=>x.name===MODIFIED)),renderSnapshot(evaluatedNeighbor));
      assert.deepEqual(renderSnapshot((await state(MODIFIED)).mesh.evaluated),evaluatedBefore);
      const q=new URLSearchParams({object,map:UV,revision:String(h.revision()),pins:'1'});
      const uv=await json('/api/uv?'+q,{headers:auth});
      assert.deepEqual(uv.faces,a.faces.map((face,id)=>({id,uv:face[1].map(k=>a.attrs[UV].values[k]),
        pinned:face[1].map(k=>a.attrs['.pn.'+UV].values[k])})));
    }
    archives.push(bytes);
    previous=actual;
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

test('MAT-15 bounded project checks: 4096 Materials allowed, 4097 Materials or >8192 project items refused',{
  timeout:90000,
},async t=>{
  for(const [name,args,limit] of [
    ['4096 Materials',['create-cap','4096'],null],
    ['4097 Materials',['create-cap','4097'],/4096/],
    ['8193 Mesh IDs',['create-owner-cap','8193'],/8192/],
  ]){
    await t.test(name,async sub=>{
      const h=await harness(sub,args);
      const initial=await h.stamp();
      const bytes=await fs.readFile(h.source);
      if(limit){
        assert.match(h.initial.mesh.materialSlotLinkModeBlock,limit);
        assert.match((await h.reject(TARGET,command(0))).error,limit);
        assert.deepEqual(await h.stamp(),initial);
      }else{
        assert.equal(h.initial.mesh.materialSlotLinkModeBlock,null);
        const v=await h.edit(TARGET,command(0));
        assert.deepEqual(v.materialSlotLinkMode,command(0));
        assert.equal(v.mesh.materialSlotInfo.slots[0].material,null);
        assert.equal(v.mesh.materialSlotInfo.slots[0].dataMaterialName,'MAT15 project cap 0000');
        await h.edit(TARGET,{}, {op:'undo'});
        assert.deepEqual(await h.archive(),initial.bytes);
      }
      assert.deepEqual(await fs.readFile(h.source),bytes);
    });
  }
});

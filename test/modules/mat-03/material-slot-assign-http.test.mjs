import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='Mat assign original target';
const PEER='Mat assign independent mesh copy';
const NO_ATTRIBUTE='Mat assign first useful material_index attribute';
const ZERO_SLOT='Mat assign valid zero slot with an existing attribute';
const DATA_EMPTY='Mat assign active DATA empty slot';
const OBJECT_EMPTY='Mat assign active OBJECT empty override';
const NO_SLOTS='Mat assign mesh without slots';
const HIDDEN_FACE='Mat assign existing hidden face';
const HIDDEN_VERTEX='Mat assign a hidden vertex';
const HIDDEN_EDGE='Mat assign a hidden edge';
const LARGE_RAW='Mat assign preserves oversized unselected original indices';
const HIDDEN_OBJ='Mat assign invisible object';
const READONLY='Mat assign directly unselectable object';
const LOCKED='Mat assign visible collection lock';
const SHARED='Mat assign shared mesh';
const SHARED_PEER='Mat assign other object using shared mesh';
const LINKED='Mat assign linked object and mesh';
const LINKED_MESH='Mat assign local object with linked mesh';
const OVERRIDDEN='Mat assign library object override';
const LINKED_MAT='Mat assign noneditable material reference only';
const MODIFIED='Mat assign original mesh with modifier';
const ANIMATED='Mat assign with shape-neutral location animation';
const KEYED='Mat assign shape key mesh';
const CAP='Mat assign exactly 128 material slots';
const TOO_MANY='Mat assign over 128 material slots';
const BUDGET='Mat assign over 2000 explicit faces';
const CONTROL='Mat assign original unrelated active object';
const RED=' 原生材质 · 红 ';
const GREEN='真实底层绿';
const UV='UV active original';
const OTHER_UV='UV inactive remains untouched';
const READBACK=[TARGET,PEER,NO_ATTRIBUTE,ZERO_SLOT,DATA_EMPTY,OBJECT_EMPTY,HIDDEN_FACE,HIDDEN_VERTEX,HIDDEN_EDGE,
  LARGE_RAW,SHARED,SHARED_PEER,LINKED,LINKED_MESH,OVERRIDDEN,LINKED_MAT,LOCKED,CAP,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(index,ids,mode='f')=>({mode,ids,index});

function expectedSlotInfo(native) {
  return {
    slots:native.slots.map(([i,link,m])=>({index:i,link,dataMaterialName:native.dataSlots[i]?.name??null,
      material:m===null?null:{name:m.name,diffuseColor:m.rgba,useNodes:m.shader!==null,origin:m.linked?'LINKED':'LOCAL'}})),
    activeIndex:native.slots.length>native.activeIndex?native.activeIndex:null,
    block:null,
  };
}

test('MAT-03: assign current existing native slot to only explicit visible original faces',{
  timeout:150000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat03-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),earlier=path.join(dir,'prior.blend'),saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat03-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT03_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT03_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...READBACK);
  const measured=witness(source,'matrix');
  assert.deepEqual(original[TARGET].raw,[0,1,0,4,3,32767]);
  assert.deepEqual(original[TARGET].raw,original[PEER].raw);
  assert.deepEqual(original[TARGET].attributes,original[PEER].attributes);
  assert.notEqual(original[TARGET].meshName,original[PEER].meshName);
  assert.equal(original[TARGET].meshUsers,1);
  assert.equal(original[SHARED].meshUsers,2);
  assert.equal(original[SHARED].meshName,original[SHARED_PEER].meshName);
  assert.equal(original[TARGET].slots[0][2].name,RED);
  assert.equal(original[TARGET].slots[1][2].name,RED);
  assert.notEqual(original[TARGET].slots[0][1],original[TARGET].slots[1][1]);
  assert.equal(original[OBJECT_EMPTY].activeMaterial,null);
  assert.equal(original[OBJECT_EMPTY].dataSlots[3].name,GREEN);
  assert.equal(original[NO_ATTRIBUTE].attributes.material_index,undefined);
  assert.equal(original[NO_ATTRIBUTE].attributeActive,OTHER_UV);
  assert.equal(measured.directRNAFocusDrift.before,OTHER_UV);
  assert.equal(measured.directRNAFocusDrift.after,UV);
  assert.ok(Number.isInteger(measured.directRNAFocusDrift.indexUnchanged));
  assert.deepEqual(original[TARGET].faces.filter(f=>f[3]).map(f=>f[0]),[2,4]);
  assert.equal(original[TARGET].activeTop,CONTROL);
  assert.deepEqual(original[TARGET].selectedTop,[CONTROL]);
  assert.deepEqual(original[TARGET].selectMode,[false,true,false]);
  assert.deepEqual(original[TARGET].uvRoles,[[UV,true,false,true],[OTHER_UV,false,true,false]]);
  assert.deepEqual(original[TARGET].attributes['.vs.'+OTHER_UV].values,Array(24).fill(false));
  assert.equal(original[LOCKED].visible,true);
  assert.equal(original[LOCKED].ownLock,false);
  assert.equal(original[LOCKED].selectable,false);
  assert.equal(original[LINKED].linked,true);
  assert.equal(original[LINKED_MESH].linked,false);
  assert.equal(original[LINKED_MESH].meshLinked,true);
  assert.equal(original[OVERRIDDEN].override,true);
  assert.equal(original[LINKED_MAT].slots[1][2].linked,true);
  assert.equal(original[CAP].slots.length,128);
  assert.deepEqual(measured.sameMaterialDifferentSlot.changedFaces,[0,3]);
  assert.deepEqual(measured.repeat.changedFaces,[]);
  assert.ok(measured.sameMaterialDifferentSlot.nativeRemoved.includes('.vs.'+OTHER_UV));
  assert.deepEqual(measured.activeDataEmpty.changedFaces,[0,4]);
  assert.deepEqual(measured.activeObjectEmpty.changedFaces,[0]);
  assert.deepEqual(measured.nativeScratchNarrowsUnselected.after,[1,1,-7,-1,0,32767]);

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
    return witness(saved,'inspect',...READBACK);
  }
  async function stamp(){
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  const initial=await state(TARGET), initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes),original);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  assert.equal(initial.mesh.materialSlotAssignBlock,null);
  assert.deepEqual(initial.mesh.materialSlotInfo,expectedSlotInfo(original[TARGET]));
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,data,{status=200,op='material_slot_assign',at=revision}={}){
    const r=await local('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({op,object,data,json}).slice(0,620));
    if(status===200)assert.equal(json.revision,++revision);
    return json;
  }
  async function reject(object,input,opts={}){
    const before=await stamp();
    const json=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return json;
  }
  for(const input of [
    command(1,[]),command(1,[0,0]),command(1,[-1]),command(1,[0,6]),command(1,[0,1.25]),command(1,['0']),
    command(1,[true]),command(1,[null]),command(1,'0'),command(1,[0],'v'),command(1,[0],'e'),command(1,[0],null),
    command(0,[0]),command(2,[0]),command(5,[0]),command(-1,[0]),command(true,[0]),command('1',[0]),
    command(1.25,[0]),command(null,[0]),{ids:[0],index:1},{mode:'f',index:1},{mode:'f',ids:[0]},
    {...command(1,[0]),material:RED},command(1,[1]),
  ])await reject(TARGET,input);
  await reject(TARGET+' ',command(1,[0]));
  for(const name of [NO_SLOTS,HIDDEN_OBJ,READONLY,LOCKED,SHARED,LINKED,LINKED_MESH,OVERRIDDEN,MODIFIED,ANIMATED,KEYED,TOO_MANY]){
    const meta=(await state(name)).mesh;
    assert.ok(meta.materialSlotAssignBlock,name);
    if(READBACK.includes(name))assert.deepEqual(meta.materialSlotInfo,expectedSlotInfo(original[name]));
    await reject(name,command(name===TOO_MANY?128:1,[0]));
  }
  assert.match((await reject(BUDGET,command(1,Array.from({length:2001},(_,i)=>i)))).error,/2000/);
  for(const [name,ids] of [[HIDDEN_FACE,[0,1]],[HIDDEN_VERTEX,[0,2]],[HIDDEN_EDGE,[0,2]]]){
    assert.equal((await state(name)).mesh.materialSlotAssignBlock,null,'other visible faces remain eligible');
    assert.match((await reject(name,command(1,ids))).error,/隐藏|可见/);
  }

  const beforePreview=await stamp();
  const previewR=await local('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  const preview=await previewR.json();
  assert.equal(previewR.status,200,JSON.stringify(preview).slice(0,440));
  assert.equal(preview.mesh.name,TARGET);
  assert.equal(preview.frame,3);
  assert.match(preview.mesh.materialSlotAssignBlock,/预览/);
  assert.deepEqual(await stamp(),beforePreview);
  assert.deepEqual(await archive(),initialBytes);

  const archives=[initialBytes];
  let previous=original;
  const actions=[
    [TARGET,[3,0,1],[0,3]],
    [NO_ATTRIBUTE,[0,3],[0,3]],
    [DATA_EMPTY,[0,4],[0,4]],
    [OBJECT_EMPTY,[0,4],[0]],
    [ZERO_SLOT,[0,2],[0,2]],
    [HIDDEN_FACE,[3,0],[0,3]],
    [HIDDEN_VERTEX,[2],[2]],
    [HIDDEN_EDGE,[2],[2]],
    [LARGE_RAW,[0,1],[0]],
    [LINKED_MAT,[0],[0]],
    [CAP,[0],[0]],
  ];
  for(const [object,ids,changed] of actions){
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,...ids.map(String));
    const base=previous[object], index=base.activeIndex;
    assert.deepEqual(oracle.status,['FINISHED']);
    assert.equal(oracle.index,index);
    assert.deepEqual(oracle.before,base.raw);
    const expected=structuredClone(previous);
    for(const i of ids)expected[object].raw[i]=oracle.after[i];
    const expectedChanged=expected[object].raw.flatMap((v,i)=>v===base.raw[i]?[]:[i]);
    assert.deepEqual(expectedChanged,changed);
    assert.ok(ids.every(i=>oracle.after[i]===index));
    expected[object].attributes.material_index={type:'INT',domain:'FACE',values:expected[object].raw};
    const json=await edit(object,command(index,ids));
    assert.equal(json.mesh.name,object);
    assert.equal(json.mesh.materialSlotAssignBlock,null);
    assert.deepEqual(json.materialSlotAssign,{index,selectedFaces:ids.length,changedFaces:changed.length});
    assert.deepEqual(json.mesh.materialSlotInfo,expectedSlotInfo(base));
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    const bytes=await archive();
    const actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only the chosen raw material_index values may change');
    if(object===TARGET){
      assert.deepEqual(json.mesh.faceMaterialKeys,[0,0,0,0,1,null],
        'legacy native mesh DATA material identity grouping still matches raw indices');
      await reject(TARGET,command(index,[2]),{status:409,at:initial.revision});
      await reject(TARGET,command(index,ids));
      const q=new URLSearchParams({object,map:UV,revision:String(revision),pins:'1'});
      const uv=await local('/api/uv?'+q,{headers:auth});
      const body=await uv.json();
      assert.equal(uv.status,200,JSON.stringify(body).slice(0,440));
      assert.deepEqual(body.faces,base.faces.map(f=>({id:f[0],uv:f[2].map(i=>base.attributes[UV].values[i]),
        pinned:f[2].map(i=>base.attributes['.pn.'+UV].values[i])})));
    }
    if(object===NO_ATTRIBUTE){
      assert.equal(actual[object].attributeActive,OTHER_UV,'new material attribute must restore original generic focus by identity');
      assert.equal(actual[object].attributes['.vs.'+OTHER_UV].values.some(Boolean),false);
    }
    if(object===LARGE_RAW)assert.deepEqual(actual[object].raw,[1,1,-7,2147483647,65536,32767]);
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

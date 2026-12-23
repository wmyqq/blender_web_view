import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='MAT14 mixed DATA and OBJECT original slots';
const PEER='MAT14 independent same source mesh copy';
const DUP='MAT14 two identical Material IDs in neighboring slots';
const EMPTY_OVERRIDE='MAT14 active empty Object slot with Data backing';
const IMPLICIT_ZERO='MAT14 formerly implicit material index moves slot zero';
const IMPLICIT_NONZERO='MAT14 formerly implicit zero before nonzero pair';
const ZERO_FACES='MAT14 empty geometry with existing slots';
const NO_FOCUS='MAT14 absent generic focus before init';
const CAP='MAT14 exact 128 slots';
const SINGLE='MAT14 original single existing slot';
const NO_SLOT='MAT14 original no slots';
const LOW_RAW='MAT14 signed negative original index';
const HIGH_RAW='MAT14 invalid high original index';
const STALE='MAT14 DATA row hides latent Object pointer';
const STALE_ID='MAT14 original invisible Object material';
const SHARED='MAT14 actually shared Mesh';
const SHARED_PEER='MAT14 other same Mesh user';
const LINKED='MAT14 actual linked Object';
const LINKED_DATA='MAT14 local Object with actual linked Mesh';
const LINKED_MAT='MAT14 local original Mesh with linked Material ref';
const OVERRIDDEN='MAT14 actual library object override';
const HIDDEN='MAT14 hidden object';
const HIDDEN_FACE='MAT14 hidden element';
const LOCKED='MAT14 visible collection nonselectable';
const READONLY='MAT14 current direct selection lock';
const MODIFIED='MAT14 original object with modifier';
const KEYED='MAT14 original Mesh with shape keys';
const ANIMATED='MAT14 original animated object';
const CONTROL='MAT14 non-target native active Object';
const UV='Native kept original active UV';
const FOCUS='Native generic active Corner attribute';
const names=[TARGET,PEER,DUP,EMPTY_OVERRIDE,IMPLICIT_ZERO,IMPLICIT_NONZERO,ZERO_FACES,NO_FOCUS,CAP,SINGLE,NO_SLOT,
  LOW_RAW,HIGH_RAW,STALE,SHARED,SHARED_PEER,LINKED,LINKED_DATA,LINKED_MAT,OVERRIDDEN,HIDDEN,HIDDEN_FACE,LOCKED,READONLY,
  MODIFIED,KEYED,ANIMATED,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const command=(index=1,fromCount=4,direction='DOWN')=>({index,fromCount,direction});
const faceBindings=obj=>obj.raw.map(i=>[obj.data[i],obj.slots[i][1],obj.slots[i][2]]);

function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;
  assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
}
function swap(arr,i,j){
  [arr[i],arr[j]]=[arr[j],arr[i]];
  return arr;
}

test('MAT-14: adjacent original active slot swap preserves native face bindings and all other state',{
  timeout:165000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat14-'));
  const work=path.join(dir,'work'), journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), earlier=path.join(dir,'prior.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'mat14-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13',
    '--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('MAT14_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT14_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names), o=original.objects;
  const measured=witness(source,'matrix');
  assert.deepEqual(measured.targetDown.raw,[0,2,1,3,2,3]);
  assert.deepEqual(measured.targetUp.raw,[0,1,2,3,1,3]);
  assert.equal(measured.targetDown.activeIndex,2);
  assert.equal(measured.targetUp.activeIndex,1);
  assert.deepEqual(measured.positives[DUP].raw,[1,0,0,1]);
  assert.deepEqual(measured.positives[IMPLICIT_ZERO].raw,[1,1,1,1]);
  assert.deepEqual(measured.positives[IMPLICIT_NONZERO].raw,[0,0,0,0]);
  assert.deepEqual(measured.positives[ZERO_FACES].raw,[]);
  for(const name of [IMPLICIT_ZERO,IMPLICIT_NONZERO,ZERO_FACES]){
    const n=measured.positives[name];
    assert.equal(o[name].attrs.material_index,undefined);
    assert.equal(n.nativeHasMaterialIndex,true);
    assert.equal(n.beforeFocus,FOCUS);
    assert.notEqual(n.afterFocus,FOCUS,'independent native move demonstrably changes focus without guard repair');
  }
  assert.equal(o[NO_FOCUS].attrActive,null);
  assert.equal(measured.positives[NO_FOCUS].afterFocus,null);
  assert.equal(o[TARGET].activeIndex,1);
  assert.equal(o[TARGET].slots[1][1],'OBJECT');
  assert.notDeepEqual(o[TARGET].slots[1][2],o[TARGET].data[1]);
  assert.deepEqual(o[TARGET].slots[3],[3,'OBJECT',null]);
  assert.ok(o[TARGET].data[3]);
  assert.notEqual(o[TARGET].meshName,o[PEER].meshName);
  assert.deepEqual(o[TARGET].attrs,o[PEER].attrs);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);
  assert.equal(o[SHARED].meshUsers,2);
  assert.equal(o[SHARED].meshName,o[SHARED_PEER].meshName);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].selectable,false);
  assert.equal(o[LINKED_MAT].objLinked,false);
  assert.equal(o[LINKED_MAT].meshLinked,false);
  assert.ok(o[LINKED_MAT].data[1][1]);
  assert.equal(o[STALE].slots[1][1],'DATA');
  assert.notEqual(o[STALE].slots[1][2][0],STALE_ID);
  assert.equal(original.materials.find(m=>m.id[0]===STALE_ID).users,1);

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
  async function state(object){
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  }
  async function archive(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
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
  assert.equal(initial.mesh.materialSlotMoveBlock,null);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});
  const auth={'x-modeler-token':initial.token}, headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  async function edit(object,data,{status=200,op='material_slot_move',at=revision}={}){
    const r=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})},status);
    assert.equal(r.revision,status===200?++revision:undefined);
    return r;
  }
  async function reject(object,input,opts={}){
    const before=await stamp();
    const r=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return r;
  }

  for(const name of [SINGLE,NO_SLOT,LOW_RAW,HIGH_RAW,STALE,SHARED,LINKED,LINKED_DATA,LINKED_MAT,OVERRIDDEN,
    HIDDEN,HIDDEN_FACE,LOCKED,READONLY,MODIFIED,KEYED,ANIMATED]){
    const meta=(await state(name)).mesh;
    assert.ok(meta.materialSlotMoveBlock,name);
    const before=o[name];
    const err=await reject(name,command(before.activeIndex,before.slots.length,before.activeIndex?'UP':'DOWN'));
    if(name===STALE)assert.match(err.error,/旧覆盖|引用|隐藏|核对/);
    if(name===LOW_RAW||name===HIGH_RAW)assert.match(err.error,/负数|越界|索引/);
  }
  // Logical boundaries are direction-specific, not a globally disabled snapshot.
  assert.equal((await state(DUP)).mesh.materialSlotMoveBlock,null);
  assert.match((await reject(DUP,command(0,2,'UP'))).error,/边界/);
  assert.match((await reject(CAP,command(127,128,'DOWN'))).error,/边界/);
  for(const data of [
    command(0),command(2),command(4),command(-1),command(1.5),command('1'),command(true),command(null),
    command(1,0),command(1,1),command(1,3),command(1,129),command(1,-1),command(1,4.5),command(1,'4'),
    command(1,true),command(1,null),command(1,4,'up'),command(1,4,'Down'),command(1,4,' UP'),
    command(1,4,'LEFT'),command(1,4,''),command(1,4,true),command(1,4,null),
    {index:1,fromCount:4},{index:1,direction:'DOWN'},{fromCount:4,direction:'DOWN'}, {...command(),toIndex:2},{},
  ])await reject(TARGET,data);
  await reject(TARGET+' ',command());
  assert.deepEqual(await reopen(await archive()),original);

  const noChange=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision,frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh.materialSlotMoveBlock,/预览/);
  assert.deepEqual(await stamp(),noChange);

  const archives=[initialBytes];
  let previous=original;
  const actions=[[TARGET,'DOWN'],[TARGET,'UP'],[DUP,'DOWN'],[EMPTY_OVERRIDE,'UP'],[IMPLICIT_ZERO,'DOWN'],
    [IMPLICIT_NONZERO,'DOWN'],[ZERO_FACES,'UP'],[NO_FOCUS,'DOWN'],[CAP,'UP']];
  for(const [object,direction] of actions){
    const before=previous.objects[object], index=before.activeIndex, count=before.slots.length;
    const beforeMesh=(await state(object)).mesh;
    assert.equal(beforeMesh.materialSlotMoveBlock,null,object);
    const oldColors=faceColors(beforeMesh);
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,direction);
    assert.equal(oracle.fromIndex,index);
    assert.equal(oracle.slotCount,count);
    const next=index+(direction==='UP'?-1:1);
    assert.equal(oracle.toIndex,next);
    assert.equal(oracle.activeIndex,next);
    const expected=structuredClone(previous);
    const updated=expected.objects[object];
    updated.activeIndex=next;
    swap(updated.slots,index,next).forEach((r,i)=>r[0]=i);
    swap(updated.data,index,next);
    updated.raw=oracle.raw;
    updated.attrs.material_index={type:'INT',domain:'FACE',values:oracle.raw};
    assert.deepEqual(faceBindings(updated),faceBindings(before));
    const v=await edit(object,command(index,count,direction));
    assert.deepEqual(v.materialSlotMove,{index,fromCount:count,direction,activeIndex:next,remappedFaces:oracle.remappedFaces});
    const expectedSlots=structuredClone(beforeMesh.materialSlotInfo);
    swap(expectedSlots.slots,index,next).forEach((s,i)=>s.index=i);
    expectedSlots.activeIndex=next;
    assert.deepEqual(v.mesh.materialSlotInfo,expectedSlots);
    assert.deepEqual(v.objectSelection,initial.objectSelection);
    assert.deepEqual(faceColors(v.mesh),oldColors);
    assert.deepEqual(v.mesh.faces,beforeMesh.faces);
    assert.deepEqual(v.mesh.edges,beforeMesh.edges);
    assert.deepEqual(v.mesh.vertices,beforeMesh.vertices);
    const bytes=await archive(), actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only the two slot rows and exact raw permutation may change; original generic focus must survive');
    if(object===TARGET&&direction==='DOWN'){
      await reject(TARGET,command(index,count,direction),{status:409,at:initial.revision});
      await reject(TARGET,command(index,count,direction)); // same revision, stale active index
      await reject(TARGET,command(next,count-1,'UP')); // same revision, stale count only
      const q=new URLSearchParams({object,map:UV,revision:String(revision),pins:'1'});
      const got=await json('/api/uv?'+q,{headers:auth});
      assert.deepEqual(got.faces,before.faces.map((face,i)=>({id:i,uv:face[1].map(k=>before.attrs[UV].values[k]),
        pinned:face[1].map(k=>before.attrs['.pn.'+UV].values[k])})));
      const qs=new URLSearchParams({object,revision:String(revision),index:String(next)});
      assert.deepEqual((await json('/api/material-slot-faces?'+qs,{headers:auth})).ids,[1,4]);
    }
    if([IMPLICIT_ZERO,IMPLICIT_NONZERO,ZERO_FACES,NO_FOCUS].includes(object)){
      assert.deepEqual(actual.objects[object].attrs.material_index,{type:'INT',domain:'FACE',values:oracle.raw});
      assert.equal(actual.objects[object].attrActive,before.attrActive);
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

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const TARGET='Mat active object slots, sparse face IDs';
const SHARED='Mat shared mesh with different object overrides';
const DIRECT='Mat independent original-face legacy selection';
const EMPTY='Mat valid empty slots and nonzero raw face value';
const NO_SLOTS='Mat no slots, raw index still exists';
const NO_FACES='Mat slots on a mesh with no faces';
const HIDDEN='Mat hidden original object';
const LOCKED='Mat original visible collection-select lock';
const READONLY='Mat directly unselectable original object';
const LINKED='Mat true linked noneditable object';
const LINKED_ON_LOCAL='Mat linked material on local object';
const TWIN_NAMES='Mat exact same material name from two libraries';
const OVERRIDDEN_MATERIAL='Mat library material override on local object';
const MODIFIER='Mat original faces versus evaluated modifier faces';
const NONFINITE='Mat invalid diffuse_color';
const CAP='Mat exactly 128 named slots';
const TOO_MANY='Mat over 128 named slots';
const CONTROL='Mat original third selected object';
const RED=' 槽基材 · 重复 ';
const BLUE='覆写材质 · Object 青';
const GREEN='Second override';
const names=[TARGET,SHARED,DIRECT,EMPTY,NO_SLOTS,NO_FACES,HIDDEN,LOCKED,READONLY,LINKED,LINKED_ON_LOCAL,TWIN_NAMES,OVERRIDDEN_MATERIAL,
  MODIFIER,NONFINITE,CAP,TOO_MANY,CONTROL];
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));

function expectedSlots(native){
  return {
    slots:native.slots.map(row=>({
      index:row.index,link:row.link,dataMaterialName:native.dataSlots[row.index],
      material:row.resolved===null?null:{
        name:row.resolved,diffuseColor:row.diffuse.every(Number.isFinite)?row.diffuse:null,
        useNodes:row.useNodes,origin:row.materialOverride?'OVERRIDE':row.materialLinked?'LINKED':'LOCAL',
      },
    })),
    activeIndex:native.slots.length>native.activeIndex?native.activeIndex:null,
    block:null,
  };
}

test('MAT-01: only read original native material slots and distinguish DATA from resolved OBJECT', {
  timeout:90000,
},async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat01-'));
  const work=path.join(dir,'work'), record=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'inspection.blend');
  const library=path.join(dir,'external-native-material.blend'), twin=path.join(dir,'second-native-material.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  function witness(file){
    const log=native([file],['inspect',...names]);
    const row=log.split('\n').find(s=>s.startsWith('MAT01_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('MAT01_NATIVE '.length));
  }
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const [sourceBytes,libraryBytes,twinBytes]=await Promise.all([source,library,twin].map(p=>fs.readFile(p)));
  const original=witness(source);
  assert.equal(original[TARGET].sceneActive,CONTROL);
  assert.deepEqual(original[TARGET].sceneSelected,[CONTROL]);
  assert.equal(original[TARGET].meshUsers,2);
  assert.equal(original[SHARED].meshName,original[TARGET].meshName);
  assert.deepEqual(original[TARGET].faces.filter(f=>f.selected).map(f=>f.id),[0,4]);
  assert.deepEqual(original[TARGET].faces.filter(f=>f.hidden).map(f=>f.id),[1]);
  assert.deepEqual(original[TARGET].dataSlots,[RED,RED,BLUE,null,GREEN]);
  assert.deepEqual(original[TARGET].slots.map(s=>s.resolved),[RED,BLUE,BLUE,null,null]);
  assert.deepEqual(original[SHARED].slots.map(s=>s.resolved),[RED,RED,BLUE,GREEN,GREEN]);
  assert.notDeepEqual(original[TARGET].slots[0].diffuse,original[TARGET].slots[0].shader);
  assert.equal(original[EMPTY].activeMaterial,null);
  assert.deepEqual(original[EMPTY].faces.map(f=>f.index),[0,1,27]);
  assert.deepEqual(original[NO_SLOTS].faces.map(f=>f.index),[0,32767]);
  assert.equal(original[NO_SLOTS].activeIndex,0);
  assert.deepEqual(original[NO_FACES].faces,[]);
  assert.equal(original[LOCKED].visible,true);
  assert.equal(original[LOCKED].directlyUnselectable,false);
  assert.equal(original[LOCKED].selectable,false);
  assert.equal(original[READONLY].directlyUnselectable,true);
  assert.equal(original[HIDDEN].visible,false);
  assert.equal(original[LINKED].meshEditable,false);
  assert.equal(original[LINKED].objEditable,false);
  assert.equal(original[LINKED_ON_LOCAL].objEditable,true);
  assert.equal(original[LINKED_ON_LOCAL].slots[0].materialLinked,true);
  assert.equal(original[TWIN_NAMES].slots[0].resolved,original[TWIN_NAMES].slots[1].resolved);
  assert.notDeepEqual(original[TWIN_NAMES].slots[0].diffuse,original[TWIN_NAMES].slots[1].diffuse);
  assert.deepEqual(original[SHARED].slots[3].diffuse,[2,.625,.125,1.375]);
  assert.equal(original[OVERRIDDEN_MATERIAL].slots[0].materialOverride,true);
  assert.equal(original[NONFINITE].slots[0].diffuse[0],'nan');
  assert.equal(original[CAP].slots.length,128);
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
  async function stamp(){
    const {revision,cursor,history,undo,redo,objectSelection,timeline}=await state();
    return {revision,cursor,history,undo,redo,objectSelection,timeline,record:await fs.readFile(record),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  const initial=await state();
  assert.equal(initial.objectSelection.active,CONTROL);
  assert.deepEqual(initial.objectSelection.selected,[CONTROL]);
  const prior=await stamp();
  const byName={};
  for(const name of names){
    const json=await state(name);
    byName[name]=json.mesh;
    assert.equal(json.revision,initial.revision);
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    const exact=json.mesh.materialSlotInfo;
    assert.ok(exact,JSON.stringify({name,keys:Object.keys(json.mesh)}));
    if(name===TOO_MANY){
      assert.deepEqual(Object.keys(exact).sort(),['activeIndex','block','slots']);
      assert.deepEqual(exact.slots,[],'over-cap slot list cannot be truncated');
      assert.equal(exact.activeIndex,null);
      assert.match(exact.block,/128/);
    }else{
      assert.deepEqual(exact,expectedSlots(original[name]),name);
    }
    const encoded=JSON.stringify(exact);
    assert.ok(!encoded.includes('external-native-material.blend') && !encoded.includes('second-native-material.blend') && !encoded.includes(dir));
    assert.doesNotMatch(encoded,/"(?:libraryPath|pointer|ptr|shader|nodes|texture|faceIndices|faceMaterialIndex)"\s*:/);
  }
  assert.equal(byName[SHARED].editable,false);
  assert.equal(byName[LINKED].editable,false);
  assert.equal(byName[TARGET].materialSlotInfo.slots.length,5); // slots are not derived from six faces.
  assert.deepEqual(byName[TARGET].faces,original[TARGET].faceVertices);
  assert.deepEqual(byName[DIRECT].hidden.f,[1]);
  assert.deepEqual(byName[DIRECT].faceMaterialKeys,[0,0,1,null,2,0]);
  assert.deepEqual(byName[EMPTY].faceMaterialKeys,[null,0,null]);
  assert.deepEqual(byName[NO_SLOTS].faceMaterialKeys,[null,null]);
  assert.deepEqual(byName[TWIN_NAMES].faceMaterialKeys,[0,1],'same name from distinct real material IDs cannot collapse');
  const {similarFaceMaterials}=await import(pathToFileURL(path.join(root,'src/face-by-material.mjs')).href);
  // Object-effective slot 1 is blue but its mesh data source is red: the old native FACE_MATERIAL selection stays red.
  assert.deepEqual(similarFaceMaterials(byName[DIRECT],[0]),[0,5]);
  assert.deepEqual(similarFaceMaterials(byName[DIRECT],[2]),[2]);
  assert.deepEqual(similarFaceMaterials(byName[DIRECT],[3]),[]);
  assert.deepEqual(similarFaceMaterials(byName[TWIN_NAMES],[0]),[0]);
  assert.equal(byName[MODIFIER].faces.length,2);
  assert.equal(byName[MODIFIER].evaluated.faces.length,4);
  assert.equal(byName[MODIFIER].materialSlotInfo.slots.length,2);
  assert.deepEqual((await state(TARGET)).mesh.materialSlotInfo,byName[TARGET].materialSlotInfo,
    'reading the other object using the same mesh cannot leak its OBJECT material overrides into target');

  const previewReply=await local('/api/preview-frame',{method:'POST',
    headers:{origin,'x-modeler-token':initial.token,'content-type':'application/json'},
    body:JSON.stringify({object:MODIFIER,revision:initial.revision,frame:3,sequence:1})});
  const preview=await previewReply.json();
  assert.equal(previewReply.status,200,JSON.stringify(preview).slice(0,620));
  assert.equal(preview.sequence,1);
  assert.equal(preview.frame,3);
  assert.equal(preview.mesh.name,MODIFIER);
  assert.equal(preview.mesh.faces.length,4);
  assert.deepEqual(Object.keys(preview.mesh.materialSlotInfo).sort(),['activeIndex','block','slots']);
  assert.deepEqual(preview.mesh.materialSlotInfo.slots,[]);
  assert.equal(preview.mesh.materialSlotInfo.activeIndex,null);
  assert.equal(preview.mesh.materialSlotInfo.block,'预览帧不读取原始材质槽');
  assert.deepEqual((await state(MODIFIER)).mesh.materialSlotInfo,byName[MODIFIER].materialSlotInfo);
  assert.deepEqual(await stamp(),prior,'inspection and preview leave revision/history/archive and native selection unchanged');
  await fs.writeFile(saved,await archive());
  assert.deepEqual(witness(saved),original,'no changed material links, colors, active index, faces, or linked identities on reopen');
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
  assert.deepEqual(await fs.readFile(twin),twinBytes);
});

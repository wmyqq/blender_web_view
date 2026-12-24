import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ACTIVE = '图'.repeat(21);
const OTHER = ' 原生活动以外 · UV ';
const KEY = '.pn.'+ACTIVE;
const EMPTY = 'UV pin target without pin attribute';
const MIXED = 'UV pin target with mixed pin flags';
const FALSE_PIN = 'Dormant all-false pin attribute';
const LOCKED = 'Visible UV pin target in unselectable collection';
const BUDGET = 'UV pin target over selected face budget';
const CONTROL = 'Original third active object';
const HIDDEN = 'UV pin target with hidden elements';
const BAD_PIN = 'UV pin target with malformed companion';
const PEER = 'Independent native mesh copy of empty pin target';
const OBJECTS = [EMPTY, MIXED, FALSE_PIN, PEER, LOCKED, HIDDEN, BAD_PIN];
const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));
const command = (pin, ids, uvMap = ACTIVE) => ({uvMap, ids, pin});

test('UV-08: native Pin/Unpin acts only on corners of explicit 3D faces', {
  timeout: 125000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(),'blender-uv08-'));
  const work = path.join(dir,'work');
  const record = path.join(work,'history.json');
  const source = path.join(dir,'source.blend');
  const saved = path.join(dir,'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA:work, BLEND_SOURCE:source, BLENDER_BIN:bin,
    PORT:'0', XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native = (load,args) => execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  const witness = (file,...args) => {
    const log = native([file],args);
    const row = log.split('\n').find(line=>line.startsWith('UV08_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('UV08_NATIVE '.length));
  };
  let child, done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });

  native([],['create',source]);
  const sourceBytes = await fs.readFile(source);
  const original = witness(source,'inspect',...OBJECTS);
  assert.equal(Buffer.byteLength(ACTIVE,'utf8'),63);
  assert.equal(Buffer.byteLength(KEY,'utf8'),67);
  assert.deepEqual(original[EMPTY],original[PEER]);
  assert.equal(original[EMPTY].mesh_state.active_object,CONTROL);
  assert.deepEqual(original[EMPTY].mesh_state.selected_objects,[CONTROL]);
  assert.deepEqual(original[EMPTY].mesh_state.selection_mode,[false,true,false]);
  assert.ok(!Object.hasOwn(original[EMPTY].attributes,KEY));
  assert.deepEqual(original[FALSE_PIN].attributes[KEY].values,Array(12).fill(false));
  assert.ok(original[MIXED].mesh_state.material_slots[0],'pin must not inherit UV rename material restrictions');
  const base=original[EMPTY].topology;
  const coords=original[EMPTY].attributes[ACTIVE].values;
  assert.deepEqual(base.faces[0][0].filter(i=>base.faces[1][0].includes(i)),[2,3]);
  assert.deepEqual(coords.slice(0,4),coords.slice(8,12),'unselected face 2 has identical UV positions as selected face 0');
  assert.deepEqual(coords[1],coords[4]);
  assert.deepEqual(coords[2],coords[7]);
  assert.equal(original[EMPTY].mesh_state.uv_sticky,'SHARED_LOCATION');
  const stickyNative=witness(source,'sticky-oracle');
  assert.deepEqual(stickyNative.disabled,[0,1,2,3]);
  if(stickyNative.version.join('.')==='5.3.1'){
    assert.deepEqual(stickyNative.shared,[0,1,2,3,4,7]);
  }

  const emptyNative = witness(source,'oracle',EMPTY,'unpin','0');
  assert.deepEqual(emptyNative.changed,[]);
  assert.equal(emptyNative.target_present_after,false);
  const dormantNative = witness(source,'oracle',FALSE_PIN,'unpin','0');
  assert.deepEqual(dormantNative.changed,[]);
  assert.equal(dormantNative.target_present_before,true);
  // A scratch BMesh may remove the dormant all-false attribute on exit. The
  // persisted app must reject the no-op and keep its exact prior schema.

  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',chunk=>stderr=(stderr+chunk).slice(-8192));
  const origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),28000);
    child.stdout.on('data',chunk=>{
      stdout=(stdout+chunk).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+stderr));});
  });
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  async function state(object) {
    const r=await local('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    const json=await r.json();
    assert.equal(r.status,200,JSON.stringify(json).slice(0,460));
    if(object)assert.equal(json.mesh.name,object);
    return json;
  }
  const archive=async()=>{
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const reopen=async bytes=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...OBJECTS);
  };
  const initial=await state(EMPTY);
  const initialBytes=await archive();
  assert.equal(initial.mesh.uvPinBlock,null);
  assert.deepEqual(await reopen(initialBytes),original);
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  const edit=async (object,data,{status=200,op='uv_pin',at=revision}={})=>{
    const r=await local('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({op,object,data,json}).slice(0,620));
    if(status===200)assert.equal(json.revision,++revision);
    return json;
  };
  const uv=async(object,map,{status=200,at=revision,pins=[]}={})=>{
    const params=new URLSearchParams({object,map,revision:String(at)});
    for(const flag of pins) params.append('pins',flag);
    const r=await local('/api/uv?'+params,{headers:auth});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({object,map,pins,json}).slice(0,480));
    return json;
  };
  function nativeLayout(object,map,sourceNative) {
    const coords=sourceNative.attributes[map].values;
    const faces=sourceNative.topology.faces.flatMap((row,id)=>sourceNative.mesh_state.selection[2][id][1]
      ? [] : [{id,uv:row[1].map(i=>coords[i])}]);
    return {object,map,revision,faces};
  }
  const layout=async(object,map,sourceNative)=>{
    assert.deepEqual(await uv(object,map),nativeLayout(object,map,sourceNative));
  };
  const layoutWithPins=async(object,map,sourceNative,{malformed=false}={})=>{
    const expected=nativeLayout(object,map,sourceNative);
    const attr=sourceNative.attributes['.pn.'+map];
    if(attr && !malformed){
      assert.deepEqual([attr.domain,attr.type],['CORNER','BOOLEAN']);
      assert.equal(attr.values.length,sourceNative.topology.loops.length);
      expected.faces=expected.faces.map(face=>({...face,
        pinned:sourceNative.topology.faces[face.id][1].map(loop=>attr.values[loop])}));
    }
    const result=await uv(object,map,{pins:['1']});
    if(malformed && Object.hasOwn(result,'pinWarning')){
      assert.equal(typeof result.pinWarning,'string');
      assert.ok(result.pinWarning.length>0);
      delete result.pinWarning; // A named warning is permitted, never a forged pin array.
    }
    assert.deepEqual(result,expected);
    return result;
  };
  const stamp=async()=>{
    const {revision,cursor,history,undo,redo,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,objectSelection,record:await fs.readFile(record),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  };
  async function reject(object,data,opts={}){
    const before=await stamp();
    const result=await edit(object,data,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return result;
  }
  for (const data of [
    command(true, []), command(true, [0,0]), command(true, [-1]), command(true, [0,3]),
    command(true, [0,1.1]), command(true, ['0']), command(true, [true]), command(true, [null]),
    command(true,'0'), command(1,[0]), command(null,[0]), command(true,[0],OTHER),
    command(true,[0],'Missing map'), command(true,[0],''), {uvMap:ACTIVE,ids:[0]}, {...command(true,[0]), mode:'v'},
  ]) await reject(EMPTY,data);
  for (const name of [
    EMPTY+' ', 'UV pin target without maps', 'UV pin target with hidden elements',
    'UV pin target shared mesh', 'Directly unselectable UV pin target',
    'UV pin target with malformed companion', 'UV pin target with modifier',
    'UV pin target with shape key', 'UV pin target with animation',
  ]) await reject(name,command(true,[0]));
  await reject(BUDGET,command(true,Array.from({length:2001},(_,i)=>i)));
  const collectionView=await state(LOCKED);
  assert.equal(collectionView.mesh.uvInfo.block,null);
  assert.match(collectionView.mesh.uvPinBlock,/可选|选择/);
  await layout(LOCKED,ACTIVE,original[LOCKED]);
  await reject(LOCKED,command(true,[0]));
  await reject(EMPTY,command(false,[0])); // No actual pin: never materialize an empty attribute.
  await reject(FALSE_PIN,command(false,[0])); // No actual pin: never canonicalize the original dormant schema.
  assert.deepEqual(await reopen(await archive()),original);

  const beforeFlagReads = await stamp();
  for(const [object,map] of [[EMPTY,ACTIVE],[EMPTY,OTHER],[FALSE_PIN,ACTIVE],[MIXED,ACTIVE],[HIDDEN,OTHER],[BAD_PIN,ACTIVE]]){
    await layout(object,map,original[object]);
    const opt = await layoutWithPins(object,map,original[object],{malformed:object===BAD_PIN});
    if(object===HIDDEN)assert.deepEqual(opt.faces.map(f=>f.id),[0,2]);
    if((object===EMPTY&&map===ACTIVE)||object===BAD_PIN){
      assert.ok(opt.faces.every(face=>!Object.hasOwn(face,'pinned')),'absent/invalid is unknown, not fake all-false flags');
    }
  }
  for(const pins of [['1','1'],[''],['0'],['true'],['2']])await uv(MIXED,ACTIVE,{pins,status:400});
  assert.deepEqual(await stamp(),beforeFlagReads,'pin opt-in reads and invalid requests never mutate schema or archive');

  const archives=[initialBytes];
  let preceding=original;
  const actions=[
    {object: EMPTY, ids:[0], pin:true, changes:[0,1,2,3]},
    {object: MIXED, ids:[2,1], pin:true, changes:[5,6,7,8,10,11]},
    {object: EMPTY, ids:[0], pin:false, changes:[0,1,2,3]},
    {object: MIXED, ids:[1], pin:false, changes:[4,5,6,7]},
  ];
  for(const {object,ids,pin,changes} of actions){
    const earlier=path.join(dir,'prior.blend');
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,pin?'pin':'unpin',...ids.map(String));
    assert.deepEqual(oracle.changed,changes);
    const expected=structuredClone(preceding);
    const attrs=expected[object].attributes;
    if(oracle.after.some(Boolean)){
      assert.equal(oracle.target_present_after,true);
      attrs[KEY]={domain:'CORNER',type:'BOOLEAN',values:oracle.after};
    }else{
      assert.equal(oracle.target_present_after,false);
      delete attrs[KEY];
    }
    const json=await edit(object,command(pin,ids));
    assert.equal(json.mesh.name,object);
    assert.equal(json.mesh.uvInfo.active,ACTIVE);
    assert.deepEqual(json.mesh.uvRoleInfo,{render:OTHER,clone:ACTIVE});
    assert.equal(json.mesh.uvPinBlock,null);
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    assert.deepEqual(json.uvPin,{uvMap:ACTIVE,pin,faces:ids.length,changedLoops:changes.length});
    const bytes=await archive();
    const actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only exact target pin attribute/values may change');
    await layout(object,ACTIVE,original[object]);
    await layout(object,OTHER,original[object]);
    await layoutWithPins(object,ACTIVE,actual[object]);
    await layoutWithPins(object,OTHER,actual[object]);
    await reject(object,command(pin,ids));
    if(object===EMPTY&&pin){
      await reject(MIXED,command(true,[1]),{status:409,at:initial.revision});
      await uv(EMPTY,ACTIVE,{status:409,at:initial.revision});
    }
    archives.push(bytes);
    preceding=actual;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(EMPTY,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),original);
  for(const bytes of archives.slice(1)){
    await edit(EMPTY,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),preceding);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ACTIVE = '图'.repeat(21);
const OTHER = ' 原生活动以外 · UV ';
const PIN = '.pn.'+ACTIVE;
const TARGET = 'Reset mixed triangle quad pentagon';
const PEER = 'Independent mesh copy of reset target';
const PINNED = 'True pin on selected quad';
const UNSELECTED_PIN = 'True pins only on unselected quad';
const COLLAPSED = 'Finite zero UV on valid 3D faces';
const DEGENERATE = 'Finite collapsed UV and collinear geometry';
const NONFINITE = 'Nonfinite imported active UV';
const LOCKED = 'UV reset target in unselectable collection';
const BUDGET = 'UV reset target over selected face budget';
const CONTROL = 'Native original third active object';
const OBJECTS = [TARGET,PEER,PINNED,UNSELECTED_PIN,COLLAPSED,DEGENERATE,NONFINITE,LOCKED];
const root = path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture = fileURLToPath(new URL('./fixture.py',import.meta.url));
const command = (ids,uvMap=ACTIVE) => ({uvMap,ids});

test('UV-09: selected native Reset preserves other UV loops and the full native archive', {
  timeout:125000,
}, async t=>{
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-uv09-'));
  const work=path.join(dir,'work'), record=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'), saved=path.join(dir,'inspection.blend');
  const earlier=path.join(dir,'prior.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:25000});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const row=log.split('\n').find(s=>s.startsWith('UV09_NATIVE '));
    assert.ok(row,log);
    return JSON.parse(row.slice('UV09_NATIVE '.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],['create',source]);
  const sourceBytes=await fs.readFile(source);
  const original=witness(source,'inspect',...OBJECTS);
  const matrix=witness(source,'matrix');
  assert.equal(Buffer.byteLength(ACTIVE,'utf8'),63);
  assert.equal(Buffer.byteLength(PIN,'utf8'),67);
  assert.deepEqual(original[TARGET],original[PEER]);
  assert.ok(original[TARGET].mesh_state.material_slots[0],'Reset does not rename map references');
  assert.equal(original[TARGET].mesh_state.active_object,CONTROL);
  assert.deepEqual(original[TARGET].mesh_state.selected_objects,[CONTROL]);
  assert.deepEqual(original[TARGET].mesh_state.selection_mode,[false,true,false]);
  assert.deepEqual(original[TARGET].topology.faces.map(f=>f[1].length),[3,4,5]);
  assert.equal(original[TARGET].mesh_state.uv_sync,false);
  assert.ok(!Object.hasOwn(original[TARGET].attributes,PIN));
  assert.deepEqual(original[TARGET].attributes['.vs.'+OTHER].values,Array(12).fill(false));
  // Blender preserves NaN in stored FLOAT2 but its RNA setter saturates infinity to FLT_MAX.
  assert.deepEqual(original[NONFINITE].attributes[ACTIVE].values[0],['nan',3.4028234663852886e+38]);
  const raw=original[TARGET].attributes[ACTIVE].values;
  assert.deepEqual(raw[1],raw[3]);
  assert.deepEqual(raw[2],raw[6]);
  assert.deepEqual(matrix.triangle.after.slice(0,3),[[0,0],[1,0],[1,1]]);
  assert.deepEqual(matrix.triangle.after.slice(3),raw.slice(3));
  assert.deepEqual(matrix.quad_pentagon.after.slice(3,7),[[0,0],[1,0],[1,1],[0,1]]);
  assert.deepEqual(matrix.quad_pentagon.after[7],[.5,1]);
  assert.deepEqual(matrix.native_exact_repeat.changed,[]);
  assert.deepEqual(matrix.selected_pin_moves.pinnedMoved,[4]);
  assert.deepEqual(matrix.unselected_pin_unchanged.pinnedMoved,[]);
  assert.deepEqual(matrix.native_degenerate_geometry.after,matrix.finite_zero_uv.after);
  // The independent oracle actually observed 4.3.2 dropping this old
  // per-map selection attribute; official 5.3.1 retained the legacy generic
  // attr (earlier native diagnostic). In either case all product archive
  // attribute-preservation assertions below remain identical.
  assert.ok(Array.isArray(matrix.runtime)&&matrix.runtime.length===3&&matrix.runtime.every(Number.isSafeInteger));
  if(matrix.runtime.join('.')==='5.3.1'){
    assert.equal(matrix.triangle.nativeRemovedAttributes.includes('.vs.'+OTHER),false,
      '5.3.1 independent native oracle preserves the legacy per-map selection attribute');
  }else{
    assert.ok(matrix.triangle.nativeRemovedAttributes.includes('.vs.'+OTHER),
      'independent oracle reproduces scope-dangerous native BMesh side effect');
  }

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
  async function state(object) {
    const r=await local('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    const data=await r.json();
    assert.equal(r.status,200,JSON.stringify(data).slice(0,460));
    if(object)assert.equal(data.mesh.name,object);
    return data;
  }
  async function archive(){
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  }
  async function reopen(bytes){
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...OBJECTS);
  }
  const initial=await state(TARGET), initialBytes=await archive();
  assert.equal(initial.mesh.uvResetBlock,null);
  assert.deepEqual(await reopen(initialBytes),original);
  assert.deepEqual(initial.mesh.uvRoleInfo,{render:OTHER,clone:ACTIVE});
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  async function edit(object,data,{status=200,op='uv_reset',at=revision}={}){
    const r=await local('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({op,object,data,json}).slice(0,620));
    if(status===200)assert.equal(json.revision,++revision);
    return json;
  }
  async function uv(object,map,{status=200,at=revision,pins=false}={}){
    const params=new URLSearchParams({object,map,revision:String(at)});
    if(pins)params.set('pins','1');
    const r=await local('/api/uv?'+params,{headers:auth});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({object,map,json}).slice(0,480));
    return json;
  }
  async function layout(object,map,nativeState,{pins=false}={}){
    const coords=nativeState.attributes[map].values, flags=nativeState.attributes['.pn.'+map]?.values;
    const faces=nativeState.topology.faces.map((row,id)=>({id,uv:row[1].map(i=>coords[i]),
      ...(pins&&flags?{pinned:row[1].map(i=>flags[i])}:{})}));
    assert.deepEqual(await uv(object,map,{pins}),{object,map,revision,faces});
  }
  async function stamp(){
    const {revision,cursor,history,undo,redo,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,objectSelection,record:await fs.readFile(record),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  }
  async function reject(object,data,opts={}){
    const before=await stamp();
    const result=await edit(object,data,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return result;
  }
  for (const data of [
    command([]),command([0,0]),command([-1]),command([0,3]),command([0,1.1]),command(['0']),
    command([true]),command([null]),command('0'),command([0],OTHER),command([0],'Missing'),command([0],''),
    {uvMap:ACTIVE},{ids:[0]},{...command([0]),mode:'v'},
  ]) await reject(TARGET,data);
  for (const name of [
    TARGET+' ','UV reset mesh without UV maps','UV reset target with hidden element',
    'UV reset target with shared mesh','Directly unselectable UV reset target','Malformed pin companion',
    'UV reset target with modifier','UV reset target with shape key','UV reset target with animation',
  ]) await reject(name,command([0]));
  assert.match((await reject(NONFINITE,command([0]))).error,/非有限|范围/);
  assert.match((await reject(BUDGET,command(Array.from({length:2001},(_,i)=>i)))).error,/2000/);
  const locked=await state(LOCKED);
  assert.equal(locked.mesh.uvInfo.block,null);
  assert.match(locked.mesh.uvResetBlock,/可选|选择/);
  await layout(LOCKED,ACTIVE,original[LOCKED]);
  await reject(LOCKED,command([0]));
  const pinError=await reject(PINNED,command([0,1]));
  assert.match(pinError.error,/固定|[Pp]in/);
  assert.deepEqual(await reopen(await archive()),original);

  const archives=[initialBytes];
  let preceding=original;
  const actions=[
    {object:TARGET,ids:[0],changes:[0,1,2]},
    // Face 0 was already canonical. Resetting it alongside two changed faces still commits only changed loops.
    {object:TARGET,ids:[2,0,1],changes:[3,4,5,6,7,8,9,10,11]},
    {object:UNSELECTED_PIN,ids:[2,0],changes:[0,1,2,7,8,9,10,11]},
    {object:COLLAPSED,ids:[0,1,2],changes:[1,2,4,5,6,7,8,9,10,11]},
    {object:DEGENERATE,ids:[0,1,2],changes:[1,2,4,5,6,7,8,9,10,11]},
  ];
  for(const {object,ids,changes} of actions){
    await fs.writeFile(earlier,archives.at(-1));
    const oracle=witness(earlier,'oracle',object,...ids.map(String));
    assert.deepEqual(oracle.changed,changes);
    assert.deepEqual(oracle.pinnedMoved,[]);
    const expected=structuredClone(preceding);
    expected[object].attributes[ACTIVE].values=oracle.after;
    const json=await edit(object,command(ids));
    assert.equal(json.mesh.name,object);
    assert.equal(json.mesh.uvInfo.active,ACTIVE);
    assert.deepEqual(json.mesh.uvRoleInfo,{render:OTHER,clone:ACTIVE});
    assert.equal(json.mesh.uvResetBlock,null);
    assert.deepEqual(json.objectSelection,initial.objectSelection);
    assert.deepEqual(json.uvReset,{uvMap:ACTIVE,selectedFaces:ids.length,changedLoops:changes.length});
    assert.deepEqual(json.selected,[...ids].sort((a,b)=>a-b));
    const bytes=await archive(), actual=await reopen(bytes);
    assert.deepEqual(actual,expected,'only exact selected active UV corners may change, even if native scratch lost dormant attrs');
    await layout(object,ACTIVE,actual[object],{pins:true});
    await layout(object,OTHER,original[object],{pins:true});
    await reject(object,command(ids));
    if(object===TARGET&&ids.length===1){
      await reject(TARGET,command([1]),{status:409,at:initial.revision});
      await uv(TARGET,ACTIVE,{status:409,at:initial.revision});
    }
    archives.push(bytes);preceding=actual;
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
  assert.deepEqual(await reopen(await archive()),preceding);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
});

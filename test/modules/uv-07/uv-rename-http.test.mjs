import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const MAIN = 'UV layer rename workpiece';
const PEER = 'Independent UV peer';
const LIMIT = '64 imported UV layers';
const OVER = '65 imported UV layers';
const OLD = ' 旧活动UV · 原生 ';
const OTHER = '其它UV +%#';
const RENDER = '渲染 UV +%&#';
const LONG = '图'.repeat(21);
const RENAMED_RENDER = '新的渲染图 · 精确命名';
const LIMIT_OLD = 'Imported layer 63';
const LIMIT_NEW = 'Renamed imported layer 63';
const LOCKED = 'Visible rename UV target in locked collection';
const DATA_SOURCE = 'UV target referenced by a different object';
const OLD_RESERVED = 'UV target with legacy reserved name';
const MALFORMED_FLAGS = 'UV source with a malformed companion';
const OBJECTS = [MAIN, PEER, LIMIT, LOCKED, DATA_SOURCE];
const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));
const command = (newName, uvMap = OLD) => ({uvMap, newName});
const prefixes = ['.pn.', '.vs.', '.es.'];
const roles = native => ({render: native.uv_render, clone: native.uv_clone});

test('UV-07: native UV rename preserves layer identity, exact flags, and all unrelated data', {
  timeout: 120000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv07-'));
  const work = path.join(dir, 'work');
  const record = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source, BLENDER_BIN: bin,
    PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (loaded, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2',
    ...loaded, '--python-exit-code', '13', '--python', fixture, '--', ...args],
    {env, encoding: 'utf8', timeout: 25000});
  const witness = (filename, ...args) => {
    const log = native([filename], args);
    const line = log.split('\n').find(l => l.startsWith('UV07_NATIVE '));
    assert.ok(line, log);
    return JSON.parse(line.slice('UV07_NATIVE '.length));
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive:true,force:true});
  });

  native([], ['create', source]);
  const sourceBytes = await fs.readFile(source);
  const original = witness(source, 'inspect', ...OBJECTS);
  assert.deepEqual(original[MAIN].uv_maps, [OLD, OTHER, RENDER]);
  assert.equal(original[MAIN].uv_active, OLD);
  assert.equal(original[MAIN].uv_clone, OLD);
  assert.equal(original[MAIN].uv_render, RENDER);
  assert.equal(original[MAIN].attribute_active, OLD, 'generic focus deliberately shares the target native UV attribute');
  assert.equal(original[MAIN].color_active, '颜色 · 角');
  assert.equal(original[MAIN].color_default, '颜色 · 点');
  assert.deepEqual(original[MAIN], original[PEER], 'independent native mesh copied from same data');
  assert.equal(original[MAIN].base.users, 1);
  assert.equal(original[LIMIT].uv_maps.length, 64);
  assert.equal(original[LIMIT].attribute_active, null);
  assert.equal(Buffer.byteLength(LONG, 'utf8'), 63);
  for (const prefix of prefixes) {
    const flag = original[MAIN].mesh_attributes[prefix+OLD];
    assert.deepEqual([flag.domain, flag.type], ['CORNER', 'BOOLEAN']);
    assert.ok(flag.values.some(value => value === true));
    assert.ok(!Object.hasOwn(original[MAIN].mesh_attributes, prefix+RENDER));
  }

  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data', b => stderr=(stderr+b).slice(-8192));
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
    const data=await r.json();
    assert.equal(r.status,200,JSON.stringify(data).slice(0,430));
    if(object)assert.equal(data.mesh.name,object);
    return data;
  }
  const initial=await state(MAIN);
  assert.deepEqual(initial.mesh.uvInfo,{maps:[OLD,OTHER,RENDER],active:OLD,block:null});
  assert.deepEqual(initial.mesh.uvRoleInfo,roles(original[MAIN]));
  assert.equal(initial.mesh.uvRenameBlock,null);
  let revision=initial.revision;
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};

  const archive=async()=>{
    const r=await local('/api/download');
    assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const reopen=async bytes=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...OBJECTS);
  };
  const beforeBytes=await archive();
  assert.deepEqual(await reopen(beforeBytes),original);
  const edit=async(object,data,{status=200,op='uv_rename',at=revision}={})=>{
    const r=await local('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data,revision:at})});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({object,data,json}).slice(0,640));
    if(status===200)assert.equal(json.revision,++revision);
    return json;
  };
  const read=async(object,map,{status=200,at=revision}={})=>{
    const params=new URLSearchParams({object,revision:String(at),map});
    const r=await local('/api/uv?'+params,{headers:auth});
    const json=await r.json();
    assert.equal(r.status,status,JSON.stringify({object,map,json}).slice(0,430));
    return json;
  };
  async function sameLayout(object,map,nativeState){
    const corners=nativeState.mesh_attributes[map].values;
    const faces=nativeState.base.faces.map((face,id)=>({id,uv:face[1].map(i=>corners[i])}));
    assert.deepEqual(await read(object,map),{object,map,revision,faces});
  }
  const stamp=async()=>{
    const {revision,cursor,history,undo,redo,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,objectSelection,historyBytes:await fs.readFile(record),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  };
  async function reject(object,data,opts={}){
    const immutable=await stamp();
    const rejected=await edit(object,data,{status:422,...opts});
    assert.deepEqual(await stamp(),immutable);
    return rejected;
  }

  const beforeRead=await stamp();
  await sameLayout(MAIN,OLD,original[MAIN]);
  await sameLayout(LOCKED,OLD,original[LOCKED]);
  assert.deepEqual(await stamp(),beforeRead);
  assert.match((await state(LOCKED)).mesh.uvRenameBlock,/选择|可选/);
  for(const invalidName of [
    '', ' New', 'New ', '\ud800', 'X\u0000Y', '\u007fA', '\u0085B', '图'.repeat(22),
    OTHER, 'position', 'Ordinary attribute conflict', '.pn.New', '.vs.New', '.es.New',
    'Pin companion taken', 'Vertex flag taken', '限'.repeat(21),
  ])await reject(MAIN,command(invalidName));
  for(const invalid of [
    command('Irrelevant', OLD.trim()), command('No old layer', 'Missing'),
    command(RENDER, RENDER), {uvMap:OLD}, {newName:LONG}, {...command(LONG), apply:true},
  ])await reject(MAIN,invalid);
  await reject(OLD_RESERVED,command('Cannot rename reserved source','.pn.Legacy UV name'));
  await reject(MALFORMED_FLAGS,command('Cannot touch malformed old flag'));
  for(const name of [
    MAIN+' ', 'No UV target', 'Hidden UV target', 'Hidden-element UV target', 'Unselectable UV target',
    LOCKED, 'Shared UV target', 'Modified UV target', 'Shape-key UV target', 'Animated UV target',
    'UV target without face', 'UV target with a plain bound material', 'Material explicitly reads old UV',
    'Nested shader explicitly reads old UV', DATA_SOURCE,
  ])await reject(name,command('Refused rename'));
  await sameLayout(DATA_SOURCE,OLD,original[DATA_SOURCE]); // Extra consumer blocks write, not inspection.
  await reject(OVER,command(LIMIT_NEW,LIMIT_OLD));

  const archives=[beforeBytes];
  let preceding=original;
  for(const [object,oldName,newName] of [
    [MAIN,OLD,LONG], [MAIN,RENDER,RENAMED_RENDER], [LIMIT,LIMIT_OLD,LIMIT_NEW],
  ]) {
    const result=await edit(object,command(newName,oldName));
    assert.deepEqual(result.uvRename,{uvMap:oldName,newName});
    assert.equal(result.mesh.uvRenameBlock,null);
    assert.deepEqual(result.objectSelection,initial.objectSelection);
    const nextBytes=await archive();
    // The previous successful native save is always the sole oracle input;
    // no test changes a product snapshot or uses product rename logic.
    const prevFile=path.join(dir,'previous.blend');
    await fs.writeFile(prevFile,archives.at(-1));
    const nativeResult=witness(prevFile,'oracle',object,oldName,newName);
    const next=await reopen(nextBytes);
    assert.deepEqual(next,{...preceding,[object]:nativeResult},
      'Blender native assignment oracle; preserve coordinates, typed flags, role identities, attributes, ownership and selection');
    assert.deepEqual(result.mesh.uvInfo,{maps:nativeResult.uv_maps,active:nativeResult.uv_active,block:null});
    assert.deepEqual(result.mesh.uvRoleInfo,roles(nativeResult));
    assert.deepEqual(next[object].mesh_attributes[newName],preceding[object].mesh_attributes[oldName]);
    for(const prefix of prefixes){
      const previously=preceding[object].mesh_attributes[prefix+oldName];
      assert.deepEqual(next[object].mesh_attributes[prefix+newName],previously);
      assert.ok(!Object.hasOwn(next[object].mesh_attributes,prefix+oldName));
    }
    await read(object,oldName,{status:422});
    await sameLayout(object,newName,nativeResult);
    if(newName===LONG){
      await read(object,LONG,{status:409,at:initial.revision});
      await reject(MAIN,command('Old spelling is no longer available',OLD));
      await reject(MAIN,command(RENAMED_RENDER,RENDER),{status:409,at:initial.revision});
      assert.equal(Buffer.byteLength('.pn.'+LONG,'utf8'),67);
    }
    archives.push(nextBytes);
    preceding=next;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(MAIN,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),original);
  await sameLayout(MAIN,OLD,original[MAIN]);
  await read(MAIN,LONG,{status:422});
  for(const bytes of archives.slice(1)){
    await edit(MAIN,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive()),preceding);
  await sameLayout(MAIN,LONG,preceding[MAIN]);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
});

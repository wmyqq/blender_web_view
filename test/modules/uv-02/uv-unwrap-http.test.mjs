import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FIXTURE = fileURLToPath(new URL('./fixture.py', import.meta.url));
const ANGLE = 'Angle workpiece';
const CONFORMAL = 'Conformal workpiece';
const HIDDEN = 'Hidden face workpiece';
const NO_MAP = 'No map workpiece';
const COLLECTION_LOCKED = 'Visible unwrap target in locked collection';
const HUGE_SELECTION = 'Too many selected faces';
const PINNED = 'Selected pin workpiece';
const ALL_PINNED = 'All selected corners pinned';
const ACTIVE = ' 主图 · 展开 ';
const OTHER = '图'.repeat(21);
const SELECTION = [0, 1];
const OBJECTS = [ANGLE, CONFORMAL, PINNED];
const request = (method, ids = SELECTION, extra = {}) => ({method, mode: 'f', ids, uvMap: ACTIVE, ...extra});

test('UV-02: selected-only original UV loops from both Blender algorithms, with byte-exact archive history', {
  timeout: 110000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv02-'));
  const work = path.join(dir, 'work');
  const record = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source,
    BLENDER_BIN: bin, PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', FIXTURE, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  const nativeJson = (file, args) => {
    const log = native([file], args);
    const row = log.split('\n').find(line => line.startsWith('UV02_NATIVE '));
    assert.ok(row, log);
    return JSON.parse(row.slice('UV02_NATIVE '.length));
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive: true, force: true});
  });

  const createLog=native([], ['create', source, 'guards']);
  const version=createLog.match(/^UV02_VERSION (\d+\.\d+\.\d+)$/m)?.[1];
  assert.ok(version, 'fixture must identify the actual Blender version');
  const compat53=version==='5.3.1';
  const sourceBytes = await fs.readFile(source);
  const initialNative = nativeJson(source, ['inspect', ...OBJECTS]);
  const companionNames = ['.pn.', '.vs.', '.es.'].map(prefix => prefix + ACTIVE);
  const shared53={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'};
  function assertFlagsAreAbsent(scene) {
    for (const name of companionNames) {
      assert.equal(Object.hasOwn(scene[ANGLE].mesh_attributes, name), false,
        'reading an absent native flag must not materialize '+name);
    }
    if(compat53)for(const name of Object.keys(shared53)){
      assert.equal(Object.hasOwn(scene[ANGLE].mesh_attributes,name),false,
        'source UV unwrap must not materialize a scratch-only shared selection '+name);
    }
  }
  assertFlagsAreAbsent(initialNative);
  if(compat53){
    for(const object of [CONFORMAL,PINNED])for(const [name,domain]of Object.entries(shared53)){
      const face=domain==='FACE';
      const attribute=initialNative[object].mesh_attributes[name];
      assert.deepEqual(attribute,{domain,data_type:'BOOLEAN',
        values:Array.from({length:face?3:12},(_,i)=>face?i===2:i>=8)},
        'actual shared selection is global, authored and nonempty');
    }
  }
  if(compat53){
    // The per-map pin still has a real exact long companion name in 5.3.1.
    // Native UV selection is no longer per map; assert old named selection
    // attrs remain absent rather than manufacturing nonnative layer flags.
    assert.ok(Object.hasOwn(initialNative[CONFORMAL].mesh_attributes,'.pn.'+ACTIVE));
    for(const object of OBJECTS)for(const map of [ACTIVE,OTHER])for(const prefix of ['.vs.','.es.']){
      assert.equal(Object.hasOwn(initialNative[object].mesh_attributes,prefix+map),false);
    }
    assert.equal(Buffer.byteLength('.pn.'+OTHER,'utf8'),67);
    assert.ok(initialNative[ANGLE].mesh_attributes['.pn.'+OTHER].values.some(Boolean));
    assert.equal(initialNative[ANGLE].layer_state.flags[OTHER].pinned[10],true);
  }else{
    for (const name of companionNames) assert.ok(Object.hasOwn(initialNative[CONFORMAL].mesh_attributes, name));
    for (const prefix of ['.pn.', '.vs.', '.es.']) {
      const longFlag = prefix + OTHER;
      assert.equal(Buffer.byteLength(longFlag, 'utf8'), 67);
      assert.ok(initialNative[ANGLE].mesh_attributes[longFlag].values.some(Boolean),
        '67-byte native companion must be found under its exact full name');
    }
    assert.equal(initialNative[ANGLE].layer_state.flags[OTHER].pinned[10], true);
    assert.equal(initialNative[ANGLE].layer_state.flags[OTHER].vertex_selection[0], true);
    assert.equal(initialNative[ANGLE].layer_state.flags[OTHER].edge_selection[2], true);
  }


  const expected = {
    [ANGLE]: nativeJson(source, ['oracle', ANGLE, 'ANGLE_BASED', '0', '1']),
    [CONFORMAL]: nativeJson(source, ['oracle', CONFORMAL, 'CONFORMAL', '0', '1']),
    [PINNED]: nativeJson(source, ['oracle', PINNED, 'CONFORMAL', '0']),
  };
  assert.deepEqual(expected[ANGLE].changed, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(expected[CONFORMAL].changed, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(expected[PINNED].before[0], [.375, -.75]);
  assert.equal(expected[PINNED].after[0][1], -.75);
  assert.ok(Math.abs(expected[PINNED].after[0][0] - .375) <= 2 ** -25, 'at most one float32 ULP of raw pin drift');
  assert.deepEqual(expected[PINNED].changed.filter(i => i !== 0), [1, 2, 3]);
  const allPinned = nativeJson(source, ['oracle', ALL_PINNED, 'CONFORMAL', '0']);
  assert.deepEqual(allPinned.changed, [], 'the all-pinned witness is an exact native no-op');
  const partlyUnchanged = nativeJson(source, ['oracle', ALL_PINNED, 'CONFORMAL', '0', '1']);
  assert.deepEqual(partlyUnchanged.changed, [4, 5, 6, 7],
    'native would modify the second island even though the first pinned island has no change');
  for (const object of [ANGLE, CONFORMAL]) {
    const mesh = initialNative[object].base;
    for (const vertex of [2, 3]) {
      const [a, b] = mesh.faces.slice(0, 2).map(([vertices, loops]) =>
        expected[object].after[loops[vertices.indexOf(vertex)]]);
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > .05, 'native marked seam must separate both shared endpoints');
    }
  }
  for (const object of OBJECTS) {
    assert.equal(initialNative[object].layer_state.active, ACTIVE);
    assert.deepEqual(initialNative[object].layer_state.render, [false, true]);
    assert.deepEqual(initialNative[object].native_state.selected, ['Native active control']);
    assert.equal(initialNative[object].native_state.active, 'Native active control');
    assert.deepEqual(initialNative[object].native_state.selection_mode, [false, true, false]);
    assert.equal(initialNative[object].native_state.uv_sync, false);
    assert.deepEqual(initialNative[object].uv[ACTIVE], expected[object].before);
  }

  child = spawn(process.execPath, ['server/index.mjs'], {cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe']});
  done = once(child, 'exit');
  let stderr = '';
  child.stderr.on('data', chunk => stderr = (stderr + chunk).slice(-8192));
  const origin = await new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(new Error('Startup timed out: '+stderr)), 28000);
    child.stdout.on('data', chunk => {
      stdout = (stdout + chunk).slice(-8192);
      const ready = stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if (ready) {clearTimeout(timer); resolve(ready[1]);}
    });
    child.once('exit', code => {clearTimeout(timer); reject(new Error('Server exited '+code+': '+stderr));});
  });
  const fetchLocal = (route, opts = {}) => fetch(origin + route, {...opts,
    signal: AbortSignal.timeout(30000), headers: {...opts.headers, Connection: 'close'}});
  async function get(route) {
    const res = await fetchLocal(route);
    const json = await res.json();
    assert.equal(res.status, 200, JSON.stringify(json).slice(0, 400));
    return json;
  }
  const archive = async () => {
    const res = await fetchLocal('/api/download');
    assert.equal(res.status, 200);
    return Buffer.from(await res.arrayBuffer());
  };
  const reopen = async bytes => {
    await fs.writeFile(saved, bytes);
    return nativeJson(saved, ['inspect', ...OBJECTS]);
  };
  const state = () => get('/api/state');
  const initial = await state();
  let revision = initial.revision;
  const initialBytes = await archive();
  assert.deepEqual(await reopen(initialBytes), initialNative);
  const headers = {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token};
  async function edit(object, data, {expectedStatus = 200, op = 'uv_unwrap', at = revision} = {}) {
    const res = await fetchLocal('/api/edit', {method: 'POST', headers,
      body: JSON.stringify({op, object, data, revision: at})});
    const body = await res.json();
    assert.equal(res.status, expectedStatus, JSON.stringify({op, object, data, body}).slice(0, 700));
    if (expectedStatus === 200) assert.equal(body.revision, ++revision);
    return body;
  }
  async function reject(object, data, bytes, options = {}) {
    const before = await state();
    const beforeRecord = await fs.readFile(record);
    const beforeFiles = (await fs.readdir(work)).sort();
    await edit(object, data, {expectedStatus: 422, ...options});
    const after = await state();
    for (const name of ['objectSelection', 'revision', 'cursor', 'history', 'undo', 'redo']) {
      assert.deepEqual(after[name], before[name], name);
    }
    assert.deepEqual(await archive(), bytes);
    assert.deepEqual(await fs.readFile(record), beforeRecord);
    assert.deepEqual((await fs.readdir(work)).sort(), beforeFiles);
  }
  for (const patch of [
    {mode: 'v'}, {mode: 'e'}, {method: 'SMART_PROJECT'}, {expectedExtra: true},
    {ids: []}, {ids: [0, 0]}, {ids: [0, 3]}, {ids: [0, -1]}, {ids: [1, 1.1]},
    {ids: [1, '0']}, {ids: [0, true]}, {ids: [0, null]}, {ids: '0,1'},
    {uvMap: OTHER}, {uvMap: ACTIVE.trim()}, {uvMap: 'No such UV'}, {uvMap: ''}, {uvMap: null},
  ]) await reject(ANGLE, request('ANGLE_BASED', SELECTION, patch), initialBytes);
  await reject(ANGLE, {mode: 'f', ids: [0], method: 'ANGLE_BASED'}, initialBytes);
  await reject(ANGLE + ' ', request('ANGLE_BASED'), initialBytes);
  await reject(NO_MAP, request('CONFORMAL'), initialBytes);
  const lockedView = await get('/api/state?object='+encodeURIComponent(COLLECTION_LOCKED));
  assert.equal(lockedView.mesh.name, COLLECTION_LOCKED);
  assert.equal(lockedView.mesh.uvInfo.block, null, 'native collection select lock keeps read-only UV usable');
  assert.match(lockedView.mesh.uvUnwrapBlock, /选择|可选/, 'native collection select lock advertises a write block');
  await reject(COLLECTION_LOCKED, request('ANGLE_BASED'), initialBytes);
  await reject(ALL_PINNED, request('CONFORMAL', [0]), initialBytes);
  await reject(ALL_PINNED, request('CONFORMAL', [0, 1]), initialBytes); // Do not commit only the island with changes.
  await reject(HIDDEN, request('ANGLE_BASED', [0, 1]), initialBytes);
  await reject(HIDDEN, request('ANGLE_BASED', [0]), initialBytes); // Any hidden elements initially unsupported.
  for (const object of ['Modifier workpiece', 'Shared mesh workpiece', 'Shape-key workpiece', 'Animated workpiece']) {
    await reject(object, request('ANGLE_BASED'), initialBytes);
  }
  await reject(HUGE_SELECTION, request('ANGLE_BASED', Array.from({length: 2001}, (_, i) => i)), initialBytes);

  const archives = [initialBytes];
  const snapshots = [initialNative];
  const current = {...initialNative};
  const assertView = async (object, actual) => {
    const params = new URLSearchParams({object, map: ACTIVE, revision: String(revision)});
    const res = await fetchLocal('/api/uv?'+params, {headers: {'x-modeler-token': initial.token}});
    assert.equal(res.status, 200);
    const uv = actual.uv[ACTIVE];
    assert.deepEqual(await res.json(), {object, map: ACTIVE, revision,
      faces: actual.base.faces.map((face, id) => ({id, uv: face[1].map(i => uv[i])})),
    });
  };
  for (const [object, method, ids] of [
    [ANGLE, 'ANGLE_BASED', [1, 0]], [CONFORMAL, 'CONFORMAL', SELECTION], [PINNED, 'CONFORMAL', [0]],
  ]) {
    const json = await edit(object, request(method, ids));
    assert.equal(json.mesh.name, object);
    assert.equal(json.mesh.uvUnwrapBlock, null);
    assert.deepEqual(json.objectSelection, initial.objectSelection);
    assert.deepEqual(json.selected, ids.slice().sort((a, b) => a - b), 'acknowledge the same explicit face IDs');
    const oracle = expected[object];
    const pins = initialNative[object].layer_state.flags[ACTIVE].pinned;
    assert.deepEqual(json.uvUnwrap, {uvMap: ACTIVE, method, selectedFaces: ids.length,
      changedLoops: oracle.changed.filter(i => !pins[i]).length});
    const bytes = await archive();
    const result = await reopen(bytes);
    // Native Blender may round a pinned corner by one float32 ULP. The web
    // transaction's stronger contract is to retain the exact source pin.
    const finalUV = oracle.after.map((value, i) => pins[i] ? oracle.before[i] : value);
    const attrs = initialNative[object].mesh_attributes;
    current[object] = {...initialNative[object], uv: {...initialNative[object].uv, [ACTIVE]: finalUV},
      mesh_attributes: {...attrs, [ACTIVE]: {...attrs[ACTIVE], values: finalUV}}};
    assertFlagsAreAbsent(result);
    assert.deepEqual(result, current,
      'only selected active-layer loop UV coordinates may differ, exactly as independent native Edit Mode oracle');
    const touched = ids.flatMap(faceId => result[object].base.faces[faceId][1]);
    const actualChanged = result[object].uv[ACTIVE].flatMap((value, i) =>
      value[0] !== oracle.before[i][0] || value[1] !== oracle.before[i][1] ? [i] : []);
    assert.deepEqual(actualChanged, oracle.changed.filter(i => !pins[i]));
    assert.ok(actualChanged.every(i => touched.includes(i)));
    await assertView(object, result[object]);
    if (object !== PINNED) {
      await reject(object, request(method, ids), bytes); // Repeating this unpinned solve is an exact no-op.
    }
    if (object === ANGLE) {
      const afterNoOp = await reopen(await archive());
      assertFlagsAreAbsent(afterNoOp);
      assert.deepEqual(afterNoOp, current);
      const stages = [initialNative, result, afterNoOp];
      const counts = stages.map(scene => Object.keys(scene[ANGLE].mesh_attributes).length);
      const flags = stages.map(scene => companionNames.filter(name => Object.hasOwn(scene[ANGLE].mesh_attributes, name)).length);
      t.diagnostic(`bare source / success / no-op reopen: ${counts.join('/')} attributes, ${flags.join('/')} active UV flag attributes`);
      await reject(ANGLE, request(method, ids), bytes, {expectedStatus: 409, at: initial.revision});
    }
    archives.push(bytes);
    snapshots.push(result);
  }

  for (const bytes of archives.slice(0, -1).reverse()) {
    await edit(ANGLE, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), snapshots[0]);
  for (const bytes of archives.slice(1)) {
    await edit(ANGLE, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), snapshots.at(-1));
  assert.deepEqual(await fs.readFile(source), sourceBytes);
});

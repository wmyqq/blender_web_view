import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const MAIN = 'Native active UV workpiece';
const PEER = 'Independent UV peer';
const LIMIT = '64 imported UV layers';
const OVER = '65 imported UV layers';
const COLLECTION_LOCKED = 'Visible UV activate target in locked collection';
const OLD = ' 旧活动UV · 原生 ';
const TARGET = '图'.repeat(21);
const RENDER = '渲染 UV +%&#';
const FOCUS = '原生通用属性 · 角点';
const FIRST_AT_CAP = 'Imported layer 00';
const LAST_AT_CAP = 'Imported layer 63';
const OBJECTS = [MAIN, PEER, LIMIT, COLLECTION_LOCKED];
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FIXTURE = fileURLToPath(new URL('./fixture.py', import.meta.url));
const command = (uvMap, fromMap = OLD) => ({uvMap, fromMap});
const roles = native => ({render: native.uv_render, clone: native.uv_clone});
const unavailableRoles = {render: null, clone: null};

test('UV-04: only the native editing UV target changes, not rendering or stored coordinates', {
  timeout: 105000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv04-'));
  const work = path.join(dir, 'work');
  const journalPath = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source, BLENDER_BIN: bin,
    PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', FIXTURE, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  const witness = (filename, ...args) => {
    const log = native([filename], args);
    const row = log.split('\n').find(line => line.startsWith('UV04_NATIVE '));
    assert.ok(row, log);
    return JSON.parse(row.slice('UV04_NATIVE '.length));
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive: true, force: true});
  });

  native([], ['create', source]);
  const sourceBytes = await fs.readFile(source);
  const initialNative = witness(source, 'inspect', ...OBJECTS);
  assert.deepEqual(initialNative[MAIN].uv_maps, [OLD, TARGET, RENDER]);
  assert.equal(initialNative[MAIN].uv_active, OLD);
  assert.equal(initialNative[MAIN].uv_render, RENDER);
  assert.equal(initialNative[MAIN].uv_clone, OLD);
  assert.equal(initialNative[MAIN].attribute_active, FOCUS);
  assert.equal(initialNative[MAIN].color_active, '颜色 · 角');
  assert.equal(initialNative[MAIN].color_default, '颜色 · 点');
  assert.equal(initialNative[LIMIT].uv_maps.length, 64);
  assert.equal(initialNative[LIMIT].attribute_active, null);
  assert.deepEqual(roles(initialNative[LIMIT]), {render: 'Imported layer 02', clone: 'Imported layer 01'});
  assert.equal(Buffer.byteLength(TARGET, 'utf8'), 63);
  const values = initialNative[MAIN].mesh_attributes[TARGET].values.flat();
  assert.ok(values.some(v => v < 0) && values.some(v => v > 1));
  for (const prefix of ['.pn.', '.vs.', '.es.']) {
    assert.equal(Buffer.byteLength(prefix+TARGET, 'utf8'), 67);
    assert.ok(initialNative[MAIN].mesh_attributes[prefix+TARGET].values.some(Boolean));
    assert.ok(!Object.hasOwn(initialNative[MAIN].mesh_attributes, prefix+RENDER));
  }
  assert.deepEqual(initialNative[MAIN], initialNative[PEER]);
  assert.equal(initialNative[MAIN].base.users, 1);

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
  const fetchLocal = (route, opts = {}) => fetch(origin+route, {...opts, signal: AbortSignal.timeout(30000),
    headers: {...opts.headers, Connection: 'close'}});
  async function state(object) {
    const response = await fetchLocal('/api/state'+(object ? '?object='+encodeURIComponent(object) : ''));
    const json = await response.json();
    assert.equal(response.status, 200, JSON.stringify(json).slice(0, 420));
    if (object) assert.equal(json.mesh.name, object);
    return json;
  }
  async function archive() {
    const response = await fetchLocal('/api/download');
    assert.equal(response.status, 200);
    return Buffer.from(await response.arrayBuffer());
  }
  const reopen = async bytes => {
    await fs.writeFile(saved, bytes);
    return witness(saved, 'inspect', ...OBJECTS);
  };
  const initial = await state(MAIN);
  let revision = initial.revision;
  const initialBytes = await archive();
  assert.deepEqual(await reopen(initialBytes), initialNative);
  assert.deepEqual(initial.mesh.uvInfo, {maps: [OLD, TARGET, RENDER], active: OLD, block: null});
  assert.equal(initial.mesh.uvActivateBlock, null);
  assert.deepEqual(initial.mesh.uvRoleInfo, roles(initialNative[MAIN]));
  assert.deepEqual((await state(LIMIT)).mesh.uvRoleInfo, roles(initialNative[LIMIT]));

  async function edit(object, data, {status = 200, op = 'uv_activate', at = revision} = {}) {
    const response = await fetchLocal('/api/edit', {method: 'POST',
      headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
      body: JSON.stringify({op, object, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify({op, object, data, json}).slice(0, 560));
    if (status === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  async function read(object, map, {status = 200, at = revision} = {}) {
    const query = new URLSearchParams({object, revision: String(at), map});
    const r = await fetchLocal('/api/uv?'+query, {headers: {'x-modeler-token': initial.token}});
    const json = await r.json();
    assert.equal(r.status, status, JSON.stringify(json).slice(0, 420));
    return json;
  }
  const historyStamp = async () => {
    const {revision, cursor, history, undo, redo, objectSelection} = await state();
    return {revision, cursor, history, undo, redo, objectSelection,
      journal: await fs.readFile(journalPath), files: (await fs.readdir(work)).sort()};
  };
  const verifyLayout = async (object, map, native) => {
    const values = native.mesh_attributes[map].values;
    const faces = native.base.faces.map((face, id) => ({id, uv: face[1].map(i => values[i])}));
    assert.deepEqual(await read(object, map), {object, map, revision, faces});
  };
  const beforeBrowsing = await historyStamp();
  await verifyLayout(MAIN, RENDER, initialNative[MAIN]);
  await verifyLayout(MAIN, TARGET, initialNative[MAIN]);
  const afterBrowsing = await state(MAIN);
  assert.equal(afterBrowsing.mesh.uvInfo.active, OLD, 'viewing another map must not change native editing focus');
  assert.deepEqual(afterBrowsing.mesh.uvRoleInfo, roles(initialNative[MAIN]));

  const previewFrame = initial.frame === 2 ? 3 : 2;
  const previewResponse = await fetchLocal('/api/preview-frame', {method: 'POST',
    headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
    body: JSON.stringify({object: MAIN, revision, frame: previewFrame, sequence: 1})});
  const preview = await previewResponse.json();
  assert.equal(previewResponse.status, 200, JSON.stringify(preview).slice(0, 420));
  assert.equal(preview.sequence, 1);
  assert.equal(preview.frame, previewFrame);
  assert.equal(preview.mesh.name, MAIN);
  assert.deepEqual(preview.mesh.uvRoleInfo, unavailableRoles, 'evaluated preview cannot advertise native layer roles');
  assert.deepEqual((await state(MAIN)).mesh.uvRoleInfo, roles(initialNative[MAIN]));
  assert.deepEqual(await historyStamp(), beforeBrowsing);
  assert.deepEqual(await archive(), initialBytes);
  async function reject(object, data, bytes = initialBytes, opts = {}) {
    const before = await historyStamp();
    await edit(object, data, {status: 422, ...opts});
    assert.deepEqual(await historyStamp(), before);
    assert.deepEqual(await archive(), bytes);
  }
  for (const data of [
    command(OLD), command(TARGET, OLD.trim()), command(TARGET, RENDER),
    command(TARGET, ''), command(TARGET, null), command(TARGET, {}), command('', OLD),
    command(null), command('Absent UV map'), command('图'.repeat(22)), command('Bad\u0000name'),
    {uvMap: TARGET}, {fromMap: OLD}, {...command(TARGET), setRender: true},
  ]) await reject(MAIN, data);
  for (const object of [
    MAIN+' ', 'No UV target', 'Hidden UV target', 'Hidden-element UV target',
    'Unselectable UV target', 'Shared UV target', 'Modified UV target',
    'Shape-key UV target', 'Animated UV target', 'UV target without face',
  ]) await reject(object, command(TARGET));
  await reject(OVER, command(LAST_AT_CAP, FIRST_AT_CAP));
  await read(OVER, LAST_AT_CAP, {status: 422});
  for (const object of [OVER, 'No UV target', 'Unselectable UV target', 'Shared UV target']) {
    const snapshot = (await state(object)).mesh;
    assert.ok(snapshot.uvActivateBlock, 'write guard must surface an independent reason');
    if (object === OVER || object === 'No UV target') {
      assert.deepEqual(snapshot.uvRoleInfo, unavailableRoles, 'missing/over-cap UV layouts cannot advertise roles');
    }
  }

  const lockedView = await state(COLLECTION_LOCKED);
  assert.deepEqual(lockedView.mesh.uvInfo, {maps: [OLD, TARGET, RENDER], active: OLD, block: null},
    'a native collection select lock does not block reading a visible mesh');
  assert.match(lockedView.mesh.uvActivateBlock, /可选|选择/);
  assert.deepEqual(lockedView.mesh.uvRoleInfo, roles(initialNative[COLLECTION_LOCKED]));
  await verifyLayout(COLLECTION_LOCKED, TARGET, initialNative[COLLECTION_LOCKED]);
  await reject(COLLECTION_LOCKED, command(TARGET));
  assert.equal((await state(COLLECTION_LOCKED)).mesh.uvInfo.active, OLD);

  const expected = {...initialNative};
  const archives = [initialBytes];
  for (const [object, from, to] of [
    [MAIN, OLD, TARGET], [LIMIT, FIRST_AT_CAP, LAST_AT_CAP], [MAIN, TARGET, OLD],
  ]) {
    const response = await edit(object, command(to, from));
    assert.equal(response.mesh.name, object);
    assert.equal(response.mesh.uvActivateBlock, null);
    assert.deepEqual(response.mesh.uvInfo, {maps: initialNative[object].uv_maps, active: to, block: null});
    assert.deepEqual(response.objectSelection, initial.objectSelection);
    assert.deepEqual(response.mesh.uvRoleInfo, roles(initialNative[object]),
      'switching the editing map must not change read-only render or clone role metadata');
    const bytes = await archive();
    expected[object] = witness(source, 'oracle', object, to);
    const after = await reopen(bytes);
    assert.deepEqual(after, expected, 'original UV coords/flags/topology/selector and peers remain exact');
    const untouched = {...after[object], uv_active: initialNative[object].uv_active};
    assert.deepEqual(untouched, initialNative[object], 'only the editing UV pointer may change');
    await verifyLayout(object, to, after[object]);
    if (object === MAIN && to === TARGET) {
      await reject(MAIN, command(RENDER, OLD), bytes); // Lower-level fromMap stale, current global revision.
      await reject(MAIN, command(RENDER, TARGET), bytes, {status: 409, at: initial.revision});
      await read(MAIN, TARGET, {status: 409, at: initial.revision});
    }
    archives.push(bytes);
  }

  for (const bytes of archives.slice(0, -1).reverse()) {
    await edit(MAIN, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), initialNative);
  assert.equal((await state(MAIN)).mesh.uvInfo.active, OLD);
  assert.equal((await state(LIMIT)).mesh.uvInfo.active, FIRST_AT_CAP);
  for (const bytes of archives.slice(1)) {
    await edit(MAIN, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), expected);
  const finalLimit = await state(LIMIT);
  assert.equal(finalLimit.mesh.uvInfo.active, LAST_AT_CAP);
  assert.deepEqual(finalLimit.mesh.uvRoleInfo, roles(initialNative[LIMIT]));
  assert.deepEqual(await fs.readFile(source), sourceBytes);
});

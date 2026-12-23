import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ZERO = 'First UV in blank mesh';
const COPY = 'Copy native active UV';
const PEER = 'Independent mesh ID peer';
const CAPPED = 'Native UV capacity boundary';
const COLLECTION_LOCKED = 'Visible UV create target in locked collection';
const RENDER = '渲染图 + #%';
const ACTIVE = ' 当前图 · 原生 ';
const ZERO_NAME = '图'.repeat(21);
const COPY_NAME = '派生 UV · 工件';
const EIGHTH = 'Eighth active UV';
const ATTR_FOCUS = 'Attribute focus · 角点';
const COMPANIONS = ['Pin collision', 'Vertex selection collision', 'Edge selection collision', '限'.repeat(21)];
const OBJECTS = [ZERO, COPY, PEER, CAPPED];
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const FIXTURE = fileURLToPath(new URL('./fixture.py', import.meta.url));
const command = (name, method = 'EMPTY', sourceMap = null) => ({name, method, sourceMap});

test('UV-03: explicitly create zero and active-copy UV layers without native aliasing or implicit unwrap', {
  timeout: 125000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv03-'));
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
    const output = native([filename], args);
    const row = output.split('\n').find(line => line.startsWith('UV03_NATIVE '));
    assert.ok(row, output);
    return JSON.parse(row.slice('UV03_NATIVE '.length));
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
  assert.equal(initialNative[ZERO].active, null);
  assert.deepEqual(initialNative[ZERO].uv, []);
  assert.deepEqual(initialNative[COPY].uv.map(row => row.name), [RENDER, ACTIVE]);
  assert.deepEqual(initialNative[COPY].uv.map(row => row.render), [true, false]);
  assert.deepEqual(initialNative[COPY].uv.map(row => row.clone), [true, false]);
  assert.equal(initialNative[COPY].active, ACTIVE);
  assert.equal(initialNative[COPY].base.users, 1);
  assert.equal(initialNative[PEER].base.users, 1);
  assert.deepEqual(initialNative[COPY], initialNative[PEER], 'independent mesh copy has the same authored UVs and flags');
  assert.equal(initialNative[CAPPED].uv.length, 7);
  for (const object of OBJECTS) {
    assert.equal(initialNative[object].attribute_active, object === ZERO ? null : ATTR_FOCUS);
    assert.notEqual(initialNative[object].active, ATTR_FOCUS);
    assert.equal(initialNative[object].attributes[ATTR_FOCUS].domain, 'CORNER');
    assert.equal(initialNative[object].attributes[ATTR_FOCUS].type, 'BOOLEAN');
  }
  assert.equal(Buffer.byteLength(ZERO_NAME, 'utf8'), 63);
  assert.equal(Buffer.byteLength('.pn.' + COMPANIONS.at(-1), 'utf8'), 67);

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
  async function state(object) {
    const response = await fetchLocal('/api/state'+(object ? '?object='+encodeURIComponent(object) : ''));
    const json = await response.json();
    assert.equal(response.status, 200, JSON.stringify(json).slice(0, 500));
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
  const initial = await state(ZERO);
  assert.deepEqual(initial.mesh.uvInfo.maps, []);
  assert.equal(initial.mesh.uvInfo.active, null);
  assert.ok(initial.mesh.uvInfo.block, 'a missing read layout must not disable the new-layer write entry point');
  assert.equal(initial.mesh.uvCreateBlock, null);
  let revision = initial.revision;
  const initialBytes = await archive();
  assert.deepEqual(await reopen(initialBytes), initialNative);

  async function edit(object, data, {status = 200, op = 'uv_create', at = revision} = {}) {
    const response = await fetchLocal('/api/edit', {method: 'POST',
      headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
      body: JSON.stringify({op, object, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify({op, object, data, json}).slice(0, 600));
    if (status === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  async function uv(object, map, {status = 200, at = revision} = {}) {
    const params = new URLSearchParams({object, map, revision: String(at)});
    const response = await fetchLocal('/api/uv?'+params, {headers: {'x-modeler-token': initial.token}});
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify({object, map, json}).slice(0, 600));
    return json;
  }
  async function reject(object, data, bytes = initialBytes, options = {}) {
    const originalState = await state();
    const originalFiles = (await fs.readdir(work)).sort();
    const originalJournal = await fs.readFile(journalPath);
    await edit(object, data, {status: 422, ...options});
    const after = await state();
    for (const key of ['revision', 'cursor', 'history', 'undo', 'redo', 'objectSelection']) {
      assert.deepEqual(after[key], originalState[key], key);
    }
    assert.deepEqual((await fs.readdir(work)).sort(), originalFiles);
    assert.deepEqual(await fs.readFile(journalPath), originalJournal);
    assert.deepEqual(await archive(), bytes);
  }
  for (const invalidName of [
    '', ' ', ' UV', 'UV ', 'bad\u0000name', 'bad\u007fname', 'bad\u0085name', '坏\n名', '\ud800', '图'.repeat(22),
    'position', 'Existing non-UV attribute', RENDER, '.pn.Test', '.vs.Test', '.es.Test', ...COMPANIONS,
  ]) await reject(COPY, command(invalidName));
  for (const malformed of [
    {name: 'Missing source field', method: 'EMPTY'},
    {...command('Unknown method'), method: 'ZERO'},
    {...command('Extra setting'), activate: false},
    command('EMPTY cannot have a source map', 'EMPTY', ACTIVE),
    command('COPY cannot have a null source', 'COPY_ACTIVE', null),
    command('Wrong active source exact name', 'COPY_ACTIVE', ACTIVE.trim()),
    command('Wrong source from existing nonactive map', 'COPY_ACTIVE', RENDER),
  ]) await reject(COPY, malformed);
  await reject(ZERO, command('Nothing to copy', 'COPY_ACTIVE', ACTIVE));
  const collectionLocked = await state(COLLECTION_LOCKED);
  assert.equal(collectionLocked.mesh.uvInfo.block, null, 'collection select lock must not block UV reads');
  assert.match(collectionLocked.mesh.uvCreateBlock, /选择|可选/, 'native collection select lock advertises a write block');
  await reject(COLLECTION_LOCKED, command('Archive must not gain this UV'));
  for (const name of [
    'Copy native active UV ', 'Hidden UV target', 'Hidden UV element', 'Shared UV datablock',
    'UV target with modifier', 'UV target with shape keys', 'UV target with animation', 'UV target without faces',
  ]) await reject(name, command('New map'));

  const history = [initialBytes];
  const expected = {...initialNative};
  const checkView = async (object, name, nativeState) => {
    const coords = nativeState.uv.find(row => row.name === name).coords;
    const faces = nativeState.topology.faces.map((face, id) => ({id, uv: face[1].map(loop => coords[loop])}));
    assert.deepEqual(await uv(object, name), {revision, object, map: name, faces});
  };
  for (const [object, config] of [
    [ZERO, command(ZERO_NAME)], [COPY, command(COPY_NAME, 'COPY_ACTIVE', ACTIVE)], [CAPPED, command(EIGHTH)],
  ]) {
    const {name, method} = config;
    const json = await edit(object, config);
    const bytes = await archive();
    const actual = await reopen(bytes);
    expected[object] = witness(source, 'oracle', object, name, method);
    assert.deepEqual(actual, expected, 'native RNA creation oracle, unchanged flags/topology/selection and no peer alias');
    assert.deepEqual(actual[object].uv.slice(0, -1), initialNative[object].uv);
    assert.equal(actual[object].active, name);
    assert.equal(actual[object].attribute_active, initialNative[object].attribute_active,
      'adding and activating a UV map must preserve the separate general active attribute by exact name');
    assert.deepEqual(actual[object].native, initialNative[object].native);
    const added = actual[object].uv.at(-1);
    assert.equal(added.render, object === ZERO);
    assert.equal(added.clone, object === ZERO);
    for (const key of ['pins', 'vertices', 'edges']) assert.ok(added[key].every(x => x === false), 'copy coordinates only');
    for (const prefix of ['.pn.', '.vs.', '.es.']) assert.ok(!Object.hasOwn(actual[object].attributes, prefix+name));
    if (method === 'EMPTY') {
      assert.ok(added.coords.every(value => value[0] === 0 && value[1] === 0), 'no layout, unwrap, or projection');
    } else {
      const activeLayer = initialNative[object].uv.find(row => row.name === ACTIVE);
      assert.deepEqual(added.coords, activeLayer.coords);
      assert.ok(added.coords.flat().some(x => x < 0) && added.coords.flat().some(x => x > 1));
    }
    assert.equal(json.mesh.name, object);
    assert.deepEqual(json.mesh.uvInfo, {maps: actual[object].uv.map(row => row.name), active: name, block: null});
    assert.deepEqual(json.objectSelection, initial.objectSelection);
    await checkView(object, name, actual[object]);
    if (object === ZERO) {
      await uv(object, name, {status: 409, at: initial.revision});
      await reject(COPY, command(COPY_NAME, 'COPY_ACTIVE', ACTIVE), bytes, {at: initial.revision, status: 409});
      await reject(ZERO, command(name), bytes);
    }
    if (object === CAPPED) {
      assert.equal(json.mesh.uvInfo.maps.length, 8);
      assert.ok(json.mesh.uvCreateBlock);
      await reject(CAPPED, command('Ninth layer is rejected'), bytes);
    }
    history.push(bytes);
  }
  for (const bytes of history.slice(0, -1).reverse()) {
    await edit(ZERO, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  await uv(ZERO, ZERO_NAME, {status: 422});
  await uv(COPY, COPY_NAME, {status: 422});
  assert.deepEqual(await reopen(await archive()), initialNative);
  for (const bytes of history.slice(1)) {
    await edit(ZERO, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), expected);
  await checkView(COPY, COPY_NAME, expected[COPY]);
  assert.deepEqual(await archive(), history.at(-1), 'latest layout GET did not write');
  assert.deepEqual(await fs.readFile(source), sourceBytes);
});

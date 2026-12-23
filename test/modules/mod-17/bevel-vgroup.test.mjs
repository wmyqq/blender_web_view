import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const EDGE = 'Group-limited edges';
const VERTEX = 'Group-limited vertices';
const INVERTED = 'Imported inverted group bevel';
const OVER_CAP = 'Too many deform groups';
const TARGET = 'Target group bevel';
const CORNER = 'Corner · 组';
const LOCKED = 'Locked · 锁';
const EMPTY = 'Empty · 空';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));

test('MOD-17: bind existing groups to native edge and vertex Bevel independently', {
  timeout: 120000,
}, async t => {
  const proj = await fs.mkdtemp(path.join(tmpdir(), 'blender-mod17-'));
  const source = path.join(proj, 'source.blend');
  const saved = path.join(proj, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: path.join(proj, 'work'), BLEND_SOURCE: source,
    BLENDER_BIN: bin, XDG_CONFIG_HOME: path.join(proj, 'xdg'), PORT: '0'};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', fixture, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  const witness = (filename, object, ...expected) => {
    const log = native([filename], ['inspect', object, ...expected]);
    const match = log.split('\n').find(line => line.startsWith('MOD17_NATIVE '));
    assert.ok(match, log);
    return JSON.parse(match.slice('MOD17_NATIVE '.length));
  };
  const inspect = async (bytes, object) => {
    await fs.writeFile(saved, bytes);
    return witness(saved, object);
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(proj, {recursive: true, force: true});
  });

  native([], ['create', source]);
  const unchangedSource = await fs.readFile(source);
  child = spawn(process.execPath, ['server/index.mjs'], {cwd: root, env, stdio: ['ignore', 'pipe', 'pipe']});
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
  const fetchLocal = (url, options = {}) => fetch(origin + url, {...options,
    headers: {...options.headers, Connection: 'close'}, signal: AbortSignal.timeout(30000)});
  async function state(object) {
    const response = await fetchLocal('/api/state'+(object ? '?object='+encodeURIComponent(object) : ''));
    const json = await response.json();
    assert.equal(response.status, 200, JSON.stringify(json).slice(0, 550));
    if (object) assert.equal(json.mesh.name, object);
    return json;
  }
  async function archive() {
    const response = await fetchLocal('/api/download');
    assert.equal(response.status, 200);
    return Buffer.from(await response.arrayBuffer());
  }
  const initial = await state(EDGE);
  const initialBytes = await archive();
  let revision = initial.revision;
  async function post(object, patch, {expected = 200, op = 'bevel_modifier', at = revision} = {}) {
    const data = op === 'bevel_modifier' ? {method: 'update', modifier: TARGET, settings: patch} : {};
    const response = await fetchLocal('/api/edit', {method: 'POST',
      headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
      body: JSON.stringify({op, object, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, expected, JSON.stringify({object, patch, response: json}).slice(0, 600));
    if (expected === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  async function bad(object, patch, bytes = initialBytes, options = {}) {
    const before = await state();
    await post(object, patch, {expected: 422, ...options});
    const after = await state();
    assert.equal(after.revision, revision);
    assert.equal(after.cursor, before.cursor);
    assert.deepEqual(after.history, before.history);
    assert.deepEqual(await archive(), bytes, 'rejected binding may not create or rewrite a native save');
  }
  const history = [initialBytes];
  const expectedCounts = {
    [EDGE]: {[CORNER]: [20, 33, 15], [LOCKED]: [12, 18, 8], [EMPTY]: [8, 12, 6]},
    [VERTEX]: {[CORNER]: [32, 48, 18], [LOCKED]: [20, 30, 12], [EMPTY]: [8, 12, 6]},
    [INVERTED]: {[EMPTY]: [56, 108, 54]},
  };
  async function bind(object, name, first, before) {
    const json = await post(object, first ? {limitMethod: 'VGROUP', vertexGroup: name} : {vertexGroup: name});
    const bytes = await archive();
    const actual = await inspect(bytes, object);
    // Oracle modifies only in-memory RNA in a different Blender process.
    assert.deepEqual(actual, witness(source, object, name));
    assert.deepEqual(actual.base, before.base, 'base cage, attrs, UV, group members and lock bits must not change');
    const [, original] = before.mods;
    assert.deepEqual(actual.mods, [before.mods[0], {...original, limit_method: 'VGROUP', vertex_group: name}]);
    assert.equal(json.mesh.modifierInfo.at(-1).bevel.vertexGroup, name);
    assert.equal(json.mesh.modifierInfo.at(-1).bevel.limitMethod, 'VGROUP');
    assert.equal(json.mesh.modifierInfo.at(-1).bevel.invertVertexGroup, original.invert_vertex_group);
    assert.deepEqual(actual.evaluated.counts, expectedCounts[object][name]);
    const ev = json.mesh.evaluated;
    assert.deepEqual([ev.vertices.length, ev.edges.length, ev.faces.length], actual.evaluated.counts);
    history.push(bytes);
    return {bytes, actual};
  }

  // The imported target remembers a valid name, but entering VGROUP still
  // requires an explicit disambiguating name in the same patch.
  for (const patch of [
    {limitMethod: 'VGROUP'},
    {vertexGroup: CORNER},
    {limitMethod: 'ANGLE', vertexGroup: CORNER},
    {limitMethod: 'VGROUP', vertexGroup: ''},
    {limitMethod: 'VGROUP', vertexGroup: 'Missing'},
    {limitMethod: 'VGROUP', vertexGroup: 'Corner · 组 '},
    {limitMethod: 'VGROUP', vertexGroup: null},
    {limitMethod: 'VGROUP', vertexGroup: CORNER, angleLimit: 45, width: .2},
    {limitMethod: 'VGROUP', vertexGroup: CORNER, segments: 13},
  ]) await bad(EDGE, patch);
  await bad(OVER_CAP, {limitMethod: 'VGROUP', vertexGroup: CORNER});
  await bad(EDGE, {limitMethod: 'VGROUP', vertexGroup: CORNER}, initialBytes,
    {expected: 409, at: initial.revision + 1});

  // Binding is blocked at the group-list cap, not ordinary Bevel controls.
  const cappedBefore = await inspect(initialBytes, OVER_CAP);
  const capResponse = await post(OVER_CAP, {width: .2});
  const cappedBytes = await archive();
  const cappedAfter = await inspect(cappedBytes, OVER_CAP);
  assert.equal(capResponse.mesh.name, OVER_CAP);
  assert.deepEqual(cappedAfter.base, cappedBefore.base);
  // Blender exposes width and width_pct as aliases of one native amount.
  assert.deepEqual(cappedAfter, witness(source, OVER_CAP, '--width', '0.2'));
  history.push(cappedBytes);

  const baseline = {};
  const latest = {};
  for (const object of [EDGE, VERTEX]) {
    baseline[object] = await inspect(history.at(-1), object);
    const corner = await bind(object, CORNER, true, baseline[object]);
    await bad(object, {vertexGroup: CORNER}, corner.bytes);
    await bad(object, {vertexGroup: ''}, corner.bytes);
    await bad(object, {vertexGroup: LOCKED, angleLimit: 10}, corner.bytes);
    const locked = await bind(object, LOCKED, false, baseline[object]);
    assert.notDeepEqual(locked.actual.evaluated.coords, corner.actual.evaluated.coords);
    const empty = await bind(object, EMPTY, false, baseline[object]);
    assert.notDeepEqual(empty.actual.evaluated.coords, locked.actual.evaluated.coords);
    latest[object] = empty.actual;
  }
  const invertedBefore = await inspect(history.at(-1), INVERTED);
  await bad(INVERTED, {vertexGroup: EMPTY, invertVertexGroup: false}, history.at(-1));
  const invertedEmpty = await bind(INVERTED, EMPTY, false, invertedBefore);
  assert.equal(invertedEmpty.actual.mods.at(-1).invert_vertex_group, true);
  assert.ok(invertedEmpty.actual.evaluated.counts[2] > 6, 'inverse empty group is enabled on every edge');
  assert.deepEqual(await inspect(history.at(-1), EDGE), latest[EDGE], 'editing another object does not retarget the previous Bevel');
  for (const bytes of history.slice(0, -1).reverse()) {
    await post(EDGE, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await inspect(await archive(), EDGE), baseline[EDGE]);
  for (const bytes of history.slice(1)) {
    await post(EDGE, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await inspect(await archive(), VERTEX), latest[VERTEX]);
  assert.deepEqual(await fs.readFile(source), unchangedSource);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SMALL = 'Pack margin .01';
const LARGE = 'Pack margin .02';
const PINNED = 'Pinned active UV';
const DEGENERATE = 'Zero area UV';
const NO_MAP = 'Pack target without UV';
const HIDDEN = 'Pack target has hidden face';
const HIDDEN_OBJECT = 'Hidden pack object';
const SHARED = 'Pack target shared mesh';
const LOCKED = 'Pack target with collection select lock';
const BUDGET = 'Pack target exceeds face budget';
const CROWD = '500 islands overflow at margin .05';
const FIXED = 'Exact pack fixed point';
const ACTIVE = ' 活动 UV · 打包 ';
const OTHER = '渲染与其它 UV +%';
const CHECKED = [SMALL, LARGE, LOCKED];
const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));
const command = (margin, uvMap = ACTIVE) => ({uvMap, margin});

function extents(coords) {
  return [0, 1].map(i => [Math.min(...coords.map(v => v[i])), Math.max(...coords.map(v => v[i]))]);
}
function packedGeometry(original, next) {
  assert.ok(next.flat().every(v => Number.isFinite(v) && v >= -1e-6 && v <= 1 + 1e-6));
  const [a, b] = [extents(next.slice(0, 4)), extents(next.slice(4))];
  assert.ok(a.some((x, i) => x[1] < b[i][0] || b[i][1] < x[0]), 'the disjoint rectangles must remain UV islands');
  for (const indices of [[0, 1, 2, 3], [4, 5, 6, 7]]) {
    const ratios = indices.flatMap((i, index) => indices.slice(index+1).map(j =>
      Math.hypot(next[i][0]-next[j][0], next[i][1]-next[j][1]) /
        Math.hypot(original[i][0]-original[j][0], original[i][1]-original[j][1])));
    assert.ok(Math.min(...ratios) > 0);
    assert.ok(Math.max(...ratios)/Math.min(...ratios)-1 <= 2e-5, 'pack must not reshape existing islands');
  }
}

test('UV-05: whole-map native Pack Islands writes only existing active UV corners and rejects unsafe output', {
  timeout: 125000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv05-'));
  const work = path.join(dir, 'work');
  const record = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source,
    BLENDER_BIN: bin, PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', fixture, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  const witness = (file, ...args) => {
    const log = native([file], args);
    const row = log.split('\n').find(line => line.startsWith('UV05_NATIVE '));
    assert.ok(row, log);
    return JSON.parse(row.slice('UV05_NATIVE '.length));
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive: true, force: true});
  });

  native([], ['create', source]);
  const immutableSource = await fs.readFile(source);
  const original = witness(source, 'inspect', ...CHECKED);
  const nativeCases = {
    [SMALL]: witness(source, 'oracle', SMALL, '.01'),
    [LARGE]: witness(source, 'oracle', LARGE, '.02'),
  };
  for (const object of [SMALL, LARGE]) {
    const expected = nativeCases[object];
    const model = original[object];
    assert.deepEqual(expected.before, model.attributes[ACTIVE].values);
    assert.deepEqual(expected.changed, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.ok(expected.before.flat().some(v => v < 0) && expected.before.flat().some(v => v > 1));
    packedGeometry(expected.before, expected.after);
    assert.equal(model.flags.native_active, 'Native active outside the pack target');
    assert.deepEqual(model.flags.native_selected, ['Native active outside the pack target']);
    assert.deepEqual(model.flags.selection_mode, [false, true, false]);
    assert.equal(model.flags.uv_sync, false);
  }
  assert.notDeepEqual(nativeCases[SMALL].after, nativeCases[LARGE].after);
  assert.ok(!Object.hasOwn(original[SMALL].attributes, '.pn.'+ACTIVE));
  assert.ok(original[LARGE].attributes['.pn.'+ACTIVE].values.every(v => v === false));
  assert.ok(original[SMALL].attributes['.pn.'+OTHER].values.some(Boolean));
  const overflowing = witness(source, 'oracle', CROWD, '.05');
  assert.equal(overflowing.before.length, 2000);
  assert.ok(overflowing.after.flat().some(v => v < -1e-6 || v > 1 + 1e-6),
    'the raw native operator finishes yet violates the single-tile postcondition');
  const fixed = witness(source, 'oracle', FIXED, '.03125');
  assert.deepEqual(fixed.before, fixed.after);
  assert.deepEqual(fixed.changed, []);

  child = spawn(process.execPath, ['server/index.mjs'], {cwd: root, env, stdio: ['ignore', 'pipe', 'pipe']});
  done = once(child, 'exit');
  let stderr = '';
  child.stderr.on('data', chunk => stderr = (stderr + chunk).slice(-8192));
  const origin = await new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(Error('Startup timed out: '+stderr)), 28000);
    child.stdout.on('data', chunk => {
      stdout = (stdout + chunk).slice(-8192);
      const ready = stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if (ready) {clearTimeout(timer); resolve(ready[1]);}
    });
    child.once('exit', code => {clearTimeout(timer); reject(Error('Server exited '+code+': '+stderr));});
  });
  const fetchLocal = (route, opts = {}) => fetch(origin+route, {...opts, signal: AbortSignal.timeout(30000),
    headers: {...opts.headers, Connection: 'close'}});
  const getState = async object => {
    const r = await fetchLocal('/api/state'+(object ? '?object='+encodeURIComponent(object) : ''));
    const data = await r.json();
    assert.equal(r.status, 200, JSON.stringify(data).slice(0, 450));
    if (object) assert.equal(data.mesh.name, object);
    return data;
  };
  const archive = async () => {
    const r = await fetchLocal('/api/download');
    assert.equal(r.status, 200);
    return Buffer.from(await r.arrayBuffer());
  };
  const reopen = async bytes => {
    await fs.writeFile(saved, bytes);
    return witness(saved, 'inspect', ...CHECKED);
  };
  const initial = await getState(SMALL);
  const initialBytes = await archive();
  assert.deepEqual(await reopen(initialBytes), original);
  let revision = initial.revision;
  const auth = {'x-modeler-token': initial.token};
  const headers = {...auth, origin, 'content-type': 'application/json'};
  async function edit(object, data, {expected = 200, op = 'uv_pack', at = revision} = {}) {
    const response = await fetchLocal('/api/edit', {method: 'POST', headers,
      body: JSON.stringify({op, object, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, expected, JSON.stringify({op, data, object, json}).slice(0, 600));
    if (expected === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  async function getUv(object, map, at = revision, status = 200) {
    const params = new URLSearchParams({object, revision: String(at), map});
    const res = await fetchLocal('/api/uv?'+params.toString(), {headers: auth});
    const json = await res.json();
    assert.equal(res.status, status, JSON.stringify(json).slice(0, 600));
    return json;
  }
  async function stamp() {
    const {revision, cursor, history, undo, redo, objectSelection} = await getState();
    return {revision, cursor, history, undo, redo, objectSelection,
      journal: await fs.readFile(record), files: (await fs.readdir(work)).sort()};
  }
  async function reject(object, data, bytes = initialBytes, opts = {}) {
    const before = await stamp();
    const rejected = await edit(object, data, {expected: 422, ...opts});
    assert.deepEqual(await stamp(), before);
    assert.deepEqual(await archive(), bytes);
    return rejected;
  }

  const beforePreview = await stamp();
  const previewResult = await fetchLocal('/api/preview-frame', {method: 'POST', headers,
    body: JSON.stringify({object: SMALL, sequence: 1, frame: 2, revision})});
  const preview = await previewResult.json();
  assert.equal(previewResult.status, 200, JSON.stringify(preview).slice(0, 500));
  assert.ok(preview.mesh.uvPackBlock, 'timeline preview is not a write target');
  assert.equal((await getState(SMALL)).mesh.uvPackBlock, null);
  assert.deepEqual(await stamp(), beforePreview);
  assert.deepEqual(await archive(), initialBytes);

  await getUv(SMALL, OTHER);
  assert.equal((await getState(SMALL)).mesh.uvInfo.active, ACTIVE);
  for (const data of [
    command(.01, OTHER), command(.01, ACTIVE.trim()), command(.01, ''),
    command(.00099), command(.05001), command(-.1), command(0), command('0.01'), command(true), command(null),
    {uvMap: ACTIVE}, {margin: .01}, {...command(.01), ids: [0]}, {...command(.01), rotate: false},
  ]) await reject(SMALL, data);
  for (const object of [PINNED, DEGENERATE, NO_MAP, HIDDEN, HIDDEN_OBJECT, SHARED, BUDGET]) {
    await reject(object, command(.01));
  }
  const fixedError = await reject(FIXED, command(.03125));
  assert.match(fixedError.error, /变化|未写入/);
  assert.ok((await getState(LOCKED)).mesh.uvPackBlock);
  assert.equal((await getState(LOCKED)).mesh.uvInfo.block, null);
  await getUv(LOCKED, ACTIVE);
  await reject(LOCKED, command(.01));

  const crowded = await getState(CROWD);
  assert.equal(crowded.mesh.uvPackBlock, null, 'valid input is within the budget before native packing');
  const overflow = await reject(CROWD, command(.05));
  assert.match(overflow.error, /0[–-]1\s*区域.*减小边距/, 'native FINISHED with UV overflow must be rejected instead of clamped');

  const archives = [initialBytes];
  const expected = {...original};
  for (const [object, margin] of [[SMALL, .01], [LARGE, .02]]) {
    const before = original[object];
    const oracle = nativeCases[object];
    const res = await edit(object, command(margin));
    assert.equal(res.mesh.name, object);
    assert.equal(res.mesh.uvInfo.active, ACTIVE);
    assert.deepEqual(res.objectSelection, initial.objectSelection);
    assert.deepEqual(res.uvPack, {uvMap: ACTIVE, margin, changedLoops: 8, faces: 2, loops: 8});
    const bytes = await archive();
    expected[object] = {...before, attributes: {...before.attributes,
      [ACTIVE]: {...before.attributes[ACTIVE], values: oracle.after}}};
    const actual = await reopen(bytes);
    assert.deepEqual(actual, expected, 'only active map UV float2 corners may change (and exactly as native Blender)');
    const faces = actual[object].topology.faces.map((face, id) => ({id, uv: face[1].map(i => oracle.after[i])}));
    assert.deepEqual(await getUv(object, ACTIVE), {revision, object, map: ACTIVE, faces});
    if (object === SMALL) {
      await reject(LARGE, command(.02), bytes, {expected: 409, at: initial.revision});
      await getUv(object, ACTIVE, initial.revision, 409);
    }
    archives.push(bytes);
  }

  for (const bytes of archives.slice(0, -1).reverse()) {
    await edit(SMALL, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), original);
  for (const bytes of archives.slice(1)) {
    await edit(SMALL, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), expected);
  assert.deepEqual(await fs.readFile(source), immutableSource);
});

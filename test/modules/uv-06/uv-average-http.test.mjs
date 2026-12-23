import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SAME = 'Average UV density on equal 3D areas';
const DIFFERENT = 'Average UV density on 1 and 4 square-unit islands';
const PINNED = 'Pinned active UV';
const DEGENERATE = 'One zero-area UV face';
const DEGENERATE_3D = 'One zero-area physical face';
const TOO_FAR = 'UV input beyond the finite coordinate cap';
const NO_MAP = 'Scale target without UV';
const HIDDEN = 'Scale target has hidden face';
const HIDDEN_OBJECT = 'Hidden scaling object';
const SHARED = 'Scale target shared mesh';
const LOCKED = 'Scale target with collection select lock';
const BUDGET = 'Scale target exceeds face budget';
const FIXED = 'Equal UV density exact fixed point';
const ACTIVE = ' 活动 UV · 平均缩放 ';
const OTHER = '渲染与其它 UV +%';
const CHECKED = [SAME, DIFFERENT, LOCKED];
const ROOT = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const FIXTURE = fileURLToPath(new URL('./fixture.py', import.meta.url));
const MARKER = 'UV06_AVERAGE_NATIVE ';
const command = (uvMap = ACTIVE) => ({uvMap});

function uvArea(corners) {
  return Math.abs(corners.reduce((sum, pair, i) => {
    const next = corners[(i+1) % corners.length];
    return sum + pair[0]*next[1] - pair[1]*next[0];
  }, 0))/2;
}
function checkGeometry(oracle) {
  assert.ok(oracle.after.flat().some(v => v < 0));
  assert.ok(oracle.after.flat().some(v => v > 1), 'equalize density, do not pack/clamp to one tile');
  const density = corners => oracle.areas_3d.map((a, i) => Math.sqrt(uvArea(corners.slice(i*4, i*4+4))/a));
  const [p, q] = density(oracle.before);
  const [a, b] = density(oracle.after);
  assert.ok(Math.abs(p-q) > .01, 'source islands deliberately have unequal UV densities');
  assert.ok(Math.abs(a-b) < 1e-5, 'native output equalizes sqrt(UV area / 3D area)');
  for (const ids of [[0, 1, 2, 3], [4, 5, 6, 7]]) {
    const pairDeltas = ids.flatMap((i, k) => ids.slice(k+1).map(j => {
      const [u, v] = oracle.after[i], [w, z] = oracle.after[j];
      const [u0, v0] = oracle.before[i], [w0, z0] = oracle.before[j];
      return Math.hypot(u-w, v-z)/Math.hypot(u0-w0, v0-z0);
    }));
    assert.ok(Math.min(...pairDeltas) > 0);
    assert.ok(Math.max(...pairDeltas)/Math.min(...pairDeltas)-1 <= 2e-5,
      'scale_uv=False and shear=False must preserve each authored island shape');
  }
}

test('UV-06 Average: scale existing whole-map islands to equal native texel density only', {
  timeout: 125000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv06-average-'));
  const work = path.join(dir, 'work');
  const record = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source,
    BLENDER_BIN: bin, PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', FIXTURE, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  const witness = (filename, ...args) => {
    const log = native([filename], args);
    const row = log.split('\n').find(line => line.startsWith(MARKER));
    assert.ok(row, log);
    return JSON.parse(row.slice(MARKER.length));
  };
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive: true, force: true});
  });

  native([], ['create', source]);
  const sourceBytes = await fs.readFile(source);
  const original = witness(source, 'inspect', ...CHECKED);
  const beforeCases = Object.fromEntries([SAME, DIFFERENT].map(object =>
    [object, witness(source, 'oracle', object)]));
  assert.deepEqual(beforeCases[SAME].areas_3d, [1, 1]);
  assert.deepEqual(beforeCases[DIFFERENT].areas_3d, [1, 4]);
  for (const object of [SAME, DIFFERENT]) {
    const expected = beforeCases[object];
    const mesh = original[object];
    assert.deepEqual(expected.before, mesh.attributes[ACTIVE].values);
    assert.deepEqual(expected.changed, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.equal(mesh.flags.native_active, 'Native active outside the scaling target');
    assert.deepEqual(mesh.flags.native_selected, ['Native active outside the scaling target']);
    assert.deepEqual(mesh.flags.selection_mode, [false, true, false]);
    assert.equal(mesh.flags.uv_sync, false);
    checkGeometry(expected);
  }
  assert.ok(!Object.hasOwn(original[SAME].attributes, '.pn.'+ACTIVE));
  assert.ok(original[DIFFERENT].attributes['.pn.'+ACTIVE].values.every(v => v === false));
  assert.ok(original[SAME].attributes['.pn.'+OTHER].values.some(Boolean));
  assert.deepEqual(witness(source, 'oracle', FIXED).changed, [], 'same-density native fixed point has no changes');

  child = spawn(process.execPath, ['server/index.mjs'], {cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe']});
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
  const state = async object => {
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
  const initial = await state(SAME);
  const initialBytes = await archive();
  assert.deepEqual(await reopen(initialBytes), original);
  let revision = initial.revision;
  const auth = {'x-modeler-token': initial.token};
  const headers = {...auth, origin, 'content-type': 'application/json'};
  async function edit(object, data, {status = 200, op = 'uv_average', at = revision} = {}) {
    const response = await fetchLocal('/api/edit', {method: 'POST', headers,
      body: JSON.stringify({op, object, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify({op, data, object, json}).slice(0, 600));
    if (status === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  async function readUv(object, map, at = revision, status = 200) {
    const params = new URLSearchParams({object, revision: String(at), map});
    const response = await fetchLocal('/api/uv?'+params, {headers: auth});
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify(json).slice(0, 500));
    return json;
  }
  const stamp = async () => {
    const {revision, cursor, history, undo, redo, objectSelection} = await state();
    return {revision, cursor, history, undo, redo, objectSelection,
      journal: await fs.readFile(record), files: (await fs.readdir(work)).sort(), bytes: await archive()};
  };
  async function rejected(object, data, opts = {}) {
    const before = await stamp();
    const result = await edit(object, data, {status: 422, ...opts});
    assert.deepEqual(await stamp(), before);
    return result;
  }

  const beforePreview = await stamp();
  const preview = await fetchLocal('/api/preview-frame', {method: 'POST', headers,
    body: JSON.stringify({object: SAME, sequence: 1, frame: 2, revision})});
  const previewState = await preview.json();
  assert.equal(preview.status, 200, JSON.stringify(previewState).slice(0, 450));
  assert.ok(previewState.mesh.uvAverageBlock);
  assert.equal((await state(SAME)).mesh.uvAverageBlock, null);
  assert.deepEqual(await stamp(), beforePreview);

  await readUv(SAME, OTHER); // Browser viewing another map is still read-only.
  assert.equal((await state(SAME)).mesh.uvInfo.active, ACTIVE);
  for (const data of [
    command(OTHER), command(ACTIVE.trim()), command(''), command(null), command('该图不存在'),
    {}, {...command(), ids: [0]}, {...command(), shear: true}, {...command(), scaleUv: true},
  ]) await rejected(SAME, data);
  for (const object of [PINNED, DEGENERATE, DEGENERATE_3D, TOO_FAR, NO_MAP, HIDDEN, HIDDEN_OBJECT, SHARED, BUDGET]) {
    await rejected(object, command());
  }
  await rejected(FIXED, command());
  const locked = await state(LOCKED);
  assert.equal(locked.mesh.uvInfo.block, null);
  assert.match(locked.mesh.uvAverageBlock, /选择|可选/);
  await readUv(LOCKED, ACTIVE);
  await rejected(LOCKED, command());

  const archives = [initialBytes];
  const expected = {...original};
  for (const object of [SAME, DIFFERENT]) {
    const nativeResult = beforeCases[object];
    const sourceState = original[object];
    const result = await edit(object, command());
    assert.equal(result.mesh.name, object);
    assert.equal(result.mesh.uvInfo.active, ACTIVE);
    assert.deepEqual(result.mesh.uvRoleInfo, initial.mesh.uvRoleInfo);
    assert.deepEqual(result.objectSelection, initial.objectSelection);
    assert.deepEqual(result.uvAverage, {uvMap: ACTIVE, changedLoops: 8, faces: 2, loops: 8});
    const bytes = await archive();
    expected[object] = {...sourceState, attributes: {...sourceState.attributes,
      [ACTIVE]: {...sourceState.attributes[ACTIVE], values: nativeResult.after}}};
    assert.deepEqual(await reopen(bytes), expected,
      'only the active layer raw FLOAT2 changes and matches the independent original Blender operator exactly');
    const faces = sourceState.topology.faces.map((face, id) => ({id, uv: face[1].map(i => nativeResult.after[i])}));
    assert.deepEqual(await readUv(object, ACTIVE), {object, map: ACTIVE, revision, faces});

    const repeat = witness(saved, 'oracle', object);
    const drift = Math.max(...repeat.after.flatMap((uv, i) => uv.map((v, k) => Math.abs(v - repeat.before[i][k]))));
    assert.ok(drift <= 1e-6, 'native repeated operator is only micro-drift in this fixture');
    await rejected(object, command());
    if (object === SAME) {
      await rejected(DIFFERENT, command(), {status: 409, at: initial.revision});
      await readUv(SAME, ACTIVE, initial.revision, 409);
    }
    archives.push(bytes);
  }

  for (const bytes of archives.slice(0, -1).reverse()) {
    await edit(SAME, {}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), original);
  for (const bytes of archives.slice(1)) {
    await edit(SAME, {}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual(await reopen(await archive()), expected);
  assert.deepEqual(await fs.readFile(source), sourceBytes);
});

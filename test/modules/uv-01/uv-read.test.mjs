import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const MAIN = 'UV 读图 · Workpiece';
const SHARED = 'Shared visible UV';
const HIDDEN = 'Hidden UV';
const NO_MAP = 'No UV map';
const OVERSIZE = 'UV loop over cap';
const PRIMARY = '主UV · 缝';
const SECONDARY = ' 辅助图 +%&# 二 ';
const LARGE_MAP = 'Large existing UV';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));

test('UV-01: exact named raw UV reads preserve native loop order and do not write', {
  timeout: 120000,
}, async t => {
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'blender-uv01-'));
  const work = path.join(dir, 'work');
  const record = path.join(work, 'history.json');
  const source = path.join(dir, 'source.blend');
  const saved = path.join(dir, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: work, BLEND_SOURCE: source,
    BLENDER_BIN: bin, PORT: '0', XDG_CONFIG_HOME: path.join(dir, 'xdg')};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', fixture, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(dir, {recursive: true, force: true});
  });

  native([], ['create', source, 'caps']);
  const sourceBytes = await fs.readFile(source);
  const inspect = (file, object = MAIN) => {
    const log = native([file], ['inspect', object]);
    const row = log.split('\n').find(line => line.startsWith('UV01_NATIVE '));
    assert.ok(row, log);
    return JSON.parse(row.slice('UV01_NATIVE '.length));
  };
  const oracle = inspect(source);
  assert.deepEqual(oracle.maps, [PRIMARY, SECONDARY]);
  assert.equal(oracle.active, PRIMARY);
  assert.equal(oracle.layouts[SECONDARY].active_render, true);
  assert.deepEqual(oracle.faces.map(face => [face[0], face[3]]), [[0, false], [1, true], [2, false]]);
  assert.deepEqual(oracle.seams.map(edge => edge.slice().sort((a, b) => a - b)), [[1, 5]]);
  const [a, b] = oracle.layouts[PRIMARY].faces;
  for (const v of [1, 5]) {
    assert.notDeepEqual(a.uv[oracle.faces[0][1].indexOf(v)], b.uv[oracle.faces[2][1].indexOf(v)],
      'shared mesh vertex must have different corner UVs on the two visible seam faces');
  }
  const values = oracle.layouts[PRIMARY].faces.flatMap(face => face.uv.flat());
  assert.ok(values.some(value => value < 0) && values.some(value => value > 1));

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
  const fetchLocal = (route, options = {}) => fetch(origin + route, {...options,
    signal: AbortSignal.timeout(30000), headers: {...options.headers, Connection: 'close'}});
  const state = async object => {
    const r = await fetchLocal('/api/state' + (object ? '?object='+encodeURIComponent(object) : ''));
    const body = await r.json();
    assert.equal(r.status, 200, JSON.stringify(body).slice(0, 450));
    if (object) assert.equal(body.mesh.name, object);
    return body;
  };
  const archive = async () => {
    const r = await fetchLocal('/api/download');
    assert.equal(r.status, 200);
    return Buffer.from(await r.arrayBuffer());
  };
  const files = async () => (await fs.readdir(work)).sort();
  const current = async () => ({
    state: await state(), data: await archive(), names: await files(), journal: await fs.readFile(record),
  });
  const initial = await current();
  const r0 = initial.state.revision;
  const token = initial.state.token;
  const auth = {'x-modeler-token': token};
  const params = (object, map, revision = r0) => new URLSearchParams({object, revision: String(revision), map});
  const initialSelection = initial.state.objectSelection;

  async function uv(query, {status = 200, headers = auth} = {}) {
    const r = await fetchLocal('/api/uv?'+query.toString(), {headers});
    const data = await r.json();
    assert.equal(r.status, status, JSON.stringify({query: query.toString(), data}).slice(0, 600));
    assert.match(r.headers.get('cache-control') || '', /no-store/);
    return data;
  }
  async function unchanged(base) {
    const actual = await current();
    for (const key of ['revision', 'cursor', 'history', 'undo', 'redo', 'objectSelection']) {
      assert.deepEqual(actual.state[key], base.state[key], key);
    }
    assert.deepEqual(actual.data, base.data, 'GET must not rewrite any saved .blend bytes');
    assert.deepEqual(actual.names, base.names, 'GET must not create an archive or scratch copy on disk');
    assert.deepEqual(actual.journal, base.journal, 'GET must not rewrite journal');
  }
  assert.equal(initial.state.mesh.name, MAIN);
  assert.deepEqual(initial.state.mesh.uvInfo, {maps: [PRIMARY, SECONDARY], active: PRIMARY, block: null});
  assert.deepEqual((await state(SHARED)).mesh.uvInfo, initial.state.mesh.uvInfo,
    'visible shared/non-selectable mesh can be read without edit rights');

  for (const map of [PRIMARY, SECONDARY, PRIMARY]) {
    const result = await uv(params(MAIN, map), {headers: map === SECONDARY ? {...auth, origin} : auth});
    assert.deepEqual(result, {revision: r0, object: MAIN, map, faces: oracle.layouts[map].faces},
      'exact Blender UV values keyed by original polygon and ordered loops');
    assert.deepEqual((await state(MAIN)).mesh.uvInfo, initial.state.mesh.uvInfo,
      'reading a non-active UV map must not activate it');
  }
  assert.deepEqual(await uv(params(SHARED, SECONDARY)),
    {revision: r0, object: SHARED, map: SECONDARY, faces: oracle.layouts[SECONDARY].faces});
  await unchanged(initial);

  const valid = params(MAIN, PRIMARY);
  await uv(valid, {status: 403, headers: {}});
  await uv(valid, {status: 403, headers: {'x-modeler-token': 'not-the-token'}});
  await uv(valid, {status: 403, headers: {...auth, origin: 'https://another-origin.example'}});
  for (const key of ['object', 'map', 'revision']) {
    const missing = params(MAIN, PRIMARY);
    missing.delete(key);
    await uv(missing, {status: 400});
    const duplicate = params(MAIN, PRIMARY);
    duplicate.append(key, duplicate.get(key));
    await uv(duplicate, {status: 400});
  }
  for (const revision of ['NaN', '', '-1', '0.0', '1e0', '9007199254740992']) {
    await uv(params(MAIN, PRIMARY, revision), {status: 400});
  }
  const extra = params(MAIN, PRIMARY);
  extra.set('unexpected', 'value');
  await uv(extra, {status: 400});
  for (const invalidMap of ['', 'A\u0000B', '图'.repeat(22)]) {
    await uv(params(MAIN, invalidMap), {status: 400});
  }
  for (const invalidObject of ['', 'A\u0000B']) await uv(params(invalidObject, PRIMARY), {status: 400});
  for (const [object, map] of [
    [MAIN, SECONDARY.trim()], [MAIN, 'Missing map'], [MAIN + ' ', PRIMARY], ['Missing object', PRIMARY],
    [HIDDEN, PRIMARY], [NO_MAP, PRIMARY], [OVERSIZE, LARGE_MAP],
  ]) await uv(params(object, map), {status: 422});
  const noMap = (await state(NO_MAP)).mesh.uvInfo;
  assert.deepEqual(noMap.maps, []);
  assert.equal(noMap.active, null);
  assert.ok(noMap.block);
  assert.ok((await state(OVERSIZE)).mesh.uvInfo.block);
  await unchanged(initial);
  await fs.writeFile(saved, await archive());
  assert.deepEqual(inspect(saved), oracle, 'native maps, render flags, pins, UV selection and native active unchanged');

  // Create one unrelated committed edit to prove rejection of an actual old
  // revision, and that a fresh query recovers without changing the new save.
  const edit = await fetchLocal('/api/edit', {method: 'POST',
    headers: {...auth, origin, 'content-type': 'application/json'},
    body: JSON.stringify({op: 'cursor_place', object: MAIN, revision: r0, data: {position: [.25, .5, 1]}})});
  const progressed = await edit.json();
  assert.equal(edit.status, 200, JSON.stringify(progressed).slice(0, 450));
  assert.equal(progressed.revision, r0 + 1);
  const next = await current();
  assert.deepEqual(next.state.objectSelection, initialSelection);
  await uv(params(MAIN, PRIMARY, r0), {status: 409});
  assert.deepEqual(await uv(params(MAIN, SECONDARY, progressed.revision)),
    {revision: progressed.revision, object: MAIN, map: SECONDARY, faces: oracle.layouts[SECONDARY].faces});
  await unchanged(next);
  assert.deepEqual(await fs.readFile(source), sourceBytes);
});

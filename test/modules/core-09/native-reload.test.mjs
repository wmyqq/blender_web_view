import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';

const MAIN = 'Recovery main cube';
const PEER = 'Readback peer · 网格';

// Observe actual child launches and read RPCs without exposing a debug HTTP
// field or changing the Blender executable, commands, timers or responses.
const bootstrap = `
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { appendFileSync } from 'node:fs';
const childProcess = createRequire(import.meta.url)('node:child_process');
const originalSpawn = childProcess.spawn;
const record = event => appendFileSync(process.env.CORE09_TEST_EVENTS, JSON.stringify(event)+'\\n');
childProcess.spawn = function (command, argv, ...rest) {
  const child = originalSpawn.call(this, command, argv, ...rest);
  if (!Array.isArray(argv) || !argv.some(arg => typeof arg === 'string' && /[\\\\/]worker\\.py$/.test(arg))) return child;
  record({event: 'spawn', pid: child.pid});
  const write = child.stdin.write;
  child.stdin.write = function (chunk, ...options) {
    if (typeof chunk === 'string') {
      const request = JSON.parse(chunk);
      if (request.op === 'read') record({event: 'read', pid: child.pid, object: request.object});
    }
    return write.call(this, chunk, ...options);
  };
  return child;
};
syncBuiltinESMExports();
`;

test('CORE-09: native rollback preserves the archive across 64 rejects and an uncached peer read', {timeout: 100000}, async t => {
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));
  const temp = await fs.mkdtemp(path.join(tmpdir(), 'blender-core09-reload-'));
  const workspace = path.join(temp, 'workspace');
  const source = path.join(temp, 'source.blend');
  const eventsFile = path.join(temp, 'worker-events.jsonl');
  const observeFile = path.join(temp, 'observe.mjs');
  const nativeArchive = path.join(temp, 'inspection.blend');
  const historyFile = path.join(workspace, 'history.json');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, PORT: '0', MODELER_DATA: workspace, BLEND_SOURCE: source, BLENDER_BIN: bin,
    CORE09_TEST_EVENTS: eventsFile, XDG_CONFIG_HOME: path.join(temp, 'xdg')};
  const native = (load, ...args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2',
    ...load, '--python-exit-code', '13', '--python', fixture, '--', ...args],
    {env, encoding: 'utf8', timeout: 25000});
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(temp, {recursive: true, force: true});
  });
  const inspect = async bytes => {
    await fs.writeFile(nativeArchive, bytes);
    const log = native([nativeArchive], 'inspect');
    const result = log.split('\n').find(line => line.startsWith('CORE09_NATIVE '));
    assert.ok(result, log);
    return JSON.parse(result.slice('CORE09_NATIVE '.length));
  };
  await fs.writeFile(observeFile, bootstrap);
  native([], 'create', source);
  const sourceBytes = await fs.readFile(source);
  child = spawn(process.execPath, ['--import', pathToFileURL(observeFile).href, 'server/index.mjs'],
    {cwd: root, env, stdio: ['ignore', 'pipe', 'pipe']});
  done = once(child, 'exit');
  let stderr = '';
  child.stderr.on('data', chunk => stderr = (stderr + chunk).slice(-8192));
  const origin = await new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(new Error('Blender server startup timed out: '+stderr)), 28000);
    child.stdout.on('data', chunk => {
      stdout = (stdout + chunk).slice(-8192);
      const ready = stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if (ready) {clearTimeout(timer); resolve(ready[1]);}
    });
    child.once('exit', code => {clearTimeout(timer); reject(new Error('Blender server exited '+code+': '+stderr));});
  });
  const fetchLocal = (url, options = {}) => fetch(origin + url, {...options,
    signal: AbortSignal.timeout(30000), headers: {...options.headers, Connection: 'close'}});
  async function state(object) {
    const response = await fetchLocal(object ? '/api/state?object='+encodeURIComponent(object) : '/api/state');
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
  const listFiles = async () => (await fs.readdir(workspace)).sort();
  const initial = await state(MAIN);
  const initialBytes = await archive();
  const initialFiles = await listFiles();
  const initialJournal = await fs.readFile(historyFile);
  const initialNative = await inspect(initialBytes);
  assert.deepEqual(initialNative.main, [8, 12, 6]);
  assert.deepEqual(initialNative.peer, [8, 12, 6]);
  assert.equal(initialNative.weights, null);

  let revision = initial.revision;
  async function edit(op, data, status, attempt) {
    const response = await fetchLocal('/api/edit', {method: 'POST',
      headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
      body: JSON.stringify({op, data, object: MAIN, revision})});
    const json = await response.json();
    assert.equal(response.status, status, `${op} ${attempt}: ${JSON.stringify(json).slice(0, 420)}`);
    if (status === 200) assert.equal(json.revision, ++revision);
    return json;
  }
  const rejectTimes = [];
  let peerReads = 0;
  for (let i = 0; i < 64; i++) {
    const before = performance.now();
    const rejected = await edit('edge_bevel_weight', {mode: 'e', ids: [0], value: 1.2}, 422, i + 1);
    rejectTimes.push(performance.now() - before);
    assert.match(rejected.error, /权重|0 到 1/);
    assert.deepEqual(await archive(), initialBytes, 'archive after reject ' + (i + 1));
    if ((i + 1) % 8 === 0) {
      const other = await state(PEER);
      peerReads++;
      assert.equal(other.revision, initial.revision);
      assert.equal(other.cursor, initial.cursor);
      assert.deepEqual(other.history, initial.history);
      assert.equal(other.undo, initial.undo);
      assert.equal(other.redo, initial.redo);
      assert.deepEqual(await fs.readFile(historyFile), initialJournal, 'journal after reject '+(i+1));
      assert.deepEqual(await listFiles(), initialFiles, 'staging/archive files after reject '+(i+1));
    }
  }
  const issued = await edit('edge_bevel_weight', {mode: 'e', ids: [0], value: .6}, 200, 'commit');
  assert.deepEqual(issued.selected, [0]);
  assert.equal(issued.history.length, initial.history.length + 1);
  const changedBytes = await archive();
  assert.notDeepEqual(changedBytes, initialBytes);
  const changed = await inspect(changedBytes);
  assert.deepEqual(changed.attr, ['EDGE', 'FLOAT']);
  assert.deepEqual(changed.selected, [0]);
  assert.deepEqual(changed.weights, [Math.fround(.6), ...Array(11).fill(0)]);
  for (const field of ['main', 'peer', 'peer_location', 'mod', 'uv']) assert.deepEqual(changed[field], initialNative[field]);
  assert.ok(changed.evaluated[2] > initialNative.evaluated[2], 'native bevel must respond to native edge weight');

  const undo = await edit('undo', {}, 200, 'undo');
  assert.equal(undo.cursor, initial.cursor);
  const undoBytes = await archive();
  assert.deepEqual(undoBytes, initialBytes);
  assert.deepEqual(await inspect(undoBytes), initialNative);
  const redo = await edit('redo', {}, 200, 'redo');
  assert.equal(redo.cursor, issued.cursor);
  const redoBytes = await archive();
  assert.deepEqual(redoBytes, changedBytes);
  assert.deepEqual(await inspect(redoBytes), changed);
  assert.deepEqual(await fs.readFile(source), sourceBytes, 'fixture source file was changed');

  const events = (await fs.readFile(eventsFile, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  const launches = events.filter(event => event.event === 'spawn');
  assert.equal(launches.length, 1, 'healthy edit/reload path should keep one Blender worker');
  assert.ok(Number.isSafeInteger(launches[0].pid));
  const freshPeerReads = events.filter(event => event.event === 'read' && event.object === PEER);
  assert.equal(freshPeerReads.length, peerReads);
  assert.ok(freshPeerReads.every(event => event.pid === launches[0].pid));
  rejectTimes.sort((a, b) => a - b);
  const pct = fraction => rejectTimes[Math.ceil(rejectTimes.length * fraction) - 1].toFixed(1);
  t.diagnostic(`64 rejects; P50 ${pct(.5)}ms / P95 ${pct(.95)}ms; ${peerReads} uncached Blender reads; one native process`);
});

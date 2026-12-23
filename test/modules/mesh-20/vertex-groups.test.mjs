import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';

async function start(t) {
  const root = fileURLToPath(new URL('../../../', import.meta.url));
  const fixture = fileURLToPath(new URL('./fixture.py', import.meta.url));
  const project = await fs.mkdtemp(path.join(tmpdir(), 'blender-mesh20-'));
  const source = path.join(project, 'source.blend');
  const saved = path.join(project, 'inspection.blend');
  const bin = process.env.BLENDER_BIN || 'blender';
  const env = {...process.env, MODELER_DATA: project, BLEND_SOURCE: source,
    BLENDER_BIN: bin, XDG_CONFIG_HOME: path.join(project, 'xdg'), PORT: '0'};
  const native = (load, args) => execFileSync(bin, ['--factory-startup', '-b', '-Y', '-t', '2', ...load,
    '--python-exit-code', '13', '--python', fixture, '--', ...args], {env, encoding: 'utf8', timeout: 25000});
  let child, done;
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
    if (done) await done;
    await fs.rm(project, {recursive: true, force: true});
  });
  native([], ['create', source, 'guards']);
  const sourceBytes = await fs.readFile(source);
  child = spawn(process.execPath, ['server/index.mjs'], {cwd: root, env, stdio: ['ignore', 'pipe', 'pipe']});
  done = once(child, 'exit');
  const origin = await new Promise((resolve, reject) => {
    let logs = '', errors = '';
    const timer = setTimeout(() => reject(new Error(errors || 'Startup timed out')), 27000);
    child.stderr.on('data', bytes => errors += bytes);
    child.stdout.on('data', bytes => {
      logs = (logs + bytes).slice(-4096);
      const match = logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if (match) {clearTimeout(timer); resolve(match[1]);}
    });
    child.once('exit', code => {clearTimeout(timer); reject(new Error('Startup '+code+': '+errors));});
  });
  const object = 'Weight cube';
  const fetchLocal = (url, options = {}) => fetch(origin + url, {...options, headers: {...options.headers, Connection: 'close'}});
  const state = async (name = object) => {
    const response = await fetchLocal('/api/state?object='+encodeURIComponent(name));
    const json = await response.json();
    assert.ok(response.ok, 'state status '+response.status+': '+JSON.stringify(json).slice(0, 500));
    assert.equal(json.mesh.name, name);
    return json;
  };
  const archive = async () => {
    const response = await fetchLocal('/api/download');
    assert.ok(response.ok, 'download status ' + response.status);
    return Buffer.from(await response.arrayBuffer());
  };
  const inspect = async (bytes, name = object) => {
    await fs.writeFile(saved, bytes);
    const log = native([saved], ['inspect', name]);
    const row = log.split('\n').find(line => line.startsWith('MESH20 '));
    assert.ok(row, log);
    return JSON.parse(row.slice(7));
  };
  const initial = await state();
  const initialBytes = await archive();
  let revision = initial.revision;
  const edit = async (data, {name = object, status = 200, op = 'vertex_group', at = revision} = {}) => {
    const response = await fetchLocal('/api/edit', {method: 'POST',
      headers: {origin, 'content-type': 'application/json', 'x-modeler-token': initial.token},
      body: JSON.stringify({op, object: name, revision: at, data})});
    const json = await response.json();
    assert.equal(response.status, status, op + ' on ' + name + ' at ' + at + ': ' + JSON.stringify(json).slice(0, 500));
    if (status === 200) assert.equal(json.revision, ++revision);
    return json;
  };
  const reject = async (data, reason, {name = object, bytes = initialBytes, status = 422, at = revision} = {}) => {
    const json = await edit(data, {name, status, at});
    assert.match(JSON.stringify(json), reason);
    const response = await fetchLocal('/api/state');
    assert.ok(response.ok);
    assert.equal((await response.json()).revision, revision);
    assert.deepEqual(await archive(), bytes, 'rejected edit changed archived .blend');
  };
  return {state, archive, inspect, initial, initialBytes, edit, reject, source, sourceBytes, project, revision: () => revision};
}

const create = name => ({method: 'create', name});
const assign = (ids, weight, name = 'Deform', mode = 'v') => ({method: 'assign', name, mode, ids, weight});
const remove = (ids, name = 'Deform') => ({method: 'remove', name, mode: 'v', ids});
test('MESH-20: rejected vertex group edits never write an archive', {timeout: 110000}, async t => {
  const {state, reject, project, source, sourceBytes} = await start(t);
  // All these failures must be atomic, even when submitted with one valid element.
  for (const ids of [[], [0, 0], [1, -1], [0, 8], [0, 2.25], [0, true], [0, '1'], '0,1'])
    await reject(assign(ids, .5), /不同的有效顶点/);
  await reject(assign([1], .5, 'Deform', 'e'), /有效顶点/);
  await reject({...assign([1], .5), extra: true}, /参数无效/);
  for (const weight of [-.1, 1.1, '0.5', true, null]) await reject(assign([1], weight), /权重/);
  await reject(assign([1], .5, 'Missing'), /找不到/);
  await reject(assign([1], .5, 'Locked'), /锁定/);
  await reject(remove([1], 'Locked'), /锁定/);
  await reject(remove([0, 1]), /没有变化/);
  await reject(create('Deform'), /同名/);
  for (const name of ['', '  Group', 'Group ', 'A\u0000B', '组'.repeat(22), '\ud800'])
    await reject(create(name), /名称无效/);
  await reject(assign([1, 0], .5), /隐藏顶点/, {name: 'Hidden vertex'});
  for (const name of ['Hidden object', 'Unselectable object', 'Linked object data', 'Shape-key mesh']) {
    assert.ok((await state(name)).mesh.vertexGroupInfo.block, name);
    await reject(assign([1], .5), /仅可编辑/, {name});
    await reject(create('New'), /仅可编辑/, {name});
  }
  const full = (await state('Full group list')).mesh.vertexGroupInfo;
  assert.equal(full.block, null);
  assert.equal(full.groups.length, 64);
  await reject(create('Overflow'), /64/, {name: 'Full group list'});
  const overflow = (await state('Too many groups')).mesh.vertexGroupInfo;
  assert.deepEqual(overflow.groups, [], 'over-limit snapshot must not return a truncated list');
  assert.match(overflow.block, /64/);
  await reject(assign([0], .5, 'Group 00'), /64/, {name: 'Too many groups'});
  assert.equal((await fs.readdir(project)).filter(file => file.endsWith('.blend') && file !== 'source.blend' && file !== 'inspection.blend').length, 1,
    'rejected edits must not leave additional journal archives');

  assert.deepEqual(await fs.readFile(source), sourceBytes, 'source .blend was modified');
});

test('MESH-20: vertex group membership edits preserve native selection and round-trip in .blend', {timeout: 110000}, async t => {
  const {state, archive, inspect, initial, initialBytes, edit, reject, source, sourceBytes, revision} = await start(t);
  const vg = (name, locked, members) => ({name, locked, members});
  const replace = (groups, first) => [first, ...groups.slice(1)];
  const invariants = (after, before) => {
    const {groups: _afterGroups, evaluated: _afterEval, ...afterUnchanged} = after;
    const {groups: _beforeGroups, evaluated: _beforeEval, ...beforeUnchanged} = before;
    assert.deepEqual(afterUnchanged, beforeUnchanged, 'selection, geometry and native modifier references remain unchanged');
  };
  const before = await inspect(initialBytes);
  assert.deepEqual(before.evaluated, [8, 12, 6]);
  const originalGroups = [
    vg('Deform', false, [[7, .625]]), vg('Keep', false, [[0, .125], [4, 0], [6, .5]]),
    vg('Locked', true, [[1, .75]]),
  ];
  assert.deepEqual(before.groups, originalGroups);
  assert.deepEqual(initial.mesh.vertexGroupInfo, {groups: originalGroups, block: null});
  assert.deepEqual(before.nativeSelection, {
    selectedObjects: ['Native active object'], activeObject: 'Native active object',
    mode: [false, true, false], ids: [[6, 7], [6], []], activeGroup: 'Locked',
  });

  const emptyName = '组'.repeat(21);
  const created = await edit(create(emptyName));
  const createdBytes = await archive();
  const withEmpty = [...originalGroups, vg(emptyName, false, [])];
  assert.deepEqual(created.mesh.vertexGroupInfo, {groups: withEmpty, block: null});
  const createdNative = await inspect(createdBytes);
  assert.deepEqual(createdNative.groups, withEmpty);
  invariants(createdNative, before);
  assert.deepEqual(createdNative.evaluated, before.evaluated);

  const applied = await edit(assign([4, 2, 0, 1], .7));
  const appliedBytes = await archive();
  const withWeight = replace(withEmpty, vg('Deform', false,
    [[0, Math.fround(.7)], [1, Math.fround(.7)], [2, Math.fround(.7)], [4, Math.fround(.7)], [7, .625]]));
  assert.deepEqual(applied.mesh.vertexGroupInfo, {groups: withWeight, block: null});
  assert.deepEqual(applied.objectSelection, initial.objectSelection);
  const appliedNative = await inspect(appliedBytes);
  assert.deepEqual(appliedNative.groups, withWeight);
  invariants(appliedNative, before);
  assert.ok(appliedNative.evaluated.every((count, i) => count > before.evaluated[i]),
    'the pre-existing native bevel must respond to the edited group');
  await reject(assign([0, 1, 2, 4], Math.fround(.7)), /没有变化/, {bytes: appliedBytes});
  await reject(assign([0], 1), /版本|修改/, {status: 409, at: revision() - 1, bytes: appliedBytes});

  const zeroed = await edit(assign([0, 5], 0));
  const zeroedBytes = await archive();
  const withZero = replace(withWeight, vg('Deform', false,
    [[0, 0], [1, Math.fround(.7)], [2, Math.fround(.7)], [4, Math.fround(.7)], [5, 0], [7, .625]]));
  assert.deepEqual(zeroed.mesh.vertexGroupInfo, {groups: withZero, block: null}, 'set zero is not remove');
  const zeroedNative = await inspect(zeroedBytes);
  assert.deepEqual(zeroedNative.groups, withZero);
  invariants(zeroedNative, before);
  await reject(assign([5, 0], 0), /没有变化/, {bytes: zeroedBytes});

  // One zero member, normal members and one unassigned vertex are removed together.
  const removed = await edit(remove([5, 4, 3, 2, 1, 0]));
  const removedBytes = await archive();
  assert.deepEqual(removed.mesh.vertexGroupInfo, {groups: withEmpty, block: null});
  const removedNative = await inspect(removedBytes);
  assert.deepEqual(removedNative.groups, withEmpty);
  invariants(removedNative, before);
  assert.deepEqual(removedNative.evaluated, before.evaluated);
  await reject(remove([5, 0]), /没有变化/, {bytes: removedBytes});

  const history = [initialBytes, createdBytes, appliedBytes, zeroedBytes, removedBytes];
  for (const bytes of history.slice(0, -1).reverse()) {
    await edit({}, {op: 'undo'});
    assert.deepEqual(await archive(), bytes);
  }
  for (const bytes of history.slice(1)) {
    await edit({}, {op: 'redo'});
    assert.deepEqual(await archive(), bytes);
  }
  assert.deepEqual((await state()).mesh.vertexGroupInfo, {groups: withEmpty, block: null});
  assert.deepEqual(await fs.readFile(source), sourceBytes, 'source .blend was modified');
});

test('MESH-20: native membership budget is exact and fail-closed', {timeout: 40000}, async t => {
  const script = fileURLToPath(new URL('./native-limits.py', import.meta.url));
  const project = await fs.mkdtemp(path.join(tmpdir(), 'blender-mesh20-native-'));
  t.after(() => fs.rm(project, {recursive: true, force: true}));
  const log = execFileSync(process.env.BLENDER_BIN || 'blender', ['--factory-startup', '-b', '-Y', '-t', '2',
    '--python-exit-code', '13', '--python', script, '--', path.join(project, 'limits.blend')], {
    env: {...process.env, XDG_CONFIG_HOME: path.join(project, 'xdg')}, encoding: 'utf8', timeout: 30000,
  });
  assert.match(log, /^MESH20_NATIVE_CAP_PASS$/m);
});

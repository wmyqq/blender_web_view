import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const blender = process.env.BLENDER_BIN || 'blender';
const python = process.env.PYTHON_BIN || 'python3';
const file = name => fileURLToPath(new URL(name, import.meta.url));
const fixture = file('./fixture.py');
const capture = file('./capture_scene.py');
const compare = file('./scene_diff.py');
const nativeArgs = ['--background', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1', '-t', '2'];
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'qa02-roundtrip-'));
const env = {...process.env, XDG_CACHE_HOME: path.join(scratch, 'cache')};
delete env.DISPLAY;
delete env.WAYLAND_DISPLAY;

function native(...args) {
  try {
    return execFileSync(blender, [...nativeArgs, ...args], {
      env, encoding: 'utf8', timeout: 35000, maxBuffer: 4 * 1024 * 1024,
    });
  } catch (error) {
    throw new Error('Blender command did not complete: ' + String(error.stderr || error.stdout || error.message), {cause: error});
  }
}

function expectPoint(actual, expected) {
  assert.equal(actual.length, expected.length);
  assert.ok(expected.every((value, i) => Math.abs(value - actual[i]) <= 2e-5), JSON.stringify(actual));
}

const determinant = m => m[0] * (m[5]*m[10] - m[9]*m[6]) -
  m[4] * (m[1]*m[10] - m[9]*m[2]) + m[8] * (m[1]*m[6] - m[5]*m[2]);

function compareCaptures(first, second, status) {
  const proc = spawnSync(python, ['-I', compare, first, second], {
    env, encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  });
  assert.ifError(proc.error);
  const result = JSON.parse(proc.stdout);
  assert.equal(proc.status, status === 'equal' ? 0 : 1, JSON.stringify(result));
  assert.equal(result.status, status);
  assert.deepEqual(result.issues, []);
  assert.equal(result.differenceCount, result.differences.length, 'fixture must not hit the report limit');
  return result;
}

try {
  const fixtures = path.join(scratch, 'input');
  const snapshots = path.join(scratch, 'snapshots');
  for (const dir of [fixtures, snapshots, env.XDG_CACHE_HOME]) await fs.mkdir(dir);
  const log = native('--python', fixture, '--', fixtures);
  const prefix = 'QA02_FIXTURE ';
  const line = log.split(/\r?\n/).find(line => line.startsWith(prefix));
  assert.ok(line, 'fixture generator recorded Blender build metadata');
  const {version, build, variants} = JSON.parse(line.slice(prefix.length));
  assert.ok(typeof version === 'string' && version.length);
  assert.ok(typeof build === 'string' && build.length);

  const expectation = {
    move: {vertex: ['Surface', 'mesh.vertices']},
    rewire: {edge: ['Wire', 'mesh.edges']},
    'face-connectivity': {edge: ['Diagonal', 'mesh.edges'], face_connectivity: ['Diagonal', 'mesh.faces']},
    winding: {face_winding: ['Winding', 'mesh.faces']},
    'uv-corner': {uv: ['Surface', 'mesh.faces']},
    'modifier-order': {modifier_stack: ['Surface', 'modifiers']},
    'signed-parent': {matrix: ['SignedParent', 'matrix'], worldChild: ['TransformChild', 'matrixWorld']},
  };
  assert.deepEqual([...variants].sort(), ['source','equivalent',...Object.keys(expectation)].sort());

  const inputNames = variants.map(v => v+'.blend').sort();
  assert.deepEqual((await fs.readdir(fixtures)).sort(), inputNames);
  const inputPath = v => path.join(fixtures, v + '.blend');
  const capturePath = v => path.join(snapshots, v + '.json');
  const sourceInputs = new Map();
  for (const variant of variants) {
    const input = inputPath(variant);
    sourceInputs.set(variant, {bytes: await fs.readFile(input), stat: await fs.stat(input, {bigint: true})});
  }
  assert.notDeepEqual(sourceInputs.get('source').bytes, sourceInputs.get('equivalent').bytes,
    'compressed and uncompressed independent saves deliberately have different file bytes');

  const objects = new Map();
  for (const variant of variants) {
    native(inputPath(variant), '--python', capture, '--', '--output', capturePath(variant));
    const snap = JSON.parse(await fs.readFile(capturePath(variant), 'utf8'));
    assert.equal(snap.schemaVersion, 1);
    assert.equal(snap.meta.blenderVersion, version);
    assert.equal(snap.meta.scene, 'QA02Scene');
    // Some distro builds report Unknown; do not substitute a release hash.
    if (/^[0-9a-f]+$/i.test(build)) assert.equal(snap.meta.blenderBuildHash, build);
    assert.deepEqual(snap.unsupported, [], 'all fixture data must be covered by the extractor');
    objects.set(variant, new Map(snap.objects.map(o => [o.key, o])));
  }

  const object = (variant, name) => {
    const found = objects.get(variant).get(name);
    assert.ok(found, `${variant} must have ${name}`);
    return found;
  };
  const counts = variant => Array.from(objects.get(variant).values(),
    ({key, mesh}) => [key, mesh ? [mesh.vertices.length, mesh.edges.length, mesh.faces.length] : null])
    .sort((a,b) => a[0].localeCompare(b[0]));
  for (const variant of variants) assert.deepEqual(counts(variant), counts('source'),
    'the suite exercises semantically different scenes with the same element counts');

  assert.deepEqual(object('source','Surface').mesh.vertices[2], [2,0,0]);
  assert.deepEqual(object('move','Surface').mesh.vertices[2], [2,0,.125]);
  const uv = variant => object(variant, 'Surface').mesh.uvLayers.find(x => x.name === 'FixtureUV').faces;
  assert.deepEqual(uv('source')[0], uv('uv-corner')[0], 'shared vertex on the other face retains its UV');
  assert.deepEqual(uv('source')[1][0], [.5,0]);
  assert.deepEqual(uv('uv-corner')[1][0], [.625,0]);
  assert.deepEqual(object('source','Surface').modifiers.map(m => m.type), ['MIRROR','BOOLEAN']);
  assert.deepEqual(object('modifier-order','Surface').modifiers.map(m => m.type), ['BOOLEAN','MIRROR']);
  const childA = object('source','TransformChild');
  const childB = object('signed-parent','TransformChild');
  assert.equal(childA.parentKey, 'SignedParent');
  assert.equal(childB.parentKey, childA.parentKey);
  expectPoint(childA.matrixWorld.slice(12,15), [7,-11,4]);
  expectPoint(childB.matrixWorld.slice(12,15), [7,5,4]);
  assert.ok(determinant(childA.matrixWorld) < 0 && determinant(childB.matrixWorld) > 0);
  expectPoint(childA.matrixLocal, childB.matrixLocal);

  const base = capturePath('source');
  const equal = compareCaptures(base, capturePath('equivalent'), 'equal');
  assert.equal(equal.differenceCount, 0);
  const differences = [];
  for (const [variant, kinds] of Object.entries(expectation)) {
    const report = compareCaptures(base, capturePath(variant), 'different');
    assert.ok(report.differenceCount > 0, `${variant} must produce a semantic difference`);
    const tracked = new Set();
    for (const change of report.differences) {
      const category = variant === 'signed-parent' && change.object === 'TransformChild' && change.kind === 'matrix' ?
        'worldChild' : change.kind;
      const expect = kinds[category];
      assert.ok(expect, `${variant} produced a non-isolated difference: ${JSON.stringify(change)}`);
      const [name, property] = expect;
      assert.equal(change.object, name, `${variant} wrong object`);
      assert.ok(change.path.startsWith(`objects[${JSON.stringify(name)}].${property}`),
        `${variant} wrong category path: ${change.path}`);
      if (variant === 'uv-corner')
        assert.ok(change.path.endsWith('.uv["FixtureUV"].corner[1]'), change.path);
      tracked.add(category);
    }
    assert.deepEqual([...tracked].sort(), Object.keys(kinds).sort(), `${variant} missing an expected category`);
    differences.push({variant, count: report.differenceCount,
      kinds: [...new Set(report.differences.map(d => d.kind))].sort(),
      paths: report.differences.map(d => d.path)});
  }

  assert.deepEqual((await fs.readdir(fixtures)).sort(), inputNames, 'no backup or replacement .blend generated');
  for (const [variant, original] of sourceInputs) {
    const after = await fs.stat(inputPath(variant), {bigint: true});
    assert.deepEqual(await fs.readFile(inputPath(variant)), original.bytes, `${variant} input bytes unchanged`);
    for (const key of ['ino','mode','size','mtimeNs','ctimeNs']) assert.equal(after[key], original.stat[key],
      `${variant} input ${key} unchanged`);
  }

  console.log(JSON.stringify({status: 'PASS', blenderVersion: version, blenderBuildHash: build,
    sourceByteEquality: false, semanticEqualDifferences: 0, differences,
    inputFilesPreserved: variants.length,
    signedChildWorldOrigins: [childA.matrixWorld.slice(12,15), childB.matrixWorld.slice(12,15)],
  }, null, 2));
} finally {
  await fs.rm(scratch, {recursive: true, force: true});
}

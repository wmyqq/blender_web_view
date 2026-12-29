import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH133 native Select Mirror mirrors vertex, edge and face domains safely', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh133-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    vertex: path.join(runDir, 'vertex.blend'),
    edge: path.join(runDir, 'edge.blend'),
    face: path.join(runDir, 'face.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH133_GUARDS_PASS/);
  assert.match(run([source], ['matrix', source]), /MESH133_MATRIX_PASS 42/);
  const v1 = run([source], ['apply', source, outputs.vertex, 'v', '0', 'X', 'false']);
  const v2 = run([source], ['apply', source, path.join(runDir, 'vertex-repeat.blend'), 'v', '0', 'X', 'false']);
  assert.match(v1, /MESH133_APPLY_PASS v X false/);
  assert.equal(v1.split(/\r?\n/).find(line => line.startsWith('MESH133_APPLY_PASS')),
               v2.split(/\r?\n/).find(line => line.startsWith('MESH133_APPLY_PASS')));
  assert.match(run([source], ['apply', source, outputs.edge, 'e', '0', 'Y', 'true']), /MESH133_APPLY_PASS e Y true/);
  assert.match(run([source], ['apply', source, outputs.face, 'f', '0', 'Z', 'false']), /MESH133_APPLY_PASS f Z false/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH133_STATE/);
  }
});

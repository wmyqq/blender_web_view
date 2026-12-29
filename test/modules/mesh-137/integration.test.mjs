import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH137 native Select All covers v/e/f actions safely', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh137-run-'));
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
  assert.match(run([source], ['guards', source]), /MESH137_GUARDS_PASS/);
  assert.match(run([source], ['matrix', source]), /MESH137_MATRIX_PASS 24/);
  const a1 = run([source], ['apply', source, outputs.vertex, 'v', '0', 'INVERT']);
  const a2 = run([source], ['apply', source, path.join(runDir, 'vertex-repeat.blend'), 'v', '0', 'INVERT']);
  assert.match(a1, /MESH137_APPLY_PASS v INVERT/);
  assert.equal(a1.split(/\r?\n/).find(line => line.startsWith('MESH137_APPLY_PASS')),
               a2.split(/\r?\n/).find(line => line.startsWith('MESH137_APPLY_PASS')));
  assert.match(run([source], ['apply', source, outputs.edge, 'e', '', 'SELECT']), /MESH137_APPLY_PASS e SELECT/);
  assert.match(run([source], ['apply', source, outputs.face, 'f', '0', 'TOGGLE']), /MESH137_APPLY_PASS f TOGGLE/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const [mode, output] of Object.entries(outputs)) {
    assert.match(run([output], ['inspect', output, mode]), /MESH137_STATE/);
  }
});

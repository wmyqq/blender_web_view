import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH142 native Symmetry Snap preserves topology and native selection', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh142-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    negative: path.join(runDir, 'sym-negative-x.blend'),
    positive: path.join(runDir, 'sym-positive-x.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH142_GUARDS_PASS/);
  assert.match(run([source], ['matrix', source]), /MESH142_MATRIX_PASS 2/);
  const a1 = run([source], ['apply', source, outputs.negative, '0', 'NEGATIVE_X']);
  const a2 = run([source], ['apply', source, path.join(runDir, 'sym-repeat.blend'), '0', 'NEGATIVE_X']);
  assert.match(a1, /MESH142_APPLY_PASS 0 NEGATIVE_X/);
  assert.equal(a1.split(/\r?\n/).find(line => line.startsWith('MESH142_APPLY_PASS')),
               a2.split(/\r?\n/).find(line => line.startsWith('MESH142_APPLY_PASS')));
  assert.match(run([source], ['apply', source, outputs.positive, '4', 'POSITIVE_X']), /MESH142_APPLY_PASS 4 POSITIVE_X/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH142_STATE/);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH143 native Flip Quad Tessellation preserves UV/material and counts', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh143-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    face0: path.join(runDir, 'flip-face0.blend'),
    face1: path.join(runDir, 'flip-face1.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH143_GUARDS_PASS/);
  assert.match(run([source], ['matrix', source]), /MESH143_MATRIX_PASS 2/);
  const a1 = run([source], ['apply', source, outputs.face0, '0']);
  const a2 = run([source], ['apply', source, path.join(runDir, 'flip-repeat.blend'), '0']);
  assert.match(a1, /MESH143_APPLY_PASS 0/);
  assert.equal(a1.split(/\r?\n/).find(line => line.startsWith('MESH143_APPLY_PASS')),
               a2.split(/\r?\n/).find(line => line.startsWith('MESH143_APPLY_PASS')));
  assert.match(run([source], ['apply', source, outputs.face1, '1']), /MESH143_APPLY_PASS 1/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH143_STATE/);
  }
});

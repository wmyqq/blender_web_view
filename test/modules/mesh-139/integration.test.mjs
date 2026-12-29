import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH139 native Reveal Hidden preserves native hidden and selection state', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh139-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const plain = path.join(runDir, 'plain.blend');
  const hidden = path.join(runDir, 'hidden.blend');
  const outputs = {
    unselected: path.join(runDir, 'reveal-unselected.blend'),
    selected: path.join(runDir, 'reveal-selected.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', plain]);
  run([plain], ['seed', plain, hidden, 'v']);
  const sourceBytes = await readFile(hidden);
  assert.match(run([hidden, plain], ['guards', hidden, plain]), /MESH139_GUARDS_PASS/);
  assert.match(run([hidden], ['matrix', hidden]), /MESH139_MATRIX_PASS 2/);
  const a1 = run([hidden], ['apply', hidden, outputs.unselected, 'false']);
  const a2 = run([hidden], ['apply', hidden, path.join(runDir, 'reveal-repeat.blend'), 'false']);
  assert.match(a1, /MESH139_APPLY_PASS false/);
  assert.equal(a1.split(/\r?\n/).find(line => line.startsWith('MESH139_APPLY_PASS')),
               a2.split(/\r?\n/).find(line => line.startsWith('MESH139_APPLY_PASS')));
  assert.match(run([hidden], ['apply', hidden, outputs.selected, 'true']), /MESH139_APPLY_PASS true/);
  assert.deepEqual(await readFile(hidden), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH139_STATE/);
  }
});

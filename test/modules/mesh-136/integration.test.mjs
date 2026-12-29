import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH136 native Select Ungrouped preserves groups and extend semantics', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh136-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    clear: path.join(runDir, 'clear.blend'),
    extend: path.join(runDir, 'extend.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH136_GUARDS_PASS/);
  const a1 = run([source], ['apply', source, outputs.clear, '', 'false']);
  const a2 = run([source], ['apply', source, path.join(runDir, 'clear-repeat.blend'), '', 'false']);
  assert.match(a1, /MESH136_APPLY_PASS false/);
  assert.equal(a1.split(/\r?\n/).find(line => line.startsWith('MESH136_APPLY_PASS')),
               a2.split(/\r?\n/).find(line => line.startsWith('MESH136_APPLY_PASS')));
  assert.match(run([source], ['apply', source, outputs.extend, '0', 'true']), /MESH136_APPLY_PASS true/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH136_STATE/);
  }
});

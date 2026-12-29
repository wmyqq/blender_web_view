import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH132 native Select Axis uses Blender orientation/sign/axis safely', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh132-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    global: path.join(runDir, 'global.blend'),
    normal: path.join(runDir, 'normal.blend'),
    cursor: path.join(runDir, 'cursor.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  const evidence = output => output.split(/\r?\n/).find(line => line.startsWith('MESH132_APPLY_PASS'));
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH132_GUARDS_PASS/);
  const g1 = evidence(run([source], ['apply', source, outputs.global, '12', 'GLOBAL', 'POS', 'X']));
  const g2 = evidence(run([source], ['apply', source, path.join(runDir, 'global-repeat.blend'), '12', 'GLOBAL', 'POS', 'X']));
  assert.equal(g1, g2);
  assert.match(g1, /MESH132_APPLY_PASS GLOBAL POS X/);
  assert.match(run([source], ['apply', source, outputs.normal, '12,13', 'NORMAL', 'NEG', 'Y']), /MESH132_APPLY_PASS NORMAL NEG Y/);
  assert.match(run([source], ['apply', source, outputs.cursor, '12', 'CURSOR', 'ALIGN', 'Z']), /MESH132_APPLY_PASS CURSOR ALIGN Z/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const output of Object.values(outputs)) {
    assert.match(run([output], ['inspect', output]), /MESH132_STATE/);
  }
});

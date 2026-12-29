import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH130 native Select Less contracts vertex, edge and face selections safely', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh130-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {v: path.join(runDir, 'vertex.blend'), e: path.join(runDir, 'edge.blend'), f: path.join(runDir, 'face.blend')};
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH130_GUARDS_PASS/);
  assert.match(run([source], ['apply', source, outputs.v, 'v', '0,1,2,3', 'false']), /MESH130_APPLY_PASS v/);
  assert.match(run([source], ['apply', source, outputs.e, 'e', '0,1,2,3', 'false']), /MESH130_APPLY_PASS e/);
  assert.match(run([source], ['apply', source, outputs.f, 'f', '0,1', 'true']), /MESH130_APPLY_PASS f/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const [mode, output] of Object.entries(outputs)) {
    assert.match(run([output], ['inspect', output, mode]), /MESH130_STATE/);
  }
});

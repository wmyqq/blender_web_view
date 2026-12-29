import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH131 native Select Random is deterministic across vertex, edge and face domains', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh131-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {v: path.join(runDir, 'vertex.blend'), e: path.join(runDir, 'edge.blend'), f: path.join(runDir, 'face.blend')};
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  const evidence = output => output.split(/\r?\n/).find(line => line.startsWith('MESH131_APPLY_PASS'));
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH131_GUARDS_PASS/);
  const v1 = evidence(run([source], ['apply', source, outputs.v, 'v', '', '0.5', '17', 'SELECT']));
  const v2 = evidence(run([source], ['apply', source, path.join(runDir, 'vertex-repeat.blend'), 'v', '', '0.5', '17', 'SELECT']));
  assert.equal(v1, v2);
  assert.match(v1, /MESH131_APPLY_PASS v SELECT/);
  assert.match(run([source], ['apply', source, outputs.e, 'e', '0,1,2,3,4,5,6,7,8,9,10,11', '0.5', '17', 'DESELECT']), /MESH131_APPLY_PASS e DESELECT/);
  assert.match(run([source], ['apply', source, outputs.f, 'f', '0,1,2,3,4,5', '0.5', '17', 'DESELECT']), /MESH131_APPLY_PASS f DESELECT/);
  assert.deepEqual(await readFile(source), sourceBytes);
  for (const [mode, output] of Object.entries(outputs)) {
    assert.match(run([output], ['inspect', output, mode]), /MESH131_STATE/);
  }
});

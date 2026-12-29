import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm, copyFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MESH156 native Subdivide Edge Ring matches independent Blender oracle', {timeout: 120000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.mesh156-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const adapterSource = path.join(runDir, 'adapter-source.blend');
  const oracleSource = path.join(runDir, 'oracle-source.blend');
  const adapterOutput = path.join(runDir, 'adapter.blend');
  const oracleOutput = path.join(runDir, 'oracle.blend');
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 30000});
  const state = (blend) => {
    const output = run([blend], ['inspect', blend]);
    const match = output.match(/MESH156_STATE (\{.*\})/);
    assert.ok(match, 'state marker missing');
    return JSON.parse(match[1]);
  };
  run([], ['create', source]);
  const sourceBytes = await readFile(source);
  assert.match(run([source], ['guards', source]), /MESH156_GUARDS_PASS/);
  await copyFile(source, adapterSource);
  await copyFile(source, oracleSource);
  assert.match(run([adapterSource], ['apply', adapterSource, adapterOutput]), /MESH156_APPLY_PASS/);
  assert.match(run([oracleSource], ['oracle', oracleSource, oracleOutput]), /MESH156_ORACLE_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  assert.deepEqual(state(adapterOutput), state(oracleOutput));
});

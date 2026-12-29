import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA32 chains MESH149 Delete Vertices into MESH157 Merge Normals', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp('/tmp/blender-web-view-qa32-');
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const chainOutput = path.join(runDir, 'chain.blend');
  const oracleOutput = path.join(runDir, 'oracle.blend');
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 60000});
  assert.match(run([], ['create', source]), /QA32_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chain = run([source], ['chain', source, chainOutput]);
  assert.match(chain, /QA32_CHAIN_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  const oracle = run([source], ['oracle', source, oracleOutput]);
  assert.match(oracle, /QA32_ORACLE_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  assert.match(run([chainOutput, oracleOutput], ['compare', chainOutput, oracleOutput]), /QA32_ORACLE_COMPARE_PASS/);
  const invalid = run([source], ['stale', source]);
  assert.match(invalid, /QA32_INVALID_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  assert.match(run([chainOutput], ['inspect', chainOutput]), /QA32_REOPEN_PASS/);
  console.log(chain.match(/QA32_CHAIN_PASS .*$/m)?.[0]);
  console.log(oracle.match(/QA32_ORACLE_PASS .*$/m)?.[0]);
  console.log(invalid.match(/QA32_INVALID_PASS .*$/m)?.[0]);
});

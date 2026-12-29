import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA25 chains MESH128 Merge by Distance into MESH129 Select More', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa25-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const chain = path.join(runDir, 'chain.blend');
  const oracle = path.join(runDir, 'oracle.blend');
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 60000});

  assert.match(run([], ['create', source]), /QA25_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chainOutput = run([source], ['chain', source, chain]);
  assert.match(chainOutput, /QA25_CHAIN_PASS/);
  const oracleOutput = run([source], ['oracle', source, oracle]);
  assert.match(oracleOutput, /QA25_ORACLE_PASS/);
  assert.match(run([chain, oracle], ['compare', chain, oracle]), /QA25_ORACLE_COMPARE_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'chain and oracle must not overwrite source blend');

  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA25_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'invalid/duplicate requests must not overwrite source blend');

  const inspect = run([chain], ['inspect', chain]);
  assert.match(inspect, /QA25_REOPEN_PASS/);
  console.log(chainOutput.match(/QA25_CHAIN_PASS .*$/m)?.[0]);
  console.log(oracleOutput.match(/QA25_ORACLE_PASS .*$/m)?.[0]);
  console.log(stale.match(/QA25_STALE_SEED_PASS .*$/m)?.[0]);
  console.log(inspect.match(/QA25_REOPEN_PASS .*$/m)?.[0]);
});

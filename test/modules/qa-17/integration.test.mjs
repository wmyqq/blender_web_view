import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA17 chains MESH146 Sort Elements into MESH149 Delete Vertices', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa17-run-'));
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

  assert.match(run([], ['create', source]), /QA17_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chainOutput = run([source], ['chain', source, chain]);
  assert.match(chainOutput, /QA17_CHAIN_PASS/);
  const oracleOutput = run([source], ['oracle', source, oracle]);
  assert.match(oracleOutput, /QA17_ORACLE_PASS/);
  assert.match(run([chain, oracle], ['compare', chain, oracle]), /QA17_ORACLE_COMPARE_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'chain and oracle must not overwrite source blend');

  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA17_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'invalid/stale requests must not overwrite source blend');

  const inspect = run([chain], ['inspect', chain]);
  assert.match(inspect, /QA17_REOPEN_PASS/);
  console.log(chainOutput.match(/QA17_CHAIN_PASS .*$/m)?.[0]);
  console.log(oracleOutput.match(/QA17_ORACLE_PASS .*$/m)?.[0]);
  console.log(stale.match(/QA17_STALE_SEED_PASS .*$/m)?.[0]);
  console.log(inspect.match(/QA17_REOPEN_PASS .*$/m)?.[0]);
});

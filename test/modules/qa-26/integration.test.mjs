import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA26 chains MESH133 Select Mirror into MESH136 Select Ungrouped', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa26-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const chain = path.join(runDir, 'chain.blend');
  const oracle = path.join(runDir, 'oracle.blend');
  const run = (blend, args) => execFileSync(blender, ['--factory-startup','-b','-Y','-t','2',...blend,'--python-exit-code','13','--python',fixture,'--',root,...args], {encoding:'utf8',timeout:60000});
  assert.match(run([], ['create', source]), /QA26_FIXTURE_CREATED/);
  const sourceBytes=await readFile(source);
  assert.match(run([source], ['chain', source, chain]), /QA26_CHAIN_PASS/);
  assert.match(run([source], ['oracle', source, oracle]), /QA26_ORACLE_PASS/);
  assert.match(run([chain, oracle], ['compare', chain, oracle]), /QA26_ORACLE_COMPARE_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  assert.match(run([source], ['stale', source]), /QA26_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes);
  assert.match(run([chain], ['inspect', chain]), /QA26_REOPEN_PASS/);
});

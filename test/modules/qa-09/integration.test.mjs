import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA09 chains MESH141 Edge Ring into MESH156 Subdivide Edge Ring', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa09-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const output = path.join(runDir, 'chain.blend');
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 60000});

  const create = run([], ['create', source]);
  assert.match(create, /QA09_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chain = run([source], ['chain', source, output]);
  assert.match(chain, /QA09_ACTIVE_HISTORY_PREREQUISITE/);
  assert.match(chain, /QA09_CHAIN_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'chain must not overwrite the source blend');
  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA09_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'stale seed must not overwrite the source blend');
  const reopen = run([output], ['inspect', output]);
  assert.match(reopen, /QA09_REOPEN_PASS/);
  console.log(chain.match(/QA09_ACTIVE_HISTORY_PREREQUISITE .*$/m)?.[0]);
  console.log(chain.match(/QA09_CHAIN_PASS .*$/m)?.[0]);
  console.log(stale.match(/QA09_STALE_SEED_PASS .*$/m)?.[0]);
});

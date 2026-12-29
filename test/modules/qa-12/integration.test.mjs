import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA12 chains MESH144 Fill into MESH145 Delete Faces', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa12-run-'));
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
  assert.match(create, /QA12_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chain = run([source], ['chain', source, output]);
  assert.match(chain, /QA12_CHAIN_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'Fill→Delete chain must not overwrite source blend');
  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA12_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'stale face seed must not overwrite source blend');
  const reopen = run([output], ['inspect', output]);
  assert.match(reopen, /QA12_REOPEN_PASS/);
  console.log(chain.match(/QA12_CHAIN_PASS .*$/m)?.[0]);
  console.log(stale.match(/QA12_STALE_SEED_PASS .*$/m)?.[0]);
});

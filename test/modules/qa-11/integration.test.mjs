import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA11 chains MESH142 Symmetry Snap into MESH143 Flip Quad', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa11-run-'));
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
  assert.match(create, /QA11_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  const chain = run([source], ['chain', source, output]);
  assert.match(chain, /QA11_CHAIN_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'chain must not overwrite source blend');
  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA11_STALE_SEED_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'stale seed must not overwrite source blend');
  const reopen = run([output], ['inspect', output]);
  assert.match(reopen, /QA11_REOPEN_PASS/);
  console.log(chain.match(/QA11_CHAIN_PASS .*$/m)?.[0]);
  console.log(stale.match(/QA11_STALE_SEED_PASS .*$/m)?.[0]);
});

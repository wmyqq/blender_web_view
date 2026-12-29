import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA10 chains MESH138 Hide into MESH139 Reveal', {timeout: 180000}, async t => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  const runDir = await mkdtemp(path.join(root, '.qa10-run-'));
  t.after(() => rm(runDir, {recursive: true, force: true}));
  const fixture = fileURLToPath(new URL('./native_fixture.py', import.meta.url));
  const blender = process.env.BLENDER_BIN || 'blender';
  const source = path.join(runDir, 'source.blend');
  const outputs = {
    unselected: path.join(runDir, 'reveal-unselected.blend'),
    selected: path.join(runDir, 'reveal-selected.blend'),
  };
  const run = (blend, args) => execFileSync(blender, [
    '--factory-startup', '-b', '-Y', '-t', '2', ...blend,
    '--python-exit-code', '13', '--python', fixture, '--', root, ...args,
  ], {encoding: 'utf8', timeout: 60000});

  const create = run([], ['create', source]);
  assert.match(create, /QA10_FIXTURE_CREATED/);
  const sourceBytes = await readFile(source);
  for (const [select, output] of [[false, outputs.unselected], [true, outputs.selected]]) {
    const chain = run([source], ['chain', source, output, String(select)]);
    assert.match(chain, /QA10_REPEAT_REVEAL_PASS/);
    assert.match(chain, /QA10_CHAIN_PASS/);
    assert.deepEqual(await readFile(source), sourceBytes,
                     'Hide→Reveal chain must not overwrite source blend');
    const reopen = run([output], ['inspect', output]);
    assert.match(reopen, /QA10_REOPEN_PASS/);
    console.log(chain.match(/QA10_REPEAT_REVEAL_PASS .*$/m)?.[0]);
    console.log(chain.match(/QA10_CHAIN_PASS .*$/m)?.[0]);
  }
  const stale = run([source], ['stale', source]);
  assert.match(stale, /QA10_STALE_PLAIN_PASS/);
  assert.deepEqual(await readFile(source), sourceBytes,
                   'stale Reveal must not overwrite source blend');
  console.log(stale.match(/QA10_STALE_PLAIN_PASS .*$/m)?.[0]);
});

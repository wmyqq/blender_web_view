import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('QA27 verifies Select Next headless no-op prerequisite into Select Previous', {timeout: 180000}, async t => {
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'); const dir=await mkdtemp(path.join(root,'.qa27-run-')); t.after(()=>rm(dir,{recursive:true,force:true}));
  const fixture=fileURLToPath(new URL('./native_fixture.py',import.meta.url)); const blender=process.env.BLENDER_BIN||'blender'; const source=path.join(dir,'source.blend'),chain=path.join(dir,'chain.blend'),oracle=path.join(dir,'oracle.blend');
  const run=(blend,args)=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...blend,'--python-exit-code','13','--python',fixture,'--',root,...args],{encoding:'utf8',timeout:60000});
  assert.match(run([],['create',source]),/QA27_FIXTURE_CREATED/); const bytes=await readFile(source); assert.match(run([source],['chain',source,chain]),/QA27_CHAIN_PASS/); assert.match(run([source],['oracle',source,oracle]),/QA27_ORACLE_PASS/); assert.match(run([chain,oracle],['compare',chain,oracle]),/QA27_ORACLE_COMPARE_PASS/); assert.deepEqual(await readFile(source),bytes); assert.match(run([source],['stale',source]),/QA27_STALE_SEED_PASS/); assert.deepEqual(await readFile(source),bytes); assert.match(run([chain],['inspect',chain]),/QA27_REOPEN_PASS/);
});

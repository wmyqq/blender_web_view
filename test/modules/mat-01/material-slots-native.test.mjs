import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MAT-01 original Blender material slot metadata native contract and no mutation', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const file=fileURLToPath(new URL('./test_material_slots.py',import.meta.url));
  for(const scope of ['scope','linked','limits','archive']) {
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',file],{encoding:'utf8',env:{...process.env,MAT_SLOT_TEST:scope}});
    assert.match(out,new RegExp('MAT01_NATIVE PASS '+scope));
  }
});
test('MAT-01 malformed slot table guards do not trigger read-side repair', {timeout:30000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const file=fileURLToPath(new URL('./test_material_slots_guards.py',import.meta.url));
  const code='import sys,runpy; sys.argv=[sys.argv[-1]]; runpy.run_path(sys.argv[0],run_name="__main__")';
  execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python-expr',code,'--',file],{encoding:'utf8'});
});

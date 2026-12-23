import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MAT-02 Blender active slot native conformance including shared editing and linked archive', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const file=fileURLToPath(new URL('./test_material_slot_activate.py',import.meta.url));
  for(const scope of ['native','invalid','edit','linked']) {
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',file],{encoding:'utf8',env:{...process.env,MAT_ACTIVATE_TEST:scope}});
    assert.match(out,new RegExp('MAT_SLOT_ACTIVATE_NATIVE PASS '+scope));
  }
});

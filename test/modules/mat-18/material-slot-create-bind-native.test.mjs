import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MAT-18 native empty-slot creation keeps geometry and all original IDs across saves and failures', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const script=fileURLToPath(new URL('./test_material_slot_create_bind.py',import.meta.url));
  for(const group of ['native','guard','rollback','archive','material_cap','data_cap','shared_guard']){
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',script],
      {encoding:'utf8',env:{...process.env,MAT18_CASE:group}});
    assert.match(out,new RegExp('MAT18_CREATE_BIND_PASS '+group));
  }
});

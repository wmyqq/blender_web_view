import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MAT-17 native binder keeps slot and raw face semantics across saves and failures', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const script=fileURLToPath(new URL('./test_material_slot_bind.py',import.meta.url));
  for(const group of ['native','catalog','guards','rollback','archives']){
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',script],
      {encoding:'utf8',env:{...process.env,MAT_BIND_TEST:group}});
    assert.match(out,new RegExp('MAT17_MATERIAL_SLOT_BIND_PASS '+group));
  }
});

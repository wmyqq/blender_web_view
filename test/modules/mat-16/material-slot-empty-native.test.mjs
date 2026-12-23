import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MAT-16 native + appends one truly empty inherited-role slot without rebinding faces', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const script=fileURLToPath(new URL('./test_empty_material_slot.py',import.meta.url));
  for(const group of ['first','archive','invalid','scope']) {
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',script],
      {encoding:'utf8',env:{...process.env,MAT16_CASE:group}});
    assert.match(out,new RegExp('MAT16_NATIVE_PASS '+group));
  }
});

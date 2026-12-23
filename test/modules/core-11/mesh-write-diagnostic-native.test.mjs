import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('CORE-11 original native geometry lock explanations do not alter permission or source data', {timeout:120000},()=>{
  const bin=process.env.BLENDER_BIN||'blender';
  const script=fileURLToPath(new URL('./test_mesh_write_diagnostic.py',import.meta.url));
  for(const group of ['local','library']){
    const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',script],
      {encoding:'utf8',env:{...process.env,CORE11_CASE:group}});
    assert.match(out,new RegExp('CORE11_DIAGNOSTIC_PASS '+group));
  }
});

import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
test('MAT-03 native material index assignment; exact explicit selection and archive-safe rollback', {timeout:120000},()=>{
 const bin=process.env.BLENDER_BIN||'blender';
 const file=fileURLToPath(new URL('./test_material_slot_assign.py',import.meta.url));
 for(const scope of ['native','invalid','scopes','transaction','limits']){
 const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',file],{encoding:'utf8',env:{...process.env,MAT_ASSIGN_TEST:scope}});
 assert.match(out,new RegExp('MATERIAL_SLOT_ASSIGN_NATIVE PASS '+scope));
 }
});

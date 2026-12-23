import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
test('MAT-06 native exact material creation, slot append and archive-safe rollback', {timeout:120000},()=>{
 const bin=process.env.BLENDER_BIN||'blender';
 const file=fileURLToPath(new URL('./test_material_slot_create.py',import.meta.url));
 for(const scope of ['native','invalid','scopes','transaction','linked_archive']){
 const out=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13','--python',file],{encoding:'utf8',env:{...process.env,MAT_CREATE_TEST:scope}});
 assert.match(out,new RegExp('MATERIAL_SLOT_CREATE_NATIVE PASS '+scope));
 }
});

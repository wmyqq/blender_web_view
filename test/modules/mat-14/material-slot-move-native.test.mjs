import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

test('MAT-14 native Blender acceptance groups', {timeout:120000}, async t=>{
  const blender=process.env.BLENDER_BIN||'blender';
  const fixture=fileURLToPath(new URL('./test_material_slot_move.py',import.meta.url));
  const root=fileURLToPath(new URL('../../../',import.meta.url));
  for(const group of ['mixed','implicit','boundaries','scope','archive']){
    await t.test(group,{timeout:35000},()=>{
      const dir=fs.mkdtempSync(path.join(tmpdir(),'blender-mat14-native-'));
      try{
        const output=execFileSync(blender,['--factory-startup','-b','-Y','-t','2',
          '--python-exit-code','13','--python',fixture],{
          cwd:root,encoding:'utf8',timeout:30000,
          env:{...process.env,XDG_CONFIG_HOME:path.join(dir,'config'),XDG_CACHE_HOME:path.join(dir,'cache'),
            BLENDER_USER_CONFIG:path.join(dir,'blender-config'),MODELER_DATA:path.join(dir,'workspace'),MAT14_CASE:group},
        });
        assert.ok(output.includes('MAT14_NATIVE_PASS '+group),'Missing native completion marker: '+output);
      }finally{fs.rmSync(dir,{recursive:true,force:true});}
    });
  }
});

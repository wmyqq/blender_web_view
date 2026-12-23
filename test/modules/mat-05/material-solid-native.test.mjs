import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

test('MAT-05 native Solid Material palette preserves original roles and geometry', {timeout:80000},()=>{
  const bin=process.env.BLENDER_BIN||'blender'
  const file=fileURLToPath(new URL('test_material_display.py',import.meta.url))
  for(const scope of ['colors','limits','eval','linked']){
    const log=execFileSync(bin,['--factory-startup','-b','-Y','-t','2','--python-exit-code','13',
      '--python',file],{encoding:'utf8',timeout:15000,env:{...process.env,MAT05_CASE:scope}})
    assert.match(log,new RegExp('MAT05_NATIVE_PASS '+scope))
  }
})

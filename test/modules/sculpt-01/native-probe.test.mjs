import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()

test('SCULPT-01 native mode/context probe records headless limitation without writing mesh',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-sculpt01-'))
  try{
    const probe=path.join(root,'test/modules/sculpt-01/native_probe.py')
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',probe,'--',dir],{cwd:root,encoding:'utf8',timeout:90000,maxBuffer:1024*1024})
    assert.match(out,/SCULPT01_NATIVE_PASS/)
    const result=JSON.parse(await fs.readFile(path.join(dir,'native-probe.json'),'utf8'))
    assert.match(result.blender,/^4\.3\.2$/)
    assert.equal(result.beforeMode,'OBJECT')
    assert.equal(result.modeSetPoll,true)
    assert.equal(result.sculptMode,'SCULPT')
    assert.equal(result.afterMode,'OBJECT')
    assert.equal(result.strokeAttempted,false)
    assert.equal(result.meshUnchanged,true)
    assert.equal(result.meshDigestBefore,result.meshDigestAfter)
    // Background Blender has no real VIEW_3D window.  The result is evidence
    // for the next screen-context probe, not a claim that Sculpt is impossible.
    assert.equal(result.hasView3DWindow,false)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

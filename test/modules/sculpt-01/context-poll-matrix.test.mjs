import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()

test('SCULPT-01 official temp_override poll matrix stays read-only and rejected',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-sculpt01-poll-'))
  try{
    const probe=path.join(root,'test/modules/sculpt-01/context-poll-matrix.py')
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',probe,'--',dir],{cwd:root,encoding:'utf8',timeout:90000,maxBuffer:1024*1024})
    assert.match(out,/SCULPT01_POLL_MATRIX_PASS/)
    const result=JSON.parse(await fs.readFile(path.join(dir,'context-poll-matrix.json'),'utf8'))
    assert.match(result.blender,/^4\.3\.2$/)
    assert.equal(result.factoryArea,'VIEW_3D')
    assert.equal(result.factoryRegion,'WINDOW')
    assert.equal(result.plain.poll,false)
    for(const [name,item] of Object.entries(result.matrix)){
      assert.equal(item.error,undefined,name)
      assert.equal(item.area,'VIEW_3D',name)
      assert.equal(item.region,'WINDOW',name)
      assert.equal(item.space,'VIEW_3D',name)
      assert.equal(item.activeMode,'SCULPT',name)
      assert.equal(item.hasSculptSettings,true,name)
      assert.equal(item.poll,false,name)
    }
    assert.equal(result.strokeAttempted,false)
    assert.equal(result.meshUnchanged,true)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

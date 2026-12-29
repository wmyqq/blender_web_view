import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()

test('SCULPT-01 factory screen exposes VIEW_3D definition but no live event context',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-sculpt01-context-'))
  try{
    const probe=path.join(root,'test/modules/sculpt-01/screen_context_probe.py')
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',probe,'--',dir],{cwd:root,encoding:'utf8',timeout:90000,maxBuffer:1024*1024})
    assert.match(out,/SCULPT01_CONTEXT_PASS/)
    const result=JSON.parse(await fs.readFile(path.join(dir,'screen-context.json'),'utf8'))
    assert.match(result.blender,/^4\.3\.2$/)
    assert.ok(result.windowCount>=1)
    assert.ok(result.factoryView3DCount>=1)
    assert.ok(result.view3dRegions.some(region=>region.type==='WINDOW'&&region.width>0&&region.height>0))
    assert.equal(result.contextArea,null)
    assert.equal(result.contextRegion,null)
    assert.equal(result.headlessPoll,false)
    assert.equal(result.strokeAttempted,false)
    assert.equal(result.meshUnchanged,true)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

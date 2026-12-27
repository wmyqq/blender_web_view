import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

test('MESH85 restricted boundary Edge Slide changes only two endpoint coordinates and preserves native topology/attributes', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh85-'))
  t.after(()=>fs.rm(dir,{recursive:true,force:true}))
  const fixture=fileURLToPath(new URL('./native_fixture.py',import.meta.url))
  const source=path.join(dir,'source.blend'), output=path.join(dir,'output.blend')
  const blender=process.env.BLENDER_BIN||'blender'
  const run=(files,args)=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...files,'--python-exit-code','13','--python',fixture,'--',...args],{encoding:'utf8',timeout:30000})
  run([],['create',source])
  const sourceBytes=await fs.readFile(source)
  const guards=run([source],['guards',source]);assert.match(guards,/MESH85_GUARDS_PASS/)
  const applied=run([source],['apply',source,output]);assert.match(applied,/MESH85_APPLY_PASS/)
  assert.deepEqual(await fs.readFile(source),sourceBytes,'failed or successful candidate must not overwrite source fixture')
  const state=run([output],['inspect',output]);assert.match(state,/MESH85_STATE/)
  const reopen=run([output],['guards',output]);assert.match(reopen,/MESH85_GUARDS_PASS/)
})

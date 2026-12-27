import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

test('MESH88 native Offset Edge Loops preserves authored UV/POINT layers and source bytes', {timeout:120000}, async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh88-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}))
 const fixture=fileURLToPath(new URL('./native_fixture.py',import.meta.url)), blender=process.env.BLENDER_BIN||'blender'
 const source=path.join(dir,'source.blend'),output=path.join(dir,'output.blend')
 const run=(files,args)=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...files,'--python-exit-code','13','--python',fixture,'--',...args],{encoding:'utf8',timeout:30000})
 run([],['create',source]);const original=await fs.readFile(source)
 assert.match(run([source],['guards',source]),/MESH88_GUARDS_PASS/)
 assert.match(run([source],['apply',source,output]),/MESH88_APPLY_PASS/)
 assert.deepEqual(await fs.readFile(source),original)
 assert.match(run([output],['inspect',output]),/MESH88_STATE/)
})

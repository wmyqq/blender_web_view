import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

test('MESH82 native POINT/FLOAT vertex crease set/clear/refusal, independent reopens preserve source data', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh82-'))
  t.after(()=>fs.rm(dir,{recursive:true,force:true}))
  const fixture=fileURLToPath(new URL('./native_fixture.py', import.meta.url))
  const source=path.join(dir,'source.blend'), output=path.join(dir,'output.blend')
  const blender=process.env.BLENDER_BIN||'blender'
  const run=(files,args)=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...files,'--python-exit-code','13','--python',fixture,'--',...args],{encoding:'utf8',timeout:25000})
  const inspect=file=>{
    const log=run([file],['inspect'])
    const line=log.split('\n').find(s=>s.startsWith('MESH82_STATE '))
    assert.ok(line,log)
    return JSON.parse(line.slice(13))
  }
  run([],['create',source])
  const original=await fs.readFile(source)
  const before=inspect(source)
  assert.match(run([source],['apply',output]),/MESH82_EXERCISE_PASS/)
  const after=inspect(output)
  const {crease,...other}=after.Target
  const {crease:previous,...baseline}=before.Target
  assert.equal(previous,null)
  assert.deepEqual(other,baseline)
  assert.deepEqual(crease,['POINT','FLOAT',[0,0,0,0,0,Math.fround(.317319),0,0]])
  assert.deepEqual(after.Seeded.crease,['POINT','FLOAT',Array(8).fill(0)])
  assert.deepEqual({...after.Seeded,crease:before.Seeded.crease},before.Seeded)
  for(const name of ['Wrong domain','Wrong type','Shape key','Hidden object','Shared','Another User','Absent','Disabled'])assert.deepEqual(after[name],before[name],name)
  assert.deepEqual(await fs.readFile(source),original)
})

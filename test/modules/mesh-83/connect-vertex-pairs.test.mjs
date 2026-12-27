import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

test('MESH83 native Connect Vertex Pairs matches stock operator and preserves original data on reopen', {timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh83-'))
  t.after(()=>fs.rm(dir,{recursive:true,force:true}))
  const source=path.join(dir,'source.blend'),output=path.join(dir,'guard.blend'),reference=path.join(dir,'stock.blend')
  const fixture=fileURLToPath(new URL('./native_fixture.py',import.meta.url))
  const blender=process.env.BLENDER_BIN||'blender'
  const run=(files,args)=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...files,'--python-exit-code','13','--python',fixture,'--',...args],{encoding:'utf8',timeout:25000})
  const inspect=file=>{
    const log=run([file],['inspect'])
    const line=log.split('\n').find(s=>s.startsWith('MESH83_STATE '))
    assert.ok(line,log)
    return JSON.parse(line.slice(13))
  }
  run([],['create',source])
  const original=await fs.readFile(source),before=inspect(source)
  assert.match(run([source],['guard',output]),/MESH83_GUARD_PASS/)
  assert.match(run([source],['stock',reference]),/MESH83_STOCK_PASS/)
  const actual=inspect(output),expected=inspect(reference)
  assert.deepEqual(actual,expected)
  assert.equal(actual.vertices.length,14)
  assert.equal(actual.edges.length,before.edges.length+2)
  assert.equal(actual.faces.length,before.faces.length+2)
  assert.deepEqual(actual.vertices,before.vertices)
  assert.deepEqual(actual.points,before.points)
  assert.deepEqual(actual.mods,before.mods)
  assert.deepEqual(actual.matrix,before.matrix)
  assert.deepEqual(actual.material,before.material)
  for(const e of before.edges)assert.deepEqual(actual.edges.find(x=>x[0].every((v,i)=>v===e[0][i])),e)
  assert.deepEqual(actual.edges.filter(x=>!before.edges.some(e=>e[0].every((v,i)=>v===x[0][i]))).map(e=>e[0]),[[0,2],[4,6]])
  assert.deepEqual(await fs.readFile(source),original)
})

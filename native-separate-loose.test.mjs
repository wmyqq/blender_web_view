import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))

test('MESH-118 uses native Separate Loose on a scratch copy with bounded digest and zero-write guards', {timeout:120000}, async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh118-'))
  try{
    const blender=process.env.BLENDER_BIN||'blender'
    const out=execFileSync(blender,['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{
      cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024,
    })
    const line=out.split(/\r?\n/).find(value=>value.startsWith('MESH118_RESULT '))
    assert.ok(line,out)
    const result=JSON.parse(line.slice('MESH118_RESULT '.length))
    assert.equal(result.version,'4.3.2')
    assert.equal(result.partCount,3)
    assert.deepEqual(result.partVertexCounts,[1,4,4])
    assert.equal(result.unchanged,true)
    assert.equal(result.beforeDigest,result.afterDigest)
    assert.equal(result.sourceCounts.vertices,9)
    assert.equal(result.sourceCounts.faces,2)
    assert.equal(result.sourceCounts.edges,8)
    assert.equal(result.originalDigestAfter,result.beforeDigest)
    assert.equal(result.sourceStillPresent,true)
    assert.deepEqual(result.rejections.sort(),[
      'empty:空网格不可分离',
      'hidden:隐藏网格对象不可分离',
      'hideSelect:禁止选择的网格对象不可分离',
      'nonmesh:仅支持网格对象',
      'shared:共享网格不可分离',
      'shapeKeys:带形态键的网格不可分离',
    ].sort())
    assert.equal(result.guardSourceDigestUnchanged,true)
  }finally{
    await fs.rm(temp,{recursive:true,force:true})
  }
})

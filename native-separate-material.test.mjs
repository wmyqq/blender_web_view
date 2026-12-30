import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))

test('MESH-120 uses native Separate Material on a scratch copy with bounded digest and zero-write guards', {timeout:120000}, async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh120-'))
  try{
    const blender=process.env.BLENDER_BIN||'blender'
    const out=execFileSync(blender,['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{
      cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024,
    })
    const line=out.split(/\r?\n/).find(value=>value.startsWith('MESH120_RESULT '))
    assert.ok(line,out)
    const result=JSON.parse(line.slice('MESH120_RESULT '.length))
    assert.equal(result.version,'4.3.2')
    assert.equal(result.partCount,2)
    assert.deepEqual(result.resultFaceCounts,[1,1])
    assert.deepEqual(result.sourceCounts,{vertices:6,edges:7,faces:2})
    assert.deepEqual(result.resultMaterialSlots,[['MESH120 Blue'],['MESH120 Red']])
    assert.equal(result.sourceMaterialSlots.length,2)
    assert.equal(result.unchanged,true)
    assert.equal(result.beforeDigest,result.afterSourceDigest)
    assert.equal(result.invalidNoMaterial,'网格没有材质槽')
    assert.deepEqual(result.rejections.sort(),[
      'empty:空网格不可按材质分离',
      'hidden:隐藏网格对象不可按材质分离',
      'hideSelect:禁止选择的网格对象不可按材质分离',
      'nonmesh:仅支持网格对象',
      'shared:共享网格不可按材质分离',
      'shapeKeys:带形态键的网格不可按材质分离',
    ].sort())
    assert.equal(result.guardSourceDigestUnchanged,true)
  }finally{
    await fs.rm(temp,{recursive:true,force:true})
  }
})

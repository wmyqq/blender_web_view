import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))

test('MESH-122 uses native smooth_normals with controlled split normals and zero-write guards', {timeout:120000}, async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh122-'))
  try{
    const blender=process.env.BLENDER_BIN||'blender'
    const out=execFileSync(blender,['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{
      cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024,
    })
    const line=out.split(/\r?\n/).find(value=>value.startsWith('MESH122_RESULT '))
    assert.ok(line,out)
    const result=JSON.parse(line.slice('MESH122_RESULT '.length))
    assert.equal(result.version,'4.3.2')
    assert.equal(result.factor,0.5)
    assert.equal(result.customNormals,true)
    assert.equal(result.loopNormalsChanged,true)
    assert.equal(result.geometryUnchanged,true)
    assert.equal(result.coordinatesUnchanged,true)
    assert.equal(result.unchanged,true)
    assert.deepEqual(result.sourceCounts,{vertices:6,edges:7,faces:2,loops:8})
    assert.equal(typeof result.factorZeroChanged,'boolean')
    assert.equal(result.invalidFactor,'factor 必须是 0 到 1 之间的有限数值')
    assert.deepEqual(result.rejections.sort(),[
      'empty:空网格不可平滑法线',
      'hidden:隐藏网格对象不可平滑法线',
      'hideSelect:禁止选择的网格对象不可平滑法线',
      'nonmesh:仅支持网格对象',
      'noCustom:需要受控的自定义分裂法线',
      'shared:共享网格不可平滑法线',
      'shapeKeys:带形态键的网格不可平滑法线',
    ].sort())
    assert.equal(result.guardSourceDigestUnchanged,true)
  }finally{
    await fs.rm(temp,{recursive:true,force:true})
  }
})

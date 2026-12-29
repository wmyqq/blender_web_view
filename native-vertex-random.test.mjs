import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))

test('MESH-121 uses native vertex_random with normal zero and coordinate-only scratch changes', {timeout:120000}, async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh121-'))
  try{
    const blender=process.env.BLENDER_BIN||'blender'
    const out=execFileSync(blender,['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{
      cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024,
    })
    const line=out.split(/\r?\n/).find(value=>value.startsWith('MESH121_RESULT '))
    assert.ok(line,out)
    const result=JSON.parse(line.slice('MESH121_RESULT '.length))
    assert.equal(result.version,'4.3.2')
    assert.equal(result.normal,0)
    assert.equal(result.offset,0.25)
    assert.equal(result.uniform,0.4)
    assert.equal(result.seed,123)
    assert.equal(result.coordinatesChanged,true)
    assert.equal(result.topologyUnchanged,true)
    assert.equal(result.unchanged,true)
    assert.deepEqual(result.sourceCounts,{vertices:4,edges:4,faces:1})
    assert.equal(result.deterministic,true)
    assert.equal(result.invalidNonFinite,'offset 必须是有限数值')
    assert.deepEqual(result.rejections.sort(),[
      'empty:空网格不可随机化顶点',
      'hidden:隐藏网格对象不可随机化顶点',
      'hideSelect:禁止选择的网格对象不可随机化顶点',
      'nonmesh:仅支持网格对象',
      'shared:共享网格不可随机化顶点',
      'shapeKeys:带形态键的网格不可随机化顶点',
    ].sort())
    assert.equal(result.guardSourceDigestUnchanged,true)
  }finally{
    await fs.rm(temp,{recursive:true,force:true})
  }
})

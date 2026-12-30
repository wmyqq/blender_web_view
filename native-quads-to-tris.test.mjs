import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))

test('MESH-119 runs native Quads to Tris for all five quad methods on scratch copies', {timeout:120000}, async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh119-'))
  try{
    const blender=process.env.BLENDER_BIN||'blender'
    const out=execFileSync(blender,['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{
      cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024,
    })
    const line=out.split(/\r?\n/).find(value=>value.startsWith('MESH119_RESULT '))
    assert.ok(line,out)
    const result=JSON.parse(line.slice('MESH119_RESULT '.length))
    assert.equal(result.version,'4.3.2')
    assert.deepEqual(result.methods,[
      'BEAUTY','FIXED','FIXED_ALTERNATE','SHORTEST_DIAGONAL','LONGEST_DIAGONAL',
    ])
    assert.deepEqual(result.resultFaceCounts,[2,2,2,2,2])
    assert.deepEqual(result.sourceCounts,{vertices:4,edges:4,faces:1})
    assert.ok(result.beforeDigests.every(value=>value===result.afterSourceDigests[0]))
    assert.ok(result.unchanged.every(Boolean))
    assert.equal(result.invalidMethod,'不支持的四边形三角化方法')
    assert.deepEqual(result.rejections.sort(),[
      'empty:空网格不可三角化',
      'hidden:隐藏网格对象不可三角化',
      'hideSelect:禁止选择的网格对象不可三角化',
      'nonmesh:仅支持网格对象',
      'shared:共享网格不可三角化',
      'shapeKeys:带形态键的网格不可三角化',
    ].sort())
    assert.equal(result.guardSourceDigestUnchanged,true)
  }finally{
    await fs.rm(temp,{recursive:true,force:true})
  }
})

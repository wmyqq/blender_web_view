import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)), fixture=fileURLToPath(new URL('fixture.py',import.meta.url))
test('MESH-123 uses native set_normals_from_faces with loop digest and zero-write guards',{timeout:120000},async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh123-'))
 try{
  const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','-t','2','--python-exit-code','13','--python',fixture,'--',root],{cwd:root,encoding:'utf8',timeout:90000,env:{...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg')},maxBuffer:4*1024*1024})
  const line=out.split(/\r?\n/).find(v=>v.startsWith('MESH123_RESULT ')); assert.ok(line,out); const r=JSON.parse(line.slice('MESH123_RESULT '.length))
  assert.equal(r.version,'4.3.2'); assert.equal(r.geometryUnchanged,true); assert.equal(r.coordinatesUnchanged,true); assert.equal(r.unchanged,true); assert.equal(r.loopNormalsChanged,true)
  assert.deepEqual(r.sourceCounts,{vertices:6,edges:7,faces:2,loops:8}); assert.deepEqual(r.keepSharp,[false,true]); assert.equal(r.invalidKeepSharp,'keep_sharp 必须是布尔值')
  assert.deepEqual(r.rejections.sort(),['empty:空网格不可设置法线','hidden:隐藏网格对象不可设置法线','hideSelect:禁止选择的网格对象不可设置法线','nonmesh:仅支持网格对象','shared:共享网格不可设置法线','shapeKeys:带形态键的网格不可设置法线'].sort()); assert.equal(r.guardSourceDigestUnchanged,true)
 }finally{await fs.rm(temp,{recursive:true,force:true})}
})

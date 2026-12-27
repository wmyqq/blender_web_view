import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile,writeFile,rm,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('MESH-53 native Recalculate Inside contract',async()=>{
 const root=process.cwd(),d=await mkdtemp(join(tmpdir(),'mesh53-inside-'))
 try{
  const script=await readFile(join(root,'test/modules/mesh-53/native-normals-inside.py'),'utf8')
  const p=join(d,'probe.py'); await writeFile(p,script)
  const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{encoding:'utf8',timeout:60000})
  assert.match(out,/MESH53_INSIDE_PASS 4\.3\.2/)
 }finally{await rm(d,{recursive:true,force:true})}
})

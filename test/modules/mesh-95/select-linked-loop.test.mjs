import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('MESH-95 native adapter selects linked topology and rejects unsafe loop payloads',{timeout:120000},async()=>{
 const root=process.cwd(), d=await mkdtemp(join(tmpdir(),'mesh94-'))
 try{
  const p=join(d,'probe.py')
  const {writeFile}=await import('node:fs/promises')
  await writeFile(p,String.raw`import bpy,importlib.util,sys
from pathlib import Path
root=Path(sys.argv[sys.argv.index('--')+1]); p=root/'server/modules/mesh-95/select_linked_loop.py'; s=importlib.util.spec_from_file_location('m94',p); m=importlib.util.module_from_spec(s); s.loader.exec_module(m)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_cube_add(size=2); o=bpy.context.object; o.name='Linked'
# Native linked selection from one vertex must select the full cube's vertices.
r=m.apply_select_linked_loop(o,{'mode':'v','operation':'LINKED','ids':[0]})
assert len(r['selected'])==8, r
assert len([v for v in o.data.vertices if v.select])==8
for mode, seed, expected in [('e', 0, 12), ('f', 0, 6)]:
 r=m.apply_select_linked_loop(o,{'mode':mode,'operation':'LINKED','ids':[seed]})
 assert len(r['selected'])==expected, (mode,r)
# A regular quad grid supports a native BMesh loop walk from an interior edge.
verts=[(x,y,0) for y in range(3) for x in range(3)]
faces=[(0,1,4,3),(1,2,5,4),(3,4,7,6),(4,5,8,7)]
me=bpy.data.meshes.new('Grid'); me.from_pydata(verts,[],faces); me.update()
g=bpy.data.objects.new('Grid',me); bpy.context.scene.collection.objects.link(g)
loop=m.apply_select_linked_loop(g,{'mode':'e','operation':'LOOP','ids':[2]})
assert loop['selected']==[0,2,5], loop
# Invalid loop requests must fail before changing source selection.
for bad in ({'mode':'v','operation':'LOOP','ids':[0]}, {'mode':'e','operation':'LOOP','ids':[0,1]}, {'mode':'e','operation':'LINKED','ids':[999]}):
 try: m.apply_select_linked_loop(o,bad); raise AssertionError('accepted '+repr(bad))
 except ValueError: pass
print('MESH94_NATIVE_PASS',bpy.app.version_string)
`,{encoding:'utf8'})
  const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{encoding:'utf8',timeout:60000})
  assert.match(out,/MESH94_NATIVE_PASS 4\.3\.2/)
 }finally{await rm(d,{recursive:true,force:true})}
})

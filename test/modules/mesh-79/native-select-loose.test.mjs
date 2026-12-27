import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const root=process.cwd()
const oracle=`import bpy,sys
from pathlib import Path
root=Path(sys.argv[-1])
sys.path[:0]=[str(root/'server/modules/mesh-select-nonmanifold'),str(root/'server/modules/mesh-23'),str(root/'server/modules/mesh-snap-cursor'),str(root/'server/modules/mesh-27')]
from native_nonmanifold import native_select_loose

bpy.ops.wm.read_factory_settings(use_empty=True)
# Two loose wires plus one triangle. Blender assigns the two explicit wires
# edges 0/1, then the triangle edges 2/3/4. Hide wire edge 1 so the native
# result proves that hidden loose candidates are not returned.
verts=[(0,0,0),(1,0,0),(1,1,0),(3,0,0),(4,0,0),(6,0,0),(7,0,0)]
mesh=bpy.data.meshes.new('M79')
mesh.from_pydata(verts,[(3,4),(5,6)],[(0,1,2)])
mesh.update()
ob=bpy.data.objects.new('M79',mesh)
bpy.context.scene.collection.objects.link(ob)
ob.select_set(True)
bpy.context.view_layer.objects.active=ob
bpy.context.view_layer.update()
mesh.edges[1].hide=True
mesh.edges[3].select=True
mesh.vertices[0].select=True
before=(
    tuple((v.index,tuple(v.co),v.select,v.hide) for v in mesh.vertices),
    tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in mesh.edges),
    tuple((f.index,tuple(f.vertices),f.select,f.hide) for f in mesh.polygons),
    tuple(bpy.context.scene.tool_settings.mesh_select_mode),
    ob.name,bpy.context.view_layer.objects.active.name,
    tuple((x.name,x.select_get(),x.hide_get()) for x in bpy.context.view_layer.objects),
)
# Replacement semantics: Select Loose replaces the supplied boundary seed;
# only visible wire edge 0 remains selected, with no history for extend=False.
r=native_select_loose(ob,{'kind':'LOOSE','mode':'e','ids':[3],'history':[3],'extend':False},editable=lambda _:True,selectable=True,limit=1000)
assert r['kind']=='LOOSE' and r['mode']=='e' and r['extend'] is False,r
assert r['ids']==[0],r
assert r['history']==[],r
assert before==(
    tuple((v.index,tuple(v.co),v.select,v.hide) for v in mesh.vertices),
    tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in mesh.edges),
    tuple((f.index,tuple(f.vertices),f.select,f.hide) for f in mesh.polygons),
    tuple(bpy.context.scene.tool_settings.mesh_select_mode),
    ob.name,bpy.context.view_layer.objects.active.name,
    tuple((x.name,x.select_get(),x.hide_get()) for x in bpy.context.view_layer.objects),
)
# Extend semantics: the original seed is kept and the visible loose edge is
# added; the hidden wire and unrelated triangle edge stay out of the result.
r=native_select_loose(ob,{'kind':'LOOSE','mode':'e','ids':[3],'history':[3],'extend':True},editable=lambda _:True,selectable=True,limit=1000)
assert r['extend'] is True and r['ids']==[0,3] and r['history']==[3],r
# Stale/hidden references are rejected before creating a scratch copy and
# therefore cannot change source selection, hidden flags, or active object.
try:
    native_select_loose(ob,{'kind':'LOOSE','mode':'e','ids':[1],'history':[1],'extend':True},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('hidden loose seed must be refused')
try:
    native_select_loose(ob,{'kind':'LOOSE','mode':'e','ids':[3],'history':[0],'extend':True},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('history outside seed must be refused')
assert before==(
    tuple((v.index,tuple(v.co),v.select,v.hide) for v in mesh.vertices),
    tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in mesh.edges),
    tuple((f.index,tuple(f.vertices),f.select,f.hide) for f in mesh.polygons),
    tuple(bpy.context.scene.tool_settings.mesh_select_mode),
    ob.name,bpy.context.view_layer.objects.active.name,
    tuple((x.name,x.select_get(),x.hide_get()) for x in bpy.context.view_layer.objects),
)
print('MESH79_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-79 native Select Loose preserves replacement/extend semantics and refuses hidden or stale seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh79-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH79_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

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
from native_nonmanifold import native_select_interior

bpy.ops.wm.read_factory_settings(use_empty=True)
# A central triangle is surrounded on each edge by two additional triangles.
# Every central edge therefore has three face users, the exact native
# Select Interior Faces condition.  One unrelated neighbor is hidden to prove
# hidden source flags survive the disposable native probe.
mesh=bpy.data.meshes.new('M80')
ob=bpy.data.objects.new('M80',mesh)
bpy.context.scene.collection.objects.link(ob)
verts=[(0,0,0),(2,0,0),(0,2,0)]
faces=[(0,1,2)]
for j,(a,b) in enumerate(((0,1),(1,2),(2,0))):
    c=len(verts);verts.append(((verts[a][0]+verts[b][0])/2,(verts[a][1]+verts[b][1])/2,1+j))
    d=len(verts);verts.append(((verts[a][0]+verts[b][0])/2,(verts[a][1]+verts[b][1])/2,-1-j))
    faces.extend(((a,b,c),(b,a,d)))
mesh.from_pydata(verts,[],faces);mesh.update()
bpy.context.view_layer.objects.active=ob
ob.select_set(True)
bpy.context.view_layer.update()
mesh.polygons[2].hide=True
# Deliberately non-uniform source state; the native helper must not write it.
mesh.vertices[0].select=True
mesh.edges[5].select=True
mesh.polygons[1].select=True

def snapshot():
    return (
        tuple((v.index,tuple(v.co),v.select,v.hide) for v in mesh.vertices),
        tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in mesh.edges),
        tuple((f.index,tuple(f.vertices),f.select,f.hide) for f in mesh.polygons),
        tuple(bpy.context.scene.tool_settings.mesh_select_mode),
        ob.name,bpy.context.view_layer.objects.active.name,
        tuple((x.name,x.select_get(),x.hide_get()) for x in bpy.context.view_layer.objects),
    )
before=snapshot()
# Face-domain native selection returns exactly the central interior face and
# preserves its incoming active history in the read-only receipt.
r=native_select_interior(ob,{'kind':'INTERIOR_FACES','mode':'f','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r=={'object':'M80','kind':'INTERIOR_FACES','mode':'f','ids':[0],'history':[0],'extend':True},r
assert snapshot()==before
# Edge-domain conversion is also native: the three edges of the interior face
# are selected, while the hidden unrelated face remains excluded by the probe.
r=native_select_interior(ob,{'kind':'INTERIOR_FACES','mode':'e','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
assert r=={'object':'M80','kind':'INTERIOR_FACES','mode':'e','ids':[0,1,2],'history':[0],'extend':True},r
assert snapshot()==before
# Hidden and stale history seeds are rejected before any scratch scene is made.
mesh.polygons[0].hide=True
hidden_before=snapshot()
try:
    native_select_interior(ob,{'kind':'INTERIOR_FACES','mode':'f','ids':[0],'history':[0]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('hidden interior seed must be refused')
assert snapshot()==hidden_before
mesh.polygons[0].hide=False
stale_before=snapshot()
try:
    native_select_interior(ob,{'kind':'INTERIOR_FACES','mode':'f','ids':[0],'history':[1]},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('history outside the seed must be refused')
assert snapshot()==stale_before
print('MESH80_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-80 native Select Interior Faces preserves domain/history and refuses hidden or stale seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh80-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH80_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

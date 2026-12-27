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
from native_nonmanifold import native_select_similar_vertex_crease
bpy.ops.wm.read_factory_settings(use_empty=True)
# Three disconnected triangles make matching point-crease values observable
# without topology or normal similarity influencing the native query.
verts=[];faces=[]
for x in (0,3,6):
    base=len(verts);verts += [(x,0,0),(x+1,0,0),(x,1,0)];faces.append((base,base+1,base+2))
me=bpy.data.meshes.new('M71');me.from_pydata(verts,[],faces);me.update()
attr=me.attributes.new('crease_vert','FLOAT','POINT')
for i,value in enumerate((.25,.5,0.0,.25,.5,0.0,.75,.5,0.0)):attr.data[i].value=value
ob=bpy.data.objects.new('M71',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
# The source is object-mode and has a nontrivial selection; the disposable
# native proof must not mutate either the source selection or point weights.
me.vertices[1].select=True;me.vertices[4].select=True
before=(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple(round(a.value,6) for a in attr.data),ob.name,bpy.context.view_layer.objects.active.name)
r=native_select_similar_vertex_crease(ob,{'kind':'SIMILAR_VERT_CREASE','mode':'v','ids':[0],'history':[0],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
assert r['ids']==[0,3],r
assert r['history']==[0],r
assert r['kind']=='SIMILAR_VERT_CREASE' and r['mode']=='v' and r['extend'] is True,r
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple(round(a.value,6) for a in attr.data),ob.name,bpy.context.view_layer.objects.active.name)
# A missing seed is rejected before the disposable native copy is created,
# and the rejection must leave the same source bytes/selection untouched.
try:
    native_select_similar_vertex_crease(ob,{'kind':'SIMILAR_VERT_CREASE','mode':'v','ids':[],'history':[],'threshold':0.0,'compare':'EQUAL'},editable=lambda _:True,selectable=True,limit=1000)
except ValueError:
    pass
else:
    raise AssertionError('empty seed must be refused')
assert before==(tuple((v.co.x,v.co.y,v.co.z) for v in me.vertices),tuple((e.index,e.select,e.hide) for e in me.edges),tuple((p.index,p.select,p.hide) for p in me.polygons),tuple(round(a.value,6) for a in attr.data),ob.name,bpy.context.view_layer.objects.active.name)
print('MESH71_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-71 native Select Similar Vertex Crease preserves point weights and refuses empty seeds',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh71-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH71_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

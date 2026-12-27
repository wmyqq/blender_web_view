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
from native_nonmanifold import native_select_similar_vertex_faces

bpy.ops.wm.read_factory_settings(use_empty=True)
# A two-triangle quad (vertices 0,2 have two incident faces; 1,3 have one)
# and a three-triangle fan (vertex 4 has three; 5,6,7 have two). This gives
# native VERT_FACES EQUAL/GREATER/LESS witnesses without a substitute metric.
verts=[
    (0,0,0),(1,0,0),(1,1,0),(0,1,0),
    (3,0,0),(4,0,0),(3.5,1,0),(3.5,0.3,0),
]
faces=[(0,1,2),(0,2,3),(4,5,6),(4,6,7),(4,7,5)]
me=bpy.data.meshes.new('M76');me.from_pydata(verts,[],faces);me.update()
ob=bpy.data.objects.new('M76',me);bpy.context.scene.collection.objects.link(ob)
ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
me.vertices[0].select=True
me.edges[0].select=True;me.edges[-1].hide=True

def snapshot():
    return (tuple((tuple(v.co),v.select,v.hide) for v in me.vertices),
            tuple((e.index,e.select,e.hide) for e in me.edges),
            tuple((p.index,p.loop_total,p.select,p.hide) for p in me.polygons),
            ob.name,bpy.context.view_layer.objects.active.name,
            tuple(o.select_get() for o in bpy.context.view_layer.objects))

def query(compare):
    return native_select_similar_vertex_faces(ob,{
        'kind':'SIMILAR_VERT_FACES','mode':'v','ids':[0],'history':[0],
        'compare':compare},editable=lambda _:True,selectable=True,limit=1000)

before=snapshot()
for compare,expected in (
    ('EQUAL',[0,2,5,6,7]),
    ('GREATER',[0,4]),
    ('LESS',[0,1,3]),
):
    result=query(compare)
    assert result['ids']==expected,(compare,result)
    assert result['history']==[0] and result['extend'] is True and result['compare']==compare,result
    assert result['kind']=='SIMILAR_VERT_FACES' and result['mode']=='v',result
    assert snapshot()==before,(compare,'original mesh or active state changed')
# Hidden candidates are omitted, while the visible seed/history remain valid.
me.vertices[5].hide=True
hidden_before=snapshot()
result=query('EQUAL')
assert result['ids']==[0,2,6,7],result
assert result['history']==[0] and result['extend'] is True,result
assert snapshot()==hidden_before,'hidden-vertex query wrote original state'
# Empty seeds and invalid comparison are rejected without writes.
for data in (
    {'kind':'SIMILAR_VERT_FACES','mode':'v','ids':[],'history':[],'compare':'EQUAL'},
    {'kind':'SIMILAR_VERT_FACES','mode':'v','ids':[0],'history':[0],'compare':'INVALID'},
):
    try:
        native_select_similar_vertex_faces(ob,data,editable=lambda _:True,selectable=True,limit=1000)
    except ValueError:
        pass
    else:
        raise AssertionError('invalid vertex-face similarity request was accepted')
    assert snapshot()==hidden_before,'rejected request wrote original state'
print('MESH76_NATIVE_PASS',bpy.app.version_string)
`

test('MESH-76 native Select Similar Vertex Faces preserves state and filters hidden candidates',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh76-'))
  try{
    const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024})
    assert.match(out,/MESH76_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

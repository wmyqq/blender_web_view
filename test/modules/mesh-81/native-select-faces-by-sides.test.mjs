import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
const root=process.cwd()
const oracle=`import bpy,sys
from pathlib import Path
root=Path(sys.argv[-1]);sys.path[:0]=[str(root/'server/modules/mesh-select-nonmanifold'),str(root/'server/modules/mesh-23'),str(root/'server/modules/mesh-snap-cursor'),str(root/'server/modules/mesh-27')]
from native_nonmanifold import native_select_by_sides
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(3,0,0),(4,0,0),(4,1,0),(3,1,0),(6,0,0),(7,0,0),(6.5,1,0),(9,0,0),(10,0,0),(10.7,0.7,0),(9.5,1.1,0),(8.8,0.5,0)]
faces=[(0,1,2,3),(4,5,6,7),(8,9,10),(11,12,13,14,15)]
me=bpy.data.meshes.new('M81');me.from_pydata(verts,[],faces);me.update();ob=bpy.data.objects.new('M81',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
me.polygons[0].select=True;me.polygons[3].select=True;me.edges[0].select=True
def snap():return (tuple((v.index,tuple(v.co),v.select,v.hide) for v in me.vertices),tuple((e.index,tuple(e.vertices),e.select,e.hide) for e in me.edges),tuple((f.index,tuple(f.vertices),f.select,f.hide) for f in me.polygons),tuple(bpy.context.scene.tool_settings.mesh_select_mode),ob.name,bpy.context.view_layer.objects.active.name,tuple((x.name,x.select_get(),x.hide_get()) for x in bpy.context.view_layer.objects))
before=snap()
def run(data,expected,history):
    r=native_select_by_sides(ob,data,editable=lambda _:True,selectable=True,limit=1000);assert r['kind']=='FACES_BY_SIDES' and r['mode']=='f' and r['ids']==expected and r['history']==history,r;assert r['number']==data['number'] and r['type']==data['type'] and r['extend']==data['extend'],r;assert snap()==before
base={'kind':'FACES_BY_SIDES','mode':'f','ids':[0],'history':[0],'number':4,'type':'EQUAL','extend':False}
for kind,expected in [('EQUAL',[0,1]),('LESS',[2]),('GREATER',[3]),('NOTEQUAL',[2,3])]:
    run(dict(base,type=kind),expected,[])
run(dict(base,ids=[2],history=[2],extend=True),[0,1,2],[2])
def refuse(data):
    old=snap()
    try:native_select_by_sides(ob,data,editable=lambda _:True,selectable=True,limit=1000)
    except ValueError:pass
    else:raise AssertionError(data)
    assert snap()==old
for bad in (dict(base,number=2),dict(base,type='BAD'),dict(base,history=[1]),dict(base,extra=1)):
    refuse(bad)
me.polygons[3].hide=True
refuse(dict(base,ids=[3],history=[3]))
me.polygons[3].hide=False
assert snap()==before
print('MESH81_NATIVE_PASS',bpy.app.version_string)
`
test('MESH-81 native Select Faces by Sides comparisons and extend',{timeout:120000},async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh81-'));try{const p=path.join(dir,'oracle.py');await fs.writeFile(p,oracle);const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',p,'--',root],{cwd:root,encoding:'utf8',timeout:60000,maxBuffer:1024*1024});assert.match(out,/MESH81_NATIVE_PASS 4\.3\.2/)}finally{await fs.rm(dir,{recursive:true,force:true})}})

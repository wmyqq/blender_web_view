import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

test('MESH-54 native dissolve faces calls the real worker guard and preserves a quad patch', {timeout:120000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh54-'))
 try{
  const script=path.join(dir,'native.py');await fs.writeFile(script,String.raw`import bpy,bmesh,ast,sys
from pathlib import Path
source=Path(sys.argv[-1])/'server/worker.py';module=ast.parse(source.read_text());names={'require','pick','editable','dissolve_faces_from_request'}
LIMIT=30000;exec(compile(ast.Module(body=[n for n in module.body if isinstance(n,ast.FunctionDef) and n.name in names],type_ignores=[]),str(source),'exec'))
bpy.ops.wm.read_factory_settings(use_empty=True)
v=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(2,0,0),(2,1,0)];f=[(0,1,2,3),(1,4,5,2)]
me=bpy.data.meshes.new('M54');me.from_pydata(v,[],f);me.update();ob=bpy.data.objects.new('M54',me);bpy.context.scene.collection.objects.link(ob);ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.context.view_layer.update()
bm=bmesh.new();bm.from_mesh(me);bm.faces.ensure_lookup_table()
r=dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[0,1]});assert r['before']==(6,7,2) and r['after']==(6,6,1),r;assert len(bm.faces)==1 and len(next(iter(bm.faces)).verts)==6
bm.free();bm=bmesh.new();me2=bpy.data.meshes.new('D');me2.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(5,0,0),(6,0,0),(6,1,0),(5,1,0)],[],[(0,1,2,3),(4,5,6,7)]);me2.update();ob2=bpy.data.objects.new('D',me2);bpy.context.scene.collection.objects.link(ob2);bm.from_mesh(me2);bm.faces.ensure_lookup_table();before=(len(bm.verts),len(bm.edges),len(bm.faces))
try:dissolve_faces_from_request(ob2,bm,{'mode':'f','ids':[0,1]});raise AssertionError('disconnected accepted')
except ValueError as e:assert '连续区域' in str(e)
assert (len(bm.verts),len(bm.edges),len(bm.faces))==before
print('MESH54_NATIVE_PASS',bpy.app.version_string)
`);const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',script,'--',process.cwd()],{encoding:'utf8',timeout:60000});assert.match(out,/MESH54_NATIVE_PASS 4\.3\.2/)
 }finally{await fs.rm(dir,{recursive:true,force:true})}
})

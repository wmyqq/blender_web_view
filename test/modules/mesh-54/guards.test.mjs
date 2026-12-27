import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

// MESH-54 intentionally keeps a narrow native scope. These tests exercise the
// refusal boundary directly against the real worker guard, so future UI wiring
// cannot accidentally turn a refused edit into a partial write.
test('MESH-54 guarded refusals are zero-write', {timeout:120000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh54-guards-'))
 try{
  const script=path.join(dir,'guards.py')
  await fs.writeFile(script,String.raw`import bpy,bmesh,ast,sys
from pathlib import Path
source=Path(sys.argv[-1])/'server/worker.py';module=ast.parse(source.read_text())
names={'require','pick','editable','dissolve_faces_from_request'}
LIMIT=30000
exec(compile(ast.Module(body=[n for n in module.body if isinstance(n,ast.FunctionDef) and n.name in names],type_ignores=[]),str(source),'exec'))
bpy.ops.wm.read_factory_settings(use_empty=True)

def fixture(name):
    me=bpy.data.meshes.new(name); me.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0),(2,0,0),(2,1,0)],[],[(0,1,2,3),(1,4,5,2)]); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.context.view_layer.update()
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); return ob,bm

def unchanged(ob,bm,fn,label):
    before=(len(bm.verts),len(bm.edges),len(bm.faces));
    try: fn(); raise AssertionError(label+' accepted')
    except ValueError: pass
    after=(len(bm.verts),len(bm.edges),len(bm.faces)); assert after==before,(label,before,after)

ob,bm=fixture('wrong-mode'); unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'e','ids':[0,1]}),'wrong mode'); bm.free()
ob,bm=fixture('bad-id'); unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[99]}),'out-of-range id'); bm.free()
ob,bm=fixture('uv'); bm.loops.layers.uv.new('UVMap'); unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[0,1]}),'UV layer'); bm.free()
ob,bm=fixture('material'); bm.faces[1].material_index=1; unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[0,1]}),'material mismatch'); bm.free()
ob,bm=fixture('seam'); internal=[e for e in bm.edges if len(e.link_faces)==2][0]; internal.seam=True; unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[0,1]}),'seam internal edge'); bm.free()
ob,bm=fixture('hidden'); internal=[e for e in bm.edges if len(e.link_faces)==2][0]; internal.hide=True; unchanged(ob,bm,lambda:dissolve_faces_from_request(ob,bm,{'mode':'f','ids':[0,1]}),'hidden internal edge'); bm.free()
print('MESH54_GUARDS_PASS',bpy.app.version_string)
`)
  const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',script,'--',process.cwd()],{encoding:'utf8',timeout:60000})
  assert.match(out,/MESH54_GUARDS_PASS 4\.3\.2/)
 }finally{await fs.rm(dir,{recursive:true,force:true})}
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

test('MESH-53 native independent multi-edge dissolve preserves each quad pair', {timeout:120000}, async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mesh53-'))
  try{
    const script=path.join(dir,'native.py')
    await fs.writeFile(script, String.raw`import bpy,bmesh,ast,sys
from pathlib import Path
# Execute the real worker functions without starting its stdin RPC loop.
source=Path(sys.argv[-1])/'server/worker.py'
module=ast.parse(source.read_text())
names={'require','pick','editable','dissolve_planar_edge','dissolve_from_request'}
functions=[n for n in module.body if isinstance(n,ast.FunctionDef) and n.name in names]
assert len(functions)==len(names)
LIMIT=30000
exec(compile(ast.Module(body=functions,type_ignores=[]),str(source),'exec'))
bpy.ops.wm.read_factory_settings(use_empty=True)
# Two independent planar quad pairs. Each pair has one shared interior edge.
verts=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(2,0,0),(2,1,0),
       (5,0,0),(6,0,0),(6,1,0),(5,1,0),(7,0,0),(7,1,0)]
faces=[(0,1,2,3),(1,4,5,2),(6,7,8,9),(7,10,11,8)]
me=bpy.data.meshes.new('MESH53'); me.from_pydata(verts,[],faces); me.update()
ob=bpy.data.objects.new('MESH53',me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.update()
bm=bmesh.new(); bm.from_mesh(me); bm.edges.ensure_lookup_table()
edges=[e for e in bm.edges if len(e.link_faces)==2]
assert len(edges)==2
assert not (set(edges[0].verts)&set(edges[1].verts))
assert not (set(edges[0].link_faces)&set(edges[1].link_faces))
before=(len(bm.verts),len(bm.edges),len(bm.faces))
ids=[edge.index for edge in edges]
result=dissolve_from_request(ob,bm,{'mode':'e','ids':ids})
assert len(result['removed'])==2 and len(result['boundary'])==12
assert result['before']==(12,14,4) and result['after']==(12,12,2)
after=(len(bm.verts),len(bm.edges),len(bm.faces))
assert before==(12,14,4), before
assert after==(12,12,2), after
for face in bm.faces:
    assert len(face.verts)==6, [len(f.verts) for f in bm.faces]
# Shared face/vertex footprints are rejected before mutating the scratch BMesh.
bm.free(); bm=bmesh.new(); bm.from_mesh(me); bm.edges.ensure_lookup_table()
inner=[e for e in bm.edges if len(e.link_faces)==2][0]
outer=next(e for e in bm.edges if e!=inner and set(e.verts)&set(inner.verts))
original=(len(bm.verts),len(bm.edges),len(bm.faces))
try:
    dissolve_from_request(ob,bm,{'mode':'e','ids':[inner.index,outer.index]})
    raise AssertionError('shared edge pair was accepted')
except ValueError as e:
    assert '彼此独立' in str(e),str(e)
assert (len(bm.verts),len(bm.edges),len(bm.faces))==original
print('MESH53_NATIVE_PASS',bpy.app.version_string)
`)
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',script,'--',process.cwd()],{encoding:'utf8',timeout:60000})
    assert.match(out,/MESH53_NATIVE_PASS 4\.3\.2/)
  }finally{await fs.rm(dir,{recursive:true,force:true})}
})

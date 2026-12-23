"""Real Blender 4.3.2 bpy edit vs BMesh vertex bevel independent oracle."""
import bpy,bmesh,json,math
from mathutils import Vector
CO=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
F=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
def make(label,co=CO,faces=F,custom=False):
  m=bpy.data.meshes.new(label);m.from_pydata(co,[],faces);m.update()
  o=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(o)
  for i in range(len(faces)):m.materials.append(bpy.data.materials.new('Material %d'%i))
  for p in m.polygons:p.material_index=p.index;p.use_smooth=p.index%2==0
  for j in range(2):
    uv=m.uv_layers.new(name='UV %d'%j)
    for p in m.polygons:
      for i in p.loop_indices:
        v=m.vertices[m.loops[i].vertex_index].co
        uv.uv[i].vector=(v.x/5+p.index*.21+j*.07, v.y/5+v.z*.13+p.index*.17)
        uv.pin[i].value=i%3==0
        uv.vertex_selection[i].value=i%2==0
        uv.edge_selection[i].value=i%5==0
  m.uv_layers.active_index=1;m.uv_layers[0].active_render=True;m.uv_layers[0].active_clone=True
  focus=m.attributes.new(name='Edge focus',type='BOOLEAN',domain='EDGE')
  for i,v in enumerate(focus.data):v.value=i%4==0
  a=m.attributes.new(name='Point scalar',type='FLOAT',domain='POINT')
  for i,v in enumerate(a.data):v.value=i*.125
  b=m.color_attributes.new(name='Point color',type='FLOAT_COLOR',domain='POINT')
  for i,v in enumerate(b.data):v.color=(i*.07,.2,.3,.9)
  c=m.color_attributes.new(name='Corner color',type='BYTE_COLOR',domain='CORNER')
  for i,v in enumerate(c.data):v.color_srgb=((i%7)/6,.4,.6,.8)
  m.color_attributes.active_color=b;m.color_attributes.render_color_index=m.color_attributes.find(c.name);m.color_attributes.default_color_name=c.name
  m.attributes.active=focus
  for e in m.edges:e.use_seam=e.index%4==0;e.use_edge_sharp=e.index%5==0
  if custom:
    m.normals_split_custom_set([(.1,.2,.974679434) for _ in m.loops])
  m.update()
  return o
from pathlib import Path
import sys
def plain(name,co=CO,faces=F,data=None):
    if data is None:
        data=bpy.data.meshes.new(name);data.from_pydata(co,[],faces);data.update()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return o
def rich(name):
    o=make(name);m=o.data
    for n in ('crease_edge','bevel_weight_edge'):
        at=m.attributes.new(name=n,type='FLOAT',domain='EDGE')
        for i,x in enumerate(at.data):x.value=(i+1)/16
    m.attributes.active=m.attributes['Edge focus']
    return o
def data(o):
    m=o.data
    return dict(co=[list(v.co) for v in m.vertices],
        edges=[[list(e.vertices),e.use_seam,e.use_edge_sharp] for e in m.edges],
        faces=[[list(p.vertices),p.material_index,p.use_smooth] for p in m.polygons],
        loops=[[l.vertex_index,l.edge_index] for l in m.loops],
        uv=[[u.name,u.active_render,u.active_clone,[[list(a.vector),p.value,s.value,e.value] for a,p,s,e in zip(u.uv,u.pin,u.vertex_selection,u.edge_selection)]] for u in m.uv_layers],
        uv_active=m.uv_layers.active_index,
        colors=[[c.name,c.domain,c.data_type,[list(v.color if c.data_type=='FLOAT_COLOR' else v.color_srgb)for v in c.data]]for c in m.color_attributes],
        colorroles=[m.color_attributes.active_color.name if m.color_attributes.active_color else None,m.color_attributes.render_color_index,m.color_attributes.default_color_name],
        attrs={n:[v.value for v in m.attributes[n].data] for n in ('Edge focus','Point scalar','crease_edge','bevel_weight_edge') if m.attributes.get(n)},
        focus=m.attributes.active.name if m.attributes.active else None,
        materials=[[a.name,a.users] for a in m.materials if a],
        selected=[[v.index for v in d if v.select]for d in (m.vertices,m.edges,m.polygons)])
def native(o,seg):
    for other in bpy.context.selected_objects:other.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
    bpy.ops.object.mode_set(mode='EDIT');bm=bmesh.from_edit_mesh(o.data)
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.ensure_lookup_table()
        for e in seq:e.select=False
    bm.verts[0].select_set(True);bm.select_history.clear();bm.select_history.add(bm.verts[0]);bm.select_flush_mode()
    bmesh.update_edit_mesh(o.data)
    assert bpy.ops.mesh.bevel('EXEC_DEFAULT',offset=.25,offset_type='OFFSET',segments=seg,affect='VERTICES',profile=.5,
        material=-1,clamp_overlap=False,loop_slide=True)=={'FINISHED'}
    assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'}
    if o.data.attributes.get('Edge focus'):o.data.attributes.active=o.data.attributes['Edge focus']
p=sys.argv.index('--');action,arg,*rest=sys.argv[p+1:]
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a=rich('Authored one');b=rich('Authored two');plain('Plain cube');control=plain('Independent control')
    plain('Open surface',co=CO[:4],faces=[(0,1,2,3)])
    plain('Nonmanifold',co=CO+[(0,-2,-1)],faces=F+[(0,1,8)])
    plain('Concave',co=[(x,y,z)for z in (0,1)for x,y in ((0,0),(2,0),(2,2),(1,1),(0,2))],faces=[(4,3,2,1,0),(5,6,7,8,9)]+[(i,(i+1)%5,(i+1)%5+5,i+5)for i in range(5)])
    make('Custom normals',custom=True)
    h=plain('Hidden face');h.data.polygons[2].hide=True
    sh=plain('Shared source');plain('Shared unselected',data=sh.data)
    e=plain('Explicit false layer');e.data.attributes.new('.hide_poly','BOOLEAN','FACE')
    m=plain('Modifier');m.modifiers.new('Disabled','BEVEL').show_viewport=False
    raw=plain('Invalid raw');at=raw.data.attributes.new('material_index','INT','FACE');at.data[0].value=65536
    shape=plain('Shape keys');shape.shape_key_add(name='Basis')
    # Real library Mesh override nominal editable local-looking.
    lib=Path(arg).parent/'external.blend'
    mesh=bpy.data.meshes.new('External cube');mesh.from_pydata(CO,[],F)
    bpy.data.libraries.write(str(lib),{mesh});bpy.data.meshes.remove(mesh)
    with bpy.data.libraries.load(str(lib),link=True,relative=False) as (_src,to):to.meshes=['External cube']
    linked=to.meshes[0];over=linked.override_create(remap_local_usages=False)
    override=plain('Local mesh override',data=over);assert over.library is None and over.override_library and over.users==1
    plain('Linked mesh',data=linked)
    for o in bpy.context.selected_objects:o.select_set(False)
    control.select_set(True);b.select_set(True);bpy.context.view_layer.objects.active=control
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=arg,compress=True)
elif action=='oracle':
    out={}
    for name,seg in [('Authored one',1),('Authored two',2),('Plain cube',1)]:
        o=bpy.data.objects[name];native(o,seg);out[name]=data(o)
    out['Independent control']=data(bpy.data.objects['Independent control'])
    Path(arg).write_text(json.dumps(out))
elif action=='check':
    oracle=json.loads(Path(arg).read_text())
    for name in rest+['Independent control']:
        assert data(bpy.data.objects[name])==oracle[name],name
    assert bpy.context.view_layer.objects.active.name=='Independent control'
    assert {o.name for o in bpy.context.selected_objects}=={'Independent control','Authored two'}
    print('MESH26_NATIVE_ORACLE_ARCHIVE_PASS')

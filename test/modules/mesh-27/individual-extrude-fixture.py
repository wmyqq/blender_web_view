import bpy,bmesh,math,json,os
from mathutils import Vector
CUBE=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
CUBE_F=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
def new(label,coords,faces,custom=False):
    m=bpy.data.meshes.new(label);m.from_pydata(coords,[],faces);m.update()
    ob=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(ob)
    for j in range(len(faces)):m.materials.append(bpy.data.materials.new('Slot %d'%j))
    for p in m.polygons:p.material_index=p.index;p.use_smooth=p.index%2==0
    for k in range(2):
        uv=m.uv_layers.new(name='UV %d'%k)
        for p in m.polygons:
            for i in p.loop_indices:
                v=m.vertices[m.loops[i].vertex_index].co
                uv.uv[i].vector=(v.x*.17+p.index*.23+k*.1,v.y*.13+v.z*.14+p.index*.19)
                uv.pin[i].value=i%3==0;uv.vertex_selection[i].value=i%2==0;uv.edge_selection[i].value=i%5==0
    m.uv_layers.active_index=1;m.uv_layers[0].active_render=True;m.uv_layers[0].active_clone=True
    attr=m.attributes.new('Edge bool','BOOLEAN','EDGE')
    for i,v in enumerate(attr.data):v.value=i%4==0
    attr=m.attributes.new('Point value','FLOAT','POINT')
    for i,v in enumerate(attr.data):v.value=i*.125
    a=m.color_attributes.new('Point color','FLOAT_COLOR','POINT')
    for i,v in enumerate(a.data):v.color=(i*.02,.4,.8,.9)
    b=m.color_attributes.new('Corner color','BYTE_COLOR','CORNER')
    for i,v in enumerate(b.data):v.color_srgb=((i%7)/6,.3,.7,.8)
    m.color_attributes.active_color=a;m.color_attributes.render_color_index=m.color_attributes.find(b.name);m.color_attributes.default_color_name=b.name
    m.attributes.active=m.attributes['Edge bool']
    for e in m.edges:e.use_seam=e.index%4==0;e.use_edge_sharp=e.index%5==0
    if custom:m.normals_split_custom_set([(.1,.2,.974679434)for _ in m.loops])
    return ob
def cycle(items):
    x=tuple(items);return min(x[k:]+x[:k]for k in range(len(x)))
def vv(v):return tuple(round(x,7)for x in v)
def capture(ob):
    m=ob.data
    # Retain duplicate coordinates as multiset; no dict dedup in geometry oracle.
    v=sorted((vv(x.co),m.attributes['Point value'].data[x.index].value,vv(m.color_attributes['Point color'].data[x.index].color))for x in m.vertices)
    e=sorted((tuple(sorted(vv(m.vertices[i].co)for i in x.vertices)),x.use_seam,x.use_edge_sharp,m.attributes['Edge bool'].data[x.index].value)for x in m.edges)
    f=sorted((cycle([(vv(m.vertices[m.loops[i].vertex_index].co),tuple((vv(u.uv[i].vector),u.pin[i].value,u.vertex_selection[i].value,u.edge_selection[i].value)for u in m.uv_layers),vv(m.color_attributes['Corner color'].data[i].color_srgb))for i in x.loop_indices]),x.material_index,x.use_smooth)for x in m.polygons)
    c=m.color_attributes
    roles=(m.attributes.active.name if m.attributes.active else None,c.active_color.name if c.active_color else None,c.render_color_index,c.default_color_name,m.uv_layers.active_index,tuple((u.name,u.active_render,u.active_clone)for u in m.uv_layers))
    return v,e,f,roles
def macro(ob,ids,value,even=False):
    for o in bpy.context.selected_objects:o.select_set(False)
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    m=ob.data;bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(m);bm.faces.ensure_lookup_table()
    for seq in bm.verts,bm.edges,bm.faces:
        for el in seq:el.select=False
    for i in ids:bm.faces[i].select_set(True)
    bm.select_history.clear();bm.select_history.add(bm.faces[ids[-1]]);bm.select_flush_mode();bmesh.update_edit_mesh(m)
    print('MACRO_BEGIN',bpy.app.version_string,ids,value,bpy.ops.mesh.extrude_faces_move.poll(),flush=True)
    result=bpy.ops.mesh.extrude_faces_move('EXEC_DEFAULT',MESH_OT_extrude_faces_indiv={'mirror':False},TRANSFORM_OT_shrink_fatten={
      'value':value,'use_even_offset':even,'mirror':False,'use_proportional_edit':False,'snap':False})
    bm=bmesh.from_edit_mesh(m);bm.normal_update()
    counts=[len(bm.verts),len(bm.edges),len(bm.faces)];vol=bm.calc_volume(signed=True)
    manifold=all(e.is_manifold and e.is_contiguous for e in bm.edges)
    bpy.ops.object.mode_set(mode='OBJECT')
    return sorted(result),counts,vol,manifold
from pathlib import Path
import sys
CO=[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0),(4,-1,0),(4,1,0),(4,1,2),(4,-1,2),(8,-1,0),(9,-1,0),(9,1,0),(8,1,0)]
F=[(0,1,2,3),(4,5,6,7),(8,9,10,11)]
def plain(name,co=CO,faces=F,data=None,edges=()):
    if data is None:data=bpy.data.meshes.new(name);data.from_pydata(co,edges,faces);data.update()
    o=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(o);return o
def rich(name):
    o=new(name,CO,F)
    for n in ('crease_edge','bevel_weight_edge'):
        at=o.data.attributes.new(n,'FLOAT','EDGE')
        for i,row in enumerate(at.data):row.value=(i+1)/64
    o.data.attributes.active=o.data.attributes['Edge bool'];return o
def data(o):
    m=o.data
    return dict(co=[list(v.co)for v in m.vertices],
        edges=[[list(e.vertices),e.use_seam,e.use_edge_sharp]for e in m.edges],
        faces=[[list(p.vertices),p.material_index,p.use_smooth]for p in m.polygons],
        loops=[[l.vertex_index,l.edge_index]for l in m.loops],
        uv=[[u.name,u.active_render,u.active_clone,[[list(v.vector),p.value,s.value,e.value]for v,p,s,e in zip(u.uv,u.pin,u.vertex_selection,u.edge_selection)]]for u in m.uv_layers],
        uvactive=m.uv_layers.active_index,
        colors=[[a.name,a.domain,a.data_type,[list(v.color if a.data_type=='FLOAT_COLOR'else v.color_srgb)for v in a.data]]for a in m.color_attributes],
        roles=[m.attributes.active.name if m.attributes.active else None,m.color_attributes.active_color.name if m.color_attributes.active_color else None,m.color_attributes.render_color_index,m.color_attributes.default_color_name],
        attrs={n:[r.value for r in m.attributes[n].data]for n in ('Edge bool','Point value','crease_edge','bevel_weight_edge')if m.attributes.get(n)},
        mats=[[a.name,a.users]for a in m.materials if a],
        schema=[[a.name,a.domain,a.data_type,len(a.data)]for a in m.attributes],
        selected=[[x.index for x in d if x.select]for d in (m.vertices,m.edges,m.polygons)])
p=sys.argv.index('--');action,arg,*rest=sys.argv[p+1:]
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rich('Authored positive');neg=rich('Authored negative');control=plain('Independent control')
    # 16 separate quads, simple source with no authored roles; selected max.
    z=[(x+4*i,y,0)for i in range(16)for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
    plain('Sixteen plain',z,[(4*i,4*i+1,4*i+2,4*i+3)for i in range(16)])
    plain('Closed cube',CUBE,CUBE_F)
    adj=CO[:4]+[(3,-1,0),(3,1,0)]+[tuple(v)for v in CO[8:]]
    plain('Adjacent',adj,[(0,1,2,3),(1,4,5,2),(6,7,8,9)])
    # two original isolated quads whose positive swept prisms geometrically intersect.
    cross=CO[:4]+[(1.3,-.5,.2),(1.3,-.5,.8),(1.3,.5,.8),(1.3,.5,.2)]
    plain('Crossing swept faces',cross,[(0,1,2,3),(4,5,6,7)])
    plain('Crossing loose edge',CO+[(0,-2,.2),(0,2,.2)],F,edges=[(12,13)])
    plain('Crossing loose point',CO+[(0,0,.2)],F)
    plain('Crossing unrelated face',CO+[(0,-2,.1),(0,2,.1),(0,0,.8)],F+[(12,13,14)])
    new('Custom normals',CO,F,custom=True)
    h=plain('Hidden');h.data.polygons[2].hide=True
    sh=plain('Shared target');plain('Shared sibling',data=sh.data)
    raw=plain('Invalid raw');raw.data.attributes.new('material_index','INT','FACE').data[0].value=65536
    sk=plain('Shape keys');sk.shape_key_add(name='Basis')
    mo=plain('Modifier');mo.modifiers.new('Disabled','BEVEL').show_viewport=False
    e=plain('Explicit false hide');e.data.attributes.new('.hide_poly','BOOLEAN','FACE')
    # local-looking real library mesh override and linked mesh
    lib=Path(arg).parent/'external.blend';m=bpy.data.meshes.new('External quads');m.from_pydata(CO,[],F)
    bpy.data.libraries.write(str(lib),{m});bpy.data.meshes.remove(m)
    with bpy.data.libraries.load(str(lib),link=True,relative=False)as(_src,to):to.meshes=['External quads']
    linked=to.meshes[0];over=linked.override_create(remap_local_usages=False)
    o=plain('Local mesh override',data=over);assert over.library is None and over.override_library and over.users==1
    plain('Linked mesh',data=linked)
    for ob in bpy.context.selected_objects:ob.select_set(False)
    control.select_set(True);neg.select_set(True);bpy.context.view_layer.objects.active=control
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=arg,compress=True)
elif action=='oracle':
    out={}
    for name,ids,dist in [('Authored positive',[0,1],.4),('Authored negative',[0,1],-.4),('Sixteen plain',list(range(16)),.4)]:
        o=bpy.data.objects[name];assert macro(o,ids,dist)[0]==['FINISHED']
        if o.data.attributes.get('Edge bool'):o.data.attributes.active=o.data.attributes['Edge bool']
        out[name]=data(o)
    out['Independent control']=data(bpy.data.objects['Independent control'])
    Path(arg).write_text(json.dumps(out))
elif action=='check':
    expected=json.loads(Path(arg).read_text())
    for name in rest+['Independent control']:
        assert data(bpy.data.objects[name])==expected[name],name
    assert bpy.context.view_layer.objects.active.name=='Independent control'
    assert {o.name for o in bpy.context.selected_objects}=={'Independent control','Authored negative'}
    print('MESH27_NATIVE_ORACLE_ARCHIVE_PASS')

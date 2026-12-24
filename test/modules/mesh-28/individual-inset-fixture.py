import bpy,bmesh,json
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
from pathlib import Path
import sys
CO=[(-1,-1,0),(1,-1,0),(.7,1,0),(-1,1,0),(4,-1,0),(4,1,0),(4,1,2),(4,-1,2),(8,-1,0),(9,-1,0),(9,1,0),(8,1,0)]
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

def op(ob, ids, thick, even, interp):
    context=bpy.context
    for item in context.selected_objects:
        item.select_set(False)
    ob.select_set(True)
    context.view_layer.objects.active=ob
    context.scene.tool_settings.mesh_select_mode=(False,False,True)
    bpy.ops.object.mode_set(mode='EDIT')
    bm=bmesh.from_edit_mesh(ob.data)
    for seq in (bm.verts,bm.edges,bm.faces):
        for e in seq:e.select_set(False)
    bm.faces.ensure_lookup_table()
    for i in ids:bm.faces[i].select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(ob.data)
    result=bpy.ops.mesh.inset(use_individual=True,thickness=thick,depth=0.0,
                              use_even_offset=even,use_interpolate=interp)
    bpy.ops.object.mode_set(mode='OBJECT')
    assert result=={'FINISHED'}
    if ob.data.attributes.get('Edge bool'):ob.data.attributes.active=ob.data.attributes['Edge bool']


p=sys.argv.index('--');action,arg,*rest=sys.argv[p+1:]
if action=='create':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rich('Authored even');rich('Authored bisector');plain('Independent control')
    z=[(x+4*i,y,0)for i in range(16)for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))]
    plain('Sixteen plain',z,[(4*i,4*i+1,4*i+2,4*i+3)for i in range(16)])
    plain('Closed cube',CUBE,CUBE_F)
    ad=CO[:4]+[(3,-1,0),(3,1,0)]+CO[8:]
    plain('Adjacent',ad,[(0,1,2,3),(1,4,5,2),(6,7,8,9)])
    strip=[(x,y,0) for x in (-3,-1,1,3) for y in (-1,1)]
    strip_f=[(0,2,3,1),(2,4,5,3),(4,6,7,5)]
    new('Adjacent strip even',strip,strip_f)
    new('Adjacent strip bisector',strip,strip_f)
    new('Adjacent pair',strip[:6],strip_f[:2])
    plain('Adjacent loose',strip+[(0,0,0)],strip_f)
    flat=list(strip);flat[-1]=(3,1,.3)
    plain('Adjacent folded',flat,strip_f)
    plain('Adjacent reversed',strip,[strip_f[0],tuple(reversed(strip_f[1])),strip_f[2]])
    # Enough isolated valid alternatives to make the refused ask selection-level.
    warped=list(CO);warped[2]=(.7,1,.2)
    plain('Warped',warped)
    concave=list(CO);concave[2]=(-.5,-.6,0)
    plain('Concave',concave)
    crossing=CO[:4]+[(0,-.5,-1),(0,-.5,1),(0,.5,1),(0,.5,-1)]
    plain('Crossing faces',crossing,F[:2])
    plain('Crossing loose edge',CO+[(0,-2,0),(0,2,0)],F,edges=[(12,13)])
    plain('Crossing loose point',CO+[(0,0,0)],F)
    plain('Crossing unrelated face',CO+[(0,-2,-1),(0,2,-1),(0,0,1)],F+[(12,13,14)])
    # All sides have similar lengths, so the quarter-edge cap alone does not
    # protect this nearly-flat rhombus against oversized even offset.
    narrow=[(-2,0,0),(0,-.05,0),(2,0,0),(0,.05,0)]+CO[4:]
    plain('Overshoot',narrow)
    new('Custom normals',CO,F,custom=True)
    h=plain('Hidden');h.data.polygons[2].hide=True
    sh=plain('Shared target');plain('Shared sibling',data=sh.data)
    raw=plain('Invalid raw');raw.data.attributes.new('material_index','INT','FACE').data[0].value=65536
    sk=plain('Shape keys');sk.shape_key_add(name='Basis')
    mo=plain('Modifier');mo.modifiers.new('Disabled','BEVEL').show_viewport=False
    ex=plain('Explicit false hide');ex.data.attributes.new('.hide_poly','BOOLEAN','FACE')
    lib=Path(arg).parent/'external.blend';m=bpy.data.meshes.new('External quads');m.from_pydata(CO,[],F)
    bpy.data.libraries.write(str(lib),{m});bpy.data.meshes.remove(m)
    with bpy.data.libraries.load(str(lib),link=True,relative=False)as(_src,to):
        to.meshes=['External quads']
    linked=to.meshes[0];over=linked.override_create(remap_local_usages=False)
    plain('Local mesh override',data=over);plain('Linked mesh',data=linked)
    for ob in bpy.context.selected_objects:ob.select_set(False)
    bpy.data.objects['Independent control'].select_set(True)
    bpy.data.objects['Authored bisector'].select_set(True)
    bpy.context.view_layer.objects.active=bpy.data.objects['Independent control']
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=arg,compress=True)
elif action=='oracle':
    out={}
    for name,ids,t,eq,uv in [('Authored even',[0,1],.25,True,True),
                            ('Authored bisector',[0,1],.25,False,False),
                            ('Sixteen plain',list(range(16)),.2,True,True),
                            ('Adjacent strip even',[0,1],.25,True,True),
                            ('Adjacent strip bisector',[1,2],.25,False,False),
                            ('Adjacent pair',[0,1],.25,True,False)]:
        o=bpy.data.objects[name];op(o,ids,t,eq,uv)
        out[name]=data(o)
    out['Independent control']=data(bpy.data.objects['Independent control'])
    Path(arg).write_text(json.dumps(out))
elif action=='check':
    expected=json.loads(Path(arg).read_text())
    for name in rest+['Independent control']:
        actual=data(bpy.data.objects[name])
        for key in actual:
            assert actual[key]==expected[name][key],(name,key,actual[key],expected[name][key])
    assert bpy.context.view_layer.objects.active.name=='Independent control'
    assert {o.name for o in bpy.context.selected_objects}=={'Independent control','Authored bisector'}
    print('MESH28_NATIVE_ORACLE_ARCHIVE_PASS')

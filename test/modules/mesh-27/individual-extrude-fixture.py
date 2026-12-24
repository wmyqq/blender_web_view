import bpy,bmesh,math,json,os
from mathutils import Vector
CUBE=[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]
CUBE_F=[(3,2,1,0),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]
IS53=bpy.app.version==(5,3,1)
SHARED_UV={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
def create_shared(mesh, selected_faces):
    selected_loops={i for face in mesh.polygons if face.index in selected_faces for i in face.loop_indices}
    for key,domain in SHARED_UV.items():
        a=mesh.attributes.new(key,'BOOLEAN',domain)
        assert a.name==key and a.domain==domain and a.data_type=='BOOLEAN'
        chosen=selected_faces if domain=='FACE' else selected_loops
        for i,item in enumerate(a.data):item.value=i in chosen
def read_flag(mesh,name,i):
    a=mesh.attributes.get(name)
    if a is None:return False
    assert a.domain=='CORNER' and a.data_type=='BOOLEAN'
    return a.data[i].value
def uv_value(mesh,u,i):
    if IS53:
        return (u.uv[i].vector,read_flag(mesh,'.pn.'+u.name,i),
                read_flag(mesh,'.uv_select_vert',i),read_flag(mesh,'.uv_select_edge',i))
    return u.uv[i].vector,u.pin[i].value,u.vertex_selection[i].value,u.edge_selection[i].value
def new(label,coords,faces,custom=False):
    m=bpy.data.meshes.new(label);m.from_pydata(coords,[],faces);m.update()
    ob=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(ob)
    for j in range(len(faces)):m.materials.append(bpy.data.materials.new('Slot %d'%j))
    for p in m.polygons:p.material_index=p.index;p.use_smooth=p.index%2==0
    for k in range(2):
        label='UV %d'%k
        uv=m.uv_layers.new(name=label)
        if IS53:
            pin=m.attributes.new('.pn.'+label,'BOOLEAN','CORNER')
            assert pin.name=='.pn.'+label and pin.data_type=='BOOLEAN'
        for p in m.polygons:
            for i in p.loop_indices:
                v=m.vertices[m.loops[i].vertex_index].co
                coord=(v.x*.17+p.index*.23+k*.1,v.y*.13+v.z*.14+p.index*.19)
                if IS53:
                    m.attributes[label].data[i].vector=coord
                    m.attributes['.pn.'+label].data[i].value=i%3==0
                else:
                    uv.uv[i].vector=coord
                    uv.pin[i].value=i%3==0;uv.vertex_selection[i].value=i%2==0;uv.edge_selection[i].value=i%5==0
    if IS53:
        # Shared, coherent UV FACE selection on the untouched third quad.
        # Native 5.3 clears flags on extruded source faces, separately refused.
        create_shared(m,{2})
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
    f=sorted((cycle([(vv(m.vertices[m.loops[i].vertex_index].co),tuple((vv(uv_value(m,u,i)[0]),*uv_value(m,u,i)[1:])for u in m.uv_layers),vv(m.color_attributes['Corner color'].data[i].color_srgb))for i in x.loop_indices]),x.material_index,x.use_smooth)for x in m.polygons)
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
        uv=[[u.name,u.active_render,u.active_clone,[[list(uv_value(m,u,i)[0]),*uv_value(m,u,i)[1:]]for i in range(len(m.loops))]]for u in m.uv_layers],
        **({'sharedUvSelection':{name:[r.value for r in m.attributes[name].data] if m.attributes.get(name) else None for name in SHARED_UV}} if IS53 else {}),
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
    if IS53:
        for label in ('Simple UV absent shared','Shared UV selected source'):
            o=plain(label)
            o.data.uv_layers.new(name='UV')
            for loop in o.data.loops:
                v=o.data.vertices[loop.vertex_index].co
                o.data.attributes['UV'].data[loop.index].vector=(v.x/6,v.y/2+v.z/3)
            if label=='Shared UV selected source':create_shared(o.data,{0,1,2})
        assert all(k not in bpy.data.objects['Simple UV absent shared'].data.attributes for k in SHARED_UV)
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
    if IS53:
        # Blender 5.3 refuses standalone Mesh.override_create; create
        # an actual local Object override instead, backed by local Mesh.
        src=bpy.data.objects.new('External object',m)
        bpy.data.libraries.write(str(lib),{m,src})
        bpy.data.objects.remove(src)
        bpy.data.meshes.remove(m)
        with bpy.data.libraries.load(str(lib),link=True,relative=False)as(_src,to):
            to.meshes=['External quads'];to.objects=['External object']
        linked=to.meshes[0];reference=to.objects[0]
        bpy.context.collection.objects.link(reference)
        over=reference.override_create(remap_local_usages=False)
        assert over and over.library is None and over.override_library
        over.name='Local object override'
        over.data=linked.copy()
        bpy.context.collection.objects.link(over)
        assert over.data.library is None and over.data.override_library is None and over.data.users==1
    else:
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
    cases=[('Authored positive',[0,1],.4),('Authored negative',[0,1],-.4),('Sixteen plain',list(range(16)),.4)]
    if IS53:
        override=bpy.data.objects['Local object override']
        assert override.library is None and override.override_library
        cases.append(('Simple UV absent shared',[0,1],.4))
        selected=bpy.data.objects['Shared UV selected source']
        assert macro(selected,[0,1],.4)[0]==['FINISHED']
        assert sum(r.value for r in selected.data.attributes['.uv_select_face'].data)==1
    for name,ids,dist in cases:
        o=bpy.data.objects[name];assert macro(o,ids,dist)[0]==['FINISHED']
        if o.data.attributes.get('Edge bool'):o.data.attributes.active=o.data.attributes['Edge bool']
        out[name]=data(o)
    out['Independent control']=data(bpy.data.objects['Independent control'])
    if IS53:
        out['version']=list(bpy.app.version)
        absent=out['Simple UV absent shared']['sharedUvSelection']
        assert all(rows and not any(rows) for rows in absent.values())
    Path(arg).write_text(json.dumps(out))
elif action=='guard53':
    # Deliberate postcondition fault injection on real Mesh attributes.
    # No topology changes or saves; genuine native operation is covered above.
    assert IS53
    sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/mesh-27'))
    from individual_extrude import _check_attrs,capture_attrs,domain_sizes
    def guard_case(label,uv,old_selected,after,expected_error):
        ob=plain(label);m=ob.data
        if uv:m.uv_layers.new(name='UV')
        if old_selected is not None:create_shared(m,old_selected)
        old=capture_attrs(m)
        mappings={domain:{i:i for i in range(size)}for domain,size in domain_sizes(m).items()}
        after(m)
        try:
            _check_attrs(m,old,mappings,{d:[]for d in mappings})
        except ValueError as e:
            assert expected_error and expected_error in str(e),(label,str(e))
        else:assert expected_error is None,label
    guard_case('Empty newly synthesized',True,None,lambda m:create_shared(m,set()),None)
    for key in SHARED_UV:
        def set_unexpected(m,key=key):
            create_shared(m,set())
            m.attributes[key].data[0].value=True
        guard_case('Nonempty new '+key,True,None,set_unexpected,'新增了非预期共享 UV')
    guard_case('Incomplete group',True,None,lambda m:m.attributes.new('.uv_select_vert','BOOLEAN','CORNER'),'新增了非预期共享 UV')
    guard_case('Wrong domain',True,None,lambda m:m.attributes.new('.uv_select_vert','BOOLEAN','POINT'),'共享 UV 选择属性异常')
    guard_case('Wrong type',True,None,lambda m:m.attributes.new('.uv_select_edge','FLOAT','CORNER'),'共享 UV 选择属性异常')
    guard_case('No UV',False,None,lambda m:create_shared(m,set()),'新增了非预期共享 UV')
    guard_case('Unexpected attribute',True,None,lambda m:m.attributes.new('Unexpected','BOOLEAN','CORNER'),'新增了意外网格属性')
    guard_case('Preexisting source preserved',True,{2},lambda m:None,None)
    def erase_old(m):m.attributes['.uv_select_face'].data[2].value=False
    guard_case('Changed preexisting selection',True,{2},erase_old,'改变了原始保留属性')
    print('MESH27_SHARED_GUARD53_PASS 11 cases')
elif action=='check':
    expected=json.loads(Path(arg).read_text())
    for name in rest+['Independent control']:
        assert data(bpy.data.objects[name])==expected[name],name
    assert bpy.context.view_layer.objects.active.name=='Independent control'
    assert {o.name for o in bpy.context.selected_objects}=={'Independent control','Authored negative'}
    print('MESH27_NATIVE_ORACLE_ARCHIVE_PASS')

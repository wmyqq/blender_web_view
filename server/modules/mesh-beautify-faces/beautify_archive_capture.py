"""Native raw capture for isolated archive child. No operators or geometry writes.

Generalizes minimal v6 diagnostic ABI to actual named target plus bounded
ordinary peer objects. Additional project guard binds observable scalar/RNA
and typed known material ownership, all scenes/layers, layout and native ID
graph. Unknown externally dependent project structures refuse. This draft
requires actual guarded execution validation; not a claim of native parity.
"""
from pathlib import Path
import contextlib
import math
import struct
import sys
from beautify_native_contract import need, same, keys, preflight
from beautify_stock_resources import stock_collection_allowed, capture_stock_resources, STOCK_IDS
from beautify_measured_protection53 import capture_measured_layout, private_reference_available
for _module in ('beautify_stock_resources','beautify_measured_protection53'):
    need(Path(sys.modules[_module].__file__).resolve()==Path(__file__).resolve().with_name(_module+'.py'),'foreign measured native resource module')

MAX_OBJECTS=32
MAX_MESH_ROWS=120000
MAX_CELLS=500000
MAX_IDS=4096
MAX_LINKS=16384
MAX_SCENES=16
MAX_AREAS=128
ALLOWED_IDS={'Scene','Collection','Object','Mesh','Material','World','Screen','WorkSpace','WindowManager','ShaderNodeTree'}
ID_FLAGS=('use_fake_user','library','override_library','is_library_indirect','is_evaluated','is_runtime_data','is_missing','asset_data')
ATTR_FIELDS={'BOOLEAN':'value','INT':'value','INT8':'value','INT32_2D':'value','FLOAT':'value','FLOAT_VECTOR':'vector','FLOAT2':'vector'}

def ptr(v):return None if v is None else v.as_pointer()
def eqptr(a,b):return a is not None and b is not None and ptr(a)==ptr(b)
def f(x):
    need(type(x) is float and math.isfinite(x),'invalid native RNA float')
    q=struct.pack('<f',x)
    need(struct.pack('<d',struct.unpack('<f',q)[0])==struct.pack('<d',x),'native mesh scalar not exact Float32 promotion')
    return {'f32':q.hex(),'f64':struct.pack('<d',x).hex()}
def vec(v):return [f(x) for x in v]
def mat(v):return [vec(r) for r in v]
def boolean(x):need(type(x) is bool,'native boolean metadata absent');return x
def name(x):return None if x is None else x.name_full
def semantic_id(x):
    need(x is not None and type(x.name_full) is str and 0<len(x.name_full)<=256 and x.library is None,'unsupported semantic native ID')
    return [x.bl_rna.identifier,x.name_full]
def id_keys(x):
    try:return list(x.keys())
    except (AttributeError,TypeError):return []
def plain_id(x):
    need(x is not None and x.library is None and x.override_library is None and
         x.is_editable and not x.is_library_indirect and not x.is_evaluated and not x.is_runtime_data and not x.is_missing and
         not x.use_fake_user and not getattr(x,'use_extra_user',False) and x.asset_data is None and
         not getattr(x,'animation_data',None) and not id_keys(x),'unsupported nonlocal/latent/custodian ID')
    return {'library':None,'override':False,'indirect':False,'editable':True,'fake':False,'animation':False}

def _value(v):
    if type(v) is bool or type(v) is int or v is None or type(v) is str:return v
    if type(v) is float:return f(v)
    return [_value(x) for x in v]

def _wide(v):
    """Lossless actual RNA scalar encoding for non-Mesh protected data."""
    if type(v) in (bool,int,str) or v is None:return v
    if type(v) is float:
        need(math.isfinite(v),'nonfinite protected native scalar')
        return {'f64':struct.pack('<d',v).hex()}
    if type(v) is bytes:return {'bytes':v.hex()}
    if type(v) in (list,tuple):return [_wide(x) for x in v]
    if type(v) is dict:
        need(all(type(k)is str for k in v),'invalid raw metadata key')
        return {k:_wide(x) for k,x in v.items()}
    if type(v) is set:
        need(all(type(x)is str for x in v),'invalid enum set')
        return sorted(v)
    try:values=list(v)
    except TypeError:raise ValueError('unsupported actual RNA scalar row') from None
    need(len(values)<=64,'unknown actual RNA array width')
    if type(v).__name__=='Matrix':
        need(1<=len(values)<=4 and all(type(row).__name__=='Vector' and 1<=len(row)<=4 and all(type(x)is float for x in row) for row in values),
             'unknown actual native matrix shape')
        return [[_wide(x) for x in row] for row in values]
    need(all(type(x) in (bool,int,float,str) for x in values),'unknown actual RNA array')
    return [_wide(x) for x in values]

def scalar_rna(owner):
    """All actually exposed writable scalar/enum/string fields; no lazy
    pointer lookups. Unknown pointer owners handled explicitly elsewhere."""
    rows={}
    props=owner.bl_rna.properties
    need(len(props)<=512,'native RNA scalar budget')
    for p in props:
        k=p.identifier
        if k=='rna_type' or p.is_readonly or p.type not in ('BOOLEAN','INT','FLOAT','STRING','ENUM'):continue
        rows[k]=_wide(getattr(owner,k))
    return rows

def _bounded(bpy):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    data=bpy.data
    need(1<=len(data.objects)<=MAX_OBJECTS and 1<=len(data.meshes)<=MAX_OBJECTS and 1<=len(data.scenes)<=MAX_SCENES and
         len(data.materials)<=64 and len(data.worlds)<=16 and len(data.workspaces)<=32 and len(data.screens)<=32 and len(data.collections)<=64,
         'native project read budget')
    # External file dependencies would make moving a private clone ambiguous.
    stock_collection_allowed(bpy) # preliminary exact runtime/count; protected() reads all actual typed stock metadata
    for k in ('libraries','movieclips','sounds','fonts','texts','node_groups','cache_files','volumes','actions'):
        need(hasattr(data,k) and not len(getattr(data,k)),'external or unsupported native resource '+k)
    total=0;cells=0
    for m in data.meshes:
        n=sum(map(len,(m.vertices,m.edges,m.polygons,m.loops)))
        need(n<=MAX_MESH_ROWS and len(m.attributes)<=12 and len(m.uv_layers)<=1 and len(m.materials)<=32,'native mesh read budget')
        total+=n;cells+=sum(len(a.data) for a in m.attributes)
        need(total<=MAX_MESH_ROWS and cells<=MAX_CELLS,'aggregate native mesh/attribute budget')
    need(sum(len(s.view_layers) for s in data.scenes)<=32,'native scene layer budget')

def owner_scope(bpy):
    """Genuine current window/area/region, no fabricated View3D."""
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    c=bpy.context;wm=c.window_manager
    need(wm is not None and len(wm.windows)==1,'requires one actual native window')
    win=c.window;need(eqptr(win,wm.windows[0]),'active native window mismatch')
    scene,layer,screen,workspace=win.scene,win.view_layer,win.screen,win.workspace
    need(all(eqptr(a,b) for a,b in ((c.scene,scene),(c.view_layer,layer),(c.screen,screen),(c.workspace,workspace))) and
         sum(eqptr(s,screen) for s in workspace.screens)==1 and sum(eqptr(l,layer) for l in scene.view_layers)==1,'current native owner mismatch')
    areas=[(i,a) for i,a in enumerate(screen.areas) if a.type=='VIEW_3D']
    need(len(areas)==1,'requires unique actual VIEW_3D')
    ia,a=areas[0];regions=[(i,r) for i,r in enumerate(a.regions) if r.type=='WINDOW']
    need(len(regions)==1,'requires unique actual WINDOW region')
    ir,r=regions[0];space=a.spaces.active;rv=space.region_3d
    need(space.type=='VIEW_3D' and rv is not None and space.local_view is None and space.use_local_collections is False and len(space.region_quadviews)==0 and
         rv.view_perspective!='CAMERA' and eqptr(space.id_data,screen) and eqptr(rv.id_data,screen),'unsupported actual viewport owner')
    return {'ctx':c,'win':win,'scene':scene,'layer':layer,'screen':screen,'workspace':workspace,'area':a,'region':r,'space':space,'rv':rv,
            'semantic':{'scene':name(scene),'layer':layer.name,'workspace':name(workspace),'screen':name(screen),'areaIndex':ia,'regionIndex':ir,
                        'nativeArea':'VIEW_3D','nativeRegion':'WINDOW'}}

@contextlib.contextmanager
def actual_override(bpy,owner):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    c=owner['ctx']
    with c.temp_override(window=owner['win'],area=owner['area'],region=owner['region']):
        for key,ref in (('window','win'),('scene','scene'),('view_layer','layer'),('screen','screen'),('workspace','workspace'),
                        ('area','area'),('region','region'),('space_data','space'),('region_data','rv')):
            need(eqptr(getattr(c,key),owner[ref]),'native context pointer mismatch '+key)
        yield c
        for key,ref in (('window','win'),('scene','scene'),('view_layer','layer'),('screen','screen'),('workspace','workspace'),
                        ('area','area'),('region','region'),('space_data','space'),('region_data','rv')):
            need(eqptr(getattr(c,key),owner[ref]),'native context pointer changed '+key)

def _flags(row,attrs):
    return {k:boolean(getattr(row,a)) if hasattr(row,a) and getattr(row,a) is not None else None for k,a in attrs.items()}

def read_mesh(m):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    plain_id(m)
    need(m.shape_keys is None and not m.has_custom_normals and not len(m.color_attributes) and not len(m.skin_vertices),'unsupported native mesh data')
    need(not any(getattr(m,'use_mirror_'+a) for a in ('x','y','z','topology')),'mesh symmetry unsupported')
    m.calc_loop_triangles()
    attrs={}
    for a in m.attributes:
        need(a.name not in attrs and a.data_type in ATTR_FIELDS,'unsupported native target/peer attribute schema')
        attrs[a.name]={'domain':a.domain,'type':a.data_type,'rows':[_value(getattr(v,ATTR_FIELDS[a.data_type])) for v in a.data]}
    uv=[]
    for u in m.uv_layers:
        uv.append([u.name,boolean(u.active_render),boolean(u.active_clone),[vec(p.uv) for p in u.data],
                  [_flags(p,{'pin':'pin_uv','select':'select','selectEdge':'select_edge'}) for p in u.data]])
    return {'name':name(m),'users':m.users,'fake':boolean(m.use_fake_user),'library':None,
            'vertices':[{'co':vec(v.co),'select':boolean(v.select),'hide':boolean(v.hide),'weights':[[g.group,f(g.weight)] for g in v.groups]} for v in m.vertices],
            'edges':[{'v':list(e.vertices),'select':boolean(e.select),'hide':boolean(e.hide),'seam':boolean(e.use_seam),'sharp':boolean(e.use_edge_sharp)} for e in m.edges],
            'faces':[{'v':list(x.vertices),'select':boolean(x.select),'hide':boolean(x.hide),'smooth':boolean(x.use_smooth),'material':x.material_index,
                      'loopStart':x.loop_start,'loopTotal':x.loop_total,'normal':vec(x.normal)} for x in m.polygons],
            'loops':[[l.vertex_index,l.edge_index] for l in m.loops],
            'triangles':[[*t.vertices,t.polygon_index] for t in m.loop_triangles],'attributes':attrs,
            'activeAttribute':m.attributes.active.name if m.attributes.active else None,
            'UV':{'active':m.uv_layers.active_index,'layers':uv},'materials':[name(x) for x in m.materials],
            'shapeKeys':None,'customNormals':False}

def cursor(c):
    return {'mode':c.rotation_mode,'location':vec(c.location),'euler':vec(c.rotation_euler),'quat':vec(c.rotation_quaternion),
            'axis':vec(c.rotation_axis_angle),'matrix':mat(c.matrix)}

def actual_object(o,layer):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    plain_id(o)
    need(o.type=='MESH' and o.mode=='OBJECT' and o.data is not None and not o.data.is_editmode and not len(o.constraints) and
         not len(o.children) and o.parent is None and not len(o.modifiers) and not len(o.vertex_groups) and not len(o.particle_systems) and
         o.rigid_body is None and o.instance_type=='NONE' and o.instance_collection is None and not o.hide_select,
         'unsupported ordinary object/dependency or native mode')
    need(eqptr(layer.objects.get(o.name),o),'peer object absent in active layer')
    return {'type':o.type,'mesh':name(o.data),'matrix':mat(o.matrix_world),'location':vec(o.location),'mode':o.rotation_mode,
            'euler':vec(o.rotation_euler),'quat':vec(o.rotation_quaternion),'axis':vec(o.rotation_axis_angle),'scale':vec(o.scale),
            'delta':[vec(o.delta_location),vec(o.delta_rotation_euler),vec(o.delta_rotation_quaternion),vec(o.delta_scale)],
            'locks':[list(o.lock_location),list(o.lock_rotation),list(o.lock_scale),boolean(o.lock_rotation_w),boolean(o.lock_rotations_4d)],
            'selected':boolean(o.select_get(view_layer=layer)),'hidden':boolean(o.hide_get(view_layer=layer)),
            'hideViewport':boolean(o.hide_viewport),'hideRender':boolean(o.hide_render),'hideSelect':boolean(o.hide_select),
            'parent':None,'collections':[name(x) for x in o.users_collection],'modifiers':[],
            'worldVerts':[vec(o.matrix_world@v.co) for v in o.data.vertices],'vertexGroups':[],
            'slots':[[s.link,name(s.material)] for s in o.material_slots]}

def ownership(bpy,target,scene):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    m=target.data;users=bpy.data.user_map(subset={m,target})
    need(m in users and target in users and target.user_of_id(m)==1 and
         {ptr(x) for x in users[m]}=={ptr(target)} and m.users==1,'native Mesh actual sole owner mismatch')
    need(len(target.users_collection)==1 and eqptr(target.users_collection[0],scene.collection),'only actual scene root collection')
    need({ptr(x) for x in users[target]}<={ptr(scene),ptr(scene.collection)},'incoming object reference')
    return {'meshID':plain_id(m),'objectID':plain_id(target),'meshUsers':m.users,
            'meshShapeKeys':m.shape_keys is not None,'meshOwners':sorted(semantic_id(x) for x in users[m]),
            'objectDataOwners':sorted(name(o) for o in bpy.data.objects if o.type=='MESH' and eqptr(o.data,m)),
            'objectExternalUsers':sorted(semantic_id(x) for x in users[target] if ptr(x) not in {ptr(scene),ptr(scene.collection)}),
            'objectScenes':sorted(name(x) for x in target.users_scene),'rootCollection':name(scene.collection),'rootCollectionOnly':True,
            'collectionIDs':[plain_id(x) for x in target.users_collection],
            'constraints':[[x.name,x.type] for x in target.constraints],'children':sorted(name(x) for x in target.children),
            'particleSystems':len(target.particle_systems),'rigidBody':target.rigid_body is not None,
            'instanceType':target.instance_type,'instanceCollection':name(target.instance_collection)}

def read_summary(bpy,owner,object_name):
    _bounded(bpy)
    c,scene,layer=owner['ctx'],owner['scene'],owner['layer'];d=bpy.data
    need(c.mode=='OBJECT' and c.scene==scene and c.view_layer==layer,'actual original OBJECT context required')
    target=layer.objects.get(object_name)
    need(target is not None and target.name_full==object_name and eqptr(scene.objects.get(object_name),target) and
         eqptr(d.objects.get(object_name),target),'named actual original mesh owner mismatch')
    need(target in c.selectable_objects and target.visible_get(view_layer=layer,viewport=owner['space']),'target not native selectable/visible')
    for sc in d.scenes:
        ts=sc.tool_settings
        need(not(ts.use_mesh_automerge or ts.use_mesh_automerge_and_split or ts.use_transform_data_origin or ts.use_transform_skip_children or ts.use_keyframe_insert_auto),'unsupported native tool flags')
    result={'version':list(bpy.app.version),'build':bpy.app.build_hash.decode('ascii',errors='strict'),
            'scene':name(scene),'frame':[scene.frame_current,f(scene.frame_subframe)],'pivot':scene.tool_settings.transform_pivot_point,
            'mode':c.mode,'selectMode':list(scene.tool_settings.mesh_select_mode),'active':name(layer.objects.active),
            'sceneCursors':{name(s):cursor(s.cursor) for s in d.scenes},
            'objects':{name(o):actual_object(o,layer) for o in d.objects},
            'meshes':{name(m):read_mesh(m) for m in d.meshes},'targetOwnership':ownership(bpy,target,scene),
            'materials':{name(m):{'users':m.users,'fake':boolean(m.use_fake_user),'color':vec(m.diffuse_color)} for m in d.materials}}
    need(len(result['objects'])==len(d.objects) and len(result['meshes'])==len(d.meshes) and len(result['materials'])==len(d.materials),'ambiguous semantic native ID')
    return target,result

def _known_helpers():
    """Reuse exact existing native material/owner capture read-only, not
    operation/math. Static import closure, no recovery or generic path scan."""
    root=Path(__file__).resolve().parent.parent
    names={'geometry_origin_worker_adapter':'geometry-origin','geometry_origin':'geometry-origin','object_keep_offset':'snap-keep-offset',
           'material_preserve':'core-object-delete','object_delete':'core-object-delete','individual_extrude':'mesh-27'}
    paths=tuple(dict.fromkeys(str(root/x) for x in names.values()))
    old=sys.path[:]
    try:
        sys.path[:0]=list(paths)
        import geometry_origin_worker_adapter as native_typed
        import material_preserve as material
        for mod,folder in names.items():
            if mod in sys.modules:
                need(Path(sys.modules[mod].__file__).resolve()==root/folder/(mod+'.py'),'foreign native helper import')
        return native_typed,material
    finally:sys.path[:]=old

def _graph(bpy,stock):
    d=bpy.data;users=d.user_map()
    need(len(users)<=MAX_IDS and sum(len(v) for v in users.values())<=MAX_LINKS,'raw native project ID graph budget')
    semantic=[];live=[]
    for value,owners in users.items():
        row=semantic_id(value);need(row[0] in ALLOWED_IDS or (stock is not None and tuple(row) in STOCK_IDS),'unrecognized native ID '+row[0])
        need(not id_keys(value) and getattr(value,'animation_data',None) is None and value.asset_data is None and
             value.override_library is None and not value.is_library_indirect,'unknown native ID dependency or custom state')
        oo=[]
        for x in owners:
            ident=semantic_id(x);n=x.user_of_id(value)
            need(type(n)is int and n>=0,'invalid native ID reference multiplicity')
            oo.append([ident,n])
        semantic.append([row,value.users,boolean(value.use_fake_user),sorted(oo)])
        live.append([row,ptr(value),sorted([[semantic_id(x),ptr(x)] for x in owners])])
    need(len({tuple(row[0]) for row in semantic})==len(semantic),'duplicate semantic ID graph')
    actual_special=[{'id':r[0],'users':r[1],'fake':r[2],'owners':r[3],'library':None}
                    for r in sorted(semantic)if tuple(r[0]) in STOCK_IDS]
    need(same(actual_special,[] if stock is None else stock['specialGraph']),'native special graph changed during capture')
    return sorted(semantic),sorted(live)

def _world(bpy,material):
    out=[]
    for w in bpy.data.worlds:
        need(w.library is None and w.override_library is None and not id_keys(w) and not w.animation_data,'unsupported world ID')
        tree=w.node_tree
        # Both official RNA World files expose native light_settings and
        # mist_settings as pointers to bounded non-ID scalar structures.
        row={'name':name(w),'scalars':scalar_rna(w),'lightSettings':scalar_rna(w.light_settings),
             'mistSettings':scalar_rna(w.mist_settings),'tree':None}
        if tree is not None:
            need(tree.bl_idname=='ShaderNodeTree' and tree.is_embedded_data and not id_keys(tree) and tree.library is None and not tree.animation_data,'unknown world node tree')
            nodes=list(tree.nodes);links=list(tree.links)
            need(len(nodes)==2 and len(links)==1 and {n.bl_idname for n in nodes}=={'ShaderNodeBackground','ShaderNodeOutputWorld'},'only native simple world shader')
            bg=next(n for n in nodes if n.bl_idname=='ShaderNodeBackground');outnode=next(n for n in nodes if n.bl_idname=='ShaderNodeOutputWorld')
            link=links[0]
            need(link.from_node==bg and link.to_node==outnode and link.from_socket.identifier=='Background' and link.to_socket.identifier=='Surface' and link.is_valid and not link.is_muted,'unknown world shader link')
            nrows=[]
            for n in sorted(nodes,key=lambda z:z.name):
                need(n.parent is None and not n.mute and not id_keys(n) and len(n.inputs)<=16 and len(n.outputs)<=16,'unsupported world node state')
                nrows.append([n.name,n.bl_idname,scalar_rna(n),
                    _wide([material.socket_stamp(x,tree) for x in n.inputs]),_wide([material.socket_stamp(x,tree) for x in n.outputs])])
            row['tree']={'name':name(tree),'scalars':scalar_rna(tree),'nodes':nrows,'link':[bg.name,link.from_socket.identifier,outnode.name,link.to_socket.identifier],
                         'active':tree.nodes.active.name if tree.nodes.active else None}
        out.append(row)
    return out

# The former generic layout scalar read was unsafe: some ImageEditor
# getters actually acquire buffers. Use the measured, fixed safe layout
# scope exclusively; inaccessible editor/texture values are not certified.
def stored_selection(mesh):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    # Official RNA MeshPolygons.active maps directly to Mesh.act_face:
    # rna_mesh.cc v4.3.2 L2703+, v5.3.1 L2710+.
    # bmesh_mesh_convert.cc loads actual act_face/mselect and writes them
    # on native conversion. This scratch native BMesh reads stored history
    # without entering Edit Mode or ever calling to_mesh.
    import bmesh
    active=mesh.polygons.active
    need(type(active)is int and -1<=active<len(mesh.polygons),'native archived face active index')
    bm=bmesh.new(use_operators=False)
    try:
        bm.from_mesh(mesh)
        for seq in (bm.verts,bm.edges,bm.faces):seq.ensure_lookup_table();seq.index_update()
        af=bm.faces.active.index if bm.faces.active else -1
        need(af==active,'native stored face active does not match scratch readback')
        need([list(f.vertices) for f in mesh.polygons]==[[v.index for v in f.verts] for f in bm.faces],'stored native face order differs')
        history=[];seen=set()
        typ={'BMVert':'v','BMEdge':'e','BMFace':'f'}
        for item in bm.select_history:
            domain=typ.get(type(item).__name__)
            need(domain is not None and item.select and (domain,item.index) not in seen,'unknown or unselected stored native history')
            seen.add((domain,item.index));history.append([domain,item.index])
        domains={'v':[v.index for v in bm.verts if v.select],'e':[e.index for e in bm.edges if e.select],
                 'f':[f.index for f in bm.faces if f.select]}
        need(same(domains,{'v':[v.index for v in mesh.vertices if v.select],'e':[e.index for e in mesh.edges if e.select],
                           'f':[f.index for f in mesh.polygons if f.select]}),'stored scratch selection differs from RNA flags')
        return {'activeFace':None if active==-1 else active,'history':history,'domains':domains}
    finally:bm.free()

def _collection_tree(root,layer=None):
    rows=[];seen=set()
    def scan(n,depth):
        need(depth<=16 and len(rows)<64,'collection tree budget')
        if layer is None:
            key=name(n);element=n
            flags=scalar_rna(n);children=n.children
        else:
            element=n.collection;key=name(element)
            flags=scalar_rna(n);children=n.children
        need(key not in seen,'duplicate/cyclic collection scope')
        seen.add(key)
        rows.append([key,flags,[name(x if layer is None else x.collection) for x in children],
                     [name(o) for o in element.objects]])
        for child in children:scan(child,depth+1)
    scan(root,0);return rows

def protected(bpy,owner):
    """Sibling project witness excludes actual geometry rows (those come from
    typed summary). Stable semantic readback and live pointer map separately."""
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    typed,material=_known_helpers()
    stock=capture_stock_resources(bpy,owner['scene']);graph,live=_graph(bpy,stock);d=bpy.data;scenes=[]
    for s in d.scenes:
        layers=[]
        for l in s.view_layers:
            layers.append({'name':l.name,'active':name(l.objects.active),'scalars':scalar_rna(l),
                'activeCollection':name(l.active_layer_collection.collection),'layerTree':_collection_tree(l.layer_collection,l),
                'objects':[[name(o),boolean(o.select_get(view_layer=l)),boolean(o.hide_get(view_layer=l))] for o in l.objects]})
        scenes.append({'name':name(s),'layers':layers,'scalars':scalar_rna(s),'tools':scalar_rna(s.tool_settings),
          'render':scalar_rna(s.render),'imageSettings':scalar_rna(s.render.image_settings),
          'unitSettings':scalar_rna(s.unit_settings),'viewSettings':scalar_rna(s.view_settings),'displaySettings':scalar_rna(s.display_settings),
          'cursor':cursor(s.cursor),'world':name(s.world),'camera':name(s.camera),
          'root':name(s.collection),'rootTree':_collection_tree(s.collection),'members':[name(o) for o in s.objects]})
    rows={'owner':owner['semantic'],'ids':graph,'stockResources':stock,'materialsAndOwners':_wide(typed.ownership_witness(d)),
          'worlds':_world(bpy,material),'scenes':scenes,
          'objects':[[name(o),scalar_rna(o)] for o in d.objects],
          'meshes':[[name(m),scalar_rna(m),m.attributes.active_index,m.color_attributes.active_color_index,m.color_attributes.render_color_index] for m in d.meshes],
          'storedSelection':{name(m):stored_selection(m) for m in d.meshes},
          'collections':[[name(c),scalar_rna(c),[name(o) for o in c.objects],[name(x) for x in c.children]] for c in d.collections],
          'layout':capture_measured_layout(bpy,owner)}
    pointers=[ptr(owner[k]) for k in ('win','scene','layer','screen','workspace','area','region','space','rv')]
    return rows,[pointers,live]

def read_full(bpy,owner,object_name,request):
    target,summary=read_summary(bpy,owner,object_name)
    supplemental,pointers=protected(bpy,owner)
    return target,summary,supplemental,pointers

def read_edit(bm):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    for seq in (bm.verts,bm.edges,bm.faces):seq.ensure_lookup_table();seq.index_update()
    vs=[{'id':v.index,'co':vec(v.co),'select':boolean(v.select),'hide':boolean(v.hide)} for v in bm.verts]
    es=[{'id':e.index,'v':[v.index for v in e.verts],'linkedFaces':[x.index for x in e.link_faces],
         'select':boolean(e.select),'hide':boolean(e.hide),'seam':boolean(e.seam),'smooth':boolean(e.smooth)} for e in bm.edges]
    loops=[];faces=[]
    for face in bm.faces:
        rows=[[l.vert.index,l.edge.index] for l in face.loops];loops.extend(rows)
        faces.append({'id':face.index,'v':[v.index for v in face.verts],'loops':rows,
          'select':boolean(face.select),'hide':boolean(face.hide),'smooth':boolean(face.smooth),'material':face.material_index,'normal':vec(face.normal)})
    need(not len(bm.loops.layers.uv),'Edit-mode UV withheld')
    tris=[[*[l.vert.index for l in t],t[0].face.index] for t in bm.calc_loop_triangles()]
    history=[]
    for x in bm.select_history:
        need(type(x).__name__=='BMFace','unexpected native non-face selection history')
        history.append(['f',x.index])
    return {'verts':vs,'edges':es,'faces':faces,'loops':loops,'triangles':tris,'cornerUV':{},
            'selectMode':sorted(bm.select_mode),'activeFace':bm.faces.active.index if bm.faces.active else None,'selectHistory':history}

def edit_context(bpy,target,owner):
    need(private_reference_available(),'private source qualification unavailable; no Blender access')
    c=bpy.context
    need(c.mode=='EDIT_MESH' and eqptr(c.edit_object,target) and eqptr(c.view_layer.objects.active,target) and
         list(c.selected_objects)==[target] and list(c.objects_in_mode)==[target] and list(c.objects_in_mode_unique_data)==[target] and
         target.data.is_editmode and all(o==target or o.mode=='OBJECT' for o in bpy.data.objects),
         'native actual singleton Edit context mismatch')
    return {'mode':c.mode,'editObject':name(c.edit_object),'activeObject':name(c.view_layer.objects.active),
            'selectedObjects':[name(o) for o in c.selected_objects],'objectsInMode':[name(o) for o in c.objects_in_mode],
            'uniqueMeshObjects':[name(o) for o in c.objects_in_mode_unique_data],'targetMesh':name(target.data),'sameLiveMesh':True,
            'nativeSelectMode':list(c.scene.tool_settings.mesh_select_mode),'targetOwnership':ownership(bpy,target,owner['scene'])}

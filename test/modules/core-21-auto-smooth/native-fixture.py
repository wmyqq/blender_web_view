"""CORE21 independent native oracle; production import only candidate/refusal mode."""
import bpy,sys,json,hashlib,math,struct,importlib.util
from pathlib import Path
IS_53=bpy.app.version==(5,3,1)
VERTS=[(0,0,0),(2,0,0),(0,2,0),(0,-1.7320508075688772,1),(0,3,2)]
FACES=[(0,1,2),(1,0,3),(0,2,4)]
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
RICH='Auto smooth proof';SIBLING='Archived sibling';PLAIN='Auto smooth no UV';ABSENT='Auto smooth no shared group'

def mesh(name,vs=VERTS,fs=FACES):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update();return m

def obj(name,m=None):
 o=bpy.data.objects.new(name,m if m is not None else mesh(name));bpy.context.scene.collection.objects.link(o);return o

def attr(m,name,kind,domain):
 a=m.attributes.get(name)or m.attributes.new(name,kind,domain);assert (a.data_type,a.domain)==(kind,domain);return a

def shared(m,mode):
 for n in SHARED:
  if a:=m.attributes.get(n):m.attributes.remove(a)
 if mode=='absent':return
 for n,d in SHARED.items():
  if mode=='partial' and n=='.uv_select_edge':continue
  a=attr(m,n,'INT'if mode=='wrong'and n=='.uv_select_edge'else'BOOLEAN',d)
  a.data[-1].value=1 if a.data_type=='INT'else True

def rich(o,with_uv=True,shared_mode='full',role_drift=False):
 m=o.data
 for n in ('Shade A','Shade B'):m.materials.append(bpy.data.materials.get(n)or bpy.data.materials.new(n))
 o.active_material_index=1
 for p in m.polygons:p.material_index=p.index%2;p.use_smooth=p.index==2;p.select=p.index==1
 for v in m.vertices:v.select=v.index in (0,2)
 for e in m.edges:
  e.use_edge_sharp=set(e.vertices)=={0,2};e.use_seam=set(e.vertices)=={1,2};e.select=e.index==0
 for n,domain in [('crease_edge','EDGE'),('bevel_weight_edge','EDGE'),('crease_vert','POINT')]:
  a=attr(m,n,'FLOAT',domain)
  for i,row in enumerate(a.data):row.value=(i%5)/8
 if with_uv:
  for j,n in enumerate(('UV A','UV B')):
   u=m.uv_layers.new(name=n);a=attr(m,n,'FLOAT2','CORNER')
   for i,row in enumerate(a.data):row.vector=((i+j)/32,(2*i+j)/32)
   pin=attr(m,'.pn.'+n,'BOOLEAN','CORNER');pin.data[j+1].value=True
   if not IS_53:
    attr(m,'.vs.'+n,'BOOLEAN','CORNER').data[j].value=True
    attr(m,'.es.'+n,'BOOLEAN','CORNER').data[j+2].value=True
  m.uv_layers.active_index=1;m.uv_layers[0].active_render=True;m.uv_layers[0].active_clone=True
  if IS_53:shared(m,shared_mode)
 c=m.color_attributes.new(name='Shade color',type='BYTE_COLOR',domain='CORNER')
 for i,row in enumerate(c.data):row.color_srgb=(i/16,0.25,0.5,1)
 m.color_attributes.active_color=c;m.color_attributes.render_color_index=0;m.color_attributes.default_color_name=c.name
 a=attr(m,'Shade guard','FLOAT','POINT')
 for i,row in enumerate(a.data):row.value=-i/8
 a=attr(m,'Face labels','INT','FACE')
 for i,row in enumerate(a.data):row.value=i+4
 m.attributes.active=m.attributes['Shade guard'if role_drift else 'position'];assert m.attributes.active.name==('Shade guard'if role_drift else'position');vg=o.vertex_groups.new(name='Preserve weight');vg.add([0,1],0.375,'REPLACE')
 m.update();return o

FIELDS={'BOOLEAN':('value',1),'INT':('value',1),'INT8':('value',1),'FLOAT':('value',1),
 'FLOAT_VECTOR':('vector',3),'FLOAT2':('vector',2),'FLOAT_COLOR':('color',4),'BYTE_COLOR':('color_srgb',4),'INT32_2D':('value',2),
 'INT16_2D':('value',2),'STRING':('value',1)}

def scalar_bits(value):
 # Exact Python native RNA float representation; signed zero distinct.
 if type(value)is float:return ['f64',struct.pack('<d',value).hex()]
 if type(value)is list:return [scalar_bits(x)for x in value]
 if type(value)is tuple:return [scalar_bits(x)for x in value]
 if type(value)is dict:return {k:scalar_bits(x)for k,x in value.items()}
 return value


def record(o,m=None):
 m=o.data if m is None else m;m.calc_loop_triangles();attrs={}
 for a in m.attributes:
  field,n=FIELDS[a.data_type]
  vals=[getattr(r,field)for r in a.data];attrs[a.name]=[a.domain,a.data_type,[{'bytes':x.hex()}if type(x)is bytes else x for x in vals] if n==1 else [list(x)for x in vals]]
 colors=m.color_attributes;ri=colors.render_color_index
 return dict(name=o.name,mesh=m.name,coords=[list(v.co)for v in m.vertices],edges=[list(e.vertices)for e in m.edges],
  faces=[list(p.vertices)for p in m.polygons],loops=[[l.vertex_index,l.edge_index]for l in m.loops],smooth=[p.use_smooth for p in m.polygons],
  flags=[[bool(x.select)for x in seq]for seq in(m.vertices,m.edges,m.polygons)],hides=[[bool(x.hide)for x in seq]for seq in(m.vertices,m.edges,m.polygons)],
  seams=[e.use_seam for e in m.edges],sharp=[e.use_edge_sharp for e in m.edges],materials=[p.material_index for p in m.polygons],slots=[[s.link,s.material.name if s.material else None]for s in o.material_slots],
  activeMaterial=o.active_material_index,roles=[m.attributes.active.name if m.attributes.active else None,colors.active_color.name if colors.active_color else None,colors[ri].name if 0<=ri<len(colors)else None,colors.default_color_name,m.uv_layers.active_index,[[u.name,u.active_render,u.active_clone]for u in m.uv_layers]],
  attrs=attrs,rawSourceBits=scalar_bits({'coords':[list(v.co)for v in m.vertices],
     'uv':{u.name:[list(x.vector)for x in u.uv]for u in m.uv_layers},
     'attributes':{k:v for k,v in attrs.items()if k!='sharp_face'},
     'matrix':[list(x)for x in o.matrix_world],'location':list(o.location),'rotationMode':o.rotation_mode,
     'rotationEuler':list(o.rotation_euler),'rotationQuaternion':list(o.rotation_quaternion),
     'rotationAxisAngle':list(o.rotation_axis_angle),'scale':list(o.scale),
     'weights':[[[g.group,g.weight]for g in v.groups]for v in m.vertices]}),
  weights=[[[g.group,g.weight]for g in v.groups]for v in m.vertices],groups=[[g.name,g.lock_weight]for g in o.vertex_groups],matrix=[list(x)for x in o.matrix_world],
  modifiers=[[x.name,x.type]for x in o.modifiers],custom=m.has_custom_normals,cornerNormalsSha256=hashlib.sha256(b''.join(struct.pack('<3f',*n.vector)for n in m.corner_normals)).hexdigest(),normals=[[list(m.corner_normals[i].vector)for i in t.loops]for t in m.loop_triangles],
  tri=[[list(t.vertices),t.polygon_index]for t in m.loop_triangles])

def native_selection():
 layer=bpy.context.view_layer;return dict(active=layer.objects.active.name if layer.objects.active else None,selected=sorted(o.name for o in layer.objects if o.select_get()))

def snapshot(names):return dict(selection=native_selection(),objects={n:record(bpy.data.objects[n])for n in names})


def create(variant,p):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    a=rich(obj(RICH),with_uv=(variant!='no-uv'),shared_mode='absent' if variant=='absent' else 'full',
           role_drift=(variant=='role-drift'))
    b=rich(obj(SIBLING));b.location.x=10
    if variant=='all-smooth':
        for f in a.data.polygons:f.use_smooth=True
        a.data.attributes.active=a.data.attributes['position']
    elif variant in ('quaternion','axis-angle'):
        a.rotation_mode='QUATERNION' if variant=='quaternion' else 'AXIS_ANGLE'
        # Store all raw channels, not only visible active orientation.
        # Nontrivial normalized quaternion and axis; nonuniform scale and
        # translated world matrix expose any accidental transform loss.
        a.rotation_euler=(0.13,-0.27,0.41)
        a.rotation_quaternion=(0.5,0.5,0.5,0.5)
        a.rotation_axis_angle=(0.875,0.6,0.8,0.0)
        a.scale=(1.25,0.75,1.5)
        a.location=(0.25,-1.5,2.75)
    elif variant=='mixed-slots':
        a.data.materials.append(a.data.materials[0]);a.data.materials.append(None)
        for face,index in zip(a.data.polygons,[0,2,3]):face.material_index=index
        a.active_material_index=3
    elif variant=='no-slots':
        a.data.materials.clear();a.active_material_index=0
        for face in a.data.polygons:face.material_index=0
    elif variant=='signed-zero':
        v=a.data.vertices[0];v.co=(-0.0,v.co.y,v.co.z)
        u=a.data.uv_layers[0].uv[0];u.vector=(-0.0,u.vector.y)
        a.data.attributes['Shade guard'].data[0].value=-0.0
        b.location=(b.location.x,-0.0,b.location.z)
        a.data.update()
    elif variant=='stack':a.modifiers.new('Proof Array','ARRAY')
    elif variant=='fake-nodes-stack':
        group=bpy.data.node_groups.new('Smooth by Angle','GeometryNodeTree')
        mod=a.modifiers.new('Fake Smooth by Angle','NODES');mod.node_group=group
    elif variant=='foreign-linked-group':
        lib=Path(p).with_name('foreign-fixture.blend')
        group=bpy.data.node_groups.new('Smooth by Angle','GeometryNodeTree')
        bpy.data.libraries.write(str(lib),{group});bpy.data.node_groups.remove(group)
        with bpy.data.libraries.load(str(lib),link=True,relative=False)as(src,dst):
            dst.node_groups=['Smooth by Angle']
        linked=dst.node_groups[0];assert linked.library and not linked.is_linked_packed
        # Keep the untrusted linked group alive in this synthetic fixture.
        mod=a.modifiers.new('Untrusted linked','NODES');mod.node_group=linked
    elif variant=='unknown-attribute':
        attr(a.data,'Unsupported string proof','STRING','POINT').data[0].value=b'proof'
    elif variant=='nonplanar':
        a.data=mesh('Nonplanar proof',[(0,0,0),(1,0,0),(1,1,.25),(0,1,0)],[(0,1,2,3)])
    elif variant=='degenerate':
        a.data=mesh('Degenerate proof',[(0,0,0),(1,0,0),(2,0,0)],[(0,1,2)])
    elif variant=='fake-group':
        group=bpy.data.node_groups.new('Smooth by Angle','GeometryNodeTree')
        group.use_fake_user=True
    elif variant=='unrelated-group':
        group=bpy.data.node_groups.new('Other proof','GeometryNodeTree');group.use_fake_user=True
    elif variant=='custom':a.data.normals_split_custom_set([(0,0,1)]*len(a.data.loops))
    elif variant=='shared':obj('Shared peer',a.data)
    elif variant=='hidden-face':a.data.polygons[0].hide=True
    elif variant=='hidden-object':a.hide_set(True)
    elif variant=='shape-key':a.shape_key_add(name='Basis')
    elif variant=='parent':a.parent=b
    elif variant=='incoming':b.constraints.new('COPY_LOCATION').target=a
    elif variant=='partial-shared':shared(a.data,'partial')
    elif variant=='malformed-shared':shared(a.data,'wrong')
    elif variant not in ('rich','no-uv','absent','all-smooth','role-drift'):raise AssertionError(variant)
    for o in bpy.context.selected_objects:o.select_set(False)
    b.select_set(True);bpy.context.view_layer.objects.active=b
    bpy.context.view_layer.update()
    save(p)


def save(p):
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)=={'FINISHED'}


def direct(name,deg,enable=True):
    layer=bpy.context.view_layer;active=layer.objects.active
    selected={o for o in layer.objects if o.select_get(view_layer=layer)}
    o=bpy.data.objects[name]
    for t in layer.objects:t.select_set(t==o,view_layer=layer)
    layer.objects.active=o
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o],selected_editable_objects=[o]):
        op=bpy.ops.object.shade_auto_smooth
        assert op.poll(),'BLOCKED: native Shade Auto Smooth poll false'
        result=op('EXEC_DEFAULT') if deg is None else op('EXEC_DEFAULT',use_auto_smooth=enable,angle=math.radians(deg))
        assert result=={'FINISHED'},('BLOCKED: real native operator cancelled',result)
    for t in layer.objects:t.select_set(t in selected,view_layer=layer)
    layer.objects.active=active;layer.update()
    print('NATIVE_ORACLE',bpy.app.version_string,deg,enable,'FINISHED')


def pack_record(lib):
    packed=lib.packed_file
    return None if packed is None else {'size':packed.size,'sha256':hashlib.sha256(packed.data).hexdigest()}


def stock_graph_digests(g):
    # Independent stable native property extraction, no candidate import.
    sockets=[[x.in_out,x.identifier,x.socket_type,x.name]for x in g.interface.items_tree if x.item_type=='SOCKET']
    nodes=[[n.name,n.bl_idname]for n in g.nodes]
    links=[[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in g.links]
    def h(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()).hexdigest()
    structure=h({'name':g.name,'type':g.bl_idname,'sockets':sockets,'nodes':nodes,'links':links})
    def value(v):
        if v is None or type(v)in (bool,int,float,str):return v
        return list(v)
    def socket(s):return [s.identifier,s.bl_idname,value(getattr(s,'default_value',None))]
    rows=[]
    for n in g.nodes:
        fields={k:value(getattr(n,k))for k in ('domain','operation','data_type','mode','input_type')if hasattr(n,k)}
        rows.append([n.name,n.bl_idname,fields,[socket(s)for s in n.inputs],[socket(s)for s in n.outputs]])
    full=h({'interface':[[d,i,t]for d,i,t,_n in sockets],'nodes':rows,'links':links})
    return structure,full


def stock_record(o):
    result=[]
    for mod in o.modifiers:
        r={'name':mod.name,'kind':mod.type,'pinned':mod.use_pin_to_last,'showViewport':mod.show_viewport,'showRender':mod.show_render}
        if mod.type=='NODES' and mod.node_group:
            g=mod.node_group
            r.update(group=g.name,tree=g.bl_idname,missing=g.is_missing,weak=g.library_weak_reference.id_name if g.library_weak_reference else None,
                     library=g.library.name if g.library else None,
                     sockets=[(x.in_out,x.identifier,x.socket_type,x.name)for x in g.interface.items_tree if x.item_type=='SOCKET'],
                     nodes=[(n.name,n.bl_idname)for n in g.nodes],
                     links=[(l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)for l in g.links])
            if IS_53 and hasattr(mod.properties.inputs,'Input_1') and hasattr(mod.properties.inputs,'Socket_1'):
                a=mod.properties.inputs.Input_1.value;i=mod.properties.inputs.Socket_1.value
                structure,full=stock_graph_digests(g)
                r.update(angle=a,angleBits=struct.pack('<f',a).hex(),ignore=i,ignoreType=type(i).__name__,
                         linkedPacked=g.is_linked_packed,editable=g.is_editable,runtimeData=g.is_runtime_data,
                         evaluated=g.is_evaluated,embedded=g.is_embedded_data,groupUsers=g.users,
                         structureSha256=structure,graphSha256=full,
                         angleHasAttribute=hasattr(mod.properties.inputs.Input_1,'use_attribute'),
                         ignoreHasAttribute=hasattr(mod.properties.inputs.Socket_1,'use_attribute'))
        result.append(r)
    return result


def comprehensive():
    objects={o.name:record(o)for o in bpy.context.view_layer.objects if o.type=='MESH'}
    o=bpy.data.objects[RICH]
    ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    # Independent actual material ID provenance at each slot, not name
    # equivalence. Persist relations rather than process-local pointers.
    material_identity=[]
    for a,b in zip(o.data.materials,ev.materials):
        if a is None or b is None:
            material_identity.append({'bothNull':a is None and b is None})
            continue
        material_identity.append({'sourceOrdinary':not a.is_evaluated and not a.is_runtime_data and not a.is_missing
                                  and a.library is None and a.override_library is None and a.original.as_pointer()==a.as_pointer(),
                                  'evaluated':b.is_evaluated,'sameOriginalPointer':b.original.as_pointer()==a.as_pointer(),
                                  'differentPointer':b.as_pointer()!=a.as_pointer(),'evaluatedLocal':b.library is None and b.override_library is None and not b.is_missing})
    return {'runtime':list(bpy.app.version),'build':bpy.app.build_hash.decode(),
            'source':objects,'evaluated':record(o,ev),'sourceSelection':native_selection(),
            'evaluatedMaterialIdentity':{'sourceCount':len(o.data.materials),'evaluatedCount':len(ev.materials),'slots':material_identity},
            'modifier':stock_record(o),
            'libraries':[{'name':lib.name,'filepath':lib.filepath,'resolved':str(Path(bpy.path.abspath(lib.filepath)).resolve()),'archive':bool(getattr(lib,'is_archive',False)),
                          'parent':lib.parent.name if lib.parent else None,
                          'archiveParent':lib.archive_parent_library.name if IS_53 and lib.archive_parent_library else None,
                          'archives':[x.name for x in lib.archive_libraries]if IS_53 else [],
                          'packed':pack_record(lib),'users':lib.users,'missing':lib.is_missing}for lib in bpy.data.libraries],
            'groups':[(g.name,g.bl_idname,g.library.name if g.library else None,g.is_missing)for g in bpy.data.node_groups]}


def load_leaf():
    root=Path(__file__).resolve().parents[3]
    spec=importlib.util.spec_from_file_location('auto_smooth',root/'server/modules/core-21-auto-smooth/object_auto_smooth.py')
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m


def command(deg):
    return {'mode':'OBJECT','selected':[RICH],'angleDegrees':deg}


def apply(deg,enabled=True,data=None):
    ob=bpy.data.objects[RICH]
    leaf=load_leaf()
    return leaf.apply(bpy,ob,command(deg) if data is None else data,
                      editable=lambda o:o.is_editable,selectable=ob in bpy.context.selectable_objects,
                      limit=30000,enabled=enabled)


args=sys.argv[sys.argv.index('--')+1:]
mode=args.pop(0)
if mode=='create':
    create(args[0],args[1])
elif mode=='native':
    direct(RICH,float(args[0]));save(args[1])
elif mode=='native-default':
    direct(RICH,None);save(args[0])
elif mode=='leaf':
    receipt=apply(float(args[0]));print('LEAF_RECEIPT',json.dumps(receipt,sort_keys=True));save(args[1])
elif mode=='inspect':
    Path(args[0]).write_text(json.dumps(comprehensive(),sort_keys=True,allow_nan=False),encoding='utf-8')
elif mode=='native-duplicate':
    direct(RICH,float(args[0]));save(args[1])
elif mode=='native-remove':
    direct(RICH,30.,False);save(args[0])
elif mode=='reject':
    variant=args[0];data=command(30.)
    if variant=='bad-angle':data['angleDegrees']=181
    elif variant=='extra':data['ignoreSharpness']=True
    elif variant=='missing':del data['angleDegrees']
    elif variant=='wrong-selection':data['selected']=[RICH,SIBLING]
    reasons={'default-off':'draft disabled','unsupported43':'requires exact official Blender',
             'bad-angle':'Angle must be finite','extra':'single selected active','missing':'single selected active',
             'wrong-selection':'single selected active','stack':'不支持修改器','fake-group':'Existing node groups',
             'unrelated-group':'Existing node groups','existing-stock':'Existing node groups',
             'fake-nodes-stack':'Existing node groups','foreign-linked-group':'Existing node groups',
             'unknown-attribute':'异常或其他类型','nonplanar':'平面多边形','degenerate':'退化面',
             'custom':'自定义法线','shared':'独立本地网格','hidden-face':'隐藏网格元素',
             'hidden-object':'独立本地网格','shape-key':'独立本地网格','parent':'不支持修改器',
             'incoming':'被其他数据引用','partial-shared':'共享 UV','malformed-shared':'网格属性类型或域不符：.uv_select_edge'}
    # Before mutation failures must retain full semantic archive snapshot.
    # Unknown attributes on a malformed negative are supported by record() typed
    # fixture introspection (no candidate production witness reused).
    before=comprehensive()
    if variant=='unknown-attribute':
        actual=bpy.data.objects[RICH].data.attributes.get('Unsupported string proof')
        assert actual is not None and (actual.data_type,actual.domain)==('STRING','POINT')
        assert type(actual.data[0].value)is bytes and actual.data[0].value==b'proof'
        print('ACTUAL_REOPENED_UNSUPPORTED_ATTRIBUTE',actual.data_type,actual.domain,actual.data[0].value.hex())
    if variant=='malformed-shared':
        actual=bpy.data.objects[RICH].data.attributes.get('.uv_select_edge')
        assert actual is not None and (actual.data_type,actual.domain)==('INT','CORNER')
        print('ACTUAL_REOPENED_MALFORMED_SHARED',actual.name,actual.data_type,actual.domain)
    try:apply(30.,enabled=variant!='default-off',data=data)
    except ValueError as e:
        if variant=='role-drift':
            assert '属性角色' in str(e)or'活动属性' in str(e),str(e)
            # A real post-op guard may have changed isolated working memory,
            # but no save is performed. Caller must test actual owning rollback
            # before enabling; this standalone negative verifies source bytes.
            print('DRAFT_REFUSED_ROLLBACK_REQUIRED role-drift',str(e))
        else:
            assert reasons[variant] in str(e),(variant,str(e),reasons[variant])
            assert json.dumps(comprehensive(),sort_keys=True,allow_nan=False)==json.dumps(before,sort_keys=True,allow_nan=False),'Prewrite rejection mutated native context'
            print('DRAFT_REFUSED',variant,str(e))
    else:raise AssertionError('Unexpected accepted negative '+variant)
else:raise AssertionError(mode)

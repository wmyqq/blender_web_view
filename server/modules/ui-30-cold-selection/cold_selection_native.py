"""Isolated official 5.3.1 native cold selection leaf; source-only draft.
Read-only archive, real VIEW_3D current context, one actual stock command.
Never import from the main worker or invoke an edit, save, UI context update,
or open another archive. Parent owns launch, source authority and teardown.
"""
import bpy
import json, math, struct, os, sys
from pathlib import Path
from cold_selection_contract import (PROTOCOL,FRAME,BUILD,MAX_REQUEST,MAX_RECEIPT,MAX_OBJECTS,Refused,
    need,request,parse_request,archive_pin,typed_same,stock_images,validate_domain,raw_correlates,protect,verify_stock)

V=(5,3,1)
FLAGS=('use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
TYPE_PROP={'MESH':'mesh'}
FIELDS={'FLOAT':'value','INT':'value','BOOLEAN':'value','FLOAT_VECTOR':'vector','FLOAT2':'vector','INT32_2D':'value'}
require=need

def same(a,b):
    """Use RNA identity internally only, never return process pointers."""
    return a is not None and b is not None and a.as_pointer() != 0 and a.as_pointer() == b.as_pointer()

def _active_scope(bpy):
    ctx=bpy.context
    managers=list(bpy.data.window_managers)
    require(len(managers)==1 and same(ctx.window_manager,managers[0]), 'window-manager-ambiguous')
    windows=list(managers[0].windows)
    require(len(windows)==1 and same(ctx.window,windows[0]), 'native-window-unavailable')
    win=windows[0]; screen=win.screen; scene=win.scene; layer=win.view_layer; workspace=win.workspace
    require(same(ctx.screen,screen) and same(ctx.scene,scene) and same(ctx.view_layer,layer) and
            same(ctx.workspace,workspace) and
            sum(same(s,screen) for s in workspace.screens)==1, 'active-screen-scene-mismatch')
    require(screen.is_temporary is False and screen.show_fullscreen is False and
            screen.is_animation_playing is False and screen.is_scrubbing is False,
            'screen-state-unsupported')
    areas=[a for a in screen.areas if a.type=='VIEW_3D']
    require(len(areas)==1, 'view3d-area-ambiguous')
    area=areas[0]; space=area.spaces.active
    require(space.type=='VIEW_3D' and same(space.id_data,screen), 'active-space-mismatch')
    regions=[r for r in area.regions if r.type=='WINDOW']
    require(len(regions)==1, 'native-region-ambiguous')
    region=regions[0]; rv=space.region_3d; overlay=space.overlay
    require(rv is not None and same(rv.id_data,screen) and same(overlay.id_data,screen), 'rna-owner-mismatch')
    # No selection, scene, view-layer, or synthetic region_data override.
    return ctx, win, screen, scene, layer, workspace, area, region, space, rv, overlay

def bits(v):return struct.pack('<f',v).hex()

def exact(v):
    if type(v)is float:
        need(math.isfinite(v),'nonfinite-native-scalar')
        return ['f32',bits(v)]
    if v is None or type(v)in (bool,int,str):return v
    if type(v)is dict:return {k:exact(x)for k,x in v.items()}
    return [exact(x)for x in v]

def mesh_record(m):
    attrs={a.name:[a.domain,a.data_type,[exact(getattr(e,FIELDS[a.data_type]))for e in a.data]]for a in m.attributes}
    return {'name':m.name,'verts':exact([list(v.co)for v in m.vertices]),
        'edges':[list(e.vertices)for e in m.edges],'faces':[list(f.vertices)for f in m.polygons],
        'loops':[[x.vertex_index,x.edge_index]for x in m.loops],
        'flags':[[[x.select,x.hide]for x in seq]for seq in (m.vertices,m.edges,m.polygons)],
        'sharp':[e.use_edge_sharp for e in m.edges],'seam':[e.use_seam for e in m.edges],
        'smooth':[f.use_smooth for f in m.polygons],'materialIndex':[f.material_index for f in m.polygons],
        'mats':[mat.name if mat else None for mat in m.materials],'attributes':attrs,
        'uv':[[[u.name,u.active_render,u.active_clone],exact([list(v.vector)for v in u.uv])]for u in m.uv_layers],
        'activeUV':m.uv_layers.active_index,'activeAttr':m.attributes.active.name if m.attributes.active else None}

def norm(v):return json.loads(json.dumps(v,sort_keys=True,allow_nan=False))

def names(os):
    result=[o.name_full for o in os];need(len(set(result))==len(result),'duplicate native name')
    return result

def keysmap(os):
    return {o.name_full:o for o in os}

def owner(s):
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    names_ctx=('window','screen','scene','view_layer','workspace','area','region','space_data','region_data')
    require={k:same(getattr(ctx,k),v) for k,v in zip(names_ctx,(win,screen,scene,layer,workspace,area,region,space,rv))}
    require.update(spaceOwner=same(space.id_data,screen),rvOwner=same(rv.id_data,screen),overlayOwner=same(overlay.id_data,screen),
      workspaceOwner=sum(same(x,screen)for x in workspace.screens)==1,
      areaMember=sum(same(x,area)for x in screen.areas)==1 and area.type=='VIEW_3D',
      regionMember=sum(same(x,region)for x in area.regions)==1 and region.type=='WINDOW',
      windowScreen=same(win.screen,screen),windowScene=same(win.scene,scene),windowLayer=same(win.view_layer,layer),activeSpace=same(area.spaces.active,space),
      activeRegionData=same(space.region_3d,rv),activeOverlay=same(space.overlay,overlay),objectMode=ctx.mode=='OBJECT',
      noLocal=space.local_view is None and space.use_local_collections is False and len(space.region_quadviews)==0)
    need(all(x is True for x in require.values()),'actual native region/context owner mismatch')
    return require

def legacy(s):
    # Reproduce the existing worker *unoverridden* context read. Native
    # view-specific authority is separately captured below, never derived
    # from this legacy snapshot. JavaScript comparator imports real helpers.
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    selectable=set(names(ctx.selectable_objects))
    rows=[{'name':o.name_full,'kind':o.type,'hidden':bool(o.hide_get(view_layer=layer) or o.hide_viewport),
           'selectableInView':o.name_full in selectable}for o in sorted(layer.objects,key=lambda x:x.name_full)]
    need(selectable<=set(r['name']for r in rows),'legacy unknown membership')
    return {'rows':rows,'selectableContext':sorted(selectable),
            'contextArea':ctx.area.type if ctx.area else None,'contextRegion':ctx.region.type if ctx.region else None}

def domain(s):
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    owners=owner(s)
    all_o=keysmap(layer.objects);need(len(all_o)==len(layer.objects),'duplicate native membership')
    vr=names(ctx.visible_objects);sr=names(ctx.selectable_objects)
    need(set(sr)<=set(vr)<=set(all_o),'native visible/eligible membership invalid')
    # Identity, not merely equal names, of each contextual member.
    for ob in (*ctx.visible_objects,*ctx.selectable_objects):need(same(all_o.get(ob.name_full),ob),'native membership pointer mismatch')
    active=layer.objects.active
    need(active is None or same(all_o.get(active.name_full),active),'active-pointer-mismatch')
    mask={}
    for kind in sorted({o.type for o in all_o.values()}):
        need(kind in TYPE_PROP,'unexpected fixture kind')
        suffix=TYPE_PROP[kind]
        v=getattr(space,'show_object_viewport_'+suffix); q=getattr(space,'show_object_select_'+suffix)
        need(type(v)is bool and type(q)is bool,'unknown type mask')
        mask[kind]={'visible':v,'select':q}
    need(all(mask[all_o[n].type]['visible'] for n in vr),'viewport mask contradicts actual native visible domain')
    v=[n for n in vr if mask[all_o[n].type]['select']]
    ss=[n for n in sr if n in v]
    return {'owners':owners,'scene':scene.name_full,'layer':layer.name,'workspace':workspace.name_full,'screen':screen.name_full,
            'all':sorted(all_o),'types':{n:o.type for n,o in all_o.items()},'visible':vr,'selectable':sr,'masks':mask,'V':v,'S':ss,
            'nativeArea':area.type,'nativeRegion':region.type,
            'active':layer.objects.active.name_full if layer.objects.active else None,
            'selected':sorted(o.name_full for o in layer.objects if o.select_get(view_layer=layer))}

def raw_nonselection(s):
    # Keep source mesh/UV/attributes/material/object transforms, other scene,
    # cursor, scene frame and complete stable ID ownership. Actual current
    # view-layer selection is separately recorded and masked only for this
    # one authorized stock mutation; active pointer is *never* masked.
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    states={}
    for sc in bpy.data.scenes:
        c=sc.cursor
        sl={}
        for ly in sc.view_layers:
            sl[ly.name]={'active':ly.objects.active.name_full if ly.objects.active else None,
                         'members':sorted((o.name_full,o.hide_get(view_layer=ly),o.select_get(view_layer=ly))for o in ly.objects)}
        states[sc.name_full]={'layers':sl,'frame':[sc.frame_current,exact(sc.frame_subframe)],'sceneMembers':sorted(names(sc.objects)),
            'cursor':{'location':exact(list(c.location)),'mode':c.rotation_mode,'matrix':exact([list(x)for x in c.matrix]),'euler':exact(list(c.rotation_euler)),'quat':exact(list(c.rotation_quaternion)),'axis':exact(list(c.rotation_axis_angle))},
            'pivot':sc.tool_settings.transform_pivot_point,'flags':[getattr(sc.tool_settings,k)for k in FLAGS]}
    objects={}
    for o in bpy.data.objects:
        entry={'type':o.type,'data':o.data.name_full if o.data else None,'matrix':exact([list(x)for x in o.matrix_world]),'location':exact(list(o.location)),
          'rotationMode':o.rotation_mode,'rotation':exact(list(o.rotation_euler)),'quat':exact(list(o.rotation_quaternion)),'axis':exact(list(o.rotation_axis_angle)),'scale':exact(list(o.scale)),
          'hideViewport':o.hide_viewport,'hideSelect':o.hide_select,'hideRender':o.hide_render,'collections':sorted(names(o.users_collection)),
          'parent':o.parent.name_full if o.parent else None,'customKeys':sorted(o.keys()),'materialSlots':[[x.link,x.material.name_full if x.material else None]for x in o.material_slots]}
        if o.type=='MESH':
            entry['worldVerts']=exact([list(o.matrix_world@p.co)for p in o.data.vertices])
        if o.type=='CURVE':
            entry['curve']={'dimensions':o.data.dimensions,'splines':[{ 'type':x.type,'cyclic':x.use_cyclic_u,'points':exact([list(p.co)for p in x.points])}for x in o.data.splines]}
        objects[o.name_full]=entry
    return norm({'runtime':list(V),'build':bpy.app.build_hash.decode(),'scene':scene.name_full,'layer':layer.name,'mode':ctx.mode,
       'scenes':states,'objects':objects,'meshes':{m.name_full:mesh_record(m)for m in bpy.data.meshes},
       'materials':{m.name_full:{'diffuse':exact(list(m.diffuse_color)),'users':m.users,'fakeUser':m.use_fake_user}for m in bpy.data.materials},
       'inventory':sorted([v.bl_rna.identifier,v.name_full,v.users,sorted([u.bl_rna.identifier,u.name_full,u.user_of_id(v)]for u in users)]for v,users in bpy.data.user_map().items())})

def image_id_name(x):return [x.bl_rna.identifier,x.name_full]

def packed_row(x):return {'filepath':x.filepath,'packedPointerPresent':x.packed_file is not None}

def raw_image(im,user_map):
    memberships=[(id_,users) for id_,users in user_map.items() if id_.as_pointer()==im.as_pointer()]
    need(len(memberships)<=1,'image-owner-ambiguous')
    users=None if not memberships else sorted([*image_id_name(x),x.user_of_id(im)] for x in memberships[0][1])
    row={'name':im.name,'nameFull':im.name_full,'rna':im.bl_rna.identifier,'type':im.type,'source':im.source,'filepath':im.filepath,'filepathRaw':im.filepath_raw,
         'packedPointerPresent':im.packed_file is not None,'packedFiles':[packed_row(x) for x in im.packed_files],
         'library':None if im.library is None else [im.library.name_full,im.library.filepath],
         'override':im.override_library is not None,'fakeUser':im.use_fake_user,'users':im.users,'userMap':users,
         'useViewAsRender':im.use_view_as_render,'renderSlots':list(x.name for x in im.render_slots),'customKeys':sorted(im.keys())}
    if hasattr(im,'library_weak_reference'):
        weak=im.library_weak_reference;row['weakReference']=None if weak is None else [weak.filepath,weak.id_name]
    else:row['weakReference']='RNA_UNAVAILABLE'
    need(all(type(row[x])is str for x in ('name','nameFull','rna','type','source','filepath','filepathRaw')),'invalid-image-metadata')
    need(all(type(row[x])is bool for x in ('packedPointerPresent','override','fakeUser','useViewAsRender')) and type(row['users'])is int,'invalid-image-metadata')
    # Source-confirmed native construction predicate only. This is diagnostic,
    # not admission, no alternate allowlist, no relying on name "Render Result".
    row['sourceSchemaInternalViewerCandidate']=(row['source']=='VIEWER' and row['type'] in ('RENDER_RESULT','COMPOSITING') and row['filepath']==row['filepathRaw']=='' and row['packedPointerPresent'] is False and row['packedFiles']==[] and row['library'] is None and row['override'] is False and row['useViewAsRender'] is True)
    return row

# Exact read-only image fields from independent 53 metadata pair; no buffer
# acquisition, pixels, size, format, external load or texture path access.
def observe_images():
    images=list(bpy.data.images);refs=bpy.data.user_map()
    need(len(images)<=128 and len(refs)<=128,'inventory-budget')
    rows=sorted((raw_image(x,refs) for x in images),key=lambda x:x['nameFull'])
    need(len({x['nameFull'] for x in rows})==len(rows),'invalid-image-inventory')
    return rows

ALLOWED_IDS={'Collection','FreestyleLineStyle','Image','Material','Mesh','Object','Palette','Scene','Screen','WindowManager','WorkSpace','World'}
FIXED_PASSIVE={'FreestyleLineStyle':{'LineStyle'},'Palette':{'Palette'}}
STRUCTURAL={'position':('POINT','FLOAT_VECTOR'),'.edge_verts':('EDGE','INT32_2D'),
            '.corner_vert':('CORNER','INT'),'.corner_edge':('CORNER','INT'),
            '.select_vert':('POINT','BOOLEAN'),'.select_edge':('EDGE','BOOLEAN'),'.select_poly':('FACE','BOOLEAN'),
            'sharp_edge':('EDGE','BOOLEAN'),'sharp_face':('FACE','BOOLEAN'),'uv_seam':('EDGE','BOOLEAN'),
            'material_index':('FACE','INT')}
def scope():
    s=_active_scope(bpy);ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    need(ctx.mode=='OBJECT' and sum(same(x,layer)for x in scene.view_layers)==1 and
         scene.library is None and scene.override_library is None and scene.is_editable,'unsupported-context')
    need(space.local_view is None and space.use_local_collections is False and len(space.region_quadviews)==0 and
         rv.view_perspective in ('PERSP','ORTHO') and not rv.use_clip_planes,'unsupported-view')
    return s

def local_meta(i):
    weak=i.library_weak_reference
    return {'library':None if i.library is None else i.library.filepath,
            'override':i.override_library is not None,'indirect':i.is_library_indirect,
            'editable':i.is_editable,'evaluated':i.is_evaluated,'runtime':i.is_runtime_data,'missing':i.is_missing,
            'fake':i.use_fake_user,'users':i.users,'customKeys':sorted(i.keys()),
            'weak':None if weak is None else [weak.filepath,weak.id_name]}

def ordinary_id(i):
    row=local_meta(i)
    need(row['library'] is None and row['override'] is False and row['indirect'] is False and row['editable'] is True and
         row['evaluated'] is row['runtime'] is row['missing'] is row['fake'] is False and
         row['customKeys']==[] and row['weak'] is None and type(row['users'])is int and row['users']>=0 and
         getattr(i,'animation_data',None)is None,'unsupported-id-storage')
    return row

def node_value(socket):
    # Only ordinary stock material/world shader sockets: no nested node tree,
    # texture/node groups, ID/string/path or callable socket payload.
    if not hasattr(socket,'default_value'):return None
    value=socket.default_value
    if type(value)in (bool,int,float):return exact(value)
    need(type(value).__module__=='mathutils' or type(value).__name__=='bpy_prop_array','unsupported-node-socket')
    vals=list(value);need(len(vals)<=4 and all(type(x) in (bool,int,float) for x in vals),'unsupported-node-socket')
    return exact(vals)

def node_profile(data,kind):
    tree=data.node_tree
    if tree is None:return None
    need(tree.library is None and tree.override_library is None and getattr(tree,'animation_data',None)is None and
         not list(tree.keys()) and len(tree.nodes)<=2 and len(tree.links)<=1,'unsupported-node-tree')
    allowed=({'ShaderNodeBsdfPrincipled','ShaderNodeOutputMaterial'} if kind=='MATERIAL' else
             {'ShaderNodeBackground','ShaderNodeOutputWorld'})
    nodes={}
    for node in tree.nodes:
        need(node.bl_idname in allowed and node.name not in nodes and not list(node.keys()),'unsupported-node-tree')
        nodes[node.name]={'kind':node.bl_idname,'mute':node.mute,
                         'inputs':[[x.identifier,x.bl_idname,node_value(x)]for x in node.inputs]}
    need(len({v['kind']for v in nodes.values()})==len(nodes),'unsupported-node-tree')
    links=sorted([x.from_node.name,x.from_socket.identifier,x.to_node.name,x.to_socket.identifier]for x in tree.links)
    return {'nodes':nodes,'links':links}

def mesh_profile(mesh):
    info=ordinary_id(mesh)
    need(info['users']==1 and mesh.shape_keys is None and not mesh.has_custom_normals,'unsupported-mesh-storage')
    need(0<len(mesh.vertices)<=12000 and 0<len(mesh.edges)<=12000 and 0<len(mesh.polygons)<=12000 and
         len(mesh.loops)<=18000 and all(not x.hide for seq in (mesh.vertices,mesh.edges,mesh.polygons)for x in seq),
         'unsupported-or-overbudget-mesh')
    need(len(mesh.uv_layers)<=4 and len(mesh.attributes)<=48 and len(mesh.materials)<=4,'unsupported-mesh-storage')
    schema=dict(STRUCTURAL);uv_names=set()
    for uv in mesh.uv_layers:
        need(uv.name not in schema and uv.name not in uv_names,'unsupported-attribute')
        uv_names.add(uv.name);schema[uv.name]=('CORNER','FLOAT2')
        for prefix in ('.pn.','.vs.','.es.'):schema[prefix+uv.name]=('CORNER','BOOLEAN')
    counts={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    cells=0
    for attr in mesh.attributes:
        pair=(attr.domain,attr.data_type)
        # Initial generic custom scalar only, as direct witnessed POINT FLOAT
        # ProofScalar; unknown typed schema/domain is not interpreted.
        known=schema.get(attr.name)
        need((known==pair or (known is None and not attr.name.startswith('.') and pair==('POINT','FLOAT'))) and
             attr.data_type in FIELDS and len(attr.data)==counts.get(attr.domain),'unsupported-attribute')
        width={'FLOAT_VECTOR':3,'FLOAT2':2,'INT32_2D':2}.get(attr.data_type,1)
        scalar={'FLOAT_VECTOR':float,'FLOAT2':float,'FLOAT':float,'INT32_2D':int,'INT':int,'BOOLEAN':bool}[attr.data_type]
        cells+=len(attr.data)*width
        need(cells<=120000,'unsupported-or-overbudget-attributes')
        for item in attr.data:
            value=getattr(item,FIELDS[attr.data_type]);values=[value] if width==1 else list(value)
            need(len(values)==width and all(type(x)is scalar for x in values),'unsupported-attribute-row')
            if scalar is float:
                need(all(math.isfinite(x) and struct.unpack('<f',struct.pack('<f',x))[0]==x for x in values),
                     'unsupported-attribute-row')
            elif scalar is int:
                need(all(-2147483648<=x<=2147483647 for x in values),'unsupported-attribute-row')
    need(cells<=120000 and all(mesh.attributes.get(n)is not None for n in ('position','.edge_verts','.corner_vert','.corner_edge',*uv_names)),
         'unsupported-or-overbudget-attributes')
    # Initial rendered-domain proof: only nondegenerate original triangles.
    # Geometric rejection computes no stock result and edits no coordinates.
    need(all(len(f.vertices)==3 and len(set(f.vertices))==3 and all(type(i)is int and 0<=i<len(mesh.vertices)for i in f.vertices) and
             math.isfinite(f.area) and f.area>0. for f in mesh.polygons),'unsupported-triangle-surface')
    edges=[tuple(sorted(e.vertices))for e in mesh.edges];faces=[tuple(sorted(f.vertices))for f in mesh.polygons]
    need(len(set(edges))==len(edges) and all(len(set(e))==2 and all(type(i)is int and 0<=i<len(mesh.vertices)for i in e)for e in edges) and
         len(set(faces))==len(faces) and len(mesh.loops)==3*len(faces),'unsupported-triangle-incidence')
    for i,f in enumerate(mesh.polygons):
        need(f.loop_total==3 and f.loop_start==3*i,'unsupported-triangle-incidence')
        for j,index in enumerate(range(f.loop_start,f.loop_start+3)):
            loop=mesh.loops[index];a=f.vertices[j];b=f.vertices[(j+1)%3]
            need(loop.vertex_index==a and type(loop.edge_index)is int and 0<=loop.edge_index<len(edges) and
                 edges[loop.edge_index]==tuple(sorted((a,b))),'unsupported-triangle-incidence')
    return {'id':info,'vertexCount':len(mesh.vertices),'edgeCount':len(mesh.edges),'faceCount':len(mesh.polygons),'loops':len(mesh.loops),
            'typedCells':cells,'shapeKeys':False,'customNormals':False}

def resource_capture(s):
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    refs=bpy.data.user_map();need(len(refs)<=128,'inventory-budget')
    need(not len(bpy.data.libraries),'external-library')
    need(len(bpy.data.objects)<=32 and len(bpy.data.meshes)<=32 and len(bpy.data.scenes)<=8 and
         len(bpy.data.materials)<=96,'inventory-budget')
    ids={}
    for i,users in refs.items():
        kind=i.bl_rna.identifier
        need(kind in ALLOWED_IDS and i.library is None and i.override_library is None and
             getattr(i,'animation_data',None)is None,'unsupported-dependency')
        if kind in FIXED_PASSIVE:need(i.name_full in FIXED_PASSIVE[kind],'unsupported-passive-resource')
        key=kind+':'+i.name_full
        need(key not in ids and type(i.users)is int,'unsupported-id-owner')
        ids[key]={'kind':kind,'name':i.name_full,'users':i.users,'refs':sorted([x.bl_rna.identifier,x.name_full,x.user_of_id(i)]for x in users)}
    objects={};meshes={};materials={};worlds={};scenes={};collections={}
    for ob in bpy.data.objects:
        need(ob.type=='MESH'and ob.data is not None and ob.parent is None and not len(ob.constraints)and not len(ob.modifiers)and
             not len(ob.vertex_groups)and not len(ob.particle_systems)and ob.rigid_body is None and
             ob.instance_type=='NONE'and ob.instance_collection is None,'unsupported-object-storage')
        info=ordinary_id(ob);mesh=ob.data
        need(mesh in refs and set(refs[mesh])=={ob} and sum(same(o.data,mesh)for o in bpy.data.objects)==1 and
             ob in refs and len(ob.users_scene)==1 and len(ob.users_collection)==1 and bool(refs[ob]) and
             set(refs[ob])<=set([*ob.users_scene,*ob.users_collection]),'unsupported-object-owner')
        need(not any(ob.lock_location)and not any(ob.lock_rotation)and not any(ob.lock_scale) and
             ob.lock_rotation_w is False and ob.lock_rotations_4d is True,'unsupported-object-locks')
        need(all(slot.link=='DATA' and slot.material is not None for slot in ob.material_slots),'unsupported-object-material')
        need(ob.name==ob.name_full,'unsupported-object-name')
        objects[ob.name_full]={'id':info,'delta':exact([list(ob.delta_location),list(ob.delta_rotation_euler),
            list(ob.delta_rotation_quaternion),list(ob.delta_scale)]),'locks':[list(ob.lock_location),list(ob.lock_rotation),list(ob.lock_scale),
            ob.lock_rotation_w,ob.lock_rotations_4d],'mesh':mesh.name_full,'scenes':sorted(names(ob.users_scene)),
            'collections':sorted(names(ob.users_collection)),'activeMaterial':ob.active_material_index}
        meshes[mesh.name_full]=mesh_profile(mesh)
    need(set(meshes)=={x.name_full for x in bpy.data.meshes} and sum(sum(m[k]for k in ('vertexCount','edgeCount','faceCount','loops'))for m in meshes.values())<=120000 and
         sum(m['typedCells']for m in meshes.values())<=120000,'unowned-or-overbudget-mesh')
    for mat in bpy.data.materials:
        info=ordinary_id(mat);need(mat in refs and len(refs[mat])==1 and
            all(x.bl_rna.identifier=='Mesh'and x.name_full in meshes and same(bpy.data.meshes.get(x.name_full),x) for x in refs[mat]) and
            info['users']==1,'unsupported-material-owner')
        mesh=next(iter(refs[mat]))
        need(sum(same(x,mat)for x in mesh.materials)==1,'unsupported-material-owner')
        materials[mat.name_full]={'id':info,'nodes':node_profile(mat,'MATERIAL'),'diffuse':exact(list(mat.diffuse_color))}
    for world in bpy.data.worlds:
        need(world.library is None and world.override_library is None and getattr(world,'animation_data',None)is None and not list(world.keys()),
             'unsupported-world')
        worlds[world.name_full]={'users':world.users,'fake':world.use_fake_user,'nodes':node_profile(world,'WORLD')}
    for sc in bpy.data.scenes:
        need(sc.library is None and sc.override_library is None and sc.is_editable and getattr(sc,'animation_data',None)is None and
             not list(sc.keys())and len(sc.view_layers)<=4 and getattr(sc,'compositing_node_group',None)is None and
             getattr(sc,'node_tree',None)is None and sc.camera is None,'unsupported-scene')
        scenes[sc.name_full]={'world':sc.world.name_full if sc.world else None,'root':sc.collection.name_full,'camera':None,
                            'viewLayers':sorted(x.name for x in sc.view_layers)}
    for col in bpy.data.collections:
        need(col.library is None and col.override_library is None and not list(col.keys()),'unsupported-collection')
        collections[col.name_full]={'objects':sorted(names(col.objects)),'children':sorted(names(col.children)),
                                   'hideViewport':col.hide_viewport,'hideRender':col.hide_render,'hideSelect':col.hide_select}
    # Know actual current layout, not fabricated browser matrices.
    view={'workspace':workspace.name_full,'screen':screen.name_full,'scene':scene.name_full,'layer':layer.name,
          'areaOrdinal':next(i for i,x in enumerate(screen.areas)if same(x,area)),
          'regionOrdinal':next(i for i,x in enumerate(area.regions)if same(x,region)),
          'projection':rv.view_perspective,'local':False,'quad':False}
    return norm({'ids':ids,'objects':objects,'meshes':meshes,'materials':materials,'worlds':worlds,'scenes':scenes,
                 'collections':collections,'view':view})

def capture(s,req):
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    # Read-only refusal before collecting unqualified payloads.
    need(not len(bpy.data.libraries),'external-library')
    images=observe_images();need(stock_images(images),'external-image-or-unknown-image')
    with ctx.temp_override(window=win,area=area,region=region):
        native=domain(s)
        validate_domain(native,req['seed'])
    need(all(not o.hide_get(view_layer=layer)and not o.hide_viewport and not o.hide_select for o in layer.objects),'hidden-or-locked-object')
    resource=resource_capture(s);raw=raw_nonselection(s);raw['resource']=resource
    web=legacy(s)
    layer_raw=raw['scenes'][native['scene']]['layers'][native['layer']]
    need(layer_raw['active']==native['active'] and sorted(x[0]for x in layer_raw['members']if x[2]is True)==native['selected'],
         'raw-native-selection-mismatch')
    need(typed_same(web['selectableContext'],sorted(native['all'])) and all(r['kind']=='MESH'and r['hidden']is False and
         r['selectableInView']is True for r in web['rows']),'legacy-domain-mismatch')
    row={'native':native,'legacy':web,'raw':raw,'images':images}
    raw_correlates(row)
    return row

def receipt(req,before,seeded,after,*,block=None,writes=0,dispatch=0,status=None):
    return {'protocol':PROTOCOL,'role':req['role'],'requestId':req['requestId'],'operationId':req['operationId'],
            'sourceSha256':req['sourceSha256'],'runtime':list(V),'buildHash':BUILD,'action':req['action'],'seed':req['seed'],
            'block':block,'seedWrites':writes,'nativeDispatch':dispatch,'nativeStatus':status,
            'archiveWritten':False,'before':before,'seeded':seeded,'after':after}

def external_observation(s):
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    images=observe_images()
    with ctx.temp_override(window=win,area=area,region=region):
        owner(s)
        return norm({'externalLibraries':sorted([x.name_full,x.filepath]for x in bpy.data.libraries),
            'selection':{'selected':sorted(o.name_full for o in layer.objects if o.select_get(view_layer=layer)),
                         'active':layer.objects.active.name_full if layer.objects.active else None},
            'layer':layer.name,'scene':scene.name_full,'members':sorted([o.name_full,o.type]for o in layer.objects),
            'images':images})

def execute(req,pin_check):
    request(req);need(tuple(bpy.app.version)==V and bpy.app.build_hash==BUILD.encode() and bpy.app.background is True,
                       'runtime-unsupported')
    pin_check()
    # Preflight errors return no native result, and no seed/stock lookup.
    try:
        s=scope()
        if len(bpy.data.libraries):
            first=external_observation(s);second=external_observation(s)
            need(typed_same(first,second),'external-read-drift');pin_check()
            return receipt(req,first,None,second,block='external-library')
        before=capture(s,req)
    except Refused as exc:
        pin_check()
        return receipt(req,None,None,None,block=str(exc))
    ctx,win,screen,scene,layer,workspace,area,region,space,rv,overlay=s
    repeated=capture(s,req);need(typed_same(before,repeated),'baseline-drift')
    if req['role']=='OBSERVE':
        pin_check()
        return receipt(req,before,None,repeated)
    selected=set(req['seed']['selectedIds']);active=req['seed']['activeId']
    writes=0
    with ctx.temp_override(window=win,area=area,region=region):
        need(typed_same(domain(s),before['native'])and typed_same(observe_images(),before['images']),'pre-seed-drift')
        # Exact observed proven seed path: write every current actual Base
        # plus active pointer in disposable process; not in main worker.
        for o in layer.objects:
            o.select_set(o.name_full in selected,view_layer=layer);writes+=1
        layer.objects.active=layer.objects.get(active) if active is not None else None;writes+=1
    seeded=capture(s,req)
    need(seeded['native']['selected']==sorted(selected)and seeded['native']['active']==active and
         typed_same(protect(before,True),protect(seeded,True)),'seed-protected-drift')
    with ctx.temp_override(window=win,area=area,region=region):
        need(typed_same(domain(s),seeded['native'])and typed_same(observe_images(),seeded['images']),'pre-stock-drift')
        stock=bpy.ops.object.select_all
        need(stock.poll(),'stock-poll-refused')
        status=stock('EXEC_DEFAULT',action=req['action'])
    after=capture(s,req)
    name=verify_stock(req,seeded,after,status)
    need(writes==len(before['native']['all'])+1,'seed-write-count')
    pin_check()
    return receipt(req,before,seeded,after,writes=writes,dispatch=1,status=name)

def main():
    # Parent exact launch must be credential-free and isolated; script has
    # no authority to launch main, save/load another archive or retry.
    from cold_selection_contract import HEX32
    nonce=os.environ.get('MODELER_UI30_COLD_NONCE','')
    need(os.environ.get('MODELER_UI30_COLD_CHILD')=='1' and HEX32.fullmatch(nonce),'private-child-required')
    path=os.environ.get('MODELER_UI30_COLD_ARCHIVE','');sha=os.environ.get('MODELER_UI30_COLD_ARCHIVE_SHA256','')
    need(bpy.data.filepath==path,'archive-path')
    original=archive_pin(path,sha)
    req=parse_request(sys.stdin.buffer.read(MAX_REQUEST+1));need(req['sourceSha256']==sha,'archive-digest')
    def pin_check():
        need(bpy.data.filepath==path and archive_pin(path,sha)==original,'archive-pin-drift')
    result=execute(req,pin_check);pin_check()
    body=json.dumps(result,sort_keys=True,separators=(',',':'),allow_nan=False)
    need(len(body.encode('utf-8'))<=MAX_RECEIPT,'receipt-overbudget')
    print(FRAME+nonce+':'+body,flush=True)

if __name__=='__main__':
    main()

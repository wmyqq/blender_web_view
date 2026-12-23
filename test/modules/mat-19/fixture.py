"""Real native fixture and independent geometry/material order oracle (no rendering)."""
import bpy, math, json, sys
from pathlib import Path

def create(source):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def mat(name,rgb):
        m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1)
        m.use_nodes=True; m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.21,.13,.57,1)
        return m
    R=mat("R Red",(1,0,0)); G=mat("G Green",(0,1,0)); B=mat("B Blue",(0,0,1)); Y=mat("Y Yellow",(1,1,0)); C=mat("C Cyan",(0,1,1))
    def add(name,vs,faces,ids,xy,slots=(R,G,Y,Y),overrides=True):
        me=bpy.data.meshes.new(name); me.from_pydata(vs,[],faces); me.update()
        for m in slots: me.materials.append(m)
        for p,i in zip(me.polygons,ids): p.material_index=i
        ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); ob.location=(*xy,0)
        if overrides:
            ob.material_slots[0].link='OBJECT'; ob.material_slots[0].material=B
            ob.material_slots[1].link='OBJECT'; ob.material_slots[1].material=R
            assert ob.material_slots[1].material==R and me.materials[1]==G
            ob.material_slots[1].material=None
            assert ob.material_slots[1].material is None and me.materials[1]==G # authored empty override, later eval may resolve DATA
            ob.material_slots[2].link='OBJECT'; ob.material_slots[2].material=C
        return ob
    def strip(n,xy,fold=0):
        z=math.sin(fold); x=math.cos(fold)
        return add(n,[(-1,-1,0),(0,-1,0),(x,-1,z),(-1,1,0),(0,1,0),(x,1,z)],[(0,1,4,3),(1,2,5,4)],[0,1],xy)
    raw=strip('00 RAW',(0,0))
    solid=strip('01 SOLIDIFY',(-4,0)); mod=solid.modifiers.new('Shell','SOLIDIFY'); mod.thickness=.5;mod.offset=-1;mod.use_rim=True;mod.material_offset=1;mod.material_offset_rim=2
    complex_=strip('02 SOLIDIFY COMPLEX',(4,0)); mod=complex_.modifiers.new('Complex Shell','SOLIDIFY');mod.solidify_mode='NON_MANIFOLD';mod.thickness=.5;mod.offset=-1;mod.use_rim=True;mod.material_offset=1;mod.material_offset_rim=2
    tri=add('03 TRIANGULATE',[
    (-1,-1,0),(0,-1,0),(0,1,0),(-1,1,0),(.2,-1,0),(1,-1,0),(1.5,0,0),(1,1,0),(.2,1,0)],
    [(0,1,2,3),(4,5,6,7,8)],[0,2],(-4,4)); tri.modifiers.new('Triangles','TRIANGULATE')
    edge=strip('04 EDGE_SPLIT',(0,4),math.radians(52))
    m=edge.modifiers.new('Split','EDGE_SPLIT');m.use_edge_angle=True;m.use_edge_sharp=False;m.split_angle=math.radians(20)
    # The first face collapses completely. Remaining quads have independent source
    # indices and a duplicate seam; native result must not reuse raw polygon IDs.
    weld=add('05 WELD',[(0,0,0),(.001,0,0),(.001,.001,0),
    (-1,-1,0),(0,-1,0),(0,1,0),(-1,1,0),
    (0,-1,0),(1,-1,0),(1,1,0),(0,1,0)],
    [(0,1,2),(3,4,5,6),(7,8,9,10)],[3,0,2],(4,4))
    m=weld.modifiers.new('Weld','WELD');m.mode='ALL';m.merge_threshold=.01
    mixed=strip('06 MIXED',(4,-4));mixed.modifiers.new('Shell','SOLIDIFY').thickness=.2;m=mixed.modifiers.new('Mirror','MIRROR');m.use_mirror_merge=False
    # Dormant noneligible siblings don't expand evaluation admission; singleton
    # native type remains exact if caller has already produced that evaluated mesh.
    disabled=strip('07 DISABLED',(0,-4));m=disabled.modifiers.new('Dormant','SOLIDIFY');m.show_viewport=False
    def nodes(obj, instances=False):
        tree=bpy.data.node_groups.new(obj.name+' nodes','GeometryNodeTree')
        tree.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
        tree.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
        ns=tree.nodes;links=tree.links
        ni=ns.new('NodeGroupInput');no=ns.new('NodeGroupOutput')
        if instances:
            inst=ns.new('GeometryNodeInstanceOnPoints')
            cube=ns.new('GeometryNodeMeshCube')
            join=ns.new('GeometryNodeJoinGeometry')
            links.new(ni.outputs['Geometry'],inst.inputs['Points'])
            links.new(cube.outputs['Mesh'],inst.inputs['Instance'])
            links.new(ni.outputs['Geometry'],join.inputs['Geometry'])
            links.new(inst.outputs['Instances'],join.inputs['Geometry'])
            links.new(join.outputs['Geometry'],no.inputs['Geometry'])
        else:
            sorter=ns.new('GeometryNodeSortElements');sorter.domain='FACE'
            idx=ns.new('GeometryNodeInputIndex')
            neg=ns.new('ShaderNodeMath');neg.operation='MULTIPLY';neg.inputs[1].default_value=-1
            links.new(ni.outputs['Geometry'],sorter.inputs['Geometry'])
            links.new(idx.outputs['Index'],neg.inputs[0])
            links.new(neg.outputs[0],sorter.inputs['Sort Weight'])
            links.new(sorter.outputs['Geometry'],no.inputs['Geometry'])
        mod=obj.modifiers.new('Unsupported Nodes','NODES');mod.node_group=tree
    gn=strip('08 GN REORDER',(-4,-4));nodes(gn)
    inst=strip('09 GN INSTANCE',(0,8));nodes(inst,True)
    bpy.context.view_layer.objects.active=raw;raw.select_set(True)
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)

def info(o):
    me=o.data; me.calc_loop_triangles(); ss=tuple(o.material_slots);ds=tuple(me.materials)
    assert len(ss)==len(ds)
    effective=[((slot.material if slot.link=='OBJECT' else None) or ds[i]) for i,slot in enumerate(ss)]
    rgb=lambda mat:list(mat.diffuse_color[:3]) if mat else [0.800000011920929]*3
    return dict(count=[len(me.vertices),len(me.edges),len(me.polygons)],vertices=[[round(float(x),7) for x in v.co] for v in me.vertices],
      edges=[list(e.vertices) for e in me.edges],faces=[list(p.vertices) for p in me.polygons],
      tri=[[*t.vertices, t.polygon_index] for t in me.loop_triangles],indices=[p.material_index for p in me.polygons],
      slots=[[slot.link,slot.material.name if slot.material else None,ds[i].name if ds[i] else None] for i,slot in enumerate(ss)],
      rgb=[rgb(effective[p.material_index]) for p in me.polygons])
def inspect(out):
    dg=bpy.context.evaluated_depsgraph_get()
    oracle={}
    for o in sorted(bpy.context.view_layer.objects,key=lambda x:x.name):
        if o.type != 'MESH':
            continue
        ev=o.evaluated_get(dg)
        assert ev.original==o and ev.is_evaluated and ev.type=='MESH'
        oracle[o.name]={'raw':info(o),'eval':info(ev),
            'modifiers':[{'name':m.name,'type':m.type,'show':m.show_viewport,
                **({'materialOffset':m.material_offset,'rimOffset':m.material_offset_rim,
                    'mode':m.solidify_mode,'thickness':m.thickness,'offset':m.offset,
                    'rim':m.use_rim} if m.type=='SOLIDIFY' else {})}
                for m in o.modifiers]}
    assert sorted(oracle['01 SOLIDIFY']['eval']['indices'])==sorted(oracle['02 SOLIDIFY COMPLEX']['eval']['indices'])==[0,1,1,2,2,2,2,3,3,3]
    assert oracle['04 EDGE_SPLIT']['eval']['count']==[8,8,2]
    assert oracle['05 WELD']['raw']['indices']==[3,0,2]
    assert sorted(oracle['05 WELD']['eval']['indices'])==[0,2]
    assert oracle['03 TRIANGULATE']['eval']['indices'].count(0)==2
    assert oracle['03 TRIANGULATE']['eval']['indices'].count(2)==3
    assert oracle['01 SOLIDIFY']['eval']['slots'][1][0]=='OBJECT'
    assert oracle['01 SOLIDIFY']['eval']['slots'][1][2]=='G Green'
    assert oracle['08 GN REORDER']['eval']['indices']==[1,0]
    assert any(i.is_instance and i.parent and i.parent.original.name=='09 GN INSTANCE' for i in dg.object_instances)
    selection={'active':bpy.context.view_layer.objects.active.name,
               'selected':[o.name for o in bpy.context.view_layer.objects if o.select_get()]}
    out.write_text(json.dumps({'mesh':oracle,'selection':selection,'frame':bpy.context.scene.frame_current}))
    print('MAT19_ORACLE_PASS')

args=sys.argv[sys.argv.index('--')+1:]
if args[0]=='create':
    create(Path(args[1]))
    print('MAT19_FIXTURE_PASS')
elif args[0]=='inspect':
    inspect(Path(args[1]))
else:
    raise ValueError('unknown native fixture mode')

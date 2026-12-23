import bpy, json, math, os, pathlib, sys
from mathutils import Vector
H=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(n, v):
    m=bpy.data.materials.new(n)
    m.diffuse_color=(*v,1)
    m.use_nodes=True
    m.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(.33,.12,.77,1)
    return m
r=material('R RED',(1,0,0))
g=material('G GREEN',(0,1,0))
b=material('B BLUE',(0,0,1))
y=material('Y YELLOW',(1,1,0))
c=material('C CYAN',(0,1,1))
def link(n,me):
    o=bpy.data.objects.new(n,me)
    bpy.context.collection.objects.link(o)
    return o
def plane(n, location, slots=(r,g), slotp=(0,1), obj_override=True):
    me=bpy.data.meshes.new(n)
    vs=[(-1,-1,0),(0,-1,0),(1,-1,0),(-1,1,0),(0,1,0),(1,1,0)]
    me.from_pydata(vs,[],((0,1,4,3),(1,2,5,4)))
    for m in slots: me.materials.append(m)
    for p,i in zip(me.polygons,slotp):p.material_index=i
    o=link(n,me);o.location=location
    if obj_override:
        o.material_slots[0].link="OBJECT";o.material_slots[0].material=b
    return o
def setup_nodes(o, *, do_material=None, sort=False, instance=False, only_slot=None):
    tree=bpy.data.node_groups.new(o.name+"_nodes","GeometryNodeTree")
    tree.interface.new_socket(name="Geometry",in_out="INPUT",socket_type="NodeSocketGeometry")
    tree.interface.new_socket(name="Geometry",in_out="OUTPUT",socket_type="NodeSocketGeometry")
    nodes=tree.nodes;use=tree.links
    ni=nodes.new("NodeGroupInput"); no=nodes.new("NodeGroupOutput")
    src=ni.outputs["Geometry"]
    if do_material:
        s=nodes.new("GeometryNodeSetMaterial");s.inputs["Material"].default_value=do_material
        use.new(src,s.inputs["Geometry"]); src=s.outputs["Geometry"]
        if only_slot is not None:
            i=nodes.new("GeometryNodeInputMaterialIndex")
            comp=nodes.new("FunctionNodeCompare"); comp.data_type="INT";comp.operation="EQUAL"
            comp.inputs[3].default_value=only_slot
            use.new(i.outputs["Material Index"],comp.inputs[2])
            use.new(comp.outputs["Result"],s.inputs["Selection"])
    if sort:
        nd=nodes.new("GeometryNodeSortElements");nd.domain="FACE";use.new(src,nd.inputs["Geometry"])
        idx=nodes.new("GeometryNodeInputIndex")
        neg=nodes.new("ShaderNodeMath");neg.operation="MULTIPLY";neg.inputs[1].default_value=-1
        use.new(idx.outputs["Index"],neg.inputs[0]);use.new(neg.outputs[0],nd.inputs["Sort Weight"])
        src=nd.outputs["Geometry"]
    if instance:
        inst=nodes.new("GeometryNodeInstanceOnPoints");use.new(src,inst.inputs["Points"])
        cub=nodes.new("GeometryNodeMeshCube")
        use.new(cub.outputs["Mesh"],inst.inputs["Instance"])
        j=nodes.new("GeometryNodeJoinGeometry")
        use.new(src,j.inputs[0]);use.new(inst.outputs["Instances"],j.inputs[0])
        src=j.outputs["Geometry"]
    use.new(src,no.inputs["Geometry"])
    m=o.modifiers.new("Nodes","NODES");m.node_group=tree
    return m

cases={}
x=plane("00 RAW",(0,0,0));cases[x.name]=x
x=plane("01 MIRROR",(-3,0,0));m=x.modifiers.new("mirror","MIRROR");m.use_mirror_merge=False;cases[x.name]=x
x=plane("02 ARRAY",(3,0,0));m=x.modifiers.new("array","ARRAY");m.count=2;cases[x.name]=x
x=plane("03 SUBSURF",(-3,-3,0));m=x.modifiers.new("sub","SUBSURF");m.levels=1;m.render_levels=1;m.subdivision_type="SIMPLE";cases[x.name]=x
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,-3,0))
x=bpy.context.object;x.name="04 BEVEL";x.data.materials.append(r);x.data.materials.append(g);x.data.materials.append(y)
x.material_slots[0].link="OBJECT";x.material_slots[0].material=b
x.material_slots[2].link="OBJECT";x.material_slots[2].material=c
m=x.modifiers.new("bevel","BEVEL");m.width=.28;m.material=2;m.segments=2;cases[x.name]=x
x=plane("05 GN SET",(3,-3,0));setup_nodes(x,do_material=y,only_slot=1);cases[x.name]=x
x=plane("06 GN REORDER",(-3,3,0));setup_nodes(x,sort=True);cases[x.name]=x
x=plane("07 GN SET REORDER",(0,3,0));setup_nodes(x,do_material=y,sort=True,only_slot=1);cases[x.name]=x
x=plane("08 GN INSTANCE",(3,3,0));setup_nodes(x,do_material=y,instance=True);cases[x.name]=x
x=plane("09 EMPTY",(-6,0,0),slots=(r,None),obj_override=False);cases[x.name]=x
x=plane("10 GN OVR NULL",(-6,-3,0),slots=(r,g),obj_override=False);x.material_slots[0].link="OBJECT";x.material_slots[0].material=None;setup_nodes(x,do_material=y,only_slot=1);cases[x.name]=x
x=plane("11 GN NO SOURCE SLOTS",(-6,3,0),slots=(),slotp=(0,0),obj_override=False);setup_nodes(x,do_material=y);cases[x.name]=x

def short(m):
    return None if m is None else (m.name[:1], list(m.diffuse_color[:3]),bool(m.is_evaluated))
def info(o):
    me=o.data
    ids=me.attributes.get('material_index')
    idx=None if ids is None else [a.value for a in ids.data]
    ss=len(o.material_slots); ds=len(me.materials)
    rows=[]
    for i in range(ss):
        s=o.material_slots[i]
        rows.append((s.link,short(s.material),s.slot_index))
    return {"domain":[o.is_evaluated,me.is_evaluated],
        "mesh":hex(me.as_pointer()),"counts":[ss,ds],"data":[short(x) for x in me.materials],"object":rows,
        "indices":idx,"faces":[[list(p.center),p.material_index] for p in me.polygons]}

def snapshot(dg):
    for name,o in cases.items():
        eo=o.evaluated_get(dg)
        print("CASE",name,"\nRAW",json.dumps(info(o)),"\nEVAL",json.dumps(info(eo)))
    instances=[]
    for esc in dg.object_instances:
        if esc.is_instance:
            instances.append((esc.parent.original.name if esc.parent is not None else None,esc.object.type))
    print("INSTANCES",instances)

if os.getenv("MAT13_RENDER")=="1":
    s=bpy.context.scene
    s.render.engine='BLENDER_WORKBENCH'
    prefs=s.display.shading
    prefs.light='FLAT';prefs.color_type='MATERIAL';prefs.show_shadows=False
    prefs.show_cavity=False;prefs.show_specular_highlight=False;prefs.show_object_outline=False
    s.display.render_aa='OFF'
    s.view_settings.view_transform='Standard'
    s.view_settings.look='None'
    s.view_settings.exposure=0;s.view_settings.gamma=1
    s.render.resolution_x=700;s.render.resolution_y=500;s.render.resolution_percentage=100
    bpy.ops.object.camera_add(location=(-1,0,15))
    s.camera=bpy.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=14
    s.render.filepath=str(H/"workbench.png")
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
snapshot(dg)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)
if os.getenv("MAT13_RENDER")=="1":
    bpy.ops.render.render(write_still=True)

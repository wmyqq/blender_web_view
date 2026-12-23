"""Visual-only MAT-05 candidate fixture; not a project production asset."""
import bpy, os, sys
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, rgba):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba
    m.use_nodes=True
    m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.8,.025,.73,1)
    return m

navy=material('深黑蓝 · 外壳',(0.055,.09,.14,1))
gold=material('沙黄 · 面盖',(.63,.37,.13,1))
teal=material('青蓝 · 槽底',(.05,.59,.67,.38))
red=material('暖橙 · 对象覆盖',(.85,.145,.06,1))
v=[]; faces=[]; slots=[]
def addbox(x,y,z,a,b,c,slot, top=None):
    i=len(v)
    v.extend(((x,y,z),(a,y,z),(a,b,z),(x,b,z),(x,y,c),(a,y,c),(a,b,c),(x,b,c)))
    for j,f in enumerate(((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))):
        faces.append(tuple(i+p for p in f));slots.append(top if j==1 and top is not None else slot)
addbox(-1.7,-.72,-.45,1.7,.72,.35,0,1)
addbox(-1.43,-.64,.35,-.28,.64,.55,1)
addbox(.20,-.64,.35,1.43,.64,.56,1,2)
addbox(-.11,-.69,.35,.09,.69,.58,0)
mesh=bpy.data.meshes.new('四块低模模块原始网格')
mesh.from_pydata(v,[],faces)
mesh.update()
for m in (navy,gold,teal,None):
    mesh.materials.append(m)
for polygon,i in zip(mesh.polygons,slots,strict=True):polygon.material_index=i
# Authored invalid raw values are kept but Workbench resolves the last slot.
# All other colors remain balanced and clear in an overhead camera view.
mesh.attributes['material_index'].data[2].value=40000

def add(name,loc,mesh):
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob);ob.location=loc;return ob
a=add('MAT05 · 当前原始外壳',(0,0,0),mesh)
a.material_slots[2].link='OBJECT';a.material_slots[2].material=None
a.active_material_index=2
b=add('MAT05 · 共享网格对象覆色',(0,2.7,0),mesh)
b.material_slots[1].link='OBJECT';b.material_slots[1].material=red
c=add('MAT05 · 评估网格灰回退',(5,0,0),mesh.copy())
c.modifiers.new('独立镜像示例','MIRROR')
bpy.context.view_layer.objects.active=a
a.select_set(True)
if os.environ.get("MAT12_BUDGET_FIXTURE")=="1":
    # Each mesh is tiny, but a deliberately large slot table can exceed the
    # scene's material budget before the unchanged context geometry cap.
    for i,(name,count) in enumerate((
        ("MAT12 · 1 slots112",112),("MAT12 · 2 slots112",112),
        ("MAT12 · 3 slots40 灰回退",40),("MAT12 · 4 slots2 仍着色",2),
    )):
        tile=bpy.data.meshes.new(name)
        tile.from_pydata(((-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)),(),((0,1,2),(0,2,3)))
        for j in range(count):
            tile.materials.append(navy if j%2==0 else gold)
        tile.polygons[1].material_index=1
        add(name,(i*2.4,5,0),tile)
    hidden=add("MAT12 · 隐藏",(-3,0,0),mesh)
    hidden.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])

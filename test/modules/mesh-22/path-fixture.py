"""Synthetic matrices for native straight Knife path and archive verification."""
import bpy,math,os,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'mesh-21'))
import knife_uv53_fixture as compat
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[bpy.data.materials.new(name) for name in ("Path blue","Path gold","Path teal")]
for m,c in zip(mats,((.04,.22,.65,1),(.64,.33,.09,1),(.07,.58,.61,1))):m.diffuse_color=c

def strip(name,cols,*,offset=0,fold=False,author=True):
    coords=[(x,y,.8 if fold and i in (0,len(cols)-1) else 0) for i,x in enumerate(cols) for y in (0,2)]
    faces=[(2*i,2*i+2,2*i+3,2*i+1) for i in range(len(cols)-1)]
    me=bpy.data.meshes.new(name);me.from_pydata(coords,(),faces)
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.location.y=offset
    if author:
        for m in mats:me.materials.append(m)
        tag=me.attributes.new('path_face_source','INT','FACE')
        for i,p in enumerate(me.polygons):
            p.material_index=i%3;p.use_smooth=False;tag.data[i].value=478+i
        me.uv_layers.new(name="Path main UV");me.uv_layers.new(name="Path seam UV")
        me.uv_layers.active_index=1;me.uv_layers[0].active_render=True
        for k,name in enumerate(tuple(u.name for u in me.uv_layers)):
            uv=me.uv_layers[name]
            if compat.IS_53:compat.pin(me,name)
            for p in me.polygons:
                off=4*p.index+2*k
                for i in p.loop_indices:
                    vertex=me.loops[i].vertex_index;x,y,z=me.vertices[vertex].co
                    coord=(.23*x+.11*y+off,.27*y-.04*x-off)
                    if compat.IS_53:
                        me.attributes[name].data[i].vector=coord
                        me.attributes['.pn.'+name].data[i].value=vertex%3==2
                    else:
                        uv.uv[i].vector=coord
                        uv.pin[i].value=vertex%3==2
        if compat.IS_53:compat.clear(me)
        point=me.color_attributes.new(name='Path Point',type='FLOAT_COLOR',domain='POINT')
        corner=me.color_attributes.new(name='Path Corner',type='BYTE_COLOR',domain='CORNER')
        for i,v in enumerate(me.vertices):
            x,y,_=v.co;point.data[i].color=(.35+x*.025,.13+y*.11,.2,.8)
        for p in me.polygons:
            for i in p.loop_indices:
                corner.data[i].color_srgb=(.12+(.15*p.index)%0.75,.3,.16,.84)
        me.color_attributes.active_color=corner
        me.color_attributes.render_color_index=next(i for i,c in enumerate(me.color_attributes) if c.name==point.name)
        me.color_attributes.default_color_name=point.name
        me.polygons[0].select=True
        generic=me.attributes.new('Path focus','FLOAT','EDGE')
        me.attributes.active=generic
        for e in me.edges:
            x0=me.vertices[e.vertices[0]].co.x
            x1=me.vertices[e.vertices[1]].co.x
            if abs(x0-x1)<1e-6 and min(cols)<x0<max(cols):e.use_seam=True;e.use_edge_sharp=True
    return ob

two=strip("Path · 两面",(0,2,4))
visual=os.environ.get("MESH22_VISUAL_ONLY","")
if visual!="two":
    three=strip("Path · 三面与邻面",(-2,0,2,4,6,8),offset=5,fold=True)
    eight=strip("Path · 八面",tuple(range(9)),offset=10)
    if compat.IS_53:compat.shared(three.data,'empty')
if not visual:
    a=strip("Path · 隐面",(0,2,4),offset=15,author=False);a.data.polygons[1].hide=True
    a=strip("Path · 折面",(0,2,4),offset=20,author=False)
    for i in (4,5):a.data.vertices[i].co.z=.3
    a=strip("Path · 隐邻面边",(-2,0,2,4,6,8),offset=25,author=False)
    next(e for e in a.data.edges if set(e.vertices)=={0,1}).hide=True
    a=strip("Path · 大于上限",tuple(range(10)),offset=30,author=False)
    a=strip("Path · 修改器",(0,2,4),offset=35,author=False);a.modifiers.new("Mirror","MIRROR")
    a=strip("Path · 非法材质",(0,2,4,6),offset=40)
    a.data.attributes['material_index'].data[2].value=65536
    a=strip("Path · 自定义角法线",(0,2,4),offset=45,author=False)
    a.data.normals_split_custom_set([(.1,.1,math.sqrt(.98)) for _ in a.data.loops])
    locked=bpy.data.collections.new("Path unselectable")
    bpy.context.scene.collection.children.link(locked)
    a=strip("Path · 集合锁",(0,2,4),offset=50,author=False)
    bpy.context.collection.objects.unlink(a);locked.objects.link(a);locked.hide_select=True
    a=strip("Path · 顶点路线",(0,2,4),offset=55,author=False)
if compat.IS_53 and not visual:compat.clone_variants(two,'Path53 · ')
print('MESH22_VERSION '+'.'.join(map(str,bpy.app.version)))
bpy.context.view_layer.objects.active=two;two.select_set(True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1],compress=True)

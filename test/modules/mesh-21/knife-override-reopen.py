import bpy
ob_override=bpy.data.objects["Knife · 覆写 Object"]
linked=bpy.data.objects["Knife · 本地对象绑定链接 Mesh"]
assert ob_override.library is None and ob_override.override_library is not None
assert linked.data.library is not None
if bpy.app.version==(5,3,1):
    linked_obj=bpy.data.objects["Knife source Object"]
    assert linked_obj.library is not None
    protected=(ob_override,linked,linked_obj)
else:
    local=bpy.data.objects["Knife · 本地对象绑定覆写 Mesh"]
    assert local.library is None and local.override_library is None
    assert local.data.library is None and local.data.override_library is not None
    assert local.data.is_editable and local.is_editable
    assert local.data.users==1
    protected=(local,ob_override,linked)
original=((0,2,3,1),(2,4,5,3))
for ob in protected:
    assert (len(ob.data.vertices),len(ob.data.edges),len(ob.data.polygons))==(6,7,2)
    assert tuple(tuple(p.vertices) for p in ob.data.polygons)==original
chord=bpy.data.objects["Knife · 普通单面"]
assert (len(chord.data.vertices),len(chord.data.edges),len(chord.data.polygons))==(6,8,3)
path=bpy.data.objects["Knife · 普通跨面"]
import os
if os.environ.get("KNIFE_SCOPE_PATH")=="1":
    assert (len(path.data.vertices),len(path.data.edges),len(path.data.polygons))==(9,12,4)
else:
    assert (len(path.data.vertices),len(path.data.edges),len(path.data.polygons))==(6,7,2)
if bpy.app.version==(5,3,1):
    for ob in (chord,path):
        assert not ob.data.uv_layers
        assert not any(ob.data.attributes.get(n)for n in ('.uv_select_vert','.uv_select_edge','.uv_select_face'))
print("KNIFE_SCOPE_ARCHIVE_PASS",bpy.app.version_string)

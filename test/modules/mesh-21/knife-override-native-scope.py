"""Call the production scope against real native override/evaluated IDs."""
from pathlib import Path
import bpy,sys
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"server/modules/mesh-21"))
from knife_segment import knife_block
def legacy_editable(ob):
    return (ob.library is None and ob.data.library is None and ob.data.users==1
            and not ob.data.shape_keys and not ob.override_library)
def guard(ob,edit=legacy_editable):
    return knife_block(ob,editable=edit,selectable=True,limit=30000)
if bpy.app.version==(5,3,1):
    over=bpy.data.objects["Knife · 覆写 Object"]
    assert over.library is None and over.override_library
    assert "库覆写" in guard(over,lambda _:True)
    names=("Knife · 覆写 Object","Knife · 本地对象绑定链接 Mesh","Knife source Object")
else:
    local_override=bpy.data.objects["Knife · 本地对象绑定覆写 Mesh"]
    assert legacy_editable(local_override) and local_override.data.override_library
    assert "库覆写" in guard(local_override)
    names=("Knife · 覆写 Object","Knife · 本地对象绑定链接 Mesh")
for name in names:
    assert "库覆写" in guard(bpy.data.objects[name])
normal=bpy.data.objects["Knife · 普通单面"]
assert guard(normal) is None
e=normal.evaluated_get(bpy.context.evaluated_depsgraph_get())
assert e.is_evaluated and "评估数据" in guard(e,lambda ob:True)
print("KNIFE_SCOPE_NATIVE_OWNER_PASS",bpy.app.version_string,
      "evaluated/runtime flags",e.is_evaluated,e.is_runtime_data,e.data.is_runtime_data)

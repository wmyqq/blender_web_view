"""Native CORE-11 fixture; tests the actual existing worker editable predicate."""
import ast
import os
from pathlib import Path
import sys
import tempfile

import bpy

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
if not (ROOT/"server"/"worker.py").exists():
    ROOT=HERE.parents[1]/"core10"
WORKER=ROOT/"server"/"worker.py"
sys.path.insert(0,str(HERE))
sys.path.insert(0,str(ROOT/"server"/"modules"/"core-11"))
from mesh_write_diagnostic import mesh_write_block
# Do not import the worker's RPC loop or retype the production permission.
tree=ast.parse(WORKER.read_text(),filename=str(WORKER))
wanted={"editable","shared_transform_allowed"}
funcs=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in wanted]
assert {n.name for n in funcs}==wanted
env={"bpy":bpy}
exec(compile(ast.Module(body=funcs,type_ignores=[]),str(WORKER),"exec"),env)
editable=env["editable"]
shared_transform_allowed=env["shared_transform_allowed"]


def primitive(name,mesh=None):
    if mesh is None:
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[],[(0,1,2,3)])
        mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def freeze(ob):
    m=ob.data
    return (ob.name,m.name,ob.as_pointer(),m.as_pointer(),ob.library,ob.override_library,
            m.library,m.override_library,m.users,m.use_fake_user,bool(m.shape_keys),
            ob.select_get(),ob.hide_get(),ob.hide_select,ob.mode,
            tuple(tuple(v.co) for v in m.vertices),tuple(tuple(p.vertices) for p in m.polygons),
            tuple((a.name,a.data_type,a.domain) for a in m.attributes),
            bpy.context.view_layer.objects.active,tuple(bpy.context.selected_objects))


def reason(ob,*,preview=False,too_large=False):
    before=freeze(ob)
    result=mesh_write_block(ob,editable=editable,preview=preview,too_large=too_large)
    assert freeze(ob)==before
    assert (result is None)==(not preview and bool(editable(ob)) and not too_large)
    return result


def local_scope():
    local=primitive("Ordinary local source")
    bpy.context.view_layer.objects.active=local;local.select_set(True)
    assert editable(local) and reason(local) is None
    assert "预览" in reason(local,preview=True)
    assert "上限" in reason(local,too_large=True)
    # Core10's generic editable is not a per-operation or viewport selection gate.
    local.hide_set(True)
    local.hide_select=True
    assert editable(local) and reason(local) is None
    local.hide_set(False);local.hide_select=False
    local.modifiers.new("Read only diagnosis does not broaden existing permission","BEVEL")
    assert editable(local) and reason(local) is None
    local.modifiers.clear()
    assert "预览" in mesh_write_block(None,editable=lambda _:1/0,preview=True)
    assert "没有" in mesh_write_block(None,editable=lambda _:False)
    local.data.use_fake_user=True
    assert local.data.users==2 and not editable(local)
    text=reason(local)
    assert "Fake User" in text and "多个数据用户" not in text
    assert not shared_transform_allowed(local)
    local.data.use_fake_user=False
    assert reason(local) is None
    twin=primitive("Second object shares source",local.data)
    assert local.data.users==2 and not editable(local)
    assert shared_transform_allowed(local) and shared_transform_allowed(twin)
    text=reason(local)
    assert "多个数据用户（2 个" in text and "对象共享" not in text
    local.data.use_fake_user=True
    assert local.data.users==3 and shared_transform_allowed(local)
    assert "多个数据用户（2 个" in reason(local)
    local.data.use_fake_user=False
    local.shape_key_add(name="Existing native Basis")
    assert "形态键" in reason(local) and "形态键" in reason(twin)
    assert not shared_transform_allowed(local)
    big=primitive("Native over-budget isolated mesh")
    big.data.clear_geometry()
    big.data.from_pydata([(i,0,0) for i in range(30001)],[],[])
    assert editable(big) and reason(big,too_large=len(big.data.vertices)>30000)
    # Preserve reason even if an authoritative future predicate acquires an
    # additional condition unknown to this diagnostic implementation.
    assert "几何写入条件" in mesh_write_block(big,editable=lambda _: False)


def library_scope():
    with tempfile.TemporaryDirectory(prefix="core11-library-") as temp:
        lib=Path(temp)/"native-library.blend"
        source=primitive("Original referenced object")
        data=source.data; data_name=data.name
        bpy.data.libraries.write(str(lib),{source})
        bpy.data.objects.remove(source,do_unlink=True)
        bpy.data.meshes.remove(data,do_unlink=False)
        with bpy.data.libraries.load(str(lib),link=True,relative=False) as (_src,to):
            to.objects=["Original referenced object"]
            to.meshes=[data_name]
        linked_ob=to.objects[0]; linked_me=to.meshes[0]
        bpy.context.scene.collection.objects.link(linked_ob)
        linked_target=primitive("Local Object on linked Mesh",linked_me)
        mesh_override=linked_me.override_create(remap_local_usages=False)
        override_mesh_target=primitive("Local Object on Mesh override",mesh_override)
        override_ob=linked_ob.override_create(remap_local_usages=False)
        override_ob.name="True Object override"
        bpy.context.scene.collection.objects.link(override_ob)
        plain=primitive("Plain local after link",linked_me.copy())
        bpy.context.view_layer.objects.active=plain
        plain.select_set(True)
        bpy.context.view_layer.update()
        assert reason(plain) is None
        linked_text=reason(linked_ob)
        assert "对象是外部库链接" in linked_text
        assert "网格数据是外部库链接" in reason(linked_target)
        assert "对象是外部库链接" not in reason(linked_target)
        assert override_mesh_target.data.is_editable and override_mesh_target.data.users==1
        text=reason(override_mesh_target)
        assert "网格数据是库覆盖" in text and "重新打开" in text
        assert "对象是库覆盖" not in text
        assert "对象是库覆盖" in reason(override_ob)
        archive=Path(temp)/"source.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(archive),copy=True,relative_remap=False)
        payload=archive.read_bytes();library=lib.read_bytes()
        names=[linked_ob.name,linked_target.name,override_mesh_target.name,override_ob.name,plain.name]
        expected=[reason(x) for x in (linked_ob,linked_target,override_mesh_target,override_ob,plain)]
        bpy.ops.wm.open_mainfile(filepath=str(archive),load_ui=False,use_scripts=False)
        assert [reason(bpy.data.objects[n]) for n in names]==expected
        assert archive.read_bytes()==payload and lib.read_bytes()==library

if __name__=="__main__":
    case=os.environ["CORE11_CASE"]
    {"local":local_scope,"library":library_scope}[case]()
    print("CORE11_DIAGNOSTIC_PASS",case)

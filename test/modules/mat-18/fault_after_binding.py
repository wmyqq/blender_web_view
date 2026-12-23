# Test-only instrumentation appended to a disposable copy of the native module.
# The actual original allocation, shader setup, and assignment still execute.
_test_fault_name = "MAT18 induced fault after native pointer"


class _Mat18InjectedAfterSlotWrite(RuntimeError):
    pass


_test_original_set_slot = _set_slot
_test_original_create_bind = create_bind_material_slot


def _set_slot(obj, index, material):
    _test_original_set_slot(obj,index,material)
    if material.name == _test_fault_name:
        assert obj.data.materials[index] == material
        assert material.users == 1
        assert bpy.data.user_map(subset={material})[material] == {obj.data}
        raise _Mat18InjectedAfterSlotWrite("fault after confirmed original RNA pointer write")


def create_bind_material_slot(obj,data,limit,*,material_slot_state):
    if data.get("name") != _test_fault_name:
        return _test_original_create_bind(obj,data,limit,material_slot_state=material_slot_state)
    before={m:m.users for m in bpy.data.materials}
    old=material_slot_state(obj)
    mesh=obj.data
    try:
        return _test_original_create_bind(obj,data,limit,material_slot_state=material_slot_state)
    except _Mat18InjectedAfterSlotWrite as error:
        # This runs before server/index.mjs can recover by loading the old
        # archive. It independently witnesses in-process cleanup, not merely
        # absence of an orphan in a file that was never committed.
        assert {m:m.users for m in bpy.data.materials} == before
        assert bpy.data.materials.get(_test_fault_name) is None
        assert obj.data == mesh
        assert obj.data.materials[data["index"]] is None
        assert material_slot_state(obj) == old
        raise ValueError("MAT18 confirmed native pointer cleared and new ID removed before worker recovery") from error

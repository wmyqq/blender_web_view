"""CORE-11: describe existing geometry write restrictions; never authorize or mutate."""
from typing import Callable


def mesh_write_block(obj, *, editable: Callable, preview=False, too_large=False):
    """Return snapshot reason; the current backend predicate is the sole authority.

    This does not decide transform, object visibility, shared-copy or per-tool
    permissions. It is safe to use on original ID metadata without evaluation.
    """
    if preview:
        return "时间轴预览帧只读，请返回存档帧后再编辑原始网格。"
    if obj is None or obj.type != "MESH" or obj.data is None:
        return "当前没有可编辑的原始网格。"
    if editable(obj):
        return "原始网格超出当前几何编辑上限。" if too_large else None
    mesh=obj.data
    reasons=[]
    if obj.library is not None:
        reasons.append("对象是外部库链接，当前不能编辑其原始几何")
    elif obj.override_library is not None:
        reasons.append("对象是库覆盖（Library Override），当前工具不支持其原始几何写入")
    if mesh.library is not None:
        reasons.append("网格数据是外部库链接，当前不能写入原始几何")
    elif mesh.override_library is not None:
        reasons.append("网格数据是库覆盖（Library Override）；重新打开 Blender 档案时，覆盖网格的几何修改可能被库参考数据恢复，当前仅供检查")
    users=mesh.users
    fake=bool(mesh.use_fake_user)
    if users != 1:
        counted=users-int(fake)
        if users > 1 and counted > 1:
            reasons.append(f"原始网格具有多个数据用户（{counted} 个，不含保留用户），当前几何编辑要求单用户")
        elif fake and counted == 1:
            reasons.append("原始网格具有保留用户（Fake User）标记；即使只有一个实际数据用户，当前几何写入仍要求原生用户数等于 1")
        else:
            reasons.append("原始网格原生用户数不满足当前单用户写入条件")
    if mesh.shape_keys:
        reasons.append("原始网格包含形态键（Shape Keys），当前工具不能安全写入其几何")
    if too_large:
        reasons.append("原始网格超出当前几何编辑上限")
    if not reasons:
        reasons.append("当前原始网格不满足几何写入条件")
    return "；".join(reasons)+"。"

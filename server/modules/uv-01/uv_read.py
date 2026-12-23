"""Bounded read-only access to Blender's original UV corner layers."""
import math

MAX_UV_MAPS = 64


def _exact_name(name):
    if type(name) is not str or not name or "\x00" in name or len(name) > 63:
        return False
    try:
        return len(name.encode("utf-8")) <= 63
    except UnicodeEncodeError:
        return False


def _blocked(reason):
    return {"maps": [], "active": None, "block": reason}


def uv_metadata(obj, loop_limit):
    """Cheap per-snapshot metadata; does not touch UV coordinates or change map selection."""
    if obj is None or obj.type != "MESH" or obj.is_evaluated:
        return _blocked("当前没有原始网格可读取 UV")
    if not obj.visible_get():
        return _blocked("当前网格不可见")
    if obj.mode != "OBJECT":
        return _blocked("Blender 原生编辑模式的 UV 尚未同步")
    mesh = obj.data
    if len(mesh.loops) > loop_limit or len(mesh.polygons) > loop_limit:
        return _blocked("网格超过 UV 布局读取上限")
    layers = mesh.uv_layers
    if len(layers) > MAX_UV_MAPS:
        return _blocked("UV 图层数量超过 64 个上限")
    try:
        names = [item.name for item in layers]
        active_layer = layers.active
        active = active_layer.name if active_layer else None
    except UnicodeError:
        return _blocked("原生 UV 图层名称无效")
    if not names:
        return _blocked("网格没有 UV 图层")
    if any(not _exact_name(name) for name in names) or len(set(names)) != len(names):
        return _blocked("原生 UV 图层名称无效")
    if active is not None and active not in names:
        return _blocked("原生活动 UV 图层无效")
    return {"maps": names, "active": active, "block": None}


def read_uv_layout(obj, map_name, loop_limit, *, include_pins=False):
    """Read a single original UV layer, with native face IDs and corner order."""
    if not _exact_name(map_name):
        raise ValueError("UV 图层名称无效")
    info = uv_metadata(obj, loop_limit)
    if info["block"] is not None:
        raise ValueError(info["block"])
    if map_name not in info["maps"]:
        raise ValueError("找不到指定 UV 图层")
    mesh = obj.data
    layer = mesh.uv_layers.get(map_name)
    if layer is None or layer.name != map_name:
        raise ValueError("找不到指定 UV 图层")
    loops = len(mesh.loops)
    coords = layer.uv
    if len(coords) != loops:
        raise ValueError("UV 角点数据与网格拓扑不一致")
    # Pin overlay is an explicit opt-in; old layout clients receive the
    # exact original response. The specialized UV pin getter lazily creates
    # missing flags, so inspect only the existing typed corner attribute.
    pin = None
    pin_warning = None
    if include_pins:
        key = ".pn." + map_name
        attr = mesh.attributes.get(key)
        if attr is not None:
            if (attr.name == key and attr.domain == "CORNER"
                    and attr.data_type == "BOOLEAN" and len(attr.data) == loops):
                pin = attr.data
            else:
                pin_warning = "原生 UV 固定点属性的类型或域无效，未显示固定点"
    faces = []
    for f in mesh.polygons:
        if f.hide:
            continue
        start, count = f.loop_start, f.loop_total
        if start < 0 or count < 3 or start + count > loops:
            raise ValueError("UV 角点数据与网格拓扑不一致")
        uv = []
        for j in range(start, start + count):
            u, v = coords[j].vector
            if not math.isfinite(u) or not math.isfinite(v):
                raise ValueError("UV 图层存在非有限坐标，未返回布局")
            uv.append([u, v])
        row = {"id": f.index, "uv": uv}
        if pin is not None:
            row["pinned"] = [bool(pin[j].value) for j in range(start, start + count)]
        faces.append(row)
    result = {"map": map_name, "faces": faces}
    if pin_warning is not None:
        result["pinWarning"] = pin_warning
    return result

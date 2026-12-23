"""Read-only, original mesh-object material slot metadata (MAT-01 draft)."""
import math


MAX_MATERIAL_SLOTS = 128


def _blocked(reason):
    return {"slots": [], "activeIndex": None, "block": reason}


def _name(material):
    name = material.name
    if type(name) is not str or not name or "\x00" in name or len(name.encode("utf-8")) > 63:
        raise ValueError("invalid native ID name")
    return name


def _describe(material, name):
    color = [float(c) for c in material.diffuse_color]
    if len(color) != 4 or not all(math.isfinite(c) for c in color):
        color = None
    return {
        "name": name,
        "diffuseColor": color,
        "useNodes": bool(material.use_nodes),
        "origin": ("OVERRIDE" if material.override_library is not None else
                   "LINKED" if material.library is not None else "LOCAL"),
    }


def material_slot_state(obj):
    """Read original slot roles and effective Viewport Display color, without evaluating a mesh.

    Only slot metadata: no material application, polygon slots/counts, render or
    shader evaluation, library traversal, or implicit read-side repair.
    """
    try:
        if obj is None or obj.type != "MESH" or obj.is_evaluated:
            return _blocked("当前没有可读取材质槽的原始网格")
        mesh = obj.data
        if mesh is None or mesh.is_evaluated:
            return _blocked("当前没有可读取材质槽的原始网格")
        object_slots, data_slots = obj.material_slots, mesh.materials
        count = len(object_slots)
        # For non-evaluated objects RNA length is the object's native totcol.
        # BKE_object_material_get_p (used by BOTH slot.name and slot.material)
        # can rewrite totcol when shorter mesh data is detected. Reject a
        # disagreement before accessing any individual slot or active fallback.
        if count != len(data_slots):
            return _blocked("对象与网格的原始材质槽数量不一致，未读取")
        if count > MAX_MATERIAL_SLOTS:
            return _blocked("原始材质槽数量超过 128 个读取上限")
        raw_active = obj.active_material_index if count else None
        active = raw_active if type(raw_active) is int and 0 <= raw_active < count else None
        slots = []
        for i in range(count):
            slot = object_slots[i]
            link = slot.link
            if slot.slot_index != i or link not in {"DATA", "OBJECT"}:
                return _blocked("原始材质槽索引或链接类型无效，未读取")
            underlying = data_slots[i]
            data_name = None if underlying is None else _name(underlying)
            # DATA is exactly the mesh array. OBJECT is the native resolved
            # pointer only; an empty OBJECT override must not fall back to
            # the material that may still be present on the shared mesh data.
            effective = underlying if link == "DATA" else slot.material
            description = None
            if effective is not None:
                description = _describe(effective, data_name if link == "DATA" else _name(effective))
            slots.append({"index": i, "link": link, "material": description, "dataMaterialName": data_name})
        return {"slots": slots, "activeIndex": active, "block": None}
    except (AttributeError, IndexError, TypeError, ValueError, ReferenceError, RuntimeError):
        return _blocked("原始材质槽数据无效，未读取")

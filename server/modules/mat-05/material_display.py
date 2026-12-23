"""Bounded, read-only Solid Material RGB for an original mesh cage (MAT-05)."""

from array import array
from math import isfinite

MAX_FACES = 30_000
MAX_SLOTS = 128
# DNA Material defaults -> BKE_material_default_empty -> Workbench material.
# Use the binary32 0.8 read by Blender RNA as Float32BufferAttribute will too.
DEFAULT_EMPTY_RGB = (0.800000011920929,) * 3
UNAVAILABLE_COLOR = -1


def material_display_block(reason):
    return {"palette": [], "faceColor": [], "block": reason}


def _color(material):
    if material is None:
        return DEFAULT_EMPTY_RGB
    rgba = material.diffuse_color
    if len(rgba) != 4:
        return None
    rgb = tuple(float(rgba[i]) for i in range(3))
    return rgb if all(isfinite(v) for v in rgb) else None


def original_material_colors(obj, *, preview=False, face_limit=MAX_FACES):
    """Original polygon order -> palette in scene-linear RGB, no shader or write.

    With small, ordinary visible viewport data, slot lookup follows Blender
    Workbench's evaluated rendering rule on the **original** cage: clamp a
    raw index; a null Object override falls back to the matching Mesh DATA
    material and then the empty default. MAT-01's slot inspector deliberately
    has different null behavior. Never attach an original mapping to evaluated faces.
    A separately certified evaluated path reads the evaluated pair itself.
    """
    if preview:
        return material_display_block("预览帧不读取原始面的材质显示色")
    if (obj is None or obj.type != "MESH" or obj.is_evaluated or obj.data is None
            or obj.data.is_evaluated):
        return material_display_block("只读取原始网格的面材质显示色")
    return exact_mesh_material_colors(obj, obj.data, face_limit=face_limit)


def exact_mesh_material_colors(obj, mesh, *, face_limit=MAX_FACES):
    """Read palette/face slot order on the exact displayed native Mesh.

    Object can be evaluated; caller must certify that evaluation is safe and
    that this pair produced the view's triangles. Never looks up an original
    object's slots on behalf of an evaluated surface.
    """
    try:
        if obj is None or obj.type != "MESH" or mesh is None or obj.data != mesh:
            return material_display_block("对象与显示网格材质来源不一致")
        if obj.mode != "OBJECT" or mesh.is_editmode:
            return material_display_block("Blender 原生编辑网格不能读取面的材质显示色")
        if type(face_limit) is not int or face_limit < 1:
            return material_display_block("面材质显示读取上限无效")
        face_count = len(mesh.polygons)
        if face_count > min(MAX_FACES, face_limit):
            return material_display_block("原始面数量超过材质显示色读取上限")
        object_slots, mesh_slots = obj.material_slots, mesh.materials
        slot_count = len(object_slots)
        # MaterialSlot.material uses an original Blender RNA getter which can
        # fix Object.totcol in place if the data table shrank. Check both counts
        # before reading even one slot; never repair/truncate a partial import.
        if slot_count != len(mesh_slots):
            return material_display_block("原始对象与网格的材质槽数量不一致，未读取")
        if slot_count > MAX_SLOTS:
            return material_display_block("原始材质槽超过 128 个显示色读取上限")
        if not face_count:
            return {"palette": [], "faceColor": [], "block": None}
        palette, keys, slots = [], {}, []

        def add(rgb):
            if rgb is None:
                return UNAVAILABLE_COLOR
            key = keys.get(rgb)
            if key is None:
                key = len(palette)
                keys[rgb] = key
                palette.append(list(rgb))
            return key

        for i in range(slot_count):
            slot = object_slots[i]
            link = slot.link
            if slot.slot_index != i or link not in {"DATA", "OBJECT"}:
                return material_display_block("原始材质槽索引或链接类型无效，未读取")
            # Only use the read-safe native Object getter for genuinely
            # OBJECT-linked entries, after the equal-count check above.
            effective = slot.material if link == "OBJECT" else None
            if effective is None:
                effective = mesh_slots[i]
            slots.append(add(_color(effective)))
        if slot_count < 2:
            key = slots[0] if slots else add(DEFAULT_EMPTY_RGB)
            return {"palette": palette, "faceColor": [key] * face_count, "block": None}

        # Workbench extractor reads the built-in INT/FACE attribute.  An
        # absent attribute means slot 0, not an empty/default material;
        # unlike a setter, this lookup does not create the attribute.
        material_index = mesh.attributes.get("material_index")
        if material_index is None:
            face_color = [slots[0]] * face_count
        else:
            if material_index.data_type != "INT" or material_index.domain != "FACE":
                return material_display_block("原始面材质索引属性类型无效，未读取")
            data = material_index.data
            if len(data) != face_count:
                return material_display_block("原始面材质索引数量不一致，未读取")
            raw = array("i", [0]) * face_count
            data.foreach_get("value", raw)
            last = slot_count - 1
            face_color = [slots[0 if i < 0 else last if i > last else i] for i in raw]
        return {"palette": palette, "faceColor": face_color, "block": None}
    except (AttributeError, IndexError, OverflowError, TypeError, ValueError, ReferenceError, RuntimeError):
        return material_display_block("原始面材质显示色无法读取")

"""MESH-85 restricted Blender-compatible boundary Edge Slide.

Blender's modal ``bpy.ops.transform.edge_slide`` requires a VIEW_3D region and
cannot be polled in a headless worker.  This leaf therefore implements the
small, auditable boundary-quad subset: one visible boundary edge of one convex
planar quad, slid toward its opposite edge by a positive factor.  Topology and
all authored attributes remain unchanged; only the two selected endpoints move.
It deliberately does not claim interior edge-loop, multi-edge, non-quad, or
negative-direction modal coverage.
"""
import math
from mathutils import Vector


def _need(ok, message):
    if not ok:
        raise ValueError("边滑移：" + message)


def _finite_number(value):
    return type(value) in (int, float) and math.isfinite(value)


def _validate_source(ob, *, editable, selectable, limit):
    _need(ob is not None and ob.type == 'MESH' and ob.mode == 'OBJECT'
          and not ob.data.is_editmode and editable(ob) and selectable
          and ob.visible_get() and not ob.hide_select,
          "需要可见、可选、可写的原始网格")
    me = ob.data
    _need(not me.has_custom_normals and not me.shape_keys,
          "自定义分裂法线或形态键尚不支持")
    _need(max(len(me.vertices), len(me.edges), len(me.polygons)) <= limit
          and len(me.loops) <= limit * 4, "网格超过编辑上限")
    return me


def _quad_plan(me, edge_id):
    _need(type(edge_id) is int and 0 <= edge_id < len(me.edges), "边 ID 已失效")
    edge = me.edges[edge_id]
    _need(not edge.hide and len(edge.vertices) == 2, "选择的边不可见或无效")
    # MeshPolygon.edge_keys are the stable endpoint pairs in Blender.
    key = tuple(sorted(me.edges[edge_id].vertices))
    linked = [p for p in me.polygons if key in p.edge_keys]
    _need(len(linked) == 1, "首版仅支持一个四边面的边界边")
    face = linked[0]
    _need(not face.hide and len(face.vertices) == 4 and face.loop_total == 4,
          "仅支持可见四边面上的边界边")
    ids = list(face.vertices)
    edge_by_key = {tuple(sorted(e.vertices)): e for e in me.edges}
    _need(all(not me.vertices[v].hide for v in ids)
          and all(not edge_by_key[tuple(sorted(k))].hide for k in face.edge_keys),
          "边或邻域含隐藏元素")
    # Ordered face is convex and planar, in object-local coordinates.
    pts = [Vector(me.vertices[v].co) for v in ids]
    scale = max((pts[i] - pts[(i + 1) % 4]).length for i in range(4))
    _need(scale > 1e-8 and face.area > scale * scale * 1e-8,
          "面退化或尺度过小")
    normal = (pts[1] - pts[0]).cross(pts[2] - pts[1])
    _need(normal.length > scale * scale * 1e-8, "无法计算面法线")
    normal.normalize()
    _need(all(abs((p - pts[0]).dot(normal)) <= scale * 1e-6 for p in pts),
          "仅支持平面四边面")
    _need(all((pts[(i + 1) % 4] - pts[i]).cross(
               pts[(i + 2) % 4] - pts[(i + 1) % 4]).dot(normal)
               > scale * scale * 1e-8 for i in range(4)),
          "仅支持凸四边面")
    try:
        edge_pos = next(i for i in range(4)
                        if {ids[i], ids[(i + 1) % 4]} == set(edge.vertices))
    except StopIteration:
        raise ValueError("边不属于所选面")
    a, b = ids[edge_pos], ids[(edge_pos + 1) % 4]
    # Move a toward the predecessor corner and b toward the successor corner,
    # preserving the face winding and a straight boundary edge.
    da, db = ids[(edge_pos + 3) % 4], ids[(edge_pos + 2) % 4]
    return face, edge, (a, b, da, db), pts, normal


def edge_slide_block(ob, data=None, *, editable=lambda _: True,
                     selectable=True, limit=30000):
    """Return None when the restricted operation is admissible, else reason."""
    try:
        _validate_source(ob, editable=editable, selectable=selectable, limit=limit)
        _need(type(data) is dict and set(data) == {'mode', 'ids', 'factor'}
              and data['mode'] == 'e', "需要边模式、一个边 ID 和滑移比例")
        ids = data['ids']
        _need(type(ids) is list and len(ids) == 1 and type(ids[0]) is int,
              "首版仅接受一个边")
        _need(0 < data['factor'] < 1 and _finite_number(data['factor']),
              "边界边滑移比例必须在 0 和 1 之间")
        _quad_plan(ob.data, ids[0])
        return None
    except (ValueError, IndexError, TypeError, AttributeError) as exc:
        return str(exc)


def apply_edge_slide(ob, data, *, editable=lambda _: True,
                     selectable=True, limit=30000):
    """Apply one boundary-quad slide and return a deterministic receipt."""
    _validate_source(ob, editable=editable, selectable=selectable, limit=limit)
    _need(type(data) is dict and set(data) == {'mode', 'ids', 'factor'}
          and data['mode'] == 'e', "需要边模式、一个边 ID 和滑移比例")
    ids = data['ids']
    _need(type(ids) is list and len(ids) == 1 and type(ids[0]) is int,
          "首版仅接受一个边")
    factor = data['factor']
    _need(_finite_number(factor) and 0 < factor < 1,
          "边界边滑移比例必须在 0 和 1 之间")
    me = ob.data
    edge_id = ids[0]
    _need(0 <= edge_id < len(me.edges), "边 ID 已失效")
    face, edge, (a, b, da, db), old_pts, normal = _quad_plan(me, edge_id)
    before = [Vector(v.co) for v in me.vertices]
    target_a, target_b = Vector(me.vertices[da].co), Vector(me.vertices[db].co)
    new_a = before[a].lerp(target_a, factor)
    new_b = before[b].lerp(target_b, factor)
    _need((new_b - new_a).length > 1e-8, "滑移会压塌边")
    me.vertices[a].co = new_a
    me.vertices[b].co = new_b
    me.update()
    # Verify this exact restricted operation changed no topology and preserved
    # the winding/area of its sole affected face.
    after_face = me.polygons[face.index]
    _need(tuple(after_face.vertices) == tuple(face.vertices)
          and after_face.area > max((old_pts[0] - old_pts[1]).length, 1e-8) ** 2 * 1e-8,
          "滑移会退化四边面")
    _need(all(tuple(v.co) == tuple(before[i]) for i, v in enumerate(me.vertices)
              if i not in (a, b)), "未选顶点被边滑移改变")
    return {'mode': 'e', 'edge': edge_id, 'vertices': [a, b],
            'from': [list(before[a]), list(before[b])],
            'to': [list(new_a), list(new_b)], 'factor': float(factor),
            'faces': [face.index], 'selected': [edge_id]}

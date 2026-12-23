"""Native BMesh edge rotation with conservative local attribute guards."""
import math
import bmesh


def rotate_visible_edge(bm, edge, *, ccw):
    """Return the new selection; discard this temporary BMesh on any failure."""
    if type(ccw) is not bool:
        raise ValueError("旋转方向无效")
    if not edge.is_valid or edge.hide or not edge.is_manifold or not edge.is_contiguous:
        raise ValueError("只可旋转两个方向一致的面之间的一条可见流形边")
    faces = list(edge.link_faces)
    size = len(faces[0].verts)
    region_verts = set(v for f in faces for v in f.verts)
    if (size not in (3, 4) or len(faces[1].verts) != size
            or len(region_verts) != 2 * size - 2
            or any(f.hide or any(e.hide for e in f.edges) for f in faces)
            or any(v.hide for v in region_verts)):
        raise ValueError("仅支持相邻且完全可见的两个三角面或两个四边面")
    material = faces[0].material_index
    smooth = faces[0].smooth
    if faces[1].material_index != material or faces[1].smooth != smooth or edge.seam or not edge.smooth:
        raise ValueError("不能旋转材质、平滑、锐边或 UV 缝线分界")
    uv_maps = []
    for layer in bm.loops.layers.uv.values():
        coords = {}
        for f in faces:
            for loop in f.loops:
                val = tuple(loop[layer].uv)
                if not all(map(math.isfinite, val)) or (loop.vert in coords and coords[loop.vert] != val):
                    raise ValueError("不能旋转不连续的 UV 边")
                coords[loop.vert] = val
        uv_maps.append((layer, coords))

    span_squared = max((a.co - b.co).length_squared for a in region_verts for b in region_verts)
    threshold = span_squared * 1e-10
    if not math.isfinite(span_squared) or span_squared <= 0 or any(f.calc_area() <= threshold for f in faces):
        raise ValueError("不能旋转退化网格的边")
    endpoints = set(edge.verts)
    before = (len(bm.verts),len(bm.edges),len(bm.faces))
    new_edges = bmesh.ops.rotate_edges(bm, edges=[edge], use_ccw=ccw)["edges"]
    if len(new_edges) != 1:
        raise ValueError("无法旋转此边：目标可能已存在或不构成有效面")
    rotated = new_edges[0]
    out = list(rotated.link_faces)
    if ((len(bm.verts),len(bm.edges),len(bm.faces)) != before or not rotated.is_contiguous
            or set(rotated.verts) == endpoints or len(out) != 2
            or any(len(f.verts) != size or not math.isfinite(f.calc_area()) or f.calc_area() <= threshold for f in out)
            or set(v for f in out for v in f.verts) != region_verts):
        raise ValueError("旋转会产生退化面，未写入")
    if any(f.material_index != material or f.smooth != smooth for f in out):
        raise ValueError("旋转会改变面材质或平滑属性，未写入")
    for layer, coords in uv_maps:
        if any(tuple(l[layer].uv) != coords[l.vert] for f in out for l in f.loops):
            raise ValueError("旋转会改变 UV，未写入")
    return rotated

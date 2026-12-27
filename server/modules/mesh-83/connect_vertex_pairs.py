"""Guarded native Connect Vertex Pairs (not the two-endpoint Path operator).

A first certified subset of Blender's mesh.vert_connect:
4–16 selected points, each paired exactly once across opposing corners of an
independent convex planar quad. The actual split is Blender's connect_verts.
The source mesh is untouched until a disposable copy passes native readback.
"""
import math

import bmesh
import bpy


_FIELDS = {
    "BOOLEAN": "value", "INT": "value", "INT8": "value", "FLOAT": "value",
    "FLOAT_VECTOR": "vector", "FLOAT2": "vector", "FLOAT_COLOR": "color",
    "BYTE_COLOR": "color_srgb", "INT32_2D": "value", "STRING": "value",
}
_INTERNAL = {
    "position", ".edge_verts", ".corner_vert", ".corner_edge",
    ".select_vert", ".select_edge", ".select_poly", ".hide_vert",
    ".hide_edge", ".hide_poly", "material_index", "sharp_face",
    "sharp_edge", ".uv_seam", "uv_seam",
}


def _need(condition, text):
    if not condition:
        raise ValueError("连接顶点对：" + text)


def _finite(value):
    if type(value) is float:
        _need(math.isfinite(value), "存在非有限属性数值")
        return value
    if type(value) in (int, bool, str, bytes):
        return value
    return tuple(_finite(x) for x in value)


def _edge_key(vs):
    return tuple(sorted(vs))


def _face_key(vs):
    v = tuple(vs)
    i = v.index(min(v))
    return v[i:] + v[:i]


def _check_mesh_source(ob, *, editable, selectable, limit):
    _need(ob is not None and ob.type == "MESH" and bpy.context.mode == "OBJECT"
          and ob.mode == "OBJECT" and not ob.data.is_editmode and editable(ob)
          and selectable and ob.visible_get() and not ob.hide_select,
          "需要可见、可选、独占的原始网格")
    m = ob.data
    _need(not m.has_custom_normals and not len(m.skin_vertices),
          "自定义分裂法线和 Skin 数据尚不能安全切分")
    _need(not any(getattr(m, 'use_mirror_' + axis, False) for axis in ('x','y','z','topology'))
          and not any(getattr(ob, 'use_mesh_mirror_' + axis, False) for axis in 'xyz'),
          "请先关闭原生编辑对称（可以保留镜像修改器）")
    _need(max(len(m.vertices),len(m.edges),len(m.polygons)) <= limit
          and len(m.loops) <= 4*limit and sum(len(a.data) for a in m.attributes) <= 2_000_000,
          "原始网格超出编辑上限")
    return m


def _snapshot(m):
    vertices = tuple((tuple(_finite(float(c)) for c in v.co), v.hide,
                      tuple(sorted((g.group,float(g.weight)) for g in v.groups)))
                     for v in m.vertices)
    edges = [_edge_key(e.vertices) for e in m.edges]
    faces = [_face_key(f.vertices) for f in m.polygons]
    _need(len(set(edges))==len(edges) and len(set(faces))==len(faces),
          "原始拓扑含重复边或面")
    _need(all(len(set(f))==len(f) for f in faces), "原始面含重复顶点")
    edge_flags = {edges[e.index]:(e.hide,e.use_seam,e.use_edge_sharp) for e in m.edges}
    face_flags = {faces[f.index]:(f.hide,f.use_smooth,f.material_index) for f in m.polygons}
    corner_keys = [None]*len(m.loops)
    for f in m.polygons:
        for i in f.loop_indices:
            corner_keys[i] = (faces[f.index],m.loops[i].vertex_index)
    _need(all(k is not None for k in corner_keys), "原始面角索引不完整")
    keys = {'POINT': range(len(vertices)), 'EDGE': edges, 'FACE': faces, 'CORNER': corner_keys}
    attrs={}
    optional_uv = {p+u.name for u in m.uv_layers for p in ('.pn.','.vs.','.es.')}
    for a in m.attributes:
        if a.name in _INTERNAL:
            continue
        _need(a.domain in keys and a.data_type in _FIELDS and len(a.data)==len(keys[a.domain]),
              "存在无法验证的属性：" + a.name)
        values = [_finite(getattr(x,_FIELDS[a.data_type])) for x in a.data]
        # Blender can elide known all-false UV pin/selection layers.
        if a.name in optional_uv and a.domain=='CORNER' and a.data_type=='BOOLEAN' and not any(values):
            continue
        attrs[a.name] = (a.domain,a.data_type,dict(zip(keys[a.domain],values)))
    colors=m.color_attributes
    roles=(m.attributes.active.name if m.attributes.active else None,
           colors.active_color.name if colors.active_color else None,
           colors.render_color_index,colors.default_color_name,
           m.uv_layers.active_index,
           tuple((u.name,u.active_render,u.active_clone) for u in m.uv_layers),
           tuple(mat.name_full if mat else None for mat in m.materials))
    return vertices,edge_flags,face_flags,attrs,roles


def _plan(bm, ids, limit):
    picked = [bm.verts[i] for i in ids]
    chosen = set(picked)
    for v in picked:
        _need(not v.hide and all(not e.hide and len(e.link_faces)<=2 for e in v.link_edges)
              and all(not f.hide and all(not w.hide for w in f.verts)
                      and all(not e.hide for e in f.edges) for f in v.link_faces),
              "选择涉及隐藏或非流形邻域")
    bm.normal_update()
    used=set()
    footprint=set()
    expected={}
    old_faces={_face_key(v.index for v in f.verts) for f in bm.faces}
    for f in bm.faces:
        ring = list(f.verts)
        members = [v for v in ring if v in chosen]
        if len(members)<2:
            continue
        _need(len(members)==2, "同一面不能含三个或更多选点")
        a,b = members
        # Adjacent selected vertices already share a boundary edge, therefore
        # this face contributes no new diagonal in Blender's native operator.
        i,j=ring.index(a),ring.index(b)
        if (j-i)%len(ring) in (1,len(ring)-1):
            continue
        _need(len(ring)==4 and (j-i)%4==2 and not f.hide
              and all(not e.hide and len(e.link_faces)<=2 for e in f.edges)
              and not any(v.hide for v in ring), "仅切分完全可见的四边面对角")
        _need(not set(ring)&footprint and not {a,b}&used
              and bm.edges.get((a,b)) is None, "各切分面必须彼此独立")
        coords = [v.co for v in ring]
        scale=max((coords[i]-coords[(i+1)%4]).length for i in range(4))
        normal=f.normal
        _need(scale>1e-8 and f.calc_area()>scale*scale*1e-8
              and all(abs((p-coords[0]).dot(normal)) <= scale*1e-6 for p in coords)
              and all((coords[(i+1)%4]-coords[i]).cross(coords[(i+2)%4]-coords[(i+1)%4]).dot(normal)>scale*scale*1e-8
                      for i in range(4)), "仅支持非退化、凸、平面的四边面")
        owner=_face_key(v.index for v in ring)
        r=tuple(v.index for v in ring)
        triangle_keys = tuple(_face_key((r[k],r[(k+1)%4],r[(k+2)%4])) for k in (i,j))
        _need(all(k not in old_faces for k in triangle_keys), "切分会重复现有面")
        expected[owner]=(_edge_key((a.index,b.index)),triangle_keys)
        used.update((a,b))
        footprint.update(ring)
    _need(used==chosen and 2<=len(expected)<=8, "需要各自位于独立四边面对角的 2–8 对顶点")
    _need(max(len(bm.verts),len(bm.edges)+len(expected),len(bm.faces)+len(expected))<=limit
          and sum(len(f.verts) for f in bm.faces)+2*len(expected)<=4*limit,
          "切分结果超出编辑上限")
    return picked,expected


def _verify(before, after, plan):
    vertices0, edges0, faces0, attrs0, roles0 = before
    vertices, edges, faces, attrs, roles = after
    edge_add={edge for edge,_ in plan.values()}
    replacements={tri:face for face,(_,tris) in plan.items() for tri in tris}
    owner={f:f for f in faces0 if f not in plan}
    owner.update(replacements)
    _need(vertices==vertices0 and set(edges)==set(edges0)|edge_add
          and set(faces)==set(owner), "原生切分拓扑与预期不一致")
    _need(all(edges[key]==flags for key,flags in edges0.items())
          and all(faces[key]==faces0[source] for key,source in owner.items())
          and all(not edges[key][0] for key in edge_add), "切分改变了原始边面标记或材质")
    _need(set(attrs)==set(attrs0) and roles==roles0, "切分改变了属性图层或材质角色")
    for name,(domain,kind,values) in attrs0.items():
        adomain,akind,actual=attrs[name]
        _need((adomain,akind)==(domain,kind), "属性类型变化：" +name)
        if domain in ('POINT','EDGE'):
            valid=all(actual.get(key)==value for key,value in values.items())
        elif domain=='FACE':
            valid=all(actual[key]==values[source] for key,source in owner.items())
        else:
            valid=all(actual[key]==values[(owner[key[0]],key[1])] for key in actual)
        _need(valid,"切分改变了原始属性或面角数据："+name)


def apply_connect_vertex_pairs(ob,data,*,editable,selectable,limit=30000):
    """Apply after full disposable-copy verification; return ordered Web IDs."""
    _need(type(data) is dict and set(data)=={'mode','ids'} and data['mode']=='v',
          "仅支持明确的顶点选择模式")
    m=_check_mesh_source(ob,editable=editable,selectable=selectable,limit=limit)
    ids=data['ids']
    _need(type(ids) is list and 4<=len(ids)<=16 and len(ids)%2==0
          and all(type(i) is int and 0<=i<len(m.vertices) for i in ids)
          and len(set(ids))==len(ids), "需要 4–16 个不同、有效的顶点")
    before=_snapshot(m)
    bm=bmesh.new(use_operators=True)
    probe=None
    try:
        bm.from_mesh(m)
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.ensure_lookup_table()
        picked,plan=_plan(bm,ids,limit)
        excluded=[f for f in bm.faces if f.hide or any(e.hide for e in f.edges)
                  or any(v.hide for v in f.verts)]
        result=bmesh.ops.connect_verts(bm,verts=picked,faces_exclude=excluded,check_degenerate=True)
        _need(set(_edge_key(v.index for v in e.verts) for e in result['edges'])
              =={edge for edge,_ in plan.values()}, "原生连接边与独立对角计划不符")
        bm.normal_update()
        probe=m.copy()
        bm.to_mesh(probe)
        probe.update()
        _verify(before,_snapshot(probe),plan)
        # Only now write to the source mesh, retaining its datablock identity.
        # The caller's existing archive transaction owns rollback on error.
        bm.to_mesh(m)
        m.update()
        _verify(before,_snapshot(m),plan)
        return list(ids)
    finally:
        bm.free()
        if probe is not None:
            bpy.data.meshes.remove(probe)

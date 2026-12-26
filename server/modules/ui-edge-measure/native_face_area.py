"""Blender 4.3.2 original edit cage face-area display, no mesh mutation."""
import math
import bmesh
from mathutils import Vector
from mathutils.geometry import area_tri
from native_edge_measure import (f32, FIXED_UNITS, format_none_measure,
                                 format_fixed_measure, valid_measure_label)

# Native area table has squared float-literal scales and its own suffixes.
# Keep only the explicitly validated common fixed units.
AREA_UNITS = {
    "METRIC": {u:(f32(FIXED_UNITS["METRIC"][u][0] ** 2), suffix)
               for u,suffix in (("KILOMETERS"," km²"),("METERS"," m²"),
                                ("CENTIMETERS"," cm²"),("MILLIMETERS"," mm²"))},
    "IMPERIAL": {u:(f32(FIXED_UNITS["IMPERIAL"][u][0] ** 2), suffix)
                 for u,suffix in (("MILES"," sq mi"),("FEET"," sq ft"),("INCHES"," sq in"))},
}


def area_unit_block(system, length_unit, scale, grid):
    if system == "NONE":
        return None if math.isfinite(grid) and grid >= 0 else "原生网格精度未知"
    if system not in AREA_UNITS or not math.isfinite(scale) or scale <= 0:
        return "未识别的原生面积单位"
    if length_unit != "ADAPTIVE" and length_unit not in AREA_UNITS[system]:
        return "该固定面积单位尚未完成原生格式验收"
    return None


def format_face_area(area, system, length_unit, scale, grid, adaptive_formatter):
    if not math.isfinite(area) or area < 0 or area_unit_block(system, length_unit, scale, grid):
        return None
    area=f32(area)
    if system=="NONE":
        return valid_measure_label(format_none_measure(area,grid))
    # Native code multiplies float32 area by scene scale twice.
    physical=f32(f32(area*f32(scale))*f32(scale))
    if not math.isfinite(physical):
        return None
    if length_unit=="ADAPTIVE":
        # B_UNIT_AREA isn't a splittable unit in Blender, regardless of
        # the length split preference.
        label=adaptive_formatter(system,"AREA",physical,precision=3,split_unit=False,compatible_unit=False)
    else:
        scalar,suffix=AREA_UNITS[system][length_unit]
        label=format_fixed_measure(physical,scalar,suffix)
    return valid_measure_label(label)


def native_face_metrics(me, matrix_world):
    """Actual BMesh loop tessellation and native per-triangle area_tri_v3."""
    bm=bmesh.new()
    try:
        bm.from_mesh(me)
        bm.normal_update()
        bm.verts.index_update()
        bm.faces.index_update()
        if len(bm.verts)!=len(me.vertices) or len(bm.faces)!=len(me.polygons):
            return None
        bm.faces.ensure_lookup_table()
        for p in me.polygons:
            f=bm.faces[p.index]
            if tuple(v.index for v in f.verts)!=tuple(p.vertices):
                return None
        linear=matrix_world.to_3x3()
        if not all(math.isfinite(x) for row in linear for x in row):
            return None
        triangles=[[] for _ in me.polygons]
        for tri in bm.calc_loop_triangles():
            face=tri[0].face.index
            if not 0<=face<len(triangles) or any(loop.face.index!=face for loop in tri):
                return None
            triangles[face].append(tri)
        records=[]
        for p in me.polygons:
            tris=triangles[p.index]
            if len(tris)!=len(p.vertices)-2 or not tris:
                return None
            if p.hide or any(me.vertices[v].hide for v in p.vertices):
                records.append(None)
                continue
            local=world=0.0
            center=Vector((0.0,0.0,0.0))
            for tri in tris:
                a,b,c=(loop.vert.co for loop in tri)
                # Native text anchor averages triangle vertices, including
                # repeated diagonal endpoints, NOT the polygon center.
                center+=a;center+=b;center+=c
                local=f32(local+area_tri(a,b,c))
                world=f32(world+area_tri(linear@a,linear@b,linear@c))
            center*=f32(1.0/(3*len(tris)))
            values=list(center)
            records.append([local,world,values] if all(math.isfinite(x) for x in [local,world,*values])
                           and local>=0 and world>=0 else None)
        return records
    finally:
        bm.free()


def read_face_measurement(me, matrix_world, units, grid, adaptive_formatter):
    system,length_unit=units.system,units.length_unit
    scale,separate=float(units.scale_length),bool(units.use_separate)
    meta={"system":system,"lengthUnit":length_unit,"scaleLength":scale,"separate":separate,
          "grid":grid,"block":area_unit_block(system,length_unit,scale,grid),"faces":[]}
    if meta["block"]:
        return meta
    try:
        raw=native_face_metrics(me,matrix_world)
        if raw is None:
            raise ValueError("original BMesh face identity/tessellation unavailable")
        records=[]
        for rec in raw:
            if rec is None:
                records.append(None)
                continue
            local,world,center=rec
            a=format_face_area(local,system,length_unit,scale,grid,adaptive_formatter)
            b=format_face_area(world,system,length_unit,scale,grid,adaptive_formatter)
            records.append([local,world,a,b,center] if a and b else None)
        meta["faces"]=records
    except (AttributeError,ReferenceError,RuntimeError,TypeError,ValueError,OverflowError,IndexError):
        meta["block"]="原生面面积或真实三角化测量不可用"
    return meta

"""Read-only original BMesh face-corner angle text, Blender 4.3.2."""
import math
import bmesh
from native_edge_measure import f32
from native_edge_angle import format_edge_angle


def finite_vec(v):
    return all(math.isfinite(x) for x in v)


def loop_angle(loop):
    # No meaningful corner angle on a zero-length/underflow edge.
    a=loop.vert.co-loop.link_loop_prev.vert.co
    b=loop.vert.co-loop.link_loop_next.vert.co
    if not finite_vec(a) or not finite_vec(b) or not all(
            math.isfinite(v.length_squared) and v.length_squared>1e-35 for v in (a,b)):
        return None
    angle=float(loop.calc_angle())
    return angle if math.isfinite(angle) and 0<=angle<=f32(math.pi) else None


def native_face_angles(me,matrix_world):
    # BM_loop_calc_face_angle is the exact angle_v3v3v3 native overlay call.
    # For Global, the native code transforms all three coordinates by the
    # object-to-world linear matrix, unlike the separate edge-angle branch.
    bm=bmesh.new()
    try:
        bm.from_mesh(me)
        bm.verts.index_update();bm.faces.index_update()
        bm.faces.ensure_lookup_table()
        if len(bm.verts)!=len(me.vertices) or len(bm.faces)!=len(me.polygons):
            return None
        linear=matrix_world.to_3x3()
        if not all(math.isfinite(x) for row in linear for x in row):
            return None
        records=[]
        visible={}
        for p in me.polygons:
            f=bm.faces[p.index]
            loops=tuple(f.loops)
            if len(loops)!=len(p.loop_indices) or tuple(l.vert.index for l in loops)!=tuple(p.vertices):
                return None
            if any(me.loops[i].vertex_index!=l.vert.index for i,l in zip(p.loop_indices,loops)):
                return None
            if p.hide or f.hide or any(me.vertices[v].hide for v in p.vertices):
                records.append(None)
                continue
            # This is the native BM_face_calc_center_bounds, not center-median
            # nor the separate face-area triangle-weighted centroid.
            center=f.calc_center_bounds()
            if not finite_vec(center):
                records.append(None)
                continue
            row=[]
            for i,l in zip(p.loop_indices,loops):
                angle=loop_angle(l)
                anchor=list(center.lerp(l.vert.co,f32(.8)))
                if angle is None or not finite_vec(anchor):
                    row.append(None)
                else:
                    row.append([angle,None,anchor,i,l.vert.index])
            records.append(row)
            visible[p.index]=loops
        # Coordinates of the private BMesh only. No Mesh transform,
        # normal update, live edit selection, save, or scene mutation.
        for v in bm.verts:
            v.co=linear@v.co
        for face_id,loops in visible.items():
            for local_corner,l in enumerate(loops):
                entry=records[face_id][local_corner]
                if entry is None:
                    continue
                angle=loop_angle(l)
                if angle is None:
                    records[face_id][local_corner]=None
                else:
                    entry[1]=angle
        return records
    finally:
        bm.free()


def read_face_angle_measurement(me,matrix_world,units):
    rotation=units.system_rotation
    meta={"rotationUnit":rotation,"block":None,"faces":[]}
    if rotation not in {"DEGREES","RADIANS"}:
        meta["block"]="未识别的原生角度单位"
        return meta
    try:
        raw=native_face_angles(me,matrix_world)
        if raw is None:
            raise ValueError("original mesh corner identity unavailable")
        for face in raw:
            if face is None:
                meta["faces"].append(None)
                continue
            row=[]
            for item in face:
                if item is None:
                    row.append(None)
                    continue
                local,world,anchor,loop,vertex=item
                a=format_edge_angle(local,rotation);b=format_edge_angle(world,rotation)
                row.append([local,world,a,b,anchor,loop,vertex] if a and b else None)
            meta["faces"].append(row)
    except (AttributeError,ReferenceError,RuntimeError,TypeError,ValueError,OverflowError,IndexError,ZeroDivisionError):
        meta["faces"]=[]
        meta["block"]="原生面角不可用"
    return meta

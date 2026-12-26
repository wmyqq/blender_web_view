"""Read-only original BMesh edge-angle text, Blender 4.3.2."""
import math
import bmesh
from native_edge_measure import f32, valid_measure_label


def format_edge_angle(angle, rotation_unit):
    if not math.isfinite(angle) or not 0 <= angle <= f32(math.pi):
        return None
    if rotation_unit=="RADIANS":
        return valid_measure_label(format(f32(angle),".3f")+"r")
    if rotation_unit=="DEGREES":
        return valid_measure_label(format(f32(f32(angle)*f32(180.0/math.pi)),".3f")+"°")
    return None


def native_edge_angles(me,matrix_world):
    # Local and Global both use the native BM_edge_calc_face_angle C path.
    # The overlay's Global branch applies world_to_object's 3x3 * normal
    # (not the conventional inverse-transposed normal-overlay transform).
    # Assign those normals only on a private temporary BMesh, never me.
    bm=bmesh.new()
    try:
        bm.from_mesh(me)
        bm.normal_update()
        bm.verts.index_update();bm.edges.index_update();bm.faces.index_update()
        bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
        if len(bm.verts)!=len(me.vertices) or len(bm.edges)!=len(me.edges) or len(bm.faces)!=len(me.polygons):
            return None
        for p in me.polygons:
            if tuple(v.index for v in bm.faces[p.index].verts)!=tuple(p.vertices):
                return None
        inverse=matrix_world.inverted().to_3x3()
        if not all(math.isfinite(x) for row in inverse for x in row):
            return None
        local={}
        faces_needed=set()
        for original in me.edges:
            e=bm.edges[original.index]
            if set(v.index for v in e.verts)!=set(original.vertices):
                return None
            if original.hide or e.hide or any(me.vertices[v].hide for v in original.vertices):
                continue
            # BM_edge_loop_pair is exactly two radial loops. No fake angle
            # on a boundary, wire, nonmanifold edge, or degenerate normal.
            faces=tuple(e.link_faces)
            if not e.is_manifold or len(faces)!=2 or faces[0].index==faces[1].index:
                continue
            if not all(all(math.isfinite(x) for x in f.normal) and abs(f.normal.length_squared-1)<1e-5 for f in faces):
                continue
            angle=float(e.calc_face_angle())
            if not math.isfinite(angle) or not 0<=angle<=f32(math.pi):
                continue
            ids=tuple(sorted(f.index for f in faces))
            faces_needed.update(ids)
            local[original.index]=(angle,ids)
        valid_transformed=set()
        for i in faces_needed:
            face=bm.faces[i]
            n=inverse@face.normal
            if not all(math.isfinite(x) for x in n) or n.length_squared<=0:
                continue
            n.normalize()
            if abs(n.length_squared-1)>=1e-5:
                continue
            face.normal=n
            valid_transformed.add(i)
        records=[None]*len(me.edges)
        for id,(angle,faces) in local.items():
            if not all(i in valid_transformed for i in faces):
                continue
            # Existing native calculation reads exactly the temporary normals
            # assigned above; no normal_update after the assignment.
            world=float(bm.edges[id].calc_face_angle())
            if math.isfinite(world) and 0<=world<=f32(math.pi):
                records[id]=[angle,world,list(faces)]
        return records
    finally:
        bm.free()


def read_edge_angle_measurement(me,matrix_world,units):
    rotation=units.system_rotation
    meta={"rotationUnit":rotation,"block":None,"edges":[]}
    if rotation not in {"DEGREES","RADIANS"}:
        meta["block"]="未识别的原生角度单位"
        return meta
    try:
        raw=native_edge_angles(me,matrix_world)
        if raw is None:
            raise ValueError("unavailable native edge normals")
        values=[]
        for row in raw:
            if row is None:
                values.append(None)
                continue
            local,world,faces=row
            a=format_edge_angle(local,rotation);b=format_edge_angle(world,rotation)
            values.append([local,world,a,b,faces] if a and b else None)
        meta["edges"]=values
    except (AttributeError,ReferenceError,RuntimeError,TypeError,ValueError,OverflowError,IndexError,ZeroDivisionError):
        meta["block"]="原生两面法线夹角不可用"
    return meta

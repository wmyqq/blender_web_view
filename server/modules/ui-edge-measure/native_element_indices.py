"""Read-only Blender 4.3.2 original edit mesh debug index label anchors."""
import math
import bmesh

def native_element_indices(me):
    info={"block":None,"vertices":[],"edges":[],"faces":[]}
    bm=bmesh.new()
    try:
        bm.from_mesh(me)
        for seq in (bm.verts,bm.edges,bm.faces):
            seq.index_update()
            seq.ensure_lookup_table()
        if (len(bm.verts),len(bm.edges),len(bm.faces))!=(len(me.vertices),len(me.edges),len(me.polygons)):
            raise ValueError("BMesh source count mismatch")
        hidden_v={v.index for v in me.vertices if v.hide}
        for v,original in zip(bm.verts,me.vertices):
            if v.index!=original.index or tuple(v.co)!=tuple(original.co):
                raise ValueError("BMesh vertex order/identity mismatch")
            p=list(v.co)
            info["vertices"].append(p if not original.hide and not v.hide and all(math.isfinite(x) for x in p) else None)
        for e,original in zip(bm.edges,me.edges):
            ids=list(original.vertices)
            if e.index!=original.index or set(ids)!=set(v.index for v in e.verts):
                raise ValueError("BMesh edge order/identity mismatch")
            info["edges"].append(ids if not original.hide and not e.hide and
                not any(v in hidden_v or info["vertices"][v] is None for v in ids) else None)
        for f,original in zip(bm.faces,me.polygons):
            ids=list(original.vertices)
            if f.index!=original.index or tuple(ids)!=tuple(v.index for v in f.verts):
                raise ValueError("BMesh face order/identity mismatch")
            # Native debug text uses BM_face_calc_center_median, unlike
            # the distinct Face Area tess and Face Angle bounds anchors.
            p=list(f.calc_center_median())
            info["faces"].append([ids,p] if not original.hide and not f.hide and
                all(info["vertices"][v] is not None for v in ids) and all(math.isfinite(x) for x in p) else None)
    except (AttributeError,ReferenceError,RuntimeError,TypeError,ValueError,OverflowError,IndexError,ZeroDivisionError):
        return {"block":"原始BMesh元素索引/坐标未核实","vertices":[],"edges":[],"faces":[]}
    finally:
        bm.free()
    return info

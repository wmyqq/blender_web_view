"""Readback of limited dissolve on the caller's disposable BMesh."""

MARKER_LIMIT = 600


def preview_limited_dissolve(bm, chosen, angle, dissolve_faces):
    before = (len(bm.verts), len(bm.edges), len(bm.faces))
    edges = sorted({e for f in chosen for e in f.edges}, key=lambda e: e.index)
    original = [(tuple(e.verts), tuple(tuple(v.co) for v in e.verts)) for e in edges]
    dissolve_faces(bm, chosen, angle)
    removed = []
    removed_count = 0
    for endpoints, coords in original:
        if not all(v.is_valid for v in endpoints) or bm.edges.get(endpoints) is None:
            removed_count += 1
            if len(removed) < MARKER_LIMIT:
                removed.append(coords)
    return {
        "before": before,
        "after": (len(bm.verts), len(bm.edges), len(bm.faces)),
        "angle": angle,
        "removed": removed,
        "removedCount": removed_count,
        "markersTruncated": removed_count > len(removed),
    }

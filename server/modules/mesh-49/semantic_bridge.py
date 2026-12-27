"""Compare native Bridge results modulo Blender's generated element ordering.

Blender subdivide_edgering walks native hash storage. Two otherwise equivalent
bridge executions can emit differently numbered vertices, edges and faces,
and differ by a few float32 ulps in newly interpolated positions. Do not rewrite
the archive into browser ordering or ignore authored data when matching.
"""
from bisect import bisect_left, bisect_right
from collections import Counter, defaultdict
from math import isclose

ABS_POSITION = 2e-5
REL_POSITION = 2e-6
# Only used by the rare non-exact fallback. The vertex correspondence search
# is bounded; an ambiguous candidate set cannot hold up the Blender worker.
MAX_SEARCH = 2_000_000


def _near(a, b, *, normal=False):
    return all(isclose(x, y, rel_tol=REL_POSITION, abs_tol=5e-5 if normal else ABS_POSITION)
               for x, y in zip(a, b))


def _edge(a, b):
    return (a, b) if a < b else (b, a)


def _vertex_info(result, records):
    neighbors = [{} for _ in result["vertices"]]
    for (a, b), data in zip(result["edges"], records["e"]):
        neighbors[a][b] = data
        neighbors[b][a] = data
    valence = [Counter() for _ in result["vertices"]]
    for face in result["faces"]:
        for i in face:
            valence[i][len(face)] += 1
    info = [(row, len(edges), tuple(sorted(sides.items())))
            for row, edges, sides in zip(records["v"], neighbors, valence)]
    return neighbors, info


def _face_rows(result, records, ids):
    rows = defaultdict(Counter)
    corner = 0
    for face, data in zip(result["faces"], records["f"]):
        ring = [ids[i] for i in face]
        turn = ring.index(min(ring))
        key = tuple(ring[turn:] + ring[:turn])
        cust = records["c"][corner:corner + len(ring)]
        corner += len(ring)
        rows[key][(data, cust[turn:] + cust[:turn])] += 1
    return rows


def _normal_rows(result, normals, ids):
    rows = defaultdict(list)
    corner = 0
    for face in result["faces"]:
        ring = [ids[i] for i in face]
        turn = ring.index(min(ring))
        key = tuple(ring[turn:] + ring[:turn])
        ns = normals[corner:corner + len(ring)]
        corner += len(ring)
        rows[key].append(ns[turn:] + ns[:turn])
    return rows


def equivalent_bridge(a, a_data, b, b_data):
    """Return true only when a complete geometry/attribute bijection is found."""
    if (a["after"] != b["after"] or a_data["roles"] != b_data["roles"]
            or a_data["schema"] != b_data["schema"]):
        return False
    na, ia = _vertex_info(a, a_data)
    nb, ib = _vertex_info(b, b_data)
    if Counter(ia) != Counter(ib):
        return False
    n = len(ia)
    bp = b["vertices"]
    x_order = sorted(range(n), key=lambda i: bp[i][0])
    xs = [bp[i][0] for i in x_order]

    # Property/valence keys disambiguate coincident vertices where possible,
    # while neighborhood constraints below resolve actual connectivity.
    candidates, work = [], 0
    for i, p in enumerate(a["vertices"]):
        r = max(ABS_POSITION, abs(p[0]) * REL_POSITION / (1 - REL_POSITION))
        start, stop = bisect_left(xs, p[0] - r), bisect_right(xs, p[0] + r)
        work += stop - start
        if work > MAX_SEARCH:
            return False
        matches = [k for j in range(start, stop)
                   if ia[i] == ib[k := x_order[j]] and _near(p, bp[k])]
        if not matches:
            return False
        matches.sort(key=lambda k: (max(abs(x-y) for x, y in zip(p, bp[k])), i != k, k))
        candidates.append(matches)
    order = sorted(range(n), key=lambda i: len(candidates[i]))
    mapping, inverse = [-1] * n, [-1] * n
    positions = [0] * n
    native_ids = list(range(n))
    b_faces = _face_rows(b, b_data, native_ids)
    b_normals = _normal_rows(b, b_data["normals"], native_ids) if b_data["normals"] else {}
    cursor = 0
    while cursor >= 0:
        if cursor == n:
            if _face_rows(a, a_data, mapping) == b_faces:
                if not b_normals:
                    return True
                a_normals = _normal_rows(a, a_data["normals"], mapping)
                # In a regular Blender mesh the oriented identity is unique;
                # handle layered coincident face identities without dropping
                # the corner normals on either.
                if all(_same_normal_set(a_normals[key], wanted) for key, wanted in b_normals.items()):
                    return True
            cursor -= 1
            if cursor < 0:
                return False
        i = order[cursor]
        if mapping[i] >= 0:
            inverse[mapping[i]] = -1
            mapping[i] = -1
        found = False
        while positions[cursor] < len(candidates[i]):
            k = candidates[i][positions[cursor]]
            positions[cursor] += 1
            work += 1 + len(na[i]) + len(nb[k])
            if work > MAX_SEARCH:
                return False
            if inverse[k] >= 0:
                continue
            if (any(mapping[j] >= 0 and nb[k].get(mapping[j]) != edge for j, edge in na[i].items())
                    or any(inverse[l] >= 0 and na[i].get(inverse[l]) != edge for l, edge in nb[k].items())):
                continue
            mapping[i], inverse[k] = k, i
            found = True
            break
        if found:
            cursor += 1
        else:
            positions[cursor] = 0
            cursor -= 1
    return False


def _same_normal_set(a, b):
    if len(a) != len(b):
        return False
    right = list(b)
    for ns in a:
        hit = next((i for i, ms in enumerate(right)
                    if all(_near(n, m, normal=True) for n, m in zip(ns, ms))), None)
        if hit is None:
            return False
        right.pop(hit)
    return True

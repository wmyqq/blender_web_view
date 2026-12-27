import { projectUv, UV_VIEW_MAX_LOOPS } from '../uv-01/uv-view.mjs'

const validId = value => Number.isSafeInteger(value) && value >= 0
const finitePair = pair => Array.isArray(pair) && pair.length === 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1])
const vertexPair = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`
const cornerKey = ({ face, corner }) => `${face}:${corner}`
const cornerOrder = (a, b) => a.face - b.face || a.corner - b.corner

// Native Blender's linked UV-map membership uses a small float32 coordinate
// tolerance. Sticky Shared Location points and our edge groups remain exact.
const UV_ISLAND_LIMIT = Math.fround(0.0001)
const nearIslandUv = (a, b) =>
  Math.abs(Math.fround(a[0] - b[0])) <= UV_ISLAND_LIMIT &&
  Math.abs(Math.fround(a[1] - b[1])) <= UV_ISLAND_LIMIT

function linkIslandFaces(corners, faceGroups) {
  const buckets = new Map()
  // Native UV map inserts face corners at the front of each vertex list,
  // then groups remaining corners relative to each representative. Traverse
  // source order backwards and choose the oldest existing matching seed.
  // Spatial buckets avoid scanning irrelevant UV locations on a source vertex.
  for (let index = corners.length - 1; index >= 0; index--) {
    const { vertex, uv, rowIndex } = corners[index]
    // A slightly wider cell also catches any double subtraction that
    // rounds down onto the inclusive float32 endpoint.
    const cell = 2 * UV_ISLAND_LIMIT
    const u = Math.floor(uv[0] / cell), v = Math.floor(uv[1] / cell)
    const bucketKey = (x, y) => `${vertex}|${x}:${y}`
    let match = null
    for (let du = -1; du <= 1; du++) for (let dv = -1; dv <= 1; dv++) {
      for (const seed of buckets.get(bucketKey(u + du, v + dv)) ?? []) {
        if ((!match || seed.index > match.index) && nearIslandUv(uv, seed.uv)) match = seed
      }
    }
    if (match) faceGroups.join(rowIndex, match.rowIndex)
    else {
      const key = bucketKey(u, v)
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key).push({ index, uv, rowIndex })
    }
  }
}

function disjointSet(size) {
  const parents = Array.from({ length: size }, (_, i) => i)
  function root(i) {
    while (parents[i] !== i) {
      parents[i] = parents[parents[i]]
      i = parents[i]
    }
    return i
  }
  function join(a, b) {
    const ra = root(a), rb = root(b)
    // The earliest original (face, corner) supplies the stable group key.
    if (ra !== rb) parents[Math.max(ra, rb)] = Math.min(ra, rb)
  }
  return { root, join }
}

const modes = new Map([
  ['vertex', 'points'], ['point', 'points'], ['v', 'points'],
  ['edge', 'edges'], ['e', 'edges'],
  ['island', 'islands'], ['i', 'islands'],
])

/**
 * Derive UV points/edges/islands from original ordered face corners. Rows are
 * visible only. Sticky Shared Location groups corners by original vertex ID
 * and identical UV, even when faces meet only at that vertex. Linked island
 * membership uses native Blender 4.3.2's UV-map tolerance, while group points
 * remain exact. Edges are grouped only when both original vertex IDs and
 * their associated UV endpoints match. UV overlap at unrelated source
 * vertices and Mark Seam flags alone do not join or split any groups.
 */
export function buildUvSelectionTopology(visible, meshFaces) {
  if (!Array.isArray(visible) || !Array.isArray(meshFaces) ||
      visible.length > meshFaces.length || visible.length > UV_VIEW_MAX_LOOPS / 3) return null

  const seen = new Set()
  const rows = []
  let cornerCount = 0
  for (const source of visible) {
    const { id, uv } = source ?? {}
    const vertices = validId(id) ? meshFaces[id] : null
    if (!Array.isArray(vertices) || vertices.length < 3 || seen.has(id) ||
        !Array.isArray(uv) || uv.length !== vertices.length) return null
    cornerCount += uv.length
    if (cornerCount > UV_VIEW_MAX_LOOPS) return null
    // Treat a collapsed UV polygon as editable; reject malformed *mesh*
    // topology so a per-face reference cannot ambiguously alias itself.
    if (!Array.from(vertices).every(validId) || new Set(vertices).size !== vertices.length ||
        !Array.from(uv).every(finitePair)) return null
    seen.add(id)
    rows.push({ id, vertices, uv: uv.map(pair => [...pair]) })
  }
  rows.sort((a, b) => a.id - b.id)
  const cornerGroups = disjointSet(cornerCount), faceGroups = disjointSet(rows.length)
  const cornerData = [], edgeGroups = new Map(), vertexLocations = new Map()
  const aliases = { points: new Map(), edges: new Map(), islands: new Map() }
  for (const [rowIndex, row] of rows.entries()) {
    const { id, vertices, uv } = row
    const start = cornerData.length
    const count = vertices.length
    for (let corner = 0; corner < count; corner++) {
      const index = cornerData.length
      cornerData.push({ ref: { face: id, corner }, uv: uv[corner], vertex: vertices[corner], rowIndex })
      const key = `${vertices[corner]}|${uv[corner][0]}:${uv[corner][1]}`
      const first = vertexLocations.get(key)
      if (first === undefined) vertexLocations.set(key, index)
      else cornerGroups.join(first, index)
    }
    row.start = start
    for (let corner = 0; corner < count; corner++) {
      const next = (corner + 1) % count
      const a = vertices[corner], b = vertices[next]
      const meshEdge = vertexPair(a, b)
      const lo = a < b ? corner : next, hi = a < b ? next : corner
      // Normalize winding with original vertex IDs. Decimal number strings
      // preserve the JS value; -0 and +0 are equal UV coordinates.
      const key = `${meshEdge}|${uv[lo][0]}:${uv[lo][1]}|${uv[hi][0]}:${uv[hi][1]}`
      const member = { a: start + corner, b: start + next }
      const first = edgeGroups.get(key)
      if (!first) edgeGroups.set(key, member)
      else {
        aliases.edges.set(`e:${id}:${corner}`, `e:${cornerKey(cornerData[first.a].ref)}`)
      }
    }
  }

  linkIslandFaces(cornerData, faceGroups)
  const pointGroups = new Map()
  for (const [index, { ref, uv }] of cornerData.entries()) {
    const root = cornerGroups.root(index)
    let point = pointGroups.get(root)
    if (!point) {
      const key = `v:${cornerKey(ref)}`
      point = { key, uv, corners: [], pointKeys: [key] }
      pointGroups.set(root, point)
    } else {
      aliases.points.set(`v:${cornerKey(ref)}`, point.key)
    }
    point.corners.push(ref)
  }
  const pointOf = i => pointGroups.get(cornerGroups.root(i))
  const points = [...pointGroups.values()]
  const uvEdges = [...edgeGroups.values()].map(({ a, b }) => {
    const p = pointOf(a), q = pointOf(b)
    return {
      key: `e:${cornerKey(cornerData[a].ref)}`,
      uv: [p.uv, q.uv],
      get corners() { return [...p.corners, ...q.corners].sort(cornerOrder) },
      pointKeys: [p.key, q.key],
    }
  })
  const islandGroups = new Map()
  for (const [rowIndex, { id, uv, start }] of rows.entries()) {
    const root = faceGroups.root(rowIndex)
    let group = islandGroups.get(root)
    if (!group) {
      group = { key: `i:${id}`, faces: [], polygons: [], corners: [], points: new Set() }
      islandGroups.set(root, group)
    } else {
      aliases.islands.set(`i:${id}`, group.key)
    }
    group.faces.push(id)
    group.polygons.push({ id, uv })
    for (let j = 0; j < uv.length; j++) {
      group.corners.push(cornerData[start + j].ref)
      group.points.add(pointOf(start + j).key)
    }
  }
  const islands = [...islandGroups.values()].map(({ points, ...group }) => ({
    ...group, pointKeys: [...points],
  }))
  return {
    points, edges: uvEdges, islands,
    _byMode: {
      points: new Map(points.map(item => [item.key, item])),
      edges: new Map(uvEdges.map(item => [item.key, item])),
      islands: new Map(islands.map(item => [item.key, item])),
    },
    _uvByCorner: new Map(cornerData.map(({ ref, uv }) => [cornerKey(ref), uv])),
    _aliases: aliases,
  }
}

/** Remap preserved original seeds after a UV-only edit changes UV grouping. */
export function remapUvSelectionKeys(topology, mode, keys) {
  const type = modes.get(mode)
  const lookup = topology?._byMode?.[type], aliases = topology?._aliases?.[type]
  if (!lookup || !aliases || !Array.isArray(keys)) return []
  return [...new Set(keys.map(key => lookup.has(key) ? key : aliases.get(key)).filter(Boolean))]
}

export function allUvElements(topology, mode) {
  return [...(topology?._byMode?.[modes.get(mode)]?.keys() ?? [])]
}

export function changeUvSelection(topology, mode, selectedKeys, hitKey, { toggle = false } = {}) {
  const lookup = topology?._byMode?.[modes.get(mode)]
  if (!lookup) return []
  if (!toggle) return lookup.has(hitKey) ? [hitKey] : []
  const next = new Set(Array.isArray(selectedKeys) ? selectedKeys.filter(key => lookup.has(key)) : [])
  if (lookup.has(hitKey)) {
    if (next.has(hitKey)) next.delete(hitKey)
    else next.add(hitKey)
  }
  return [...next]
}

function selectedElements(topology, mode, keys) {
  const lookup = topology?._byMode?.[modes.get(mode)]
  if (!lookup || !Array.isArray(keys)) return []
  return [...new Set(keys)].map(key => lookup.get(key)).filter(Boolean)
}

export function uvSelectionCorners(topology, mode, keys) {
  const elements = selectedElements(topology, mode, keys)
  if (modes.get(mode) === 'islands') {
    return elements.flatMap(item => item.corners).sort(cornerOrder).map(ref => ({ ...ref }))
  }
  const pointKeys = new Set(elements.flatMap(item => item.pointKeys))
  return [...pointKeys].flatMap(key => topology._byMode.points.get(key).corners)
    .sort(cornerOrder).map(ref => ({ ...ref }))
}

export function uvSelectionCornerValues(topology, mode, keys) {
  return uvSelectionCorners(topology, mode, keys).map(ref => ({
    ...ref, uv: [...topology._uvByCorner.get(cornerKey(ref))],
  }))
}

export function uvSelectionPivot(topology, mode, keys) {
  const selectedPoints = new Set(selectedElements(topology, mode, keys).flatMap(item => item.pointKeys))
  if (!selectedPoints.size) return null
  let u = 0, v = 0
  for (const pointKey of selectedPoints) {
    const point = topology._byMode.points.get(pointKey)
    u += point.uv[0] / selectedPoints.size
    v += point.uv[1] / selectedPoints.size
  }
  return Number.isFinite(u) && Number.isFinite(v) ? [u, v] : null
}

export function isUvSelectionView(view) {
  return !!view && [view.u, view.v, view.width, view.height, view.scale].every(Number.isFinite) &&
    view.scale > 0 && view.width > 0 && view.height > 0
}

function segmentDistance(point, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1]
  const len = Math.hypot(vx, vy)
  const ax = point[0] - a[0], ay = point[1] - a[1]
  if (len === 0) return Math.hypot(ax, ay)
  const dx = vx / len, dy = vy / len
  const along = Math.max(0, Math.min(len, ax * dx + ay * dy))
  return Math.hypot(ax - dx * along, ay - dy * along)
}

function inPolygon(point, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j], b = polygon[i]
    // Include the border, allowing exact hits on zero-area faces as well.
    if (segmentDistance(point, a, b) <= 1e-7) return true
    if ((a[1] > point[1]) !== (b[1] > point[1]) &&
        point[0] < a[0] + (b[0] - a[0]) * ((point[1] - a[1]) / (b[1] - a[1]))) inside = !inside
  }
  return inside
}

/**
 * CSS-pixel hit testing, same view transform as UV-01. Stable ties default to
 * the first original face/corner. Repeated click callers may provide the
 * previous key to cycle ambiguously overlapping hits without welding them.
 */
export function pickUvElement(topology, mode, view, x, y, radius = 7, options = {}) {
  const type = modes.get(mode)
  if (!type || !topology || !isUvSelectionView(view) ||
      ![x, y, radius].every(Number.isFinite) || radius < 0) return null
  const point = [x, y]
  const project = uv => projectUv(view, ...uv)
  const cycle = keys => keys.length
    ? keys[(keys.indexOf(options?.cycleAfter) + 1) % keys.length]
    : null
  const tieTolerancePx = 1e-9
  // Prefer polygon interiors. For a tiny/collapsed UV polygon or a click
  // just outside its border, use the nearest original boundary inside the
  // same CSS hit radius. Repeated clicks cycle ties by source face ID.
  if (type === 'islands') {
    const interiorHits = [], borderHits = []
    let bestBorder = radius
    for (const island of topology.islands) {
      let bestFace = null, bestDistance = radius
      let inside = false
      for (const face of island.polygons) {
        const projected = face.uv.map(project)
        if (!projected.every(finitePair)) continue
        if (inPolygon(point, projected)) {
          interiorHits.push({ key: island.key, face: face.id })
          inside = true
          break
        }
        if (interiorHits.length) continue
        for (let i = 0; i < projected.length; i++) {
          const distance = segmentDistance(point, projected[i], projected[(i + 1) % projected.length])
          if (!Number.isFinite(distance) || distance > radius) continue
          if (bestFace === null || distance < bestDistance - tieTolerancePx) {
            bestFace = face.id
            bestDistance = distance
          }
        }
      }
      if (inside || bestFace === null || interiorHits.length) continue
      if (bestDistance < bestBorder - tieTolerancePx) {
        bestBorder = bestDistance
        borderHits.length = 0
      }
      if (bestDistance <= bestBorder + tieTolerancePx) borderHits.push({ key: island.key, face: bestFace })
    }
    const hits = interiorHits.length ? interiorHits : borderHits
    return cycle(hits.sort((a, b) => a.face - b.face).map(hit => hit.key))
  }
  const keys = []
  let best = radius
  for (const item of topology[type]) {
    let distance
    if (type === 'points') {
      const p = project(item.uv)
      distance = Math.hypot(x - p[0], y - p[1])
    } else {
      const [a, b] = item.uv.map(project)
      distance = segmentDistance(point, a, b)
    }
    if (!Number.isFinite(distance) || distance > radius) continue
    if (distance < best - tieTolerancePx) {
      best = distance
      keys.length = 0
    }
    if (distance <= best + tieTolerancePx) keys.push(item.key)
  }
  return cycle(keys)
}

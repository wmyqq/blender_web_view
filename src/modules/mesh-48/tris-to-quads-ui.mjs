// Transport and display only. Blender owns the topology and the committed result.
export const TRIS_COMPARE_OPTIONS = Object.freeze([
  Object.freeze(['uvs', '比较 UV · Compare UVs']),
  Object.freeze(['vcols', '比较颜色属性 · Compare Color Attributes']),
  Object.freeze(['seam', '比较缝线 · Compare Seam']),
  Object.freeze(['sharp', '比较锐边 · Compare Sharp']),
  Object.freeze(['materials', '比较材质 · Compare Materials'])
])
const compareKeys = TRIS_COMPARE_OPTIONS.map(([key]) => key)
const optionKeys = ['faceThreshold', 'shapeThreshold', ...compareKeys]
const domains = ['v', 'e', 'f']
const finite = value => typeof value === 'number' && Number.isFinite(value)
const integer = value => Number.isSafeInteger(value) && value >= 0
const sequenceValid = value => integer(value) && value > 0
const hex64 = value => typeof value === 'string' && /^[\da-f]{64}$/.test(value)
const same = (a, b) => Array.isArray(a) && Array.isArray(b) &&
  a.length === b.length && a.every((value, i) => Object.is(value, b[i]))
const sorted = values => [...values].sort((a, b) => a - b)
const exactKeys = (object, keys) => !!object && typeof object === 'object' && !Array.isArray(object) &&
  Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key))
const sameOptions = (a, b) => exactKeys(a, optionKeys) && exactKeys(b, optionKeys) &&
  optionKeys.every(key => Object.is(a[key], b[key]))
const numberText = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const idsValid = (ids, count) => Array.isArray(ids) && new Set(ids).size === ids.length &&
  ids.every(id => integer(id) && id < count)
const point = xyz => Array.isArray(xyz) && xyz.length === 3 && xyz.every(finite)

export function trisToQuadsDefaults() {
  return {faceAngle: '40', shapeAngle: '40', ...Object.fromEntries(compareKeys.map(key => [key, false]))}
}

function angleRadians(value) {
  const n = typeof value === 'string' && numberText.test(value.trim()) ? Number(value) : value
  return finite(n) && n >= 0 && n <= 180 ? (n === 0 ? 0 : (n / 180) * Math.PI) : null
}

export function trisToQuadsOptions(draft) {
  if (!draft || !compareKeys.every(key => typeof draft[key] === 'boolean')) return null
  const faceThreshold = angleRadians(draft.faceAngle)
  const shapeThreshold = angleRadians(draft.shapeAngle)
  if (faceThreshold === null || shapeThreshold === null) return null
  return {faceThreshold, shapeThreshold, ...Object.fromEntries(compareKeys.map(key => [key, draft[key]]))}
}

const counts = mesh => ['vertices', 'edges', 'faces'].every(key => Array.isArray(mesh?.[key])) ?
  [mesh.vertices.length, mesh.edges.length, mesh.faces.length] : null

// CORE provides current viewport/workspace state, not an editable copy of the mesh.
export function captureTrisToQuadsScope(live) {
  const {enabled, object, mesh, mode, ids, revision, epoch, generation, workspace} = live ?? {}
  const before = counts(mesh)
  if (enabled !== true || typeof object !== 'string' || !object || object.length > 256 || object.includes('\0') ||
      mesh?.name !== object || mesh.trisToQuadsBlock !== null || mode !== 'f' ||
      !integer(revision) || !integer(epoch) || !integer(generation) || typeof workspace !== 'string' || !workspace ||
      !same(before, mesh.count) || !idsValid(ids, before[2])) return null
  const hiddenIds = mesh.hidden?.f
  if (!idsValid(hiddenIds, before[2])) return null
  const hidden = new Set(hiddenIds)
  if (ids.some(id => hidden.has(id)) || ids.filter(id => mesh.faces[id]?.length === 3).length < 2) return null
  return {object, mesh, mode, ids: sorted(ids), revision, epoch, generation, workspace, before}
}

export function trisToQuadsEligibility(live, draft) {
  const scope = captureTrisToQuadsScope(live)
  const options = trisToQuadsOptions(draft)
  return scope && options ? {...scope, options} : null
}

export function sameTrisToQuadsBase(a, b) {
  return !!a && !!b &&
    ['object', 'mesh', 'mode', 'revision', 'epoch', 'generation', 'workspace'].every(key => Object.is(a[key], b[key])) &&
    same(a.ids, b.ids) && same(a.before, b.before)
}

export function sameTrisToQuadsScope(a, b) {
  return sameTrisToQuadsBase(a, b) && sameOptions(a.options, b.options)
}

const body = scope => ({mode: scope.mode, ids: [...scope.ids], ...scope.options})

export function trisToQuadsPreviewCommand(scope, live, draft, sequence) {
  return sequenceValid(sequence) && sameTrisToQuadsScope(scope, trisToQuadsEligibility(live, draft)) ?
    {object: scope.object, revision: scope.revision, sequence, triangles: body(scope)} : null
}

function flagsValid(flags, count) {
  return exactKeys(flags, domains) && domains.every((domain, i) => idsValid(flags[domain], count[i]))
}

const edgeKey = (a, b) => a < b ? a + ':' + b : b + ':' + a

function geometryValid(mesh, count) {
  if (!same(counts(mesh), count) || !mesh.vertices.every(point) ||
      !mesh.edges.every(edge => edge?.length === 2 && idsValid(edge, count[0])) ||
      !mesh.faces.every(face => face?.length >= 3 && idsValid(face, count[0]))) return false
  const edges = new Set(mesh.edges.map(([a, b]) => edgeKey(a, b)))
  return edges.size === count[1] && mesh.faces.every(face =>
    face.every((v, i) => edges.has(edgeKey(v, face[(i + 1) % face.length]))))
}

function resultValid(result, scope) {
  if (!result || !scope || result.kind !== 'TRIS_TO_QUADS' || result.object !== scope.object ||
      result.mode !== 'f' || !same(result.sourceIds, scope.ids) || !sameOptions(result.options, scope.options) ||
      !same(result.before, scope.before) || !hex64(result.signature) ||
      !Array.isArray(result.after) || result.after.length !== 3 || !result.after.every(integer)) return false
  const joined = result.before[2] - result.after[2]
  if (joined < 1 || joined > Math.floor(scope.ids.length / 2) ||
      result.before[0] !== result.after[0] || result.before[1] - result.after[1] !== joined ||
      !geometryValid(result, result.after) || !flagsValid(result.hidden, result.after) ||
      !flagsValid(result.selectedDomains, result.after) || !same(result.selected, result.selectedDomains.f)) return false
  return domains.every(domain => {
    const hidden = new Set(result.hidden[domain])
    return result.selectedDomains[domain].every(id => !hidden.has(id))
  })
}

export function validTrisToQuadsPreview(result, scope, sequence) {
  return sequenceValid(sequence) && result?.revision === scope?.revision && result?.sequence === sequence &&
    hex64(result.proof) && resultValid(result, scope)
}

// Retire the exact server envelope even if its native geometry failed validation.
export function trisToQuadsCancelCommand(scope, result, sequence) {
  return !!scope && !!result && sequenceValid(sequence) && result.sequence === sequence &&
    result.object === scope.object && result.revision === scope.revision && hex64(result.proof) ?
    {object: scope.object, revision: scope.revision, sequence, proof: result.proof} : null
}

export function trisToQuadsCommand(scope, live, draft, result, sequence, confirmed) {
  return confirmed === true && sameTrisToQuadsScope(scope, trisToQuadsEligibility(live, draft)) &&
    validTrisToQuadsPreview(result, scope, sequence) ?
    {op: 'tris_to_quads', object: scope.object, revision: scope.revision,
      data: {...body(scope), confirm: true, sequence, proof: result.proof}} : null
}

const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const samePosition = (a, b) => point(a) && point(b) && a.every((value, i) => Math.abs(value - b[i]) <= 5.1001e-8)
function sameFace(a, b) {
  if (a.length !== b.length) return false
  const offset = b.indexOf(a[0])
  return offset >= 0 && a.every((id, i) => id === b[(offset + i) % b.length])
}

export function validTrisToQuadsReceipt(reply, scope, preview, sequence) {
  const result = reply?.trisToQuads
  const mesh = reply?.mesh
  if (!validTrisToQuadsPreview(preview, scope, sequence) || !resultValid(result, scope) ||
      reply.revision !== scope.revision + 1 || mesh?.name !== scope.object || !same(mesh.count, result.after) ||
      !same(reply.selected, result.selected) || !geometryValid(mesh, result.after) ||
      !flagsValid(mesh.hidden, result.after)) return false
  return ['signature', 'after', 'vertices', 'edges', 'faces', 'selected'].every(key => exact(result[key], preview[key])) &&
    domains.every(domain => same(mesh.hidden[domain], result.hidden[domain]) &&
      same(result.hidden[domain], preview.hidden[domain]) &&
      same(result.selectedDomains[domain], preview.selectedDomains[domain])) &&
    mesh.vertices.every((xyz, i) => samePosition(xyz, result.vertices[i])) &&
    mesh.edges.every(([a, b], i) => edgeKey(a, b) === edgeKey(...result.edges[i])) &&
    mesh.faces.every((face, i) => sameFace(face, result.faces[i]))
}

// CORE's existing weld-preview overlay understands this payload; no optimistic geometry.
export function trisToQuadsOverlay(preview, scope, sequence) {
  if (!validTrisToQuadsPreview(preview, scope, sequence)) return null
  const before = scope.mesh
  if (!geometryValid(before, scope.before)) return null
  // Only show removed edges when raw index correspondence is confirmed. CORE
  // may still render the counts on valid native previews that reorder vertices.
  if (!before.vertices.every((p, i) => samePosition(p, preview.vertices[i]))) return null
  const keep = new Set(preview.edges.map(([a, b]) => edgeKey(a, b)))
  const removedEdges = before.edges.filter(([a, b]) => !keep.has(edgeKey(a, b)))
    .map(([a, b]) => [before.vertices[a], before.vertices[b]])
  return removedEdges.length === scope.before[1] - preview.after[1] ?
    {object: scope.object, removedEdges, removedTriangles: [], removedPoints: []} : null
}

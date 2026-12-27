// The native result never comes from the browser. Bind the immutable worker
// receipt to one archive revision, raw object, selection and parameter set.
import {randomBytes} from 'node:crypto'

const domains = ['v', 'e', 'f']
const fields = ['type', 'useMerge', 'mergeFactor', 'twistOffset', 'numberCuts', 'interpolation',
  'smoothness', 'profileShapeFactor', 'profileShape']
const parameters = ['mode', 'ids', ...fields]
const resultFields = ['object', 'kind', 'mode', 'sourceIds', 'options', 'before', 'after',
  'vertices', 'edges', 'faces', 'selectedDomains', 'selected', 'hidden', 'signature']
const types = ['SINGLE', 'CLOSED', 'PAIRS']
const interpolations = ['LINEAR', 'PATH', 'SURFACE']
const profiles = ['SMOOTH', 'SPHERE', 'ROOT', 'INVERSE_SQUARE', 'SHARP', 'LINEAR']
const keys = (o, wanted) => !!o && typeof o === 'object' && !Array.isArray(o) &&
  Object.keys(o).length === wanted.length && wanted.every(k => Object.hasOwn(o, k))
const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
const num = (n, lo, hi) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i])
const seq = n => Number.isSafeInteger(n) && n > 0
const context = c => !!c && typeof c.entry === 'string' && c.entry.length > 0 &&
  Number.isSafeInteger(c.revision) && c.revision >= 0
const objectName = n => typeof n === 'string' && n.length > 0 && n.length <= 256 && !n.includes('\0')
const hex = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v)
const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)
const edgeKey = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`
const ordered = a => [...a].sort((a, b) => a - b)
const indices = (a, limit, size = null) => Array.isArray(a) && a.length <= limit &&
  (size === null || a.length === size) && a.every(n => int(n, 0, limit - 1)) && new Set(a).size === a.length
const flagSet = (r, counts) => keys(r, domains) && domains.every((k, i) =>
  indices(r[k], counts[i]) && r[k].every((v, j) => j === 0 || r[k][j - 1] < v))
const options = d => types.includes(d.type) && typeof d.useMerge === 'boolean' &&
  num(d.mergeFactor, 0, 1) && int(d.twistOffset, -1_000, 1_000) &&
  int(d.numberCuts, 0, 1_000) && interpolations.includes(d.interpolation) &&
  num(d.smoothness, 0, 1_000) && num(d.profileShapeFactor, -1_000, 1_000) &&
  profiles.includes(d.profileShape)
const request = (d, limit) => domains.includes(d.mode) && indices(d.ids, limit) && d.ids.length > 0 && options(d)

function validResult(r, object, d, limit) {
  const counts = a => Array.isArray(a) && a.length === 3 && a.every(n => int(n, 0, limit))
  if (!keys(r, resultFields) || r.object !== object || r.kind !== 'BRIDGE_EDGE_LOOPS' ||
      r.mode !== d.mode || !same(r.sourceIds, ordered(d.ids)) || !keys(r.options, fields) ||
      !fields.every(k => r.options[k] === d[k]) || !hex(r.signature) || !counts(r.before) || !counts(r.after) ||
      r.before[0] < 2 || r.before[1] === 0 || (d.useMerge ? r.after[0] >= r.before[0] : r.after[2] === 0) ||
      d.ids.some(i => i >= r.before[domains.indexOf(d.mode)])) return false
  const [v, e, f] = r.after
  if (!Array.isArray(r.vertices) || r.vertices.length !== v || !r.vertices.every(point) ||
      !Array.isArray(r.edges) || r.edges.length !== e || !r.edges.every(edge => indices(edge, v, 2)) ||
      !Array.isArray(r.faces) || r.faces.length !== f ||
      !flagSet(r.selectedDomains, r.after) || !same(r.selected, r.selectedDomains[d.mode]) ||
      !flagSet(r.hidden, r.after)) return false
  if (domains.some(k => {
    const h = new Set(r.hidden[k])
    return r.selectedDomains[k].some(i => h.has(i))
  })) return false
  const edges = new Set(r.edges.map(([a, b]) => edgeKey(a, b)))
  if (edges.size !== e) return false
  let loops = 0
  for (const row of r.faces) {
    if (!indices(row, v) || row.length < 3 || (loops += row.length) > 4 * limit ||
        row.some((a, i) => !edges.has(edgeKey(a, row[(i + 1) % row.length])))) return false
  }
  return true
}

export function createBridgeEdgeLoopsPreviewProof({limit = 30_000} = {}) {
  let pending = null
  const invalidate = () => { pending = null }

  function issue(c, object, sequence, data, native) {
    invalidate()
    if (!context(c) || !objectName(object) || !seq(sequence) || !keys(data, parameters) ||
        !request(data, limit) || !validResult(native, object, data, limit)) return null
    const proof = randomBytes(32).toString('hex')
    const input = {...data, ids: ordered(data.ids)}
    pending = {proof, entry: c.entry, revision: c.revision, object, sequence, input,
      expected: structuredClone(native)}
    return proof
  }

  function consume(c, object, data) {
    const p = pending
    invalidate()
    if (!p || !context(c) || !keys(data, [...parameters, 'confirm', 'sequence', 'proof']) ||
        !request(data, limit) || data.confirm !== true || data.proof !== p.proof ||
        c.entry !== p.entry || c.revision !== p.revision || object !== p.object ||
        data.sequence !== p.sequence || data.mode !== p.input.mode || !same(ordered(data.ids), p.input.ids) ||
        fields.some(k => data[k] !== p.input[k])) return null
    return {...p.input, confirm: true, expected: p.expected}
  }

  function observeObject(object) {
    if (pending && objectName(object) && pending.object !== object) invalidate()
  }

  function cancel(c, object, sequence, proof) {
    if (!pending || !context(c) || c.entry !== pending.entry || c.revision !== pending.revision ||
        object !== pending.object || sequence !== pending.sequence || proof !== pending.proof) return false
    invalidate()
    return true
  }

  return {invalidate, issue, consume, observeObject, cancel}
}

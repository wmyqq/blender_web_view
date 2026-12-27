import {randomBytes} from 'node:crypto'

const domains = ['v', 'e', 'f']
const options = ['faceThreshold', 'shapeThreshold', 'uvs', 'vcols', 'seam', 'sharp', 'materials']
const params = ['mode', 'ids', ...options]
const fields = ['object', 'kind', 'mode', 'sourceIds', 'options', 'before', 'after',
  'vertices', 'edges', 'faces', 'selectedDomains', 'selected', 'hidden', 'signature']
const keys = (obj, names) => !!obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === names.length && names.every(key => Object.hasOwn(obj, key))
const integer = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi
const sequence = n => integer(n, 1, Number.MAX_SAFE_INTEGER)
const isContext = c => typeof c?.entry === 'string' && c.entry.length > 0 &&
  integer(c.revision, 0, Number.MAX_SAFE_INTEGER)
const isName = n => typeof n === 'string' && n.length > 0 && n.length <= 256 && !n.includes('\0')
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i])
const order = a => [...a].sort((x, y) => x - y)
const indexList = (a, count, size = null) => Array.isArray(a) && a.length <= count &&
  (size === null || a.length === size) && a.every(n => integer(n, 0, count - 1)) &&
  new Set(a).size === a.length
const angle = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= Math.PI
const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)
const hex = s => typeof s === 'string' && /^[\da-f]{64}$/.test(s)
const edgeKey = (a,b) => a < b ? a + ':' + b : b + ':' + a
const flags = (s, counts) => keys(s, domains) && domains.every((k, i) =>
  indexList(s[k], counts[i]) && same(s[k], order(s[k])))
const validRequest = (d, limit) => d.mode === 'f' && indexList(d.ids, limit) && d.ids.length >= 2 &&
  options.every((k,i) => i < 2 ? angle(d[k]) : typeof d[k] === 'boolean')

function receipt(r, object, d, limit) {
  const counts = a => Array.isArray(a) && a.length === 3 && a.every(n => integer(n, 0, limit))
  if (!keys(r, fields) || r.object !== object || r.kind !== 'TRIS_TO_QUADS' || r.mode !== 'f' ||
      !same(r.sourceIds, order(d.ids)) || !keys(r.options, options) ||
      !options.every(k => r.options[k] === d[k]) || !hex(r.signature) ||
      !counts(r.before) || !counts(r.after) || d.ids.some(i => i >= r.before[2])) return false
  const [v,e,f] = r.after
  const joined = r.before[2] - f
  if (v !== r.before[0] || joined <= 0 || joined > Math.floor(d.ids.length / 2) || e !== r.before[1] - joined ||
      !Array.isArray(r.vertices) || r.vertices.length !== v || !r.vertices.every(point) ||
      !Array.isArray(r.edges) || r.edges.length !== e || !r.edges.every(edge => indexList(edge, v, 2)) ||
      !Array.isArray(r.faces) || r.faces.length !== f ||
      !flags(r.selectedDomains, r.after) || !same(r.selected, r.selectedDomains.f) || !flags(r.hidden, r.after)) return false
  if (domains.some(k => {
    const hidden = new Set(r.hidden[k])
    return r.selectedDomains[k].some(i => hidden.has(i))
  })) return false
  const edges = new Set(r.edges.map(([a,b]) => edgeKey(a,b)))
  let count = 0
  return edges.size === e && r.faces.every(face => indexList(face,v) && face.length >= 3 &&
    (count += face.length) <= 4 * limit && face.every((a,i) => edges.has(edgeKey(a,face[(i+1)%face.length]))))
}

export function createTrisToQuadsPreviewProof({limit = 30_000} = {}) {
  let pending = null

  function invalidate() { pending = null }
  function issue(c, object, seq, data, native) {
    invalidate()
    if (!isContext(c) || !isName(object) || !sequence(seq) || !keys(data, params) ||
        !validRequest(data, limit) || !receipt(native, object, data, limit)) return null
    const proof = randomBytes(32).toString('hex')
    pending = {proof, entry:c.entry, revision:c.revision, object, seq,
      input:{...data, ids:order(data.ids)}, expected:structuredClone(native)}
    return proof
  }
  const identity = (p,c,object) => !!p && isContext(c) && c.entry === p.entry &&
    c.revision === p.revision && object === p.object
  function observeObject(object) {
    if (pending && isName(object) && object !== pending.object) invalidate()
  }
  function cancel(c, object, seq, proof) {
    if (!identity(pending,c,object) || pending.seq !== seq || pending.proof !== proof) return false
    invalidate()
    return true
  }
  function consume(c, object, data) {
    const p = pending
    invalidate()
    if (!identity(p,c,object) || !keys(data,[...params,'confirm','sequence','proof']) ||
        !validRequest(data,limit) || data.confirm !== true || data.sequence !== p.seq ||
        data.proof !== p.proof || !same(order(data.ids),p.input.ids) ||
        options.some(k => data[k] !== p.input[k])) return null
    return {...p.input, confirm:true, expected:p.expected}
  }
  return {cancel, consume, invalidate, issue, observeObject}
}

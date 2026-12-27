import { unprojectUv, UV_VIEW_MAX_LOOPS } from '../uv-01/uv-view.mjs'
import {
  isUvSelectionView, uvSelectionCornerValues, uvSelectionPivot,
} from './uv-selection.mjs'

export const UV_TRANSFORM_MAX_CORNERS = UV_VIEW_MAX_LOOPS
export const UV_TRANSFORM_MAX_COORD = 1_000_000
const MAX_PARAMETER = 3.4028234663852886e38
const MIN_START_PX = 0.5
const kinds = new Set(['G', 'R', 'S'])

export const DEFAULT_UV_TRANSFORM_SNAP = Object.freeze({
  translate: 0.01, // UV units
  rotate: Math.PI / 36, // radians (5 degrees)
  scale: 0.1, // factor steps from identity
})

const validParam = x => Number.isFinite(x) && Math.abs(x) <= MAX_PARAMETER
const validCoord = x => Number.isFinite(x) && Math.abs(x) <= UV_TRANSFORM_MAX_COORD
const pairOf = (pair, valid) => Array.isArray(pair) && pair.length === 2 && valid(pair[0]) && valid(pair[1])
const lockAxis = axis => axis == null ? -1 : axis === 'X' || axis === 'U' ? 0 : axis === 'Y' || axis === 'V' ? 1 : null
const offset = ([x, y], [u, v]) => [x - u, y - v]

function validScope(scope) {
  return !!scope && Number.isSafeInteger(scope.revision) && scope.revision >= 0 &&
    typeof scope.object === 'string' && !!scope.object && typeof scope.uvMap === 'string' && !!scope.uvMap &&
    (scope.epoch === undefined || Number.isSafeInteger(scope.epoch) && scope.epoch >= 0)
}

export function sameUvTransformScope(expected, current) {
  return validScope(expected) && validScope(current) &&
    ['revision', 'object', 'uvMap', 'epoch'].every(key => expected[key] === current[key])
}

/**
 * Capture the selected original corners, a stable view and a fixed pivot.
 * The default is the arithmetic mean of selected *connected UV points*;
 * duplicated corners at a welded point do not bias the pivot.
 */
export function captureUvTransform({ kind, topology, mode, keys, view, x, y, pivot, scope } = {}) {
  if (!kinds.has(kind) || !isUvSelectionView(view) || ![x, y].every(Number.isFinite) ||
      scope != null && !validScope(scope)) return null
  const source = uvSelectionCornerValues(topology, mode, keys)
  if (!source.length || source.length > UV_TRANSFORM_MAX_CORNERS ||
      !source.every(row => pairOf(row.uv, validCoord))) return null
  const center = pivot === undefined ? uvSelectionPivot(topology, mode, keys) : pivot
  if (!pairOf(center, validParam)) return null
  const start = unprojectUv(view, x, y)
  if (!pairOf(start, Number.isFinite)) return null
  const radial = offset(start, center)
  const radialLength = Math.hypot(...radial)
  if (kind !== 'G' && (!Number.isFinite(radialLength) || radialLength < MIN_START_PX / view.scale)) return null
  return Object.freeze({
    kind,
    pivot: Object.freeze([...center]),
    corners: Object.freeze(source.map(({ face, corner }) => Object.freeze({ face, corner }))),
    source: Object.freeze(source.map(({ face, corner, uv }) => Object.freeze({ face, corner, uv: Object.freeze(uv) }))),
    view: Object.freeze({ ...view }),
    start: Object.freeze(start),
    pointer: Object.freeze([x, y]),
    radial: Object.freeze(radial),
    scope: scope == null ? null : Object.freeze({
      revision: scope.revision, object: scope.object, uvMap: scope.uvMap, epoch: scope.epoch,
    }),
  })
}

function increment(snap, key) {
  if (snap == null || snap === false) return false
  if (snap !== true && (typeof snap !== 'object' || Array.isArray(snap))) return null
  const value = snap === true || !Object.hasOwn(snap, key) ? DEFAULT_UV_TRANSFORM_SNAP[key] : snap[key]
  return validParam(value) && value > 0 ? value : null
}

function snapNumber(value, step, origin = 0) {
  if (!step) return value
  const normalized = (value - origin) / step
  // Symmetric rounding (unlike Math.round on a negative half), with a tiny
  // allowance for a decimal increment represented either side of .5.
  const abs = Math.abs(normalized)
  const units = Math.round(abs + (abs < 1e6 ? Number.EPSILON * abs : 0))
  return origin + Math.sign(normalized) * units * step
}

/**
 * Evaluate the native mutation payload purely against the captured state.
 * No source data are modified. Display rounds to float32 like Blender's
 * FLOAT2 layer and regards an identical rounded result as a no-op.
 */
export function applyUvTransformPreview(gesture, parameter, { scope } = {}) {
  if (!gesture || !kinds.has(gesture.kind) || !Array.isArray(gesture.source) ||
      !gesture.source.length || gesture.source.length > UV_TRANSFORM_MAX_CORNERS ||
      !pairOf(gesture.pivot, validParam) || gesture.scope && !sameUvTransformScope(gesture.scope, scope)) return null
  const { kind, pivot, corners } = gesture
  const [pu, pv] = pivot
  let payload, transform
  if (kind === 'G') {
    if (!pairOf(parameter?.delta, validParam)) return null
    const [dx, dy] = parameter.delta
    payload = { delta: [dx, dy] }
    transform = ([u, v]) => [dx === 0 ? u : u + dx, dy === 0 ? v : v + dy]
  } else if (kind === 'R') {
    if (!validParam(parameter?.angle)) return null
    const { angle } = parameter
    const cosine = Math.cos(angle), sine = Math.sin(angle)
    payload = { angle }
    transform = angle === 0 ? uv => uv : ([u, v]) => [
      pu + (u - pu) * cosine - (v - pv) * sine,
      pv + (u - pu) * sine + (v - pv) * cosine,
    ]
  } else {
    if (!pairOf(parameter?.scale, validParam)) return null
    const [sx, sy] = parameter.scale
    payload = { scale: [sx, sy] }
    transform = ([u, v]) => [sx === 1 ? u : pu + (u - pu) * sx, sy === 1 ? v : pv + (v - pv) * sy]
  }
  const updates = []
  let noop = true
  for (const { face, corner, uv } of gesture.source) {
    // Backend rounds exactly once to FLOAT2 storage. Coordinates outside
    // the unit tile are deliberately allowed; there is no implicit clamp.
    const next = transform(uv).map(Math.fround)
    if (!pairOf(next, validCoord)) return null
    if (!next.every((value, i) => value === Math.fround(uv[i]))) noop = false
    updates.push({ face, corner, uv: next })
  }
  return { kind, pivot, corners, ...payload, updates, noop }
}

/**
 * G: pointer displacement. R: signed CCW UV angle (single turn);
 * S: signed radial ratio, or component ratio on a locked U/V axis.
 * X/Y (also U/V) constrain G and S only; R is about the normal to UV space.
 */
export function previewUvTransform(gesture, x, y, { axis = null, snap = false, scope } = {}) {
  if (!gesture || !kinds.has(gesture.kind) || !isUvSelectionView(gesture.view) ||
      ![x, y].every(Number.isFinite)) return null
  const { kind, view, pivot, radial, pointer } = gesture
  const lock = lockAxis(axis)
  if (lock === null) return null
  let parameter
  if (kind === 'G') {
    const step = increment(snap, 'translate')
    if (step === null) return null
    const dx = (x - pointer[0]) / view.scale, dy = -(y - pointer[1]) / view.scale
    parameter = { delta: [lock === 1 ? 0 : snapNumber(dx, step), lock === 0 ? 0 : snapNumber(dy, step)] }
  } else {
    const current = offset(unprojectUv(view, x, y), pivot)
    if (!pairOf(current, Number.isFinite)) return null
    const initialLength = Math.hypot(...radial), length = Math.hypot(...current)
    if (!Number.isFinite(initialLength) || !Number.isFinite(length)) return null
    if (kind === 'R') {
      const step = increment(snap, 'rotate')
      if (step === null || length === 0) return null
      // Normalize the vector inputs to avoid overflow in cross/dot products.
      const ax = radial[0] / initialLength, ay = radial[1] / initialLength
      const bx = current[0] / length, by = current[1] / length
      parameter = { angle: snapNumber(Math.atan2(ax * by - ay * bx, ax * bx + ay * by), step) }
    } else {
      const step = increment(snap, 'scale')
      if (step === null || lock >= 0 && Math.abs(radial[lock]) < MIN_START_PX / view.scale) return null
      const negative = length > 0 &&
        radial[0] / initialLength * (current[0] / length) + radial[1] / initialLength * (current[1] / length) < 0
      const factor = lock < 0 ? (negative ? -1 : 1) * length / initialLength : current[lock] / radial[lock]
      const snapped = snapNumber(factor, step, 1)
      parameter = { scale: [lock === 1 ? 1 : snapped, lock === 0 ? 1 : snapped] }
    }
  }
  return applyUvTransformPreview(gesture, parameter, { scope })
}

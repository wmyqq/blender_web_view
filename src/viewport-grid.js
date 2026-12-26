import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Color } from 'three'

// Break the viewport's world-space grid into short, connected segments.
// A single line extending behind the perspective camera can be lost when
// it straddles the near clipping plane (especially in software WebGL).
// The unit spacing, origin, plane and extent remain the same as GridHelper.
const segmentLength = 4
export function viewportGrid(half = 100, unit = 1) {
  const positions = [], colors = []
  const minor = new Color(0x414141), major = new Color(0x555555)
  for (let k = -half; k <= half; k += unit) {
    if (k === 0) continue // The separately coloured axis passes through zero.
    const color = k % (10 * unit) === 0 ? major : minor
    for (let s = -half; s < half; s += segmentLength * unit) {
      const t = Math.min(half, s + segmentLength * unit)
      positions.push(k, 0, s, k, 0, t, s, 0, k, t, 0, k)
      for (let i = 0; i < 4; i++) colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new LineSegments(geometry, new LineBasicMaterial({vertexColors:true, depthWrite:false}))
}
export function viewportGridAxis(axis, color, half = 100) {
  const positions = []
  for (let s = -half; s < half; s += segmentLength) {
    const a = [0,0,0], b = [0,0,0]
    a[axis] = s; b[axis] = Math.min(half,s+segmentLength)
    positions.push(...a,...b)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return new LineSegments(geometry, new LineBasicMaterial({color, opacity:.85, transparent:true, depthWrite:false}))
}

// Measured projection of one world-space extrusion ray at a reference distance.
export function extrusionDrag(origin, tip, anchor, probeDistance) {
  const clean = point => point && Array.isArray(point.xy) && point.xy.length === 2 &&
    point.xy.every(Number.isFinite) && Number.isFinite(point.w) && point.w > 0
  if (!clean(origin) || !clean(tip) || !Array.isArray(anchor) || anchor.length !== 2 ||
      !anchor.every(Number.isFinite) || !Number.isFinite(probeDistance) || probeDistance <= 0) return null
  const dx = tip.xy[0] - origin.xy[0], dy = tip.xy[1] - origin.xy[1]
  const length2 = dx*dx + dy*dy
  if (!Number.isFinite(length2) || length2 < 16) return null
  const mo = [...anchor], w0 = origin.w, w1 = tip.w, slope = w1 - w0
  return (position, precision = false) => {
    if (!Array.isArray(position) || position.length !== 2 || !position.every(Number.isFinite)) return null
    const fraction = ((position[0]-mo[0])*dx + (position[1]-mo[1])*dy) / length2
    const divisor = w1-fraction*slope
    if (!Number.isFinite(divisor) || divisor <= 1e-9 * Math.max(w0,w1)) return null
    const distance = fraction*w0/divisor*probeDistance*(precision?.1:1)
    return Number.isFinite(distance) && Math.abs(distance)<=1000 ? distance : null
  }
}

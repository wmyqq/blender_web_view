/**
 * Blender modifier type labels shared by the stack view and future controls.
 * Keep this table presentation-only: capability and write guards stay in the
 * owning modifier modules.
 */
export const MODIFIER_KIND_LABELS = Object.freeze({
  ARRAY: '阵列',
  BEVEL: '倒角',
  BOOLEAN: '布尔',
  DECIMATE: '简化（平面）',
  EDGE_SPLIT: '拆边',
  MIRROR: '镜像',
  SCREW: '螺旋',
  SOLIDIFY: '实体化',
  SUBSURF: '细分曲面',
  TRIANGULATE: '三角化',
  WELD: '焊接',
})

export function modifierKindLabel(kind) {
  return MODIFIER_KIND_LABELS[kind] ?? kind
}

export const bevelLimitOptions = Object.freeze([
  Object.freeze({value:'NONE', label:'不限制', description:'None：不按角度或权重筛选。'}),
  Object.freeze({value:'ANGLE', label:'角度', description:'Angle：按相邻面的夹角筛选。'}),
  Object.freeze({value:'WEIGHT', label:'权重', description:'Weight：由修改器所用的权重属性筛选。'}),
])

// Blender stores the angle as float32 radians. Show an easy-to-read decimal
// without changing the native value, including the float32 value just over π.
const nativeAngle = degrees => Math.fround(degrees * (Math.PI / 180))
const validAngle = value => Number.isFinite(value) && value >= 0 && value <= 180

export const bevelAngleApplies = (affect, limitMethod) =>
  limitMethod === 'ANGLE' && affect !== 'VERTICES'

export function bevelWeightInfo({affect, edgeWeight, vertexWeight}) {
  if (affect === 'EDGES') return {
    domain:'边域', title:'Edge Weight Attribute', name:edgeWeight||'',
    hint:edgeWeight==='bevel_weight_edge'?'可用 F3 设置边倒角权重。':'F3 边倒角权重只编辑默认边属性。',
  }
  if (affect === 'VERTICES') return {
    domain:'点域', title:'Vertex Weight Attribute', name:vertexWeight||'',
    hint:'F3 边倒角权重不影响点域。',
  }
  return null
}

export function displayBevelAngle(value) {
  if (!Number.isFinite(value)) return null
  const bounded = Math.max(0, Math.min(180, value))
  for (let digits = 1; digits <= 8; digits++) {
    const rounded = Number(bounded.toPrecision(digits))
    if (validAngle(rounded) && nativeAngle(rounded) === nativeAngle(bounded)) return rounded
  }
  return bounded
}

export function bevelLimitPatch(current, draft) {
  const patch = {}
  if (draft.limitMethod !== current.limitMethod &&
      bevelLimitOptions.some(option => option.value === draft.limitMethod)) {
    patch.limitMethod = draft.limitMethod
  }
  if (bevelAngleApplies(current.affect,patch.limitMethod ?? current.limitMethod) &&
      validAngle(draft.angleLimit) && Number.isFinite(current.angleLimit) &&
      nativeAngle(draft.angleLimit) !== nativeAngle(displayBevelAngle(current.angleLimit))) {
    patch.angleLimit = draft.angleLimit
  }
  return patch
}

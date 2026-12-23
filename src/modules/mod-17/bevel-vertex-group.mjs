const encoder = new TextEncoder()
const validReference = (name) => typeof name === 'string' && name.length > 0
  && !/[\u0000\ud800-\udfff]/u.test(name) && encoder.encode(name).length <= 63

export const bevelVertexGroupOption = Object.freeze({
  value:'VGROUP', label:'顶点组', description:'Vertex Group：由当前网格的现有顶点组限制倒角。',
})

export function bevelVertexGroupCatalog(info) {
  const items = []
  const names = new Set()
  if (!Array.isArray(info?.groups) || info.groups.length > 64) {
    return {available:false, reason:'未取得当前网格完整的顶点组列表。', items:[]}
  }
  for (const group of info.groups) {
    if (!validReference(group?.name) || !Array.isArray(group.members) || names.has(group.name)) {
      return {available:false, reason:'当前网格的顶点组列表不完整，不能更改绑定。', items:[]}
    }
    items.push({name:group.name, locked:group.locked === true, memberCount:group.members.length})
    names.add(group.name)
  }
  // MESH-20 also uses `block` for read-only meshes; any such existing rows can be
  // displayed exactly, but v1 does not offer a new binding from a blocked catalog.
  return {available:info.block === null, reason:typeof info.block === 'string' ? info.block : null, items}
}

export const bevelVertexGroupDraft = (bevel) => ({
  // A dormant Blender value is archive data, not an affirmative selection for a new limit.
  vertexGroup:bevel?.limitMethod === 'VGROUP' ? (bevel.vertexGroup ?? null) : '',
})

function emptyGroupHint(inverted, affect) {
  if (inverted === false) return '已绑定有效空组，未反相时不会产生倒角。'
  if (inverted !== true) return '已绑定有效空组，未反相时不会产生倒角；反相可改变参与范围。'
  if (affect === 'EDGES') return '已绑定有效空组，但开启了反相，可能对整个网格的边倒角。'
  return '已绑定有效空组，但开启了反相，可能影响整个网格。实际效果取决于 Blender 原生权重数据。'
}

export function bevelVertexGroupStatus(name, catalog, inverted=null, affect=null) {
  if (name === '') return {kind:'unbound', entry:null,
    hint:'未绑定顶点组。Blender 可能倒角整个网格；请选择现有组修复。'}
  const entry = catalog.items.find(group=>group.name === name)
  if (entry) return {kind:entry.memberCount ? 'bound' : 'empty', entry,
    hint:entry.memberCount ? null : emptyGroupHint(inverted, affect)}
  if (typeof name === 'string' && catalog.available) return {kind:'missing', entry:null,
    hint:'当前网格没有这个精确名称的顶点组。原绑定保留；未解析的绑定可能不限制倒角。'}
  return {kind:'unavailable', entry:null,
    hint:'当前无法确认原绑定是否有效。保留原值，建议在 Blender 核对。'}
}

export function bevelVertexGroupRule(affect, inverted=null) {
  const qualifier = inverted === true ? '使用反相后的有效权重（未入组点按 1）。' : inverted === false ? '' : '以下规则以未反相为例。'
  const field = inverted === true ? '有效权重' : '权重'
  if (affect === 'VERTICES') return `Vertices：${qualifier}顶点${field}至少为 0.5 才通过筛选；原网格已有权重层时，按原始组权重缩放倒角幅度（Blender 4.3.2）。`
  if (affect === 'EDGES') return `Edges：${qualifier}一条边的两个端点${field}都至少为 0.5 才会倒角；权重只用于筛选边。`
  return null
}

export function bevelVertexGroupPatch(current, draft, catalog) {
  if (draft?.limitMethod !== 'VGROUP') return {valid:true, patch:{}}
  const entering = current?.limitMethod !== 'VGROUP'
  const name = draft.vertexGroup
  if (!entering && name === (current.vertexGroup ?? null)) {
    // Never echo a missing, unbound, or unavailable imported value to RNA.
    return {valid:true, patch:{}}
  }
  if (!catalog.available || !validReference(name) || !catalog.items.some(item=>item.name === name)) {
    return {valid:false, patch:{}}
  }
  return {valid:true, patch:{...(entering ? {limitMethod:'VGROUP'} : {}),vertexGroup:name}}
}

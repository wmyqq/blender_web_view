export const VERTEX_GROUP_MAX_IDS = 2000
export const VERTEX_GROUP_MAX_COUNT = 64
export const VERTEX_GROUP_MAX_MEMBERSHIPS = 100000

const utf8 = new TextEncoder()

export function vertexGroupName(input, groups) {
  const name = input.trim()
  if (!name) return {name, error: '请输入组名。'}
  if (/[\u0000-\u001f\u007f-\u009f\ud800-\udfff]/u.test(name)) {
    return {name, error: '组名不能包含控制字符或无效字符。'}
  }
  if (utf8.encode(name).length > 63) return {name, error: '组名最多 63 个 UTF-8 字节。'}
  if (groups.some(group => group.name === name)) return {name, error: '已有同名顶点组。'}
  return {name, error: null}
}

export function visibleVertexIds(ids, hidden) {
  const result = new Set()
  for (const id of ids) {
    if (Number.isSafeInteger(id) && id >= 0 && !hidden.has(id)) result.add(id)
  }
  return [...result].sort((a, b) => a - b)
}

export function selectedMemberships(selection, members) {
  let inGroup = 0
  let mixed = false
  let weight = null
  for (const id of selection) {
    if (!members.has(id)) continue
    inGroup++
    const stored = Math.fround(members.get(id))
    if (weight === null) weight = stored
    else if (stored !== weight) mixed = true
  }
  let display = null
  if (weight !== null && !mixed) {
    // Show a short decimal, but don't round away a different stored float32 weight.
    for (let precision = 1; precision <= 9; precision++) {
      const rounded = Number(weight.toPrecision(precision))
      if (Math.fround(rounded) === weight) {
        display = String(rounded)
        break
      }
    }
  }
  return {inGroup, outside: selection.length - inGroup, mixed, display}
}

export function vertexGroupActions({available, vertexEditing, group, members = new Map(group?.members ?? []),
  membershipCount = members.size, ids, hidden, weight, draftValid}) {
  const selection = visibleVertexIds(ids, hidden)
  const editable = available && vertexEditing && group && !group.locked
    && selection.length > 0 && selection.length <= VERTEX_GROUP_MAX_IDS
  const validWeight = draftValid && Number.isFinite(weight) && weight >= 0 && weight <= 1
  const f32 = Math.fround(weight)
  const overMembershipLimit = Boolean(editable && membershipCount + selection.filter(id => !members.has(id)).length
    > VERTEX_GROUP_MAX_MEMBERSHIPS)

  return {
    selection,
    overMembershipLimit,
    selectable: Boolean(available && vertexEditing && group && group.members.some(([id]) => !hidden.has(id))),
    assign: editable && validWeight && !overMembershipLimit
      && selection.some(id => !members.has(id) || Math.fround(members.get(id)) !== f32)
      ? {method: 'assign', name: group.name, mode: 'v', ids: selection, weight: weight === 0 ? 0 : weight} : null,
    remove: editable && selection.some(id => members.has(id))
      ? {method: 'remove', name: group.name, mode: 'v', ids: selection} : null,
  }
}

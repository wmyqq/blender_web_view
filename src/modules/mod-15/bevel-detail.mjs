const booleanFields = ['hardenNormals','markSeam','markSharp']
const isProfile = value => Number.isFinite(value) && value >= 0 && value <= 1

export function displayBevelProfile(bevel) {
  if (bevel?.profileType !== 'SUPERELLIPSE' || !isProfile(bevel.profile)) return null
  const native = Math.fround(bevel.profile)
  // Show a short decimal that round-trips to the original Blender RNA float.
  for (let digits=1; digits<=9; digits++) {
    const rounded=Number(native.toPrecision(digits))
    if (Math.fround(rounded)===native) return rounded
  }
  return native
}

export function bevelDetailDraft(bevel) {
  return {profile:displayBevelProfile(bevel),...Object.fromEntries(booleanFields.map(key=>[key,bevel[key]]))}
}

export function bevelDetailPatch(bevel,draft) {
  const patch={}
  if (displayBevelProfile(bevel)!==null && isProfile(draft.profile) &&
      Math.fround(draft.profile)!==Math.fround(bevel.profile)) patch.profile=draft.profile
  for (const key of booleanFields) {
    if (draft.affect==='VERTICES' && key!=='hardenNormals') continue
    if (typeof bevel[key]==='boolean' && typeof draft[key]==='boolean' && draft[key]!==bevel[key]) {
      patch[key]=draft[key]
    }
  }
  return patch
}

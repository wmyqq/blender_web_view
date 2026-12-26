// Blender 4.3.2 SelectPattern uses Python fnmatchcase and a 64-byte RNA limit.
// Matching happens only in the Blender worker. Do not translate to JS regex.
export function validObjectPattern(pattern){
  return typeof pattern==='string'&&!pattern.includes('\0')&&
    Array.from(pattern).every(c=>{const cp=c.codePointAt(0);return cp<0xD800||cp>0xDFFF})&&
    new TextEncoder().encode(pattern).length<=64
}
export function applyPatternQuery(current,objects,draft,result){
  if(!current||!Array.isArray(current.selected)||!Array.isArray(objects)||
    !draft||!result||result.revision!==draft.revision||result.pattern!==draft.pattern||
    result.caseSensitive!==draft.caseSensitive||result.extend!==draft.extend)return null
  return applyVisibleMatchSelection(current,objects,draft.extend,result)
}
// Common response shape for read-only native object selection queries.
export function applyVisibleMatchSelection(current,objects,extend,result){
  if(!current||!Array.isArray(current.selected)||!Array.isArray(objects)||typeof extend!=='boolean'||
    !result||!Array.isArray(result.visible)||!Array.isArray(result.matches))return null
  const byName=new Map(objects.map(o=>[o?.name,o]))
  if(byName.size!==objects.length||objects.some(o=>!o||typeof o.name!=='string'||
    typeof o.hidden!=='boolean'||typeof o.selectableInView!=='boolean')||
    current.selected.some(n=>!byName.has(n)))return null
  const visible=new Set(result.visible),matches=new Set(result.matches)
  if(visible.size!==result.visible.length||matches.size!==result.matches.length||
    [...visible].some(n=>!byName.has(n)||byName.get(n).hidden)||
    objects.some(o=>o.selectableInView&&!visible.has(o.name))||
    [...matches].some(n=>!visible.has(n)||!byName.get(n)?.selectableInView||
      !['MESH','CAMERA','LIGHT','EMPTY'].includes(byName.get(n).kind)))return null
  const previous=extend?current.selected:current.selected.filter(n=>!visible.has(n))
  return {active:current.active,selected:[...new Set([...previous,...matches])]}
}

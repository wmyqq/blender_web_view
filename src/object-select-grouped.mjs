import {applyVisibleMatchSelection} from './object-select-pattern.mjs'
// Blender 4.3.2 prop_select_grouped_types, native order. Only the four
// actual hierarchy operations are wired; other rows remain unavailable.
export const groupedRows=Object.freeze([
  ['CHILDREN_RECURSIVE','子物体（递归）'],['CHILDREN','直接子物体'],
  ['PARENT','父物体'],['SIBLINGS','同级物体'],['TYPE','类型'],['COLLECTION','集合'],
  ['HOOK','钩挂'],['PASS','通道'],['COLOR','颜色'],['KEYINGSET','关键帧集'],['LIGHT_TYPE','灯光类型']
])
const supported=new Set(['CHILDREN_RECURSIVE','CHILDREN','PARENT','SIBLINGS'])
export function groupedTypeSupported(kind){return supported.has(kind)}
export function applyGroupedQuery(current,objects,draft,result){
  if(!current||!draft||!result||current.active!==draft.seed||
    !groupedTypeSupported(draft.type)||result.revision!==draft.revision||
    result.seed!==draft.seed||result.type!==draft.type||result.extend!==draft.extend)return null
  const selection=applyVisibleMatchSelection(current,objects,draft.extend,result)
  if(!selection||!result.visible.includes(draft.seed))return null
  // Native Select Grouped Parent alone activates the selected parent.
  // An absent/hidden/locked parent is a no-match result; preserve seed.
  if(draft.type==='PARENT'){
    if(result.matches.length>1||result.active!==(result.matches[0]??draft.seed))return null
  }else if(result.active!==draft.seed)return null
  return {...selection,active:result.active}
}

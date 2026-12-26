import {applyVisibleMatchSelection} from './object-select-pattern.mjs'
// Blender 4.3.2 prop_select_grouped_types, native order. Only actual
// hierarchy and direct collection membership are wired.
export const groupedRows=Object.freeze([
  ['CHILDREN_RECURSIVE','子物体（递归）'],['CHILDREN','直接子物体'],
  ['PARENT','父物体'],['SIBLINGS','同级物体'],['TYPE','类型'],['COLLECTION','集合'],
  ['HOOK','钩挂'],['PASS','通道'],['COLOR','颜色'],['KEYINGSET','关键帧集'],['LIGHT_TYPE','灯光类型']
])
const supported=new Set(['CHILDREN_RECURSIVE','CHILDREN','PARENT','SIBLINGS','COLLECTION'])
export function groupedTypeSupported(kind){return supported.has(kind)}
export function applyGroupedQuery(current,objects,draft,result){
  if(!current||!draft||!result||current.active!==draft.seed||
    (!groupedTypeSupported(draft.type)||draft.type==='COLLECTION')||result.revision!==draft.revision||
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

// Native direct-collection query returns a choice set, never an arbitrary
// currently active collection. For several choices, native pre-deselects
// before opening its popup and then select_same_collection adds the choice.
export function groupedCollectionPlan(current,objects,draft,result){
  if(!current||!Array.isArray(objects)||!draft||!result||draft.type!=='COLLECTION'||
    current.active!==draft.seed||result.active!==draft.seed||result.seed!==draft.seed||
    result.type!==draft.type||result.revision!==draft.revision||result.extend!==draft.extend||
    !Array.isArray(result.visible)||!Array.isArray(result.collectionChoices)||result.collectionChoices.length>24)return null
  const visible=new Set(result.visible)
  if(objects.some(o=>typeof o?.visibleInView!=='boolean'||o.visibleInView!==visible.has(o.name)))return null
  const base=applyVisibleMatchSelection(current,objects,draft.extend,{visible:result.visible,matches:[]})
  const seed=objects.find(o=>o.name===draft.seed)
  if(!base||!visible.has(draft.seed)||!Array.isArray(seed?.collections))return null
  const byName=new Map(objects.map(o=>[o.name,o]))
  const names=new Set(),choices=[]
  for(const [index,choice] of result.collectionChoices.entries()){
    if(!choice||choice.id!==index+1||typeof choice.name!=='string'||!choice.name||
      names.has(choice.name)||!seed.collections.includes(choice.name))return null
    names.add(choice.name)
    if(choice.matches===null){choices.push({id:choice.id,name:choice.name,selection:null,count:null});continue}
    if(!Array.isArray(choice.matches)||choice.matches.some(n=>!byName.get(n)?.collections?.includes(choice.name)))return null
    const selection=applyVisibleMatchSelection(current,objects,draft.extend,{visible:result.visible,matches:choice.matches})
    if(!selection)return null
    choices.push({id:choice.id,name:choice.name,selection,count:choice.matches.length})
  }
  return {base,choices}
}

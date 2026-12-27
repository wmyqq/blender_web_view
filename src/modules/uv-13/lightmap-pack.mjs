import {sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'
import {UV_CREATE_MAX_MAPS} from '../uv-03/uv-create.mjs'

// Blender 4.3.2 bpy.ops.uv.lightmap_pack RNA. Pack Quality divides boxes;
// neither it nor the native Margin is a pixel/image resolution.
export const LIGHTMAP_PACK_CHOICES=Object.freeze([
  Object.freeze(['SEL_FACES','所选面']),Object.freeze(['ALL_FACES','所有面']),
])
export const LIGHTMAP_PACK_QUALITY=Object.freeze({min:1,max:48})
export const LIGHTMAP_PACK_MARGIN=Object.freeze({min:.001,max:1})
export const DEFAULT_LIGHTMAP_PACK=Object.freeze({
  context:'SEL_FACES',packInOne:true,newUvMap:false,quality:12,margin:.1,
})
const finiteIn=(n,{min,max})=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
export function lightmapPackSettings(settings){
  if(!settings||!LIGHTMAP_PACK_CHOICES.some(([id])=>id===settings.context)||
     typeof settings.packInOne!=='boolean'||typeof settings.newUvMap!=='boolean'||
     !Number.isInteger(settings.quality)||!finiteIn(settings.quality,LIGHTMAP_PACK_QUALITY)||
     !finiteIn(settings.margin,LIGHTMAP_PACK_MARGIN))return null
  return Object.fromEntries(Object.keys(DEFAULT_LIGHTMAP_PACK).map(k=>[k,settings[k]]))
}

const encoder=new TextEncoder()
const exactName=v=>typeof v==='string'&&!!v&&!/[\u0000\ud800-\udfff]/u.test(v)&&encoder.encode(v).length<=63
const validCounter=n=>Number.isSafeInteger(n)&&n>=0
const fail=reason=>({reason,scope:null})
const validFace=face=>Array.isArray(face)&&face.length>=3

export function lightmapPackEligibility(state){
  if(!state||state.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(!state.enabled||!validCounter(state.epoch)||!validCounter(state.revision)||
     typeof state.object!=='string'||!state.object||state.object.length>256||state.object.includes('\0'))
    return fail('当前状态不能写入 UV。')
  if(state.lightmapPackBlock!==null)return fail(state.lightmapPackBlock??'尚未取得光照贴图打包权限。')
  const max=state.lightmapPackLimit
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(max*4))return fail('缺少原生网格上限。')
  const {active,maps,block}=state.uvInfo??{}
  if(block!==null||!exactName(active)||!Array.isArray(maps)||!maps.includes(active)||
     maps.some(name=>!exactName(name))||new Set(maps).size!==maps.length)
    return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==active)
    return fail('只可打包原生活动图层。')
  const {ids,faces,hidden}=state
  if(!Array.isArray(faces)||!faces.length||!Array.isArray(ids)||ids.length>max||
     hidden?.f!=null&&!Array.isArray(hidden.f))return fail('缺少有效的原始面或面选择信息。')
  const hiddenIds=new Set(hidden?.f??[])
  if([...hiddenIds].some(id=>!Number.isInteger(id)||id<0||id>=faces.length))
    return fail('缺少有效的面可见性信息。')
  const selected=new Set()
  let loopCount=0
  for(const id of ids){
    if(!Number.isInteger(id)||id<0||id>=faces.length||selected.has(id)||hiddenIds.has(id)||!validFace(faces[id]))
      return fail('选区包含隐藏、重复或无效的原始面。')
    selected.add(id);loopCount+=faces[id].length
    if(loopCount>max*4)return fail('所选面的 UV 角点超过网格上限。')
  }
  let allLoopCount=0,allBlock=faces.length>max?'所有面超过网格上限。':null
  if(!allBlock){
    for(const face of faces){
      if(!validFace(face)){allBlock='包含无效的原始面。';break}
      allLoopCount+=face.length
      if(allLoopCount>max*4){allBlock='所有面的 UV 角点超过网格上限。';break}
    }
  }
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,uvMap:active,maps:Object.freeze([...maps]),
    ids:Object.freeze([...selected].sort((a,b)=>a-b)),loopCount,
    allFaceCount:faces.length,allLoopCount:allBlock?null:allLoopCount,hiddenFaceCount:hiddenIds.size,allBlock,
  })}
}

export function sameLightmapPackScope(captured,current){
  return sameUnwrapScope(captured,current)&&captured.allFaceCount===current.allFaceCount&&
    captured.allLoopCount===current.allLoopCount&&captured.hiddenFaceCount===current.hiddenFaceCount&&
    captured.allBlock===current.allBlock&&Array.isArray(captured.maps)&&Array.isArray(current.maps)&&
    captured.maps.length===current.maps.length&&captured.maps.every((name,i)=>name===current.maps[i])
}

export function lightmapPackTarget(scope,context){
  if(!scope)return {reason:'当前状态不能写入 UV。',faceCount:0,loopCount:0}
  if(context==='ALL_FACES')return {
    reason:scope.allBlock,faceCount:scope.allFaceCount,loopCount:scope.allLoopCount,
  }
  if(context==='SEL_FACES')return {
    reason:scope.ids.length?null:'请选择一个或多个面，或改用「所有面」。',
    faceCount:scope.ids.length,loopCount:scope.loopCount,
  }
  return {reason:'请选择有效的打包范围。',faceCount:0,loopCount:0}
}

export function lightmapPackNewMapBlock(scope){
  if(!Array.isArray(scope?.maps))return '缺少原生 UV 图层列表。'
  return scope.maps.length>=UV_CREATE_MAX_MAPS?`每个网格最多可原生新建 ${UV_CREATE_MAX_MAPS} 个 UV 图层。`:null
}

export function lightmapPackCommand({scope,settings,invalidated=false}={},state){
  const params=lightmapPackSettings(settings)
  const current=lightmapPackEligibility(state).scope
  if(invalidated||!params||!sameLightmapPackScope(scope,current)||lightmapPackTarget(current,params.context).reason||
     params.newUvMap&&lightmapPackNewMapBlock(current))
    return null
  // In ALL_FACES mode ids is still the UI selection, not the set to pack.
  return {op:'uv_lightmap_pack',object:current.object,revision:current.revision,
    data:{mode:'f',ids:[...current.ids],uvMap:current.uvMap,...params}}
}

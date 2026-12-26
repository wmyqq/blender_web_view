import {sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'

// Blender 4.3.2 bpy.ops.uv.{cube,cylinder,sphere}_project.
export const UV_PROJECTION_MAX_SIZE=1e6
export const UV_PROJECTION_MIN_VIEW_RADIUS=1.1754943508222875e-38
export const UV_PROJECTION_CHOICES=Object.freeze([
  Object.freeze({projection:'CUBE',id:'uv-cube-project',label:'立方体投影',english:'Cube Projection'}),
  Object.freeze({projection:'CYLINDER',id:'uv-cylinder-project',label:'圆柱体投影',english:'Cylinder Projection'}),
  Object.freeze({projection:'SPHERE',id:'uv-sphere-project',label:'球体投影',english:'Sphere Projection'}),
])
export const UV_PROJECTION_DIRECTIONS=Object.freeze([
  Object.freeze(['VIEW_ON_EQUATOR','视角在赤道']),
  Object.freeze(['VIEW_ON_POLES','视角在极点']),
  Object.freeze(['ALIGN_TO_OBJECT','对齐物体']),
])
export const UV_PROJECTION_ALIGN=Object.freeze([
  Object.freeze(['POLAR_ZX','极轴 ZX']),Object.freeze(['POLAR_ZY','极轴 ZY']),
])
export const UV_PROJECTION_POLE=Object.freeze([
  Object.freeze(['PINCH','收拢']),Object.freeze(['FAN','扇开']),
])

const radial={direction:'VIEW_ON_EQUATOR',align:'POLAR_ZX',pole:'PINCH',seam:false}
const common={correctAspect:true,clipToBounds:false,scaleToBounds:false}
export const DEFAULT_NATIVE_PROJECTION=Object.freeze({
  CUBE:Object.freeze({cubeSize:null,...common}),
  CYLINDER:Object.freeze({...radial,radius:1,...common}),
  SPHERE:Object.freeze({...radial,...common}),
})
const finiteSize=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=UV_PROJECTION_MAX_SIZE
const hasChoice=(options,value)=>options.some(([id])=>id===value)
export function nativeProjectionSettings(projection,settings) {
  if(typeof projection!=='string'||!Object.hasOwn(DEFAULT_NATIVE_PROJECTION,projection)||!settings||
     Object.keys(common).some(k=>typeof settings[k]!=='boolean'))return null
  // In Blender's operator, an unset Cube Size auto-fits the selection; an explicit
  // zero is handled separately by Blender. A view-relative cylinder divides by radius in native float32.
  if(projection==='CUBE'&&settings.cubeSize!==null&&!finiteSize(settings.cubeSize)||
     projection==='CYLINDER'&&(!finiteSize(settings.radius)||
       (settings.direction!=='ALIGN_TO_OBJECT'&&settings.radius<UV_PROJECTION_MIN_VIEW_RADIUS)))return null
  if(projection!=='CUBE'&&(!hasChoice(UV_PROJECTION_DIRECTIONS,settings.direction)||
     !hasChoice(UV_PROJECTION_ALIGN,settings.align)||!hasChoice(UV_PROJECTION_POLE,settings.pole)||
     typeof settings.seam!=='boolean'))return null
  return Object.fromEntries(Object.keys(DEFAULT_NATIVE_PROJECTION[projection]).map(k=>[k,settings[k]]))
}

const encoder=new TextEncoder()
const exactName=value=>typeof value==='string'&&!!value&&!/[\u0000\ud800-\udfff]/u.test(value)&&encoder.encode(value).length<=63
const counter=value=>Number.isSafeInteger(value)&&value>=0
const fail=reason=>({reason,scope:null})

export function nativeProjectionViewRotation(rotation) {
  if(!Array.isArray(rotation)||rotation.length!==4||!rotation.every(Number.isFinite)) return null
  const norm=Math.hypot(...rotation)
  if(!Number.isFinite(norm)||Math.abs(norm-1)>1e-5)return null
  return Object.freeze(rotation.map(component=>component/norm))
}
export function nativeProjectionNeedsView(projection,settings) {
  return (projection==='CYLINDER'||projection==='SPHERE')&&
    (settings?.direction==='VIEW_ON_EQUATOR'||settings?.direction==='VIEW_ON_POLES')
}
export function sameNativeProjectionView(a,b) {
  if(!a||!b)return false
  // q and -q represent exactly the same camera orientation.
  return Math.min(Math.hypot(...a.map((x,i)=>x-b[i])),Math.hypot(...a.map((x,i)=>x+b[i])))<=1e-7
}
export const sameNativeProjectionScope=sameUnwrapScope

export function nativeProjectionEligibility(state) {
  if(!state||state.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(!state.enabled||!counter(state.epoch)||!counter(state.revision)||typeof state.object!=='string'||
     !state.object||state.object.length>256||state.object.includes('\0'))return fail('当前状态不能写入 UV。')
  if(state.nativeProjectionBlock!==null)return fail(state.nativeProjectionBlock??'尚未取得原生投影权限。')
  const max=state.nativeProjectionLimit
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(max*4))return fail('缺少原生网格上限。')
  const active=state.uvInfo?.active
  if(state.uvInfo?.block!==null||!exactName(active)||!Array.isArray(state.uvInfo?.maps)||!state.uvInfo.maps.includes(active))
    return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==active)
    return fail('只可投影原生活动图层。')
  if(!Array.isArray(state.faces)||!Array.isArray(state.ids)||!state.ids.length||state.ids.length>max)
    return fail('请选择有效面，或减少超出网格上限的选区。')
  if(state.hidden?.f!=null&&!Array.isArray(state.hidden.f))return fail('缺少有效的面可见性信息。')
  const hidden=new Set(state.hidden?.f??[])
  const seen=new Set()
  let loops=0
  for(const id of state.ids){
    if(!Number.isInteger(id)||id<0||id>=state.faces.length||!Array.isArray(state.faces[id])||
       state.faces[id].length<3||hidden.has(id)||seen.has(id))return fail('选区包含隐藏或无效的原始面。')
    seen.add(id)
    loops+=state.faces[id].length
    if(loops>max*4)return fail('所选面的 UV 角点超过网格上限。')
  }
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,uvMap:active,
    ids:Object.freeze([...seen].sort((a,b)=>a-b)),loopCount:loops,
    // Already Blender camera-to-world WXYZ; parent reads currentNativePose().rotation.
    viewRotation:nativeProjectionViewRotation(state.viewRotation),
  })}
}
export function nativeProjectionCommand({scope,projection,settings,invalidated=false}={},state) {
  const params=nativeProjectionSettings(projection,settings)
  const current=nativeProjectionEligibility(state).scope
  if(invalidated||!params||!sameNativeProjectionScope(scope,current))return null
  const needsView=nativeProjectionNeedsView(projection,params)
  if(needsView&&!sameNativeProjectionView(nativeProjectionViewRotation(scope.viewRotation),current.viewRotation))return null
  const data={mode:'f',ids:[...current.ids],uvMap:current.uvMap,projection,...params}
  if(needsView)data.viewRotation=[...current.viewRotation]
  return {op:'uv_native_projection',object:current.object,revision:current.revision,data}
}

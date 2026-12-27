import {Matrix4,WebGLCoordinateSystem} from 'three'
import {sameUnwrapScope} from '../uv-02/uv-unwrap.mjs'

// Blender world (x,y,z) -> Three world (x,z,-y). Camera-space right/up/back
// are unchanged: Blender and Three cameras both look down local -Z.
const B_TO_THREE=new Matrix4().set(1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,0,0,1)
const matrixKeys=['viewMatrix','projectionMatrix']
const ownCopy=matrix=>Array.from({length:16},(_,i)=>matrix.elements[(i%4)*4+Math.floor(i/4)])
const dimension=n=>Number.isSafeInteger(n)&&n>0
const approximately=(a,b)=>Math.abs(a-b)<=1e-6
// Three inverts a 4x4 matrix even for rigid affine cameras; the computed
// homogeneous row can accumulate a few double-precision ulps. Do not pass
// that roundoff downstream or relax the actual perspective/rigidity checks.
const affineRoundoff=(a,b)=>Math.abs(a-b)<=16*Number.EPSILON
function matrixValues(m){
  return Array.isArray(m)&&m.length===16&&Array.from(m).every(x=>typeof x==='number'&&Number.isFinite(x)&&Number.isFinite(Math.fround(x)))
}

export function projectFromViewSnapshot(view){
  if(!view||!['ORTHO','PERSP'].includes(view.kind)||!dimension(view.width)||!dimension(view.height)||
     matrixKeys.some(key=>!matrixValues(view[key])))return null
  const v=view.viewMatrix,p=view.projectionMatrix
  // Admit only the ordinary rigid 3D viewport and its expected clip-W
  // convention, never an identity/default substituted for missing view data.
  if(!affineRoundoff(v[12],0)||!affineRoundoff(v[13],0)||!affineRoundoff(v[14],0)||!affineRoundoff(v[15],1)||
     p[12]!==0||p[13]!==0||!(p[0]>0)||!(p[5]>0)||
     !approximately((p[0]/p[5])*(view.width/view.height),1)||
     (view.kind==='ORTHO'?(p[14]!==0||p[15]!==1):(p[14]!==-1||p[15]!==0)))return null
  const rows=[v.slice(0,3),v.slice(4,7),v.slice(8,11)]
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0)
  const [a,b,c]=rows
  const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  if(rows.some(row=>!approximately(dot(row,row),1))||!approximately(dot(a,b),0)||
     !approximately(dot(b,c),0)||!approximately(dot(c,a),0)||!approximately(dot(cross,c),1))return null
  return Object.freeze({kind:view.kind,width:view.width,height:view.height,
    viewMatrix:Object.freeze([...v.slice(0,12),0,0,0,1]),projectionMatrix:Object.freeze([...p])})
}

export function captureProjectionView(camera,width,height){
  if(!dimension(width)||!dimension(height)||!camera||
     (!!camera.isOrthographicCamera===!!camera.isPerspectiveCamera)||camera.coordinateSystem!==WebGLCoordinateSystem||typeof camera.updateWorldMatrix!=='function')return null
  camera.updateWorldMatrix(true,false)
  if(!camera.matrixWorldInverse?.isMatrix4||!camera.projectionMatrix?.isMatrix4)return null
  return projectFromViewSnapshot({kind:camera.isOrthographicCamera?'ORTHO':'PERSP',width,height,
    viewMatrix:ownCopy(new Matrix4().multiplyMatrices(camera.matrixWorldInverse,B_TO_THREE)),
    projectionMatrix:ownCopy(camera.projectionMatrix)})
}

export function sameProjectionView(a,b){
  return !!a&&!!b&&a.kind===b.kind&&a.width===b.width&&a.height===b.height&&
    matrixKeys.every(key=>Array.isArray(a[key])&&Array.isArray(b[key])&&a[key].length===16&&b[key].length===16&&
      a[key].every((x,i)=>x===b[key][i]))
}

// Bridge the non-reactive renderer into the application eligibility. A read
// can observe an unsettled resize between the last frame and ResizeObserver;
// if the next completed frame restores even the *same* valid view, publish a
// recovery notification. Fresh open/confirm captures still use the exact guard.
export function createProjectionViewObserver(onChange){
  let last=null,readUnavailable=false
  return {
    read(view){
      if(!view)readUnavailable=true
      return view
    },
    render(view){
      const recovered=!!view&&readUnavailable
      if(view)readUnavailable=false
      else readUnavailable=true
      const changed=!!last!==!!view||!!view&&!sameProjectionView(last,view)
      if(recovered||changed){
        last=view
        onChange?.()
      }
    },
  }
}

// The Blender 3D View invocation disables Camera Bounds when the viewport is
// not an authored scene-camera view. The Bounds menu entry instead presets
// Scale to Bounds. These options are deliberately kept separate.
export const DEFAULT_PROJECT_FROM_VIEW=Object.freeze({
  orthographic:false,cameraBounds:false,correctAspect:true,clipToBounds:false,scaleToBounds:false,
})
export function defaultProjectFromViewSettings(bounds=false){
  return {...DEFAULT_PROJECT_FROM_VIEW,scaleToBounds:bounds===true}
}
export function projectFromViewSettings(settings){
  const keys=Object.keys(DEFAULT_PROJECT_FROM_VIEW)
  return settings&&keys.every(key=>typeof settings[key]==='boolean')&&settings.cameraBounds===false?
    Object.fromEntries(keys.map(key=>[key,settings[key]])):null
}

const utf8=new TextEncoder()
const exactMap=value=>typeof value==='string'&&value.length>0&&!/[\u0000\ud800-\udfff]/u.test(value)&&utf8.encode(value).length<=63
const counter=n=>Number.isSafeInteger(n)&&n>=0
const fail=reason=>({reason,scope:null})

export function projectFromViewEligibility(state){
  if(state?.display!=='edit'||state.mode!=='f')return fail('请切换到编辑模式的面选择。')
  if(!state.enabled||!counter(state.epoch)||!counter(state.revision)||typeof state.object!=='string'||
     !state.object||state.object.length>256||state.object.includes('\0'))return fail('当前状态不能写入 UV。')
  if(state.projectFromViewBlock!==null)return fail(state.projectFromViewBlock??'尚未取得从视角投影权限。')
  const view=projectFromViewSnapshot(state.view)
  if(!view)return fail('当前没有可用的正交或透视建模视口。请结束当前工具或退出场景相机取景。')
  const max=state.projectFromViewLimit
  if(!Number.isSafeInteger(max)||max<1||!Number.isSafeInteger(max*4))return fail('缺少原生网格上限。')
  const map=state.uvInfo?.active
  if(state.uvInfo?.block!==null||!exactMap(map)||!Array.isArray(state.uvInfo.maps)||!state.uvInfo.maps.includes(map))
    return fail('当前原始网格没有可写的活动 UV 图层。')
  if(typeof state.viewerOpen!=='boolean'||state.viewerOpen&&state.viewedMap!==map)
    return fail('只能投影原生活动 UV 图层。请查看活动图层，或关闭 UV 查看器。')
  const {ids,faces,hidden}=state
  if(!Array.isArray(faces)||!Array.isArray(ids)||!ids.length||ids.length>max)
    return fail('请选择可投影的原始面。')
  if(hidden?.f!=null&&!Array.isArray(hidden.f))return fail('缺少有效的面可见性信息。')
  const hiddenFaces=new Set(hidden?.f??[]),selected=new Set()
  if([...hiddenFaces].some(i=>!counter(i)||i>=faces.length))return fail('缺少有效的面可见性信息。')
  let loopCount=0
  for(const id of ids){
    if(!counter(id)||id>=faces.length||selected.has(id)||hiddenFaces.has(id)||
       !Array.isArray(faces[id])||faces[id].length<3)return fail('选区包含隐藏、重复或无效的原始面。')
    selected.add(id);loopCount+=faces[id].length
    if(loopCount>max*4)return fail('所选面的 UV 角点超过原生网格上限。')
  }
  return {reason:null,scope:Object.freeze({
    epoch:state.epoch,revision:state.revision,object:state.object,
    viewerOpen:state.viewerOpen,viewedMap:state.viewerOpen?state.viewedMap:null,
    uvMap:map,ids:Object.freeze([...selected].sort((a,b)=>a-b)),loopCount,view,
  })}
}

export function sameProjectFromViewScope(a,b){
  return sameUnwrapScope(a,b)&&sameProjectionView(a.view,b.view)
}
export function projectFromViewCommand({scope,settings,invalidated=false}={},state){
  const params=projectFromViewSettings(settings)
  if(invalidated||!params)return null
  const current=projectFromViewEligibility(state).scope
  if(!sameProjectFromViewScope(scope,current))return null
  return {op:'uv_project_from_view',object:current.object,revision:current.revision,
    data:{mode:'f',ids:[...current.ids],uvMap:current.uvMap,...params,view:{
      kind:current.view.kind,width:current.view.width,height:current.view.height,
      viewMatrix:[...current.view.viewMatrix],projectionMatrix:[...current.view.projectionMatrix],
    }}}
}

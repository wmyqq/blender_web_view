// Blender v4.3.2:
// screen/area.cc RGN_ALIGN_QSPLIT; view3d_utils.cc
// ED_view3d_lock_view_from_index, view3d_boxview_sync[_axis].
// The unlocked User region inherits the incoming perspective pose.
// Coordinates here are Three-space (native Blender X,Z,-Y).
import {Vector3,OrthographicCamera,PerspectiveCamera} from 'three'
import {presetAxes,orthographicRange,fullSpan,shortSideRatio,verticalFov} from '../../view-camera.js'

export const QUAD_PANES=Object.freeze([
 Object.freeze({key:'top',label:'顶视 · 正交',col:0,row:0,axes:[0,2]}),
 Object.freeze({key:'user',label:'用户 · 透视',col:1,row:0,axes:[]}),
 Object.freeze({key:'front',label:'前视 · 正交',col:0,row:1,axes:[0,1]}),
 Object.freeze({key:'side',label:'右视 · 正交',col:1,row:1,axes:[1,2]})
])
const minSpan=.0001,maxSpan=200000
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const finiteVector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)
const validPose=p=>p&&finiteVector(p.target)&&finiteVector(p.back)&&finiteVector(p.up)&&
 Number.isFinite(p.span)&&p.span>=minSpan&&p.span<=maxSpan&&Number.isFinite(p.lens)&&p.lens>0&&
 Number.isFinite(p.clipStart)&&p.clipStart>0&&Number.isFinite(p.clipEnd)&&p.clipEnd>p.clipStart
const copy=p=>({...p,target:[...p.target],back:[...p.back],up:[...p.up]})
export function createQuadState(pose){
 if(!validPose(pose))return null
 const back=new Vector3(...pose.back),up=new Vector3(...pose.up)
 if(back.lengthSq()<1e-10||up.lengthSq()<1e-10||back.clone().normalize().cross(up.clone().normalize()).lengthSq()<1e-10)return null
 const panes={}
 for(const pane of QUAD_PANES){
  const axes=pane.key==='user'?{back,up}:presetAxes(pane.key)
  panes[pane.key]={target:[...pose.target],span:pose.span,back:axes.back.clone().normalize().toArray(),up:axes.up.clone().normalize().toArray()}
 }
 return {panes,lens:pose.lens,clipStart:pose.clipStart,clipEnd:pose.clipEnd,sync:false,active:'user',userChanged:false}
}
const meta=key=>QUAD_PANES.find(x=>x.key===key)
export function quadRects(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2)return []
 const left=Math.floor(width/2),bottom=Math.floor(height/2)
 // Return CSS top-left rect plus scissor-compatible bottom-left y.
 return QUAD_PANES.map(p=>{
  const x=p.col?left:0,y=p.row?height-bottom:0,w=p.col?width-left:left,h=p.row?bottom:height-bottom
  return {...p,x,y,w,h,glY:height-y-h}
 })
}
function linked(state,key){
 if(!state.sync||key==='user')return state
 const source=meta(key),p=state.panes[key],panes={...state.panes}
 for(const other of QUAD_PANES){
  if(other.key===key||other.key==='user')continue
  const q=copy(panes[other.key])
  for(const axis of other.axes)if(source.axes.includes(axis))q.target[axis]=p.target[axis]
  q.span=p.span
  panes[other.key]=q
 }
 return {...state,panes}
}
export function quadActivate(state,key){return meta(key)?{...state,active:key}:state}
export function quadSetSync(state,yes){
 const next={...state,sync:yes===true}
 // Native enabling copies only locked neighboring views and common visible axes.
 return next.sync?linked(next,'front'):next
}
export function quadDrag(state,key,dx,dy,w,h,kind='pan'){
 const p0=state.panes[key]
 if(!p0||![dx,dy,w,h].every(Number.isFinite)||w<=0||h<=0||(!dx&&!dy)||(kind==='orbit'&&key!=='user'))return state
 const p=copy(p0),back=new Vector3(...p.back),up=new Vector3(...p.up)
 const right=new Vector3().crossVectors(up,back).normalize()
 if(kind==='orbit'&&key==='user'){
  // First supported turntable: world Z (Three Y), preserve the initial pose,
  // clamp at poles. Side views always remain locked.
  const vertical=new Vector3(0,1,0),azimuth=-dx*Math.PI/Math.max(1,w),pitch=-dy*Math.PI/Math.max(1,h)
  back.applyAxisAngle(vertical,azimuth)
  const side=vertical.clone().cross(back).normalize()
  if(side.lengthSq()>0){
   const trial=back.clone().applyAxisAngle(side,pitch).normalize()
   if(Math.abs(trial.dot(vertical))<.9999)back.copy(trial)
  }
  p.back=back.normalize().toArray();p.up=vertical.toArray()
 }else{
  const trueUp=new Vector3().crossVectors(back,right).normalize()
  const perPixel=p.span/Math.max(w,h)
  const target=new Vector3(...p.target).addScaledVector(right,-dx*perPixel).addScaledVector(trueUp,dy*perPixel)
  if(!target.toArray().every(Number.isFinite))return state
  p.target=target.toArray()
 }
 return linked({...state,active:key,userChanged:state.userChanged||key==='user',panes:{...state.panes,[key]:p}},key)
}
export function quadWheel(state,key,steps){
 const p0=state.panes[key]
 if(!p0||!Number.isFinite(steps)||!steps)return state
 const span=clamp(p0.span*Math.pow(1.2,clamp(steps,-5,5)),minSpan,maxSpan)
 return linked({...state,active:key,userChanged:state.userChanged||key==='user',panes:{...state.panes,[key]:{...p0,span}}},key)
}
export function quadCamera(state,key,w,h,camera=null){
 const p=state.panes[key]
 if(!p||w<=0||h<=0)return null
 const user=key==='user'
 const cam=camera??(user?new PerspectiveCamera():new OrthographicCamera())
 const target=new Vector3(...p.target),back=new Vector3(...p.back),up=new Vector3(...p.up)
 let distance=p.span/fullSpan(state.lens,1)
 if(user){cam.fov=verticalFov(state.lens,w,h);cam.aspect=w/h;cam.near=state.clipStart;cam.far=state.clipEnd;cam.zoom=1}
 else{
  const clip=orthographicRange(state.clipEnd,distance);distance=clip.eye;const height=p.span*shortSideRatio(w,h)
  cam.left=-height*w/h/2;cam.right=-cam.left;cam.top=height/2;cam.bottom=-cam.top
  cam.near=clip.near;cam.far=clip.far;cam.zoom=1
 }
 cam.position.copy(target).addScaledVector(back,distance);cam.up.copy(up);cam.lookAt(target)
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
 return cam
}

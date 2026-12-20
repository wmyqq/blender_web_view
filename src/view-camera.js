import {Matrix4,Quaternion,Vector3} from 'three'

// Blender's inverse-view quaternions, WXYZ, unrolled = 0°.
// Source: Blender view3d_utils.cc, view3d_quat_axis.
const a=Math.SQRT1_2
const reference={
  front:[a,-a,0,0],back:[0,0,-a,-a],left:[.5,-.5,.5,.5],side:[.5,-.5,-.5,-.5],
  top:[1,0,0,0],bottom:[0,-1,0,0]
}
export const convertPoint=p=>new Vector3(p[0],p[2],-p[1])
export function axesFromNative([w,x,y,z]){
  const q=new Quaternion(x,y,z,w).normalize()
  return {
    back:convertPoint(new Vector3(0,0,1).applyQuaternion(q).toArray()),
    up:convertPoint(new Vector3(0,1,0).applyQuaternion(q).toArray())
  }
}
export function presetAxes(key){
  if(key==='iso')return {back:new Vector3(1,.76,1).normalize(),up:new Vector3(0,1,0)}
  const [w,x,y,z]=reference[key]
  return axesFromNative([w,-x,-y,-z])
}
export const shortSideRatio=(width,height)=>height/Math.max(width,height)
export const fullSpan=(lens,distance)=>72*distance/lens
export const verticalFov=(lens,width,height)=>2*Math.atan(fullSpan(lens,1)*shortSideRatio(width,height)/2)*180/Math.PI
export function orthographicRange(clipEnd,distance){
  // BKE_camera_params_from_view3d: ±clip_end/2 around the ortho target.
  const half=clipEnd/2
  const eye=Math.max(distance,half+.01)
  return {eye,near:eye-half,far:eye+half}
}

// Negative then positive on each axis, matching Blender's navigate gizmo.
export const gizmoEndpoints=[
  {id:'nx',axis:'x',sign:-1,view:'left',label:'左视',shortcut:'Ctrl Num3',c:'#ed6b70'},
  {id:'px',axis:'x',sign: 1,view:'side',label:'右视',shortcut:'Num3',c:'#ed6b70'},
  {id:'ny',axis:'y',sign:-1,view:'front',label:'前视',shortcut:'Num1',c:'#6abe6b'},
  {id:'py',axis:'y',sign: 1,view:'back',label:'后视',shortcut:'Ctrl Num1',c:'#6abe6b'},
  {id:'nz',axis:'z',sign:-1,view:'bottom',label:'底视',shortcut:'Ctrl Num7',c:'#719fea'},
  {id:'pz',axis:'z',sign: 1,view:'top',label:'顶视',shortcut:'Num7',c:'#719fea'},
]
export function gizmoProjection(quaternion){
  const inv=quaternion.clone().invert(), axes={}
  for(const {id,axis,sign} of gizmoEndpoints){
    const world=convertPoint(['x','y','z'].map(k=>k===axis?sign:0))
    const v=world.applyQuaternion(inv)
    axes[id]=[Math.round(40+27*v.x),Math.round(36-27*v.y),Math.round(50+39*v.z)]
  }
  return axes
}

export function cameraFrame(w,h,aspect,nav={}){
  const width=Math.min(w*.85,h*.85*aspect)*(nav.zoom||1),height=width/aspect
  const cx=w*(.5+(nav.x||0)),cy=h*(.5+(nav.y||0))
  const left=Math.round(cx-width/2),top=Math.round(cy-height/2)
  return {x:left,y:top,w:Math.max(1,Math.round(cx+width/2)-left),
    h:Math.max(1,Math.round(cy+height/2)-top)}
}
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
export function filmPan(nav,dx,dy,w,h){
  return {...nav,x:clamp(nav.x+dx/w,-.46,.46),y:clamp(nav.y+dy/h,-.46,.46)}
}
export function filmZoom(nav,factor,anchor=[.5,.5]){
  const zoom=clamp(nav.zoom*factor,.35,3.5),ratio=zoom/nav.zoom
  return {zoom,x:clamp(anchor[0]-.5+(nav.x+.5-anchor[0])*ratio,-.46,.46),
    y:clamp(anchor[1]-.5+(nav.y+.5-anchor[1])*ratio,-.46,.46)}
}
export function filmScissor(r,w,h){
  const x=Math.max(0,r.x),y=Math.max(0,h-r.y-r.h)
  return {x,y,w:Math.max(0,Math.min(w,r.x+r.w)-x),
    h:Math.max(0,Math.min(h,h-r.y)-y)}
}
export function blenderCameraMatrices(data){
  if(!data?.matrix||!data?.projection||!Number.isFinite(data.aspect)||data.aspect<=0)return null
  const world=new Matrix4().makeRotationX(-Math.PI/2).multiply(new Matrix4().set(...data.matrix))
  const projection=new Matrix4().set(...data.projection)
  return world.determinant()&&projection.determinant()?{world,projection}:null
}

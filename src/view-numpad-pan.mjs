const dir={Numpad4:[-32,0],Numpad6:[32,0],Numpad8:[0,25],Numpad2:[0,-25]}

// Blender v4.3.2 view3d_navigate_view_pan.cc uses 32 horizontal and 25 vertical
// region pixels. A browser step uses CSS pixels and translates the eye and pivot
// together; NDC Y points up in both coordinate systems.
export function numpadPanDelta(camera,target,code,width,height){
  const step=dir[code]
  if(!step||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null
  camera.updateMatrixWorld()
  const origin=target.clone().project(camera)
  const moved=origin.clone()
  moved.x+=2*step[0]/width
  moved.y+=2*step[1]/height
  moved.unproject(camera)
  const offset=moved.sub(target)
  return offset.toArray().every(Number.isFinite)?offset:null
}

import {Vector3} from 'three'
const rectValues=r=>r&&[r.left,r.top,r.width,r.height]
const finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
export function proportionalViewStamp(camera,rect){
  const box=rectValues(rect)
  if(!camera||!(camera.isPerspectiveCamera||camera.isOrthographicCamera)||typeof camera.uuid!=='string'||
      !finiteArray(box,4)||box[2]<=0||box[3]<=0)return null
  camera.updateMatrixWorld(true)
  const pose=Array.from(camera.matrixWorld.elements),projection=Array.from(camera.projectionMatrix.elements)
  if(!finiteArray(pose,16)||!finiteArray(projection,16))return null
  return Object.freeze({camera:camera.uuid,box:Object.freeze(box),pose:Object.freeze(pose),projection:Object.freeze(projection)})
}
export function sameProportionalViewStamp(a,b){
  return !!a&&!!b&&a.camera===b.camera&&['box','pose','projection'].every(key=>a[key].every((v,i)=>v===b[key][i]))
}
export function proportionalRadiusCircle(camera,rect,pivot,radius){
  if(!pivot?.isVector3||!pivot.toArray().every(Number.isFinite)||!Number.isFinite(radius)||radius<=0||
      !proportionalViewStamp(camera,rect))return null
  // Only camera-plane world distances. The reference is not a test of
  // affected vertex membership, especially for Connected or many seeds.
  const center=pivot.clone().project(camera)
  if(!center.toArray().every(Number.isFinite)||center.z<=-1||center.z>=1||Math.abs(center.x)>1||Math.abs(center.y)>1)return null
  const e=camera.matrixWorld.elements
  const right=new Vector3(e[0],e[1],e[2]).normalize(),up=new Vector3(e[4],e[5],e[6]).normalize()
  const x=pivot.clone().addScaledVector(right,radius).project(camera)
  const y=pivot.clone().addScaledVector(up,radius).project(camera)
  const rx=Math.hypot((x.x-center.x)*rect.width/2,(x.y-center.y)*rect.height/2)
  const ry=Math.hypot((y.x-center.x)*rect.width/2,(y.y-center.y)*rect.height/2)
  if(!Number.isFinite(rx)||!Number.isFinite(ry)||Math.min(rx,ry)<1||
      Math.max(rx,ry)>Math.max(rect.width,rect.height)*4||Math.abs(rx-ry)>Math.max(rx,ry)*.025)return null
  // A standard centered or shifted projection makes a right/up circle
  // in the selected view plane. More general sheared/skewed projections
  // should omit the indicator instead of suggesting a wrong radius.
  const dot=(x.x-center.x)*(y.x-center.x)*(rect.width/2)**2+
    (x.y-center.y)*(y.y-center.y)*(rect.height/2)**2
  if(Math.abs(dot)>rx*ry*.025)return null
  return {x:(center.x+1)*rect.width/2,y:(1-center.y)*rect.height/2,radius:(rx+ry)/2}
}

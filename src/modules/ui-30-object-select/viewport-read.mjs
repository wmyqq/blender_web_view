// Read-only witness of ACTUAL Three render/pick surfaces. No scene changes,
// no ray casting, no guessed membership from publication or state.context.
// Original ordinary solid only; narrower than renderer's full abilities.
const own=(x,k)=>Object.hasOwn(x,k)
const finite=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>own(a,i)&&Number.isFinite(a[i])).every(Boolean)
const id=x=>typeof x==='string'&&x.length>0
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]))
const tup=(x,n)=>{const a=x?.toArray?.();return finite(a,n)?Object.freeze([...a]):null}
const elems=x=>finite(x?.elements,16)?Object.freeze([...x.elements]):null
function visibleChain(object,scene){
 let current=object,depth=0
 while(current&&depth++<16){if(current.visible!==true)return false;if(current===scene)return true;current=current.parent}
 return false
}
function materialVisible(m){return Array.isArray(m)?m.length>0&&m.every(x=>x?.visible===true):m?.visible===true}
function meshSurface(object,parent,scene,camera,forbidden,meshRaycast){
 return object?.isMesh===true&&object.parent===parent&&parent.children.includes(object)&&visibleChain(object,scene)&&
  camera.layers?.test?.(object.layers)===true&&materialVisible(object.material)&&typeof meshRaycast==='function'&&object.raycast===meshRaycast&&
  object.geometry?.isBufferGeometry===true&&object.geometry.index?.count>0&&object.geometry.attributes?.position?.count>0&&
  id(object.userData?.name)&&!forbidden.has(object.userData.name)
}
export function captureNativeSelectionRender(r){
 try{
  if(r.display!=='object'||r.tool!=='select'||r.shading!=='SOLID'||r.materialType!=='SINGLE'||
    r.previewing!==false||r.busy!==false||r.moving!==false||r.sceneView!==null||r.localPose!==null||
    r.grab!==null||r.boxDrag!==null||r.navGesture!==null||r.operandWire!==''||r.solved!==null||r.evaluated!==null||
    r.mesh!==r.meshBase||!r.mesh||r.mesh.objectHidden!==false||r.mesh.evaluated!==null||
    !r.hidden||['v','e','f'].some(k=>!(r.hidden[k] instanceof Set)||r.hidden[k].size!==0)||
    !(r.forbidden instanceof Set)||r.forbidden.size!==0||!r.camera?.isCamera||!r.renderer?.domElement||r.renderer.domElement.isConnected!==true||
    r.renderer.domElement.parentNode!==r.host||r.scene?.isScene!==true||r.root?.parent!==r.scene||r.meshGroup?.parent!==r.root||
    r.surroundings?.parent!==r.scene||!visibleChain(r.surroundings,r.scene)||!Array.isArray(r.meshGroup.children)||
    !Array.isArray(r.surroundings.children)||r.solid?.userData?.name!==r.mesh.name)return null
  const peers=r.surroundings.children.filter(x=>x.isMesh)
  if(r.surroundings.children.some(x=>x.userData?.readonlyName)||r.meshGroup.children.some(x=>x.isMesh&&x!==r.solid&&x.visible===true)||
    !peers.every(x=>x.userData?.operandSolid===true)||!meshSurface(r.solid,r.meshGroup,r.scene,r.camera,r.forbidden,r.meshRaycast)||
    !peers.every(x=>meshSurface(x,r.surroundings,r.scene,r.camera,r.forbidden,r.meshRaycast)))return null
  const objects=[r.solid,...peers],ids=objects.map(x=>x.userData.name)
  if(ids.length>24||new Set(ids).size!==ids.length)return null
  const peerIds=ids.slice(1),aids=r.surroundings.children.filter(x=>!x.isMesh)
  if(aids.length!==2*peerIds.length||peerIds.some(n=>aids.filter(x=>x.userData?.selectionName===n).length!==1||
    aids.filter(x=>x.userData?.operandOutline===true&&x.userData?.operandName===n).length!==1)||
    aids.some(x=>!(peerIds.includes(x.userData?.selectionName)||x.userData?.operandOutline===true&&peerIds.includes(x.userData?.operandName))))return null
  const cameraPosition=tup(r.camera.position,3),cameraQuaternion=tup(r.camera.quaternion,4),cameraUp=tup(r.camera.up,3),
   orbitTarget=tup(r.orbitTarget,3),projection=elems(r.camera.projectionMatrix),cameraWorld=elems(r.camera.matrixWorld)
  const rect=r.renderer.domElement.getBoundingClientRect(),box=[rect.left,rect.top,rect.width,rect.height]
  if(!cameraPosition||!cameraQuaternion||!cameraUp||!orbitTarget||!projection||!cameraWorld||!finite(box,4)||box[2]<=0||box[3]<=0||
    !Number.isFinite(r.renderer.domElement.width)||r.renderer.domElement.width<=0||!Number.isFinite(r.renderer.domElement.height)||r.renderer.domElement.height<=0)return null
  const refs=objects.flatMap(o=>[o,o.geometry,o.material,o.geometry.index,o.geometry.attributes.position])
  const matrices=objects.map(o=>elems(o.matrixWorld)),
   bufferVersions=objects.flatMap(o=>[o.geometry.index.version,o.geometry.index.count,o.geometry.attributes.position.version,o.geometry.attributes.position.count])
  if(matrices.some(x=>!x)||!bufferVersions.every(Number.isSafeInteger)||!Number.isSafeInteger(r.camera.layers.mask))return null
  return Object.freeze({ids:Object.freeze(ids),objects:Object.freeze(objects),refs:Object.freeze(refs),matrices:Object.freeze(matrices),bufferVersions:Object.freeze(bufferVersions),
   camera:r.camera,renderer:r.renderer,canvas:r.renderer.domElement,scene:r.scene,mesh:r.mesh,selection:r.objectSelection,
   pose:Object.freeze([...cameraPosition,...cameraQuaternion,...cameraUp,...orbitTarget,...projection,...cameraWorld,...box,r.renderer.domElement.width,r.renderer.domElement.height,r.camera.layers.mask])})
 }catch{return null}
}
export function sameNativeSelectionRender(a,b){
 return !!a&&!!b&&['camera','renderer','canvas','scene','mesh','selection'].every(k=>a[k]===b[k])&&same(a.ids,b.ids)&&same(a.refs,b.refs)&&
  same(a.pose,b.pose)&&same(a.bufferVersions,b.bufferVersions)&&a.matrices.length===b.matrices.length&&a.matrices.every((m,i)=>same(m,b.matrices[i]))
}

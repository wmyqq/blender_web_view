// Visual-only world-space overlay: the caller supplies the very same
// pivot/direction used by the active transform, including edit local axes.
export function createModalAxisGuide(T,scene){
  const colors={x:0xff5151,y:0x64db6a,z:0x6a9dff}
  const geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(-1,0,0),new T.Vector3(1,0,0)])
  const material=new T.LineBasicMaterial({color:colors.x,transparent:true,opacity:.95,
    depthTest:false,depthWrite:false,toneMapped:false})
  const line=new T.Line(geometry,material)
  line.name='Modal axis constraint guide'
  line.frustumCulled=false
  line.renderOrder=200
  line.raycast=()=>{}
  const pointGeometry=new T.BufferGeometry().setFromPoints([new T.Vector3()])
  const pointMaterial=new T.PointsMaterial({color:colors.x,transparent:true,opacity:.9,
    size:5,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false})
  const point=new T.Points(pointGeometry,pointMaterial)
  point.frustumCulled=false;point.renderOrder=201;point.raycast=()=>{}
  const group=new T.Group()
  group.add(line,point);group.visible=false;scene.add(group)
  const from=new T.Vector3(1,0,0)
  function hide(){const changed=group.visible;group.visible=false;return changed}
  function show(axis,pivot,direction,extent){
    if(!Object.hasOwn(colors,axis)||!pivot?.toArray().every(Number.isFinite)||
      !direction?.toArray().every(Number.isFinite)||direction.lengthSq()<1e-12||
      !Number.isFinite(extent)||extent<=0){hide();return false}
    group.position.copy(pivot)
    line.quaternion.setFromUnitVectors(from,direction.clone().normalize())
    line.scale.setScalar(extent)
    material.color.setHex(colors[axis]);pointMaterial.color.setHex(colors[axis])
    group.visible=true
    return true
  }
  return {show,hide,dispose(){hide();scene.remove(group);geometry.dispose();material.dispose();pointGeometry.dispose();pointMaterial.dispose()}}
}

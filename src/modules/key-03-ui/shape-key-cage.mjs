import * as T from 'three'
import {pickProjectedVertex} from './shape-vertex-contract.mjs'
export function createShapeKeyCage({parent,convert,camera,canvas}){
  const group=new T.Group();parent.add(group)
  let raw=null,callback=null
  function clear(){
    for(const obj of [...group.children]){group.remove(obj);obj.geometry.dispose();obj.material.dispose()}
    raw=null;callback=null
  }
  function geometry(flat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(flat,3));return g}
  function add(obj,order){obj.renderOrder=order;obj.raycast=()=>{};group.add(obj)}
  function set(data,index,onPick){
    clear()
    if(!data)return
    raw=data;callback=onPick
    const convertPoint=p=>convert(p).toArray()
    const lines=data.edges.flatMap(edge=>edge.flatMap(i=>convertPoint(data.positions[i])))
    add(new T.LineSegments(geometry(lines),new T.LineBasicMaterial({color:0x54dbe4,transparent:true,opacity:.9,depthTest:false,depthWrite:false,toneMapped:false})),30)
    add(new T.Points(geometry(data.positions.flatMap(convertPoint)),new T.PointsMaterial({color:0x54dbe4,size:6,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false})),31)
    if(Number.isInteger(index)&&data.positions[index])add(new T.Points(geometry(convertPoint(data.positions[index])),
      new T.PointsMaterial({color:0xffa42c,size:10,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false})),32)
  }
  function pick(clientX,clientY){
    if(!raw)return
    const c=camera(),r=canvas.getBoundingClientRect()
    if(!c||!r.width||!r.height)return
    parent.updateMatrixWorld(true);c.updateMatrixWorld(true)
    const projected=raw.positions.map((p,i)=>{
      const v=convert(p).applyMatrix4(parent.matrixWorld).project(c)
      if(!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.z)||Math.abs(v.x)>1||Math.abs(v.y)>1)return null
      return {index:i,x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,z:v.z}
    })
    const i=pickProjectedVertex(projected,clientX,clientY)
    if(i!==null)callback?.(i)
  }
  return {set,clear,pick,active:()=>raw!==null}
}

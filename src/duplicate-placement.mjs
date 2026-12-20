import {extrusionDrag} from './extrude-pointer.mjs'

// The ray/plane intersection is supplied by the viewport at the actual camera
// pose. It reports a Blender-world position rather than Three.js coordinates.
export function duplicateDrag({anchor,rayOnPlane,origin,axisTips,probeDistance}={}){
  if(!Array.isArray(anchor)||anchor.length!==2||!anchor.every(Number.isFinite)||typeof rayOnPlane!=='function')return null
  const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
  const from=rayOnPlane(anchor)
  if(!valid(from))return null
  const axes=['X','Y','Z']
  const axial=axes.map(a=>extrusionDrag(origin,axisTips?.[a],anchor,probeDistance))
  return (pt,axis=null,precise=false)=>{
    if(!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isFinite))return null
    if(axis!==null){
      const i=axes.indexOf(axis)
      if(i<0)return null
      const d=axial[i]?.(pt,precise)
      return Number.isFinite(d)?axes.map((_,j)=>i===j?d:0):null
    }
    const hit=rayOnPlane(pt)
    if(!valid(hit))return null
    const delta=hit.map((p,i)=>(p-from[i])*(precise?.1:1))
    return delta.every(d=>Number.isFinite(d)&&Math.abs(d)<=10000)?delta:null
  }
}

export function duplicateTypedOffset(axis,text){
  const at=['X','Y','Z'].indexOf(axis)
  if(at<0||typeof text!=='string'||!(/^-?(?:\d+\.?\d*|\.\d+)$/).test(text))return null
  const v=Number(text)
  if(!Number.isFinite(v)||Math.abs(v)>10000)return null
  return [0,1,2].map(i=>i===at?v:0)
}

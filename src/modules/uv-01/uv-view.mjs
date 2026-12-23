// Standalone UI draft. Each row indexes an original Blender polygon and
// contains its ordered UV corners, independent of Three.js render triangles.
import {validUvPinnedRow} from './uv-pins.mjs'

export const UV_VIEW_MAX_LOOPS = 120_000

const idValid = (id, faces) => Number.isInteger(id) && id >= 0 && id < faces.length
const box = (minU,minV,maxU,maxV) => ({minU,minV,maxU,maxV})
export const unitUVBox = Object.freeze(box(0,0,1,1))

export function readUvGeometry(data, baseFaces, hiddenIds=null, baseFaceCount=null) {
  const rows = data?.faces
  const hasPinWarning=Object.hasOwn(data??{},"pinWarning")
  const pinWarning=hasPinWarning?data.pinWarning:null
  if(hasPinWarning&&(typeof pinWarning!=="string"||!pinWarning.trim()))return null
  const withTopology=Array.isArray(baseFaces)
  const faceCount=withTopology?baseFaces.length:baseFaceCount
  if (!Number.isSafeInteger(faceCount)||faceCount<0||!Array.isArray(rows)||rows.length>faceCount||rows.length>UV_VIEW_MAX_LOOPS/3) return null
  const idInCage=id=>Number.isInteger(id)&&id>=0&&id<faceCount

  const hidden = new Set(hiddenIds??[]), seen = new Set(), visible = []
  if ([...hidden].some(id=>!idInCage(id)) || hiddenIds && rows.length!==faceCount-hidden.size) return null
  let loops = 0, minU=Infinity, minV=Infinity, maxU=-Infinity, maxV=-Infinity
  for (const row of rows) {
    const {id,uv} = row??{}
    if (!idInCage(id) || hidden.has(id) || seen.has(id) || !Array.isArray(uv) || uv.length<3 ||
        withTopology&&(!Array.isArray(baseFaces[id])||uv.length!==baseFaces[id].length)) return null
    seen.add(id)
    loops += uv.length
    if (loops>UV_VIEW_MAX_LOOPS) return null
    if(Object.hasOwn(row,"pinned")){
      if(pinWarning||!validUvPinnedRow(row.pinned,uv.length))return null
      visible.push({id,uv,pinned:row.pinned})
    }else visible.push({id,uv})
    for (const corner of uv) {
      if (!Array.isArray(corner)||corner.length!==2||!Number.isFinite(corner[0])||!Number.isFinite(corner[1])) return null
      const [u,v]=corner
      minU=Math.min(minU,u); maxU=Math.max(maxU,u)
      minV=Math.min(minV,v); maxV=Math.max(maxV,v)
    }
  }
  return {visible,bounds:visible.length ? box(minU,minV,maxU,maxV) : null,
    ...(pinWarning?{pinWarning}:{})}
}

export function visibleFaceHighlight({display,mode,ids,faces,hiddenIds=[]}) {
  if (display!=='edit'||mode!=='f'||!Array.isArray(ids)||!Array.isArray(faces)) return []
  const hidden = new Set(hiddenIds)
  return [...new Set(ids.filter(id=>idValid(id,faces)&&!hidden.has(id)))].sort((a,b)=>a-b)
}

export function fitUv(bounds, width, height, margin=20, includeUnit=true) {
  if (!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0) return null
  let {minU,minV,maxU,maxV} = bounds??unitUVBox
  if (![minU,minV,maxU,maxV].every(Number.isFinite)||maxU<minU||maxV<minV) return null
  if (includeUnit) {
    minU=Math.min(0,minU); minV=Math.min(0,minV)
    maxU=Math.max(1,maxU); maxV=Math.max(1,maxV)
  }
  const inset = Math.min(Math.max(0,margin),Math.min(width,height)/4)
  const w = width-2*inset, h = height-2*inset
  const du = maxU-minU, dv = maxV-minV
  let scale = du||dv ? Math.min(du?w/du:Infinity,dv?h/dv:Infinity) : Math.min(w,h)
  if (!Number.isFinite(scale)||scale<=0) return null
  return {u:minU/2+maxU/2,v:minV/2+maxV/2,scale,fitScale:scale,width,height}
}

export const projectUv = (view,u,v) => [view.width/2+(u-view.u)*view.scale, view.height/2-(v-view.v)*view.scale]
export const unprojectUv = (view,x,y) => [view.u+(x-view.width/2)/view.scale, view.v-(y-view.height/2)/view.scale]

export function zoomUv(view, factor, x=view.width/2, y=view.height/2) {
  if (!Number.isFinite(factor)||factor<=0||!Number.isFinite(x)||!Number.isFinite(y)) return view
  const scale = Math.min(view.fitScale*128,Math.max(view.fitScale/4,view.scale*factor))
  const [u,v] = unprojectUv(view,x,y)
  return {...view,scale,u:u-(x-view.width/2)/scale,v:v+(y-view.height/2)/scale}
}

export const panUv = (view,dx,dy) => Number.isFinite(dx)&&Number.isFinite(dy)
  ? {...view,u:view.u-dx/view.scale,v:view.v+dy/view.scale} : view

const contextFields = ['epoch','revision','object','uvMap','request']
export function sameUvRequest(expected, current) {
  return !!expected&&!!current&&['epoch','revision','request'].every(key=>Number.isSafeInteger(expected[key])&&expected[key]>=0)
    && typeof expected.object==='string'&&!!expected.object
    && (expected.uvMap===null||typeof expected.uvMap==='string'&&!!expected.uvMap)
    && contextFields.every(key=>expected[key]===current[key])
}

export function acceptUvReply(expected, current, reply) {
  return sameUvRequest(expected,current)&&reply?.object===current.object&&reply?.revision===current.revision
    && reply?.map===current.uvMap
}

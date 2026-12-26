import {switchMeshSelection} from './mesh-selection-domains.mjs'

const validNumber=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0
const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const validLabel=s=>typeof s==='string'&&s.length>0&&s.length<=31
const validRecord=r=>Array.isArray(r)&&r.length===4&&validNumber(r[0])&&validNumber(r[1])&&validLabel(r[2])&&validLabel(r[3])

export function edgeMeasureAvailable(mesh){
  const info=mesh?.edgeMeasureOverlay
  return !!info&&!mesh.objectHidden&&!info.block&&Array.isArray(info.edges)&&Array.isArray(mesh?.edges)&&
    info.edges.length===mesh.edges.length&&info.edges.some(validRecord)
}

// Clip against the four view sides in homogeneous clip space. Native
// Blender takes the world midpoint of the clipped original edge, then
// projects that point; the text remains the length of the full edge.
export function projectEdgeMeasure(T,a,b,camera,width,height){
  const clip=p=>new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
  const u=clip(a),v=clip(b)
  if(!u.toArray().every(Number.isFinite)||!v.toArray().every(Number.isFinite)||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null
  const planes=p=>[p.w+p.x,p.w-p.x,p.w+p.y,p.w-p.y]
  const left=planes(u),right=planes(v)
  let begin=0,end=1
  for(let i=0;i<4;i++){
    const s=left[i],t=right[i]
    if(s<0&&t<0)return null
    if(s<0)begin=Math.max(begin,s/(s-t))
    if(t<0)end=Math.min(end,s/(s-t))
  }
  if(begin>end)return null
  const center=clip(a.clone().lerp(b,(begin+end)/2))
  if(!center.toArray().every(Number.isFinite)||center.w<=0)return null
  const x=center.x/center.w,y=center.y/center.w,z=center.z/center.w
  if(x< -1||x>1||y< -1||y>1||z< -1||z>1)return null
  return {x:(x+1)*width/2,y:(1-y)*height/2}
}

export function edgeMeasureEntries(T,mesh,mode,selected,space,matrixWorld,camera,width,height,convert){
  if(!edgeMeasureAvailable(mesh)||!['LOCAL','GLOBAL'].includes(space))return []
  const hiddenEdges=new Set(mesh.hidden?.e||[]),hiddenVerts=new Set(mesh.hidden?.v||[])
  const ids=[...new Set(switchMeshSelection(mesh,mode,'e',selected))]
  const out=[]
  for(const id of ids){
    const edge=mesh.edges[id],record=mesh.edgeMeasureOverlay.edges[id]
    if(hiddenEdges.has(id)||!validRecord(record)||!Array.isArray(edge)||edge.length!==2||
      edge.some(v=>hiddenVerts.has(v)||!validPoint(mesh.vertices[v])))continue
    const a=convert(mesh.vertices[edge[0]]).applyMatrix4(matrixWorld)
    const b=convert(mesh.vertices[edge[1]]).applyMatrix4(matrixWorld)
    const p=projectEdgeMeasure(T,a,b,camera,width,height)
    if(p){const index=space==='LOCAL'?0:1;out.push({id,...p,length:record[index],label:record[index+2],space})}
  }
  return out
}

// Native measurement text is projection-only (not a depth-tested picker).
// DOM text is noninteractive and follows the actual clipped screen anchor.
export function createMeasureTextOverlay(host,kind,labelClass,valueKey,valueField='length'){
  const region=document.createElement('div'),nodes=new Map()
  region.className='edge-measure-overlay';region.setAttribute('aria-hidden','true')
  host.appendChild(region)
  return {
    update(entries){
      const present=new Set()
      for(const entry of entries){
        present.add(entry.id)
        let node=nodes.get(entry.id)
        if(!node){
          node=document.createElement('span');node.className=labelClass
          node.dataset[kind+'Id']=String(entry.id);nodes.set(entry.id,node);region.appendChild(node)
        }
        if(node.textContent!==entry.label)node.textContent=entry.label
        node.dataset.space=entry.space;node.dataset[valueKey]=String(entry[valueField])
        if(entry.draft===true)node.dataset.draft='true';else delete node.dataset.draft
        node.style.left=entry.x+'px';node.style.top=entry.y+'px'
      }
      for(const [id,node] of nodes)if(!present.has(id)){node.remove();nodes.delete(id)}
    },
    close(){nodes.clear();region.remove()}
  }
}

export function createEdgeMeasureOverlay(host){
  return createMeasureTextOverlay(host,'edge','native-edge-length-label','nativeLength')
}

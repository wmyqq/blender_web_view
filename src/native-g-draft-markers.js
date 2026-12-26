// Read-only ordinary edit-G marker validation. Marker identity comes from
// the existing native-colored selection geometry; only its positions move.
const f=Math.fround
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const bounded=p=>finitePoint(p)&&p.every(x=>Math.abs(x)<=10000)
const samePoint=(a,b)=>finitePoint(a)&&finitePoint(b)&&a.every((v,i)=>v===b[i])
const sameList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])

export function certifiedGMarkerPositions(mesh,mode,selection,grabIds,marker,markedIds,delta,readDrawn){
  const info=mesh?.elementIndexOverlay
  if(!['v','e','f'].includes(mode)||!Array.isArray(selection)||!selection.length||new Set(selection).size!==selection.length||
    !(grabIds instanceof Set)||!marker||marker.mode!==mode||!bounded(delta)||typeof readDrawn!=='function'||
    !mesh?.editable||mesh.objectHidden||mesh.meshWriteBlock!==null||
    !Array.isArray(mesh.modifiers)||mesh.modifiers.length||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length||
    !info||info.block||!Array.isArray(info.vertices)||info.vertices.length!==mesh.vertices?.length||
    !Array.isArray(info.edges)||info.edges.length!==mesh.edges?.length)return null
  const hiddenV=new Set(mesh.hidden?.v||[]),hiddenE=new Set(mesh.hidden?.e||[]),hiddenF=new Set(mesh.hidden?.f||[])
  const validV=i=>Number.isInteger(i)&&i>=0&&i<info.vertices.length&&bounded(info.vertices[i])&&!hiddenV.has(i)
  const validE=i=>Number.isInteger(i)&&i>=0&&i<info.edges.length&&!hiddenE.has(i)&&
    Array.isArray(info.edges[i])&&info.edges[i].length===2&&sameList(info.edges[i],mesh.edges[i])&&info.edges[i].every(validV)
  const validF=i=>Number.isInteger(i)&&i>=0&&i<info.faces?.length&&!hiddenF.has(i)&&
    Array.isArray(info.faces[i])&&Array.isArray(info.faces[i][0])&&info.faces[i][0].length>=3&&
    sameList(info.faces[i][0],mesh.faces?.[i])&&info.faces[i][0].every(validV)&&finitePoint(info.faces[i][1])
  if(mode==='v'?!selection.every(validV):mode==='e'?!selection.every(validE):
      !Array.isArray(info.faces)||info.faces.length!==mesh.faces?.length||!selection.every(validF))return null
  const moved=new Set(mode==='v'?selection:selection.flatMap(i=>mode==='e'?info.edges[i]:info.faces[i][0]))
  if(grabIds.size!==moved.size||[...moved].some(i=>!grabIds.has(i)))return null
  // Exactly the points or non-marker edges selected when the overlay was
  // constructed. Native marked-edge inner/outer lines already have their
  // own existing move() path and must not be duplicated.
  let elements,vertices
  if(mode==='f'){
    if(!Array.isArray(mesh.tri))return null
    const chosen=new Set(selection),tris=mesh.tri.filter(t=>chosen.has(t?.[3]))
    // Each displayed triangle must belong to the documented original face.
    // A selected face translates in its entirety; its tessellation cannot
    // change shape during this ordinary G preview.
    if(!tris.every(t=>t.length===4&&validF(t[3])&&new Set(t.slice(0,3)).size===3&&
      t.slice(0,3).every(v=>info.faces[t[3]][0].includes(v)))||
      !selection.every(i=>tris.filter(t=>t[3]===i).length===info.faces[i][0].length-2))return null
    elements=tris.map(t=>t[3]);vertices=tris.flatMap(t=>t.slice(0,3))
  }else{
    elements=mode==='e'&&markedIds?selection.filter(i=>!markedIds.has(i)):selection
    vertices=mode==='v'?elements:elements.flatMap(i=>info.edges[i])
  }
  if(!sameList(marker.elementIds,elements)||!sameList(marker.vertexIds,vertices))return null
  const actual=new Map()
  for(const id of moved){
    // Existing native commit coords(delta) -> binary32 Vector,
    // original v.co + movement. Verify against the actual displayed
    // Float32 point buffer, not reconstructed/stale overlay geometry.
    const expected=info.vertices[id].map((v,k)=>f(v+f(delta[k])))
    const drawn=readDrawn(id)
    if(!bounded(expected)||!samePoint(expected,drawn))return null
    actual.set(id,drawn)
  }
  return vertices.map(id=>actual.get(id))
}

// Existing X-ray/wire face dots also move when a neighbouring face shares
// translated vertices. Certify every visible original face and its actual
// drawn vertex positions; never display a stale center of an affected face.
export function certifiedGFaceDotPositions(mesh,selection,grabIds,delta,readDrawn){
  const info=mesh?.elementIndexOverlay
  if(!mesh?.editable||mesh.objectHidden||mesh.meshWriteBlock!==null||
    !Array.isArray(mesh.modifiers)||mesh.modifiers.length||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length||
    !info||info.block||!Array.isArray(info.vertices)||info.vertices.length!==mesh.vertices?.length||
    !Array.isArray(info.faces)||info.faces.length!==mesh.faces?.length||!bounded(delta)||
    typeof readDrawn!=='function'||!(grabIds instanceof Set)||!Array.isArray(selection)||!selection.length)return null
  const hiddenF=new Set(mesh.hidden?.f||[]),hiddenV=new Set(mesh.hidden?.v||[])
  const chosen=new Set(selection)
  if(chosen.size!==selection.length||selection.some(i=>!Number.isInteger(i)||hiddenF.has(i)||!Array.isArray(info.faces[i]?.[0])||!sameList(info.faces[i][0],mesh.faces[i])))return null
  const affected=new Set(selection.flatMap(i=>info.faces[i][0]))
  if(affected.size!==grabIds.size||[...affected].some(i=>!grabIds.has(i)))return null
  const actual=new Map(),out=[]
  const median=(ids,point)=>[0,1,2].map(k=>f(ids.reduce((sum,v)=>f(sum+point(v)[k]),0)*f(1/ids.length)))
  const webMean=(ids,point)=>[0,1,2].map(k=>f(ids.reduce((sum,v)=>sum+point(v)[k],0)/ids.length))
  for(let i=0;i<info.faces.length;i++){
    if(hiddenF.has(i)){out.push(null);continue}
    const record=info.faces[i],ids=record?.[0]
    if(!Array.isArray(ids)||ids.length<3||!sameList(ids,mesh.faces[i])||!finitePoint(record[1]))return null
    for(const v of ids){
      if(actual.has(v))continue
      const source=info.vertices[v]
      if(!Number.isInteger(v)||hiddenV.has(v)||!bounded(source))return null
      const expected=affected.has(v)?source.map((p,k)=>f(p+f(delta[k]))):source
      const drawn=readDrawn(v)
      if(!samePoint(expected,drawn))return null
      actual.set(v,drawn)
    }
    const original=median(ids,v=>info.vertices[v]),next=median(ids,v=>actual.get(v))
    if(!samePoint(original,record[1])||!samePoint(original,webMean(ids,v=>info.vertices[v]))||
      !samePoint(next,webMean(ids,v=>actual.get(v))))return null
    out.push(next)
  }
  return out
}

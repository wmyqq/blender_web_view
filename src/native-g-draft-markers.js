// Read-only ordinary edit-G marker validation. Marker identity comes from
// the existing native-colored selection geometry; only its positions move.
const f=Math.fround
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const bounded=p=>finitePoint(p)&&p.every(x=>Math.abs(x)<=10000)
const samePoint=(a,b)=>finitePoint(a)&&finitePoint(b)&&a.every((v,i)=>v===b[i])
const sameList=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])

export function certifiedGMarkerPositions(mesh,mode,selection,grabIds,marker,markedIds,delta,readDrawn){
  const info=mesh?.elementIndexOverlay
  if(!['v','e'].includes(mode)||!Array.isArray(selection)||!selection.length||new Set(selection).size!==selection.length||
    !(grabIds instanceof Set)||!marker||marker.mode!==mode||!bounded(delta)||typeof readDrawn!=='function'||
    !mesh?.editable||mesh.objectHidden||mesh.meshWriteBlock!==null||
    !Array.isArray(mesh.modifiers)||mesh.modifiers.length||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length||
    !info||info.block||!Array.isArray(info.vertices)||info.vertices.length!==mesh.vertices?.length||
    !Array.isArray(info.edges)||info.edges.length!==mesh.edges?.length)return null
  const hiddenV=new Set(mesh.hidden?.v||[]),hiddenE=new Set(mesh.hidden?.e||[])
  const validV=i=>Number.isInteger(i)&&i>=0&&i<info.vertices.length&&bounded(info.vertices[i])&&!hiddenV.has(i)
  const validE=i=>Number.isInteger(i)&&i>=0&&i<info.edges.length&&!hiddenE.has(i)&&
    Array.isArray(info.edges[i])&&info.edges[i].length===2&&sameList(info.edges[i],mesh.edges[i])&&info.edges[i].every(validV)
  if(mode==='v'?!selection.every(validV):!selection.every(validE))return null
  const moved=new Set(mode==='v'?selection:selection.flatMap(i=>info.edges[i]))
  if(grabIds.size!==moved.size||[...moved].some(i=>!grabIds.has(i)))return null
  // Exactly the points or non-marker edges selected when the overlay was
  // constructed. Native marked-edge inner/outer lines already have their
  // own existing move() path and must not be duplicated.
  const elements=mode==='e'&&markedIds?selection.filter(i=>!markedIds.has(i)):selection
  const vertices=mode==='v'?elements:elements.flatMap(i=>info.edges[i])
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

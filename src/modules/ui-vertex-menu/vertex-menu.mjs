import {linkedSelection} from '../../linked-select.mjs'
// Blender 5.3.1 VIEW3D_MT_edit_mesh_vertices exact order/separators.
// Asset catalog and unsupported child submenus are not simulated.
export const vertexRows=Object.freeze([
 ['EXTRUDE','挤出顶点','Extrude Vertices',true],
 ['DUPLI_EXTRUDE_CURSOR','挤出至游标或添加','Extrude to Cursor or Add',false],
 ['BEVEL','顶点倒角','Bevel Vertices',true],
 ['NEW_EDGE_FACE','从顶点新建边／面（仅两点建边）','New Edge/Face from Vertices',true,true],
 ['CONNECT_PATH','连接顶点路径','Connect Vertex Path',true],
 ['CONNECT_PAIRS','连接顶点对','Connect Vertex Pairs',true],
 ['RIP','撕裂顶点','Rip Vertices',false,true],
 ['RIP_FILL','撕裂顶点并填充','Rip Vertices and Fill',false],
 ['RIP_EXTEND','撕裂顶点并延伸','Rip Vertices and Extend',false],
 ['SLIDE','顶点滑移','Slide Vertices',true,true],
 ['SMOOTH','平滑顶点','Smooth Vertices',true],
 ['SMOOTH_LAPLACIAN','拉普拉斯平滑顶点','Smooth Vertices (Laplacian)',true],
 ['CREASE','顶点折痕','Vertex Crease',true,true],
 ['BLEND_SHAPE','从形态混合','Blend from Shape',true,true],
 ['PROPAGATE_SHAPES','传播到全部形态','Propagate to Shapes',true],
 ['VERTEX_GROUPS','顶点组 ▸','Vertex Groups',false,true],
 ['HOOKS','钩挂 ▸','Hooks',false],
 ['VERTEX_PARENT','顶点父级','Make Vertex Parent',false,true]
].map(([kind,label,english,route,separator=false])=>Object.freeze({kind,label,english,route,separator})))
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a
// MESH83 UI preflight mirrors the narrow native subset: 4–16 selected
// vertices, paired as independent opposite corners of visible quads.
export function connectVertexPairsPreflight(mesh,ids){
 if(!mesh||!Array.isArray(ids)||ids.length<4||ids.length>16||ids.length%2||new Set(ids).size!==ids.length)return false
 if(!Array.isArray(mesh.vertices)||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces))return false
 const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[]),hiddenF=new Set(mesh.hidden?.f??[])
 if(ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=mesh.vertices.length||hiddenV.has(i)))return false
 const selected=new Set(ids),edgeMap=new Map(mesh.edges.map(([a,b],i)=>[edgeKey(a,b),i]))
 const used=new Set(),footprint=new Set(),pairs=new Set()
 for(let fi=0;fi<mesh.faces.length;fi++){
  const face=mesh.faces[fi]
  if(hiddenF.has(fi)||face.length!==4||face.some(v=>hiddenV.has(v)))continue
  const inc=face.filter(v=>selected.has(v))
  if(inc.length<2)continue
  if(inc.length!==2)return false
  const [a,b]=inc,ia=face.indexOf(a),ib=face.indexOf(b)
  if((ib-ia+4)%4===1||(ia-ib+4)%4===1)continue
  if((ib-ia+4)%4!==2)return false
  const ringEdges=face.map((v,j)=>edgeMap.get(edgeKey(v,face[(j+1)%4])))
  if(ringEdges.some(e=>e===undefined||hiddenE.has(e)))return false
  const key=[a,b].sort((x,y)=>x-y).join(':')
  if(used.has(a)||used.has(b)||face.some(v=>footprint.has(v))||pairs.has(key))return false
  used.add(a);used.add(b);face.forEach(v=>footprint.add(v));pairs.add(key)
 }
 return pairs.size>=2&&used.size===selected.size
}

// Bounded menu preconditions only. Existing F/J/other direct routes remain
// unchanged. Native backend still certifies every geometry write.
export function vertexMenuAllowed(scope,{bevel=false,connect=false,slide=false,smooth=false,smoothLaplacian=false,extrude=false,crease=false,connectPairs=false,blendShape=false}={}){
 if(scope?.mode!=='v')return []
 const {mesh,ids}=scope
 if(!Array.isArray(mesh?.vertices)||!Array.isArray(mesh?.edges)||!Array.isArray(mesh?.faces)||
    !Array.isArray(ids)||!ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<0||!point(mesh.vertices[id]))||
    mesh.edges.some(e=>!Array.isArray(e)||e.length!==2||e.some(v=>!Number.isSafeInteger(v)||v<0||v>=mesh.vertices.length))||
    mesh.faces.some(f=>!Array.isArray(f)||f.length<3||f.some(v=>!Number.isSafeInteger(v)||v<0||v>=mesh.vertices.length)))return []
 const hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[]),hiddenF=new Set(mesh.hidden?.f??[])
 const selected=new Set(ids)
 if(selected.size!==ids.length||ids.some(id=>hiddenV.has(id)))return []
 const edgesByKey=new Map(mesh.edges.map(([a,b],i)=>[edgeKey(a,b),i]))
 const adjacent=mesh.edges.map((e,i)=>({e,i})).filter(({e})=>e.some(id=>selected.has(id)))
 const visibleNeighborhood=adjacent.every(({e,i})=>!hiddenE.has(i)&&e.every(v=>!hiddenV.has(v)&&point(mesh.vertices[v])))
 const validDistance=(a,b)=>point(a)&&point(b)&&a.some((n,i)=>n!==b[i])
 // Native contextual_create has a simple branch for exactly two selected
 // vertices, no selected edge/face. Web F directly constructs ordered faces
 // for >2; do not claim that broader native contextual behavior here.
 const newEdge=ids.length===2&&!edgesByKey.has(edgeKey(...ids))&&validDistance(mesh.vertices[ids[0]],mesh.vertices[ids[1]])
 // Native path must split at least one visible face. Reuse existing visible
 // face connectivity instead of calling a new path solver in the menu.
 let canPath=false
 if(connect&&newEdge){
  const excluded=new Set(hiddenF)
  for(let i=0;i<mesh.faces.length;i++){
   const f=mesh.faces[i]
   if(f.some((v,j)=>hiddenV.has(v)||!edgesByKey.has(edgeKey(v,f[(j+1)%f.length]))||
       hiddenE.has(edgesByKey.get(edgeKey(v,f[(j+1)%f.length])))))excluded.add(i)
  }
  const first=[],second=new Set()
  mesh.faces.forEach((f,i)=>{if(!excluded.has(i)){if(f.includes(ids[0]))first.push(i);if(f.includes(ids[1]))second.add(i)}})
  canPath=first.length>0&&second.size>0&&linkedSelection({...mesh,hidden:{...mesh.hidden,f:[...excluded]}},'f',first).some(i=>second.has(i))
 }
 const slideFacesOK=ids.length===1&&mesh.faces.every((f,i)=>!f.includes(ids[0])||!hiddenF.has(i)&&[3,4].includes(f.length))
 const hasNonzeroRail=adjacent.some(({e})=>validDistance(mesh.vertices[e[0]],mesh.vertices[e[1]]))
 // worker.py:slide_one_vertex requires a visible edge with at most two
 // linked faces. The server's original-cage edgeFaceCounts is the same
 // BMesh count; don't offer the dialog if every rail is non-manifold.
 // Missing/malformed count isn't permission to claim a usable rail.
 const counts=mesh.edgeFaceCounts
 const usableRail=Array.isArray(counts)&&counts.length===mesh.edges.length&&adjacent.some(({e,i})=>
  Number.isSafeInteger(counts[i])&&counts[i]>=0&&counts[i]<=2&&validDistance(mesh.vertices[e[0]],mesh.vertices[e[1]]))
 // MOD-01 capture_planes ignores a disabled viewport Mirror or one with
 // no enabled axes. Unknown/malformed axis metadata stays conservative.
 const clipping=mesh.modifierInfo?.some(m=>m.kind==='MIRROR'&&m.mirror?.clipping&&m.showViewport!==false&&
  !(Array.isArray(m.mirror.axes)&&m.mirror.axes.length===3&&m.mirror.axes.every(a=>a===false)))
 const enabled={EXTRUDE:extrude&&ids.length===1&&mesh.faces.length===0&&mesh.extrudeVertexBlock===null&&Array.isArray(mesh.extrudeVertexCandidates)&&mesh.extrudeVertexCandidates.includes(ids[0])&&adjacent.length<=1&&visibleNeighborhood,BEVEL:bevel,NEW_EDGE_FACE:newEdge,CONNECT_PATH:canPath,
  CREASE:crease===true,CONNECT_PAIRS:connectPairs===true&&connectVertexPairsPreflight(mesh,ids),SLIDE:slide&&visibleNeighborhood&&slideFacesOK&&usableRail,
  SMOOTH:smooth&&visibleNeighborhood&&hasNonzeroRail&&!clipping,SMOOTH_LAPLACIAN:smoothLaplacian,BLEND_SHAPE:blendShape}
 return vertexRows.filter(row=>row.route&&enabled[row.kind]).map(row=>row.kind)
}
export function canOpenVertexMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
  event.code==='KeyV'&&event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey&&
  !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229
}
export function stepVertexRow(active,allowed,step){
 if(!allowed.length)return null
 const i=allowed.indexOf(active)
 return allowed[i<0?(step<0?allowed.length-1:0):(i+step+allowed.length)%allowed.length]
}

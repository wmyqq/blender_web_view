// Object-mode B uses Blender's GPU_SELECT_ALL (all raster hits, depth ALWAYS),
// not projected object bounds or centers. The viewport's already rendered
// original triangle geometry is the only picking input.
const countOk=(count,g)=>Array.isArray(count)&&count.length===3&&
  [g?.vertices?.length,g?.edges?.length,g?.faces?.length].every((n,i)=>Number.isSafeInteger(n)&&n===count[i])
const nameOk=n=>typeof n==='string'&&!!n
const finiteMatrix=m=>Array.isArray(m)&&m.length===16&&m.every(Number.isFinite)
function exactSurface(g,count){
  if(!countOk(count,g)||!finiteMatrix(g.matrix)||!Array.isArray(g.tri)||!g.faces.length||
     !g.vertices.every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))return false
  const verts=new Set(),edges=new Set(),expected=[]
  const validVertex=i=>Number.isSafeInteger(i)&&i>=0&&i<g.vertices.length
  const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a
  for(const face of g.faces){
    if(!Array.isArray(face)||face.length<3||!face.every(validVertex)||new Set(face).size!==face.length)return false
    for(let i=0;i<face.length;i++){verts.add(face[i]);edges.add(edgeKey(face[i],face[(i+1)%face.length]))}
    expected.push(face.length-2)
  }
  // Native SOLID Box also sees loose edges/points; those have no surface
  // fragments in this first card, so refuse rather than silently miss them.
  if(verts.size!==g.vertices.length||edges.size!==g.edges.length||
     !g.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(validVertex)&&edges.has(edgeKey(...e))))return false
  for(const t of g.tri){
    if(!Array.isArray(t)||t.length!==4||!Number.isSafeInteger(t[3])||
       !g.faces[t[3]]||new Set(t.slice(0,3)).size!==3||
       !t.slice(0,3).every(v=>g.faces[t[3]].includes(v)))return false
    expected[t[3]]--
  }
  return expected.every(n=>n===0)
}
export function objectBoxSurfaceNames(state){
  const {objects,mesh,context}=state??{}
  if(!Array.isArray(objects)||!mesh||!Array.isArray(context)||!nameOk(mesh.name))return null
  const rows=objects.filter(o=>o?.hidden===false&&o.selectableInView===true)
  if(!rows.length||!rows.every(o=>nameOk(o.name)&&o.kind==='MESH'&&o.objectBoxEligible===true))return null
  if(new Set(rows.map(o=>o.name)).size!==rows.length)return null
  const surfaces=new Map([[mesh.name,mesh],...context.map(o=>[o.name,o])])
  if(surfaces.size!==context.length+1)return null
  for(const row of rows){
    const g=surfaces.get(row.name)
    if(!g||g===mesh&&mesh.modifierInfo?.length!==0||
       g!==mesh&&g.surfaceSource!=='ORIGINAL'||!exactSurface(g,row.count))return null
  }
  return Object.freeze(rows.map(o=>o.name))
}
export function objectBoxSelection(current,hits,subtract){
  if(!Array.isArray(current?.selected)||!Array.isArray(hits))return null
  const inside=new Set(hits)
  return {active:current.active,selected:subtract?current.selected.filter(n=>!inside.has(n)):[...new Set([...current.selected,...hits])]}
}
// Use a private draw scene and one all-depth raster mask per original mesh.
// The main viewport remains unchanged, including its renderer's prior target.
export function objectBoxRaster(T,renderer,camera,candidates,rect,css){
  if(!candidates.length||!Number.isFinite(css.width)||!Number.isFinite(css.height)||css.width<=0||css.height<=0)return null
  const pixels=renderer.getDrawingBufferSize(new T.Vector2()),w=pixels.x,h=pixels.y
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<=0||h<=0)return null
  const l=Math.max(0,Math.floor(rect.l*w/css.width)),r=Math.min(w,Math.ceil(rect.r*w/css.width))
  const t=Math.max(0,Math.floor(rect.t*h/css.height)),b=Math.min(h,Math.ceil(rect.b*h/css.height))
  if(r<=l||b<=t)return []
  const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false,stencilBuffer:false})
  // Only the selected pixels are rendered/read. The camera projection and
  // drawing-buffer viewport are identical to the on-screen viewport.
  target.scissor.set(l,h-b,r-l,b-t);target.scissorTest=true
  const scene=new T.Scene();scene.background=new T.Color(0)
  const material=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false})
  const bytes=new Uint8Array((r-l)*(b-t)*4)
  const prior=renderer.getRenderTarget(),clear=renderer.autoClear,clearColor=renderer.autoClearColor
  const hits=[]
  try{
    renderer.autoClear=true;renderer.autoClearColor=true
    renderer.setRenderTarget(target)
    camera.updateMatrixWorld(true)
    for(const mesh of candidates){
      if(!mesh?.isMesh||!mesh.geometry?.attributes?.position||!nameOk(mesh.userData?.name))return null
      mesh.updateWorldMatrix(true,false)
      const proxy=new T.Mesh(mesh.geometry,material)
      proxy.matrixAutoUpdate=false;proxy.matrix.copy(mesh.matrixWorld);proxy.frustumCulled=false
      scene.add(proxy)
      renderer.render(scene,camera)
      renderer.readRenderTargetPixels(target,l,h-b,r-l,b-t,bytes)
      scene.remove(proxy)
      let hit=false
      for(let i=0;i<bytes.length;i+=4){if(bytes[i]||bytes[i+1]||bytes[i+2]){hit=true;break}}
      if(hit)hits.push(mesh.userData.name)
    }
    return hits
  }finally{
    renderer.setRenderTarget(prior);renderer.autoClear=clear;renderer.autoClearColor=clearColor
    target.dispose();material.dispose()
  }
}

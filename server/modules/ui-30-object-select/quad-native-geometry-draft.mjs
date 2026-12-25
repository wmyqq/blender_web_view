// Detached source-only raw native v3 geometry evidence. No native calls,
// mutation, tessellation or synthesized receipt. Exact typed f32/corner
// incidence checks the genuine actual raw topology and observed triangle list.
import {dense,validateTopology,validateTriangleRows} from '../../../src/modules/ui-30-object-select/quad-public-geometry-draft.mjs'
const own=(o,k)=>Object.hasOwn(o,k)
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null)
const keys=(o,k)=>plain(o)&&Object.keys(o).length===k.length&&k.every(x=>own(o,x))
const eq=(a,b)=>Object.is(a,b)||Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,a.length)&&a.every((v,i)=>eq(v,b[i]))
const int=x=>Number.isSafeInteger(x)&&!Object.is(x,-0)
const idx=(x,n)=>int(x)&&x>=0&&x<n
const int32=x=>int(x)&&x>=-2147483648&&x<=2147483647
const need=(x,why)=>{if(!x)throw Error(why)}
const id=x=>typeof x==='string'&&x.length>0&&!['__proto__','prototype','constructor'].includes(x)
const finite=x=>typeof x==='number'&&Number.isFinite(x)
function f32(raw){
 need(dense(raw,2)&&raw[0]==='f32'&&typeof raw[1]==='string'&&/^[a-f0-9]{8}$/.test(raw[1]),'native f32 type')
 const b=Buffer.from(raw[1],'hex'),v=b.readFloatLE(),word=b.readUInt32LE(),exp=(word>>>23)&255,frac=word&0x7fffff
 need(finite(v),'native finite float')
 let units=BigInt(exp===0?frac:frac+0x800000)<<BigInt(exp===0?0:exp-1)
 if(word>>>31)units=-units
 return {v,units}
}
function rawPoint(p){
 need(dense(p,3),'native point')
 return p.map(x=>{const q=f32(x);need(Math.abs(q.v)<=1e8,'native coordinate range');return q.units})
}
const meshKeys=['name','verts','edges','faces','loops','faceLoops','triangles','flags','sharp','seam','smooth','materialIndex','mats','attributes','uv','activeUV','activeAttr']
const structural=Object.freeze({position:['POINT','FLOAT_VECTOR'],'.edge_verts':['EDGE','INT32_2D'],'.corner_vert':['CORNER','INT'],'.corner_edge':['CORNER','INT'],
 '.select_vert':['POINT','BOOLEAN'],'.select_edge':['EDGE','BOOLEAN'],'.select_poly':['FACE','BOOLEAN'],
 sharp_edge:['EDGE','BOOLEAN'],sharp_face:['FACE','BOOLEAN'],uv_seam:['EDGE','BOOLEAN'],material_index:['FACE','INT']})
const width={FLOAT:1,INT:1,BOOLEAN:1,FLOAT_VECTOR:3,FLOAT2:2,INT32_2D:2}
function scalar(t,x){
 if(t==='BOOLEAN')return typeof x==='boolean'
 if(t==='INT'||t==='INT32_2D')return int32(x)
 try{f32(x);return true}catch{return false}
}
function typedRows(type,rows,n){
 return dense(rows,n)&&rows.every(x=>width[type]===1?scalar(type,x):dense(x,width[type])&&x.every(y=>scalar(type,y)))
}
function typedMesh(m,c){
 const {vertexCount:v,edgeCount:e,faceCount:f,loops:l}=c
 need(dense(m.flags,3)&&m.flags.every((rows,i)=>dense(rows,[v,e,f][i])&&rows.every(x=>dense(x,2)&&typeof x[0]==='boolean'&&x[1]===false))&&
  dense(m.sharp,e)&&dense(m.seam,e)&&dense(m.smooth,f)&&[m.sharp,m.seam,m.smooth].every(a=>a.every(x=>typeof x==='boolean'))&&
  Array.isArray(m.mats)&&m.mats.length<=4&&dense(m.mats,m.mats.length)&&m.mats.every(x=>id(x))&&new Set(m.mats).size===m.mats.length&&
  dense(m.materialIndex,f)&&m.materialIndex.every(x=>int32(x)&&x>=0&&(m.mats.length?x<m.mats.length:x===0))&&
  plain(m.attributes)&&Object.keys(m.attributes).length<=48&&Array.isArray(m.uv)&&m.uv.length<=4&&dense(m.uv,m.uv.length),'native mesh typed fields')
 const schema=new Map(Object.entries(structural)),uvNames=[]
 for(const x of m.uv){
  need(dense(x,2)&&dense(x[0],3)&&id(x[0][0])&&typeof x[0][1]==='boolean'&&typeof x[0][2]==='boolean'&&
   !schema.has(x[0][0])&&!uvNames.includes(x[0][0])&&typedRows('FLOAT2',x[1],l),'native UV')
  const name=x[0][0];uvNames.push(name);schema.set(name,['CORNER','FLOAT2'])
  for(const prefix of ['.pn.','.vs.','.es.'])schema.set(prefix+name,['CORNER','BOOLEAN'])
 }
 need(int(m.activeUV)&&m.activeUV>=-1&&m.activeUV<Math.max(1,uvNames.length)&&(!uvNames.length||m.activeUV>=0)&&
  (m.activeAttr===null||id(m.activeAttr)&&own(m.attributes,m.activeAttr)),'native attribute focus')
 let cells=0
 const count={POINT:v,EDGE:e,FACE:f,CORNER:l}
 for(const [name,row] of Object.entries(m.attributes)){
  need(id(name)&&dense(row,3)&&own(width,row[1])&&own(count,row[0]),'typed attribute schema')
  const known=schema.get(name)
  need(known?eq(row.slice(0,2),known):!name.startsWith('.')&&row[0]==='POINT'&&row[1]==='FLOAT','unknown typed attribute')
  need(typedRows(row[1],row[2],count[row[0]]),'typed attribute rows')
  cells+=row[2].length*width[row[1]];need(cells<=120000,'typed attribute budget')
 }
 // Exact duplicated native structural rows (signed raw f32 bits preserved).
 const attr=(n,expected,optional=false,defaults)=>own(m.attributes,n)?eq(m.attributes[n][2],expected):optional&&eq(expected,defaults)
 need(attr('position',m.verts)&&attr('.edge_verts',m.edges)&&attr('.corner_vert',m.loops.map(x=>x[0]))&&attr('.corner_edge',m.loops.map(x=>x[1])),'native structural attribute incidence')
 for(const [i,n] of ['.select_vert','.select_edge','.select_poly'].entries())need(attr(n,m.flags[i].map(x=>x[0]),true,m.flags[i].map(()=>false)),'native mesh selection attr')
 need(attr('sharp_edge',m.sharp,true,m.sharp.map(()=>false))&&attr('uv_seam',m.seam,true,m.seam.map(()=>false))&&
  attr('sharp_face',m.smooth.map(x=>!x),true,m.smooth.map(()=>false))&&attr('material_index',m.materialIndex,true,m.materialIndex.map(()=>0)),'native material/sharp/seam attr')
 for(const x of m.uv)need(attr(x[0][0],x[1]),'native UV attr data')
 return cells
}
function nativeGeometry(m,ob){
 need(keys(m,meshKeys)&&id(m.name)&&Array.isArray(m.verts)&&m.verts.length>=3&&m.verts.length<=12000&&dense(m.verts,m.verts.length),'native mesh schema')
 const local=m.verts.map(rawPoint),t=validateTopology(local,m.edges,m.faces)
 need(dense(m.faceLoops,m.faces.length)&&dense(m.loops,t.loopCount)&&dense(m.triangles,t.triCount),'native corner/triangle rows')
 for(const [i,cs] of t.corners.entries()){
  need(eq(m.faceLoops[i],[cs[0][0],cs.length]),'native face loop range')
  for(const [j,a,e] of cs)need(eq(m.loops[j],[a,e]),'native loop incidence')
 }
 const rows=m.triangles.map((x,i)=>{
  need(keys(x,['index','vertices','loops','polygonIndex'])&&idx(x.index,t.triCount)&&x.index===i&&idx(x.polygonIndex,m.faces.length)&&
   dense(x.vertices,3)&&dense(x.loops,3)&&new Set(x.loops).size===3,'native tri identity')
  const range=t.corners[x.polygonIndex].map(c=>c[0])
  need(x.loops.every((k,j)=>idx(k,t.loopCount)&&range.includes(k)&&m.loops[k][0]===x.vertices[j]),'native triangle corner/vertex')
  // Copy actual measured row only. No inference of diagonal.
  return [...x.vertices,x.polygonIndex]
 })
 validateTriangleRows(local,m.faces,rows,t.triCount)
 need(plain(ob)&&ob.type==='MESH'&&ob.parent===null&&ob.hideViewport===false&&ob.hideSelect===false&&
  dense(ob.worldVerts,m.verts.length)&&dense(ob.matrix,4)&&ob.matrix.every(x=>dense(x,4))&&
  eq(ob.materialSlots,m.mats.map(x=>['DATA',x])),'native object ordinary / material slots')
 const world=ob.worldVerts.map(rawPoint);validateTopology(world,m.edges,m.faces)
 // Narrow first actual qualification: identity linear basis + translation
 // only (all cube, tetra and mixed owners including other scene S). Compare
 // actual world positions to this known transform; no arbitrary f32
 // rotation/shear approximation. Signed zero remains in protected raw.
 const matrix=ob.matrix.map(row=>row.map(x=>f32(x).v))
 need(matrix.every((row,i)=>row.every((x,j)=>j===3&&i<3?Math.abs(x)<=1e8:x===(i===j?1:0))),'unqualified native transform')
 for(let i=0;i<m.verts.length;i++)for(let j=0;j<3;j++)need(f32(ob.worldVerts[i][j]).v===Math.fround(f32(m.verts[i][j]).v+matrix[j][3]),'native world/local transform')
 const c={vertexCount:m.verts.length,edgeCount:m.edges.length,faceCount:m.faces.length,loops:t.loopCount,triangleCount:t.triCount}
 const typedCells=typedMesh(m,c)
 return Object.freeze({...c,typedCells,rows:Object.freeze(rows.map(x=>Object.freeze(x)))})
}
// Strict v3 all-mesh ownership and count envelope; no old v2 shape inferred.
// Includes other-scene protected raw geometry and all actual triangle rows.
export function captureNativeQuadGeometry(raw){
 try{
  need(plain(raw)&&plain(raw.meshes)&&plain(raw.objects)&&plain(raw.resource)&&plain(raw.resource.meshes)&&plain(raw.resource.objects)&&
   plain(raw.resource.ids)&&plain(raw.resource.materials),'native resource geometry')
  const meshes=raw.meshes,objects=raw.objects,r=raw.resource
  need(Object.keys(meshes).length>0&&Object.keys(meshes).length<=32&&Object.keys(objects).length===Object.keys(meshes).length&&
   Object.keys(r.meshes).length===Object.keys(meshes).length&&Object.keys(r.objects).length===Object.keys(objects).length,'native resource owner count')
  const owners=new Map(),result=Object.create(null);let geometryBudget=0,typedBudget=0
  for(const [name,o] of Object.entries(objects)){
   need(id(name)&&plain(o)&&id(o.data)&&own(meshes,o.data)&&!owners.has(o.data)&&own(r.objects,name)&&r.objects[name]?.mesh===o.data,'native resource owner')
   owners.set(o.data,o)
  }
  for(const [name,m] of Object.entries(meshes)){
   need(id(name)&&m?.name===name&&owners.has(name)&&own(r.meshes,name),'native mesh identity')
   const g=nativeGeometry(m,owners.get(name)),c=r.meshes[name]
   need(m.mats.every(mat=>own(r.materials,mat)&&own(r.ids,'Material:'+mat)&&eq(r.ids['Material:'+mat].refs,[['Mesh',name,1]])),'native material owner')
   const counts=['vertexCount','edgeCount','faceCount','loops','triangleCount','typedCells']
   need(plain(c)&&counts.every(k=>int(c[k])&&c[k]===g[k]),'native geometry resource count')
   geometryBudget+=counts.slice(0,5).reduce((s,k)=>s+g[k],0);typedBudget+=g.typedCells
   need(geometryBudget<=120000&&typedBudget<=120000,'native total budget')
   result[name]=g
  }
  return Object.freeze(result)
 }catch{return null}
}

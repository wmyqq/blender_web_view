// Detached prospective V2 render witness, no renderer mutation or API.
// Reuse actual completed-render identity witness from existing viewport;
// independently require the actual ordered GPU index -> native source vertex
// mapping, including renderer's explicit split-slot map for native normals.
import {Matrix4} from 'three'
import {publicQuadDisplayGeometry} from './quad-public-geometry-draft.mjs'
const own=(x,k)=>Object.hasOwn(x,k)
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Object.keys(a).length===n&&Array.from({length:n},(_,i)=>own(a,i)).every(Boolean)
const same=(a,b)=>dense(a,b.length)&&a.every((x,i)=>Object.is(x,b[i]))
const integer=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)
const need=(x,m)=>{if(!x)throw Error(m)}
const coords=p=>[Math.fround(p[0]),Math.fround(p[2]),Math.fround(-p[1])]
// Exact existing viewport.js convention (convertMatrix,undoMatrix,
// setMesh and setContext), not geometric fitting or approximate equality.
// Extra identity ancestors can normalize signed zero in actual matrixWorld;
// numerical equality is exact, while the completed-stamp guard above still
// preserves Object.is on the actual buffer's matrix witness.
const convertMatrix=new Matrix4().makeRotationX(-Math.PI/2),undoMatrix=convertMatrix.clone().invert()
function expectedRenderMatrix(g){
 return new Matrix4().copy(convertMatrix).multiply(new Matrix4().set(...g.matrix)).multiply(undoMatrix).elements
}
const f32=x=>typeof x==='number'&&Number.isFinite(x)&&Math.fround(x)===x
function actualSurface(g,o,stamp,i){
 const geo=o?.geometry,index=geo?.index,position=geo?.attributes?.position
 need(o?.isMesh===true&&o.userData?.name===g.name&&geo?.isBufferGeometry===true&&
  stamp.refs[i*5]===o&&stamp.refs[i*5+1]===geo&&stamp.refs[i*5+2]===o.material&&
  stamp.refs[i*5+3]===index&&stamp.refs[i*5+4]===position,'actual rendered identity')
 const c=stamp.bufferVersions.slice(i*4,i*4+4)
 need(same(c,[index?.version,index?.count,position?.version,position?.count])&&
  dense(o.matrixWorld?.elements,16)&&same(stamp.matrices[i],o.matrixWorld.elements),'actual render stamp changed')
 need(expectedRenderMatrix(g).every((x,j)=>x===o.matrixWorld.elements[j]),'actual render world matrix differs from native source')
 need((index.array instanceof Uint16Array||index.array instanceof Uint32Array)&&index.itemSize===1&&index.normalized===false&&
  index.count===index.array.length&&index.count===g.tri.length*3&&index.count<=54000&&
  position.array instanceof Float32Array&&position.itemSize===3&&position.normalized===false&&position.array.length===position.count*3&&
  position.count>=g.vertices.length&&position.count<=g.vertices.length+index.count,'actual buffer envelope')
 // Normal-driven duplication is the existing renderer path; never infer
 // equivalence from coordinate collisions (distinct source IDs may coincide).
 const sourceIds=Array(position.count).fill(-1)
 for(let i=0;i<g.vertices.length;i++)sourceIds[i]=i
 const copies=geo.userData?.cornerVertexCopies
 if(g.triNormals!==undefined&&g.triNormals!==null){
  need(dense(g.triNormals,g.tri.length)&&g.triNormals.every(row=>dense(row,3)&&row.every(v=>dense(v,3)&&v.every(Number.isFinite)))&&copies instanceof Map,
    'actual native corner-normal source')
  for(const [source,slots]of copies){
   need(integer(source)&&source<g.vertices.length&&Array.isArray(slots)&&slots.length>0&&dense(slots,slots.length),'actual copy source')
   for(const id of slots){
    need(integer(id)&&id>=g.vertices.length&&id<position.count&&sourceIds[id]===-1,'actual copy slot ownership')
    sourceIds[id]=source
   }
  }
 }else need(copies===undefined&&position.count===g.vertices.length,'unexpected copied render vertex')
 need(sourceIds.every(id=>id>=0),'unowned actual render slot')
 // Match exactly the rendered float32 positions and all ordered source
 // triangle corners, regardless of how normal split slots were allocated.
 for(let slot=0;slot<position.count;slot++){
  const expected=coords(g.vertices[sourceIds[slot]])
  for(let j=0;j<3;j++)need(f32(position.array[slot*3+j])&&Object.is(position.array[slot*3+j],expected[j]),'actual render position differs')
 }
 for(let i=0;i<g.tri.length;i++)for(let j=0;j<3;j++){
  const id=index.array[i*3+j]
  need(id<position.count&&sourceIds[id]===g.tri[i][j],'actual rendered native triangle order differs')
 }
 // No unused split slots, and no drawRange or material group may hide a
 // subset of the original triangle buffer in this ordinary single-solid lane.
 const used=new Set(index.array)
 for(let i=g.vertices.length;i<position.count;i++)need(used.has(i),'unused actual normal-copy slot')
 need(geo.drawRange?.start===0&&(geo.drawRange.count===Infinity||geo.drawRange.count===index.count)&&
      dense(geo.groups,0)&&!Array.isArray(o.material),'partial/alternate render surface')
 return Object.freeze({name:g.name,indices:Object.freeze([...index.array]),positions:Object.freeze([...position.array]),sourceIds:Object.freeze(sourceIds)})
}
export function captureNativeQuadRenderedWitness(r){
 try{
  const stamp=r?.renderStamp,s=r?.state,m=r?.mesh
  need(stamp&&stamp.mesh===m&&m===s?.mesh&&stamp.selection===r.selection&&stamp.canvas===r.canvas&&
   dense(stamp.ids,s.objects.length)&&r.renderedIds===stamp.ids&&dense(stamp.objects,stamp.ids.length)&&
   dense(stamp.refs,5*stamp.ids.length)&&dense(stamp.bufferVersions,4*stamp.ids.length)&&
   dense(stamp.matrices,stamp.ids.length),'actual completed render stamp required')
  const displays=[m,...s.context],rows=[],ids=new Set(stamp.ids)
  need(ids.size===stamp.ids.length&&s.objects.length===displays.length&&s.objects.every(o=>ids.has(o?.name)),'actual domain differs')
  let cells=0
  for(const [i,id]of stamp.ids.entries()){
   const g=displays.find(x=>x?.name===id),o=s.objects.find(x=>x?.name===id)
   need(g&&o&&publicQuadDisplayGeometry(g,o.count),'ordinary projected source')
   const row=actualSurface(g,stamp.objects[i],stamp,i)
   cells+=row.indices.length+row.positions.length+row.sourceIds.length
   need(cells<=300000,'render witness budget')
   rows.push(row)
  }
  return Object.freeze({stamp,rows:Object.freeze(rows)})
 }catch{return null}
}

/** MAT-20 display-only layout. Never rewrite the source geometry or picking ids. */
export const MAX_TEXTURE_CORNERS=360_000
export const MAX_TEXTURE_SOURCE_SLOTS=150_000
export const MAX_TEXTURE_FACES=30_000
export const MAX_TEXTURE_VERTICES=30_000
export const MAX_TEXTURE_MATERIALS=129
export const MAX_TEXTURE_PIXELS=64*1024*1024
const failure=reason=>({kind:'unavailable',reason})
const integer=(n,limit)=>Number.isSafeInteger(n)&&n>=0&&n<limit
const number=n=>typeof n==='number'&&Number.isFinite(n)
const f32=n=>number(n)&&Number.isFinite(Math.fround(n))
const unit=n=>number(n)&&n>=0&&n<=1
const floats=a=>a instanceof Float32Array||a instanceof Float64Array
const unsigned=a=>a instanceof Uint16Array||a instanceof Uint32Array
const triples=a=>Array.isArray(a)&&a.length===3
const samplers=t=>[t.id,t.colorSpace,t.interpolation,t.extension].join(':')
export const textureResourceKey=samplers

function validTexture(t){
  if(!t||typeof t.id!=='string'||!/^[0-9a-f]{64}$/.test(t.id)||
    !['image/png','image/jpeg'].includes(t.mime)||!Array.isArray(t.dimensions)||t.dimensions.length!==2||
    !t.dimensions.every(v=>Number.isSafeInteger(v)&&v>0&&v<=8192)||t.dimensions[0]*t.dimensions[1]>32*1024*1024||
    !['SRGB','LINEAR'].includes(t.colorSpace)||!['Linear','Closest'].includes(t.interpolation)||
    !['REPEAT','EXTEND','MIRROR'].includes(t.extension)||typeof t.uvMap!=='string'||!t.uvMap||
    new TextEncoder().encode(t.uvMap).length>63||t.uvMap.includes('\0'))return false
  return true
}

function normalizedMaterial(m){
  if(!m||!(m.name===null||typeof m.name==='string')||
    !['texture','solid'].includes(m.kind)||!triples(m.color)||!m.color.every(unit)||
    !unit(m.opacity)||!unit(m.roughness)||!unit(m.metalness)||
    !['OPAQUE','CONSTANT','IMAGE'].includes(m.alphaMode)||
    (m.alphaMode==='OPAQUE'&&m.opacity!==1)||(m.alphaMode==='IMAGE'&&m.opacity!==1)||
    !(m.reason===null||typeof m.reason==='string'))return null
  if(m.kind==='texture'&&!validTexture(m.texture))return null
  if(m.kind==='solid'&&(m.texture!==null||m.alphaMode==='IMAGE'))return null
  return {...m,color:m.color.slice(),texture:m.texture?{...m.texture,dimensions:m.texture.dimensions.slice()}:null}
}

function originalIds(positions,count,originalCount,copies){
  if(!integer(originalCount,MAX_TEXTURE_VERTICES+1)||count<originalCount)return null
  if(copies===null&&count!==originalCount)return null
  if(copies!==null&&!(copies instanceof Map))return null
  const ids=new Uint32Array(count).fill(0xffffffff)
  for(let i=0;i<originalCount;i++)ids[i]=i
  if(copies)for(const [id,slots] of copies){
    if(!integer(id,originalCount)||!Array.isArray(slots))return null
    for(const slot of slots){
      if(!integer(slot,count)||slot<originalCount||ids[slot]!==0xffffffff)return null
      for(let j=0;j<3;j++){
        const a=positions[id*3+j],b=positions[slot*3+j]
        if(!f32(a)||!f32(b)||Math.fround(a)!==Math.fround(b))return null
      }
      ids[slot]=id
    }
  }
  return ids.includes(0xffffffff)?null:ids
}

/**
 * Build a nonindexed corner surface aligned with the exact original/evaluated
 * display triangles. triangleIds contains the unfiltered native triangle ID
 * for each visible source triangle; neither position-only matching nor a
 * guessed vertex-to-UV map can cross a native UV seam.
 */
export function materialTextureLayout(positions,normals,indices,visibleTriangles,triangleIds,meta,sourceCopies=null){
  if(typeof meta?.block==='string'&&meta.block)return failure(meta.block)
  const count=positions?.length/3
  if(!meta||meta.block!==null||!integer(meta.faceCount,MAX_TEXTURE_FACES+1)||
    !integer(meta.vertexCount,MAX_TEXTURE_VERTICES+1)||
    !Array.isArray(meta.triangles)||meta.triangles.length>MAX_TEXTURE_CORNERS/3||
    !Array.isArray(meta.materials)||meta.materials.length===0||meta.materials.length>MAX_TEXTURE_MATERIALS||
    !floats(positions)||!integer(count,MAX_TEXTURE_SOURCE_SLOTS+1)||
    !floats(normals)||normals.length!==positions.length||!unsigned(indices)||
    indices.length>MAX_TEXTURE_CORNERS||!Array.isArray(visibleTriangles)||
    !(Array.isArray(triangleIds)||triangleIds instanceof Uint32Array)||
    !visibleTriangles.length||indices.length!==3*visibleTriangles.length||triangleIds.length!==visibleTriangles.length)
    return failure('缺少可核验的原生三角形/材质纹理布局')
  const ids=originalIds(positions,count,meta.vertexCount,sourceCopies)
  if(!ids)return failure('原生渲染点副本缺少可靠的原始顶点归属')
  const sourceMaterials=meta.materials.map(normalizedMaterial)
  if(sourceMaterials.some(m=>m===null))return failure('原生材质纹理描述不合法')
  const seen=new Set(),used=new Map(),materials=[],groups=[]
  const outPositions=new Float32Array(indices.length*3),outNormals=new Float32Array(indices.length*3)
  const uv=new Float32Array(indices.length*2)
  const sourceVertices=new Uint32Array(indices.length),starts=new Uint32Array(meta.vertexCount+1)
  // Preserve visible draw/pick order. Each run is a nonindexed material group.
  for(let i=0;i<visibleTriangles.length;i++){
    const id=triangleIds[i],visible=visibleTriangles[i]
    if(!integer(id,meta.triangles.length)||seen.has(id)||!Array.isArray(visible)||visible.length!==4)
      return failure('可见三角形缺少唯一原生三角形索引')
    seen.add(id)
    const row=meta.triangles[id]
    if(!row||!triples(row.vertices)||!row.vertices.every(v=>integer(v,meta.vertexCount))||
      !integer(row.face,meta.faceCount)||row.face!==visible[3]||
      !row.vertices.every((v,k)=>v===visible[k])||!integer(row.material,sourceMaterials.length))
      return failure('原生三角形角点或面索引与当前表面不一致')
    const spec=sourceMaterials[row.material]
    if(spec.kind==='texture'){
      if(!triples(row.uv)||!row.uv.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(f32)))
        return failure('贴图三角形缺少有效原生角点 UV')
    }else if(row.uv!==null)return failure('纯色面不应携带未认证的贴图 UV')
    let materialIndex=used.get(row.material)
    if(materialIndex===undefined){
      materialIndex=materials.length
      used.set(row.material,materialIndex)
      materials.push(spec)
    }
    const last=groups[groups.length-1]
    if(last?.materialIndex===materialIndex)last.count+=3
    else groups.push({start:i*3,count:3,materialIndex})
    for(let corner=0;corner<3;corner++){
      const target=i*3+corner,source=indices[target]
      if(!integer(source,count)||ids[source]!==row.vertices[corner])
        return failure('可见表面渲染索引与原生角点顶点归属不一致')
      sourceVertices[target]=ids[source];starts[ids[source]+1]++
      for(let j=0;j<3;j++){
        const p=positions[source*3+j],n=normals[source*3+j]
        if(!f32(p)||!f32(n))return failure('可见表面坐标或法线无效')
        outPositions[target*3+j]=p;outNormals[target*3+j]=n
      }
      if(row.uv){uv[target*2]=row.uv[corner][0];uv[target*2+1]=row.uv[corner][1]}
    }
  }
  const resources=new Map(),assets=new Map()
  let total=0
  for(const m of materials)if(m.texture){
    const t=m.texture,key=samplers(t),previous=assets.get(t.id)
    if(previous&&(previous.mime!==t.mime||previous.dimensions[0]!==t.dimensions[0]||previous.dimensions[1]!==t.dimensions[1]))
      return failure('相同图像标识的原生格式或尺寸不一致')
    assets.set(t.id,t)
    if(!resources.has(key)){
      resources.set(key,t)
      total+=t.dimensions[0]*t.dimensions[1]
    }
  }
  if(total>MAX_TEXTURE_PIXELS)return failure('本次材质预览的图像资源超出安全解码预算')
  for(let i=1;i<starts.length;i++)starts[i]+=starts[i-1]
  const cursor=starts.slice(0,-1),renderCopies=new Uint32Array(indices.length)
  for(let i=0;i<sourceVertices.length;i++)renderCopies[cursor[sourceVertices[i]]++]=i
  return {kind:'ready',positions:outPositions,normals:outNormals,uv,groups,materials,starts,renderCopies}
}

// Original vertex moves update every display-only seam/normal copy without
// touching UVs, groups, source geometry or picking data.
export function moveMaterialTextureVertex(positionAttribute,layout,id,x,y,z){
  if(layout?.kind!=='ready'||!positionAttribute||!integer(id,layout.starts.length-1)||
    ![x,y,z].every(f32))return
  for(let i=layout.starts[id];i<layout.starts[id+1];i++)
    positionAttribute.setXYZ(layout.renderCopies[i],x,y,z)
}

/** CORE must keep Solid Material-color mode separate from Material Preview. */
export function wantsMaterialTexturePreview({shading,wireframe,orientationOn,through,sceneView,previewing,hiddenObject}){
  return shading==='MATERIAL'&&!wireframe&&!orientationOn&&!through&&!sceneView&&!previewing&&!hiddenObject
}

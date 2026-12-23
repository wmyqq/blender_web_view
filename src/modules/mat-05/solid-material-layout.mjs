/** MAT-05: layout of a display-only solid RGB surface, never an edit/pick mesh. */
export const MAX_COLOR_FACES=30_000
export const MAX_PALETTE=129 // 128 original material slots plus native empty color
export const MAX_COLOR_CORNERS=360_000 // 3 * Blender Link's 120k original loop budget
export const MAX_COLOR_SOURCE_SLOTS=150_000 // points plus corner-normal split slots
const validId=(k,n)=>Number.isSafeInteger(k)&&k>=0&&k<n
const floatBuffer=a=>a instanceof Float32Array||a instanceof Float64Array
const unsignedBuffer=a=>a instanceof Uint16Array||a instanceof Uint32Array
const finiteRgb=a=>Array.isArray(a)&&a.length===3&&
  Number.isFinite(a[0])&&Number.isFinite(a[1])&&Number.isFinite(a[2])
const failure=(reason)=>({kind:'unavailable',reason})

// Linear RGB in, linear RGB out. Clamp only this viewport representation;
// HTML swatches and native RGBA transport are independent of this preview.
function usableRgb(color){return color.map(n=>Math.fround(Math.min(1,Math.max(0,n))))}

function validateColors(meta,faceCount,fallbackRgb){
  if(typeof meta?.block==='string'&&meta.block)return failure(meta.block)
  if(!meta||meta.block!==null||!validId(faceCount,MAX_COLOR_FACES+1)||
    !Array.isArray(meta.faceColor)||meta.faceColor.length!==faceCount||
    !Array.isArray(meta.palette)||meta.palette.length>MAX_PALETTE||
    !finiteRgb(fallbackRgb))
    return failure('缺少可核验的原始面材质颜色')
  for(const color of meta.palette)if(!finiteRgb(color))return failure('原始面材质色值无效')
  const palette=[usableRgb(fallbackRgb)],colors=new Map([[palette[0].join(','),0]])
  const ids=meta.palette.map(row=>{
    const rgb=usableRgb(row),key=rgb.join(',')
    if(!colors.has(key)){colors.set(key,palette.length);palette.push(rgb)}
    return colors.get(key)
  })
  // UINT16 avoids sparse arrays and covers fallback + 129 supplied swatches.
  const faces=new Uint16Array(faceCount)
  for(let f=0;f<faceCount;f++){
    const i=meta.faceColor[f]
    if(i===-1)continue
    if(!validId(i,ids.length))return failure('原始面材质颜色索引无效')
    faces[f]=ids[i]
  }
  return {palette,faces}
}

export function solidMaterialLayout(positions,normals,indices,visibleTriangles,faceCount,meta,fallbackRgb){
  const count=positions?.length/3
  if(!floatBuffer(positions)||!validId(count,MAX_COLOR_SOURCE_SLOTS+1)||
    !floatBuffer(normals)||normals.length!==positions.length||!unsignedBuffer(indices)||
    indices.length>MAX_COLOR_CORNERS||!Array.isArray(visibleTriangles)||
    indices.length!==3*visibleTriangles.length)
    return failure('可见原始表面不满足材质颜色容量或索引约束')
  if(!visibleTriangles.length)return failure('当前没有可着色的可见面')
  const resolved=validateColors(meta,faceCount,fallbackRgb)
  if(resolved.kind)return resolved
  const {faces,palette}=resolved,triCount=visibleTriangles.length
  const triangleColors=new Uint16Array(triCount)
  let first=-1,uniform=true
  for(let i=0;i<triCount;i++){
    const t=visibleTriangles[i],face=t?.[3]
    if(!Array.isArray(t)||t.length!==4||!validId(face,faceCount))
      return failure('可见三角形没有可靠的原始面索引')
    const rgb=faces[face]
    triangleColors[i]=rgb
    if(first===-1)first=rgb
    else if(first!==rgb)uniform=false
  }
  // Keep even the source geometry validation identical for uniform and
  // multi-material variants; malformed index arrays never pick arbitrary RGB.
  for(let i=0;i<indices.length;i++)if(!validId(indices[i],count))
    return failure('原始表面索引无效')
  if(uniform)return {kind:'uniform',rgb:palette[first]}

  const outIndices=new Uint32Array(indices.length)
  const sources=new Uint32Array(indices.length),outputColors=new Uint16Array(indices.length)
  const width=palette.length
  let size=0
  if(count*width<=1_048_576){
    // Dense (bounded at 4 MiB) removes Map allocations for common low-poly
    // palettes. Store offset+1, since render slot 0 is valid.
    const dest=new Uint32Array(count*width)
    for(let i=0;i<indices.length;i++){
      const source=indices[i],color=triangleColors[Math.floor(i/3)]
      const key=source*width+color,previous=dest[key]
      if(previous)outIndices[i]=previous-1
      else{
        dest[key]=size+1;sources[size]=source;outputColors[size]=color
        outIndices[i]=size++
      }
    }
  }else{
    const firstColor=new Int16Array(count).fill(-1),firstOutput=new Uint32Array(count),split=new Map()
    for(let i=0;i<indices.length;i++){
      const source=indices[i],color=triangleColors[Math.floor(i/3)]
      if(firstColor[source]===-1){
        firstColor[source]=color;firstOutput[source]=size
        sources[size]=source;outputColors[size]=color
        outIndices[i]=size++
      }else if(firstColor[source]===color)outIndices[i]=firstOutput[source]
      else{
        // Each split key is exact across the bounded source & palette ranges.
        const key=source*width+color,previous=split.get(key)
        if(previous!==undefined)outIndices[i]=previous
        else{
          split.set(key,size);sources[size]=source;outputColors[size]=color
          outIndices[i]=size++
        }
      }
    }
  }
  const outPositions=new Float32Array(size*3),outNormals=new Float32Array(size*3)
  const outColors=new Float32Array(size*3)
  const starts=new Uint32Array(count+1)
  for(let i=0;i<size;i++){
    const s=sources[i],a=s*3,b=i*3
    for(let j=0;j<3;j++){
      outPositions[b+j]=positions[a+j]
      outNormals[b+j]=normals[a+j]
    }
    outColors.set(palette[outputColors[i]],b)
    starts[s+1]++
  }
  for(let i=1;i<starts.length;i++)starts[i]+=starts[i-1]
  const place=starts.slice(0,-1),renderCopies=new Uint32Array(size)
  for(let i=0;i<size;i++)renderCopies[place[sources[i]]++]=i
  // Reserve unsigned-short primitive restart index (65535), as Three does.
  const outIndex=size<=65_535?Uint16Array.from(outIndices):outIndices
  return {kind:'vertex',positions:outPositions,normals:outNormals,colors:outColors,
    index:outIndex,starts,renderCopies}
}

function updateSlot(positionAttribute,start,copies,source,x,y,z){
  for(let i=start[source];i<start[source+1];i++)
    positionAttribute.setXYZ(copies[i],x,y,z)
}

/** Update the display surface from the exact XYZ sent to the original cage. */
export function moveSolidColorVertex(positionAttribute,layout,nativeNormalCopies,id,x,y,z){
  if(layout?.kind!=='vertex'||!positionAttribute)return
  const {starts,renderCopies}=layout
  if(!validId(id,starts.length-1))return
  updateSlot(positionAttribute,starts,renderCopies,id,x,y,z)
  const copies=nativeNormalCopies?.get(id)
  if(copies)for(const source of copies)if(validId(source,starts.length-1))
    updateSlot(positionAttribute,starts,renderCopies,source,x,y,z)
}

/** Face orientation, wireframe, x-ray and non-original surfaces own precedence. */
export function wantsSolidMaterialPreview({materialType,wireframe,orientationOn,through,
  sceneView,previewing,useSolved,hiddenObject}){
  return materialType==='MATERIAL'&&!wireframe&&!orientationOn&&!through&&
    !sceneView&&!previewing&&!useSolved&&!hiddenObject
}

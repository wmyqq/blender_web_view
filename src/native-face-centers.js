// Original Blender BMesh face-center overlay, separate from face-area
// tessellation labels. Hidden and unverified source identities are omitted.
const f=Math.fround
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
export function nativeFaceCenterPositions(mesh,source=mesh){
  const info=source?.elementIndexOverlay
  if(!mesh?.editable||mesh.objectHidden||!info||info.block||
    !Array.isArray(mesh.faces)||!Array.isArray(mesh.vertices)||
    !Array.isArray(source.faces)||!Array.isArray(source.vertices)||
    !Array.isArray(info.faces)||!Array.isArray(info.vertices)||
    source.faces.length!==mesh.faces.length||info.faces.length!==mesh.faces.length||
    source.vertices.length!==mesh.vertices.length||info.vertices.length!==mesh.vertices.length)return null
  const hiddenF=new Set(mesh.hidden?.f||[]),hiddenV=new Set(mesh.hidden?.v||[]),out=[]
  // In a certified original-position preview, use the current underlying
  // Float32 vertex positions with the native median summation rule. Never
  // reuse original centers when any source vertex has changed.
  for(let i=0;i<mesh.faces.length;i++){
    const ids=mesh.faces[i],record=info.faces[i]
    if(!Array.isArray(ids)||ids.length<3||!same(ids,source.faces[i]))return null
    if(hiddenF.has(i)||ids.some(v=>hiddenV.has(v))){out.push(null);continue}
    if(!Array.isArray(record)||!same(ids,record[0])||!point(record[1])||
      !ids.every(v=>Number.isInteger(v)&&v>=0&&v<mesh.vertices.length&&point(info.vertices[v]))){out.push(null);continue}
    if(mesh===source){out.push(record[1].slice());continue}
    const coords=[]
    for(const v of ids){
      const raw=info.vertices[v],drawn=mesh.vertices[v]
      if(!point(drawn)||!point(source.vertices[v]))break
      const expected=same(drawn,source.vertices[v])?raw:drawn
      if(!point(expected)||!expected.every(n=>f(n)===n)||!same(expected,drawn.map(f)))break
      coords.push(expected)
    }
    if(coords.length!==ids.length){out.push(null);continue}
    const center=[0,1,2].map(k=>f(coords.reduce((sum,v)=>f(sum+v[k]),0)*f(1/coords.length)))
    out.push(point(center)?center:null)
  }
  return out
}
export function nativeFaceCenterVisible({edit,mode,xray,wireframe,setting,hasCenters}){
  // Web Wireframe and X-ray selection are distinct; preserve its existing
  // non-Xray behavior. The new preference applies to Solid only.
  return !!(edit&&mode==='f'&&hasCenters&&(xray||setting&&!wireframe))
}
export function bindNativeFaceDotShader(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z -= isPerspectiveMatrix(projectionMatrix) ? 0.00035 : 0.000001;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n vec2 p = gl_PointCoord - vec2(0.5);\n if (dot(p,p) > 0.25) discard;')
  }
  material.customProgramCacheKey=()=> 'native-face-dot-v1'
  material.needsUpdate=true
}

// Blender 4.3.2 packs the original POINT crease value into the high nibble
// of EditLoopData. Keep source IDs, reject unknown channels as a whole.
export function nativeVertexCreaseStrengths(values,vertexCount){
  if(!Number.isSafeInteger(vertexCount)||vertexCount<0||!Array.isArray(values))return null
  const out=new Float32Array(vertexCount),seen=new Set()
  for(const item of values){
    if(!Array.isArray(item)||item.length!==2||!Number.isInteger(item[0])||
      item[0]<0||item[0]>=vertexCount||seen.has(item[0])||
      !Number.isFinite(item[1])||item[1]<0||item[1]>1)return null
    seen.add(item[0]);out[item[0]]=Math.ceil(Math.fround(item[1]*15))/15
  }
  return out
}
// The native selected/active inner color is supplied by the existing
// selection geometry. We add only the crease-specific size and point rim.
// Uncreased points retain the Web renderer's existing point behavior.
export function bindNativeVertexCrease(T,geometry,material,strengths,ids,unselected,creaseColor){
  if(!(strengths instanceof Float32Array)||!Array.isArray(ids)||
    ids.length!==geometry.attributes.position.count||ids.some(id=>!Number.isInteger(id)||id<0||id>=strengths.length))return false
  const values=Float32Array.from(ids,id=>strengths[id])
  if(!values.some(v=>v>0))return false
  geometry.setAttribute('nativeVertexCrease',new T.BufferAttribute(values,1))
  material.onBeforeCompile=shader=>{
    shader.uniforms.nativeCreaseColor={value:creaseColor}
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute float nativeVertexCrease;\nvarying float vNativeVertexCrease;')
      .replace('gl_PointSize = size;',
        'vNativeVertexCrease = nativeVertexCrease;\ngl_PointSize = size * (nativeVertexCrease > 0.0 ? 1.5 : 1.0);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying float vNativeVertexCrease;\nuniform vec3 nativeCreaseColor;')
      .replace('#include <color_fragment>',`#include <color_fragment>
      if (vNativeVertexCrease > 0.0) {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d2 = dot(p, p);
        if (d2 > 0.25) discard;
        ${unselected?'diffuseColor.rgb = mix(diffuseColor.rgb, nativeCreaseColor, vNativeVertexCrease);':''}
        if (d2 > 0.125) diffuseColor.rgb = mix(diffuseColor.rgb, nativeCreaseColor, vNativeVertexCrease);
      }`)
  }
  material.customProgramCacheKey=()=>unselected?'native-vertex-crease-unselected-v1':'native-vertex-crease-selected-v1'
  material.needsUpdate=true
  return true
}

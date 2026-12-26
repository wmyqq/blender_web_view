import {LineSegments2} from 'three/addons/lines/LineSegments2.js'
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'

// Native Blender 4.3.2 default 1px edit wire: half-width 0.5px, an
// additional 1px outer mark on each side, and 0.5px AA expansion. The
// native edge fragment's disk approximation uses 1.05 / sqrt(pi).
// The existing Three line projection replaces only the native geometry
// expansion: the center/outer composition uses the corresponding linear
// theme colors and opacity. Selection/picking remains the original mesh.
const composeMarker= `
  if (abs(vUv.y) > 1.0) discard;
  float distancePx = abs(vUv.x) * linewidth * 0.5;
  float aaRadius = 1.05 / sqrt(3.141592653589793);
  float innerMix = smoothstep(0.5-aaRadius,0.5+aaRadius,distancePx);
  float outerMix = smoothstep(0.5-aaRadius,0.5+aaRadius,distancePx-1.0);
  vec4 marked = mix(nativeMarkerOuter,vec4(diffuseColor.rgb,1.0),1.0-innerMix*nativeMarkerOuter.a);
  marked.a *= 1.0-outerMix;
  gl_FragColor = marked;
`

const edgeKey=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`

// BMesh face-only selection flush selects actual perimeter edges. Its edit
// overlay additionally marks every edge of the active face as EDGE_ACTIVE
// (including a shared edge). A face ID is never an edge ID; polygon
// boundaries, not tessellation diagonals, provide these read-only flags.
export function faceEdgeMarkerFlags(faces,selected,active,hiddenFaces){
  const chosen=new Set(),activeEdges=new Set()
  for(const id of selected){
    const face=faces[id]
    if(hiddenFaces.has(id)||!Array.isArray(face)||face.length<3)continue
    for(let i=0;i<face.length;i++){
      const key=edgeKey(face[i],face[(i+1)%face.length])
      chosen.add(key)
      if(id===active)activeEdges.add(key)
    }
  }
  return {chosen,activeEdges}
}

export function createNativeEdgeMarkerOverlay(T,plan,position){
  const items=plan.groups.map(group=>{
    const geometry=new LineSegmentsGeometry()
    geometry.setPositions(group.edges.flatMap(edge=>edge.flatMap(id=>position(id).toArray())))
    geometry.setColors(new Float32Array(group.edges.length*6))
    const material=new LineMaterial({color:0xffffff,linewidth:4,vertexColors:true,transparent:true,depthWrite:false})
    const rgb=new T.Color(group.color)
    material.uniforms.nativeMarkerOuter={value:new T.Vector4(rgb.r,rgb.g,rgb.b,group.strength)}
    material.fragmentShader=material.fragmentShader.replace('uniform float linewidth;',
      'uniform float linewidth;\nuniform vec4 nativeMarkerOuter;')
      .replace('gl_FragColor = vec4( diffuseColor.rgb, alpha );',composeMarker)
    material.needsUpdate=true
    const line=new LineSegments2(geometry,material)
    line.frustumCulled=false
    line.renderOrder=2
    line.raycast=()=>{} // Never a picker: edge IDs belong to original geometry.
    return {line,group}
  })
  return {
    lines:items.map(item=>item.line),
    markedIds:plan.markedIds,
    update({domain,selected,active,baseColor,selectedColor,activeColor,vertexSelectedColor,faceFlags,visible,depthTest}){
      const chosen=new Set(selected)
      for(const {line,group} of items){
        line.visible=visible
        // Native face pass is before the edge pass; keep face dots above it.
        line.renderOrder=domain==='f'?3.5:2
        line.material.depthTest=depthTest
        const start=line.geometry.attributes.instanceColorStart,end=line.geometry.attributes.instanceColorEnd
        group.ids.forEach((id,i)=>{
          const color=id===active&&chosen.has(id)?activeColor:chosen.has(id)?selectedColor:baseColor
          // Native vertex mode uses the selected endpoint's edge color
          // (including an active vertex); only the point itself is white.
          const [a,b]=group.edges[i]
          // Face-only active perimeter wins over selected perimeter, per
          // native edit mesh extraction. Non-active selected edges use
          // the ordinary selected-edge theme (not edge-mode yellow).
          let inner=color
          if(domain==='f'){
            const key=edgeKey(a,b)
            inner=faceFlags?.activeEdges.has(key)?activeColor:
              faceFlags?.chosen.has(key)?vertexSelectedColor:baseColor
          }
          const left=domain==='v'?(chosen.has(a)?vertexSelectedColor:baseColor):inner
          const right=domain==='v'?(chosen.has(b)?vertexSelectedColor:baseColor):inner
          start.setXYZ(i,left.r,left.g,left.b);end.setXYZ(i,right.r,right.g,right.b)
        })
        start.data.needsUpdate=true
      }
    },
    move(dirty,position){
      for(const {line,group} of items){
        const start=line.geometry.attributes.instanceStart,end=line.geometry.attributes.instanceEnd
        let changed=false
        group.edges.forEach(([a,b],i)=>{
          if(dirty.has(a)){const p=position(a);start.setXYZ(i,p.x,p.y,p.z);changed=true}
          if(dirty.has(b)){const p=position(b);end.setXYZ(i,p.x,p.y,p.z);changed=true}
        })
        if(changed)start.data.needsUpdate=true
      }
    }
  }
}

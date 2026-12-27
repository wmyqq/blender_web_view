// Blender 5.3.1 VIEW3D_MT_edit_mesh_edges order and separators, without
// unsupported asset catalog injection. Only existing Web routes are enabled.
export const edgeRows=Object.freeze([
 ['EXTRUDE','挤出边','Extrude Edges',true],
 ['BEVEL','边倒角','Bevel Edges',true],
 ['BRIDGE','桥接边循环','Bridge Edge Loops',true],
 ['SCREW','螺旋','Screw',true],
 ['SUBDIVIDE','细分','Subdivide',true,true],
 ['SUBDIVIDE_RING','细分边环','Subdivide Edge-Ring',false],
 ['UNSUBDIVIDE','反细分','Un-Subdivide',true],
 ['ROTATE_CW','顺时针旋转边','Rotate Edge CW',true,true],
 ['ROTATE_CCW','逆时针旋转边','Rotate Edge CCW',true],
 ['EDGE_SLIDE','边滑移','Edge Slide',false,true],
 ['EDGE_COLLAPSE','塌陷边','Collapse Edge',true,true],
 ['EDGE_SPLIT','拆边','Edge Split',true],
 ['LOOP_CUT','环切并滑移','Loop Cut and Slide',true],
 ['OFFSET_LOOPS','偏移边循环','Offset Edge Loops',true],
 ['FILL_HOLES','填充孔洞','Fill Holes',true],
 ['BEVEL_WEIGHT','边倒角权重','Edge Bevel Weight',true,true],
 ['CREASE','边折痕','Edge Crease',true],
 ['MARK_SEAM','标记接缝','Mark Seam',true,true],
 ['CLEAR_SEAM','清除接缝','Clear Seam',true],
 ['MARK_SHARP','标记锐边','Mark Sharp',true,true],
 ['CLEAR_SHARP','清除锐边','Clear Sharp',true],
 ['MARK_SHARP_VERTS','按顶点标记锐边','Mark Sharp from Vertices',false],
 ['CLEAR_SHARP_VERTS','按顶点清除锐边','Clear Sharp from Vertices',false],
 ['SHARPNESS_ANGLE','按角度设置锐边','Set Sharpness by Angle',true],
 ['MARK_FREESTYLE','标记 Freestyle 边','Mark Freestyle Edge',true,true],
 ['CLEAR_FREESTYLE','清除 Freestyle 边','Clear Freestyle Edge',true]
].map(([kind,label,english,route,separator=false])=>Object.freeze({kind,label,english,route,separator})))
// MESH86 strict preflight: all visible edges of a closed quad manifold.
export function unsubdividePreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||!Array.isArray(ids)||
    ids.length!==mesh.edges.length||new Set(ids).size!==ids.length||ids.some((id,i)=>id!==i))return false
 if(mesh.uvInfo?.maps?.length)return false
 const hv=new Set(mesh.hidden?.v??[]),he=new Set(mesh.hidden?.e??[]),hf=new Set(mesh.hidden?.f??[])
 if(he.size||hf.size||mesh.faces.some(f=>!Array.isArray(f)||f.length!==4||f.some(v=>hv.has(v))))return false
 const counts=mesh.edgeFaceCounts
 return ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<mesh.edges.length)&&
   (!counts||counts.length===mesh.edges.length&&counts.every(n=>n===2))&&
   mesh.edges.every((e,i)=>Array.isArray(e)&&e.length===2&&e.every(v=>Number.isSafeInteger(v)&&!hv.has(v)))
}

// MESH87/88 strict UI preflights mirror native leaf admission.
export function sharpnessAnglePreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length!==mesh.edges.length||ids.some((id,i)=>id!==i))return false
 const hE=new Set(mesh.hidden?.e??[]),hF=new Set(mesh.hidden?.f??[])
 return !hE.size&&!hF.size&&ids.length>0
}
export function offsetEdgeLoopsPreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length<1||ids.length>64||new Set(ids).size!==ids.length)return false
 const hV=new Set(mesh.hidden?.v??[]),hE=new Set(mesh.hidden?.e??[]),hF=new Set(mesh.hidden?.f??[])
 if(hF.size||ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=mesh.edges.length||hE.has(i)))return false
 if(mesh.uvInfo?.maps?.length||mesh.shapeKeysEnabled===true)return false
 if(Array.isArray(mesh.modifierInfo)&&mesh.modifierInfo.some(m=>m.showViewport!==false))return false
 return mesh.faces.every(f=>Array.isArray(f)&&f.length===4&&!f.some(v=>hV.has(v)))&&
   ids.every(i=>Array.isArray(mesh.edges[i])&&mesh.edges[i].length===2&&mesh.edges[i].every(v=>!hV.has(v)))
}

export function fillHolesPreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||!Array.isArray(mesh.edgeFaceCounts)||!Array.isArray(ids)||ids.length<3||ids.length>2000||new Set(ids).size!==ids.length)return false
 const hv=new Set(mesh.hidden?.v??[]),he=new Set(mesh.hidden?.e??[]),hf=new Set(mesh.hidden?.f??[])
 if(he.size||hf.size||ids.some(i=>!Number.isSafeInteger(i)||i<0||i>=mesh.edges.length||he.has(i)))return false
 const boundary=mesh.edgeFaceCounts.map((n,i)=>n===1?i:null).filter(i=>i!==null)
 if(boundary.length!==ids.length||!boundary.every(i=>ids.includes(i)))return false
 return ids.every(i=>Array.isArray(mesh.edges[i])&&mesh.edges[i].length===2&&mesh.edges[i].every(v=>!hv.has(v)))
}


export function freestyleEdgePreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length<1||new Set(ids).size!==ids.length)return false
 const hv=new Set(mesh.hidden?.v??[]),he=new Set(mesh.hidden?.e??[]),hf=new Set(mesh.hidden?.f??[])
 if(he.size||hf.size||mesh.shapeKeysEnabled===true)return false
 if(Array.isArray(mesh.modifierInfo)&&mesh.modifierInfo.some(m=>m.showViewport!==false))return false
 return ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<mesh.edges.length&&!he.has(i)&&Array.isArray(mesh.edges[i])&&mesh.edges[i].length===2&&mesh.edges[i].every(v=>!hv.has(v)))
}
export function edgeCollapsePreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.edges)||!Array.isArray(ids)||ids.length!==1||new Set(ids).size!==1)return false
 const hv=new Set(mesh.hidden?.v??[]),he=new Set(mesh.hidden?.e??[]),hf=new Set(mesh.hidden?.f??[])
 if(he.size||hf.size||mesh.shapeKeysEnabled===true)return false
 if(Array.isArray(mesh.modifierInfo)&&mesh.modifierInfo.some(m=>m.showViewport!==false))return false
 const i=ids[0];return Number.isSafeInteger(i)&&i>=0&&i<mesh.edges.length&&!he.has(i)&&Array.isArray(mesh.edges[i])&&mesh.edges[i].length===2&&mesh.edges[i].every(v=>!hv.has(v))
}
export function edgeMenuAllowed(scope,{extrude=false,bevel=false,bridge=false,rotate=false,loop=false,attribute=false,flags=false,subdivide=false,subdivideNative=false,unsubdivide=false,sharpnessAngle=false,offsetLoops=false,fillHoles=false,freestyleEdge=false,edgeCollapse=false,screw=false,edgeSplit=false}={}){
 const m=scope?.mesh,ids=scope?.ids
 const nativeSubdivide=subdivideNative||subdivide&&m?.subdivideWireBlock===null&&Array.isArray(m.faces)&&m.faces.length===0&&
  Array.isArray(ids)&&ids.length>=1&&ids.length<=16&&new Set(ids).size===ids.length&&Array.isArray(m.subdivideWireCandidates)&&ids.every(i=>m.subdivideWireCandidates.includes(i))
 const enabled={EXTRUDE:extrude,BEVEL:bevel,BRIDGE:bridge,SCREW:screw,EDGE_SPLIT:edgeSplit,SUBDIVIDE:nativeSubdivide,ROTATE_CW:rotate,ROTATE_CCW:rotate,LOOP_CUT:loop,
 BEVEL_WEIGHT:attribute,CREASE:attribute,UNSUBDIVIDE:unsubdivide&&unsubdividePreflight(m,ids),OFFSET_LOOPS:offsetLoops&&offsetEdgeLoopsPreflight(m,ids),FILL_HOLES:fillHoles&&fillHolesPreflight(m,ids),SHARPNESS_ANGLE:sharpnessAngle&&sharpnessAnglePreflight(m,ids),MARK_FREESTYLE:freestyleEdge&&freestyleEdgePreflight(m,ids),CLEAR_FREESTYLE:freestyleEdge&&freestyleEdgePreflight(m,ids),EDGE_COLLAPSE:edgeCollapse&&edgeCollapsePreflight(m,ids),MARK_SEAM:flags,CLEAR_SEAM:flags,MARK_SHARP:flags,CLEAR_SHARP:flags}
 return scope?.mode==='e'?edgeRows.filter(row=>row.route&&enabled[row.kind]).map(row=>row.kind):[]
}
export function canOpenEdgeMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
 event.code==='KeyE'&&event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey&&
 !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229
}
export function stepEdgeRow(active,allowed,step){
 if(!allowed.length)return null
 const i=allowed.indexOf(active)
 return allowed[i<0?(step<0?allowed.length-1:0):(i+step+allowed.length)%allowed.length]
}

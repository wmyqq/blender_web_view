// Blender 5.3.1 VIEW3D_MT_edit_mesh_faces native order/separators.
// The freeform Node asset catalog is not injected. Face Data is an
// unsupported submenu. No edge-mode Fill/Bridge or Y split aliases.
export const faceRows=Object.freeze([
 ['EXTRUDE','挤出面','Extrude Faces',true],
 ['EXTRUDE_NORMALS','沿法线挤出面','Extrude Faces Along Normals',true],
 ['EXTRUDE_INDIVIDUAL','挤出各个面','Extrude Individual Faces',true],
 ['INSET','内插面','Inset Faces',true,true],
 ['POKE','面中心细分','Poke Faces',true],
 ['TRIANGULATE','三角化面','Triangulate Faces',true],
 ['TRIS_TO_QUADS','三角对转四边面','Tris to Quads',true],
 ['SOLIDIFY','面实体化','Solidify Faces',true],
 ['WIREFRAME','线框化','Wireframe',true],
 ['FILL','填充','Fill',false,true],
 ['FILL_GRID','网格填充','Grid Fill',false],
 ['BEAUTIFY_FILL','优化填充','Beautify Faces',true],
 ['INTERSECT','相交（刀切）','Intersect (Knife)',true,true],
 ['INTERSECT_BOOLEAN','相交（布尔）','Intersect (Boolean)',true],
 ['FACE_SPLIT_BY_EDGES','按边拆分面','Split Faces by Edges',false,true],
 ['SHADE_SMOOTH','平滑着色','Shade Smooth',true,true],
 ['SHADE_FLAT','平直着色','Shade Flat',true],
 ['MARK_FREESTYLE_FACE','标记 Freestyle 面','Mark Freestyle Face',true,true],
 ['CLEAR_FREESTYLE_FACE','清除 Freestyle 面','Clear Freestyle Face',true],
 ['AVERAGE_NORMALS','平均法线','Average Normals',true],
 ['FACE_DATA','面数据 ▸','Face Data',false,true]
].map(([kind,label,english,route,separator=false])=>Object.freeze({kind,label,english,route,separator})))
// MESH84 strict subset: exactly two visible selected triangles sharing one edge,
 // with no UV layers exposed in the current mesh snapshot.
export function beautifyFacesPreflight(mesh,ids){
 if(!mesh||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||
    !Array.isArray(mesh.faces)||!Array.isArray(mesh.edges))return false
 if(mesh.uvInfo?.maps?.length)return false
 const hiddenF=new Set(mesh.hidden?.f??[]),hiddenV=new Set(mesh.hidden?.v??[]),hiddenE=new Set(mesh.hidden?.e??[])
 const faces=ids.map(i=>mesh.faces[i])
 if(faces.some((f,i)=>!Array.isArray(f)||f.length!==3||hiddenF.has(ids[i])||f.some(v=>hiddenV.has(v))))return false
 const edgeMap=new Map(mesh.edges.map(([a,b],i)=>[[Math.min(a,b),Math.max(a,b)].join(':'),i]))
 const a=new Set(faces[0]),b=new Set(faces[1])
 const shared=[...a].filter(v=>b.has(v))
 if(shared.length!==2)return false
 const edge=edgeMap.get([...shared].sort((x,y)=>x-y).join(':'))
 if(edge===undefined||hiddenE.has(edge))return false
 const all=[...new Set([...faces[0],...faces[1]])]
 return all.length===4&&faces[0].every(v=>Number.isSafeInteger(v))&&faces[1].every(v=>Number.isSafeInteger(v))
}

export function intersectFacesPreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length!==2||ids[0]!==0||ids[1]!==1)return false
 if(mesh.uvInfo?.maps?.length)return false
 const hidden=new Set(mesh.hidden?.f??[]),faces=ids.map(i=>mesh.faces[i])
 return faces.every((f,i)=>Array.isArray(f)&&f.length===3&&!hidden.has(ids[i])&&f.every(Number.isSafeInteger))
}

export function convexHullPreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.vertices)||!Array.isArray(ids)||ids.length<4||new Set(ids).size!==ids.length)return false
 const hidden=new Set(mesh.hidden?.v??[]),mods=mesh.modifierInfo
 if(ids.length!==mesh.vertices.length||ids.some((id,i)=>id!==i||hidden.has(id)))return false
 if(Array.isArray(mods)&&mods.some(m=>m.showViewport!==false))return false
 return mesh.customNormals!==true&&mesh.shapeKeysEnabled!==true
}

export function freestyleFacePreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length<1||new Set(ids).size!==ids.length)return false
 const hf=new Set(mesh.hidden?.f??[]),hv=new Set(mesh.hidden?.v??[])
 if(hf.size||mesh.shapeKeysEnabled===true)return false
 if(Array.isArray(mesh.modifierInfo)&&mesh.modifierInfo.some(m=>m.showViewport!==false))return false
 return ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<mesh.faces.length&&!hf.has(i)&&Array.isArray(mesh.faces[i])&&mesh.faces[i].every(v=>!hv.has(v)))
}

export function averageNormalsPreflight(mesh,ids){
 if(!mesh||!Array.isArray(mesh.faces)||!Array.isArray(ids)||ids.length<1||new Set(ids).size!==ids.length)return false
 const hf=new Set(mesh.hidden?.f??[]),hv=new Set(mesh.hidden?.v??[])
 if(hf.size||mesh.customNormals===true||mesh.shapeKeysEnabled===true)return false
 if(Array.isArray(mesh.modifierInfo)&&mesh.modifierInfo.some(m=>m.showViewport!==false))return false
 return ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<mesh.faces.length&&!hf.has(i)&&Array.isArray(mesh.faces[i])&&mesh.faces[i].every(v=>!hv.has(v)))
}

export function faceMenuAllowed(scope,{extrude=false,extrudeNormals=false,individualExtrude=false,inset=false,poke=false,
 triangulate=false,triPair=false,solidify=false,shade=false,beautify=false,intersect=false,convexHull=false,freestyleFace=false,averageNormals=false,wireframe=false,intersectBoolean=false,gridFill=false}={}){
 const enabled={EXTRUDE:extrude,EXTRUDE_NORMALS:extrudeNormals,EXTRUDE_INDIVIDUAL:individualExtrude,INSET:inset,
   POKE:poke,CONVEX_HULL:convexHull,INTERSECT:intersect&&intersectFacesPreflight(scope?.mesh,scope?.ids),WIREFRAME:wireframe,INTERSECT_BOOLEAN:intersectBoolean,BEAUTIFY_FILL:beautify,FILL_GRID:gridFill,TRIANGULATE:triangulate,TRIS_TO_QUADS:triPair,SOLIDIFY:solidify,SHADE_SMOOTH:shade,SHADE_FLAT:shade,MARK_FREESTYLE_FACE:freestyleFace&&freestyleFacePreflight(scope?.mesh,scope?.ids),CLEAR_FREESTYLE_FACE:freestyleFace&&freestyleFacePreflight(scope?.mesh,scope?.ids),AVERAGE_NORMALS:averageNormals&&averageNormalsPreflight(scope?.mesh,scope?.ids)}
 return scope?.mode==='f'?faceRows.filter(row=>row.route&&enabled[row.kind]).map(row=>row.kind):[]
}
export function canOpenFaceMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
 event.code==='KeyF'&&event.ctrlKey&&!event.shiftKey&&!event.altKey&&!event.metaKey&&
 !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229
}
export function stepFaceRow(active,allowed,step){
 if(!allowed.length)return null
 const i=allowed.indexOf(active)
 return allowed[i<0?(step<0?allowed.length-1:0):(i+step+allowed.length)%allowed.length]
}

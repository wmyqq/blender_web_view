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
 ['WIREFRAME','线框化','Wireframe',false],
 ['FILL','填充','Fill',false,true],
 ['FILL_GRID','网格填充','Grid Fill',false],
 ['BEAUTIFY_FILL','优化填充','Beautify Faces',false],
 ['INTERSECT','相交（刀切）','Intersect (Knife)',false,true],
 ['INTERSECT_BOOLEAN','相交（布尔）','Intersect (Boolean)',false],
 ['FACE_SPLIT_BY_EDGES','按边拆分面','Split Faces by Edges',false,true],
 ['SHADE_SMOOTH','平滑着色','Shade Smooth',true,true],
 ['SHADE_FLAT','平直着色','Shade Flat',true],
 ['FACE_DATA','面数据 ▸','Face Data',false,true]
].map(([kind,label,english,route,separator=false])=>Object.freeze({kind,label,english,route,separator})))
export function faceMenuAllowed(scope,{extrude=false,extrudeNormals=false,individualExtrude=false,inset=false,poke=false,
 triangulate=false,triPair=false,solidify=false,shade=false,beautify=false}={}){
 const enabled={EXTRUDE:extrude,EXTRUDE_NORMALS:extrudeNormals,EXTRUDE_INDIVIDUAL:individualExtrude,INSET:inset,
   POKE:poke,TRIANGULATE:triangulate,TRIS_TO_QUADS:triPair,SOLIDIFY:solidify,BEAUTIFY_FILL:beautify===true,SHADE_SMOOTH:shade,SHADE_FLAT:shade}
 return scope?.mode==='f'?faceRows.filter(row=>(row.route||row.kind==='BEAUTIFY_FILL'&&beautify===true)&&enabled[row.kind]).map(row=>row.kind):[]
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

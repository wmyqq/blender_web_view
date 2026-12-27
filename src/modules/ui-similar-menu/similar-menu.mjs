// Blender 5.3.1 contextual select_similar enum order, then Face Regions.
// Freestyle is conditional in native builds; the Web does not support it.
// Routes reuse their existing panels; edge length, direction, adjacent face count, face area, sides, perimeter, normal and material query Blender natively.
export const similarRows=Object.freeze([
 ['VERT_NORMAL','法线','Normal','v',true],
 ['VERT_FACES','相邻面数量','Amount of Adjacent Faces','v',true],
 ['VERT_GROUPS','顶点组','Vertex Groups','v',true],
 ['VERT_EDGES','相连边数量','Amount of Connecting Edges','v',true],
 ['VERT_CREASE','顶点折痕','Vertex Crease','v',true],
 ['EDGE_LENGTH','边长','Length','e',true],
 ['EDGE_DIR','方向','Direction','e',true],
 ['EDGE_FACES','相邻面数量','Amount of Faces Around an Edge','e',true],
 ['EDGE_FACE_ANGLE','相邻面夹角','Face Angles','e',true],
 ['EDGE_CREASE','折痕','Crease','e',true],
 ['EDGE_BEVEL','倒角权重','Bevel','e',true],
 ['EDGE_SEAM','接缝','Seam','e',true],
 ['EDGE_SHARP','锐边','Sharpness','e',true],
 ['EDGE_FREESTYLE','Freestyle 边标记','Freestyle Edge Marks','e',true],
 ['FACE_MATERIAL','材质','Material','f',true],
 ['FACE_AREA','面积','Area','f',true],
 ['FACE_SIDES','多边形边数','Polygon Sides','f',true],
 ['FACE_PERIMETER','周长','Perimeter','f',true],
 ['FACE_NORMAL','法线','Normal','f',true],
 ['FACE_COPLANAR','共面','Coplanar','f',true],
 ['FACE_SMOOTH','平直/平滑','Flat/Smooth','f',true],
 ['FACE_FREESTYLE','Freestyle 面标记','Freestyle Face Marks','f',true],
 ['FACE_REGIONS','面区域','Face Regions',null,true]
].map(([kind,label,english,domain,route])=>Object.freeze({kind,label,english,domain,route})))
export const similarRowsFor=mode=>['v','e','f'].includes(mode)?similarRows.filter(r=>r.domain===mode||r.domain===null):[]
export function similarAllowed(scope,{vertexNormal=false,vertexFaces=false,vertexEdges=false,vertexCrease=false,vertexGroups=false,edgeMetric=false,edgeLength=edgeMetric,edgeFaceCount=false,edgeFaceAngle=false,edgeCrease=false,edgeBevel=false,edgeSeam=false,edgeSharp=false,edgeFreestyle=false,faceMetric=false,faceArea=faceMetric,faceSides=faceMetric,facePerimeter=faceMetric,faceMaterial=false,faceSmooth=false,faceCoplanar=false,faceFreestyle=false,faceRegions=false}={}){
 const enabled={VERT_NORMAL:vertexNormal,VERT_FACES:vertexFaces,VERT_EDGES:vertexEdges,VERT_CREASE:vertexCrease,VERT_GROUPS:vertexGroups,EDGE_LENGTH:edgeLength,EDGE_DIR:edgeMetric,EDGE_FACES:edgeFaceCount,EDGE_FACE_ANGLE:edgeFaceAngle,EDGE_CREASE:edgeCrease,EDGE_BEVEL:edgeBevel,EDGE_SEAM:edgeSeam,EDGE_SHARP:edgeSharp,EDGE_FREESTYLE:edgeFreestyle,
    FACE_MATERIAL:faceMaterial,FACE_AREA:faceArea,FACE_SIDES:faceSides,FACE_PERIMETER:facePerimeter,FACE_NORMAL:faceMetric,FACE_SMOOTH:faceSmooth,FACE_COPLANAR:faceCoplanar,FACE_FREESTYLE:faceFreestyle,FACE_REGIONS:scope?.mode==='f'&&faceRegions}
 return scope?similarRowsFor(scope.mode).filter(r=>r.route&&enabled[r.kind]).map(r=>r.kind):[]
}
export function canOpenSimilarMenu(event,canvas){
 return !!event&&!!canvas&&event.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&
    event.code==='KeyG'&&event.shiftKey&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&
    !event.defaultPrevented&&!event.repeat&&!event.isComposing&&event.keyCode!==229
}
export function stepSimilarRow(active,allowed,step){
 if(!allowed.length)return null
 const i=allowed.indexOf(active)
 return allowed[i<0?(step<0?allowed.length-1:0):(i+step+allowed.length)%allowed.length]
}

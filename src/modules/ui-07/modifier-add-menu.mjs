/** Blender 4.3.2 MESH menu order. No non-implemented execution targets. */
const categories=[
 ['nodes','几何节点','Geometry Nodes',[['NODES','几何节点','Geometry Nodes']]],
 ['edit','编辑','Edit',[['DATA_TRANSFER','数据传递','Data Transfer'],['MESH_CACHE','网格缓存','Mesh Cache'],['MESH_SEQUENCE_CACHE','网格序列缓存','Mesh Sequence Cache'],['UV_PROJECT','UV 投射','UV Project'],['UV_WARP','UV 变换','UV Warp'],['VERTEX_WEIGHT_EDIT','顶点权重编辑','Vertex Weight Edit'],['VERTEX_WEIGHT_MIX','顶点权重混合','Vertex Weight Mix'],['VERTEX_WEIGHT_PROXIMITY','顶点权重邻近','Vertex Weight Proximity']]],
 ['generate','生成','Generate',[
 ['ARRAY','阵列','Array','▦','array_modifier',2],['BEVEL','倒角','Bevel','◩','bevel_modifier',2],
 ['BOOLEAN','布尔','Boolean','◫'],['BUILD','构建','Build'],['DECIMATE','简化（平面）','Decimate','◭','planar_decimate_modifier',1],
 ['EDGE_SPLIT','拆边','Edge Split','⫯','edge_split_modifier',1],['MASK','遮罩','Mask'],['MIRROR','镜像（X轴）','Mirror','◧','mirror',1],
 ['MULTIRES','多级精度','Multiresolution'],['REMESH','重构网格','Remesh'],['SCREW','螺旋','Screw','⟲','screw_modifier',1],
 ['SKIN','蒙皮','Skin'],['SOLIDIFY','实体化','Solidify','▱','solidify',3],
 ['SUBSURF','细分曲面','Subdivision Surface','▤','subdivision_modifier',2],['TRIANGULATE','三角化','Triangulate','△','triangulate_modifier',1],
 ['VOLUME_TO_MESH','体积转网格','Volume to Mesh'],['WELD','焊接','Weld','⨝','weld_modifier',1],['WIREFRAME','线框','Wireframe']]],
 ['deform','形变','Deform',[['ARMATURE','骨架','Armature'],['CAST','铸型','Cast'],['CURVE','曲线','Curve'],['DISPLACE','置换','Displace'],['HOOK','钩挂','Hook'],['LAPLACIANDEFORM','拉普拉斯形变','Laplacian Deform'],['LATTICE','晶格','Lattice'],['MESH_DEFORM','网格形变','Mesh Deform'],['SHRINKWRAP','缩裹','Shrinkwrap'],['SIMPLE_DEFORM','简易形变','Simple Deform'],['SMOOTH','平滑','Smooth'],['CORRECTIVE_SMOOTH','校正平滑','Corrective Smooth'],['LAPLACIANSMOOTH','拉普拉斯平滑','Laplacian Smooth'],['SURFACE_DEFORM','表面形变','Surface Deform'],['WARP','弯绕','Warp'],['WAVE','波浪','Wave']]],
 ['normals','法线','Normals',[['NORMAL_EDIT','法线编辑','Normal Edit'],['WEIGHTED_NORMAL','加权法线','Weighted Normal']]],
 ['physics','物理','Physics',[['CLOTH','布料','Cloth'],['COLLISION','碰撞','Collision'],['DYNAMIC_PAINT','动态绘画','Dynamic Paint'],['EXPLODE','爆炸','Explode'],['FLUID','流体','Fluid'],['OCEAN','海洋','Ocean'],['PARTICLE_INSTANCE','粒子实例','Particle Instance'],['PARTICLE_SYSTEM','粒子系统','Particle System'],['SOFT_BODY','软体','Soft Body']]]
]
export const MODIFIER_GROUPS=Object.freeze(categories.map(([id,label,en,items])=>Object.freeze({id,label,en,items:Object.freeze(items.map(([kind,label,en,icon='·',op=null,limit=null])=>Object.freeze({kind,label,en,icon,op,limit,group:id})))})))
const items=MODIFIER_GROUPS.flatMap(g=>g.items)
export function snapshotKey(s){
 if(!s||typeof s.object!=='string'||!s.object||!Number.isSafeInteger(s.revision)||s.revision<0||
   !Number.isSafeInteger(s.epoch)||s.epoch<0||!Array.isArray(s.stack)||!s.stack.every(m=>typeof m.kind==='string'&&typeof m.name==='string'&&typeof m.showViewport==='boolean'))return null
 return JSON.stringify([s.object,s.epoch,s.revision,s.stack.map(m=>[m.kind,m.name,m.showViewport]),s.enabled,s.faceCount,s.blockedKinds??{}])
}
export function modifierReason(row,s){
 if(!row.op)return row.kind==='BOOLEAN'?'布尔需选择另一个切割体；请使用下方布尔设置（未添加时展开「更多添加／布尔设置」）。':'未实现'
 if(!snapshotKey(s)||!s.enabled)return s?.reason||'需要可写的单选网格物体模式'
 if(!s.stack.every(m=>typeof m.kind==='string'))return '原生修改器栈未就绪'
 if(s.stack.filter(m=>m.kind===row.kind).length>=row.limit)return '已达到该操作的现有数量上限'
 const active=s.stack.filter(m=>m.showViewport).map(m=>m.kind)
 if(['DECIMATE','EDGE_SPLIT','SCREW','TRIANGULATE','WELD'].includes(row.kind)&&active.length)return '现有预检不允许混合活动栈'
 if(['ARRAY','SUBSURF'].includes(row.kind)&&active.some(kind=>!['ARRAY','SUBSURF'].includes(kind)))return '现有预检不允许此混合活动栈'
 if(row.kind==='DECIMATE'&&(!Number.isSafeInteger(s.faceCount)||s.faceCount<4))return '平面简化至少需要4个输入面'
 const b=s.blockedKinds?.[row.kind]
 return typeof b==='string'&&b?b:null
}
const normalize=x=>x.toLocaleLowerCase().trim().replace(/_/g,' ')
export function visibleModifierRows(query,group,s){
 const q=normalize(query).split(/\s+/).filter(Boolean)
 return items.filter(r=>q.length?q.every(part=>normalize([r.kind,r.label,r.en,MODIFIER_GROUPS.find(g=>g.id===r.group).label,MODIFIER_GROUPS.find(g=>g.id===r.group).en].join(' ')).includes(part)):r.group===group)
 .map(row=>({...row,reason:modifierReason(row,s)}))
}
export function modifierIntent(row,s,key){
 if(!row||snapshotKey(s)!==key||!key)return null
 const found=items.find(r=>r.kind===row.kind)
 if(!found||modifierReason(found,s))return null
 return {kind:found.kind,key,object:s.object,revision:s.revision,epoch:s.epoch}
}
export function dispatchModifierIntent(intent,read,handlers){
 const s=read(),row=items.find(r=>r.kind===intent?.kind)
 if(!intent||!row||intent.object!==s?.object||intent.revision!==s?.revision||intent.epoch!==s?.epoch||
    !modifierIntent(row,s,intent.key)||typeof handlers[row.kind]!=='function')return false
 return handlers[row.kind]()
}
/** Anchor to the current property panel's button, then flip/clamp within the viewport. */
export function modifierPopup(anchor,w,h,prefer='right'){
 if(!anchor||!Array.isArray([anchor.left,anchor.right,anchor.top,anchor.bottom,w,h])||
    ![anchor.left,anchor.right,anchor.top,anchor.bottom,w,h].every(Number.isFinite)||w<24||h<24)return null
 const width=Math.min(355,w-16),maxHeight=h-16
 const right=anchor.right+4,left=anchor.left-4-width
 const side=prefer==='right'?(right+width<=w-8?'right':left>=8?'left':'right'):
   left>=8?'left':right+width<=w-8?'right':'left'
 const x=Math.min(w-width-8,Math.max(8,side==='right'?right:left))
 const y=Math.min(h-8-Math.min(440,maxHeight),Math.max(8,anchor.top))
 return {left:x,top:y,width,maxHeight:Math.min(440,maxHeight),side}
}

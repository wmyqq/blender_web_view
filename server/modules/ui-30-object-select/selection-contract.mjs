// UI30 source-only backend contract. Does not spawn, edit, select or save.
// Only genuine isolated native ACT output can produce a public result.
export const REQUEST_SCHEMA='UI30_SELECT_REQUEST_V1',RESULT_SCHEMA='UI30_SELECT_RESULT_V1',CHILD_SCHEMA='UI30_COLD_SELECTION_V1'
export const featureEnabled=(env={})=>env?.MODELER_ENABLE_DRAFT_OBJECT_SELECT_NATIVE==='1'&&env?.MODELER_DISABLE_OBJECT_SELECT_NATIVE!=='1'
export const hex32=x=>typeof x==='string'&&/^[0-9a-f]{32}$/.test(x)
export const sha256=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const entry=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)
const seq=x=>Number.isSafeInteger(x)&&x>=1&&x<Number.MAX_SAFE_INTEGER
const epoch=x=>Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER
const own=(x,k)=>Object.hasOwn(x,k)
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const keys=(x,k)=>plain(x)&&Object.keys(x).length===k.length&&k.every(y=>own(x,y))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Object.keys(a).length===n&&Array.from({length:n},(_,i)=>own(a,i)).every(Boolean)
const idsafe=x=>typeof x==='string'&&x.length>0&&Buffer.byteLength(x,'utf8')<=63&&Buffer.from(x,'utf8').toString('utf8')===x&&!/[\x00-\x1f\x7f]/.test(x)&&!['__proto__','prototype','constructor'].includes(x)
const sorted=a=>[...a].sort()
const arrIds=(a,max=24)=>Array.isArray(a)&&a.length<=max&&dense(a,a.length)&&a.every(idsafe)&&new Set(a).size===a.length
const member=(x,a)=>x===null||idsafe(x)&&a.includes(x)
const sameSet=(a,b)=>arrIds(a)&&arrIds(b)&&a.length===b.length&&a.every(x=>b.includes(x))
const f32=x=>typeof x==='number'&&Number.isFinite(x)&&Math.fround(x)===x
const action=x=>x==='SELECT'||x==='DESELECT'||x==='INVERT'
// Copy only finite dense JSON data, never getters, symbols, inherited keys or
// prototype aliases. Bounds are separate from the subprocess frame limit.
export function captureJSON(value,{nodes=500000,bytes=8*1024*1024}={}){
 let count=0,total=0;const seen=new WeakSet()
 function visit(v,depth){
  if(++count>nodes||depth>32)throw Error('data budget')
  if(v===null||typeof v==='boolean')return v
  if(typeof v==='string'){total+=Buffer.byteLength(v);if(total>bytes||Buffer.from(v).toString()!==v)throw Error('invalid string');return v}
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('invalid number');return v}
  if(typeof v!=='object'||seen.has(v))throw Error('invalid JSON');seen.add(v)
  const desc=Object.getOwnPropertyDescriptors(v), names=Reflect.ownKeys(desc)
  let out
  if(Array.isArray(v)){
   if(v.length>nodes||names.length!==v.length+1)throw Error('invalid array')
   out=[];for(let i=0;i<v.length;i++){const d=desc[i];if(!d||!own(d,'value')||!d.enumerable)throw Error('invalid array item');out.push(visit(d.value,depth+1))}
  }else{
   if(!plain(v))throw Error('invalid object');out=Object.create(null)
   for(const k of names){const d=desc[k];if(typeof k!=='string'||Buffer.from(k).toString()!==k||['__proto__','prototype','constructor'].includes(k)||!own(d,'value')||!d.enumerable)throw Error('invalid object key');total+=Buffer.byteLength(k);if(total>bytes)throw Error('data budget');out[k]=visit(d.value,depth+1)}
  }
  seen.delete(v);return Object.freeze(out)
 }
 try{return visit(value,0)}catch{return null}
}
export function sameJSON(a,b){
 if(Object.is(a,b))return true
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&dense(a,a.length)&&dense(b,b.length)&&a.every((x,i)=>sameJSON(x,b[i]))
 const ka=Object.keys(a),kb=Object.keys(b);return plain(a)&&plain(b)&&ka.length===kb.length&&ka.every(k=>own(b,k)&&sameJSON(a[k],b[k]))
}
const parsedRequests=new WeakSet(),privateCommands=new WeakMap(),verifiedObservations=new WeakMap(),verifiedNative=new WeakMap()
const requestKeys=['schema','revision','entry','mainGeneration','session','sequence','documentEpoch','selectionEpoch','renderEpoch','focusEpoch','action','selected','active','view']
const viewKeys=['workspace','mode','rendered','selectable','local','sceneCamera','preview','tool']
export function parseRequest(input){
 const r=captureJSON(input,{nodes:512,bytes:16384})
 if(!keys(r,requestKeys)||r.schema!==REQUEST_SCHEMA||!epoch(r.revision)||!entry(r.entry)||!hex32(r.mainGeneration)||!hex32(r.session)||!seq(r.sequence)||!['documentEpoch','selectionEpoch','renderEpoch','focusEpoch'].every(k=>epoch(r[k]))||!action(r.action)||!arrIds(r.selected)||!keys(r.view,viewKeys)||r.view.workspace!=='layout'||r.view.mode!=='OBJECT'||r.view.tool!=='select'||r.view.local!==false||r.view.sceneCamera!==false||r.view.preview!==false||!arrIds(r.view.rendered)||!r.view.rendered.length||!sameSet(r.view.rendered,r.view.selectable)||!r.selected.every(x=>r.view.rendered.includes(x))||!member(r.active,r.view.rendered))return null
 parsedRequests.add(r);return r
}
const countOK=c=>dense(c,3)&&c.every(v=>Number.isSafeInteger(v)&&v>0&&v<=12000)&&c.reduce((a,b)=>a+b,0)<=12000
const index=(i,n)=>Number.isSafeInteger(i)&&i>=0&&i<n
const v3=x=>dense(x,3)&&x.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e8)
const noHidden=x=>keys(x,['v','e','f'])&&['v','e','f'].every(k=>dense(x[k],0))
function nondegenerate(points,face){
 const a=points[face[0]],b=points[face[1]],c=points[face[2]],u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
 return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]].some(x=>x!==0&&Number.isFinite(x))
}
function geometry(g,c){
 if(!plain(g)||!countOK(c)||!dense(g.vertices,c[0])||!g.vertices.every(v3)||!dense(g.edges,c[1])||!g.edges.every(e=>dense(e,2)&&e.every(i=>index(i,c[0]))&&e[0]!==e[1])||!dense(g.faces,c[2])||!g.faces.every(f=>dense(f,3)&&f.every(i=>index(i,c[0]))&&new Set(f).size===3&&nondegenerate(g.vertices,f))||!dense(g.tri,c[2])||!noHidden(g.hidden)||!dense(g.matrix,16)||!g.matrix.every(f32)||!g.matrix.slice(12).every((x,i)=>x===[0,0,0,1][i]))return null
 // Only triangular source faces in this first leaf. Ordered native corners,
 // exactly one triangle per face, no JS tessellation or winding correction.
 const seen=new Set();for(const [i,t] of g.tri.entries()){if(!dense(t,4)||t[3]!==i||!index(t[3],c[2])||seen.has(t[3])||!sameJSON(t.slice(0,3),g.faces[t[3]]))return null;seen.add(t[3])}
 return captureJSON(Object.fromEntries(['vertices','edges','faces','hidden','tri','matrix'].map(k=>[k,g[k]])))
}
// Main host's cached archived publication, not the browser's reported W/R.
// Never requests /api/state or main worker RPC. The trusted host MUST supply
// this exact current archived cache under serial authority, not preview state.
export function capturePublication(publication,nativeLayer){
 if(!idsafe(nativeLayer))return null
 const p=captureJSON(publication)
 if(!plain(p)||p.version!=='5.3.1'||p.buildHash!=='6dba84d904e6'||!idsafe(p.scene)||!Number.isSafeInteger(p.frame)||!plain(p.timeline)||p.timeline.frame!==p.frame||!f32(p.timeline.subframe)||p.timeline.subframe<0||p.timeline.subframe>=1||p.sceneCamera!==null||!Array.isArray(p.layout)||!Array.isArray(p.objects)||!p.objects.length||p.objects.length>24)return null
 const layouts=p.layout.filter(x=>plain(x)&&x.name==='Layout');if(layouts.length!==1||layouts[0].screen!=='Layout'||!Array.isArray(layouts[0].areas)||layouts[0].areas.filter(x=>plain(x)&&x.kind==='VIEW_3D').length!==1||!plain(layouts[0].view)||layouts[0].view.localCamera!==null||layouts[0].view.shading!=='SOLID'||!['PERSP','ORTHO'].includes(layouts[0].view.projection))return null
 const names=p.objects.map(o=>o?.name);if(!arrIds(names)||p.objects.some(o=>!plain(o)||o.kind!=='MESH'||o.hidden!==false||o.viewportHidden!==false||o.viewportGloballyHidden!==false||o.selectableInView!==true||o.editable!==true||o.parent!==null||!countOK(o.count)))return null
 if(!keys(p.objectSelection,['active','selected'])||!arrIds(p.objectSelection.selected)||!p.objectSelection.selected.every(x=>names.includes(x))||!member(p.objectSelection.active,names))return null
 const m=p.mesh;if(!plain(m)||!names.includes(m.name)||m.editable!==true||m.objectHidden!==false||m.evaluated!==null||!dense(m.modifiers,0)||!dense(m.modifierInfo,0)||m.tooLarge===true||!Array.isArray(p.context)||p.context.length!==names.length-1)return null
 const displays=[m,...p.context];if(!sameSet(displays.map(g=>g?.name),names)||p.context.some(g=>!plain(g)||g.kind!=='MESH'||g.surfaceSource!=='ORIGINAL'))return null
 const rows=Object.create(null);let budget=0
 for(const o of p.objects){const g=displays.find(x=>x.name===o.name);if(!g)return null;const v=geometry(g,o.count);if(!v)return null;budget+=o.count.reduce((a,b)=>a+b,0);if(budget>12000)return null;rows[o.name]={count:o.count,display:v}}
 return captureJSON({scene:p.scene,nativeLayer,frame:p.frame,subframe:p.timeline.subframe,projection:layouts[0].view.projection,areaOrdinal:layouts[0].areas.findIndex(x=>x?.kind==='VIEW_3D'),displayed:m.name,domain:sorted(names),archived:{active:p.objectSelection.active,selected:sorted(p.objectSelection.selected)},rows})
}
// No client-supplied archive path, worker reference or source hash. These
// fields come only from the server's current serialized authority/lease.
export function captureScope(s,r,auth){
 if(!parsedRequests.has(r)||!keys(s,['account','workspace','session','revision','entry','mainGeneration','mainWorker','writeEpoch','publication','sourceQualification','healthy','importing','peerPending','closing'])||!keys(auth,['account','workspace','session'])||!hex32(auth.account)||!hex32(auth.workspace)||!hex32(auth.session)||s.account!==auth.account||s.workspace!==auth.workspace||s.session!==auth.session||s.session!==r.session||s.revision!==r.revision||s.entry!==r.entry||s.mainGeneration!==r.mainGeneration||!epoch(s.writeEpoch)||s.mainWorker===null||typeof s.mainWorker!=='object'||s.healthy!==true||s.importing!==false||s.peerPending!==false||s.closing!==false)return null
 const q=captureJSON(s.sourceQualification,{nodes:128,bytes:8192})
 if(!keys(q,['schema','revision','entry','mainGeneration','writeEpoch','sourceSha256','scene','layer','frame','subframe','workspace','screen','runtime','buildHash','originalArchiveOnly','completeInventory','noExternalResources'])||q.schema!=='UI30_ARCHIVE_SOURCE_V1'||q.revision!==s.revision||q.entry!==s.entry||q.mainGeneration!==s.mainGeneration||q.writeEpoch!==s.writeEpoch||!sha256(q.sourceSha256)||q.workspace!=='Layout'||q.screen!=='Layout'||!sameJSON(q.runtime,[5,3,1])||q.buildHash!=='6dba84d904e6'||q.originalArchiveOnly!==true||q.completeInventory!==true||q.noExternalResources!==true)return null
 const publication=capturePublication(s.publication,q.layer)
 if(!publication||q.scene!==publication.scene||q.frame!==publication.frame||q.subframe!==publication.subframe||!sameSet(publication.domain,r.view.rendered)||!sameSet(publication.domain,r.view.selectable)||r.active!==null&&r.active!==publication.displayed)return null
 return Object.freeze({account:s.account,workspace:s.workspace,session:s.session,revision:s.revision,entry:s.entry,mainGeneration:s.mainGeneration,mainWorker:s.mainWorker,writeEpoch:s.writeEpoch,publicationRef:s.publication,qualificationRef:s.sourceQualification,qualification:q,publication})
}
export function sameScope(a,b){return !!a&&!!b&&['account','workspace','session','revision','entry','mainGeneration','mainWorker','writeEpoch','publicationRef','qualificationRef'].every(k=>a[k]===b[k])&&sameJSON(a.qualification,b.qualification)&&sameJSON(a.publication,b.publication)}
const owners=['activeOverlay','activeRegionData','activeSpace','area','areaMember','noLocal','objectMode','overlayOwner','region','regionMember','region_data','rvOwner','scene','screen','spaceOwner','space_data','view_layer','window','windowLayer','windowScene','windowScreen','workspace','workspaceOwner']
const nativeKeys=['S','V','active','all','layer','masks','nativeArea','nativeRegion','owners','scene','screen','selectable','selected','types','visible','workspace']
const rawKeys=['runtime','build','scene','layer','mode','scenes','objects','meshes','materials','inventory','resource']
const resourceKeys=['ids','objects','meshes','materials','worlds','scenes','collections','view']
const image=(name,type,renderSlots)=>({name,nameFull:name,rna:'Image',source:'VIEWER',type,filepath:'',filepathRaw:'',packedPointerPresent:false,packedFiles:[],library:null,override:false,fakeUser:false,users:1,userMap:[],useViewAsRender:true,renderSlots,customKeys:[],weakReference:null,sourceSchemaInternalViewerCandidate:true})
const images53=()=>[image('Render Result','RENDER_RESULT',Array.from({length:8},(_,i)=>`Slot ${i+1}`)),image('Viewer Node','COMPOSITING',[])]
function bits(x){if(!dense(x,2)||x[0]!=='f32'||typeof x[1]!=='string'||!/^[0-9a-f]{8}$/.test(x[1]))return null;const n=Buffer.from(x[1],'hex').readFloatLE();return Number.isFinite(n)?n:null}
function roundedF32(x){
 // Independent exact binary32 -> round(value,7), ties-to-even. This checks
 // display source only, never computes or substitutes a native selection.
 const val=bits(x);if(val===null)return null;const u=Buffer.from(x[1],'hex').readUInt32LE(),exp=(u>>>23)&255,frac=u&0x7fffff
 let units=BigInt(exp===0?frac:frac+0x800000)<<BigInt(exp===0?0:exp-1);if(u>>>31)units=-units
 const n=units*10000000n,d=1n<<149n,neg=n<0n,a=neg?-n:n,q=a/d,r=a%d;const rounded=q+(r*2n>d||r*2n===d&&(q&1n)===1n?1n:0n)
 return Number(neg?-rounded:rounded)/10000000
}
function readLayer(row,n){
 const raw=row.raw,sc=raw.scenes?.[n.scene],ly=sc?.layers?.[n.layer]
 if(!plain(sc)||!plain(ly)||!dense(sc.frame,2)||!Number.isSafeInteger(sc.frame[0])||bits(sc.frame[1])===null||!Array.isArray(ly.members)||ly.members.length!==n.all.length||!member(ly.active,n.all)||ly.active!==n.active)return null
 const members=ly.members;if(!members.every(x=>dense(x,3)&&idsafe(x[0])&&x[1]===false&&typeof x[2]==='boolean')||!sameSet(members.map(x=>x[0]),n.all)||!sameJSON(sorted(members.filter(x=>x[2]).map(x=>x[0])),n.selected))return null
 return {sc,ly}
}
function rawDisplay(raw,publication,name){
 const ob=raw.objects?.[name],m=plain(ob)&&raw.meshes?.[ob.data],p=publication.rows[name],g=p.display,c=p.count
 if(!plain(ob)||ob.type!=='MESH'||!idsafe(ob.data)||ob.hideViewport!==false||ob.hideSelect!==false||ob.parent!==null||!plain(m)||m.name!==ob.data||!dense(m.verts,c[0])||!dense(m.edges,c[1])||!dense(m.faces,c[2])||!sameJSON(m.edges,g.edges)||!sameJSON(m.faces,g.faces)||!dense(m.flags,3)||!m.flags.every((a,i)=>dense(a,c[i])&&a.every(x=>dense(x,2)&&typeof x[0]==='boolean'&&x[1]===false))||!dense(ob.matrix,4)||!ob.matrix.every(x=>dense(x,4)))return false
 for(let i=0;i<c[0];i++){if(!dense(m.verts[i],3))return false;for(let j=0;j<3;j++){const v=roundedF32(m.verts[i][j]);if(v===null||g.vertices[i][j]!==v)return false}}
 const matrix=ob.matrix.flat().map(bits);if(matrix.some(x=>x===null)||!matrix.every((x,i)=>x===g.matrix[i]))return false
 return true
}
function ordinaryID(x){return keys(x,['library','override','indirect','editable','evaluated','runtime','missing','fake','users','customKeys','weak'])&&x.library===null&&x.weak===null&&x.override===false&&x.indirect===false&&x.editable===true&&x.evaluated===false&&x.runtime===false&&x.missing===false&&x.fake===false&&Number.isSafeInteger(x.users)&&x.users>=0&&dense(x.customKeys,0)}
function sameKeys(a,b){return plain(a)&&plain(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(x=>own(b,x))}
function resourceMatches(raw,n,p){
 const r=raw.resource,v=r.view
 if(!Object.values(r).every(plain)||!keys(v,['workspace','screen','scene','layer','areaOrdinal','regionOrdinal','projection','local','quad'])||v.workspace!=='Layout'||v.screen!=='Layout'||v.scene!==n.scene||v.layer!==n.layer||v.areaOrdinal!==p.areaOrdinal||v.projection!==p.projection||!Number.isSafeInteger(v.regionOrdinal)||v.regionOrdinal<0||v.regionOrdinal>64||v.local!==false||v.quad!==false)return false
 if(!raw.inventory.length||raw.inventory.length>128||Object.keys(r.ids).length!==raw.inventory.length||!sameKeys(r.objects,raw.objects)||!sameKeys(r.meshes,raw.meshes)||!sameKeys(r.materials,raw.materials)||!sameKeys(r.scenes,raw.scenes)||Object.keys(r.objects).length>32||Object.keys(r.meshes).length>32||Object.keys(r.scenes).length>8||Object.keys(r.materials).length>96)return false
 const seen=new Set(),allowedKinds=new Set(['Collection','FreestyleLineStyle','Image','Material','Mesh','Object','Palette','Scene','Screen','WindowManager','WorkSpace','World'])
 for(const row of raw.inventory){if(!dense(row,4)||!allowedKinds.has(row[0])||!idsafe(row[1])||!Number.isSafeInteger(row[2])||row[2]<0||!Array.isArray(row[3])||!row[3].every(x=>dense(x,3)&&allowedKinds.has(x[0])&&idsafe(x[1])&&Number.isSafeInteger(x[2])&&x[2]>0))return false;const key=row[0]+':'+row[1],record=r.ids[key];if(seen.has(key)||!keys(record,['kind','name','users','refs'])||record.kind!==row[0]||record.name!==row[1]||record.users!==row[2]||!sameJSON(record.refs,row[3]))return false;seen.add(key)}
 for(const name of Object.keys(r.objects)){
  const q=r.objects[name],ob=raw.objects[name],m=r.meshes[q?.mesh]
  if(!keys(q,['id','delta','locks','mesh','scenes','collections','activeMaterial'])||!ordinaryID(q.id)||!idsafe(q.mesh)||!plain(ob)||q.mesh!==ob.data||!keys(m,['id','vertexCount','edgeCount','faceCount','loops','typedCells','shapeKeys','customNormals'])||!ordinaryID(m.id)||m.id.users!==1||m.shapeKeys!==false||m.customNormals!==false||!countOK([m.vertexCount,m.edgeCount,m.faceCount])||m.loops!==3*m.faceCount||m.loops>18000||!Number.isSafeInteger(m.typedCells)||m.typedCells<1||m.typedCells>120000||!dense(q.locks,5)||!sameJSON(q.locks,[[false,false,false],[false,false,false],[false,false,false],false,true])||!dense(q.delta,4)||!q.delta.every((x,i)=>dense(x,i===2?4:3)&&x.every(v=>bits(v)!==null))||!arrIds(q.scenes,8)||q.scenes.length!==1||!arrIds(q.collections,8)||q.collections.length!==1||!sameJSON(q.collections,ob.collections)||!Number.isSafeInteger(q.activeMaterial)||q.activeMaterial<0)return false
  if(r.ids['Object:'+name]?.users!==q.id.users||r.ids['Mesh:'+q.mesh]?.users!==m.id.users||!sameJSON(r.ids['Mesh:'+q.mesh]?.refs,[['Object',name,1]])||!r.ids['Object:'+name]?.refs?.every(x=>x[0]==='Scene'&&q.scenes.includes(x[1])||x[0]==='Collection'&&q.collections.includes(x[1])))return false
  if(n.all.includes(name)&&(!q.scenes.includes(n.scene)||!sameJSON([m.vertexCount,m.edgeCount,m.faceCount],p.rows[name].count)))return false
 }
 for(const name of Object.keys(r.materials)){const q=r.materials[name];if(!keys(q,['id','nodes','diffuse'])||!ordinaryID(q.id)||q.id.users!==1||!sameJSON(q.diffuse,raw.materials[name]?.diffuse)||r.ids['Material:'+name]?.users!==q.id.users||!dense(r.ids['Material:'+name]?.refs,1)||r.ids['Material:'+name].refs[0][0]!=='Mesh'||!own(r.meshes,r.ids['Material:'+name].refs[0][1]))return false}
 for(const [name,sc]of Object.entries(r.scenes)){if(!keys(sc,['world','root','camera','viewLayers'])||sc.camera!==null||!idsafe(sc.root)||!arrIds(sc.viewLayers,4)||!sameSet(sc.viewLayers,Object.keys(raw.scenes[name].layers))||sc.world!==null&&(!idsafe(sc.world)||!own(r.worlds,sc.world)))return false}
 for(const [name,col]of Object.entries(r.collections)){if(!own(r.ids,'Collection:'+name)||!keys(col,['objects','children','hideViewport','hideRender','hideSelect'])||!Array.isArray(col.objects)||!Array.isArray(col.children)||!col.objects.every(x=>own(r.objects,x))||!col.children.every(x=>own(r.collections,x))||!['hideViewport','hideRender','hideSelect'].every(k=>typeof col[k]==='boolean'))return false}
 for(const [name,world]of Object.entries(r.worlds)){if(!own(r.ids,'World:'+name)||!keys(world,['users','fake','nodes'])||world.users!==r.ids['World:'+name].users||typeof world.fake!=='boolean')return false}
 if(Object.keys(r.collections).length!==raw.inventory.filter(x=>x[0]==='Collection').length||Object.keys(r.worlds).length!==raw.inventory.filter(x=>x[0]==='World').length)return false
 return true
}
function validSnapshot(row,publication,{archived=false}={}){
 if(!keys(row,['native','legacy','raw','images'])||!sameJSON(row.images,images53())||!keys(row.native,nativeKeys)||!keys(row.raw,rawKeys)||!keys(row.raw.resource,resourceKeys)||!Object.values(row.raw.resource).every(x=>plain(x)||Array.isArray(x)))return false
 const n=row.native,raw=row.raw,legacy=row.legacy
 if(!arrIds(n.all)||!sameJSON(n.all,sorted(n.all))||!sameSet(n.all,publication.domain)||!['visible','selectable','V','S'].every(k=>sameSet(n[k],n.all))||!member(n.active,n.all)||!arrIds(n.selected)||!sameJSON(n.selected,sorted(n.selected))||!n.selected.every(x=>n.all.includes(x))||!keys(n.types,n.all)||!n.all.every(x=>n.types[x]==='MESH')||!sameJSON(n.masks,{MESH:{visible:true,select:true}})||!keys(n.owners,owners)||!owners.every(x=>n.owners[x]===true)||n.nativeArea!=='VIEW_3D'||n.nativeRegion!=='WINDOW'||n.workspace!=='Layout'||n.screen!=='Layout'||n.scene!==publication.scene||n.layer!==publication.nativeLayer)return false
 if(!sameJSON(raw.runtime,[5,3,1])||raw.build!=='6dba84d904e6'||raw.mode!=='OBJECT'||raw.scene!==n.scene||raw.layer!==n.layer||!plain(raw.scenes)||!plain(raw.objects)||!plain(raw.meshes)||!plain(raw.materials)||!Array.isArray(raw.inventory))return false
 const layer=readLayer(row,n);if(!layer||layer.sc.frame[0]!==publication.frame||bits(layer.sc.frame[1])!==publication.subframe)return false
 if(archived&&(n.active!==publication.archived.active||!sameJSON(n.selected,publication.archived.selected)))return false
 if(!keys(legacy,['rows','selectableContext','contextArea','contextRegion'])||!Array.isArray(legacy.rows)||legacy.rows.length!==n.all.length||!sameSet(legacy.selectableContext,n.all)||!legacy.rows.every(x=>keys(x,['name','kind','hidden','selectableInView'])&&idsafe(x.name)&&x.kind==='MESH'&&x.hidden===false&&x.selectableInView===true)||!sameSet(legacy.rows.map(x=>x.name),n.all))return false
 return resourceMatches(raw,n,publication)&&n.all.every(x=>rawDisplay(raw,publication,x))
}
function protectedRow(row,allowActive){
 // row already strict bounded JSON. Mask current source layer only; preserve
 // every other scene, resource, vertex, material and signed native bit string.
 const clone=v=>v===null||typeof v!=='object'?v:Array.isArray(v)?v.map(clone):Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x)]))
 const x=clone(row),n=x.native,ly=x.raw.scenes[n.scene].layers[n.layer]
 n.selected=null;for(const m of ly.members)m[2]=null
 if(allowActive)n.active=ly.active=null
 return x
}
export function childRequest(role,requestId,operationId,digest,r){
 if(!['ACT','OBSERVE'].includes(role)||!hex32(requestId)||!hex32(operationId)||!sha256(digest)||!parsedRequests.has(r))return null
 const ch=captureJSON({protocol:CHILD_SCHEMA,role,requestId,operationId,sourceSha256:digest,seed:{selectedIds:[...r.selected],activeId:r.active},action:r.action});privateCommands.set(ch,r);return ch
}
const receiptKeys=['protocol','role','requestId','operationId','sourceSha256','runtime','buildHash','action','seed','block','seedWrites','nativeDispatch','nativeStatus','archiveWritten','before','seeded','after']
function boundReceipt(raw,req){
 const x=captureJSON(raw)
 if(!keys(x,receiptKeys)||!['protocol','role','requestId','operationId','sourceSha256','action'].every(k=>x[k]===req[k])||!sameJSON(x.seed,req.seed)||!sameJSON(x.runtime,[5,3,1])||x.buildHash!=='6dba84d904e6'||x.archiveWritten!==false||x.block!==null)return null
 return x
}
// A single genuine independently reopened archive observation must qualify
// the exact source and public host projection BEFORE the workflow may launch
// the isolated stock child. Store the immutable checked receipt by its own
// minted request object, never a client-provided authority.
export function validateNativeObserve(observeRaw,observeReq,publication){
 try{
  const origin=privateCommands.get(observeReq)
  if(!origin||observeReq.role!=='OBSERVE'||verifiedObservations.has(observeReq)){privateCommands.delete(observeReq);verifiedObservations.delete(observeReq);return false}
  const o=boundReceipt(observeRaw,observeReq)
  if(!o||o.nativeDispatch!==0||o.seedWrites!==0||o.nativeStatus!==null||o.seeded!==null||!validSnapshot(o.before,publication,{archived:true})||!validSnapshot(o.after,publication,{archived:true})||!sameJSON(o.before,o.after)){privateCommands.delete(observeReq);return false}
  verifiedObservations.set(observeReq,Object.freeze({origin,publication,receipt:o}));return true
 }catch{privateCommands.delete(observeReq);verifiedObservations.delete(observeReq);return false}
}
// Both receipts must originate in distinct authenticated exited child
// transports. This function validates content only; workflow owns transport.
export function validateNativePair(actRaw,observeRaw,actReq,observeReq,publication){
 try{
  const origin=privateCommands.get(actReq),other=privateCommands.get(observeReq),checked=verifiedObservations.get(observeReq);privateCommands.delete(actReq);privateCommands.delete(observeReq);verifiedObservations.delete(observeReq);if(!origin||origin!==other||!checked||checked.origin!==origin||checked.publication!==publication)return null
  if(!actReq||!observeReq||actReq.role!=='ACT'||observeReq.role!=='OBSERVE'||actReq.requestId===observeReq.requestId||actReq.operationId!==observeReq.operationId||actReq.sourceSha256!==observeReq.sourceSha256||actReq.action!==observeReq.action||!sameJSON(actReq.seed,observeReq.seed))return null
  const a=boundReceipt(actRaw,actReq),o=boundReceipt(observeRaw,observeReq);if(!a||!o||!sameJSON(o,checked.receipt)||a.nativeDispatch!==1||a.seedWrites!==publication.domain.length+1||!['FINISHED','CANCELLED'].includes(a.nativeStatus)||o.nativeDispatch!==0||o.seedWrites!==0||o.nativeStatus!==null||o.seeded!==null)return null
  if(!validSnapshot(a.before,publication,{archived:true})||!validSnapshot(a.seeded,publication)||!validSnapshot(a.after,publication)||!validSnapshot(o.before,publication,{archived:true})||!validSnapshot(o.after,publication,{archived:true})||!sameJSON(a.before,o.before)||!sameJSON(o.before,o.after))return null
  const s=a.seeded.native,t=a.after.native,req=actReq.seed
  if(!arrIds(req.selectedIds)||!req.selectedIds.every(x=>s.all.includes(x))||!member(req.activeId,s.all)||!sameJSON(s.selected,sorted(req.selectedIds))||s.active!==req.activeId||t.active!==s.active)return null
  if(!sameJSON(protectedRow(a.before,true),protectedRow(a.seeded,true))||!sameJSON(protectedRow(a.seeded,false),protectedRow(a.after,false)))return null
  const expected=actReq.action==='SELECT'?s.all:actReq.action==='DESELECT'?[]:s.all.filter(x=>!s.selected.includes(x));const status=sameSet(expected,s.selected)?'CANCELLED':'FINISHED'
  if(!sameSet(expected,t.selected)||a.nativeStatus!==status)return null
  // Return actual native readback, not independently computed expected.
  const result=captureJSON({selected:[...t.selected],active:t.active,nativeStatus:a.nativeStatus,domain:[...t.all]});verifiedNative.set(result,origin);return result
 }catch{return null}
}
export function publicResult(r,native){
 const origin=verifiedNative.get(native);verifiedNative.delete(native);if(!parsedRequests.has(r)||origin!==r)return null
 const {revision,entry,mainGeneration,session,sequence,documentEpoch,selectionEpoch,renderEpoch,focusEpoch,action}=r
 return captureJSON({schema:RESULT_SCHEMA,revision,entry,mainGeneration,session,sequence,documentEpoch,selectionEpoch,renderEpoch,focusEpoch,action,selected:native.selected,active:native.active,nativeStatus:native.nativeStatus,domain:native.domain,readOnly:true,archiveWritten:false,nativeDispatch:1})
}

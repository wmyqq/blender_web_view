// Proposed authenticated same-origin public ABI. Current server publishes
// NOTHING matching this explicit capability. Never enable from geometry alone.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const keys=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y))
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const nat=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Object.keys(x).length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(x,i)).every(Boolean)
function same(a,b){if(Object.is(a,b))return true;if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,a.length)&&a.every((v,i)=>same(v,b[i]));return obj(a)&&obj(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))}
function copy(v){let cells=0;function walk(x,d){if(++cells>2000000||d>32)throw Error('public witness budget')
 if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return x
 if(Array.isArray(x)&&x.length<=120000&&dense(x,x.length))return Object.freeze(x.map(y=>walk(y,d+1)))
 if(obj(x))return Object.freeze(Object.fromEntries(Object.entries(x).map(([k,y])=>[k,walk(y,d+1)])))
 throw Error('invalid public witness')
 }return walk(v,0)}
export const beautifyPublicSchema='BEAUTIFY_FACES_PUBLIC_V1'
export const beautifyPreviewSchema='BEAUTIFY_FACES_PUBLIC_PREVIEW_V1'
export function beautifyCapability(state){
 const c=state?.beautifyFacesCapability,m=state?.mesh?.beautifyFacesEligibility
 if(state?.beautifyFacesEnabled!==true||!keys(c,['schema','version','buildHash','certifiedPairCount','projection'])||c.schema!==beautifyPublicSchema||
  c.version!==state.version||c.buildHash!==state.buildHash||!(c.version==='4.3.2'&&c.buildHash===null||c.version==='5.3.1'&&c.buildHash==='6dba84d904e6')||
  c.certifiedPairCount!==1||c.projection!=='PUBLIC_EXPECTED_V1'||!keys(m,['block','sourceDigest','ownershipDigest','pairCount'])||m.block!==null||
  !sha(m.sourceDigest)||!sha(m.ownershipDigest)||m.sourceDigest===m.ownershipDigest||m.pairCount!==1)return false
 return true
}
// Only known journal/runtime fields and historical single-operation receipts
// are stripped from *past* state. Never admit any peer receipt on new result.
const journal=new Set(['revision','undo','redo','cursor','history','lastAdd','token','selected'])
export const beautifyPeerReceipts=Object.freeze(['collapseWire','deleteEdgeLoop','subdivideWire','extrudeVertex','objectDeletion','objectKeepOffset','objectIndividualSnap','objectActiveSnap','objectGeometryOrigin','objectAutoSmooth','objectAutoSmoothAngle','objectOriginToGeometry','objectOriginToSurface','objectOriginToVolume','objectShading','individualInset','shrinkFatten','bisect','extrudeNormals','planarizeFaces','splitNonplanar','deleteLoose','degenerateDissolve','solidifyFaces','spinWire','outset','individualExtrude','vertexBevel','gridFill','knifeFoldedPathResult','knifePathResult','knifeResult','toSphere','proportionalMove','materialSlotCreateBind','materialSlotBind','materialSlotEmptyAdd','materialSlotLinkMode','materialSlotMove','materialSlotRename','materialSlotRemove','materialSlotAttach','materialSlotColor','materialSlotCreate','materialSlotAssign','materialSlotActivate','uvReset','uvPin','uvRename','uvAverage','uvPack','uvActivate','uvCreate','uvUnwrap','selectionRename'])
const prior=new Set([...beautifyPeerReceipts,'meshBeautifyFaces'])
const projection=x=>copy(Object.fromEntries(Object.entries(x).filter(([k])=>!journal.has(k)&&!prior.has(k))))
const expectedKeys=['object','revision','sequence','proof','nativeVersion','buildHash','nativeStatus','changed','sourceDigest','ownershipDigest','expectedDigest','selection','afterTopology','pairs','selectedAfter','historyAfter','activeAfter']
const commitKeys=['object','revision','sequence','proof','nativeStatus','sourceDigest','ownershipDigest','actualDigest','selectedAfter','historyAfter','activeAfter']
const omit=(x,fields)=>Object.fromEntries(Object.entries(x).filter(([k])=>!fields.has(k)))
const topology=new Set(['count','vertices','edges','faces','hidden','tri'])
const topologyFrom=m=>Object.fromEntries(Object.entries(m).filter(([k])=>topology.has(k)))
const meshChanged=new Set(['edges','faces','tri','edgeFaceCounts','nonManifoldEdges','looseGeometry','beautifyFacesEligibility'])
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a
function exactDiagnostics(m){
 if(!same(m.count,[4,5,2])||!dense(m.edges,5)||!dense(m.faces,2)||!dense(m.edgeFaceCounts,5))return false
 const e=new Map();m.edges.forEach((r,i)=>{if(!dense(r,2)||r.some(v=>!nat(v)||v>=4)||r[0]===r[1]||e.has(edgeKey(...r)))throw Error('edge');e.set(edgeKey(...r),i)})
 const counts=Array(5).fill(0),dirs=Array.from({length:5},()=>[])
 for(const f of m.faces){if(!dense(f,3)||new Set(f).size!==3||f.some(v=>!nat(v)||v>=4))return false
  for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],i=e.get(edgeKey(a,b));if(i===undefined)return false;counts[i]++;dirs[i].push(a<b)}
 }
 const shared=counts.indexOf(2)
 return shared>=0&&counts.filter(n=>n===2).length===1&&counts.filter(n=>n===1).length===4&&dirs[shared][0]!==dirs[shared][1]&&
  same(m.edgeFaceCounts,counts)&&same(m.nonManifoldEdges,counts.flatMap((n,i)=>n===1?[i]:[]))&&same(m.looseGeometry,{v:[],e:[],f:[]})
}
function prospective(before,expected,p){
 const a=before.public,b=expected
 if(!obj(b)||Object.keys(b).some(k=>journal.has(k)||prior.has(k))||
  !same(omit(a,new Set(['mesh'])),omit(b,new Set(['mesh'])))||!obj(a.mesh)||!obj(b.mesh)||
  !same(omit(a.mesh,meshChanged),omit(b.mesh,meshChanged))||!same(topologyFrom(b.mesh),p.afterTopology)||!exactDiagnostics(b.mesh))return false
 const m=b.mesh.beautifyFacesEligibility
 return keys(m,['block','sourceDigest','ownershipDigest','pairCount'])&&m.block===null&&m.sourceDigest===p.expectedDigest&&m.ownershipDigest===p.ownershipDigest&&m.pairCount===1
}
function header(raw,r,b){
 const p=raw?.plan
 return keys(raw,['schema','plan','expectedPublic'])&&raw.schema===beautifyPreviewSchema&&obj(p)&&p.object===r.object&&p.revision===r.revision&&p.sequence===r.sequence&&
  p.sourceDigest===b.certificate.sourceDigest&&p.ownershipDigest===b.certificate.ownershipDigest&&same(p.selection,r.selection)
}
export function createBeautifyPublicUiAdapter(){
 const issued=new WeakSet();let pending=null
 return Object.freeze({
  captureBefore(state,selection){try{
   if(!beautifyCapability(state)||!exactDiagnostics(state.mesh)||!keys(selection,['mode','ids','activeFace','angle'])||selection.mode!=='f'||selection.angle!=='DEFAULT_180'||!dense(selection.ids,2)||new Set(selection.ids).size!==2||selection.ids.some(i=>!nat(i)||i>=2)||selection.activeFace!==selection.ids.at(-1))return null
   const e=state.mesh.beautifyFacesEligibility, witness=Object.freeze({source:state,public:projection(state),selection:copy(selection),
    certificate:copy({sourceDigest:e.sourceDigest,ownershipDigest:e.ownershipDigest,pairCount:1})})
   issued.add(witness);return witness
  }catch{return null}},
  isBefore(b,state,s){try{return issued.has(b)&&b.source===state&&beautifyCapability(state)&&same(b.public,projection(state))&&same(b.selection,s)}catch{return false}},
  normalizePreview(raw,r,b){try{
   if(!issued.has(b)||!header(raw,r,b)||!keys(raw.plan,expectedKeys))return null
   const p=raw.plan
   if(p.nativeVersion!==b.source.version||p.buildHash!==b.source.buildHash||p.nativeStatus!=='FINISHED'||typeof p.changed!=='boolean'||!sha(p.expectedDigest))return null
   if(!p.changed){if(p.proof!==null||raw.expectedPublic!==null)return null;pending=null;return copy(p)}
   if(!sha(p.proof)||p.expectedDigest===p.sourceDigest||!prospective(b,raw.expectedPublic,p))return null
   pending=Object.freeze({before:b,plan:copy(p),expected:copy(raw.expectedPublic)})
   return pending.plan
  }catch{return null}},
  cancelEnvelope(raw,r,b){try{
   if(!issued.has(b)||!header(raw,r,b)||!sha(raw.plan.proof))return null
   if(pending?.before===b&&pending.plan.proof===raw.plan.proof)pending=null
   return {object:r.object,revision:r.revision,sequence:r.sequence,proof:raw.plan.proof}
  }catch{return null}},
  normalizeCommit(result,plan,r,b){try{
   const current=pending
   if(!current||current.before!==b||!same(current.plan,plan)||r.sequence!==plan.sequence)return null
   pending=null
   if(!obj(result)||beautifyPeerReceipts.some(k=>Object.hasOwn(result,k))||Object.hasOwn(result,'token')||
    result.revision!==r.revision+1||!same(current.expected,projection(result)))return null
   const c=result.meshBeautifyFaces
   if(!keys(c,commitKeys)||c.object!==r.object||c.revision!==result.revision||c.sequence!==r.sequence||c.proof!==plan.proof||
    c.nativeStatus!=='FINISHED'||c.sourceDigest!==plan.sourceDigest||c.ownershipDigest!==plan.ownershipDigest||c.actualDigest!==plan.expectedDigest||
    !same(c.selectedAfter,plan.selectedAfter)||!same(c.historyAfter,plan.historyAfter)||c.activeAfter!==plan.activeAfter||!same(result.selected,c.selectedAfter))return null
   return copy(c)
  }catch{return null}}
 })
}

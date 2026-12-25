// Detached server-side normalized projection draft. It is deliberately not
// a native/HTTP/public authority. Only a future trusted host can attest the
// complete private source/lease/actual raw and public/candidate disposition.
// No client gets raw objects, archive paths or private candidate SHA.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const keys=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y))
const dense=(x,n)=>Array.isArray(x)&&x.length===n&&Object.keys(x).length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(x,i)).every(Boolean)
const nat=x=>Number.isSafeInteger(x)&&x>=0&&!Object.is(x,-0)
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const text=x=>typeof x==='string'&&x.length>0&&x.length<=256&&!/[\u0000-\u001f\u007f]/u.test(x)
function same(a,b){if(Object.is(a,b))return true;if(Array.isArray(a)||Array.isArray(b))return dense(a,b?.length)&&dense(b,a.length)&&a.every((v,i)=>same(v,b[i]));return obj(a)&&obj(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))}
function copy(v){let cells=0;function walk(x,d){if(++cells>2000000||d>32)throw Error('witness budget')
 if(x===null||typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=4096)return x
 if(Array.isArray(x)&&x.length<=120000&&dense(x,x.length))return Object.freeze(x.map(y=>walk(y,d+1)))
 if(obj(x)&&Object.keys(x).length<=100000)return Object.freeze(Object.fromEntries(Object.entries(x).map(([k,y])=>{if(!text(k))throw Error('key');return [k,walk(y,d+1)]})))
 throw Error('typed evidence')
 }return walk(v,0)}
const ids=(x,n,k)=>dense(x,k)&&x.every(i=>nat(i)&&i<n)&&new Set(x).size===k
const sort=x=>[...x].sort((a,b)=>a-b)
const setSame=(a,b)=>same(sort(a),sort(b))
const edgeKey=x=>sort(x).join(':')
function faceKey(x){const i=x.indexOf(Math.min(...x));return x.slice(i).concat(x.slice(0,i)).join(':')}
const faceKeys=x=>x.map(faceKey).sort()
function border(faces){
 const directed=new Set()
 for(const f of faces)for(let i=0;i<3;i++){
  const a=f[i]+':'+f[(i+1)%3],b=f[(i+1)%3]+':'+f[i]
  if(directed.has(a))return null
  if(directed.has(b))directed.delete(b);else directed.add(a)
 }
 return directed.size===4?[...directed].sort():null
}
function actualScalar(x){
 if(!keys(x,['f32','f64'])||typeof x.f32!=='string'||!/^[0-9a-f]{8}$/.test(x.f32)||typeof x.f64!=='string'||!/^[0-9a-f]{16}$/.test(x.f64))throw Error('raw scalar')
 const f=Buffer.from(x.f32,'hex').readFloatLE(0),b=Buffer.alloc(8);b.writeDoubleLE(f)
 if(!Number.isFinite(f)||Object.is(f,-0)||b.toString('hex')!==x.f64)throw Error('raw scalar')
 return f
}
const topologyKeys=['count','vertices','edges','faces','hidden','tri']
function verifiedProjection(raw,publicRows,mesh){
 if(!obj(raw)||raw.name!==mesh||!keys(publicRows,topologyKeys)||!same(publicRows.count,[4,5,2])||
  !dense(raw.vertices,4)||!dense(raw.edges,5)||!dense(raw.faces,2)||!dense(raw.loops,6)||!dense(raw.triangles,2))return null
 const vertices=raw.vertices.map(v=>{if(!dense(v.co,3)||v.hide!==false||typeof v.select!=='boolean')throw Error('vertex');return v.co.map(actualScalar)})
 const edges=raw.edges.map(e=>{if(!ids(e.v,4,2)||e.hide!==false||typeof e.select!=='boolean')throw Error('edge');return e.v})
 const faces=raw.faces.map(f=>{if(!ids(f.v,4,3)||f.hide!==false||typeof f.select!=='boolean')throw Error('face');return f.v})
 if(new Set(edges.map(edgeKey)).size!==5||new Set(faces.map(x=>sort(x).join(':'))).size!==2||!raw.triangles.every((t,i)=>same(t,[...faces[i],i])))return null
 const edgeIds=new Map(edges.map((e,i)=>[edgeKey(e),i]))
 if(!raw.faces.every((f,i)=>f.loopStart===3*i&&f.loopTotal===3&&f.v.every((v,j)=>same(raw.loops[3*i+j],[v,edgeIds.get(edgeKey([v,f.v[(j+1)%3]]))]))))return null
 // First measured singleton fixture: raw coordinates are EXACTLY the
 // published numeric positions. A real display_bits rounded value that differs
 // from raw is deliberately withheld until a separate trusted projection
 // schema/actual producer test. This is not JS reproduction of round(.,7).
 const expected={count:[4,5,2],vertices,edges,faces,hidden:{v:[],e:[],f:[]},tri:raw.triangles}
 if(!same(expected,publicRows))return null
 return publicRows // returned actual indexed public rows, never synthesized
}
const certKeys=['schema','object','mesh','sourceDigest','sourceArchiveSha256','runtime','request','counts','pairs','changedPairs','wouldWrite','nativeStatus','selectedDomains','nativeEditAfter','afterDigest','publicationAuthorized']
const pairKeys=['sourceFaces','vertices','oldDiagonal','actualDiagonal','changed','oldFaceKeys','newFaceKeys']
const indexedKeys=['edges','faces','loops','mesh','ownershipDigest','pairs','storedSelection','triangles','verticesRaw']
const indexedPairKeys=['afterFaces','beforeFaces','newEdge','oldEdge']
const domains={v:[0,1,2,3],e:[0,1,2,3,4],f:[0,1]}
const selectedDomain=(m,live=false)=>Object.fromEntries([['v',live?m.verts:m.vertices],['e',m.edges],['f',m.faces]].map(([k,rows])=>[k,rows.flatMap((r,i)=>r.select===true?[i]:[])]))
function actualIndexProjection(c,raw,edit,publicAfter){
 const ed=c.nativeEditAfter
 if(!keys(ed,['domains','activeFace','history'])||!same(c.selectedDomains,domains)||!same(ed.domains,domains)||
  !same(selectedDomain(raw),domains)||!dense(edit?.verts,4)||!dense(edit.edges,5)||!dense(edit.faces,2)||
  !same(selectedDomain(edit,true),domains)||!['verts','edges','faces'].every(k=>edit[k].every((r,i)=>r.id===i&&r.select===true&&r.hide===false))||
  !same(edit.activeFace,ed.activeFace)||!same(edit.selectHistory,ed.history)||
  !edit.verts.every((r,i)=>same(r.co,raw.vertices[i].co))||
  !edit.edges.every(e=>ids(e.v,4,2))||!same(edit.edges.map(e=>edgeKey(e.v)).sort(),raw.edges.map(e=>edgeKey(e.v)).sort())||
  !edit.faces.every(f=>ids(f.v,4,3)))return null
 const persisted=new Map(publicAfter.faces.map((f,i)=>[faceKey(f),i]))
 const map=edit.faces.map(f=>persisted.get(faceKey(f.v)))
 if(!ids(map,2,2)||!same(sort(ed.domains.f.map(i=>map[i])),c.selectedDomains.f))return null
 if(!(ed.activeFace===null||ed.domains.f.includes(ed.activeFace))||!Array.isArray(ed.history)||!dense(ed.history,ed.history.length)||ed.history.length>2||
    !ed.history.every(h=>dense(h,2)&&h[0]==='f'&&ed.domains.f.includes(h[1]))||new Set(ed.history.map(h=>h[1])).size!==ed.history.length)return null
 return {selectedAfter:c.selectedDomains.f,activeAfter:ed.activeFace===null?null:map[ed.activeFace],historyAfter:ed.history.map(h=>map[h[1]])}
}
// Entire input is host-private. Any future caller must close over independently
// verified source/worker/focus and actual native/typed candidate result. A
// permissive qualifier is a test mock, not admissible production authority.
function storedMatches(stored,c,selection){
 return keys(stored,['activeFace','domains','history'])&&same(stored.domains,c.selectedDomains)&&stored.activeFace===selection.activeAfter&&
  same(stored.history,selection.historyAfter.map(i=>['f',i]))
}
function verifyIndexedWitness(w,c,raw,after,stored,ownerDigest){
 if(!keys(w,indexedKeys)||w.mesh!==c.mesh||w.ownershipDigest!==ownerDigest||!same(w.verticesRaw,raw.vertices.map(v=>v.co))||
  !same(w.edges,after.edges)||!same(w.faces,after.faces)||!same(w.loops,raw.loops)||!same(w.triangles,after.tri)||!same(w.storedSelection,stored)||
  !dense(w.pairs,1))return null
 const p=w.pairs[0],cert=c.pairs[0]
 // Native independently reopened witness supplies actual indexed face IDs,
 // not canonical face rows. The UI projection uses these exact serialized
 // output rows, and independently tests their winding against native cert.
 if(!keys(p,indexedPairKeys)||!same(p.beforeFaces,cert.sourceFaces)||!same(p.oldEdge,cert.oldDiagonal)||!same(p.newEdge,cert.actualDiagonal)||
  !ids(p.afterFaces,2,2)||!same(p.afterFaces,[0,1])||
  !same(faceKeys(p.afterFaces.map(i=>after.faces[i])),faceKeys(cert.newFaceKeys)))return null
 return p
}
export function createBeautifyPublicProjectionDraft({qualified=()=>false}={}){
 const issued=new WeakSet(),used=new WeakSet()
 function prepare(input){try{
  if(typeof qualified!=='function')return null
  const x=copy(input)
  if(!keys(x,['object','revision','sequence','nativeVersion','buildHash','request','sourceDigest','ownershipDigest','sourceArchiveSha256','candidateArchiveSha256','disposition','certificate','beforeRaw','afterRaw','editAfter','beforeTopology','afterTopology','actualIndexedWitness','storedSelection']))return null
  const {object,revision,sequence,nativeVersion,buildHash,request,sourceDigest,ownershipDigest,sourceArchiveSha256,candidateArchiveSha256,disposition,certificate:c,beforeRaw,afterRaw,editAfter,beforeTopology,afterTopology,actualIndexedWitness,storedSelection}=x
  const runtime=nativeVersion==='4.3.2'&&buildHash===null?'4.3.2/Unknown':nativeVersion==='5.3.1'&&buildHash==='6dba84d904e6'?'5.3.1/6dba84d904e6':null
  if(!runtime||!text(object)||!nat(revision)||!nat(sequence)||sequence===0||!sha(sourceDigest)||!sha(ownershipDigest)||ownershipDigest===sourceDigest||!sha(sourceArchiveSha256)||
   !keys(request,['mode','ids','activeFace','angle'])||request.mode!=='f'||request.angle!=='DEFAULT_180'||!ids(request.ids,2,2)||request.activeFace!==request.ids.at(-1)||
   !keys(c,certKeys)||c.schema!==(c.wouldWrite===true?'BEAUTIFY_STOCK_CERT_V1':'BEAUTIFY_IN_MEMORY_ONLY_V1')||c.object!==object||!text(c.mesh)||c.sourceDigest!==sourceDigest||c.sourceArchiveSha256!==sourceArchiveSha256||
   c.runtime!==runtime||!same(c.request,request)||!same(c.counts,[4,5,2,6])||!dense(c.pairs,1)||!same(c.nativeStatus,['FINISHED'])||
   typeof c.wouldWrite!=='boolean'||c.changedPairs!==(c.wouldWrite?1:0)||!sha(c.afterDigest)||c.publicationAuthorized!==false||
   (c.wouldWrite?(!sha(candidateArchiveSha256)||sourceArchiveSha256===candidateArchiveSha256||c.afterDigest===sourceDigest||disposition!=='PRIVATE_CANDIDATE_VERIFIED'):
       (candidateArchiveSha256!==null||actualIndexedWitness!==null||disposition!=='DISCARDED_NO_WRITE')))return null
  // beforeRaw/afterRaw here are the actual target raw Mesh projections, not
  // whole project. Their identity and whole-project digest are separately
  // verified by the trusted native adapter, not inferred from these rows.
  const before=verifiedProjection(beforeRaw,beforeTopology,c.mesh),after=verifiedProjection(afterRaw,afterTopology,c.mesh)
  if(!before||!after||!same(before.vertices,after.vertices)||!same(beforeRaw.vertices.map(r=>r.co),afterRaw.vertices.map(r=>r.co)))return null
  const p=c.pairs[0]
  if(!keys(p,pairKeys)||!ids(p.sourceFaces,2,2)||!setSame(p.sourceFaces,request.ids)||!ids(p.vertices,4,4)||
   !ids(p.oldDiagonal,4,2)||!ids(p.actualDiagonal,4,2)||p.changed!==c.wouldWrite||
   !dense(p.oldFaceKeys,2)||!p.oldFaceKeys.every(f=>ids(f,4,3))||!dense(p.newFaceKeys,2)||!p.newFaceKeys.every(f=>ids(f,4,3))||
   !same(faceKeys(p.oldFaceKeys),faceKeys(before.faces))||!same(faceKeys(p.newFaceKeys),faceKeys(after.faces))||!border(before.faces)||!same(border(before.faces),border(after.faces)))return null
  const shared=f=>f[0].filter(i=>f[1].includes(i))
  if(!ids(shared(before.faces),4,2)||!ids(shared(after.faces),4,2)||!setSame(shared(before.faces),p.oldDiagonal)||!setSame(shared(after.faces),p.actualDiagonal))return null
  const old=edgeKey(p.oldDiagonal),next=edgeKey(p.actualDiagonal),a=before.edges.map(edgeKey),b=after.edges.map(edgeKey)
  if(!a.includes(old)||!b.includes(next)||!same(a.filter(k=>k!==old).sort(),b.filter(k=>k!==next).sort())||
   (c.wouldWrite?(old===next||a.includes(next)||b.includes(old)||new Set([...p.oldDiagonal,...p.actualDiagonal]).size!==4):(old!==next||!same(before,after))))return null
  const selection=actualIndexProjection(c,afterRaw,editAfter,after)
  if(!selection||!storedMatches(storedSelection,c,selection))return null
  const indexedPair=c.wouldWrite?verifyIndexedWitness(actualIndexedWitness,c,afterRaw,after,storedSelection,ownershipDigest):null
  if(c.wouldWrite&&!indexedPair)return null
  // Mandatory host attestation includes measured native verification, source
  // lease, actual private candidate SHA/disposal and complete raw/public
  // before/after project scope (not a test-only bool in data).
  if(qualified(x)!==true)return null
  const pairs=c.wouldWrite?[{beforeFaces:indexedPair.beforeFaces,oldEdge:indexedPair.oldEdge,newEdge:indexedPair.newEdge,afterFaces:indexedPair.afterFaces.map(i=>after.faces[i])}]:[]
  const draft=copy({object,revision,sequence,nativeVersion,buildHash,nativeStatus:'FINISHED',changed:c.wouldWrite,sourceDigest,ownershipDigest,
   expectedDigest:c.afterDigest,selection:request,afterTopology:after,pairs,...selection})
  issued.add(draft);return draft // host may now issue exact actual scoped proof or no-op
 }catch{return null}}
 function finalize(draft,proof){
  if(!issued.has(draft)||used.has(draft))return null
  used.add(draft)
  if(draft.changed?!sha(proof):proof!==null)return null
  return copy({...draft,proof})
 }
 return Object.freeze({prepare,finalize})
}

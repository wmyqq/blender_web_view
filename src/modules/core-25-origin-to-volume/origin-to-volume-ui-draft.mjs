// CORE25 local UI proposal ONLY. No importers, no HTTP/native dispatch, no
// production enablement. Actual native leaf/proof schemas and dual-runtime
// certification are prerequisites. Exact mathematical checks validate a
// received witness; they never generate or write proposed geometry.
import {float32Bits,float32FromBits,validateGeometryOriginMeshMetadata} from '../geometry-origin/geometry-origin-contract.mjs'
import {validateAutoSmoothCapability,validateAutoSmoothContextMetadata,validateAutoSmoothSourceMetadata} from '../core-21-auto-smooth/auto-smooth-contract.mjs'
export const volumeDraftIdentity=Object.freeze({op:'origin_to_volume',target:'ORIGIN_CENTER_OF_VOLUME',kind:'ORIGIN_VOLUME_MOVE',centerSource:'VOLUME',menuOrdinal:5,
  label:'原点到质心（体积）',english:'Origin to Center of Mass (Volume)',searchId:'origin-to-volume',shortcut:null,
  preflight:'/api/preflight-origin-to-volume',cancel:'/api/cancel-origin-to-volume',receipt:'objectOriginToVolume'})
const I=volumeDraftIdentity
const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
const keys=(o,k)=>obj(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x))
const has=(o,k)=>obj(o)&&k.every(x=>Object.hasOwn(o,x))
const dense=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)).every(Boolean)
const name=s=>typeof s==='string'&&s.length>=1&&s.length<=256&&[...s].every(c=>{const n=c.codePointAt(0);return n>=32&&!(n>=127&&n<=159)&&!(n>=0xd800&&n<=0xdfff)})
const rev=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER
const seq=n=>Number.isSafeInteger(n)&&n>0
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const same=(a,b)=>Array.isArray(a)||Array.isArray(b)?Array.isArray(a)&&Array.isArray(b)&&dense(a,b.length)&&dense(b,b.length)&&a.every((v,i)=>same(v,b[i])):
 obj(a)||obj(b)?obj(a)&&obj(b)&&keys(a,Object.keys(b))&&Object.keys(a).every(k=>same(a[k],b[k])):Object.is(a,b)
const pick=(o,k)=>Object.fromEntries(k.map(x=>[x,o[x]]))
function copy(v){let cells=0;const walk=(x,d)=>{if(++cells>2000000||d>32)throw Error('Volume stable display budget');if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x))return x;if(Array.isArray(x)&&x.length<=120000&&dense(x,x.length))return Object.freeze(x.map(y=>walk(y,d+1)));if(obj(x))return Object.freeze(Object.fromEntries(Object.entries(x).map(([k,y])=>[k,walk(y,d+1)])));throw Error('Invalid Volume JSON witness')};return walk(v,0)}
const bzero='00000000',bone=float32Bits(1),zero=[bzero,bzero,bzero],one=[bone,bone,bone]
const runtime=(version,build)=>same(version,[4,3,2])&&build===null||same(version,[5,3,1])&&build==='6dba84d904e6'
const counts=(n,family)=>same(n,[4,6,4])&&family==='TETRAHEDRON'||same(n,[5,9,6])&&family==='SQUARE_PYRAMID'
const shapeFamilies=['TETRAHEDRON','SQUARE_PYRAMID']
const archive=a=>keys(a,['active','selected'])&&(a.active===null||name(a.active))&&Array.isArray(a.selected)&&a.selected.length<=4096&&dense(a.selected,a.selected.length)&&a.selected.every(name)&&new Set(a.selected).size===a.selected.length
const bitValue=(b,limit,spatial=true)=>{const n=float32FromBits(b);return n!==null&&Math.abs(n)<=limit&&(!spatial||!Object.is(n,-0)&&(n===0||Math.abs(n)>=2**-126))?n:null}
const rawVec=(b,n,limit,spatial=true)=>dense(b,n)&&b.every(x=>bitValue(x,limit,spatial)!==null)
const rawRows=(b,n,limit)=>dense(b,n)&&b.every(x=>rawVec(x,3,limit))
const wire=(a,b)=>dense(a,b.length)&&a.every((v,i)=>typeof v==='number'&&Number.isFinite(v)&&v===b[i])
const tr=[3,7,11],basis=[0,1,2,4,5,6,8,9,10,12,13,14,15],identity=[1,0,0,0,1,0,0,0,1,0,0,0,1].map(float32Bits)
function units(b){const n=float32FromBits(b);if(n===null)throw Error('Volume f32');const x=parseInt(b.slice(6,8)+b.slice(4,6)+b.slice(2,4)+b.slice(0,2),16),e=x>>>23&255,f=x&0x7fffff;const v=e===0?BigInt(f):BigInt(0x800000|f)<<BigInt(e-1);return x>>>31?-v:v}
function rounded(b){let n=units(b)*10000000n,neg=n<0n;if(neg)n=-n;const d=1n<<149n;let q=n/d,r=n%d;if(r*2n>d||r*2n===d&&(q&1n))q++;return Number(neg?-q:q)/1e7}
const decode=b=>b.map(float32FromBits)
const world=(p,t)=>p.map(r=>r.map((x,j)=>float32Bits(Math.fround(float32FromBits(x)+float32FromBits(t[j])))))
const flagKeys=['use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto']
const contextKeys=['block','nativeVersion','buildHash','pivot','flags','centerSource','cursor']
const metaKeys=['block','actionBlock','mesh','count','witnessCells','positionsBits','transform','protectedDigest','ownershipDigest','worldBits','shellFamily']
function context(v,certified){if(!keys(v,contextKeys)||v.block!==null||v.centerSource!==I.centerSource||!runtime(v.nativeVersion,v.buildHash)||!certified.some(x=>same(x.version,v.nativeVersion)&&x.buildHash===v.buildHash)||!['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'].includes(v.pivot)||!keys(v.flags,flagKeys)||!flagKeys.every(x=>v.flags[x]===false))return null;const c=v.cursor;if(!keys(c,['mode','location','locationBits','matrixBits','eulerBits','quaternionBits','axisAngleBits'])||!['XYZ','XZY','YXZ','YZX','ZXY','ZYX','QUATERNION','AXIS_ANGLE'].includes(c.mode)||!rawVec(c.locationBits,3,1000,false)||!rawVec(c.matrixBits,16,1000000,false)||!rawVec(c.eulerBits,3,1000000,false)||!rawVec(c.quaternionBits,4,1000000,false)||!rawVec(c.axisAngleBits,4,1000000,false)||!wire(c.location,decode(c.locationBits))||!same(tr.map(i=>c.matrixBits[i]),c.locationBits)||!wire(decode(c.matrixBits).slice(12),[0,0,0,1]))return null;return copy(v)}
function meta(v,after=false){if(!keys(v,metaKeys)||v.block!==null||(!after?v.actionBlock!==null:typeof v.actionBlock!=='string'||!v.actionBlock.trim())||!counts(v.count,v.shellFamily)||!Number.isSafeInteger(v.witnessCells)||v.witnessCells<v.count.reduce((a,b)=>a+b,3*v.count[2])||!shapeFamilies.includes(v.shellFamily)||!sha(v.ownershipDigest))return null;const shared=validateGeometryOriginMeshMetadata(pick(v,metaKeys.filter(k=>!['shellFamily','ownershipDigest','worldBits'].includes(k))));if(!shared)return null;const t=shared.transform;if(t.rotationMode!=='XYZ'||!same(t.eulerBits,zero)||!same(t.scaleBits,one)||!same(basis.map(i=>t.matrixBits[i]),identity)||!same(tr.map(i=>t.matrixBits[i]),t.originBits)||!rawVec(t.originBits,3,1000)||!rawRows(v.positionsBits,v.count[0],1000)||!rawRows(v.worldBits,v.count[0],2000)||!same(world(v.positionsBits,t.originBits),v.worldBits))return null;return copy(v)}
const idx=(n,x)=>Number.isSafeInteger(x)&&0<=x&&x<n
const edge=(i,j)=>i<j?`${i}:${j}`:`${j}:${i}`
function topology(m,n){if(!dense(m.edges,n[1])||!dense(m.faces,n[2])||!dense(m.tri,n[2])||!keys(m.hidden,['v','e','f'])||!['v','e','f'].every((k,i)=>Array.isArray(m.hidden[k])&&dense(m.hidden[k],m.hidden[k].length)&&m.hidden[k].every((v,j)=>idx(n[i],v)&&(!j||v>m.hidden[k][j-1]))))return null;
 const e=new Set(),f=new Set(),uses=new Map();for(const row of m.edges){if(!dense(row,2)||!row.every(x=>idx(n[0],x))||row[0]===row[1]||e.has(edge(...row)))return null;e.add(edge(...row))}
 for(let k=0;k<m.faces.length;k++){const row=m.faces[k];if(!dense(row,3)||!row.every(x=>idx(n[0],x))||new Set(row).size!==3||!same(m.tri[k],[...row,k]))return null;const q=[...row].sort((a,b)=>a-b).join(':');if(f.has(q))return null;f.add(q);for(let j=0;j<3;j++){const a=row[j],b=row[(j+1)%3],key=edge(a,b);if(!e.has(key))return null;const r=uses.get(key)??[];r.push(a<b?1:-1);uses.set(key,r)}}
 if(uses.size!==e.size||[...uses.values()].some(r=>r.length!==2||r[0]+r[1]!==0)||new Set(m.faces.flat()).size!==n[0])return null;return copy(pick(m,['edges','faces','hidden']))}
// Independent exact topology/convex shape certificate from actual received
// native raw positions. This admits neither generic manifold nor an arbitrary
// five-vertex convex shell; it does not predict native f32 source stages.
function shapeMatches(n,t){try{const P=n.positionsBits.map(r=>r.map(units)),sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0n),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];let sign=0;
 for(const face of t.faces){const [a,b,c]=face.map(i=>P[i]),normal=cross(sub(b,a),sub(c,a));if(!normal.some(x=>x!==0n))return false;const strict=new Set(P.flatMap((p,i)=>{if(face.includes(i))return [];const v=dot(normal,sub(p,a));return v===0n?[]:[v>0n?1:-1]}));if(strict.size!==1)return false;const q=[...strict][0];if(sign&&q!==sign)return false;sign=q}
 if(n.shellFamily==='TETRAHEDRON')return P.length===4&&t.faces.length===4;
 let bases=0;for(let apex=0;apex<5;apex++){
  const bottom=t.faces.filter(f=>!f.includes(apex)),sides=t.faces.filter(f=>f.includes(apex));if(bottom.length!==2||sides.length!==4||new Set(bottom.flat()).size!==4)continue;
  const uses=new Map();for(const f of bottom)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3],k=edge(a,b),r=uses.get(k)??[];r.push([a,b]);uses.set(k,r)}
  const boundary=[...uses.values()].filter(x=>x.length===1).map(x=>x[0]),diagonal=[...uses.values()].filter(x=>x.length===2);if(boundary.length!==4||diagonal.length!==1||!same(diagonal[0][0],[...diagonal[0][1]].reverse())||uses.size!==5)continue;
  const next=new Map(boundary),start=boundary[0][0],cycle=[start];for(let i=0;i<3;i++)cycle.push(next.get(cycle.at(-1)));if(new Set(cycle).size!==4||cycle.some(x=>!idx(5,x)||x===apex)||next.get(cycle.at(-1))!==start)continue;
  const [a,b,c]=bottom[0].map(i=>P[i]),normal=cross(sub(b,a),sub(c,a));if(cycle.some(i=>dot(normal,sub(P[i],a))!==0n)||dot(normal,sub(P[apex],a))===0n)continue;
  const E=cycle.map((u,i)=>sub(P[cycle[(i+1)%4]],P[u])),L=E.map(e=>dot(e,e));if(!L[0]||L.some(x=>x!==L[0])||E.some((e,i)=>dot(e,E[(i+1)%4])!==0n||cycle.some((v,j)=>j!==i&&j!==(i+1)%4&&dot(normal,cross(e,sub(P[v],P[cycle[i]])))<=0n)))continue;
  const required=new Set(cycle.map((u,i)=>[apex,u,cycle[(i+1)%4]].sort((a,b)=>a-b).join(':')));if(sides.some(f=>!required.has([...f].sort((a,b)=>a-b).join(':'))))continue;bases++;
 }return bases===1;
 }catch{return false}}
const stableSource=['name','count','editable','edges','faces','hidden','tri','rotation','scale','dimensions','transformLocks','objectHidden','meshUsers','sharedObjectTransform','mirror','vertexGroupInfo','uvInfo','uvRoleInfo','materialSlotInfo','materialColors','sharpEdges','seamEdges','faceMaterialKeys','modifiers','modifierInfo','edgeFaceCounts','nonManifoldEdges','looseGeometry','evaluated']
const stableTop=['timeline','objectSelection','transformPivot','sceneCamera','layout','objects','context']
// Exact 13 peer proof receipts from the pinned CORE24 backend. Additional
// operation-specific response payloads are likewise incompatible. An unknown
// top-level extension is not implicitly ordinary metadata: re-audit and add
// it explicitly if the eventual Volume backend shape genuinely evolves.
export const volumePeerReceiptKeys=Object.freeze(['collapseWire','deleteEdgeLoop','subdivideWire','extrudeVertex','objectDeletion','objectKeepOffset','objectIndividualSnap','objectActiveSnap','objectGeometryOrigin','objectAutoSmooth','objectAutoSmoothAngle','objectOriginToGeometry','objectOriginToSurface'])
const otherReceiptKeys=Object.freeze(['objectShading','individualInset','shrinkFatten','bisect','extrudeNormals','planarizeFaces','splitNonplanar','deleteLoose','degenerateDissolve','solidifyFaces','spinWire','outset','individualExtrude','vertexBevel','gridFill','knifeFoldedPathResult','knifePathResult','knifeResult','toSphere','proportionalMove','materialSlotCreateBind','materialSlotBind','materialSlotEmptyAdd','materialSlotLinkMode','materialSlotMove','materialSlotRename','materialSlotRemove','materialSlotAttach','materialSlotColor','materialSlotCreate','materialSlotAssign','materialSlotActivate','uvReset','uvPin','uvRename','uvAverage','uvPack','uvActivate','uvCreate','uvUnwrap'])
const commitTopKeys=new Set([...stableTop,'version','buildHash','scene','frame','revision','mesh','originToVolumeEnabled','originToVolumeContext',I.receipt,
 'objectKeepOffsetContext','objectIndividualSnapContext','objectActiveSnapContext','geometryOriginContext','originToGeometryContext','originToSurfaceContext','objectAutoSmoothCapability','objectAutoSmoothContext','cursorOriginReset',
 'collapseWireEnabled','deleteEdgeLoopEnabled','subdivideWireEnabled','extrudeVertexEnabled','objectDeleteEnabled','materialPreserveEnabled','objectShadeEnabled','objectKeepOffsetEnabled','objectIndividualSnapEnabled','objectActiveSnapEnabled','geometryOriginEnabled','objectAutoSmoothEnabled','objectAutoSmoothAngleEnabled','originToGeometryEnabled','originToSurfaceEnabled','undo','redo','cursor','history','lastAdd'])
const volumeOnlyResult=r=>obj(r)&&Object.hasOwn(r,I.receipt)&&![...volumePeerReceiptKeys,...otherReceiptKeys].some(k=>Object.hasOwn(r,k))&&Object.keys(r).every(k=>commitTopKeys.has(k))
// Pinned worker.py visible_mesh_diagnostics L2115–2135: a native edge is
// visible iff neither the edge nor an endpoint is hidden. Closed contiguous
// original shell => exactly two link faces on visible edges; null otherwise.
// Hidden faces do not affect link-face counts; no isolated verts/wires or
// all-boundary faces can exist on this complete consistently wound shell.
function closedDiagnostics(m,t){const hiddenV=new Set(t.hidden.v),hiddenE=new Set(t.hidden.e);
 return dense(m.edgeFaceCounts,t.edges.length)&&t.edges.every((e,i)=>Object.is(m.edgeFaceCounts[i],hiddenE.has(i)||e.some(v=>hiddenV.has(v))?null:2))&&
 dense(m.nonManifoldEdges,0)&&keys(m.looseGeometry,['v','e','f'])&&['v','e','f'].every(k=>dense(m.looseGeometry[k],0))}

// CORE24 publicRows is the exact stable ordinary object projection. Unlike
// indiscriminately dropping other row data, retain and compare *every* extra
// field except these three explicitly typed native peer-gate member hints.
const publicRows=['name','kind','collections','parent','hidden','viewportHidden','viewportGloballyHidden','renderHidden','renderVisibilityEditable','selectableInView','inspection','count','editable']
const peerFields=Object.freeze([
 ['keepOffset','objectKeepOffsetEnabled','objectKeepOffsetContext'],
 ['individualSnap','objectIndividualSnapEnabled','objectIndividualSnapContext'],
 ['activeSnap','objectActiveSnapEnabled','objectActiveSnapContext']])
const rowPeerKeys=new Set(peerFields.map(x=>x[0]));
const peerMetaKeys=['block','origin','originBits','matrix','matrixBits','witnessCells'];
function peerMember(v,row,transform=null){
 if(!keys(v,peerMetaKeys))return false;
 if(v.block!==null)return typeof v.block==='string'&&!!v.block.trim()&&peerMetaKeys.slice(1).every(k=>v[k]===null);
 // All three pinned worker helpers include V+E+F+loops in witnessCells.
 // Only the exact Volume target has known original triangle faces: add 3F.
 // Do not infer n-gon loop counts for unrelated object rows.
 if(row.kind!=='MESH'||!dense(row.count,3)||!row.count.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=120000)||!Number.isSafeInteger(v.witnessCells)||v.witnessCells<row.count.reduce((s,x)=>s+x,transform?3*row.count[2]:0)||v.witnessCells>120000||!rawVec(v.originBits,3,1000,false)||!rawVec(v.matrixBits,16,1000000,false)||!wire(v.origin,decode(v.originBits))||!wire(v.matrix,decode(v.matrixBits))||!same(tr.map(i=>v.matrixBits[i]),v.originBits)||!wire(v.matrix.slice(12),[0,0,0,1]))return false;
 const m=v.matrix,det=m[0]*(m[5]*m[10]-m[6]*m[9])-m[1]*(m[4]*m[10]-m[6]*m[8])+m[2]*(m[4]*m[9]-m[5]*m[8]);
 if(!Number.isFinite(det)||det<=1e-8)return false;
 return !transform||(same(v.originBits,transform.originBits)&&same(v.matrixBits,transform.matrixBits)&&wire(v.origin,transform.origin)&&wire(v.matrix,transform.matrix));
}
function peerContext(v,c){
 if(!keys(v,['block','pivot','flags','cursor','cursorBits']))return false;
 if(v.block!==null&&(typeof v.block!=='string'||!v.block.trim()))return false;
 if(v.pivot!==null&&v.pivot!==c.pivot||v.flags!==null&&!same(v.flags,c.flags))return false;
 if(v.cursor===null||v.cursorBits===null){if(v.block===null||v.cursor!==null||v.cursorBits!==null)return false;}
 else if(!rawVec(v.cursorBits,3,1000,false)||!wire(v.cursor,decode(v.cursorBits))||!same(v.cursorBits,c.cursor.locationBits)||!wire(v.cursor,c.cursor.location))return false;
 return v.block!==null||v.pivot===c.pivot&&same(v.flags,c.flags)&&v.cursor!==null;
}
function peerPublication(state,rows,target,c,n){const publication={};for(const [field,gate,ctx]of peerFields){
 const hasGate=Object.hasOwn(state,gate);
 const enabled=hasGate?state[gate]:null;
 // null is an internal absence sentinel only; an explicitly published gate
 // must be boolean. Never reinterpret a malformed capability as absent.
 if(hasGate&&typeof enabled!=='boolean')return null;
 if(enabled!==true){if(Object.hasOwn(state,ctx)||rows.some(row=>Object.hasOwn(row,field)))return null;publication[field]={enabled,context:null};continue;}
 if(!peerContext(state[ctx],c)||field==='keepOffset'&&state[ctx].block===null&&c.pivot!=='MEDIAN_POINT'||!rows.every(row=>Object.hasOwn(row,field)&&peerMember(row[field],row,row.name===target?n.transform:null)&&(state[ctx].block===null||row[field].block!==null)))return null;
 publication[field]={enabled:true,context:state[ctx]};
 }return copy(publication)}
// The target's genuine CORE21 first-add hint includes native local geometry
// and pose. Capture it (including capability and scope) before approval, rather
// than treating the post-write digest as mutable generic display metadata.
const stockBlock=x=>typeof x==='string'&&x.trim().length>0&&x.length<=4096
function stockPublication(s,m,c,n){
 const gate=Object.hasOwn(s,'objectAutoSmoothEnabled')?s.objectAutoSmoothEnabled:null,hasGate=Object.hasOwn(s,'objectAutoSmoothEnabled')
 const fields=[Object.hasOwn(s,'objectAutoSmoothCapability'),Object.hasOwn(s,'objectAutoSmoothContext'),Object.hasOwn(m,'objectAutoSmooth')]
 if(hasGate&&typeof gate!=='boolean')return null
 if(gate!==true)return fields.some(Boolean)?null:copy({gate,capability:null,context:null,member:null})
 if(!fields.every(Boolean))return null
 const capability=s.objectAutoSmoothCapability,ctx=s.objectAutoSmoothContext,member=m.objectAutoSmooth
 const cap=validateAutoSmoothCapability(capability),parsed=validateAutoSmoothContextMetadata(ctx),healthy=validateAutoSmoothSourceMetadata(member)
 if(cap){if(!same(cap.nativeVersion,c.nativeVersion)||cap.buildHash!==c.buildHash)return null}
 else if(!keys(capability,['block'])||!stockBlock(capability.block)||!same(ctx,{block:'Unsupported native stock context'}))return null
 if(parsed){
  const expected={block:null,scene:s.scene,frame:s.frame,subframe:s.timeline.subframe,pivot:c.pivot,flags:c.flags,cursor:c.cursor,archivedSelection:s.objectSelection}
  if(!cap||!same(parsed,expected))return null
 }else if(!keys(ctx,['block'])||!stockBlock(ctx.block))return null
 if(healthy){
  if(!cap||!parsed||healthy.mesh!==n.mesh||!same(healthy.count,n.count)||healthy.loopCount!==3*n.count[2]||healthy.faceCount!==n.count[2])return null
 }else if(!keys(member,['block','canAdd'])||!stockBlock(member.block)||member.canAdd!==false)return null
 return copy({gate,capability,context:ctx,member})
}
const stockPair=v=>keys(v,['before','afterExpected'])&&sha(v.before)&&sha(v.afterExpected)&&v.before!==v.afterExpected
function stockPlanMatches(p,stock){
 const member=stock?.member
 return member?.block===null?stockPair(p.stockTopology)&&p.stockTopology.before===member.topologyDigest:p.stockTopology===null
}
function stockReceipt(before,after,p){
 if(!before||!after||!same(pick(before,['gate','capability','context']),pick(after,['gate','capability','context']))||!stockPlanMatches(p,before))return false
 const x=before.member,y=after.member
 if(x?.block!==null||!x)return same(x,y)
 if(!y||y.block!==null||!stockPair(p.stockTopology)||y.topologyDigest!==p.stockTopology.afterExpected)return false
 // These are the same two typed CORE21 post-capture digests that the existing
 // real adapter already permits to change with pose/local coordinates.
 // topologyDigest is not ignored: it must equal the frozen native plan.
 const stable=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!['sourceDigest','protectedDigest','topologyDigest'].includes(k)))
 return same(stable(x),stable(y))
}
function stableReceipt(before,after,p,nativeAdapter,beforeWitness){try{
 if(!same(before.stable.source,after.stable.source)||!same(before.peerPublication,after.peerPublication)||!stockReceipt(before.stockPublication,after.stockPublication,p))return false;
 const A=before.stable.top,B=after.stable.top;
 if(!same(pick(A,stableTop.filter(k=>k!=='objects')),pick(B,stableTop.filter(k=>k!=='objects')))||!dense(A.objects,B.objects.length))return false;
 for(let i=0;i<A.objects.length;i++){
  const a=A.objects[i],b=B.objects[i];
  if(!has(a,publicRows)||!has(b,publicRows)||!same(pick(a,publicRows),pick(b,publicRows)))return false;
  if(a.name!==p.object){if(!same(a,b))return false;continue;}
  // Exactly the named target, all ordinary and unknown extra row fields exact.
  const other=o=>Object.fromEntries(Object.entries(o).filter(([k])=>!rowPeerKeys.has(k)));
  if(!same(other(a),other(b)))return false;
  for(const [field,gate,ctx]of peerFields){
   if(Object.hasOwn(a,field)!==Object.hasOwn(b,field))return false;
   if(!Object.hasOwn(a,field))continue;
   const x=a[field],y=b[field],context=before.peerPublication[field].context;
   if(!peerMember(x,a,p.transformBefore)||!peerMember(y,b,p.transformAfterExpected)||x.block!==y.block||x.witnessCells!==y.witnessCells)return false;
   // Blocked hints must remain wholly unchanged; eligibility transitions are
   // not a permitted UI guess. Approved hints must report the *actual* two
   // transforms above; no assumed equality to Volume's own witnessCells.
   if(x.block!==null&&!same(x,y))return false;
   // A future real adapter must independently attest exact typed peer
   // re-read from actual backend/result, not merely echo planned coordinates.
   const transition=copy({field,gate,contextField:ctx,context,before:x,after:y,object:p.object});
   if(nativeAdapter.validatePeerReadback(transition,p,beforeWitness)!==true)return false;
  }
 }
 return true;
 }catch{return false}}
function snapshot(s,a,after,certified){try{
 if(!has(s,[...stableTop,'version','buildHash','scene','frame','revision','mesh','originToVolumeEnabled','originToVolumeContext'])||s.originToVolumeEnabled!==true||!rev(s.revision)||!name(s.scene)||!Number.isSafeInteger(s.frame)||s.timeline?.frame!==s.frame||!Number.isFinite(s.timeline?.subframe)||Math.fround(s.timeline.subframe)!==s.timeline.subframe||s.timeline.subframe<0||s.timeline.subframe>1||!archive(s.objectSelection)||!Array.isArray(s.layout)||s.layout.length>4096||!(s.sceneCamera===null||obj(s.sceneCamera))||!Array.isArray(s.context)||s.context.length>24)return null;
 const c=context(s.originToVolumeContext,certified),m=s.mesh,n=meta(m?.originToVolume,after);if(!c||!n||s.version!==c.nativeVersion.join('.')||s.buildHash!==c.buildHash||!keys(s.transformPivot,['mode','cursorWorld'])||s.transformPivot.mode!==c.pivot||!wire(s.transformPivot.cursorWorld,c.cursor.location))return null;
 if(!has(m,[...stableSource,'vertices','position','matrix','originToVolume'])||m.name!==a||m.editable!==true||m.objectHidden!==false||m.meshUsers!==1||m.sharedObjectTransform!==false||m.mirror!==false||m.evaluated!==null||!dense(m.modifiers,0)||!dense(m.modifierInfo,0)||!same(m.count,n.count)||!wire(m.rotation,[0,0,0])||!wire(m.scale,[1,1,1])||!keys(m.transformLocks,['position','rotation','scale'])||!Object.values(m.transformLocks).every(x=>same(x,[false,false,false]))||!wire(m.position,n.transform.origin)||!wire(m.matrix,n.transform.matrix)||!dense(m.vertices,n.count[0])||!m.vertices.every((v,i)=>wire(v,n.positionsBits[i].map(rounded))))return null;
 if(new Set(n.positionsBits.map(x=>x.join(':'))).size!==n.count[0])return null;const t=topology(m,n.count);if(!t||!shapeMatches(n,t)||!closedDiagnostics(m,t))return null;const all=s.objects;if(!Array.isArray(all)||all.length>4096||!dense(all,all.length)||!all.every(r=>has(r,publicRows)&&name(r.name))||new Set(all.map(r=>r.name)).size!==all.length)return null;const row=all.find(r=>r.name===a);if(!row||row.kind!=='MESH'||row.editable!==true||row.hidden!==false||row.viewportHidden!==false||row.viewportGloballyHidden!==false||row.selectableInView!==true||row.parent!==null||row.inspection!==null||!dense(row.collections,1)||!name(row.collections[0])||!same(row.count,n.count)||all.some(x=>x.parent===a)||s.objectSelection.selected.some(x=>!all.some(r=>r.name===x))||s.objectSelection.active!==null&&!all.some(r=>r.name===s.objectSelection.active))return null;
 const publication=peerPublication(s,all,a,c,n),stock=stockPublication(s,m,c,n);if(!publication||!stock)return null;return copy({context:c,native:n,topology:t,peerPublication:publication,stockPublication:stock,scene:s.scene,frame:s.frame,subframe:s.timeline.subframe,stable:{top:pick(s,stableTop),source:pick(m,[...stableSource,...(Object.hasOwn(m,'triNormals')?['triNormals']:[])])}})
 }catch{return null}}
const planKeys=['kind','target','object','mesh','nativeVersion','buildHash','pivot','flags','centerSource','center','centerBits','count','witnessCells','positionsBeforeBits','positionsAfterBits','topology','cursor','scene','frame','subframe','archivedSelection','protectedDigest','transformBefore','transformAfterExpected','worldBits','ownershipDigest','shellFamily','stockTopology']
function determinant(a,b,c){return (a[1]*b[2]-a[2]*b[1])*c[0]+(a[2]*b[0]-a[0]*b[2])*c[1]+(a[0]*b[1]-a[1]*b[0])*c[2]}
function planMatches(p,s,object){try{const n=s.native,c=s.context;if(!keys(p,planKeys)||!stockPlanMatches(p,s.stockPublication)||p.kind!==I.kind||p.target!==I.target||p.object!==object||p.centerSource!==I.centerSource||p.scene!==s.scene||p.frame!==s.frame||!Object.is(p.subframe,s.subframe)||!same(p.archivedSelection,s.stable.top.objectSelection)||!same(p.topology,s.topology)||!same(p.positionsBeforeBits,n.positionsBits)||!same(p.transformBefore,n.transform)||!same(p.worldBits,n.worldBits)||!same(p.count,n.count)||p.mesh!==n.mesh||p.shellFamily!==n.shellFamily||p.witnessCells!==n.witnessCells||p.protectedDigest!==n.protectedDigest||p.ownershipDigest!==n.ownershipDigest||!['nativeVersion','buildHash','pivot','flags','cursor'].every(k=>same(p[k],c[k]))||!rawVec(p.centerBits,3,1000)||!wire(p.center,decode(p.centerBits))||!p.centerBits.some(x=>x!==bzero))return false;
 const after=meta({...n,actionBlock:'proposed centered',positionsBits:p.positionsAfterBits,transform:p.transformAfterExpected},true);if(!after)return false;const a=n.transform,b=after.transform,t=a.originBits,u=b.originBits,m=[...a.matrixBits];tr.forEach((k,j)=>m[k]=u[j]);if(!same(b,{...a,matrixBits:m,matrix:decode(m),originBits:u,origin:decode(u)})||same(t,u))return false;
 const P=n.positionsBits.map(r=>r.map(units)),Q=p.positionsAfterBits.map(r=>r.map(units)),C=p.centerBits.map(units),T=t.map(units),U=u.map(units);const w=s.topology.faces.map(f=>determinant(...f.map(i=>P[i]))),V=w.reduce((x,y)=>x+y,0n);if(V===0n||C.some((x,i)=>4n*V*x!==w.reduce((sum,k,j)=>sum+k*s.topology.faces[j].reduce((n,k)=>n+P[k][i],0n),0n)))return false;
 // Independent exact dyadic compensation; not native source-order proof.
 return T.every((x,i)=>x+C[i]===U[i])&&P.every((r,i)=>r.every((x,j)=>x-C[j]===Q[i][j]&&x+T[j]===Q[i][j]+U[j]))&&same(world(p.positionsAfterBits,u),p.worldBits)
 }catch{return false}}
const requiredAdapter=['validatePreflight','capturePublicBefore','isPublicBefore','validatePeerReadback','validateCommit']
const openSelector='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
const marker=v=>'[role="menu"][data-state="open"][data-reka-menubar-content][data-origin-to-volume-portal="'+v+'"]'
const rootTrigger='[role="menuitem"][data-origin-to-volume-trigger="object"]',subTrigger='[role="menuitem"][data-reka-menubar-subtrigger][data-origin-to-volume-trigger="set-origin"]',volumeRow='[role="menuitem"][data-origin-to-volume-action="volume"]'
const scopeFields=['state','mesh','selection','canvas','document','object','revision','epoch','generation','workspace','camera','projection','display','tool']
const sameScope=(a,b)=>!!a&&!!b&&scopeFields.every(k=>Object.is(a[k],b[k]))&&same(a.snapshot,b.snapshot)
const own=(doc,id)=>{const rows=[...doc.querySelectorAll('[role="dialog"][data-state="open"].origin-to-volume-dialog[data-origin-to-volume-owner="'+id+'"]')];return rows.length===1&&rows[0].isConnected?rows[0]:null}
export function captureVolumeMenuEntry(scope,event){if(!scope||event?.type!=='menu.itemSelect'||event.defaultPrevented||typeof event.preventDefault!=='function')return null;try{const doc=scope.document,mains=[...doc.querySelectorAll(marker('object-main'))],subs=[...doc.querySelectorAll(marker('set-origin'))],triggers=[...doc.querySelectorAll(rootTrigger)],root=mains[0],portal=subs[0],trigger=triggers[0],children=root?.querySelectorAll(subTrigger),child=children?.[0],items=portal?.querySelectorAll(volumeRow),item=items?.[0],open=[...doc.querySelectorAll(openSelector)],linked=(p,t)=>p?.isConnected&&t?.isConnected&&!!p.id&&!!t.id&&t.getAttribute('aria-controls')===p.id&&p.getAttribute('aria-labelledby')===t.id;
 if(mains.length!==1||subs.length!==1||triggers.length!==1||children?.length!==1||items?.length!==1||root===portal||!linked(root,trigger)||!linked(portal,child)||!root.contains(child)||open.length!==2||!open.includes(root)||!open.includes(portal)||!item.isConnected||item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true'||doc.activeElement!==item||!portal.contains(item))return null;return Object.freeze({scope,root,portal,trigger,child,item})}catch{return null}}
// Integrator must separately close and observe actual source portal + all ABA
// events before issuing proposal. No DOM click, network API, App import or
// fallback. Supplied adapter deliberately REQUIRED: no current implementation.
export function createOriginToVolumeUiDraft({enabled=false,certifiedRuntimes=[],adapter=null}={}){
 const usable=enabled===true&&Array.isArray(certifiedRuntimes)&&certifiedRuntimes.length>0&&certifiedRuntimes.every(x=>keys(x,['version','buildHash'])&&runtime(x.version,x.buildHash))&&requiredAdapter.every(k=>typeof adapter?.[k]==='function');const certified=usable?copy(certifiedRuntimes):[];const nativeAdapter=usable?Object.freeze(Object.fromEntries(requiredAdapter.map(k=>[k,adapter[k].bind(adapter)]))):null;const issuedScopes=new WeakSet(),issuedTickets=new WeakSet(),invalidTickets=new WeakSet(),usedScopes=new WeakSet();let active=null,activeTicket=null,lastSequence=0;
 function capture(live){try{const {eligible,state,mesh,selection,object,display,tool,epoch,generation,workspace,camera,projection,canvas}=live??{};if(!usable||eligible!==true||display!=='object'||tool!=='select'||!rev(epoch)||!rev(generation)||![workspace,camera,projection,object].every(name)||!canvas?.isConnected||typeof canvas.ownerDocument?.querySelectorAll!=='function'||selection?.active!==object||!dense(selection.selected,1)||selection.selected[0]!==object||mesh!==state?.mesh)return null;const snap=snapshot(state,object,false,certified);if(!snap)return null;const s=Object.freeze({state,mesh,selection,canvas,document:canvas.ownerDocument,object,revision:state.revision,epoch,generation,workspace,camera,projection,display,tool,snapshot:snap});issuedScopes.add(s);return s}catch{return null}}
 function menuTicket(scope,event){if(activeTicket||active&&['preflight','ready','commit'].includes(active.stage())||!issuedScopes.has(scope)||usedScopes.has(scope))return null;const ticket=captureVolumeMenuEntry(scope,event);if(ticket){usedScopes.add(scope);issuedTickets.add(ticket);activeTicket=ticket}return ticket}
 function observeMenu(ticket,live,{interrupt=false}={}){if(!issuedTickets.has(ticket))return false;let current=false;try{const open=[...ticket.scope.document.querySelectorAll(openSelector)];current=!interrupt&&sameScope(ticket.scope,capture(live))&&new Set(open).size===open.length&&open.every(p=>p===ticket.root||p===ticket.portal)}catch{}if(!current){invalidTickets.add(ticket);issuedTickets.delete(ticket);if(activeTicket===ticket)activeTicket=null}return current}
 function afterMenu(ticket,live,{stale=true}={}){if(!issuedTickets.has(ticket))return null;issuedTickets.delete(ticket);if(activeTicket===ticket)activeTicket=null;if(stale!==false||invalidTickets.has(ticket))return null;const s=capture(live);return sameScope(ticket.scope,s)&&s.document.activeElement===s.canvas&&s.document.querySelectorAll(openSelector).length===0?s:null}
 function attempt(scope,live,sequence){if(activeTicket||!issuedScopes.has(scope)||!sameScope(scope,capture(live))||usedScopes.has(scope)||!seq(sequence)||sequence<=lastSequence||active&&['preflight','ready','commit'].includes(active.stage())||scope.document.activeElement!==scope.canvas||scope.document.querySelectorAll(openSelector).length!==0)return null;usedScopes.add(scope);lastSequence=sequence;let stage='preflight',ready=null,approved=null,cancelled=false,sent=false,done=false,ownedPortal=null;const request=copy({object:scope.object,revision:scope.revision,sequence,selection:{target:I.target,object:scope.object}});
 const fresh=live=>sameScope(scope,capture(live));const cancel=()=>{if(cancelled||!approved)return null;cancelled=true;return copy({object:scope.object,revision:scope.revision,sequence,proof:approved.proof})};
 function retire(){if(stage==='finished')return null;stage='retired';done=true;return cancel()}
 function portalFocus({actualButton=false,closeButton=false,pending=false}={}){try{const doc=scope.document,p=own(doc,sequence),all=[...doc.querySelectorAll(openSelector)];if(ownedPortal&&p!==ownedPortal)return false;if(p&&!ownedPortal)ownedPortal=p;if(pending&&doc.activeElement===scope.canvas&&all.every(x=>x===p))return true;if(!p||all.length!==1||all[0]!==p||!p.contains(doc.activeElement))return false;if(actualButton||closeButton){const q=actualButton?'button.origin-to-volume-confirm':'button.origin-to-volume-close',rows=p.querySelectorAll(q),b=rows[0];return rows.length===1&&b?.isConnected&&b.ownerDocument===doc&&b.disabled===false&&p.contains(b)&&doc.activeElement===b}return true}catch{return false}}
 function readApproval(raw){try{const r=nativeAdapter.validatePreflight(raw,request);if(!keys(r,['plan','revision','sequence','proof'])||r.revision!==scope.revision||r.sequence!==sequence||!sha(r.proof)||!planMatches(r.plan,scope.snapshot,scope.object))return null;return copy(r)}catch{return null}}
 function accept(raw,live){if(stage!=='preflight'){if(stage==='retired'&&!approved){approved=readApproval(raw);return {ready:null,cancel:cancel()}}return {ready:null,cancel:null}}approved=readApproval(raw);if(!approved||!fresh(live)||!portalFocus({pending:true}))return {ready:null,cancel:retire()};let before;try{before=nativeAdapter.capturePublicBefore(live.state,approved.plan);if(!before||!Object.isFrozen(before)||nativeAdapter.isPublicBefore(before,approved.plan,scope.revision)!==true)throw Error('Missing independent public witness')}catch{return {ready:null,cancel:retire()}}ready=Object.freeze({plan:approved.plan,revision:approved.revision,sequence,proof:approved.proof,before});stage='ready';return {ready,cancel:null}}
 // Called on *every* live publication/focus/peer/resize/blur event; a prior
 // invalidation is terminal, even if all later values look identical.
 function observe(live,{interrupt=false}={}){if(stage==='retired'||stage==='finished')return null;if(interrupt||!fresh(live)||!portalFocus({pending:stage==='preflight'}))return retire();return null}
 function confirm(intent,live){if(stage!=='ready'||done)return {command:null,cancel:null};try{if(!keys(intent,['plan','sequence','confirm'])||intent.confirm!==true||intent.sequence!==sequence||intent.plan!==ready.plan||!fresh(live)||!portalFocus({actualButton:true}))return {command:null,cancel:retire()};const doc=scope.document,p=own(doc,sequence),closes=p.querySelectorAll('button.origin-to-volume-close'),close=closes[0];if(closes.length!==1||!close?.isConnected||close.ownerDocument!==doc||close.disabled!==false||!p.contains(close)||typeof close.focus!=='function')return {command:null,cancel:retire()};close.focus({preventScroll:true});if(stage!=='ready'||own(doc,sequence)!==p||!fresh(live)||!portalFocus({closeButton:true}))return {command:null,cancel:retire()};stage='commit';const command=copy({op:I.op,object:scope.object,revision:scope.revision,data:{target:I.target,object:scope.object,sequence,proof:ready.proof,confirm:true}});return {command,cancel:null}}catch{return {command:null,cancel:retire()}}}
 function checkRequest(command,live){if(stage!=='commit'||done||sent)return false;const expected={op:I.op,object:scope.object,revision:scope.revision,data:{target:I.target,object:scope.object,sequence,proof:ready.proof,confirm:true}};if(!same(command,expected)||!fresh(live)||!portalFocus({closeButton:true})){stage='retired';done=true;return false}sent=true;return true}
 function checkReceipt(result,live){if(stage!=='commit'||done||!sent)return false;done=true;let valid=false;try{const p=ready.plan,r=result?.[I.receipt],read=snapshot(result,scope.object,true,certified),before=scope.snapshot,n=read?.native;valid=fresh(live)&&portalFocus()&&volumeOnlyResult(result)&&result.revision===scope.revision+1&&stableReceipt(before,read,p,nativeAdapter,ready.before)&&same(read?.context,before.context)&&same(read?.topology,before.topology)&&same(read?.scene,before.scene)&&same(read?.frame,before.frame)&&same(read?.subframe,before.subframe)&&same(n?.positionsBits,p.positionsAfterBits)&&same(n?.transform,p.transformAfterExpected)&&same(n?.worldBits,p.worldBits)&&n?.protectedDigest===p.protectedDigest&&n?.ownershipDigest===p.ownershipDigest&&n?.shellFamily===p.shellFamily&&n?.mesh===p.mesh&&same(n?.count,p.count)&&n?.witnessCells===p.witnessCells&&keys(r,['native','actualTransform','actualProtectedDigest','actualOwnershipDigest','archivedSelectionBefore','archivedSelectionAfter'])&&keys(r.native,['target','object','centerSource','center','originBeforeBits','originAfterBits','positionsBeforeBits','positionsAfterBits','worldBits'])&&r.native.target===I.target&&r.native.object===p.object&&r.native.centerSource===I.centerSource&&same(r.native.center,p.center)&&same(r.native.originBeforeBits,p.transformBefore.originBits)&&same(r.native.originAfterBits,p.transformAfterExpected.originBits)&&same(r.native.positionsBeforeBits,p.positionsBeforeBits)&&same(r.native.positionsAfterBits,p.positionsAfterBits)&&same(r.native.worldBits,p.worldBits)&&same(r.actualTransform,p.transformAfterExpected)&&r.actualProtectedDigest===p.protectedDigest&&r.actualOwnershipDigest===p.ownershipDigest&&same(r.archivedSelectionBefore,p.archivedSelection)&&same(r.archivedSelectionAfter,p.archivedSelection)&&nativeAdapter.isPublicBefore(ready.before,p,scope.revision)===true&&nativeAdapter.validateCommit(result,p,scope.revision,ready.before)===true}catch{}stage=valid?'finished':'retired';return valid===true}
 active=Object.freeze({request,stage:()=>stage,accept,observe,confirm,checkRequest,checkReceipt,retire});return active}
 return Object.freeze({capture,menuTicket,observeMenu,afterMenu,attempt})}

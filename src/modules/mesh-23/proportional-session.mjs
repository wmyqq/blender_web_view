// Provisional protocol only: native probe owns influence weights. Nothing
// here derives Euclidean or connected distances or implements a falloff.
export const PROPORTIONAL_RADIUS_MIN=.001
export const PROPORTIONAL_RADIUS_MAX=100
export const PROPORTIONAL_FALLOFF='SMOOTH'
const count=n=>Number.isSafeInteger(n)&&n>=0
const sameArray=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const positiveFinite=n=>Number.isFinite(n)&&n>=PROPORTIONAL_RADIUS_MIN&&n<=PROPORTIONAL_RADIUS_MAX
export function proportionalScope(live){
  if(!live||live.enabled!==true||live.proportionalMoveBlock!==null||live.display!=='edit'||live.mode!=='v'||
      !count(live.epoch)||!count(live.revision)||typeof live.object!=='string'||!live.object||
      typeof live.viewKey!=='string'||!live.viewKey||!count(live.vertexCount)||(live.vertexCount<1||live.vertexCount>10000)||
      !Array.isArray(live.ids)||!live.ids.length||live.ids.length>live.vertexCount||
      new Set(live.ids).size!==live.ids.length||!live.ids.every(id=>count(id)&&id<live.vertexCount))return null
  return Object.freeze({epoch:live.epoch,revision:live.revision,object:live.object,mode:live.mode,
    viewKey:live.viewKey,vertexCount:live.vertexCount,ids:Object.freeze([...live.ids])})
}
export function sameProportionalScope(a,b){
  return !!a&&!!b&&['epoch','revision','object','mode','viewKey','vertexCount'].every(k=>a[k]===b[k])&&sameArray(a.ids,b.ids)
}
export function proportionalSettings(input){
  if(!input||!positiveFinite(input.radius)||typeof input.connectedOnly!=='boolean'||input.falloff!==PROPORTIONAL_FALLOFF)return null
  return Object.freeze({radius:input.radius,connectedOnly:input.connectedOnly,falloff:PROPORTIONAL_FALLOFF})
}
export function nextProportionalRadius(radius,steps){
  if(!positiveFinite(radius)||!Number.isSafeInteger(steps))return null
  return Math.min(PROPORTIONAL_RADIUS_MAX,Math.max(PROPORTIONAL_RADIUS_MIN,radius*1.1**Math.max(-100,Math.min(100,steps))))
}
export function proportionalWheelSteps(event){
  if(!event||event.ctrlKey||event.metaKey||event.altKey||!Number.isFinite(event.deltaX)||!Number.isFinite(event.deltaY)||
      Math.abs(event.deltaY)<Math.abs(event.deltaX)||event.deltaY===0)return 0
  // Blender 4.3.2 transform modal map: wheel down increases distance.
  return Math.sign(event.deltaY)
}
export function proportionalRequest(scope,settings,sequence){
  if(!scope||!settings||!count(sequence))return null
  return {object:scope.object,revision:scope.revision,ids:[...scope.ids],radius:settings.radius,connected:settings.connectedOnly}
}
export function readNativeProportionalWeights(response,request,vertexCount){
  if(!response||!request||!['object','revision','radius','connected'].every(key=>response[key]===request[key])||
      !sameArray(response.ids,request.ids)||!Array.isArray(response.weights)||response.vertexCount!==vertexCount||response.weights.length!==vertexCount||
      !response.weights.every(w=>Number.isFinite(w)&&w>=0&&w<=1)||
      !request.ids.every(id=>response.weights[id]===1))return null
  return Object.freeze(response.weights.slice())
}
const vector3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
// Compute only moved positions from authoritative weights and already
// transformed local-space delta. The old affected set is included to
// restore vertices whose new radius/connected weights now equal zero.
export function proportionalPreviewChanges(vertices,localDelta,weights,previous=[]){
  if(!Array.isArray(vertices)||!vector3(localDelta)||!Array.isArray(weights)||weights.length!==vertices.length||
      !weights.every(w=>Number.isFinite(w)&&w>=0&&w<=1))return null
  const affected=[],union=new Set(previous)
  for(let i=0;i<weights.length;i++)if(weights[i]>0){affected.push(i);union.add(i)}
  const changes=[]
  for(const id of union){
    const p=vertices[id]
    if(!count(id)||!vector3(p))return null
    changes.push([id,p.map((x,axis)=>x+localDelta[axis]*weights[id])])
  }
  return {affected,changes}
}

// One read running at most; latest-only queued request, gesture identity,
// revision and view scope checked before publishing or submitting. Caller
// owns viewport modal fence and must call cancel() on sync scope changes.
export function createProportionalSession({getLive,read,onState=()=>{},onPreview=()=>{},onCancel=()=>{},commit}){
  let current=null,serial=0,queued=null,running=false
  function publish(){onState(current&&Object.freeze({...current,delta:[...current.delta]}))}
  function cancel(reason='cancel'){
    if(current?.phase==='COMMITTING')return false
    const old=current
    serial++;queued=null;current=null
    if(old){onCancel(reason);publish()}
    return !!old
  }
  const liveMatches=scope=>sameProportionalScope(proportionalScope(getLive()),scope)
  function scopeCurrent(){
    if(current?.phase==='COMMITTING')return false
    if(current&&!liveMatches(current.scope)){cancel('scope-changed');return false}
    return !!current
  }
  async function drain(){
    if(running)return
    running=true
    try{
      while(queued){
        const work=queued;queued=null
        let weights=null,error=null
        try{weights=readNativeProportionalWeights(await read(work.request),work.request,work.session.scope.vertexCount);if(!weights)error='原生比例权重回执无效'}
        catch(e){error=e?.message||'无法读取原生比例权重'}
        if(current!==work.session||work.sequence!==serial)continue
        if(!scopeCurrent())continue
        if(error){
          current.phase='ERROR';current.error=error;current.weights=null;onPreview(null);publish();continue
        }
        current.phase='READY';current.error=null;current.weights=weights;publish();preview()
      }
    }finally{running=false}
  }
  function queue(){
    if(!current)return
    current.phase='WAITING';current.error=null;current.weights=null
    const request=proportionalRequest(current.scope,current.settings,++serial)
    queued={session:current,request,sequence:serial}
    onPreview(null);publish();void drain()
  }
  function start(preference){
    if(!preference?.on)return 'plain'
    if(current)return 'busy'
    const scope=proportionalScope(getLive()),settings=proportionalSettings(preference)
    if(!scope||!settings)return 'blocked'
    current={scope,settings,phase:'WAITING',delta:[0,0,0],weights:null,error:null}
    queue()
    return 'proportional'
  }
  function preview(){
    if(current?.phase==='READY')onPreview({weights:current.weights,worldDelta:[...current.delta],settings:current.settings})
  }
  function radius(next){
    if(!scopeCurrent()||current.phase==='COMMITTING')return false
    const settings=proportionalSettings({...current.settings,radius:next})
    if(!settings||settings.radius===current.settings.radius)return false
    current.settings=settings;queue();return true
  }
  function retry(){
    if(!scopeCurrent()||current.phase!=='ERROR')return false
    queue();return true
  }
  function move(worldDelta){
    if(!scopeCurrent()||current.phase!=='READY'||!vector3(worldDelta))return false
    current.delta=[...worldDelta];preview();return true
  }
  async function confirm(){
    if(!scopeCurrent()||current.phase!=='READY'||!current.weights||!current.delta.some(Boolean))return false
    const captured=current
    current.phase='COMMITTING';publish()
    // No preview weights in the native transaction. The backend checks
    // original selection, revision and recomputes the full transform.
    const target={object:captured.scope.object,revision:captured.scope.revision,data:{
      ids:[...captured.scope.ids],delta:[...captured.delta],radius:captured.settings.radius,
      connected:captured.settings.connectedOnly}}
    try{return await commit(target)}
    finally{if(current===captured){serial++;queued=null;current=null;onPreview(null);publish()}}
  }
  return {start,move,radius,retry,confirm,cancel,sync:scopeCurrent,get:()=>current}
}

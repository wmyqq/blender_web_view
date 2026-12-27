export const POSE_SCHEMA_VERSION=1
const PROJECTIONS=new Set(['PERSP','ORTHO'])
const isFiniteArray=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(Number.isFinite)
const nearZero=value=>Math.hypot(...value)<1e-8
const clone=value=>JSON.parse(JSON.stringify(value))

export function validateViewPose(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return 'pose must be an object'
  const allowed=new Set(['schemaVersion','projection','rotation','target','distance','lens','clipStart','clipEnd','parentMatrix'])
  if(Object.keys(value).some(key=>!allowed.has(key)))return 'unknown pose field'
  if(value.schemaVersion!==POSE_SCHEMA_VERSION)return 'unsupported pose schema version'
  if(!PROJECTIONS.has(value.projection))return 'invalid projection'
  if(!isFiniteArray(value.rotation,4)||nearZero(value.rotation))return 'invalid rotation'
  if(!isFiniteArray(value.target,3))return 'invalid target'
  for(const key of ['distance','lens','clipStart','clipEnd'])if(!Number.isFinite(value[key])||value[key]<=0)return `invalid ${key}`
  if(value.clipEnd<=value.clipStart)return 'invalid clip range'
  if(value.parentMatrix!==undefined&&!isFiniteArray(value.parentMatrix,16))return 'invalid parent matrix'
  return null
}

export function serializeViewPose(pose){
  const error=validateViewPose(pose)
  if(error)throw new TypeError(error)
  const ordered={schemaVersion:POSE_SCHEMA_VERSION,projection:pose.projection,
    rotation:pose.rotation.map(Number),target:pose.target.map(Number),distance:Number(pose.distance),
    lens:Number(pose.lens),clipStart:Number(pose.clipStart),clipEnd:Number(pose.clipEnd)}
  if(pose.parentMatrix!==undefined)ordered.parentMatrix=pose.parentMatrix.map(Number)
  return JSON.stringify(ordered)
}

export function deserializeViewPose(raw){
  if(typeof raw!=='string'||raw.length===0)throw new TypeError('pose payload must be JSON text')
  let parsed
  try{parsed=JSON.parse(raw)}catch{throw new TypeError('pose payload is not valid JSON')}
  const error=validateViewPose(parsed)
  if(error)throw new TypeError(error)
  return Object.freeze(clone(parsed))
}

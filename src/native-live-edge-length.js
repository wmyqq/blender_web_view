import {projectEdgeMeasure} from './native-edge-measure-overlay.js'

const f=Math.fround,finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const samePoint=(a,b)=>finitePoint(a)&&finitePoint(b)&&a.every((v,i)=>v===b[i])
const sameIds=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2&&a.every((v,i)=>v===b[i])
const formatBuffer=new DataView(new ArrayBuffer(4))
const metricBuffer=new DataView(new ArrayBuffer(8))
const metricLengthUnits=Object.freeze({METERS:[1,' m'],CENTIMETERS:[f(.01),' cm'],MILLIMETERS:[f(.001),' mm']})
const pow10=e=>10n**BigInt(e)

// Native NONE-unit labels are C %.Ng. Round an exact binary32 rational to
// decimal significant digits, ties-to-even; JS toPrecision uses different
// tie behavior. Keep the exact exponent rule and strip insignificant zeros.
export function formatNativeNoneLength(value,grid){
  if(!Number.isFinite(value)||value<0||!Number.isFinite(grid)||grid<0)return null
  const v=f(value)
  if(!Number.isFinite(v))return null
  if(v===0)return '0'
  const digits=grid<=f(.01)?6:grid<=f(.1)?5:grid<=1?4:grid<=10?3:2
  formatBuffer.setFloat32(0,v)
  const bits=formatBuffer.getUint32(0),exp=(bits>>>23)&255,mantissa=bits&0x7fffff
  const binaryExp=exp===0?-149:exp-150
  let num=BigInt(exp===0?mantissa:mantissa|0x800000),den=1n
  if(binaryExp>=0)num<<=BigInt(binaryExp);else den<<=BigInt(-binaryExp)
  const gePow10=e=>e>=0?num>=den*pow10(e):num*pow10(-e)>=den
  let decimalExp=Math.floor(Math.log10(v))
  while(!gePow10(decimalExp))decimalExp--
  while(gePow10(decimalExp+1))decimalExp++
  const shift=digits-1-decimalExp
  const n=shift>=0?num*pow10(shift):num,d=shift>=0?den:den*pow10(-shift)
  let q=n/d,r=n%d
  if(2n*r>d||2n*r===d&&q%2n===1n)q++
  if(q>=pow10(digits)){q/=10n;decimalExp++}
  const compact=q.toString().replace(/0+$/,'')
  const trimmed=compact||'0'
  if(decimalExp< -4||decimalExp>=digits){
    const rest=trimmed.slice(1)
    return trimmed[0]+(rest?'.'+rest:'')+'e'+(decimalExp<0?'-':'+')+String(Math.abs(decimalExp)).padStart(2,'0')
  }
  const point=decimalExp+1
  if(point<=0)return '0.'+'0'.repeat(-point)+trimmed
  if(point>=trimmed.length)return trimmed+'0'.repeat(point-trimmed.length)
  return trimmed.slice(0,point)+'.'+trimmed.slice(point)
}

// BKE_unit_value_as_string (fixed, unsplit METRIC): C edge length32 *
// scene scale_length32 narrows physical meters to float before promotion.
// The chosen native scalar is a float literal promoted to double; the
// division and precision calculation work on that binary64 value.
function roundFixedBinary64(value,places){
  if(value===0)return '0'
  metricBuffer.setFloat64(0,value)
  const bits=metricBuffer.getBigUint64(0),exp=Number((bits>>52n)&0x7ffn)
  const mantissa=bits&0xfffffffffffffn
  const binaryExp=exp===0?-1074:exp-1075
  let num=exp===0?mantissa:mantissa|0x10000000000000n,den=1n
  if(binaryExp>=0)num<<=BigInt(binaryExp);else den<<=BigInt(-binaryExp)
  const n=num*pow10(places)
  let q=n/den,r=n%den
  if(2n*r>den||2n*r===den&&q%2n===1n)q++
  if(!places)return q.toString()
  const digits=q.toString().padStart(places+1,'0'),point=digits.length-places
  return (digits.slice(0,point)+'.'+digits.slice(point)).replace(/0+$/,'').replace(/\.$/,'')
}
export function formatNativeMetricLength(value,unit,scale,separate){
  if(!Number.isFinite(value)||value<0||!Number.isFinite(scale)||scale<=0||
    !Number.isFinite(f(scale))||f(scale)<=0||separate!==false||!Object.hasOwn(metricLengthUnits,unit))return null
  const physical=f(f(value)*f(scale)),[scalar,suffix]=metricLengthUnits[unit]
  if(!Number.isFinite(physical))return null
  const converted=physical/scalar
  if(!Number.isFinite(converted))return null
  // Unit source uses integer_digits_d: floor(log10(abs(d)))+1, or 0
  // exactly for zero, then clamps 3 - integer_digits to [0,6].
  const integerDigits=converted===0?0:Math.floor(Math.log10(converted))+1
  const places=Math.max(0,Math.min(6,3-integerDigits))
  const label=roundFixedBinary64(converted,places)+suffix
  return label.length<=31?label:null
}
function liveFormatSupported(m){
  return !!m&&!m.block&&(m.system==='NONE'&&Number.isFinite(m.grid)&&m.grid>=0||
    m.system==='METRIC'&&m.separate===false&&Object.hasOwn(metricLengthUnits,m.lengthUnit)&&
    Number.isFinite(m.scaleLength)&&Number.isFinite(f(m.scaleLength))&&f(m.scaleLength)>0)
}
function formatLiveLength(value,m){
  return m.system==='NONE'?formatNativeNoneLength(value,m.grid):
    formatNativeMetricLength(value,m.lengthUnit,m.scaleLength,m.separate)
}

// C len_v3v3: subtract, dot, sqrtf on original binary32 coordinates.
export function nativeFloatLength(a,b){
  if(!finitePoint(a)||!finitePoint(b))return NaN
  const d=a.map((v,i)=>f(b[i]-v)),sq=d.map(v=>f(v*v))
  return f(Math.sqrt(f(f(sq[0]+sq[1])+sq[2])))
}
function linearPoint(matrix,p){
  // Snapshot matrix is in Blender row-major coordinates, not Three's
  // converted matrix. Apply the original object-to-world linear part.
  return [0,4,8].map(i=>f(f(f(matrix[i]*p[0])+f(matrix[i+1]*p[1]))+f(matrix[i+2]*p[2])))
}
function coordBound(p){return finitePoint(p)&&p.every(x=>Math.abs(x)<=10000)}
function scope(mesh,mode,selected,delta,space){
  const m=mesh?.edgeMeasureOverlay,info=mesh?.elementIndexOverlay
  if(mode!=='v'||!Array.isArray(selected)||!selected.length||new Set(selected).size!==selected.length||
    !coordBound(delta)||!['LOCAL','GLOBAL'].includes(space)||
    !mesh?.editable||mesh.objectHidden||mesh.meshWriteBlock!==null||
    !Array.isArray(mesh.modifiers)||mesh.modifiers.length||!Array.isArray(mesh.modifierInfo)||mesh.modifierInfo.length||
    !liveFormatSupported(m)||
    !Array.isArray(m.edges)||m.edges.length!==mesh.edges?.length||
    !info||info.block||!Array.isArray(info.vertices)||info.vertices.length!==mesh.vertices?.length||
    !Array.isArray(info.edges)||info.edges.length!==mesh.edges?.length||
    !Array.isArray(mesh.matrix)||mesh.matrix.length!==16||!mesh.matrix.every(Number.isFinite))return false
  // First verified Global scope: axis-aligned nonsingular object transform
  // (ordinary identity or diagonal scaling), no unverified rotated/shear
  // matrix FMA/rounding path. Local is still valid on such original meshes.
  if(space==='GLOBAL'&&([1,2,4,6,8,9].some(i=>mesh.matrix[i]!==0)||
    [0,5,10].some(i=>mesh.matrix[i]===0)||mesh.matrix.slice(12).some((v,i)=>v!==(i===3?1:0))))return false
  const hiddenV=new Set(mesh.hidden?.v||[])
  return selected.every(i=>Number.isInteger(i)&&i>=0&&i<info.vertices.length&&coordBound(info.vertices[i])&&!hiddenV.has(i))
}
export function liveEdgeLengthEntries(T,mesh,mode,selected,space,delta,readDrawnPosition,matrixWorld,camera,width,height,convert){
  if(!scope(mesh,mode,selected,delta,space)||typeof readDrawnPosition!=='function')return []
  const selectedIds=new Set(selected),info=mesh.elementIndexOverlay,m=mesh.edgeMeasureOverlay
  const nativePoint=i=>info.vertices[i],verifiedPoints=new Map()
  const actualPoint=i=>{
    if(verifiedPoints.has(i))return verifiedPoints.get(i)
    const p=nativePoint(i)
    if(!coordBound(p)){verifiedPoints.set(i,null);return null}
    // Native commit: coords(delta) -> Vector(binary32), v.co + movement.
    // Never use a stale snapshot or assume the rendered draft matches it.
    const expected=selectedIds.has(i)?p.map((v,k)=>f(v+f(delta[k]))):p
    const verified=coordBound(expected)&&samePoint(expected,readDrawnPosition(i))?expected:null
    verifiedPoints.set(i,verified)
    return verified
  }
  // An inconsistent selected point means the group draft isn't certified.
  // Don't show a misleading partial group just because one endpoint matches.
  if([...selectedIds].some(i=>!actualPoint(i)))return []
  const hiddenE=new Set(mesh.hidden?.e||[]),hiddenV=new Set(mesh.hidden?.v||[])
  const lengthFor=(a,b)=>space==='LOCAL'?nativeFloatLength(a,b):nativeFloatLength(linearPoint(mesh.matrix,a),linearPoint(mesh.matrix,b))
  const result=[]
  for(let i=0;i<mesh.edges.length;i++){
    const edge=mesh.edges[i],nativeEdge=info.edges[i],prior=m.edges[i]
    // Native point-domain selected edges flush from two selected endpoints;
    // during G both these and edges touching one selected endpoint display.
    // Always keep the selected-edge label even when translation leaves its
    // length identical. No edge with neither endpoint selected is eligible.
    if(hiddenE.has(i)||!sameIds(edge,nativeEdge)||!edge.some(v=>selectedIds.has(v))||edge.some(v=>hiddenV.has(v))||
      !Array.isArray(prior)||prior.length!==4)continue
    const [a,b]=edge.map(actualPoint)
    if(!a||!b)continue
    const col=space==='LOCAL'?0:1
    // Additional cross-check against the same native static length and C
    // unit string before issuing any live value from this source edge.
    // mathutils.Vector.length in the snapshot exposes a double sqrt;
    // the native C overlay and stored label both narrow to float32.
    const invariant=lengthFor(...edge.map(nativePoint))
    if(!Number.isFinite(prior[col])||invariant!==f(prior[col])||formatLiveLength(invariant,m)!==prior[col+2])continue
    const length=lengthFor(a,b),label=formatLiveLength(length,m)
    if(!label||label.length>31)continue
    const anchor=projectEdgeMeasure(T,convert(a).applyMatrix4(matrixWorld),convert(b).applyMatrix4(matrixWorld),camera,width,height)
    if(anchor)result.push({id:i,...anchor,length,label,space,draft:true})
  }
  return result
}

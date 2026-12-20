const metric={KILOMETERS:[1000,'km'],METERS:[1,'m'],CENTIMETERS:[.01,'cm'],MILLIMETERS:[.001,'mm'],MICROMETERS:[.000001,'µm']}
const imperial={MILES:[1609.344,'mi'],FEET:[.3048,'ft'],INCHES:[.0254,'in'],THOU:[.0000254,'thou']}
const isFiniteSize=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0
export function nativeDimensions(meta){
  if(!Array.isArray(meta?.raw)||meta.raw.length!==3||!meta.raw.every(isFiniteSize))return null
  const {raw,system,scaleLength,lengthUnit}=meta
  if(system!=='METRIC'&&system!=='IMPERIAL')return {raw,values:[...raw],unit:'BU'}
  if(!Number.isFinite(scaleLength)||scaleLength<=0)return null
  const [meters,unit]=system==='METRIC'?(metric[lengthUnit]??metric.METERS):(imperial[lengthUnit]??imperial.FEET)
  const values=raw.map(x=>x*scaleLength/meters)
  return values.every(isFiniteSize)?{raw,values,unit}:null
}
export function printLength(x){
  if(!isFiniteSize(x))return '—'
  if(x!==0&&(x<.0001||x>=1e9))return x.toExponential(3)
  return x.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:x<1?5:3})
}

// Keep the visible draft aligned with the sidebar while retaining every
// untouched axis's exact native length in the backend request.
export function dimensionDraftValues(values){
  return values.map(x=>Number(printLength(x)))
}
export function dimensionDraftToNative(raw, initial, values, factor){
  return raw.map((x,i)=>Number(values[i])===initial[i]?x:Number(values[i])/factor)
}

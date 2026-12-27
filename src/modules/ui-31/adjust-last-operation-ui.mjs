// Server receipts describe adjustment capabilities; the frontend never trusts an
// arbitrary operation/field/HTML payload. New operations require a local catalog
// entry and backend validation. Fields use explicit finite number/int/bool/enum
// controls so the dialog can be reused without accepting free-form instructions.
const angle=Object.freeze({key:'angle',type:'number',label:'最大角度',min:0,max:180,step:1,unit:'°'})
const operations=Object.freeze({
 limited_dissolve:Object.freeze({label:'有限溶解',fields:Object.freeze([angle])})
})
const own=(value,key)=>Object.prototype.hasOwnProperty.call(value,key)
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
 (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null)
const keysExact=(value,keys)=>record(value)&&Object.keys(value).length===keys.length&&keys.every(key=>own(value,key))
const finite=value=>typeof value==='number'&&Number.isFinite(value)
const revisionValid=value=>Number.isSafeInteger(value)&&value>=0
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
const identity=value=>typeof value==='string'&&value.length>0&&!value.includes('\0')
const epochValid=value=>identity(value)||revisionValid(value)
const numberInput=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/

export function validAdjustmentFieldValue(field,value){
 switch(field?.type){
  case 'number':return finite(value)&&value>=field.min&&value<=field.max
  case 'integer':return Number.isSafeInteger(value)&&value>=field.min&&value<=field.max
  case 'boolean':return typeof value==='boolean'
  case 'enum':return typeof value==='string'&&Array.isArray(field.options)&&field.options.some(option=>option.value===value)
  default:return false
 }
}
function schemaMatches(actual,expected){
 if(!keysExact(actual,Object.keys(expected)))return false
 return Object.keys(expected).every(k=>k==='options'?
   Array.isArray(actual.options)&&actual.options.length===expected.options.length&&expected.options.every((option,i)=>
      keysExact(actual.options[i],Object.keys(option))&&Object.keys(option).every(key=>actual.options[i][key]===option[key])):
   actual[k]===expected[k])
}
export function validatedLastOperation(receipt){
 if(!keysExact(receipt,['id','operation','object','params','fields','revision'])||!uuid(receipt.id)||
   !identity(receipt.object)||receipt.object.length>256||!revisionValid(receipt.revision)||receipt.revision<1||typeof receipt.operation!=='string'||!own(operations,receipt.operation))return null
 const schema=operations[receipt.operation]
 if(!Array.isArray(receipt.fields)||receipt.fields.length!==schema.fields.length||
   !schema.fields.every((field,i)=>schemaMatches(receipt.fields[i],field))||
   !keysExact(receipt.params,schema.fields.map(field=>field.key))||
   !schema.fields.every(field=>validAdjustmentFieldValue(field,receipt.params[field.key])))return null
 return Object.freeze({id:receipt.id,operation:receipt.operation,object:receipt.object,
   revision:receipt.revision,params:Object.freeze({...receipt.params}),fields:schema.fields,label:schema.label})
}
export function captureAdjustLastOperationScope(live,{ignoreAvailable=false}={}){
 if(!live||live.enabled!==true||(!ignoreAvailable&&live.available!==true)||
   !epochValid(live.documentEpoch)||!identity(live.workspace)||!identity(live.object)||!revisionValid(live.revision))return null
 const receipt=validatedLastOperation(live.lastOperation)
 if(!receipt||receipt.object!==live.object||receipt.revision!==live.revision)return null
 return Object.freeze({...receipt,documentEpoch:live.documentEpoch,workspace:live.workspace})
}
export function sameAdjustmentDocument(a,b){
 return !!a&&!!b&&a.documentEpoch===b.documentEpoch&&a.workspace===b.workspace&&a.object===b.object
}
const sameParams=(a,b,fields)=>fields.every(field=>a[field.key]===b[field.key])
export function sameAdjustLastOperationScope(a,b){
 return sameAdjustmentDocument(a,b)&&a.id===b.id&&a.operation===b.operation&&a.revision===b.revision&&sameParams(a.params,b.params,a.fields)
}
export function matchesAppliedAdjustment(oldScope,nextScope,params){
 return sameAdjustmentDocument(oldScope,nextScope)&&oldScope.id===nextScope.id&&oldScope.operation===nextScope.operation&&
 // A genuine adjustment advances the authoritative revision by one.
 nextScope.revision===oldScope.revision+1&&sameParams(params,nextScope.params,oldScope.fields)
}
export const adjustmentDraft=scope=>Object.freeze(Object.fromEntries(scope.fields.map(field=>
 [field.key,['integer','number'].includes(field.type)?String(scope.params[field.key]):scope.params[field.key]])))
export function normalizeAdjustmentDraft(scope,draft){
 if(!scope||!keysExact(draft,scope.fields.map(field=>field.key)))return null
 const params={}
 for(const field of scope.fields){
  let value=draft[field.key]
  if(['integer','number'].includes(field.type)&&typeof value==='string'){
   if(value.length>100||!numberInput.test(value.trim()))return null
   value=Number(value.trim())
  }
  if(!validAdjustmentFieldValue(field,value))return null
  params[field.key]=value
 }
 return Object.freeze(params)
}
export function adjustmentDraftProblem(scope,draft){
 if(!scope||!draft)return '当前没有可调整的上一操作。'
 if(!normalizeAdjustmentDraft(scope,draft)){
  for(const field of scope.fields){
   const value=draft[field.key],converted=typeof value==='string'&&['number','integer'].includes(field.type)&&numberInput.test(value.trim())?Number(value.trim()):value
   if(!validAdjustmentFieldValue(field,converted))return ['number','integer'].includes(field.type)?
      `请输入 ${field.min} 至 ${field.max} ${field.unit||''}之间的有效${field.type==='integer'?'整数':'数字'}。`:`请选择有效的${field.label}。`
  }
  return '参数格式无效。'
 }
 if(sameParams(normalizeAdjustmentDraft(scope,draft),scope.params,scope.fields))return '参数未改变。'
 return ''
}
export function adjustLastOperationCommand(scope,live,draft){
 const current=captureAdjustLastOperationScope(live)
 if(!sameAdjustLastOperationScope(scope,current)||adjustmentDraftProblem(scope,draft))return null
 return {revision:scope.revision,op:'adjust_last_operation',object:scope.object,
   data:{id:scope.id,params:normalizeAdjustmentDraft(scope,draft)}}
}

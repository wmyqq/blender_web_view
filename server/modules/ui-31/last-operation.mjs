// UI-31: allowlisted, durable operation receipts. The private receipt lives in
// the same manifest as the committed history tip; clients see no base or ids.
import { randomUUID } from 'node:crypto';

const validUUID = value => typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
const exact = (value, keys) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const validName = value => typeof value === 'string' && value.length > 0 &&
  value.length <= 256 && !value.includes('\u0000');
const validAngle = value => typeof value === 'number' && Number.isFinite(value) &&
  value >= 0 && value <= 180;
const validIds = ids => Array.isArray(ids) && ids.length >= 2 && ids.length <= 30000 &&
  ids.every(id => Number.isSafeInteger(id) && id >= 0 && id < 30000) &&
  new Set(ids).size === ids.length;
const fail = (status, message) => Object.assign(new Error(message), {status});

// An adapter is deliberately fixed, not loaded from request or journal data.
const adapters = Object.freeze({
  limited_dissolve: Object.freeze({
    fields: Object.freeze([Object.freeze({
      key:'angle', type:'number', label:'最大角度', min:0, max:180, step:1, unit:'°'
    })]),
    paramsValid: p => exact(p, ['angle']) && validAngle(p.angle),
    selectionValid: s => exact(s, ['mode','ids']) && s.mode === 'f' && validIds(s.ids),
    capture: data => exact(data, ['angle','mode','ids']) && data.mode === 'f' &&
      validAngle(data.angle) && validIds(data.ids)
      ? {params:{angle:data.angle}, selection:{mode:'f',ids:[...data.ids]}} : null,
    workerData: (selection, params) => ({mode:selection.mode,ids:[...selection.ids],angle:params.angle}),
    same: (left,right) => left.angle === right.angle,
  }),
});
const adapterFor = name => typeof name === 'string' && Object.hasOwn(adapters,name) ? adapters[name] : null;

// Validate a receipt every time it is used, including after server restart.
// A detached, pruned, non-tip, stale, or malformed receipt fails closed.
export function currentLastOperation(info) {
  const r=info?.lastOperation;
  if(!exact(r,['schema','id','operation','object','params','selection','base','entry','revision'])||
    r.schema!==1||!validUUID(r.id)||!validUUID(r.base)||!validUUID(r.entry)||
    r.base===r.entry||!validName(r.object)||!Number.isSafeInteger(r.revision)||r.revision<1||
    info.revision!==r.revision||!Array.isArray(info.entries)||
    info.cursor!==info.entries.length-1||info.cursor<1||
    info.entries[info.cursor]!==r.entry||info.entries[info.cursor-1]!==r.base) return null;
  const adapter=adapterFor(r.operation);
  return adapter?.paramsValid(r.params)&&adapter.selectionValid(r.selection)?r:null;
}

export function publicLastOperation(info, enabled=true) {
  const r=enabled?currentLastOperation(info):null;
  if(!r)return null;
  return {id:r.id,operation:r.operation,object:r.object,params:{...r.params},
    fields:adapterFor(r.operation).fields.map(field=>({...field})),revision:r.revision};
}

// Invoked only after the original worker succeeds. An unrelated/legacy raw
// command that is not eligible simply produces no receipt, not a new reject.
export function captureLastOperation({info,op,object,data,entry,enabled=true}) {
  const adapter=enabled?adapterFor(op):null;
  const base=info?.entries?.[info.cursor];
  if(!adapter||!validName(object)||!validUUID(base)||!validUUID(entry)||base===entry||
    !Number.isSafeInteger(info.revision)||info.revision<0||info.revision>=Number.MAX_SAFE_INTEGER)return null;
  const captured=adapter.capture(data);
  return captured?{schema:1,id:randomUUID(),operation:op,object,...captured,
    base,entry,revision:info.revision+1}:null;
}

export function planLastOperationAdjustment(info,raw,enabled=true) {
  if(!enabled)throw fail(422,'调整上一步操作已停用');
  if(!exact(raw,['revision','op','object','data'])||raw.op!=='adjust_last_operation'||
    !Number.isSafeInteger(raw.revision)||!validName(raw.object)||
    !exact(raw.data,['id','params'])||!validUUID(raw.data.id))
    throw fail(422,'调整上一步操作参数无效');
  const r=currentLastOperation(info);
  if(!r||raw.revision!==info.revision||raw.data.id!==r.id||raw.object!==r.object)
    throw fail(409,'上一步操作已失效，请重新同步');
  const adapter=adapterFor(r.operation);
  if(!adapter.paramsValid(raw.data.params))throw fail(422,'调整参数无效');
  const params={...raw.data.params};
  return {operation:r.operation,object:r.object,base:r.base,
    workerData:adapter.workerData(r.selection,params),unchanged:adapter.same(r.params,params),
    receiptFor(entry){
      if(!validUUID(entry)||entry===r.base||entry===r.entry||
         info.revision>=Number.MAX_SAFE_INTEGER)throw Error('Invalid replacement checkpoint');
      return {...r,params:{...params},selection:{...r.selection,ids:[...r.selection.ids]},
        entry,revision:info.revision+1};
    }};
}

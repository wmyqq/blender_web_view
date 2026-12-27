const idsEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const valueOK=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1
export function edgeBevelWeightF9Scope(live){
 const last=live?.last
 if(!live?.enabled||live.display!=='edit'||live.mode!=='e'||!last||last.object!==live.object||
    !Number.isSafeInteger(live.revision)||!Number.isSafeInteger(live.epoch)||typeof live.workspace!=='string'||
    !Array.isArray(last.ids)||!last.ids.length||last.ids.length>2000||
    !last.ids.every(i=>Number.isSafeInteger(i)&&i>=0)||new Set(last.ids).size!==last.ids.length||
    !idsEqual(last.ids,live.ids)||!valueOK(last.value))return null
 return Object.freeze({object:last.object,revision:live.revision,epoch:live.epoch,workspace:live.workspace,
   ids:Object.freeze([...last.ids]),value:last.value})
}
export function sameEdgeBevelWeightF9Scope(a,b){
 return !!a&&!!b&&a.object===b.object&&a.revision===b.revision&&a.epoch===b.epoch&&a.workspace===b.workspace&&a.value===b.value&&idsEqual(a.ids,b.ids)
}
export function edgeBevelWeightF9Command(scope,live,value){
 if(!sameEdgeBevelWeightF9Scope(scope,edgeBevelWeightF9Scope(live))||!valueOK(value)||Math.fround(value)===Math.fround(scope.value))return null
 return {op:'adjust_edge_bevel_weight',object:scope.object,data:{value}}
}

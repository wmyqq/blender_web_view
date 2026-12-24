const bad=reason=>({scope:null,reason})
const id=i=>Number.isSafeInteger(i)&&i>=0
const arrayEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
const rowsEqual=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>arrayEqual(x,b[i]))
const finite=x=>typeof x==='number'&&Number.isFinite(x)
const point=p=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x)&&Math.abs(x)<=10000)
const modeIndex={v:0,e:1,f:2}
const modes=Object.keys(modeIndex)
export function shrinkFattenEligibility(live) {
 const {enabled,mode,ids,mesh,object,workspace,epoch,revision}=live??{}
 if(enabled!==true||!modes.includes(mode)||!id(epoch)||!id(revision)||!object||!workspace)
  return bad('请在单个可写网格的编辑模式使用法向缩放。')
 if(mesh?.shrinkFattenBlock!==null)
  return bad(typeof mesh?.shrinkFattenBlock==='string'?mesh.shrinkFattenBlock:'后端尚未确认支持法向缩放。')
 const {minExclusive,maxInclusive}=mesh.shrinkFattenRange??{}
 const groups=[mesh.vertices,mesh.edges,mesh.faces]
 if(mesh.name!==object||!groups.every(Array.isArray)||!arrayEqual(mesh.count,groups.map(g=>g.length))||
     mesh.vertices.length<4||mesh.vertices.length>128||mesh.edges.length<6||mesh.edges.length>384||
     mesh.faces.length<4||mesh.faces.length>256||!mesh.vertices.every(point)||
     !modes.every(k=>Array.isArray(mesh.hidden?.[k])&&!mesh.hidden[k].length)||
     mesh.modifierInfo?.length||!finite(minExclusive)||!finite(maxInclusive)||minExclusive<=0||
     minExclusive>=maxInclusive||maxInclusive>1000)
  return bad('原始闭壳或可写距离未通过核验。')
 const n=groups[modeIndex[mode]].length
 if(!Array.isArray(ids)||ids.length!==n||new Set(ids).size!==n||!ids.every(i=>id(i)&&i<n))
  return bad('法向缩放首版要求在当前点／边／面域全选闭壳。')
 return {scope:{mesh,object,workspace,epoch,revision,mode,ids:[...ids],minExclusive,maxInclusive,count:[...mesh.count]},reason:null}
}
export function sameShrinkFattenScope(a,b){
 return !!a&&!!b&&a.mesh===b.mesh&&a.object===b.object&&a.workspace===b.workspace&&a.epoch===b.epoch&&
  a.revision===b.revision&&a.mode===b.mode&&a.minExclusive===b.minExclusive&&a.maxInclusive===b.maxInclusive&&arrayEqual(a.ids,b.ids)
}
const distancePattern=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i
export function shrinkFattenDefaults(s){
 if(!s)return null
 const mid=(s.minExclusive+s.maxInclusive)/2
 const distance=s.minExclusive<.25&&.25<=s.maxInclusive ? .25 : mid
 return {distance:String(distance)}
}
export function shrinkFattenReason(s,draft){
 if(!s)return '没有可写的闭壳选区。'
 const str=typeof draft?.distance==='string'?draft.distance.trim():''
 if(!distancePattern.test(str)||str.length>40)return '请输入有限十进制数（支持科学计数法）。'
 const value=Number(str)
 if(!finite(value)||!(Math.abs(value)>s.minExclusive)||Math.abs(value)>s.maxInclusive)
  return '距离绝对值必须在安全范围内，且不能为零。'
 return null
}
export function shrinkFattenCommand(scope,live,draft){
 if(!sameShrinkFattenScope(scope,shrinkFattenEligibility(live).scope)||shrinkFattenReason(scope,draft))return null
 return {op:'shrink_fatten',object:scope.object,revision:scope.revision,
  data:{mode:scope.mode,ids:[...scope.ids],distance:Number(draft.distance)}}
}
export function validShrinkFattenReceipt(reply,s,data){
 if(!s||!data||data.mode!==s.mode||!arrayEqual(data.ids,s.ids)||
    shrinkFattenReason(s,{distance:String(data.distance)}))return false
 const native=reply?.shrinkFatten,m=reply?.mesh,source=s.mesh
 const expected=[...s.ids].sort((a,b)=>a-b)
 if(reply?.revision!==s.revision+1||m?.name!==s.object||!arrayEqual(m?.count,s.count)||
    !arrayEqual(reply.selected,expected)||!arrayEqual(native?.ids,expected)||
    native.mode!==s.mode||native.distance!==data.distance||native.movedCount!==s.count[0]||
    !rowsEqual(m.edges,source.edges)||!rowsEqual(m.faces,source.faces)||!Array.isArray(m.vertices)||
    m.vertices.length!==s.count[0]||!modes.every(k=>arrayEqual(m.hidden?.[k],source.hidden[k])))return false
 const magnitude=Math.abs(data.distance)
 const tol=Math.max(2e-7,s.minExclusive/8,magnitude*2e-5)
 return m.vertices.every((p,i)=>point(p)&&Math.abs(Math.hypot(...p.map((x,j)=>x-source.vertices[i][j]))-magnitude)<=tol)
}

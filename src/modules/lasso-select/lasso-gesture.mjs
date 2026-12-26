import {selectionStrokeMode,COMBINE_MODES} from '../ui-selection-tool-group/selection-mode.mjs'
import {LASSO_MAX_POINTS,selectLasso,updateLassoSelection} from './lasso-select.mjs'
import {OBJECT_LASSO_MAX_POINTS,selectObjectLasso} from '../../object-lasso-select.mjs'
const sameArray=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const sameScope=(a,b)=>!!a&&!!b&&['epoch','revision','object','mode','xray','viewKey','workspace','tool','origins','active'].every(k=>a[k]===b[k])
export function lassoMode(event,entry,object=false,configured='SET',allowCombine=false){
  if(event?.pointerType!=='mouse'||event.altKey||event.metaKey)return null
  if(entry==='shortcut')return event.button===2&&event.ctrlKey?(event.shiftKey?'SUB':'ADD'):null
  if(entry==='persistent'&&event.button===0)return selectionStrokeMode(event,configured,allowCombine)
  if(entry==='tool'&&event.button===0){
    if(!event.shiftKey&&!event.ctrlKey)return 'SET'
    if(object&&event.shiftKey!==event.ctrlKey)return event.shiftKey?'ADD':'SUB'
  }
  return null
}
export function createLassoGesture({getScope,makeProjection,getSelection,onPath=()=>{},onResult=()=>{},onFinish=()=>{}}){
  let session=null
  function finish(reason,message){
    if(!session)return false
    session=null;onPath(null);onFinish({reason,message});return true
  }
  function check(){
    if(!session)return false
    const now=getSelection()
    if(!sameScope(session.scope,getScope())||!sameArray(session.selected,now.selected)||!sameArray(session.history,now.history)){
      finish('stale','视图、对象或选区已变化，套索已取消。');return false
    }
    return true
  }
  const inBounds=(projection,p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
    p.x>=0&&p.y>=0&&p.x<projection.width&&p.y<projection.height
  function start(event,entry,p,configured='SET',allowCombine=false){
    if(session)return false
    const scope=getScope(),mode=lassoMode(event,entry,scope?.mode==='object',configured,allowCombine)
    if(!mode||!scope||COMBINE_MODES.includes(mode)&&scope.mode!=='object'&&(!scope.xray||!['v','f'].includes(scope.mode)))return false
    if((mode==='SET'||entry==='persistent')&&!scope.xray&&scope.mode!=='object'){
      onFinish({reason:'unsupported-set',message:'实心模式仅支持加选/减选；穿透模式才支持替换。'});return false
    }
    const projection=makeProjection(scope)
    if(!projection||!inBounds(projection,p))return false
    const {selected,history}=getSelection()
    session={mode,scope:{...scope},projection,selected:[...selected],history:[...history],
      pointerId:event.pointerId,button:event.button,path:[{x:p.x,y:p.y}],entry}
    // Native persistent tool is CLICK_DRAG: no visible path for a plain click.
    if(entry!=='persistent')onPath([...session.path],mode)
    return true
  }
  function append(p,force=false){
    if(!inBounds(session.projection,p)){finish('outside','套索已离开视口，未改变选区。');return false}
    const prev=session.path.at(-1)
    const dist=(p.x-prev.x)**2+(p.y-prev.y)**2,object=session.scope.mode==='object'
    if(object?dist<=4:dist<(force?1e-12:4))return true
    if(session.path.length>=(object?OBJECT_LASSO_MAX_POINTS:LASSO_MAX_POINTS)){finish('path-limit','套索路径过长，未改变选区；请分成较短路径。');return false}
    session.path.push({x:p.x,y:p.y});onPath([...session.path],session.mode);return true
  }
  function move(event,p){
    if(!check()||event.pointerId!==session.pointerId)return false
    if(!(event.buttons&(session.button===0?1:2))){finish('lost-button','拖动已中断，未改变选区。');return false}
    return append(p)
  }
  function acceptClick(event){
    if(!check()||session.entry!=='persistent'||session.path.length!==1||
       event.pointerId!==session.pointerId||event.button!==session.button)return false
    // No lasso result is applied for a point click; the caller uses the
    // ordinary depth-aware mouse picker, never a one-point polygon.
    session=null;onPath(null);return true
  }
  function release(event,p){
    if(!check()||event.pointerId!==session.pointerId||event.button!==session.button)return false
    // Native click-drag Object Lasso submits accumulated mouse-move points;
    // the mouse-release itself is not an extra polygon vertex.
    if(session.scope.mode==='object'){
      if(!inBounds(session.projection,p)){finish('outside','套索已离开视口，未改变选区。');return false}
    }else if(!append(p,true))return false
    if(!check())return false
    const current=session
    const choose=current.scope.mode==='object'?selectObjectLasso:selectLasso
    const result=choose(current.projection,current.path,{mode:current.mode,selected:current.selected})
    if(!result.ok){finish(result.reason,result.message);return false}
    const next=updateLassoSelection(current.selected,current.history,result,current.mode)
    if(!next){finish('unsupported','当前套索选区未接入组合模式。');return false}
    // Detach before updating Vue selection: a synchronous scope watcher
    // must not interpret our own successful selection update as stale.
    session=null
    // The sole selection update happens after a fully accepted path.
    onResult(next,result);onPath(null);onFinish({reason:'finished',message:result.note});return true
  }
  return {start,move,release,acceptClick,cancel:()=>finish('cancel','套索已取消，未改变选区。'),check,isActive:()=>!!session}
}

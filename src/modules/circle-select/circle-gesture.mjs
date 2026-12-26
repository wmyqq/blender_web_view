import {CIRCLE_RADIUS_DEFAULT,resizeCircleRadius,circleWheelDirection,circleStrokeCenters,updateCircleSelection} from './circle-select.mjs'
const sameScope=(a,b)=>!!a&&!!b&&['epoch','revision','object','mode','xray','viewKey','origins','active','workspace'].every(k=>a[k]===b[k])
export function createCircleGesture({getScope,makePicker,getSelection,onSelection,onIndicator=()=>{},onFinish=()=>{},onBudgetExceeded=()=>{}}){
  let session=null,radius=CIRCLE_RADIUS_DEFAULT
  function finish(reason='finish'){
    if(!session)return false
    session=null;onIndicator(null);onFinish(reason)
    return true
  }
  function check(){
    if(!session)return false
    if(!sameScope(session.scope,getScope())){finish('scope-changed');return false}
    return true
  }
  function show(){
    if(session)onIndicator(session.center?{...session.center,radius,subtract:session.stroke?.subtract??false}:null)
  }
  const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:null
  function start(center){
    if(session)return false
    const scope=getScope(),picker=scope&&makePicker(scope)
    if(!picker||!['v','e','f','object'].includes(scope.mode)||typeof scope.xray!=='boolean')return false
    session={scope:{...scope},picker,center:point(center),stroke:null}
    show();return true
  }
  function brush(p){
    const active=session?.stroke
    if(!active)return false
    const {selected,history}=getSelection(),selection=new Set(selected),hits=new Set()
    // Native Object C applies at actual mouse events, not interpolated surface samples.
    const object=session.scope.mode==='object'
    const budget=object?null:{remaining:120000,deadline:performance.now()+16}
    for(const center of object?[p]:circleStrokeCenters(active.last,p,radius)){
      const ids=session.picker.pick(center,radius,id=>!hits.has(id)&&(active.subtract?selection.has(id):!selection.has(id)),budget)
      if(ids===null){
        // Never apply a partial brush event when its full visibility proof
        // exceeded the soft deadline. Advance cursor so we can resume.
        active.last=p;onBudgetExceeded('刷选范围过大，这一笔段未应用；请减小半径或放慢重刷。');return false
      }
      for(const id of ids)hits.add(id)
    }
    active.last=p
    const next=updateCircleSelection(selected,history,[...hits],active.subtract)
    if(next.selected.length!==selected.length||!next.selected.every((v,i)=>v===selected[i]))onSelection(next)
    return true
  }
  function down(event,p){
    if(!check())return false
    if(event.button===2){finish();return true}
    if(event.pointerType!=='mouse'||![0,1].includes(event.button)||event.ctrlKey||event.altKey||event.metaKey||session.stroke||!point(p))return true
    session.center=point(p);session.stroke={pointerId:event.pointerId,subtract:event.button===1||!!event.shiftKey,buttons:event.button===1?4:1,last:null}
    brush(session.center);show();return true
  }
  function move(event,p){
    if(!check())return false
    const center=point(p)
    if(!center)return true
    if(session.stroke&&event.pointerId!==session.stroke.pointerId)return true
    if(session.stroke){
      // The pointer-up path normally ends strokes. If an OS loses release
      // while outside/capture, stop before another pointer move can select.
      if(!(event.buttons&session.stroke.buttons)){session.stroke=null;show();return true}
      brush(center)
    }
    session.center=center;show();return true
  }
  function up(event){
    if(!check())return false
    if(session.stroke?.pointerId===event.pointerId)session.stroke=null
    show();return true
  }
  function resize(direction){
    if(!check())return false
    const next=resizeCircleRadius(radius,direction)
    if(next!==null){radius=next;show()}
    return true
  }
  function wheel(event){return check()&&(resize(circleWheelDirection(event)),true)}
  function key(event){
    if(!check())return false
    if(['Escape','Enter','NumpadEnter'].includes(event.code)){finish();return true}
    if(event.code==='NumpadAdd'){resize(1);return true}
    if(event.code==='NumpadSubtract'){resize(-1);return true}
    return true // modal owns all workbench shortcuts
  }
  function leave(){if(session){session.stroke=null;session.center=null;onIndicator(null)}}
  return {start,down,move,up,wheel,key,resize,finish,check,leave,isActive:()=>!!session,radius:()=>radius}
}

import {sameProportionalViewStamp} from '../mesh-23/proportional-view-guard.mjs'
const coordinate=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)
// Fixed-aspect cube from a corner drag on the world XY plane at cursor Z.
// Native primitive_cube_add takes a single size and center, not a box scale.
function fixedPlacement(start,end,baseZ,minDiameter,maxDiameter){
  if(!coordinate(start)||!coordinate(end)||!Number.isFinite(baseZ)||start[2]!==baseZ||end[2]!==baseZ)return null
  const x=end[0]-start[0],y=end[1]-start[1],size=Math.fround(Math.max(Math.abs(x),Math.abs(y)))
  if(size<minDiameter||size>maxDiameter)return null
  const at=[Math.fround(start[0]+(x<0?-1:1)*size/2),Math.fround(start[1]+(y<0?-1:1)*size/2),Math.fround(baseZ+size/2)]
  if(!coordinate(at)||at.some(v=>Math.abs(v)+size/2>10000||Math.fround(v-size/2)===Math.fround(v+size/2)))return null
  return {size,at}
}
export const cubePlacementSpec=(start,end,baseZ)=>fixedPlacement(start,end,baseZ,.0001,1000)
// The UV sphere uses the same signed bounding-square drag; the native
// radius is half the diameter, with its bottom on the cursor plane.
export function spherePlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,2000)
  return spec?{radius:spec.size/2,at:spec.at}:null
}
// Native Ico Sphere at subdivisions=2 has poles at radius ±Z, verified in
// Blender 4.3.2. The circle is its nominal diameter guide, not its faceted silhouette.
export const icoSpherePlacementSpec=spherePlacementSpec
// Same circle placement contract, with a deliberately fixed native height
// equal to diameter. Blender's native cylinder depth is limited to 1000.
export function cylinderPlacementSpec(start,end,baseZ){
  const spec=fixedPlacement(start,end,baseZ,.0002,1000)
  return spec?{radius:spec.size/2,depth:spec.size,at:spec.at}:null
}
// Cone's bottom diameter and fixed height are identical to Cylinder's
// placement envelope; its native top radius is a separate fixed zero.
export function conePlacementSpec(start,end,baseZ){
  return cylinderPlacementSpec(start,end,baseZ)
}
const ns='http://www.w3.org/2000/svg'
export function mountCubePlacement({canvas,host,enabled,scope,view,worldAt,project,preview,commit,cancel}){
  const doc=canvas.ownerDocument,win=doc.defaultView
  const overlay=doc.createElementNS(ns,'svg'),polygon=doc.createElementNS(ns,'polygon'),coneWire=doc.createElementNS(ns,'path')
  overlay.classList.add('cube-placement-guide');overlay.setAttribute('aria-hidden','true')
  Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'none',pointerEvents:'none',zIndex:5})
  polygon.setAttribute('fill','rgba(243,180,82,.15)');polygon.setAttribute('stroke','#f3b452')
  polygon.setAttribute('stroke-width','1.5');polygon.setAttribute('stroke-dasharray','5 3')
  coneWire.setAttribute('class','cone-placement-wire');coneWire.setAttribute('fill','none')
  coneWire.setAttribute('stroke','#f3b452');coneWire.setAttribute('stroke-dasharray','3 3')
  coneWire.setAttribute('stroke-width','1')
  overlay.append(polygon,coneWire);host.append(overlay)
  let drag=null,retired=null
  function hide(){overlay.style.display='none';polygon.removeAttribute('points');coneWire.removeAttribute('d')}
  function clear(retire=true){
    const d=drag;drag=null;hide()
    if(d){if(retire)retired=d.id;if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id)}
  }
  function abort(message){const s=drag?.scope??scope();clear();if(s)cancel(s,message)}
  const consume=e=>{e.preventDefault();e.stopImmediatePropagation()}
  const current=()=>{
    const s=scope()
    return drag&&s===drag.scope&&enabled()&&sameProportionalViewStamp(drag.view,view())
  }
  function evaluate(e){
    if(!current())return null
    const p=worldAt(e,drag.scope.baseZ)
    if(!p)return null
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return {small:true}
    const sphere=drag.scope.kind==='uv_sphere',ico=drag.scope.kind==='ico_sphere',cylinder=drag.scope.kind==='cylinder',cone=drag.scope.kind==='cone',round=sphere||ico||cylinder||cone
    const spec=sphere?spherePlacementSpec(drag.start,p,drag.scope.baseZ):ico?icoSpherePlacementSpec(drag.start,p,drag.scope.baseZ):cylinder?cylinderPlacementSpec(drag.start,p,drag.scope.baseZ):cone?conePlacementSpec(drag.start,p,drag.scope.baseZ):cubePlacementSpec(drag.start,p,drag.scope.baseZ)
    if(!spec)return {small:true}
    const [x,y,z]=spec.at,h=round?spec.radius:spec.size/2
    // This polygon is a placement guide, not generated/blender mesh data.
    // A 32-point world circle represents the nominal radius, not a faceted silhouette.
    const points=round?Array.from({length:32},(_,i)=>{
      const a=i*Math.PI/16;return [x+h*Math.cos(a),y+h*Math.sin(a),z-h]
    }):[[x-h,y-h,z-h],[x+h,y-h,z-h],[x+h,y+h,z-h],[x-h,y+h,z-h]]
    const corners=points.map(project)
    if(corners.some(p=>!p))return {small:true}
    const apex=cone?project([x,y,z+h]):null
    if(cone&&!apex)return {small:true}
    return {spec,corners,apex}
  }
  function down(e){
    if(retired===e.pointerId)retired=null
    if(!enabled()&&!drag)return
    consume(e)
    if(drag||e.pointerType!=='mouse'||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey){abort('放置已取消');return}
    canvas.focus({preventScroll:true})
    const s=scope(),stamp=view(),start=s&&worldAt(e,s.baseZ)
    if(!s||!stamp||!start){abort('当前视角或平面不能放置');return}
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start,scope:s,view:stamp}
    try{canvas.setPointerCapture(e.pointerId)}catch{abort('无法捕获放置指针')}
  }
  function move(e){
    if(!drag)return
    consume(e)
    if(e.pointerId!==drag.id)return
    if(!(e.buttons&1)){abort('放置拖动已中断');return}
    const result=evaluate(e)
    if(!result){abort('放置范围或视角已变化');return}
    if(result.small){hide();preview(null);return}
    overlay.dataset.kind=drag.scope.kind??'cube'
    polygon.setAttribute('points',result.corners.map(p=>p.x+','+p.y).join(' '));overlay.style.display='block'
    if(result.apex){
      const a=result.apex
      coneWire.setAttribute('d',[0,8,16,24].map(i=>`M${a.x} ${a.y}L${result.corners[i].x} ${result.corners[i].y}`).join(' '))
    }else coneWire.removeAttribute('d')
    preview(result.spec)
  }
  function up(e){
    if(!drag){if(retired===e.pointerId){consume(e);retired=null}return}
    consume(e)
    if(e.pointerId!==drag.id)return
    const s=drag.scope,result=e.button===0?evaluate(e):null
    clear(false)
    if(!result?.spec){cancel(s,'未形成有效的拖动几何体');return}
    commit(s,result.spec)
  }
  function lost(e){if(drag?.id===e.pointerId)abort('放置指针已中断')}
  function wheel(e){if(drag){consume(e);abort('调整视图，放置已取消')}}
  function interrupt(){if(drag)abort('放置视图或焦点已变化')}
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',lost],['lostpointercapture',lost],['blur',interrupt]]
  for(const [name,fn]of listeners)canvas.addEventListener(name,fn,true)
  canvas.addEventListener('wheel',wheel,{capture:true,passive:false})
  win?.addEventListener('resize',interrupt);win?.addEventListener('blur',interrupt)
  return {clear,close(){clear();for(const [name,fn]of listeners)canvas.removeEventListener(name,fn,true);canvas.removeEventListener('wheel',wheel,true);win?.removeEventListener('resize',interrupt);win?.removeEventListener('blur',interrupt);overlay.remove()}}
}

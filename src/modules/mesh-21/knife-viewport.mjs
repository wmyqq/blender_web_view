import * as T from 'three'
import {KNIFE_TRI_LIMIT,knifeAnchorAt,knifeFoldedAnchorAt,prepareKnifeProjection} from './knife-projection.mjs'
import {foldedRouteIntent} from '../mesh-24/folded-route.mjs'

export function createKnifeViewport({group,frame,readView,feedback,canceled,commit}){
  const overlay=new T.Group()
  group.add(overlay)
  let active=null,pose=null,first=null,second=null,hover=null,lastMessage='',lastHoverAt=-Infinity,canPath=false,canFold=false,lockedCrossings=[]
  const point=p=>new T.Vector3(p[0],p[2],-p[1])
  function clearOverlay(){
    for(const o of [...overlay.children]){
      overlay.remove(o);o.geometry.dispose();o.material.dispose()
    }
  }
  function draw(){
    clearOverlay()
    const candidate=second??hover?.anchor
    const crossings=second?lockedCrossings:hover?.crossings??[]
    const pts=first?[first.local,...crossings.map(x=>x.local),...(candidate?[candidate.local]:[])]:candidate?[candidate.local]:[]
    if(pts.length){
      const geometry=new T.BufferGeometry().setFromPoints(pts.map(point))
      const dots=new T.Points(geometry,new T.PointsMaterial({
        color:first?0xffb84d:0x84dac1,size:10,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false,
      }))
      dots.renderOrder=21;dots.raycast=()=>{};overlay.add(dots)
      if(pts.length>=2){
        const line=new T.Line(geometry.clone(),new T.LineBasicMaterial({
          color:second?0x84dac1:0xffaf55,transparent:!second,opacity:second?1:.74,depthTest:false,depthWrite:false,toneMapped:false,
        }))
        line.renderOrder=20;line.raycast=()=>{};overlay.add(line)
      }
    }
    frame()
  }
  function tell(text){
    if(text===lastMessage)return
    lastMessage=text;feedback?.(text)
  }
  function clear(){
    if(!active)return
    active=pose=first=second=hover=null
    lastMessage='';lastHoverAt=-Infinity;canPath=false;canFold=false;lockedCrossings=[]
    draw()
  }
  function cancel(reason='已取消 Knife 切割，未写入存档。'){
    if(!active)return
    clear();canceled?.(reason)
  }
  function unchanged(){
    const v=readView()
    if(!v||!pose||v.mesh!==pose.mesh||v.camera!==pose.camera||v.sourceTriangles!==pose.sourceTriangles||
      v.rect.width!==pose.width||v.rect.height!==pose.height||
      !v.camera.matrixWorldInverse.equals(pose.view)||!v.camera.projectionMatrix.equals(pose.projection)||
      !group.matrixWorld.equals(pose.world)||v.context.length!==pose.context.length||
      v.context.some((o,i)=>o!==pose.context[i][0]||!o.matrixWorld.equals(pose.context[i][1])))
      return false
    return true
  }
  function check(){
    if(!active)return false
    if(unchanged())return true
    cancel('视图或原始网格已变化，Knife 已取消。');return false
  }
  function begin(){
    clear()
    const v=readView()
    if(!v?.mesh||!Array.isArray(v.sourceTriangles))return '当前没有可用的原始实心网格。'
    const {camera,mesh,sourceTriangles,rect,context}=v
    const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const activeMatrix=new T.Matrix4().multiplyMatrices(matrix,group.matrixWorld)
    const clip=(p,m)=>new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(m).toArray()
    const cache=mesh.vertices.map(p=>clip(point(p),activeMatrix))
    const occluders=[]
    for(const obj of context){
      const geom=obj.geometry,pos=geom?.getAttribute('position'),idx=geom?.getIndex()
      const n=idx?.count??pos?.count??-1,range=geom?.drawRange
      if(!pos||n<0||n%3||range?.start!==0||range?.count<n||geom.groups.length>1||
          sourceTriangles.length+occluders.length+n/3>KNIFE_TRI_LIMIT)
        return '可见遮挡三角面无法核验或超过 8192 面上限。'
      const m=new T.Matrix4().multiplyMatrices(matrix,obj.matrixWorld),p=new T.Vector3()
      const proj=Array.from({length:pos.count},(_,i)=>clip(p.fromBufferAttribute(pos,i),m))
      for(let i=0;i<n;i+=3)occluders.push([0,1,2].map(j=>proj[idx?idx.getX(i+j):i+j]))
    }
    const prepared=prepareKnifeProjection({mesh,clip:cache,sourceTriangles,contextTriangles:occluders,
      width:rect.width,height:rect.height})
    if(prepared.reason)return prepared.reason
    active=prepared.value
    canPath=mesh.knifePathBlock===null
    canFold=mesh.knifeFoldedPathBlock===null
    pose={mesh,camera,sourceTriangles,width:rect.width,height:rect.height,view:camera.matrixWorldInverse.clone(),
      world:group.matrixWorld.clone(),projection:camera.projectionMatrix.clone(),
      context:context.map(o=>[o,o.matrixWorld.clone()])}
    tell(canFold?'Knife：同面、连续共面或受限折面；靠近可见边界，绿色吸附点出现后点击第一点 · Esc 取消。':canPath?'Knife：同一面，或 2–8 个连续共面凸面。靠近可见原始顶点或边，绿色吸附点出现后点击第一点 · Esc 取消。':
      '单面切割 Knife：从一个可见凸平面的内侧靠近顶点或边，绿色吸附点出现后点击第一点 · Esc 取消。')
    return null
  }
  function pick(p,locked){
    const h=knifeAnchorAt(active,p,canPath||canFold?null:locked)
    return h.value||!canFold?h:knifeFoldedAnchorAt(active,p,null)
  }
  function leave(){if(hover){hover=null;draw()}}
  function move(p,now=performance.now()){
    if(!active||second)return
    if(!check())return
    // The first anchor must follow the exact final mouse position, including
    // an invalid target or a move directly from one adjacent edge to another.
    // Like the click below, this uses the original guarded boundary pick.
    if(!first){
      const hit=pick(p,null)
      if(!hit.value){leave();return}
      hover={anchor:hit.value,crossings:[]};draw()
      return
    }
    if(now-lastHoverAt<40)return
    lastHoverAt=now
    const hit=pick(p,first.face),candidate=hit.value
    const route=candidate&&foldedRouteIntent(active,first,candidate,canPath,canFold)
    const next=route?.value?{anchor:candidate,crossings:route.crossings}:null
    if(!next&&!hover)return
    hover=next;draw()
  }
  function click(p){
    if(!check())return
    if(second){tell('两个切点已锁定 · Enter 写入 Blender，Esc 取消。');return}
    const hit=pick(p,first?.face??null)
    if(hit.reason){leave();tell(hit.reason);return}
    if(first){
      const candidate=foldedRouteIntent(active,first,hit.value,canPath,canFold)
      if(candidate.reason){leave();tell(candidate.reason);return}
      second=hit.value;lockedCrossings=candidate.crossings
      tell(candidate.folded?candidate.value.faces.length+' 个折面的逐段可见候选已核验 · Enter 写入 Blender，Esc 取消。':candidate.value.faces?candidate.value.faces.length+' 个共面原始面的候选直线已核验 · Enter 写入 Blender，Esc 取消。':
        '单面候选线已核验 · Enter 写入 Blender，Esc 取消。')
    }else{
      first=hit.value
      tell('已锁定原始面 #'+first.face+(canFold?'；在同面、连续共面或受限折面的另一端点选边界。':canPath?'；在同一面或连续共面路径的另一端点选边界。':
        '；在同一面的其他边或顶点选第二点。'))
    }
    hover=null;lastHoverAt=-Infinity;draw()
  }
  function confirm(){
    if(!check())return false
    if(!second){tell('还没有可写入的两点候选线。');return false}
    const result=foldedRouteIntent(active,first,second,canPath,canFold)
    if(result.reason){tell(result.reason);return false}
    clear();commit?.(result.value)
    return true
  }
  return {begin,clean:clear,cancel,check,click,move,leave,confirm,isActive:()=>!!active,
    close(){clear();group.remove(overlay)}}
}

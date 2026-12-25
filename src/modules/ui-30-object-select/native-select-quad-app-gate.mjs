// Formal App selector gate. Actual backend currently exports no V2
// capability/route: default provider null. This module emits no HTTP itself.
import {readNativeQuadAppAuthority,canClaimNativeQuadAppAuthority} from './native-select-quad-app-binding.mjs'
import {createVerifiedNativeQuadAppLane,UI30_LANE_QUADS,UI30_LANE_LEGACY} from './native-select-lanes-v2-draft.mjs'
export function createNativeQuadAppGate({bindingNow,subscribeBinding,readHost,subscribe,authNow,tetraAuthorityNow=()=>null,selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,notify=()=>{},onChange=()=>{}}){
 if(![bindingNow,subscribeBinding,readHost,subscribe,authNow,tetraAuthorityNow,closeOwnedMenu,notify,onChange].every(x=>typeof x==='function'))throw Error('quad App gate dependencies')
 let binding=null,proof=null,core=null,stop=null,stopBinding=null,active=false,retired=false,closed=false,loading=false
 const change=()=>{try{onChange()}catch{}},tell=x=>{try{notify(x)}catch{}}
 function eligible(handle){
  try{
   const v=readNativeQuadAppAuthority(handle);if(!v)return null
   const r=readHost(),s=r?.state,tetra=tetraAuthorityNow()
   if(tetra?.auth===v.auth&&tetra?.session===v.scope.session)return null
   return v.auth===authNow()&&s&&s.version==='5.3.1'&&s.buildHash===v.scope.buildHash&&s.scene===v.scope.scene&&s.revision===v.scope.revision&&
    r.display==='object'&&r.workspace==='layout'&&r.layout?.name===v.scope.workspace&&r.layout?.screen==='Layout'&&r.online===true&&
    r.preview===false&&r.sceneCamera===false&&r.local===false?v:null
  }catch{return null}
 }
 function available(){try{const handle=bindingNow();return !closed&&!active&&canClaimNativeQuadAppAuthority(handle)&&!!eligible(handle)}catch{return false}}
 function stopSignals(){stop?.();stop=null;stopBinding?.();stopBinding=null}
 function ensure(){
  if(!active||closed||retired)return false
  let good=false;try{good=bindingNow()===binding&&eligible(binding)===proof}catch{}
  if(!good){
   // Sticky: a newly returned binding/old auth cannot silently revive an
   // explicitly active lane. Cancel exact old owner and forget session.
   retired=true;core?.revoke({forgetSession:true});change()
  }
  return good
 }
 function activate(){
  if(!available())return false
  let h,p;try{h=bindingNow();p=eligible(h)}catch{return false}
  if(!p)return false
  let candidate
  try{
   candidate=createVerifiedNativeQuadAppLane({binding:h,bindingNow,readHost,subscribe,authNow,selectionRef,anchorRef,editSelectionRef,closeOwnedMenu,
    notify:x=>{tell(x);change()}})
   if(!candidate||!candidate.setLane(UI30_LANE_QUADS))return false
   binding=h;proof=p;core=candidate;active=true;retired=false
   const un=subscribe(()=>{if(active)ensure()})
   if(typeof un!=='function')throw Error('quad authenticated binding observer missing')
   if(!active||closed){un();return false}
   stop=un
   // Track provider transitions independently of Vue/public host updates.
   // A binding ABA with unchanged state/geometry must still retire.
   const bindingUn=subscribeBinding(()=>{if(active)ensure();change()})
   if(typeof bindingUn!=='function')throw Error('quad binding lifecycle signal missing')
   if(!active||closed){bindingUn();return false}
   stopBinding=bindingUn;ensure();change();return true
  }catch{
   candidate?.dispose();stopSignals();active=false;retired=false;binding=proof=core=null;change();return false
  }
 }
 async function revalidate(){
  if(!active||loading||!ensure())return null
  loading=true;change();const c=core
  try{
   const cap=await c.revalidate()
   return active&&core===c&&ensure()?cap:null
  }finally{
   if(core===c){loading=false;change()}
  }
 }
 function deactivate(){
  if(!active)return true
  // Cannot interrupt the three-ref synchronous commit. Explicit off/switch
  // must wait for the owner. If retirement was deferred, retry after it.
  if(!core.setLane(UI30_LANE_LEGACY))return false
  core.dispose();stopSignals();binding=proof=core=null;active=false;retired=false;loading=false;change();return true
 }
 function keyboard(e){if(!active)return {route:'legacy',done:null};ensure();return core.keyboard(e)}
 function rows(trigger=null,menu=null){if(!active)return [];ensure();return core.rows(trigger,menu)}
 function openMenu(trigger,menu){if(!active||!ensure())return null;return core.openMenu(trigger,menu)}
 function selectMenu(ticket,row,event){if(!active)return false;ensure();return core.selectMenu(ticket,row,event)}
 function cancel(){return active?core.closeMenu():false}
 function dispose(){
  if(closed)return;closed=true
  core?.dispose();stopSignals();binding=proof=core=null;active=false;loading=false;retired=true;change()
 }
 return Object.freeze({available,activate,revalidate,deactivate,keyboard,rows,openMenu,selectMenu,cancel,dispose,
  get availableCapability(){return active&&!retired?core.capability:null},get loading(){return loading},get active(){return active},get retired(){return retired}})
}
// Shared actual App menu/key handlers delegate to one lane only. Existing
// tetra functions keep their exact old behavior when the quad selection
// switch is off. No automatic delegation to tetra after a quad refusal.
export function createNativeSelectAppControllerRouter({tetra,quad,quadSelected}){
 const selected=()=>quadSelected()?quad:tetra
 return Object.freeze({handleKey:e=>quadSelected()?quad.keyboard(e):tetra.handleKey(e),
  openMenu:(trigger,menu)=>selected().openMenu(trigger,menu),
  selectMenu:(ticket,row,event)=>selected().selectMenu(ticket,row,event),
  cancel:()=>selected().cancel(),
  dispose:()=>{tetra.dispose();quad.dispose()}})
}

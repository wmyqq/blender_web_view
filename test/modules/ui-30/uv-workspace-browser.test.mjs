import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn,label){
 for(let i=0;i<240;i++){const v=await fn();if(v)return v;await sleep(35)}
 throw Error('Timeout: '+label)
}
const near=(a,b,tolerance=1)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`)

test('UI-30 actual Chrome pane layout, drag/keyboard/focus/independent UV and 3D zoom, resize and teardown',
 {skip:!chrome,timeout:120000},async()=>{
 const root=resolve(import.meta.dirname,'../../..')
 const profile=await mkdtemp(join(tmpdir(),'ui30-browser-'))
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['vue','three']}})
 let child,ws,stderr=''
 try{
  await server.listen()
  child=spawn(chrome,['--headless=new','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--use-gl=angle','--use-angle=swiftshader','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']})
  child.stderr.on('data',b=>{stderr+=String(b)})
  const port=await until(async()=>{
   if(child.exitCode!==null)throw Error('Chrome exited '+child.exitCode+': '+stderr.slice(-1500))
   try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}
  },'Chrome software-test launcher')
  const rows=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())
  ws=new WebSocket(rows.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open')
  let next=0;const pending=new Map()
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function call(method,params={}){
   const id=++next
   const response=new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method))},15000)
    pending.set(id,r=>{clearTimeout(timer);pending.delete(id);ok(r)})
   })
   ws.send(JSON.stringify({id,method,params}))
   const value=await response;assert.ok(!value.error,JSON.stringify(value.error))
   return value.result
  }
  async function evaluate(expression){
   const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1920,height:1200,deviceScaleFactor:1,mobile:false})
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ui-30/browser/index.html'})
  await until(()=>evaluate('window.ui30Fixture?.ready()'),'mounted UV/viewport fixture')
  const snapshot=()=>evaluate(`(()=>{
   const q=s=>document.querySelector(s)
   const host=q('.ui30-workspace')
   const info=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}
   const uv=q('[data-ui30-area=uv]'),viewport=q('[data-ui30-area=viewport]'),sep=q('[data-ui30-area=separator]')
   const active=document.activeElement
   return {host:info(host),uv:info(uv),viewport:info(viewport),separator:info(sep),
    uvSurface:info(q('.uv-viewer-surface')),uvCanvas:info(q('.uv-viewer-surface canvas')),viewFixture:info(q('[data-viewport-fixture]')),
    axis:host?.dataset.uvWorkspaceAxis,aria:sep?{orientation:sep.getAttribute('aria-orientation'),now:sep.getAttribute('aria-valuenow'),min:sep.getAttribute('aria-valuemin'),max:sep.getAttribute('aria-valuemax'),disabled:sep.getAttribute('aria-disabled')}:null,
    focus:active?.className||active?.id||active?.tagName,activeId:active?.id,
    activeArea:active?.closest?.('[data-ui30-area]')?.dataset.ui30Area,
    state:JSON.parse(JSON.stringify(window.ui30Fixture.state))}
  })()`)
  const waitState=async(predicate,label)=>until(async()=>{const s=await snapshot();return predicate(s)?s:null},label)
  const center=r=>({x:Math.floor(r.x+r.w/2),y:Math.floor(r.y+r.h/2)})
  async function mouse(type,point,button='left',buttons=0){
   return call('Input.dispatchMouseEvent',{type,...point,button,buttons,...(type==='mousePressed'||type==='mouseReleased'?{clickCount:1}:{})})
  }
  async function click(point){await mouse('mousePressed',point,'left',1);await mouse('mouseReleased',point,'left',0)}
  async function key(keyName,code,virtual,shift=false,text){
   const modifiers=shift?8:0
   await call('Input.dispatchKeyEvent',{type:'keyDown',key:keyName,code,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual,modifiers,...(text?{text}: {})})
   await call('Input.dispatchKeyEvent',{type:'keyUp',key:keyName,code,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual,modifiers})
  }
  async function wheel(point,dy){await call('Input.dispatchMouseEvent',{type:'mouseWheel',...point,deltaX:0,deltaY:dy})}
  function aligned(s){
   assert.ok(s.host&&s.uv&&s.viewport)
   near(s.uv.x,s.host.x,0);near(s.uv.y,s.host.y,0)
   if(s.axis==='x'){
    near(s.viewport.x,s.uv.x+s.uv.w+1,0);near(s.uv.w+s.viewport.w+1,s.host.w,0)
    near(s.uv.h,s.host.h,0);near(s.viewport.h,s.host.h,0)
   }else{
    near(s.viewport.y,s.uv.y+s.uv.h+1,0);near(s.uv.h+s.viewport.h+1,s.host.h,0)
    near(s.uv.w,s.host.w,0);near(s.viewport.w,s.host.w,0)
   }
   if(s.uvCanvas&&s.uvSurface){near(s.uvCanvas.w,s.uvSurface.w,0);near(s.uvCanvas.h,s.uvSurface.h,0)}
  }
  const evidence={}
  let s=await waitState(s=>s.host?.w===1586&&s.uv?.w>0&&s.state.uvView,'native-sized editor host')
  aligned(s);assert.equal(s.axis,'x');assert.equal(s.uv.w,802);assert.equal(s.viewport.w,783)
  assert.equal(s.host.h,1034);assert.equal(s.aria.orientation,'vertical');assert.equal(s.separator.w,9)
  evidence.default={host:[s.host.w,s.host.h],uv:[s.uv.w,s.uv.h],viewport:[s.viewport.w,s.viewport.h],separatorHit:s.separator.w,aria:s.aria}

  // Real pointer capture drag: draft changes while mouse down, one event only at release.
  const count=s.state.ratios.length,start=center(s.separator)
  await mouse('mousePressed',start,'left',1)
  await mouse('mouseMoved',{x:start.x+95,y:start.y},'left',1)
  s=await waitState(s=>s.uv.w===897,'pointer draft width')
  assert.equal(s.state.ratios.length,count)
  await mouse('mouseReleased',{x:start.x+95,y:start.y},'left',0)
  s=await waitState(s=>s.state.ratios.length===count+1,'pointer committed split')
  assert.equal(s.uv.w,897);assert.equal(s.state.ratios.at(-1).axis,'x')
  assert.equal(s.activeArea,'separator')
  evidence.drag={uvAfter:s.uv.w,ratio:s.state.ratios.at(-1).ratio,commits:s.state.ratios.length-count}

  // Keyboard resize events belong to separator, not outer/global route.
  const keyCount=s.state.outerKey.length
  await key('ArrowRight','ArrowRight',39)
  s=await waitState(s=>s.uv.w===905,'keyboard split step')
  await key('ArrowLeft','ArrowLeft',37,true)
  s=await waitState(s=>s.uv.w===873,'keyboard shift split step')
  assert.equal(s.state.outerKey.length,keyCount)
  const committed=s.uv.w,ratioEvents=s.state.ratios.length
  let p=center(s.separator)
  await mouse('mousePressed',p,'left',1)
  await mouse('mouseMoved',{x:p.x-60,y:p.y},'left',1)
  await waitState(s=>s.uv.w===committed-60,'cancelable pointer draft')
  await key('Escape','Escape',27)
  await mouse('mouseReleased',{x:p.x-60,y:p.y},'left',0)
  s=await waitState(s=>s.uv.w===committed,'Escape restored committed ratio')
  assert.equal(s.state.ratios.length,ratioEvents)
  evidence.keyboard={step:8,shiftStep:32,escapeRestored:s.uv.w}
  await key('Home','Home',36)
  s=await waitState(s=>s.uv.w===220,'Home minimum UV width')
  await key('End','End',35)
  s=await waitState(s=>s.viewport.w===300,'End minimum viewport width')
  await evaluate('window.ui30Fixture.reset()')
  s=await waitState(s=>s.uv.w===802,'reset native ratio')
  evidence.boundaries={uvMin:220,viewportMin:300,resetWidth:s.uv.w}

  // Edit permission callback prevents both pointer/keyboard changes.
  await evaluate('window.ui30Fixture.setAllowed(false)')
  s=await waitState(s=>s.aria.disabled==='true','disabled divider')
  const frozen=s.uv.w,disabledCount=s.state.ratios.length
  p=center(s.separator)
  await click(p);await key('ArrowRight','ArrowRight',39)
  await mouse('mousePressed',p,'left',1);await mouse('mouseMoved',{x:p.x+80,y:p.y},'left',1)
  await mouse('mouseReleased',{x:p.x+80,y:p.y},'left',0)
  s=await snapshot();assert.equal(s.uv.w,frozen);assert.equal(s.state.ratios.length,disabledCount)
  await evaluate('window.ui30Fixture.setAllowed(true)')
  s=await waitState(s=>s.aria.disabled==='false','enabled divider')
  // External grab state need not be a reactive Vue ref; actual event handlers
  // must read canChange directly even while cached ARIA is still enabled.
  await evaluate('window.ui30Fixture.setExternalAllowed(false)')
  s=await snapshot();assert.equal(s.aria.disabled,'false')
  const directGateCount=s.state.ratios.length,pDirect=center(s.separator)
  await click(pDirect);await key('ArrowRight','ArrowRight',39)
  await mouse('mousePressed',pDirect,'left',1);await mouse('mouseMoved',{x:pDirect.x+40,y:pDirect.y},'left',1)
  await mouse('mouseReleased',{x:pDirect.x+40,y:pDirect.y},'left',0)
  s=await snapshot();assert.equal(s.uv.w,frozen);assert.equal(s.state.ratios.length,directGateCount)
  await evaluate('window.ui30Fixture.setExternalAllowed(true)')
  evidence.nonreactiveGate=true

  // Actual existing UvViewer consumes wheel and +/= keys, with real canvas
  // geometry snapshots from its public overlay slot. Independent 3D camera
  // is a test fixture, not the production viewport.
  s=await snapshot()
  const outerBefore=s.state.outerWheel,keysBefore=s.state.outerKey.length,zoomBefore=s.state.viewportZoom
  const uvBefore=s.state.uvView.scale/s.state.uvView.fitScale
  await click(center(s.uvSurface))
  await wheel(center(s.uvSurface),-180)
  s=await waitState(s=>s.state.uvView.scale/s.state.uvView.fitScale>uvBefore*1.2,'UV wheel actual scale')
  assert.equal(s.state.viewportZoom,zoomBefore)
  assert.equal(s.state.outerWheel,outerBefore)
  assert.equal(s.activeArea,'uv')
  const ratioAfterWheel=s.state.uvView.scale/s.state.uvView.fitScale
  await key('=','Equal',187,false,'=')
  s=await waitState(s=>s.state.uvView.scale/s.state.uvView.fitScale>ratioAfterWheel*1.2,'UV keyboard zoom')
  assert.equal(s.state.outerKey.length,keysBefore)
  assert.equal(s.state.viewportZoom,zoomBefore)
  const uvZoom=s.state.uvView.scale/s.state.uvView.fitScale
  await click(center(s.viewFixture));await wheel(center(s.viewFixture),-150)
  s=await waitState(s=>s.state.viewportZoom>zoomBefore,'independent 3D camera zoom')
  near(s.state.uvView.scale/s.state.uvView.fitScale,uvZoom,1e-6)
  assert.equal(s.activeArea,'viewport')
  const cameraZoom=s.state.viewportZoom
  assert.ok(s.state.focus.includes('uv-plane')&&s.state.focus.includes('viewport')&&s.state.focus.includes('separator'))
  evidence.zoom={uvBefore,uvAfter:uvZoom,viewportBefore:zoomBefore,viewportAfter:cameraZoom,focused:s.state.focus.slice(-5)}

  await evaluate('window.ui30Fixture.setSize(1000,700)')
  s=await waitState(s=>s.host.w===1000&&s.uv.w+s.viewport.w+1===s.host.w&&s.state.uvView?.width===s.uvSurface?.w,'wide ResizeObserver')
  aligned(s);near(s.state.uvView.scale/s.state.uvView.fitScale,uvZoom,1e-6)
  assert.equal(s.state.viewportZoom,cameraZoom)
  // Commit a new X split and retain across stack crossover.
  p=center(s.separator);await mouse('mousePressed',p,'left',1);await mouse('mouseMoved',{x:p.x+60,y:p.y},'left',1);await mouse('mouseReleased',{x:p.x+60,y:p.y},'left',0)
  s=await waitState(s=>s.state.ratios.at(-1)?.axis==='x'&&s.uv.w>530,'wide ratio persisted')
  const wideWidth=s.uv.w
  const wideCommitCount=s.state.ratios.length
  const wideRatio=s.state.ratios.at(-1).ratio
  p=center(s.separator);await mouse('mousePressed',p,'left',1)
  await mouse('mouseMoved',{x:p.x-50,y:p.y},'left',1)
  await waitState(s=>s.uv.w===wideWidth-50,'draft before host resize')
  await evaluate('window.ui30Fixture.setSize(1100,700)')
  s=await waitState(s=>s.host.w===1100&&s.uv.w===Math.round(1099*wideRatio),'host resize cancels active draft')
  await mouse('mouseReleased',{x:p.x-50,y:p.y},'left',0)
  assert.equal(s.state.ratios.length,wideCommitCount)
  await evaluate('window.ui30Fixture.setSize(1000,700)')
  await waitState(s=>s.uv.w===wideWidth,'original committed wide ratio preserved after aborted resize')
  evidence.resizeCanceledDrag=true
  await evaluate('window.ui30Fixture.setSize(500,600)')
  s=await waitState(s=>s.axis==='y'&&s.host.w===500&&s.uv.h+s.viewport.h+1===s.host.h&&s.state.uvView?.width===s.uvSurface?.w,'narrow axis')
  aligned(s);assert.equal(s.aria.orientation,'horizontal')
  near(s.state.uvView.scale/s.state.uvView.fitScale,uvZoom,1e-6)
  const stackInitial=s.uv.h
  p=center(s.separator);await click(p);await key('ArrowDown','ArrowDown',40)
  s=await waitState(s=>s.uv.h===stackInitial+8,'narrow keyboard vertical split')
  const stackHeight=s.uv.h
  const stackCommitCount=s.state.ratios.length
  await key('ArrowRight','ArrowRight',39)
  s=await snapshot();assert.equal(s.uv.h,stackHeight);assert.equal(s.state.ratios.length,stackCommitCount)
  await evaluate('window.ui30Fixture.setSize(1000,700)')
  s=await waitState(s=>s.axis==='x'&&s.uv.w===wideWidth,'wide ratio restored after stack')
  await evaluate('window.ui30Fixture.setSize(500,600)')
  s=await waitState(s=>s.axis==='y'&&s.uv.h===stackHeight,'stack ratio separately restored')
  evidence.responsive={wideWidth,stackHeight,nativeModeZoomPreserved:s.state.uvView.scale/s.state.uvView.fitScale}

  // Workspace-key ratios are separate, and returning preserves committed Y.
  await evaluate("window.ui30Fixture.setWorkspaceKey('Other Workspace')")
  s=await waitState(s=>s.uv.h===stackInitial,'new workspace default ratio')
  await evaluate("window.ui30Fixture.setWorkspaceKey('UV Editing')")
  s=await waitState(s=>s.uv.h===stackHeight,'original workspace keyed ratio restored')
  const originalMount=s.state.viewportMount
  const oldUvMount=s.state.uvMount
  // Focus UV child and close: removed focused element should return focus
  // to the still-mounted 3D viewport, not steal arbitrary external focus.
  await click(center(s.uvSurface))
  s=await waitState(s=>s.activeArea==='uv','focused UV before close')
  await evaluate('window.ui30Fixture.setOpen(false)')
  s=await waitState(s=>s.axis==='none'&&!s.uv&&!s.separator&&s.activeArea==='viewport','close restores 3D focus')
  assert.equal(s.viewport.w,s.host.w);assert.equal(s.viewport.h,s.host.h)
  assert.equal(s.state.viewportMount,originalMount);assert.equal(s.state.viewportUnmount,0)
  assert.equal(s.state.viewportZoom,cameraZoom);assert.equal(s.state.uvUnmount,1)
  await evaluate('window.ui30Fixture.setOpen(true)')
  s=await waitState(s=>s.axis==='y'&&s.uv.h===stackHeight&&s.state.uvView,'reopen remembered split')
  assert.equal(s.state.viewportMount,originalMount);assert.equal(s.state.viewportZoom,cameraZoom)
  assert.equal(s.state.uvMount,oldUvMount+1)
  near(s.state.uvView.scale/s.state.uvView.fitScale,1,1e-6)
  // An external focus must not be stolen when hidden.
  const outside=await evaluate("(()=>{const r=document.querySelector('#reset').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
  await click(outside)
  s=await waitState(s=>s.activeId==='reset','external control focus')
  await evaluate('window.ui30Fixture.setOpen(false)')
  s=await waitState(s=>!s.uv&&s.activeId==='reset','external focus retained')
  await evaluate('window.ui30Fixture.setOpen(true)')
  s=await waitState(s=>s.uv&&s.state.uvView,'second reopen')
  // Closing while separator itself is focused also rehomes focus.
  await click(center(s.separator))
  await waitState(s=>s.activeArea==='separator','separator focus before close')
  await evaluate('window.ui30Fixture.setOpen(false)')
  s=await waitState(s=>!s.uv&&s.activeArea==='viewport','separator close returns 3D focus')
  await evaluate('window.ui30Fixture.setOpen(true)')
  s=await waitState(s=>s.uv&&s.state.uvView,'third reopen')
  evidence.lifecycle={viewportMount:s.state.viewportMount,viewportUnmount:s.state.viewportUnmount,
    uvMount:s.state.uvMount,uvUnmount:s.state.uvUnmount,viewportZoom:s.state.viewportZoom}

  await evaluate('window.ui30Fixture.resetDocument()')
  s=await waitState(s=>s.uv.h===stackInitial,'document reset restored keyed default')
  await evaluate('window.ui30Fixture.unmount()')
  s=await waitState(s=>!s.host&&s.state.viewportUnmount===s.state.viewportMount,'teardown unmounted all viewport resources')
  assert.equal(s.state.uvUnmount,s.state.uvMount)
  evidence.teardown={viewportMount:s.state.viewportMount,viewportUnmount:s.state.viewportUnmount,uvMount:s.state.uvMount,uvUnmount:s.state.uvUnmount}
  console.log('UI30_BROWSER_EVIDENCE '+JSON.stringify(evidence))
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

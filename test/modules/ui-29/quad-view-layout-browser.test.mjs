import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'


const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<180;i++){const result=await fn();if(result)return result;await sleep(35)}
 throw Error('Timeout: '+label)
}
test('UI-29 real Chromium: permanent primary, fixed grid, active-first event order and focus',{skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ui29-layout-'))
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['vue','reka-ui']}})
 let child,ws
 try{
  await server.listen()
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--window-size=1120,720','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
  const cdp=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome')
  const rows=await fetch('http://127.0.0.1:'+cdp+'/json/list').then(r=>r.json())
  ws=new WebSocket(rows.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open')
  const pending=new Map();let next=0
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function cdpCall(method,params={}){
   const id=++next
   const response=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method))},5500)
    pending.set(id,value=>{clearTimeout(timer);pending.delete(id);resolve(value)})
   })
   ws.send(JSON.stringify({id,method,params}))
   const result=await response;assert.ok(!result.error,JSON.stringify(result.error));return result.result
  }
  async function js(expression){
   const out=await cdpCall('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   assert.ok(!out.exceptionDetails,JSON.stringify(out.exceptionDetails))
   return out.result.value
  }
  async function element(query){
   return until(()=>js(`(()=>{
    const e=${query};if(!e?.getClientRects().length)return null;
    e.scrollIntoView({block:'nearest',inline:'nearest'});
    const {x,y,width,height}=e.getBoundingClientRect();return {x:x+width/2,y:y+height/2}
   })()`),query)
  }
  async function click(query){
   const p=await element(query)
   for(const type of ['mousePressed','mouseReleased'])await cdpCall('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1})
  }

  const pane=id=>`document.querySelector('.quad-view-pane[data-pane="${id}"] canvas')`
  const rects=()=>js('quadLayoutFixture.getRects()')
  const active=()=>js('quadLayoutFixture.active')
  const order=()=>js('quadLayoutFixture.getOrder()')
  const records=()=>js('quadLayoutFixture.records')
  const first=()=>js("document.querySelector('#host canvas')?.dataset.renderer")
  const layoutWidth=()=>js("document.querySelector('#host').clientWidth")
  const layoutHeight=()=>js("document.querySelector('#host').clientHeight")
  const verifyGrid=async()=>{
   const r=await rects(),w=await layoutWidth(),h=await layoutHeight()
   assert.deepEqual(Object.keys(r).sort(),['front','perspective','right','top'])
   assert.equal(r.top.x,0);assert.equal(r.top.y,32)
   assert.equal(r.perspective.x,r.top.width+1);assert.equal(r.perspective.y,r.top.y)
   assert.equal(r.front.x,r.top.x);assert.equal(r.front.y,r.top.y+r.top.height+1)
   assert.equal(r.right.x,r.perspective.x);assert.equal(r.right.y,r.front.y)
   assert.equal(r.top.width+r.perspective.width+1,w)
   assert.equal(r.top.height+r.front.height+1,h)
   for(const item of Object.values(r)){assert.ok(item.width>0&&item.height>0);assert.ok(Math.abs(item.width-item.cw)<=1&&Math.abs(item.height-item.ch)<=1)}
  }
  await cdpCall('Emulation.setDeviceMetricsOverride',{width:1001,height:701,deviceScaleFactor:1,mobile:false})
  await cdpCall('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ui-29/layout-browser/index.html'})
  await until(()=>js('!!window.quadLayoutFixture'),'fixture')
  assert.deepEqual(await order(),['perspective'])
  assert.equal(await first(),'perspective')
  assert.equal(await js('quadLayoutFixture.identity()'),true)
  assert.equal((await rects()).perspective.width,1001)
  assert.equal((await rects()).perspective.height,669)
  assert.equal(await js("getComputedStyle(document.querySelector('.quad-view-pane-label')).display"),'none')
  assert.equal((await js('quadLayoutFixture.gizmos()')).perspective.display,'none')
  assert.equal(await js("quadLayoutFixture.enter()"),true)
  assert.equal(await js("quadLayoutFixture.enter()"),false)
  await verifyGrid()
  assert.equal(await js('quadLayoutFixture.identity()'),true)
  assert.deepEqual(await js('quadLayoutFixture.getLabels()'),[
   ['perspective','用户透视','true'],['top','顶视正交',null],['front','前视正交',null],['right','右视正交',null]])
  const actual=await js('quadLayoutFixture.gizmos()'),expected=await js('quadLayoutFixture.projections')
  for(const [id,{display,axes}] of Object.entries(actual)){
   assert.notEqual(display,'none')
   assert.equal(Object.keys(axes).length,6)
   for(const [key,{x,y,z,d,label}] of Object.entries(axes)){
    assert.deepEqual([x,y,z],expected[id][key])
    assert.equal(d,`M40 36 L${x} ${y}`)
    assert.match(label,/[+−][XYZ]$/)
   }
  }
  assert.equal(actual.top.axes.pz.pressed,'true');assert.equal(actual.front.axes.ny.pressed,'true')
  const original=await rects()
  await click(pane('right'))
  assert.equal(await active(),'right')
  assert.equal(await first(),'right')
  assert.equal((await order())[0],'right')
  assert.deepEqual((await records()).slice(-3),[['activate','right','perspective','pointerdown'],['activated','right','right','right','pointerdown'],['renderer','right','right','right']])
  assert.deepEqual(await rects(),original,'activation changes traversal order, not grid placement')

  await js("quadLayoutFixture.focus('front')")
  assert.equal(await active(),'front')
  assert.equal(await first(),'front')
  assert.equal(await js('document.activeElement?.dataset.renderer'),'front')
  assert.deepEqual((await records()).slice(-2),[['activate','front','right','focusin'],['activated','front','front','front','focusin']])
  await js("quadLayoutFixture.block('top')")
  await click(pane('top'))
  assert.equal(await active(),'front')
  assert.deepEqual((await records()).at(-1),['activate','top','front','pointerdown'])
  assert.equal(await js('document.activeElement?.dataset.renderer'),'front')
  // An attempted programmatic focus of a vetoed pane also restores active focus.
  await js("quadLayoutFixture.focus('top')")
  assert.equal(await active(),'front')
  assert.equal(await js('document.activeElement?.dataset.renderer'),'front')
  let p=await element(pane('top'))
  await cdpCall('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:0,deltaY:100})
  assert.deepEqual((await records()).at(-1),['activate','top','front','wheel'])
  assert.equal(await active(),'front')
  await js("quadLayoutFixture.block(null)")
  p=await element(pane('right'))
  await cdpCall('Input.dispatchMouseEvent',{type:'mouseWheel',...p,deltaX:0,deltaY:100})
  await until(async()=>(await records()).at(-1)?.[0]==='wheel-renderer','wheel forwarded')
  assert.deepEqual((await records()).slice(-3),[['activate','right','front','wheel'],['activated','right','right','right','wheel'],['wheel-renderer','right','right','right']])
  assert.equal(await active(),'right')
  assert.equal(await js('document.activeElement?.dataset.renderer'),'right')
  const gizmoButton=(id,key)=>`document.querySelector('[data-pane="${id}"] .quad-pane-gizmo button[data-axis="${key}"]')`
  await js("quadLayoutFixture.rotationLock('front',true)")
  assert.equal(await js(`${gizmoButton('front','px')}.disabled`),true)
  assert.match(await js(`${gizmoButton('front','px')}.title`),/三视图旋转已锁定/)
  assert.equal(await js(`${gizmoButton('front','ny')}.disabled`),false)
  assert.equal(await js(`${gizmoButton('perspective','px')}.disabled`),false)
  await click(gizmoButton('front','px'))
  assert.equal((await records()).filter(r=>r[0]==='view').length,0)
  assert.equal(await active(),'right')
  await js("quadLayoutFixture.rotationLock('front',false)")
  assert.equal(await js(`${gizmoButton('front','px')}.disabled`),false)
  await js("quadLayoutFixture.block('front')")
  await click(gizmoButton('front','px'))
  assert.equal(await active(),'right')
  assert.equal((await records()).filter(r=>r[0]==='view').length,0)
  await js("quadLayoutFixture.block(null)")
  await click(gizmoButton('front','px'))
  assert.equal(await active(),'front')
  assert.deepEqual((await records()).at(-1),['view','front','side','front'])
  assert.equal(await js('document.activeElement?.dataset.renderer'),'front')
  assert.equal((await js('quadLayoutFixture.gizmos()')).front.axes.px.pressed,'true')
  await js("quadLayoutFixture.label('front','前视透视')")
  assert.equal(await js("document.querySelector('[data-pane=front]').getAttribute('aria-label')"),'前视透视')

  await cdpCall('Emulation.setDeviceMetricsOverride',{width:359,height:289,deviceScaleFactor:1,mobile:false})
  await verifyGrid()
  const controls=await js(`(()=>{const c=document.querySelector('#shared-controls'), r=c.getBoundingClientRect(),ls=[...c.children];
   return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,disabledOpacity:getComputedStyle(ls[1]).opacity,
    inline:getComputedStyle(ls[0]).display,sameRow:ls[0].getBoundingClientRect().top===ls[1].getBoundingClientRect().top,disabled:ls[1].querySelector('input').disabled}})()`)
  assert.ok(controls.left>=0&&controls.right<=359&&controls.top>=32&&controls.bottom<=289)
  assert.ok(['inline-flex','flex'].includes(controls.inline));assert.equal(controls.sameRow,true)
  assert.equal(controls.disabled,true);assert.equal(controls.disabledOpacity,'0.48')
  await js("quadLayoutFixture.activate('top',true)")
  assert.equal(await first(),'top')
  assert.equal(await js('document.activeElement?.dataset.renderer'),'top')
  assert.equal(await js("quadLayoutFixture.exit()"),true)
  assert.equal(await active(),'perspective')
  assert.deepEqual(await order(),['perspective'])
  assert.equal(await js('quadLayoutFixture.identity()'),true)
  assert.equal((await rects()).perspective.width,359)
  assert.equal((await js('quadLayoutFixture.gizmos()')).perspective.display,'none')
  assert.equal((await rects()).perspective.height,257)
  assert.equal(await js("quadLayoutFixture.enter()"),true)
  await verifyGrid()
  assert.equal(await js('quadLayoutFixture.identity()'),true)
  assert.equal(await js("quadLayoutFixture.close()"),true)
  assert.equal(await js("quadLayoutFixture.close()"),false)
  assert.equal(await js("document.querySelector('#host').children.length"),0)
  assert.equal(await js("document.querySelector('#host').className"),'view existing-class')
  assert.equal(await js("document.querySelector('#host').hasAttribute('data-quad-view')"),false)
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

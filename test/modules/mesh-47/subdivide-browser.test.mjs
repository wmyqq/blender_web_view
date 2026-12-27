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
test('MESH-47 in real Chromium: native parameter dialog, confirmed preview, cancellation, retry and stale scope',{skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'mesh47-browser-'))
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
  const find=s=>'document.querySelector('+JSON.stringify(s)+')'
  const dialog=find('.subdivide-mesh-dialog[data-state="open"]')
  const btn=t=>`[...(${dialog}?.querySelectorAll('button')??[])].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const shown=()=>js('!!'+dialog)
  const waitPhase=x=>until(()=>js(`document.querySelector('#phase')?.textContent===${JSON.stringify(x)}`),'phase '+x)
  const waitClosed=()=>until(async()=>!await shown(),'dialog closed')
  const records=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
  const change=(k,v)=>js(`subdivideFixture.change(${JSON.stringify(k)},${JSON.stringify(v)})`)
  async function key(key,code,windowsVirtualKeyCode,modifiers=0){
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,modifiers})
  }
  async function type(q,text){
   await click(q);await key('a','KeyA',65,2);await cdpCall('Input.insertText',{text})
  }
  const open=find('#open'),cuts=find('[aria-label^="切数"]'),seed=find('[aria-label^="随机种子"]')
  const preview=btn('计算预览'),apply=btn('应用细分'),discard=btn('调整参数'),cancel=btn('取消')
  const escape=()=>key('Escape','Escape',27)
  await cdpCall('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/mesh-47/browser/index.html'})
  await click(open);assert.equal(await shown(),true)
  assert.equal(await js(`${cuts}.value`),'1')
  assert.ok(await js(`${apply}.disabled`))
  await type(cuts,'101');assert.ok(await js(`${preview}.disabled`))
  await type(cuts,'3');await type(seed,'7')
  await key('Enter','Enter',13)
  assert.deepEqual(await records(),[],'typing and Enter in number field cannot preview or save')
  await click(preview);await waitPhase('ready')
  assert.equal(await js(`${cuts}.matches(':disabled')`),true)
  assert.match(await js(`${dialog}.textContent`),/3／3／1\s*→\s*6／9／4/)
  assert.deepEqual((await records()).map(r=>r.kind),['preview'])
  await click(discard);await waitPhase('idle')
  assert.deepEqual((await records()).map(r=>r.kind),['preview','cancel'])
  assert.ok(await js(`!${cuts}.matches(':disabled')`))
  await type(cuts,'2');await click(preview);await waitPhase('ready')
  await click(apply);await waitClosed();await waitPhase('idle')
  const wrote=await records()
  assert.deepEqual(wrote.map(r=>r.kind),['preview','cancel','preview','commit'])
  assert.equal(wrote[0].payload.subdivide.cuts,3)
  assert.deepEqual(wrote[3].payload.data,{...wrote[2].payload.subdivide,confirm:true,sequence:wrote[2].payload.sequence,proof:'2d'.repeat(32)})
  assert.equal(wrote[3].payload.data.seed,7)
  assert.equal(await js('document.activeElement.id'),'open')

  await change('mode','e');await change('behavior','slow')
  await click(open);await click(preview);await waitPhase('pending')
  await change('revision');await waitClosed();await waitPhase('idle')
  assert.deepEqual((await records()).slice(-2).map(r=>r.kind),['preview','cancel'])
  assert.deepEqual((await records()).at(-2).payload.subdivide.ids,[0,2])

  await change('mode','v');await change('behavior','reject')
  await click(open);await click(preview);await waitPhase('error')
  assert.match(await js(`${dialog}.textContent`),/Blender test rejected preview/)
  assert.ok(await js(`${apply}.disabled`))
  await click(discard);await waitPhase('idle')
  await change('behavior','ok');await click(preview);await waitPhase('ready')
  assert.deepEqual((await records()).at(-1).payload.subdivide.ids,[0,1,2])
  await escape();await waitClosed();await waitPhase('idle')
  assert.equal((await records()).at(-1).kind,'cancel')
  assert.equal((await records()).filter(r=>r.kind==='commit').length,1)

  await cdpCall('Emulation.setDeviceMetricsOverride',{width:285,height:400,deviceScaleFactor:1,mobile:false})
  await click(open)
  assert.ok(await js(`(()=>{
   const e=${dialog},r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
     &&e.scrollHeight>=e.clientHeight
  })()`),'short narrow layout stays within the visible viewport and can scroll')
  await click(preview);await waitPhase('ready');await click(cancel);await waitClosed();await waitPhase('idle')
  assert.equal((await records()).filter(r=>r.kind==='commit').length,1)
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

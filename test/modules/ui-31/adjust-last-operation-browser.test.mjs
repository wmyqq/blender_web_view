import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

import {receipt,RECEIPT_ID} from './adjust-last-operation-fixtures.mjs'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<180;i++){const result=await fn();if(result)return result;await sleep(35)}
 throw Error('Timeout: '+label)
}
test('UI31 actual Chromium F9/Enter/Escape, wide compact, exact POST and stale guards',{skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ui31-browser-'))
 const requests=[],waiting=[]
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  plugins:[{name:'ui31-fixture-transport',configureServer(server){
   server.middlewares.use('/api/edit',async(req,res)=>{
    try{
     assert.equal(req.method,'POST');let body='';for await(const chunk of req)body+=chunk
     const payload=JSON.parse(body);requests.push(payload)
     if(req.headers['x-fixture-mode']==='slow')await new Promise(resolve=>waiting.push(resolve))
     if(req.headers['x-fixture-mode']==='error'){res.statusCode=422;res.end('native rejected fixture');return}
     const revision=payload.revision+1
     res.setHeader('Content-Type','application/json')
     res.end(JSON.stringify({revision,lastOperation:receipt(revision,payload.data.params.angle)}))
    }catch(e){res.statusCode=500;res.end(String(e))}
   })
  }}],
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
  const dialog=find('.adjust-operation-dialog[data-state="open"]')
  const input=find('[aria-label="最大角度（°）"]'),open=find('#open')
  const btn=t=>`[...(${dialog}?.querySelectorAll('button')??[])].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const apply=btn('应用'),cancel=btn('取消'),close=btn('关闭')
  const waitPhase=x=>until(()=>js(`document.querySelector('#phase')?.textContent===${JSON.stringify(x)}`),'phase '+x)
  const waitClosed=()=>until(async()=>!await js('!!'+dialog),'dialog closed')
  const change=(key,value)=>js(`adjustFixture.change(${JSON.stringify(key)},${JSON.stringify(value)})`)
  const command=(angle,revision=7)=>({revision,op:'adjust_last_operation',object:'网格 Cube',data:{id:RECEIPT_ID,params:{angle}}})
  async function key(key,code,windowsVirtualKeyCode){
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})
  }
  async function chooseText(text){
   await click(input)
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2})
   await cdpCall('Input.insertText',{text})
  }
  const f9=()=>key('F9','F9',120),escape=()=>key('Escape','Escape',27),enter=()=>key('Enter','Enter',13)
  await cdpCall('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ui-31/browser/index.html'})
  await element(open);await js(`${open}.focus()`);await f9();await waitPhase('editing')
  assert.equal(await js(`${input}.value`),'5');assert.equal(await js(`${apply}.disabled`),true)
  assert.match(await js(`${dialog}.textContent`),/有限溶解/);assert.match(await js(`${dialog}.textContent`),/基于上次操作前的几何重算/)
  await chooseText('181');assert.equal(await js(`${apply}.disabled`),true);await enter();assert.equal(requests.length,0)
  await chooseText('35.5');assert.equal(await js(`${apply}.disabled`),false)
  await escape();await waitClosed();assert.equal(requests.length,0);assert.equal(await js('document.activeElement.id'),'open')

  await f9();await chooseText('60.25');assert.equal(requests.length,0)
  await enter();await waitClosed();assert.deepEqual(requests,[command(60.25)])
  await f9();await waitPhase('editing');assert.equal(await js(`${input}.value`),'60.25')
  await chooseText('180');await click(apply);await waitClosed();assert.deepEqual(requests,[command(60.25),command(180,8)])

  await change('mode','slow');await f9();await chooseText('0');await enter();await waitPhase('applying')
  await until(()=>requests.length===3&&waiting.length===1,'actual delayed POST')
  assert.equal(await js(`${input}.matches(':disabled')`),true);assert.equal(await js(`${cancel}.disabled`),true)
  await escape();await f9();await enter();assert.equal(await js('adjustFixture.state().phase'),'applying')
  assert.equal(await js('adjustFixture.confirm()'),false);assert.deepEqual(requests.at(-1),command(0,9));assert.equal(requests.length,3)
  waiting.shift()();await waitClosed()
  await f9();await waitPhase('editing');assert.equal(await js(`${input}.value`),'0')
  await chooseText('10');await change('documentEpoch',99);await waitPhase('stale')
  assert.equal(await js(`${apply}.disabled`),true);await enter();assert.equal(requests.length,3)
  await click(close);await waitClosed()

  await change('mode','error');await f9();await chooseText('20');await click(apply);await waitPhase('error')
  assert.deepEqual(requests.at(-1),command(20,10));assert.equal(requests.length,4)
  await escape();await waitClosed()

  await js('adjustFixture.reset(11,5)');await change('mode','ok')
  await cdpCall('Emulation.setDeviceMetricsOverride',{width:285,height:400,deviceScaleFactor:1,mobile:false})
  await click(open);await waitPhase('editing')
  assert.ok(await js(`(()=>{const e=${dialog},r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth})()`),'compact dialog fits')
  await chooseText('5.125');await click(apply);await waitClosed();assert.deepEqual(requests.at(-1),command(5.125,11))
  assert.equal(requests.length,5);assert.equal(await js('document.activeElement.id'),'open')
  await change('enabled',false);await f9();assert.equal(await js('!!'+dialog),false);assert.equal(requests.length,5)
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

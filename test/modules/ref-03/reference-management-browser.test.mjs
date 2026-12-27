import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {managementLive,managementReceipt,visibleName,hiddenName} from './reference-management-fixture.mjs'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<200;i++){const value=await fn();if(value)return value;await sleep(30)}
 throw Error('Timeout: '+label)
}

test('REF-03 panel in Chromium, narrow desktop tab and scoped recovery/transform/parent apply',
 {skip:!chrome,timeout:70000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ref03-manager-'))
 let live=managementLive(),brokenReceipt=false,ws,child
 const requests=[]
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0,watch:null},optimizeDeps:{noDiscovery:true,include:['vue','reka-ui','three']},
  plugins:[{name:'ref03-manager-fixture',configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
   if(req.url!=='/api/edit')return next()
   res.setHeader('Content-Type','application/json')
   try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk)
    const request=JSON.parse(Buffer.concat(chunks))
    assert.equal(request.op,'reference_manage')
    assert.equal(request.revision,live.revision)
    requests.push(request)
    const reply=managementReceipt(live,request)
    await sleep(120)
    if(brokenReceipt)reply.revision=request.revision
    else live={...live,...reply}
    res.end(JSON.stringify(reply))
   }catch(error){res.statusCode=422;res.end(JSON.stringify({error:String(error)}))}
  })}}]})
 try{
  await server.listen()
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--window-size=1000,700','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
  const port=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome')
  const [page]=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json()).then(a=>a.filter(x=>x.type==='page'))
  ws=new WebSocket(page.webSocketDebuggerUrl);await once(ws,'open')
  let id=0
  const pending=new Map()
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function call(method,params={}){
   const n=++id
   const response=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},6500)
    pending.set(n,r=>{clearTimeout(timer);pending.delete(n);resolve(r)})
   })
   ws.send(JSON.stringify({id:n,method,params}))
   const result=await response;assert.ok(!result.error,JSON.stringify(result.error));return result.result
  }
  async function js(expression){
   const result=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));return result.result.value
  }
  const query=s=>'document.querySelector('+JSON.stringify(s)+')'
  const button=t=>'[...document.querySelectorAll(".ref-management-section button")].find(b=>b.textContent.trim()==='+JSON.stringify(t)+')'
  const menu=query('select[aria-label="选择要管理的参考对象"]')
  const field=t=>query('input[aria-label='+JSON.stringify(t)+']')
  const section=query('.ref-management-section')
  const phase=x=>until(()=>js(section+'?.dataset.phase==='+JSON.stringify(x)),'phase '+x)
  async function click(selector){
   const where=await until(()=>js('(()=>{const e='+selector+';if(!e?.getClientRects().length)return null;'+
    'e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()'),selector)
   for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...where,button:'left',clickCount:1})
  }
  async function form(selector,value,event='change'){
   return js('(()=>{const e='+selector+';e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event('+JSON.stringify(event)+
    ',{bubbles:true}));return e.value;})()')
  }
  async function key(key,code,windowsVirtualKeyCode){
   for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})
  }
  async function apply(action){
   await click(button('应用'+action))
   await phase('idle')
  }
  await call('Emulation.setDeviceMetricsOverride',{width:300,height:380,deviceScaleFactor:1,mobile:false})
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ref-03/manager-browser/index.html'})
  await phase('idle')
  assert.equal(await js(query('#inspection-slot')+'.textContent'),'Existing Reference Inspector')
  assert.ok(await js(section+'.scrollWidth<=300'))
  assert.equal(await js(menu+'.value'),visibleName)
  assert.equal(await form(menu,hiddenName),hiddenName)
  assert.match(await js(menu+'.selectedOptions[0].textContent'),/已隐藏.*禁止选择/)
  assert.equal(await js(field('位置 X')+'.matches(":disabled")'),true)
  assert.equal(await js(query('#active')+'.textContent'),'模型')

  await click(button('可见性'));await click(button('显示'));await phase('draft')
  assert.equal(requests.length,0)
  await key('Escape','Escape',27);await phase('idle')
  assert.equal(await js(button('隐藏')+'.getAttribute("aria-pressed")'),'true')
  await click(button('显示'));await apply('可见性')
  assert.equal(await js(menu+'.value'),hiddenName)
  assert.doesNotMatch(await js(menu+'.selectedOptions[0].textContent'),/已隐藏/)
  await click(button('锁定'))
  await click(query('.ref-management-check input[type="checkbox"]:not([aria-label])'))
  await click(field('锁定位置 Y'))
  await apply('锁定')
  assert.doesNotMatch(await js(menu+'.selectedOptions[0].textContent'),/禁止选择/)
  assert.equal(await js(query('#active')+'.textContent'),'模型')

  await click(button('变换'))
  assert.equal(await js(field('位置 Y')+'.matches(":disabled")'),true)
  assert.equal(await form(field('位置 X'),'2.5','input'),'2.5')
  assert.equal(await form(field('缩放 Z'),'-1.5','input'),'-1.5')
  await phase('draft')
  await apply('变换')
  assert.equal(await js(field('位置 X')+'.value'),'2.5')

  await click(button('父级'))
  const parent=query('select[aria-label="父级对象"]')
  await form(parent,'层级控制');await apply('父级')
  assert.equal(await js(parent+'.value'),'层级控制')
  await form(parent,'');await apply('父级')
  assert.equal(await js(parent+'.value'),'')
  assert.deepEqual(requests.map(r=>({object:r.object,revision:r.revision,...r.data})),[
   {object:hiddenName,revision:8,action:'visibility',hidden:false},
   {object:hiddenName,revision:9,action:'flags',lockLocation:[false,true,false],hideSelect:false},
   {object:hiddenName,revision:10,action:'transform',location:[2.5,0,0],scale:[1,1,-1.5]},
   {object:hiddenName,revision:11,action:'parent',parent:'层级控制',keepWorld:true},
   {object:hiddenName,revision:12,action:'parent',parent:null,keepWorld:true},
  ])
  assert.equal(await js(query('#receipts')+'.textContent'),'5')

  brokenReceipt=true
  await form(parent,'层级控制')
  await click(button('应用父级'));await phase('uncertain')
  assert.equal(await js(button('应用父级')+'.disabled'),true)
  assert.equal(await js(menu+'.disabled'),true)
  assert.equal(await js(query('#receipts')+'.textContent'),'5')
  await click(query('#resync'));await phase('idle')
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

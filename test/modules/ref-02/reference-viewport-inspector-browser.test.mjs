import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import {sampleEntry,appliedReceipt,fixtureName} from './reference-viewport-inspector-fixture.mjs'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<180;i++){const value=await fn();if(value)return value;await sleep(35)}
 throw Error('Timeout: '+label)
}

test('REF-02 real Chromium narrow inspector controls, cancel and scoped native-shaped save',
 {skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ref02-inspector-'))
 let target=sampleEntry()
 const requests=[]
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['vue','reka-ui']},
  plugins:[{name:'ref02-inspector-wire',configureServer(vite){vite.middlewares.use(async(req,res,next)=>{
   if(req.url!=='/api/edit')return next()
   res.setHeader('Content-Type','application/json')
   try{
    assert.equal(req.headers['x-modeler-token'],'ref02-fixture')
    const chunks=[];for await(const chunk of req)chunks.push(chunk)
    const data=JSON.parse(Buffer.concat(chunks));requests.push(data)
    assert.equal(data.op,'reference_viewport_update')
    const reply=appliedReceipt(data,target);target=reply.objects[0]
    await sleep(180)
    res.end(JSON.stringify(reply))
   }catch(error){res.statusCode=422;res.end(JSON.stringify({error:String(error)}))}
  })}}]})
 let child,ws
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
    pending.set(n,value=>{clearTimeout(timer);pending.delete(n);resolve(value)})
   })
   ws.send(JSON.stringify({id:n,method,params}))
   const result=await response;assert.ok(!result.error,JSON.stringify(result.error));return result.result
  }
  async function js(expression){
   const out=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   assert.ok(!out.exceptionDetails,JSON.stringify(out.exceptionDetails));return out.result.value
  }
  const find=s=>'document.querySelector('+JSON.stringify(s)+')'
  const button=t=>`[...document.querySelectorAll('.ref-viewport-actions button')].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const dep=value=>find(`button[aria-label="深度 · Depth：${value}"]`)
  const side=value=>find(`button[aria-label="侧面 · Side：${value}"]`)
  const show=value=>find(`input[aria-label="${value}"]`)
  const apply=button('应用显示属性'),cancel=button('取消调整'),select=find('select[aria-label="参考图方向预设"]')
  const phase=x=>until(()=>js(`${find('.reference-viewport-controls')}?.dataset.phase===${JSON.stringify(x)}`),'phase '+x)
  async function click(query){
   const p=await until(()=>js(`(()=>{const e=${query};if(!e?.getClientRects().length)return null;
    e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`),query)
   for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1})
  }
  async function key(key,code,windowsVirtualKeyCode){
   for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})
  }
  await call('Emulation.setDeviceMetricsOverride',{width:285,height:400,deviceScaleFactor:1,mobile:false})
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ref-02/inspector-browser/index.html'})
  await phase('idle')
  await until(()=>js(`${find('.reference-inspector-preview img')}?.naturalWidth===2`),'REF01 packed preview')
  assert.match(await js(find('.reference-image-properties')+'.innerText'),/已打包/)
  assert.equal(await js(apply+'.disabled'),true)
  assert.ok(await js(`(()=>{const p=document.querySelector('.reference-viewport-panel');return p.scrollWidth<=285&&p.scrollHeight>p.clientHeight})()`))
  await click(dep('前 · Front'));await click(side('背面 · Back'))
  await phase('draft')
  assert.equal(await js(dep('前 · Front')+'.getAttribute("aria-pressed")'),'true')
  assert.equal(requests.length,0)
  await key('Escape','Escape',27);await phase('idle')
  assert.equal(await js(dep('默认 · Default')+'.getAttribute("aria-pressed")'),'true')
  await click(dep('前 · Front'));await click(cancel);await phase('idle');assert.equal(requests.length,0)

  await click(dep('后 · Back'));await click(side('正面 · Front'))
  await click(show('透视 · Perspective'));await click(show('仅轴向 · Only Axis Aligned'))
  await click(select);await key('ArrowDown','ArrowDown',40);await key('ArrowDown','ArrowDown',40);await key('Enter','Enter',13)
  assert.equal(await js(select+'.value'),'RIGHT')
  assert.equal(requests.length,0)
  await click(apply);await phase('pending')
  assert.equal(await js(apply+'.disabled'),true)
  assert.equal(await js(cancel+'.disabled'),true)
  await phase('idle')
  assert.deepEqual(requests,[{op:'reference_viewport_update',object:fixtureName,revision:20,
   data:{depth:'BACK',side:'FRONT',showOrthographic:true,showPerspective:false,onlyAxisAligned:true,orientation:'RIGHT'}}])
  assert.equal(await js(find('#receipts')+'.textContent'),'1')
  assert.match(await js(select+'.selectedOptions[0].textContent'),/右视/)
  assert.equal(await js(show('正交 · Orthographic')+'.checked'),true)
  assert.equal(await js(show('透视 · Perspective')+'.checked'),false)
  assert.equal(await js(show('仅轴向 · Only Axis Aligned')+'.checked'),true)
  assert.match(await js(find('.reference-image-properties')+'.innerText'),/0.6/)

  await click(show('正交 · Orthographic'));await phase('draft')
  await click(find('#rev'));await phase('idle');assert.equal(requests.length,1)
  assert.match(await js(find('.reference-viewport-controls [role="status"]')+'.textContent'),/已变更/)
  await click(find('#over'))
  assert.equal(await js(dep('后 · Back')+'.disabled'),true)
  assert.equal(await js(select+'.disabled'),true)
  assert.equal(await js(side('背面 · Back')+'.matches(":disabled")'),false)
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

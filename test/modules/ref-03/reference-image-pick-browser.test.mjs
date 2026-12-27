import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

const chrome=process.env.CHROME_BIN
async function until(check){
 for(let i=0;i<150;i++){
  const value=await check()
  if(value)return value
  await new Promise(resolve=>setTimeout(resolve,30))
 }
 throw Error('Chromium did not expose the expected result')
}

test('REF-03 real Chromium picks the corresponding painted or cut-out packed PNG pixel',{skip:!chrome,timeout:30000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ref03-pick-'))
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['three']}})
 let browser,channel
 try{
  await server.listen()
  browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
  const port=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}})
  const pages=await fetch('http://127.0.0.1:'+port+'/json/list').then(reply=>reply.json())
  channel=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl)
  await once(channel,'open')
  let id=0
  const pending=new Map()
  channel.onmessage=event=>{
   const response=JSON.parse(event.data)
   pending.get(response.id)?.(response)
  }
  async function call(method,params){
   const key=++id
   const result=new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{pending.delete(key);fail(Error('Chromium timeout: '+method))},8000)
    pending.set(key,value=>{clearTimeout(timer);pending.delete(key);ok(value)})
   })
   channel.send(JSON.stringify({id:key,method,params}))
   const response=await result
   assert.ok(!response.error,JSON.stringify(response.error))
   return response.result
  }
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ref-03/picking-browser/index.html'})
  const r=await until(async()=>{
   const reply=await call('Runtime.evaluate',{expression:'globalThis.ref03PixelOracle',awaitPromise:true,returnByValue:true})
   assert.ok(!reply.exceptionDetails,JSON.stringify(reply.exceptionDetails))
   return reply.result.value
  })
  assert.ok(!r.error,r.error)
  const names=group=>group.map(a=>a.pick)
  assert.deepEqual(names(r.front),['mesh','mesh','image','image'])
  assert.deepEqual(names(r.blend),['mesh','image','image','image'])
  for(const group of ['back','normal','locked'])assert.deepEqual(names(r[group]),Array(4).fill('mesh'))
  assert.deepEqual(r.front.map(a=>a.pixel),[[255,0,0],[255,0,0],[0,255,0],[0,255,0]])
  assert.deepEqual(r.back.map(a=>a.pixel),Array(4).fill([255,0,0]))
  assert.deepEqual(r.normal.map(a=>a.pixel),Array(4).fill([255,0,0]))
  assert.deepEqual(r.locked.map(a=>a.pixel),r.front.map(a=>a.pixel),'pick lock does not hide a visible image')
 }finally{
  channel?.close()
  if(browser?.exitCode===null&&browser.signalCode===null){browser.kill('SIGTERM');await once(browser,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

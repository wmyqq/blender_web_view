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
test('MAT-20 real Chromium WebGL UV orientation, sRGB/linear, alpha and scope guards',
 {skip:!chrome,timeout:90000},async()=>{
 const root=resolve(import.meta.dirname,'../../..')
 const profile=await mkdtemp(join(tmpdir(),'mat20-gl-'))
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['three']}})
 let child,ws,stderr=''
 try{
  await server.listen()
  // Local application test browser only, isolated profile, no sandbox disable.
  child=spawn(chrome,['--headless=new','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--use-gl=angle','--use-angle=swiftshader','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']})
  child.stderr.on('data',b=>{stderr+=String(b)})
  const port=await until(async()=>{
    if(child.exitCode!==null)throw Error('Chrome exited '+child.exitCode+': '+stderr.slice(-2000))
    try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}
  },'Chrome local test launcher')
  const rows=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())
  ws=new WebSocket(rows.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open')
  let next=0
  const pending=new Map()
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function call(method,params={}){
   const id=++next
   const promise=new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method))},15000)
    pending.set(id,value=>{clearTimeout(timer);pending.delete(id);ok(value)})
   })
   ws.send(JSON.stringify({id,method,params}))
   const answer=await promise;assert.ok(!answer.error,JSON.stringify(answer.error));return answer.result
  }
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/mat-20/browser/index.html'})
  const value=await until(async()=>{
   const r=await call('Runtime.evaluate',{expression:'window.mat20Result',awaitPromise:true,returnByValue:true})
   assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value
  },'MAT20 pixel oracle')
  assert.ok(!value.error,value.error)
  assert.ok(value.result?.webgl?.includes('WebGL'))
  assert.equal(value.result.guards.invalid,true)
  assert.equal(value.result.guards.aborted,true)
  console.log('MAT20_WEBGL_EVIDENCE '+JSON.stringify(value.result))
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

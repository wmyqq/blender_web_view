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
 for(let i=0;i<200;i++){const v=await fn();if(v)return v;await sleep(35)}
 throw Error('Timeout: '+label)
}
test('REF-02 real Chromium Three.js packed image UV, depth, native visibility and alpha sampling',
 {skip:!chrome,timeout:60000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ref02-gl-'))
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},optimizeDeps:{noDiscovery:true,include:['three']}})
 let child,ws
 try{
  await server.listen()
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--use-angle=swiftshader','--enable-unsafe-swiftshader','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
  const port=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome')
  const rows=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())
  ws=new WebSocket(rows.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open')
  let next=0
  const pending=new Map()
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function call(method,params={}){
   const id=++next
   const promise=new Promise((ok,fail)=>{
    const timer=setTimeout(()=>{pending.delete(id);fail(Error('CDP timeout: '+method))},10000)
    pending.set(id,value=>{clearTimeout(timer);pending.delete(id);ok(value)})
   })
   ws.send(JSON.stringify({id,method,params}))
   const answer=await promise;assert.ok(!answer.error,JSON.stringify(answer.error));return answer.result
  }
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ref-02/viewport-browser/index.html'})
  const finished=await until(async()=>{
   const r=await call('Runtime.evaluate',{expression:'globalThis.ref02PixelOracle',awaitPromise:true,returnByValue:true})
   assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails))
   return r.result.value
  },'pixel oracle')
  assert.ok(!finished.error,finished.error)
  const {result:r}=finished
  const R=[255,0,0],G=[0,255,0],B=[0,0,255],Y=[255,255,0],K=[0,0,0],M=[255,0,255]
  function rgb(actual,want,label){
   assert.ok(want.every((v,i)=>Math.abs(actual[i]-v)<=9),label+': '+actual+' expected '+want)
  }
  for(const axis of ['FRONT','BACK','RIGHT','LEFT','TOP','BOTTOM'])
   r.orientation[axis].forEach((sample,i)=>rgb(sample,[R,G,B,Y][i],axis+' corner '+i))
  // Viewed from opposite TOP side; native +Y is down in the BOTTOM camera.
  r.orientation.backMirrored.forEach((sample,i)=>rgb(sample,[B,Y,R,G][i],'opposite-side orientation '+i))
  for(const [gate,samples] of Object.entries(r.gates)){
   samples.forEach((sample,i)=>rgb(sample,gate==='exact'?[R,G,B,Y][i]:K,'gate '+gate+' '+i))
  }
  for(const [name,samples] of Object.entries(r.depth)){
   rgb(samples[0],['BACKBelow','defaultAbove'].includes(name)?M:G,'opaque occluder '+name)
   rgb(samples[1],G,'unoccluded '+name)
  }
  rgb(r.alpha.cutout[0],K,'alpha disabled transparent cutoff')
  rgb(r.alpha.cutout[1],G,'alpha disabled retained opaque')
  assert.ok(r.alpha.tintOpacity[1]>50&&r.alpha.tintOpacity[1]<78,'tint and opacity combined: '+r.alpha.tintOpacity)
  assert.deepEqual(r.jpegDimensions,[3,2])
  assert.equal(r.raycast,undefined)
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

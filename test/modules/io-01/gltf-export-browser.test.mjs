import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

import {exportBytes} from './gltf-export-fixtures.mjs'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<180;i++){const result=await fn();if(result)return result;await sleep(35)}
 throw Error('Timeout: '+label)
}
test('IO-01 in real Chromium: compact/wide export dialog, exact bytes, stale and cancelled requests',{skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'io01-browser-'))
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
  const dialog=find('.gltf-export-dialog[data-state="open"]')
  const btn=t=>`[...(${dialog}?.querySelectorAll('button')??[])].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const shown=()=>js('!!'+dialog)
  const waitPhase=x=>until(()=>js(`document.querySelector('#phase')?.textContent===${JSON.stringify(x)}`),'phase '+x)
  const waitClosed=()=>until(async()=>!await shown(),'dialog closed')
  const records=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
  const downloads=()=>js("JSON.parse(document.querySelector('#downloads').textContent)")
  const change=(k,v)=>js(`ioFixture.change(${JSON.stringify(k)},${JSON.stringify(v)})`)
  async function key(key,code,windowsVirtualKeyCode){
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})
  }
  async function nextOption(q){await click(q);await key('ArrowDown','ArrowDown',40);await key('Enter','Enter',13)}
  const open=find('#open'), format=find('[aria-label="导出格式"]'), scope=find('[aria-label="导出范围"]'),
   modifiers=find('[aria-label="应用修改器"]'), apply=btn('导出'), cancel=btn('取消')
  const escape=()=>key('Escape','Escape',27)
  const readDownload=name=>until(async()=>{try{return new Uint8Array(await readFile(join(profile,name)))}catch{return null}},name)
  await cdpCall('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:profile})
  await cdpCall('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/io-01/browser/index.html'})
  await click(open);await waitPhase('editing')
  assert.equal(await js(`${format}.value`),'GLB')
  assert.equal(await js(`${scope}.value`),'SCENE')
  assert.match(await js(`${dialog}.textContent`),/不保存或修改当前/)
  assert.deepEqual(await records(),[])
  await escape();await waitClosed()
  assert.deepEqual(await records(),[])
  assert.equal(await js('document.activeElement.id'),'open')

  await click(open);await click(apply);await waitClosed()
  assert.deepEqual(await records(),[{kind:'request',payload:{revision:7,format:'GLB',scope:'SCENE',objects:[],applyModifiers:false}}])
  assert.deepEqual(await readDownload('scene-R7.glb'),exportBytes('GLB'))

  await click(open);await nextOption(format);await nextOption(scope);await click(modifiers)
  assert.equal(await js(`${format}.value`),'GLTF');assert.equal(await js(`${scope}.value`),'SELECTED')
  assert.equal(await js(`${modifiers}.checked`),true)
  assert.match(await js(`${dialog}.textContent`),/解压后保留 .gltf/)
  assert.match(await js(`${dialog}.textContent`),/Cube、雕塑/)
  assert.equal((await records()).length,1,'changing options sends no request')
  await click(apply);await waitClosed()
  assert.deepEqual((await records()).at(-1).payload,
   {revision:7,format:'GLTF',scope:'SELECTED',objects:['Cube','雕塑'],applyModifiers:true})
  assert.deepEqual(await readDownload('scene-R7.gltf.zip'),exportBytes('GLTF'))

  await change('mode','slow');await click(open);await click(apply);await waitPhase('exporting')
  assert.equal(await js(`${format}.matches(':disabled')`),true)
  assert.equal(await js(`${apply}.disabled`),true)
  await click(cancel);await waitClosed()
  assert.deepEqual((await records()).map(r=>r.kind),['request','request','request','abort'])
  await js('ioFixture.release()')
  assert.deepEqual(await downloads(),['scene-R7.glb','scene-R7.gltf.zip'],'cancel suppresses delayed bytes')

  await click(open);await click(apply);await waitPhase('exporting')
  await change('objects',['Another']);await waitPhase('stale')
  assert.match(await js(`${dialog}.textContent`),/版本、工作区或选区已变化/)
  assert.equal(await js(`${apply}.disabled`),true)
  await js('ioFixture.release()')
  assert.equal((await downloads()).length,2)
  await escape();await waitClosed()

  await change('mode','error');await click(open);await click(apply);await waitPhase('error')
  assert.match(await js(`${dialog}.textContent`),/fixture rejected/)
  await click(cancel);await waitClosed()

  await change('mode','ok');await change('revision',8);await change('objects',[])
  await cdpCall('Emulation.setDeviceMetricsOverride',{width:285,height:400,deviceScaleFactor:1,mobile:false})
  await click(open);await waitPhase('editing')
  assert.equal(await js(`${scope}.options[1].disabled`),true)
  assert.equal(await js(`${apply}.disabled`),false)
  assert.ok(await js(`(()=>{const e=${dialog},r=e.getBoundingClientRect();
   return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth})()`),
   'compact dialog remains within both axes of the viewport')
  await click(apply);await waitClosed()
  assert.deepEqual(await readDownload('scene-R8.glb'),exportBytes('GLB'))
  assert.deepEqual(await downloads(),['scene-R7.glb','scene-R7.gltf.zip','scene-R8.glb'])
  assert.equal(await js('document.activeElement.id'),'open')
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

import {meshFormatExportDefaults} from '../../../src/modules/io-02/mesh-format-export-ui.mjs'
import {exportBytes} from './mesh-format-export-fixtures.mjs'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<180;i++){const result=await fn();if(result)return result;await sleep(35)}
 throw Error('Timeout: '+label)
}
test('IO-02 in real Chromium: compact/wide export dialog, exact bytes, stale and cancelled requests',{skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'io02-browser-'))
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
  const dialog=find('.mesh-format-export-dialog[data-state="open"]')
  const btn=t=>`[...(${dialog}?.querySelectorAll('button')??[])].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const shown=()=>js('!!'+dialog)
  const waitPhase=x=>until(()=>js(`document.querySelector('#phase')?.textContent===${JSON.stringify(x)}`),'phase '+x)
  const waitClosed=()=>until(async()=>!await shown(),'dialog closed')
  const records=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
  const downloads=()=>js("JSON.parse(document.querySelector('#downloads').textContent)")
  const change=(k,v)=>js(`meshFormatFixture.change(${JSON.stringify(k)},${JSON.stringify(v)})`)
  async function key(key,code,windowsVirtualKeyCode){
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode})
  }
  async function nextOption(q){await click(q);await key('ArrowDown','ArrowDown',40);await key('Enter','Enter',13)}
  const open=find('#open'), format=find('[aria-label="导出格式"]'), scope=find('[aria-label="导出范围"]'),
   modifiers=find('[aria-label="应用修改器"]'), apply=btn('导出'), cancel=btn('取消')
  const escape=()=>key('Escape','Escape',27)
  const readDownload=name=>until(async()=>{try{return new Uint8Array(await readFile(join(profile,name)))}catch{return null}},name)
  await cdpCall('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:profile})
  await cdpCall('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/io-02/browser/index.html'})
  await click(open);await waitPhase('editing')
  assert.equal(await js(`${format}.value`),'OBJ')
  assert.equal(await js(`${scope}.value`),'SCENE')
  assert.match(await js("document.querySelector('[data-native-scope-note]').textContent"),/OBJ.*跳过隐藏物体/)
  assert.match(await js(`${dialog}.textContent`),/不保存或修改当前/)
  assert.match(await js(`${dialog}.textContent`),/OBJ 按 Blender 原生规则跳过隐藏对象/)
  assert.match(await js(`${dialog}.textContent`),/无纹理的中性占位材质/)
  assert.deepEqual(await records(),[])
  await escape();await waitClosed()
  assert.deepEqual(await records(),[])
  assert.equal(await js('document.activeElement.id'),'open')

  await click(open);await click(apply);await waitClosed()
  assert.deepEqual(await records(),[{kind:'request',payload:{...meshFormatExportDefaults(),revision:7,objects:[]}}])
  assert.deepEqual(await readDownload('scene-R7.obj.zip'),exportBytes('OBJ'))

  await click(open);await nextOption(format);assert.match(await js("document.querySelector('[data-native-scope-note]').textContent"),/FBX.*可能包含隐藏物体/);await nextOption(scope);assert.equal(await js("!!document.querySelector('[data-native-scope-note]')"),false);await click(modifiers)
  assert.equal(await js(`${format}.value`),'FBX');assert.equal(await js(`${scope}.value`),'SELECTED')
  assert.equal(await js(`${modifiers}.checked`),false)
  assert.match(await js(`${dialog}.textContent`),/嵌入可导出的纹理/)
  assert.match(await js(`${dialog}.textContent`),/Cube、雕塑/)
  const scale=find('[aria-label="导出比例"]'),forward=find('[aria-label="前向轴"]'),up=find('[aria-label="向上轴"]')
  const materials=find('[aria-label="导出材质"]')
  async function chooseText(q,text){
   await click(q)
   for(const type of ['keyDown','keyUp'])await cdpCall('Input.dispatchKeyEvent',{type,key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2})
   await cdpCall('Input.insertText',{text})
  }
  await chooseText(scale,'1001')
  assert.equal(await js(`${apply}.disabled`),true)
  assert.match(await js(`${dialog}.textContent`),/比例须在/)
  await chooseText(scale,'2')
  await nextOption(up) // Y -> -Y
  assert.equal(await js(`${up}.value`),'-Y')
  await click(forward);await key('ArrowUp','ArrowUp',38);await key('Enter','Enter',13) // -Z -> Z
  await click(forward);await key('ArrowUp','ArrowUp',38);await key('Enter','Enter',13) // Z -> -Y
  assert.equal(await js(`${apply}.disabled`),true)
  assert.match(await js(`${dialog}.textContent`),/不同的坐标轴/)
  await click(forward);await key('ArrowDown','ArrowDown',40);await key('ArrowDown','ArrowDown',40);await key('Enter','Enter',13)
  assert.equal(await js(`${forward}.value`),'-Z')
  await click(materials)
  assert.equal(await js(`${materials}.checked`),false)
  assert.equal((await records()).length,1,'changing options sends no request')
  await click(apply);await waitClosed()
  assert.deepEqual((await records()).at(-1).payload,
   {...meshFormatExportDefaults(),revision:7,format:'FBX',scope:'SELECTED',objects:['Cube','雕塑'],applyModifiers:false,axisForward:'-Z',axisUp:'-Y',globalScale:2,exportMaterials:false})
  assert.deepEqual(await readDownload('scene-R7.fbx'),exportBytes('FBX'))

  await change('mode','slow');await click(open);await click(apply);await waitPhase('exporting')
  assert.equal(await js(`${format}.matches(':disabled')`),true)
  assert.equal(await js(`${apply}.disabled`),true)
  await click(cancel);await waitClosed()
  assert.deepEqual((await records()).map(r=>r.kind),['request','request','request','abort'])
  await js('meshFormatFixture.release()')
  assert.deepEqual(await downloads(),['scene-R7.obj.zip','scene-R7.fbx'],'cancel suppresses delayed bytes')

  await click(open);await click(apply);await waitPhase('exporting')
  await change('objects',['Another']);await waitPhase('stale')
  assert.match(await js(`${dialog}.textContent`),/版本、工作区或选区已变化/)
  assert.equal(await js(`${apply}.disabled`),true)
  await js('meshFormatFixture.release()')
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
  assert.deepEqual(await readDownload('scene-R8.obj.zip'),exportBytes('OBJ'))
  assert.deepEqual(await downloads(),['scene-R7.obj.zip','scene-R7.fbx','scene-R8.obj.zip'])
  assert.equal(await js('document.activeElement.id'),'open')
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

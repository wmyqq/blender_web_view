import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import test from 'node:test'
const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn){for(let i=0;i<200;i++){const val=await fn();if(val)return val;await sleep(50)}throw Error('Timeout')}
test('real Chromium Smart Project dialog keyboard/mouse, invalid and stale options',{skip:!chrome,timeout:45000},async()=>{
 const root=resolve(import.meta.dirname,'../../..')
 const server=await createServer({root,server:{host:'127.0.0.1',port:0},configFile:join(root,'vite.config.js')})
 const profile=await mkdtemp(join(tmpdir(),'uv11-browser-'))
 let child,ws
 try{
  await server.listen()
  const port=server.httpServer.address().port
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0','--window-size=1000,800',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'})
  const cdp=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}})
  const tabs=await fetch('http://127.0.0.1:'+cdp+'/json/list').then(r=>r.json())
  ws=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl)
  await once(ws,'open')
  let id=0;const pending=new Map()
  ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){const resolve=pending.get(x.id);pending.delete(x.id);resolve(x)}}
  async function call(method,params={}){const n=++id;const p=new Promise(r=>pending.set(n,r));ws.send(JSON.stringify({id:n,method,params}));const x=await p;assert.ok(!x.error,JSON.stringify(x.error));return x.result}
  async function js(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true});assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value}
  async function click(sel){const xy=await until(()=>js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`))
    await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...xy})
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...xy})}
  const key=async(key,code,modifiers=0)=>{for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,modifiers,windowsVirtualKeyCode:key==='a'?65:key==='Escape'?27:0})}
  const req=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
  await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-11/browser/index.html`})
  await click('main > button')
  await until(()=>js("document.activeElement?.textContent==='取消'"))
  assert.equal(await js("document.querySelector('[aria-label=\"角度限制（°）\"]').value"),'66')
  await key('Escape','Escape')
  await until(()=>js("!document.querySelector('[role=dialog]')"))
  assert.deepEqual(await req(),[])
  await click('main > button')
  await click('[aria-label="角度限制（°）"]')
  await key('a','KeyA',2)
  await call('Input.insertText',{text:'91'})
  await until(()=>js("document.querySelector('button.apply').disabled"))
  assert.equal((await req()).length,0)
  await key('a','KeyA',2);await call('Input.insertText',{text:'45'})
  await until(()=>js("!document.querySelector('button.apply').disabled"))
  await click('.uv-smart-check input')
  await click('button.apply')
  await until(async()=> (await req()).length===1)
  const [cmd]=await req()
  assert.equal(cmd.op,'uv_smart_project');assert.equal(cmd.data.angleLimit,45)
  assert.equal(cmd.data.correctAspect,false);assert.deepEqual(cmd.data.ids,[0,1])
  await click('main > button')
  // The parent is the source of truth for invalidation; fire its own handler.
  await js("document.querySelector('#expire').click()")
  await until(()=>js("document.querySelector('button.apply').disabled"))
  assert.equal((await req()).length,1)
  await key('Escape','Escape')
  await until(()=>js("!document.querySelector('[role=dialog]')"))
  console.log('PASS default, focus, Esc, numeric bounds, actual mouse/keyboard confirm, stale no additional request')
 }finally{ws?.close();child?.kill();await server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{})}
})

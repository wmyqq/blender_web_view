import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm,writeFile,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import test from 'node:test'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn){for(let i=0;i<160;i++){const value=await fn();if(value)return value;await sleep(50)}throw Error('Timeout')}
test('real Chromium UV projections: defaults, options, view snapshots, cancel and stale',{skip:!chrome,timeout:60000},async()=>{
 const root=resolve(import.meta.dirname,'../../..')
 const profile=await mkdtemp(join(tmpdir(),'uv12-browser-'))
 const server=await createServer({root,server:{host:'127.0.0.1',port:0},configFile:join(root,'vite.config.js'),
   cacheDir:join(profile,'vite'),
   optimizeDeps:{noDiscovery:true,include:['vue','reka-ui','three','three/addons/controls/OrbitControls.js',
     'three/addons/controls/TransformControls.js','three/addons/lines/LineSegments2.js',
     'three/addons/lines/LineSegmentsGeometry.js','three/addons/lines/LineMaterial.js']}})
 let child,ws
 try{
   await server.listen()
   const port=server.httpServer.address().port
   child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader',
     '--enable-unsafe-swiftshader','--remote-debugging-port=0','--window-size=1000,800',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'})
   const cdp=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}})
   const tabs=await fetch('http://127.0.0.1:'+cdp+'/json/list').then(r=>r.json())
   ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
   await once(ws,'open')
   let id=0
   const pending=new Map()
   ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){const finish=pending.get(x.id);pending.delete(x.id);finish(x)}}
   async function call(method,params={}){
     const n=++id,p=new Promise(r=>pending.set(n,r));ws.send(JSON.stringify({id:n,method,params}))
     const x=await p;assert.ok(!x.error,JSON.stringify(x.error));return x.result
   }
   async function js(expression){
     const r=await call('Runtime.evaluate',{expression,returnByValue:true})
     assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value
   }
   async function click(selector){
     const xy=await until(()=>js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;
       const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`))
     await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...xy})
     await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...xy})
   }
   const codes={a:['KeyA',65],Escape:['Escape',27],Enter:['Enter',13],End:['End',35],ArrowDown:['ArrowDown',40],Tab:['Tab',9]}
   async function key(key,modifiers=0){
     for(const type of ['keyDown','keyUp']){
       const [code,windowsVirtualKeyCode]=codes[key]
       await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,modifiers})
     }
   }
   const req=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
   const locate=input=>`[aria-label="${input}"]`
   const value=selector=>js(`document.querySelector(${JSON.stringify(selector)})?.value`)
   const isDisabled=()=>js("document.querySelector('button.apply')?.disabled")
   const dialogOpen=()=>js("!!document.querySelector('[role=dialog]')")
   const close=async()=>{await key('Escape');await until(async()=>!await dialogOpen())}
   const confirm=async n=>{await click('button.apply');await until(async()=> (await req()).length===n);await until(async()=>!await dialogOpen())}
   const snapshot=async(name)=>{
     const dir=process.env.UV12_BROWSER_CAPTURE_DIR
     if(!dir)return
     await mkdir(dir,{recursive:true})
     const data=await call('Page.captureScreenshot',{format:'png'})
     await writeFile(join(dir,name+'.png'),Buffer.from(data.data,'base64'))
   }
   await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-12/browser/index.html`})
   await until(()=>js("!!document.querySelector('.fixture-viewport canvas')"))
   await click('#uv-cube-project')
   await until(()=>js("document.activeElement?.textContent==='取消'"))
   assert.equal(await value(locate('立方体尺寸')),undefined)
   await snapshot('cube-auto')
   await close()
   assert.equal((await req()).length,0)
   await click('#uv-cube-project')
   await click('.uv-native-projection-check input')
   assert.equal(await value(locate('立方体尺寸')),'1')
   await click(locate('立方体尺寸'))
   await key('a',2);await call('Input.insertText',{text:'-1'});await until(isDisabled)
   await key('a',2);await call('Input.insertText',{text:'2.25'});await until(async()=>!await isDisabled())
   await confirm(1)
   assert.deepEqual((await req())[0].data,{mode:'f',ids:[0,1],uvMap:'UVMap',projection:'CUBE',
     cubeSize:2.25,correctAspect:true,clipToBounds:false,scaleToBounds:false})
   await click('#uv-cube-project');await confirm(2)
   assert.equal((await req())[1].data.cubeSize,null)

   await click('#front');await click('#uv-cylinder-project')
   assert.equal(await value(locate('方向')),'VIEW_ON_EQUATOR')
   assert.equal(await value(locate('半径')),'1')
   await snapshot('cylinder-front')
   await confirm(3)
   await click('#side');await click('#uv-cylinder-project');await confirm(4)
   const front=(await req())[2].data.viewRotation,right=(await req())[3].data.viewRotation
   assert.ok(Math.abs(front.reduce((sum,x,i)=>sum+x*right[i],0))<.99)
   assert.equal((await req())[2].data.radius,1)

   await click('#uv-sphere-project')
   assert.equal(await value(locate('半径')),undefined)
   await click(locate('方向'));await key('ArrowDown');await key('Enter')
   await until(async()=>await value(locate('方向'))==='VIEW_ON_POLES')
   await confirm(5)
   assert.equal((await req())[4].data.direction,'VIEW_ON_POLES')
   assert.equal(Object.hasOwn((await req())[4].data,'radius'),false)

   await click('#no-view');await click('#uv-cylinder-project');await until(isDisabled)
   assert.match(await js("document.querySelector('[role=status]').textContent"),/缺少当前建模视角/)
   await click(locate('方向'));await key('End');await key('Enter')
   await until(async()=>await value(locate('方向'))==='ALIGN_TO_OBJECT')
   await until(async()=>!await isDisabled())
   assert.equal(await js(`document.querySelector(${JSON.stringify(locate('半径'))}).disabled`),true)
   await snapshot('cylinder-object-aligned')
   await confirm(6)
   assert.equal(Object.hasOwn((await req())[5].data,'viewRotation'),false)

   await click('#front');await click('#uv-sphere-project')
   // Inject an external pose change below the modal; only the final trusted click may submit.
   await js("document.querySelector('#side').click()")
   await click('button.apply');await until(isDisabled)
   assert.equal((await req()).length,6)
   assert.match(await js("document.querySelector('[role=status]').textContent"),/视角.*已变化/)
   await close()
   await click('#uv-sphere-project')
   await js("document.querySelector('#expire').click()")
   await until(isDisabled);await close()
   assert.equal((await req()).length,6)

   await call('Emulation.setDeviceMetricsOverride',{width:650,height:490,deviceScaleFactor:1,mobile:false})
   await click('#uv-cylinder-project')
   const bounds=await js(`(()=>{const r=document.querySelector('[role=dialog]').getBoundingClientRect();
     const b=document.querySelector('button.apply').getBoundingClientRect();
     return {fits:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.bottom<=r.bottom,height:r.height}})()`)
   assert.ok(bounds.fits&&bounds.height>350,JSON.stringify(bounds))
   await snapshot('cylinder-compact')
   await close()
   console.log('PASS Cube auto/manual, Cylinder front/right distinct WXYZ, Sphere poles, no-view object-aligned, Esc/stale no write')
 }finally{ws?.close();child?.kill();await server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{})}
})

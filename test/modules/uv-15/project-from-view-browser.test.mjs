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
async function until(fn,label){
  for(let i=0;i<160;i++){const value=await fn();if(value)return value;await sleep(50)}
  throw Error('Timeout: '+label)
}

test('real Chromium Project from View: six rendered orthographic views, perspective, Bounds, stale view and cancel',{skip:!chrome,timeout:60000},async()=>{
  const root=resolve(import.meta.dirname,'../../..')
  const profile=await mkdtemp(join(tmpdir(),'uv15-browser-'))
  const server=await createServer({
    root,server:{host:'127.0.0.1',port:0},configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
    optimizeDeps:{noDiscovery:true,include:['vue','reka-ui','three']},
  })
  let child,ws
  try{
    await server.listen()
    const port=server.httpServer.address().port
    child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
      '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1000,800',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'})
    const cdp=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome CDP')
    const tabs=await fetch('http://127.0.0.1:'+cdp+'/json/list').then(r=>r.json())
    ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
    await once(ws,'open')
    let id=0
    const pending=new Map()
    ws.onmessage=e=>{const x=JSON.parse(e.data);const finish=pending.get(x.id);if(finish){pending.delete(x.id);finish(x)}}
    async function call(method,params={}){
      const n=++id
      const p=new Promise((done,fail)=>{
        const timer=setTimeout(()=>{pending.delete(n);fail(Error('CDP timed out: '+method))},7000)
        pending.set(n,x=>{clearTimeout(timer);done(x)})
      })
      ws.send(JSON.stringify({id:n,method,params}))
      const x=await p;assert.ok(!x.error,JSON.stringify(x.error));return x.result
    }
    async function js(expression){
      const r=await call('Runtime.evaluate',{expression,returnByValue:true})
      assert.ok(!r.exceptionDetails,JSON.stringify(r.exceptionDetails));return r.result.value
    }
    const click=async (selector,modifiers=0)=>{
      const xy=await until(()=>js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;
        const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`),selector)
      await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,modifiers,...xy})
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,modifiers,...xy})
    }
    const codes={a:['KeyA',65],Escape:['Escape',27],Enter:['Enter',13],Home:['Home',36],ArrowUp:['ArrowUp',38],Tab:['Tab',9]}
    async function key(key,modifiers=0){
      const [code,windowsVirtualKeyCode]=codes[key]
      for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,modifiers})
    }
    const property=(selector,key)=>js(`document.querySelector(${JSON.stringify(selector)})?.[${JSON.stringify(key)}]`)
    const request=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
    const disabled=()=>property('button.apply','disabled')
    const open=()=>js("!!document.querySelector('.uv-project-from-view-dialog')")
    const status=()=>property('.uv-project-from-view-dialog [role=status]','textContent')
    const dismiss=async()=>{await key('Escape');await until(async()=>!await open(),'Escape dismiss')}
    const start=async(bounds=false)=>{await click(bounds?'#project-bounds':'#project-view');await until(open,'dialog visible')}
    const confirm=async count=>{
      await click('button.apply')
      await until(async()=>(await request()).length===count,'one confirmation')
      await until(async()=>!await open(),'confirm dismiss')
    }
    const snapshot=async(name)=>{
      const dir=process.env.UV15_BROWSER_CAPTURE_DIR
      if(!dir)return
      await mkdir(dir,{recursive:true})
      const data=await call('Page.captureScreenshot',{format:'png'})
      await writeFile(join(dir,name+'.png'),Buffer.from(data.data,'base64'))
    }
    const option=needle=>js(`(()=>{const label=[...document.querySelectorAll('.uv-project-from-view-options label')].find(e=>e.textContent.includes(${JSON.stringify(needle)}));const input=label?.querySelector('input');return input&&{checked:input.checked,disabled:input.disabled}})()`)
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-15/browser/index.html`})
    await until(()=>js("!!document.querySelector('#fixture-view canvas')"),'rendered test viewport')
    const size=()=>js("(()=>{const view=document.querySelector('#fixture-view');return [view.clientWidth,view.clientHeight]})()")
    await start();await until(()=>js("document.activeElement?.textContent==='取消'"),'initial cancel focus')
    assert.deepEqual(await option('相机边界'),{checked:false,disabled:true})
    assert.deepEqual(await option('缩放到边界'),{checked:false,disabled:false})
    assert.deepEqual(await option('校正宽高比'),{checked:true,disabled:false})
    assert.match(await property('.uv-project-from-view-scope','innerText'),/透视/)
    await snapshot('perspective');await dismiss();assert.equal((await request()).length,0)

    // Capture six actual camera matrices and a perspective view with a
    // rendered canvas, asserting the matching browser CSS viewport sizes.
    const [width,height]=await size(),views=['front','back','left','side','top','bottom','iso']
    for(const [i,name] of views.entries()){
      await click('#view-'+name);await start(i===2)
      assert.equal((await option('缩放到边界')).checked,i===2)
      await confirm(i+1)
      const cmd=(await request())[i]
      assert.equal(cmd.op,'uv_project_from_view')
      assert.equal(cmd.object,'Fixture');assert.equal(cmd.revision,4)
      assert.deepEqual(cmd.data.ids,[0,1]);assert.equal(cmd.data.cameraBounds,false)
      assert.equal(cmd.data.view.kind,name==='iso'?'PERSP':'ORTHO')
      assert.equal(cmd.data.view.viewMatrix.length,16)
      assert.equal(cmd.data.view.projectionMatrix.length,16)
      assert.deepEqual([cmd.data.view.width,cmd.data.view.height],[width,height])
    }
    assert.equal(new Set((await request()).map(x=>x.data.view.viewMatrix.slice(0,11).map(n=>n.toFixed(8)).join(','))).size,7)

    // Pointer-driven OrbitControls exercise arbitrary, actually rendered
    // camera matrices; any engine-specific inversion roundoff must normalize.
    const matrices=new Set(),rawW=[]
    const canvasCenter=await js("(()=>{const r=document.querySelector('#fixture-view canvas').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
    const {x,y}=canvasCenter
    let expectedWrites=7
    for(const [dx,dy] of [[31,17],[-53,19],[13,-47],[61,11],[-37,-22]]){
      await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'middle',buttons:4,clickCount:1,x,y})
      await call('Input.dispatchMouseEvent',{type:'mouseMoved',button:'middle',buttons:4,x:x+dx,y:y+dy})
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'middle',buttons:0,clickCount:1,x:x+dx,y:y+dy})
      await start()
      await confirm(++expectedWrites)
      const view=(await request()).at(-1).data.view
      assert.equal(view.kind,'PERSP')
      assert.deepEqual(view.viewMatrix.slice(12),[0,0,0,1])
      matrices.add(view.viewMatrix.slice(0,12).join(','))
      rawW.push(await js("Number(document.querySelector('#fixture-view').dataset.inverseW)"))
    }
    assert.equal(matrices.size,5)
    assert.ok(rawW.every(x=>Number.isFinite(x)&&Math.abs(x-1)<=16*Number.EPSILON),JSON.stringify(rawW))

    // Trigger a genuine renderer reconfiguration between open and confirm.
    await start()
    await js("document.querySelector('#view-front').click()")
    await click('button.apply')
    await until(disabled,'stale camera blocks confirm')
    assert.match(await status(),/视角/)
    assert.equal((await request()).length,expectedWrites);await dismiss()
    await start(true)
    await call('Emulation.setDeviceMetricsOverride',{width:650,height:490,deviceScaleFactor:1,mobile:false})
    await until(async()=>JSON.stringify(await size())!==JSON.stringify([width,height]),'viewport resized')
    await click('button.apply');await until(disabled,'viewport resize blocks confirm')
    assert.equal((await request()).length,expectedWrites);await dismiss()

    await start(true)
    const compact=await js(`(()=>{const dlg=document.querySelector('.uv-project-from-view-dialog');return{
      w:innerWidth,h:innerHeight,boxes:[dlg,...dlg.querySelectorAll('.dialog-actions button')].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})}})()`)
    assert.equal(compact.w,650);assert.equal(compact.h,490);assert.equal(compact.boxes.length,3)
    for(const [l,t,r,b] of compact.boxes)assert.ok(l>=0&&t>=0&&r<=650&&b<=490&&r>l&&b>t,JSON.stringify(compact))
    await snapshot('compact-bounds')
    const action=async needle=>{
      const i=await js(`[...document.querySelectorAll('.uv-project-from-view-options label')].findIndex(e=>e.textContent.includes(${JSON.stringify(needle)}))`)
      assert.ok(i>=0)
      await click(`.uv-project-from-view-options label:nth-child(${i+1}) input`)
    }
    await action('强制正交');await action('裁剪到边界');await action('校正宽高比')
    assert.equal((await option('强制正交')).checked,true)
    // Exercise same-turn repeat before Vue unmounts the confirmation button.
    await js("(()=>{const el=document.querySelector('button.apply');el.click();el.click()})()")
    await until(async()=>(await request()).length===expectedWrites+1,'only one write on repeat')
    const last=(await request()).at(-1).data
    assert.deepEqual([last.view.width,last.view.height],await size())
    assert.equal(last.view.kind,'ORTHO')
    assert.deepEqual([last.orthographic,last.cameraBounds,last.correctAspect,last.clipToBounds,last.scaleToBounds],[true,false,false,true,true])
  }finally{
    ws?.close()
    if(child&&child.exitCode===null&&child.signalCode===null){
      const childExit=once(child,'exit').catch(()=>{})
      child.kill('SIGTERM');await childExit
    }
    await server.close()
    await rm(profile,{recursive:true,force:true})
  }
})

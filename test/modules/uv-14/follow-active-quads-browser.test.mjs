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

test('real Chromium Follow Active Quads: explicit picks, native modes, stale activity and cancellation',{skip:!chrome,timeout:60000},async()=>{
  const root=resolve(import.meta.dirname,'../../..')
  const profile=await mkdtemp(join(tmpdir(),'uv14-browser-'))
  const server=await createServer({
    root,server:{host:'127.0.0.1',port:0},configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
    optimizeDeps:{noDiscovery:true,include:['vue','reka-ui']},
  })
  let child,ws
  try{
    await server.listen()
    const port=server.httpServer.address().port
    child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
      '--window-size=1000,800',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'})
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
    const locate=label=>`[aria-label="${label}"]`
    const property=(selector,key)=>js(`document.querySelector(${JSON.stringify(selector)})?.[${JSON.stringify(key)}]`)
    const request=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
    const disabled=()=>property('button.apply','disabled')
    const open=()=>js("!!document.querySelector('.uv-follow-active-quads-dialog')")
    const status=()=>property('.uv-follow-active-quads-dialog [role=status]','textContent')
    const dismiss=async()=>{await key('Escape');await until(async()=>!await open(),'Escape dismiss')}
    const start=async()=>{await click('#uv-follow-active-quads');await until(open,'dialog visible')}
    const confirm=async count=>{
      await click('button.apply')
      await until(async()=>(await request()).length===count,'one confirmation')
      await until(async()=>!await open(),'confirm dismiss')
    }
    const snapshot=async(name)=>{
      const dir=process.env.UV14_BROWSER_CAPTURE_DIR
      if(!dir)return
      await mkdir(dir,{recursive:true})
      const data=await call('Page.captureScreenshot',{format:'png'})
      await writeFile(join(dir,name+'.png'),Buffer.from(data.data,'base64'))
    }
    const menu='#uv-follow-active-quads',mode=locate('边长模式'),scope='.uv-follow-active-quads-scope'
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-14/browser/index.html`})
    await until(async()=>await property(menu,'disabled')===true,'bulk selection no active face')
    assert.match(await property('#reason','textContent'),/请点选/)
    await click(menu);assert.equal(await open(),false)
    assert.equal((await request()).length,0)
    // Shift toggle the selected face off, then on to make a valid active quad.
    await click('#pick-0',8);await click('#pick-0',8)
    await until(async()=>await property(menu,'disabled')===false,'manual active quad')
    await start();await until(()=>js("document.activeElement?.textContent==='取消'"),'initial cancel focus')
    assert.equal(await property(mode,'value'),'LENGTH_AVERAGE')
    assert.deepEqual(await js(`Array.from(document.querySelector(${JSON.stringify(mode)}).options,o=>o.value)`),
      ['EVEN','LENGTH','LENGTH_AVERAGE'])
    assert.match(await property(scope,'innerText'),/活动四边面\s*#0/)
    assert.match(await property(scope,'innerText'),/4 个面，其中 3 个四边面/)
    await snapshot('default');await dismiss();assert.equal((await request()).length,0)

    // The latest explicit manual pick is a triangle, so a quad must be picked again.
    await click('#pick-2',8);await click('#pick-2',8)
    await until(async()=>await property(menu,'disabled')===true,'non-quad is active')
    assert.match(await property('#reason','textContent'),/活动面必须是四边面/)
    await click('#pick-0',8);await click('#pick-0',8)
    await start()
    // Update only active face in the source fixture state; keep the selected set and revision.
    await js("document.querySelector('#active-only').click()")
    await until(disabled,'active face change blocks confirm')
    assert.match(await status(),/活动面/)
    await js("document.querySelector('button.apply').click()")
    assert.equal((await request()).length,0)
    await dismiss()

    await start();assert.match(await property(scope,'innerText'),/活动四边面\s*#1/)
    await js("document.querySelector('#revision').click()")
    await until(disabled,'stale revision blocks confirm')
    await dismiss();assert.equal((await request()).length,0)

    await start()
    await click(mode);await key('ArrowUp');await key('Enter')
    await until(async()=>await property(mode,'value')==='LENGTH','choose Length')
    await snapshot('length')
    // Exercise same-turn repeat before Vue removes the teleported button.
    await js("(()=>{const el=document.querySelector('button.apply');el.click();el.click()})()")
    await until(async()=>(await request()).length===1,'one confirmation despite repeat')
    await until(async()=>!await open(),'confirm dismiss')
    assert.deepEqual((await request())[0],{
      op:'uv_follow_active_quads',object:'Fixture',revision:6,
      data:{mode:'f',ids:[0,1,2,3],uvMap:'UVMap',activeFace:1,edgeLengthMode:'LENGTH'},
    })

    await call('Emulation.setDeviceMetricsOverride',{width:650,height:490,deviceScaleFactor:1,mobile:false})
    await start()
    const compact=await js(`(()=>{const dlg=document.querySelector('.uv-follow-active-quads-dialog');const buttons=[...dlg.querySelectorAll('.dialog-actions button')];return{
      w:innerWidth,h:innerHeight,region:[dlg,...buttons].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}),
      actionCount:buttons.length}})()`)
    assert.equal(compact.actionCount,2);assert.equal(compact.w,650);assert.equal(compact.h,490)
    for(const [l,t,r,b] of compact.region)assert.ok(l>=0&&t>=0&&r<=650&&b<=490&&r>l&&b>t,JSON.stringify(compact))
    await snapshot('compact');await dismiss();assert.equal((await request()).length,1)

    await click('#bulk');assert.equal(await property(menu,'disabled'),true);assert.equal((await request()).length,1)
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

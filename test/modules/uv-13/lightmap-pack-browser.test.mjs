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

test('real Chromium Lightmap Pack: RNA options, hidden/all, backup, cancellation and stale scope',{skip:!chrome,timeout:60000},async()=>{
  const root=resolve(import.meta.dirname,'../../..')
  const profile=await mkdtemp(join(tmpdir(),'uv13-browser-'))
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
    const click=async selector=>{
      const xy=await until(()=>js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;
        const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`),selector)
      await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...xy})
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...xy})
    }
    const codes={a:['KeyA',65],Escape:['Escape',27],Enter:['Enter',13],End:['End',35],ArrowDown:['ArrowDown',40],Tab:['Tab',9]}
    async function key(key,modifiers=0){
      const [code,windowsVirtualKeyCode]=codes[key]
      for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,modifiers})
    }
    const locate=label=>`[aria-label="${label}"]`
    const property=(selector,key)=>js(`document.querySelector(${JSON.stringify(selector)})?.[${JSON.stringify(key)}]`)
    const request=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
    const disabled=()=>property('button.apply','disabled')
    const open=()=>js("!!document.querySelector('.uv-lightmap-pack-dialog')")
    const status=()=>property('.uv-lightmap-pack-dialog [role=status]','textContent')
    const chooseAll=async()=>{
      await click(locate('选择'));await key('End');await key('Enter')
      await until(async()=>await property(locate('选择'),'value')==='ALL_FACES','All Faces')
    }
    const dismiss=async()=>{await key('Escape');await until(async()=>!await open(),'Escape dismiss')}
    const start=async()=>{await click('#uv-lightmap-pack');await until(open,'dialog visible')}
    const confirm=async count=>{
      await click('button.apply')
      await until(async()=>(await request()).length===count,'one confirmation')
      await until(async()=>!await open(),'confirm dismiss')
    }
    const snapshot=async(name)=>{
      const dir=process.env.UV13_BROWSER_CAPTURE_DIR
      if(!dir)return
      await mkdir(dir,{recursive:true})
      const data=await call('Page.captureScreenshot',{format:'png'})
      await writeFile(join(dir,name+'.png'),Buffer.from(data.data,'base64'))
    }
    const firstCheck='.uv-lightmap-pack-check:nth-of-type(2) input'
    const secondCheck='.uv-lightmap-pack-check:nth-of-type(3) input'
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-13/browser/index.html`})
    await start();await until(()=>js("document.activeElement?.textContent==='取消'"),'initial cancel focus')
    assert.equal(await property(locate('选择'),'value'),'SEL_FACES')
    assert.equal(await property(locate('打包质量'),'value'),'12')
    assert.equal(await property(locate('边距'),'value'),'0.1')
    assert.equal(await property(firstCheck,'checked'),true)
    assert.equal(await property(secondCheck,'checked'),false)
    assert.equal(await js("document.querySelector('.uv-lightmap-pack-dialog').textContent.includes('分辨率')"),false)
    await snapshot('selected-default');await dismiss();assert.equal((await request()).length,0)

    await start();await click(locate('打包质量'))
    await key('a',2);await call('Input.insertText',{text:'49'});await until(disabled,'out of range quality')
    await key('a',2);await call('Input.insertText',{text:'4'});await until(async()=>!await disabled(),'restore quality')
    await click(locate('边距'));await key('a',2);await call('Input.insertText',{text:'.004'})
    await click(firstCheck);await click(secondCheck)
    assert.match(await property('.uv-lightmap-pack-scroll','innerText'),/仍写入原活动图层/)
    await snapshot('selected-and-backup')
    await confirm(1)
    assert.deepEqual((await request())[0],{op:'uv_lightmap_pack',object:'Fixture',revision:5,
      data:{mode:'f',ids:[0,1],uvMap:'UVMap',context:'SEL_FACES',packInOne:false,newUvMap:true,quality:4,margin:.004}})

    await click('#clear');await start();await until(disabled,'empty selected block')
    assert.match(await status(),/请选择一个或多个面/)
    await chooseAll()
    assert.match(await property('.uv-lightmap-pack-scroll','innerText'),/隐藏面（1 个）/)
    assert.match(await property('.uv-lightmap-pack-scope','innerText'),/3 个面 · 10 个角点/)
    await snapshot('all-including-hidden')
    // Two DOM activations in the same JS turn must still emit a single command.
    await js("(()=>{const b=document.querySelector('button.apply');b.click();b.click()})()")
    await until(async()=>(await request()).length===2,'same-turn duplicate suppression')
    await until(async()=>!await open(),'all dismiss')
    assert.deepEqual((await request())[1].data,{mode:'f',ids:[],uvMap:'UVMap',context:'ALL_FACES',
      packInOne:true,newUvMap:false,quality:12,margin:.1})

    await click('#reset');await click('#max-maps');await start()
    assert.equal(await property(secondCheck,'disabled'),true)
    assert.equal(await disabled(),false)
    assert.match(await property('.uv-lightmap-pack-scroll','innerText'),/8 个 UV 图层/)
    await dismiss();assert.equal((await request()).length,2)

    await click('#reset');await start()
    // External data change behind modal; final trusted click must not write.
    await js("document.querySelector('#change-revision').click()")
    await click('button.apply');await until(disabled,'stale version')
    assert.match(await status(),/已变化/);assert.equal((await request()).length,2)
    await dismiss()

    await call('Emulation.setDeviceMetricsOverride',{width:650,height:490,deviceScaleFactor:1,mobile:false})
    await start();await chooseAll();await click(secondCheck)
    const compact=await js(`(()=>{const r=document.querySelector('[role=dialog]').getBoundingClientRect();
      const b=document.querySelector('button.apply').getBoundingClientRect();
      return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&b.bottom<=r.bottom})()`)
    assert.ok(compact,'650×490 dialog, action button are entirely visible')
    await snapshot('compact');await dismiss();assert.equal((await request()).length,2)
  }finally{ws?.close();child?.kill();await server.close();await rm(profile,{recursive:true,force:true}).catch(()=>{})}
})

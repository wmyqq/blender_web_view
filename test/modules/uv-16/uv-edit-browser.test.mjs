import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'
import test from 'node:test'

const chrome=process.env.CHROME_BIN
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function until(fn,label){
  for(let i=0;i<150;i++){const value=await fn();if(value)return value;await sleep(40)}
  throw Error('Timeout: '+label)
}
const code={Space:'Space',Enter:'Enter',Escape:'Escape',Home:'Home',
  ...Object.fromEntries([...('agrsxyz')].map(k=>[k,'Key'+k.toUpperCase()]))}
const keyCode={Space:32,Enter:13,Escape:27,Home:36,
  ...Object.fromEntries([...('agrsxyz')].map(k=>[k,k.toUpperCase().charCodeAt(0)]))}
const within=(n,expected,tolerance=.01)=>assert.ok(Math.abs(n-expected)<=tolerance,`${n} differs from ${expected}`)

test('real Chromium UV-16 adapts point/edge/island editing and fences modal writes',{skip:!chrome,timeout:90000},async()=>{
  const root=resolve(import.meta.dirname,'../../..')
  const profile=await mkdtemp(join(tmpdir(),'uv16-browser-'))
  const server=await createServer({
    root,server:{host:'127.0.0.1',port:0},configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
    optimizeDeps:{noDiscovery:true,include:['vue']},
  })
  let child,ws
  try{
    await server.listen()
    const port=server.httpServer.address().port
    child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
      '--window-size=1000,780',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'})
    const cdp=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome CDP')
    const tabs=await fetch('http://127.0.0.1:'+cdp+'/json/list').then(r=>r.json())
    ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
    await once(ws,'open')
    let callId=0
    const pending=new Map()
    ws.onmessage=e=>{const x=JSON.parse(e.data);const finish=pending.get(x.id);if(finish){pending.delete(x.id);finish(x)}}
    async function call(method,params={}){
      const n=++callId
      const response=new Promise((done,fail)=>{
        const timer=setTimeout(()=>{pending.delete(n);fail(Error('CDP timed out: '+method))},7000)
        pending.set(n,x=>{clearTimeout(timer);done(x)})
      })
      ws.send(JSON.stringify({id:n,method,params}))
      const result=await response;assert.ok(!result.error,JSON.stringify(result.error));return result.result
    }
    async function js(expression){
      const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
      assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));return result.result.value
    }
    const stage='.uv-edit-surface'
    const model=()=>js("JSON.parse(document.querySelector('#requests').textContent)")
    const histories=()=>js("JSON.parse(document.querySelector('#histories').textContent)")
    const exists=()=>js(`!!document.querySelector('${stage}')`)
    const phase=()=>js(`document.querySelector('${stage}')?.dataset.preview`)
    const count=()=>js(`Number(document.querySelector('${stage}')?.dataset.selected)`)
    const checksum=()=>js(`document.querySelector('${stage} canvas').toDataURL()`)
    const activate=name=>js(`window.uv16Fixture.activate(${JSON.stringify(name)})`)
    const keyboard=async (key,modifiers=0)=>{
      for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code:code[key],windowsVirtualKeyCode:keyCode[key],modifiers})
    }
    const keyRepeat=async (key,modifiers=0)=>call('Input.dispatchKeyEvent',{type:'keyDown',key,code:code[key],windowsVirtualKeyCode:keyCode[key],modifiers,autoRepeat:true})
    const point=async (u,v)=>js(`(()=>{
      const pane=document.querySelector('#case'), rect=pane.getBoundingClientRect(), view=JSON.parse(pane.dataset.view);
      return {x:rect.x+view.width/2+(${u}-view.u)*view.scale,y:rect.y+view.height/2-(${v}-view.v)*view.scale}
    })()`)
    const pointer=async (point,modifiers=0,button='left')=>{
      for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,button,clickCount:1,modifiers,...point})
    }
    const pick=async (u,v,modifiers=0,button='left')=>pointer(await point(u,v),modifiers,button)
    const move=async (u,v)=>call('Input.dispatchMouseEvent',{type:'mouseMoved',...(await point(u,v))})
    const click=async (selector)=>{
      const xy=await until(()=>js(`(()=>{
        const element=document.querySelector(${JSON.stringify(selector)});if(!element)return null;
        const {x,y,width,height}=element.getBoundingClientRect();return {x:x+width/2,y:y+height/2}
      })()`),selector)
      await pointer(xy)
    }
    const mode=name=>click(`[aria-label="UV ${name}选择"]`)
    const previewReady=kind=>until(async()=>await phase()===kind,'preview '+kind)
    const expectIdle=()=>until(async()=>await phase()===''&&!await js("document.querySelector('[aria-label=\"全选 UV\"]')?.disabled"),'idle')
    const emitted=async count=>{
      await until(async()=>(await model()).length===count,`command ${count}`)
      await expectIdle()
      return (await model()).at(-1)
    }
    const screenshot=async name=>{
      const dest=process.env.UV16_BROWSER_CAPTURE_DIR
      if(!dest)return
      await mkdir(dest,{recursive:true})
      const data=await call('Page.captureScreenshot',{format:'png'})
      await writeFile(join(dest,name+'.png'),Buffer.from(data.data,'base64'))
    }
    await call('Page.navigate',{url:`http://127.0.0.1:${port}/test/modules/uv-16/browser/index.html`})
    await until(exists,'UV edit canvas')

    // Independent UV point selection, shared-loop identity, Shift toggle, A.
    await pick(.3,.2);assert.equal(await count(),1)
    await pick(.5,.5,8);assert.equal(await count(),2)
    await pick(.5,.5,8);assert.equal(await count(),1)
    await keyboard('a');assert.equal(await count(),12)
    await pick(.3,.2);assert.equal(await count(),1)
    await click('[aria-label="步进吸附"]')
    const selectedPixels=await checksum()
    await keyboard('g');await previewReady('G');await keyboard('x');await move(.46,.34)
    await until(async()=>await checksum()!==selectedPixels,'blue preview canvas changes')
    assert.equal((await model()).length,0)
    await screenshot('wide-g-u')
    await keyboard('Enter');await keyRepeat('Enter')
    const translate=await emitted(1)
    assert.deepEqual(translate,{op:'uv_transform_selected',object:'Fixture',revision:42,epoch:3,data:{
      uvMap:'Main',kind:'G',corners:[{face:0,corner:1},{face:1,corner:0}],pivot:[.3,.2],delta:[.2,0],
    }})

    // Marked-but-stitched edge sharing, both signs for R, click and keyboard confirmations.
    await mode('边');await pick(.3,.35);assert.equal(await count(),1)
    await pick(.2,.5,8);assert.equal(await count(),2)
    await pick(.2,.5,8);assert.equal(await count(),1)
    await move(.43,.35);await keyboard('r');await previewReady('R');await move(.3,.48)
    await pick(.3,.48)
    const rotate=await emitted(2)
    within(rotate.data.angle,Math.PI/2)
    assert.deepEqual(rotate.data.corners,[{face:0,corner:1},{face:0,corner:2},{face:1,corner:0},{face:1,corner:3}])
    await pick(.3,.35);await move(.43,.35);await keyboard('r');await move(.3,.22);await keyboard('Enter')
    within((await emitted(3)).data.angle,-Math.PI/2)

    // Island selection respects disjoint charts; preserve negative and zero S.
    await mode('岛');await pick(.74,.46);assert.equal(await count(),1)
    await pick(.2,.35,8);assert.equal(await count(),2)
    await pick(.2,.35,8);assert.equal(await count(),1)
    const pu=(.6+.8+.8)/3,pv=(.4+.4+.6)/3
    await move(pu+.12,pv);await keyboard('s');await previewReady('S');await keyboard('x')
    await move(pu-.12,pv);await keyboard('Enter')
    const scale=await emitted(4)
    assert.deepEqual(scale.data.corners,[{face:2,corner:0},{face:2,corner:1},{face:2,corner:2}])
    assert.deepEqual(scale.data.scale,[-1,1])
    await pick(.74,.46);await move(pu+.12,pv);await keyboard('s');await move(pu,pv);await keyboard('Enter')
    assert.deepEqual((await emitted(5)).data.scale,[0,0])

    // Waiting command can't be repeated, including a fresh draft before busy reflects.
    await activate('hold')
    await pick(.74,.46)
    await click('[aria-label="UV 移动"]');await previewReady('G')
    await move(.72,.43);await move(.84,.43)
    await click('.uv-edit-apply')
    await until(async()=>(await model()).length===6,'toolbar anchored preview submitted')
    assert.deepEqual((await model()).at(-1).data.delta,[.1,0])
    await keyboard('g');await move(.82,.44);await keyboard('Enter');assert.equal((await model()).length,6)
    await keyboard('z',2);assert.deepEqual(await histories(),[])
    await activate('busy');await activate('busy');await activate('hold');await expectIdle()

    // One Escape, right-click and Ctrl+Z cancel a draft without mutation.
    await pick(.74,.46);await keyboard('g');await move(.85,.55);await keyboard('Escape');await expectIdle()
    await keyboard('g');await move(.85,.58);await pick(.85,.58,0,'right');await expectIdle()
    await keyboard('g');await move(.88,.61);await keyboard('z',2);await expectIdle()
    assert.deepEqual(await histories(),[])
    await keyboard('z',2);await keyboard('z',10);await keyRepeat('z',2)
    assert.deepEqual(await histories(),['undo','redo'])
    assert.equal((await model()).length,6)

    // Source change without focus movement: scope invalidates selected IDs and patch.
    for(const change of ['rev','epoch','object','hidden','map','active','enabled','busy']){
      await pick(.74,.46);await keyboard('g');await previewReady('G');await move(.85,.55)
      await activate(change)
      const absent=['map','active','enabled'].includes(change)
      if(absent)assert.equal(await exists(),false)
      else {assert.equal(await phase(),'');await keyboard('Enter')}
      assert.equal((await model()).length,6)
      if(change!=='rev'&&change!=='epoch')await activate(change)
      await expectIdle()
    }

    await call('Emulation.setDeviceMetricsOverride',{width:295,height:470,deviceScaleFactor:1,mobile:false})
    await until(()=>js('innerWidth===295&&document.querySelector("#case").clientWidth===document.documentElement.clientWidth&&JSON.parse(document.querySelector("#case").dataset.view).width===document.documentElement.clientWidth'),'compact sizing')
    await pick(.74,.46);await keyboard('g');await previewReady('G');await move(.86,.54)
    const controls=await js(`[...document.querySelectorAll('.uv-edit-tools button')].map(b=>{
      const {left,right,top,bottom,width,height}=b.getBoundingClientRect();return {left,right,top,bottom,width,height}
    })`)
    for(const b of controls)assert.ok(b.left>=0&&b.right<=await js('document.documentElement.clientWidth')&&b.top>=0&&b.bottom<470&&b.width>=18&&b.height>=18,JSON.stringify(b))
    await screenshot('compact-g')
    await keyboard('Escape');await expectIdle()
    assert.equal((await model()).length,6)
    // Overlapped charts are selectable individually without welding the refs.
    await activate('overlap');await pick(.73,.46);await pick(.73,.46)
    await keyboard('g');await move(.87,.46);await keyboard('Enter')
    assert.deepEqual((await emitted(7)).data.corners,[{face:3,corner:0},{face:3,corner:1},{face:3,corner:2}])
    await activate('overlap')

    // Matching confirmed corner readback restores the selection after a full
    // frame where UV geometry is unavailable, and enables consecutive G.
    await activate('native');await pick(.73,.46);await keyboard('g');await move(.83,.46);await keyboard('Enter')
    await until(async()=>!await exists(),'pending native UV response clears the canvas')
    await emitted(8)
    assert.equal(await count(),1)
    assert.equal(await js(`document.activeElement.matches('${stage}')`),true)
    await keyboard('g');await previewReady('G')
    const [x,y]=await js(`(()=>{const r=document.querySelector('#case').getBoundingClientRect();return [r.width-12,r.height-58]})()`)
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})
    await keyboard('Enter')
    await until(async()=>!await exists(),'second pending native response')
    await click('#native')
    await emitted(9)
    assert.equal(await count(),1)
    assert.equal(await js("document.activeElement.id"),'native')

    // Native sticky vertices also join faces touching at one identical
    // original vertex/UV pair, with no common edge.
    await activate('touching');await mode('点')
    await pick(.6,.4);assert.equal(await count(),1)
    await keyboard('g');await move(.7,.4);await keyboard('Enter')
    assert.deepEqual((await emitted(10)).data.corners,[{face:2,corner:0},{face:3,corner:0}])
    await mode('岛');await pick(.74,.46);assert.equal(await count(),1)
    await keyboard('g');await move(.84,.46);await keyboard('Enter')
    assert.deepEqual((await emitted(11)).data.corners,[
      {face:2,corner:0},{face:2,corner:1},{face:2,corner:2},
      {face:3,corner:0},{face:3,corner:1},{face:3,corner:2},
    ])

    // Pixel-rounded pointer input remains practical for line-degenerate
    // islands: click one CSS pixel outside the collapsed polygon.
    await activate('touching');await activate('collapsed')
    const onLine=await point(.73,.73)
    await pointer({x:onLine.x,y:onLine.y+1});assert.equal(await count(),1)
    await keyboard('g');await move(.83,.73);await keyboard('Enter')
    assert.deepEqual((await emitted(12)).data.corners,[
      {face:3,corner:0},{face:3,corner:1},{face:3,corner:2},
    ])

    const leaked=await js("JSON.parse(document.querySelector('#leaked').textContent)")
    // Enter on an idle UV pane is not an editor command; supported UV
    // shortcuts, including modal Enter and Ctrl+Z, must never reach window.
    assert.ok(leaked.every(k=>k==='Enter'),JSON.stringify(leaked))
  }finally{
    ws?.close()
    if(child&&child.exitCode===null&&child.signalCode===null){
      const exited=once(child,'exit').catch(()=>{})
      child.kill('SIGTERM');await exited
    }
    await server.close()
    await rm(profile,{recursive:true,force:true})
  }
})

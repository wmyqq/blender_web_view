// Real Chromium combined UV-11 -> UV-12 -> UV-13 U-menu smoke.
// node test/modules/uv-13/verify-u-lightmap-browser.mjs --app /path/to/integrated/app
// A generated .blend is used unless an alternate named Cube fixture is supplied.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {copyFile,mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {parseArgs} from 'node:util'

// Run explicitly, not in Node default discovery on the unintegrated main branch.
if(!process.env.NODE_TEST_CONTEXT)await verify()

async function verify(){
  const {values: cli}=parseArgs({options:{
    leaf:{type:'string',default:'pending'},app:{type:'string',default:process.cwd()}, chrome:{type:'string',default:process.env.CHROME_BIN||'/tmp/blender-chrome/chrome-headless-shell-linux64/chrome-headless-shell'},
    blender:{type:'string',default:'blender'}, layout:{type:'string',default:'wide'},
    source:{type:'string'},
  }})
  assert.ok(['wide','compact','narrow'].includes(cli.layout))
  const compact=cli.layout!=='wide',narrow=cli.layout==='narrow';const command='uv-lightmap-pack';const root=resolve(cli.app)
  const work=await mkdtemp(join(tmpdir(),'uv13-u-browser-'))
  const source=resolve(cli.source??join(work,'box-source.blend'))
  const out=join(work,'evidence')
  await mkdir(out)
  function py(file,expr){
    const args=['--factory-startup','-b','-Y','-t','2',...(file?[file]:[]),'--python-exit-code','13','--python-expr',expr]
    const out=spawnSync(cli.blender,args,{encoding:'utf8',timeout:30000})
    assert.equal(out.status,0,out.stderr+'\n'+out.stdout)
    return out.stdout
  }
  if(!cli.source){
    py(null,'import bpy; a=bpy.context.active_object.data.uv_layers.active; '+ 
      '[(u.vector.__setitem__(0,1.5+i*.05),u.vector.__setitem__(1,-.2-i*.02)) for i,u in enumerate(a.uv)]; '+
      'bpy.ops.wm.save_as_mainfile(filepath='+JSON.stringify(source)+')')
  }
  function nativeInspect(file){
    const value=py(file,'import bpy,json; m=bpy.data.objects["Cube"].data; '+
      'print("UV13_BROWSER "+json.dumps(dict(topology=[[list(v.co) for v in m.vertices],[list(e.vertices) for e in m.edges],[list(p.vertices) for p in m.polygons]],active=m.uv_layers.active.name,maps={v.name:[[list(x.vector) for x in v.uv],[x.value for x in v.pin],v.active_render,v.active_clone] for v in m.uv_layers})))'
      ).split('\n').find(line=>line.startsWith('UV13_BROWSER '))
    assert.ok(value,'native readback missing')
    return JSON.parse(value.slice('UV13_BROWSER '.length))
  }
  const sha=x=>createHash('sha256').update(x).digest('hex')
  const sourceHash=sha(await readFile(source))
  const children=[]
  const result={status:'unknown',scope:'Temporary App hookup only, Chromium SwiftShader and real Blender, no native GUI pixel claim',
    provenance:{main:'22d93d3',leaf:cli.leaf,command,
      sourceHash, appSnapshotSha256:sha(await readFile(join(root,'src/App.vue')))},checks:[]}
  const pollTimeout=15000
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  let stage='boot',client
  const filtered=x=>String(x).replaceAll(work,'[temporary]').replaceAll(root,'[checkout]')
  function start(file,args,env=process.env){
    const child=spawn(file,args,{cwd:root,env,stdio:['ignore','pipe','pipe']})
    children.push(child)
    let log=''
    child.stdout.on('data',b=>log=(log+b).slice(-4000))
    child.stderr.on('data',b=>log=(log+b).slice(-4000))
    child.once('error',e=>log+=e.message)
    return {child,logs:()=>filtered(log)}
  }
  async function wait(label,fn,ms=pollTimeout){
    const end=Date.now()+ms
    do{
      const value=await fn()
      if(value)return value
      await sleep(45)
    }while(Date.now()<end)
    throw Error('Timed out: '+label)
  }
  async function backend(name){
    const dir=join(work,name)
    await mkdir(dir)
    const staged=join(dir,'source.blend')
    await copyFile(source,staged)
    const proc=start(process.execPath,['server/index.mjs'],{...process.env,PORT:'0',BLENDER_BIN:cli.blender,BLEND_SOURCE:staged,MODELER_DATA:dir,
      XDG_CONFIG_HOME:join(work,'worker-config'),XDG_CACHE_HOME:join(work,'worker-cache')})
    const url=await wait('Blender server',async()=>{
      if(proc.child.exitCode!==null)throw Error(proc.logs())
      return proc.logs().match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/)?.[1]
    },28000)
    return {dir,staged,url}
  }
  async function chrome(){
    const profile=join(work,'chrome')
    const proc=start(cli.chrome,['--headless=new','--no-sandbox','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
      '--no-first-run','--disable-background-networking','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
      `--user-data-dir=${profile}`,'about:blank'],{...process.env,XDG_CACHE_HOME:join(work,'browser-cache')})
    const port=await wait('Chrome CDP',async()=>{
      try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}
      catch{if(proc.child.exitCode!==null)throw Error(proc.logs())}
    })
    const base='http://127.0.0.1:'+port
    const [{Browser, 'Protocol-Version':protocol},targets]=await Promise.all([
      fetch(base+'/json/version').then(r=>r.json()),fetch(base+'/json/list').then(r=>r.json())
    ])
    const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
    await Promise.race([once(ws,'open'),sleep(7500).then(()=>{throw Error('CDP WS timeout')})])
    let next=0
    const pending=new Map(),listeners=new Map()
    ws.onmessage=event=>{
      const frame=JSON.parse(event.data)
      if(frame.id){
        const answer=pending.get(frame.id)
        if(!answer)return
        pending.delete(frame.id);clearTimeout(answer.timer)
        if(frame.error)answer.reject(Error(frame.error.message));else answer.resolve(frame.result)
      }else{
        for(const fn of listeners.get(frame.method)??[])fn(frame.params)
      }
    }
    function call(method,params={}){
      return new Promise((resolve,reject)=>{
        const id=++next
        const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP: '+method))},10000)
        pending.set(id,{resolve,reject,timer})
        ws.send(JSON.stringify({id,method,params}))
      })
    }
    function on(method,fn){
      const set=listeners.get(method)??new Set()
      set.add(fn);listeners.set(method,set)
      return ()=>set.delete(fn)
    }
    await call('Network.enable')
    await call('Page.enable')
    result.provenance.Browser=Browser
    result.provenance.CDP=protocol
    return {call,on,close(){for(const x of pending.values())clearTimeout(x.timer);ws.close()}}
  }
  const js=async expression=>{
    const r=await client.call('Runtime.evaluate',{expression,returnByValue:true})
    if(r.exceptionDetails)throw Error('Read-only DOM error '+r.exceptionDetails.text)
    return r.result.value
  }
  const ui=()=>js(`(()=>{const c=document.querySelector('.view canvas'),r=c?.getBoundingClientRect();return {canvas:r&&[r.x,r.y,r.width,r.height],
   focus:c===document.activeElement,active:{tag:document.activeElement?.tagName,text:document.activeElement?.textContent?.trim().slice(0,100),role:document.activeElement?.getAttribute('role'),aria:document.activeElement?.getAttribute('aria-label')},view:document.querySelector('.viewlabel')?.innerText??'',
   footer:document.querySelector('.workbench footer')?.innerText??'',panel:document.querySelector('.inspector [data-state=active].content')?.innerText??'',
   cue:document.querySelector('.viewcue')?.innerText??'',mode:document.querySelector('select[aria-label=编辑器模式]')?.value}})()`)
  const find=(selector,text)=>js(`(()=>{const all=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(n=>n.getClientRects().length&&n.getBoundingClientRect().width>0&&(${text===undefined?'true':`n.textContent.trim().replace(/\\s*[›»]$/,'')===${JSON.stringify(text)}`}));
   const n=all[0],r=n?.getBoundingClientRect();return n&&{x:r.x+r.width/2,y:r.y+r.height/2,n:all.length,
   disabled:n.disabled===true||n.hasAttribute('data-disabled')||n.getAttribute('aria-disabled')==='true',
   active:document.activeElement===n||n.hasAttribute('data-highlighted'),
   unsupported:n.textContent.includes('未移植')};})()`)
  const menuItem=id=>find(`[data-mesh-menu-id="${id}"]`)
  const shell=layout=>find('.modeling-menubar button',layout==='compact'?'建模菜单':'网格')
  const meshInCompact=()=>find('[role=menuitem]','网格')
  const rects=()=>js(`[...document.querySelectorAll('[data-mesh-menu-id]')].filter(n=>n.getClientRects().length).map(n=>n.dataset.meshMenuId)`)
  async function journal(app){
    const bytes=await readFile(join(app.dir,'history.json'))
    const data=JSON.parse(bytes),id=data.entries[data.cursor]
    assert.match(id,/^[0-9a-f-]{36}$/)
    const state=await readFile(join(app.dir,id+'.blend'))
    return {revision:data.revision,journalSha:sha(bytes),confirmedSha:sha(state),entries:data.entries.length}
  }
  const keyDefs={Home:['Home','Home',36],Shift:['Shift','ShiftLeft',16],Control:['Control','ControlLeft',17],
    Tab:['Tab','Tab',9],Escape:['Escape','Escape',27],Enter:['Enter','Enter',13],ArrowDown:['ArrowDown','ArrowDown',40],
    ArrowRight:['ArrowRight','ArrowRight',39],F3:['F3','F3',114],u:['u','KeyU',85],three:['3','Digit3',51],Numpad7:['7','Numpad7',103],Numpad1:['1','Numpad1',97],s:['s','KeyS',83],a:['a','KeyA',65],z:['z','KeyZ',90]}
  async function key(k,{mods=0,repeat=false}={}){
    const [key,code,windowsVirtualKeyCode]=keyDefs[k]
    if(mods===2)await client.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:2})
    const evt={key,code,windowsVirtualKeyCode,modifiers:mods,...(k.startsWith('Numpad')?{location:3,isKeypad:true}:{})}
    await client.call('Input.dispatchKeyEvent',{type:'rawKeyDown',...evt})
    if(repeat)await client.call('Input.dispatchKeyEvent',{type:'rawKeyDown',...evt,autoRepeat:true})
    await client.call('Input.dispatchKeyEvent',{type:'keyUp',...evt})
    if(mods===2)await client.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:0})
  }
  const move=(x,y)=>client.call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none',buttons:0})
  async function click(x,y,modifiers=0){
    await move(x,y)
    await client.call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1,modifiers})
    await client.call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1,modifiers})
  }
  async function clickNode(probe){const n=await probe();assert.ok(n);await click(n.x,n.y)}
  async function snapshot(name){
    const result=await client.call('Page.captureScreenshot',{format:'png',fromSurface:true})
    const dest=join(out,name+'.png'),bytes=Buffer.from(result.data,'base64')
    await writeFile(dest,bytes)
    return sha(bytes)
  }

  const state=app=>fetch(app.url+'/api/state',{headers:{Connection:'close'}}).then(r=>r.json())
  const overlay=()=>js(`(()=>{const n=document.querySelector('[data-stage="depth"]');return n&&{stage:n.dataset.stage,plane:n.dataset.plane,display:n.style.display,text:n.textContent}})()`)
  const press=(x,y)=>client.call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1})
  const release=(x,y)=>client.call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1})
  const dragMove=(x,y)=>client.call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'left',buttons:1})

  try{
   client=await chrome();const app=await backend('lightmap')
   const writes=[];client.on('Network.requestWillBeSent',({request})=>{if(request.method==='POST'&&request.url===app.url+'/api/edit'&&request.postData)writes.push(JSON.parse(request.postData))})
   await client.call('Emulation.setDeviceMetricsOverride',{width:narrow?720:compact?850:1440,height:compact?680:900,deviceScaleFactor:1,mobile:false})
   await client.call('Page.navigate',{url:app.url})
   await wait('canvas ready',async()=>{const s=await ui();return s.canvas&&s.footer.includes('R0')&&s})
   let [ox,oy,ow,oh]=(await ui()).canvas;await click(ox+ow*.5,oy+oh*.5);await key('u');assert.ok(!(await find('.uv-pointer-layer')))
   await key('Tab');await wait('edit mode',async()=>(await ui()).mode==='edit')
   let [x,y,w,h]=(await ui()).canvas;await click(x+w*.45,y+h*.45);await key('three');await key('a');await key('Numpad1')
   const before=await journal(app);assert.equal(writes.length,0)
   await key('u');await wait('U popup',()=>find('.uv-pointer-popup[aria-label="UV 映射"]'))
   assert.ok(await js("!!document.querySelector('[data-uv-pointer-kind=uv-unwrap-menu]')"))
   await key('ArrowRight')
   await wait('U submenu',()=>find('.uv-pointer-sub'))
   assert.ok(await js("!document.querySelector('[data-uv-pointer-kind=uv-lightmap-pack]').disabled"))
   assert.ok(await js("document.querySelector('[data-uv-pointer-kind=uv-follow-active-quads]').disabled"))
   assert.ok(await js("!document.querySelector('[data-uv-pointer-kind=uv-smart-project]').disabled"))
   for(const kind of ['cube','cylinder','sphere']) assert.ok(await js("!document.querySelector('[data-uv-pointer-kind=uv-"+kind+"-project]').disabled"))

   const visibleMenus=await js(`[...document.querySelectorAll('.uv-pointer-popup[data-state=open]')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]})`)
   for(const r of visibleMenus)assert.ok(r[0]>=x-1&&r[1]>=y-1&&r[2]<=x+w+1&&r[3]<=y+h+1,JSON.stringify({r,canvas:[x,y,w,h]}))
   console.log('native UV popup rectangles',visibleMenus)
   await key('Escape');await wait('U cancel',async()=>!(await find('.uv-pointer-layer')))
   assert.deepEqual(await journal(app),before);assert.equal(writes.length,0)
   assert.ok((await ui()).focus)
   // A second U route confirms keyboard selection, but cancels at the parameter dialog.
   await key('u');await wait('U keyboard route',()=>find('.uv-pointer-popup[aria-label="UV 映射"]'));await key('ArrowRight')
   await wait('U keyboard submenu',()=>find('.uv-pointer-sub'))
   for(let i=0;i<8&&(await js("document.activeElement?.dataset.uvPointerKind"))!=='uv-lightmap-pack';i++)await key('ArrowDown')
   assert.equal(await js("document.activeElement?.dataset.uvPointerKind"),'uv-lightmap-pack')
   await key('Enter');await wait('keyboard project dialog',()=>find('.uv-lightmap-pack-dialog'))
   await key('Escape');await wait('keyboard project cancel',async()=>!(await find('.uv-lightmap-pack-dialog')))
   assert.deepEqual(await journal(app),before);assert.equal(writes.length,0)
   await click(x+w*.45,y+h*.45);await key('a')
   await key('u');await wait('U reopen',()=>find('.uv-pointer-popup[aria-label="UV 映射"]'))
   await clickNode(()=>find('[data-uv-pointer-kind="uv-unwrap-menu"]'))
   const smart=await wait('Lightmap Pack choice',()=>find('[data-uv-pointer-kind="uv-lightmap-pack"]'))
   assert.ok(!smart.disabled);await snapshot('uv-pointer-menu');await click(smart.x,smart.y)
   await wait('projection dialog',()=>find('.uv-lightmap-pack-dialog'));await snapshot('uv-lightmap-pack-dialog')
   assert.deepEqual(await journal(app),before);assert.equal(writes.length,0)
   await clickNode(()=>find('.uv-lightmap-pack-dialog .uv-lightmap-pack-check:nth-of-type(3) input'))
   assert.ok(await js("document.querySelector('.uv-lightmap-pack-dialog .uv-lightmap-pack-check:nth-of-type(3) input').checked"))
   await clickNode(()=>find('.uv-lightmap-pack-dialog button.apply'))
   await wait('commit',async()=>(await journal(app)).revision===1,20000)
   await wait('edit network event',()=>writes.length===1,5000)
   assert.equal(writes[0].op,'uv_lightmap_pack')
   assert.equal(writes[0].data.ids.length,6)
   assert.equal(writes[0].data.context,'SEL_FACES')
   assert.equal(writes[0].data.newUvMap,true)
   const file=join(out,'native-committed.blend')
   await writeFile(file,Buffer.from(await (await fetch(app.url+'/api/download',{headers:{connection:'close'}})).arrayBuffer()))
   const original=nativeInspect(source), applied=nativeInspect(file)
   assert.deepEqual(applied.topology,original.topology)
   assert.deepEqual(applied.topology.map(x=>x.length),[8,12,6])
   assert.equal(applied.active,original.active)
   assert.notDeepEqual(applied.maps[applied.active][0],original.maps[original.active][0])
   const added=Object.keys(applied.maps).filter(key=>!(key in original.maps))
   assert.equal(added.length,1)
   const [oldCoordinates, pins, isRender, isClone]=applied.maps[added[0]]
   assert.deepEqual(oldCoordinates,original.maps[original.active][0])
   assert.ok(!pins.some(Boolean)&&!isRender&&!isClone)
   assert.equal(sha(await readFile(source)),sourceHash)
   await snapshot('uv-lightmap-committed')
   await key('z',{mods:2});await wait('undo',async()=>(await journal(app)).revision===2)
   assert.equal((await journal(app)).confirmedSha,before.confirmedSha)
   console.log('PASS U submenu Lightmap Pack, cancel no writes, single confirm, new map inactive native readback, exact Undo; UV11/12 entries remain available',JSON.stringify({writes,work}));result.status='pass'
  }catch(e){console.error(e);if(client)await snapshot('failure').catch(()=>{});console.log('work',work);result.status='failed';process.exitCode=1}
  finally{console.log('evidence',out);client?.close();for(const c of children)c.kill('SIGTERM')}
}

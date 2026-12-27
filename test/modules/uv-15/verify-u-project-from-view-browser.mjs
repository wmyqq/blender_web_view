// Real Chromium combined UV-11 -> UV-12 -> UV-13 -> UV-14 -> UV-15 U-menu smoke.
// node test/modules/uv-15/verify-u-project-from-view-browser.mjs --app /path/to/integrated/app
// A generated .blend is used unless an alternate named Cube fixture is supplied.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {copyFile,mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {parseArgs} from 'node:util'

// Run explicitly, not in Node default discovery on the unintegrated main branch.
if(!process.env.NODE_TEST_CONTEXT)await verify()

async function verify(){
  const {values: cli}=parseArgs({options:{
    leaf:{type:'string',default:'pending'},app:{type:'string',default:process.cwd()}, chrome:{type:'string',default:process.env.CHROME_BIN||'/tmp/blender-chrome/chrome-headless-shell-linux64/chrome-headless-shell'},
    blender:{type:'string',default:'blender'}, layout:{type:'string',default:'wide'},
    source:{type:'string'},view:{type:'string',default:'perspective'},bounds:{type:'boolean'},rounds:{type:'string',default:'1'},
  }})
  assert.ok(['wide','compact','narrow'].includes(cli.layout))
  const compact=cli.layout!=='wide',narrow=cli.layout==='narrow';const command=cli.bounds?'uv-project-view-bounds':'uv-project-view';const root=resolve(cli.app)
  const work=await mkdtemp(join(tmpdir(),'uv15-u-browser-'))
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
      'bpy.context.active_object.data.uv_layers.new(name="Second map"); bpy.ops.wm.save_as_mainfile(filepath='+JSON.stringify(source)+')')
  }
  function nativeInspect(file){
    const value=py(file,'import bpy,json; m=bpy.data.objects["Cube"].data; '+
      'print("UV15_BROWSER "+json.dumps(dict(topology=[[list(v.co) for v in m.vertices],[list(e.vertices) for e in m.edges],[list(p.vertices) for p in m.polygons]],loops=[list(p.loop_indices) for p in m.polygons],active=m.uv_layers.active.name,maps={v.name:[[list(x.vector) for x in v.uv],[x.value for x in v.pin],v.active_render,v.active_clone] for v in m.uv_layers})))'
      ).split('\n').find(line=>line.startsWith('UV15_BROWSER '))
    assert.ok(value,'native readback missing')
    return JSON.parse(value.slice('UV15_BROWSER '.length))
  }
  const sha=x=>createHash('sha256').update(x).digest('hex')
  const sourceHash=sha(await readFile(source))
  const children=[]
  const result={status:'unknown',scope:'Temporary App hookup only, Chromium SwiftShader and real Blender, no native GUI pixel claim',
    provenance:{main:'0ea3c2a',leaf:cli.leaf,command,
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


  try{
   assert.ok(['perspective','top'].includes(cli.view))
   client=await chrome();const app=await backend('project-from-view')
   const writes=[];client.on('Network.requestWillBeSent',({request})=>{if(request.method==='POST'&&request.url===app.url+'/api/edit'&&request.postData)writes.push(JSON.parse(request.postData))})
   await client.call('Emulation.setDeviceMetricsOverride',{width:narrow?720:compact?850:1440,height:compact?680:900,deviceScaleFactor:1,mobile:false})
   await client.call('Page.navigate',{url:app.url})
   await wait('canvas ready',async()=>{const s=await ui();return s.canvas&&s.footer.includes('R0')&&s})
   let [ox,oy,ow,oh]=(await ui()).canvas;await click(ox+ow*.5,oy+oh*.5);await key('u');assert.ok(!(await find('.uv-pointer-layer')))
   await key('Tab');await wait('edit mode',async()=>(await ui()).mode==='edit')
   let [x,y,w,h]=(await ui()).canvas;await click(x+w*.45,y+h*.45);await key('three')
   if(cli.view==='top')await key('Numpad7')
   if(cli.view==='perspective'){
     const mx=x+w*.48,my=y+h*.48
     await client.call('Input.dispatchMouseEvent',{type:'mousePressed',x:mx,y:my,button:'middle',buttons:4,clickCount:1})
     await client.call('Input.dispatchMouseEvent',{type:'mouseMoved',x:mx+36,y:my-21,button:'middle',buttons:4})
     await client.call('Input.dispatchMouseEvent',{type:'mouseReleased',x:mx+36,y:my-21,button:'middle',buttons:0,clickCount:1})
   }
   await key('a')
   const before=await journal(app);assert.equal(writes.length,0)
   const popup=async()=>{await key('u');await wait('U popup',()=>find('.uv-pointer-popup[aria-label="UV 映射"]'))}
   const rounds=Number(cli.rounds)
   assert.ok(Number.isInteger(rounds)&&rounds>=1&&rounds<=20)
   const liveRows=()=>js(`['uv-project-view','uv-project-view-bounds'].every(kind=>{const n=document.querySelector('[data-uv-pointer-kind="'+kind+'"]');return n&&!n.disabled})`)
   for(let i=0;i<rounds;i++){
    if(i>0){
     await key('Escape');await wait('close readiness probe',async()=>!(await find('.uv-pointer-layer')))
     if(cli.view==='top'){await key('Numpad1');await key('Numpad7')}
     await key('a',{mods:1});await key('a')
    }
    await popup()
    const immediate=await liveRows()
    // Readiness may be transiently false while the true viewport resize
    // guard rejects it. A completed renderer frame must make re-opening
    // eligible without a fake toggle or unrelated model-state mutation.
    for(let attempt=0;!await liveRows()&&attempt<3;attempt++){
     await key('Escape');await wait('close unsettled U menu',async()=>!(await find('.uv-pointer-layer')))
     await client.call('Runtime.evaluate',{expression:'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))',awaitPromise:true,returnByValue:true})
     await popup()
    }
    assert.ok(await liveRows(),'settled Project from View rows disabled, round '+(i+1))
    console.log('UV15 top readiness round',i+1,'immediate',immediate,'settled',true)
   }
   await key('ArrowRight');await wait('U submenu',()=>find('.uv-pointer-sub'))
   for(const kind of ['uv-smart-project','uv-lightmap-pack','uv-cube-project','uv-cylinder-project','uv-sphere-project'])
     assert.ok(await js("!document.querySelector('[data-uv-pointer-kind="+kind+"]').disabled"),kind)
   assert.ok(await js("document.querySelector('[data-uv-pointer-kind=uv-follow-active-quads]').disabled"))
   const visibleMenus=await js(`[...document.querySelectorAll('.uv-pointer-popup[data-state=open]')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]})`)
   for(const r of visibleMenus)assert.ok(r[0]>=x-1&&r[1]>=y-1&&r[2]<=x+w+1&&r[3]<=y+h+1,JSON.stringify({r,canvas:[x,y,w,h]}))
   assert.ok(visibleMenus.length>=1)
   await snapshot('uv-pointer-menu')
   console.log('native UV popup rectangles',visibleMenus)
   await key('Escape');await wait('escape old submenu',async()=>!(await find('.uv-pointer-layer')))
   assert.deepEqual(await journal(app),before)
   await popup()
   for(let i=0;i<8&&(await js("document.activeElement?.dataset.uvPointerKind"))!==command;i++)await key('ArrowDown')
   assert.equal(await js("document.activeElement?.dataset.uvPointerKind"),command)
   await key('Enter');await wait('keyboard Project from View dialog',()=>find('.uv-project-from-view-dialog'))
   await key('Escape');await wait('keyboard project cancel',async()=>!(await find('.uv-project-from-view-dialog')))
   assert.deepEqual(await journal(app),before);assert.equal(writes.length,0)
   if(!(await ui()).focus){
     await click(x+w*.45,y+h*.45);await key('a')
   }
   await popup()
   const row=await wait('Project from View row',()=>find('[data-uv-pointer-kind="'+command+'"]'))
   assert.ok(!row.disabled);await click(row.x,row.y)
   await wait('Project from View dialog',()=>find('.uv-project-from-view-dialog'));await snapshot('uv-project-from-view-dialog')
   assert.deepEqual(await journal(app),before);assert.equal(writes.length,0)
   const checks=await js(`[...document.querySelectorAll('.uv-project-from-view-options input')].map(n=>[n.checked,n.disabled])`)
   assert.deepEqual(checks[1],[false,true]);assert.equal(checks[4][0],!!cli.bounds)
   const confirmingHost=await js(`(()=>{const h=document.querySelector('.view');return {width:h.clientWidth,height:h.clientHeight}})()`)
   await clickNode(()=>find('.uv-project-from-view-dialog button.apply'))
   await wait('commit',async()=>(await journal(app)).revision===1,20000)
   await wait('edit network event',()=>writes.length===1,5000)
   assert.equal(writes[0].op,'uv_project_from_view');assert.equal(writes[0].data.ids.length,6)
   const {view,scaleToBounds,cameraBounds,orthographic}=writes[0].data
   assert.equal(view.kind,cli.view==='top'?'ORTHO':'PERSP')
   assert.equal(scaleToBounds,!!cli.bounds);assert.equal(cameraBounds,false);assert.equal(orthographic,false)
   assert.deepEqual({width:view.width,height:view.height},confirmingHost,JSON.stringify({view,confirmingHost}))
   assert.deepEqual(view.viewMatrix.slice(12),[0,0,0,1]);assert.equal(view.projectionMatrix[14],cli.view==='top'?0:-1)
   if(cli.view==='perspective')
     assert.ok(view.viewMatrix.filter((v,i)=>i%4<3&&Math.abs(v)>.05&&Math.abs(v)<.95).length>=3,'must use non-axis view basis')
   const file=join(out,'native-committed.blend')
   await writeFile(file,Buffer.from(await (await fetch(app.url+'/api/download',{headers:{connection:'close'}})).arrayBuffer()))
   const original=nativeInspect(source), applied=nativeInspect(file)
   assert.deepEqual(applied.topology,original.topology)
   assert.deepEqual(applied.topology.map(x=>x.length),[8,12,6])
   assert.equal(applied.active,original.active)
   assert.deepEqual(Object.keys(applied.maps),Object.keys(original.maps))
   const actual=applied.maps[applied.active][0]
   assert.notDeepEqual(actual,original.maps[original.active][0])
   for(const name of Object.keys(original.maps)){
     if(name!==applied.active) assert.deepEqual(applied.maps[name],original.maps[name])
     else assert.deepEqual(applied.maps[name].slice(1),original.maps[name].slice(1))
   }
   // Independent source-formula from actual browser viewport matrices and archived cube.
   const mult=(m,v)=>Array.from({length:4},(_,r)=>v.reduce((sum,x,c)=>sum+m[4*r+c]*x,0))
   const expected=original.topology[2].flatMap(face=>face.map(i=>{
     const q=mult(view.projectionMatrix,mult(view.viewMatrix,[...original.topology[0][i],1]))
     const divisor=Math.abs(q[3])>1e-5?q[3]:1
     return [.5+q[0]*view.width/(2*Math.max(view.width,view.height))/divisor,.5+q[1]*view.height/(2*Math.max(view.width,view.height))/divisor]
   }))
   if(cli.bounds)for(const j of [0,1]){
     const min=Math.min(...expected.map(v=>v[j])),max=Math.max(...expected.map(v=>v[j]))
     for(const v of expected)v[j]=(v[j]-min)/(max-min)
   }
   const error=Math.max(...actual.flatMap((a,i)=>a.map((v,j)=>Math.abs(v-expected[i][j]))))
   assert.ok(error<8e-6,'native reopened viewport UV delta '+error)
   assert.equal(sha(await readFile(source)),sourceHash)
   await snapshot('uv-project-from-view-committed')
   await key('z',{mods:2});await wait('undo',async()=>(await journal(app)).revision===2)
   assert.equal((await journal(app)).confirmedSha,before.confirmedSha)
   console.log('PASS U Project from View, complete live clip matrix and dimensions, cancel zero write, one confirm, native reread + exact Undo',JSON.stringify({writes,work,error}));result.status='pass'
  }catch(e){console.error(e);if(client)await snapshot('failure').catch(()=>{});console.log('work',work);result.status='failed';process.exitCode=1}
  finally{console.log('evidence',out);client?.close();for(const c of children)c.kill('SIGTERM')}
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createServer} from 'vite'

const chrome=process.env.CHROME_BIN
const png='iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGNYxSwwgcngzH8AC80DS3ePjggAAAAASUVORK5CYII='
const jpeg='/9j/4AAQSkZJRgABAQAAAQABAAD/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAQb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCLAKgf/9k='
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(fn,label){
 for(let i=0;i<200;i++){const v=await fn();if(v)return v;await sleep(35)}
 throw Error('Timeout: '+label)
}

test('REF-01 actual Chromium file picker and local preview, native-shaped transport fixture, properties and cancel',
 {skip:!chrome,timeout:65000},async()=>{
 const root=resolve(import.meta.dirname,'../../..'),profile=await mkdtemp(join(tmpdir(),'ref01-browser-'))
 const file=join(profile,'角色蓝图 #1.png'),bad=join(profile,'假图.png'),photo=join(profile,'方位照片.jpg')
 await writeFile(file,Buffer.from(png,'base64'));await writeFile(photo,Buffer.from(jpeg,'base64'));await writeFile(bad,'<svg xmlns="http://www.w3.org/2000/svg"/>')
 const records=[],pending=new Map()
 let r=null,revision=7
 const respond=(res,value)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
 const middleware=()=>({name:'ref01-test',configureServer(server){server.middlewares.use(async(req,res,next)=>{
  const u=new URL(req.url,'http://localhost')
  if(!['/api/reference-image','/api/reference-image-content','/api/edit'].includes(u.pathname))return next()
  try{
   assert.equal(req.headers['x-modeler-token'],'reference-fixture')
   const chunks=[];for await(const chunk of req)chunks.push(chunk)
   const bytes=Buffer.concat(chunks)
   if(u.pathname==='/api/reference-image-content'){
    assert.equal(req.method,'GET');assert.equal(u.searchParams.get('object'),r.name);assert.equal(Number(u.searchParams.get('revision')),revision)
    records.push({path:u.pathname,query:Object.fromEntries(u.searchParams)})
    respond(res,{revision,object:r.name,mime:'image/png',imageBase64:png});return
   }
   assert.equal(req.method,'POST')
   if(u.pathname==='/api/reference-image'){
    assert.equal(req.headers['content-type'],'application/octet-stream');assert.equal(bytes.toString('base64'),png)
    const q=Object.fromEntries(u.searchParams);assert.equal(Number(q.revision),revision)
    records.push({path:u.pathname,query:q})
    r={name:'角色蓝图 #1',imageName:q.filename,packed:true,kind:q.kind,format:'PNG',editable:true,useAlpha:true,
     depth:q.kind==='BACKGROUND'?'BACK':'DEFAULT',side:q.kind==='BACKGROUND'?'FRONT':'DOUBLE_SIDED',
     dimensions:[2,1],displaySize:Math.fround(Number(q.displaySize)),opacity:Math.fround(Number(q.opacity))}
   }else{
    const q=JSON.parse(bytes);records.push({path:u.pathname,data:q})
    assert.equal(q.op,'reference_image_update');assert.equal(q.revision,revision);assert.equal(q.object,r.name)
    r={...r,displaySize:Math.fround(q.data.displaySize),opacity:Math.fround(q.data.opacity)}
   }
   const entry={name:r.name,kind:'EMPTY',inspection:{type:'IMAGE',referenceImage:r}}
   respond(res,{revision:++revision,objectSelection:{active:r.name,selected:[r.name]},referenceImage:r,objects:[entry]})
  }catch(error){res.statusCode=422;respond(res,{error:String(error)})}
 })}})
 const server=await createServer({root,configFile:join(root,'vite.config.js'),cacheDir:join(profile,'vite'),
  server:{host:'127.0.0.1',port:0},plugins:[middleware()],optimizeDeps:{noDiscovery:true,include:['vue','reka-ui']}})
 let child,ws
 try{
  await server.listen()
  child=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0',
   '--window-size=1120,720','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
  const port=await until(async()=>{try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{return null}},'Chrome')
  const rows=await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())
  ws=new WebSocket(rows.find(x=>x.type==='page').webSocketDebuggerUrl);await once(ws,'open')
  let id=0
  ws.onmessage=e=>{const r=JSON.parse(e.data);pending.get(r.id)?.(r)}
  async function call(method,params={}){
   const n=++id
   const response=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout: '+method))},6500)
    pending.set(n,value=>{clearTimeout(timer);pending.delete(n);resolve(value)})
   })
   ws.send(JSON.stringify({id:n,method,params}))
   const result=await response;assert.ok(!result.error,JSON.stringify(result.error));return result.result
  }
  async function js(expression){
   const out=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
   assert.ok(!out.exceptionDetails,JSON.stringify(out.exceptionDetails));return out.result.value
  }
  const find=s=>'document.querySelector('+JSON.stringify(s)+')'
  const dialog=find('.reference-image-dialog[data-state="open"]')
  const btn=t=>`[...(${dialog}?.querySelectorAll('button')??[])].find(b=>b.textContent.trim()===${JSON.stringify(t)})`
  const phase=x=>until(()=>js(`document.querySelector('#phase')?.textContent===${JSON.stringify(x)}`),'phase '+x)
  async function click(query){
   const p=await until(()=>js(`(()=>{const e=${query};if(!e?.getClientRects().length)return null;
    e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`),query)
   for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1})
  }
  async function key(key,code,windowsVirtualKeyCode,modifiers=0){
   for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode,modifiers})
  }
  async function type(query,text){await click(query);await key('a','KeyA',65,2);await call('Input.insertText',{text})}
  async function choose(path){
   const {root}=await call('DOM.getDocument')
   const {nodeId}=await call('DOM.querySelector',{nodeId:root.nodeId,selector:'.reference-image-dialog input[type=file]'})
   assert.ok(nodeId);await call('DOM.setFileInputFiles',{nodeId,files:[path]})
  }
  await call('Page.navigate',{url:'http://127.0.0.1:'+server.httpServer.address().port+'/test/modules/ref-01/browser/index.html'})
  await call('Emulation.setDeviceMetricsOverride',{width:285,height:400,deviceScaleFactor:1,mobile:false})
  const open=find('#open'),size=find('[aria-label="参考图显示尺寸"]'),opacity=find('[aria-label="参考图不透明度"]')
  await click(open);await phase('draft')
  assert.ok(await js(`(()=>{const r=${dialog}.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight})()`))
  await choose(bad);await phase('error');assert.equal(records.length,0)
  assert.equal(await js(btn('添加并打包')+'.disabled'),true)
  await choose(photo);await phase('ready')
  await until(()=>js("document.querySelector('.reference-preview img')?.naturalWidth>0"),'EXIF JPEG decode')
  assert.match(await js(dialog+'.innerText'),/方位照片\.jpg · 3 × 2 px/)
  assert.equal(await js("getComputedStyle(document.querySelector('.reference-preview img')).imageOrientation"),'none')
  await choose(file);await phase('ready')
  await until(()=>js("document.querySelector('.reference-preview img')?.naturalWidth===2"),'local decoded image')
  assert.match(await js(dialog+'.innerText'),/角色蓝图 #1\.png · 2 × 1 px/)
  await key('Escape','Escape',27);await phase('closed');assert.equal(records.length,0)
  assert.equal(await js('document.activeElement.id'),'open')

  await click(open);await choose(file);await phase('ready')
  await click(find('[aria-label="图像类型"]'));await key('ArrowDown','ArrowDown',40);await key('Enter','Enter',13)
  assert.equal(await js(find('[aria-label="图像类型"]')+'.value'),'BACKGROUND')
  await type(size,'3.2');await type(opacity,'1.2');assert.equal(await js(btn('添加并打包')+'.disabled'),true)
  await type(opacity,'0.35');await key('Enter','Enter',13);assert.equal(records.length,0)
  await click(btn('添加并打包'));await phase('closed')
  await until(()=>js("document.querySelector('.reference-inspector-preview img')?.naturalWidth===2"),'packed inspector preview')
  assert.deepEqual(records[0],{path:'/api/reference-image',query:{revision:'7',filename:'角色蓝图 #1.png',displaySize:'3.2',opacity:'0.35',kind:'BACKGROUND'}})
  assert.equal(records[1].path,'/api/reference-image-content')
  assert.match(await js(find('.reference-image-properties')+'.innerText'),/已打包/)
  assert.equal(await js(find('#revision')+'.textContent'),'8')

  await click(find('.reference-image-properties button'));await phase('ready')
  assert.equal(await js(btn('应用属性')+'.disabled'),true)
  await type(opacity,'0');await click(btn('应用属性'));await phase('closed')
  const edit=records.find(x=>x.path==='/api/edit')
  assert.deepEqual(edit.data,{op:'reference_image_update',object:'角色蓝图 #1',revision:8,data:{displaySize:3.2,opacity:0}})
  await click(find('.reference-image-properties button'));await phase('ready')
  await js("document.querySelector('#stale').click()");await phase('closed')
  assert.deepEqual(records.filter(x=>x.path!=='/api/reference-image-content').map(x=>x.path),['/api/reference-image','/api/edit'])
 }finally{
  ws?.close()
  if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGTERM');await once(child,'exit')}
  await server.close();await rm(profile,{recursive:true,force:true})
 }
})

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdtemp,mkdir,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const app=resolve(process.argv[2]),source=resolve(process.argv[3]),out=resolve(process.argv[4])
 const chrome=process.env.CHROME_BIN,playwright=process.env.PLAYWRIGHT_MODULE
 assert.ok(chrome&&playwright)
 const {chromium}=await import(pathToFileURL(playwright))
 await mkdir(out,{recursive:true})
 const data=await mkdtemp(join(tmpdir(),'author-m48-browser-'))
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env:{...process.env,MODELER_DATA:data,BLEND_SOURCE:source,BLENDER_BIN:'blender',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit');let browser,page
 try{
  const origin=await new Promise((resolve,reject)=>{let s='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),65000)
   child.stdout.on('data',b=>{s+=b;const hit=s.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/);if(hit){clearTimeout(timer);resolve(hit[1])}})
   child.stderr.on('data',b=>{err+=b});child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})
  })
  console.log('M48_ORIGINAL_SERVER_READY',origin)
  browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const compact=process.env.M48_COMPACT==='1';page=await browser.newPage({viewport:{width:compact?1000:1440,height:compact?720:900},deviceScaleFactor:1})
  const errors=[],posts=[],results=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST')posts.push({path:new URL(r.url()).pathname,body:r.postDataJSON()})})
  await page.goto(origin);const canvas=page.locator('.view canvas'),dialog=page.locator('.tris-to-quads-dialog')
  await canvas.waitFor();await page.waitForFunction(()=>document.body.innerText.includes('R0'))
  const target='01_many_pairs',state=async()=>await(await fetch(origin+'/api/state?object='+target)).json()
  const archive=async()=>Buffer.from(await(await fetch(origin+'/api/download')).arrayBuffer())
  const stamp=async()=>({archive:await archive(),journal:await readFile(join(data,'history.json')),files:(await readdir(data)).sort()})
  const before=await stamp(),initial=await state();assert.equal(initial.trisToQuadsEnabled,true);assert.equal(initial.bridgeEdgeLoopsEnabled,true)
  assert.deepEqual(initial.mesh.count,[17,20,7]);assert.equal(initial.mesh.trisToQuadsBlock,null);assert.deepEqual(initial.objectSelection,{active:target,selected:[target]})
  let quadIsolation=false
  if(process.env.M48_QUAD_CHECK==='1'){
   const quad=page.locator('[data-quad-view=true]')
   await canvas.focus();await page.keyboard.press('Control+Alt+q');await quad.waitFor()
   await page.locator('[data-quad-pane="front"]').click()
   await page.keyboard.press('Alt+j');await page.keyboard.press('F3');await page.keyboard.press('Control+f')
   assert.equal(await dialog.count(),0);assert.equal(await page.getByRole('combobox',{name:'搜索建模命令'}).count(),0)
   assert.equal(await page.locator('[data-face-pointer-kind="TRIS_TO_QUADS"]').count(),0)
   assert.deepEqual(posts,[]);assert.deepEqual(await stamp(),before)
   await page.keyboard.press('Escape');await quad.waitFor({state:'detached'})
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.view canvas'))
   quadIsolation=true
  }
  await canvas.focus();await page.keyboard.press('Tab');await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
  await page.keyboard.press('3');await page.keyboard.press('Numpad7');await page.keyboard.press('a')
  async function open(entry){
   await canvas.focus();await page.keyboard.press('a')
   if(entry==='ALT_J')await page.keyboard.press('Alt+j')
   else if(entry==='F3'){
    await page.keyboard.press('F3');const search=page.getByRole('combobox',{name:'搜索建模命令'});await search.waitFor();await search.fill('Tris to Quads')
    const option=page.locator('#os-join-tri-pair');await option.waitFor();assert.match(await option.innerText(),/三角面转四边面/)
    await option.click()
   }else{
    const c=await canvas.boundingBox();await page.mouse.move(c.x+c.width*.5,c.y+c.height*.5)
    await page.keyboard.press('Control+f');const row=page.locator('[data-face-pointer-kind="TRIS_TO_QUADS"]');await row.waitFor();assert.equal(await row.isEnabled(),true);await row.click()
   }
   await dialog.waitFor();assert.match(await dialog.innerText(),/选中 4 面/)
   assert.equal(await dialog.locator('input[type=number]').nth(0).inputValue(),'40')
   assert.equal(await dialog.locator('input[type=number]').nth(1).inputValue(),'40')
   assert.equal(await dialog.locator('button.apply').isEnabled(),false)
  }
  const ready=async()=>{
   const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/preview-tris-to-quads'&&r.request().method()==='POST')
   await dialog.getByRole('button',{name:'计算预览',exact:true}).click()
   const r=await response;const payload=await r.json();assert.equal(r.status(),200,JSON.stringify(payload))
   await page.waitForFunction(()=>document.querySelector('.tris-to-quads-dialog .inset-stage')?.textContent.includes('Blender 原生预览就绪'))
   assert.deepEqual(payload.before,[17,20,7]);assert.deepEqual(payload.after,[17,18,5])
   assert.equal(payload.selected.length,2);assert.equal(await dialog.locator('button.apply').isEnabled(),true)
   return payload
  }
  const entries=process.env.M48_ENTRY?[process.env.M48_ENTRY]:['ALT_J','F3','CTRL_F'];assert.ok(entries.every(e=>['ALT_J','F3','CTRL_F'].includes(e)))
  for(const entry of entries){
   const cycle=await stamp();assert.deepEqual(cycle.archive,before.archive)
   await open(entry)
   const preview=await ready();assert.deepEqual(await stamp(),cycle);assert.deepEqual((await state()).objectSelection,initial.objectSelection)
   const cancel=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/cancel-tris-to-quads'&&r.request().method()==='POST')
   await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal((await(await cancel).json()).cancelled,true)
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.view canvas'))
   assert.deepEqual(await stamp(),cycle)
   await open(entry)
   if(entry==='ALT_J'){
    // Real UI transport of a nondefault native threshold and compare flag.
    await dialog.locator('input[type=number]').nth(0).fill('35')
    await dialog.locator('input[type=checkbox]').nth(0).check()
   }
   const confirmPreview=await ready();assert.deepEqual(await stamp(),cycle)
   const sent=posts.filter(p=>p.path==='/api/preview-tris-to-quads').at(-1).body
   assert.deepEqual(sent.triangles.ids,[0,1,2,3]);assert.equal(sent.triangles.mode,'f')
   assert.ok(Math.abs(sent.triangles.faceThreshold-(entry==='ALT_J'?35:40)*Math.PI/180)<1e-12)
   assert.equal(sent.triangles.uvs,entry==='ALT_J');assert.equal(sent.triangles.materials,false)
   await page.screenshot({path:join(out,entry+'-ready.png')})
   const commit=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/tris-to-quads'&&r.request().method()==='POST')
   await dialog.locator('button.apply').click()
   const r=await commit;const reply=await r.json();assert.equal(r.status(),200,JSON.stringify(reply));assert.deepEqual(reply.objectSelection,initial.objectSelection)
   assert.equal(reply.trisToQuads.signature,confirmPreview.signature);assert.deepEqual(reply.mesh.count,[17,18,5])
   await dialog.waitFor({state:'detached'})
   await page.waitForFunction(rev=>document.body.innerText.includes('R'+rev),reply.revision)
   await page.waitForFunction(()=>document.activeElement===document.querySelector('.view canvas'))
   const current=await state();assert.equal(current.revision,reply.revision);assert.deepEqual(current.mesh.count,[17,18,5]);assert.deepEqual(current.objectSelection,initial.objectSelection)
   const file=await archive();assert.notDeepEqual(file,cycle.archive);await writeFile(join(out,entry+'.blend'),file)
   await page.keyboard.press('Control+z');await page.waitForFunction(rev=>document.body.innerText.includes('R'+rev),reply.revision+1)
   assert.deepEqual(await archive(),cycle.archive)
   results.push({entry,previewBefore:preview.before,previewAfter:preview.after,selected:reply.selected,signature:reply.trisToQuads.signature,params:sent.triangles,cancelZeroWrite:true,undoByteExact:true,revision:reply.revision})
   console.log('M48_ORIGINAL_BROWSER_ENTRY_PASS',entry,JSON.stringify(results.at(-1)))
  }
  assert.equal(posts.filter(p=>p.path==='/api/tris-to-quads').length,entries.length)
  assert.equal(posts.filter(p=>p.path==='/api/preview-tris-to-quads').length,entries.length*2)
  assert.equal(posts.filter(p=>p.path==='/api/cancel-tris-to-quads').length,entries.length)
  assert.equal(posts.filter(p=>p.path==='/api/edit'&&p.body.op==='undo').length,entries.length)
  assert.ok(!posts.some(p=>p.body.op==='join_tri_pair'||p.path==='/api/preview-join-tri-pair'))
  assert.deepEqual(errors,[])
  await writeFile(join(out,'result.json'),JSON.stringify({browser:browser.version(),results,quadIsolation,posts,errors},null,2))
  console.log('M48_ORIGINAL_BROWSER_PASS',JSON.stringify({entries:entries.length,confirmed:entries.length,cancelZeroWrite:entries.length,undoExact:entries.length,noLegacyDispatch:true,quadIsolation,jsErrors:0}))
 }catch(e){if(page){await page.screenshot({path:join(out,'failure.png')}).catch(()=>{});console.error('BODY',(await page.locator('body').innerText()).slice(-1600))}throw e}
 finally{await browser?.close();child.kill();const t=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited}finally{clearTimeout(t)}}
}

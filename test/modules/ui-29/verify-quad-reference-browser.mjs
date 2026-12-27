import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdtemp,mkdir,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const app=resolve(process.argv[2]??'.'),source=resolve(process.argv[3]),out=resolve(process.argv[4])
 const chrome=process.env.CHROME_BIN,playwright=process.env.PLAYWRIGHT_MODULE
 assert.ok(chrome&&playwright)
 const {chromium}=await import(pathToFileURL(playwright))
 await mkdir(out,{recursive:true})
 const data=await mkdtemp(join(tmpdir(),'quad-reference-browser-'))
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env:{...process.env,MODELER_DATA:data,BLEND_SOURCE:source,BLENDER_BIN:'blender',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit');let browser,page
 try{
  const origin=await new Promise((resolve,reject)=>{let s='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),65000)
   child.stdout.on('data',b=>{s+=b;const hit=s.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/);if(hit){clearTimeout(timer);resolve(hit[1])}})
   child.stderr.on('data',b=>{err+=b});child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})
  })
  console.log('REFERENCE_QUAD_SERVER_READY',origin)
  browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const compact=process.env.UI29_COMPACT==='1';page=await browser.newPage({viewport:{width:compact?1000:1440,height:compact?720:900},deviceScaleFactor:1})
  const errors=[],posts=[],editPosts=[],captures={};page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST'){const path=new URL(r.url()).pathname;posts.push(path);if(path==='/api/edit')editPosts.push(r.postDataJSON())}})
  await page.goto(origin)
  const canvas=page.locator('.view canvas'),quad=page.locator('[data-quad-view=true]'),pane=k=>page.locator('[data-quad-pane='+k+']')
  const cube=page.getByRole('button',{name:'对象 QuadAsymmetric',exact:true})
  const ref=n=>page.getByRole('button',{name:'对象 Guide '+n,exact:true})
  const uv=page.locator('.uv-viewer'),uvTab=page.getByRole('button',{name:'UV 编辑',exact:true}),layoutTab=page.getByRole('button',{name:'布局',exact:true})
  await canvas.waitFor();await page.waitForFunction(()=>document.body.innerText.includes('R0'))
  const state=async()=>await(await fetch(origin+'/api/state')).json()
  const initial=async()=>({download:Buffer.from(await(await fetch(origin+'/api/download')).arrayBuffer()),journal:await readFile(join(data,'history.json')),files:(await readdir(data)).sort()})
  const first=await state();assert.equal(first.revision,0);assert.equal(first.referenceManagementEnabled,true)
  const nativeReferences=Object.fromEntries(first.objects.filter(o=>o.name.startsWith('Guide ')).map(o=>[o.name.slice(6),o.inspection.referenceViewport]))
  assert.deepEqual(Object.keys(nativeReferences).sort(),['Back','Front','Right'])
  for(const [name,r] of Object.entries(nativeReferences)){
   assert.equal(r.packed,true);assert.equal(r.side,'FRONT');assert.equal(r.showOrthographic,true)
   assert.equal(r.showPerspective,name==='Front');assert.equal(r.onlyAxisAligned,name!=='Front')
  }
  const before=await initial()
  async function active(row){await page.waitForFunction(name=>document.querySelector('.treerow[data-active="true"]')?.getAttribute('aria-label')===name,await row.getAttribute('aria-label'))}
  await active(cube)
  async function settle(){await page.locator('.busy-overlay').waitFor({state:'hidden'});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
  async function rects(){
   const c=await canvas.boundingBox();assert.ok(c)
   if(await quad.count())return await page.locator('[data-quad-pane]').evaluateAll(es=>Object.fromEntries(es.map(e=>{const r=e.getBoundingClientRect();return [e.dataset.quadPane,{x:r.x,y:r.y,w:r.width,h:r.height}]})))
   return {single:{x:c.x,y:c.y,w:c.width,h:c.height}}
  }
  async function shot(name){
   await settle();const r=await rects(),file=join(out,name+'.png')
   await page.screenshot({path:file})
   const p=spawnSync('python',[join(app,'test/modules/ui-29/classify-quad-references.py'),file,JSON.stringify(r)],{encoding:'utf8'})
   assert.equal(p.status,0,p.stderr);const result=JSON.parse(p.stdout)
   captures[name]=result;return result
  }
  const keys=['front','side','back']
  function expect(p,color,{upright=true}={}){
   for(const k of keys){
    const l=p[k+'L'],r=p[k+'R'];assert.ok(l&&r)
    if(k===color){
     assert.ok(l.n>=20&&r.n>=20,JSON.stringify({wanted:color,p}))
     if(upright){assert.ok(l.x<r.x&&l.y<r.y,JSON.stringify({wanted:color,p}))}
    }else assert.ok(l.n<8&&r.n<8,JSON.stringify({unexpected:k,p}))
   }
  }
  async function awaitColors(name,color){
   for(let i=0;i<15;i++){
    const r=(await shot(name)).single
    try{expect(r,color,{upright:color!=='front'||name!=='initial-persp'});return r}catch(e){if(i===14)throw e;await page.waitForTimeout(250)}
   }
  }
  async function readyQuad(){await quad.waitFor();await page.waitForFunction(()=>document.querySelectorAll('[data-quad-pane]').length===4&&[...document.querySelectorAll('[data-quad-pane]')].every(e=>e.dataset.span))}
  const initialPersp=await awaitColors('initial-persp','front')
  console.log('INITIAL_PERSPECTIVE_FLAG_PASS',JSON.stringify(initialPersp))
  await canvas.focus();await page.keyboard.press('Control+Alt+q');await readyQuad()
  const multi=await shot('quad-guides')
  expect(multi.top,null);expect(multi.front,'front');expect(multi.side,'side');expect(multi.user,'front',{upright:false})
  console.log('QUAD_PANES_PIXEL_PASS',JSON.stringify(multi))
  // The visible reference is under these actual rendered pixels. A quad click
  // only chooses a navigation region, not an image empty or editable object.
  await page.mouse.click(multi.front.frontL.x,multi.front.frontL.y);await active(cube)
  await page.mouse.click(multi.side.sideR.x,multi.side.sideR.y);await active(cube)
  await page.keyboard.press('g');await page.keyboard.press('Delete');await page.keyboard.press('Control+z')
  assert.deepEqual(posts,[])
  await page.keyboard.press('Escape');await quad.waitFor({state:'detached'})
  await page.waitForFunction(()=>document.activeElement===document.querySelector('.view canvas'))
  const restore=await awaitColors('restored-persp','front')
  for(const key of ['frontL','frontR']){
   assert.ok(Math.abs(initialPersp[key].x-restore[key].x)<=1&&Math.abs(initialPersp[key].y-restore[key].y)<=1)
   assert.equal(initialPersp[key].n,restore[key].n)
  }
  console.log('QUAD_RESTORE_PASS')
  // Real orthographic pick after leaving quad; this proves reference picking
  // was isolated, rather than accidentally disabled permanently.
  async function singleKey(key,name,color,reference){
   await canvas.focus();await page.keyboard.press(key)
   const colors=await awaitColors(name,color)
   await page.mouse.click(colors[color+'L'].x,colors[color+'L'].y);await active(ref(reference))
   await cube.click();await active(cube);return colors
  }
  await singleKey('Numpad1','single-front','front','Front')
  await singleKey('Numpad3','single-right','side','Right')
  await singleKey('Control+Numpad1','single-back','back','Back')
  console.log('FRONT_SIDE_BACK_NATIVE_PICK_PASS')
  await canvas.focus();await page.keyboard.press('Numpad1')
  const frontBeforeUv=await awaitColors('layout-front-pre-uv','front')
  await uvTab.click();await uv.waitFor()
  await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
  const uvRect=await uv.boundingBox(),viewportRect=await page.locator('.viewport-panel').boundingBox()
  assert.ok(uvRect.x<viewportRect.x&&uvRect.x+uvRect.width<=viewportRect.x+1&&Math.abs(uvRect.y-viewportRect.y)<=1&&Math.abs(uvRect.height-viewportRect.height)<=1)
  await canvas.focus();await page.keyboard.press('Numpad1')
  const uFront=await awaitColors('uv-front','front')
  await page.mouse.click(uFront.frontL.x,uFront.frontL.y);await active(cube)
  assert.equal(await page.getByLabel('编辑器模式').inputValue(),'edit')
  await canvas.focus();await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0)
  await page.keyboard.press('3');await page.keyboard.press('a');const surface=page.locator('.uv-edit-surface');await surface.waitFor()
  await surface.focus();await page.keyboard.press('1');assert.equal(await page.getByRole('button',{name:'面选择',exact:true}).getAttribute('aria-pressed'),'true')
  await layoutTab.click();await uv.waitFor({state:'detached'})
  await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='object')
  const frontAfterUv=await awaitColors('layout-front-post-uv','front')
  for(const key of ['frontL','frontR']){
   assert.equal(frontBeforeUv[key].n,frontAfterUv[key].n)
   assert.ok(Math.abs(frontBeforeUv[key].x-frontAfterUv[key].x)<=1&&Math.abs(frontBeforeUv[key].y-frontAfterUv[key].y)<=1)
  }
  await page.mouse.click(frontAfterUv.frontL.x,frontAfterUv.frontL.y);await active(ref('Front'))
  assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);assert.deepEqual(await initial(),before);assert.equal((await state()).revision,0)
  await writeFile(join(out,'confirmed.blend'),before.download)
  await writeFile(join(out,'reference-quad-result.json'),JSON.stringify({browser:browser.version(),nativeReferences,captures,pickingIsolated:true,uvWorkspaceRestored:true,archiveByteExact:true,revision:0,posts,errors},null,2))
  console.log('QUAD_REFERENCE_UI30_BROWSER_PASS',JSON.stringify({fourPanes:true,frontSideBackOrientation:true,perspectiveFlags:true,pickingIsolated:true,restoredPicking:true,uvWorkspace:true,archiveByteExact:true,revision:0,posts:0,jsErrors:0}))
  // Optional final-core regression: after quad/UV navigation has restored the
  // ordinary editor and its reference picker, exercise the real narrow U
  // Bounds route with the readiness observer. First phase above is zero-write.
  if(process.env.UI29_CHECK_BOUNDS==='1'){
   await cube.click();await active(cube)
   await page.setViewportSize({width:720,height:680});await settle()
   await canvas.focus();await page.keyboard.press('Tab')
   await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
   await page.keyboard.press('3');await page.keyboard.press('Numpad7');await page.keyboard.press('a');await settle()
   const row=page.locator('[data-uv-pointer-kind="uv-project-view-bounds"]'),dialog=page.locator('.uv-project-from-view-dialog')
   async function openBounds(){
    const c=await canvas.boundingBox();assert.ok(c);await page.mouse.move(c.x+c.width*.47,c.y+c.height*.45);await canvas.focus()
    for(let i=0;i<4;i++){
     await page.keyboard.press('u');await row.waitFor()
     if(await row.isEnabled())break
     await page.keyboard.press('Escape');await row.waitFor({state:'detached'});await settle()
    }
    assert.equal(await row.isEnabled(),true)
    const menu=await page.locator('.uv-pointer-popup[aria-label="UV 映射"]').boundingBox();assert.ok(menu)
    assert.ok(menu.x>=c.x-1&&menu.y>=c.y-1&&menu.x+menu.width<=c.x+c.width+1&&menu.y+menu.height<=c.y+c.height+1,JSON.stringify({menu,c}))
    await row.click();await dialog.waitFor()
    assert.equal(await dialog.locator('.uv-project-from-view-options input').nth(4).isChecked(),true)
    assert.equal(await dialog.locator('button.apply').isEnabled(),true)
    return {width:Math.round(c.width),height:Math.round(c.height)}
   }
   await openBounds();await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'})
   assert.deepEqual(await initial(),before);assert.deepEqual(posts,[])
   const dims=await openBounds();await dialog.locator('button.apply').click()
   await page.waitForFunction(()=>document.body.innerText.includes('R1'))
   assert.equal(editPosts.length,1);const req=editPosts[0]
   assert.equal(req.op,'uv_project_from_view');assert.equal(req.data.scaleToBounds,true)
   assert.equal(req.data.view.kind,'ORTHO');assert.equal(req.data.ids.length,6)
   assert.deepEqual({width:req.data.view.width,height:req.data.view.height},dims)
   const updated=await initial();assert.notDeepEqual(updated.download,before.download)
   await writeFile(join(out,'uv-bounds.blend'),updated.download)
   await canvas.focus();await page.keyboard.press('Control+z')
   await page.waitForFunction(()=>document.body.innerText.includes('R2'))
   assert.deepEqual((await initial()).download,before.download);assert.deepEqual(posts,['/api/edit','/api/edit']);assert.deepEqual(errors,[])
   await writeFile(join(out,'uv-bounds-result.json'),JSON.stringify({request:req,dimensions:dims,cancelZeroWrite:true,undoByteExact:true,posts,errors},null,2))
   console.log('AFTER_QUAD_U_BOUNDS_PASS',JSON.stringify({command:req.op,scaleToBounds:true,mode:req.data.view.kind,dims,cancelZeroWrite:true,undoByteExact:true,posts:2,jsErrors:0}))
  }

 }catch(e){if(page){await page.screenshot({path:join(out,'failure.png')}).catch(()=>{});console.error('BODY', (await page.locator('body').innerText()).slice(-1600))}throw e}
 finally{await browser?.close();child.kill();const t=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited}finally{clearTimeout(t)}}
}

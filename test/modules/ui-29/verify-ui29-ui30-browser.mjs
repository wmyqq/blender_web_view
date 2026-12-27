import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdtemp,mkdir,writeFile,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
if(!process.env.NODE_TEST_CONTEXT)await run()
async function run(){
 const app=resolve(process.argv[2]??'.'),source=resolve(process.argv[3]),out=resolve(process.argv[4])
 const chrome=process.env.CHROME_BIN,playwright=process.env.PLAYWRIGHT_MODULE
 assert.ok(chrome&&playwright,'Set CHROME_BIN and PLAYWRIGHT_MODULE to local Chrome and playwright-core')
 const {chromium}=await import(pathToFileURL(playwright))
 await mkdir(out,{recursive:true})
 const data=await mkdtemp(join(tmpdir(),'ui29-browser-')),child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env:{...process.env,MODELER_DATA:data,BLEND_SOURCE:source,BLENDER_BIN:'blender',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const exited=once(child,'exit');let browser,page
 try{
  const origin=await new Promise((resolve,reject)=>{let s='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),45000)
   child.stdout.on('data',b=>{s+=b;const hit=s.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/);if(hit){clearTimeout(timer);resolve(hit[1])}})
   child.stderr.on('data',b=>{err+=b});child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})
  })
  browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  const compact=process.env.UI29_COMPACT==='1';page=await browser.newPage({viewport:{width:compact?1000:1440,height:compact?720:900},deviceScaleFactor:1})
  const errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.method()==='POST')writes.push(new URL(r.url()).pathname)})
  console.log('UI29 server ready',origin);await page.goto(origin);const canvas=page.locator('.view canvas');await canvas.waitFor();await page.waitForFunction(()=>document.body.innerText.includes('R0'))
  const initial=async()=>({download:Buffer.from(await (await fetch(origin+'/api/download')).arrayBuffer()),journal:await readFile(join(data,'history.json')),files:(await readdir(data)).sort()})
  console.log('UI29 loaded R0');const before=await initial()
  const quad=page.locator('[data-quad-view=true]'),pane=k=>page.locator('[data-quad-pane='+k+']')
  const panes=()=>page.locator('[data-quad-pane]').evaluateAll(es=>Object.fromEntries(es.map(e=>[e.dataset.quadPane,{target:JSON.parse(e.dataset.target),back:JSON.parse(e.dataset.back),span:Number(e.dataset.span),projection:e.dataset.projection,rect:{x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight}}])))
  async function ready(){await quad.waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('[data-quad-pane]')].length===4&&[...document.querySelectorAll('[data-quad-pane]')].every(e=>e.dataset.span))}
  async function close(){await quad.waitFor({state:'detached'});await page.waitForFunction(()=>document.activeElement===document.querySelector('.view canvas'))}
  const clickMenu=async()=>{const wide=page.locator('.object-viewport-menubar .object-viewport-trigger').filter({hasText:'视图'});if(await wide.isVisible())await wide.click();else{await page.getByRole('menuitem',{name:'视口菜单',exact:true}).click();await page.getByRole('menuitem',{name:/^视图/}).hover()}const item=page.getByRole('menuitem',{name:/四视图/});await item.waitFor();assert.equal(await item.isEnabled(),true);await item.click();await ready()}
  await clickMenu();console.log('UI29 menu opened quad')
  const first=await panes()
  assert.deepEqual(Object.keys(first),['top','user','front','side'])
  assert.equal(first.top.projection,'ORTHO');assert.equal(first.front.projection,'ORTHO');assert.equal(first.side.projection,'ORTHO');assert.equal(first.user.projection,'PERSP')
  const approx=(a,b,eps=1e-5)=>a.every((x,i)=>Math.abs(x-b[i])<eps)
  assert.ok(approx(first.top.back,[0,1,0]));assert.ok(approx(first.front.back,[0,0,1]));assert.ok(approx(first.side.back,[1,0,0]))
  assert.equal(first.top.rect.x,first.front.rect.x);assert.equal(first.top.rect.y,first.user.rect.y);assert.ok(first.top.rect.x<first.user.rect.x);assert.ok(first.top.rect.y<first.front.rect.y)
  await canvas.screenshot({path:join(out,'initial-canvas.png')});await quad.screenshot({path:join(out,'initial-quad.png')})
  async function drag(key,dx,dy,shift=false){const r=await pane(key).boundingBox();const x=r.x+r.width*.55,y=r.y+r.height*.55
   await page.mouse.move(x,y);if(shift)await page.keyboard.down('Shift');await page.mouse.down({button:'middle'});await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up({button:'middle'});if(shift)await page.keyboard.up('Shift');await page.waitForTimeout(100)}
  async function wheel(key,dy){const r=await pane(key).boundingBox();await page.mouse.move(r.x+r.width*.53,r.y+r.height*.53);await page.mouse.wheel(0,dy);await page.waitForTimeout(200)}
  await drag('top',45,20);const locked=await panes();assert.deepEqual(locked.top.target,first.top.target);assert.deepEqual(locked.top.back,first.top.back);await drag('top',45,20,true);const pan=await panes();assert.notDeepEqual(pan.top.target,first.top.target);assert.deepEqual(pan.front.target,first.front.target);assert.deepEqual(pan.side.target,first.side.target);assert.deepEqual(pan.user.target,first.user.target)
  await wheel('front',-120);const zoom=await panes();assert.ok(zoom.front.span<pan.front.span);assert.equal(zoom.top.span,pan.top.span);assert.equal(zoom.user.span,pan.user.span)
  await page.locator('.quad-sync').click();await drag('top',25,18,true);const linked=await panes()
  assert.ok(Math.abs(linked.top.target[0]-linked.front.target[0])<1e-6);assert.ok(Math.abs(linked.top.target[2]-linked.side.target[2])<1e-6);assert.deepEqual(linked.user.target,first.user.target)
  await wheel('side',120);const linkedZoom=await panes();assert.equal(linkedZoom.side.span,linkedZoom.top.span);assert.equal(linkedZoom.side.span,linkedZoom.front.span);assert.equal(linkedZoom.user.span,first.user.span)
  // No model routes or history can fire through the overlay or surrounding UI.
  await pane('front').click();await page.keyboard.press('g');await page.keyboard.press('Delete');await page.keyboard.press('Control+z');assert.equal(writes.length,0)
  await page.locator('.quad-exit').click();await close()
  assert.deepEqual(await initial(),before)
  // Ctrl+Alt+Q canonical shortcut; leaving a locked side view preserves the user view.
  await page.keyboard.press('Control+Alt+q');await ready();const second=await panes()
  assert.ok(approx(second.user.back,first.user.back));assert.ok(approx(second.user.target,first.user.target));assert.ok(Math.abs(second.user.span-first.user.span)<1e-6)
  await drag('user',48,-20);await drag('user',20,16,true);await wheel('user',-120);const finalUser=(await panes()).user
  assert.notDeepEqual(finalUser.back,second.user.back);assert.notDeepEqual(finalUser.target,second.user.target);assert.ok(finalUser.span<second.user.span)
  await page.keyboard.press('Control+Alt+q');await close()
  await page.keyboard.press('Control+Alt+q');await ready();const recovered=await panes()
  assert.ok(approx(recovered.user.back,finalUser.back));assert.ok(approx(recovered.user.target,finalUser.target));assert.ok(Math.abs(recovered.user.span-finalUser.span)<1e-5)
  await quad.screenshot({path:join(out,'after-user-navigation.png')});await page.keyboard.press('Escape');await close()
  assert.deepEqual(await initial(),before);assert.deepEqual(writes,[]);assert.deepEqual(errors,[])
  // UI30 dedicated workspace and ordinary UV viewer must not coexist with UI29.
  const uvTab=page.getByRole('button',{name:'UV 编辑',exact:true})
  const layoutTab=page.getByRole('button',{name:'布局',exact:true})
  const uv=page.locator('.uv-viewer'),sep=page.getByRole('separator',{name:'调整 UV 与 3D 区域宽度'})
  const domRect=async l=>{const r=await l.boundingBox();assert.ok(r);return r}
  const search=page.getByRole('combobox',{name:'搜索建模命令'})
  const opSearch=async query=>{await canvas.focus();await page.keyboard.press('F3');await search.waitFor();await search.fill(query)}
  const opLaunch=async (query,id)=>{await opSearch(query);await page.locator(id).waitFor();await page.locator(id).click();await search.waitFor({state:'hidden'})}
  // Actual search entry can enter quad and does not leave the dialog or UV mounted.
  await opLaunch('Quad View','#os-quad-view');await ready()
  await pane('top').click();await page.keyboard.press('F3');assert.equal(await search.count(),0)
  // Workspace clicks outside the modal are blocked rather than tearing its renderer.
  const tabBox=await domRect(uvTab);await page.mouse.click(tabBox.x+tabBox.width/2,tabBox.y+tabBox.height/2)
  assert.equal(await layoutTab.getAttribute('aria-pressed'),'true');assert.equal(await uv.count(),0);await ready()
  await page.keyboard.press('Escape');await close()
  const originalDock=await domRect(page.locator('[data-dock-area=viewport]'))
  await uvTab.click();await uv.waitFor();await sep.waitFor()
  await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
  const uvBox=await domRect(uv),vpBox=await domRect(page.locator('.viewport-panel'))
  assert.ok(uvBox.x<vpBox.x&&uvBox.x+uvBox.width<=vpBox.x+1&&Math.abs(uvBox.y-vpBox.y)<=1&&Math.abs(uvBox.height-vpBox.height)<=1)
  await canvas.focus();await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0)
  // Stronger mutual exclusion: even changing UV workspace to object mode cannot enable quad.
  await page.keyboard.press('Tab');await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='object')
  await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0)
  await opSearch('Quad View');assert.equal(await page.locator('#os-quad-view').count(),0);await page.keyboard.press('Escape');await search.waitFor({state:'hidden'})
  await canvas.focus();await page.keyboard.press('Tab')
  await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
  await page.keyboard.press('3');await page.keyboard.press('a')
  const uvSurface=page.locator('.uv-edit-surface');await uvSurface.waitFor()
  await uvSurface.focus();await page.keyboard.press('Control+Alt+q');await page.keyboard.press('1')
  assert.equal(await quad.count(),0);assert.equal(await page.getByRole('button',{name:'面选择',exact:true}).getAttribute('aria-pressed'),'true')
  await canvas.focus();await page.keyboard.press('1')
  assert.equal(await page.getByRole('button',{name:'点选择',exact:true}).getAttribute('aria-pressed'),'true')
  await layoutTab.click();await uv.waitFor({state:'detached'});await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='object')
  await page.waitForFunction(()=>!!document.querySelector('[data-dock-area=timeline]'))
  assert.deepEqual(await domRect(page.locator('[data-dock-area=viewport]')),originalDock)
  // Closing UI30 yields single-view controls and retains ordinary UV viewer compatibility.
  await opLaunch('UV Viewer','#os-uv-view');await uv.waitFor()
  await canvas.focus();await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0)
  await opSearch('Quad View');assert.equal(await page.locator('#os-quad-view').count(),0);await page.keyboard.press('Escape');await search.waitFor({state:'hidden'})
  await uv.getByRole('button',{name:'关闭 UV 查看器',exact:true}).click();await uv.waitFor({state:'detached'})
  await canvas.focus();await page.keyboard.press('Control+Alt+q');await ready();await page.keyboard.press('Escape');await close()
  assert.deepEqual(await initial(),before);assert.deepEqual(writes,[]);assert.deepEqual(errors,[])
  console.log('UI29_UI30_MUTUAL_EXCLUSION_PASS',JSON.stringify({quadSearch:true,workspaceClickTrapped:true,dedicatedUvRefusesBothDomains:true,uvFocusIsolation:true,layoutGeometryRestored:true,ordinaryUvRefusal:true,zeroPost:true}))
  // Returning to single mode must restore real native modeling, not merely
  // display a stale canvas. Verify ordinary G X 1 -> native .blend -> undo.
  await page.keyboard.press('g');await page.keyboard.press('x');await page.keyboard.press('1');await page.keyboard.press('Enter')
  await page.waitForFunction(()=>document.body.innerText.includes('R1'))
  const moved=await initial();assert.notDeepEqual(moved.download,before.download);await writeFile(join(out,'native-moved.blend'),moved.download)
  await page.keyboard.press('Control+z');await page.waitForFunction(()=>document.body.innerText.includes('R2'))
  assert.deepEqual((await initial()).download,before.download);assert.deepEqual(writes,['/api/edit','/api/edit']);assert.deepEqual(errors,[])
  // Unsupported editor/projection scopes fail closed instead of pretending
  // the first navigation-only version supports four-view topology editing.
  await page.keyboard.press('Tab');await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='edit')
  await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0)
  await page.keyboard.press('Tab');await page.waitForFunction(()=>document.querySelector('select[aria-label="编辑器模式"]')?.value==='object')
  await page.keyboard.press('Numpad1');await page.keyboard.press('Control+Alt+q');assert.equal(await quad.count(),0);assert.deepEqual(writes,['/api/edit','/api/edit'])
  const evidence={initial:first,lockedOrthoMiddleMouse:locked,independentPan:pan,independentZoom:zoom,linked,linkedZoom,finalUser,recovered,quadWrites:0,quadRevision:0,archiveByteExact:true,originalSingleEditAndUndo:true,unsupportedScopeRefused:true,uvWorkspaceIsolation:true,ordinaryUvRefusal:true,jsErrors:0}
  await writeFile(join(out,'browser-result.json'),JSON.stringify(evidence,null,2))
  console.log('UI29_BROWSER_PASS',JSON.stringify({fourPanes:true,stockLockedOrtho:true,panSync:'native shared axes',zoomSync:true,independentUser:true,userPoseRestored:true,menuAndKey:true,nativeArchiveUnchanged:true,quadWrites:0,originalSingleEditAndUndo:true,unsupportedScopeRefused:true,uvWorkspaceIsolation:true,ordinaryUvRefusal:true,jsErrors:0}))
 }catch(e){if(page){try{await page.screenshot({path:join(out,'failure.png')});console.log('failure-body', (await page.locator('body').innerText()).slice(-1500))}catch{}}throw e}finally{await browser?.close();child.kill();const t=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited}finally{clearTimeout(t)}}
}

// Opt-in existing-main product replay with a disposable Blender worker + Chrome CDP.
// Product actions are real keyboard/mouse events (and the file chooser). No app
// state is injected and no server API is called by this runner.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {copyFile,mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const {values}=parseArgs({options:{
  chrome:{type:'string',default:process.env.CHROME_BIN??'chromium'},
  blender:{type:'string',default:process.env.BLENDER_BIN??'blender'},
  artifacts:{type:'string'},
  'app-root':{type:'string'},
  software:{type:'boolean',default:false},
  integrated:{type:'boolean',default:false},
  calibrate:{type:'boolean',default:false}
}});
const repo=values['app-root']?resolve(values['app-root']):fileURLToPath(new URL('../../../',import.meta.url));
const tested=spawnSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).stdout.trim();
const historical='b9a24fdd563ace9f31f7adabb7a1fde89103e416';
const integratedMain='7ce1c75cb70145e86c1eeefecb91c1e0319a49f4';
const ui03Commit='b46e2846fd048793a6fa5bdb9a6afe84bd826ed1';
const base=values.integrated?integratedMain:historical;
assert.equal(tested,base,'This browser evidence is base-specific; run against a checkout of the recorded main commit');
if(values.integrated){
  const git=(...args)=>spawnSync('git',args,{cwd:repo,encoding:'utf8'});
  assert.equal(git('merge-base','--is-ancestor',ui03Commit,base).status,0,'UI-03 is not in this main ancestry');
  const app=git('show',base+':src/App.vue').stdout;
  assert.ok(app.includes("from './modules/ui-03/keyboard-context.mjs'")&&
    app.includes("from './modules/ui-03/shortcut-router.mjs'")&&
    app.includes('getKeyboardContext(e)')&&
    app.includes("routeShortcut(e,{...keyContext,modal:'loop'},loopOwnedKeys)"),
  'UI-03 production keyboard context and modal loop call site not found');
}
const relativeFixture='qa/core-01/closed-by-mirror-start.blend';
const source=join(repo,relativeFixture);
const width=1440,height=900;
const work=await mkdtemp(join(tmpdir(),'qa03-product-'));
const artifacts=values.artifacts?resolve(values.artifacts):join(work,'evidence');
await mkdir(artifacts,{recursive:!values.artifacts});
const downloads=join(artifacts,'downloads');
await mkdir(downloads);
const timeout=12000;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sha=value=>createHash('sha256').update(value).digest('hex');
const initialSourceSha=sha(await readFile(source));
const safeText=text=>String(text).replaceAll(work,'[temporary]').replaceAll(repo,'[checkout]').replaceAll(artifacts,'[artifacts]');
const evidence={
  schemaVersion:1,planId:'qa-03-modeling-v1',scope:values.integrated?'full':'exploratory',
  metadata:{captureKind:'browser',testedCommit:tested,mainCommit:base,ui03Integrated:values.integrated,
    ...(values.integrated?{ui03Commit,ui03Wiring:'App.vue native-input guard uses getKeyboardContext; an active loop routes repeated Ctrl+R through routeShortcut'}:{}),
    browser:'unverified',fixture:relativeFixture,viewport:[width,height],devicePixelRatio:1,
    inputTransport:'CDP Input keyboard and mouse; browser file chooser selected a throwaway native download'},
  steps:[]
};
const children=[];
const allStepIds=['focus','edit-mode','select-vertex','loop-preview-cancel','cancel-loop',
  'loop-preview-commit','commit-loop','add-mirror','undo-mirror','download','reopen'];
let cdp,lastScenario,lastStep;

function start(bin,args,env=process.env){
  const child=spawn(bin,args,{cwd:repo,env,stdio:['ignore','pipe','pipe']});
  children.push(child);
  let lines='';
  child.stdout.on('data',b=>{lines=(lines+b).slice(-24000);});
  child.stderr.on('data',b=>{lines=(lines+b).slice(-24000);});
  child.on('error',error=>{lines+='\n'+error.message;});
  return {child,log:()=>lines};
}
async function waitFor(label,fn,ms=timeout){
  const end=Date.now()+ms;
  while(Date.now()<end){
    const outcome=await fn();
    if(outcome) return outcome;
    await pause(60);
  }
  throw new Error(`Timed out waiting for ${label}`);
}
async function backend(label){
  const directory=join(work,label);
  await mkdir(directory);
  const stagedSource=join(directory,'source.blend');
  await copyFile(source,stagedSource);
  const server=start(process.execPath,['server/index.mjs'],{
    ...process.env,BLENDER_BIN:values.blender,BLEND_SOURCE:stagedSource,MODELER_DATA:directory,PORT:'0',
    XDG_CACHE_HOME:join(work,'blender-cache')
  });
  const url=await waitFor('disposable Blender server',()=>{
    const matched=server.log().match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
    if(matched) return matched;
    if(server.child.exitCode!==null) throw new Error('Server exited: '+safeText(server.log()));
    return false;
  },22000);
  return {label,directory,stagedSource,url};
}

async function chrome(){
  const profile=join(work,'chrome');
  const args=['--headless=new','--remote-debugging-port=0','--no-first-run','--disable-background-networking',
    '--disable-dev-shm-usage',`--user-data-dir=${profile}`,`--window-size=${width},${height}`];
  if(values.software) args.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader');
  const browser=start(values.chrome,[...args,'about:blank']);
  const port=await waitFor('dedicated Chrome debugging port',async()=>{
    try{return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])||false;}
    catch{if(browser.child.exitCode!==null) throw new Error('Chrome exited: '+safeText(browser.log()));return false;}
  });
  const endpoint='http://127.0.0.1:'+port;
  const [version,targets]=await Promise.all(['/json/version','/json/list'].map(p=>fetch(endpoint+p).then(r=>r.json())));
  const address=targets.find(t=>t.type==='page')?.webSocketDebuggerUrl;
  assert.ok(address,'No dedicated Chrome page was found');
  const ws=new WebSocket(address),notifications=new Map(),pending=new Map();
  let serial=0;
  await once(ws,'open');
  ws.addEventListener('message',event=>{
    const frame=JSON.parse(event.data);
    if(frame.id){
      const waiter=pending.get(frame.id);
      if(!waiter)return;
      pending.delete(frame.id);
      clearTimeout(waiter.timer);
      frame.error?waiter.reject(Error(frame.error.message)):waiter.resolve(frame.result);
    }else for(const fn of notifications.get(frame.method)??[])fn(frame.params??{});
  });
  function call(method,params={}){
    return new Promise((resolve,reject)=>{
      const id=++serial;
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout: '+method));},timeout);
      pending.set(id,{resolve,reject,timer});
      ws.send(JSON.stringify({id,method,params}));
    });
  }
  function on(method,func){
    const functions=notifications.get(method)??new Set();
    notifications.set(method,functions);
    functions.add(func);
    return ()=>functions.delete(func);
  }
  await call('Page.enable');
  await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads,eventsEnabled:true});
  evidence.metadata.browser=version.Browser;
  return {call,on,close:()=>ws.close()};
}
async function evaluate(expression){
  const r=await cdp.call('Runtime.evaluate',{expression,returnByValue:true});
  if(r.exceptionDetails)throw new Error('Read-only DOM probe failed: '+r.exceptionDetails.text);
  return r.result.value;
}
const ui=()=>evaluate(`(()=>{
  const c=document.querySelector('.view canvas'), box=c?.getBoundingClientRect();
  return {canvas:box?[box.x,box.y,box.width,box.height]:null,focused:document.activeElement===c&&!!c,
    footer:document.querySelector('.workbench footer')?.innerText||'',
    panel:document.querySelector('.inspector [data-state="active"].content')?.innerText||'',
    roleStatus:[...document.querySelectorAll('[role="status"],.viewcue')].map(n=>n.textContent.trim()).filter(Boolean),
    viewportLabel:document.querySelector('.viewlabel')?.innerText||'',
    pressed:[...document.querySelectorAll('button[aria-pressed="true"]')].slice(0,20).map(n=>n.getAttribute('aria-label')||n.textContent.trim()),
    physical:[innerWidth,innerHeight,devicePixelRatio]};
})()`);
function keyParts(which){
  return ({
    Tab:['Tab','Tab',9],Enter:['Enter','Enter',13],Escape:['Escape','Escape',27],
    Numpad7:['7','Numpad7',103],NumpadDecimal:['.','NumpadDecimal',110],Control:['Control','ControlLeft',17]
  })[which]??[which.toLowerCase(),which.match(/^[0-9]$/)?'Digit'+which:'Key'+which.toUpperCase(),which.toUpperCase().charCodeAt(0)];
}
async function key(which,ctrl=false){
  const [key,code,windowsVirtualKeyCode]=keyParts(which),modifiers=ctrl?2:0;
  if(ctrl)await cdp.call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:2});
  const event={key,code,windowsVirtualKeyCode,modifiers,...(code.startsWith('Numpad')?{location:3,isKeypad:true}:{})};
  await cdp.call('Input.dispatchKeyEvent',{type:'rawKeyDown',...event});
  await cdp.call('Input.dispatchKeyEvent',{type:'keyUp',...event});
  if(ctrl)await cdp.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Control',code:'ControlLeft',windowsVirtualKeyCode:17,modifiers:0});
}
async function typeText(text){
  for(const character of text){
    const [,code,windowsVirtualKeyCode]=keyParts(character);
    const event={key:character,code,windowsVirtualKeyCode};
    await cdp.call('Input.dispatchKeyEvent',{type:'keyDown',...event,text:character});
    await cdp.call('Input.dispatchKeyEvent',{type:'keyUp',...event});
  }
}
async function move(x,y){
  await cdp.call('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:'none',buttons:0});
}
async function click(x,y){
  await move(x,y);
  await cdp.call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
  await cdp.call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
}
async function clickButton(label){
  const point=await evaluate(`(()=>{
    const label=${JSON.stringify(label)};
    const node=[...document.querySelectorAll('button')].find(b=>!b.disabled&&b.getClientRects().length&&
      (b.getAttribute('aria-label')===label||b.textContent.trim()===label));
    if(!node)return null; const box=node.getBoundingClientRect(); return [box.x+box.width/2,box.y+box.height/2];
  })()`);
  assert.ok(point,'Visible enabled button not found: '+label);
  await click(...point);
}
async function png(name){
  await pause(150);
  const shot=await cdp.call('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  await writeFile(join(artifacts,name),Buffer.from(shot.data,'base64'),{flag:'wx'});
  return name;
}
function collectStates(){
  const requested=new Map(),states=new Map();
  cdp.on('Network.responseReceived',({response,requestId})=>{
    const u=new URL(response.url);
    if(u.hostname==='127.0.0.1' &&
      ['/api/state','/api/edit','/api/import'].includes(u.pathname) && response.status===200)
      requested.set(requestId,u.origin);
  });
  cdp.on('Network.loadingFinished',async({requestId})=>{
    const origin=requested.get(requestId);
    if(!origin)return;
    requested.delete(requestId);
    try {
      const response=await cdp.call('Network.getResponseBody',{requestId});
      const doc=JSON.parse(response.base64Encoded?Buffer.from(response.body,'base64').toString('utf8'):response.body);
      if (doc.mesh?.name!=='Open_Base'||!Number.isInteger(doc.revision)||
          !['vertices','edges','faces'].every(key=>Array.isArray(doc.mesh[key]))) return;
      // Keep only semantic data needed by the evidence, never response tokens.
      if ((states.get(origin)?.revision??-1)<=doc.revision) states.set(origin,{
        revision:doc.revision,meshSha256:sha(JSON.stringify([doc.mesh.vertices,doc.mesh.edges,doc.mesh.faces])),
        vertices:doc.mesh.vertices.length,edges:doc.mesh.edges.length,faces:doc.mesh.faces.length,
        mirror:doc.mesh.modifierInfo?.some(m=>m.kind==='MIRROR')??Boolean(doc.mesh.mirror)
      });
    }catch{/* Ignore unrelated/evicted responses; waitFor will flag missing evidence. */}
  });
  return states;
}
async function journal(scenario){
  const doc=JSON.parse(await readFile(join(scenario.directory,'history.json'),'utf8'));
  const selected=doc.entries[doc.cursor];
  assert.match(selected,/^[0-9a-f-]{36}$/);
  const nativeFile=join(scenario.directory,selected+'.blend');
  return {revision:doc.revision,sceneSha256:sha(await readFile(nativeFile)),nativeFile};
}
let states;
async function observe(scenario,revision){
  const snapshot=await waitFor('browser response for confirmed revision '+revision,()=>
    states.get(scenario.url)?.revision===revision?states.get(scenario.url):false);
  const {revision:committedRevision,sceneSha256}=await journal(scenario);
  assert.equal(committedRevision,revision);
  return {...snapshot,revision:committedRevision,sceneSha256,session:scenario.label};
}
function guidePixels(name){
  const scan=spawnSync(process.env.PYTHON_BIN??'python3',['-c',`
from PIL import Image
import sys
with Image.open(sys.argv[1]) as image:
    region=image.convert("RGB").crop((591,175,599,355))
    print(sum(1 for r,g,b in region.getdata() if r>=165 and r>b+35 and g>b+25))
`,join(artifacts,name)],{encoding:'utf8'});
  if(scan.status!==0)throw new Error('Screenshot guide probe failed; Pillow is required: '+scan.stderr.trim());
  const count=Number(scan.stdout.trim());
  assert.ok(Number.isSafeInteger(count)&&count>=0);
  return count;
}
async function step(id,scenario,revision,extra={},guide,nativeObservation){
  lastStep=id;
  const observed={...(nativeObservation??await observe(scenario,revision)),document:await evaluate('String(performance.timeOrigin)'),...extra};
  const screenshot=await png(id+'.png');
  if(guide!==undefined){
    const pixels=guidePixels(screenshot);
    observed.guidePixelsInCenterROI=pixels;
    observed.loopPreviewVisible=pixels>45;
    assert.equal(observed.loopPreviewVisible,guide,'Ring guide did not have the expected visible screenshot pixels');
  }
  evidence.steps.push({id,status:'pass',screenshot,observed});
  return observed;
}
async function readBack(scenario,revision){
  const state=await journal(scenario);
  assert.equal(state.revision,revision);
  // Reopen proof is from the resulting persistent native checkpoint as well
  // as the visible browser import/fixture label, not from an injected API read.
  const script=`
import bpy,json
ob=bpy.context.scene.objects.get("Open_Base")
assert ob is not None and ob.type=="MESH"
mesh=ob.data
world=ob.matrix_world
print("QA03_NATIVE "+json.dumps({
    "vertices":[[round(x,7) for x in world@v.co] for v in mesh.vertices],
    "edges":[list(e.vertices) for e in mesh.edges],
    "faces":[list(p.vertices) for p in mesh.polygons],
    "mirror":any(m.type=="MIRROR" for m in ob.modifiers)
}))
`;
  const blender=spawnSync(values.blender,['--background','--factory-startup','--disable-autoexec',
    '--python-exit-code','17',state.nativeFile,'--python-expr',script],{
    encoding:'utf8',timeout:22000,maxBuffer:1024*1024,env:{...process.env,XDG_CACHE_HOME:join(work,'blender-cache')}
  });
  assert.equal(blender.status,0,'Independent native Blender read-back failed');
  const marker=blender.stdout.split('\n').find(line=>line.startsWith('QA03_NATIVE '));
  assert.ok(marker,'Native Blender did not read the expected mesh');
  const doc=JSON.parse(marker.slice('QA03_NATIVE '.length));
  const meshSha256=sha(JSON.stringify([doc.vertices,doc.edges,doc.faces]));
  return {session:scenario.label,revision,sceneSha256:state.sceneSha256,meshSha256,
    vertices:doc.vertices.length,edges:doc.edges.length,faces:doc.faces.length,mirror:doc.mirror,
    meshCheck:'independent native Blender read-back of the browser-imported checkpoint'};
}
async function focusDiagnostic(scenario){
  const outcomes=[];
  const prior=await journal(scenario);
  const inspect=()=>evaluate(`(()=>{
    const c=document.querySelector('.view canvas'),e=document.activeElement;
    return {focus:e===c?'canvas':e?.tagName??null,mode:document.querySelector('.inspector [data-state="active"].content h3')?.textContent.includes('网格编辑')?'EDIT':'OBJECT',
      document:String(performance.timeOrigin)};
  })()`);
  try{
    await move(1310,347);
    const first=await inspect();
    const pointerOnPanel=await evaluate('Boolean(document.elementFromPoint(1310,347)?.closest(".properties"))');
    await key('Tab');
    await pause(250);
    outcomes.push({case:'canvas focus, pointer over properties',pointerOnPanel,before:first,after:await inspect()});
    const input=await evaluate(`(()=>{
      const el=document.querySelector('input[placeholder="搜索"]');if(!el)return null;
      const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
    })()`);
    if(input){
      await click(...input);
      await typeText('Open');
      const text=await evaluate(`document.querySelector('input[placeholder="搜索"]')?.value`);
      await move(600,400);
      const second=await inspect();
      const pointerOnCanvas=await evaluate('document.elementFromPoint(600,400)?.tagName==="CANVAS"');
      await key('Tab');
      await pause(250);
      outcomes.push({case:'native text input focus, pointer over canvas',pointerOnCanvas,typedValue:text,before:second,after:await inspect()});
    }
  }catch(error){outcomes.push({warning:safeText(error.message)});}
  const after=await journal(scenario);
  evidence.focusRoutingDiagnostic={observations:outcomes,revisionUnchanged:prior.revision===after.revision,
    bytesUnchanged:prior.sceneSha256===after.sceneSha256,scope:values.integrated?'Browser diagnostics on integrated main, not native Blender hover parity.':'Browser only, not a native Blender or merged UI-03 verdict.'};
}
async function open(scenario){
  lastScenario=scenario;
  await cdp.call('Page.navigate',{url:scenario.url});
  const screen=await waitFor('connected viewport and target scene',async()=>{
    const seen=await ui();
    return seen.canvas&&seen.footer.includes('R0')&&seen.viewportLabel.includes('Open_Base')?seen:false;
  });
  assert.deepEqual(screen.physical,[width,height,1]);
  return screen;
}

async function run(){
  const first=await backend('source-session');
  cdp=await chrome();
  states=collectStates();
  const start=await open(first);
  evidence.metadata.blender=spawnSync(values.blender,['--version'],{encoding:'utf8'}).stdout.split('\n')[0];
  evidence.metadata.renderer=await evaluate(`(()=>{
    const gl=document.querySelector('.view canvas')?.getContext('webgl2');
    const ext=gl?.getExtension('WEBGL_debug_renderer_info');
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?gl.getParameter(gl.RENDERER):null;
  })()`);
  evidence.metadata.renderingClass=/swiftshader|llvmpipe|lavapipe|software/i.test(evidence.metadata.renderer??'')?'software':'unknown';
  const [x,y,w,h]=start.canvas;
  lastStep='focus';
  await key('Numpad7');
  await waitFor('top orthographic view',async()=>/顶视 · 正交/.test((await ui()).viewportLabel));
  await click(x+w*.519,y+h*.5);
  await waitFor('mesh selected in real viewport',async()=>(await ui()).viewportLabel.includes('Open_Base'));
  assert.equal((await ui()).focused,true,'Pointer did not focus the real viewport canvas');
  await step('focus',first,0,{viewportFocused:true,mode:'OBJECT'});
  lastStep='edit-mode';
  await key('NumpadDecimal');
  await key('Tab');
  await waitFor('Edit mode',async()=>/(编辑模式|网格编辑)/.test((await ui()).panel));
  await step('edit-mode',first,0,{mode:'EDIT'});
  if(values.calibrate){
    console.log(JSON.stringify(await ui(),null,2));
    return;
  }
  lastStep='select-vertex';
  await key('1');
  await click(750,124);
  const selection=await waitFor('one actual original vertex selected',async()=>{
    const {panel}=await ui();
    return /网格编辑\s+1 点/.test(panel)&&panel.match(/活动点 #(\d+)/);
  });
  const selected=Number(selection[1]);
  await step('select-vertex',first,0,{mode:'EDIT',selectedVertices:[selected]});

  async function showLoop(){
    await move(594,124);
    await key('R',true);
    await move(595,124);
    await waitFor('loop tool active',async()=>(await ui()).roleStatus.some(t=>/环切 1 刀/.test(t)));
  }
  lastStep='loop-preview-cancel';
  await showLoop();
  const previewBeforeRepeat=await step('loop-preview-cancel',first,0,{},true);
  if(values.integrated){
    // Initial Ctrl+R starts the local tool. A separate second chord exercises
    // the integrated UI-03 branch while the first preview still owns the keys.
    await key('R',true);
    const screenshot=await png('repeat-loop-preview.png');
    const after={
      ...await observe(first,0),document:await evaluate('String(performance.timeOrigin)'),
      guidePixelsInCenterROI:guidePixels(screenshot)
    };
    after.loopPreviewVisible=after.guidePixelsInCenterROI>45;
    const loopStatus=(await ui()).roleStatus.some(t=>/环切 1 刀/.test(t));
    evidence.modalRoutingDiagnostic={action:'Ctrl+R',before:previewBeforeRepeat,after,screenshot,loopStatus};
    assert.ok(after.loopPreviewVisible&&loopStatus,'Second Ctrl+R must retain the same active ring preview');
    for(const key of ['document','session','revision','sceneSha256','meshSha256','vertices','edges','faces','mirror']){
      assert.equal(after[key],previewBeforeRepeat[key],`Second Ctrl+R changed preview checkpoint ${key}`);
    }
  }
  lastStep='cancel-loop';
  await key('Escape');
  await waitFor('the cancel hint and the ring mode to be cleared',async()=>{
    const screen=await ui();
    return /环切已取消/.test(screen.footer)&&!screen.roleStatus.some(t=>/环切 1 刀/.test(t));
  });
  await step('cancel-loop',first,0,{},false);
  lastStep='loop-preview-commit';
  await showLoop();
  await step('loop-preview-commit',first,0,{},true);

  lastStep='commit-loop';
  await key('Enter');
  await waitFor('actual staged 50% loop slide',async()=>(await ui()).roleStatus.some(t=>/滑移 50%/.test(t)));
  await key('Enter');
  const cut=await step('commit-loop',first,1,{slidePercent:50});
  assert.deepEqual([cut.vertices,cut.edges,cut.faces],[12,20,9]);

  lastStep='add-mirror';
  await key('Tab');
  await clickButton('修改器');
  await clickButton('X 镜像');
  await waitFor('visible unapplied Mirror in the modifier panel',async()=>(await ui()).panel.includes('[MIRROR]'));
  const mirrored=await step('add-mirror',first,2);
  assert.equal(mirrored.mirror,true);
  assert.equal(mirrored.meshSha256,cut.meshSha256);

  lastStep='undo-mirror';
  await click(620,402);
  assert.equal((await ui()).focused,true);
  await key('Z',true);
  const undone=await step('undo-mirror',first,3);
  assert.equal(undone.mirror,false);
  assert.equal(undone.sceneSha256,cut.sceneSha256);
  assert.equal(undone.meshSha256,cut.meshSha256);

  lastStep='download';
  await key('S',true);
  const download=await waitFor('browser .blend download completion',async()=>{
    const files=await readdir(downloads);
    if(files.some(n=>n.endsWith('.crdownload')))return false;
    const filename=files.find(n=>n.endsWith('.blend'));
    if(!filename)return false;
    const hash=sha(await readFile(join(downloads,filename)));
    return hash===undone.sceneSha256?{filename,hash}:false;
  });
  const saved=await step('download',first,3,{downloadPath:'downloads/'+download.filename});
  assert.equal(saved.sceneSha256,download.hash);

  lastStep='reopen';
  const next=await backend('fresh-session');
  const restart=await open(next);
  const [nx,ny,nw,nh]=restart.canvas;
  // Focus the new document's canvas with a real input event; Ctrl+O invokes its file input.
  await click(nx+nw*.519,ny+nh*.5);
  assert.equal((await ui()).focused,true);
  await cdp.call('Page.setInterceptFileChooserDialog',{enabled:true});
  let stopListening;
  const chooser=new Promise(resolve=>{
    stopListening=cdp.on('Page.fileChooserOpened',resolve);
  });
  let timer;
  try{
    await key('O',true);
    const file=await Promise.race([chooser,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error('Browser did not open a file chooser from Ctrl+O')),timeout);
    })]);
    clearTimeout(timer);
    assert.ok(file.backendNodeId,'Browser chooser was not attached to a file input');
    await cdp.call('DOM.setFileInputFiles',{backendNodeId:file.backendNodeId,files:[join(downloads,download.filename)]});
  }finally{
    clearTimeout(timer);
    stopListening?.();
    await cdp.call('Page.setInterceptFileChooserDialog',{enabled:false});
  }
  await waitFor('fresh browser backend confirms main .blend reopened',async()=>/已打开为工作副本/.test((await ui()).footer));
  const reopenedNative=await readBack(next,1);
  assert.equal(reopenedNative.meshSha256,saved.meshSha256);
  assert.equal(reopenedNative.mirror,false);
  const reopenedEvidence={};
  if(values.integrated){
    // Preserve a separate, actual backend checkpoint for independent native
    // scene comparison with the bytes obtained by the browser download.
    const imported=await journal(next);
    const dir=join(artifacts,'reopened');
    await mkdir(dir);
    const archived=join(dir,'fresh-r1.blend');
    await copyFile(imported.nativeFile,archived);
    assert.equal(sha(await readFile(archived)),reopenedNative.sceneSha256);
    reopenedEvidence.reopenedPath='reopened/fresh-r1.blend';
  }
  const reopened=await step('reopen',next,1,{
    freshSession:true,reopenMethod:'browser-import',beforeImportRevision:0,sourceSha256:download.hash,
    ...reopenedEvidence
  },undefined,reopenedNative);
  assert.notEqual(reopened.document,saved.document);
  assert.equal(reopened.meshSha256,saved.meshSha256);
  assert.equal(reopened.mirror,false);
  assert.equal(sha(await readFile(next.stagedSource)),initialSourceSha);
  await focusDiagnostic(next);
}
try {
  await run();
} catch(error) {
  const reason=safeText(error.message);
  const failed=lastStep&&!evidence.steps.some(row=>row.id===lastStep)?lastStep:
    allStepIds.find(id=>!evidence.steps.some(row=>row.id===id));
  if(failed) {
    const row={id:failed,status:'fail',reason};
    if(cdp) {try{row.screenshot=await png('stopped-'+failed+'.png');}catch{}}
    evidence.steps.push(row);
  }
  process.exitCode=1;
  console.error(reason);
  if(lastScenario)try{console.error(JSON.stringify(await ui()));}catch{}
} finally {
  if(!values.calibrate)for(const id of allStepIds)if(!evidence.steps.some(row=>row.id===id))
    evidence.steps.push({id,status:'blocked',reason:'A preceding observed browser step did not pass.'});
  const finalSourceSha=sha(await readFile(source));
  evidence.metadata.fixtureUnchanged=finalSourceSha===initialSourceSha;
  if(values.integrated)evidence.metadata.fixtureInspection={beforeSha256:initialSourceSha,afterSha256:finalSourceSha};
  await writeFile(join(artifacts,'browser-evidence.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});
  console.log('QA-03 artifacts at '+artifacts);
  cdp?.close();
  for(const child of children.reverse()){
    if(child.pid&&child.exitCode===null&&child.signalCode===null){
      const closed=once(child,'exit').catch(()=>{});
      child.kill('SIGTERM');
      const force=setTimeout(()=>child.kill('SIGKILL'),2000);
      await closed;
      clearTimeout(force);
    }
  }
  if(values.artifacts)await rm(work,{recursive:true,force:true});
}

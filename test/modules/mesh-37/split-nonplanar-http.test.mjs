import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-37/split-nonplanar-ui.mjs'
import {splitNonplanarEligibility,splitNonplanarCommand,validSplitNonplanarReceipt} from '../../../src/modules/mesh-37/split-nonplanar-ui.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript,compileTemplate}=require('@vue/compiler-sfc')
const appRoot=new URL('../../../',import.meta.url)
const source=await fs.readFile(new URL('src/App.vue',appRoot),'utf8'),script=parse(source).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
function app(t,mesh,revision){
 const names=['desc','edit','splitNonplanarOpen','splitNonplanarReceiptGeneration','splitNonplanarLiveState','splitNonplanarEligible','openSplitNonplanar','closeSplitNonplanar','applySplitNonplanar']
 const chosen=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='splitNonplanarEligible'||script.slice(n.start,n.end).includes('splitNonplanarReceiptGeneration++')))
 const ref=Vue.ref,calls=[],accepts=[],state=ref({revision,mesh}),mode=ref('f'),flags={circle:false,lasso:false,modal:false}
 const args={...logic,ref,shallowRef:Vue.shallowRef,computed:Vue.computed,watch:Vue.watch,state,
  mesh:Vue.computed(()=>state.value.mesh),mode,sel:ref([1,0]),name:ref(mesh.name),vertexGroupDocumentEpoch:ref(2),
  workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeScope:ref(null),proportionalSession:ref(null),
  gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),pendingFrame:ref(null),knifeModalPresent:()=>flags.modal,
  numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),
  readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),
  meshPickHistory:ref([]),auth:'fixture',
  api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},
  accept(r,fit,ids){accepts.push({mode:mode.value,ids});state.value=r}}
 args.vp={isCircleSelecting:()=>flags.circle,isLassoSelecting:()=>flags.lasso}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=[...names.filter(n=>n!=='splitNonplanarReceiptGeneration'),'splitNonplanarSession','splitNonplanarDraft']
 const api=effect.run(()=>new Function(...Object.keys(args),chosen.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))
 return {...args,...api,calls,accepts,flags}
}

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))
const primary='Mask'
const good={mode:'f',ids:[0,1],angle:5}
test('native nonplanar split, geometry and UV/material oracle, threshold no-op and byte undo',
  {timeout:110000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh37-'))
  const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
  const output=path.join(archive,'download-oracle.blend')
  const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg'),BLENDER_USER_CONFIG:path.join(temp,'config')}
  const native=(mode,args,blend=[])=>execFileSync(blender,
    ['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
    {timeout:25000,encoding:'utf8',maxBuffer:1024*1024,env})
  let child,closed
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null)child.kill()
    if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
    await fs.rm(temp,{force:true,recursive:true})
  })
  native('create',[source])
  const oldSource=await fs.readFile(source)
  native('oracle',[oracle],[source])
  const truth=JSON.parse(await fs.readFile(oracle,'utf8'))
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
    BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('server startup '+err)),28000)
    child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+err))})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},
    signal:AbortSignal.timeout(23000)})
  const state=async object=>{
    const response=await request('/api/state?object='+encodeURIComponent(object)),out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out).slice(0,500));assert.equal(out.mesh.name,object);return out
  }
  const download=async()=>{
    const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }

  const before=await state(primary),R=before.revision,initial=await download(),headers={Origin:origin,'x-modeler-token':before.token,'Content-Type':'application/json'}
  const edit=(op,data,revision=R,object=primary)=>request('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,revision,data})})
  const live={enabled:true,mode:'f',ids:[1,0],mesh:before.mesh,object:primary,revision:R,epoch:1,workspace:'layout'}
  const scope=splitNonplanarEligibility(live).scope
  assert.ok(scope,JSON.stringify(before.mesh).slice(0,1000))
  assert.equal(splitNonplanarCommand(scope,live,{angle:'20'}),null)
  for(const data of [{...good,angle:20},{...good,ids:[1]},{...good,angle:0},{...good,ids:[0,0]},{...good,angle:'5'}]){
    const res=await edit('split_nonplanar_faces',data);assert.equal(res.status,422,await res.clone().text())
    assert.deepEqual(await download(),initial);assert.equal((await state(primary)).revision,R)
  }
  const sourceInspect=path.join(temp,'source-inspect.json')
  native('inspect',[sourceInspect],[source])
  const sourceNative=JSON.parse(await fs.readFile(sourceInspect,'utf8'))
  assert.equal(sourceNative.seam.filter(Boolean).length,2)
  assert.equal(sourceNative.sharp.filter(Boolean).length,2)
  assert.equal(sourceNative.pin.filter(Boolean).length,4)
  assert.deepEqual(sourceNative.roles,['UV',true,'Point label'])
  if(truth.sharedUV){
    assert.ok(Object.values(sourceNative.sharedUV).every(x=>x===null),'source genuinely lacks native shared selection')
    for(const [name,expected]of [['Mask UV split selected',[4,4,1]],['Mask UV partial',[8,null,2]]]){
      native('inspect',[sourceInspect,name],[source])
      const witness=JSON.parse(await fs.readFile(sourceInspect,'utf8'))
      assert.deepEqual(Object.values(witness.sharedUV).map(x=>x?.[2].filter(Boolean).length??null),expected)
      const unsafeOracle=path.join(temp,'unsafe-native.json')
      native('oracle',[unsafeOracle,name],[source])
      const unsafe=JSON.parse(await fs.readFile(unsafeOracle,'utf8'))
      // Native loses the duplicated split corner/face selection semantics;
      // or clears the old partial authored selector. No product copy-back.
      const wanted=name.endsWith('selected')?[6,6,2]:[10,null,3]
      const actualCounts=Object.values(unsafe.sharedUV).map(x=>x?.[2].filter(Boolean).length??null)
      assert.deepEqual(actualCounts,name.endsWith('selected')?[4,4,1]:[0,0,0])
      assert.notDeepEqual(actualCounts,wanted)
      const response=await edit('split_nonplanar_faces',good,R,name)
      assert.equal(response.status,422,await response.clone().text())
      assert.match((await response.json()).error,/原始保留属性|原生新帽|原生属性/)
      assert.deepEqual(await download(),initial);assert.equal((await state(primary)).revision,R)
    }
  }
  const command=splitNonplanarCommand(scope,live,{angle:'5'})
  assert.ok(command)
  const res=await edit(command.op,command.data),out=await res.json()
  assert.equal(res.status,200,JSON.stringify(out).slice(0,1200))
  assert.equal(out.revision,R+1);assert.deepEqual(out.mesh.count,[12,13,4])
  assert.deepEqual(out.splitNonplanar.splitSourceFaces,[0])
  assert.deepEqual(out.splitNonplanar.edges.map(i=>out.mesh.edges[i].slice().sort((a,b)=>a-b)),[[1,3]])
  assert.ok(validSplitNonplanarReceipt(out,scope,command.data))
  for(const mutate of [x=>x.splitNonplanar.edges=[0],x=>x.mesh.vertices[0][0]+=1,x=>x.selected.reverse(),x=>x.mesh.faces[2].reverse()]){
    const x=structuredClone(out);mutate(x);assert.equal(validSplitNonplanarReceipt(x,scope,command.data),false)
  }
  // Actual extracted App state machine, real HTTP reply (not synthesized).
  for(const stale of [false,true]){
    const a=app(t,before.mesh,R)
    assert.ok(a.openSplitNonplanar())
    a.splitNonplanarDraft.value={angle:'20'}
    await a.applySplitNonplanar({scope:a.splitNonplanarSession.value,draft:a.splitNonplanarDraft.value})
    assert.equal(a.calls.length,0)
    a.closeSplitNonplanar();assert.ok(a.openSplitNonplanar())
    const captured={scope:a.splitNonplanarSession.value,draft:a.splitNonplanarDraft.value}
    const pending=a.applySplitNonplanar(captured);await a.applySplitNonplanar(captured)
    assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].wire,{op:command.op,revision:R,object:primary,data:command.data})
    if(stale){a.workspace.value='modeling';a.workspace.value='layout'}
    a.calls[0].resolve(out);await pending
    if(stale){assert.equal(a.accepts.length,0);assert.match(a.err.value,/不要重复提交/)}
    else assert.deepEqual(a.accepts,[{mode:'f',ids:out.selected}])
  }
  const saved=await download();await fs.writeFile(output,saved)
  assert.match(native('check',[oracle],[output]),/SPLIT_NONPLANAR_NATIVE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),oldSource)
  assert.equal((await edit('undo',{},R+1)).status,200);assert.deepEqual(await download(),initial)
  assert.equal((await edit('redo',{},R+2)).status,200);assert.deepEqual(await download(),saved)
  if(truth.sharedUV){
    assert.ok(Object.values(truth.sharedUV).every(x=>x&&x[1]==='BOOLEAN'&&x[2].every(v=>v===false)),'only full empty native UV selectors are created')
    assert.equal((await edit('undo',{},R+3)).status,200);assert.deepEqual(await download(),initial)
    const name='Mask UV protected',expected=path.join(temp,'protected-oracle.json')
    native('inspect',[sourceInspect,name],[source]);const authored=JSON.parse(await fs.readFile(sourceInspect,'utf8'))
    assert.deepEqual(Object.values(authored.sharedUV).map(x=>x[2].filter(Boolean).length),[8,8,2])
    native('oracle',[expected,name],[source])
    const protectedOracle=JSON.parse(await fs.readFile(expected,'utf8'))
    assert.deepEqual(Object.values(protectedOracle.sharedUV).map(x=>x[2].filter(Boolean).length),[8,8,2])
    const response=await edit('split_nonplanar_faces',good,R+4,name)
    assert.equal(response.status,200,await response.clone().text())
    const nativeReply=await response.json();assert.deepEqual(nativeReply.mesh.count,[12,13,4]);assert.deepEqual(nativeReply.objectSelection,before.objectSelection)
    await fs.writeFile(output,await download())
    assert.match(native('check',[expected,name],[output]),/SPLIT_NONPLANAR_NATIVE_ARCHIVE_PASS/)
    assert.equal((await edit('undo',{},R+5)).status,200);assert.deepEqual(await download(),initial)
    assert.deepEqual(await fs.readFile(source),oldSource)
  }
})

/** REF-02 actual HTTP + independent native Blender archive oracle.
 *
 * node test/modules/ref-02/verify_http_reference_viewport.mjs --app /path/to/integrated.checkout
 *   [--evidence /output/directory]
 * Requires REF01 + REF02 temporary CORE patch and built dist. BLENDER_BIN
 * optionally chooses a 4.3.2 executable. No simulated HTTP/store is used.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {access, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const SCRIPT = fileURLToPath(new URL('./verify_native_reference_viewport.py', import.meta.url))
const OP = 'reference_viewport_update'
const EDIT = '/api/edit'
const CONTENT = '/api/reference-image-content'
const LIMIT_MS = 45000
const EPS = 2e-6
const FLAGS = ['depth','side','showPerspective','showOrthographic','onlyAxisAligned']
const DISABLED = 'MODELER_DISABLE_REFERENCE_VIEWPORT'

if (!process.env.NODE_TEST_CONTEXT) await run()

function digest(bytes) { return createHash('sha256').update(bytes).digest('hex') }
function approx(actual, expected, label) {
  if (typeof expected === 'number') {
    assert.ok(typeof actual==='number' && Number.isFinite(actual)
      && Math.abs(actual-expected)<=EPS, label+': '+actual+' ≠ '+expected)
  } else if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual),label); assert.equal(actual.length,expected.length,label+' length')
    for (let i=0;i<expected.length;i++) approx(actual[i],expected[i],label+'['+i+']')
  } else if (expected && typeof expected==='object') {
    assert.ok(actual && typeof actual==='object',label)
    assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort(),label+' keys')
    for (const key of Object.keys(expected)) approx(actual[key],expected[key],label+'.'+key)
  } else assert.equal(actual,expected,label)
}
function desc(state,name) {
  const found=state.objects.find(ob=>ob.name===name)
  assert.ok(found,'Object not in snapshot: '+name)
  return found.inspection?.referenceViewport ?? null
}
function subset(value,...keys) {
  return Object.fromEntries(keys.map(key=>[key,value[key]]))
}
function compareMetadata(meta, native, name, {editable, canOrient, orientation}={}) {
  assert.ok(meta, 'Missing referenceViewport: '+name)
  const expected={
    name, imageName:native.image.name, dimensions:native.image.dimensions,
    packed:!!native.image.packedDigest, format:native.image.format,
    mime:native.image.format==='PNG'?'image/png':native.image.format==='JPEG'?'image/jpeg':null,
    useAlpha:native.useAlpha, opacity:native.color[3], tint:native.color.slice(0,3),
    inFront:native.showInFront, visible:native.visible, offset:native.offset,
    displaySize:native.displaySize, displayAspect:native.image.displayAspect,
    alphaMode:native.image.alphaMode, matrixWorld:native.matrixWorld,
    ...subset(native,...FLAGS),
  }
  for (const [key,value] of Object.entries({editable,canOrient,orientation})) {
    if (value!==undefined) expected[key]=value
  }
  approx(subset(meta,...Object.keys(expected)),expected,name+' REF02 snapshot')
  assert.ok(Object.keys(meta).every(key=>! /path|base64|bytes/i.test(key)),name+' must not leak path or raw bytes')
}
function assertSameArchive(before, after, label) {
  assert.ok(before.data.equals(after.data),label+' archive bytes')
  assert.ok(before.journal.equals(after.journal),label+' history.json bytes')
  assert.deepEqual(before.files,after.files,label+' directory entries')
}

async function loadGeometryCheck(oracle, result) {
  const T=await import('three')
  const {normalizeReferencePlane,referencePlaneVisible,referencePlaneMatrix}=
    await import('../../../src/modules/ref-02/reference-image-layer.mjs')
  const three = p => new T.Vector3(p[0],p[2],-p[1])
  const from = (cam, axes, origin) => {
    const rotation = new T.Matrix4().makeBasis(...axes.map(v=>three(v).normalize()))
    cam.quaternion.setFromRotationMatrix(rotation)
    cam.position.copy(three(origin))
    cam.updateMatrixWorld()
    return cam
  }
  const orth = Object.fromEntries(Object.entries(oracle.nativeAxes)
    .map(([axis,axes])=>[axis,from(new T.OrthographicCamera(-3,3,3,-3,.1,100),axes,axes[2].map(v=>v*10))]))
  const perspective = Object.fromEntries(Object.entries(oracle.perspectiveCameras)
    .map(([key,{axes,origin}])=>[key,from(new T.PerspectiveCamera(55,1,.1,100),axes,origin)]))
  return function check(raw,plane,orthographicVisible,perspectiveVisible) {
    const meta=normalizeReferencePlane(raw)
    assert.ok(meta,'Renderer accepts native packed reference metadata')
    const matrix=referencePlaneMatrix(meta)
    assert.ok(matrix,'Reference plane matrix')
    const corners = {bottomLeft:[-.5,-.5,0],bottomRight:[.5,-.5,0],
      topLeft:[-.5,.5,0],topRight:[.5,.5,0]}
    for (const [key,local] of Object.entries(corners)) {
      const actual=new T.Vector3(...local).applyMatrix4(matrix).toArray()
      approx(actual,three(plane[key]).toArray(),raw.name+' Blender world corner '+key)
      result.sourceGeometry.worldCorners++
    }
    for (const [cameras,expected] of [[orth,orthographicVisible],[perspective,perspectiveVisible]]) {
      for (const [key,visible] of Object.entries(expected)) {
        assert.equal(referencePlaneVisible(meta,cameras[key]),visible,raw.name+' camera '+key)
        result.sourceGeometry.visibility++
      }
    }
  }
}

async function run() {
  const arg = key => process.argv.includes(key) ? process.argv[process.argv.indexOf(key)+1] : null
  const app=path.resolve(arg('--app') ?? '.')
  const evidence=arg('--evidence') ? path.resolve(arg('--evidence')) : null
  if (evidence) await mkdir(evidence,{recursive:true})
  const temp=await mkdtemp(path.join(evidence||tmpdir(),'ref02-http-'))
  const originals=path.join(temp,'originals')
  const offline=path.join(temp,'offline-originals')
  const source=path.join(temp,'source.blend')
  const oraclePath=path.join(temp,'blender-native-oracle.json')
  const archive=path.join(temp,'archive')
  const portable=path.join(temp,'portable')
  const config=path.join(temp,'config')
  const value=process.env.BLENDER_BIN || 'blender'
  const blender=/[\\/]/.test(value)?path.resolve(value):value
  let child, exited, stdout='', stderr=''
  const result={blender:null, nativeAxes:{}, planes:{}, orthographicVisible:{},
    nativeUpdates:[], zeroWrite:[], goodPackedReads:0, portableReopens:0,
    undo:0, redo:0, exactSourceAndOriginals:false, restarts:0, disabled:false,
    sourceGeometry:{worldCorners:0,visibility:0}}

  function native(args,blend=null,cwd=temp) {
    return execFileSync(blender,['-b','-t','2','--factory-startup','-Y',...(blend?[blend]:[]),
      '--python-exit-code','13','--python',SCRIPT,'--',...args], {
      cwd, env:{...process.env,BLENDER_USER_CONFIG:config},encoding:'utf8',timeout:60000,
    })
  }
  async function inspect(data) {
    const blend=path.join(portable,'copy.blend')
    await assert.rejects(access(originals), {code:'ENOENT'})
    await writeFile(blend,data)
    assert.deepEqual(await readdir(portable),['copy.blend'])
    const output=path.join(temp,'reopen-'+ ++result.portableReopens +'.json')
    native(['inspect',output],blend,portable)
    return JSON.parse(await readFile(output,'utf8'))
  }
  async function stop() {
    if (!child) return
    const current=child
    if (current.exitCode===null && current.signalCode===null) current.kill()
    const failsafe=setTimeout(()=>current.kill('SIGKILL'),5000)
    try { await exited } finally { clearTimeout(failsafe); child=null }
  }
  async function start({disabled=false}={}) {
    const env={...process.env,BLENDER_BIN:blender,BLEND_SOURCE:source,BLENDER_USER_CONFIG:config,
      MODELER_DATA:archive,PORT:'0'}
    delete env[DISABLED]
    delete env.MODELER_DISABLE_REFERENCE_IMAGE
    if (disabled) env[DISABLED]='1'
    stdout=stderr=''
    child=spawn(process.execPath,['server/index.mjs'],{cwd:app,env,stdio:['ignore','pipe','pipe']})
    exited=once(child,'exit'); exited.catch(()=>{})
    const origin=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('server readiness timeout; '+stdout+stderr)),LIMIT_MS)
      child.stderr.on('data',bytes=>{stderr=(stderr+bytes.toString()).slice(-6000)})
      child.stdout.on('data',bytes=>{
        stdout=(stdout+bytes.toString()).slice(-6000)
        const match=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
        if (match) {clearTimeout(timer);resolve(match[1])}
      })
      child.once('error',error=>{clearTimeout(timer);reject(error)})
      child.once('exit',(code,signal)=>{clearTimeout(timer);reject(Error('server exit '+code+'/'+signal+': '+stdout+stderr))})
    })
    let token
    async function request(route,{data, auth=true, sourceOrigin=origin, code=200,binary=false}={}) {
      const headers={connection:'close'}
      if (token && auth) headers['x-modeler-token']=token
      if (sourceOrigin && (data!==undefined||sourceOrigin!==origin)) headers.origin=sourceOrigin
      if (data!==undefined) headers['content-type']='application/json'
      const r=await fetch(origin+route,{method:data===undefined?'GET':'POST',headers,
        body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(LIMIT_MS),redirect:'error'})
      const bytes=Buffer.from(await r.arrayBuffer())
      if (code==='reject') assert.ok(r.status>=400&&r.status<500,route+': '+r.status+' '+bytes.toString().slice(0,400))
      else assert.equal(r.status,code,route+': '+bytes.toString().slice(0,400))
      if (binary) return bytes
      const payload=JSON.parse(bytes.toString('utf8'))
      if (!r.ok) assert.equal(typeof payload.error,'string','localized worker rejection')
      return payload
    }
    const initial=await request('/api/state')
    token=initial.token
    assert.equal(typeof token,'string')
    const download=()=>request('/api/download',{binary:true})
    const stamp=async()=>({data:await download(),
      journal:await readFile(path.join(archive,'history.json')),files:(await readdir(archive)).sort()})
    return {initial,request,download,stamp}
  }
  try {
    await mkdir(portable)
    native(['create',originals,source])
    native(['oracle',oraclePath],source)
    const oracle=JSON.parse(await readFile(oraclePath,'utf8'))
    result.blender=oracle.baseline.blender
    result.nativeAxes=oracle.nativeAxes
    result.planes=oracle.planes
    result.orthographicVisible=oracle.orthographicVisible
    result.perspectiveVisible=oracle.perspectiveVisible
    const checkGeometry=await loadGeometryCheck(oracle,result)
    assert.deepEqual(oracle.orthographicVisible['Right Blueprint'],
      {FRONT:false,RIGHT:false,BACK:false,LEFT:true,TOP:false,BOTTOM:false},'signed normal faces left')
    assert.deepEqual(oracle.orthographicVisible['Back Blueprint'],
      {FRONT:false,RIGHT:false,BACK:true,LEFT:false,TOP:false,BOTTOM:false},'orthogonal edge-on hidden')
    const sourceBytes=await readFile(source)
    const inputBytes=new Map(await Promise.all((await readdir(originals)).map(async name=>
      [name,await readFile(path.join(originals,name))])))
    await rename(originals,offline)

    let s=await start()
    assert.equal(s.initial.referenceViewportEnabled,true); assert.equal(s.initial.referenceImageEnabled,true)
    let revision=s.initial.revision
    const first=await s.download()
    const baseline=await inspect(first)
    const versions=[first]
    approx(baseline,oracle.baseline,'native baseline after independent portable reopen')
    for (const [name,ob] of Object.entries(baseline.referenceImages)) {
      const editable=ob.visible&&!ob.hideSelect&&ob.image.packedDigest!==null
      const canOrient=['Front Blueprint','Right Blueprint','Back Blueprint'].includes(name)
      compareMetadata(desc(s.initial,name),ob,name,{editable,canOrient,
        orientation:({'Front Blueprint':'FRONT','Right Blueprint':'RIGHT','Back Blueprint':'BACK'})[name]})
    }
    for (const [name,pane] of Object.entries(oracle.planes))
      checkGeometry(desc(s.initial,name),pane,oracle.orthographicVisible[name],oracle.perspectiveVisible[name])
    assert.equal(desc(s.initial,'Cube'),null)
    assert.equal(desc(s.initial,'Transform Parent'),null)
    const context = s.initial.context
    assert.ok(context.find(o=>o.name==='Front Blueprint')?.referenceViewportImage)
    assert.equal(context.some(o=>o.name==='Hidden Blueprint'),false,'hidden reference not in visible context')
    const body=(object,data,rev=revision)=>({op:OP,object,revision:rev,data})
    const valid=oracle.updates[0].options
    async function invalid(label, route, opts) {
      const before=await s.stamp()
      try { await s.request(route,opts) } catch (error) {
        throw new Error('Rejection case failed: '+label,{cause:error})
      }
      assertSameArchive(before,await s.stamp(),label)
      assert.equal((await s.request('/api/version')).revision,revision,label+' revision')
      result.zeroWrite.push(label)
    }
    for (const [label,object,data,extra] of [
      ['missing token','Front Blueprint',valid,{auth:false,code:403}],
      ['foreign origin','Front Blueprint',valid,{sourceOrigin:'http://127.0.0.1:9',code:403}],
      ['missing origin','Front Blueprint',valid,{sourceOrigin:null,code:403}],
      ['wrong name','Front Blueprint missing',valid,{}],['wrong kind','Cube',valid,{}],
      ['plain Empty','Transform Parent',valid,{}],['hidden','Hidden Blueprint',valid,{}],
      ['selection-lock','Selection Locked',valid,{}],['unpacked','Unpacked Native',valid,{}],
      ['parented orientation','Parented Blueprint',valid,{}],['has child orientation','Has Child',valid,{}],
      ['rotation lock','Rotation Locked',valid,{}],['delta rotation','Delta Rotation',valid,{}],
      ['constrained orientation','Constrained Blueprint',valid,{}],
      ['In Front overrides depth','Back Blueprint',valid,{}],
      ['wrong depth','Front Blueprint',{...valid,depth:'over'},{}],
      ['wrong side','Front Blueprint',{...valid,side:'FRONT_ONLY'},{}],
      ['wrong orientation','Front Blueprint',{...valid,orientation:'front'},{}],
      ['boolean as number','Front Blueprint',{...valid,showOrthographic:1},{}],
      ['boolean as string','Front Blueprint',{...valid,onlyAxisAligned:'true'},{}],
      ['extra image injection field','Front Blueprint',{...valid,filename:'/unread/file.png'},{}],
      ['extra transform fields','Front Blueprint',{...valid,position:[1,2,3]},{}],
      ['missing key','Front Blueprint',subset(valid,'depth','side','showOrthographic','onlyAxisAligned','orientation'),{}],
      ['null options','Front Blueprint',null,{}],
      ['no effective change','Front Blueprint',{...subset(baseline.referenceImages['Front Blueprint'],...FLAGS),orientation:null},{}],
    ]) await invalid(label,EDIT,{data:body(object,data),code:'reject',...extra})
    await invalid('stale revision',EDIT,{data:body('Front Blueprint',valid,revision-1),code:409})
    await invalid('top-level extra field',EDIT,{data:{...body('Front Blueprint',valid),orientation:'RIGHT'},code:'reject'})
    await invalid('missing object',EDIT,{data:body(null,valid),code:'reject'})

    const target=(object,rev=revision)=>CONTENT+'?'+new URLSearchParams({object,revision:rev})
    let earlier=baseline
    const activeRotation={ZYX:'rotationEuler',QUATERNION:'rotationQuaternion',
      AXIS_ANGLE:'rotationAxisAngle'}
    for (const step of oracle.updates) {
      const oldRev=revision
      const reply=await s.request(EDIT,{data:body(step.object,step.options)})
      revision++
      assert.equal(reply.revision,revision)
      const bytes=await s.download()
      assert.ok(!bytes.equals(versions.at(-1)),'confirmed state must change physically')
      versions.push(bytes)
      const reopened=await inspect(bytes)
      assert.ok(reopened.referenceImages[step.object],step.object+' persisted')
      const actual=reopened.referenceImages[step.object]
      const expected=structuredClone(step.native)
      // Equivalent Euler/quaternion/axis-angle representations may be
      // wrapped or sign-flipped. The canonical native world transform is
      // tested numerically; all inactive channels must be unmodified.
      if (step.options.orientation) expected[activeRotation[actual.rotationMode]]=actual[activeRotation[actual.rotationMode]]
      approx(actual,expected,step.object+' native flags, world transform and image')
      const before=earlier.referenceImages[step.object]
      assert.deepEqual(actual.image,before.image,step.object+' packed bytes and every decoded pixel untouched')
      assert.deepEqual(reopened.meshes,baseline.meshes,'unrelated mesh+UV untouched')
      assert.deepEqual(reopened.selected,baseline.selected,'object selection untouched')
      assert.equal(reopened.active,baseline.active,'active object untouched')
      assert.deepEqual(reopened.cursor,baseline.cursor,'cursor untouched')
      assert.deepEqual(reopened.images,baseline.images,'image data unchanged')
      approx(subset(reopened.objects,...Object.keys(reopened.objects).filter(k=>k!==step.object)),
        subset(earlier.objects,...Object.keys(earlier.objects).filter(k=>k!==step.object)),'unrelated world transforms')
      assert.deepEqual(subset(reopened.referenceImages,...Object.keys(reopened.referenceImages).filter(k=>k!==step.object)),
        subset(earlier.referenceImages,...Object.keys(earlier.referenceImages).filter(k=>k!==step.object)),
        'unrelated reference images byte-for-byte unchanged')
      if (step.options.orientation===null) assert.deepEqual(actual.matrixWorld,before.matrixWorld,'flags-only path has no transform writes')
      compareMetadata(desc(reply,step.object),actual,step.object,{editable:true,
        canOrient:step.options.orientation!==null, orientation:step.options.orientation??undefined})
      assert.deepEqual(reply.referenceViewport,desc(reply,step.object),'exact commit receipt vs snapshot')
      checkGeometry(reply.referenceViewport,step.plane,step.orthographicVisible,step.perspectiveVisible)
      const packed=await s.request(target(step.object))
      assert.equal(packed.object,step.object)
      assert.equal(packed.revision,revision)
      assert.equal(packed.mime,'image/png')
      assert.equal(digest(Buffer.from(packed.imageBase64,'base64')),actual.image.packedDigest)
      assert.equal(Buffer.from(packed.imageBase64,'base64').toString('base64'),packed.imageBase64)
      result.goodPackedReads++
      if (result.nativeUpdates.length===0) {
        await invalid('stale packed GET',target(step.object,oldRev),{code:409})
        await invalid('packed GET unauthorized',target(step.object),{auth:false,code:403})
        await invalid('packed GET external original',target('Unpacked Native'),{code:'reject'})
        await invalid('same state no-op',EDIT,{data:body(step.object,step.options),code:'reject'})
      }
      result.nativeUpdates.push({object:step.object, preset:step.options.orientation,
        size:actual.displaySize, alpha:actual.color[3], packedDigest:actual.image.packedDigest,
        plane:step.plane, orthographicVisible:step.orthographicVisible})
      earlier=reopened
    }

    // A full restart must preserve both native archive and exact history.
    await stop(); s=await start(); result.restarts++
    assert.equal(s.initial.revision,revision); assert.deepEqual(await s.download(),versions.at(-1))
    for (let i=versions.length-2; i>=0; i--) {
      const reply=await s.request(EDIT,{data:{op:'undo',revision,object:null}})
      assert.equal(reply.revision,++revision)
      assert.deepEqual(await s.download(),versions[i],'undo exact Blender bytes '+i)
      result.undo++
    }
    for (let i=1; i<versions.length; i++) {
      const reply=await s.request(EDIT,{data:{op:'redo',revision,object:null}})
      assert.equal(reply.revision,++revision)
      assert.deepEqual(await s.download(),versions[i],'redo exact Blender bytes '+i)
      result.redo++
    }
    await stop(); s=await start({disabled:true})
    assert.notEqual(s.initial.referenceViewportEnabled,true)
    assert.equal(s.initial.referenceImageEnabled,true,'REF01 remains enabled')
    assert.equal(desc(s.initial,'Front Blueprint'),null,'disabled removes REF02 snapshot')
    await invalid('feature disabled',EDIT,{data:body('Front Blueprint',valid),code:422})
    assert.equal(s.initial.revision,revision)
    assert.equal(digest(Buffer.from((await s.request(target('Front Blueprint'))).imageBase64,'base64')),
      earlier.referenceImages['Front Blueprint'].image.packedDigest)
    result.disabled=true
    assert.deepEqual(await readFile(source),sourceBytes)
    for (const [name,bytes] of inputBytes) assert.deepEqual(await readFile(path.join(offline,name)),bytes)
    result.exactSourceAndOriginals=true
    await writeFile(path.join(temp,'result.json'),JSON.stringify(result,null,2)+'\n')
    console.log(JSON.stringify({blender:result.blender,nativeUpdates:result.nativeUpdates.length,
      zeroWrite:result.zeroWrite.length,goodPackedReads:result.goodPackedReads,
      portableReopens:result.portableReopens,undo:result.undo,redo:result.redo,
      restarts:result.restarts,disabled:result.disabled,exactSourceAndOriginals:result.exactSourceAndOriginals,
      sourceGeometry:result.sourceGeometry}))
    if (evidence) console.log('Evidence:',temp)
  } catch (error) {
    console.error('Real server stdout:',stdout,'\nReal server stderr:',stderr)
    if (evidence) console.error('Partial evidence:',temp)
    throw error
  } finally {
    await stop()
    if (!evidence) await rm(temp,{recursive:true,force:true})
  }
}

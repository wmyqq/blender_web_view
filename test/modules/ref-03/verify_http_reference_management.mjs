/** Actual REF-03 HTTP, independent Blender Image Empty reopen and exact history.
 * node test/modules/ref-03/verify_http_reference_management.mjs --app INTEGRATED_CHECKOUT
 *   [--evidence DIRECTORY]
 * The integration needs REF-01/02/03. BLENDER_BIN optionally supplies Blender 4.3.2.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {access, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const SCRIPT = fileURLToPath(new URL('./verify_native_reference_management.py', import.meta.url))
const OP = 'reference_manage'
const EDIT = '/api/edit'
const CONTENT = '/api/reference-image-content'
const FEATURE = 'referenceManagementEnabled'
const DISABLED = 'MODELER_DISABLE_REFERENCE_MANAGEMENT'
const LIMIT_MS = 45000
const EPS = 3e-5 // Blender's native local and evaluated transforms are float32.
const T = 'Euler Blueprint', Q = 'Quaternion Blueprint', AXIS = 'Axis-angle Blueprint'
const HIDE = 'Hidden Blueprint', LOCK = 'Selection Locked Blueprint'
const PARENT_A = 'Negative Nonuniform Parent', PARENT_B = 'Rotated Nonuniform Parent'
const CHILD = 'Dependent Empty', GRANDCHILD = 'Dependent Grandchild'
const DETACH = 'World Detachable Blueprint'
const DEPENDENCY = 'Externally Followed Blueprint', FOLLOWER = 'Other Constraint Follower'
const stampKeys = ['name', 'location', 'scale', 'rotationMode', 'matrixWorld', 'lockLocation',
  'lockRotation', 'lockScale', 'lockRotations4D', 'lockRotationW', 'hideSelect', 'hidden', 'visible', 'parent']

if (!process.env.NODE_TEST_CONTEXT) await run()

function digest(bytes) { return createHash('sha256').update(bytes).digest('hex') }
function approx(actual, expected, label) {
  if (typeof expected === 'number') {
    assert.ok(typeof actual==='number' && Number.isFinite(actual)
      && Math.abs(actual-expected)<=EPS, label+': '+actual+' ≠ '+expected)
  } else if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual),label)
    assert.equal(actual.length,expected.length,label+' length')
    for (let i=0;i<expected.length;i++) approx(actual[i],expected[i],label+'['+i+']')
  } else if (expected && typeof expected==='object') {
    assert.ok(actual && typeof actual==='object',label)
    assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort(),label+' keys')
    for (const key of Object.keys(expected)) approx(actual[key],expected[key],label+'.'+key)
  } else assert.equal(actual,expected,label)
}
function quaternionApprox(actual, expected, label) {
  assert.equal(actual?.length,4,label+' quaternion size')
  assert.ok(Math.abs(Math.hypot(...actual)-1)<=EPS,label+' unit quaternion')
  const dot=actual.reduce((total,n,i)=>total+n*expected[i],0)
  approx(actual, expected.map(n=>dot>=0 ? n : -n), label+' quaternion (sign-invariant)')
}
function nativeCompare(actual, expected, changedRotation, label) {
  const expectedComparable=structuredClone(expected)
  const actualComparable=structuredClone(actual)
  for (const name of Object.keys(expected.objects)) {
    const a=actualComparable.objects[name], e=expectedComparable.objects[name]
    quaternionApprox(a.rotation,e.rotation,label+' '+name)
    delete a.rotation; delete e.rotation
    // Blender stores quaternion q|-q and alternate axis-angle forms; compare
    // effective quaternion and matrix above but still require exact inactive
    // channels and numeric Euler agreement when rotation isn't overridden.
    if (changedRotation===name) {
      const field={QUATERNION:'rotationQuaternion',AXIS_ANGLE:'rotationAxisAngle'}[e.rotationMode]
      if (field) { delete a[field]; delete e[field] }
    }
  }
  approx(actualComparable,expectedComparable,label)
  // Includes packed digest, length, filepath and every decoded pixel; unlike
  // float matrix comparison, image pixels are required to be bit-identical.
  assert.deepEqual(actual.images,expected.images,label+' image bytes and native data')
}
function metadata(state,name) {
  return state.objects.find(ob=>ob.name===name)?.inspection?.referenceManagement??null
}
function subset(value,keys) {
  return Object.fromEntries(keys.map(key=>[key,value[key]]))
}
function compareDescriptor(state,native,name) {
  const meta=metadata(state,name)
  const ob=native.objects[name]
  assert.ok(meta,name+' has referenceManagement snapshot')
  approx(subset(meta,stampKeys),subset(ob,stampKeys),name+' snapshot native fields')
  quaternionApprox(meta.rotation,ob.rotation,name+' snapshot local rotation')
  if ('rotationEuler' in meta) approx(meta.rotationEuler,
    ['QUATERNION','AXIS_ANGLE'].includes(ob.rotationMode)?null:ob.rotationEuler,
    name+' snapshot authored Euler')
  for (const key of ['canTransform','canManageFlags','canHide','canParent']) {
    assert.equal(typeof meta[key],'boolean',name+' capability '+key)
  }
  assert.ok(Array.isArray(meta.eligibleParents))
  assert.ok(meta.eligibleParents.every(n=>typeof n==='string'&&n!==name))
  assert.equal(new Set(meta.eligibleParents).size,meta.eligibleParents.length)
  assert.ok(Object.keys(meta).every(key=>! /path|base64|bytes/i.test(key)),name+' no raw file data')
  if (ob.hideSelect||ob.hidden) {
    assert.equal(meta.canTransform,false,name+' locked/hidden transform capability')
    assert.equal(meta.canParent,false,name+' locked/hidden hierarchy capability')
    assert.equal(meta.canManageFlags,true,name+' exact named management still usable')
    assert.equal(meta.canHide,true,name+' exact named visibility still usable')
  }
  return meta
}

async function run() {
  const arg=key=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:null
  const app=path.resolve(arg('--app')??'.')
  const evidence=arg('--evidence')?path.resolve(arg('--evidence')):null
  if (evidence) await mkdir(evidence,{recursive:true})
  const temp=await mkdtemp(path.join(evidence||tmpdir(),'ref03-http-'))
  const originals=path.join(temp,'originals'), offline=path.join(temp,'offline-originals')
  const source=path.join(temp,'source.blend'), archive=path.join(temp,'archive')
  const portable=path.join(temp,'portable'), config=path.join(temp,'config')
  const oraclePath=path.join(temp,'blender-native-oracle.json')
  const bin=process.env.BLENDER_BIN||'blender', blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  let child, exited, stdout='', stderr=''
  const report={blender:null,updates:[],zeroWrite:[],portableReopens:0,packedReads:0,
    undo:0,redo:0,restarts:0,disabled:false,sourceAndOriginalsUntouched:false}

  function native(args,input=null,cwd=temp) {
    return execFileSync(blender,['-b','-t','2','--factory-startup','-Y',...(input?[input]:[]),
      '--python-exit-code','13','--python',SCRIPT,'--',...args],
    {cwd,env:{...process.env,BLENDER_USER_CONFIG:config},encoding:'utf8',timeout:60000})
  }
  async function inspect(bytes) {
    await assert.rejects(access(originals),{code:'ENOENT'})
    const blend=path.join(portable,'copy.blend')
    await writeFile(blend,bytes)
    assert.deepEqual(await readdir(portable),['copy.blend'])
    const output=path.join(temp,'reopened-'+ ++report.portableReopens +'.json')
    native(['inspect',output],blend,portable)
    return JSON.parse(await readFile(output,'utf8'))
  }
  async function stop() {
    if (!child) return
    const current=child
    if (current.exitCode===null&&current.signalCode===null) current.kill()
    const failsafe=setTimeout(()=>current.kill('SIGKILL'),5000)
    try { await exited } finally { clearTimeout(failsafe); child=null }
  }
  async function start(disabled=false) {
    const env={...process.env,BLENDER_BIN:blender,BLEND_SOURCE:source,BLENDER_USER_CONFIG:config,
      MODELER_DATA:archive,PORT:'0'}
    for (const key of [DISABLED,'MODELER_DISABLE_REFERENCE_IMAGE','MODELER_DISABLE_REFERENCE_VIEWPORT'])
      delete env[key]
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
    async function request(route,{data,auth=true,sourceOrigin=origin,code=200,binary=false}={}) {
      const headers={connection:'close'}
      if (token&&auth) headers['x-modeler-token']=token
      if (sourceOrigin&&(data!==undefined||sourceOrigin!==origin)) headers.origin=sourceOrigin
      if (data!==undefined) headers['content-type']='application/json'
      const r=await fetch(origin+route,{method:data===undefined?'GET':'POST',headers,
        body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(LIMIT_MS),redirect:'error'})
      const bytes=Buffer.from(await r.arrayBuffer())
      if (code==='reject') assert.ok(r.status>=400&&r.status<500,route+': '+r.status+' '+bytes.toString().slice(0,350))
      else assert.equal(r.status,code,route+': '+bytes.toString().slice(0,350))
      if (binary) return bytes
      const payload=JSON.parse(bytes.toString('utf8'))
      if (!r.ok) assert.equal(typeof payload.error,'string','worker rejection error')
      return payload
    }
    const initial=await request('/api/state')
    token=initial.token
    assert.equal(typeof token,'string')
    const download=()=>request('/api/download',{binary:true})
    const stamp=async()=>({data:await download(),journal:await readFile(path.join(archive,'history.json')),
      files:(await readdir(archive)).sort()})
    return {initial,request,download,stamp}
  }

  try {
    await mkdir(portable)
    native(['create',originals,source])
    native(['oracle',oraclePath],source)
    const oracle=JSON.parse(await readFile(oraclePath,'utf8'))
    report.blender=oracle.baseline.blender
    assert.equal(report.blender,'4.3.2','fixture native comparison version')
    const sourceBytes=await readFile(source)
    const input=new Map(await Promise.all((await readdir(originals)).map(async name=>
      [name,await readFile(path.join(originals,name))])))
    await rename(originals,offline)
    let s=await start(), revision=s.initial.revision
    assert.equal(s.initial[FEATURE],true)
    assert.equal(s.initial.referenceImageEnabled,true)
    assert.equal(s.initial.referenceViewportEnabled,true)
    const first=await s.download()
    const baseline=await inspect(first)
    nativeCompare(baseline,oracle.baseline,null,'baseline independent portable reopen')
    const archives=[first]
    const initialDescriptor=compareDescriptor(s.initial,baseline,T)
    for (const name of [Q,AXIS,HIDE,LOCK]) compareDescriptor(s.initial,baseline,name)
    assert.equal(metadata(s.initial,'Cube'),null)
    assert.equal(metadata(s.initial,PARENT_A),null)
    const unpacked=compareDescriptor(s.initial,baseline,'Unpacked Blueprint')
    for (const k of ['canTransform','canManageFlags','canHide','canParent']) assert.equal(unpacked[k],false)
    assert.deepEqual(unpacked.eligibleParents,[])
    assert.equal(initialDescriptor.canTransform,true)
    assert.equal(initialDescriptor.canParent,true)
    const depend=compareDescriptor(s.initial,baseline,DEPENDENCY)
    assert.equal(depend.canTransform,false,'outside constraint blocks a world-changing move')
    assert.equal(depend.canParent,false,'outside constraint can depend on local/parent coordinates')
    assert.deepEqual(depend.eligibleParents,[],'dependent target cannot acquire any native parent')
    for (const name of [PARENT_A,PARENT_B,'Cube']) assert.ok(initialDescriptor.eligibleParents.includes(name),name+' is eligible')
    for (const name of [T,CHILD,GRANDCHILD,'Singular Parent'])
      assert.ok(!initialDescriptor.eligibleParents.includes(name),name+' is not eligible')

    const body=(object,data,rev=revision)=>({op:OP,object,revision:rev,data})
    const changes=oracle.updates
    async function reject(label,object,data,extra={}) {
      const before=await s.stamp()
      try {
        await s.request(EDIT,{data:body(object,data),code:'reject',...extra})
      } catch (error) { throw new Error('Rejected edit failed: '+label,{cause:error}) }
      const after=await s.stamp()
      assert.deepEqual(after,before,label+' archived bytes, journal bytes and directory unchanged')
      assert.equal((await s.request('/api/version')).revision,revision,label+' revision unchanged')
      report.zeroWrite.push(label)
    }
    const transform={action:'transform',location:[.8,.7,.9]}
    const canParent={action:'parent',parent:PARENT_A,keepWorld:true}
    for (const [label,object,data,extra] of [
      ['missing token',T,transform,{auth:false,code:403}],
      ['foreign origin',T,transform,{sourceOrigin:'http://127.0.0.1:9',code:403}],
      ['missing origin',T,transform,{sourceOrigin:null,code:403}],
      ['wrong name','Missing Blueprint',transform],['wrong kind','Cube',transform],
      ['plain Empty',PARENT_A,transform],['unpacked external','Unpacked Blueprint',transform],
      ['constrained transform','Constrained Blueprint',transform],
      ['constrained parenting','Constrained Blueprint',canParent],
      ['pre-hidden transform',HIDE,transform],['pre-hidden parenting',HIDE,canParent],
      ['pre-selection-locked transform',LOCK,transform],['pre-selection-locked parenting',LOCK,canParent],
      ['globally hidden transform','Globally Hidden Blueprint',transform],
      ['unrecognized action',T,{action:'move',location:[1,2,3]}],
      ['no transform fields',T,{action:'transform'}],['null data',T,null],
      ['wrong location length',T,{action:'transform',location:[0,0,0,0]}],
      ['location strings',T,{action:'transform',location:[0,'1',0]}],
      ['oversized location',T,{action:'transform',location:[0,100000,0]}],
      ['zero scale',T,{action:'transform',scale:[1,0,1]}],
      ['non-unit quaternion',T,{action:'transform',rotation:[2,0,0,0]}],
      ['field injection',T,{...transform,filename:'/outside/file.png'}],
      ['no flag changes',T,{action:'flags'}],
      ['invalid flag array',T,{action:'flags',lockLocation:[true,false,0]}],
      ['invalid visibility boolean',T,{action:'visibility',hidden:'true'}],
      ['invalid keepWorld boolean',T,{action:'parent',parent:PARENT_A,keepWorld:1}],
      ['unknown parent',T,{...canParent,parent:'Missing Parent'}],
      ['self parent',T,{...canParent,parent:T}],
      ['immediate child cycle',T,{...canParent,parent:CHILD}],
      ['transitive child cycle',T,{...canParent,parent:GRANDCHILD}],
      ['singular parent',T,{...canParent,parent:'Singular Parent'}],
      ['wrong request object',null,transform],
      ['top-level extra field',T,transform,{data:{...body(T,transform),unexpected:true}}],
      ['initial flags no-op',T,{action:'flags',hideSelect:false}],
      ['initial visibility no-op',T,{action:'visibility',hidden:false}],
      ['initial parent no-op',T,{...canParent,parent:null}],
      ['dependency blocks local transform',DEPENDENCY,transform],
      ['dependency blocks world-changing local parenting',DEPENDENCY,{...canParent,keepWorld:false}],
      ['dependency blocks keep-world parenting',DEPENDENCY,canParent],
      ['reverse constraint cycle',DEPENDENCY,{...canParent,parent:FOLLOWER}],
      ['world unparent cannot change locked position',DETACH,{...canParent,parent:null}],
      ['quaternion authored W lock','Quaternion Locked W',{action:'transform',rotation:[0,1,0,0]}],
      ['locked Euler X','Euler Locked Rotation',{action:'transform',rotation:[1,0,0,0]}],
    ]) await reject(label,object,data,extra)

    for (let i=0;i<changes.length;i++) {
      const step=changes[i], old=revision
      const reply=await s.request(EDIT,{data:body(step.object,step.data)})
      assert.equal(reply.revision,++revision,step.label)
      const bytes=await s.download()
      assert.ok(!bytes.equals(archives.at(-1)),step.label+' writes confirmed native change')
      archives.push(bytes)
      const reopened=await inspect(bytes)
      nativeCompare(reopened,step.state,step.data.rotation?step.object:null,step.label)
      const meta=compareDescriptor(reply,reopened,step.object)
      assert.deepEqual(reply.referenceManagement,meta,step.label+' exact named receipt')
      assert.deepEqual(reopened.images,baseline.images,step.label+' images untouched')
      assert.deepEqual(reopened.layers['Independent Proof'],baseline.layers['Independent Proof'],
        step.label+' independent layer selection/hiding untouched')
      if (!meta.hidden) {
        const ob=reopened.objects[step.object]
        const image=reopened.images[ob.display.image]
        const route=CONTENT+'?'+new URLSearchParams({object:step.object,revision})
        const payload=await s.request(route)
        assert.equal(payload.object,step.object)
        assert.equal(payload.revision,revision)
        assert.equal(payload.mime,'image/png')
        assert.equal(digest(Buffer.from(payload.imageBase64,'base64')),image.packed[0].digest)
        report.packedReads++
      }
      if (i===0) {
        await reject('stale revision',T,transform,{data:body(T,transform,old),code:409})
        await reject('transform no-op',T,step.data)
      }
      if (step.label==='Native mixed axis locks') {
        await reject('changed locked location X',T,transform)
        await reject('changed locked Euler X',T,{action:'transform',rotation:[1,0,0,0]})
        await reject('changed locked scale X',T,{action:'transform',scale:[99,.95,1.71]})
      }
      if (step.label==='Lock reference selection') {
        await reject('selection lock prevents transforms',T,transform)
        await reject('selection lock prevents parenting',T,canParent)
      }
      if (step.label==='Hide on active view layer only') {
        await reject('active-layer hide prevents transforms',T,transform)
        await reject('active-layer hide prevents parenting',T,canParent)
        assert.equal(reopened.layers.ViewLayer.hidden[T],true)
        assert.equal(reopened.layers['Independent Proof'].hidden[T],true)
      }
      if (step.label==='Reveal exact named hidden reference') {
        assert.equal(reopened.layers.ViewLayer.hidden[T],false)
        assert.equal(reopened.layers['Independent Proof'].hidden[T],true)
      }
      if (step.label==='local-parent retains authored TRS under signed nonuniform parent') {
        await reject('sheared world cannot unparent atomically',T,{action:'parent',parent:null,keepWorld:true})
      }
      report.updates.push({label:step.label,object:step.object,revision,
        archiveDigest:digest(bytes),world:meta.matrixWorld,parent:meta.parent,hidden:meta.hidden,hideSelect:meta.hideSelect})
    }

    let stamp=await s.stamp()
    await stop(); s=await start(); report.restarts++
    assert.equal(s.initial.revision,revision)
    assert.deepEqual(await s.stamp(),stamp,'restart restores exact archive, history file and entries')
    for (let i=archives.length-2;i>=0;i--) {
      const reply=await s.request(EDIT,{data:{op:'undo',revision,object:null}})
      assert.equal(reply.revision,++revision)
      assert.deepEqual(await s.download(),archives[i],'undo exact Blender bytes '+i)
      report.undo++
    }
    // The native restart must also preserve the forward stack.
    stamp=await s.stamp()
    await stop(); s=await start(); report.restarts++
    assert.equal(s.initial.revision,revision)
    assert.deepEqual(await s.stamp(),stamp,'restart after undo restores exact bytes and forward history')
    for (let i=1;i<archives.length;i++) {
      const reply=await s.request(EDIT,{data:{op:'redo',revision,object:null}})
      assert.equal(reply.revision,++revision)
      assert.deepEqual(await s.download(),archives[i],'redo exact Blender bytes '+i)
      report.redo++
    }
    await stop(); s=await start(true)
    assert.notEqual(s.initial[FEATURE],true)
    assert.equal(s.initial.referenceImageEnabled,true,'REF-01 still enabled')
    assert.equal(s.initial.referenceViewportEnabled,true,'REF-02 still enabled')
    assert.equal(metadata(s.initial,T),null,'disabled omits management')
    await reject('feature disabled',T,transform)
    assert.deepEqual(await readFile(source),sourceBytes)
    for (const [name,bytes] of input) assert.deepEqual(await readFile(path.join(offline,name)),bytes)
    report.sourceAndOriginalsUntouched=true
    report.disabled=true
    await writeFile(path.join(temp,'result.json'),JSON.stringify(report,null,2)+'\n')
    console.log(JSON.stringify({...report,updates:report.updates.length,zeroWrite:report.zeroWrite.length}))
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

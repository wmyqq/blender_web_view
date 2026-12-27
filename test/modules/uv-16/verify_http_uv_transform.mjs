/** Independent real HTTP + native .blend reopen verification.
 *
 *   node test/modules/uv-16/verify_http_uv_transform.mjs --app /integrated/app
 *   node test/modules/uv-16/verify_http_uv_transform.mjs --app /integrated/app --evidence /tmp/uv16-evidence
 *
 * The app needs a built dist (npm run build) and the UV-16 production wiring.
 * Each run owns a disposable worker, original .blend and history directory.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, readFile, readdir, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const OP = 'uv_transform_selected'
const EPS = 2e-6
const keys = {G:'delta', R:'angle', S:'scale'}
const jsonFile = async file => JSON.parse(await readFile(file, 'utf8'))

if (!process.env.NODE_TEST_CONTEXT) await verify()

async function verify() {
  function arg(k) {
    const i = process.argv.indexOf('--' + k)
    return i >= 0 ? process.argv[i + 1] : null
  }
  const app = path.resolve(arg('app') || '.')
  const dir = arg('evidence') ? path.resolve(arg('evidence')) : await mkdtemp(path.join(tmpdir(), 'uv16-http-check-'))
  await mkdir(dir,{recursive:true})
  const script = fileURLToPath(new URL('./verify_native_uv_transform.py', import.meta.url))
  const blender = process.env.BLENDER_BIN || 'blender'
  let workerDir = await mkdtemp(path.join(dir, 'worker-'))
  let source = path.join(dir, 'uv16-source.blend')
  let workerHistory = path.join(workerDir, 'history.json')
  function runBlender(blendArgs, ...args) {
    return execFileSync(blender, [
      '--factory-startup','-b','-Y','-t','2',
      ...blendArgs,'--python-exit-code','13','--python',script,'--',...args
    ], {encoding:'utf8',timeout:60000})
  }
  const inspect = (name, flag='--inspect') => {
    const marker = 'UV16_HTTP_REOPEN '
    const line = runBlender([name],flag).split('\n').find(line=>line.startsWith(marker))
    assert.ok(line, 'missing Blender archive readback')
    return JSON.parse(line.slice(marker.length))
  }
  runBlender([], '--out-dir', dir)
  const native = await jsonFile(path.join(dir, 'uv16-native-oracle.json'))
  const srcBytes = await readFile(source)
  const original = inspect(source)
  let processHandle, stderr, origin, token, exit
  const start = async (target=original.object) => {
    const env = {...process.env, PORT:'0', MODELER_DATA:workerDir, BLEND_SOURCE:source, BLENDER_BIN:blender,
                 XDG_CONFIG_HOME:path.join(workerDir, 'xdg')}
    processHandle = spawn(process.execPath, ['server/index.mjs'], {cwd:app,env,stdio:['ignore','pipe','pipe']})
    stderr = ''
    exit = once(processHandle, 'exit')
    processHandle.stderr.on('data', chunk=>{stderr += chunk})
    origin = await new Promise((resolve,reject)=>{
      const timeout = setTimeout(()=>reject(Error('server startup deadline')),30000)
      let output = ''
      processHandle.stdout.on('data', chunk=>{
        output += chunk
        const match = output.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
        if(match) {clearTimeout(timeout);resolve(match[1])}
      })
      processHandle.once('error',e=>{clearTimeout(timeout);reject(e)})
      processHandle.once('exit',code=>{clearTimeout(timeout);reject(Error('server exited '+code))})
    })
    const initial = await state(target)
    assert.equal(typeof initial.token, 'string')
    token = initial.token
    return initial.revision
  }
  const stop = async () => {
    if(processHandle?.exitCode === null) processHandle.kill()
    await exit?.catch(()=>{})
  }
  const get = route => fetch(origin + route, {signal:AbortSignal.timeout(30000),headers:{connection:'close',...(token?{'x-modeler-token':token}:{})}})
  const state = async (target=original.object) => (await get('/api/state?object=' + encodeURIComponent(target))).json()
  const archived = async () => {
    const r = await get('/api/download')
    assert.equal(r.status, 200)
    return Buffer.from(await r.arrayBuffer())
  }
  const request = async (data, revision, { status=200, object=original.object, op=OP, withToken=true, route=(op===OP?'/api/uv-transform':'/api/edit') }={}) => {
    const r = await fetch(origin+route, {
      method:'POST', body:JSON.stringify({op,object,data,revision}), signal:AbortSignal.timeout(30000),
      headers:{origin,'content-type':'application/json',connection:'close',...(withToken?{'x-modeler-token':token}:{})}
    })
    const body = await r.json()
    assert.equal(r.status,status,JSON.stringify(body).slice(0,1000))
    if (status === 200) assert.equal(body.revision, revision+1, 'one write must advance once')
    else assert.equal(typeof body.error,'string')
    return body
  }
  const payload = t => ({
    uvMap:native.uvMap, kind:t.kind, pivot:t.pivot,
    corners:[...t.refs].reverse().map(([face,corner])=>({face,corner})),
    [keys[t.kind]]:t.value,
  })
  const checkedFetch = async (revision, archiveState) => {
    const qs = new URLSearchParams({object:original.object,map:native.uvMap,revision:String(revision),pins:'1'})
    const r = await get('/api/uv?' + qs)
    const uv = await r.json()
    assert.equal(r.status,200,JSON.stringify(uv).slice(0,500))
    assert.equal(uv.revision,revision)
    assert.equal(uv.map,native.uvMap)
    const expected = archiveState.invariants.faces.flatMap((f,id)=>{
      if (f[3]) return [] // original Blender face.hide, not an implicitly removed UV corner
      return [{id,uv:f[1].map(i=>archiveState.coordinates[i]),pinned:f[1].map(i=>archiveState.invariants.flags['.pn.'+native.uvMap][i])}]
    })
    assert.deepEqual(uv.faces,expected,'API layout/pin readback diverged from actual archive')
  }
  const evidence = []
  try {
    let version = await start()
    const baseBytes = await archived()
    const initialArchive = path.join(dir,'uv16-initial-checkpoint.blend')
    await writeFile(initialArchive,baseBytes)
    assert.deepEqual(inspect(initialArchive),original,'worker startup changed source data')
    await checkedFetch(version,original)
    const first = payload(native.cases[0])
    const historyBefore = await readFile(workerHistory)
    const filesBefore = await readdir(workerDir)
    const invalid = [
      ['stale revision first',first,{status:409},version+1],
      ['request without auth',first,{status:403,withToken:false}],
      ['different operation on dedicated route',{}, {status:400,op:'undo',route:'/api/uv-transform'}],
      ['wrong object',first,{status:422,object:'Does not exist'}],
      ['missing map',{...first,uvMap:'Wrong Map'},{status:422}],
      ['inactive map',{...first,uvMap:'UV Untouched'},{status:422}],
      ['absent corners',{...first,corners:[]},{status:422}],
      ['duplicate refs',{...first,corners:[first.corners[0],first.corners[0]]},{status:422}],
      ['out-of-range face',{...first,corners:[{face:999,corner:0}]},{status:422}],
      ['out-of-range corner',{...first,corners:[{face:0,corner:4}]},{status:422}],
      ['hide flag; valid corner before invalid',{...first,corners:[...first.corners,{face:4,corner:0}]},{status:422}],
      ['nonintegral face id',{...first,corners:[{face:0.5,corner:1}]},{status:422}],
      ['boolean corner id',{...first,corners:[{face:0,corner:true}]},{status:422}],
      ['numeric string offset',{...first,delta:[.1,'1.5']},{status:422}],
      ['non-number offset',{...first,delta:[.1,null]},{status:422}],
      ['bad pivot even when G',{...first,pivot:[0]},{status:422}],
      ['wrong typed kind field',{...first,angle:1},{status:422}],
      ['unsupported kind',{...first,kind:'M'},{status:422}],
      ['coordinate bound overflow',{...first,delta:[1e38,0]},{status:422}],
      ['noop G',{...first,delta:[0,0]},{status:422}],
      ['noop R',{...payload(native.cases.find(c=>c.kind==='R')),angle:0},{status:422}],
      ['noop S',{...payload(native.cases.find(c=>c.kind==='S')),scale:[1,1]},{status:422}],
    ]
    for(const [label,data,options,revision=version] of invalid) {
      try{
        await request(data,revision,options)
        assert.deepEqual(await archived(),baseBytes,'invalid input changed archive bytes')
        assert.deepEqual(await readFile(workerHistory),historyBefore,'invalid input changed the history journal')
        assert.deepEqual(await readdir(workerDir),filesBefore,'invalid input left output artifacts')
        assert.equal((await state()).revision,version,'invalid input changed revision')
      }catch(error){throw new Error(label,{cause:error})}
    }
    console.log('PASS',invalid.length,'unauthorized, stale and invalid web requests; no archive/version/journal/files')

    for (const [i,caseData] of native.cases.entries()) {
      const previousRevision = version
      await request(payload(caseData),version++)
      const saved = await archived()
      assert.notDeepEqual(saved,baseBytes,'valid operation must save')
      const out = path.join(dir,'uv16-http-applied-' + (i+1) + '.blend')
      await writeFile(out,saved)
      const reopened = inspect(out)
      assert.deepEqual(reopened.invariants,original.invariants,caseData.label+' changed native invariants')
      assert.equal(reopened.coordinates.length,original.coordinates.length)
      let error = 0
      const changeSet = new Set(caseData.ids)
      for(const [i,uv] of reopened.coordinates.entries()) {
        if(!changeSet.has(i))assert.deepEqual(uv,original.coordinates[i],caseData.label+' touched unselected corners')
        else assert.notDeepEqual(uv,original.coordinates[i],caseData.label+' missed a selected point')
        error = Math.max(error,...uv.map((x,j)=>Math.abs(x-caseData.coordinates[i][j])))
      }
      assert.ok(error <= EPS, caseData.label+' max UV Editor oracle delta '+error)
      await checkedFetch(version,reopened)
      const afterJournal = await readFile(workerHistory)
      // Conflicting retry must neither apply the transform again nor change
      // what's downloaded and recorded even if the worker remains running.
      await request(payload(caseData),previousRevision,{status:409})
      assert.deepEqual(await archived(),saved)
      assert.deepEqual(await readFile(workerHistory),afterJournal)
      await request({},version++,{op:'undo'})
      assert.deepEqual(await archived(),baseBytes,'undo was not byte-exact')
      assert.deepEqual(await readFile(source),srcBytes,'source .blend file was mutated')
      evidence.push({label:caseData.label,mode:caseData.mode,kind:caseData.kind,
                     cornerCount:changeSet.size,error,appliedRevision:previousRevision+1,undoRevision:version})
      console.log('PASS HTTP save, native Blender reopen, exact corner invariants & byte-exact undo', caseData.label,'delta',error)
    }
    await request(payload(native.cases[3]),version++)
    const preRestart = await archived()
    await stop()
    assert.equal(await start(),version,'worker restart forgot version')
    assert.deepEqual(await archived(),preRestart,'restart did not load confirmed archive')
    await request({},version++,{op:'undo'})
    assert.deepEqual(await archived(),baseBytes,'undo after server restart did not restore bytes')
    console.log('PASS saved archive and Undo survive new server/worker process')
    await stop()
    token = null
    runBlender([], '--make-large', '--out-dir', dir)
    const large = await jsonFile(path.join(dir, 'uv16-large-oracle.json'))
    source = path.join(dir, 'uv16-large-source.blend')
    workerDir = await mkdtemp(path.join(dir,'worker-large-'))
    workerHistory = path.join(workerDir,'history.json')
    const largeVersion = await start(large.object)
    const largeBytes = await archived(), initialLarge = inspect(source,'--inspect-large')
    const largeHistory = await readFile(workerHistory)
    const data = {uvMap:large.uvMap,kind:'G',delta:large.delta,pivot:[0,0],
                  corners:Array.from({length:large.faces*4},(_,i)=>({face:i>>2,corner:i%4}))}
    const serializedBytes = Buffer.byteLength(JSON.stringify({op:OP,object:large.object,data,revision:largeVersion}))
    assert.ok(serializedBytes>65536 && serializedBytes<=4*1024*1024)
    await request(data,largeVersion,{status:413,object:large.object,route:'/api/edit'})
    assert.deepEqual(await archived(),largeBytes,'oversized legacy request changed the archive')
    assert.deepEqual(await readFile(workerHistory),largeHistory,'oversized legacy request changed the journal')
    await request(data,largeVersion,{object:large.object})
    const savedLarge = path.join(dir,'uv16-large-applied.blend')
    await writeFile(savedLarge,await archived())
    const expectedLarge = {...initialLarge,coordinates:large.coordinates}
    assert.deepEqual(inspect(savedLarge,'--inspect-large'),expectedLarge,'large single-transaction native UV island delta')
    await request({},largeVersion+1,{op:'undo',object:large.object})
    assert.deepEqual(await archived(),largeBytes,'large island undo was not byte exact')
    console.log('PASS one atomic large UV island (>64 KiB) transform, native oracle, legacy 413 & byte-exact undo',data.corners.length,serializedBytes)
    await writeFile(path.join(dir,'uv16-http-evidence.json'),JSON.stringify({blender:native.blender,invalid:invalid.length,evidence,workerRestart:true,largeIsland:{corners:data.corners.length,serializedBytes}},null,2)+'\n')
    console.log('PASS',evidence.length,'actual HTTP operations compared to native Blender UV Editor;',dir)
  } catch (error) {
    if (stderr) console.error(stderr.slice(-5000))
    throw error
  } finally {
    await stop()
  }
}

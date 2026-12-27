/** Real HTTP + independent Blender native REF-01 acceptance.
 *
 * node test/modules/ref-01/verify_http_reference_image.mjs --app /integrated/checkout
 *   [--evidence /review/directory]
 *
 * The app must already have the REF-01 CORE test wiring and a built dist.
 * BLENDER_BIN may select a different executable; native default assertions
 * below distinguish 4.3.2 observed behavior from newer unverified versions.
 */
import assert from 'node:assert/strict'
import {execFileSync, spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {request as httpRequest} from 'node:http'
import {crc32} from 'node:zlib'
import {access, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const SCRIPT = fileURLToPath(new URL('./verify_native_reference_image.py', import.meta.url))
const CREATE_OP = 'reference_image_create'
const UPDATE_OP = 'reference_image_update'
const ROUTE = '/api/reference-image'
const CONTENT_ROUTE = '/api/reference-image-content'
const EPSILON = 2e-6
const AUTH_TIMEOUT = 45000
const BYTE_CAP = 12 * 1024 * 1024
const DISABLED_ENV = 'MODELER_DISABLE_REFERENCE_IMAGE'

if (!process.env.NODE_TEST_CONTEXT) await run()

function digest(bytes) { return createHash('sha256').update(bytes).digest('hex') }
function approx(actual, expected, where = 'result') {
  if (typeof expected === 'number') {
    assert.ok(typeof actual === 'number' && Number.isFinite(actual)
      && Math.abs(actual - expected) <= EPSILON, `${where}: ${actual} ≠ ${expected}`)
  } else if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), where)
    assert.equal(actual.length, expected.length, where + ': length')
    expected.forEach((item, i) => approx(actual[i], item, `${where}[${i}]`))
  } else if (expected && typeof expected === 'object') {
    assert.ok(actual && typeof actual === 'object', where)
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), where + ': keys')
    for (const prop of Object.keys(expected)) approx(actual[prop], expected[prop], where + '.' + prop)
  } else assert.equal(actual, expected, where)
}

function cleanCreatedPaths(actual, oracle, filename) {
  // Native operator oracle was deliberately loaded from a separate input
  // directory. Creation must instead store a contained, image-only logical
  // reference, never a path to original or transient upload bytes.
  const actualImage = actual.image
  const fmt = oracle.image.format === 'PNG' ? 'png' : 'jpg'
  const logical = `//references/reference-${oracle.image.packed.sha256}.${fmt}`
  assert.equal(actualImage.filepath, logical, 'native logical image filepath')
  assert.deepEqual(actualImage.packed.filepaths, [logical], 'packed file logical filepath')
  const {name, filepath, packed, ...rest} = actualImage
  const {filepaths, ...packedData} = packed
  const {name: ignored, filepath: nativePath, packed: expectedPacked, ...expectedRest} = oracle.image
  const {filepaths: nativePackedPaths, ...expectedPackedData} = expectedPacked
  assert.ok(name === filename || name.startsWith(filename + '.'), 'native Image datablock name')
  approx(rest, expectedRest, 'created image pixels and dimensions')
  approx(packedData, expectedPackedData, 'created packed-byte digest')
  const {image: unused, ...actualEmpty} = actual
  const {image: unused2, ...expectedEmpty} = oracle
  approx(actualEmpty, expectedEmpty, 'native Image Empty fields and pose')
}

function metadata(snapshot, object) {
  const found = snapshot.objects.find(item => item.name === object)
  assert.ok(found, 'object not described by snapshot: ' + object)
  return found.inspection?.referenceImage ?? null
}
function metadataMatches(meta, native, expectation) {
  assert.ok(meta, `missing metadata: ${expectation.object}`)
  const expected = {
    name: expectation.object, imageName: native.image.name, dimensions: native.image.dimensions,
    packed: !!native.image.packed, displaySize: native.displaySize, opacity: native.color[3],
    kind: expectation.kind, format: native.image.format, mime: native.image.format === 'JPEG'
      ? 'image/jpeg' : 'image/png',
    useAlpha: native.useAlpha, depth: native.depth, side: native.side,
    showPerspective: native.perspective, showOrthographic: native.orthographic,
    onlyAxisAligned: native.axisOnly, offset: native.offset,
    editable: expectation.editable ?? true,
  }
  approx(Object.fromEntries(Object.keys(expected).map(key => [key, meta[key]])), expected, 'HTTP metadata')
  assert.ok(!Object.keys(meta).some(key => /path|base64|bytes/i.test(key)), 'snapshot must not disclose paths or bytes')
}

async function run() {
  const value = key => process.argv.includes(key) ? process.argv[process.argv.indexOf(key) + 1] : null
  const app = path.resolve(value('--app') || '.')
  const evidence = value('--evidence') && path.resolve(value('--evidence'))
  if (evidence) await mkdir(evidence, {recursive: true})
  const work = await mkdtemp(path.join(evidence || tmpdir(), 'ref01-http-'))
  const input = path.join(work, 'original-images'), sealed = path.join(work, 'offline-originals')
  const source = path.join(work, 'source.blend'), portable = path.join(work, 'portable-copy')
  const oraclePath = path.join(work, 'direct-native-oracle.json')
  const archive = path.join(work, 'archive'), config = path.join(work, 'blender-config')
  const binValue = process.env.BLENDER_BIN || 'blender'
  const blender = /[\\/]/.test(binValue) ? path.resolve(binValue) : binValue
  const result = {blender:null, creates:[], updates:[], zeroWrite:[], undo:0, redo:0,
    portablePackedReopen:false, exactSourceAndInputs:false, restarts:0, packedRead:0}
  let child, exited, failureLog = ''
  async function stop() {
    if (!child) return
    const p = child
    if (p.exitCode === null && p.signalCode === null) p.kill()
    const timer = setTimeout(() => p.kill('SIGKILL'), 6000)
    try { await exited } finally { clearTimeout(timer); child = null }
  }
  function native(args, blend = null, cwd = work) {
    const command = ['-b', '-t', '2', '--factory-startup', '-Y',
      ...(blend ? [blend] : []), '--python-exit-code', '13', '--python', SCRIPT, '--', ...args]
    return execFileSync(blender, command, {cwd, timeout:60000, encoding:'utf8',
      env:{...process.env, BLENDER_USER_CONFIG:config}})
  }
  let inspections = 0
  async function inspect(bytes) {
    const current = path.join(portable, 'portable.blend')
    const report = path.join(work, 'reopen-' + ++inspections + '.json')
    await writeFile(current, bytes)
    assert.deepEqual(await readdir(portable), ['portable.blend'], 'portable folder contains just .blend')
    await assert.rejects(access(input), {code:'ENOENT'}, 'original image directory must be offline')
    native(['inspect', report], current, portable)
    return JSON.parse(await readFile(report, 'utf8'))
  }
  async function start(disabled = false) {
    const env = {...process.env, BLEND_SOURCE:source, BLENDER_BIN:blender, BLENDER_USER_CONFIG:config,
      MODELER_DATA:archive, PORT:'0'}
    delete env[DISABLED_ENV]
    if (disabled) env[DISABLED_ENV] = '1'
    child = spawn(process.execPath, ['server/index.mjs'], {cwd:app, env, stdio:['ignore','pipe','pipe']})
    exited = once(child, 'exit')
    // Ensure an early synchronous spawn error is reported by the startup waiter.
    exited.catch(()=>{})
    failureLog = ''
    child.stderr.on('data', chunk => { failureLog = (failureLog + chunk).slice(-5000) })
    const origin = await new Promise((resolve,reject) => {
      let lines = ''
      const timer = setTimeout(() => reject(Error('server start deadline: ' + failureLog)), AUTH_TIMEOUT)
      child.stdout.on('data', chunk => {
        lines = (lines + chunk).slice(-4000)
        const match = lines.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
        if (match) {clearTimeout(timer);resolve(match[1])}
      })
      child.once('error', error => {clearTimeout(timer);reject(error)})
      child.once('exit', code => {clearTimeout(timer);reject(Error('server exit ' + code + ': ' + failureLog))})
    })
    let token
    async function request(route,{raw, json, method, code=200, binary=false,
      auth=true, originHeader=origin, mime, withHeaders=false, declaredBytes, extra={}} = {}) {
      const body = json === undefined ? raw : JSON.stringify(json)
      const requestMethod = method || (body === undefined && declaredBytes===undefined ? 'GET' : 'POST')
      const headers = {connection:'close', ...extra}
      if (token && auth) headers['x-modeler-token'] = token
      if (originHeader !== null && (requestMethod !== 'GET' || originHeader !== origin)) headers.origin = originHeader
      if (body !== undefined || declaredBytes!==undefined) headers['content-type'] = mime || (json === undefined
        ? 'application/octet-stream' : 'application/json')
      let r
      if (declaredBytes!==undefined) {
        // Send just oversized headers; a compliant server can reply before
        // consuming any body, which makes fetch's ongoing write fail EPIPE.
        r = await new Promise((resolve,reject)=>{
          const req=httpRequest(origin+route,{method:requestMethod,
            headers:{...headers,'content-length':declaredBytes},signal:AbortSignal.timeout(AUTH_TIMEOUT)},res=>{
            const parts=[]
            res.on('data',part=>parts.push(part))
            res.on('error',reject)
            res.on('end',()=>{
              const value=Buffer.concat(parts)
              resolve({status:res.statusCode,ok:res.statusCode<400,
                headers:{get:k=>res.headers[k]},arrayBuffer:async()=>value})
              req.destroy()
            })
          })
          req.on('error',reject)
          req.flushHeaders()
        })
      } else r = await fetch(origin + route, {method:requestMethod, body, headers,
        signal:AbortSignal.timeout(AUTH_TIMEOUT), redirect:'error'})
      const data = Buffer.from(await r.arrayBuffer())
      if (code === 'reject') assert.ok(r.status >= 400 && r.status < 500,
        `${route}: rejected request status ${r.status}; ${data.toString().slice(0,300)}`)
      else if (Array.isArray(code)) assert.ok(code.includes(r.status),
        `${route}: expected one of ${code}, got ${r.status}; ${data.toString().slice(0,300)}`)
      else assert.equal(r.status, code, `${route}: ${data.toString().slice(0,300)}`)
      if (binary && r.ok) return {body:data,type:r.headers.get('content-type'),cache:r.headers.get('cache-control')}
      const parsed = JSON.parse(data.toString('utf8'))
      if (!r.ok) assert.equal(typeof parsed.error, 'string')
      return withHeaders || Array.isArray(code)
        ? {status:r.status,value:parsed,cache:r.headers.get('cache-control')} : parsed
    }
    const initial = await request('/api/state')
    token = initial.token
    assert.equal(typeof token, 'string', 'backend auth token')
    const download = async () => (await request('/api/download', {binary:true})).body
    const stamp = async () => {
      const [bytes,journal,files] = await Promise.all([
        download(),readFile(path.join(archive,'history.json')),readdir(archive),
      ])
      return {bytes,journal,files:files.sort()}
    }
    return {initial,request,download,stamp}
  }
  function targetRoute(filters, route=ROUTE) {
    return route + '?' + new URLSearchParams(filters)
  }
  function sameJournal(before, after, label) {
    assert.ok(before.bytes.equals(after.bytes), label + ': archive bytes changed')
    assert.ok(before.journal.equals(after.journal), label + ': journal changed')
    assert.deepEqual(after.files, before.files, label + ': stray version or upload')
  }

  try {
    await mkdir(portable)
    native(['create', input, source])
    native(['oracle', input, oraclePath], source)
    const oracle = JSON.parse(await readFile(oraclePath,'utf8'))
    result.blender = oracle.baseline.blender
    const originalProject = await readFile(source)
    const images = new Map(await Promise.all((await readdir(input)).map(async name => [
      name,await readFile(path.join(input,name)),
    ])))
    // Neither the temp working .blend nor the archive can find the original
    // upload files: supplied bytes go through actual HTTP; native reopens get
    // just the downloaded project in a fresh directory.
    await rename(input, sealed)
    let s = await start()
    assert.equal(s.initial.referenceImageEnabled, true)
    let rev = s.initial.revision
    const baseline = await inspect(await s.download())
    approx(baseline.mesh, oracle.baseline.mesh, 'original mesh geometry and UV')
    approx(baseline.cursor, oracle.baseline.cursor, 'original cursor')
    assert.equal(baseline.active, 'Cube')
    assert.equal(metadata(s.initial,'Ordinary Empty'),null)
    assert.equal(metadata(s.initial,'Unpacked Native')?.editable,false)
    assert.equal(metadata(s.initial,'Unpacked Native')?.dimensions,null, 'external path must not decode')
    assert.equal(metadata(s.initial,'Locked Packed')?.editable,false)
    assert.equal(metadata(s.initial,'Hidden Packed')?.editable,false)
    metadataMatches(metadata(s.initial,'Existing Packed'),baseline.imageEmpties['Existing Packed'],{
      object:'Existing Packed',kind:'BACKGROUND',
    })
    const versions = [await s.download()]
    const first = oracle.creates[0]
    const validCreate = (overrides = {}) => targetRoute({
      revision:rev,filename:first.filename,displaySize:first.size,opacity:first.opacity,
      kind:first.kind,...overrides,
    })
    const invalid = async (label, route, options) => {
      const before = await s.stamp()
      try { await s.request(route,options) } catch(error) {
        throw new Error('rejection case failed: '+label,{cause:error})
      }
      sameJournal(before,await s.stamp(),label)
      assert.equal((await s.request('/api/version')).revision,rev,label + ': revision')
      result.zeroWrite.push(label)
    }
    const png = images.get(first.filename)
    const jpg = images.get(oracle.creates[1].filename)
    const raw = {raw:png,code:'reject'}
    const widePng = Buffer.from(png)
    widePng.writeUInt32BE(8193,16)
    widePng.writeUInt32BE(crc32(widePng.subarray(12,29)),29)
    const damagedCrc = Buffer.from(png)
    damagedCrc[29] ^= 1
    for (const [label,route,options] of [
      ['no token',validCreate(),{...raw,auth:false,code:403}],
      ['wrong origin',validCreate(),{...raw,originHeader:'http://localhost:1',code:403}],
      ['missing origin',validCreate(),{...raw,originHeader:null,code:403}],
      ['wrong input type',validCreate(),{...raw,mime:'image/png',code:403}],
      ['stale revision',validCreate({revision:rev+1}),{...raw,code:409}],
      ['duplicate query field',validCreate()+'&opacity=1',raw],
      ['foreign query field',validCreate()+'&extra=yes',raw],
      ['no filename',validCreate({filename:''}),raw],
      ['parent traversal filename',validCreate({filename:'../not-a-basename.png'}),raw],
      ['Windows path filename',validCreate({filename:'C:\\fake\\local.png'}),raw],
      ['URL-like filename',validCreate({filename:'https://fixture.invalid/image.png'}),raw],
      ['control filename',validCreate({filename:'bad\0name.png'}),raw],
      ['extension versus signature',validCreate({filename:'wrong.jpeg'}),raw],
      ['not allowed format',validCreate({filename:'local.bmp'}),raw],
      ['bad native kind',validCreate({kind:'OTHER'}),raw],
      ['bad opacity',validCreate({opacity:'1.05'}),raw],
      ['bad size',validCreate({displaySize:'0'}),raw],
      ['nonfinite opacity',validCreate({opacity:'NaN'}),raw],
      ['invalid payload',validCreate(),{...raw,raw:Buffer.from('this is not an image')}],
      ['PNG width outside bound',validCreate(),{...raw,raw:widePng}],
      ['corrupt PNG CRC',validCreate(),{...raw,raw:damagedCrc}],
      ['truncated PNG',validCreate(),{...raw,raw:png.subarray(0,png.length-12)}],
      ['truncated JPEG',validCreate({filename:'small.jpg'}),{...raw,raw:jpg.subarray(0,jpg.length-2)}],
      ['oversize bytes',validCreate(),{declaredBytes:BYTE_CAP+1,code:413}],
    ]) await invalid(label,route,options)

    // The raw upload route is the only externally exposed ingress for create.
    const edit = (object, data, op=UPDATE_OP, revision=rev) => ({op,object,revision,data})
    await invalid('create via ordinary edit JSON','/api/edit',{code:'reject',json:edit(null,{
      filename:first.filename,displaySize:first.size,opacity:first.opacity,kind:first.kind,imageBase64:png.toString('base64'),
    },CREATE_OP)})
    let n = await inspect(versions.at(-1))
    const created = new Set()
    async function confirmMutation(receipt) {
      assert.equal(receipt.revision,++rev,'one confirmed revision')
      const committed = await s.stamp()
      assert.equal(JSON.parse(committed.journal).entries.length,versions.length+1,'one archive checkpoint')
      versions.push(committed.bytes)
      const next = await inspect(committed.bytes)
      assert.deepEqual(next.mesh,n.mesh,'target action must not change existing mesh or UV')
      assert.deepEqual(next.cursor,n.cursor,'cursor location must not change')
      assert.deepEqual(next.cursorRotation,n.cursorRotation,'cursor rotation must not change')
      return next
    }
    async function packedRead(receipt, bytes) {
      const route = targetRoute({object:receipt.name,revision:rev},CONTENT_ROUTE)
      const out = await s.request(route,{withHeaders:true})
      assert.deepEqual(Object.keys(out.value).sort(),['imageBase64','mime','object','revision'],'packed source envelope')
      const decoded = Buffer.from(out.value.imageBase64,'base64')
      assert.equal(out.value.imageBase64,decoded.toString('base64'),'packed source bounded canonical base64')
      assert.ok(decoded.equals(bytes),'GET packed source must equal uploaded image bytes')
      assert.equal(out.value.mime,receipt.mime,'GET packed source MIME')
      assert.equal(out.value.object,receipt.name,'GET packed source object')
      assert.equal(out.value.revision,rev,'GET packed source revision')
      assert.match(out.cache || '',/no-store/,'packed source is not cached across project revisions')
      result.packedRead++
    }
    for (const [caseIndex,item] of oracle.creates.entries()) {
      const route = targetRoute({revision:rev,filename:item.filename,displaySize:item.size,
        opacity:item.opacity,kind:item.kind})
      let receipt
      if (caseIndex === 2) {
        const pair = await Promise.all([0,1].map(()=>s.request(route,{
          raw:images.get(item.filename),code:[200,409],
        })))
        assert.deepEqual(pair.map(x=>x.status).sort(),[200,409],'simultaneous same-revision upload fence')
        receipt = pair.find(x=>x.status===200).value
        result.zeroWrite.push('concurrent same-revision loser')
      } else receipt = await s.request(route,{raw:images.get(item.filename)})
      const meta = receipt.referenceImage
      assert.ok(meta?.name,'create returns a reference-image receipt')
      const stem = item.filename.replace(/\.[^.]+$/,'')
      assert.ok(meta.name === stem || meta.name.startsWith(stem+'.'),'object has native filename-based name')
      assert.ok(!created.has(meta.name),'duplicate upload must not replace an existing reference object')
      created.add(meta.name)
      const next = await confirmMutation(receipt)
      const captured = next.imageEmpties[meta.name]
      assert.ok(captured,'one new native Image Empty after reopen')
      assert.equal(Object.keys(next.imageEmpties).length,Object.keys(n.imageEmpties).length+1)
      assert.equal(Object.keys(next.objects).length,Object.keys(n.objects).length+1)
      assert.equal(next.sceneImages.length,n.sceneImages.length+1)
      for (const [name,old] of Object.entries(n.objects)) approx(next.objects[name],old,'unrelated object '+name)
      for (const [name,old] of Object.entries(n.imageEmpties)) approx(next.imageEmpties[name],old,'unrelated image '+name)
      cleanCreatedPaths(captured,item.native,item.filename)
      assert.equal(captured.image.packed.sha256,digest(images.get(item.filename)),'packed source SHA matches upload')
      assert.deepEqual(next.selected,[meta.name],'native newly added Image Empty selected')
      assert.equal(next.active,meta.name,'native newly added Image Empty active')
      assert.deepEqual(receipt.objectSelection,{active:meta.name,selected:[meta.name]},'browser snapshot native active selection')
      metadataMatches(meta,captured,{object:meta.name,kind:item.kind})
      metadataMatches(metadata(await s.request('/api/state'),meta.name),captured,{object:meta.name,kind:item.kind})
      await packedRead(meta,images.get(item.filename))
      result.creates.push({object:meta.name,kind:item.kind,format:meta.format,dimensions:meta.dimensions,
        packedBytes:captured.image.packed.size,sha256:captured.image.packed.sha256,
        opacity:meta.opacity,displaySize:meta.displaySize,depth:meta.depth,side:meta.side})
      n = next
    }
    const changes = {displaySize:3.75,opacity:.43}
    for (const [label,opts] of [
      ['wrong target type',{json:edit('Ordinary Empty',changes),code:'reject'}],
      ['mesh target',{json:edit('Cube',changes),code:'reject'}],
      ['hidden target',{json:edit('Hidden Packed',changes),code:'reject'}],
      ['locked target',{json:edit('Locked Packed',changes),code:'reject'}],
      ['unpacked target',{json:edit('Unpacked Native',changes),code:'reject'}],
      ['missing target',{json:edit('Missing Ref',changes),code:'reject'}],
      ['bad opacity update',{json:edit('Existing Packed',{...changes,opacity:1.1}),code:'reject'}],
      ['extra update field',{json:edit('Existing Packed',{...changes,replace:true}),code:'reject'}],
      ['stale update',{json:edit('Existing Packed',changes,UPDATE_OP,rev-1),code:409}],
    ]) await invalid(label,'/api/edit',opts)
    for (const item of oracle.updates) {
      const args = {displaySize:item.size,opacity:item.opacity}
      const receipt = await s.request('/api/edit',{json:edit(item.object,args)})
      const next = await confirmMutation(receipt)
      const captured = next.imageEmpties[item.object]
      const oracleUpdate = structuredClone(item.native)
      // Relative path spelling was remapped by the initial archive copy.
      // The update must retain this existing path, not the original spelling.
      oracleUpdate.image.filepath = n.imageEmpties[item.object].image.filepath
      oracleUpdate.image.packed.filepaths = n.imageEmpties[item.object].image.packed.filepaths
      approx(captured,oracleUpdate,'native existing Empty size/opacity update')
      approx(next.objects,n.objects,'update does not move object transforms')
      approx(next.sceneImages,n.sceneImages,'update does not duplicate images')
      assert.deepEqual(next.selected,n.selected,'update preserves selection')
      assert.equal(next.active,n.active,'update preserves active object')
      assert.deepEqual(receipt.objectSelection,{active:n.active,selected:n.selected},'HTTP update preserves native selection')
      for (const [name,old] of Object.entries(n.imageEmpties))
        if (name !== item.object) approx(next.imageEmpties[name],old,'untouched Image Empty '+name)
      metadataMatches(receipt.referenceImage,captured,{object:item.object,kind:'BACKGROUND'})
      await packedRead(receipt.referenceImage,images.get(item.filename))
      result.updates.push({object:item.object,opacity:captured.color[3],displaySize:captured.displaySize,
        exactPackedUnchanged:true,authoredOffsetAndTransformPreserved:true})
      n = next
      await invalid('no-op update '+item.object+' at opacity '+item.opacity,'/api/edit',{json:edit(item.object,args),code:'reject'})
    }
    const readRoute = targetRoute({object:[...created][0],revision:rev},CONTENT_ROUTE)
    for (const [label,route,opts] of [
      ['packed GET no token',readRoute,{auth:false,code:403}],
      ['packed GET wrong origin',readRoute,{originHeader:'http://localhost:1',code:403}],
      ['packed GET stale revision',targetRoute({object:[...created][0],revision:rev-1},CONTENT_ROUTE),{code:409}],
      ['packed GET invalid target',targetRoute({object:'Ordinary Empty',revision:rev},CONTENT_ROUTE),{code:'reject'}],
      ['packed GET unpacked target',targetRoute({object:'Unpacked Native',revision:rev},CONTENT_ROUTE),{code:'reject'}],
    ]) await invalid(label,route,opts)

    for (let i=versions.length-2;i>=0;i--) {
      const receipt = await s.request('/api/edit',{json:edit(null,{},'undo')})
      assert.equal(receipt.revision,++rev)
      assert.ok((await s.download()).equals(versions[i]),'byte-exact Undo archive')
      result.undo++
    }
    for (let i=1;i<versions.length;i++) {
      const receipt = await s.request('/api/edit',{json:edit(null,{},'redo')})
      assert.equal(receipt.revision,++rev)
      assert.ok((await s.download()).equals(versions[i]),'byte-exact Redo archive')
      result.redo++
    }
    await stop()
    s = await start()
    assert.equal(s.initial.revision,rev)
    assert.ok((await s.download()).equals(versions.at(-1)),'restart exact archive selection')
    for (const item of result.creates) await packedRead(metadata(s.initial,item.object),images.get(
      oracle.creates.find(x=>x.native.image.packed.sha256===item.sha256).filename))
    approx(await inspect(await s.download()),n,'byte-exact restarted project native read')
    result.restarts++
    await stop()
    s = await start(true)
    assert.ok(s.initial.referenceImageEnabled !== true,'feature disabled snapshot')
    const beforeDisabled = await s.stamp()
    await s.request(validCreate(),{...raw,code:'reject'})
    await s.request('/api/edit',{json:edit('Existing Packed',changes),code:'reject'})
    await s.request(readRoute,{code:'reject'})
    sameJournal(beforeDisabled,await s.stamp(),'feature disabled')
    result.zeroWrite.push('disabled create','disabled update','disabled packed GET')
    assert.ok((await readFile(source)).equals(originalProject),'source project unchanged')
    for (const [filename, bytes] of images)
      assert.ok((await readFile(path.join(sealed,filename))).equals(bytes),'source image unchanged: '+filename)
    result.portablePackedReopen = result.exactSourceAndInputs = true
    if (evidence) await writeFile(path.join(work,'result.json'),JSON.stringify(result,null,2)+'\n')
    console.log(JSON.stringify(result,null,2))
  } catch (error) {
    if (failureLog) console.error(failureLog)
    if (evidence) console.error('REF-01 verifier evidence folder:',work)
    throw error
  } finally {
    await stop()
    if (!evidence) await rm(work,{recursive:true,force:true})
  }
}

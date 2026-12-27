/** Real IO-01 backend integration against an otherwise untouched archive.
 * npm run build  # in the integrated app, once
 * node test/modules/io-01/verify_http_gltf_export.mjs --app /path/to/integrated/app [--evidence /tmp/io01]
 * Explicit CLI only; default Node discovery never starts Blender.
 */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const fixture = fileURLToPath(new URL('./verify_native_gltf_export.py', import.meta.url))
const route = '/api/export-gltf'
const childName = '选择纹理 Child'
const parentName = 'Fixture Parent'
const decoyName = 'SavedSelectionDecoy'
const cameraName = 'Fixture Camera'
const lightName = 'Fixture Light'
const otherSceneName = 'OtherSceneSentinel'
const crossParentName = 'Foreign Scene Parent Mesh'
const crossChildName = 'Active Cross-Scene Child'
const hashes = bytes => createHash('sha256').update(bytes).digest('hex')
const ordered = strings => [...strings].sort()
const argsValue = key => {
  const i = process.argv.indexOf(key)
  return i < 0 ? null : process.argv[i + 1]
}

if (!process.env.NODE_TEST_CONTEXT) await run()

async function run(){
  const app = path.resolve(argsValue('--app') || '.')
  const evidence = argsValue('--evidence')
  if (evidence) await mkdir(path.resolve(evidence), {recursive:true})
  const temp = await mkdtemp(path.join(evidence ? path.resolve(evidence) : tmpdir(), 'io01-native-http-'))
  const source = path.join(temp,'source.blend'), archive = path.join(temp,'archive')
  const userConfig = path.join(temp,'native-config'), runtimeTemp = path.join(temp,'server-temp')
  await mkdir(runtimeTemp)
  const verbose = process.env.IO01_TEST_VERBOSE === '1'
  const bin = process.env.BLENDER_BIN || 'blender'
  const exe = /[\\/]/.test(bin) ? path.resolve(bin) : bin
  const result = {blender:null, exported:[], unchangedChecks:0}
  let child, exited
  async function stop(){
    if (!child) return
    const stopping = child
    child = null
    stopping.kill('SIGTERM')
    const killer = setTimeout(() => stopping.kill('SIGKILL'), 6000)
    try { await exited } finally { clearTimeout(killer) }
  }
  function native(operation, args, blend){
    const output = execFileSync(exe, ['--factory-startup','-b','-Y','-t','2', ...(blend ? [blend] : []),
      '--python-exit-code','13','--python',fixture,'--',operation,...args],
      {encoding:'utf8',env:{...process.env, BLENDER_USER_CONFIG:userConfig},timeout:60000})
    if (verbose) process.stdout.write(output)
  }
  async function inspect(input, report) {
    native('inspect', [input,report])
    return JSON.parse(await readFile(report,'utf8'))
  }
  async function start(disabled = false, override = exe, sourceFile = source, archiveDir = archive){
    const env = {...process.env, MODELER_DATA:archiveDir, BLEND_SOURCE:sourceFile, BLENDER_BIN:override, IO01_ORACLE_REAL_BLENDER:exe, PORT:'0',
      BLENDER_USER_CONFIG:userConfig, TMPDIR:runtimeTemp, TEMP:runtimeTemp, TMP:runtimeTemp}
    delete env.MODELER_DISABLE_GLTF_EXPORT
    if (disabled) env.MODELER_DISABLE_GLTF_EXPORT = '1'
    child = spawn(process.execPath,['server/index.mjs'],{cwd:app,env,stdio:['ignore','pipe','pipe']})
    exited = once(child,'exit')
    let stderr = ''
    child.stderr.on('data', data => {stderr=(stderr+data).slice(-8000)})
    const origin = await new Promise((resolve,reject)=>{
      const timer = setTimeout(()=>reject(new Error('modeler startup deadline: '+stderr)),45000)
      let stdout = ''
      child.stdout.on('data', data=>{
        stdout=(stdout+data).slice(-8000)
        const found=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
        if (found){clearTimeout(timer);resolve(found[1])}
      })
      child.once('error', e=>{clearTimeout(timer);reject(e)})
      child.once('exit', code=>{clearTimeout(timer);reject(new Error('modeler exited '+code+': '+stderr))})
    })
    let token
    async function request(url,{data, raw, status=200, as='json', auth='current', from=origin, content='application/json'}={}){
      const opt={signal:AbortSignal.timeout(65000),headers:{connection:'close'}}
      if(auth==='current' && token) opt.headers['X-Modeler-Token']=token
      else if(auth==='wrong') opt.headers['X-Modeler-Token']='not-the-local-token'
      if(data!==undefined || raw!==undefined){
        opt.method='POST'
        opt.body=raw!==undefined ? raw : JSON.stringify(data)
        if(from!==null) opt.headers.origin=from
        if(content!==null) opt.headers['content-type']=content
      }
      const response=await fetch(origin+url,opt)
      const bytes=Buffer.from(await response.arrayBuffer())
      assert.equal(response.status,status,[url,response.status,bytes.subarray(0,500).toString('utf8')].join(' '))
      if(as==='binary') return {bytes, headers:response.headers}
      const parsed=JSON.parse(bytes.toString('utf8'))
      if(status>=400) assert.equal(typeof parsed.error,'string',url+' missing stable public error')
      return parsed
    }
    const initial=await request('/api/state?object='+encodeURIComponent(childName))
    assert.equal(typeof initial.token,'string')
    token=initial.token
    return {request,initial,archiveDir,sourceFile}
  }
  async function stamp(s) {
    const {archiveDir,sourceFile}=s
    const entries=ordered(await readdir(archiveDir))
    const archives=Object.fromEntries(await Promise.all(entries.filter(n=>n.endsWith('.blend')).map(async n=>
      [n,hashes(await readFile(path.join(archiveDir,n)))]
    )))
    return {files:entries,archives,
      confirmed:hashes((await s.request('/api/download',{as:'binary'})).bytes),
      history:hashes(await readFile(path.join(archiveDir,'history.json'))),
      version:(await s.request('/api/version')).revision,
      source:hashes(await readFile(sourceFile)),
      scratch:ordered(await readdir(runtimeTemp))}
  }
  async function unchanged(s,before,label) {
    assert.deepEqual(await stamp(s),before,label+' must not change journal/source/revision/checkpoints or leave export files')
    result.unchangedChecks++
  }
  try {
    native('create',[source])
    if (process.argv.includes('--cross-only')) {
      const crossSource=path.join(temp,'cross-scene.blend')
      native('make-cross',[crossSource],source)
      // Prove this is a real Blender 4.3.2 scope edge case, not just a
      // routine unrelated-scene test. Use the stock operator with only the
      // active scene option, then inspect native reimport.
      const stock=path.join(temp,'stock.glb')
      native('direct',[stock,'GLB','SCENE','false'],crossSource)
      const stockReport=await inspect(stock,path.join(temp,'stock.json'))
      assert.ok(stockReport.objectReports[otherSceneName], 'stock exporter should traverse foreign child')
      const s=await start(false,exe,crossSource,archive)
      const before=await stamp(s)
      const requestBase={revision:0,format:'GLB',scope:'SCENE',objects:[],applyModifiers:false}
      for(const [label,request,expected] of [
        ['scene',requestBase,[childName,decoyName,crossChildName]],
        ['selected',{...requestBase,scope:'SELECTED',objects:[crossChildName]},[crossChildName]],
      ]){
        const reply=await s.request(route,{data:request,as:'binary'})
        await unchanged(s,before,'cross-scene '+label+' export')
        const file=path.join(temp,label+'.glb')
        await writeFile(file,reply.bytes)
        const r=await inspect(file,path.join(temp,label+'.json'))
        assert.deepEqual(ordered(Object.keys(r.objectReports)),ordered(expected))
        assert.ok(!r.nodes.includes(otherSceneName) && !r.nodes.includes(crossParentName))
        const t=r.objectReports[crossChildName].triangles
        assert.equal(t.length,1)
        const sortedWorld=rows=>rows.map(v=>v.join(',')).sort()
        assert.deepEqual(sortedWorld(t[0].world),sortedWorld([[9.5,-2,-1],[11,-2,-1],[9.5,-1.25,-1]]))
        result.exported.push({label,meshes:ordered(expected),childWorld:t[0].world})
        result.blender=r.blender
      }
      await s.request(route,{data:{...requestBase,scope:'SELECTED',objects:[crossParentName]},status:422})
      await unchanged(s,before,'foreign parent cannot be named for independent selection')
      result.stockExporterLeakedForeignChild=true
      if(evidence) await writeFile(path.join(temp,'cross-scene-result.json'),JSON.stringify(result,null,2)+'\n')
      console.log('IO01_CROSS_SCENE_HTTP_PASS',JSON.stringify(result),evidence?temp:'')
      return
    }
    let s=await start()
    assert.equal(s.initial.gltfExportEnabled,true)
    assert.equal(s.initial.revision,0)
    const original=await stamp(s)
    assert.equal(original.source,hashes(await readFile(source)))
    assert.equal(original.version,0)
    const basic={revision:0,format:'GLB',scope:'SELECTED',objects:[childName],applyModifiers:false}
    const negative=[
      ['without token',{auth:'none',status:403}],
      ['bad token',{auth:'wrong',status:403}],
      ['bad origin',{from:'http://unrelated.invalid',status:403}],
      ['no origin',{from:null,status:403}],
      ['bad content type',{content:'text/plain',status:403}],
      ['wrong JSON format',{raw:'{broken', status:400}],
      ['null JSON',{data:null,status:400}],
      ['array JSON',{data:[],status:400}],
      ['stale revision',{data:{...basic,revision:1},status:409}],
      ['negative revision',{data:{...basic,revision:-1},status:400}],
      ['noninteger revision',{data:{...basic,revision:.5},status:400}],
      ['wrong format',{data:{...basic,format:'OBJ'},status:400}],
      ['wrong scope',{data:{...basic,scope:'ACTIVE'},status:400}],
      ['missing applyModifiers',{data:{...basic,applyModifiers:undefined},status:400}],
      ['nonboolean applyModifiers',{data:{...basic,applyModifiers:1},status:400}],
      ['empty selection',{data:{...basic,objects:[]},status:400}],
      ['duplicate names',{data:{...basic,objects:[childName,childName]},status:400}],
      ['embedded NUL name',{data:{...basic,objects:['n\0']},status:400}],
      ['nonstring name',{data:{...basic,objects:[1]},status:400}],
      ['scene scope must have empty selection',{data:{...basic,scope:'SCENE'},status:400}],
      ['unrecognized output filename',{data:{...basic,filename:'different.glb'},status:400}],
      ['unknown object',{data:{...basic,objects:['not a scene object']},status:422}],
      ['other scene object',{data:{...basic,objects:[otherSceneName]},status:422}],
      ['unknown object in otherwise valid selection',{data:{...basic,objects:[childName,'not a scene object']},status:422}]
    ]
    for(const [label,opt] of negative){
      try { await s.request(route,{data:basic,...opt}); await unchanged(s,original,label) }
      catch(e){throw new Error(label,{cause:e})}
    }
    const variants=[
      ['selected GLB raw','GLB','SELECTED',false,[childName],[childName]],
      ['selected GLB apply Mirror','GLB','SELECTED',true,[childName],[childName]],
      ['scene GLB raw','GLB','SCENE',false,[],[childName,decoyName]],
      ['scene glTF ZIP with mirrored mesh, texture and scene objects','GLTF','SCENE',true,[],[childName,decoyName]],
      ['selected glTF ZIP with explicit multi-object selection','GLTF','SELECTED',false,[childName,decoyName,cameraName],[childName,decoyName]]
    ]
    for (const [i,[label,format,scope,applyModifiers,objects,expectedNames]] of variants.entries()){
      const work=path.join(temp,'case-'+(i+1))
      await mkdir(work)
      const data={revision:0,format,scope,objects,applyModifiers}
      const actual=await s.request(route,{data,as:'binary'})
      const suffix=format==='GLB'?'glb':'gltf.zip'
      assert.equal(actual.headers.get('content-type')?.split(';')[0],format==='GLB'?'model/gltf-binary':'application/zip')
      assert.equal(Number(actual.headers.get('content-length')),actual.bytes.length)
      assert.match(actual.headers.get('cache-control')||'',/no-store/)
      assert.match(actual.headers.get('content-disposition')||'',new RegExp('^attachment;.*scene-R0\\.'+suffix.replace('.','\\.')+'(?:"|;|$)','i'))
      assert.equal(actual.headers.get('x-content-type-options'),'nosniff')
      assert.ok(actual.bytes.length>32)
      await unchanged(s,original,label)
      const input=path.join(work,'received.'+suffix)
      const expectedDir=path.join(work,'native')
      await mkdir(expectedDir)
      const direct=path.join(expectedDir,format==='GLB'?'scene.glb':'scene.gltf')
      await writeFile(input,actual.bytes)
      native('direct',[direct,format,scope,String(applyModifiers),...objects],source)
      const actualReport=await inspect(input,path.join(work,'http.json'))
      const expectedReport=await inspect(direct,path.join(work,'native.json'))
      const {bundleFiles,...comparison}=actualReport
      const {bundleFiles:expectedFiles,...expectedComparison}=expectedReport
      assert.equal(expectedFiles,null)
      assert.deepEqual(comparison,expectedComparison,label)
      result.blender=actualReport.blender
      assert.deepEqual(ordered(Object.keys(actualReport.objectReports)),ordered(expectedNames),label+' native imported mesh set')
      assert.deepEqual(actualReport.scenes,['Active Export Fixture'])
      assert.ok(!actualReport.nodes.includes(otherSceneName))
      assert.equal(actualReport.imageCount,1)
      assert.equal(actualReport.imageCount,actualReport.objectReports[childName].materials[0].pixels.length/16)
      assert.deepEqual(actualReport.objectReports[childName].materials[0].imageSize,[2,2])
      assert.equal(actualReport.objectReports[childName].materials[0].name,'Fixture Textured Material')
      assert.equal(actualReport.objectReports[childName].materials[0].roughness,.36)
      assert.equal(actualReport.objectReports[childName].materials[0].metallic,.23)
      assert.equal(actualReport.objectReports[childName].triangles.length,applyModifiers?4:2)
      assert.ok(actualReport.objectReports[childName].triangles.every(t=>t.uv.length===3))
      assert.equal(actualReport.objectReports[childName].parent,scope==='SCENE'?parentName:null)
      assert.equal(actualReport.cameraCount,scope==='SCENE'||objects.includes(cameraName)?1:0)
      assert.equal(actualReport.lightCount,scope==='SCENE'||objects.includes(lightName)?1:0)
      if(format==='GLTF'){
        assert.ok(bundleFiles.some(n=>n.endsWith('.gltf')))
        assert.ok(bundleFiles.some(n=>n.endsWith('.bin')))
        assert.ok(bundleFiles.some(n=>n.endsWith('.png')))
        assert.equal(actualReport.images[0].uri,true)
      } else {
        assert.equal(bundleFiles,null);assert.equal(actualReport.images[0].bufferView,true)
      }
      result.exported.push({label,format,scope,applyModifiers,meshes:ordered(expectedNames),triangles:actualReport.objectReports[childName].triangles.length,
        camera:actualReport.cameraCount,light:actualReport.lightCount,bytes:actual.bytes.length,bundleFiles})
      console.log('PASS',label)
    }
    // Revision fence is a real journal movement, not a simulated stale number.
    const renamed='Working Revision Child'
    const edit=await s.request('/api/edit',{data:{op:'rename_mesh',object:childName,revision:0,data:{name:renamed}}})
    assert.equal(edit.revision,1)
    const edited=await stamp(s)
    assert.notEqual(edited.confirmed,original.confirmed)
    await s.request(route,{data:basic,status:409})
    await unchanged(s,edited,'actual prior revision is stale')
    await s.request(route,{data:{...basic,revision:1},status:422})
    await unchanged(s,edited,'old object name missing at current revision')
    const working=await s.request(route,{data:{...basic,revision:1,objects:[renamed]},as:'binary'})
    assert.match(working.headers.get('content-disposition')||'',/scene-R1\.glb/)
    const progressed=path.join(temp,'working.glb')
    await writeFile(progressed,working.bytes)
    const post=await inspect(progressed,path.join(temp,'working.json'))
    assert.deepEqual(Object.keys(post.objectReports),[renamed])
    assert.equal(post.objectReports[renamed].triangles.length,2)
    await unchanged(s,edited,'updated confirmed R1 exported without new checkpoint')
    const undo=await s.request('/api/edit',{data:{op:'undo',object:renamed,revision:1,data:{}}})
    assert.equal(undo.revision,2)
    assert.equal((await stamp(s)).confirmed,original.confirmed)
    await stop()
    s=await start(true)
    assert.notEqual(s.initial.gltfExportEnabled,true)
    assert.equal(s.initial.revision,2)
    const disabled=await stamp(s)
    await s.request(route,{data:{...basic,revision:2},status:422})
    await unchanged(s,disabled,'feature opt-out')
    await stop()
    if (process.platform !== 'win32') {
      // Simulate a child that claims success without producing a bundle. This
      // executable delegates all ordinary worker calls to real Blender.
      const simulator=path.join(temp,'missing-output-blender')
      await writeFile(simulator,`#!/bin/sh
case "$PWD" in
  */modeler-gltf-*)
    test -f request.json || exit 17
    printf '{"ok":true}' > result.json
    exit 0;;
esac
exec "$IO01_ORACLE_REAL_BLENDER" "$@"
`,{mode:0o700})
      s=await start(false,simulator)
      const noOutput=await stamp(s)
      const declined=await s.request(route,{data:{...basic,revision:2,format:'GLTF'},status:422})
      assert.match(declined.error,/有效/)
      await unchanged(s,noOutput,'successful child without final output')
      await stop()
      result.missingOutputClean=true
    }
    const missingSource=path.join(temp,'missing-texture.blend'), missingArchive=path.join(temp,'missing-archive')
    native('make-missing',[missingSource],source)
    s=await start(false,exe,missingSource,missingArchive)
    assert.equal(s.initial.revision,0)
    const missing=await stamp(s)
    for(const data of [basic,{...basic,format:'GLTF',scope:'SCENE',objects:[]}]){
      const declined=await s.request(route,{data,status:422})
      assert.match(declined.error,/纹理/)
      await unchanged(s,missing,'required external texture missing')
    }
    const unrelated=await s.request(route,{data:{...basic,objects:[decoyName]},as:'binary'})
    const isolated=path.join(temp,'no-texture-selected.glb')
    await writeFile(isolated,unrelated.bytes)
    const isolatedReport=await inspect(isolated,path.join(temp,'no-texture-selected.json'))
    assert.deepEqual(Object.keys(isolatedReport.objectReports),[decoyName])
    assert.equal(isolatedReport.imageCount,0)
    await unchanged(s,missing,'unselected missing image does not block unrelated selected export')
    result.missingTexture=true
    result.realRevisionFence=true
    result.byteExactUndo=true
    result.disabled=true
    if(evidence) await writeFile(path.join(temp,'result.json'),JSON.stringify(result,null,2)+'\n')
    console.log('IO01_HTTP_NATIVE_PASS',JSON.stringify(result),evidence?temp:'')
  } catch (error){
    console.error('IO01_HTTP_NATIVE_FAIL',error)
    if (evidence) console.error('Evidence:',temp)
    throw error
  } finally {
    await stop()
    if (!evidence) await rm(temp,{recursive:true,force:true})
  }
}

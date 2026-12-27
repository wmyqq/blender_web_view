/** Independent real Blender HTTP export verification. Explicit CLI only. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync, spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const fixture = fileURLToPath(new URL('./verify_native_mesh_export.py', import.meta.url))
const route = '/api/export-mesh-format'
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
  const temp = await mkdtemp(path.join(evidence ? path.resolve(evidence) : tmpdir(), 'io02-native-http-'))
  const source = path.join(temp,'source.blend'), archive = path.join(temp,'archive')
  const userConfig = path.join(temp,'native-config'), runtimeTemp = path.join(temp,'server-temp')
  await mkdir(runtimeTemp)
  const verbose = process.env.IO02_TEST_VERBOSE === '1'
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
  async function inspect(input, report, opts) {
    native('inspect', [input,report,opts.format,opts.axisForward,opts.axisUp])
    return JSON.parse(await readFile(report,'utf8'))
  }
  async function start(disabled = false, override = exe, sourceFile = source, archiveDir = archive){
    const env = {...process.env, MODELER_DATA:archiveDir, BLEND_SOURCE:sourceFile, BLENDER_BIN:override, IO02_ORACLE_REAL_BLENDER:exe, PORT:'0',
      BLENDER_USER_CONFIG:userConfig, TMPDIR:runtimeTemp, TEMP:runtimeTemp, TMP:runtimeTemp}
    delete env.MODELER_DISABLE_MESH_FORMAT_EXPORT
    if (disabled) env.MODELER_DISABLE_MESH_FORMAT_EXPORT = '1'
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
  const basic={revision:0,format:'OBJ',scope:'SELECTED',objects:[childName],applyModifiers:false,
    globalScale:1,axisForward:'-Z',axisUp:'Y',exportMaterials:true}
  const objName=name=>name.replaceAll(' ','_')
  const importedName=(format,name)=>format==='OBJ'?objName(name):name
  const cases=[
    ['selected OBJ raw',{...basic},[childName]],
    ['selected OBJ Mirror/nondefault axes and scale',{...basic,applyModifiers:true,globalScale:2,axisForward:'X',axisUp:'Z'},[childName]],
    ['whole scene OBJ without materials',{...basic,scope:'SCENE',objects:[],exportMaterials:false},[childName,decoyName]],
    ['selected FBX raw',{...basic,format:'FBX'},[childName]],
    ['selected FBX Mirror/scale/axes',{...basic,format:'FBX',applyModifiers:true,globalScale:.25,axisForward:'X',axisUp:'Z'},[childName]],
    ['whole scene FBX without materials',{...basic,format:'FBX',scope:'SCENE',objects:[],exportMaterials:false},[childName,decoyName]]
  ]
  function noMaterials(report){
    for(const value of Object.values(report.objects)) for(const mat of value.materials){
      assert.notMatch(mat.name,/Fixture[_ ]Textured/)
      assert.equal(mat.images.length,0)
    }
  }
  function textured(report,opts){
    const mesh=report.objects[importedName(opts.format,childName)]
    const images=mesh.materials.flatMap(m=>m.images)
    assert.ok(images.length>0,'native importer did not find bundled or embedded texture')
    for(const img of images){
      assert.deepEqual(img.size,[2,2])
      assert.deepEqual(img.pixels,[1,0,0,1,0,1,0,1,0,0,1,1,.90196,.70196,.2,1])
    }
  }
  function withoutFiles(report){
    // The names of URI files and bundled resources may differ from the
    // separate oracle directory; the imported geometry/materials must not.
    const {files,mtlReferences,...data}=report
    return data
  }
  async function saveInspect(s,opts,file){
    const reply=await s.request(route,{data:opts,as:'binary'})
    assert.equal(reply.headers.get('content-type')?.split(';')[0],opts.format==='OBJ'?'application/zip':'application/octet-stream')
    assert.equal(Number(reply.headers.get('content-length')),reply.bytes.length)
    assert.match(reply.headers.get('cache-control')||'',/no-store/)
    const filename=opts.format==='OBJ'?'obj.zip':'fbx'
    assert.match(reply.headers.get('content-disposition')||'',new RegExp('^attachment;.*scene-R'+opts.revision+'\\.'+filename.replace('.','\\.')+'(?:"|;|$)','i'))
    await writeFile(file,reply.bytes)
    const report=await inspect(file,file+'.json',opts)
    return {report,bytes:reply.bytes.length}
  }
  try {
    native('create',[source])
    if(process.argv.includes('--fbx-gn-only')){
      const gnSource=path.join(temp,'material-driven-gn.blend')
      native('gn',[gnSource],source)
      const name='Material Driven GN'
      const s=await start(false,exe,gnSource,archive)
      const before=await stamp(s)
      const opts={...basic,format:'FBX',objects:[name],applyModifiers:true}
      const stockFile=path.join(temp,'oracle.fbx')
      native('direct',[stockFile,'FBX','SELECTED','true','1','-Z','Y','true',name],gnSource)
      const control=await inspect(stockFile,stockFile+'.json',opts)
      const {report:withM}=await saveInspect(s,opts,path.join(temp,'on.fbx'))
      await unchanged(s,before,'GN material-on')
      assert.deepEqual(withoutFiles(withM),withoutFiles(control))
      const {report:withoutM}=await saveInspect(s,{...opts,exportMaterials:false},path.join(temp,'off.fbx'))
      await unchanged(s,before,'GN material-off')
      const on=withM.objects[name], off=withoutM.objects[name]
      assert.equal(on.faces.length,1)
      assert.ok(on.faces[0].every(c=>c[0][0]>=2.9999))
      assert.ok(on.materials.some(m=>m.name==='Fixture Textured Material'))
      assert.deepEqual(off.faces,on.faces)
      assert.deepEqual(off.matrix,on.matrix)
      assert.equal(off.materials.length,0)
      result.blender=withM.blender
      result.gnOnFace=on.faces[0].map(c=>c[0])
      result.gnOffFace=off.faces[0].map(c=>c[0])
      result.materialsOn=on.materials.map(x=>x.name)
      result.materialsOff=off.materials.length
      result.nativeOracleMatch=true
      if(evidence)await writeFile(path.join(temp,'fbx-gn-result.json'),JSON.stringify(result,null,2)+'\n')
      console.log('IO02_FBX_GN_PASS',JSON.stringify(result),evidence?temp:'')
      return
    }
    if(process.argv.includes('--material-isolation-only')){
      const mixedSource=path.join(temp,'mixed.blend')
      native('mixed',[mixedSource],source)
      // The stock OBJ writer is deliberately the negative oracle: it can
      // leave usemtl active across unassigned faces or object boundaries.
      const stock=path.join(temp,'stock.obj')
      native('direct',[stock,'OBJ','SCENE','false','1','-Z','Y','true'],mixedSource)
      const stockJSON=path.join(temp,'stock-slots.json')
      native('inspect-slots',[stock,stockJSON])
      const known=JSON.parse(await readFile(stockJSON,'utf8'))
      const foundLeak=known.SavedSelectionDecoy.some(f=>f.imageNodes>0)||known.Mixed_Slot_Fixture[1].imageNodes>0
      assert.equal(foundLeak,true,'stock importer/exporter material inheritance not reproduced')
      const s=await start(false,exe,mixedSource,archive)
      const before=await stamp(s)
      const opts={...basic,scope:'SCENE',objects:[]}
      const reply=await s.request(route,{data:opts,as:'binary'})
      const received=path.join(temp,'received.obj.zip')
      await writeFile(received,reply.bytes)
      const actualJSON=path.join(temp,'selected-slots.json')
      native('inspect-slots',[received,actualJSON])
      const actual=JSON.parse(await readFile(actualJSON,'utf8'))
      assert.equal(actual.SavedSelectionDecoy[0].imageNodes,0)
      assert.ok(actual[importedName('OBJ',childName)].every(f=>f.imageNodes>0))
      assert.ok(actual.Mixed_Slot_Fixture[0].imageNodes>0)
      assert.equal(actual.Mixed_Slot_Fixture[1].imageNodes,0)
      await unchanged(s,before,'OBJ material isolation')
      result.stockMaterialInheritance=foundLeak
      result.materialFaces=actual
      if(evidence)await writeFile(path.join(temp,'obj-material-isolation-result.json'),JSON.stringify(result,null,2)+'\n')
      console.log('IO02_OBJ_MATERIAL_PASS',JSON.stringify(result),evidence?temp:'')
      return
    }
    if(process.argv.includes('--fault-only')){
      let s=await start(true)
      assert.notEqual(s.initial.meshFormatExportEnabled,true)
      let before=await stamp(s)
      await s.request(route,{data:basic,status:422})
      await unchanged(s,before,'disabled feature')
      result.disabled=true
      await stop()
      if(process.platform!=='win32'){
        const simulator=path.join(temp,'missing-output-blender')
        await writeFile(simulator,`#!/bin/sh
case "$(pwd)" in
  */modeler-*)
    if test -f request.json; then printf '{"ok":true}' > result.json; exit 0; fi;;
esac
exec "$IO02_ORACLE_REAL_BLENDER" "$@"
`,{mode:0o700})
        s=await start(false,simulator)
        before=await stamp(s)
        await s.request(route,{data:basic,status:422})
        await unchanged(s,before,'success reported, missing output')
        result.missingOutputClean=true
        await stop()
      }
      const missingSource=path.join(temp,'missing.blend')
      native('missing',[missingSource],source)
      s=await start(false,exe,missingSource,path.join(temp,'missing-archive'))
      before=await stamp(s)
      for(const fmt of ['OBJ','FBX']){
        await s.request(route,{data:{...basic,format:fmt},status:422})
        await unchanged(s,before,fmt+' referenced external texture absent')
        const {report}=await saveInspect(s,{...basic,format:fmt,exportMaterials:false},path.join(temp,'missing-'+fmt+(fmt==='OBJ'?'.obj.zip':'.fbx')))
        noMaterials(report)
        await unchanged(s,before,fmt+' materials off does not require texture')
      }
      result.missingTexture=true
      if(evidence)await writeFile(path.join(temp,'fault-result.json'),JSON.stringify(result,null,2)+'\n')
      console.log('IO02_FAULT_PASS',JSON.stringify(result),evidence?temp:'')
      return
    }
    if(process.argv.includes('--cross-only')){
      const crossSource=path.join(temp,'cross.blend')
      native('cross',[crossSource],source)
      let s=await start(false,exe,crossSource,archive)
      const before=await stamp(s)
      for(const format of ['OBJ','FBX']){
        const sceneOpts={...basic,format,scope:'SCENE',objects:[]}
        const ext=format==='OBJ'?'obj.zip':'fbx'
        for(const [scope,options] of [
          ['scene',sceneOpts],
          ['selected',{...sceneOpts,scope:'SELECTED',objects:[crossChildName]}],
        ]){
          const {report:r}=await saveInspect(s,options,path.join(temp,format+'-'+scope+'.'+ext))
          const names=Object.keys(r.objects)
          assert.ok(!names.includes(importedName(format,otherSceneName)))
          assert.ok(!names.includes(importedName(format,crossParentName)))
          const active=r.objects[importedName(format,crossChildName)]
          assert.ok(active,'active cross-scene child missing')
          assert.equal(active.faces.length,1)
          const positions=active.faces[0].map(c=>c[0].join(',')).sort()
          assert.deepEqual(positions,[[9.5,-2,-1],[11,-2,-1],[9.5,-1.25,-1]].map(c=>c.join(',')).sort())
          const wanted=scope==='selected'?[crossChildName]:[childName,decoyName,crossChildName,'Unselectable Active Mesh',...(format==='FBX'?['Hidden Active Mesh']:[])]
          assert.deepEqual(ordered(names),ordered(wanted.map(name=>importedName(format,name))))
          result.exported.push({format,scope,names,childWorld:active.faces[0].map(c=>c[0])})
          result.blender=r.blender
          await unchanged(s,before,format+' '+scope)
        }
        for(const name of [otherSceneName,crossParentName,'Hidden Active Mesh','Unselectable Active Mesh']){
          await s.request(route,{data:{...basic,format,objects:[name]},status:422})
          await unchanged(s,before,format+' hidden or foreign explicit selection')
        }
      }
      if(evidence)await writeFile(path.join(temp,'cross-scene-result.json'),JSON.stringify(result,null,2)+'\n')
      console.log('IO02_CROSS_PASS',JSON.stringify(result),evidence?temp:'')
      return
    }
    let s=await start()
    assert.equal(s.initial.meshFormatExportEnabled,true)
    assert.equal(s.initial.revision,0)
    const original=await stamp(s)
    const failures=[
      ['no token',{auth:'none',status:403}],['wrong token',{auth:'wrong',status:403}],
      ['wrong origin',{from:'http://not-local.invalid',status:403}],['missing origin',{from:null,status:403}],
      ['non-JSON',{content:'text/plain',status:403}],['bad JSON',{raw:'{broken',status:400}],
      ['null',{data:null,status:400}],['unknown format',{data:{...basic,format:'GLB'},status:400}],
      ['stale',{data:{...basic,revision:1},status:409}],['negative revision',{data:{...basic,revision:-1},status:400}],
      ['scope',{data:{...basic,scope:'UNKNOWN'},status:400}],['scene nonempty',{data:{...basic,scope:'SCENE'},status:400}],
      ['empty selection',{data:{...basic,objects:[]},status:400}],['duplicate',{data:{...basic,objects:[childName,childName]},status:400}],
      ['NUL name',{data:{...basic,objects:['bad\0']},status:400}],['unknown name',{data:{...basic,objects:['not an object']},status:422}],
      ['foreign scene name',{data:{...basic,objects:[otherSceneName]},status:422}],
      ['apply nonboolean',{data:{...basic,applyModifiers:1},status:400}],
      ['material nonboolean',{data:{...basic,exportMaterials:'true'},status:400}],
      ['OBJ scale low',{data:{...basic,globalScale:.00009},status:400}],['OBJ scale high',{data:{...basic,globalScale:10001},status:400}],
      ['FBX scale low',{data:{...basic,format:'FBX',globalScale:.0009},status:400}],
      ['FBX scale high',{data:{...basic,format:'FBX',globalScale:1001},status:400}],
      ['scale string',{data:{...basic,globalScale:'1'},status:400}],['nonfinite null',{data:{...basic,globalScale:null},status:400}],
      ['same axis',{data:{...basic,axisForward:'Y',axisUp:'Y'},status:400}],
      ['opposite axis',{data:{...basic,axisForward:'-Y',axisUp:'Y'},status:400}],
      ['invalid enum',{data:{...basic,axisForward:'NEGATIVE_Z'},status:400}],
      ['unexpected filename',{data:{...basic,filename:'external.fbx'},status:400}],
    ]
    for(const [label,opt] of failures){
      try{await s.request(route,{data:basic,...opt});await unchanged(s,original,label)}
      catch(e){throw new Error(label,{cause:e})}
    }
    for(const [i,[label,opts,names]] of cases.entries()){
      const dir=path.join(temp,'case-'+(i+1)), oracle=path.join(dir,'oracle')
      await mkdir(oracle,{recursive:true})
      const ext=opts.format==='OBJ'?'obj.zip':'fbx'
      const {report,bytes}=await saveInspect(s,opts,path.join(dir,'received.'+ext))
      await unchanged(s,original,label)
      const direct=path.join(oracle,opts.format==='OBJ'?'scene.obj':'scene.fbx')
      native('direct',[direct,opts.format,opts.scope,String(opts.applyModifiers),String(opts.globalScale),
        opts.axisForward,opts.axisUp,String(opts.exportMaterials),...opts.objects],source)
      const control=await inspect(direct,path.join(dir,'oracle.json'),opts)
      assert.deepEqual(withoutFiles(report),withoutFiles(control),label+' direct native imported oracle')
      const expected=ordered(names.map(name=>importedName(opts.format,name)))
      assert.deepEqual(ordered(Object.keys(report.objects)),expected,label)
      const mesh=report.objects[importedName(opts.format,childName)]
      assert.equal(mesh.faces.length,opts.applyModifiers?2:1)
      assert.ok(mesh.faces.every(f=>f.length===4 && f.every(c=>c[1].length===2)))
      if(opts.exportMaterials)textured(report,opts);else noMaterials(report)
      if(opts.format==='OBJ'){
        assert.ok(report.files.some(f=>f.endsWith('.obj')))
        if(opts.exportMaterials){
          assert.ok(report.files.some(f=>f.endsWith('.mtl')))
          assert.ok(report.files.some(f=>f.endsWith('.png')))
        }else assert.equal(report.files.length,1)
      }else assert.equal(report.files,null)
      result.blender=report.blender
      result.exported.push({label,format:opts.format,scope:opts.scope,faces:mesh.faces.length,bytes,files:report.files,
        axis:[opts.axisForward,opts.axisUp],scale:opts.globalScale,materials:opts.exportMaterials})
      console.log('PASS',label)
    }
    const renamed='WorkingRevisionMesh'
    const edit=await s.request('/api/edit',{data:{op:'rename_mesh',object:childName,revision:0,data:{name:renamed}}})
    assert.equal(edit.revision,1)
    const edited=await stamp(s)
    assert.notEqual(edited.confirmed,original.confirmed)
    await s.request(route,{data:basic,status:409})
    await unchanged(s,edited,'real revision fence')
    const {report:renamedReport}=await saveInspect(s,{...basic,revision:1,objects:[renamed]},path.join(temp,'working.obj.zip'))
    assert.deepEqual(Object.keys(renamedReport.objects),[renamed])
    await unchanged(s,edited,'current revision export')
    assert.equal((await s.request('/api/edit',{data:{op:'undo',object:renamed,revision:1,data:{}}})).revision,2)
    assert.equal((await stamp(s)).confirmed,original.confirmed)
    result.realRevisionFence=true;result.byteExactUndo=true
    if(evidence)await writeFile(path.join(temp,'ordinary-result.json'),JSON.stringify(result,null,2)+'\n')
    await stop()
    s=await start(true)
    assert.notEqual(s.initial.meshFormatExportEnabled,true)
    const disabled=await stamp(s)
    await s.request(route,{data:{...basic,revision:2},status:422})
    await unchanged(s,disabled,'disabled feature')
    result.disabled=true
    await stop()
    if(process.platform!=='win32'){
      const simulator=path.join(temp,'missing-output-blender')
      await writeFile(simulator,`#!/bin/sh
case "$(pwd)" in
  */modeler-*)
    if test -f request.json; then printf '{"ok":true}' > result.json; exit 0; fi;;
esac
exec "$IO02_ORACLE_REAL_BLENDER" "$@"
`,{mode:0o700})
      s=await start(false,simulator)
      const before=await stamp(s)
      await s.request(route,{data:{...basic,revision:2},status:422})
      await unchanged(s,before,'success reported, missing output')
      result.missingOutputClean=true
      await stop()
    }
    const missingSource=path.join(temp,'missing.blend')
    native('missing',[missingSource],source)
    s=await start(false,exe,missingSource,path.join(temp,'missing-archive'))
    const before=await stamp(s)
    for(const fmt of ['OBJ','FBX']){
      await s.request(route,{data:{...basic,format:fmt},status:422})
      await unchanged(s,before,fmt+' referenced external texture absent')
      const {report}=await saveInspect(s,{...basic,format:fmt,exportMaterials:false},path.join(temp,'missing-'+fmt+(fmt==='OBJ'?'.obj.zip':'.fbx')))
      noMaterials(report)
      await unchanged(s,before,fmt+' materials off does not require texture')
    }
    result.missingTexture=true
    if(evidence)await writeFile(path.join(temp,'result.json'),JSON.stringify(result,null,2)+'\n')
    console.log('IO02_HTTP_PASS',JSON.stringify(result),evidence?temp:'')
  } catch(error){
    console.error('IO02_HTTP_FAIL',error,evidence?temp:'')
    throw error
  } finally{
    await stop()
    if(!evidence)await rm(temp,{recursive:true,force:true})
  }
}

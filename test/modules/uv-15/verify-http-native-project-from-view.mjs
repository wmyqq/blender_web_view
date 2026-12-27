/** Independent UV-15 HTTP -> archive -> Blender native operator oracle.
 * Run in repos with UV-15 leaf code: node test/modules/uv-15/verify-http-native-project-from-view.mjs --app /path/to/integrated/app
 * Generates an isolated source and archive for each run. Does not edit the app.
 */
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

// Run explicitly, not in Node default discovery on the unintegrated main branch.
if(!process.env.NODE_TEST_CONTEXT)await verify()

async function verify(){
  const arg = name => {
    const index=process.argv.indexOf('--'+name)
    return index<0?null:process.argv[index+1]
  }
  const app=path.resolve(arg('app')||'.')
  const directory=arg('evidence') ? path.resolve(arg('evidence')) : await mkdtemp(path.join(tmpdir(),'uv15-http-oracle-'))
  await mkdir(directory,{recursive:true})
  const script=fileURLToPath(new URL('./verify_native_project_from_view.py',import.meta.url))
  const blender=process.env.BLENDER_BIN||'blender'
  function runBlender(blendArgs,...args){
    return execFileSync(blender,[
      '--factory-startup','-b','-Y','-t','2',...blendArgs,
      '--python-exit-code','13','--python',script,'--',...args
    ],{encoding:'utf8',timeout:65000})
  }
  function inspect(file){
    const line=runBlender([file],'--inspect').split('\n').find(l=>l.startsWith('UV15_HTTP_REOPEN '))
    assert.ok(line,'native Blender archive readback missing')
    return JSON.parse(line.slice('UV15_HTTP_REOPEN '.length))
  }
  runBlender([],'--oracle-only','--http-fixture','--out-dir',directory)
  const evidence=JSON.parse(await readFile(path.join(directory,'uv15-verification.json'),'utf8'))
  const source=path.join(directory,'uv15-source.blend'), originalBytes=await readFile(source), original=inspect(source)
  const work=await mkdtemp(path.join(directory,'worker-'))
  const out=path.join(directory,'uv15-last-applied.blend')
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(work,'xdg')}
  const server=spawn(process.execPath,['server/index.mjs'],{cwd:app,env,stdio:['ignore','pipe','pipe']})
  const exited=once(server,'exit')
  let stderr=''
  server.stderr.on('data',chunk=>{stderr+=chunk})
  try{
    const origin=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('Server listen deadline')),30000)
      let output=''
      server.stdout.on('data',buffer=>{
        output+=buffer
        const ready=output.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
        if(ready){clearTimeout(timeout);resolve(ready[1])}
      })
      server.once('error',error=>{clearTimeout(timeout);reject(error)})
      server.once('exit',code=>{clearTimeout(timeout);reject(new Error('Server exited '+code))})
    })
    const get=route=>fetch(origin+route,{headers:{connection:'close'},signal:AbortSignal.timeout(30000)})
    const current=await (await get('/api/state')).json()
    assert.ok(Number.isSafeInteger(current.revision)&&current.token,'No initial revision or session token')
    const headers={origin,'content-type':'application/json','x-modeler-token':current.token,connection:'close'}
    const archive=async()=>Buffer.from(await (await get('/api/download')).arrayBuffer())
    const request=async(op,data,revision,status=200,object=original.object)=>{
      const response=await fetch(origin+'/api/edit',{
        method:'POST',headers,body:JSON.stringify({op,object,data,revision}),signal:AbortSignal.timeout(30000)
      })
      const body=await response.json()
      assert.equal(response.status,status,JSON.stringify(body).slice(0,500))
      if(status===200)assert.equal(body.revision,revision+1,'revision should advance once')
      return body
    }

    const clean=await archive(), defaultArgs=evidence.cases['shading-persp'].payload
    await request('uv_project_from_view',defaultArgs,current.revision+1,409)
    assert.deepEqual(await archive(),clean)
    const badView=(patch)=>({view:{...defaultArgs.view,...patch}})
    for(const patch of [
      {ids:[0,0]},{ids:[0,2]},{uvMap:'Other UV'},{ids:[]},{view:null},
      badView({kind:'ORTHO'}),badView({width:0}),badView({height:0}),
      badView({viewMatrix:Array(16).fill(0)}),badView({projectionMatrix:Array(16).fill(0)})
    ]){
      await request('uv_project_from_view',{...defaultArgs,...patch},current.revision,422)
      assert.deepEqual(await archive(),clean)
    }
    assert.equal((await (await get('/api/state')).json()).revision,current.revision)
    console.log('PASS stale revision and 10 invalid requests, no writes')
    let revision=current.revision
    const selected=new Set(evidence.selectedLoops)
    const results=[]
    for(const [name,test] of Object.entries(evidence.cases)){
      await request('uv_project_from_view',test.payload,revision++)
      const saved=await archive()
      assert.notDeepEqual(saved,clean,name+' did not save')
      await writeFile(out,saved)
      const reopened=inspect(out)
      assert.deepEqual(reopened.invariants,original.invariants,name+' changed source invariants')
      assert.equal(reopened.coordinates.length,original.coordinates.length)
      let error=0
      for(const [i,coord] of reopened.coordinates.entries()){
        if(!selected.has(i))assert.deepEqual(coord,original.coordinates[i],name+' touched unselected UV corners')
        error=Math.max(error,...coord.map((v,j)=>Math.abs(v-test.coordinates[i][j])))
      }
      assert.ok(error<=8e-6,name+' max oracle delta '+error)
      await request('undo',{},revision++)
      assert.deepEqual(await archive(),clean,name+' undo not byte-exact')
      assert.deepEqual(await readFile(source),originalBytes,name+' source file modified')
      results.push({name,source:test.source,kind:test.payload.view.kind,width:test.payload.view.width,
                    height:test.payload.view.height,revision,error})
      console.log('PASS real HTTP archive/oracle and exact undo',name,'delta',error)
    }
    await writeFile(path.join(directory,'uv15-http-oracle.json'),JSON.stringify(results,null,2))
    console.log('PASS',results.length,'real HTTP archive/oracle/Undo calls; evidence:',directory)
  }catch(error){
    console.error(stderr.slice(-5000))
    throw error
  }finally{
    server.kill()
    await exited.catch(()=>{})
  }
}

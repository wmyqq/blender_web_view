import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MESH-11: local-axis native Symmetrize, preserved data and atomic rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh11-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MESH11 ')).slice(7))
  native(['--python-exit-code','13','--python',fixture,'--','create',source])
  const sourceBefore=await fs.readFile(source)

  const child=spawn(process.execPath,['server/index.mjs'],{
    cwd:appDir,env:{...process.env,MODELER_DATA:project,BLENDER_BIN:bin,XDG_CONFIG_HOME:config,BLEND_SOURCE:source,PORT:'0'},
    stdio:['ignore','pipe','pipe'],
  })
  const done=once(child,'exit')
  const args=await new Promise((resolve,reject)=>{
    let logs='', stderr=''
    child.stderr.on('data',x=>stderr+=x)
    child.stdout.on('data',x=>{logs+=x;const m=logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Startup '+code+': '+stderr))})
    const timer=setTimeout(()=>{child.kill();reject(new Error(stderr||'Startup timed out'))},27000)
  })

  function fetchLocal(url,options={}){
    return fetch(args+url,{...options,headers:{...options.headers,Connection:'close'}})
  }
  const archive=async()=>Buffer.from(await (await fetchLocal('/api/download')).arrayBuffer())
  const name='Asymmetric Panel'
  const state=await (await fetchLocal('/api/state?object='+encodeURIComponent(name))).json()
  const original=await archive()
  let revision=state.revision
  async function post(op,object,data,status){
    const r=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':state.token},
      body:JSON.stringify({op,object,data,revision})})
    const j=await r.json()
    assert.equal(r.status,status,JSON.stringify(j).slice(0,300))
    if(status===200) assert.equal(j.revision,++revision)
    return j
  }
  const body={mode:'f',ids:[0],direction:'-X',distance:0.0001}
  try{
    for(const [target,changes] of [[name,{mode:'v'}],[name,{direction:'bad'}],[name,{distance:-1}],[name,{direction:'-Z'}],['Adjacent Panel',{}]]){
      const j=await post('symmetrize',target,{...body,...changes},422)
      assert.ok(j.error)
      assert.deepEqual(await archive(),original)
    }
    for(const [axis,max] of [['-X',2],['+X',4]]){
      const r=await post('symmetrize',name,{...body,direction:axis},200)
      assert.deepEqual(r.mesh.count,[9,10,3])
      const output=path.join(project,'result.blend')
      await fs.writeFile(output,await archive())
      const got=summarize(native([output,'--python-exit-code','13','--python',fixture,'--','read']))
      assert.equal(got.location,20)
      assert.deepEqual(got.counts,[9,10,3])
      const f=got.faces.filter(x=>x.material===0)
      const xs=f.flatMap(x=>x.coords.map(c=>c[0]))
      assert.equal(f.length,2)
      assert.equal(Math.min(...xs),-max)
      assert.equal(Math.max(...xs),max)
      const signed=axis[0]==='-'?-1:1
      for(const face of f){
        assert(face.normal>.99)
        face.coords.forEach(([x,y],index)=>{
          assert.ok(Math.abs(face.uv[index][0]-signed*Math.abs(x))<1e-6)
          assert.ok(Math.abs(face.uv[index][1]-y)<1e-6)
        })
      }
      assert.deepEqual(got.faces.find(x=>x.material===1).uv,[[8,-1],[10,-1],[9,1]])
      await post('undo',name,{},200)
      assert.deepEqual(await archive(),original)
    }
    assert.deepEqual(await fs.readFile(source),sourceBefore)
  } finally {
    child.kill()
    await done
  }
})

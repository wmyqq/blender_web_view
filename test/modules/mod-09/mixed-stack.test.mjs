import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

test('MOD-09: ordered native Array/Subsurf save and atomic budget rejection', {timeout:95000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mod09-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'fixture.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=linuxargs=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...linuxargs],
    {encoding:'utf8',timeout:25000,env:{...process.env,XDG_CONFIG_HOME:config}})
  const summarize=out=>JSON.parse(out.split('\n').find(line=>line.startsWith('MOD09_NATIVE ')).slice(13))
  const reference=summarize(native(['--python-exit-code','13','--python',fixture,'--','create',source]))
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
  const read=async (name='')=>{
    const response=await fetchLocal('/api/state?object='+encodeURIComponent(name))
    assert.equal(response.status,200)
    return response.json()
  }
  const download=async()=>{
    const r=await fetchLocal('/api/download')
    assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const counts=m=>[m.vertices.length,m.edges.length,m.faces.length]
  function components(mesh){
    const adjacency=Array.from(mesh.vertices,()=>[])
    for(const [a,b] of mesh.edges){adjacency[a].push(b); adjacency[b].push(a)}
    const seen=new Uint8Array(adjacency.length), group=[]
    for(let i=0;i<seen.length;i++){
      if(seen[i])continue
      seen[i]=1
      let min=Infinity,max=-Infinity,count=0
      const queue=[i]
      while(queue.length){
        const x=queue.pop(), v=mesh.vertices[x][0]
        min=Math.min(min,v);max=Math.max(max,v);count++
        for(const y of adjacency[x])if(!seen[y]){seen[y]=1;queue.push(y)}
      }
      group.push([(min+max)/2,count])
    }
    return group.sort((a,b)=>a[0]-b[0])
  }
  function checkOrder(mesh,name){
    const expected=reference[name], e=mesh.evaluated
    assert(e,name+' fallback cage only')
    assert.deepEqual(mesh.count,expected.cage)
    assert.deepEqual(mesh.modifiers,expected.order)
    assert.deepEqual(counts(e),expected.counts)
    const got=components(e)
    assert.deepEqual(got.map(row=>row[1]),expected.groupSizes)
    for(const [i,row] of got.entries())assert.ok(Math.abs(row[0]-expected.centers[i])<2e-6)
    return got[1][0]-got[0][0]
  }
  const names=Object.keys(reference)
  const first=names[0], second=names[1]
  const update=(modifier,settings)=>({method:'update',modifier,settings})
  const add={method:'add'}
  try {
    const s=await read(first)
    let revision=s.revision
    const token=s.token
    const post=async(object,op,data={},status=200)=>{
      const res=await fetchLocal('/api/edit',{method:'POST',headers:{origin:args,'content-type':'application/json','x-modeler-token':token},
        body:JSON.stringify({op,object,data,revision})})
      const json=await res.json()
      assert.equal(res.status,status,JSON.stringify(json).slice(0,400))
      if(status===200){assert.equal(json.revision,revision+1);revision=json.revision}
      return json
    }
    const archive0=await download()
    assert.deepEqual(s.mesh.modifiers,['ARRAY'])
    const step1=await post(first,'subdivision_modifier',add)
    const sName=step1.configuredSubdivision??step1.mesh.modifierInfo[1].name
    assert.deepEqual(step1.mesh.modifiers,['ARRAY','SUBSURF'])
    assert.deepEqual(counts(step1.mesh.evaluated),[78,144,72])
    const archive1=await download()
    const step2=await post(first,'subdivision_modifier',update(sName,{levels:2}))
    const spacingA=checkOrder(step2.mesh,first)
    const archive2=await download()
    const step3=await post(second,'array_modifier',add)
    const aName=step3.configuredArray??step3.mesh.modifierInfo[1].name
    assert.deepEqual(step3.mesh.modifiers,['SUBSURF','ARRAY'])
    assert.deepEqual(counts(step3.mesh.evaluated),[196,384,192])
    const archive3=await download()
    const step4=await post(second,'array_modifier',update(aName,{count:3,useConstantOffset:true,constantOffset:[.25,0,0]}))
    const spacingB=checkOrder(step4.mesh,second)
    assert(spacingA-spacingB>.1)
    assert.equal(step4.mesh.modifierInfo[0].subdivision.renderLevels,1)
    const archive4=await download()
    const saved=path.join(project,'saved.blend')
    await fs.writeFile(saved,archive4)
    assert.deepEqual(summarize(native([saved,'--python-exit-code','13','--python',fixture,'--','inspect',...names])),reference)
    t.diagnostic(`MOD09_HTTP_STACK_ORDER ${spacingA} ${spacingB}; native reopen agrees`)

    for(const [object,op,data,isBudget] of [
      ['Budget Mixed','array_modifier',update('Copies',{count:32}),true],
      ['Merge Mixed','array_modifier',update('Copies',{count:4}),false],
      ['Merge Mixed','subdivision_modifier',update('Smooth',{levels:1}),false],
      ['Other Visible','array_modifier',update('Copies',{count:4}),false],
      [first,'array_modifier',add,false],
      [first,'subdivision_modifier',add,false],
      [second,'array_modifier',update(aName,{count:3}),false],
    ]){
      const before=await read(object)
      if(object==='Merge Mixed'||object==='Other Visible')assert.equal(before.mesh.evaluated,null)
      if(isBudget)assert.deepEqual(counts(before.mesh.evaluated),[2316,4608,2304])
      const bad=await post(object,op,data,422)
      if(isBudget)assert.match(bad.error,/上限/)
      const state=await read(object)
      assert.equal(state.revision,revision)
      assert.deepEqual(state.mesh.modifierInfo,before.mesh.modifierInfo)
      assert.deepEqual(await download(),archive4)
    }
    t.diagnostic('MOD09_HTTP_REJECT_NO_WRITE 7/7')
    for(const [idx,bytes] of [archive3,archive2,archive1,archive0].entries()){
      await post(idx<2?second:first,'undo')
      assert.deepEqual(await download(),bytes)
    }
    assert.deepEqual(await fs.readFile(source),sourceBefore)
    t.diagnostic('MOD09_HTTP_UNDO_BYTES 4/4; source unchanged')
  } finally {
    if(child.exitCode===null)child.kill('SIGTERM')
    await done
  }
})

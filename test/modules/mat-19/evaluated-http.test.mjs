import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('fixture.py',import.meta.url))
const nativeBudget=fileURLToPath(new URL('budget-domain.py',import.meta.url))
const bin=process.env.BLENDER_BIN||'blender'
const blender=/[\\/]/.test(bin)?path.resolve(bin):bin
const authorized=new Set(['01 SOLIDIFY','02 SOLIDIFY COMPLEX','03 TRIANGULATE','04 EDGE_SPLIT','05 WELD'])
const priorUnsupported=new Set(['08 GN REORDER','09 GN INSTANCE'])
const priorGrayEvaluated=new Set(['06 MIXED','07 DISABLED'])
function sameMesh(row,witness,label){
  for(const k of ['vertices','edges','faces','tri'])assert.deepEqual(row[k],witness[k],label+' '+k)
  assert.deepEqual([row.vertices.length,row.edges.length,row.faces.length],witness.count,label+' counts')
  assert.ok(row.tri.every(t=>t.length===4&&row.faces[t[3]]&&t.slice(0,3).every(v=>row.faces[t[3]].includes(v))),label+' triangle polygon IDs')
}
function exact(row,witness,label,evaluated){
  sameMesh(row,witness,label)
  const c=row.materialColors
  assert.ok(c,label+' materialColors')
  assert.equal(c.block,null,label)
  assert.equal(c.surfaceSource,evaluated?'EVALUATED':undefined,label+' palette domain stamp')
  assert.equal(c.faceColor.length,row.faces.length,label+' palette row count')
  assert.deepEqual(c.faceColor.map(i=>c.palette[i]),witness.rgb,label+' native scene-linear RGB per actual ordered polygon')
}

test('MAT-19 native evaluated Solidify/Triangulate/EdgeSplit/Weld palette matches displayed topology; old scope, budgets and archive unchanged',
  {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'mat19-evaluated-'))
  const data=path.join(tmp,'archive'),source=path.join(tmp,'source.blend'),journal=path.join(data,'history.json')
  const env={...process.env,BLENDER_BIN:blender,XDG_CONFIG_HOME:path.join(tmp,'xdg'),PYTHONDONTWRITEBYTECODE:'1'}
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(tmp,{recursive:true,force:true})
  })
  const native=(load,script,args=[])=>execFileSync(blender,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',script,...(args.length?['--',...args]:[])],
    {env,encoding:'utf8',timeout:25000,maxBuffer:1024*1024})
  assert.match(native([],fixture,['create',source]),/MAT19_FIXTURE_PASS/)
  const sourceBefore=await fs.readFile(source)
  const witnessPath=path.join(tmp,'native-original.json')
  assert.match(native([source],fixture,['inspect',witnessPath]),/MAT19_ORACLE_PASS/)
  const witness=JSON.parse(await fs.readFile(witnessPath)),oracle=witness.mesh
  const budget=native([source],nativeBudget)
  assert.match(budget,/MAT19_NATIVE_DOMAIN_AND_BUDGET_PASS/)
  for(let i=0;i<4;i++)assert.match(budget,new RegExp('BUDGET '+i+' '))
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,
    MODELER_DATA:data,BLEND_SOURCE:source,PORT:'0'},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let stdout='',stderr=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+stderr)),24000)
    proc.stdout.on('data',buf=>{
      stdout=(stdout+buf).slice(-8192)
      const m=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',buf=>{stderr=(stderr+buf).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+stderr))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(15000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(name){
    const r=await request('/api/state?object='+encodeURIComponent(name)),s=await r.json()
    assert.equal(r.status,200,JSON.stringify(s).slice(0,350));assert.equal(s.mesh.name,name)
    return s
  }
  async function download(){
    const r=await request('/api/download');assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const init=await state('00 RAW'),before=await download(),history=await fs.readFile(journal)
  const archiveFiles=(await fs.readdir(data)).sort()
  let coloredEvaluated=0
  for(const name of Object.keys(oracle)){
    const s=await state(name),w=oracle[name],label='active '+name
    assert.equal(s.revision,init.revision)
    assert.deepEqual(s.objectSelection,witness.selection)
    assert.equal(s.frame,witness.frame)
    assert.deepEqual(s.objects,init.objects)
    sameMesh(s.mesh,w.raw,label+' raw')
    if(priorUnsupported.has(name)){
      assert.equal(s.mesh.materialColors.block,'不能确定实例的显示材质，保持灰色')
    }else exact(s.mesh,w.raw,label+' raw',false)
    const solved=s.mesh.evaluated
    if(authorized.has(name)){
      assert.ok(solved,label);assert.equal(solved.surfaceSource,'EVALUATED')
      exact(solved,w.eval,label+' solved',true);coloredEvaluated++
    }else if(priorGrayEvaluated.has(name)){
      assert.ok(solved,label);assert.equal(solved.surfaceSource,'EVALUATED')
      sameMesh(solved,w.eval,label+' gray solved')
      assert.equal(Object.hasOwn(solved,'materialColors'),false)
    }else assert.equal(solved,null,label+' no new geometry admission')
    assert.deepEqual(s.context.filter(o=>o.kind==='MESH').map(o=>o.name).sort(),
      Object.keys(oracle).filter(n=>n!==name).sort(),label+' context geometry preserved')
    for(const row of s.context.filter(o=>o.kind==='MESH')){
      const other=row.name,ow=oracle[other],tag=label+' context '+other
      // Context never previously evaluated EdgeSplit. Keep this contract.
      const evaluatedContext=(authorized.has(other)&&other!=='04 EDGE_SPLIT')||priorGrayEvaluated.has(other)
      assert.equal(row.surfaceSource,evaluatedContext?'EVALUATED':'ORIGINAL',tag)
      sameMesh(row,evaluatedContext?ow.eval:ow.raw,tag)
      if(evaluatedContext&&authorized.has(other)){
        exact(row,ow.eval,tag,true);coloredEvaluated++
      }else if(priorUnsupported.has(other)||priorGrayEvaluated.has(other)){
        assert.equal(Object.hasOwn(row,'materialColors'),false,tag+' stays gray')
      }else exact(row,ow.raw,tag,false)
    }
  }
  assert.equal(coloredEvaluated,41,'five active evaluated and four context evaluated variants across ten snapshots')
  const r=await request('/api/preview-frame',{method:'POST',headers:{Origin:origin,'x-modeler-token':init.token,
    'Content-Type':'application/json'},body:JSON.stringify({object:'01 SOLIDIFY',frame:3,sequence:1,revision:init.revision})})
  const preview=await r.json()
  assert.equal(r.status,200,JSON.stringify(preview).slice(0,350))
  assert.equal(preview.mesh.evaluated,null);assert.equal(preview.mesh.materialColors.palette.length,0)
  assert.ok(preview.context.filter(o=>o.kind==='MESH').every(o=>!Object.hasOwn(o,'materialColors')))
  const back=await state('00 RAW')
  for(const field of ['revision','mesh','objects','objectSelection','context','frame'])assert.deepEqual(back[field],init[field])
  assert.deepEqual(await fs.readFile(journal),history)
  assert.deepEqual((await fs.readdir(data)).sort(),archiveFiles)
  assert.deepEqual(await download(),before)
  assert.deepEqual(await fs.readFile(source),sourceBefore)
  const archive=path.join(tmp,'reopened.blend'),reopenWitness=path.join(tmp,'native-reopen.json')
  await fs.writeFile(archive,before)
  assert.match(native([archive],fixture,['inspect',reopenWitness]),/MAT19_ORACLE_PASS/)
  assert.deepEqual(JSON.parse(await fs.readFile(reopenWitness)),witness,
    'native original/solved face domain, material slots, selection, modifiers and frame preserved after archive reopen')
})

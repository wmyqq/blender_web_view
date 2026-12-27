/** Real native history replacement and rollback. Explicit CLI, no benchmark. */
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdir,readFile,readdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
if(!process.env.NODE_TEST_CONTEXT)await verify()
async function verify(){
 const app=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'/tmp/ui31-f9-proof')
 await mkdir(out,{recursive:true})
 const fixture=fileURLToPath(new URL('./native_bevel_weight_f9.py',import.meta.url))
 const source=path.join(out,'base.blend'),work=path.join(out,'data')
 const bin=process.env.BLENDER_BIN||'blender'
 const native=(load,action,...args)=>execFileSync(bin,['-b','-Y','-t','1',...(load?[load]:['--factory-startup']),'--python-exit-code','13','--python',fixture,'--',action,...args],{encoding:'utf8',timeout:90000})
 native(null,'create',source)
 const initialSource=await readFile(source)
 const sha=x=>createHash('sha256').update(x).digest('hex')
 const env={...process.env,BLENDER_BIN:bin,BLEND_SOURCE:source,MODELER_DATA:work,PORT:'0'}
 const server=spawn(process.execPath,['server/index.mjs'],{cwd:app,env,stdio:['ignore','pipe','pipe']})
 const exited=once(server,'exit');let stderr=''
 server.stderr.on('data',x=>stderr+=x)
 try{
  const origin=await new Promise((resolve,reject)=>{let log='';const t=setTimeout(()=>reject(Error('startup '+stderr)),35000)
   server.stdout.on('data',v=>{log+=v;const m=log.match(/MODELER_READY (http:\/\/[^\s]+)/);if(m){clearTimeout(t);resolve(m[1])}})
   server.once('exit',code=>{clearTimeout(t);reject(Error('server exited '+code+' '+stderr))})})
  const get=async p=>fetch(origin+p,{headers:{Connection:'close'}})
  const state=async()=>await(await get('/api/state?object=Cube')).json()
  const archive=async()=>Buffer.from(await(await get('/api/download')).arrayBuffer())
  const initial=await state(),token=initial.token,before=await archive()
  const journal=async()=>JSON.parse(await readFile(path.join(work,'history.json'),'utf8'))
  const snapshot=async()=>({archive:sha(await archive()),journal:sha(await readFile(path.join(work,'history.json'))),files:(await readdir(work)).sort(),state:(await state()).revision})
  const req=async(op,data,revision,object='Cube',status=200)=>{
   const r=await fetch(origin+'/api/edit',{method:'POST',headers:{Connection:'close',origin,'content-type':'application/json','x-modeler-token':token},
     body:JSON.stringify({op,object,revision,data}),signal:AbortSignal.timeout(60000)})
   const body=await r.json();assert.equal(r.status,status,JSON.stringify(body).slice(0,1000));return body
  }
  const inspect=async(label,bytes)=>{
   const file=path.join(out,label+'.blend');await writeFile(file,bytes)
   const log=native(file,'inspect');await writeFile(path.join(out,label+'-native.log'),log)
   const value=JSON.parse(log.split('\n').find(l=>l.startsWith('WEIGHT_F9 ')).slice(10))
   await writeFile(path.join(out,label+'-native.json'),JSON.stringify(value))
   return value
  }
  assert.equal(initial.revision,0);assert.equal(initial.lastEdgeBevelWeight,null)
  const base=await inspect('00-initial',before),j0=await journal()
  const ids=[2,0],r1=await req('edge_bevel_weight',{mode:'e',ids,value:.25},0)
  assert.equal(r1.revision,1);assert.equal(r1.lastEdgeCrease,null);assert.deepEqual(r1.selected,ids);assert.deepEqual(r1.lastEdgeBevelWeight,{object:'Cube',ids,value:.25})
  const j1=await journal();assert.deepEqual(j1.entries.length,2);assert.equal(j1.lastEdgeBevelWeight.previous,j0.entries[0]);assert.equal(j1.lastEdgeBevelWeight.id,j1.entries[1])
  const first=await archive(),n1=await inspect('01-weight',first)
  const beforeReject=await snapshot()
  const rejected=[
   ['adjust_edge_crease',{value:.5},1,'Cube',409],
   ['adjust_edge_bevel_weight',{value:.75},0,'Cube',409],
   ['adjust_edge_bevel_weight',{value:.75},1,'Other',422],
   ['adjust_edge_bevel_weight',{value:.5,ids:[1]},1,'Cube',422],
   ['adjust_edge_bevel_weight',{value:.25},1,'Cube',422],
   ['adjust_edge_bevel_weight',{value:2},1,'Cube',422],
   ['adjust_edge_bevel_weight',{value:0},1,'Cube',422] // Native noop against original zero-valued selected edges.
  ]
  for(const r of rejected){await req(...r);assert.deepEqual(await snapshot(),beforeReject)}
  const r2=await req('adjust_edge_bevel_weight',{value:.75},1)
  assert.equal(r2.revision,2);assert.deepEqual(r2.selected,ids);assert.deepEqual(r2.lastEdgeBevelWeight,{object:'Cube',ids,value:.75})
  const j2=await journal();assert.equal(j2.entries.length,2);assert.equal(j2.entries[0],j1.entries[0]);assert.notEqual(j2.entries[1],j1.entries[1])
  assert.equal(j2.lastEdgeBevelWeight.previous,j1.entries[0]);assert.equal(j2.cursor,1)
  assert.ok(!(await readdir(work)).includes(j1.entries[1]+'.blend'))
  const adjusted=await archive(),n2=await inspect('02-adjusted',adjusted)
  for(const [r,v] of [[n1,.25],[n2,.75]]){
   for(const k of ['vertices','edges','faces','uv','modifier','matrix','crease'])assert.deepEqual(r[k],base[k])
   for(const [i,old] of base.values.entries())assert.equal(r.values[i],ids.includes(i)?Math.fround(v):old)
   assert.deepEqual([...r.selected].sort((a,b)=>a-b),[0,2])
  }
  assert.notDeepEqual(n1.evaluated,n2.evaluated)
  const u=await req('undo',{},2);assert.equal(u.revision,3);assert.equal(u.lastEdgeBevelWeight,null);assert.deepEqual(await archive(),before)
  const uSnap=await snapshot();await req('adjust_edge_bevel_weight',{value:.8},3,'Cube',409);assert.deepEqual(await snapshot(),uSnap)
  const redo=await req('redo',{},3);assert.equal(redo.revision,4);assert.deepEqual(await archive(),adjusted);assert.deepEqual(redo.lastEdgeBevelWeight,r2.lastEdgeBevelWeight)
  const sharp=await req('edge_sharp',{mode:'e',ids,sharp:true},4);assert.equal(sharp.revision,5);assert.equal(sharp.lastEdgeBevelWeight,null)
  const sharpSnap=await snapshot();await req('adjust_edge_bevel_weight',{value:.8},5,'Cube',409);assert.deepEqual(await snapshot(),sharpSnap)
  const crease=await req('edge_crease',{mode:'e',ids,value:.5},5);assert.equal(crease.lastEdgeBevelWeight,null);assert.equal(crease.lastEdgeCrease.value,.5)
  const creaseSnap=await snapshot();await req('adjust_edge_bevel_weight',{value:.8},6,'Cube',409);assert.deepEqual(await snapshot(),creaseSnap)
  const weight=await req('edge_bevel_weight',{mode:'e',ids,value:.5},6);assert.equal(weight.lastEdgeCrease,null);assert.equal(weight.lastEdgeBevelWeight.value,.5)
  const weightSnap=await snapshot();await req('adjust_edge_crease',{value:.8},7,'Cube',409);assert.deepEqual(await snapshot(),weightSnap)
  assert.deepEqual(await readFile(source),initialSource)
  const result={pass:true,sourceSha:sha(initialSource),initialSha:sha(before),firstSha:sha(first),adjustedSha:sha(adjusted),rejectedNoWrites:rejected.length+4,
   originalEntry:j0.entries[0],firstEntry:j1.entries[1],adjustedEntry:j2.entries[1],historyLengthBefore:2,historyLengthAfter:2,
   undoOriginal:true,redoAdjusted:true,sourceUnchanged:true,ordinaryUnsupportedClears:true,exactNativeValues:true,protectedCrease:true,evaluatedBevelChanged:true,mutualExclusion:true}
  await writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log('PASS',JSON.stringify(result))
 }catch(e){console.error(stderr);throw e}finally{server.kill();await exited.catch(()=>{})}
}

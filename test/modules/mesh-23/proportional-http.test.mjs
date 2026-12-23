import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('proportional-fixture.py',import.meta.url))
const primary='Proportional primary',scaled='Proportional scaled'
const nearly=(a,b,eps=1e-6)=>Math.abs(a-b)<=eps
const smooth=x=>{let t=Math.max(0,1-x/2);return t*t*(3-2*t)}

test('read-only native proportional previews and native G archive preserve original identities and reject unsafe scopes',
  {timeout:110000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh23-'))
  const archive=path.join(dir,'data'),source=path.join(dir,'source.blend'),oracle=path.join(dir,'oracle.json')
  // Resolve the existing relative library reference against the same folder
  // as native checkpoints; moving a download elsewhere does not pack links.
  const output=path.join(archive,'download-oracle.blend')
  const env={...process.env,BLENDER_USER_CONFIG:path.join(dir,'config'),XDG_CONFIG_HOME:path.join(dir,'xdg')}
  const bin=process.env.BLENDER_BIN||'blender', blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  const native=(mode,args,blend=[])=>execFileSync(blender,
    ['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
    {timeout:23000,encoding:'utf8',maxBuffer:512*1024,env})
  let child,closed
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null)child.kill()
    if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
    await fs.rm(dir,{recursive:true,force:true})
  })
  native('fixture',[source])
  const originalSource=await fs.readFile(source)
  const library=path.join(dir,'external-mesh.blend'),originalLibrary=await fs.readFile(library)
  native('oracle',[oracle],[source])
  const truth=JSON.parse(await fs.readFile(oracle,'utf8'))
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,
    BLENDER_BIN:blender,BLEND_SOURCE:source,MODELER_DATA:archive,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('startup deadline '+err)),25000)
    child.stdout.on('data',b=>{
      out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code+': '+err))})
  })
  const call=async(url,options={})=>fetch(origin+url,{...options,headers:{...options.headers,Connection:'close'},
    signal:AbortSignal.timeout(20000)})
  async function state(name){
    const r=await call('/api/state?object='+encodeURIComponent(name))
    const x=await r.json();assert.equal(r.status,200,JSON.stringify(x).slice(0,500));assert.equal(x.mesh.name,name);return x
  }
  async function bytes(){
    const r=await call('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(primary)
  assert.equal(init.mesh.proportionalMoveBlock,null)
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  const stamp=async()=>({journal:await fs.readFile(path.join(archive,'history.json')),
    files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort(),bytes:await bytes()})
  const old=await stamp()
  const params={ids:[0],radius:2,connected:false}
  const pp=(body,h=headers)=>call('/api/proportional-preview',{method:'POST',headers:h,body:JSON.stringify(body)})
  const ep=body=>call('/api/edit',{method:'POST',headers,body:JSON.stringify(body)})
  const req=(object=primary,data=params,revision=init.revision)=>({revision,object,...data})
  const edit=(object=primary,data={...params,delta:[.24,-.33,.67]},revision=init.revision)=>
    ({op:'proportional_move',object,revision,data})
  async function refuse(response,code,pattern){
    assert.equal(response.status,code,await response.clone().text())
    if(pattern)assert.match((await response.json()).error,pattern)
    assert.deepEqual(await stamp(),old)
  }
  await refuse(await pp(req(),{...headers,Origin:'http://example.invalid'}),403)
  await refuse(await pp(req(),{...headers,'x-modeler-token':'wrong'}),403)
  for(const data of [
    {...params,radius:0},{...params,radius:101},{...params,connected:'true'},
    {...params,ids:[0,0]},{...params,ids:[]},{...params,ids:[true]},
    {...params,weights:[1]},{...params,sequence:1},
  ])await refuse(await pp(req(primary,data)),400)
  await refuse(await pp(req(primary,params,init.revision+1)),409)
  for(const data of [
    {...params,radius:0,delta:[1,0,0]},
    {...params,connected:1,delta:[1,0,0]},
    {...params,ids:[0,0],delta:[1,0,0]},
    {...params,ids:[99],delta:[1,0,0]},
    {...params,delta:[0,0,0]},
    {...params,delta:[1,2]},
    {...params,delta:[1,0,0],weights:[1]},
  ])await refuse(await ep(edit(primary,data)),422)
  for(const [name,pattern] of [
    ['Hidden vertex',/隐藏/],['Large coords',/坐标/],['Large world',/坐标/],
    ['Negative scale',/反射/],['Tiny scale',/缩放/],['Modifier',/修改器/],
    ['Mirror edit',/对称/],['Shape',/原始|形态键/],['Shared 1',/独占|原始/],
    ['Collection locked',/可选/],['Local object override Mesh',/独占|本地/],['Linked Mesh',/独占|本地/],
  ]){
    const current=await state(name)
    assert.match(current.mesh.proportionalMoveBlock,pattern)
    await refuse(await pp(req(name)),422,pattern)
    await refuse(await ep(edit(name)),422,pattern)
  }
  await refuse(await pp(req('Duplicate faces')),422,/重复面|拓扑/)
  await refuse(await ep(edit('Duplicate faces')),422,/重复面|拓扑/)

  async function preview(name,data){
    const expected=req(name,data)
    const response=await pp(expected)
    const out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out).slice(0,500))
    assert.deepEqual(Object.keys(out).sort(),[...Object.keys(expected),'vertexCount','weights'].sort())
    for(const key of Object.keys(expected))assert.deepEqual(out[key],expected[key])
    assert.equal(out.vertexCount,6);assert.equal(out.weights.length,6)
    assert.ok(out.weights.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
    for(const id of data.ids)assert.equal(out.weights[id],1)
    return out.weights
  }
  const ordinary=await preview(primary,params)
  assert.ok(ordinary.every((v,i)=>nearly(v,[1,.5,smooth(Math.SQRT2),.5,smooth(Math.hypot(.5,.1)),0][i])))
  const connected=await preview(primary,{...params,connected:true})
  assert.ok(connected.every((v,i)=>nearly(v,[1,.5,smooth(Math.SQRT2),.5,0,0][i])))
  assert.ok((await preview(primary,{...params,radius:.75,connected:true})).slice(1).every(w=>w===0))
  await preview(primary,{...params,ids:[3,0]}) // exact order retained
  const scaledParams={...params,connected:true}
  const weights=await preview(scaled,scaledParams)
  assert.equal(weights[1],0) // local distance 1, world distance 2
  assert.ok(nearly(weights[3],.84375,1e-5))
  assert.deepEqual(await stamp(),old)
  assert.deepEqual((await state(primary)).mesh,init.mesh)
  const frames=await call('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:primary,frame:2,sequence:1,revision:init.revision})})
  assert.equal(frames.status,200)
  assert.match((await frames.json()).mesh.proportionalMoveBlock,/预览帧/)
  assert.deepEqual(await stamp(),old)
  const editRequest=edit(scaled,{...scaledParams,delta:[.24,-.33,.67]})
  if(process.platform!=='win32'&&process.getuid?.()!==0){
    // True native write then save failure; the next valid same-revision
    // request must not start from the unpublished mutated positions.
    await fs.chmod(archive,0o500)
    try{
      const rejected=await ep(editRequest)
      assert.equal(rejected.status,422,await rejected.clone().text())
      assert.match((await rejected.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
    }finally{await fs.chmod(archive,0o700)}
    assert.deepEqual(await stamp(),old)
  }
  const r=await ep(editRequest)
  const committed=await r.json()
  assert.equal(r.status,200,JSON.stringify(committed).slice(0,500))
  assert.equal(committed.revision,init.revision+1)
  assert.equal(committed.history.at(-1),'比例移动')
  assert.deepEqual(committed.selected,[0])
  assert.equal(committed.proportionalMove.movedCount,2)
  for(let i=0;i<truth.native.length;i++){
    assert.ok(committed.mesh.vertices[i].every((x,j)=>nearly(x,truth.native[i][j],1e-6)))
  }
  const saved=await bytes()
  assert.notDeepEqual(saved,old.bytes)
  await fs.writeFile(output,saved)
  assert.match(native('check',[oracle],[output]),/MESH23_NATIVE_ORACLE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),originalSource)
  assert.deepEqual(await fs.readFile(library),originalLibrary)
  assert.equal((await pp(req(scaled,scaledParams))).status,409)
  const undo=await ep({op:'undo',revision:committed.revision,object:scaled,data:{}})
  assert.equal(undo.status,200);const previous=await undo.json()
  assert.deepEqual(await bytes(),old.bytes)
  const redo=await ep({op:'redo',revision:previous.revision,object:scaled,data:{}})
  assert.equal(redo.status,200);assert.deepEqual(await bytes(),saved)
})

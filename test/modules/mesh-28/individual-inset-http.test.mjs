import {individualInsetEligibility,individualInsetParameters,validIndividualInsetReceipt} from '../../../src/modules/mesh-28/individual-inset-ui.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('individual-inset-fixture.py',import.meta.url))
const primary='Authored even'
const good={mode:'f',ids:[0,1],thickness:.25,even:true,interpolate:true}
test('native Individual Inset exact native geometry and all archive attributes; refusals, undo/redo',
  {timeout:110000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh28-'))
  const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),oracle=path.join(temp,'oracle.json')
  const output=path.join(archive,'download-oracle.blend')
  const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'xdg'),BLENDER_USER_CONFIG:path.join(temp,'config')}
  const native=(mode,args,blend=[])=>execFileSync(blender,
    ['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
    {timeout:25000,encoding:'utf8',maxBuffer:1024*1024,env})
  let child,closed
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null)child.kill()
    if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
    await fs.rm(temp,{force:true,recursive:true})
  })
  native('create',[source])
  const library=path.join(temp,'external.blend')
  const oldSource=await fs.readFile(source),oldLibrary=await fs.readFile(library)
  native('oracle',[oracle],[source])
  const truth=JSON.parse(await fs.readFile(oracle,'utf8'))
  if(truth.version?.join('.')==='5.3.1')assert.match(native('guard53',[source]),/MESH28_SHARED_GUARD53_PASS 13 cases/)
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,
    BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('server startup '+err)),28000)
    child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+': '+err))})
  })
  const request=(route,opts={})=>fetch(origin+route,{...opts,headers:{...opts.headers,Connection:'close'},
    signal:AbortSignal.timeout(23000)})
  const state=async object=>{
    const response=await request('/api/state?object='+encodeURIComponent(object)),out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out).slice(0,500));assert.equal(out.mesh.name,object);return out
  }
  const download=async()=>{
    const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const stamp=async()=>({journal:await fs.readFile(path.join(archive,'history.json')),
    files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort(),bytes:await download()})
  const init=await state(primary)
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  let revision=init.revision
  const edit=(object,data,at=revision,op='inset_individual_faces')=>request('/api/edit',{method:'POST',headers,
    body:JSON.stringify({op,object,revision:at,data})})
  const first=await stamp()
  assert.equal(init.mesh.individualInsetBlock,null)
  const beforeObjectSelection=init.objectSelection
  const refuse=async(object,data,pattern,code=422,at=revision)=>{
    const r=await edit(object,data,at),body=await r.json()
    assert.equal(r.status,code,JSON.stringify(body))
    if(pattern)assert.match(body.error,pattern)
    assert.deepEqual(await stamp(),first)
  }
  const unauth=await request('/api/edit',{method:'POST',headers:{...headers,Origin:'http://example.invalid'},
    body:JSON.stringify({op:'inset_individual_faces',object:primary,revision,data:good})})
  assert.equal(unauth.status,403)
  await refuse(primary,good,/场景|版本/,409,revision+1)
  for(const raw of [{...good,mode:'e'},{...good,ids:[0]},{...good,ids:[0,0]},{...good,ids:[0,99]},
    {...good,thickness:0},{...good,thickness:-.25},{...good,thickness:.6},
    {...good,thickness:true},{...good,thickness:1e-10},{...good,even:1},{...good,interpolate:'yes'},{...good,extra:true}])
       await refuse(primary,raw,/独立面内插/)
  for(const [name,pattern] of [['Closed cube',/独立|闭壳/],['Adjacent',/独立|相邻/],['Custom normals',/角法线/],
    ['Adjacent loose',/相邻面/],['Adjacent folded',/相邻面/],['Adjacent reversed',/绕向/],['Hidden',/隐藏/],['Shared target',/独占/],['Modifier',/修改器/],['Invalid raw',/材质索引/],
    ['Shape keys',/独占|形态键/],[truth.version?.join('.')==='5.3.1'?'Local object override':'Local mesh override',/库覆写|独占/],['Linked mesh',/链接|独占/]]) {
    const current=await state(name);assert.match(current.mesh.individualInsetBlock,pattern);await refuse(name,good,pattern)
  }
  for(const name of ['Warped','Concave']) {
    assert.equal((await state(name)).mesh.individualInsetBlock,null)
    await refuse(name,good,/凸平面/)
  }
  for(const name of ['Crossing faces','Crossing loose edge','Crossing loose point','Crossing unrelated face']) {
    const current=await state(name);assert.equal(current.mesh.individualInsetBlock,null)
    await refuse(name,good,/范围/)
  }
  await refuse('Adjacent strip even',{...good,ids:[0,2]},/相邻/)
  await refuse('Adjacent strip even',{...good,ids:[0,1,2]},/相邻/)
  await refuse('Overshoot',good,/退化|绕序|内圈|凸四边面/)
  const explicit=await state('Explicit false hide');assert.equal(explicit.mesh.individualInsetBlock,null)
  await refuse('Explicit false hide',good,/属性/)
  const frame=await request('/api/preview-frame',{method:'POST',headers,body:JSON.stringify({object:primary,revision,sequence:1,frame:3})})
  assert.equal(frame.status,200);assert.match((await frame.json()).mesh.individualInsetBlock,/预览帧/)
  assert.deepEqual(await stamp(),first)
  assert.deepEqual((await state(primary)).mesh,init.mesh)

  // POSIX true save failure after successful native topology modification
  // and same-revision native retry.
  if(process.platform!=='win32'&&process.getuid?.()!==0){
    await fs.chmod(archive,0o500)
    try{
      const r=await edit(primary,good)
      assert.equal(r.status,422,await r.clone().text())
      assert.match((await r.json()).error,/Permission denied|Unable to open|Could not|无法|Error writing|不能|保存|打开/i)
    }finally{await fs.chmod(archive,0o700)}
    assert.deepEqual(await stamp(),first)
  }
  const checkpoints=[first.bytes],done=[]
  const cases=[[primary,[1,0],.25,true,true],['Authored bisector',[0,1],.25,false,false],['Sixteen plain',Array.from({length:16},(_,i)=>i),.2,true,true],
    ['Adjacent strip even',[0,1],.25,true,true],['Adjacent strip bisector',[1,2],.25,false,false],['Adjacent pair',[0,1],.25,true,false]]
  if(truth.version?.join('.')==='5.3.1'){
    for(const label of ['Shared UV selected source','Adjacent shared source']){
      assert.equal((await state(label)).mesh.individualInsetBlock,null)
      await refuse(label,good,/共享 UV|原始属性/)
    }
    cases.push(['Simple UV absent shared',[0,1],.25,true,true],['Adjacent UV absent shared',[0,1],.25,true,true])
  }
  for(const [name,ids,thickness,even,interpolate] of cases){
    const before=await state(name);assert.equal(before.mesh.individualInsetBlock,null)
    const data={mode:'f',ids,thickness,even,interpolate},response=await edit(name,data),out=await response.json()
    assert.equal(response.status,200,JSON.stringify(out));assert.equal(out.revision,++revision)
    assert.equal(out.history.at(-1),'独立面内插');assert.deepEqual(out.objectSelection,beforeObjectSelection)
    const scope=individualInsetEligibility({enabled:true,mode:'f',ids,mesh:before.mesh,
      object:name,epoch:1,revision:before.revision,workspace:'layout'}).scope
    assert.ok(scope,'browser omitted native scope '+name)
    const passed=individualInsetParameters(scope,{thickness:String(thickness),even,interpolate})
    assert.ok(passed,'browser refused native parameters '+name)
    assert.ok(validIndividualInsetReceipt(out,scope,passed),'browser refused native archive receipt '+name)
    const receipt=out.individualInset,n=ids.length
    assert.deepEqual(receipt.sourceFaces,[...ids].sort((a,b)=>a-b));assert.equal(receipt.thickness,thickness);assert.equal(receipt.even,even);assert.equal(receipt.interpolate,interpolate)
    assert.deepEqual([receipt.vertices.length,receipt.edges.length,receipt.faces.length,receipt.sideFaces.length],[4*n,4*n,n,4*n])
    assert.deepEqual(out.selected,receipt.faces)
    assert.deepEqual([receipt.vertices,receipt.edges,receipt.faces],truth[name].selected)
    assert.deepEqual(out.mesh.count,[before.mesh.count[0]+4*n,before.mesh.count[1]+8*n,before.mesh.count[2]+4*n])
    assert.equal(out.mesh.vertices.length,truth[name].co.length)
    assert.ok(out.mesh.vertices.every((v,i)=>v.every((x,j)=>Math.abs(x-truth[name].co[i][j])<1e-7)))
    assert.deepEqual(out.mesh.faces,truth[name].faces.map(f=>f[0]))
    if(name==='Adjacent strip even'){
      assert.deepEqual(before.mesh.count,[8,10,3]);assert.deepEqual(out.mesh.count,[16,26,11])
      const area=f=>Math.abs(f.reduce((sum,i,j)=>{
        const [x,y]=out.mesh.vertices[i],[xx,yy]=out.mesh.vertices[f[(j+1)%f.length]]
        return sum+x*yy-xx*y
      },0))/2
      assert.deepEqual(receipt.faces.map(i=>area(out.mesh.faces[i])),[2.25,2.25])
      const right=out.mesh.faces.find(f=>f.every(i=>out.mesh.vertices[i][0]>=1)&&area(f)===4)
      assert.ok(right,'right unselected quad remains area4')
      const shared=out.mesh.edges.find(e=>e.every(i=>out.mesh.vertices[i][0]===-1))
      assert.ok(shared,'shared source edge retained')
      assert.equal(out.mesh.faces.filter(f=>shared.every(v=>f.includes(v))).length,2)
    }
    const saved=await download();assert.notDeepEqual(saved,checkpoints.at(-1));checkpoints.push(saved);done.push(name)
  }
  await fs.writeFile(output,checkpoints.at(-1))
  assert.match(native('check',[oracle,...done],[output]),/MESH28_NATIVE_ORACLE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),oldSource)
  assert.deepEqual(await fs.readFile(library),oldLibrary)
  for(let i=checkpoints.length-2;i>=0;i--){
    const r=await edit(primary,{},revision,'undo');assert.equal(r.status,200)
    assert.equal((await r.json()).revision,++revision)
    assert.deepEqual(await download(),checkpoints[i])
  }
  for(let i=1;i<checkpoints.length;i++){
    const r=await edit(primary,{},revision,'redo');assert.equal(r.status,200)
    assert.equal((await r.json()).revision,++revision)
    assert.deepEqual(await download(),checkpoints[i])
  }
})

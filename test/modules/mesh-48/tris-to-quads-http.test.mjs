import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {test} from 'node:test'

const app = process.env.MESH48_INTEGRATION
const fixture = process.env.MESH48_FIXTURE
const bin = process.env.BLENDER_BIN || 'blender'
const angle = 40*Math.PI/180
const options = {faceThreshold:angle,shapeThreshold:angle,uvs:false,vcols:false,seam:false,sharp:false,materials:false}
const object='01_many_pairs'
const data={mode:'f',ids:[0,1,2,3],...options}
const start=async (dir, disabled=false)=>{
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:app,
    env:{...process.env,PORT:'0',MODELER_DATA:dir,BLEND_SOURCE:fixture,BLENDER_BIN:bin,
      ...(disabled?{MODELER_DISABLE_TRIS_TO_QUADS:'1'}:{})}})
  let output='',error=''
  child.stderr.on('data',b=>{error+=b})
  const url=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{child.kill();reject(new Error('server startup timeout: '+error))},35000)
    child.on('error',e=>{clearTimeout(timer);reject(e)})
    child.on('exit',code=>{clearTimeout(timer);reject(new Error('server exited '+code+': '+error))})
    child.stdout.on('data',b=>{
      output+=b
      const m=output.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
  })
  const request=(p,o)=>fetch(url+p,o)
  const state=async (name=object)=>{
    const r=await request('/api/state?object='+encodeURIComponent(name))
    assert.equal(r.status,200)
    return r.json()
  }
  const token=(await state()).token
  const download=async()=>{
    const r=await request('/api/download')
    assert.equal(r.status,200)
    return Buffer.from(await r.arrayBuffer())
  }
  const post=async(p,d,want=200,auth=true)=>{
    const r=await request(p,{method:'POST',headers:{Origin:url,'Content-Type':'application/json',
      'X-Modeler-Token':auth?token:'not-the-token'},body:JSON.stringify(d)})
    const value=await r.json()
    assert.equal(r.status,want,JSON.stringify(value))
    return value
  }
  const close=async()=>{if(child.exitCode===null){child.kill();await once(child,'exit')}}
  return {state,post,close,download}
}

test('CORE alias test: native multi-pair preview, stale/cancel, archive reopen and byte-identical undo',
  {timeout:120000,skip:!app||!fixture},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bwv-mesh48-http-'))
  let s
  try{
    s=await start(dir)
    const before=await s.state(), original=await s.download()
    assert.equal(before.trisToQuadsEnabled,true)
    assert.equal(before.mesh.trisToQuadsBlock,null)
    assert.deepEqual(before.mesh.count,[17,20,7])
    const revision=before.revision
    const preview=(sequence, triangles=data, target=object, want=200, rev=revision)=>
      s.post('/api/preview-tris-to-quads',{object:target,revision:rev,sequence,triangles},want)
    const short=await preview(1)
    assert.deepEqual(short.after,[17,18,5])
    assert.equal(short.selected.length,2)
    assert.equal((await s.post('/api/cancel-tris-to-quads',{object,revision,sequence:1,proof:short.proof})).cancelled,true)
    const write=(sequence,proof,want=200,patch={})=>s.post('/api/tris-to-quads',
      {op:'tris_to_quads',object,revision,data:{...data,confirm:true,sequence,proof,...patch}},want)
    await write(1,short.proof,422)
    await preview(2,data,object,409,revision+1)
    await preview(3,{...data,ids:[0,1],seam:true},'14_seam_no_op',422)
    const tampered=await preview(4)
    await write(4,tampered.proof,422,{materials:true})
    assert.deepEqual(await s.download(),original)
    assert.equal((await s.state()).revision,revision)
    const ready=await preview(5)
    const done=await write(5,ready.proof)
    assert.equal(done.revision,revision+1)
    assert.equal(done.trisToQuads.signature,ready.signature)
    assert.deepEqual(done.mesh.count,[17,18,5])
    assert.deepEqual(done.selected,ready.selected)
    await write(5,ready.proof,409)
    const saved=await s.download()
    assert.notDeepEqual(saved,original)
    const reopened=path.join(dir,'native-check.blend')
    await fs.writeFile(reopened,saved)
    const py='import bpy; m=bpy.data.objects["01_many_pairs"].data; assert [len(m.vertices),len(m.edges),len(m.polygons)]==[17,18,5]; assert [u.name for u in m.uv_layers]==["PrimaryUV","SecondaryUV"]; assert m.color_attributes.get("CornerColor"); assert sum(len(f.vertices)==4 for f in m.polygons)==2; assert any(f.hide for f in m.polygons)'
    const result=spawnSync(bin,['-b','-Y',reopened,'--python-exit-code','1','--python-expr',py],
      {encoding:'utf8',timeout:30000})
    assert.equal(result.status,0,result.stderr+'\n'+result.stdout)
    const undone=await s.post('/api/edit',{op:'undo',object,revision:done.revision,data:{}})
    assert.deepEqual(undone.mesh.count,before.mesh.count)
    assert.deepEqual(await s.download(),original)
    const redone=await s.post('/api/edit',{op:'redo',object,revision:undone.revision,data:{}})
    assert.deepEqual(redone.mesh.count,[17,18,5])
    assert.deepEqual(await s.download(),saved)
    await s.post('/api/preview-tris-to-quads',{object,revision:redone.revision,sequence:6,triangles:data},403,false)
  } finally{
    await s?.close()
    await fs.rm(dir,{recursive:true,force:true})
  }
})

test('CORE candidate kill switch rejects standalone route', {timeout:65000,skip:!app||!fixture},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'bwv-mesh48-disabled-'))
  let s
  try{
    s=await start(dir,true)
    const before=await s.state()
    assert.equal(before.trisToQuadsEnabled,false)
    assert.equal(Object.hasOwn(before.mesh,'trisToQuadsBlock'),false)
    await s.post('/api/preview-tris-to-quads',{object,revision:before.revision,sequence:1,triangles:data},422)
  } finally{
    await s?.close()
    await fs.rm(dir,{recursive:true,force:true})
  }
})

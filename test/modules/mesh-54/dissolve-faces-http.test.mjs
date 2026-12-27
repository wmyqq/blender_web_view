import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'

test('MESH54 HTTP preview resolves live face indices after BMesh lookup setup', {timeout:95000}, async t=>{
 const root=path.resolve(new URL('../../../',import.meta.url).pathname)
 const dir=await mkdtemp(path.join(tmpdir(),'blender-mesh54-http-')), source=path.join(dir,'source.blend')
 const fixture=path.join(dir,'fixture.py')
 await writeFile(fixture,`import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
v=[(-4,-1,0),(-3,-1,0),(-3,1,0),(-4,1,0),(-2,-1,0),(-2,1,0)]
m=bpy.data.meshes.new('MESH54');m.from_pydata(v,[],[(0,1,2,3),(1,4,5,2)]);m.update()
o=bpy.data.objects.new('MESH54',m);bpy.context.scene.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o
bpy.ops.wm.save_as_mainfile(filepath=${JSON.stringify(source)})
`)
 const bin=process.env.BLENDER_BIN||'blender'
 execFileSync(bin,['--factory-startup','-b','-t','2','--python-exit-code','13','--python',fixture],{encoding:'utf8',timeout:30000})
 const env={...process.env,MODELER_DATA:dir,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')}
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']})
 let logs='',errors=''; const origin=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error(errors||'startup timeout')),27000)
  child.stdout.on('data',b=>{logs+=b;const m=logs.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>errors+=b);child.once('exit',c=>{clearTimeout(timer);reject(Error('startup '+c+errors))})
 })
 t.after(async()=>{if(child.exitCode===null)child.kill();await new Promise(r=>child.once('close',r));await rm(dir,{recursive:true,force:true})})
 const request=(url,body,token)=>fetch(origin+url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Modeler-Token':token},body:JSON.stringify(body)})
 const state=await (await fetch(origin+'/api/state?object=MESH54')).json()
 const before=Buffer.from(await (await fetch(origin+'/api/download')).arrayBuffer())
 const good={object:'MESH54',revision:state.revision,sequence:1,dissolve:{mode:'f',ids:[0,1]}}
 let response=await request('/api/preview-dissolve-faces',good,state.token),payload=await response.json()
 assert.equal(response.status,200,JSON.stringify(payload));assert.deepEqual(payload.before,[6,7,2]);assert.deepEqual(payload.after,[6,6,1])
 response=await request('/api/preview-dissolve-faces',{...good,sequence:2,dissolve:{mode:'f',ids:[0]}},state.token)
 assert.equal(response.status,422);assert.deepEqual(Buffer.from(await (await fetch(origin+'/api/download')).arrayBuffer()),before)
})

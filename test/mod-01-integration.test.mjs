import {test} from 'node:test';
import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const script=path.join(root,'test/mod-01-integration-fixture.py');
const bin=process.env.BLENDER_BIN||'blender';
const run=(args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...args],{encoding:'utf8',timeout:25000});
async function start(dir,source){
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:dir,BLEND_SOURCE:source,PORT:'0'}});
  let msg='';
  child.stderr.on('data',b=>msg+=b);
  const url=await new Promise((resolve,reject)=>{
    let stdout=''; const timeout=setTimeout(()=>{child.kill();reject(Error(msg||'No startup response'));},30000);
    child.stdout.on('data',b=>{
      stdout+=b;const match=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(match){clearTimeout(timeout);resolve(match[1]);}
    });
    child.once('exit',c=>{clearTimeout(timeout);reject(Error('Server closed '+c+': '+msg));});
  });
  return {url,async close(){if(child.exitCode===null){child.kill();await once(child,'exit');}}};
}

for (const variant of ['clip','hidden','singular']) {
  test('MOD-01 bridge: '+variant, {timeout:120000}, async t=>{
    const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mod-01-'));
    let service;
    t.after(async()=>{ await service?.close(); await fs.rm(dir,{recursive:true,force:true}); });
    const source=path.join(dir,'source.blend');
    run(['--python-exit-code','13','--python',script,'--',variant,source]);
    const original=await fs.readFile(source);
    service=await start(path.join(dir,'work'),source);
    const read=route=>fetch(service.url+route);
    const state=await (await read('/api/state')).json();
    const object=state.mesh.name;
    const download=async()=>Buffer.from(await (await read('/api/download')).arrayBuffer());
    const base=await download();
    assert.notEqual(base.length,0);
    const send=(route,body)=>fetch(service.url+route,{
      method:'POST',
      headers:{origin:service.url,'content-type':'application/json','x-modeler-token':state.token},
      body:JSON.stringify({object,revision:0,...body})
    });
    const transform={kind:'scale',axis:'X',value:2,mode:'v',ids:[0,1]};
    const preview=await send('/api/preview-linear',{sequence:1,transform});
    const pv=await preview.json();
    const status=variant==='singular'?422:200;
    assert.equal(preview.status,status,JSON.stringify(pv));
    assert.deepEqual(await download(),base);
    assert.equal((await (await read('/api/version')).json()).revision,0);
    const commit=await send('/api/edit',{op:'mesh_linear',data:transform});
    const final=await commit.json();
    assert.equal(commit.status,status,JSON.stringify(final).slice(0,350));
    if(variant==='singular') {
      assert.equal((await (await read('/api/version')).json()).revision,0);
      assert.deepEqual(await download(),base);
    } else {
      assert.equal(final.revision,1);
      assert.equal(final.mesh.vertices[0][0]===0,variant==='clip');
      if(variant==='hidden')assert.ok(Math.abs(final.mesh.vertices[0][0]+0.49925)<1e-6);
      for(const [i,co] of pv.vertices)co.forEach((x,j)=>assert.ok(Math.abs(final.mesh.vertices[i][j]-x)<1e-6));
      assert.deepEqual(final.mesh.vertices.slice(2),state.mesh.vertices.slice(2));
    }
    assert.deepEqual(await fs.readFile(source),original);
  });
}

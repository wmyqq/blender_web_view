// Manual native integration acceptance:
// UI31_SERVER_ROOT=/absolute/integrated/repository node --test test/modules/ui-31/verify-durable-backend.mjs
// Build dist/index.html first. Native Blender and Linux non-root required.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const root=process.env.UI31_SERVER_ROOT||fileURLToPath(new URL('../../../',import.meta.url));
const fixture=fileURLToPath(new URL('native-fixture-oracle.py',import.meta.url));
const object='HingedStrip',ids=[0,2,3,5,6,8];
const bin=process.env.BLENDER_BIN||'blender';
const blender=/[\\/]/.test(bin)?path.resolve(bin):bin;

// Test-only injection into real server's imported Node APIs. Real Blender
// produces candidate .blend before the manifest rename fault. Worker fault
// occurs after the server has loaded the PRE-operation checkpoint.
const preload=`
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import cp from 'node:child_process';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
const marker = kind=>path.join(process.env.MODELER_DATA,'.fault-'+kind);
const rename=fs.rename;
fs.rename=async function(from,to,...rest){
  if(to===path.join(process.env.MODELER_DATA,'history.json')&&existsSync(marker('journal')))
    throw Object.assign(Error('UI31 test only: injected manifest rename failure'),{code:'EIO'});
  return rename.call(fs,from,to,...rest);
};
const spawn=cp.spawn;
cp.spawn=function(...args){
  const child=spawn.apply(cp,args),write=child.stdin?.write;
  if(write)child.stdin.write=function(chunk,...rest){
    if(existsSync(marker('worker'))&&typeof chunk==='string'){
      const cmd=JSON.parse(chunk);
      if(cmd.op==='limited_dissolve')child.kill('SIGKILL');
    }
    return write.call(this,chunk,...rest);
  };
  return child;
};
syncBuiltinESMExports();
`;

async function runServer({archive,source,inject,disabled=false}){
  const env={...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender};
  delete env.MODELER_DISABLE_ADJUST_LAST_OPERATION;
  if(disabled)env.MODELER_DISABLE_ADJUST_LAST_OPERATION='1';
  const child=spawn(process.execPath,['--import',inject,'server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  let out='',err='',stopped=false;
  child.stdout.on('data',b=>{out=(out+b).slice(-32768)});
  child.stderr.on('data',b=>{err=(err+b).slice(-32768)});
  const done=new Promise(resolve=>child.once('close',resolve));
  async function close(){
    if(stopped)return;stopped=true;
    if(child.exitCode===null&&child.signalCode===null)child.kill('SIGTERM');
    const timer=setTimeout(()=>child.kill('SIGKILL'),5000);
    try{await done}finally{clearTimeout(timer);}
  }
  try{
    const base=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('server startup timeout\n'+out+'\n'+err)),45000);
      const ready=()=>{const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1]);}};
      child.stdout.on('data',ready);ready();
      child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code+'\n'+err));});
    });
    const req=(url,options={})=>fetch(base+url,{...options,headers:{...options.headers,Connection:'close'},
      signal:AbortSignal.timeout(45000)});
    const state=async()=>{const r=await req('/api/state?object='+object);assert.equal(r.status,200);return r.json();};
    const initial=await state();
    const edit=(body,headers={})=>req('/api/edit',{method:'POST',headers:{Origin:base,'Content-Type':'application/json',
      'X-Modeler-Token':initial.token,...headers},body:JSON.stringify(body)});
    const stamp=async()=>{
      const r=await req('/api/download');assert.equal(r.status,200);
      const files=(await fs.readdir(archive)).filter(v=>/\.blend\d*$|^history\.json\./.test(v)).sort();
      return {bytes:Buffer.from(await r.arrayBuffer()),manifest:await fs.readFile(path.join(archive,'history.json')),files};
    };
    return {state,initial,edit,stamp,close};
  }catch(error){await close();throw error;}
}
const first=(angle=5)=>({revision:0,op:'limited_dissolve',object,data:{mode:'f',ids,angle}});
const adjustment=(receipt,angle,revision=receipt.revision)=>({revision,op:'adjust_last_operation',object,data:{id:receipt.id,params:{angle}}});
async function accepted(response){const value=await response.json();assert.equal(response.status,200,JSON.stringify(value));return value;}

test('UI31 real native archive journal/save/worker failure, restart, existing history identity, disabled state', {timeout:240000}, async t=>{
  assert.notEqual(process.platform,'win32');assert.ok(process.getuid&&process.getuid()!==0);
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'ui31-durable-')),source=path.join(tmp,'source.blend'),
    archive=path.join(tmp,'archive'),inject=path.join(tmp,'inject.mjs');
  const closers=[];t.after(async()=>{for(const close of closers)await close();await fs.rm(tmp,{recursive:true,force:true});});
  execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13','--python',fixture,'--','make',tmp],
    {timeout:60000,encoding:'utf8',maxBuffer:2*1024*1024});
  const sourceBytes=await fs.readFile(source);
  await fs.writeFile(inject,preload);
  async function boot(options={}){
    const h=await runServer({archive,source,inject,...options});closers.push(h.close);return h;
  }
  let h=await boot(),before=await h.stamp();
  assert.equal(h.initial.lastOperation,null);assert.equal(h.initial.adjustLastOperationEnabled,true);
  let state=await accepted(await h.edit(first())),receipt=state.lastOperation;
  assert.equal(state.revision,1);assert.equal(state.history.length,2);assert.equal(receipt.params.angle,5);
  const stamp=await h.stamp(),originalManifest=JSON.parse(stamp.manifest.toString());
  assert.equal(originalManifest.lastOperation.id,receipt.id);
  assert.equal(originalManifest.lastOperation.base,originalManifest.entries[0]);
  assert.deepEqual(originalManifest.lastOperation.selection,{mode:'f',ids});
  const fault=async(kind,status)=>{
    const marker=path.join(archive,'.fault-'+kind);await fs.writeFile(marker,'fault');
    try{const r=await h.edit(adjustment(receipt,30));assert.equal(r.status,status,await r.clone().text());}
    finally{await fs.rm(marker,{force:true});}
    // Native worker cleanup on child close plus an eventual reload on next
    // successful adjustment. Confirm old archive/manifest/files never changed.
    assert.deepEqual(await h.stamp(),stamp);assert.deepEqual((await h.state()).lastOperation,receipt);
  };
  // Real save denial (not mocked), source was loaded and operator attempted.
  await fs.chmod(archive,0o500);
  try{const r=await h.edit(adjustment(receipt,30));assert.equal(r.status,422,await r.clone().text());}
  finally{await fs.chmod(archive,0o700);}
  assert.deepEqual(await h.stamp(),stamp);
  // A valid numeric threshold can be rejected by the existing native tool.
  const rejected=await h.edit(adjustment(receipt,0));assert.equal(rejected.status,422,await rejected.clone().text());
  assert.deepEqual(await h.stamp(),stamp);
  await fault('journal',500);
  await fault('worker',503);
  await h.close();
  h=await boot();assert.deepEqual(h.initial.lastOperation,receipt);assert.deepEqual(await h.stamp(),stamp);
  // Current session token changed on restart but persistent receipt remains valid.
  state=await accepted(await h.edit(adjustment(receipt,60)));
  assert.equal(state.revision,2);assert.equal(state.history.length,2);
  assert.equal(state.lastOperation.id,receipt.id);assert.equal(state.lastOperation.params.angle,60);
  const final=await h.stamp(),manifest=JSON.parse(final.manifest.toString());
  assert.equal(manifest.entries[0],originalManifest.entries[0]);assert.notEqual(manifest.entries[1],originalManifest.entries[1]);
  assert.equal(manifest.lastOperation.base,originalManifest.entries[0]);
  assert.equal(manifest.lastOperation.entry,manifest.entries[1]);assert.equal(final.files.length,2);
  assert.deepEqual(manifest.lastOperation.selection,{mode:'f',ids});
  assert.equal((await h.edit(adjustment(receipt,30))).status,409);
  receipt=state.lastOperation;
  await h.close();
  h=await boot({disabled:true});assert.equal(h.initial.adjustLastOperationEnabled,undefined);assert.equal(h.initial.lastOperation,null);
  const disabled=await h.edit(adjustment(receipt,30));assert.equal(disabled.status,422,await disabled.clone().text());
  assert.deepEqual(await h.stamp(),final);
  await h.close();
  h=await boot();assert.deepEqual(h.initial.lastOperation,receipt);
  const undo=await accepted(await h.edit({revision:2,op:'undo',object,data:{}}));
  assert.equal(undo.lastOperation,null);assert.deepEqual((await h.stamp()).bytes,before.bytes);
  const redo=await accepted(await h.edit({revision:3,op:'redo',object,data:{}}));
  assert.equal(redo.lastOperation,null);assert.deepEqual((await h.stamp()).bytes,final.bytes);
  assert.equal((await h.edit(adjustment(receipt,30,4))).status,409);
  await h.close();h=await boot();assert.equal(h.initial.lastOperation,null);
  assert.equal((await h.edit(adjustment(receipt,30,4))).status,409);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  t.diagnostic('Blender native save failure, injected manifest rename failure, killed native worker, restart receipt retention, same-step replacement, disabled flag, undo/redo exact, source unchanged');
});

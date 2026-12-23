import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const LOCAL='Plain local source';
const LINKED='Local object with actual linked Mesh';
const MESH='Local object owning actual Mesh library override';
const OBJECT='True library Object override';
const NAMES=[LOCAL,LINKED,MESH,OBJECT];
const ops=[
 ['move',{mode:'v',ids:[0],delta:[0,0,.5]}],
 ['extrude',{mode:'f',ids:[0],direction:'NORMAL',distance:.75}],
];
const bin=process.env.BLENDER_BIN||'blender';
const geom=m=>({counts:m.count,points:m.vertices,faces:m.faces});
const nativeGeom=m=>({counts:m.counts,points:m.points,faces:m.faces});

test('Library-override source Mesh cannot falsely acknowledge geometry writes or preview editable operations',{
 timeout:120000,
},async t=>{
 const dir=await fs.mkdtemp(path.join(tmpdir(),'core-override-regression-'));
 const source=path.join(dir,'source.blend'),saved=path.join(dir,'reopened.blend');
 const library=path.join(dir,'reference-library.blend'),work=path.join(dir,'archive'),journal=path.join(work,'history.json');
 const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
 const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,'--python-exit-code','13','--python',fixture,'--',...args],
   {env,encoding:'utf8',timeout:30000,maxBuffer:1024*1024});
 const witness=file=>{
  const line=native([file],['inspect']).split('\n').find(x=>x.startsWith('CORE_OVERRIDE '));
  assert.ok(line);
  return JSON.parse(line.slice('CORE_OVERRIDE '.length));
 };
 let child,done;
 t.after(async()=>{
   if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
   if(done)await done;
   await fs.rm(dir,{recursive:true,force:true});
 });
 native([],['create',source]);
 const baseline=witness(source),sourceBytes=await fs.readFile(source),libBytes=await fs.readFile(library);
 const ov=baseline[MESH];
 assert.deepEqual([ov.objectLibrary,ov.objectOverride,ov.meshLibrary,ov.meshOverride,ov.objectEditable,ov.meshEditable,ov.meshUsers],
   [false,false,false,true,true,true,1],'must be a genuinely independent, nominally editable Mesh library override, not an Object override');
 assert.equal(baseline[LINKED].meshLibrary,true);
 assert.equal(baseline[LINKED].objectOverride,false);
 assert.equal(baseline[OBJECT].objectOverride,true);
 assert.deepEqual([baseline[LOCAL].meshLibrary,baseline[LOCAL].meshOverride,baseline[LOCAL].meshUsers],[false,false,1]);
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
 done=once(child,'exit');let err='';
 child.stderr.on('data',b=>err=(err+b).slice(-6000));
 const origin=await new Promise((resolve,reject)=>{
   let out='';const tm=setTimeout(()=>reject(Error('startup: '+err)),30000);
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(tm);resolve(m[1]);}});
   child.once('exit',()=>{clearTimeout(tm);reject(Error(err));});
 });
 const req=(u,o={})=>fetch(origin+u,{...o,signal:AbortSignal.timeout(30000),headers:{...o.headers,Connection:'close'}});
 const state=async object=>{
   const r=await req('/api/state?object='+encodeURIComponent(object));
   assert.equal(r.status,200);const s=await r.json();assert.equal(s.mesh.name,object);return s;
 };
 const initial=await state(LOCAL);const auth={'content-type':'application/json','x-modeler-token':initial.token,origin};
 let rev=initial.revision;
 const post=async(route,object,data,status)=>{
   const r=await req(route,{method:'POST',headers:auth,body:JSON.stringify({object,...data,revision:rev})});
   const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,450));return v;
 };
 const edit=async(object,op,data={},status=200)=>{
   const v=await post('/api/edit',object,{op,data},status);
   if(status===200)assert.equal(v.revision,++rev);
   return v;
 };
 const archive=async()=>{
   const r=await req('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer());
 };
 const stamp=async()=>{
   const {revision,history,cursor,undo,redo,objectSelection,timeline}=await state(LOCAL);
   return {revision,history,cursor,undo,redo,objectSelection,timeline,bytes:await archive(),
       historyFile:await fs.readFile(journal),files:(await fs.readdir(work)).sort()};
 };
 const readArchive=async bytes=>{await fs.writeFile(saved,bytes);return witness(saved);};
 const start=await archive();
 assert.deepEqual(await readArchive(start),baseline);
 const startStamp=await stamp();

 for(const object of NAMES){
   const v=await state(object),canEdit=object===LOCAL;
   assert.equal(v.mesh.editable,canEdit);
   assert.equal(v.objects.find(o=>o.name===object).editable,canEdit);
   assert.deepEqual(geom(v.mesh),nativeGeom(baseline[object]));
 }
 assert.deepEqual(await stamp(),startStamp,'all four native mesh kinds stay readable and read scope never writes');
 for(const object of [MESH,LINKED,OBJECT]){
   for(const [op,data] of ops){
     const before=await stamp();
     const error=await edit(object,op,data,422);
     if(object===MESH)assert.match(error.error,/库覆盖/);
     assert.deepEqual(await stamp(),before);
   }
   const before=await stamp();
   await post('/api/preview-extrude',object,{extrude:ops[1][1],sequence:1},422);
   assert.deepEqual(await stamp(),before);
 }
 assert.equal(rev,initial.revision);
 assert.deepEqual(await readArchive(await archive()),baseline);

 // The genuine native local Geometry result must persist on download and redo.
 for(const [op,data] of ops){
   const before=(await state(LOCAL)).mesh;
   assert.equal(before.editable,true);
   const receipt=await edit(LOCAL,op,data);
   assert.notDeepEqual(geom(receipt.mesh),geom(before));
   const bytes=await archive();
   assert.notDeepEqual(bytes,start);
   const persisted=await readArchive(bytes);
   assert.deepEqual(nativeGeom(persisted[LOCAL]),geom(receipt.mesh));
   for(const object of [MESH,LINKED,OBJECT])assert.deepEqual(persisted[object],baseline[object]);
   if(op==='move')assert.deepEqual(persisted[LOCAL].points[0],[0,0,.5]);
   if(op==='extrude')assert.deepEqual(persisted[LOCAL].counts,[8,12,6]);
   await edit(LOCAL,'undo');
   assert.deepEqual(await archive(),start);
   const redo=await edit(LOCAL,'redo');
   assert.deepEqual(geom(redo.mesh),geom(receipt.mesh));
   assert.deepEqual(await archive(),bytes);
   assert.deepEqual(await readArchive(await archive()),persisted);
   await edit(LOCAL,'undo');
   assert.deepEqual(await archive(),start);
 }

 // Ordinary local Object transform remains independently writable.
 const transform=await edit(LOCAL,'object_transform',{position:[.25,.5,.75],rotation:[0,0,0],scale:[1,1,1]});
 assert.deepEqual(transform.mesh.position,[.25,.5,.75]);
 const transformed=await archive(),read=await readArchive(transformed);
 assert.deepEqual(read[LOCAL],{...baseline[LOCAL],location:[.25,.5,.75]});
 for(const object of [MESH,LINKED,OBJECT])assert.deepEqual(read[object],baseline[object]);
 await edit(LOCAL,'undo');
 assert.deepEqual(await archive(),start);
 await edit(LOCAL,'redo');
 assert.deepEqual(await archive(),transformed);
 assert.deepEqual(await readArchive(await archive()),read);
 assert.deepEqual(await fs.readFile(source),sourceBytes);
 assert.deepEqual(await fs.readFile(library),libBytes);
});

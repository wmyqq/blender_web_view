import {test} from 'node:test';
import assert from 'node:assert/strict';
import { spawn,execFileSync } from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const script=path.join(root,'test/fixture.py');
const bin=process.env.BLENDER_BIN||'blender';
const run=(args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...args],{encoding:'utf8',timeout:25000});
const checksum=(bytes)=>createHash('sha256').update(bytes).digest('hex');
// Native Blender probes below use execFileSync. While Node is blocked, its
// keep-alive pool can retain a socket the test server already closed. Give
// each HTTP assertion a fresh connection; never retry an edit request.
function fetch(url, options) {
  const headers = new Headers(options?.headers);
  headers.set('Connection','close');
  return globalThis.fetch(url,{...options,headers});
}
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
test('CORE-07: import image advisory does not persist or expose paths', {timeout:65000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-core-07-'));
  const dir=path.join(tmp,'work');
  let app;
  t.after(async()=>{await app?.close();await fs.rm(tmp,{recursive:true,force:true});});
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/core-07/fixture.py'),'--',tmp]);
  const source=path.join(tmp,'unpacked.blend'), packed=path.join(tmp,'packed.blend');
  const unpackedBytes=await fs.readFile(source), packedBytes=await fs.readFile(packed);
  app=await start(dir,packed);
  const read=async()=>await (await fetch(app.url+'/api/state')).json();
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  async function upload(bytes,revision,token){
    return fetch(app.url+'/api/import',{method:'POST',headers:{origin:app.url,'content-type':'application/octet-stream',
      'x-modeler-token':token,'x-modeler-revision':String(revision)},body:bytes});
  }
  let state=await read();
  const initial=await download();
  const invalid=await upload(Buffer.from('BLENDER-v430'+'0'.repeat(128)),state.revision,state.token);
  assert.equal(invalid.status,422);
  assert.deepEqual(await invalid.json(),{error:'Blender 无法打开此 .blend 文件'});
  assert.equal((await read()).revision,state.revision);
  assert.deepEqual(await download(),initial);
  assert.ok((await fs.readdir(dir)).every(name=>!name.startsWith('.upload-')));
  for(const [input,expected,label] of [[unpackedBytes,1,'unpacked'],[packedBytes,0,'packed'],[unpackedBytes,1,'repeat']]){
    const response=await upload(input,state.revision,state.token);
    const body=await response.json();
    assert.equal(response.status,200,JSON.stringify(body));
    assert.equal(body.revision,state.revision+1);
    assert.deepEqual(body.mesh.count,[4,4,1]);
    if(expected) assert.deepEqual(body.importDiagnostics,{unpackedRelativeImages:1});
    else assert.equal(Object.hasOwn(body,'importDiagnostics'),false);
    assert.doesNotMatch(JSON.stringify(body),/core07-panel\.png|\.upload-/);
    state=await read();
    assert.equal(state.revision,body.revision);
    assert.equal(Object.hasOwn(state,'importDiagnostics'),false);
    const target=path.join(tmp,'work-'+label+'.blend');
    await fs.writeFile(target,await download());
    assert.match(run([target,'--python-exit-code','13','--python-expr',
      'import bpy; i=[x for x in bpy.data.images if x.source=="FILE"]; assert len(i)==1; assert bool(i[0].packed_file)=='+(expected?'False':'True')+'; print("CORE07_NATIVE_REOPEN")']),/CORE07_NATIVE_REOPEN/);
  }
  assert.deepEqual(await fs.readFile(source),unpackedBytes);
  assert.deepEqual(await fs.readFile(packed),packedBytes);
});
test('real Blender: topology mapping, scoped edits, recovery, native reopen', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-test-'));
  t.after(()=>fs.rm(tmp,{recursive:true,force:true}));
  const source=path.join(tmp,'source.blend'), dir=path.join(tmp,'work');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const original=checksum(await fs.readFile(source));
  let app=await start(dir,source); t.after(()=>app.close());
  let state;
  const read=async()=> await (await fetch(app.url+'/api/state')).json();
  state=await read();
  const tokenLine=run(['--python-expr','import bpy; print("BUILD_HASH", bpy.app.build_hash.decode("ascii", errors="replace"))'])
    .split('\n').find(l=>l.startsWith('BUILD_HASH '));
  const workerHash=tokenLine?.slice('BUILD_HASH '.length);
  assert.equal(state.buildHash,/^[0-9a-f]{7,40}$/i.test(workerHash??'')?workerHash:null);
  assert.deepEqual(state.mesh.count,[6,7,2]);
  assert.equal(state.mesh.objectHidden,false);
  assert.deepEqual(state.mesh.hidden,{v:[],e:[],f:[]});
  assert.deepEqual(state.mesh.tri.map(row=>row[3]),[0,0,1,1]);
  assert.equal(state.mesh.edges.some(edge=>edge.includes(0)&&edge.includes(4)),false);
  async function post(op,data={},rev=state.revision,expect=200,overrides={}){
    const start=performance.now();
    const result=await fetch(app.url+'/api/edit',{method:'POST',headers:{'origin':app.url,'content-type':'application/json',
      'x-modeler-token':state.token,...overrides},body:JSON.stringify({op,revision:rev,object:state.mesh?.name,data})});
    const r=await result.json();
    assert.equal(result.status,expect,JSON.stringify(r).slice(0,400));
    if(result.ok){const token=state.token;state={...r,token};}
    return performance.now()-start;
  }
  await post('move',{mode:'v',ids:[1],delta:[0,.3,0]},0,403,{origin:'https://example.com'});
  await post('move',{mode:'v',ids:[1],delta:[0,.3,0]},0,403,{'x-modeler-token':'wrong'});
  const initial=structuredClone(state.mesh.vertices);
  const ms=await post('move',{mode:'v',ids:[1],delta:[0,.3,0]});
  assert.deepEqual(state.mesh.count,[6,7,2]);
  const changed=structuredClone(state.mesh.vertices);
  assert.deepEqual(changed,initial.map((p,i)=>i===1?[p[0],.3,p[2]]:p));
  const file=path.join(tmp,'reopen.blend');
  const res=await fetch(app.url+'/api/download');assert.equal(res.status,200);
  assert.match(res.headers.get('content-disposition'),/model-r1\.blend/);
  await fs.writeFile(file,new Uint8Array(await res.arrayBuffer()));
  const out=run([file,'--python-exit-code','13','--python',script,'--','inspect','Joined quads']);
  const verify=JSON.parse(out.split('\n').find(l=>l.startsWith('VERIFY ')).slice(7));
  assert.deepEqual(verify.counts,[6,7,2]); assert.ok(Math.abs(verify.points[1][1]-.3)<1e-6);
  const added=await post('add',{at:[3,0,0]},1);
  assert.deepEqual(state.mesh.count,[7,7,2]);
  await post('add',{at:[3,0,0]},1,409);
  await post('move',{mode:'v',ids:[789],delta:[0,0,1]},2,422);
  assert.equal((await read()).revision,2);
  await post('make',{mode:'v',ids:[2,6]});
  assert.deepEqual(state.mesh.count,[7,8,2]);
  await post('make',{mode:'v',ids:[2,6,5]});
  assert.deepEqual(state.mesh.count,[7,9,3]);
  await post('extrude',{mode:'f',ids:[0],delta:[0,.5,0]});
  assert.ok(state.mesh.count[0]>7&&state.mesh.count[2]>3);
  const extruded=state.mesh.count;
  await post('undo'); assert.deepEqual(state.mesh.count,[7,9,3]);
  await post('redo'); assert.deepEqual(state.mesh.count,extruded);
  await post('mirror',{enabled:true});
  assert.ok(state.mesh.evaluated.vertices.length>state.mesh.vertices.length);
  assert.deepEqual(state.mesh.modifiers,['MIRROR']);
  const snap=state.mesh.count, rev=state.revision;
  await app.close();app=await start(dir,source);state=await read();
  assert.equal(state.revision,rev);assert.deepEqual(state.mesh.count,snap);assert.equal(state.mesh.mirror,true);
  const final=await fetch(app.url+'/api/download');
  await fs.writeFile(file,new Uint8Array(await final.arrayBuffer()));
  const check=run([file,'--python-exit-code','13','--python',script,'--','inspect','Joined quads']);
  const native=JSON.parse(check.split('\n').find(l=>l.startsWith('VERIFY ')).slice(7));
  assert.deepEqual(native.mirrors,['MIRROR']);assert.deepEqual(native.counts,snap);
  const beforeImport=await read();
  async function sendImport(body,type='application/octet-stream'){
    return fetch(app.url+'/api/import',{method:'POST',headers:{origin:app.url,'content-type':type,
      'x-modeler-token':beforeImport.token,'x-modeler-revision':String(beforeImport.revision)},body});
  }
  const rejected=await sendImport(Buffer.from('This is not Blender, reject it.'));
  assert.equal(rejected.status,422);
  assert.equal((await read()).revision,beforeImport.revision);
  const imported=await sendImport(await fs.readFile(source));
  assert.equal(imported.status,200);
  const reopened=await imported.json();
  assert.deepEqual(reopened.mesh.count,[6,7,2]);assert.equal(reopened.mesh.mirror,false);
  assert.equal(reopened.revision,beforeImport.revision+1);
  assert.equal(checksum(await fs.readFile(source)),original);
  t.diagnostic('Blender '+state.version+'; local POST including native save: move '+Math.round(ms)+' ms, add '+Math.round(added)+' ms');
});

test('Blender UI metadata and native operations: ring cut, primitives, boolean, history', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-ui-test-'));
  const source=path.join(tmp,'rings.blend'), dir=path.join(tmp,'work');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const app=await start(dir,source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token;
  assert.ok(state.layout.length>=2);
  const layout=state.layout.find(x=>x.name==='Layout');
  assert.ok(layout?.areas.some(a=>a.kind==='VIEW_3D')&&layout?.areas.some(a=>a.kind==='OUTLINER'));
  async function edit(op,data={},expected=200,object=state.mesh?.name){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision:state.revision,object})});
    const a=await r.json();assert.equal(r.status,expected,JSON.stringify(a).slice(0,450));
    if(r.ok)state=a;
  }
  // A vertical shared edge traces through both quads (horizontal midpoint ring).
  const i=state.mesh.edges.findIndex(e=>e.includes(1)&&e.includes(4));
  assert.ok(i>=0);
  await edit('loopcut',{ids:[i],mode:'e'});
  assert.deepEqual(state.mesh.count,[9,12,4]);
  assert.ok(state.mesh.faces.every(f=>f.length===4));
  assert.equal(state.mesh.vertices.filter(v=>Math.abs(v[2])<1e-6).length,3);
  assert.equal(state.history.at(-1),'环切');assert.equal(state.selected.length,2);
  await edit('primitive',{kind:'cube'});
  const base=state.mesh.name;
  await edit('primitive',{kind:'cylinder',params:{vertices:24},at:[.72,0,0]});
  const cutter=state.mesh.name;
  assert.equal(state.mesh.count[0],48);
  for(const op of ['DIFFERENCE','UNION','INTERSECT']){
    await edit('boolean',{method:'configure',operation:op,operand:cutter},200,base);
    assert.deepEqual(state.mesh.count,[8,12,6]);
    assert.ok(state.mesh.evaluated?.vertices.length>0);
    assert.equal(state.mesh.modifierInfo[0].operation,op);
  }
  await edit('boolean',{method:'configure',operation:'DIFFERENCE',operand:cutter});
  const solved=[state.mesh.evaluated.vertices.length,state.mesh.evaluated.edges.length,state.mesh.evaluated.faces.length];
  await edit('boolean',{method:'apply'});
  assert.equal(state.mesh.modifierInfo.length,0);
  assert.deepEqual(state.mesh.count,solved);assert.notDeepEqual(solved,[8,12,6]);
  await edit('object_transform',{position:[1,2,3],scale:[2,1,1],rotation:[0,0,90]});
  assert.deepEqual(state.mesh.position,[1,2,3]);
  await edit('history',{index:1});
  state=await (await fetch(app.url+'/api/state?object=Joined%20quads')).json();
  assert.deepEqual(state.mesh.count,[9,12,4]);
  assert.equal(state.cursor,1);assert.ok(state.redo);
});

test('loop slide: one atomic revision, oriented offset across reverse windings, undo and native reopen', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-slide-'));
  const source=path.join(tmp,'strip.blend');
  run(['--python-exit-code','13','--python',script,'--',source,'strip']);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const before=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(before.mesh.count,[8,10,3]);
  const edge=before.mesh.edges.findIndex(e=>e.includes(1)&&e.includes(5))
  assert.ok(edge>=0);
  const token=before.token;
  const post=async(op,data,revision)=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision,object:before.mesh.name})});
    return {code:response.status,data:await response.json()};
  };
  const invalid=await post('loopcut',{mode:'e',ids:[edge],anchor:7,factor:.75},0);
  assert.equal(invalid.code,422);
  assert.equal((await (await fetch(app.url+'/api/version')).json()).revision,0);
  const center=await post('loopcut',{mode:'e',ids:[edge],anchor:1,factor:.5},0);
  assert.equal(center.code,200,JSON.stringify(center.data));
  assert.equal(center.data.revision,1);
  assert.deepEqual(center.data.mesh.count,[12,17,6]);
  const positions = (mesh,z)=>mesh.vertices.filter(v=>Math.abs(v[2]-z)<1e-6).map(v=>v[0]).sort((a,b)=>a-b);
  assert.deepEqual(positions(center.data.mesh,0),[-3,-1,1,3]);
  const undo=await post('undo',{},1);assert.equal(undo.code,200);assert.deepEqual(undo.data.mesh.count,[8,10,3]);
  const offset=await post('loopcut',{mode:'e',ids:[edge],anchor:1,factor:.75},2);
  assert.equal(offset.code,200,JSON.stringify(offset.data));
  assert.equal(offset.data.revision,3);
  assert.deepEqual(offset.data.mesh.count,[12,17,6]);
  assert.deepEqual(positions(offset.data.mesh,.5),[-3,-1,1,3]);
  assert.ok(offset.data.mesh.faces.every(f=>f.length===4));
  const duplicate=await post('loopcut',{mode:'e',ids:[edge],anchor:1,factor:.75},2);
  assert.equal(duplicate.code,409);
  const out=path.join(tmp,'result.blend');
  const dl=await fetch(app.url+'/api/download');assert.equal(dl.status,200);
  await fs.writeFile(out,new Uint8Array(await dl.arrayBuffer()));
  const reopened=run([out,'--python-exit-code','13','--python',script,'--','inspect',before.mesh.name]);
  const info=JSON.parse(reopened.split('\n').find(l=>l.startsWith('VERIFY ')).slice(7));
  assert.deepEqual(info.counts,[12,17,6]);
  assert.deepEqual(positions({vertices:info.points},.5),[-3,-1,1,3]);
});

test('mirror properties, exact seam clip, and welded native apply', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-mirror-'));
  const source=path.join(tmp,'half.blend');
  run(['--python-exit-code','13','--python',script,'--',source,'mirror']);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token, object=state.mesh.name;
  async function edit(op,data,expected=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision:state.revision,object})});
    const a=await r.json();assert.equal(r.status,expected,JSON.stringify(a).slice(0,450));
    if(r.ok)state=a;
  }
  const opts={method:'configure',axes:[true,false,false],bisect:[false,false,false],flip:[false,false,false],
    clipping:true,merge:true,mergeDistance:.001,bisectDistance:.001};
  await edit('mirror',{...opts,axes:[false,false,false]},422);
  assert.equal(state.revision,0);
  await edit('mirror',opts);
  assert.deepEqual(state.mesh.modifierInfo[0].mirror.axes,opts.axes);
  assert.equal(state.mesh.evaluated.vertices.length,6);
  await edit('move',{mode:'v',ids:[0,3],delta:[.45,0,0]});
  assert.equal(state.mesh.vertices[0][0],0);assert.equal(state.mesh.vertices[3][0],0);
  await edit('mirror',{...opts,axes:[true,false,true],bisect:[false,false,true],flip:[false,false,true]});
  assert.deepEqual(state.mesh.modifierInfo[0].mirror.bisect,[false,false,true]);
  assert.deepEqual(state.mesh.modifierInfo[0].mirror.flip,[false,false,true]);
  const dormant={...opts,bisect:[false,true,false],flip:[false,true,false],mergeDistance:.0025,bisectDistance:.0035};
  await edit('mirror',dormant);
  const rnaBefore=state.mesh.modifierInfo[0].mirror;
  assert.deepEqual(rnaBefore.bisect,dormant.bisect);
  assert.deepEqual(rnaBefore.flip,dormant.flip);
  await edit('mirror',{method:'configure',modifier:state.mesh.modifierInfo[0].name,...rnaBefore,clipping:false});
  assert.deepEqual(state.mesh.modifierInfo[0].mirror,{...rnaBefore,clipping:false});
  const dormantPath=path.join(tmp,'dormant-mirror.blend');
  const dormantDownload=await fetch(app.url+'/api/download');assert.equal(dormantDownload.status,200);
  await fs.writeFile(dormantPath,new Uint8Array(await dormantDownload.arrayBuffer()));
  const reopenedDormant=run([dormantPath,'--python-exit-code','13','--python-expr',
    "import bpy,json; m=next(m for o in bpy.context.scene.objects for m in o.modifiers if m.type=='MIRROR'); print('MIRROR_RNA '+json.dumps(dict(axes=list(m.use_axis),bisect=list(m.use_bisect_axis),flip=list(m.use_bisect_flip_axis),clipping=m.use_clip,merge=m.use_mirror_merge,mergeDistance=m.merge_threshold,bisectDistance=m.bisect_threshold,mirrorObject=m.mirror_object and m.mirror_object.name)))"]);
  const reopenedSettings=JSON.parse(reopenedDormant.split('\n').find(l=>l.startsWith('MIRROR_RNA ')).slice(11));
  assert.deepEqual(reopenedSettings,{...rnaBefore,clipping:false});
  await edit('mirror',{...opts,clipping:false});
  await edit('move',{mode:'v',ids:[0,3],delta:[.45,0,0]});
  assert.ok(Math.abs(state.mesh.vertices[0][0]-.45)<1e-6);
  assert.equal(state.mesh.evaluated.vertices.length,8);
  await edit('undo',{});
  await edit('mirror',opts);
  const n=state.mesh.evaluated;
  assert.equal(n.vertices.length,6);
  await edit('mirror',{method:'apply'});
  assert.deepEqual(state.mesh.count,[6,7,2]);assert.deepEqual(state.mesh.modifierInfo,[]);
  await edit('visibility',{hidden:true});
  assert.equal(state.mesh.objectHidden,true);assert.deepEqual(state.mesh.hidden,{v:[],e:[],f:[]});
  await edit('visibility',{hidden:false});
  assert.equal(state.mesh.objectHidden,false);
  const saved=path.join(tmp,'seam.blend');
  const download=await fetch(app.url+'/api/download');
  await fs.writeFile(saved,new Uint8Array(await download.arrayBuffer()));
  const reopened=run([saved,'--python-exit-code','13','--python',script,'--','inspect',object]);
  const data=JSON.parse(reopened.split('\n').find(l=>l.startsWith('VERIFY ')).slice(7));
  assert.deepEqual(data.counts,[6,7,2]);assert.equal(data.points.filter(p=>p[0]===0).length,2);
});

test('primitive adjust keeps one object, replaces its history node and survives native reopen', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-primitive-'));
  const source=path.join(tmp,'starting.blend');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token, initialCount=state.objects.length;
  async function edit(op,data,expected=200,object=state.mesh?.name,revision=state.revision){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision,object})});
    const a=await r.json();assert.equal(r.status,expected,JSON.stringify(a).slice(0,450));
    if(r.ok)state=a;
  }
  await edit('primitive',{kind:'cylinder'});
  const name=state.mesh.name;
  assert.deepEqual(state.mesh.count,[64,96,34]);
  assert.equal(state.objects.length,initialCount+1);assert.equal(state.lastAdd.kind,'cylinder');
  const param={kind:'cylinder',params:{vertices:12,radius:1.5,depth:3,end_fill_type:'NOTHING',uv:false},at:[2,0,0],rotation:[0,0,0]};
  await edit('adjust_primitive',param,409,'wrong');
  await edit('adjust_primitive',{...param,params:{vertices:40000}},422);
  assert.equal(state.revision,1);
  await edit('adjust_primitive',param);
  assert.deepEqual(state.mesh.count,[24,36,12]);
  assert.equal(state.objects.length,initialCount+1);assert.equal(state.mesh.name,name);
  assert.equal(state.revision,2);assert.equal(state.history.length,2);
  assert.equal(state.lastAdd.params.vertices,12);assert.deepEqual(state.mesh.position,[2,0,0]);
  const dl=await fetch(app.url+'/api/download'), out=path.join(tmp,'cylinder.blend');
  await fs.writeFile(out,new Uint8Array(await dl.arrayBuffer()));
  const native=run([out,'--python-exit-code','13','--python',script,'--','inspect',name]);
  const data=JSON.parse(native.split('\n').find(l=>l.startsWith('VERIFY ')).slice(7));
  assert.deepEqual(data.counts,[24,36,12]);
  assert.ok(data.points.every(p=>Math.abs(Math.hypot(p[0],p[1])-1.5)<1e-6&&Math.abs(Math.abs(p[2])-1.5)<1e-6));
  await edit('undo',{});assert.equal(state.objects.length,initialCount);assert.equal(state.lastAdd,null);
  await edit('redo',{});assert.equal(state.objects.length,initialCount+1);assert.equal(state.history.length,2);
  for(const kind of ['cube','plane','circle','grid','uv_sphere','ico_sphere','cone','torus']){
    await edit('primitive',{kind});assert.equal(state.lastAdd.kind,kind);assert.ok(state.mesh.count[0]>0)
  }
});

test('Boolean bounds are read-only; nine native volumes, retained and applied .blend', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-boolean-matrix-'));
  const source=path.join(tmp,'initial.blend');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token;
  async function edit(op,data={},object=state.mesh.name){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision:state.revision,object})});
    const a=await r.json();assert.equal(r.status,200,JSON.stringify(a).slice(0,420));state=a;
  }
  async function diagnose(target,cutter,expected=200){
    const qs=new URLSearchParams({object:target,operand:cutter});
    const r=await fetch(app.url+'/api/boolean-diagnostics?'+qs);
    assert.equal(r.status,expected);return r.json();
  }
  function volume(m){
    const v=m.vertices, terms=m.tri.map(([i,j,k])=>{
      const [a,b,c]=[v[i],v[j],v[k]];
      return a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]);
    });
    return Math.abs(terms.reduce((x,y)=>x+y,0))/6;
  }
  await edit('primitive',{kind:'cube',params:{size:2},at:[0,0,0]});
  const target=state.mesh.name;
  await edit('primitive',{kind:'cube',params:{size:1},at:[4,0,0]});
  const cutter=state.mesh.name;
  for(const [x,relation,volumes] of [[4,'DISJOINT',[8,9,0]],[1,'OVERLAP',[7.5,8.5,.5]],[0,'CUTTER_BOUNDS_INSIDE',[7,8,1]]]){
    await edit('object_transform',{position:[x,0,0],scale:[1,1,1],rotation:[0,0,0]},cutter);
    const d=await diagnose(target,cutter);
    assert.equal(d.revision,state.revision);assert.equal(d.boundsRelation,relation);
    assert.equal(d.target.boundary+d.cutter.boundary+d.cutter.nonManifold+d.target.inconsistent,0);
    assert.equal((await (await fetch(app.url+'/api/version')).json()).revision,state.revision);
    for(const [i,operation] of ['DIFFERENCE','UNION','INTERSECT'].entries()){
      await edit('boolean',{method:'configure',operation,operand:cutter},target);
      assert.deepEqual(state.mesh.count,[8,12,6]);
      assert.equal(state.mesh.modifierInfo[0].solver,'EXACT');
      assert.ok(Math.abs(volume(state.mesh.evaluated)-volumes[i])<1e-6,operation+' at '+x);
      if(x===4&&operation==='INTERSECT')assert.deepEqual(state.mesh.evaluated.vertices,[]);
    }
  }
  await diagnose(target,target,422);
  await edit('primitive',{kind:'plane',params:{size:2},at:[0,0,0]});
  const open=await diagnose(target,state.mesh.name);
  assert.equal(open.cutter.boundary,4);
  assert.equal(open.boundsRelation,'TOUCHING');
  await edit('boolean',{method:'configure',operation:'DIFFERENCE',operand:cutter},target);
  async function download(name){
    const pathOut=path.join(tmp,name+'.blend');
    const r=await fetch(app.url+'/api/download');
    assert.equal(r.status,200);
    await fs.writeFile(pathOut,Buffer.from(await r.arrayBuffer()));
    return JSON.parse(run([pathOut,'--python-exit-code','13','--python',script,'--','inspect',target]).split('VERIFY ').at(-1).split('\n')[0]);
  }
  const before=await download('retained');
  assert.deepEqual(before.mirrors,['BOOLEAN']);assert.deepEqual(before.counts,[8,12,6]);
  assert.equal(before.boolean.operand,cutter);assert.equal(before.boolean.operation,'DIFFERENCE');
  await edit('boolean',{method:'apply'},target);
  const after=await download('applied');
  assert.deepEqual(after.mirrors,[]);assert.ok(Math.abs(after.volume-7)<1e-6);
  assert.deepEqual(after.counts,state.mesh.count);
  t.diagnostic('Nine native volumes matched analytic fixtures; retained and applied downloads independently reopened.');
});

test('edit-mode primitive uses the active mesh, native world placement and one undo for F9', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-edit-primitive-'));
  const source=path.join(tmp,'initial.blend');
  run(['--python-exit-code','13','--python',script,'--',source,'mirror']);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token,object=state.mesh.name;
  async function edit(op,data={},expected=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision:state.revision,object})});
    const a=await r.json();assert.equal(r.status,expected,JSON.stringify(a).slice(0,420));if(r.ok)state=a;
  }
  await edit('object_transform',{position:[1,2,3],rotation:[0,0,90],scale:[2,3,1]});
  await edit('mirror',{enabled:true});
  const before=state, at=[5,6,7];
  const form={geometryMode:'edit',kind:'plane',params:{size:2},at,rotation:[0,0,0],selectMode:'v'};
  await edit('primitive',form);
  assert.equal(state.mesh.name,object); assert.equal(state.objects.length,before.objects.length);
  assert.deepEqual(state.mesh.count,[8,8,2]);
  assert.equal(state.selected.length,4);
  assert.ok(state.selected.every(i=>i>=4));
  assert.equal(state.lastAdd.geometryMode,'edit');
  function inWorld(local,m){
    return [0,1,2].map(i=>m[i*4]*local[0]+m[i*4+1]*local[1]+m[i*4+2]*local[2]+m[i*4+3]);
  }
  function checkPlane(size){
    const points=state.mesh.vertices.slice(4).map(p=>inWorld(p,state.mesh.matrix));
    for(let axis=0;axis<3;axis++){
      const values=points.map(p=>p[axis]);
      const radius=axis===2?0:size/2;
      assert.ok(Math.abs(Math.min(...values)-(at[axis]-radius))<1e-5,JSON.stringify(points));
      assert.ok(Math.abs(Math.max(...values)-(at[axis]+radius))<1e-5,JSON.stringify(points));
    }
  }
  checkPlane(2);
  const initial=state;
  await edit('adjust_primitive',{...form,params:{size:-1}},422);
  const afterFailure=await (await fetch(app.url+'/api/state')).json();
  assert.equal(afterFailure.revision,initial.revision);assert.deepEqual(afterFailure.mesh.vertices,initial.mesh.vertices);
  await edit('adjust_primitive',{...form,geometryMode:'object'},409);
  await edit('adjust_primitive',{...form,params:{size:4},selectMode:'f'});
  assert.equal(state.selected.length,1);
  assert.equal(state.cursor,before.cursor+1);assert.deepEqual(state.mesh.count,[8,8,2]);
  assert.deepEqual(state.mesh.matrix,before.mesh.matrix);
  assert.deepEqual(state.mesh.vertices.slice(0,4),before.mesh.vertices);
  assert.equal(state.mesh.modifierInfo[0].kind,'MIRROR');checkPlane(4);
  const out=path.join(tmp,'edit-mode.blend'),dl=await fetch(app.url+'/api/download');
  await fs.writeFile(out,Buffer.from(await dl.arrayBuffer()));
  const d=JSON.parse(run([out,'--python-exit-code','13','--python',script,'--','inspect',object]).split('VERIFY ').at(-1).split('\n')[0]);
  assert.deepEqual(d.counts,[8,8,2]);assert.deepEqual(d.mirrors,['MIRROR']);
  await edit('undo');assert.deepEqual(state.mesh.count,before.mesh.count);
  await edit('redo');assert.deepEqual(state.mesh.count,[8,8,2]);checkPlane(4);
});

test('authored scene projection matches independent Blender NDC including lens shift', {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-camera-projection-'));
  const dir=path.dirname(script);
  const source=path.join(tmp,'camera.blend');
  run(['--python-exit-code','13','--python',path.join(dir,'view-fixture.py'),'--',source]);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const view=JSON.parse(run([source,'--python-exit-code','13','--python',path.join(dir,'camera-native.py')]).split('CAMERA_CHECK ').at(-1).split('\n')[0]);
  const {sceneCamera,revision}=await (await fetch(app.url+'/api/state')).json();
  assert.equal(revision,0); assert.equal(sceneCamera.name,'Offset scene camera');
  assert.equal(sceneCamera.lens,71);assert.ok(Math.abs(sceneCamera.shift[0]-.16)<1e-6);
  const {blenderCameraMatrices,convertPoint}=await import('../src/view-camera.js');
  const m=blenderCameraMatrices(sceneCamera),inverse=m.world.clone().invert();
  for(const [key,[world,camera]] of Object.entries(view)){
    const p=convertPoint(world).applyMatrix4(inverse).applyMatrix4(m.projection);
    assert.ok(Math.abs((p.x+1)/2-camera[0])<2e-6,key+' x '+p.x+' vs '+camera[0]);
    assert.ok(Math.abs((p.y+1)/2-camera[1])<2e-6,key+' y '+p.y+' vs '+camera[1]);
  }
  t.diagnostic('Blender world_to_camera_view matches exported perspective NDC at all four asymmetric markers.');
});

test('saved local orthographic viewport uses its own camera and independent Blender projection', {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-local-orthographic-'));
  const dir=path.dirname(script),source=path.join(tmp,'local-camera.blend');
  run(['--python-exit-code','13','--python',path.join(dir,'view-fixture.py'),'--',source,'ortho']);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const s=await (await fetch(app.url+'/api/state')).json(), filename=s.layout.find(x=>x.name==='Layout').view;
  assert.equal(s.sceneCamera.type,'PERSP');assert.equal(filename.projection,'CAMERA');
  const lc=filename.localCamera;assert.equal(lc.type,'ORTHO');assert.equal(lc.name,'Local orthographic camera');
  assert.ok(Math.abs(lc.orthoScale-7.6)<1e-6);
  const view=JSON.parse(run([source,'--python-exit-code','13','--python',path.join(dir,'camera-native.py'),'--',lc.name]).split('CAMERA_CHECK ').at(-1).split('\n')[0]);
  const {blenderCameraMatrices,convertPoint}=await import('../src/view-camera.js');
  const m=blenderCameraMatrices(lc),inverse=m.world.clone().invert();
  for(const [key,[world,camera]] of Object.entries(view)){
    const p=convertPoint(world).applyMatrix4(inverse).applyMatrix4(m.projection);
    assert.ok(Math.abs((p.x+1)/2-camera[0])<2e-6,key+' x');
    assert.ok(Math.abs((p.y+1)/2-camera[1])<2e-6,key+' y');
  }
  assert.equal(s.revision,0);
});

test('read-only frame preview evaluates transform, vertex deformation and camera then restores source', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-frame-test-'))
  const source=path.join(dir,'animation.blend')
  run(['--python-exit-code','13','--python',path.join(root,'test/timeline-fixture.py'),'--',source])
  const app=await start(path.join(dir,'project'),source)
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async suffix=>await (await fetch(app.url+'/api/state'+(suffix??''))).json()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await read(), before=await download()
  assert.equal(initial.frame,87);assert.equal(initial.timeline.subframe,.25)
  assert.deepEqual(initial.timeline.preview,[42,135])
  assert.deepEqual([initial.timeline.first,initial.timeline.last],[17,197])
  assert.deepEqual(initial.timeline.markers.map(m=>m.frame),[42,87,135])
  async function frame(frame,sequence,revision=0,status=200){
    const response=await fetch(app.url+'/api/preview-frame',{method:'POST',headers:{origin:app.url,
      'content-type':'application/json','x-modeler-token':initial.token},body:JSON.stringify({frame,sequence,revision,object:'Cube'})})
    const value=await response.json()
    assert.equal(response.status,status,JSON.stringify(value).slice(0,300))
    return value
  }
  const first=await frame(17,1),last=await frame(197,2),back=await frame(17,3)
  assert.deepEqual([first.sequence,last.sequence,back.sequence],[1,2,3])
  assert.equal(last.revision,0);assert.equal(last.mesh.editable,false)
  assert.deepEqual([first.mesh.matrix[3],last.mesh.matrix[3]],[-2,3])
  assert.ok(Math.abs(last.mesh.vertices[0][2]-first.mesh.vertices[0][2]-2)<1e-6)
  assert.deepEqual([first.sceneCamera.matrix[3],last.sceneCamera.matrix[3]],[5,9])
  assert.deepEqual(back.mesh,first.mesh)
  assert.equal((await frame(90.5,4)).timeline.subframe,.5)
  await frame(90,5,1,409)
  await frame(10000000,6,0,400)
  const live=await read('?object=missing') // bypass cache; worker must have restored frame and edit cage
  assert.deepEqual(live.timeline,initial.timeline)
  assert.deepEqual(live.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(live.sceneCamera,initial.sceneCamera)
  assert.deepEqual(await download(),before)
})

test('inspection preserves native non-mesh selection and cannot target a neighboring mesh', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inspect-test-'))
  const script=path.join(root,'test/read-only-object-fixture.py')
  const source=path.join(dir,'source.blend'),empty=path.join(dir,'no-mesh.blend')
  run(['--python-exit-code','13','--python',script,'--',source])
  run(['--python-exit-code','13','--python',script,'--',empty,'--no-mesh'])
  const app=await start(path.join(dir,'work'),source), second=await start(path.join(dir,'work2'),empty)
  t.after(async()=>{await app.close();await second.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=await (await fetch(app.url+'/api/state')).json()
  const last=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await last()
  const map=new Map(state.objects.map(o=>[o.name,o]))
  assert.deepEqual(state.objectSelection,{selected:['Inspection Camera'],active:'Inspection Camera'})
  assert.equal(map.get('Inspection Camera').inspection.lens,64)
  assert.equal(map.get('Inspection Camera').inspection.sceneCamera,true)
  assert.equal(map.get('Inspection Area').inspection.energy,350)
  assert.equal(map.get('Inspection Empty').inspection.type,'ARROWS')
  assert.equal(state.mesh.name,'Protected Mesh')
  const edit=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},
    body:JSON.stringify({op:'object_transform',object:'Inspection Camera',revision:state.revision,data:{position:[9,9,9]}})})
  assert.equal(edit.status,422)
  assert.deepEqual(await last(),before)
  const meshless=await (await fetch(second.url+'/api/state')).json()
  assert.equal(meshless.mesh,null)
  assert.equal(meshless.objectSelection.active,'Inspection Camera')
  assert.equal(meshless.objects.find(o=>o.kind==='LIGHT').inspection.type,'AREA')
})

test('numeric mesh rotation and scaling use world axes and unique Median Point, with atomic undo', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-linear-test-'))
  const source=path.join(dir,'source.blend')
  run(['--python-exit-code','13','--python',path.join(root,'test/transform-fixture.py'),'--',source])
  const app=await start(path.join(dir,'work'),source)
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  async function post(op,data,revision,status=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,data,revision,object:'Transform Target'})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,260));return v
  }
  const edge=base.mesh.edges.findIndex(e=>e.includes(0)&&e.includes(1))
  assert.ok(edge>=0)
  const rot=await post('mesh_linear',{mode:'e',ids:[edge],kind:'rotate',axis:'Z',value:90},0)
  const close=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-5,`${a} != ${b}`))
  close(rot.mesh.vertices[0],[1,-4,0]);close(rot.mesh.vertices[1],[1,4,0])
  assert.deepEqual(rot.mesh.vertices.slice(2),base.mesh.vertices.slice(2))
  assert.deepEqual(rot.mesh.matrix,base.mesh.matrix)
  assert.deepEqual(rot.selected,[edge])
  const scaled=await post('mesh_linear',{mode:'v',ids:[0,1],kind:'scale',axis:'X',value:.5},1)
  close(scaled.mesh.vertices[0],[1,-2,0]);close(scaled.mesh.vertices[1],[1,2,0])
  const saved=path.join(dir,'native.blend')
  await fs.writeFile(saved,Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer()))
  run([saved,'--python-exit-code','13','--python-expr',"import bpy; v=bpy.data.objects['Transform Target'].data.vertices; assert abs(v[0].co.y+2)<1e-5 and abs(v[1].co.y-2)<1e-5"])
  const reverted=await post('undo',{},2)
  assert.deepEqual(reverted.mesh.vertices,rot.mesh.vertices)
  await post('mesh_linear',{mode:'f',ids:[0],kind:'scale',axis:'ALL',value:1},3,422)
  const f=await post('mesh_linear',{mode:'f',ids:[0,1],kind:'scale',axis:'ALL',value:.5},3)
  // All five vertices once each (shared edge would bias the pivot if averaged twice).
  const avg=[0,1,2].map(j=>rot.mesh.vertices.reduce((s,v)=>s+v[j],0)/rot.mesh.vertices.length)
  f.mesh.vertices.forEach((v,i)=>close(v,rot.mesh.vertices[i].map((p,j)=>(p+avg[j])*.5)))
  const m=await post('mirror',{enabled:true},4)
  const seam=await post('mesh_linear',{mode:'v',ids:[0,1,2,3,4],kind:'scale',axis:'ALL',value:-1},5)
  assert.ok(seam.mesh.vertices.every((v,i)=>v[0]>=-1e-6&&m.mesh.vertices[i][0]>=-1e-6))
  assert.deepEqual(seam.mesh.count,[5,6,2])
})

test('linear preview shares exact committed coordinates including mirror clipping and leaves revision and file untouched', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-linear-preview-'))
  const source=path.join(dir,'source.blend')
  run(['--python-exit-code','13','--python',path.join(root,'test/transform-fixture.py'),'--',source])
  const app=await start(path.join(dir,'project'),source)
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const get=async(suffix='')=>await (await fetch(app.url+'/api/state'+suffix)).json()
  const first=await get()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':first.token}
  async function post(path,data,status=200){
    const r=await fetch(app.url+path,{method:'POST',headers,body:JSON.stringify(data)})
    const json=await r.json();assert.equal(r.status,status,JSON.stringify(json).slice(0,200));return json
  }
  const object=first.mesh.name
  const base=await post('/api/edit',{revision:0,object,op:'mirror',data:{enabled:true}})
  const native=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await native()
  const transform={kind:'scale',axis:'ALL',value:-1,mode:'v',ids:[0,1,2,3,4]}
  const preview=await post('/api/preview-linear',{revision:1,sequence:4,object,transform})
  assert.deepEqual([preview.revision,preview.sequence,preview.modifiersOmitted],[1,4,true])
  assert.ok(preview.vertices.every(([,v])=>v[0]>=-1e-6))
  await post('/api/preview-linear',{revision:0,sequence:5,object,transform},409)
  await post('/api/preview-linear',{revision:1,sequence:6,object,transform:{...transform,value:1}},422)
  const current=await get('?object=missing')  // bypass Node cache and inspect native mesh again
  assert.equal(current.revision,1);assert.deepEqual(current.mesh.vertices,base.mesh.vertices)
  assert.deepEqual(await native(),before)
  const done=await post('/api/edit',{revision:1,object,op:'mesh_linear',data:transform})
  preview.vertices.forEach(([i,v])=>v.forEach((c,j)=>assert.ok(Math.abs(c-done.mesh.vertices[i][j])<1e-5)))
  assert.equal(done.revision,2)
})

test('project cursor and selection pivot differ; native cursor, history and mirrored preview are isolated', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-cursor-test-'))
  const source=path.join(root,'qa/cursor-pivot-fixture.blend')
  const app=await start(path.join(dir,'work'),source)
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const object=base.mesh.name
  async function post(route,body,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers,body:JSON.stringify({object,...body})})
    const json=await r.json();assert.equal(r.status,status,JSON.stringify(json).slice(0,180));return json
  }
  const dl=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const close=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-5,`${a} != ${b}`))
  close(base.transformPivot.cursorWorld,[4.15,.85,2.35])
  assert.equal(base.transformPivot.mode,'MEDIAN_POINT')
  const before=await dl()
  const args={kind:'scale',axis:'ALL',value:.5,mode:'v',ids:[0]}
  await post('/api/preview-linear',{revision:0,sequence:1,transform:{...args,pivot:'MEDIAN_POINT'}},422)
  await post('/api/preview-linear',{revision:0,sequence:2,transform:{...args,pivot:[999,999,999]}},422)
  const moved=await post('/api/preview-linear',{revision:0,sequence:3,transform:{...args,pivot:'CURSOR',cursorWorld:[999,999,999]}})
  assert.notDeepEqual(moved.vertices[0][1],base.mesh.vertices[0])
  assert.deepEqual(await dl(),before)
  const result=await post('/api/edit',{revision:0,op:'mesh_linear',data:{...args,pivot:'CURSOR'}})
  close(result.mesh.vertices[0],moved.vertices[0][1])
  assert.deepEqual(result.mesh.vertices.slice(1),base.mesh.vertices.slice(1))
  assert.deepEqual(result.transformPivot,base.transformPivot)
  await post('/api/edit',{revision:1,op:'mirror',data:{enabled:true}})
  const negative={kind:'scale',axis:'ALL',value:-1,mode:'v',ids:[0,1,2,3,4],pivot:'CURSOR'}
  const mirror=await post('/api/preview-linear',{revision:2,sequence:4,transform:negative})
  const commit=await post('/api/edit',{revision:2,op:'mesh_linear',data:negative})
  assert.ok(mirror.modifiersOmitted)
  mirror.vertices.forEach(([i,v])=>close(v,commit.mesh.vertices[i]))
  assert.deepEqual(commit.transformPivot,base.transformPivot)
})

test('placing the project cursor is a scene edit, atomically undoable, and mesh-independent', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-place-cursor-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cursor-pivot-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  async function edit(op,data,revision,status=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({revision,object:null,op,data})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,180));return v
  }
  const at=[4.75,.5,2.75]
  await edit('cursor_place',{position:at},7,409)
  await edit('cursor_place',{position:[10001,0,0]},0,422)
  await edit('cursor_place',{position:base.transformPivot.cursorWorld},0,422)
  assert.deepEqual(await download(),original)
  const placed=await edit('cursor_place',{position:at},0)
  assert.equal(placed.revision,1)
  assert.deepEqual(placed.transformPivot,{mode:base.transformPivot.mode,cursorWorld:at})
  assert.deepEqual(placed.mesh.vertices,base.mesh.vertices)
  assert.deepEqual(placed.mesh.faces,base.mesh.faces)
  assert.deepEqual(placed.objectSelection,base.objectSelection)
  const save=path.join(dir,'cursor.blend')
  await fs.writeFile(save,await download())
  run([save,'--python-exit-code','13','--python-expr',"import bpy; assert tuple(bpy.context.scene.cursor.location)==(4.75,.5,2.75); assert len(bpy.data.objects['Transform Target'].data.vertices)==5"])
  const undone=await edit('undo',{},1)
  assert.deepEqual(undone.transformPivot,base.transformPivot)
  assert.deepEqual(await download(),original)
})

test('cursor snap computes unique-world edit median and exact origin atomically', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-cursor-snap-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cursor-pivot-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download(), object=base.mesh.name
  async function post(revision,data,status=200,op='cursor_place'){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({revision,object,op,data})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,180));return v
  }
  const e={target:'EDIT_SELECTION',object,mode:'f',ids:[0,1]}
  await post(1,e,409)
  await post(0,{...e,ids:[]},422)
  await post(0,{...e,ids:[100]},422)
  await post(0,{...e,mode:'bad'},422)
  await post(0,{target:'OBJECT_SELECTION',objects:['Absent']},422)
  assert.deepEqual(await download(),before)
  const after=await post(0,{...e,position:[123,456,789]})
  assert.equal(after.revision,1)
  after.transformPivot.cursorWorld.forEach((v,i)=>assert.ok(Math.abs(v-[3.8,.6,2.2][i])<1e-5))
  assert.deepEqual(after.mesh.vertices,base.mesh.vertices)
  assert.deepEqual(after.mesh.faces,base.mesh.faces)
  assert.equal(after.transformPivot.mode,base.transformPivot.mode)
  const objects=await post(1,{target:'OBJECT_SELECTION',objects:[object]})
  assert.deepEqual(objects.transformPivot.cursorWorld,[4,-1,2])
  const origin=await post(2,{target:'ORIGIN'})
  assert.deepEqual(origin.transformPivot.cursorWorld,[0,0,0])
  const exactOrigin=await download()
  await post(3,{target:'ORIGIN'},422)
  assert.deepEqual(await download(),exactOrigin)
  await post(3,{},200,'undo')
  await post(4,{},200,'undo')
  await post(5,{},200,'undo')
  assert.deepEqual(await download(),before)
})

test('cursor snap averages visible object origins and refuses hidden objects as a group', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-cursor-snap-objects-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cursor-pick-depth-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  async function snap(objects,status){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({revision:0,object:null,op:'cursor_place',data:{target:'OBJECT_SELECTION',objects}})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,200));return v
  }
  await snap(['Lower plate','Hidden plate'],422)
  const v=await snap(['Lower plate','Upper plate','Lower plate'],200)
  assert.equal(v.revision,1)
  const native=[
    base.objects.find(o=>o.name==='Lower plate'),
    base.objects.find(o=>o.name==='Upper plate')]
  assert.equal(v.transformPivot.cursorWorld.length,3)
  assert.equal(native.length,2)
  const output=path.join(dir,'result.blend')
  await fs.writeFile(output,Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer()))
  run([output,'--python-exit-code','13','--python-expr',"import bpy; a=bpy.data.objects['Lower plate']; b=bpy.data.objects['Upper plate']; assert (bpy.context.scene.cursor.location-(a.matrix_world.translation+b.matrix_world.translation)/2).length<1e-6; assert bpy.data.objects['Hidden plate'].hide_get()"])
})

test('selection-to-cursor applies one world offset, preserves topology and rejects mirror distortion', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-selection-cursor-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cursor-pivot-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const bytes=await download()
  async function post(revision,op,data,status=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({revision,object:base.mesh.name,op,data})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,180));return v
  }
  const selected={mode:'e',ids:[3],position:[900,900,900]}
  await post(7,'selection_to_cursor',selected,409)
  await post(0,'selection_to_cursor',{...selected,ids:[]},422)
  assert.deepEqual(await download(),bytes)
  const result=await post(0,'selection_to_cursor',selected)
  assert.equal(result.revision,1)
  assert.deepEqual(result.selected,[3])
  assert.deepEqual(result.transformPivot,base.transformPivot)
  assert.deepEqual(result.objectSelection,base.objectSelection)
  assert.deepEqual(result.mesh.faces,base.mesh.faces)
  assert.deepEqual(result.mesh.edges,base.mesh.edges)
  const v=result.mesh.vertices
  for(const i of [0,1,4])assert.deepEqual(v[i],base.mesh.vertices[i])
  for(const i of [2,3]){
    const shift=[-.075,-1.3,.35]
    v[i].forEach((x,j)=>assert.ok(Math.abs(x-base.mesh.vertices[i][j]-shift[j])<1e-5))
  }
  const after=await download()
  await post(1,'selection_to_cursor',selected,422)
  assert.deepEqual(await download(),after)
  await post(1,'undo',{})
  assert.deepEqual(await download(),bytes)
  await post(2,'mirror',{enabled:true})
  const mirrorBefore=await download()
  const failure=await post(3,'selection_to_cursor',selected,422)
  assert.match(failure.error,/镜像裁剪/)
  assert.deepEqual(await download(),mirrorBefore)
})

test('object snap preserves group offsets and refuses to move a partially invalid group', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-object-group-snap-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/snap-objects-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  const group=['Group A','Group B']
  async function post(revision,objects,status=200,op='objects_to_cursor'){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({
      revision,object:'Group A',op,data:{objects,position:[999,999,999]}
    })})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,140));return v
  }
  await post(100,group,409)
  for(const names of [[],['Group A','Absent'],['Group A','Hidden E'],['Group A','Locked D'],['Group A','Parent F'],['Child G']]){
    await post(0,names,422)
  }
  assert.deepEqual(await download(),original)
  const result=await post(0,[...group,'Group A'])
  assert.deepEqual(result.mesh.position,[-1,2,1])
  assert.deepEqual(result.mesh.vertices,base.mesh.vertices)
  assert.deepEqual(result.objectSelection,base.objectSelection)
  assert.deepEqual(result.transformPivot,base.transformPivot)
  const other=await (await fetch(app.url+'/api/state?object=Group%20B')).json()
  const control=await (await fetch(app.url+'/api/state?object=Control%20C')).json()
  assert.deepEqual(other.mesh.position,[3,2,2])
  assert.deepEqual(control.mesh.position,[0,-3,0])
  const after=await download()
  await post(1,group,422)
  assert.deepEqual(await download(),after)
  await post(1,[],200,'undo')
  assert.deepEqual(await download(),original)
})

test('cursor targets the selected active object origin, not the group average or saved active object', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-cursor-active-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/snap-objects-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  assert.equal(base.objectSelection.active,'Group A')
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  const group=['Group A','Group B']
  async function post(revision,active,objects,status=200,op='cursor_place'){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({
      revision,object:'Group A',op,data:{target:'OBJECT_ACTIVE',active,objects,position:[44,55,66]}
    })})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,200));return v
  }
  await post(1,'Group B',group,409)
  await post(0,'Group B',[],422)
  await post(0,'Control C',group,422)
  await post(0,'Hidden E',['Hidden E'],422)
  await post(0,null,group,422)
  assert.deepEqual(await download(),original)
  const b=await post(0,'Group B',group)
  assert.deepEqual(b.transformPivot.cursorWorld,[2,0,1])
  assert.equal(b.revision,1)
  assert.deepEqual(b.objectSelection,base.objectSelection)
  assert.deepEqual(b.mesh.vertices,base.mesh.vertices)
  assert.deepEqual(b.objects,base.objects)
  const nativeB=await download()
  await post(1,'Group B',group,422)
  assert.deepEqual(await download(),nativeB)
  const a=await post(1,'Group A',group)
  assert.deepEqual(a.transformPivot.cursorWorld,[-2,0,0])
  await post(2,null,[],200,'undo')
  assert.deepEqual(await download(),nativeB)
  await post(3,null,[],200,'undo')
  assert.deepEqual(await download(),original)
})

test('single face inset writes native topology atomically and retains inner selection', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inset-face-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-face-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(base.mesh.count,[6,7,2])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  const single={mode:'f',ids:[0],thickness:.25}
  async function post(revision,data,status=200,op='inset_face'){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({
      revision,object:'Connected Panels',op,data
    })})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,250));return v
  }
  await post(1,single,409)
  for(const data of [{mode:'e'},{ids:[]},{ids:[0,0]},{ids:[0,1,2]},{ids:[100]},
     {thickness:0},{thickness:-.1},{thickness:'0.25'},{thickness:1},{thickness:1.5},{thickness:1001}]){
    await post(0,{...single,...data},422)
  }
  assert.deepEqual(await download(),original)
  const result=await post(0,single)
  assert.equal(result.revision,1)
  assert.deepEqual(result.mesh.count,[10,15,6])
  assert.equal(result.selected.length,1)
  const getPoints=(m,face)=>m.faces[face].map(i=>m.vertices[i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  assert.deepEqual(getPoints(result.mesh,result.selected[0]),[
    [-.75,-.75,0],[-.75,.75,0],[.75,-.75,0],[.75,.75,0]
  ])
  const right=JSON.stringify(getPoints(base.mesh,1))
  assert.ok(result.mesh.faces.some((_,i)=>JSON.stringify(getPoints(result.mesh,i))===right))
  assert.deepEqual(result.transformPivot,base.transformPivot)
  const after=await download()
  assert.notDeepEqual(after,original)
  await post(1,{},200,'undo')
  assert.deepEqual(await download(),original)
})

test('inset preview uses the native kernel but never changes revision, mesh or bytes', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inset-preview-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-face-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=async()=>await (await fetch(app.url+'/api/state')).json()
  const base=await state()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  async function preview(sequence,revision,thickness,expected=200){
    const r=await fetch(app.url+'/api/preview-inset',{method:'POST',headers,body:JSON.stringify({
      revision,sequence,object:'Connected Panels',inset:{mode:'f',ids:[0],thickness}
    })})
    const v=await r.json();assert.equal(r.status,expected,JSON.stringify(v));return v
  }
  const pts=s=>new Set(s.flat().map(v=>v.join(',')))
  for(const [seq,thickness] of [[1,.25],[2,.5]]){
    const v=await preview(seq,0,thickness)
    const r=1-thickness
    assert.deepEqual([v.revision,v.sequence,v.inner.length,v.spokes.length],[0,seq,4,4])
    const innerPoints=new Set([[r,r,0],[-r,r,0],[r,-r,0],[-r,-r,0]].map(v=>v.join(',')))
    assert.deepEqual(pts(v.inner),innerPoints)
    assert.equal(pts(v.spokes).size,8)
  }
  await preview(3,1,.25,409)
  await preview(4,0,1,422)
  assert.deepEqual(await download(),original)
  assert.deepEqual(await state(),base)
  const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({
    revision:0,object:'Connected Panels',op:'inset_face',data:{mode:'f',ids:[0],thickness:.25}
  })})
  assert.equal(r.status,200)
  assert.equal((await state()).revision,1)
  await preview(5,0,.25,409)
})

test('adjacent faces inset as one native region while preserving their shared seam', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inset-region-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-region-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(base.mesh.count,[8,10,3])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  const object='Region Panels'
  async function post(path,body,status=200){
    const r=await fetch(app.url+path,{method:'POST',headers,body:JSON.stringify({object,...body})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,250));return v
  }
  const data={mode:'f',ids:[0,1],thickness:.25}
  for(const d of [{ids:[0,2]},{ids:[0,1,3]},{thickness:1},{thickness:1.5}]){
    await post('/api/edit',{revision:0,op:'inset_face',data:{...data,...d}},422)
  }
  const preview=await post('/api/preview-inset',{sequence:1,revision:0,inset:data})
  assert.deepEqual([preview.inner.length,preview.spokes.length,preview.revision],[7,6,0])
  assert.deepEqual(await download(),original)
  const r=await post('/api/edit',{revision:0,op:'inset_face',data})
  assert.deepEqual(r.mesh.count,[14,22,9])
  assert.equal(r.revision,1)
  assert.equal(r.selected.length,2)
  const [a,b]=r.selected.map(i=>r.mesh.faces[i])
  const seam=a.filter(i=>b.includes(i)).map(i=>r.mesh.vertices[i]).sort((p,q)=>p[1]-q[1])
  assert.deepEqual(seam,[[1,-.75,0],[1,.75,0]])
  const canonical=(m,face)=>JSON.stringify(face.map(i=>m.vertices[i]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]))
  assert.ok(r.mesh.faces.some(f=>canonical(r.mesh,f)===canonical(base.mesh,base.mesh.faces[2])))
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),original)
})

test('four-face convex inset preserves the internal cross and neighboring faces', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inset-grid-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-grid-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(base.mesh.count,[12,17,6])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  async function post(path,body,status=200){
    const r=await fetch(app.url+path,{method:'POST',headers,body:JSON.stringify({object:'Region Grid',...body})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,250));return v
  }
  const data={mode:'f',ids:[3,1,2,0],thickness:.25}
  for(const changes of [{ids:[0,1,2]},{ids:[0,3]},{thickness:1.1},{ids:Array(33).fill(0)}]){
    await post('/api/preview-inset',{sequence:1,revision:0,inset:{...data,...changes}},422)
    await post('/api/edit',{revision:0,op:'inset_face',data:{...data,...changes}},422)
  }
  const preview=await post('/api/preview-inset',{sequence:2,revision:0,inset:data})
  assert.deepEqual([preview.inner.length,preview.spokes.length,preview.revision],[12,8,0])
  assert.deepEqual(await download(),original)
  const r=await post('/api/edit',{revision:0,op:'inset_face',data})
  assert.deepEqual(r.mesh.count,[20,33,14])
  assert.equal(r.revision,1)
  assert.equal(r.selected.length,4)
  const inner=r.selected.map(i=>r.mesh.faces[i])
  const center=inner[0].find(id=>inner.every(face=>face.includes(id)))
  assert.deepEqual(r.mesh.vertices[center],[1,1,0])
  const canonical=(m,face)=>JSON.stringify(face.map(i=>m.vertices[i]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]))
  for(const face of base.mesh.faces.slice(4)){
    assert.ok(r.mesh.faces.some(f=>canonical(r.mesh,f)===canonical(base.mesh,face)))
  }
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),original)
})

test('hole in connected inset selection is rejected without changing the protected center or saved file', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-inset-hole-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-hole-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const getState=async()=> (await fetch(app.url+'/api/state')).json()
  const s=await getState()
  assert.deepEqual(s.mesh.count,[16,24,9])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const post=(route,body)=>fetch(app.url+route,{method:'POST',headers,
    body:JSON.stringify({object:'Inset Hole Guard',revision:s.revision,...body})})
  const data={mode:'f',ids:[0,1,2,3,5,6,7,8],thickness:.25}
  const valid=await post('/api/preview-inset',{sequence:1,inset:{...data,ids:[0,1]}})
  assert.equal(valid.status,200)
  for(const [route,body] of [
    ['/api/preview-inset',{sequence:2,inset:data}],
    ['/api/edit',{op:'inset_face',data}]
  ]){
    const rejected=await post(route,body)
    assert.equal(rejected.status,422)
    const result=await rejected.json()
    assert.match(JSON.stringify(result),/不可有孔/)
    assert.equal(result.inner,undefined)
    assert.equal(result.spokes,undefined)
  }
  assert.equal((await getState()).revision,s.revision)
  assert.deepEqual(await download(),before)
})

test('native single-edge bevel has read-only preview, geometric width and atomic undo', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bevel-edge-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const base=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(base.mesh.count,[8,12,6])
  const edge=base.mesh.edges.findIndex(e=>e.every(i=>base.mesh.vertices[i][0]===1&&base.mesh.vertices[i][1]===1))
  assert.ok(edge>=0)
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  async function post(route,body,status=200,override={}){
    const r=await fetch(app.url+route,{method:'POST',headers:{...headers,...override},
      body:JSON.stringify({object:'Bevel Block',revision:0,...body})})
    const v=await r.json();assert.equal(r.status,status,JSON.stringify(v).slice(0,350));return v
  }
  const before=await download()
  const data={mode:'e',ids:[edge],width:.25}
  await post('/api/preview-bevel',{sequence:1,bevel:data},403,{'x-modeler-token':'wrong'})
  await post('/api/preview-bevel',{sequence:1,revision:8,bevel:data},409)
  for(const changes of [{mode:'f'},{ids:[edge,edge]},{width:0},{width:2},{width:3}]){
    await post('/api/preview-bevel',{sequence:1,bevel:{...data,...changes}},422)
    await post('/api/edit',{op:'bevel_edge',data:{...data,...changes}},422)
  }
  const preview=await post('/api/preview-bevel',{sequence:2,bevel:data})
  assert.deepEqual([preview.revision,preview.inner.length,preview.spokes.length],[0,2,2])
  const cross=preview.inner.map(seg=>seg[0].slice(0,2)).sort((a,b)=>a[0]-b[0])
  assert.deepEqual(cross,[[.75,1],[1,.75]])
  assert.deepEqual(await download(),before)
  const applied=await post('/api/edit',{op:'bevel_edge',data})
  assert.deepEqual(applied.mesh.count,[10,15,7])
  assert.equal(applied.selected.length,2)
  assert.equal(applied.revision,1)
  await post('/api/preview-bevel',{sequence:3,bevel:data},409)
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),before)
})

test('single-edge bevel rejects a planar boundary edge rather than modifying it', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bevel-boundary-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/inset-face-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state')).json()
  const d=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await d(),data={mode:'e',ids:[0],width:.25}
  for(const [route,body] of [
    ['/api/preview-bevel',{sequence:1,bevel:data}],['/api/edit',{op:'bevel_edge',data}]
  ]){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object:s.mesh.name,revision:s.revision,...body})})
    assert.equal(r.status,422)
    assert.match(JSON.stringify(await r.json()),/封闭/)
  }
  assert.deepEqual(await d(),before)
})

test('numeric edge bevel validates segment counts and persists the full quad strip', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bevel-strip-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=async()=>await (await fetch(app.url+'/api/state')).json()
  const s=await state()
  const edge=s.mesh.edges.findIndex(e=>e.every(i=>s.mesh.vertices[i][0]===1&&s.mesh.vertices[i][1]===1))
  assert.ok(edge>=0)
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  async function post(route,body,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers,
      body:JSON.stringify({object:'Bevel Block',revision:0,...body})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,400))
    return out
  }
  const before=await download()
  const data={mode:'e',ids:[edge],width:.25}
  for(const segments of [0,5,1.5,'3',null,true]){
    for(const [route,body] of [
      ['/api/preview-bevel',{sequence:1,bevel:{...data,segments}}],
      ['/api/edit',{op:'bevel_edge',data:{...data,segments}}]
    ])assert.match(JSON.stringify(await post(route,body,422)),/段数/)
  }
  for(const segments of [1,2,3,4]){
    const revision=(await state()).revision
    const ctx={revision}
    const draft={...data,segments}
    const preview=await post('/api/preview-bevel',{...ctx,sequence:segments+1,bevel:draft})
    assert.deepEqual([preview.inner.length,preview.spokes.length],[segments+1,2*segments])
    for(let i=0;i<=segments;i++){
      const a=(Math.PI/2)*i/segments
      const xy=[.75+.25*Math.sin(a),.75+.25*Math.cos(a)]
      assert.ok(preview.inner.some(line=>line.every(p=>Math.hypot(p[0]-xy[0],p[1]-xy[1])<1e-6)))
    }
    assert.deepEqual(await download(),before)
    const applied=await post('/api/edit',{...ctx,op:'bevel_edge',data:draft})
    assert.deepEqual(applied.mesh.count,[8+2*segments,12+3*segments,6+segments])
    assert.equal(applied.selected.length,segments+1)
    assert.equal(applied.revision,revision+1)
    await post('/api/edit',{revision:applied.revision,op:'undo',data:{}})
    assert.deepEqual(await download(),before)
  }
})

test('native multi-loop cut uses fixed fractions, closed rings and atomic undo',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-loop-multiple-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=async()=>await (await fetch(app.url+'/api/state')).json()
  const base=await state(), name=base.mesh.name
  assert.deepEqual(base.mesh.count,[8,12,6])
  const id=base.mesh.edges.findIndex(e=>e.every(i=>base.mesh.vertices[i][0]===1&&base.mesh.vertices[i][1]===1))
  assert.ok(id>=0)
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':base.token}
  async function edit(revision,op,data,status=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({object:name,revision,op,data})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const draft={mode:'e',ids:[id],anchor:base.mesh.edges[id][1],factor:.5}
  for(const changes of [{cuts:true},{cuts:0},{cuts:5},{cuts:'3'},{cuts:1.5},{cuts:2,factor:.4}]){
    await edit(base.revision,'loopcut',{...draft,...changes},422)
    assert.deepEqual(await download(),before)
  }
  for(const cuts of [2,3,4]){
    const revision=(await state()).revision
    const out=await edit(revision,'loopcut',{...draft,cuts})
    assert.deepEqual(out.mesh.count,[8+4*cuts,12+8*cuts,6+4*cuts])
    assert.equal(out.selected.length,4*cuts)
    assert.equal(out.revision,revision+1)
    const parts=out.selected.map(i=>out.mesh.edges[i].map(j=>out.mesh.vertices[j][2]))
    for(let i=1;i<=cuts;i++){
      const z=-1+2*i/(cuts+1)
      assert.equal(parts.filter(pair=>pair.every(v=>Math.abs(v-z)<1e-6)).length,4)
    }
    await edit(out.revision,'undo',{})
    assert.deepEqual(await download(),before)
  }
})

test('distance weld preview protects unselected coincident vertices and undo is exact',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-weld-distance-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/weld-distance-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(s.mesh.count,[10,8,2])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const post=async(route,body,status=200,override={})=>{
    const r=await fetch(app.url+route,{method:'POST',headers:{...headers,...override},
      body:JSON.stringify({object:s.mesh.name,revision:0,...body})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,390))
    return out
  }
  const data={mode:'v',ids:[1,2,4,7],distance:.001}
  await post('/api/preview-weld',{sequence:1,weld:data},403,{'x-modeler-token':'bad'})
  await post('/api/preview-weld',{sequence:1,revision:4,weld:data},409)
  for(const changes of [{distance:.0004},{distance:true},{distance:-1},{mode:'e'},{ids:[1,1]}]){
    await post('/api/preview-weld',{sequence:1,weld:{...data,...changes}},422)
    await post('/api/edit',{op:'weld_distance',data:{...data,...changes}},422)
  }
  const warned=await post('/api/preview-weld',{sequence:2,weld:{...data,ids:[0,1,2,3],distance:3}})
  assert.equal(warned.after[2],1)
  assert.deepEqual(await download(),before)
  const preview=await post('/api/preview-weld',{sequence:3,weld:data})
  assert.deepEqual([preview.revision,preview.before,preview.after,preview.moves.length],[0,[10,8,2],[8,7,2],2])
  assert.deepEqual(await download(),before)
  const applied=await post('/api/edit',{op:'weld_distance',data})
  assert.deepEqual(applied.mesh.count,[8,7,2])
  assert.equal(applied.revision,1)
  assert.equal(applied.selected.length,2)
  const attached=new Set(applied.mesh.edges.flat())
  const loose=applied.mesh.vertices.filter((_,i)=>!attached.has(i))
  assert.equal(loose.length,2)
  assert.ok(loose.some(v=>v[0]===0&&v[1]===-1))
  assert.ok(loose.some(v=>Math.abs(v[0]-.0005)<1e-7&&v[1]===1))
  await post('/api/edit',{op:'undo',revision:1,data:{}})
  assert.deepEqual(await download(),before)
})

test('planar edge dissolve previews, rejects invalid edits and undoes byte-for-byte',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-planar-dissolve-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/dissolve-panel-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state')).json()
  assert.deepEqual(s.mesh.count,[7,8,2])
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const find=(a,b)=>s.mesh.edges.findIndex(e=>e.includes(a)&&e.includes(b))
  const valid={mode:'e',ids:[find(1,4)]}
  assert.ok(valid.ids[0]>=0)
  const post=async(route,body,status=200)=>{
    const r=await fetch(app.url+route,{method:'POST',headers,body:JSON.stringify({object:s.mesh.name,revision:0,...body})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,390))
    return out
  }
  for(const data of [{mode:'e',ids:[find(0,1)]},{mode:'v',ids:valid.ids},{mode:'e',ids:[valid.ids[0],find(0,1)]}]){
    await post('/api/preview-dissolve',{sequence:1,dissolve:data},422)
    await post('/api/edit',{op:'dissolve_edge',data},422)
  }
  await post('/api/preview-dissolve',{sequence:1,revision:9,dissolve:valid},409)
  const preview=await post('/api/preview-dissolve',{sequence:5,dissolve:valid})
  assert.deepEqual([preview.revision,preview.sequence,preview.before,preview.after],[0,5,[7,8,2],[7,7,1]])
  assert.equal(preview.boundary.length,6)
  assert.equal(preview.removed.length,1)
  assert.deepEqual(await download(),before)
  const applied=await post('/api/edit',{op:'dissolve_edge',data:valid})
  assert.deepEqual(applied.mesh.count,[7,7,1])
  assert.deepEqual(applied.mesh.vertices,s.mesh.vertices)
  assert.equal(applied.mesh.faces[0].length,6)
  assert.equal(applied.revision,1)
  await post('/api/edit',{op:'undo',revision:1,data:{}})
  assert.deepEqual(await download(),before)
})

test('delete options preview exact scope and do not change protected layout before commit',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-delete-options-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/dissolve-panel-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state')).json()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const inner=s.mesh.edges.findIndex(e=>e.includes(1)&&e.includes(4))
  const face=s.mesh.faces.findIndex(f=>f.includes(0))
  assert.ok(inner>=0&&face>=0)
  const post=async(route,body,code=200)=>{
    const r=await fetch(app.url+route,{method:'POST',headers,body:JSON.stringify({object:s.mesh.name,revision:0,...body})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,310))
    return out
  }
  const edge=await post('/api/preview-delete',{sequence:1,delete:{mode:'e',ids:[inner],kind:'edges'}})
  assert.deepEqual([edge.before,edge.after],[ [7,8,2],[7,7,0]])
  assert.equal(edge.removedTriangles.length,4)
  assert.equal(edge.removedEdges.length,1)
  const only={mode:'f',ids:[face],kind:'only_faces'}
  const keep=await post('/api/preview-delete',{sequence:2,delete:only})
  assert.deepEqual(keep.after,[7,8,1]); assert.equal(keep.removedTriangles.length,2)
  assert.equal(keep.removedEdges.length,0); assert.equal(keep.removedPoints.length,0)
  const full=await post('/api/preview-delete',{sequence:3,delete:{...only,kind:'faces'}})
  assert.deepEqual(full.after,[5,5,1])
  assert.equal(full.removedEdges.length,3); assert.equal(full.removedPoints.length,2)
  await post('/api/preview-delete',{sequence:4,delete:{...only,kind:'edges'}},422)
  await post('/api/preview-delete',{sequence:5,revision:1,delete:only},409)
  assert.deepEqual(await download(),initial)
  const out=await post('/api/edit',{op:'delete',data:only})
  assert.deepEqual(out.mesh.count,keep.after)
  assert.equal(out.revision,1)
  await post('/api/edit',{op:'undo',revision:1,data:{}})
  assert.deepEqual(await download(),initial)
})

test('read-only Boolean uses Blender EXACT without saving or changing the scene', {timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-readonly-boolean-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-readonly-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async()=>await (await fetch(app.url+'/api/state?object=Target%20Block')).json()
  const initial=await read(),object='Target Block',operand='Notch Cutter'
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':initial.token}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const initialFile=await download()
  async function post(route,body,status=200,h=headers){
    const r=await fetch(app.url+route,{method:'POST',headers:h,body:JSON.stringify({object,operand,revision:0,sequence:1,operation:'DIFFERENCE',...body})})
    const result=await r.json()
    assert.equal(r.status,status,JSON.stringify(result).slice(0,380))
    return result
  }
  await post('/api/preview-boolean',{},403,{...headers,'x-modeler-token':'wrong'})
  await post('/api/preview-boolean',{revision:1},409)
  await post('/api/preview-boolean',{operation:'INVALID'},400)
  await post('/api/preview-boolean',{operand:object},422)
  for(const [operation,count] of [['DIFFERENCE',[16,24,10]],['UNION',[20,30,12]],['INTERSECT',[8,12,6]]]){
    const result=await post('/api/preview-boolean',{operation,sequence:3})
    assert.deepEqual([result.revision,result.sequence,result.count],[0,3,count])
    assert.equal(result.mesh.faces.length,count[2])
    assert.deepEqual(await download(),initialFile)
    const current=await read()
    assert.deepEqual(current.objects,initial.objects)
    assert.deepEqual(current.objectSelection,initial.objectSelection)
    assert.deepEqual(current.mesh.modifierInfo,initial.mesh.modifierInfo)
  }
  const placed=await post('/api/edit',{op:'boolean',data:{method:'configure',operand,operation:'DIFFERENCE'}})
  assert.equal(placed.revision,1)
  assert.deepEqual(placed.mesh.count,initial.mesh.count)
  assert.deepEqual(placed.mesh.modifierInfo.map(m=>[m.kind,m.operation,m.operand]),[['BOOLEAN','DIFFERENCE',operand]])
  assert.deepEqual([placed.mesh.evaluated.vertices.length,placed.mesh.evaluated.edges.length,placed.mesh.evaluated.faces.length],[16,24,10])
  const placedFile=await download()
  const second=await post('/api/preview-boolean',{revision:1,operation:'INTERSECT'})
  assert.deepEqual(second.count,[8,12,6])
  assert.deepEqual(await download(),placedFile)
  const after=await read()
  assert.deepEqual(after.mesh.modifierInfo,placed.mesh.modifierInfo)
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),initialFile)
  const r2=await read()
  const plane=await post('/api/edit',{revision:r2.revision,op:'primitive',data:{kind:'plane',params:{size:1},geometryMode:'object'}})
  const planeFile=await download()
  await post('/api/preview-boolean',{revision:plane.revision,operand:plane.mesh.name},422)
  assert.deepEqual(await download(),planeFile)
  const separated=await post('/api/edit',{revision:plane.revision,object:operand,op:'object_transform',
    data:{position:[5,0,0],rotation:[0,0,0],scale:[1,1,1]}})
  const apartFile=await download()
  const empty=await post('/api/preview-boolean',{revision:separated.revision,operation:'INTERSECT'})
  assert.deepEqual(empty.count,[0,0,0])
  assert.deepEqual(await download(),apartFile)
})

test('read-only Boolean refuses a sheared cutter without replacing the live scene',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-boolean-sheared-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-shear-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const snapshot=async()=>await (await fetch(app.url+'/api/state?object=Target%20Block')).json()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const first=await snapshot()
  const before=await download()
  const r=await fetch(app.url+'/api/preview-boolean',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':first.token},body:JSON.stringify({revision:0,sequence:1,object:'Target Block',operand:'Notch Cutter',operation:'DIFFERENCE'})})
  const error=await r.json()
  assert.equal(r.status,422,JSON.stringify(error))
  assert.match(error.error,/剪切变换/)
  const after=await snapshot()
  assert.deepEqual(after.objects,first.objects)
  assert.deepEqual(after.objectSelection,first.objectSelection)
  assert.equal(after.revision,0)
  assert.deepEqual(await download(),before)
})

test('save viewport pose changes exactly one native workspace region and can be undone',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-viewport-pose-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/viewport-roundtrip.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await (await fetch(app.url+'/api/state')).json()
  const token=initial.token
  const bytes=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const file=await bytes()
  const source=initial.layout.find(w=>w.name==='Layout')
  const data={workspace:source.name,screen:source.screen,projection:'PERSP',rotation:[.5,.5,-.5,.5],target:[1,2,3],
    distance:7.2,lens:63,clipStart:.06,clipEnd:800}
  async function op(body,code=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},body:JSON.stringify({object:initial.mesh.name,revision:0,op:'viewport_pose',...body})})
    const v=await r.json()
    assert.equal(r.status,code,JSON.stringify(v).slice(0,250))
    return v
  }
  for(const patch of [{screen:'wrong screen'},{projection:'CAMERA'},{rotation:[0,0,0,0]},{clipEnd:.001},{lens:1000}]){
    await op({data:{...data,...patch}},422)
    assert.deepEqual(await bytes(),file)
  }
  await op({revision:1,data},409)
  const state=await op({data})
  assert.equal(state.revision,1)
  const view=state.layout.find(w=>w.name==='Layout').view
  assert.deepEqual(view.rotation,data.rotation)
  assert.deepEqual(view.target,data.target)
  assert.equal(view.projection,'PERSP')
  assert.equal(view.lens,63)
  assert.ok(Math.abs(view.distance-data.distance)<1e-5)
  assert.deepEqual(state.layout.filter(w=>w.name!=='Layout'),initial.layout.filter(w=>w.name!=='Layout'))
  assert.deepEqual(state.objectSelection,initial.objectSelection)
  assert.deepEqual(state.sceneCamera,initial.sceneCamera)
  assert.deepEqual(state.mesh.vertices,initial.mesh.vertices)
  const after=await bytes()
  await op({revision:1,data},422)
  assert.deepEqual(await bytes(),after)
  await op({revision:1,op:'undo',data:{}})
  assert.deepEqual(await bytes(),file)
})

test('vertex slide preview uses the actual adjacent rail, moves only the selected vertex and undoes exactly',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-vertex-slide-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state')).json()
  const [id,tip]=s.mesh.edges[0]
  const invalid=s.mesh.vertices.findIndex((_,j)=>j!==id&&!s.mesh.edges.some(edge=>edge.includes(id)&&edge.includes(j)))
  assert.ok(invalid>=0)
  const data={mode:'v',ids:[id],tip,factor:.5}
  const target=s.mesh.vertices[id].map((v,i)=>(v+s.mesh.vertices[tip][i])/2)
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const post=async(route,job,code=200)=>{
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({revision:0,object:s.mesh.name,sequence:1,...job})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,250))
    return out
  }
  for(const patch of [{tip:invalid},{tip:id},{factor:1},{factor:-.5},{factor:true},{ids:[id,tip]},{mode:'e'}]){
    await post('/api/preview-vertex-slide',{slide:{...data,...patch}},422)
    await post('/api/edit',{op:'vertex_slide',data:{...data,...patch}},422)
  }
  await post('/api/preview-vertex-slide',{revision:1,slide:data},409)
  const v=await post('/api/preview-vertex-slide',{slide:data})
  assert.deepEqual(v.to,target)
  assert.deepEqual(v.count,s.mesh.count)
  assert.deepEqual(await download(),before)
  const committed=await post('/api/edit',{op:'vertex_slide',data})
  assert.equal(committed.revision,1)
  assert.deepEqual(committed.selected,[id])
  assert.deepEqual(committed.mesh.vertices[id],target)
  assert.deepEqual(committed.mesh.count,s.mesh.count)
  assert.deepEqual(committed.mesh.vertices.filter((_,j)=>j!==id),s.mesh.vertices.filter((_,j)=>j!==id))
  assert.deepEqual(committed.mesh.faces,s.mesh.faces)
  assert.deepEqual(committed.mesh.edges,s.mesh.edges)
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),before)
})

test('center and world-cursor merges preserve unselected coincident geometry and are atomic',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-merge-target-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/merge-targets-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async()=>await (await fetch(app.url+'/api/state?object=Merge%20Net')).json()
  const s=await read()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const file=await download()
  async function post(route,body,code=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({revision:0,object:'Merge Net',sequence:1,...body})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,260))
    return out
  }
  const base={mode:'v',ids:[1,4]}
  for(const wrong of [{kind:'OTHER',distance:1},{kind:'CENTER',ids:[1,1]},{kind:'CENTER',mode:'e'}]){
    await post('/api/preview-weld',{weld:{...base,...wrong}},422)
    await post('/api/edit',{op:'merge_target',data:{...base,...wrong}},422)
  }
  for(const [kind,target] of [['CENTER',[0,-.75,0]],['CURSOR',[.125,.25,.375]]]){
    const revision=(await read()).revision
    const data={...base,kind}
    const pv=await post('/api/preview-weld',{revision,weld:data})
    assert.deepEqual([pv.before,pv.after],[[9,8,2],[8,8,2]])
    assert.ok(pv.moves.every(pair=>pair[1].every((v,i)=>Math.abs(v-target[i])<1e-5)))
    assert.deepEqual(await download(),file)
    const state=await post('/api/edit',{revision,op:'merge_target',data})
    assert.deepEqual(state.mesh.count,[8,8,2])
    assert.equal(state.selected.length,1)
    const merged=state.mesh.vertices[state.selected[0]]
    assert.ok(merged.every((x,i)=>Math.abs(x-target[i])<1e-5))
    const attached=new Set(state.mesh.edges.flat())
    const loose=state.mesh.vertices.filter((_,i)=>!attached.has(i))
    assert.deepEqual(loose,[[0,-.75,0]])
    assert.equal(state.revision,revision+1)
    await post('/api/edit',{revision:state.revision,op:'undo',data:{}})
    assert.deepEqual(await download(),file)
  }
})

test('mesh hide/isolate/reveal use native per-mode topology masks and undo byte-exact',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh-mask-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async()=>await (await fetch(app.url+'/api/state')).json()
  const s=await read()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  async function post(body,code=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({revision:0,object:s.mesh.name,op:'mesh_visibility',...body})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,250))
    return out
  }
  const counts=m=>['v','e','f'].map(k=>m.hidden[k].length)
  for(const [mode,hidden,isolated] of [['v',[1,3,3],[7,12,6]],['e',[0,1,2],[6,11,6]],['f',[0,0,1],[4,8,5]]]){
    const revision=(await read()).revision
    const a=await post({revision,data:{mode,ids:[0],action:'HIDE'}})
    assert.deepEqual(counts(a.mesh),hidden)
    assert.deepEqual(a.selected,[])
    assert.deepEqual(a.mesh.vertices,s.mesh.vertices)
    assert.deepEqual(a.mesh.edges,s.mesh.edges)
    assert.deepEqual(a.mesh.faces,s.mesh.faces)
    assert.equal(a.mesh.objectHidden,false)
    const b=await post({revision:a.revision,data:{mode,ids:[],action:'REVEAL'}})
    assert.deepEqual(counts(b.mesh),[0,0,0])
    assert.deepEqual(b.selected,[0])
    const f=await post({revision:b.revision,data:{mode,ids:b.selected,action:'ISOLATE'}})
    assert.deepEqual(counts(f.mesh),isolated)
    assert.deepEqual(f.selected,[0])
    const d=await post({revision:f.revision,data:{mode,ids:[],action:'REVEAL'}})
    assert.deepEqual(counts(d.mesh),[0,0,0])
    for(let revision=d.revision,n=0;n<4;n++){
      const u=await post({revision,op:'undo',data:{}})
      revision=u.revision
    }
    assert.deepEqual(await download(),before)
  }
  await post({revision:(await read()).revision,data:{mode:'v',ids:[],action:'REVEAL'}},422)
  assert.deepEqual(await download(),before)
})

test('separate selected complete island preserves transforms, refuses partial selection and undoes exactly',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-separate-island-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/separate-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=await (await fetch(app.url+'/api/state')).json()
  const object='Linked parts'
  const data={mode:'v',ids:[7,8,9,10],name:'Separate panel'}
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  async function post(route,body,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},
      body:JSON.stringify({object,revision:0,sequence:1,...body})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,300))
    return out
  }
  for(const patch of [{ids:[7]},{ids:state.mesh.vertices.map((_,i)=>i)},{name:object},{mode:'f'}]){
    await post('/api/preview-separate',{separate:{...data,...patch}},422)
    await post('/api/edit',{op:'separate_islands',data:{...data,...patch}},422)
  }
  await post('/api/preview-separate',{revision:1,separate:data},409)
  const p=await post('/api/preview-separate',{separate:data})
  assert.deepEqual(p.separated,[4,4,1]); assert.deepEqual(p.remaining,[9,10,2])
  assert.deepEqual(await download(),initial)
  const complete=await post('/api/edit',{op:'separate_islands',data})
  assert.equal(complete.revision,1)
  assert.equal(complete.separatedObject,'Separate panel')
  assert.deepEqual(complete.mesh.count,p.remaining)
  assert.deepEqual(complete.objectSelection,state.objectSelection)
  const other=await (await fetch(app.url+'/api/state?object=Separate%20panel')).json()
  assert.deepEqual(other.mesh.count,p.separated)
  assert.deepEqual(other.mesh.matrix,state.mesh.matrix)
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),initial)
})

test('object join preview does not remove source; commit preserves active transform and undo bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-join-objects-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const target='Linked parts',source='Offset amber panel'
  const initial=await (await fetch(app.url+'/api/state?object=Linked%20parts')).json()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  async function post(route,data,code=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object:target,revision:0,sequence:1,...data})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,300))
    return out
  }
  await post('/api/preview-join',{join:{source:target}},422)
  await post('/api/preview-join',{revision:1,join:{source}},409)
  const plan=await post('/api/preview-join',{join:{source}})
  assert.deepEqual([plan.targetCount,plan.sourceCount,plan.total],[[9,10,2],[4,4,1],[13,14,3]])
  assert.deepEqual(await download(),before)
  const committed=await post('/api/edit',{op:'join_meshes',data:{source}})
  assert.equal(committed.revision,1)
  assert.deepEqual(committed.mesh.matrix,initial.mesh.matrix)
  assert.deepEqual(committed.mesh.count,plan.total)
  assert.equal(committed.objects.length,1)
  assert.equal(committed.objects[0].name,target)
  await post('/api/edit',{revision:1,op:'undo',data:{}})
  assert.deepEqual(await download(),before)
})

test('object join refuses a referenced source without deleting it or mutating bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-join-dependency-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-dependent-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await (await fetch(app.url+'/api/state?object=Linked%20parts')).json()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token}
  for(const [path,body] of [['/api/preview-join',{sequence:1,join:{source:'Offset amber panel'}}],
                            ['/api/edit',{op:'join_meshes',data:{source:'Offset amber panel'}}]]){
     const r=await fetch(app.url+path,{method:'POST',headers,body:JSON.stringify({object:'Linked parts',revision:0,...body})})
     assert.equal(r.status,422)
     assert.match((await r.json()).error,/引用/)
     assert.deepEqual(await download(),initial)
  }
})

test('Shift+D implementation previews world offset read-only and persists an independent mesh',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-duplicate-object-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const object='Linked parts', clone='Panel copy'
  const state=async object=>(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const initial=await state(object)
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  async function post(route,data,code=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision:0,sequence:1,...data})})
    const out=await r.json()
    assert.equal(r.status,code,JSON.stringify(out).slice(0,300))
    return out
  }
  const duplicate={name:clone,offset:[0.75,-0.5,1]}
  const d=await post('/api/preview-duplicate',{duplicate})
  assert.equal(d.name,clone)
  assert.deepEqual(d.count,initial.mesh.count)
  assert.equal(d.segments.length,d.count[1])
  assert.ok(d.segments.every(e=>e.length===6&&e.every(Number.isFinite)))
  const auto=await post('/api/preview-duplicate',{duplicate:{...duplicate,name:'',offset:[0,0,0]}})
  assert.equal(auto.name,'Linked parts.001')
  for(let i=0;i<3;i++){
    assert.ok(Math.abs(d.origin[i]-auto.origin[i]-duplicate.offset[i])<1e-5)
    for(let k=0;k<2;k++)assert.ok(Math.abs(d.segments[0][i+k*3]-auto.segments[0][i+k*3]-duplicate.offset[i])<1e-5)
  }
  await post('/api/preview-duplicate',{duplicate:{...duplicate,name:object}},422)
  await post('/api/preview-duplicate',{duplicate:{...duplicate,offset:[null,0,0]}},422)
  await post('/api/preview-duplicate',{revision:1,duplicate},409)
  assert.deepEqual(await download(),before)
  const out=await post('/api/edit',{op:'duplicate_mesh',data:duplicate})
  assert.equal(out.revision,1)
  assert.equal(out.mesh.name,clone)
  assert.deepEqual(out.objectSelection,{active:clone,selected:[clone]})
  assert.deepEqual(out.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(out.mesh.count,initial.mesh.count)
  assert.equal(out.objects.length,initial.objects.length+1)
  assert.deepEqual((await state(object)).mesh.matrix,initial.mesh.matrix)
  await post('/api/edit',{revision:1,op:'move',object:clone,data:{ids:[0],mode:'v',delta:[.25,0,0]}})
  assert.deepEqual((await state(object)).mesh.vertices,initial.mesh.vertices)
  assert.notDeepEqual((await state(clone)).mesh.vertices,initial.mesh.vertices)
  await post('/api/edit',{revision:2,op:'undo',data:{}})
  await post('/api/edit',{revision:3,op:'undo',data:{}})
  assert.deepEqual(await download(),before)
})

test('native object rename updates direct Blender references without changing the mesh and is byte reversible',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-rename-object-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/rename-dependent-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const target='Linked parts', object='Offset amber panel', replacement='布尔切割件'
  const state=async n=>(await fetch(app.url+'/api/state?object='+encodeURIComponent(n))).json()
  const initial=await state(object)
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  async function post(revision,op,name,code=200,selected=object) {
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object:selected,revision,op,data:{name}})})
    const out=await res.json()
    assert.equal(res.status,code,JSON.stringify(out).slice(0,300))
    return out
  }
  await post(0,'rename_mesh',target,422)
  await post(0,'rename_mesh',object,422)
  await post(0,'rename_mesh','   ',422)
  await post(0,'rename_mesh','形'.repeat(22),422)
  await post(1,'rename_mesh',replacement,409)
  assert.deepEqual(await download(),before)
  const out=await post(0,'rename_mesh',replacement)
  assert.equal(out.mesh.name,replacement)
  assert.deepEqual(out.selectionRename,{from:object,to:replacement})
  assert.deepEqual(out.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(out.mesh.matrix,initial.mesh.matrix)
  assert.equal(out.objects.length,initial.objects.length)
  assert.ok(!out.objects.some(x=>x.name===object))
  const fromOther=await state(target)
  assert.equal(fromOther.mesh.modifierInfo.find(m=>m.name==='Rename dependency').operand,replacement)
  const after=await download()
  const undo=await post(1,'undo',null,200,replacement)
  assert.equal(undo.mesh.name,object)
  assert.deepEqual(undo.selectionRename,{from:replacement,to:object})
  assert.deepEqual(await download(),before)
  const redo=await post(2,'redo',null)
  assert.equal(redo.mesh.name,replacement)
  assert.deepEqual(redo.selectionRename,{from:object,to:replacement})
  assert.deepEqual(await download(),after)
  const unrelated=await post(3,'undo',null,200,target)
  assert.equal(unrelated.mesh.name,target)
  assert.deepEqual(await download(),before)
  const branch=await post(4,'rename_mesh','Branch name')
  assert.equal(branch.redo,false)
  assert.deepEqual(branch.selectionRename,{from:object,to:'Branch name'})
  assert.deepEqual((await post(5,'undo',null,200,'Branch name')).selectionRename,{from:'Branch name',to:object})
  assert.deepEqual(await download(),before)
})

test('native face extrusion previews without writing and commits matching cap topology',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-extrude-preview-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bevel-edge-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state')).json()
  const object=initial.mesh.name
  const id=initial.mesh.faces.findIndex(face=>face.every(i=>initial.mesh.vertices[i][2]===1))
  assert.ok(id>=0)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const data={mode:'f',ids:[id],direction:'NORMAL',distance:.75}
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision:0,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,300))
    return result
  }
  await post('/api/preview-extrude',{extrude:{...data,distance:0}},422)
  await post('/api/preview-extrude',{extrude:{...data,direction:'X'}},422)
  const preview=await post('/api/preview-extrude',{extrude:data})
  assert.deepEqual(preview.before,[8,12,6]);assert.deepEqual(preview.count,[12,20,10])
  assert.equal(preview.inner.length,4);assert.equal(preview.spokes.length,4)
  assert.ok(preview.inner.every(e=>e.every(p=>Math.abs(p[2]-1.75)<1e-6)))
  assert.deepEqual(await download(),before)
  const result=await post('/api/edit',{op:'extrude',data})
  assert.equal(result.revision,1)
  assert.deepEqual(result.mesh.count,preview.count)
  assert.equal(result.selected.length,1)
  const cap=result.mesh.faces[result.selected[0]]
  assert.ok(cap.every(i=>Math.abs(result.mesh.vertices[i][2]-1.75)<1e-6))
  await post('/api/edit',{op:'undo',revision:1})
  assert.deepEqual(await download(),before)
})

test('edge extrusion converts a transformed world-axis offset and protects an enabled mirror seam',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-extrude-world-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/mirror-seam-half.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state')).json()
  const object=initial.mesh.name
  async function post(route,revision,params,code=200){
    const res=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...params})})
    const out=await res.json();assert.equal(res.status,code,JSON.stringify(out).slice(0,300));return out
  }
  await post('/api/edit',0,{op:'object_transform',data:{position:[4,2,0],rotation:[0,0,90],scale:[2,3,1]}})
  await post('/api/edit',1,{op:'mirror',data:{enabled:true}})
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const idx=initial.mesh.edges.findIndex(e=>e.every(i=>initial.mesh.vertices[i][2]===-1))
  assert.ok(idx>=0)
  const data={mode:'e',ids:[idx],direction:'X',distance:.75}
  await post('/api/preview-extrude',2,{extrude:{...data,direction:'Y'}},422)
  assert.deepEqual(await download(),before)
  const preview=await post('/api/preview-extrude',2,{extrude:data})
  assert.equal(preview.modifiersOmitted,true)
  assert.deepEqual(preview.count,[6,7,2])
  assert.equal(preview.inner.length,1)
  assert.ok(preview.inner[0].every(v=>Math.abs(v[1]+.25)<1e-6))
  assert.ok(preview.inner[0].some(v=>Math.abs(v[0])<1e-7))
  const result=await post('/api/edit',2,{op:'extrude',data})
  assert.deepEqual(result.mesh.count,preview.count)
  const pointIds=result.mesh.edges[result.selected[0]]
  assert.deepEqual(pointIds.map(i=>result.mesh.vertices[i]).map(v=>v.map(x=>Math.round(x*1e6)/1e6)).sort(),
    preview.inner[0].map(v=>v.map(x=>Math.round(x*1e6)/1e6)).sort())
  await post('/api/edit',3,{op:'undo',data:{}})
  assert.deepEqual(await download(),before)
})

test('Blender workspace metadata reads native wireframe without changing geometry or the project',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-workspace-shading-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/layout-wireframe.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const initial=await(await fetch(app.url+'/api/state')).json()
  const native=name=>initial.layout.find(x=>x.name===name)?.view?.shading
  assert.equal(native('Layout'),'WIREFRAME')
  assert.equal(native('Modeling'),'SOLID')
  assert.deepEqual(initial.mesh.count,[8,12,6])
  assert.equal(initial.revision,0)
  assert.deepEqual(await download(),before)
})

test('native wireframe fixture separates coplanar shared and loose edges from triangulation',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-wire-topology-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/wireframe-topology.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state')).json()
  const key=e=>[...e].sort((a,b)=>a-b).join(':')
  const expected=['0:1','1:2','0:3','1:4','2:5','3:4','4:5','6:7'].sort()
  const assertPanel=m=>{
    assert.deepEqual(m.edges.map(key).sort(),expected)
    assert.equal(m.tri.length,4)
    const renderedTriangles=new Set(m.tri.flatMap(([a,b,c])=>[[a,b],[b,c],[c,a]]).map(key))
    assert.equal(renderedTriangles.has('1:4'),true)
    assert.equal(renderedTriangles.has('6:7'),false)
    assert.equal([...renderedTriangles].filter(i=>!expected.includes(i)).length,2)
  }
  assertPanel(initial.mesh)
  const secondary=await(await fetch(app.url+'/api/state?object=Context%20Cube')).json()
  assertPanel(secondary.context.find(x=>x.name==='Split Panel'))
  assert.equal(initial.revision,0)
  assert.equal(secondary.revision,0)
})

test('apply object rotation/scale preserves world vertices and active selection; preview and undo are exact',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-apply-transform-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const object='Linked parts'
  const state=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const before=await download()
  const world=m=>m.vertices.map(([x,y,z])=>[0,4,8].map(i=>m.matrix[i]*x+m.matrix[i+1]*y+m.matrix[i+2]*z+m.matrix[i+3]))
  const initialWorld=world(state.mesh)
  async function post(route,revision,data,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},
      body:JSON.stringify({object,revision,sequence:1,...data})})
    const out=await r.json();assert.equal(r.status,status,JSON.stringify(out).slice(0,300));return out
  }
  await post('/api/preview-apply-transform',0,{transform:{kind:'LOCATION'}},422)
  await post('/api/preview-apply-transform',1,{transform:{kind:'SCALE'}},409)
  for(const [i,kind] of ['ROTATION','SCALE','ROTATION_SCALE'].entries()){
    const revision=2*i
    const p=await post('/api/preview-apply-transform',revision,{transform:{kind}})
    assert.deepEqual(p.count,state.mesh.count)
    assert.deepEqual(await download(),before)
    const actual=await post('/api/edit',revision,{op:'apply_mesh_transform',data:{kind}})
    assert.deepEqual(actual.mesh.position,state.mesh.position)
    assert.deepEqual(actual.mesh.count,state.mesh.count)
    assert.deepEqual(actual.mesh.faces,state.mesh.faces)
    assert.deepEqual(actual.objectSelection,state.objectSelection)
    assert.deepEqual(actual.mesh.scale,p.scale)
    assert.ok(p.rotation.every((x,i)=>Math.abs(x-actual.mesh.rotation[i])<1e-3))
    assert.ok(world(actual.mesh).every((v,i)=>v.every((x,j)=>Math.abs(x-initialWorld[i][j])<1e-5)))
    await post('/api/edit',revision+1,{op:'undo',data:{}})
    assert.deepEqual(await download(),before)
  }
})

test('origin to cursor moves origin, preserves world mesh and cursor, and undoes byte-for-byte',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-origin-cursor-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const object='Linked parts'
  const s=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const world=m=>m.vertices.map(([x,y,z])=>[0,4,8].map(i=>m.matrix[i]*x+m.matrix[i+1]*y+m.matrix[i+2]*z+m.matrix[i+3]))
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const cursor=[.25,-2.75,1.5]
  const beforeOrigin=await post('/api/edit',0,{op:'cursor_place',data:{position:cursor}})
  const baseline=await download()
  await post('/api/preview-origin-to-cursor',0,{},409)
  const preview=await post('/api/preview-origin-to-cursor',1,{})
  assert.deepEqual(preview.origin,cursor)
  assert.deepEqual(preview.oldOrigin,beforeOrigin.mesh.position)
  assert.deepEqual(await download(),baseline)
  const actual=await post('/api/edit',1,{op:'origin_to_cursor',data:{}})
  assert.ok(actual.mesh.position.every((v,i)=>Math.abs(v-cursor[i])<1e-6))
  assert.deepEqual(actual.transformPivot.cursorWorld,cursor)
  assert.deepEqual(actual.mesh.rotation,beforeOrigin.mesh.rotation)
  assert.deepEqual(actual.mesh.scale,beforeOrigin.mesh.scale)
  assert.deepEqual(actual.objectSelection,beforeOrigin.objectSelection)
  assert.deepEqual(actual.mesh.faces,beforeOrigin.mesh.faces)
  const old=world(beforeOrigin.mesh)
  assert.ok(world(actual.mesh).every((v,i)=>v.every((x,j)=>Math.abs(x-old[i][j])<1e-5)))
  await post('/api/preview-origin-to-cursor',2,{},422)
  await post('/api/edit',2,{op:'undo',data:{}})
  assert.deepEqual(await download(),baseline)
})

test('merge first/last uses explicit click order, not numeric index; preview and undo leave bytes intact',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-click-merge-'))
  const object='Merge Net'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/merge-targets-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const ids=[1,4], mode='v'
  await post('/api/preview-weld',0,{weld:{ids,mode,kind:'FIRST'}},422)
  await post('/api/preview-weld',0,{weld:{ids,mode,kind:'LAST',order:[1,2]}},422)
  await post('/api/preview-weld',0,{weld:{ids,mode,kind:'FIRST',order:[1,1]}},422)
  for(const [i,order] of [ids,[4,1]].entries()){
    const rev=2*i
    for(const [k,kind] of ['FIRST','LAST'].entries()){
      const p=await post('/api/preview-weld',rev,{weld:{ids,mode,kind,order}})
      assert.deepEqual(p.after,[8,8,2])
      assert.ok(p.moves.every(move=>move[1].every((x,j)=>x===s.mesh.vertices[order[k]][j])))
      assert.deepEqual(await download(),original)
    }
    const result=await post('/api/edit',rev,{op:'merge_target',data:{ids,mode,kind:'LAST',order}})
    assert.deepEqual(result.mesh.count,[8,8,2])
    assert.deepEqual(result.mesh.vertices[result.selected[0]],s.mesh.vertices[order[1]])
    await post('/api/edit',rev+1,{op:'undo'})
    assert.deepEqual(await download(),original)
  }
})

test('Alt+D keeps one shared Blender mesh and separate transforms, and protects edits until made unique',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-linked-dupe-'))
  const object='Linked parts', linkedName='Linked parts web instance'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const stateFor=async key=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(key))).json()
  const initial=await stateFor(object)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download(), offset=[2,0,0]
  const plan={linked:true,name:linkedName,offset}
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  await post('/api/preview-duplicate',0,{duplicate:{...plan,linked:'true'}},422)
  const p=await post('/api/preview-duplicate',0,{duplicate:plan})
  assert.equal(p.linked,true)
  assert.deepEqual(await download(),base)
  const r=await post('/api/edit',0,{op:'duplicate_linked_mesh',data:plan})
  assert.equal(r.mesh.name,linkedName)
  assert.deepEqual(r.objectSelection,{selected:[linkedName],active:linkedName})
  assert.equal(r.mesh.editable,false)
  assert.equal(r.mesh.meshUsers,2)
  assert.equal(r.mesh.sharedObjectTransform,true)
  assert.equal((await stateFor(object)).mesh.editable,false)
  assert.deepEqual(r.mesh.position,[6,-2,.5])
  const linked=await download()
  await post('/api/edit',1,{op:'move',object:linkedName,data:{mode:'v',ids:[0],delta:[.3,0,0]}},422)
  await post('/api/edit',1,{op:'apply_mesh_transform',data:{kind:'SCALE'}},422)
  assert.deepEqual(await download(),linked)
  const moved=await post('/api/edit',1,{op:'object_transform',object:linkedName,data:{position:[7,-2,.5],scale:r.mesh.scale,rotation:null}})
  assert.deepEqual(moved.mesh.position,[7,-2,.5])
  assert.deepEqual((await stateFor(object)).mesh.position,initial.mesh.position)
  assert.deepEqual((await stateFor(object)).mesh.vertices,initial.mesh.vertices)
  const saved=path.join(dir,'linked.blend')
  await fs.writeFile(saved,await download())
  const out=run([saved,'--python-exit-code','13','--python-expr',
    "import bpy; a=bpy.data.objects['Linked parts']; b=bpy.data.objects['Linked parts web instance']; assert a.data==b.data and a.data.users==2; assert a.location.x==4 and b.location.x==7; assert a.users_collection==b.users_collection; print('LINKED_READBACK_OK')"])
  assert.match(out,/LINKED_READBACK_OK/)
  await post('/api/edit',2,{op:'undo'}); assert.deepEqual(await download(),linked)
  await post('/api/edit',3,{op:'undo'}); assert.deepEqual(await download(),base)
})

test('making only the selected mesh single-user preserves others, then enables independent edits',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-single-user-'))
  const object='Linked parts.001', source='Linked parts'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/shared-mesh-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const stateFor=async key=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(key))).json()
  const initial=await stateFor(object), sourceBefore=await stateFor(source)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download()
  assert.equal(initial.mesh.meshUsers,2)
  assert.equal(initial.mesh.editable,false)
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const preview=await post('/api/preview-single-user-mesh',0,{})
  assert.equal(preview.users,2)
  assert.deepEqual(preview.count,initial.mesh.count)
  assert.deepEqual(await download(),base)
  const split=await post('/api/edit',0,{op:'make_single_user_mesh'})
  assert.equal(split.mesh.editable,true)
  assert.equal(split.mesh.meshUsers,1)
  assert.deepEqual(split.objectSelection,initial.objectSelection)
  assert.deepEqual(split.mesh.matrix,initial.mesh.matrix)
  assert.deepEqual(split.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(split.mesh.faces,initial.mesh.faces)
  await post('/api/preview-single-user-mesh',1,{},422)
  const moved=await post('/api/edit',1,{op:'move',data:{mode:'v',ids:[0],delta:[.3,0,0]}})
  assert.notDeepEqual(moved.mesh.vertices[0],initial.mesh.vertices[0])
  const unchanged=await stateFor(source)
  assert.deepEqual(unchanged.mesh.vertices,sourceBefore.mesh.vertices)
  const final=path.join(dir,'separate.blend')
  await fs.writeFile(final,await download())
  const out=run([final,'--python-exit-code','13','--python-expr',
    "import bpy; a=bpy.data.objects['Linked parts']; b=bpy.data.objects['Linked parts.001']; assert a.data!=b.data and a.data.users==b.data.users==1; assert a.data.vertices[0].co!=b.data.vertices[0].co; assert a.location.x==4 and b.location.x==6; print('SINGLE_USER_READBACK_OK')"])
  assert.match(out,/SINGLE_USER_READBACK_OK/)
  await post('/api/edit',2,{op:'undo'})
  await post('/api/edit',3,{op:'undo'})
  assert.deepEqual(await download(),base)
})

test('recalculate outside only changes the selected closed shell and preserves UV corners and other winding',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-scope-normals-'))
  const object='Normals pair'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/scoped-normals-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download(), mesh=initial.mesh
  const ids=mesh.faces.map((f,i)=>f.every(v=>mesh.vertices[v][0]<0)?i:-1).filter(i=>i>=0)
  assert.equal(ids.length,6)
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  await post('/api/preview-normals',0,{normals:{mode:'f',ids:ids.slice(0,4)}},422)
  await post('/api/edit',0,{op:'normals',data:{mode:'f',ids:[]}},422)
  const pre=await post('/api/preview-normals',0,{normals:{mode:'f',ids}})
  assert.deepEqual([pre.selected,pre.shells,pre.changed.length],[6,1,6])
  assert.deepEqual(await download(),base)
  const result=await post('/api/edit',0,{op:'normals',data:{mode:'f',ids}})
  assert.deepEqual(result.mesh.count,mesh.count)
  assert.deepEqual(result.mesh.vertices,mesh.vertices)
  for(let i=0;i<mesh.faces.length;i++)if(!ids.includes(i))assert.deepEqual(result.mesh.faces[i],mesh.faces[i])
  await post('/api/preview-normals',1,{normals:{mode:'f',ids}},422)
  const final=path.join(dir,'normals.blend'), first=path.join(dir,'initial.blend')
  await fs.writeFile(final,await download())
  await fs.writeFile(first,base)
  const verified=run(['--python-exit-code','13','--python',path.join(root,'qa/verify-scoped-normals.py'),'--',first,final])
  assert.match(verified,/SCOPED_NORMALS_OK/)
  await post('/api/edit',1,{op:'undo'})
  assert.deepEqual(await download(),base)
})

test('two-object quick Difference keeps the target mesh and cutter, installs one native modifier and undoes exact bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-pair-diff-'))
  const object='Target Block', operand='Notch Cutter', selected=[object,operand]
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-readonly-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async object=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const initial=await read(object), cutterInitial=(await read(operand)).mesh
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download()
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const req={operation:'DIFFERENCE',operand,selected}
  await post('/api/preview-boolean',1,req,409)
  await post('/api/preview-boolean',0,{...req,selected:[object,object]},422)
  await post('/api/preview-boolean',0,{...req,operation:'INVALID'},400)
  const plan=await post('/api/preview-boolean',0,req)
  assert.deepEqual(plan.count,[16,24,10])
  assert.ok(plan.removedFraction>0&&plan.removedFraction<.2)
  assert.deepEqual(await download(),base)
  const result=await post('/api/edit',0,{op:'boolean_pair_difference',data:{operand,selected}})
  assert.deepEqual(result.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(result.mesh.faces,initial.mesh.faces)
  assert.deepEqual(result.mesh.modifierInfo.map(m=>[m.name,m.kind,m.operation,m.operand,m.solver]),[['Web Boolean','BOOLEAN','DIFFERENCE',operand,'EXACT']])
  assert.deepEqual(result.objectSelection,initial.objectSelection)
  assert.equal(cutterInitial.dimensionsEditBlock,null)
  assert.deepEqual((await read(operand)).mesh,{...cutterInitial,dimensionsEditBlock:'另有对象引用该网格对象，未应用变换'})
  const final=path.join(dir,'retained.blend')
  await fs.writeFile(final,await download())
  const out=run([final,'--python-exit-code','13','--python-expr',
    "import bpy; a=bpy.data.objects['Target Block']; b=bpy.data.objects['Notch Cutter']; m=a.modifiers[0]; assert m.object==b and m.solver=='EXACT' and m.operation=='DIFFERENCE'; assert len(a.data.polygons)==6 and len(b.data.polygons)==6 and b.visible_get(); assert len(a.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)==10; print('PAIR_DIFFERENCE_OK')"])
  assert.match(out,/PAIR_DIFFERENCE_OK/)
  await post('/api/preview-boolean',1,req,422)
  await post('/api/edit',1,{op:'undo'}); assert.deepEqual(await download(),base)
  await post('/api/edit',2,{op:'object_transform',object:operand,data:{position:[50,0,0],rotation:null,scale:[1,1,1]}})
  const disjoint=await download()
  await post('/api/preview-boolean',3,req,422)
  await post('/api/edit',3,{op:'boolean_pair_difference',data:{operand,selected}},422)
  assert.deepEqual(await download(),disjoint)
})

test('quick Boolean union and intersection preview analytic volumes and retain only selected EXACT operation on save',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-pair-modes-'))
  const object='Target Block', operand='Notch Cutter', selected=[object,operand]
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-readonly-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(object))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download()
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const overlap=.73*.9*.85
  const expected={UNION:(.9**3-overlap)/8,INTERSECT:overlap/8-1}
  for(const [i,operation] of ['UNION','INTERSECT'].entries()){
    const rev=i*2
    const mode={operation,operand,selected}
    const p=await post('/api/preview-boolean',rev,mode)
    assert.equal(p.operation,operation)
    assert.ok(Math.abs(p.volumeDeltaFraction-expected[operation])<1e-6,JSON.stringify(p).slice(0,200))
    assert.deepEqual(await download(),base)
    const final=await post('/api/edit',rev,{op:'boolean_pair_operation',data:mode})
    assert.deepEqual(final.mesh.modifierInfo.map(m=>[m.operation,m.solver,m.operand]),[[operation,'EXACT',operand]])
    assert.deepEqual(final.mesh.faces,initial.mesh.faces)
    await post('/api/edit',rev+1,{op:'undo'})
    assert.deepEqual(await download(),base)
  }
  await post('/api/edit',4,{op:'object_transform',object:operand,data:{position:[50,0,0],scale:[1,1,1],rotation:null}})
  const disjoint=await download()
  for(const operation of ['UNION','INTERSECT']){
    await post('/api/preview-boolean',5,{operation,operand,selected},422)
    await post('/api/edit',5,{op:'boolean_pair_operation',data:{operation,operand,selected}},422)
  }
  assert.deepEqual(await download(),disjoint)
})

test('swapping target and cutter is read-only and confirms only the new Difference recipient',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-pair-swap-'))
  const large='Target Block', small='Notch Cutter', selected=[large,small]
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-readonly-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const stateFor=async name=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(name))).json()
  const initial=await stateFor(large), smallBase=await stateFor(small)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download(), operation='DIFFERENCE'
  async function post(route,revision,object,other={}){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...other})})
    const out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out).slice(0,350))
    return out
  }
  const first=await post('/api/preview-boolean',0,large,{operand:small,operation,selected})
  const swapped=await post('/api/preview-boolean',0,small,{operand:large,operation,selected})
  assert.equal(swapped.object,small)
  assert.equal(swapped.operand,large)
  assert.ok(Math.abs(first.volumeDeltaFraction-(-.73*.9*.85/8))<1e-6)
  assert.ok(Math.abs(swapped.volumeDeltaFraction-(-.73*.9*.85/.9**3))<1e-6)
  assert.deepEqual(await download(),base)
  const result=await post('/api/edit',0,small,{op:'boolean_pair_operation',data:{operand:large,operation,selected}})
  assert.deepEqual(result.mesh.faces,smallBase.mesh.faces)
  assert.deepEqual(result.mesh.modifierInfo.map(m=>[m.operation,m.operand]),[['DIFFERENCE',large]])
  assert.equal(initial.mesh.dimensionsEditBlock,null)
  assert.deepEqual((await stateFor(large)).mesh,{...initial.mesh,dimensionsEditBlock:'另有对象引用该网格对象，未应用变换'})
  await post('/api/edit',1,small,{op:'undo'})
  assert.deepEqual(await download(),base)
})

test('baking an existing EXACT Boolean requires a matching read-only preview and preserves cutter and two-level undo',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bake-bool-'))
  const object='Target Block',operand='Notch Cutter',operation='DIFFERENCE',modifier='Web Boolean'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/boolean-readonly-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const stateFor=async key=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(key))).json()
  const initial=await stateFor(object), cutter=await stateFor(operand)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download(), bake={operand,operation,modifier}
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json();assert.equal(r.status,status,JSON.stringify(out).slice(0,350));return out
  }
  await post('/api/preview-bake-boolean',0,{bake},422)
  await post('/api/edit',0,{op:'boolean_pair_operation',data:{operand,operation,selected:[object,operand]}})
  const retained=await download()
  await post('/api/preview-bake-boolean',0,{bake},409)
  await post('/api/preview-bake-boolean',1,{bake:{...bake,operation:'UNION'}},422)
  const preview=await post('/api/preview-bake-boolean',1,{bake})
  assert.deepEqual(preview.before,[8,12,6])
  assert.deepEqual(preview.after,[16,24,10])
  assert.deepEqual(await download(),retained)
  const applied=await post('/api/edit',1,{op:'boolean_bake',data:bake})
  assert.deepEqual(applied.mesh.modifiers,[])
  assert.deepEqual(applied.mesh.matrix,initial.mesh.matrix)
  assert.deepEqual(applied.mesh.count,preview.after)
  assert.deepEqual(applied.objectSelection,initial.objectSelection)
  assert.deepEqual((await stateFor(operand)).mesh,cutter.mesh)
  const roundtrip=path.join(dir,'baked.blend')
  await fs.writeFile(roundtrip,await download())
  const out=run([roundtrip,'--python-exit-code','13','--python-expr',
    "import bpy; a=bpy.data.objects['Target Block']; b=bpy.data.objects['Notch Cutter']; assert not a.modifiers and len(a.data.polygons)==10; assert len(b.data.polygons)==6 and b.visible_get(); print('BOOLEAN_BAKE_OK')"])
  assert.match(out,/BOOLEAN_BAKE_OK/)
  await post('/api/edit',2,{op:'undo'}); assert.deepEqual(await download(),retained)
  await post('/api/edit',3,{op:'undo'}); assert.deepEqual(await download(),base)
})

test('unique Mirror bake previews seam plane and preserves exact evaluated topology on native save',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-guarded-mirror-bake-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/mirror-bake-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state')).json()
  const object=initial.mesh.name,bake={modifier:initial.mesh.modifierInfo[0].name}
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download()
  async function post(route,revision,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:1,...req})})
    const out=await r.json();assert.equal(r.status,status,JSON.stringify(out).slice(0,350));return out
  }
  await post('/api/preview-bake-mirror',1,{bake},409)
  await post('/api/preview-bake-mirror',0,{bake:{modifier:'Another modifier'}},422)
  const p=await post('/api/preview-bake-mirror',0,{bake})
  assert.deepEqual(p.before,[4,4,1])
  assert.deepEqual(p.after,[6,7,2])
  assert.deepEqual(p.onPlane,[2,null,null])
  assert.deepEqual(await download(),base)
  const applied=await post('/api/edit',0,{op:'mirror_bake',data:bake})
  assert.deepEqual(applied.mesh.count,p.after)
  assert.deepEqual(applied.mesh.vertices,p.mesh.vertices)
  assert.deepEqual(applied.mesh.modifierInfo,[])
  assert.deepEqual(applied.mesh.matrix,initial.mesh.matrix)
  assert.deepEqual(applied.objectSelection,initial.objectSelection)
  await post('/api/preview-bake-mirror',1,{bake},422)
  await post('/api/edit',1,{op:'undo'})
  assert.deepEqual(await download(),base)
})

test('edit duplicate preserves source and duplicates only flushed selected topology, with signed world offset and undo',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-duplicate-elements-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const initial=await(await fetch(app.url+'/api/state')).json()
  const object='Linked parts'
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const endpoint='/api/preview-duplicate-elements'
  await post(endpoint,{duplicate:{mode:'v',ids:[0,0],offset:[0,0,0]}},422)
  await post(endpoint,{revision:-1,duplicate:{mode:'v',ids:[0],offset:[0,0,0]}},409)
  for(const [mode,added] of [['v',[1,0,0]],['e',[2,1,0]],['f',[4,4,1]]]){
    const data={mode,ids:[0],offset:[2,-0.2,0.5]}
    const preview=await post(endpoint,{duplicate:data})
    assert.deepEqual(preview.before,[9,10,2])
    assert.deepEqual(preview.added,added)
    assert.equal(preview.segments.length,added[1])
    assert.equal(preview.points.length,mode==='v'?1:0)
    assert.deepEqual(await download(),original)
    const result=await post('/api/edit',{op:'duplicate_elements',data})
    rev=result.revision
    assert.deepEqual(result.mesh.count,preview.count)
    assert.equal(result.selected.length,1)
    const domain={v:'vertices',e:'edges',f:'faces'}[mode]
    assert.ok(result.selected[0]>=preview.before['vef'.indexOf(mode)])
    if(mode!=='v')assert.ok(result.mesh[domain][result.selected[0]].every(i=>i>=9))
    const undo=await post('/api/edit',{op:'undo'})
    rev=undo.revision
    assert.deepEqual(await download(),original)
  }
})

test('face split previews the shared seam and saves two disconnected faces in one original mesh',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-split-faces-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/split-faces-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const object='Split Trial'
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const pathSplit='/api/preview-split-faces',split={mode:'f',ids:[0]}
  await post(pathSplit,{split:{...split,mode:'v'}},422)
  await post(pathSplit,{split:{...split,ids:[0,1]}},422)
  await post(pathSplit,{revision:1,split},409)
  const plan=await post(pathSplit,{split})
  assert.deepEqual(plan.before,[6,7,2])
  assert.deepEqual(plan.count,[8,8,2])
  assert.equal(plan.faces,1)
  assert.deepEqual(plan.inner[0].map(v=>v.join(',')).sort(),['1,0,0','1,1,0'])
  assert.equal(plan.inner.length,1)
  assert.deepEqual(await download(),original)
  const out=await post('/api/edit',{op:'split_faces',data:split})
  rev=out.revision
  assert.deepEqual(out.mesh.count,plan.count)
  assert.equal(out.selected.length,1)
  assert.ok(out.mesh.faces[0].every(i=>!out.mesh.faces[1].includes(i)))
  await post(pathSplit,{split},422)
  const u=await post('/api/edit',{op:'undo'})
  rev=u.revision
  assert.deepEqual(await download(),original)
  const hidden=await post('/api/edit',{op:'mesh_visibility',data:{mode:'f',ids:[1],action:'HIDE'}})
  rev=hidden.revision
  const protectedBytes=await download()
  await post(pathSplit,{split},422)
  await post('/api/edit',{op:'split_faces',data:split},422)
  assert.deepEqual(await download(),protectedBytes)
})

test('bridge joins two selected native boundary rims read-only then adds an oriented strip in the original mesh',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bridge-rims-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/bridge-rims-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const object='Twin Open Sleeves'
  const ids=s.mesh.edges.flatMap((e,i)=>{
    const [a,b]=e.map(v=>s.mesh.vertices[v][2])
    return a===b&&[0,2].includes(a)?[i]:[]
  })
  assert.equal(ids.length,8)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const pathBridge='/api/preview-bridge-rims',bridge={mode:'e',ids}
  await post(pathBridge,{bridge:{...bridge,ids:ids.slice(1)}},422)
  await post(pathBridge,{revision:1,bridge},409)
  const plan=await post(pathBridge,{bridge})
  assert.deepEqual(plan.before,[16,24,8]);assert.deepEqual(plan.count,[16,28,12])
  assert.equal(plan.faces,4);assert.equal(plan.inner.length,4)
  assert.ok(plan.inner.every(([a,b])=>a[2]+b[2]===2))
  assert.deepEqual(await download(),original)
  const out=await post('/api/edit',{op:'bridge_rims',data:bridge})
  rev=out.revision
  assert.deepEqual(out.mesh.count,plan.count)
  assert.deepEqual(out.mesh.vertices,s.mesh.vertices)
  assert.equal(out.selected.length,4)
  assert.ok(out.selected.every(i=>i>=24))
  await post('/api/edit',{op:'undo'})
  assert.deepEqual(await download(),original)
})

test('fill one concave boundary uses native tessellation without covering the notch, preserves neighbors and undoes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-fill-rim-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cap-l-notch-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const object='Cap Trials'
  const top=e=>e.every(v=>s.mesh.vertices[v][2]===0)
  const all=s.mesh.edges.flatMap((e,i)=>top(e)?[i]:[])
  const ids=all.filter(i=>s.mesh.edges[i].every(v=>s.mesh.vertices[v][0]<=3))
  assert.equal(ids.length,6);assert.equal(all.length,10)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const route='/api/preview-fill-rim',fill={mode:'e',ids}
  await post(route,{fill:{...fill,ids:all}},422)
  await post(route,{fill:{...fill,ids:ids.slice(1)}},422)
  await post(route,{revision:1,fill},409)
  const plan=await post(route,{fill})
  assert.equal(plan.area,5);assert.equal(plan.sides,6)
  assert.deepEqual(plan.before,[20,30,10]);assert.deepEqual(plan.count,[20,30,11])
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  const covers=(tri,p)=>{
    const vals=tri.map((v,i)=>cross(v,tri[(i+1)%3],p))
    return vals.every(d=>d>=0)||vals.every(d=>d<=0)
  }
  const covered=(triangles,p)=>triangles.some(tri=>covers(tri,p))
  assert.equal(plan.triangles.length,4)
  assert.equal(plan.triangles.reduce((a,[u,v,w])=>a+Math.abs(cross(u,v,w))/2,0),5)
  assert.ok(covered(plan.triangles,[.5,2]))
  assert.ok(!covered(plan.triangles,[2,1.25]))
  assert.deepEqual(await download(),original)
  const out=await post('/api/edit',{op:'fill_rim',data:fill})
  rev=out.revision
  const nativeTri=out.mesh.tri.filter(t=>t[3]===10).map(t=>t.slice(0,3).map(i=>out.mesh.vertices[i]))
  assert.equal(nativeTri.length,4)
  assert.ok(covered(nativeTri,[.5,2]))
  assert.ok(!covered(nativeTri,[2,1.25]))
  assert.deepEqual(out.mesh.vertices,s.mesh.vertices)
  assert.deepEqual(out.mesh.edges,s.mesh.edges)
  assert.equal(out.mesh.faces[10].length,6)
  await post(route,{fill},422)
  await post('/api/edit',{op:'undo'})
  assert.deepEqual(await download(),original)
})

test('explicit triangulation writes real diagonal edges only to selected concave cap and retains undo bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-real-triangles-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/cap-l-notch-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const object='Cap Trials'
  const ids=s.mesh.edges.flatMap((e,i)=>e.every(v=>s.mesh.vertices[v][2]===0&&s.mesh.vertices[v][0]<=3)?[i]:[])
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const cap=await post('/api/edit',{op:'fill_rim',data:{mode:'e',ids}})
  rev=cap.revision
  const initial=await download(),triangulate={mode:'f',ids:[10]}
  const endpoint='/api/preview-triangulate-faces'
  await post(endpoint,{revision:0,triangulate},409)
  await post(endpoint,{triangulate:{mode:'e',ids:[10]}},422)
  const plan=await post(endpoint,{triangulate})
  assert.equal(plan.trianglesMade,4)
  assert.equal(plan.inner.length,3)
  assert.deepEqual(plan.before,[20,30,11]);assert.deepEqual(plan.count,[20,33,14])
  assert.deepEqual(await download(),initial)
  const out=await post('/api/edit',{op:'triangulate_faces',data:triangulate})
  rev=out.revision
  assert.equal(out.selected.length,4)
  assert.deepEqual(out.mesh.vertices,cap.mesh.vertices)
  assert.deepEqual(out.mesh.faces.slice(0,10),cap.mesh.faces.slice(0,10))
  assert.ok(out.selected.every(i=>out.mesh.faces[i].length===3))
  const area=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5
  const tris=out.selected.map(i=>out.mesh.faces[i].map(v=>out.mesh.vertices[v]))
  assert.equal(tris.reduce((n,tri)=>n+area(...tri),0),5)
  for(const [a,b,c] of tris)assert.ok(area(a,b,[2,1.25])+area(a,c,[2,1.25])+area(b,c,[2,1.25])>area(a,b,c))
  await post(endpoint,{triangulate:{mode:'f',ids:out.selected}},422)
  await post('/api/edit',{op:'undo'})
  assert.deepEqual(await download(),initial)
})

test('Alt+J pair preview protects split UV and joins a continuous pair without altering neighboring faces',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-join-tris-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/quad-pair-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const object='Quad Trials'
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const base=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object,revision:rev,sequence:1,...params})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  const endpoint='/api/preview-join-tri-pair'
  await post(endpoint,{triPair:{mode:'f',ids:[3,4]}},422)
  await post(endpoint,{triPair:{mode:'f',ids:[0,2]}},422)
  const triPair={mode:'f',ids:[0,1]}
  const plan=await post(endpoint,{triPair})
  assert.equal(plan.removedEdges.length,1)
  assert.deepEqual(plan.before,[12,16,6])
  assert.deepEqual(plan.count,[12,15,5])
  assert.deepEqual(await download(),base)
  const out=await post('/api/edit',{op:'join_tri_pair',data:triPair})
  rev=out.revision
  assert.deepEqual(out.mesh.vertices,s.mesh.vertices)
  assert.deepEqual(out.mesh.count,plan.count)
  assert.equal(out.selected.length,1)
  assert.equal(out.mesh.faces[out.selected[0]].length,4)
  assert.deepEqual(out.mesh.faces.filter((_,i)=>i!==out.selected[0]),s.mesh.faces.slice(2))
  await post('/api/edit',{op:'undo'})
  assert.deepEqual(await download(),base)
})

test('native per-workspace sidebar and tools flags are exposed read-only with unchanged .blend bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-regions-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/sidebar-layout-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  const s=await(await fetch(app.url+'/api/state')).json()
  const a=s.layout.find(w=>w.name==='Layout').view.regions
  const b=s.layout.find(w=>w.name==='Modeling').view.regions
  assert.deepEqual([a.sidebar,a.toolbar,b.sidebar,b.toolbar],[true,false,false,true])
  for(const key of ['sidebarWidth','toolbarWidth'])assert.ok(a[key]===null||Number.isFinite(a[key]))
  assert.equal(s.revision,0)
  assert.deepEqual(await download(),original)
})

test('native object transform protects locked axes and accepts an unlocked Item-panel move atomically',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-item-locks-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/item-lock-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  assert.deepEqual(s.mesh.transformLocks,{position:[true,false,false],rotation:[false,false,true],scale:[false,true,false]})
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const orig=await download()
  const data={position:[s.mesh.position[0],2.25,s.mesh.position[2]],rotation:s.mesh.rotation,scale:s.mesh.scale}
  async function write(body,code=200){
    const r=await fetch(app.url+'/api/edit',{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object:'Locked Axis Cube',revision:0,op:'object_transform',data:body})})
    const result=await r.json()
    assert.equal(r.status,code,JSON.stringify(result).slice(0,400))
    return result
  }
  await write({...data,position:[3,2.25,0]},422)
  await write({...data,rotation:[0,0,55]},422)
  await write({...data,scale:[1,2,1]},422)
  assert.deepEqual(await download(),orig)
  const out=await write(data)
  assert.equal(out.revision,1)
  assert.deepEqual(out.mesh.position,[1.25,2.25,0])
  assert.deepEqual(out.mesh.rotation,s.mesh.rotation)
  assert.deepEqual(out.mesh.scale,s.mesh.scale)
})

test('native Item dimensions track saved scale and are not the rotated world-axis bounding box',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-native-dimensions-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/dimensions-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download(),m=s.mesh,d=m.dimensions
  assert.equal(d.system,'METRIC')
  assert.equal(d.scaleLength,.5)
  assert.ok(d.raw.every((x,i)=>Math.abs(x-[3,.8,6][i])<1e-6))
  assert.deepEqual(await download(),initial)
  async function edit(revision,op,data={}){
    const r=await fetch(app.url+'/api/edit',{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({op,object:m.name,revision,data})})
    const result=await r.json()
    assert.equal(r.status,200,JSON.stringify(result).slice(0,400))
    return result
  }
  const out=await edit(0,'object_transform',{position:m.position,rotation:m.rotation,scale:[2,...m.scale.slice(1)]})
  assert.ok(out.mesh.dimensions.raw.every((x,i)=>Math.abs(x-[4,.8,6][i])<1e-6))
  assert.deepEqual(out.mesh.vertices,m.vertices)
  await edit(1,'undo')
  assert.deepEqual(await download(),initial)
})

test('set dimensions changes only positive simple mesh scale, and undo restores exact bytes',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-dimensions-write-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/dimensions-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const a=await download(),m=s.mesh
  async function edit(r,op,data,code=200){
    const rsp=await fetch(app.url+'/api/edit',{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({op,object:m.name,revision:r,data})})
    const x=await rsp.json();assert.equal(rsp.status,code,JSON.stringify(x).slice(0,400));return x
  }
  await edit(1,'object_dimensions',{size:[5,.8,6]},409)
  await edit(0,'object_dimensions',{size:[-5,.8,6]},422)
  await edit(0,'object_dimensions',{size:[3,.8,6]},422)
  assert.deepEqual(await download(),a)
  const b=await edit(0,'object_dimensions',{size:[5,.8,6]})
  assert.deepEqual(b.mesh.scale,[2.5,m.scale[1],m.scale[2]])
  assert.deepEqual(b.mesh.position,m.position)
  assert.deepEqual(b.mesh.rotation,m.rotation)
  assert.deepEqual(b.mesh.vertices,m.vertices)
  assert.deepEqual(b.mesh.edges,m.edges)
  await edit(1,'undo',{})
  assert.deepEqual(await download(),a)
})

test('object dimensions cannot bypass a Blender scale lock', {timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-dimensions-lock-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/item-lock-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  assert.equal(s.mesh.transformLocks.scale[1],true)
  const values=s.mesh.dimensions.raw.map((x,i)=>i===1?x+1:x)
  const r=await fetch(app.url+'/api/edit',{method:'POST',
    headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
    body:JSON.stringify({op:'object_dimensions',object:s.mesh.name,revision:0,data:{size:values}})})
  assert.equal(r.status,422)
  assert.match((await r.json()).error,/锁定/)
  assert.deepEqual(await download(),initial)
})

test('Item center preview is native read-only, world and local moves preserve shape and unaffected point',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-item-center-'))
  const app=await start(path.join(dir,'work'),path.join(root,'qa/median-shared-edges.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state')).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  let rev=0
  async function post(route,params,code=200){
    const r=await fetch(app.url+route,{method:'POST',
      headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},
      body:JSON.stringify({object:s.mesh.name,revision:rev,sequence:1,...params})})
    const out=await r.json();assert.equal(r.status,code,JSON.stringify(out).slice(0,400));return out
  }
  const endpoint='/api/preview-item-center'
  await post(endpoint,{center:{space:'WORLD',mode:'f',ids:[2],target:[19,5,5.5]}},422)
  await post(endpoint,{revision:1,center:{space:'WORLD',mode:'f',ids:[0,1],target:[19,5,5.5]}},409)
  const choose={space:'WORLD',mode:'f',ids:[0,1],target:[19,5,5.5]}
  const approximate=(actual,expected)=>actual.every((v,i)=>Math.abs(v-expected[i])<3e-6)
  const plan=await post(endpoint,{center:choose})
  assert.ok(approximate(plan.center,[18,6.5,5]))
  assert.equal(plan.count,4)
  const meshDelta=[-.5,-.5,.125];
  const compareEdges=(actual,expected)=>{
    assert.equal(actual.length,expected.length);
    actual.forEach((edge,i)=>edge.forEach((coords,j)=>assert.ok(approximate(coords,expected[i][j]))));
  };
  compareEdges(plan.resultEdges,s.mesh.edges.map(e=>e.map(i=>s.mesh.vertices[i].map((x,j)=>x+meshDelta[j]))));
  const one={space:'LOCAL',mode:'f',ids:[0],target:[1,1,0]};
  const partial=await post(endpoint,{center:one});
  assert.equal(partial.count,3);
  compareEdges(partial.resultEdges,s.mesh.edges.filter(e=>e.some(i=>i!==3)).map(e=>e.map(i=>
    i===3?s.mesh.vertices[i]:s.mesh.vertices[i].map((x,j)=>x+(j===2?0:1/3)))));
  assert.deepEqual(await download(),original)
  const w=await post('/api/edit',{op:'item_center',data:choose})
  rev=w.revision
  for(let i=0;i<4;i++)assert.ok(approximate(w.mesh.vertices[i].map((x,j)=>x-s.mesh.vertices[i][j]),[-.5,-.5,.125]))
  assert.deepEqual(w.mesh.matrix,s.mesh.matrix)
  const undo=await post('/api/edit',{op:'undo'});rev=undo.revision
  assert.deepEqual(await download(),original)
  const L=await post('/api/edit',{op:'item_center',data:{space:'LOCAL',mode:'f',ids:[0],target:[1,1,0]}})
  assert.deepEqual(L.mesh.vertices[3],s.mesh.vertices[3])
  for(let i=0;i<3;i++)assert.ok(approximate(L.mesh.vertices[i].map((x,j)=>x-s.mesh.vertices[i][j]),[1/3,1/3,0]))
  assert.deepEqual(L.mesh.faces,s.mesh.faces)
})

test('context meshes retain native mirror and hidden-cutter exact notch across active-object changes',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-context-evaluated-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/workflow-093-bracket.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const get=async key=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(key))).json()
  const original=await download()
  const [base,rail]=await Promise.all([get('Bracket_Base'),get('Rear_Rail')])
  assert.equal(base.revision,0);assert.equal(rail.revision,0)
  assert.deepEqual(base.mesh.count,[8,12,6]);assert.deepEqual(rail.mesh.count,[12,20,10])
  for(const [active,neighbor] of [[base,rail],[rail,base]]){
    assert.equal(active.context.some(x=>x.name==='Notch_Cutter'),false)
    const visible=active.context.find(x=>x.name===neighbor.mesh.name)
    assert.ok(visible)
    for(const key of ['vertices','edges','faces','tri'])assert.deepEqual(visible[key],neighbor.mesh.evaluated[key])
    assert.notDeepEqual(visible.vertices,neighbor.mesh.vertices)
  }
  assert.equal(base.mesh.evaluated.faces.length,10)
  assert.equal(base.objects.find(x=>x.name==='Notch_Cutter').hidden,true)
  assert.deepEqual(await download(),original)
})

test('native outliner render flag is independent of viewport eye, keeps the Boolean cutter and undoes exactly',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-render-eye-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/workflow-093-bracket.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='Bracket_Base',target='Notch_Cutter'
  const get=async()=>await(await fetch(app.url+'/api/state?object='+name)).json()
  const s=await get(), row=(state,key=target)=>state.objects.find(x=>x.name===key)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const original=await download()
  assert.deepEqual([row(s).hidden,row(s).renderHidden,row(s).renderVisibilityEditable],[true,false,true])
  assert.equal(row(s,'Camera').renderVisibilityEditable,false)
  const post=async(revision,op,data,code=200)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object:name,op,data})})
    const r=await res.json();assert.equal(res.status,code,JSON.stringify(r).slice(0,300))
    return r
  }
  await post(1,'render_visibility',{target,hidden:true},409)
  await post(0,'render_visibility',{target,hidden:false},422)
  await post(0,'render_visibility',{target,hidden:'true'},422)
  await post(0,'render_visibility',{target:'Camera',hidden:true},422)
  assert.deepEqual(await download(),original)
  const r=await post(0,'render_visibility',{target,hidden:true})
  assert.deepEqual([row(r).hidden,row(r).renderHidden],[true,true])
  assert.equal(r.mesh.name,name)
  assert.deepEqual(r.mesh.vertices,s.mesh.vertices)
  assert.deepEqual(r.mesh.evaluated,s.mesh.evaluated)
  assert.deepEqual(r.objectSelection,s.objectSelection)
  assert.equal(row(r,name).renderHidden,false)
  const final=path.join(tmp,'reopen.blend');await fs.writeFile(final,await download())
  const native=run([final,'--python-exit-code','13','--python-expr',
    "import bpy; a=bpy.data.objects['Bracket_Base']; b=bpy.data.objects['Notch_Cutter']; m=a.modifiers[0]; assert b.hide_get() and b.hide_render and not a.hide_render and m.object==b and m.solver=='EXACT'; assert len(a.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)==10; print('RENDER_EYE_NATIVE')"])
  assert.match(native,/RENDER_EYE_NATIVE/)
  await post(1,'undo',{})
  assert.deepEqual(await download(),original)
})

test('outliner eyes hide the requested row while preserving a different working mesh and native render flags',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-row-eye-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/workflow-094-cutter-render-disabled.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='Bracket_Base',rail='Rear_Rail',cutter='Notch_Cutter'
  const s=await(await fetch(app.url+'/api/state?object='+name)).json()
  const row=(x,key)=>x.objects.find(o=>o.name===key)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const post=async(revision,op,data,code=200)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object:name,op,data})})
    const out=await res.json();assert.equal(res.status,code,JSON.stringify(out).slice(0,300));return out
  }
  await post(0,'visibility',{target:cutter,hidden:true},422)
  await post(0,'visibility',{target:'Camera',hidden:true},422)
  assert.deepEqual(await download(),initial)
  const r=await post(0,'visibility',{target:rail,hidden:true})
  assert.deepEqual(r.mesh,s.mesh)
  assert.equal(row(r,rail).viewportHidden,true)
  assert.equal(row(r,rail).renderHidden,false)
  assert.equal(row(r,cutter).renderHidden,true)
  assert.equal(r.context.some(o=>o.name===rail),false)
  const r2=await post(1,'visibility',{target:cutter,hidden:false})
  assert.deepEqual(r2.mesh,s.mesh)
  assert.equal(row(r2,cutter).viewportHidden,false)
  assert.equal(row(r2,cutter).renderHidden,true)
  assert.equal(r2.context.some(o=>o.name===cutter),true)
  const r3=await post(2,'visibility',{target:name,hidden:true})
  assert.equal(r3.mesh.name,name)
  assert.equal(r3.mesh.objectHidden,true)
  await post(3,'undo',{});await post(4,'undo',{});await post(5,'undo',{})
  assert.deepEqual(await download(),initial)
})

test('real browser twin-hole artifact retains two closed cutter shells and a single EXACT plate with two through holes',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-twin-hole-'))
  const source=path.join(root,'qa/workflow-100-twin-hole.blend')
  const app=await start(path.join(tmp,'work'),source)
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const s=await(await fetch(app.url+'/api/state?object=Mount_Plate')).json()
  assert.equal(s.revision,0)
  assert.deepEqual(s.mesh.count,[8,12,6])
  assert.deepEqual([s.mesh.evaluated.vertices.length,s.mesh.evaluated.edges.length,s.mesh.evaluated.faces.length],[104,164,58])
  assert.deepEqual(s.mesh.modifierInfo.map(x=>[x.kind,x.solver,x.operation,x.operand]),[['BOOLEAN','EXACT','DIFFERENCE','Twin_Drills']])
  const cutter=s.objects.find(x=>x.name==='Twin_Drills')
  assert.ok(cutter.hidden&&cutter.renderHidden)
  assert.deepEqual(cutter.count,[96,144,52])
  const output=run([source,'--python-exit-code','13','--python-expr',
    "import bpy, bmesh; from mathutils import Vector; scene=bpy.context.scene; o=scene.objects['Mount_Plate']; cut=scene.objects['Twin_Drills']; m=o.modifiers[0]; dg=bpy.context.evaluated_depsgraph_get(); a=o.evaluated_get(dg); inv=o.matrix_world.inverted(); d=inv.to_3x3()@Vector((0,0,-1)); assert cut.hide_render and cut.hide_get() and m.object==cut; assert [a.ray_cast(inv@Vector((x,y,5)),d)[0] for x,y in ((-1.6,0),(1.6,0),(0,0),(0,1))]==[False,False,True,True]; bm=bmesh.new(); bm.from_mesh(a.data); assert all(e.is_manifold for e in bm.edges) and len(bm.verts)-len(bm.edges)+len(bm.faces)==-2; bm.transform(o.matrix_world); assert abs(bm.calc_volume()-13.7350673)<1e-5; bm.free(); print('BROWSER_TWIN_HOLE_NATIVE_OK')"])
  assert.match(output,/BROWSER_TWIN_HOLE_NATIVE_OK/)
})

test('named UTF-8 .blend downloads are byte-identical to the stable revision and fail safely', {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-named-download-'))
  const source=path.join(root,'qa/workflow-100-twin-hole.blend')
  const app=await start(path.join(tmp,'work'),source)
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const query=(name,revision='0')=>app.url+'/api/download?'+new URLSearchParams({name,rev:revision})
  const baseline=await fetch(app.url+'/api/download')
  assert.equal(baseline.status,200)
  assert.equal(baseline.headers.get('content-disposition'),'attachment; filename="model-r0.blend"')
  const bytes=Buffer.from(await baseline.arrayBuffer())
  const name='双孔安装底座 (验收).blend'
  const named=await fetch(query(name))
  assert.equal(named.status,200)
  const filename=named.headers.get('content-disposition').split("filename*=UTF-8''")[1]
  assert.equal(decodeURIComponent(filename),name)
  assert.deepEqual(Buffer.from(await named.arrayBuffer()),bytes)
  for(const bad of ['C:marker','../sample.blend','NUL.blend','example.obj','x\r\ny','a/b', 'bad.']){
    const out=await fetch(query(bad))
    assert.equal(out.status,400)
    assert.equal(out.headers.get('content-disposition'),null)
  }
  assert.equal((await fetch(query(name,'1'))).status,409)
  assert.equal((await fetch(query(name,'1.0'))).status,400)
  assert.equal((await fetch(query(name)+'&name=cube')).status,400)
  assert.equal((await(await fetch(app.url+'/api/version')).json()).revision,0)
})

test('downloading a named history checkpoint leaves current geometry, active version and file untouched',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-export-history-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/workflow-100-twin-hole.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='Mount_Plate'
  const get=async()=>await(await fetch(app.url+'/api/state?object='+name)).json()
  const initial=await get()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const old=await download()
  const edit=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},body:JSON.stringify({revision:0,object:name,op:'object_transform',data:{position:[.75,0,0],scale:[3,1.55,.4],rotation:[0,0,0]}})})
  assert.equal(edit.status,200);await edit.json()
  const current=await download()
  assert.notDeepEqual(current,old)
  const historic=await fetch(app.url+'/api/download?'+new URLSearchParams({rev:'1',slot:'0',name:'初始支架'}))
  assert.equal(historic.status,200)
  assert.equal(decodeURIComponent(historic.headers.get('content-disposition').split("UTF-8''")[1]),'初始支架.blend')
  assert.deepEqual(Buffer.from(await historic.arrayBuffer()),old)
  assert.deepEqual(await download(),current)
  const live=await get()
  assert.equal(live.revision,1);assert.equal(live.cursor,1);assert.equal(live.mesh.position[0],.75)
  for(const query of ['?slot=0','?rev=1&slot=-1','?rev=1&slot=2','?rev=1&slot=0&slot=1','?rev=1&slot=a'])
    assert.equal((await fetch(app.url+'/api/download'+query)).status,400)
  assert.equal((await fetch(app.url+'/api/download?rev=0&slot=0')).status,409)
})

test('two-modifier order preview is isolated and commit retains both native modifiers and source mesh',{timeout:120000},async t=>{
 const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-stack-order-'))
 const app=await start(path.join(dir,'work'),path.join(root,'qa/stack-order-fixture.blend'))
 t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
 const object='Order_Plate',order=['Web X Mirror','Web Boolean']
 const s=await(await fetch(app.url+'/api/state?object='+object)).json()
 const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
 const original=await download()
 const post=async(url,req,status=200)=>{
  const response=await fetch(app.url+url,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({object,...req})})
  const data=await response.json()
  assert.equal(response.status,status,JSON.stringify(data).slice(0,400))
  return data
 }
 await post('/api/preview-reorder-pair',{revision:1,order},409)
 await post('/api/preview-reorder-pair',{revision:0,order:[...order].reverse()},422)
 const pw=await post('/api/preview-reorder-pair',{revision:0,order})
 assert.deepEqual(pw.before,[20,36,16]);assert.deepEqual(pw.after,[28,52,22])
 assert.deepEqual(pw.next,[...order].reverse());assert.deepEqual(await download(),original)
 const live=await post('/api/edit',{op:'reorder_pair',revision:0,data:{order}})
 assert.deepEqual(live.mesh.vertices,s.mesh.vertices)
 assert.deepEqual(live.mesh.modifierInfo.map(m=>m.name),[...order].reverse())
 assert.deepEqual(live.mesh.modifierInfo.slice().reverse(),s.mesh.modifierInfo)
 assert.deepEqual(live.objectSelection,s.objectSelection)
 const undoPreview=await post('/api/preview-reorder-pair',{revision:1,order:[...order].reverse()})
 assert.deepEqual(undoPreview.after,[20,36,16])
 for(const key of ['vertices','edges','faces','tri'])assert.deepEqual(live.mesh.evaluated[key],pw.mesh[key])
 const final=path.join(dir,'final.blend');await fs.writeFile(final,await download())
 const native=run([final,'--python-exit-code','13','--python-expr',
   "import bpy; from mathutils import Vector; o=bpy.data.objects['Order_Plate']; d=bpy.data.objects['Order_Single_Cutter']; assert [m.type for m in o.modifiers]==['BOOLEAN','MIRROR'] and o.modifiers[0].object==d and len(o.data.vertices)==8; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); assert [e.ray_cast(Vector((x,0,3)),Vector((0,0,-1)))[0] for x in (-1,0,1)]==[False,True,False]; print('ORIGINAL_MESH_ORDER_OK')"])
 assert.match(native,/ORIGINAL_MESH_ORDER_OK/)
 await post('/api/edit',{op:'undo',revision:1,data:{}})
 assert.deepEqual(await download(),original)
})

test('read-only difference previews after a native mirror, then commits precisely that new modifier',{timeout:120000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-mirror-then-add-'))
 const app=await start(path.join(tmp,'work'),path.join(root,'qa/mirror-first-boolean-fixture.blend'))
 t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
 const object='Order_Plate',operand='Order_Single_Cutter',operation='DIFFERENCE'
 const s=await(await fetch(app.url+'/api/state?object='+object)).json()
 const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
 const original=await download()
 const post=async(route,params,code=200)=>{
  const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({object,operand,operation,revision:0,sequence:1,...params})})
  const data=await r.json();assert.equal(r.status,code,JSON.stringify(data).slice(0,340));return data
 }
 await post('/api/preview-boolean',{revision:1},409)
 await post('/api/preview-boolean',{operation:'UNION'},422)
 const pp=await post('/api/preview-boolean',{})
 assert.equal(pp.mirrorInput,'Web X Mirror');assert.deepEqual(pp.count,[20,36,16])
 assert.deepEqual(await download(),original)
 await post('/api/edit',{op:'boolean',data:{method:'configure_mirror_preview',operand,operation,mirrorInput:'Missing'}},422)
 assert.deepEqual(await download(),original)
 const result=await post('/api/edit',{op:'boolean',data:{method:'configure_mirror_preview',operand,operation,mirrorInput:pp.mirrorInput}})
 assert.deepEqual(result.mesh.modifierInfo[0],s.mesh.modifierInfo[0])
 assert.deepEqual(result.mesh.modifierInfo.map(m=>m.kind),['MIRROR','BOOLEAN'])
 assert.deepEqual(result.mesh.vertices,s.mesh.vertices)
 assert.equal(result.mesh.modifierInfo[1].operand,operand)
 for(const key of ['vertices','edges','faces','tri'])assert.deepEqual(result.mesh.evaluated[key],pp.mesh[key])
 await post('/api/edit',{revision:1,op:'undo',data:{}})
 assert.deepEqual(await download(),original)
})

test('open half mesh can take a mirror-first difference only when its single X seam becomes watertight', {timeout:120000},async t=>{
 for(const valid of [true,false]){
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-open-seam-'))
  const object=valid?'Open_Base':'Broken_Base',operand='Plain_Cutter',operation='DIFFERENCE'
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/open-half-'+(valid?'positive':'negative')+'.blend'))
  try{
    const state=await(await fetch(app.url+'/api/state?object='+object)).json()
    const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
    const initial=await download()
    async function post(route,params,status=200){
      const res=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},body:JSON.stringify({object,operand,operation,revision:0,sequence:1,...params})})
      const out=await res.json();assert.equal(res.status,status,JSON.stringify(out).slice(0,350))
      return out
    }
    const preview=await post('/api/preview-boolean',{},valid?200:422)
    assert.deepEqual(await download(),initial)
    if(!valid){
      assert.match(preview.error,/不全在本地 X=0/)
      await post('/api/edit',{op:'boolean',data:{method:'configure_mirror_preview',operand,operation,mirrorInput:'Web X Mirror'}},422)
      assert.deepEqual(await download(),initial)
      continue
    }
    assert.equal(preview.seamEdges,4)
    const saved=await post('/api/edit',{op:'boolean',data:{method:'configure_mirror_preview',operand,operation,mirrorInput:'Web X Mirror'}})
    assert.equal(saved.mesh.count[2],5)
    assert.deepEqual(saved.mesh.vertices,state.mesh.vertices)
    assert.deepEqual(saved.mesh.modifierInfo.map(x=>x.kind),['MIRROR','BOOLEAN'])
    const file=path.join(tmp,'half.blend')
    await fs.writeFile(file,await download())
    const native=run([file,'--python-exit-code','13','--python-expr',
      "import bpy,bmesh; from mathutils import Vector; o=bpy.data.objects['Open_Base']; b=bmesh.new(); b.from_mesh(o.data); assert sum(e.is_boundary for e in b.edges)==4; b.clear(); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); b.from_mesh(e.data); assert all(edge.is_manifold and edge.is_contiguous for edge in b.edges); b.free(); assert not e.ray_cast(Vector((.55,0,4)),Vector((0,0,-1)))[0] and e.ray_cast(Vector((-.55,0,4)),Vector((0,0,-1)))[0]; print('OPEN_HALF_NATIVE_OK')"])
    assert.match(native,/OPEN_HALF_NATIVE_OK/)
    await post('/api/edit',{revision:1,op:'undo',data:{}})
    assert.deepEqual(await download(),initial)
  }finally{
    await app.close();await fs.rm(tmp,{recursive:true,force:true})
  }
 }
})

test('native stack ordering refuses putting a mirror-welded but originally open half cage through Boolean first',{timeout:120000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-stack-open-cage-'))
 const app=await start(path.join(tmp,'work'),path.join(root,'qa/stack-open-half-browser.blend'))
 t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
 const object='Open_Base'
 const state=await(await fetch(app.url+'/api/state?object='+object)).json()
 const order=state.mesh.modifierInfo.map(x=>x.name)
 assert.equal(state.mesh.count[2],5)
 assert.equal(state.mesh.evaluated.faces.length,16)
 const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
 const original=await download()
 for(const [route,data] of [
   ['/api/preview-reorder-pair',{order}],
   ['/api/edit',{op:'reorder_pair',data:{order}}],
 ]){
  const res=await fetch(app.url+route,{
   method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},
   body:JSON.stringify({revision:0,object,...data})
  })
  assert.equal(res.status,422)
  assert.match((await res.json()).error,/仍有开口/)
  assert.deepEqual(await download(),original)
 }
 const final=await(await fetch(app.url+'/api/state?object='+object)).json()
 assert.equal(final.revision,0)
 assert.deepEqual(final.mesh.modifierInfo,state.mesh.modifierInfo)
})

test('mirror-first open seam works for the selected Y or Z local plane, not whichever global axis happens to align',{timeout:120000},async t=>{
 for(const [letter,index] of [['Y',1],['Z',2]]){
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-local-seam-'))
  const object='Open_Base',operand='Plain_Cutter',operation='DIFFERENCE'
  const app=await start(path.join(tmp,'work'),path.join(root,'qa/open-half-'+letter+'.blend'))
  try{
   const s=await(await fetch(app.url+'/api/state?object='+object)).json()
   const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
   const original=await download()
   async function call(route,data){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({object,operand,operation,revision:0,sequence:1,...data})})
    const result=await r.json();assert.equal(r.status,200,JSON.stringify(result).slice(0,350));return result
   }
   const preview=await call('/api/preview-boolean',{})
   assert.equal(preview.seamAxis,letter);assert.equal(preview.seamEdges,4)
   assert.deepEqual(await download(),original)
   const r=await call('/api/edit',{op:'boolean',data:{method:'configure_mirror_preview',operand,operation,mirrorInput:'Web X Mirror'}})
   assert.deepEqual(r.mesh.vertices,s.mesh.vertices)
   assert.deepEqual(r.mesh.modifierInfo[0].mirror.axes,['X','Y','Z'].map((_,i)=>index===i))
   assert.deepEqual(r.mesh.modifierInfo.map(m=>m.kind),['MIRROR','BOOLEAN'])
   const at=path.join(tmp,'native.blend')
   await fs.writeFile(at,await download())
   const y=letter==='Y'
   const positive=y?'(0,.55,4)':'(-4,0,.55)',negative=y?'(0,-.55,4)':'(-4,0,-.55)',direction=y?'(0,0,-1)':'(1,0,0)'
   const native=run([at,'--python-exit-code','13','--python-expr',
    `import bpy,bmesh; from mathutils import Vector; o=bpy.data.objects['Open_Base']; b=bmesh.new(); b.from_mesh(o.data); assert all(abs(v.co[${index}])<1e-5 for e in b.edges if e.is_boundary for v in e.verts); b.free(); e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); assert not e.ray_cast(Vector(${positive}),Vector(${direction}))[0] and e.ray_cast(Vector(${negative}),Vector(${direction}))[0]; print('AXIS_SEAM_NATIVE_OK')`])
   assert.match(native,/AXIS_SEAM_NATIVE_OK/)
   await call('/api/edit',{revision:1,op:'undo',data:{}})
   assert.deepEqual(await download(),original)
  } finally{await app.close();await fs.rm(tmp,{recursive:true,force:true})}
 }
})

test('browser-authored rotated half cage preserves real local seam, world holes and saved view basis',{timeout:120000},()=>{
 const src=path.join(root,'qa/workflow-108-rotated-local-cut.blend')
 const fx=run([src,'--python-exit-code','13','--python-expr',
  "import bpy, math, bmesh; from mathutils import Vector; a=bpy.data.objects['Open_Base']; b=bpy.data.objects['Plain_Cutter']; assert abs(a.rotation_euler.z-math.radians(37))<1e-6 and (b.matrix_world.translation-a.matrix_world@Vector((0,.55,0))).length<1e-6; assert a.modifiers[0].use_axis[1] and a.modifiers[1].object==b; r=next(x for x in bpy.data.screens['Layout'].areas if x.type=='VIEW_3D').spaces.active.region_3d; assert r.view_perspective=='ORTHO' and (r.view_rotation@Vector((0,1,0))-a.matrix_world.to_3x3().col[1].normalized()).length<1e-6; m=bmesh.new(); m.from_mesh(a.data); edges=[e for e in m.edges if e.is_boundary]; assert len(edges)==4 and all(abs(v.co.y)<1e-6 for e in edges for v in e.verts) and any(abs((a.matrix_world@v.co).y)>.2 for e in edges for v in e.verts); m.free(); inv=a.matrix_world.inverted(); ev=a.evaluated_get(bpy.context.evaluated_depsgraph_get()); assert len(ev.data.polygons)==16 and [ev.ray_cast(inv@(a.matrix_world@Vector((0,y,4))),inv.to_3x3()@Vector((0,0,-1)))[0] for y in (.55,-.55)]==[False,True]; print('ROTATED_BROWSER_CUT_OK')"])
 assert.match(fx,/ROTATED_BROWSER_CUT_OK/)
})

test('native Boolean viewport and render toggles are independent and do not change the cutter or mesh',{timeout:120000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-bool-visibility-'))
 const app=await start(path.join(tmp,'work'),path.join(root,'qa/workflow-100-twin-hole.blend'))
 t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
 const object='Mount_Plate',modifier='Web Boolean'
 const s=await(await fetch(app.url+'/api/state?object='+object)).json()
 const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
 const original=await download()
 async function post(revision,op,data,code=200){
  const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object,op,data})})
  const out=await r.json();assert.equal(r.status,code,JSON.stringify(out).slice(0,320));return out
 }
 await post(0,'boolean_visibility',{modifier,channel:'viewport',enabled:true},422)
 await post(0,'boolean_visibility',{modifier,channel:'mode',enabled:false},422)
 assert.deepEqual(await download(),original)
 const viewOff=await post(0,'boolean_visibility',{modifier,channel:'viewport',enabled:false})
 const renderOff=await post(1,'boolean_visibility',{modifier,channel:'render',enabled:false})
 const final=await post(2,'boolean_visibility',{modifier,channel:'viewport',enabled:true})
 for(const [r,v,render,faces] of [[s,true,true,58],[viewOff,false,true,6],[renderOff,false,false,6],[final,true,false,58]]){
   const m=r.mesh.modifierInfo[0], cutter=r.objects.find(o=>o.name==='Twin_Drills')
   assert.deepEqual([m.showViewport,m.showRender,r.mesh.evaluated.faces.length],[v,render,faces])
   assert.ok(cutter.hidden&&cutter.renderHidden)
   assert.equal(m.operand,'Twin_Drills')
   assert.deepEqual(r.mesh.vertices,s.mesh.vertices)
 }
 const out=path.join(tmp,'visibility.blend')
 await fs.writeFile(out,await download())
 const native=run([out,'--python-exit-code','13','--python-expr',
  "import bpy; o=bpy.data.objects['Mount_Plate']; m=o.modifiers[0]; assert m.show_viewport and not m.show_render and m.object.hide_get() and m.object.hide_render; print('MOD_VISIBILITY_NATIVE_OK')"])
 assert.match(native,/MOD_VISIBILITY_NATIVE_OK/)
 for(const v of [3,4,5])await post(v,'undo',{})
 assert.deepEqual(await download(),original)
})

test('mirror visibility preserves the working Boolean dependency separately in the viewport and render channels',{timeout:120000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-mirror-toggle-'))
 const object='Open_Base',mirror='Web X Mirror',bool='Web Boolean'
 const app=await start(path.join(tmp,'work'),path.join(root,'qa/stack-open-half-browser.blend'))
 t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
 const s=await(await fetch(app.url+'/api/state?object='+object)).json()
 const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
 const original=await download()
 async function edit(revision,op,data,code=200){
  const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({object,revision,op,data})})
  const out=await r.json();assert.equal(r.status,code,JSON.stringify(out).slice(0,350));return out
 }
 const change=(revision,modifier,channel,enabled,code=200)=>edit(revision,modifier===mirror?'mirror_visibility':'boolean_visibility',{modifier,channel,enabled},code)
 assert.match((await change(0,mirror,'viewport',false,422)).error,/先暂停该通道的布尔/)
 assert.match((await change(0,mirror,'render',false,422)).error,/先暂停该通道的布尔/)
 assert.deepEqual(await download(),original)
 await change(0,bool,'viewport',false)
 const half=await change(1,mirror,'viewport',false)
 assert.deepEqual(half.mesh.modifierInfo.map(m=>[m.showViewport,m.showRender]),[[false,true],[false,true]])
 assert.equal(half.mesh.evaluated.faces.length,5)
 assert.equal(half.mesh.modifierInfo[1].operand,'Plain_Cutter')
 assert.match((await change(2,bool,'viewport',true,422)).error,/须先启用该通道的上游镜像/)
 await change(2,mirror,'viewport',true)
 const complete=await change(3,bool,'viewport',true)
 assert.equal(complete.mesh.evaluated.faces.length,16)
 assert.deepEqual(complete.mesh.modifierInfo,s.mesh.modifierInfo)
 for(let i=4;i<8;i++)await edit(i,'undo',{})
 assert.deepEqual(await download(),original)
})

test('browser-authored direct object duplicate is a distinct native mesh at the locked X+2 offset',{timeout:120000},()=>{
 const source=path.join(root,'qa/workflow-114-object-duplicate-x2.blend')
 const text=run([source,'--python-exit-code','13','--python-expr',
   "import bpy; from mathutils import Vector; a=bpy.data.objects['Linked parts']; b=bpy.data.objects['Linked parts.001']; assert a.data!=b.data and len(a.data.vertices)==9 and len(b.data.vertices)==9; assert (b.matrix_world.translation-a.matrix_world.translation-Vector((2,0,0))).length<1e-6; assert [tuple(v.co) for v in a.data.vertices]==[tuple(v.co) for v in b.data.vertices]; assert [tuple(v.uv) for v in a.data.uv_layers.active.data]==[tuple(v.uv) for v in b.data.uv_layers.active.data]; assert bpy.context.view_layer.objects.active==b; print('DIRECT_DUPLICATE_X2_OK')"])
 assert.match(text,/DIRECT_DUPLICATE_X2_OK/)
})

test('browser-authored direct linked duplicate has the same native mesh data block and locked X+3 offset', {timeout:120000},()=>{
 const source=path.join(root,'qa/workflow-115-linked-direct-x3.blend')
 const text=run([source,'--python-exit-code','13','--python-expr',
   "import bpy; from mathutils import Vector; a=bpy.data.objects['Linked parts']; b=bpy.data.objects['Linked parts.001']; assert a.data==b.data and a.data.users==2 and len(a.data.vertices)==9; assert (b.matrix_world.translation-a.matrix_world.translation-Vector((3,0,0))).length<1e-6; assert bpy.context.view_layer.objects.active==b; print('DIRECT_LINKED_DUPLICATE_OK')"])
 assert.match(text,/DIRECT_LINKED_DUPLICATE_OK/)
})

test('linked-copy workflow keeps source frozen after unsharing and each undo returns exact bytes', {timeout:120000}, async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-linked-copy-edit-'))
  const source='Linked parts', copy='Linked parts Web QA'
  const app=await start(path.join(dir,'work'),path.join(root,'qa/join-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const state=async key=>await(await fetch(app.url+'/api/state?object='+encodeURIComponent(key))).json()
  const initial=await state(source)
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  let seq=0
  async function post(route,revision,object,req,status=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
      body:JSON.stringify({object,revision,sequence:++seq,...req})})
    const out=await r.json()
    assert.equal(r.status,status,JSON.stringify(out).slice(0,350))
    return out
  }
  const e=(revision,object,op,data,status)=>post('/api/edit',revision,object,{op,data},status)
  const before=await download()
  const link=await e(0,source,'duplicate_linked_mesh',{linked:true,name:copy,offset:[3,0,0]})
  assert.deepEqual(link.objectSelection,{active:copy,selected:[copy]})
  assert.equal(link.mesh.meshUsers,2)
  assert.deepEqual(link.mesh.position,[7,-2,.5])
  const shared=await download()
  await e(1,copy,'move',{mode:'v',ids:[0],delta:[0,0,.25]},422)
  const preview=await post('/api/preview-single-user-mesh',1,copy,{})
  assert.equal(preview.users,2)
  assert.deepEqual(await download(),shared)
  const unique=await e(1,copy,'make_single_user_mesh')
  assert.equal(unique.mesh.meshUsers,1)
  assert.deepEqual(unique.objectSelection,link.objectSelection)
  assert.deepEqual(unique.mesh.vertices,initial.mesh.vertices)
  assert.deepEqual(unique.mesh.matrix,link.mesh.matrix)
  const separated=await download()
  const moved=await e(2,copy,'move',{mode:'v',ids:[0],delta:[0,0,.25]})
  assert.notDeepEqual(moved.mesh.vertices[0],unique.mesh.vertices[0])
  assert.deepEqual(moved.mesh.vertices.slice(1),unique.mesh.vertices.slice(1))
  assert.deepEqual(moved.mesh.faces,initial.mesh.faces)
  const sourceAfter=(await state(source)).mesh
  assert.deepEqual(sourceAfter.vertices,initial.mesh.vertices)
  assert.deepEqual(sourceAfter.matrix,initial.mesh.matrix)
  const basePath=path.join(dir,'shared.blend'), newPath=path.join(dir,'edited.blend')
  await fs.writeFile(basePath,shared)
  await fs.writeFile(newPath,await download())
  for(const [saved,expected] of [[basePath,true],[newPath,false]]){
    const expression=`import bpy; a=bpy.data.objects[${JSON.stringify(source)}]; b=bpy.data.objects[${JSON.stringify(copy)}]; linked=${expected?'True':'False'}; assert (a.data==b.data)==linked; assert a.data.users==b.data.users==(2 if linked else 1); assert a.location.x==4 and b.location.x==7; assert [i for i,(x,y) in enumerate(zip(a.data.vertices,b.data.vertices)) if (x.co-y.co).length>1e-6]==([] if linked else [0]); assert [tuple(p.vertices) for p in a.data.polygons]==[tuple(p.vertices) for p in b.data.polygons]; print('LINKED_SINGLE_USER_CHAIN_OK')`
    assert.match(run([saved,'--python-exit-code','13','--python-expr',expression]),/LINKED_SINGLE_USER_CHAIN_OK/)
  }
  await e(3,copy,'undo'); assert.deepEqual(await download(),separated)
  await e(4,copy,'undo'); assert.deepEqual(await download(),shared)
  await e(5,copy,'undo'); assert.deepEqual(await download(),before)
})

test('native non-manifold edge diagnostic excludes hidden and regular edges; no write', {timeout:45000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-diagnostic-'));
  const source=path.join(tmp,'diagnostics.blend'), fixture=path.join(root,'qa/non-manifold-fixture.py');
  let app;
  t.after(async()=>{await app?.close();await fs.rm(tmp,{recursive:true,force:true});});
  run(['--python-exit-code','13','--python',fixture,'--','make',source]);
  const audit=run([source,'--python-exit-code','13','--python',fixture,'--','check']);
  const expected=JSON.parse(audit.split('\n').find(l=>l.startsWith('EDGE_RESULTS ')).slice(13));
  app=await start(path.join(tmp,'work'),source);
  const state=await (await fetch(app.url+'/api/state')).json();
  const normalized=state.mesh.nonManifoldEdges.map(i=>[...state.mesh.edges[i]].sort((a,b)=>a-b))
    .sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  assert.deepEqual(normalized,expected);
  assert.ok(normalized.some(x=>x.join(',')==='6,7')); // inconsistent two-face edge
  assert.ok(normalized.some(x=>x.join(',')==='10,11')); // three-face edge
  assert.ok(normalized.some(x=>x.join(',')==='15,16')); // visible wire
  assert.ok(!normalized.some(x=>['1,4','17,18'].includes(x.join(','))));
  assert.equal(state.revision,0);
});

test('loose geometry matches Blender independently in vertex, edge and face modes', {timeout:45000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-loose-'));
  const source=path.join(root,'qa/loose-geometry-fixture.blend');
  const fixture=path.join(root,'qa/loose-geometry-fixture.py');
  let app;
  t.after(async()=>{await app?.close();await fs.rm(tmp,{recursive:true,force:true});});
  const audit=run([source,'--python-exit-code','13','--python',fixture,'--','check']);
  const expected=JSON.parse(audit.split('\n').find(l=>l.startsWith('LOOSE_RESULTS ')).slice(14));
  app=await start(path.join(tmp,'work'),source);
  const state=await (await fetch(app.url+'/api/state')).json();
  assert.deepEqual(state.mesh.looseGeometry,expected);
  assert.deepEqual(state.mesh.looseGeometry.v,[11]);
  assert.deepEqual(state.mesh.looseGeometry.e.map(i=>[...state.mesh.edges[i]].sort((a,b)=>a-b)),[[9,10]]);
  assert.deepEqual(state.mesh.looseGeometry.f,[2]);
  assert.equal(state.revision,0);
});

test('explicit flip reverses only one selected open face; preview and undo preserve bytes',{timeout:45000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-normal-flip-'));
  let app;
  t.after(async()=>{await app?.close();await fs.rm(dir,{recursive:true,force:true});});
  app=await start(path.join(dir,'work'),path.join(root,'qa/quad-pair-fixture.blend'));
  const state=await(await fetch(app.url+'/api/state')).json();
  const object='Quad Trials', selection={method:'FLIP',mode:'f',ids:[0]};
  const dl=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=await dl();
  async function post(route,revision,req,expected=200){
    const r=await fetch(app.url+route,{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':state.token},
      body:JSON.stringify({object,revision,sequence:1,...req})});
    const out=await r.json();assert.equal(r.status,expected,JSON.stringify(out).slice(0,350));return out;
  }
  await post('/api/preview-normals',0,{normals:{...selection,method:'BAD'}},422);
  const preview=await post('/api/preview-normals',0,{normals:selection});
  assert.deepEqual(preview.changed,[0]);
  assert.deepEqual(await dl(),initial);
  const result=await post('/api/edit',0,{op:'normals',data:selection});
  assert.deepEqual(result.mesh.count,state.mesh.count);
  assert.deepEqual(result.mesh.vertices,state.mesh.vertices);
  assert.deepEqual(result.mesh.faces.slice(1),state.mesh.faces.slice(1));
  const a=path.join(dir,'before.blend'), b=path.join(dir,'after.blend');
  await fs.writeFile(a,initial);await fs.writeFile(b,await dl());
  assert.match(run(['--python-exit-code','13','--python',path.join(root,'qa/verify-flip-selected-normal.py'),'--',a,b,'0']),/FLIP_SELECTED_ONLY_NATIVE_OK/);
  await post('/api/edit',1,{op:'undo'});
  assert.deepEqual(await dl(),initial);
});

test('face by sides matches Blender operator over the authored hidden and visible n-gons',{timeout:45000},async t=>{
  const {facesBySides}=await import('../src/face-by-sides.mjs');
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-face-sides-'));
  const fixture=path.join(root,'qa/face-sides-fixture.blend');
  let app;
  t.after(async()=>{await app?.close();await fs.rm(dir,{recursive:true,force:true});});
  const audit=run([fixture,'--python-exit-code','13','--python',path.join(root,'qa/face-sides-fixture.py'),'--','check']);
  const expected=JSON.parse(audit.split('\n').find(l=>l.startsWith('SIDE_RESULTS ')).slice(13));
  app=await start(path.join(dir,'work'),fixture);
  const state=await(await fetch(app.url+'/api/state')).json();
  assert.deepEqual(state.mesh.hidden.f,[4]);
  for(const [mode,ids] of Object.entries(expected))assert.deepEqual(facesBySides(state.mesh,4,mode),ids);
  assert.deepEqual(expected.GREATER,[2,3]);
  assert.equal(state.revision,0);
});

test('object mode H writes one view-layer hide revision, rejecting mixed restricted input atomically',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-batch-hide-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa','object-pick-lock-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='C Free',a='A Background',b='B Object Locked',d='D Collection Locked'
  const s=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(name))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const post=async(revision,op,data,code=200)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object:name,op,data})})
    const out=await res.json();assert.equal(res.status,code,JSON.stringify(out).slice(0,300));return out
  }
  for(const blocked of [[a,b],[a,d],[a,a]])await post(0,'object_hide_selected',{targets:blocked},422)
  assert.deepEqual(await download(),initial)
  const result=await post(0,'object_hide_selected',{targets:[a,name]})
  assert.equal(result.revision,1)
  assert.deepEqual(result.objects.filter(o=>o.viewportHidden).map(o=>o.name),[a,name])
  assert.deepEqual(result.objects.filter(o=>o.renderHidden),[])
  assert.deepEqual(result.mesh.count,[8,12,6])
  const file=path.join(tmp,'read.blend')
  await fs.writeFile(file,await download())
  const check="import bpy; v=bpy.context.view_layer; assert sorted(o.name for o in v.objects if o.hide_get())==['A Background','C Free']; assert not any(o.hide_render or o.hide_viewport for o in v.objects); assert all(len(o.data.polygons)==6 for o in v.objects if o.type=='MESH'); print('HIDE_BATCH_OK')"
  assert.match(run([file,'--python-exit-code','1','--python-expr',check]),/HIDE_BATCH_OK/)
  await post(1,'undo',{})
  assert.deepEqual(await download(),initial)
})

test('object mode Alt+H restores only layer-hidden meshes and does not select revealed locked meshes',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-alt-h-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa','object-reveal-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='C Free',a='A Background',b='B Object Locked',g='E Globally Disabled'
  const s=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(name))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const post=async(revision,op,data,code=200)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object:name,op,data})})
    const out=await res.json();assert.equal(res.status,code,JSON.stringify(out).slice(0,300));return out
  }
  assert.deepEqual(s.objects.filter(o=>o.viewportHidden).map(o=>o.name),[a,b,name])
  const result=await post(0,'object_reveal_hidden',{})
  assert.equal(result.revision,1)
  assert.deepEqual(result.objects.filter(o=>o.hidden).map(o=>o.name),[g])
  assert.deepEqual(result.revealedSelection.sort(),[a,name])
  const bytes=await download()
  await post(1,'object_reveal_hidden',{},422)
  assert.deepEqual(await download(),bytes)
  const file=path.join(tmp,'read.blend');await fs.writeFile(file,bytes)
  const check="import bpy; c=bpy.context; assert sorted(o.name for o in c.visible_objects)==['A Background','B Object Locked','C Free','D Collection Locked']; assert sorted(o.name for o in c.selected_objects)==['A Background','C Free']; assert c.view_layer.objects.active.name=='C Free'; assert not any(o.hide_render for o in c.view_layer.objects); print('REVEAL_NATIVE_OK')"
  assert.match(run([file,'--python-exit-code','1','--python-expr',check]),/REVEAL_NATIVE_OK/)
  await post(1,'undo',{})
  assert.deepEqual(await download(),initial)
})

test('object mode Shift+H keeps the selected mesh while hiding unselected and locked visible meshes',{timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-shift-h-'))
  const app=await start(path.join(tmp,'work'),path.join(root,'qa','object-pick-lock-fixture.blend'))
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true})})
  const name='C Free',hidden=['A Background','B Object Locked','D Collection Locked']
  const s=await(await fetch(app.url+'/api/state?object='+encodeURIComponent(name))).json()
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer())
  const initial=await download()
  const post=async(revision,op,data,code=200)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':s.token},body:JSON.stringify({revision,object:name,op,data})})
    const out=await res.json();assert.equal(res.status,code,JSON.stringify(out).slice(0,300));return out
  }
  await post(0,'object_hide_unselected',{keep:[name,hidden[1]],active:name},422)
  await post(0,'object_hide_unselected',{keep:[name],active:hidden[0]},422)
  assert.deepEqual(await download(),initial)
  const result=await post(0,'object_hide_unselected',{keep:[name],active:name})
  assert.equal(result.revision,1)
  assert.deepEqual(result.objects.filter(o=>o.viewportHidden).map(o=>o.name),hidden)
  assert.deepEqual(result.mesh,s.mesh)
  const file=path.join(tmp,'read.blend');await fs.writeFile(file,await download())
  const check="import bpy; c=bpy.context; assert [o.name for o in c.visible_objects]==['C Free']; assert c.view_layer.objects.active.name=='C Free' and c.object.select_get(); assert not any(o.hide_render or o.hide_viewport for o in c.view_layer.objects); print('HIDE_UNSELECTED_NATIVE_OK')"
  assert.match(run([file,'--python-exit-code','1','--python-expr',check]),/HIDE_UNSELECTED_NATIVE_OK/)
  await post(1,'undo',{})
  assert.deepEqual(await download(),initial)
})

test('Suzanne is a native primitive in both object and edit modes', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-suzanne-'));
  const source=path.join(tmp,'source.blend');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const token=state.token,before=state,object=state.mesh.name;
  const bytes=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=checksum(await bytes());
  async function edit(op,data={},expected=200,target=state.mesh.name){
    const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,revision:state.revision,object:target})});
    const a=await r.json();
    assert.equal(r.status,expected,JSON.stringify(a).slice(0,420));
    if(r.ok) state=a;
  }
  const form={kind:'monkey',at:[3,2,1],rotation:[0,0,0]};
  await edit('primitive',{...form,params:{segments:12}},422);
  assert.equal(checksum(await bytes()),initial);
  await edit('primitive',form);
  assert.deepEqual(state.mesh.count,[507,1005,500]);
  assert.equal(state.objects.length,before.objects.length+1);
  assert.deepEqual(state.mesh.position,form.at);
  assert.deepEqual(state.lastAdd.params,{size:2,uv:true});
  const nativeFile=path.join(tmp,'suzanne.blend');
  const name=state.mesh.name;
  const undoTarget=state.cursor;
  await edit('adjust_primitive',{...form,params:{size:4,uv:false}});
  assert.equal(state.mesh.name,name);
  assert.equal(state.cursor,undoTarget);
  await fs.writeFile(nativeFile,await bytes());
  const output=run([nativeFile,'--python-exit-code','13','--python-expr',
    `import bpy; a=bpy.data.objects[${JSON.stringify(name)}]; bpy.ops.mesh.primitive_monkey_add(size=4,calc_uvs=False,location=(3,2,1)); b=bpy.context.object; assert a!=b; assert [tuple(v.co) for v in a.data.vertices]==[tuple(v.co) for v in b.data.vertices]; assert [tuple(p.vertices) for p in a.data.polygons]==[tuple(p.vertices) for p in b.data.polygons]; assert len(a.data.uv_layers)==0; assert tuple(a.location)==tuple(b.location)`]);
  assert.match(output,/Blender quit/);
  await edit('undo');
  assert.equal(checksum(await bytes()),initial);
  await edit('primitive',{...form,geometryMode:'edit',selectMode:'v'},200,object);
  assert.deepEqual(state.mesh.count,before.mesh.count.map((n,i)=>n+[507,1005,500][i]));
  assert.equal(state.objects.length,before.objects.length);
  assert.equal(state.mesh.name,object);
  assert.equal(state.selected.length,507);
  assert.deepEqual(state.mesh.vertices.slice(0,before.mesh.count[0]),before.mesh.vertices);
  await edit('undo');
  assert.equal(checksum(await bytes()),initial);
});

test('Shift+H plus Alt+H clears pre-existing local eye flags without changing a second view layer', {timeout:120000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-eye-layers-'));
  const fixture=path.join(root,'qa','object-eye-layers-fixture.py');
  const original=path.join(tmp,'source.blend');
  assert.match(run(['--python-exit-code','13','--python',fixture,'--',original]),/LAYER_EYES_OK before/);
  const app=await start(path.join(tmp,'work'),original);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const before=await (await fetch(app.url+'/api/state?object=A')).json();
  async function post(revision,op,data){
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':before.token},body:JSON.stringify({revision,object:'A',op,data})})
    const out=await res.json();assert.equal(res.status,200,JSON.stringify(out).slice(0,300));return out;
  }
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=await download();
  const verify=async phase=>{
    const file=path.join(tmp,phase+'.blend');
    await fs.writeFile(file,await download());
    assert.ok(run([file,'--python-exit-code','13','--python',fixture,'--',phase]).includes('LAYER_EYES_OK '+phase));
  };
  await post(0,'object_hide_unselected',{keep:['A'],active:'A'});
  await verify('hide');
  const hidden=await download();
  const revealed=await post(1,'object_reveal_hidden',{});
  assert.deepEqual(revealed.revealedSelection,['B']);
  await verify('reveal');
  const firstUndo=await post(2,'undo',{});
  assert.deepEqual(await download(),hidden);
  await post(firstUndo.revision,'undo',{});
  assert.deepEqual(await download(),initial);
});

test('default mesh primitive segment counts match Blender native geometry', {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-primitive-defaults-'));
  const source=path.join(tmp,'source.blend');
  run(['--python-exit-code','13','--python',script,'--',source]);
  const app=await start(path.join(tmp,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  let state=await (await fetch(app.url+'/api/state')).json();
  const specs={circle:{vertices:32},uv_sphere:{segments:32,ring_count:16},
    cylinder:{vertices:32},cone:{vertices:32},torus:{major_segments:48,minor_segments:12}};
  const token=state.token;
  const expr=`import bpy, json
ref={}
for k in ${JSON.stringify(Object.keys(specs))}:
    fn=getattr(bpy.ops.mesh,'primitive_'+k+'_add')
    assert fn()=={'FINISHED'}
    mesh=bpy.context.object.data
    ref[k]=[len(mesh.vertices),len(mesh.edges),len(mesh.polygons)]
print('DEFAULTS '+json.dumps(ref))`;
  const native=JSON.parse(run(['--python-exit-code','13','--python-expr',expr]).split('\n').find(x=>x.startsWith('DEFAULTS ')).slice(9));
  for(const [kind,expected] of Object.entries(specs)){
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({revision:state.revision,object:state.mesh.name,op:'primitive',data:{kind}})});
    state=await res.json();
    assert.equal(res.status,200,JSON.stringify(state).slice(0,300));
    assert.deepEqual(state.mesh.count,native[kind],kind);
    for(const [param,val] of Object.entries(expected))assert.equal(state.lastAdd.params[param],val,kind+' '+param);
  }
});

test('parented negative-scale mesh dimensions stay readable but never write', {timeout:120000},async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-parented-dimensions-'));
  const fixture=path.join(root,'qa','dimensions-parented-fixture.py');
  const original=path.join(tmp,'source.blend');
  run(['--python-exit-code','13','--python',fixture,'--',original]);
  const app=await start(path.join(tmp,'work'),original);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const before=await (await fetch(app.url+'/api/state')).json(),m=before.mesh;
  const download=async()=>Buffer.from(await(await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=await download();
  assert.equal(m.name,'Parented Negative Child');
  assert.ok(Math.abs(m.dimensions.raw[0]-Math.sqrt(2.5))<1e-6);
  assert.match(m.dimensionsEditBlock,/父子层级/);
  const r=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':before.token},
    body:JSON.stringify({revision:0,object:m.name,op:'object_dimensions',data:{size:[2.5,...m.dimensions.raw.slice(1)]}})});
  assert.equal(r.status,422);
  assert.match((await r.json()).error,/父子层级/);
  assert.equal((await(await fetch(app.url+'/api/version')).json()).revision,0);
  assert.deepEqual(await download(),initial);
});

test('native Select More/Less uses Face Step without writing the .blend or leaking scratch data', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-region-'));
  const source=path.join(tmp,'grid.blend'), tool=path.join(root,'qa/select-region-fixture.py');
  run(['--python-exit-code','13','--python',tool,'--','make',source]);
  const oracle=JSON.parse(run([source,'--python-exit-code','13','--python',tool,'--','compare'])
    .split('\n').find(line=>line.startsWith('REGION ')).slice(7));
  const app=await start(path.join(tmp,'working'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const state=async()=>await (await fetch(app.url+'/api/state')).json();
  const bytes=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=await state(), original=await bytes();
  const request=(selection,revision=0,overrides={})=>fetch(app.url+'/api/select-region',{
    method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token,...overrides},
    body:JSON.stringify({object:'Region Grid',selection,revision})});
  for(const {mode,kind,seeds,ids} of oracle){
    const res=await request({mode,kind,ids:seeds});
    const got=await res.json();
    assert.equal(res.status,200,JSON.stringify(got));
    assert.deepEqual(got,{ids,mode,kind,object:'Region Grid',revision:0});
  }
  assert.deepEqual(oracle[0].ids,[6,7,8,11,12,13,16,17,18]);
  assert.ok(!oracle[6].ids.includes(15));
  assert.equal((await request({mode:'f',kind:'MORE',ids:[15]})).status,422);
  assert.equal((await request({mode:'v',kind:'MORE',ids:[0,0]})).status,422);
  assert.equal((await request({mode:'v',kind:'MORE',ids:[12]},1)).status,409);
  assert.equal((await request({mode:'v',kind:'MORE',ids:[12]},0,{origin:'https://example.com'})).status,403);
  assert.deepEqual(await bytes(),original);
  const remain=await state();
  assert.equal(remain.revision,0);
  assert.deepEqual(remain.objects,initial.objects);
  assert.deepEqual(remain.mesh,initial.mesh);
});

test('native Select Sharp Edges matches Blender 30° default and leaves storage unchanged', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-sharp-'));
  const source=path.join(tmp,'sharp.blend'), tool=path.join(root,'qa/select-sharp-fixture.py');
  run(['--python-exit-code','13','--python',tool,'--','make',source]);
  const oracle=JSON.parse(run([source,'--python-exit-code','13','--python',tool,'--','compare'])
    .split('\n').find(line=>line.startsWith('SHARP ')).slice(6));
  const seededOutput=run([source,'--python-exit-code','13','--python',tool,'--','seeded']).split('\n');
  const seed=Number(seededOutput.find(line=>line.startsWith('SEED ')).slice(5));
  const seeded=JSON.parse(seededOutput.find(line=>line.startsWith('SHARP ')).slice(6));
  const app=await start(path.join(tmp,'working'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const state=async()=>await (await fetch(app.url+'/api/state')).json();
  const bytes=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const initial=await state(), original=await bytes();
  const request=(selection,revision=0)=>fetch(app.url+'/api/select-region',{
    method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
    body:JSON.stringify({object:'Sharp fixture',selection,revision})});
  const res=await request({mode:'e',kind:'SHARP',ids:[]});
  const got=await res.json();
  assert.equal(res.status,200,JSON.stringify(got));
  assert.deepEqual(got,{ids:oracle,mode:'e',kind:'SHARP',object:'Sharp fixture',revision:0});
  assert.equal((await request({mode:'f',kind:'SHARP',ids:[]})).status,422);
  const withSelection=await request({mode:'e',kind:'SHARP',ids:[seed]});
  assert.equal(withSelection.status,200);
  assert.deepEqual((await withSelection.json()).ids,seeded);
  assert.equal((await request({mode:'e',kind:'SHARP',ids:[seed,seed]})).status,422);
  assert.equal((await request({mode:'e',kind:'SHARP',ids:[]},1)).status,409);
  assert.deepEqual(await bytes(),original);
  assert.deepEqual((await state()).mesh,initial.mesh);
});

test('custom sharp threshold matches native folds and reuses the original edge seed', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-sharp-angle-'));
  const source=path.join(tmp,'angles.blend'), tool=path.join(root,'qa/select-sharp-angle-fixture.py');
  run(['--python-exit-code','13','--python',tool,'--','make',source]);
  const oracle=JSON.parse(run([source,'--python-exit-code','13','--python',tool,'--','compare'])
    .split('\n').find(line=>line.startsWith('ANGLE ')).slice(6));
  const app=await start(path.join(tmp,'working'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const read=async path=>await fetch(app.url+path);
  const initial=await (await read('/api/state')).json(), original=await (await read('/api/download')).arrayBuffer();
  const request=(angle,revision=0)=>fetch(app.url+'/api/select-region',{
    method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
    body:JSON.stringify({object:'Angle Bench',selection:{mode:'e',kind:'SHARP',ids:oracle.seeds,angle},revision})});
  for (const {angle,ids} of oracle.rows) {
    const res=await request(angle), data=await res.json();
    assert.equal(res.status,200,JSON.stringify(data)); assert.deepEqual(data.ids,ids);
  }
  for (const bad of [0,181,'30',null])assert.equal((await request(bad)).status,422);
  assert.equal((await request(75,1)).status,409);
  assert.deepEqual(await (await read('/api/download')).arrayBuffer(),original);
  assert.equal((await (await read('/api/state')).json()).revision,0);
});

test('native Mirror Selection swaps vertex edge and face seeds over the local X plane, without writing', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-select-mirror-'));
  const source=path.join(tmp,'mirrored.blend'), tool=path.join(root,'qa/select-mirror-fixture.py');
  run(['--python-exit-code','13','--python',tool,'--','make-rotated',source]);
  const oracle=JSON.parse(run([source,'--python-exit-code','13','--python',tool,'--','compare'])
    .split('\n').find(line=>line.startsWith('MIRROR ')).slice(7));
  assert.deepEqual(oracle.map(x=>x.ids),[[3],[0],[12],[],[],[0,3],[4],[1],[]]);
  const app=await start(path.join(tmp,'working'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const read=async path=>await fetch(app.url+path);
  const initial=await (await read('/api/state')).json(), original=await (await read('/api/download')).arrayBuffer();
  const select=(mode,ids,revision=0)=>fetch(app.url+'/api/select-region',{
    method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
    body:JSON.stringify({object:'Mirror pair',selection:{mode,kind:'MIRROR',ids},revision})});
  for(const {mode,seeds,ids} of oracle){
    const res=await select(mode,seeds), result=await res.json();
    assert.equal(res.status,200,JSON.stringify(result));
    assert.deepEqual(result,{object:'Mirror pair',mode,kind:'MIRROR',ids,revision:0});
  }
  assert.equal((await select('v',[9])).status,422);
  assert.equal((await select('v',[])).status,422);
  assert.equal((await select('v',[0],1)).status,409);
  assert.deepEqual(await (await read('/api/download')).arrayBuffer(),original);
  assert.deepEqual((await (await read('/api/state')).json()).mesh,initial.mesh);
});

test('Mirror Selection axes and Extend match native Blender across all domains without writing', {timeout:90000}, async t=>{
  const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-select-mirror-axes-'));
  const source=path.join(tmp,'mirrored.blend'), tool=path.join(root,'qa/select-mirror-fixture.py');
  run(['--python-exit-code','13','--python',tool,'--','make-axes-rotated',source]);
  const oracle=JSON.parse(run([source,'--python-exit-code','13','--python',tool,'--','compare-axes'])
    .split('\n').find(line=>line.startsWith('MIRROR ')).slice(7));
  assert.deepEqual(oracle.slice(0,4).map(x=>x.ids),[[3],[0,3],[6],[0,6]]);
  assert.deepEqual(oracle.slice(8,10).map(x=>x.ids),[[13],[12,13]]);
  const app=await start(path.join(tmp,'working'),source);
  t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
  const read=async path=>await fetch(app.url+path);
  const initial=await (await read('/api/state')).json(), original=await (await read('/api/download')).arrayBuffer();
  const select=(selection,revision=0)=>fetch(app.url+'/api/select-region',{
    method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':initial.token},
    body:JSON.stringify({object:'Mirror pair',selection:{mode:'v',kind:'MIRROR',ids:[0],...selection},revision})});
  for(const {mode,seeds,ids,axes,extend} of oracle){
    const res=await select({mode,ids:seeds,axes,extend}), result=await res.json();
    assert.equal(res.status,200,JSON.stringify(result));
    assert.deepEqual(result,{object:'Mirror pair',mode,kind:'MIRROR',ids,revision:0});
  }
  for(const options of [{axes:[]},{axes:'X'},{axes:['X','X']},{axes:['x']},{axes:[['X']]},{extend:1},{extend:'false'}]){
    assert.equal((await select(options)).status,422);
  }
  assert.equal((await select({axes:['Y']},1)).status,409);
  assert.deepEqual(await (await read('/api/download')).arrayBuffer(),original);
  assert.deepEqual((await (await read('/api/state')).json()).mesh,initial.mesh);
});

test('opening a saved hidden cutter validates selectability without changing render or Boolean result', {timeout:90000}, async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-cutter-open-'));
 const source=path.join(tmp,'source.blend'), fixture=path.join(root,'qa/bool-linked-double-hole.blend');
 run([fixture,'--python-exit-code','13','--python-expr',
  `import bpy; b=bpy.data.objects['Plain_Cutter']; q=b.copy(); q.data=b.data.copy(); q.name='Locked_Cutter'; bpy.context.collection.objects.link(q); q.hide_select=True; q.hide_set(True); bpy.ops.wm.save_as_mainfile(filepath=${JSON.stringify(source)})`]);
 const app=await start(path.join(tmp,'working'),source);
 t.after(async()=>{await app.close();await fs.rm(tmp,{recursive:true,force:true});});
 const object='Open_Base', read=async p=>await fetch(app.url+p);
 const state=async n=>(await (await read('/api/state?object='+encodeURIComponent(n))).json());
 const base=await state(object), original=await (await read('/api/download')).arrayBuffer();
 const post=async (op,data,revision,expected)=>{
  const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':base.token},body:JSON.stringify({op,object,revision,data})});
  const value=await res.json(); assert.equal(res.status,expected,JSON.stringify(value).slice(0,600)); return value;
 };
 await post('visibility',{target:'Locked_Cutter',hidden:false,requireSelectable:true},0,422);
 assert.deepEqual(await (await read('/api/download')).arrayBuffer(),original);
 assert.equal((await state(object)).objects.find(o=>o.name==='Locked_Cutter').viewportHidden,true);
 const next=await post('visibility',{target:'Plain_Cutter',hidden:false,requireSelectable:true},0,200);
 assert.equal(next.revision,1);
 const cutter=next.objects.find(o=>o.name==='Plain_Cutter');
 assert.deepEqual([cutter.hidden,cutter.selectableInView,cutter.renderHidden],[false,true,true]);
 assert.deepEqual(next.mesh.vertices,base.mesh.vertices);
 assert.deepEqual(next.mesh.modifierInfo,base.mesh.modifierInfo);
 assert.deepEqual(next.mesh.evaluated,base.mesh.evaluated);
 const selected=await state('Plain_Cutter');
 assert.equal(selected.revision,1); assert.deepEqual(selected.mesh.count,[16,24,12]);
 await post('undo',{},1,200);
 assert.deepEqual(await (await read('/api/download')).arrayBuffer(),original);
});

test('limited dissolve validates native angle and protected boundaries, saves and undoes atomically',{timeout:120000},async t=>{
  const probe=path.join(root,'test/modules/mesh-07/native-limited.py');
  assert.match(run(['--python-exit-code','13','--python',probe]),/9 passed/);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-limited-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',probe,'--',source,'material']);
  const original=await fs.readFile(source);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const read=async()=>await (await fetch(app.url+'/api/state')).json();
  const s=await read();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const before=await download();
  const post=async(body,code)=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({object:s.mesh.name,revision:s.revision,...body})});
    const out=await response.json();assert.equal(response.status,code,JSON.stringify(out).slice(0,300));return out;
  };
  assert.deepEqual(s.mesh.count,[8,10,3]);
  for(const data of [{mode:'e',ids:[0,1],angle:5},{mode:'f',ids:[0,1,2],angle:181},{mode:'f',ids:[0,1,2],angle:5}]){
    await post({op:'limited_dissolve',data},422);
    assert.equal((await read()).revision,0);
    assert.deepEqual(await download(),before);
  }
  const data={mode:'f',ids:[0,1,2],angle:60};
  await post({op:'limited_dissolve',data,revision:9},409);
  const written=await post({op:'limited_dissolve',data},200);
  assert.equal(written.revision,1);
  assert.deepEqual(written.mesh.count,[6,7,2]);
  const result=path.join(dir,'result.blend');
  await fs.writeFile(result,await download());
  run([result,'--python-exit-code','13','--python-expr',
    'import bpy; m=bpy.data.objects["Fold Strip"].data; assert (len(m.vertices),len(m.edges),len(m.polygons))==(6,7,2); assert sorted(p.material_index for p in m.polygons)==[0,1]']);
  await post({op:'undo',revision:1,data:{}},200);
  assert.deepEqual(await download(),before);
  assert.deepEqual(await fs.readFile(source),original);
});

test('dissolve vertices follows Blender defaults and publishes an undoable edit',{timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-dissolve-vertices-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python-expr',
    `import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); m=bpy.data.meshes.new('Boundary'); m.from_pydata([(0,0,0),(1,0,0),(2,0,0),(2,1,0),(0,1,0)],[],[(0,1,2,3,4)]); o=bpy.data.objects.new('Boundary',m); bpy.context.collection.objects.link(o); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.wm.save_as_mainfile(filepath=${JSON.stringify(source)})`]);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const state=async()=>await (await fetch(app.url+'/api/state')).json();
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const s=await state(), before=await download();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const post=async (op, data, revision, expected)=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:'Boundary',revision,data})});
    const body=await response.json();
    assert.equal(response.status,expected,JSON.stringify(body).slice(0,500));return body;
  };
  for(const data of [{mode:'e',ids:[1]},{mode:'v',ids:[]},{mode:'v',ids:[99]}]){
    await post('dissolve_vertices',data,0,422);
    assert.equal((await state()).revision,0);
    assert.deepEqual(await download(),before);
  }
  await post('dissolve_vertices',{mode:'v',ids:[1]},2,409);
  const written=await post('dissolve_vertices',{mode:'v',ids:[1]},0,200);
  assert.deepEqual(written.mesh.count,[4,4,1]);assert.equal(written.revision,1);
  const result=path.join(dir,'result.blend');
  await fs.writeFile(result,await download());
  run([result,'--python-exit-code','13','--python-expr',
    'import bpy; m=bpy.data.objects["Boundary"].data; assert (len(m.vertices),len(m.edges),len(m.polygons))==(4,4,1); assert (1.0,0.0,0.0) not in [tuple(v.co) for v in m.vertices]']);
  await post('undo',{},1,200);
  assert.deepEqual(await download(),before);
});

test('connect vertex path splits across two faces without changing material regions or planar UV',{timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-connect-vertex-path-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mesh-09/path-fixture.py'),'--',source]);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const state=async()=>await (await fetch(app.url+'/api/state')).json();
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const s=await state(), before=await download();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const post=async (op,data,revision,expected)=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:s.mesh.name,revision,data})});
    const body=await response.json();
    assert.equal(response.status,expected,JSON.stringify(body).slice(0,600));return body;
  };
  for(const data of [{mode:'e',ids:[0,5]},{mode:'v',ids:[0,1]},{mode:'v',ids:[0,0]},{mode:'v',ids:[0,1,5]}]){
    await post('connect_vertex_path',data,0,422);
    assert.equal((await state()).revision,0);
    assert.deepEqual(await download(),before);
  }
  const edit={mode:'v',ids:[0,5]};
  await post('connect_vertex_path',edit,3,409);
  const written=await post('connect_vertex_path',edit,0,200);
  assert.deepEqual(written.mesh.count,[7,10,4]);
  assert.equal(written.revision,1);
  const result=path.join(dir,'result.blend');
  await fs.writeFile(result,await download());
  run([result,'--python-exit-code','13','--python-expr',
    'import bpy; m=bpy.data.objects["Path Strip"].data; assert (len(m.vertices),len(m.edges),len(m.polygons))==(7,10,4); assert (1,0.5,0) in [tuple(v.co) for v in m.vertices]; assert sorted(f.material_index for f in m.polygons)==[0,0,1,1]; assert all(abs(m.uv_layers.active.data[l.index].uv.x-m.vertices[l.vertex_index].co.x/2)<1e-6 and abs(m.uv_layers.active.data[l.index].uv.y-m.vertices[l.vertex_index].co.y)<1e-6 for l in m.loops)']);
  await post('undo',{},1,200);
  assert.deepEqual(await download(),before);
});

test('limited dissolve preview uses the native transaction without writing until confirmation',{timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-limited-preview-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mesh-07/native-limited.py'),'--',source]);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const state=async()=>await (await fetch(app.url+'/api/state')).json();
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer());
  const s=await state(), before=await download();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const post=async (path,body,expected)=>{
    const response=await fetch(app.url+path,{method:'POST',headers,body:JSON.stringify(body)});
    const result=await response.json();
    assert.equal(response.status,expected,JSON.stringify(result).slice(0,600)); return result;
  };
  const preview=(angle,sequence,revision=0,expected=200)=>post('/api/preview-limited-dissolve',
    {object:s.mesh.name,revision,sequence,dissolve:{mode:'f',ids:[0,1,2],angle}},expected);
  const p5=await preview(5,1);
  const p60=await preview(60,2);
  assert.deepEqual([p5.sequence,p5.revision,p5.angle,p5.before,p5.after],[1,0,5,[8,10,3],[6,7,2]]);
  assert.deepEqual([p60.sequence,p60.revision,p60.angle,p60.after],[2,0,60,[4,4,1]]);
  assert.ok(p60.removedCount>p5.removedCount&&p60.removed.length===p60.removedCount&&!p60.markersTruncated);
  await preview(181,3,0,422);
  await preview(60,4,4,409);
  assert.equal((await state()).revision,0);
  assert.deepEqual(await download(),before);
  const written=await post('/api/edit',{op:'limited_dissolve',object:s.mesh.name,revision:0,data:{mode:'f',ids:[0,1,2],angle:60}},200);
  assert.equal(written.revision,1);
  assert.deepEqual(written.mesh.count,p60.after);
  await preview(60,5,0,409);
  await post('/api/edit',{op:'undo',object:s.mesh.name,revision:1,data:{}},200);
  assert.deepEqual(await download(),before);
});

test('native solidify edits only the named modifier and preserves the base and undo bytes',{timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-solidify-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mod-04/fixture.py'),'--',source,'with-existing']);
  const original=await fs.readFile(source);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const s=await (await fetch(app.url+'/api/state')).json();
  const download=async()=>{
    const response=await fetch(app.url+'/api/download');
    assert.equal(response.status,200);return Buffer.from(await response.arrayBuffer());
  };
  const before=await download();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const post=async (data,revision,expected,op='solidify')=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:s.mesh.name,revision,data})});
    const body=await response.json();
    assert.equal(response.status,expected,JSON.stringify(body).slice(0,600));return body;
  };
  const add={method:'add'};
  await post(add,2,409);
  await post({...add,thickness:1},0,422);
  assert.deepEqual(await download(),before);
  let r=await post(add,0,200);
  const snapshot=(mesh)=>[mesh.vertices.length,mesh.edges.length,mesh.faces.length];
  const close=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-6);
  assert.deepEqual(r.mesh.count,[4,4,1]);
  assert.deepEqual(snapshot(r.mesh.evaluated),[8,12,6]);
  const m=r.mesh.modifierInfo.at(-1);
  assert.equal(m.name,'Web Solidify');close(m.solidify.thickness,.01);
  assert.deepEqual([m.solidify.offset,m.solidify.rim,m.showViewport],[-1,true,true]);
  const update=(settings,modifier=m.name)=>({method:'update',modifier,settings});
  const afterAdd=await download();
  for(const invalid of [update({thickness:1,offset:2}),update({thickness:true}),
    update({rim:0}),update({thickness:.01}),update({offset:0},'Keep Array'),update({offset:0},'Missing')]){
    await post(invalid,1,422);assert.deepEqual(await download(),afterAdd);
  }
  r=await post(update({thickness:-.2,offset:0,rim:false}),1,200);
  assert.deepEqual(r.mesh.count,[4,4,1]);
  assert.deepEqual(snapshot(r.mesh.evaluated),[8,8,2]);
  close(r.mesh.modifierInfo[1].solidify.thickness,.125);
  assert.equal(r.mesh.modifierInfo[1].showViewport,false);
  const result=path.join(dir,'result.blend');
  const signed=await download();
  await fs.writeFile(result,signed);
  run([result,'--python-exit-code','13','--python-expr',
    'import bpy; o=bpy.data.objects["Solidify Plane"]; assert (len(o.data.vertices),len(o.data.edges),len(o.data.polygons))==(4,4,1); a,k,m=o.modifiers; assert a.count==3 and not a.show_viewport and not a.show_render; assert k.thickness==.125 and not k.show_viewport and not k.show_render; assert m.type=="SOLIDIFY" and abs(m.thickness+.2)<1e-6 and m.offset==0 and not m.use_rim; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; assert (len(e.vertices),len(e.edges),len(e.polygons))==(8,8,2); assert sorted(set(round(v.co.z,6) for v in e.vertices))==[-.1,.1]']);
  r=await post(update({showViewport:false}),2,200);
  assert.deepEqual(snapshot(r.mesh.evaluated),[4,4,1]);
  await post({},3,200,'undo');
  assert.deepEqual(await download(),signed);
  await post({},4,200,'undo');
  assert.deepEqual(await download(),afterAdd);
  await post({},5,200,'undo');
  assert.deepEqual(await download(),before);
  assert.deepEqual(await fs.readFile(source),original);
});

test('native bevel modifier edits designated amount types without applying the original mesh',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-bevel-stack-'));
  const source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mod-05/fixture.py'),'--',source,'mixed']);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const s=await (await fetch(app.url+'/api/state')).json();
  const headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const download=async()=>{const r=await fetch(app.url+'/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer());};
  const before=await download(),original=await fs.readFile(source);
  const post=async (data,revision,expected,op='bevel_modifier')=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:s.mesh.name,revision,data})});
    const body=await response.json();assert.equal(response.status,expected,JSON.stringify(body).slice(0,450));return body;
  };
  const update=(modifier,settings)=>({method:'update',modifier,settings});
  const existing=s.mesh.modifierInfo.map(m=>m.bevel);
  assert.deepEqual(existing.map(m=>m.offsetType),['PERCENT','OFFSET']);
  assert.equal(existing[0].width,12);
  assert.ok(Math.abs(existing[1].width-.2)<1e-6);
  for(const data of [update('Keep Percent',{width:101}),update('Keep Percent',{width:25,segments:13}),
    update('Keep Percent',{width:12}),update('Missing',{width:.1}),{method:'add'}]){
    await post(data,0,422);assert.deepEqual(await download(),before);
  }
  await post(update('Keep Percent',{width:25}),3,409);
  const changed=await post(update('Keep Percent',{width:25}),0,200);
  assert.equal(changed.mesh.modifierInfo[0].bevel.width,25);
  assert.deepEqual(changed.mesh.modifierInfo[1].bevel,existing[1]);
  const r1=await download();
  const r2=await post(update('Visible Offset',{segments:3,clampOverlap:false}),1,200);
  const ev=r2.mesh.evaluated;
  assert.deepEqual(r2.mesh.count,[8,12,6]);
  assert.deepEqual([ev.vertices.length,ev.edges.length,ev.faces.length],[96,192,98]);
  const archive=path.join(dir,'reopen.blend');
  await fs.writeFile(archive,await download());
  run([archive,'--python-exit-code','13','--python-expr',
    'import bpy; o=bpy.data.objects["Bevel Workpiece"]; a,b=o.modifiers; assert (len(o.data.vertices),len(o.data.edges),len(o.data.polygons))==(8,12,6); assert a.offset_type=="PERCENT" and a.width_pct==25 and a.segments==1 and not a.show_viewport and not a.show_render; assert b.offset_type=="OFFSET" and abs(b.width-.2)<1e-6 and b.segments==3 and b.limit_method=="ANGLE" and not b.use_clamp_overlap']);
  await post({},2,200,'undo'); assert.deepEqual(await download(),r1);
  await post({},3,200,'undo'); assert.deepEqual(await download(),before);
  assert.deepEqual(await fs.readFile(source),original);
});

test('native array modifier publishes evaluated copies and fences cumulative budgets',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-array-stack-')),source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mod-06/fixture.py'),'--',source,'wide']);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const read=async()=>await (await fetch(app.url+'/api/state')).json();
  const s=await read(), headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const download=async()=>{const r=await fetch(app.url+'/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer());};
  const post=async (data,revision,expected,op='array_modifier')=>{
    const response=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:s.mesh.name,revision,data})});
    const body=await response.json();assert.equal(response.status,expected,JSON.stringify(body).slice(0,430));return body;
  };
  const before=await download(),original=await fs.readFile(source);
  const counts=m=>[m.vertices.length,m.edges.length,m.faces.length];
  const update=(modifier,settings)=>({method:'update',modifier,settings});
  const add={method:'add'};
  assert.deepEqual(s.mesh.count,[40,60,30]);
  const r1=await post(add,0,200), first=r1.configuredArray??r1.mesh.modifierInfo[0].name;
  assert.deepEqual(counts(r1.mesh.evaluated),[80,120,60]);
  const r2=await post(update(first,{count:3,useConstantOffset:true,constantOffset:[1,0,0]}),1,200);
  assert.deepEqual(r2.mesh.count,[40,60,30]);
  assert.deepEqual(counts(r2.mesh.evaluated),[120,180,90]);
  const xs=r2.mesh.evaluated.vertices.map(v=>v[0]);
  assert.deepEqual([Math.min(...xs),Math.max(...xs)],[-1,7]);
  assert.equal(r2.mesh.matrix[0],2);
  const bytes2=await download(), archive=path.join(dir,'reopen.blend');
  await fs.writeFile(archive,bytes2);
  run([archive,'--python-exit-code','13','--python-expr',
    'import bpy; o=bpy.data.objects["Array Workpiece"]; a=o.modifiers[0]; assert a.type=="ARRAY" and a.count==3 and a.use_relative_offset and a.use_constant_offset and len(o.data.edges)==60; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; assert len(e.edges)==180; assert min((o.matrix_world@v.co).x for v in e.vertices)==-2 and max((o.matrix_world@v.co).x for v in e.vertices)==14']);
  const r3=await post(add,2,200), second=r3.mesh.modifierInfo[1].name;
  const r4=await post(update(first,{count:32}),3,200);
  assert.deepEqual(counts(r4.mesh.evaluated),[2560,3840,1920]);
  const bytes4=await download();
  for(const patch of [{count:32},{count:3,constantOffset:[1,2]}, {count:2}]){
    const invalid=await post(update(second,patch),4,422);
    if(patch.count===32)assert.match(JSON.stringify(invalid),/上限/);
    assert.equal((await read()).revision,4);assert.deepEqual(await download(),bytes4);
  }
  await post({},4,200,'undo');
  await post({},5,200,'undo');assert.deepEqual(await download(),bytes2);
  await post({},6,200,'undo');await post({},7,200,'undo');
  assert.deepEqual(await download(),before);assert.deepEqual(await fs.readFile(source),original);
});

test('native subdivision modifier keeps the cage and bounds stacked viewport levels',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-subdivision-stack-')),source=path.join(dir,'source.blend');
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mod-07/fixture.py'),'--',source]);
  const app=await start(path.join(dir,'work'),source);
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true});});
  const read=async()=>await (await fetch(app.url+'/api/state')).json();
  const s=await read(),headers={origin:app.url,'content-type':'application/json','x-modeler-token':s.token};
  const download=async()=>{const r=await fetch(app.url+'/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer());};
  const post=async(data,revision,status,op='subdivision_modifier')=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers,body:JSON.stringify({op,object:s.mesh.name,revision,data})});
    const body=await res.json();assert.equal(res.status,status,JSON.stringify(body).slice(0,410));return body;
  };
  const before=await download(), original=await fs.readFile(source), add={method:'add'};
  const patch=(modifier,settings)=>({method:'update',modifier,settings});
  const counts=e=>[e.vertices.length,e.edges.length,e.faces.length];
  const r1=await post(add,0,200), a=r1.mesh.modifierInfo[0].name;
  assert.deepEqual(counts(r1.mesh.evaluated),[26,48,24]);
  assert.deepEqual(r1.mesh.modifierInfo[0].subdivision,{algorithm:'CATMULL_CLARK',levels:1,renderLevels:2});
  const r2=await post(patch(a,{levels:2}),1,200);
  assert.deepEqual(counts(r2.mesh.evaluated),[98,192,96]);
  assert.ok(Math.max(...r2.mesh.evaluated.vertices.map(v=>v[0]))<.9);
  const r3=await post(patch(a,{algorithm:'SIMPLE'}),2,200);
  assert.deepEqual(counts(r3.mesh.evaluated),[98,192,96]);
  assert.ok(Math.abs(Math.max(...r3.mesh.evaluated.vertices.map(v=>v[0]))-1)<1e-6);
  assert.deepEqual(r3.mesh.count,[8,12,6]);
  const bytes3=await download(),archive=path.join(dir,'witness.blend');
  await fs.writeFile(archive,bytes3);
  run([archive,'--python-exit-code','13','--python-expr',
    'import bpy; o=bpy.data.objects["Subdivision Workpiece"]; a=o.modifiers[0]; assert a.type=="SUBSURF" and a.subdivision_type=="SIMPLE" and a.levels==2 and a.render_levels==2; assert len(o.data.polygons)==6 and len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)==96']);
  await post(patch(a,{levels:3}),3,200);
  const r5=await post(add,4,200),b=r5.mesh.modifierInfo[1].name;
  assert.deepEqual(counts(r5.mesh.evaluated),[1538,3072,1536]);
  const beforeReject=await download();
  for(const invalid of [patch(b,{levels:3}),patch(b,{levels:4}),patch(b,{renderLevels:1}),patch(b,{levels:1}),add]){
    const denied=await post(invalid,5,422);
    if(invalid.settings?.levels===3)assert.match(JSON.stringify(denied),/上限/);
    assert.deepEqual(await download(),beforeReject);assert.equal((await read()).revision,5);
  }
  await post({},5,200,'undo');await post({},6,200,'undo');assert.deepEqual(await download(),bytes3);
  for(let rev=7;rev<10;rev++)await post({},rev,200,'undo');
  assert.deepEqual(await download(),before);assert.deepEqual(await fs.readFile(source),original);
});

test('native triangulate modifier changes topology without rewriting the cage',{timeout:120000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-triangulate-test-'))
  const src=path.join(dir,'reference.blend')
  run(['--python-exit-code','13','--python',path.join(root,'test/modules/mod-08/fixture.py'),'--',src])
  const app=await start(path.join(dir,'project'),src)
  t.after(async()=>{await app.close();await fs.rm(dir,{recursive:true,force:true})})
  const read=async()=>await (await fetch(app.url+'/api/state')).json()
  const download=async()=>Buffer.from(await (await fetch(app.url+'/api/download')).arrayBuffer())
  let state=await read()
  const token=state.token, object='Triangulate Workpiece'
  const cage=structuredClone({vertices:state.mesh.vertices,edges:state.mesh.edges,faces:state.mesh.faces})
  const archive=await download()
  const post=async(op,data,status=200,target=object)=>{
    const res=await fetch(app.url+'/api/edit',{method:'POST',headers:{origin:app.url,'content-type':'application/json','x-modeler-token':token},
      body:JSON.stringify({op,data,object:target,revision:state.revision})})
    const out=await res.json()
    assert.equal(res.status,status,JSON.stringify(out).slice(0,400))
    if(status===200)state=out
    return out
  }
  const command=(data,status,target)=>post('triangulate_modifier',data,status,target)
  await command({method:'add'},422,'Triangulate Budget')
  assert.deepEqual(await download(),archive)
  await command({method:'add'})
  const mod=state.mesh.modifierInfo.find(m=>m.kind==='TRIANGULATE')
  assert.deepEqual(mod.triangulate,{quadMethod:'SHORTEST_DIAGONAL',ngonMethod:'BEAUTY',minVertices:4})
  assert.deepEqual([state.mesh.evaluated.vertices.length,state.mesh.evaluated.edges.length,state.mesh.evaluated.faces.length],[9,12,5])
  const afterAdd=await download()
  const update=(settings,status)=>command({method:'update',modifier:mod.name,settings},status)
  const hasEdge=(a,b)=>state.mesh.evaluated.edges.some(edge=>edge.includes(a)&&edge.includes(b))
  await update({quadMethod:'FIXED'})
  assert.equal(hasEdge(0,2),true);assert.equal(hasEdge(1,3),false)
  await update({quadMethod:'FIXED_ALTERNATE'})
  assert.equal(hasEdge(0,2),false);assert.equal(hasEdge(1,3),true)
  await update({minVertices:5,ngonMethod:'CLIP'})
  assert.deepEqual([state.mesh.evaluated.vertices.length,state.mesh.evaluated.edges.length,state.mesh.evaluated.faces.length],[9,11,4])
  assert.deepEqual({vertices:state.mesh.vertices,edges:state.mesh.edges,faces:state.mesh.faces},cage)
  const native=path.join(dir,'saved.blend'), good=await download(), revision=state.revision
  await fs.writeFile(native,good)
  const report=run([native,'--python-exit-code','13','--python-expr',
    "import bpy; o=bpy.data.objects['Triangulate Workpiece']; m=o.modifiers[0]; assert (m.quad_method,m.ngon_method,m.min_vertices,m.show_render)==('FIXED_ALTERNATE','CLIP',5,True); assert sorted(p.loop_total for p in o.data.polygons)==[4,5]; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; assert sorted(p.loop_total for p in e.polygons)==[3,3,3,4]; print('MOD08_NATIVE_REOPEN')"])
  assert.match(report,/MOD08_NATIVE_REOPEN/)
  await update({minVertices:5},422)
  await update({minVertices:true,quadMethod:'BEAUTY'},422)
  await update({showRender:false},422)
  await command({method:'add'},422)
  assert.equal((await read()).revision,revision)
  assert.deepEqual(await download(),good)
  await update({showViewport:false})
  assert.equal(state.mesh.modifierInfo.find(m=>m.name===mod.name).showViewport,false)
  assert.equal(state.mesh.evaluated,null)
  await post('undo',{})
  assert.deepEqual(await download(),good)
  for(let i=0;i<3;i++)await post('undo',{})
  assert.deepEqual(await download(),afterAdd)
  await post('undo',{})
  assert.deepEqual(await download(),archive)
})

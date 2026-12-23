import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import fs from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const TARGET='MAT11 original exclusive Material target';
const PEER='MAT11 unchanged peer mesh';
const CONTROL='MAT11 originally active third object';
const RECIPIENT='MAT11 catalogue recipient independent mesh';
const OLD=' 旧美术 e\u0301 原名 🌿 ';
const UNICODE='青'.repeat(21);
const COLLIDE_U='昊'.repeat(21);
const COMPOSED='Café';
const DECOMPOSED='Cafe\u0301';
const LINKED_NAME='MAT11 exact linked name already exists';
const LOCAL_NAME='MAT11 unused local existing material';
const SHARED='MAT11 Material used by independent mesh';
const SHARED_PEER='MAT11 additional owner of shared Material';
const SHARED_DATA='MAT11 shared mesh with single Material user';
const SHARED_DATA_PEER='MAT11 additional shared Mesh object';
const DUP='MAT11 same ID repeated in two DATA slots';
const FAKE='MAT11 preexisting fake user';
const LINKED='MAT11 target actual linked Material ID';
const OVERRIDDEN='MAT11 target actual library override Material';
const APPENDED='MAT11 target local material with weak append origin';
const ASSET='MAT11 target actual asset marker';
const OBJECT_LINK='MAT11 target active Object-only material';
const EMPTY_SLOT='MAT11 target active empty slot';
const NO_SLOTS='MAT11 target no slot';
const DOT_NAME='MAT11 target native dot-prefixed Material';
const COLOR_MISMATCH='MAT11 display and Principled differ';
const EXTRA_NODE='MAT11 additional disconnected shader node';
const HIDDEN='MAT11 hidden original object';
const HIDDEN_FACE='MAT11 hidden original face';
const LOCKED='MAT11 visible but selectable collection false';
const MODIFIED='MAT11 original existing modifier';
const KEYED='MAT11 original existing shape keys';
const UV='Authoritative native active UV';
const prefix='MAT11_NATIVE ';
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const fixture=fileURLToPath(new URL('./fixture.py',import.meta.url));
const names=[TARGET,PEER,RECIPIENT,CONTROL,SHARED,SHARED_PEER,SHARED_DATA,SHARED_DATA_PEER,DUP,FAKE,LINKED,OVERRIDDEN,APPENDED,
  ASSET,OBJECT_LINK,EMPTY_SLOT,NO_SLOTS,DOT_NAME,COLOR_MISMATCH,EXTRA_NODE,HIDDEN,HIDDEN_FACE,LOCKED,MODIFIED,KEYED];
const command=(index=1,fromName=OLD,newName=UNICODE)=>({index,fromName,newName});
const encoded=id=>JSON.stringify(id);
function findMaterial(proj,id){
  const found=proj.materials.filter(m=>encoded(m.id)===encoded(id));
  assert.equal(found.length,1,encoded(id));
  return found[0];
}
function sortMaterials(a,b){
  for(let i=0;i<3;i++){
    const x=a.id[i]??'', y=b.id[i]??'';
    if(x<y)return -1;
    if(x>y)return 1;
  }
  return 0;
}
function faceColors(mesh){
  const {palette,faceColor,block}=mesh.materialColors;assert.equal(block,null);
  return faceColor.map(i=>i===-1?null:palette[i]);
}

async function harness(t,scenario=null){
  assert.ok(existsSync(path.join(root,'server/index.mjs')),root);
  const dir=await fs.mkdtemp(path.join(tmpdir(),'blender-mat11-'));
  const work=path.join(dir,'work'),journal=path.join(work,'history.json');
  const source=path.join(dir,'source.blend'),saved=path.join(dir,'inspection.blend'),prior=path.join(dir,'prior.blend');
  const library=path.join(dir,'mat11-external.blend');
  const bin=process.env.BLENDER_BIN||'blender';
  const env={...process.env,MODELER_DATA:work,BLEND_SOURCE:source,BLENDER_BIN:bin,
    PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')};
  const native=(load,args)=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...load,
    '--python-exit-code','13','--python',fixture,'--',...args],{env,encoding:'utf8',timeout:45000,maxBuffer:4*1024*1024});
  const witness=(file,...args)=>{
    const log=native([file],args);
    const line=log.split('\n').find(s=>s.startsWith(prefix));
    assert.ok(line,log);
    return JSON.parse(line.slice(prefix.length));
  };
  let child,done;
  t.after(async()=>{
    if(child&&child.exitCode===null&&child.signalCode===null)child.kill();
    if(done)await done;
    await fs.rm(dir,{recursive:true,force:true});
  });
  native([],scenario?['create-variant',source,scenario]:['create',source]);
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  done=once(child,'exit');
  let stderr='';
  child.stderr.on('data',b=>stderr=(stderr+b).slice(-8192));
  const origin=await new Promise((resolve,reject)=>{
    let stdout='';
    const timer=setTimeout(()=>reject(Error('Startup timed out: '+stderr)),30000);
    child.stdout.on('data',b=>{
      stdout=(stdout+b).slice(-8192);
      const ready=stdout.match(/MODELER_READY (http:\/\/[^\s]+)\s/);
      if(ready){clearTimeout(timer);resolve(ready[1]);}
    });
    child.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+stderr));});
  });
  const local=(route,opts={})=>fetch(origin+route,{...opts,signal:AbortSignal.timeout(30000),
    headers:{...opts.headers,Connection:'close'}});
  const json=async(route,opts={},status=200)=>{
    const r=await local(route,opts),v=await r.json();
    assert.equal(r.status,status,JSON.stringify({route,status:r.status,v}).slice(0,700));
    return v;
  };
  const state=async object=>{
    const v=await json('/api/state'+(object?'?object='+encodeURIComponent(object):''));
    if(object)assert.equal(v.mesh.name,object);
    return v;
  };
  const initial=await state(TARGET);
  const auth={'x-modeler-token':initial.token};
  const headers={...auth,origin,'content-type':'application/json'};
  let revision=initial.revision;
  const edit=async(object,input,{status=200,op='material_slot_rename',at=revision}={})=>{
    const result=await json('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,data:input,revision:at})},status);
    if(status===200)assert.equal(result.revision,++revision);
    return result;
  };
  const archive=async()=>{
    const r=await local('/api/download');assert.equal(r.status,200);
    return Buffer.from(await r.arrayBuffer());
  };
  const stamp=async()=>{
    const {revision,cursor,history,undo,redo,timeline,objectSelection}=await state();
    return {revision,cursor,history,undo,redo,timeline,objectSelection,record:await fs.readFile(journal),
      files:(await fs.readdir(work)).sort(),bytes:await archive()};
  };
  const reject=async(object,input,opts={})=>{
    const before=await stamp();
    const result=await edit(object,input,{status:422,...opts});
    assert.deepEqual(await stamp(),before);
    return result;
  };
  const reopen=async(bytes,names)=>{
    await fs.writeFile(saved,bytes);
    return witness(saved,'inspect',...names);
  };
  const catalog=async(q)=>{
    const p=new URLSearchParams({object:RECIPIENT,revision:String(revision),q});
    return json('/api/material-library?'+p,{headers:auth});
  };
  return {source,prior,library,initial,auth,headers,state,edit,reject,archive,stamp,reopen,witness,json,catalog,revision:()=>revision};
}

test('MAT-11: rename only the exclusive original active DATA Material ID with exact Unicode',{
  timeout:110000,
},async t=>{
  const h=await harness(t);
  const {initial,source,library,prior,witness,state,archive,reopen,edit,reject,auth,headers,json,stamp,catalog}=h;
  const [sourceBytes,libraryBytes]=await Promise.all([source,library].map(p=>fs.readFile(p)));
  const original=witness(source,'inspect',...names), o=original.objects;
  const initialBytes=await archive();
  assert.deepEqual(await reopen(initialBytes,names),original);
  const measured=witness(source,'matrix');
  assert.deepEqual(measured.renames,[command(1,OLD,UNICODE),command(1,UNICODE,DECOMPOSED),command(1,DECOMPOSED,'tone')]);
  assert.equal(measured.nativeCollisionByteLength,57);
  assert.equal(measured.weakPersistent,true);
  assert.equal(Buffer.byteLength(UNICODE,'utf8'),63);
  const m=findMaterial(original,[OLD,null,false]);
  assert.equal(m.users,1);
  assert.equal(m.treeName,'Shader Nodetree');
  assert.deepEqual(m.props,{'Original identity witness':'Native material identity, not a replacement'});
  assert.equal(m.nodes.find(n=>n[1]==='ShaderNodeBsdfPrincipled')[4].Metallic,.4375);
  assert.deepEqual(o[TARGET].raw,[0,1,2,1]);
  assert.deepEqual(o[TARGET].slots[1],[1,'DATA',[OLD,null,false]]);
  assert.deepEqual(o[TARGET].selectedTop,[CONTROL]);
  assert.equal(o[TARGET].activeTop,CONTROL);
  assert.deepEqual(o[TARGET].selectionMode,[false,true,false]);
  assert.equal(o[SHARED_DATA].meshUsers,2);
  assert.equal(findMaterial(original,o[SHARED_DATA].data[0]).users,1);
  assert.equal(findMaterial(original,o[SHARED].data[0]).users,2);
  assert.equal(findMaterial(original,o[APPENDED].data[0]).weak,true);
  assert.equal(findMaterial(original,o[OVERRIDDEN].data[0]).id[2],true);
  assert.ok(o[LINKED].data[0][1]);
  assert.equal(findMaterial(original,o[ASSET].data[0]).asset,true);
  assert.equal(o[LOCKED].visible,true);
  assert.equal(o[LOCKED].selectable,false);
  assert.equal(initial.mesh.materialSlotRenameBlock,null);
  assert.deepEqual(initial.objectSelection,{active:CONTROL,selected:[CONTROL]});

  const bad=[SHARED,SHARED_DATA,DUP,FAKE,LINKED,OVERRIDDEN,APPENDED,ASSET,OBJECT_LINK,EMPTY_SLOT,NO_SLOTS,DOT_NAME,COLOR_MISMATCH,
    EXTRA_NODE,HIDDEN,HIDDEN_FACE,LOCKED,MODIFIED,KEYED];
  for(const name of bad){
    const meta=(await state(name)).mesh;
    assert.ok(meta.materialSlotRenameBlock,name);
    const v=o[name];
    const old=v.slots[v.activeIndex]?.[2]?.[0]??OLD;
    const rejected=await reject(name,command(v.activeIndex,old,'A valid name never applied'));
    if(name===APPENDED||name===ASSET)assert.match(rejected.error,/资产|来源/);
  }
  for(const invalid of [
    command(0),command(-1),command(3),command('1'),command(1.5),command(true),command(null),
    command(1,OLD.trim()),command(1,OLD.normalize('NFC')),command(1,OLD.toUpperCase()),command(1,'missing'),
    command(1,'\u0000'),command(1,true),command(1,null),
    command(1,OLD,LINKED_NAME),command(1,OLD,LOCAL_NAME),command(1,OLD,COLLIDE_U),command(1,OLD,COMPOSED),
    command(1,OLD,'Tone'),command(1,OLD,''),command(1,OLD,'  '),command(1,OLD,'Starts\u0000Here'),
    command(1,OLD,'b\u0085c'),command(1,OLD,'b\u007fc'),command(1,OLD,'b\nc'),command(1,OLD,'\ud800'),
    command(1,OLD,' leading'),command(1,OLD,'trailing '),command(1,OLD,'\ufeffbefore'),command(1,OLD,'.hidden'),
    command(1,OLD,'青'.repeat(22)),command(1,OLD,'a'.repeat(64)),
    command(1,OLD,true),command(1,OLD,null),{index:1,fromName:OLD},{index:1,newName:UNICODE},
    {...command(),color:[0,1,0]},
  ])await reject(TARGET,invalid);
  // A short exact name can repeat as a real no-op, separately from the original old-name whitespace rule.
  await reject(TARGET+' ',command());
  const queryOld=await catalog(OLD);
  assert.deepEqual(queryOld.materials,[{name:OLD}]);
  assert.deepEqual(await reopen(await archive(),names),original);

  const prePreview=await stamp();
  const preview=await json('/api/preview-frame',{method:'POST',headers,
    body:JSON.stringify({object:TARGET,revision:h.revision(),frame:3,sequence:1})});
  assert.equal(preview.mesh.name,TARGET);
  assert.match(preview.mesh.materialSlotRenameBlock,/预览/);
  assert.deepEqual(await stamp(),prePreview);

  const archives=[initialBytes];
  let previous=original, old=OLD;
  for(const newName of [UNICODE,DECOMPOSED,'tone']){
    const priorMesh=(await state(TARGET)).mesh;
    await fs.writeFile(prior,archives.at(-1));
    const native=witness(prior,'oracle',TARGET,newName);
    assert.deepEqual({index:native.index,fromName:native.fromName,newName:native.newName},command(1,old,newName));
    const expected=structuredClone(previous);
    const beforeKey=[old,null,false],newKey=[newName,null,false];
    const renamed=findMaterial(expected,beforeKey);
    renamed.id=newKey;
    assert.deepEqual(renamed,native.material);
    expected.materials.sort(sortMaterials);
    expected.objects[TARGET].slots[1][2]=newKey;
    expected.objects[TARGET].data[1]=newKey;
    const v=await edit(TARGET,command(1,old,newName));
    assert.deepEqual(v.materialSlotRename,command(1,old,newName));
    assert.equal(v.mesh.materialSlotRenameBlock,null);
    const slots=structuredClone(priorMesh.materialSlotInfo);
    slots.slots[1].dataMaterialName=newName;
    slots.slots[1].material.name=newName;
    assert.deepEqual(v.mesh.materialSlotInfo,slots);
    assert.deepEqual(v.objectSelection,initial.objectSelection);
    assert.deepEqual(v.mesh.faces,priorMesh.faces);
    assert.deepEqual(v.mesh.edges,priorMesh.edges);
    assert.deepEqual(v.mesh.vertices,priorMesh.vertices);
    assert.deepEqual(faceColors(v.mesh),faceColors(priorMesh));
    const bytes=await archive();
    const actual=await reopen(bytes,names);
    assert.deepEqual(actual,expected,'only the target ID name and references to that exact native ID can change');
    assert.deepEqual((await catalog(old)).materials,[]);
    assert.deepEqual((await catalog(newName)).materials,[{name:newName}]);
    if(newName===UNICODE){
      await reject(TARGET,command(1,old,'Stale renamer'),{status:409,at:initial.revision});
      await reject(TARGET,command(1,old,'Wrong old name at current revision'));
      assert.match((await reject(TARGET,command(1,newName,newName))).error,/相同|变化/);
      const q=new URLSearchParams({object:TARGET,revision:String(h.revision()),map:UV,pins:'1'});
      const uv=await json('/api/uv?'+q,{headers:auth});
      assert.deepEqual(uv.faces,o[TARGET].faces.map((f,id)=>({id,uv:f[1].map(i=>o[TARGET].attrs[UV].values[i]),
        pinned:f[1].map(i=>o[TARGET].attrs['.pn.'+UV].values[i])})));
    }
    archives.push(bytes);
    previous=actual;
    old=newName;
  }
  for(const bytes of archives.slice(0,-1).reverse()){
    await edit(TARGET,{}, {op:'undo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),original);
  for(const bytes of archives.slice(1)){
    await edit(TARGET,{}, {op:'redo'});
    assert.deepEqual(await archive(),bytes);
  }
  assert.deepEqual(await reopen(await archive(),names),previous);
  assert.deepEqual(await fs.readFile(source),sourceBytes);
  assert.deepEqual(await fs.readFile(library),libraryBytes);
});

test('MAT-11: project-wide opaque name consumers or scan limits refuse with no writes',{
  timeout:145000,
},async t=>{
  for(const [scenario,message,early] of [
    ['text',/文本/,true],['action',/动画/,true],['driver',/驱动/,false],['script',/脚本节点/,false],
    ['id-cap',/4096.*数据块|数据块.*4096/,false],['node-cap',/节点.*4096|4096.*节点/,false],
  ]){
    await t.test(scenario,async sub=>{
      const h=await harness(sub,scenario);
      const before=await h.stamp();
      const sourceBytes=await fs.readFile(h.source);
      const eligible=h.initial.mesh.materialSlotRenameBlock;
      if(early)assert.match(eligible,message);
      else assert.equal(eligible,null,'driver, script and full project counts are submit-time safety scan');
      const result=await h.reject(TARGET,command(0,OLD,'Safe syntax but has a project blocker'));
      assert.match(result.error,message);
      assert.deepEqual(await h.stamp(),before);
      assert.deepEqual(await fs.readFile(h.source),sourceBytes);
    });
  }
});

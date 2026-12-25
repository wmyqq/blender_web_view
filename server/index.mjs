import http from 'node:http';
import {createUI30MainBridge,UI30_ROUTES} from './modules/ui-30-object-select/main-server-bridge.mjs';
import {readUI30Body} from './modules/ui-30-object-select/strict-body.mjs';
import {createFormalUI30Bootstrap} from './modules/ui-30-product-host/formal-bootstrap.mjs';
import { spawn } from 'node:child_process';
import { createRpcFrameDecoder } from './modules/core-09/rpc-frame.mjs';
import {createCollapsePreviewProof} from './modules/mesh-43/preview-proof.mjs';
import {createDeleteLoopPreviewProof} from './modules/mesh-44/preview-proof.mjs';
import {createMaterialPreserveProof,validPreserveName} from './modules/core-object-delete/material-preserve-proof.mjs';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {createSubdivideWirePreviewProof} from './modules/mesh-45/preview-proof.mjs';
import {createExtrudeVertexPreviewProof} from './modules/mesh-46/preview-proof.mjs';
import {createKeepOffsetProof} from './modules/snap-keep-offset/keep-offset-proof.mjs';
import {createIndividualSnapProof} from './modules/snap-individual/individual-snap-proof.mjs';
import {individualSnapOp,parseIndividualSnapPreflight,parseIndividualSnapCancel,validateIndividualSnapCommit} from '../src/modules/snap-individual/individual-snap-contract.mjs';
import {createActiveSnapProof} from './modules/snap-to-active/active-snap-proof.mjs';
import {activeSnapOp,parseActiveSnapPreflight,parseActiveSnapCancel,validateActiveSnapCommit} from '../src/modules/snap-to-active/active-snap-contract.mjs';
import {createGeometryOriginProof} from './modules/geometry-origin/geometry-origin-proof.mjs';
import {geometryOriginOp,parseGeometryOriginPreflight,parseGeometryOriginCancel,validateGeometryOriginCommit} from '../src/modules/geometry-origin/geometry-origin-contract.mjs';
import {createAutoSmoothProof} from './modules/core-21-auto-smooth/auto-smooth-proof.mjs';
import {createAutoSmoothAngleWorkflow} from './modules/core-22-auto-smooth-angle/auto-smooth-angle-workflow.mjs';
import {autoSmoothAngleOp,autoSmoothAngleFeatureEnabled,parseAutoSmoothAnglePreflight,parseAutoSmoothAngleCancel} from '../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs';
import {createOriginToGeometryWorkflow} from './modules/core-23-origin-to-geometry/origin-to-geometry-workflow.mjs';
import {originToGeometryOp,originToGeometryFeatureEnabled,parseOriginToGeometryPreflight,parseOriginToGeometryCancel} from '../src/modules/core-23-origin-to-geometry/origin-to-geometry-contract.mjs';
import {createOriginToSurfaceWorkflow} from './modules/core-24-origin-to-surface/origin-to-surface-workflow.mjs';
import {originToSurfaceOp,originToSurfaceFeatureEnabled,parseOriginToSurfacePreflight,parseOriginToSurfaceCancel} from '../src/modules/core-24-origin-to-surface/origin-to-surface-contract.mjs';
import {createOriginToVolumeWorkflow} from './modules/core-25-origin-to-volume/origin-to-volume-workflow.mjs';
import {originToVolumeOp,originToVolumeFeatureEnabled,parseOriginToVolumePreflight,parseOriginToVolumeCancel} from '../src/modules/core-25-origin-to-volume/origin-to-volume-contract.mjs';
import {autoSmoothOp,parseAutoSmoothPreflight,parseAutoSmoothCancel,validateAutoSmoothCommit} from '../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs';
import {keepOffsetOp,parseKeepOffsetPreflight,parseKeepOffsetCancel,validateKeepOffsetCommit} from '../src/modules/snap-keep-offset/keep-offset-contract.mjs';
import {objectShadingEnabled,validObjectShadingRequest,validObjectShadingReceipt} from './modules/core-16/object-shading-contract.mjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { blendDownloadName, blendDisposition } from '../src/blend-filename.mjs';
const root = fileURLToPath(new URL('../',import.meta.url));
const dist = path.join(root,'dist');
const dir = path.resolve(process.env.MODELER_DATA || path.join(root,'workspace'));
const record = path.join(dir,'history.json');
const lock = path.join(dir,'server.lock');
const source = process.env.BLEND_SOURCE && path.resolve(process.env.BLEND_SOURCE);
const binArg = process.env.BLENDER_BIN || 'blender';
const binary = binArg.includes('/') || binArg.includes('\\') ? path.resolve(binArg) : binArg;
const token = randomBytes(32).toString('hex');
const portFlag=process.argv.indexOf('--port');
const port = Number(portFlag<0 ? (process.env.PORT ?? 8787) : process.argv[portFlag+1]);
const allowed = new Set(['cube','empty','add','make','move','proportional_move','to_sphere','mesh_linear','cursor_place','viewport_pose','selection_to_cursor','item_center','objects_to_cursor',keepOffsetOp,individualSnapOp,activeSnapOp,geometryOriginOp,autoSmoothOp,'delete','extrude','duplicate_elements','split_faces','bridge_rims','fill_rim','outset_faces','dissolve_degenerate','planarize_faces','split_nonplanar_faces','solidify_faces','bisect_mesh','shrink_fatten','extrude_along_normals','delete_loose','spin_wire','collapse_wire','delete_edge_loop','subdivide_wire','extrude_vertex_wire','extrude_individual_faces','inset_individual_faces','vertex_bevel','grid_fill','triangulate_faces','join_tri_pair','inset_face','knife_segment','knife_path','knife_folded_path','bevel_edge','vertex_slide','dissolve_edge','connect_vertex_path','rotate_edge','poke_faces','smooth_vertices','edge_crease','edge_bevel_weight','vertex_group','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap','edge_seam','edge_sharp','face_shading','object_shading','dissolve_vertices','limited_dissolve','symmetrize','weld_distance','merge_target','normals','mirror','undo','redo','history','object_transform','object_dimensions','primitive','boolean','boolean_pair_difference','boolean_pair_operation','boolean_bake','boolean_visibility','mirror_visibility','solidify','bevel_modifier','array_modifier','subdivision_modifier','triangulate_modifier','weld_modifier','edge_split_modifier','planar_decimate_modifier','mirror_bake','modifier_stack_move','mirror_reorder','reorder_pair','loopcut','delete_mesh_object','delete_mesh_object_preserve_material','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','mesh_visibility','separate_islands','join_meshes','duplicate_mesh','duplicate_linked_mesh','make_single_user_mesh','rename_mesh','apply_mesh_transform','origin_to_cursor','adjust_primitive',autoSmoothAngleOp,originToVolumeOp,originToGeometryOp,originToSurfaceOp]);
const fail = (status,msg) => Object.assign(new Error(msg),{status});
let info, client, serial = 0, cache, pendingCount = 0;
let queue = Promise.resolve(), importing=false;
// Native wire Collapse is enabled by default after gated native/Chrome
// acceptance. The explicit opt-out fails closed without changing other edits.
const collapseEnabled=process.env.MODELER_DISABLE_COLLAPSE!=='1';
const collapseProof=createCollapsePreviewProof();
const deleteLoopEnabled=process.env.MODELER_DISABLE_DELETE_EDGE_LOOP!=='1';
const deleteLoopProof=createDeleteLoopPreviewProof();
const subdivideWireEnabled=process.env.MODELER_DISABLE_SUBDIVIDE_WIRE!=='1';
const subdivideWireProof=createSubdivideWirePreviewProof();
const extrudeVertexEnabled=process.env.MODELER_DISABLE_EXTRUDE_VERTEX!=='1';
const objectShadeEnabled=objectShadingEnabled(process.env);
const extrudeVertexProof=createExtrudeVertexPreviewProof();
// Release candidate: explicit independent opt-out; the existing CORE13 global kill switch also wins.
const materialPreserveEnabled=process.env.MODELER_DISABLE_MATERIAL_PRESERVE!=='1'&&process.env.MODELER_DISABLE_OBJECT_DELETE!=='1';
const materialPreserveProof=createMaterialPreserveProof();
const materialPreserveContext=()=>({revision:info.revision,entry:info.entries[info.cursor]});
// CORE17 isolated native-oracle draft. Independent opt-out wins even when
// explicitly opted in. Worker and UI metadata are separate verified gates.
const objectKeepOffsetEnabled=process.env.MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET==='1'&&process.env.MODELER_DISABLE_OBJECT_KEEP_OFFSET!=='1';
const keepOffsetProof=createKeepOffsetProof();
// The pending proof belongs to the exact live worker object; the reference
// is internal only, and cannot be supplied by a client or reused by boot.
const keepOffsetContext=(worker=client)=>client===worker&&healthy(worker)?
  {revision:info.revision,entry:info.entries[info.cursor],generation:worker}:null;
// Independent CORE18 draft: explicit opt-in, explicit opt-out wins. Never
// routes through CORE17 or the legacy group snap.
const objectIndividualSnapEnabled=process.env.MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP==='1'&&process.env.MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP!=='1';
const individualSnapProof=createIndividualSnapProof();
const individualSnapContext=(worker=client)=>client===worker&&healthy(worker)?
  {revision:info.revision,entry:info.entries[info.cursor],generation:worker}:null;
// Independent CORE19 draft: explicit opt-in, explicit opt-out wins. Never
// routes through CORE17/18 or the legacy group snap.
const objectActiveSnapEnabled=process.env.MODELER_ENABLE_DRAFT_OBJECT_ACTIVE_SNAP==='1'&&process.env.MODELER_DISABLE_OBJECT_ACTIVE_SNAP!=='1';
const activeSnapProof=createActiveSnapProof();
const activeSnapContext=(worker=client)=>client===worker&&healthy(worker)?
  {revision:info.revision,entry:info.entries[info.cursor],generation:worker}:null;
// Independent CORE20 draft: explicit opt-in, explicit opt-out wins. Never
// routes through CORE17–19 or legacy origin_to_cursor.
const geometryOriginEnabled=process.env.MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN==='1'&&process.env.MODELER_DISABLE_GEOMETRY_ORIGIN!=='1';
const geometryOriginProof=createGeometryOriginProof();
const geometryOriginContext=(worker=client)=>client===worker&&healthy(worker)?
  {revision:info.revision,entry:info.entries[info.cursor],generation:worker}:null;
// Independent CORE21 draft: explicit opt-in, explicit opt-out wins. Never
// routes through CORE16 object_shading or generic Nodes.
const objectAutoSmoothEnabled=process.env.MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH==='1'&&process.env.MODELER_DISABLE_OBJECT_AUTO_SMOOTH!=='1';
const autoSmoothProof=createAutoSmoothProof();
const autoSmoothContext=(worker=client)=>client===worker&&healthy(worker)?
  {revision:info.revision,entry:info.entries[info.cursor],generation:worker}:null;
// CORE22: authorized local single-workspace service token grants access to
// this opaque account/workspace scope only; no identity comes from JSON.
const objectAutoSmoothAngleEnabled=objectAutoSmoothEnabled&&autoSmoothAngleFeatureEnabled(process.env);
const autoSmoothAngleProof=createAutoSmoothAngleWorkflow({enabled:objectAutoSmoothAngleEnabled});
const angleAccount=randomUUID(),angleWorkspace=randomUUID();
let angleFocus={object:null,generation:{}};
function observeAngleFocus(object){
  if(object!==angleFocus.object){autoSmoothAngleProof.invalidate();angleFocus={object,generation:{}};}
}
const autoSmoothAngleContext=(worker=client)=>client===worker&&healthy(worker)?
  {account:angleAccount,workspace:angleWorkspace,revision:info.revision,entry:info.entries[info.cursor],
   object:angleFocus.object,generation:worker,focusGeneration:angleFocus.generation}:null;
// CORE23: the same authorized local token grants this independent scope;
// client confirmation cannot supply arbitrary scene/pivot/selection/plan.
const originToGeometryEnabled=originToGeometryFeatureEnabled(process.env);
const originToGeometryProof=createOriginToGeometryWorkflow({enabled:originToGeometryEnabled});
const originAccount=randomUUID(),originWorkspace=randomUUID();
let originFocus={object:null,generation:{},scene:null,frame:null,subframe:null};
function observeOriginFocus(object){
  if(object!==originFocus.object){
    invalidateVolumeScope();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();originFocus={object,generation:{},scene:null,frame:null,subframe:null};
  }
}
function observeOriginState(object,snapshot){
  // A missing/fallback mesh cannot renew a focus authority for a named object.
  if(object!==null&&snapshot?.mesh?.name!==object){
    observeOriginFocus(null);return;
  }
  observeOriginFocus(object);
  const scene=snapshot?.scene,frame=snapshot?.frame,subframe=snapshot?.timeline?.subframe;
  if(scene!==originFocus.scene||frame!==originFocus.frame||!Object.is(subframe,originFocus.subframe)){
    invalidateVolumeScope();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();originFocus={object,generation:{},scene,frame,subframe};
  }
}
const originToGeometryContext=(worker=client)=>client===worker&&healthy(worker)?
  {account:originAccount,workspace:originWorkspace,revision:info.revision,entry:info.entries[info.cursor],
   object:originFocus.object,generation:worker,focusGeneration:originFocus.generation,scene:originFocus.scene,
   frame:originFocus.frame,subframe:originFocus.subframe,selection:{active:originFocus.object,selected:[originFocus.object]}}:null;
// CORE24 independent proof namespace, same genuine observed browser focus.
const originToSurfaceEnabled=originToSurfaceFeatureEnabled(process.env);
const originToSurfaceProof=createOriginToSurfaceWorkflow({enabled:originToSurfaceEnabled});
const surfaceAccount=randomUUID(),surfaceWorkspace=randomUUID();
const originToSurfaceContext=(worker=client)=>{
  const current=originToGeometryContext(worker);
  return current?{...current,account:surfaceAccount,workspace:surfaceWorkspace}:null;
};
// CORE25 fourteenth scope, server-owned local token/workspace/session only.
// Epoch changes on every known retirement (including focus/worker ABA).
const originToVolumeEnabled=originToVolumeFeatureEnabled(process.env);
const originToVolumeProof=createOriginToVolumeWorkflow({enabled:originToVolumeEnabled,certifiedRuntimes:[
  {version:[4,3,2],buildHash:null},{version:[5,3,1],buildHash:'6dba84d904e6'}]});
const volumeAccount=randomUUID(),volumeWorkspace=randomUUID(),volumeSession=randomUUID();
let volumeEpoch=0;
function invalidateVolumeScope(){
  originToVolumeProof.invalidate();
  if(volumeEpoch<Number.MAX_SAFE_INTEGER)volumeEpoch++;
}
const originToVolumeContext=(worker=client)=>{
  const current=originToGeometryContext(worker);
  return current&&volumeEpoch<Number.MAX_SAFE_INTEGER?{...current,account:volumeAccount,workspace:volumeWorkspace,session:volumeSession,epoch:volumeEpoch}:null;
};
const cursorOriginResetEnabled=process.env.MODELER_DISABLE_CURSOR_ORIGIN_RESET!=='1';
const collapseContext=()=>({revision:info.revision,entry:info.entries[info.cursor]});
await fs.access(path.join(dist,'index.html'));
await fs.mkdir(dir,{recursive:true,mode:0o700});
async function acquire(){
  try{
    await fs.writeFile(lock,String(process.pid),{flag:'wx',mode:0o600});
  } catch(e) {
    if(e.code !== 'EEXIST') throw e;
    const pid = Number(await fs.readFile(lock,'utf8'));
    if (!Number.isSafeInteger(pid) || pid<2) throw Error('Invalid workspace lock; verify no modeler is running before removing it.');
    try{process.kill(pid,0); throw Error('Workspace is already open.');}
    catch(err){if(err.code !== 'ESRCH') throw err;}
    const stale = lock + '.' + randomUUID();
    await fs.rename(lock,stale); await fs.rm(stale,{force:true});
    await fs.writeFile(lock,String(process.pid),{flag:'wx',mode:0o600});
  }
}
await acquire();
const idRE = /^[0-9a-f-]{36}$/;
const versionFile = id => {
  if(!idRE.test(id)) throw Error('Invalid checkpoint ID');
  return path.join(dir,id+'.blend');
};
// UI30 connected default-OFF entry: broker is unavailable until actual OS/native/
// immutable source qualification. Environment opt-in alone cannot launch.
// Local operator prerequisites alone can only attach a disabled broker.
const ui30HostBootstrap=createFormalUI30Bootstrap({argv:process.argv.slice(2),env:process.env,archiveRoot:dir,binary,hasImportSource:!!source});
const ui30Bridge=createUI30MainBridge({env:process.env,token,enqueue,archivePath:versionFile,broker:null,...ui30HostBootstrap.bridgeOptions(),
  readCurrent:()=>({info,mainWorker:client,publication:cache,healthy:healthy(client)&&client?.ready===true,importing})});
async function journal(next,beforePublish=null){
  const tmp = record+'.'+randomUUID();
  try{
    const f = await fs.open(tmp,'wx',0o600);
    try{await f.writeFile(JSON.stringify(next)); await f.sync();}
    finally{await f.close();}
    if(beforePublish)beforePublish();
    await fs.rename(tmp,record);
    info = next; collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
  } finally{await fs.rm(tmp,{force:true});}
}
// A worker is a generation. Retire synchronously before terminating it so a
// delayed exit, pipe error, or old reply cannot become the next live worker.
function retire(worker,error,kill=true){
  if(!worker||worker.retired)return;
  worker.retired=true;
  if(client===worker)ui30HostBootstrap.retirePrimary(worker);
  if(client===worker)ui30Bridge.mainRetired();
  if(client===worker)autoSmoothAngleProof.invalidate();
  if(client===worker)originToGeometryProof.invalidate();
  if(client===worker)originToSurfaceProof.invalidate();
  if(client===worker)invalidateVolumeScope();
  if(client===worker){client=null;keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();}
  for(const slot of worker.pending.values())slot.reject(error);
  worker.pending.clear();
  if(kill&&worker.child.exitCode===null&&worker.child.signalCode===null){
    try{worker.child.kill('SIGKILL');}catch{}
  }
}
function healthy(worker){
  return !!worker&&!worker.retired&&!worker.child.killed&&worker.child.exitCode===null&&
    worker.child.signalCode===null&&!worker.child.stdin.destroyed&&!worker.child.stdin.writableEnded;
}
async function boot(){
  if(healthy(client))return client;
  ui30Bridge.mainWriteIntent();
  if(client)retire(client,fail(503,'Blender 无头进程不可用'));
  const nonce=randomBytes(16).toString('hex');
  const child=spawn(binary,['--factory-startup','-b','-Y','--python-exit-code','17','-t','2','--python',path.join(root,'server/worker.py')],{
    cwd:dir,stdio:['pipe','pipe','pipe'],windowsHide:true,env:{...process.env,PYTHONUNBUFFERED:'1',MODELER_RPC_NONCE:nonce}
  });
  const worker={child,pending:new Map(),retired:false,ready:false,closed:false,discard:new Set()};
  const protocolFailure=()=>retire(worker,fail(503,'Blender 返回了无法解析的数据'));
  const decoder=createRpcFrameDecoder({nonce,onReply:msg=>{
    if(worker.retired)return;
    const key=msg.ready?'ready':msg.id,slot=worker.pending.get(key);
    if(!slot||(msg.ready?worker.ready:!worker.ready))throw Error('unexpected worker response');
    worker.pending.delete(key);
    if(msg.ready)worker.ready=true;
    if(msg.ok||msg.ready)slot.resolve(msg.payload);
    else slot.reject(fail(422,msg.error));
  }});
  child.stderr.on('data',b=>process.stderr.write(b));
  child.on('error',e=>retire(worker,fail(503,'Blender 启动失败：'+e.message)));
  child.on('exit',(code,sig)=>retire(worker,fail(503,'Blender 无头进程退出：'+(sig||code)),false));
  child.on('close',()=>{
    worker.closed=true;
    for(const file of worker.discard)fs.rm(file,{force:true}).catch(()=>{});
    worker.discard.clear();
    retire(worker,fail(503,'Blender 无头进程已关闭'),false);
  });
  child.stdin.on('error',()=>retire(worker,fail(503,'Blender 控制管道已断开')));
  child.stdout.on('error',()=>retire(worker,fail(503,'Blender 响应管道已断开')));
  child.stdout.on('data',bytes=>{
    if(worker.retired)return;
    try{decoder.push(bytes);}catch{protocolFailure();}
  });
  child.stdout.on('end',()=>{
    if(worker.retired)return;
    try{decoder.finish();}catch{protocolFailure();return;}
    retire(worker,fail(503,'Blender 响应管道已关闭'));
  });
  originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
  autoSmoothAngleProof.invalidate();
  const ready=wait(worker,'ready',25000);
  keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();client=worker;
  await ready;
  if(!healthy(worker))throw fail(503,'Blender 无头进程不可用');
  ui30HostBootstrap.observePrimary(worker);
  return worker;
}
function wait(worker,id,ms=25000){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>retire(worker,fail(503,'Blender 执行超时，已保留上一个成功存档')),ms);
    worker.pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});
  });
}
function rpc(worker,cmd){
  if(!healthy(worker)||!worker.ready){
    const error=fail(503,'Blender 无头进程不可用');
    retire(worker,error);
    return Promise.reject(error);
  }
  if(client===worker)ui30Bridge.beforeMainRPC(cmd.op);
  const id=++serial,received=wait(worker,id);
  try{
    worker.child.stdin.write(JSON.stringify({...cmd,id})+'\n',error=>{
      if(error)retire(worker,fail(503,'Blender 控制管道已断开'));
    });
  }catch{retire(worker,fail(503,'Blender 控制管道已断开'));}
  return received;
}
async function live(){
  if(healthy(client))return client;
  const w=await boot();
  try{
    if(info)await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor])});
    return w;
  }catch(err){retire(w,err);throw err;}
}
async function restoreWorker(w,old){
  if(client===w&&healthy(w)){
    try{await rpc(w,{op:'load',path:old});}
    catch(err){retire(w,err);}
  }
}
async function discardOutput(w,file){
  // A timed-out native operation could still be writing until its process
  // closes. Remove now and once more on close; never touch a committed entry.
  if(w.retired&&!w.closed)w.discard.add(file);
  await fs.rm(file,{force:true}).catch(()=>{});
}
const events = {cube:'添加立方体',empty:'新建空网格',add:'加点',make:'建边／面',move:'移动顶点组',mesh_linear:'网格旋转／缩放',cursor_place:'放置 3D 游标',viewport_pose:'保存 Blender 视角',selection_to_cursor:'选区吸附到游标',item_center:'设置选区中心坐标',objects_to_cursor:'物体组吸附到游标',[keepOffsetOp]:'选中物体吸附到游标（保留偏移）',[individualSnapOp]:'逐对象吸附到游标',[activeSnapOp]:'选中物体吸附到活动物体',[geometryOriginOp]:'几何体到原点',[autoSmoothOp]:'按角度自动平滑',[autoSmoothAngleOp]:'修改自动平滑角度',[originToVolumeOp]:'原点到体积质心',[originToGeometryOp]:'原点到几何体',[originToSurfaceOp]:'原点到表面质心',
delete:'删除所选',extrude:'挤出',duplicate_elements:'复制网格选区',split_faces:'原地拆分选面',bridge_rims:'桥接边界环',fill_rim:'填充开口为面',outset_faces:'外插邻面',dissolve_degenerate:'退化溶解',planarize_faces:'面平面化',split_nonplanar_faces:'拆分非平面',solidify_faces:'面实体化',bisect_mesh:'平分网格',shrink_fatten:'法向缩放',extrude_along_normals:'沿法线挤出',delete_loose:'删除松散元素',spin_wire:'旋绕',collapse_wire:'塌陷独立线链',delete_edge_loop:'删除完整边循环',subdivide_wire:'细分独立裸边',extrude_vertex_wire:'挤出独立顶点',extrude_individual_faces:'独立面挤出',inset_individual_faces:'独立面内插',vertex_bevel:'顶点倒角',grid_fill:'网格填充',triangulate_faces:'三角化选面',join_tri_pair:'三角对转四边面',inset_face:'面内插',proportional_move:'比例移动',to_sphere:'球形化',knife_segment:'单面刀切',knife_path:'跨面直线刀切',knife_folded_path:'有限折面刀切',bevel_edge:'边倒角',vertex_slide:'顶点滑移',dissolve_edge:'溶解边',connect_vertex_path:'连接顶点路径',rotate_edge:'旋转选中边',poke_faces:'面中心细分',smooth_vertices:'平滑顶点',edge_crease:'设置边折痕',edge_bevel_weight:'设置边倒角权重',vertex_group:'编辑顶点组',material_slot_create_bind:'在活动空槽新建纯色材质',material_slot_bind:'将已有材质绑定到空槽',material_slot_add_empty:'添加空材质槽',material_slot_link_mode:'更改材质槽链接',material_slot_move:'移动材质槽',material_slot_rename:'重命名材质',material_slot_remove:'移除未使用的活动材质槽',material_slot_attach:'追加已有材质',material_slot_color:'修改纯色材质',material_slot_create:'新建纯色材质',material_slot_assign:'分配面材质',material_slot_activate:'设置活动材质槽',uv_reset:'重置所选面 UV',uv_pin:'设置 UV 固定点',uv_rename:'重命名 UV 图层',uv_average:'统一活动 UV 岛比例',uv_pack:'打包整个活动 UV 图层',uv_activate:'设置活动编辑 UV 图层',uv_create:'新建 UV 图层',uv_unwrap:'展开所选面 UV',face_shading:'设置面着色',object_shading:'设置物体着色',edge_sharp:'设置锐边标记',edge_seam:'设置 UV 接缝',dissolve_vertices:'溶解顶点',limited_dissolve:'有限溶解',symmetrize:'对称化',weld_distance:'按距离合并',merge_target:'合并到目标',normals:'重算法线',normals_flip:'翻转所选面法线',mirror:'X 镜像',import:'打开 Blender 文件',object_transform:'对象变换',object_dimensions:'调整对象尺寸', primitive:'添加几何体', boolean:'布尔', boolean_pair_difference:'快速差集修改器', boolean_pair_operation:'快速布尔修改器', boolean_bake:'应用原生布尔至网格', boolean_visibility:'布尔显示开关', mirror_visibility:'镜像显示开关',solidify:'实体化修改器',bevel_modifier:'倒角修改器',array_modifier:'阵列修改器',subdivision_modifier:'细分曲面修改器', weld_modifier:'焊接修改器', edge_split_modifier:'拆边修改器',planar_decimate_modifier:'平面简化修改器',triangulate_modifier:'三角化修改器', mirror_bake:'应用原生镜像至网格', modifier_stack_move:'调整修改器栈顺序',mirror_reorder:'移动所选镜像', reorder_pair:'调整镜像与布尔顺序', loopcut:'环切',delete_mesh_object:'删除单个网格对象',delete_mesh_object_preserve_material:'删除对象并将独占材质设为 Fake User',object_hide_selected:'隐藏所选对象',object_reveal_hidden:'显示隐藏对象',object_hide_unselected:'隐藏未选网格',visibility:'对象可见性',render_visibility:'对象渲染可见性',mesh_visibility:'网格元素可见性',separate_islands:'分离所选部件',join_meshes:'合并为活动对象',duplicate_mesh:'独立复制对象',duplicate_linked_mesh:'创建共享网格副本',make_single_user_mesh:'解除选中对象的网格共享',rename_mesh:'重命名对象',apply_mesh_transform:'应用旋转／缩放',origin_to_cursor:'原点到 3D 游标'};
function labels(){
  return info.entries.map((_,i)=>typeof info.labels?.[i]==='string'?info.labels[i]:(i===0?'初始场景':'历史存档 '+i));
}
const objectDeleteEnabled=process.env.MODELER_DISABLE_OBJECT_DELETE!=='1';
function shape(payload){
  return {...payload,collapseWireEnabled:collapseEnabled,deleteEdgeLoopEnabled:deleteLoopEnabled,...(subdivideWireEnabled?{subdivideWireEnabled:true}:{}),...(extrudeVertexEnabled?{extrudeVertexEnabled:true}:{}),...(objectDeleteEnabled?{objectDeleteEnabled:true}:{}),...(materialPreserveEnabled?{materialPreserveEnabled:true}:{}),...(objectShadeEnabled?{objectShadeEnabled:true}:{}),...(objectKeepOffsetEnabled?{objectKeepOffsetEnabled:true}:{}),...(objectIndividualSnapEnabled?{objectIndividualSnapEnabled:true}:{}),...(objectActiveSnapEnabled?{objectActiveSnapEnabled:true}:{}),...(geometryOriginEnabled?{geometryOriginEnabled:true}:{}),...(objectAutoSmoothEnabled?{objectAutoSmoothEnabled:true}:{}),...(objectAutoSmoothAngleEnabled?{objectAutoSmoothAngleEnabled:true}:{}),...(originToGeometryEnabled?{originToGeometryEnabled:true}:{}),...(originToSurfaceEnabled?{originToSurfaceEnabled:true}:{}),...(originToVolumeEnabled?{originToVolumeEnabled:true}:{}),revision:info.revision,undo:info.cursor>0,redo:info.cursor<info.entries.length-1,
    cursor:info.cursor,history:labels(),lastAdd:info.lastAdd?.id===info.entries[info.cursor]?info.lastAdd?.settings:null};
}
// The edge is anchored to two actual history entries, not localized labels or mesh names.
function historyRename(from,to){
  if(Math.abs(from-to)!==1)return null;
  const index=Math.max(from,to);
  const edge=info.renames?.[info.entries[index]];
  if(!edge||edge.previous!==info.entries[index-1]||
     typeof edge.from!=='string'||typeof edge.to!=='string'||edge.from===edge.to)return null;
  return from<to?{from:edge.from,to:edge.to}:{from:edge.to,to:edge.from};
}
async function commit(id,result,event,rename=null,beforePublish=null){
  const file=await fs.open(versionFile(id),'r+');
  try{await file.sync();}finally{await file.close();}
  const revise=event==='adjust_primitive';
  const end=info.cursor+(revise?0:1);
  const entries=info.entries.slice(0,end).concat(id).slice(-32);
  const removed=info.entries.filter(value=>!entries.includes(value));
  const lastAdd=result.primitive?{id,settings:result.primitive}:null;
  const renames=Object.fromEntries(entries.slice(1).flatMap((entry,i)=>{
    const edge=info.renames?.[entry];
    return edge?.previous===entries[i]?[[entry,edge]]:[];
  }));
  if(rename&&entries.length>1)renames[id]={...rename,previous:entries.at(-2)};
  await journal({entries,labels:labels().slice(0,end).concat(revise?'添加几何体':events[event]).slice(-32),
    cursor:entries.length-1,revision:info.revision+1,lastAdd,renames},beforePublish);
  ui30Bridge.published();
  cache=result;
  for(const value of removed) await fs.rm(versionFile(value),{force:true}).catch(()=>{});
  return {...shape(result),...(rename?{selectionRename:rename}:{})};
}
async function importBlend(req){
  ui30Bridge.mainWriteIntent();
  collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
  const revision=Number(req.headers['x-modeler-revision']);
  if(!Number.isSafeInteger(revision)||revision!==info.revision) throw fail(409,'场景已变化，请重新同步后打开文件');
  const cap=64*1024*1024;
  const sizeHeader=Number(req.headers['content-length']);
  if(Number.isFinite(sizeHeader)&&sizeHeader>cap)throw fail(413,'本机上传上限为 64 MiB；更大的文件用 BLEND_SOURCE 打开');
  const staging=path.join(dir,'.upload-'+randomUUID()+'.blend');
  const fd=await fs.open(staging,'wx',0o600);
  try{
    let size=0, signature=Buffer.alloc(0);
    try{
      for await(const chunk of req){
        size+=chunk.length;
        if(size>cap) throw fail(413,'上传超过 64 MiB');
        if(signature.length<12)signature=Buffer.concat([signature,chunk.subarray(0,12-signature.length)]);
        await fd.writeFile(chunk);
      }
    } finally{await fd.close();}
    const valid=signature.toString('ascii',0,7)==='BLENDER' || signature.subarray(0,4).equals(Buffer.from([0x28,0xb5,0x2f,0xfd])) ||
      signature.subarray(0,2).equals(Buffer.from([0x1f,0x8b]));
    if(!valid||size<12)throw fail(422,'不是可识别的 .blend 文件');
    return await enqueue(async()=>{
      if(revision!==info.revision) throw fail(409,'场景已变化，请重新同步后打开文件');
      const w=await live(), old=versionFile(info.entries[info.cursor]), id=randomUUID();
      try{
        const {importDiagnostics,...result}=await rpc(w,{op:'load',path:staging,importDiagnostics:true}).catch(e=>{
          if(e.status===422)throw fail(422,'Blender 无法打开此 .blend 文件');
          throw e;
        });
        const count=importDiagnostics?.unpackedRelativeImages;
        await rpc(w,{op:'save',output:versionFile(id)});
        const committed=await commit(id,result,'import');
        return Number.isSafeInteger(count)&&count>0
          ? {...committed,importDiagnostics:{unpackedRelativeImages:count}} : committed;
      }catch(e){
        await restoreWorker(w,old);
        await discardOutput(w,versionFile(id));
        throw e;
      }
    });
  }finally{await fs.rm(staging,{force:true});}
}
async function op(raw){
  ui30Bridge.mainWriteIntent();
  // Even same-revision intervening write intent retires a pending preview.
  if(raw?.op!=='collapse_wire')collapseProof.invalidate();
  if(raw?.op!=='delete_edge_loop')deleteLoopProof.invalidate();
  if(raw?.op!=='subdivide_wire')subdivideWireProof.invalidate();
  if(raw?.op!=='extrude_vertex_wire')extrudeVertexProof.invalidate();
  if(raw?.op!=='delete_mesh_object_preserve_material')materialPreserveProof.invalidate();
  if(raw?.op!==keepOffsetOp)keepOffsetProof.invalidate();
  if(raw?.op!==individualSnapOp)individualSnapProof.invalidate();
  if(raw?.op!==activeSnapOp)activeSnapProof.invalidate();
  if(raw?.op!==geometryOriginOp)geometryOriginProof.invalidate();
  if(raw?.op!==autoSmoothOp)autoSmoothProof.invalidate();
  if(raw?.op!==autoSmoothAngleOp)autoSmoothAngleProof.invalidate();
  if(raw?.op!==originToVolumeOp)invalidateVolumeScope();
  if(raw?.op!==originToGeometryOp)originToGeometryProof.invalidate();
  if(raw?.op!==originToSurfaceOp)originToSurfaceProof.invalidate();
  if(!raw || typeof raw!=='object'||!allowed.has(raw.op)||!Number.isSafeInteger(raw.revision)||
    (raw.object !== null && raw.object !== undefined && (typeof raw.object !== 'string'||raw.object.length>256)))
    {collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();throw fail(400,'不支持的指令');}
  if(raw.revision!==info.revision){collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();throw fail(409,'另一个窗口已修改场景，已重新同步，请重选。');}
  let workerData=raw.data,keepOffsetWorker=null,individualSnapWorker=null,activeSnapWorker=null,geometryOriginWorker=null,autoSmoothWorker=null,autoSmoothAngleWorker=null,angleConsumed=null,originToGeometryWorker=null,originConsumed=null,originToSurfaceWorker=null,surfaceConsumed=null,originToVolumeWorker=null,volumeConsumed=null;
  if(raw.op===keepOffsetOp){
    if(!objectKeepOffsetEnabled||!healthy(client)){
      keepOffsetProof.invalidate();throw fail(422,'原生保留偏移吸附未启用或预检进程已失效');
    }
    keepOffsetWorker=client;
    workerData=keepOffsetProof.consume(keepOffsetContext(keepOffsetWorker),raw);
    if(!workerData)throw fail(422,'缺少当前一次性原生保留偏移吸附预检，未写入');
  }

  if(raw.op===individualSnapOp){
    if(!objectIndividualSnapEnabled||!healthy(client)){
      individualSnapProof.invalidate();throw fail(422,'原生逐对象吸附未启用或预检进程已失效');
    }
    individualSnapWorker=client;
    workerData=individualSnapProof.consume(individualSnapContext(individualSnapWorker),raw);
    if(!workerData)throw fail(422,'缺少当前一次性原生逐对象吸附预检，未写入');
  }

  if(raw.op===activeSnapOp){
    if(!objectActiveSnapEnabled||!healthy(client)){
      activeSnapProof.invalidate();throw fail(422,'原生吸附到活动物体未启用或预检进程已失效');
    }
    activeSnapWorker=client;
    workerData=activeSnapProof.consume(activeSnapContext(activeSnapWorker),raw);
    if(!workerData)throw fail(422,'缺少当前一次性原生吸附到活动物体预检，未写入');
  }

  if(raw.op===geometryOriginOp){
    if(!geometryOriginEnabled||!healthy(client)){
      geometryOriginProof.invalidate();throw fail(422,'原生几何体到原点未启用或预检进程已失效');
    }
    geometryOriginWorker=client;
    workerData=geometryOriginProof.consume(geometryOriginContext(geometryOriginWorker),raw);
    if(!workerData)throw fail(422,'缺少当前一次性原生几何体到原点预检，未写入');
  }

  if(raw.op===autoSmoothOp){
    if(!objectAutoSmoothEnabled||!healthy(client)){
      autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();throw fail(422,'原生按角度自动平滑未启用或预检进程已失效');
    }
    autoSmoothWorker=client;
    workerData=autoSmoothProof.consume(autoSmoothContext(autoSmoothWorker),raw);
    if(!workerData)throw fail(422,'缺少当前一次性原生按角度自动平滑预检，未写入');
  }

  if(raw.op===autoSmoothAngleOp){
    if(!objectAutoSmoothAngleEnabled||!healthy(client)){
      autoSmoothAngleProof.invalidate();throw fail(422,'原生自动平滑角度修改未启用或预检进程已失效');
    }
    autoSmoothAngleWorker=client;
    angleConsumed=autoSmoothAngleProof.consume(autoSmoothAngleContext(autoSmoothAngleWorker),raw);
    if(!angleConsumed)throw fail(422,'缺少当前一次性原生角度修改预检，未写入');
    workerData=angleConsumed.worker;
  }

  if(raw.op===originToGeometryOp){
    if(!originToGeometryEnabled||!healthy(client)){
      originToGeometryProof.invalidate();throw fail(422,'原生原点到几何体未启用或预检进程已失效');
    }
    originToGeometryWorker=client;
    originConsumed=originToGeometryProof.consume(originToGeometryContext(originToGeometryWorker),raw);
    if(!originConsumed)throw fail(422,'缺少当前一次性原生原点到几何体预检，未写入');
    workerData=originConsumed.worker;
  }

  if(raw.op===originToSurfaceOp){
    if(!originToSurfaceEnabled||!healthy(client)){
      originToSurfaceProof.invalidate();throw fail(422,'原生原点到表面质心未启用或预检进程已失效');
    }
    originToSurfaceWorker=client;
    surfaceConsumed=originToSurfaceProof.consume(originToSurfaceContext(originToSurfaceWorker),raw);
    if(!surfaceConsumed)throw fail(422,'缺少当前一次性原生原点到表面质心预检，未写入');
    workerData=surfaceConsumed.worker;
  }

  if(raw.op===originToVolumeOp){
    if(!originToVolumeEnabled||!healthy(client)){
      invalidateVolumeScope();throw fail(422,'原生原点到体积质心未启用或预检进程已失效');
    }
    originToVolumeWorker=client;
    volumeConsumed=originToVolumeProof.consume(originToVolumeContext(originToVolumeWorker),raw);
    if(!volumeConsumed)throw fail(422,'缺少当前一次性原生原点到体积质心预检，未写入');
    workerData=volumeConsumed.worker;
  }

  if(raw.op==='cursor_place'&&raw.data?.target==='ORIGIN_MATRIX'){
    if(!cursorOriginResetEnabled||Object.keys(raw).length!==4||
      !Object.prototype.hasOwnProperty.call(raw,'object')||
      (raw.object!==null&&(typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')))||
      !raw.data||Array.isArray(raw.data)||typeof raw.data!=='object'||Object.keys(raw.data).length!==1)
      throw fail(422,'完整游标重置已停用或参数无效');
  }

  if(raw.op==='object_shading'&&(!objectShadeEnabled||!validObjectShadingRequest(raw)))
    throw fail(422,'原生物体着色尚未启用或参数无效，未写入');
  // Explicit opt-out kill switch; every deletion still needs exact confirmation.
  if(raw.op==='delete_mesh_object'){
    if(!objectDeleteEnabled)throw fail(422,'对象删除已停用，未启用');
    const d=raw.data,n=raw.object;
    if(Object.keys(raw).length!==4||typeof n!=='string'||Buffer.byteLength(n,'utf8')<1||
       Buffer.byteLength(n,'utf8')>63||[...n].some(c=>c.codePointAt(0)<32||c.codePointAt(0)===127)||
       !d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==3||
       d.mode!=='OBJECT'||d.confirm!==true||!Array.isArray(d.selected)||
       d.selected.length!==1||d.selected[0]!==n)
      throw fail(422,'未明确确认当前选中的一个网格对象，未删除');
  }
  if(raw.op==='delete_mesh_object_preserve_material'){
    if(!materialPreserveEnabled||Object.keys(raw).length!==4||!validPreserveName(raw.object)){
      materialPreserveProof.invalidate();throw fail(422,'独占材质保留删除已禁用，未启用或参数无效');
    }
    workerData=materialPreserveProof.consume(materialPreserveContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前明确确认的独占材质 Fake User 原生预检，未写入');
  }
  if(raw.op==='to_sphere'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'球形化参数无效');
  if(raw.op==='shrink_fatten'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'法向缩放参数无效');
  if(raw.op==='bisect_mesh'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'平分参数无效');
  if(raw.op==='planarize_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'面平面化参数无效');
  if(raw.op==='solidify_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'面实体化参数无效');
  if(raw.op==='split_nonplanar_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'拆分非平面参数无效');
  if(raw.op==='dissolve_degenerate'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'退化溶解参数无效');
  if(raw.op==='outset_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'外插参数无效');
  if(raw.op==='extrude_individual_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'独立面挤出参数无效');
  if(raw.op==='inset_individual_faces'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'独立面内插参数无效');
  if(raw.op==='extrude_along_normals'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'沿法线挤出参数无效');
  if(raw.op==='delete_edge_loop'){
    if(!deleteLoopEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      deleteLoopProof.invalidate();throw fail(422,'删除边循环已禁用或参数无效');
    }
    workerData=deleteLoopProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生删除边循环预览确认，未写入');
  }
  if(raw.op==='subdivide_wire'){
    if(!subdivideWireEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      subdivideWireProof.invalidate();throw fail(422,'细分独立裸边已禁用或参数无效');
    }
    workerData=subdivideWireProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生细分独立裸边预览确认，未写入');
  }
  if(raw.op==='extrude_vertex_wire'){
    if(!extrudeVertexEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      extrudeVertexProof.invalidate();throw fail(422,'挤出独立顶点已禁用或参数无效');
    }
    workerData=extrudeVertexProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生挤出独立顶点预览确认，未写入');
  }
  if(raw.op==='collapse_wire'){
    if(!collapseEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      collapseProof.invalidate();throw fail(422,'独立线链塌陷已禁用或参数无效');
    }
    workerData=collapseProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生塌陷预览确认，未写入');
  }
  if(raw.op==='spin_wire'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'旋绕参数无效');
  if(raw.op==='vertex_bevel'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'顶点倒角参数无效');
  if(raw.op==='grid_fill'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'网格填充参数无效');
  if(raw.op==='proportional_move'&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'比例编辑参数无效');
  if(['knife_segment','knife_path','knife_folded_path'].includes(raw.op)&&(Object.keys(raw).length!==4||
    typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
    !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'刀切参数无效');
  const w=await live();
  const old=versionFile(info.entries[info.cursor]);
  if(raw.op===keepOffsetOp&&(w!==keepOffsetWorker||client!==w||!healthy(w)))
    throw fail(422,'原生保留偏移吸附预检进程已失效，未写入');
  if(raw.op===individualSnapOp&&(w!==individualSnapWorker||client!==w||!healthy(w)))
    throw fail(422,'原生逐对象吸附预检进程已失效，未写入');
  if(raw.op===activeSnapOp&&(w!==activeSnapWorker||client!==w||!healthy(w)))
    throw fail(422,'原生吸附到活动物体预检进程已失效，未写入');
  if(raw.op===geometryOriginOp&&(w!==geometryOriginWorker||client!==w||!healthy(w)))
    throw fail(422,'原生几何体到原点预检进程已失效，未写入');
  if(raw.op===autoSmoothOp&&(w!==autoSmoothWorker||client!==w||!healthy(w)))
    throw fail(422,'原生按角度自动平滑预检进程已失效，未写入');
  if(raw.op===autoSmoothAngleOp&&(w!==autoSmoothAngleWorker||client!==w||!healthy(w)))
    throw fail(422,'原生角度修改预检进程已失效，未写入');
  if(raw.op===originToGeometryOp&&(w!==originToGeometryWorker||client!==w||!healthy(w)))
    throw fail(422,'原生原点到几何体预检进程已失效，未写入');
  if(raw.op===originToSurfaceOp&&(w!==originToSurfaceWorker||client!==w||!healthy(w)))
    throw fail(422,'原生原点到表面质心预检进程已失效，未写入');
  if(raw.op===originToVolumeOp&&(w!==originToVolumeWorker||client!==w||!healthy(w))){
    invalidateVolumeScope();throw fail(422,'原生原点到体积质心预检进程已失效，未写入');
  }
  if(raw.op==='undo'||raw.op==='redo'||raw.op==='history'){
    const cursor=raw.op==='history'?raw.data?.index:info.cursor+(raw.op==='undo'?-1:1);
    if(!Number.isSafeInteger(cursor)||cursor<0||cursor>=info.entries.length) throw fail(422,'没有可用的历史版本');
    if(cursor===info.cursor) return shape(cache);
    try{
      const rename=historyRename(info.cursor,cursor);
      const object=rename&&raw.object===rename.from?rename.to:raw.object;
      const r=await rpc(w,{op:'load',path:versionFile(info.entries[cursor]),object});
      await journal({...info,cursor,revision:info.revision+1}); ui30Bridge.published(); cache=r;
      return {...shape(r),...(rename?{selectionRename:rename}:{})};
    }catch(e){await restoreWorker(w,old);throw e;}
  }
  const adjust=raw.op==='adjust_primitive'?info.lastAdd?.settings:null;
  if(raw.op==='adjust_primitive'&&(!adjust||info.lastAdd.id!==info.entries[info.cursor]||
       adjust.name!==raw.object||adjust.kind!==raw.data?.kind||
       (adjust.geometryMode||'object')!==(raw.data?.geometryMode||'object')))
    throw fail(409,'只可以调整当前最后一次添加的几何体');
  const vid=randomUUID();
  const output=versionFile(vid);
  try{
    if(adjust?.geometryMode==='edit'){
      if(info.cursor<1)throw fail(409,'没有保留创建前的存档，不能调整当前添加');
      await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor-1]),object:raw.object});
    }
    const r=await rpc(w,{op:raw.op,object:raw.object,data:workerData,output});
    if(raw.op===keepOffsetOp&&(client!==w||!healthy(w)||!validateKeepOffsetCommit(r,workerData.expected)))throw fail(422,'原生保留偏移吸附回执不一致，未写入');
    if(raw.op===individualSnapOp&&(client!==w||!healthy(w)||!validateIndividualSnapCommit(r,workerData.expected)))throw fail(422,'原生逐对象吸附回执不一致，未写入');
    if(raw.op===activeSnapOp&&(client!==w||!healthy(w)||!validateActiveSnapCommit(r,workerData.expected)))throw fail(422,'原生吸附到活动物体回执不一致，未写入');
    if(raw.op===geometryOriginOp&&(client!==w||!healthy(w)||!validateGeometryOriginCommit(r,workerData.expected)))throw fail(422,'原生几何体到原点回执不一致，未写入');
    if(raw.op===autoSmoothOp&&(client!==w||!healthy(w)||!validateAutoSmoothCommit(r,workerData.expected)))throw fail(422,'原生按角度自动平滑回执不一致，未写入');
    if(raw.op===autoSmoothAngleOp&&(client!==w||!healthy(w)||
       !autoSmoothAngleProof.verify(r,{...shape(r),revision:info.revision+1},angleConsumed,info.revision)))
      throw fail(422,'原生自动平滑角度回执不一致，未写入');
    if(raw.op===originToGeometryOp&&(client!==w||!healthy(w)||
       !originToGeometryProof.verify(r,{...shape(r),revision:info.revision+1},originConsumed,info.revision)))
      throw fail(422,'原生原点到几何体回执不一致，未写入');
    if(raw.op===originToSurfaceOp&&(client!==w||!healthy(w)||
       !originToSurfaceProof.verify(r,{...shape(r),revision:info.revision+1},surfaceConsumed,info.revision)))
      throw fail(422,'原生原点到表面质心回执不一致，未写入');
    if(raw.op===originToVolumeOp){
      // Re-observe the actual post-save snapshot, not the predicted plan.
      // The one-shot final proof is consumed only immediately before the
      // atomic journal rename, after the output and temp journal sync.
      if(client!==w||!healthy(w))throw fail(422,'原生体积质心预检进程已失效，未写入');
      observeOriginState(raw.object,r);
      return await commit(vid,r,raw.op,null,()=>{
        if(client!==w||!healthy(w)||!originToVolumeProof.verify(r,{...shape(r),revision:info.revision+1},volumeConsumed,info.revision,originToVolumeContext(w)))
          throw fail(422,'原生原点到体积质心回执或当前作用域不一致，未写入');
      });
    }
    if(raw.op==='object_shading'&&!validObjectShadingReceipt(r,raw))throw fail(422,'原生物体着色回执不一致，未写入');
    return await commit(vid,r,raw.op==='normals'&&raw.data?.method==='FLIP'?'normals_flip':raw.op,raw.op==='rename_mesh'?{from:raw.object,to:r.mesh.name}:null);
  }catch(e){
    if(raw.op===originToVolumeOp)invalidateVolumeScope();
    await restoreWorker(w,old);
    await discardOutput(w,output);
    throw e;
  }
}
function enqueue(job){
  if(pendingCount>=16) throw fail(503,'操作队列已满，请稍候');
  pendingCount++;
  const out=queue.then(job);
  queue=out.then(()=>{},()=>{}).finally(()=>pendingCount--);
  return out;
}
function send(res,status,value){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
async function payload(req){
  let size=0;
  const chunks=[];
  for await(const chunk of req){
    size+=chunk.length;
    if(size>65536) throw fail(413,'指令过长');
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail(400,'无效 JSON');}
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
function protect(res){
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
}
async function handle(req,res){
  protect(res);
  const host=req.headers.host;
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host||'')) throw fail(403,'仅允许本机访问');
  const url=new URL(req.url,'http://'+host);
  const p=url.pathname;
  if(UI30_ROUTES.includes(p)){
    if(req.method!=='POST'||url.search||req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原生物体选择未获本机授权');
    const data=await readUI30Body(req),input={path:p,method:req.method,host,origin:req.headers.origin,token:req.headers['x-modeler-token'],session:req.headers['x-modeler-ui30-session']};
    res.once('close',()=>{if(!res.writableEnded)ui30Bridge.disconnected(input,data);});
    const result=await ui30Bridge.route(input,data);return send(res,result.status,result.body);
  }
  if(p==='/api/version'&&req.method==='GET') return send(res,200,{revision:info.revision});
  if(p==='/api/state'&&req.method==='GET') {
    const name=url.searchParams.get('object');
    const v=await enqueue(async()=>{
      ui30Bridge.observeFocus(name);
      collapseProof.observeObject(name);deleteLoopProof.observeObject(name);subdivideWireProof.observeObject(name);extrudeVertexProof.observeObject(name);materialPreserveProof.observeObject(name);keepOffsetProof.observeObject(name);individualSnapProof.observeObject(name);activeSnapProof.observeObject(name);geometryOriginProof.observeObject(name);autoSmoothProof.observeObject(name);observeAngleFocus(name);observeOriginFocus(name);
      const snapshot=name && cache?.mesh?.name!==name ? await rpc(await live(),{op:'read',object:name}) : cache;
      observeOriginState(name,snapshot);
      return shape(snapshot);
    });
    return send(res,200,{...v,token});
  }
  if((p==='/api/material-library'||p==='/api/material-library-bind')&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'材质库读取未获本机授权');
    const params=url.searchParams,keys=['object','revision','q'];
    if([...params.keys()].some(key=>!keys.includes(key))||keys.some(key=>params.getAll(key).length!==1))
      throw fail(400,'材质库读取参数无效');
    const object=params.get('object'),rawRevision=params.get('revision'),q=params.get('q');
    const revision=Number(rawRevision);
    if(!object||object.length>256||object.includes('\u0000')||q.includes('\u0000')||Buffer.byteLength(q,'utf8')>63||
       !/^(0|[1-9][0-9]*)$/.test(rawRevision)||!Number.isSafeInteger(revision))
      throw fail(400,'材质库读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取项目材质库');
      const read=p==='/api/material-library-bind'?'read_material_library_bind':'read_material_library';
      const native=await rpc(await live(),{op:read,object,q});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/material-slot-faces'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'按材质槽选面未获本机授权');
    const params=url.searchParams,keys=['object','revision','index'];
    if([...params.keys()].some(key=>!keys.includes(key))||keys.some(key=>params.getAll(key).length!==1))
      throw fail(400,'材质槽选面读取参数无效');
    const object=params.get('object'),rawRevision=params.get('revision'),rawIndex=params.get('index');
    const revision=Number(rawRevision),index=Number(rawIndex);
    if(!object||object.length>256||object.includes('\u0000')||!/^(0|[1-9][0-9]*)$/.test(rawRevision)||
       !/^(0|[1-9][0-9]*)$/.test(rawIndex)||!Number.isSafeInteger(revision)||!Number.isSafeInteger(index)||index>=128)
      throw fail(400,'材质槽选面读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取所选材质槽');
      const native=await rpc(await live(),{op:'read_material_slot_faces',object,index});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/uv'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'UV 读取未获本机授权');
    const params=url.searchParams,required=['object','revision','map'],keys=[...required,'pins'];
    if([...params.keys()].some(key=>!keys.includes(key))||required.some(key=>params.getAll(key).length!==1)||
       params.getAll('pins').length>1||(params.has('pins')&&params.get('pins')!=='1'))
      throw fail(400,'UV 读取参数无效');
    const object=params.get('object'),map=params.get('map'),rawRevision=params.get('revision');
    const revision=Number(rawRevision);
    if(!object||object.length>256||object.includes('\u0000')||!map||Buffer.byteLength(map,'utf8')>63||map.includes('\u0000')||
      !/^(0|[1-9][0-9]*)$/.test(rawRevision)||!Number.isSafeInteger(revision))
      throw fail(400,'UV 读取参数无效');
    const result=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取 UV');
      const value=await rpc(await live(),{op:'read_uv',object,map,pins:params.get('pins')==='1'});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-linear'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
      !data.transform||typeof data.transform!=='object')throw fail(400,'变换预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_linear',object:data.object,data:data.transform});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-inset'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.inset||typeof data.inset!=='object')throw fail(400,'内插预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_inset',object:data.object,data:data.inset});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-delete'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.delete||typeof data.delete!=='object')throw fail(400,'删除预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_delete',object:data.object,data:data.delete});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-single-user-mesh'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256)throw fail(400,'解除共享预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_single_user_mesh',object:data.object});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-normals'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.normals||typeof data.normals!=='object')throw fail(400,'重算法线预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_normals',object:data.object,data:data.normals});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-apply-transform'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.transform||typeof data.transform!=='object')throw fail(400,'应用变换预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_apply_transform',object:data.object,data:data.transform});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-origin-to-cursor'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256)throw fail(400,'设置原点预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_origin_to_cursor',object:data.object});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-duplicate'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.duplicate||typeof data.duplicate!=='object')throw fail(400,'复制对象预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_duplicate',object:data.object,data:data.duplicate});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/proportional-preview'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==5||typeof data.object!=='string'||!data.object||
       data.object.length>256||data.object.includes('\u0000')||!Number.isSafeInteger(data.revision)||
       !Array.isArray(data.ids)||data.ids.length<1||data.ids.length>10000||
       !data.ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<10000)||new Set(data.ids).size!==data.ids.length||
       typeof data.radius!=='number'||!Number.isFinite(data.radius)||data.radius<.001||data.radius>100||
       typeof data.connected!=='boolean')throw fail(400,'比例编辑预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'proportional_preview',object:data.object,
        data:{ids:data.ids,radius:data.radius,connected:data.connected}});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/select-checker'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'选区请求未获本机授权');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==3||!Number.isSafeInteger(data.revision)||data.revision<0||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.selection||Array.isArray(data.selection)||typeof data.selection!=='object')throw fail(400,'间隔取消选择请求无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'select_checker',object:data.object,data:data.selection});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/select-region'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'选区请求未获本机授权');
    const data=await payload(req);
    if(!data||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.selection||typeof data.selection!=='object')throw fail(400,'选区扩展参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'select_region',object:data.object,data:data.selection});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-item-center'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.center||typeof data.center!=='object')throw fail(400,'选区中心预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_item_center',object:data.object,data:data.center});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-join-tri-pair'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.triPair||typeof data.triPair!=='object')throw fail(400,'三角对预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_join_tri_pair',object:data.object,data:data.triPair});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-duplicate-elements'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.duplicate||typeof data.duplicate!=='object')throw fail(400,'复制网格选区预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_duplicate_elements',object:data.object,data:data.duplicate});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-triangulate-faces'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.triangulate||typeof data.triangulate!=='object')throw fail(400,'三角化预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_triangulate_faces',object:data.object,data:data.triangulate});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-fill-rim'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.fill||typeof data.fill!=='object')throw fail(400,'补面预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_fill_rim',object:data.object,data:data.fill});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-bridge-rims'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.bridge||typeof data.bridge!=='object')throw fail(400,'桥接预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_bridge_rims',object:data.object,data:data.bridge});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-split-faces'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.split||typeof data.split!=='object')throw fail(400,'原地拆分预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_split_faces',object:data.object,data:data.split});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-extrude'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.extrude||typeof data.extrude!=='object')throw fail(400,'挤出预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_extrude',object:data.object,data:data.extrude});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-join'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.join||typeof data.join!=='object')throw fail(400,'合并对象预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_join',object:data.object,data:data.join});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-vertex-slide'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.slide||typeof data.slide!=='object')throw fail(400,'顶点滑移预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_vertex_slide',object:data.object,data:data.slide});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-separate'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.separate||typeof data.separate!=='object')throw fail(400,'分离预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_separate',object:data.object,data:data.separate});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-limited-dissolve'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.dissolve||typeof data.dissolve!=='object')throw fail(400,'有限溶解预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_limited_dissolve',object:data.object,data:data.dissolve});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-dissolve'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.dissolve||typeof data.dissolve!=='object')throw fail(400,'溶解边预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_dissolve',object:data.object,data:data.dissolve});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-edge-loop'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!deleteLoopEnabled)throw fail(422,'删除边循环已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.edgeLoop||typeof data.edgeLoop!=='object'||Array.isArray(data.edgeLoop))throw fail(400,'删除边循环预览参数无效');
    const result=await enqueue(async()=>{
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_delete_edge_loop',object:data.object,data:data.edgeLoop});
        const proof=deleteLoopProof.issue(collapseContext(),data.object,data.sequence,data.edgeLoop,value);
        if(!proof)throw fail(422,'原生删除边循环预览回执无法签发');
        return {...value,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-edge-loop'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'取消请求未获本机授权');
    if(!deleteLoopEnabled)throw fail(422,'删除边循环已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'删除边循环取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('deleteLoop',deleteLoopProof.cancel(collapseContext(),data.object,data.sequence,data.proof)),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-subdivide-wire'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!subdivideWireEnabled)throw fail(422,'细分独立裸边已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.subdivide||typeof data.subdivide!=='object'||Array.isArray(data.subdivide))throw fail(400,'细分独立裸边预览参数无效');
    const result=await enqueue(async()=>{
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_subdivide_wire',object:data.object,data:data.subdivide});
        const proof=subdivideWireProof.issue(collapseContext(),data.object,data.sequence,data.subdivide,value);
        if(!proof)throw fail(422,'原生细分独立裸边预览回执无法签发');
        return {...value,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-extrude-vertex'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!extrudeVertexEnabled)throw fail(422,'挤出独立顶点已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.extrudeVertex||typeof data.extrudeVertex!=='object'||Array.isArray(data.extrudeVertex))throw fail(400,'挤出独立顶点预览参数无效');
    const result=await enqueue(async()=>{
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_extrude_vertex',object:data.object,data:data.extrudeVertex});
        const proof=extrudeVertexProof.issue(collapseContext(),data.object,data.sequence,data.extrudeVertex,value);
        if(!proof)throw fail(422,'原生挤出独立顶点预览回执无法签发');
        return {...value,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-subdivide-wire'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'取消请求未获本机授权');
    if(!subdivideWireEnabled)throw fail(422,'细分独立裸边已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'细分独立裸边取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('subdivideWire',subdivideWireProof.cancel(collapseContext(),data.object,data.sequence,data.proof)),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-extrude-vertex'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'取消请求未获本机授权');
    if(!extrudeVertexEnabled)throw fail(422,'挤出独立顶点已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'挤出独立顶点取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('extrudeVertex',extrudeVertexProof.cancel(collapseContext(),data.object,data.sequence,data.proof)),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-collapse'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!collapseEnabled)throw fail(422,'独立线链塌陷已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.collapse||typeof data.collapse!=='object'||Array.isArray(data.collapse))throw fail(400,'独立线链塌陷预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_collapse',object:data.object,data:data.collapse});
        const proof=collapseProof.issue(collapseContext(),data.object,data.sequence,data.collapse,value);
        if(!proof)throw fail(422,'原生塌陷预览回执无法签发');
        return {...value,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){
        // Native scratch preview should not mutate the archive; restore the
        // worker from the committed file on any rejected or failed probe.
        await restoreWorker(w,old);
        throw e;
      }
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-collapse'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'请求未获本机授权');
    if(!collapseEnabled)throw fail(422,'独立线链塌陷已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
      typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'塌陷取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('collapse',collapseProof.cancel(collapseContext(),data.object,data.sequence,data.proof)),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preflight-material-preserve-delete'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'独占材质删除预检未获本机授权');
    if(!materialPreserveEnabled)throw fail(422,'独占材质保留删除已禁用，未启用');
    const data=await payload(req),n=data?.object,d=data?.selection;
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||
       data.sequence<1||!validPreserveName(n)||!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==2||
       d.mode!=='OBJECT'||!Array.isArray(d.selected)||d.selected.length!==1||d.selected[0]!==n)
      throw fail(400,'独占材质保留删除预检参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preflight_preserve_material_delete',object:n,data:d});
        const proof=materialPreserveProof.issue(materialPreserveContext(),n,data.sequence,d,value);
        if(!proof)throw fail(422,'原生独占材质预检回执无法绑定');
        const {scopeSignature,...receipt}=value;
        return {...receipt,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-material-preserve-delete'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'请求未获本机授权');
    if(!materialPreserveEnabled)throw fail(422,'独占材质保留删除已禁用，未启用');
    const d=await payload(req);
    if(!d||Object.keys(d).length!==4||!Number.isSafeInteger(d.revision)||!Number.isSafeInteger(d.sequence)||
      d.sequence<1||!validPreserveName(d.object)||typeof d.proof!=='string'||!/^[0-9a-f]{64}$/.test(d.proof))
      throw fail(400,'独占材质取消参数无效');
    const value=await enqueue(async()=>{
      if(d.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('materialPreserve',materialPreserveProof.cancel(materialPreserveContext(),d.object,d.sequence,d.proof)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-objects-to-cursor-keep-offset'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'保留偏移吸附预检未获本机授权');
    if(!objectKeepOffsetEnabled)throw fail(422,'原生保留偏移吸附尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseKeepOffsetPreflight(raw);
      if(!data)throw fail(400,'保留偏移吸附预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_objects_to_cursor_keep_offset',object:data.object,data:data.selection});
        if(client!==w||!healthy(w))throw fail(422,'原生保留偏移吸附预检进程已失效');
        const receipt=keepOffsetProof.issue(keepOffsetContext(w),data,native);
        if(!receipt)throw fail(422,'原生保留偏移吸附预检回执无法签发');
        return receipt;
      }catch(e){keepOffsetProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-objects-to-cursor-keep-offset'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'保留偏移吸附取消未获本机授权');
    if(!objectKeepOffsetEnabled)throw fail(422,'原生保留偏移吸附尚未启用');
    const data=parseKeepOffsetCancel(await payload(req));
    if(!data)throw fail(400,'保留偏移吸附取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('keepOffset',keepOffsetProof.cancel(keepOffsetContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-objects-to-cursor-individual'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'逐对象吸附预检未获本机授权');
    if(!objectIndividualSnapEnabled)throw fail(422,'原生逐对象吸附尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseIndividualSnapPreflight(raw);
      if(!data)throw fail(400,'逐对象吸附预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_objects_to_cursor_individual',object:data.object,data:data.selection});
        if(client!==w||!healthy(w))throw fail(422,'原生逐对象吸附预检进程已失效');
        const receipt=individualSnapProof.issue(individualSnapContext(w),data,native);
        if(!receipt)throw fail(422,'原生逐对象吸附预检回执无法签发');
        return receipt;
      }catch(e){individualSnapProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-objects-to-cursor-individual'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'逐对象吸附取消未获本机授权');
    if(!objectIndividualSnapEnabled)throw fail(422,'原生逐对象吸附尚未启用');
    const data=parseIndividualSnapCancel(await payload(req));
    if(!data)throw fail(400,'逐对象吸附取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('individualSnap',individualSnapProof.cancel(individualSnapContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-objects-to-active'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'吸附到活动物体预检未获本机授权');
    if(!objectActiveSnapEnabled)throw fail(422,'原生吸附到活动物体尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseActiveSnapPreflight(raw);
      if(!data)throw fail(400,'吸附到活动物体预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_objects_to_active',object:data.object,data:data.selection});
        if(client!==w||!healthy(w))throw fail(422,'原生吸附到活动物体预检进程已失效');
        const receipt=activeSnapProof.issue(activeSnapContext(w),data,native);
        if(!receipt)throw fail(422,'原生吸附到活动物体预检回执无法签发');
        return receipt;
      }catch(e){activeSnapProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-objects-to-active'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'吸附到活动物体取消未获本机授权');
    if(!objectActiveSnapEnabled)throw fail(422,'原生吸附到活动物体尚未启用');
    const data=parseActiveSnapCancel(await payload(req));
    if(!data)throw fail(400,'吸附到活动物体取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('activeSnap',activeSnapProof.cancel(activeSnapContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-geometry-to-origin'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'几何体到原点预检未获本机授权');
    if(!geometryOriginEnabled)throw fail(422,'原生几何体到原点尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseGeometryOriginPreflight(raw);
      if(!data)throw fail(400,'几何体到原点预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_geometry_to_origin',object:data.object,data:data.selection});
        if(client!==w||!healthy(w))throw fail(422,'原生几何体到原点预检进程已失效');
        const receipt=geometryOriginProof.issue(geometryOriginContext(w),data,native);
        if(!receipt)throw fail(422,'原生几何体到原点预检回执无法签发');
        return receipt;
      }catch(e){geometryOriginProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-geometry-to-origin'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'几何体到原点取消未获本机授权');
    if(!geometryOriginEnabled)throw fail(422,'原生几何体到原点尚未启用');
    const data=parseGeometryOriginCancel(await payload(req));
    if(!data)throw fail(400,'几何体到原点取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('geometryOrigin',geometryOriginProof.cancel(geometryOriginContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-object-auto-smooth'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'按角度自动平滑预检未获本机授权');
    if(!objectAutoSmoothEnabled)throw fail(422,'原生按角度自动平滑尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseAutoSmoothPreflight(raw);
      if(!data)throw fail(400,'按角度自动平滑预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_object_auto_smooth',object:data.object,data:data.selection});
        if(client!==w||!healthy(w))throw fail(422,'原生按角度自动平滑预检进程已失效');
        const receipt=autoSmoothProof.issue(autoSmoothContext(w),data,native);
        if(!receipt)throw fail(422,'原生按角度自动平滑预检回执无法签发');
        return receipt;
      }catch(e){autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-object-auto-smooth'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'按角度自动平滑取消未获本机授权');
    if(!objectAutoSmoothEnabled)throw fail(422,'原生按角度自动平滑尚未启用');
    const data=parseAutoSmoothCancel(await payload(req));
    if(!data)throw fail(400,'按角度自动平滑取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('autoSmooth',autoSmoothProof.cancel(autoSmoothContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-object-auto-smooth-angle'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'修改自动平滑角度预检未获本机授权');
    if(!objectAutoSmoothAngleEnabled)throw fail(422,'原生自动平滑角度修改尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseAutoSmoothAnglePreflight(raw);
      if(!data)throw fail(400,'修改自动平滑角度预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      observeAngleFocus(data.object);
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_object_auto_smooth_angle',object:data.object,data:data.selection});
        const snapshot=await rpc(w,{op:'read',object:data.object});
        if(client!==w||!healthy(w))throw fail(422,'原生自动平滑角度预检进程已失效');
        const receipt=autoSmoothAngleProof.issue(autoSmoothAngleContext(w),data,native,shape(snapshot));
        if(!receipt)throw fail(422,'原生自动平滑角度预检回执无法签发');
        return receipt;
      }catch(e){autoSmoothAngleProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-object-auto-smooth-angle'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'修改自动平滑角度取消未获本机授权');
    if(!objectAutoSmoothAngleEnabled)throw fail(422,'原生自动平滑角度修改尚未启用');
    const data=parseAutoSmoothAngleCancel(await payload(req));
    if(!data)throw fail(400,'修改自动平滑角度取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('autoSmoothAngle',autoSmoothAngleProof.cancel(autoSmoothAngleContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-origin-to-geometry'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到几何体预检未获本机授权');
    if(!originToGeometryEnabled)throw fail(422,'原生原点到几何体尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseOriginToGeometryPreflight(raw);
      if(!data)throw fail(400,'原点到几何体预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      observeOriginFocus(data.object);
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_origin_to_geometry',object:data.object,data:data.selection});
        const snapshot=await rpc(w,{op:'read',object:data.object});
        if(client!==w||!healthy(w))throw fail(422,'原生原点到几何体预检进程已失效');
        observeOriginState(data.object,snapshot);
        const receipt=originToGeometryProof.issue(originToGeometryContext(w),data,native,snapshot,shape(snapshot));
        if(!receipt)throw fail(422,'原生原点到几何体预检回执无法签发');
        return receipt;
      }catch(e){originToGeometryProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-origin-to-geometry'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到几何体取消未获本机授权');
    if(!originToGeometryEnabled)throw fail(422,'原生原点到几何体尚未启用');
    const data=parseOriginToGeometryCancel(await payload(req));
    if(!data)throw fail(400,'原点到几何体取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('originToGeometry',originToGeometryProof.cancel(originToGeometryContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-origin-to-surface'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到表面质心预检未获本机授权');
    if(!originToSurfaceEnabled)throw fail(422,'原生原点到表面质心尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseOriginToSurfacePreflight(raw);
      if(!data)throw fail(400,'原点到表面质心预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      observeOriginFocus(data.object);
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_origin_to_surface',object:data.object,data:data.selection});
        const snapshot=await rpc(w,{op:'read',object:data.object});
        if(client!==w||!healthy(w))throw fail(422,'原生原点到表面质心预检进程已失效');
        observeOriginState(data.object,snapshot);
        const receipt=originToSurfaceProof.issue(originToSurfaceContext(w),data,native,snapshot,shape(snapshot));
        if(!receipt)throw fail(422,'原生原点到表面质心预检回执无法签发');
        return receipt;
      }catch(e){originToSurfaceProof.invalidate();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-origin-to-surface'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到表面质心取消未获本机授权');
    if(!originToSurfaceEnabled)throw fail(422,'原生原点到表面质心尚未启用');
    const data=parseOriginToSurfaceCancel(await payload(req));
    if(!data)throw fail(400,'原点到表面质心取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('originToSurface',originToSurfaceProof.cancel(originToSurfaceContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-origin-to-volume'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到体积质心预检未获本机授权');
    if(!originToVolumeEnabled)throw fail(422,'原生原点到体积质心尚未启用');
    const raw=await payload(req);
    const value=await enqueue(async()=>{
      collapseProof.invalidate();
      deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const data=parseOriginToVolumePreflight(raw);
      if(!data)throw fail(400,'原点到体积质心预检参数无效');
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      observeOriginFocus(data.object);
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const native=await rpc(w,{op:'preflight_origin_to_volume',object:data.object,data:data.selection});
        const snapshot=await rpc(w,{op:'read',object:data.object});
        if(client!==w||!healthy(w))throw fail(422,'原生原点到体积质心预检进程已失效');
        observeOriginState(data.object,snapshot);
        const receipt=originToVolumeProof.issue(originToVolumeContext(w),data,native,snapshot,shape(snapshot));
        if(!receipt)throw fail(422,'原生原点到体积质心预检回执无法签发');
        return receipt;
      }catch(e){invalidateVolumeScope();await restoreWorker(w,old);throw e;}
    });
    return send(res,200,value);
  }
  if(p==='/api/cancel-origin-to-volume'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'原点到体积质心取消未获本机授权');
    if(!originToVolumeEnabled)throw fail(422,'原生原点到体积质心尚未启用');
    const data=parseOriginToVolumeCancel(await payload(req));
    if(!data)throw fail(400,'原点到体积质心取消参数无效');
    const value=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:ui30Bridge.peerCancelled('originToVolume',originToVolumeProof.cancel(originToVolumeContext(),data)),revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preflight-object-delete'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'对象删除预检未获本机授权');
    if(!objectDeleteEnabled)throw fail(422,'对象删除已停用，未启用');
    const data=await payload(req),n=data?.object,d=data?.selection;
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||
       data.sequence<1||typeof n!=='string'||Buffer.byteLength(n,'utf8')<1||Buffer.byteLength(n,'utf8')>63||
       [...n].some(c=>c.codePointAt(0)<32||c.codePointAt(0)===127)||
       !d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==2||d.mode!=='OBJECT'||
       !Array.isArray(d.selected)||d.selected.length!==1||d.selected[0]!==n)
      throw fail(400,'对象删除预检参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preflight_object_delete',object:n,data:d});
        return {...value,revision:info.revision,sequence:data.sequence};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-weld'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.weld||typeof data.weld!=='object')throw fail(400,'按距离合并预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_weld',object:data.object,data:data.weld});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-bevel'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.bevel||typeof data.bevel!=='object')throw fail(400,'倒角预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_bevel',object:data.object,data:data.bevel});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-frame'&&req.method==='POST') {
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data || typeof data.frame!=='number'||!Number.isFinite(data.frame)||Math.abs(data.frame)>1048574||
       !Number.isSafeInteger(data.sequence)||data.sequence<1||
       (data.object!=null&&(typeof data.object!=='string'||data.object.length>256)))throw fail(400,'预览帧参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新读取');
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      const value=await rpc(await live(),{op:'preview_frame',frame:data.frame,object:data.object});
      return {...shape(value),sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-reorder-pair'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    const validName=x=>typeof x==='string'&&x.length>0&&x.length<=63;
    if(!data||!validName(data.object)||!Array.isArray(data.order)||data.order.length!==2||
        !data.order.every(validName)||data.order[0]===data.order[1])throw fail(400,'堆栈预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新预览');
      const value=await rpc(await live(),{op:'preview_reorder_pair',object:data.object,data:{order:data.order}});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-bake-mirror'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    const validName=x=>typeof x==='string'&&x.length>0&&x.length<=256;
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||!validName(data.object)||
       !validName(data.bake?.modifier))throw fail(400,'应用镜像预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新预览');
      const value=await rpc(await live(),{op:'preview_bake_mirror',object:data.object,data:data.bake});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-bake-boolean'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    const validName=x=>typeof x==='string'&&x.length>0&&x.length<=256;
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||!validName(data.object)||
       !validName(data.bake?.operand)||data.bake.modifier!=='Web Boolean'||
       !['DIFFERENCE','UNION','INTERSECT'].includes(data.bake.operation))throw fail(400,'应用布尔预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新预览');
      const value=await rpc(await live(),{op:'preview_bake_boolean',object:data.object,data:data.bake});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-boolean'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    const validName=x=>typeof x==='string'&&x.length>0&&x.length<=256;
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||!validName(data.object)||
       !validName(data.operand)||!['DIFFERENCE','UNION','INTERSECT'].includes(data.operation))throw fail(400,'布尔预览参数无效');
    const pair=data.selected!==undefined;
    if(pair&&(!Array.isArray(data.selected)||data.selected.length!==2||!data.selected.every(validName)))throw fail(400,'快速布尔预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();keepOffsetProof.invalidate();individualSnapProof.invalidate();activeSnapProof.invalidate();geometryOriginProof.invalidate();autoSmoothProof.invalidate();autoSmoothAngleProof.invalidate();originToGeometryProof.invalidate();originToSurfaceProof.invalidate();invalidateVolumeScope();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:pair?'preview_pair_boolean':'preview_boolean',object:data.object,operand:data.operand,operation:data.operation,selected:data.selected});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/boolean-diagnostics'&&req.method==='GET'){
    const target=url.searchParams.get('object'),operand=url.searchParams.get('operand');
    if(!target||!operand||target.length>256||operand.length>256)throw fail(400,'请选择目标与切割体');
    const result=await enqueue(async()=>({...await rpc(await live(),{op:'boolean_diagnostics',object:target,operand}),revision:info.revision}));
    return send(res,200,result);
  }
  if(p==='/api/import'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']!=='application/octet-stream') throw fail(403,'导入请求未获本机授权');
    if(importing)throw fail(409,'已有文件正在打开');
    importing=true;
    try{return send(res,200,await importBlend(req));}finally{importing=false;}
  }
  if(p==='/api/edit'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(403,'编辑请求未获本机授权');
    const data=await payload(req);
    const out=await enqueue(()=>op(data));
    return send(res,200,out);
  }
  if(p==='/api/download'&&req.method==='GET'){
    const revision=info.revision;
    const names=url.searchParams.getAll('name'), versions=url.searchParams.getAll('rev'), slots=url.searchParams.getAll('slot');
    if(names.length>1||versions.length>1||slots.length>1)throw fail(400,'下载参数重复');
    let named=names.length===1?blendDownloadName(names[0]):null;
    if(names.length===1&&!named)throw fail(400,'无效的 .blend 文件名');
    if(versions.length){
      const requested=Number(versions[0]);
      if(!/^\d+$/.test(versions[0])||!Number.isSafeInteger(requested))throw fail(400,'无效的保存版本');
      if(requested!==revision)throw fail(409,'当前版本已变，请重新打开另存为');
    }
    let slot=info.cursor;
    if(slots.length){
      const requested=Number(slots[0]);
      if(!versions.length||!/^\d+$/.test(slots[0])||!Number.isSafeInteger(requested)||requested>=info.entries.length)
        throw fail(400,'无效的历史存档位置');
      slot=requested;
      if(!named)named='model-history-'+(slot+1)+'.blend';
    }
    const filename=versionFile(info.entries[slot]);
    // Open before responding: concurrent history cleanup cannot invalidate this handle.
    const f=await fs.open(filename,'r');
    const s=await f.stat();
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':s.size,
      'Content-Disposition':blendDisposition(named,revision),'Cache-Control':'no-store'});
    const stream=f.createReadStream();
    res.on('close',()=>stream.destroy());
    return stream.pipe(res);
  }
  if(req.method!=='GET') throw fail(405,'方法不支持');
  const asset=p==='/'?'index.html':/^\/assets\/[\w.-]+$/.test(p)?p.slice(1):null;
  if(!asset) throw fail(404,'找不到资源');
  const file=path.join(dist,asset);
  const f=await fs.open(file,'r').catch(()=>{throw fail(404,'找不到资源');});
  res.writeHead(200,{'Content-Type':mime[path.extname(asset)]||'application/octet-stream',
    'Cache-Control':asset==='index.html'?'no-store':'public, max-age=31536000, immutable'});
  const stream=f.createReadStream();
  res.on('close',()=>stream.destroy());
  stream.pipe(res);
}
const server=http.createServer((req,res)=>{
  handle(req,res).catch(e=>{
    if(res.headersSent){res.destroy();return;}
    if(!e.status) console.error(e);
    send(res,e.status||500,{error:e.status?e.message:'服务端错误，未提交操作'});
  });
});
server.requestTimeout=25000;
server.headersTimeout=10000;
async function close(){
  ui30HostBootstrap.close();
  ui30Bridge.close();
  server.close();
  if(client){const w=client; w.child.stdin.end(); const timer=setTimeout(()=>retire(w,fail(503,'Blender 服务已关闭')),1500); timer.unref();}
  await queue.catch(()=>{});
  await fs.rm(lock,{force:true});
}
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>close().then(()=>process.exit(0)));
try{
  try{info=JSON.parse(await fs.readFile(record,'utf8'));}
  catch(e){if(e.code!=='ENOENT') throw e;}
  if(info){
    if(!Array.isArray(info.entries)||!info.entries.length||!info.entries.every(id=>idRE.test(id))||
      !Number.isSafeInteger(info.cursor)||!info.entries[info.cursor]||!Number.isSafeInteger(info.revision))
      throw Error('Invalid workspace history');
    const w=await boot();
    cache=await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor])});
  }else{
    const w=await boot();
    if(source) cache=await rpc(w,{op:'load',path:source});
    else cache=await rpc(w,{op:'read'});
    const id=randomUUID();
    await rpc(w,{op:'save',output:versionFile(id)});
    await journal({entries:[id],labels:[source?'原始工程副本':'初始场景'],cursor:0,revision:0});
    ui30Bridge.published();
  }
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  console.log('MODELER_READY http://127.0.0.1:'+server.address().port);
}catch(e){console.error(e.message);await close();process.exitCode=1;}

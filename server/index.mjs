import http from 'node:http';
import {lastCreaseRedo,creaseRedoRequest,verifiedCreaseRedo} from './modules/ui-31/edge-crease-redo.mjs';
import {lastBevelWeightRedo,bevelWeightRedoRequest,verifiedBevelWeightRedo} from './modules/ui-31/edge-bevel-weight-redo.mjs';
import { spawn } from 'node:child_process';
import {validateMeshFormatExportRequest,exportNativeMeshFormat} from './modules/io-02/native-mesh-format-export.mjs';
import {validateGltfExportRequest,exportNativeGltf} from './modules/io-01/native-gltf-export.mjs';
import { createRpcFrameDecoder } from './modules/core-09/rpc-frame.mjs';
import {validateRenderRequest,createRenderGate,envelopeNativeRender} from './modules/core-render-01/render-transport.mjs';
import {createCollapsePreviewProof} from './modules/mesh-43/preview-proof.mjs';
import {createDeleteLoopPreviewProof} from './modules/mesh-44/preview-proof.mjs';
import {createMaterialPreserveProof,validPreserveName} from './modules/core-object-delete/material-preserve-proof.mjs';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {createSubdivideWirePreviewProof} from './modules/mesh-45/preview-proof.mjs';
import {createBridgeEdgeLoopsPreviewProof} from './modules/mesh-49/preview-proof.mjs';
import {createSubdivideMeshPreviewProof} from './modules/mesh-47/preview-proof.mjs';
import {createExtrudeVertexPreviewProof} from './modules/mesh-46/preview-proof.mjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { blendDownloadName, blendDisposition } from '../src/blend-filename.mjs';
import {createTextureStaging,MAX_TEXTURE_BYTES} from './modules/mat-21-core/texture-staging.mjs';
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
const allowed = new Set(['cube','empty','reference_image_create','reference_image_update','reference_viewport_update','reference_manage','add','make','move','proportional_move','to_sphere','mesh_linear','cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','selection_to_cursor','selection_to_cursor_individual','selection_to_cursor_keep_offset','selection_to_grid','selection_to_active','cursor_to_edit_active','cursor_to_edit_selected','item_center','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','delete','extrude','duplicate_elements','split_faces','bridge_rims','bridge_edge_loops_native','fill_rim','outset_faces','dissolve_degenerate','planarize_faces','split_nonplanar_faces','solidify_faces','bisect_mesh','shrink_fatten','extrude_along_normals','delete_loose','spin_wire','collapse_wire','delete_edge_loop','subdivide_wire','subdivide_mesh','extrude_vertex_wire','extrude_individual_faces','inset_individual_faces','vertex_bevel','grid_fill','fill_grid_native','edge_rotate_native','edge_seam_native','edge_sharp_native','triangulate_faces','join_tri_pair','inset_face','knife_segment','knife_path','knife_folded_path','bevel_edge','vertex_slide','dissolve_edge','dissolve_faces','connect_vertex_path','rotate_edge','poke_faces','smooth_vertices','smooth_laplacian','vertex_crease','connect_vertex_pairs','beautify_faces','edge_slide','unsubdivide','sharpness_by_angle','offset_edge_loops','freestyle_edge','edge_collapse','freestyle_face','average_normals','fill_holes','intersect_faces','intersect_boolean','wireframe','edge_split','blend_shape','screw','convex_hull','edge_crease','edge_bevel_weight','adjust_edge_crease','adjust_edge_bevel_weight','vertex_group','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap','uv_smart_project','uv_lightmap_pack','uv_follow_active_quads','uv_project_from_view','uv_transform_selected','uv_native_projection','edge_seam','edge_sharp','face_shading','dissolve_vertices','limited_dissolve','symmetrize','weld_distance','merge_target','normals','mirror','undo','redo','history','object_transform','object_grab_move','object_grab_rotate','object_grab_scale','object_dimensions','primitive','boolean','boolean_pair_difference','boolean_pair_operation','boolean_bake','boolean_visibility','mirror_visibility','solidify','bevel_modifier','array_modifier','subdivision_modifier','triangulate_modifier','weld_modifier','edge_split_modifier','planar_decimate_modifier','mirror_bake','modifier_stack_move','mirror_reorder','reorder_pair','loopcut','delete_mesh_object','delete_mesh_object_preserve_material','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','mesh_visibility','separate_islands','join_meshes','duplicate_mesh','duplicate_linked_mesh','make_single_user_mesh','rename_mesh','apply_mesh_transform','origin_to_volume','origin_to_surface','geometry_to_origin','origin_to_geometry','origin_to_cursor','adjust_primitive']);
allowed.add('shape_key_create');allowed.add('shape_key_rename');allowed.add('shape_key_parameters');allowed.add('shape_key_vertices');
allowed.add('material_slot_base_color_texture');
allowed.add('material_image_interpolation');allowed.add('material_image_extension');allowed.add('material_image_color_space');
const fail = (status,msg) => Object.assign(new Error(msg),{status});
let info, client, serial = 0, cache, pendingCount = 0;
let queue = Promise.resolve(), importing=false;
const renderGate=createRenderGate();
// Native wire Collapse is enabled by default after gated native/Chrome
// acceptance. The explicit opt-out fails closed without changing other edits.
const gltfExportEnabled=process.env.MODELER_DISABLE_GLTF_EXPORT!=='1';
const meshFormatExportEnabled=process.env.MODELER_DISABLE_MESH_FORMAT_EXPORT!=='1';
const collapseEnabled=process.env.MODELER_DISABLE_COLLAPSE!=='1';
const collapseProof=createCollapsePreviewProof();
const deleteLoopEnabled=process.env.MODELER_DISABLE_DELETE_EDGE_LOOP!=='1';
const deleteLoopProof=createDeleteLoopPreviewProof();
const subdivideWireEnabled=process.env.MODELER_DISABLE_SUBDIVIDE_WIRE!=='1';
const subdivideWireProof=createSubdivideWirePreviewProof();
const bridgeEdgeLoopsEnabled=process.env.MODELER_DISABLE_BRIDGE_EDGE_LOOPS!=='1';
const bridgeEdgeLoopsProof=createBridgeEdgeLoopsPreviewProof();
const subdivideMeshEnabled=process.env.MODELER_DISABLE_SUBDIVIDE_MESH!=='1';
const subdivideMeshProof=createSubdivideMeshPreviewProof();
const extrudeVertexEnabled=process.env.MODELER_DISABLE_EXTRUDE_VERTEX!=='1';
const extrudeVertexProof=createExtrudeVertexPreviewProof();
// Release candidate: explicit independent opt-out; the existing CORE13 global kill switch also wins.
const materialPreserveEnabled=process.env.MODELER_DISABLE_MATERIAL_PRESERVE!=='1'&&process.env.MODELER_DISABLE_OBJECT_DELETE!=='1';
const materialPreserveProof=createMaterialPreserveProof();
const materialPreserveContext=()=>({revision:info.revision,entry:info.entries[info.cursor]});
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
const textureUploads=createTextureStaging(dir);
const idRE = /^[0-9a-f-]{36}$/;
const versionFile = id => {
  if(!idRE.test(id)) throw Error('Invalid checkpoint ID');
  return path.join(dir,id+'.blend');
};
async function journal(next){
  const tmp = record+'.'+randomUUID();
  try{
    const f = await fs.open(tmp,'wx',0o600);
    try{await f.writeFile(JSON.stringify(next)); await f.sync();}
    finally{await f.close();}
    await fs.rename(tmp,record);
    info = next; await textureUploads.invalidate(info.revision).catch(()=>{}); collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
  } finally{await fs.rm(tmp,{force:true});}
}
// A worker is a generation. Retire synchronously before terminating it so a
// delayed exit, pipe error, or old reply cannot become the next live worker.
function retire(worker,error,kill=true){
  if(!worker||worker.retired)return;
  worker.retired=true;
  if(client===worker)client=null;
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
  const ready=wait(worker,'ready',25000);
  client=worker;
  await ready;
  if(!healthy(worker))throw fail(503,'Blender 无头进程不可用');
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
const events = {cube:'添加立方体',empty:'新建空网格',reference_image_create:'导入参考图像',reference_image_update:'更新参考图像属性',reference_viewport_update:'更新参考图视口显示',reference_manage:'管理参考图像对象',add:'加点',make:'建边／面',move:'移动顶点组',mesh_linear:'网格旋转／缩放',cursor_place:'放置 3D 游标',cursor_to_world_origin:'3D 游标重置到世界原点',cursor_to_grid:'3D 游标原生单位栅格吸附',cursor_to_objects_selected:'3D 游标原生吸附到所选对象',viewport_pose:'保存 Blender 视角',selection_to_cursor:'选区吸附到游标',selection_to_cursor_individual:'所选顶点逐个吸附到游标',selection_to_cursor_keep_offset:'选区原生保留偏移吸附到游标',selection_to_grid:'所选顶点原生逐个吸附到单位栅格',selection_to_active:'所选顶点吸附到活动元素',cursor_to_edit_active:'3D 游标吸附到活动元素',cursor_to_edit_selected:'3D 游标原生吸附到所选网格元素',item_center:'设置选区中心坐标',objects_to_cursor:'物体组吸附到游标',objects_to_active:'选中项吸附到活动项',objects_to_cursor_individual:'选中项逐个吸附到游标',objects_to_cursor_keep_offset:'选中项原生保留偏移吸附到游标',objects_to_grid:'物体原生逐个吸附到单位栅格',
delete:'删除所选',extrude:'挤出',duplicate_elements:'复制网格选区',split_faces:'原地拆分选面',bridge_rims:'桥接边界环',bridge_edge_loops_native:'原生桥接边环',fill_rim:'填充开口为面',outset_faces:'外插邻面',dissolve_degenerate:'退化溶解',planarize_faces:'面平面化',split_nonplanar_faces:'拆分非平面',solidify_faces:'面实体化',bisect_mesh:'平分网格',shrink_fatten:'法向缩放',extrude_along_normals:'沿法线挤出',delete_loose:'删除松散元素',spin_wire:'旋绕',collapse_wire:'塌陷独立线链',delete_edge_loop:'删除完整边循环',subdivide_wire:'细分独立裸边',subdivide_mesh:'原生网格细分',extrude_vertex_wire:'挤出独立顶点',extrude_individual_faces:'独立面挤出',inset_individual_faces:'独立面内插',vertex_bevel:'顶点倒角',grid_fill:'网格填充',fill_grid_native:'原生 Fill Grid',edge_rotate_native:'原生旋转边',edge_seam_native:'原生 UV 接缝',edge_sharp_native:'原生锐边',triangulate_faces:'三角化选面',join_tri_pair:'三角对转四边面',inset_face:'面内插',proportional_move:'比例移动',to_sphere:'球形化',knife_segment:'单面刀切',knife_path:'跨面直线刀切',knife_folded_path:'有限折面刀切',bevel_edge:'边倒角',vertex_slide:'顶点滑移',dissolve_edge:'溶解边',connect_vertex_path:'连接顶点路径',rotate_edge:'旋转选中边',poke_faces:'面中心细分',smooth_vertices:'平滑顶点',vertex_crease:'设置顶点折痕',connect_vertex_pairs:'连接顶点对',beautify_faces:'优化填充',edge_slide:'边滑移',unsubdivide:'反细分',sharpness_by_angle:'按角度设置锐边',offset_edge_loops:'偏移边循环',fill_holes:'填充孔洞',intersect_faces:'相交切割',convex_hull:'凸包',edge_crease:'设置边折痕',edge_bevel_weight:'设置边倒角权重',vertex_group:'编辑顶点组',material_slot_create_bind:'在活动空槽新建纯色材质',material_slot_bind:'将已有材质绑定到空槽',material_slot_add_empty:'添加空材质槽',material_slot_link_mode:'更改材质槽链接',material_slot_move:'移动材质槽',material_slot_rename:'重命名材质',material_slot_remove:'移除未使用的活动材质槽',material_slot_attach:'追加已有材质',material_slot_color:'修改纯色材质',material_slot_create:'新建纯色材质',material_slot_assign:'分配面材质',material_slot_activate:'设置活动材质槽',uv_reset:'重置所选面 UV',uv_pin:'设置 UV 固定点',uv_rename:'重命名 UV 图层',uv_average:'统一活动 UV 岛比例',uv_pack:'打包整个活动 UV 图层',uv_activate:'设置活动编辑 UV 图层',uv_create:'新建 UV 图层',uv_lightmap_pack:'光照贴图打包',uv_follow_active_quads:'沿活动四边面展开',uv_project_from_view:'从视角投影',uv_transform_selected:'编辑选中 UV 角点',uv_unwrap:'展开所选面 UV',uv_smart_project:'智能 UV 投影',uv_native_projection:'原生几何 UV 投影',face_shading:'设置面着色',edge_sharp:'设置锐边标记',edge_seam:'设置 UV 接缝',dissolve_vertices:'溶解顶点',limited_dissolve:'有限溶解',symmetrize:'对称化',weld_distance:'按距离合并',merge_target:'合并到目标',normals:'重算法线',normals_flip:'翻转所选面法线',mirror:'X 镜像',import:'打开 Blender 文件',object_transform:'对象变换',object_grab_move:'物体 G 移动',object_grab_rotate:'物体 R 旋转',object_grab_scale:'物体 S 缩放',object_dimensions:'调整对象尺寸', primitive:'添加几何体', boolean:'布尔', boolean_pair_difference:'快速差集修改器', boolean_pair_operation:'快速布尔修改器', boolean_bake:'应用原生布尔至网格', boolean_visibility:'布尔显示开关', mirror_visibility:'镜像显示开关',solidify:'实体化修改器',bevel_modifier:'倒角修改器',array_modifier:'阵列修改器',subdivision_modifier:'细分曲面修改器', weld_modifier:'焊接修改器', edge_split_modifier:'拆边修改器',planar_decimate_modifier:'平面简化修改器',triangulate_modifier:'三角化修改器', mirror_bake:'应用原生镜像至网格', modifier_stack_move:'调整修改器栈顺序',mirror_reorder:'移动所选镜像', reorder_pair:'调整镜像与布尔顺序', loopcut:'环切',delete_mesh_object:'删除单个网格对象',delete_mesh_object_preserve_material:'删除对象并将独占材质设为 Fake User',object_hide_selected:'隐藏所选对象',object_reveal_hidden:'显示隐藏对象',object_hide_unselected:'隐藏未选网格',visibility:'对象可见性',render_visibility:'对象渲染可见性',mesh_visibility:'网格元素可见性',separate_islands:'分离所选部件',join_meshes:'合并为活动对象',duplicate_mesh:'独立复制对象',duplicate_linked_mesh:'创建共享网格副本',make_single_user_mesh:'解除选中对象的网格共享',rename_mesh:'重命名对象',apply_mesh_transform:'应用旋转／缩放',origin_to_cursor:'原点到 3D 游标',origin_to_geometry:'原点到几何体',geometry_to_origin:'几何体到原点',origin_to_surface:'原点到质心（表面）',origin_to_volume:'原点到质心（体积）'};
events.shape_key_create='创建原生形态键';events.shape_key_rename='重命名原生形态键';events.shape_key_parameters='更新原生形态键参数';events.shape_key_vertices='更新指定原生形态键顶点';
function labels(){
  return info.entries.map((_,i)=>typeof info.labels?.[i]==='string'?info.labels[i]:(i===0?'初始场景':'历史存档 '+i));
}
const objectDeleteEnabled=process.env.MODELER_DISABLE_OBJECT_DELETE!=='1';
const referenceImageEnabled=process.env.MODELER_DISABLE_REFERENCE_IMAGE!=='1';
const referenceViewportEnabled=referenceImageEnabled&&process.env.MODELER_DISABLE_REFERENCE_VIEWPORT!=='1';
const referenceManagementEnabled=referenceViewportEnabled&&process.env.MODELER_DISABLE_REFERENCE_MANAGEMENT!=='1';
events.material_slot_base_color_texture='写入原生 Base Color 图像纹理';
events.material_image_interpolation='原生图像采样插值';events.material_image_extension='原生图像采样延展';events.material_image_color_space='原生 Image 数据色彩空间';
const materialTexturesEnabled=process.env.MODELER_DISABLE_MATERIAL_TEXTURES!=='1';
const baseColorTextureEnabled=process.env.MODELER_DISABLE_BASE_COLOR_TEXTURE!=='1';
const imageInterpolationEnabled=baseColorTextureEnabled&&process.env.MODELER_DISABLE_IMAGE_INTERPOLATION!=='1';
const imageExtensionEnabled=baseColorTextureEnabled&&process.env.MODELER_DISABLE_IMAGE_EXTENSION!=='1';
const imageColorSpaceEnabled=baseColorTextureEnabled&&process.env.MODELER_DISABLE_IMAGE_COLOR_SPACE!=='1';
const vertexCreaseEnabled=process.env.MODELER_DISABLE_VERTEX_CREASE!=='1';
const connectVertexPairsEnabled=process.env.MODELER_DISABLE_CONNECT_VERTEX_PAIRS!=='1';
const beautifyFacesEnabled=process.env.MODELER_DISABLE_BEAUTIFY_FACES!=='1';
const edgeSlideEnabled=process.env.MODELER_DISABLE_EDGE_SLIDE!=='1';
const unsubdivideEnabled=process.env.MODELER_DISABLE_UNSUBDIVIDE!=='1';
const sharpnessByAngleEnabled=process.env.MODELER_DISABLE_SHARPNESS_BY_ANGLE!=='1';
const offsetEdgeLoopsEnabled=process.env.MODELER_DISABLE_OFFSET_EDGE_LOOPS!=='1';
const fillHolesEnabled=process.env.MODELER_DISABLE_FILL_HOLES!=='1';
const intersectFacesEnabled=process.env.MODELER_DISABLE_INTERSECT_FACES!=='1';
const smoothLaplacianEnabled=process.env.MODELER_DISABLE_SMOOTH_LAPLACIAN!=='1';
const blendShapeEnabled=process.env.MODELER_DISABLE_BLEND_SHAPE!=='1';
const screwEnabled=process.env.MODELER_DISABLE_SCREW!=='1';
const averageNormalsEnabled=process.env.MODELER_DISABLE_AVERAGE_NORMALS!=='1';
const edgeSplitEnabled=process.env.MODELER_DISABLE_EDGE_SPLIT!=='1';
const wireframeEnabled=process.env.MODELER_DISABLE_WIREFRAME!=='1';
const intersectBooleanEnabled=process.env.MODELER_DISABLE_INTERSECT_BOOLEAN!=='1';
const convexHullEnabled=process.env.MODELER_DISABLE_CONVEX_HULL!=='1';
const shapeKeysEnabled=process.env.MODELER_DISABLE_SHAPE_KEYS!=='1';
const shapeParametersEnabled=shapeKeysEnabled&&process.env.MODELER_DISABLE_SHAPE_PARAMETERS!=='1';
const shapeVerticesEnabled=shapeParametersEnabled&&process.env.MODELER_DISABLE_SHAPE_VERTICES!=='1';
const REF_IMAGE_CAP=12*1024*1024;
function shape(payload){
  return {...payload,...(imageColorSpaceEnabled?{imageColorSpaceEnabled:true}:{}),...(imageExtensionEnabled?{imageExtensionEnabled:true}:{}),...(imageInterpolationEnabled?{imageInterpolationEnabled:true}:{}),...(averageNormalsEnabled?{averageNormalsEnabled:true}:{}),...(screwEnabled?{screwEnabled:true}:{}),...(edgeSplitEnabled?{edgeSplitEnabled:true}:{}),...(wireframeEnabled?{wireframeEnabled:true}:{}),...(intersectBooleanEnabled?{intersectBooleanEnabled:true}:{}),...(smoothLaplacianEnabled?{smoothLaplacianEnabled:true}:{}),...(vertexCreaseEnabled?{vertexCreaseEnabled:true}:{}),...(connectVertexPairsEnabled?{connectVertexPairsEnabled:true}:{}),...(beautifyFacesEnabled?{beautifyFacesEnabled:true}:{}),...(edgeSlideEnabled?{edgeSlideEnabled:true}:{}),...(unsubdivideEnabled?{unsubdivideEnabled:true}:{}),...(sharpnessByAngleEnabled?{sharpnessByAngleEnabled:true}:{}),...(offsetEdgeLoopsEnabled?{offsetEdgeLoopsEnabled:true}:{}),...(fillHolesEnabled?{fillHolesEnabled:true}:{}),...(intersectFacesEnabled?{intersectFacesEnabled:true}:{}),...(convexHullEnabled?{convexHullEnabled:true}:{}),...(meshFormatExportEnabled?{meshFormatExportEnabled:true}:{}),...(gltfExportEnabled?{gltfExportEnabled:true}:{}),...(materialTexturesEnabled?{materialTexturesEnabled:true}:{}),...(baseColorTextureEnabled?{baseColorTextureEnabled:true}:{}),...(shapeKeysEnabled?{shapeKeysEnabled:true}:{}),...(shapeParametersEnabled?{shapeParametersEnabled:true}:{}),...(shapeVerticesEnabled?{shapeVerticesEnabled:true}:{}),...(referenceImageEnabled?{referenceImageEnabled:true}:{}),...(referenceViewportEnabled?{referenceViewportEnabled:true}:{}),...(referenceManagementEnabled?{referenceManagementEnabled:true}:{}),collapseWireEnabled:collapseEnabled,deleteEdgeLoopEnabled:deleteLoopEnabled,...(subdivideWireEnabled?{subdivideWireEnabled:true}:{}),...(bridgeEdgeLoopsEnabled?{bridgeEdgeLoopsEnabled:true}:{}),...(subdivideMeshEnabled?{subdivideMeshEnabled:true}:{}),...(extrudeVertexEnabled?{extrudeVertexEnabled:true}:{}),...(objectDeleteEnabled?{objectDeleteEnabled:true}:{}),...(materialPreserveEnabled?{materialPreserveEnabled:true}:{}),revision:info.revision,undo:info.cursor>0,redo:info.cursor<info.entries.length-1,
    cursor:info.cursor,history:labels(),lastAdd:info.lastAdd?.id===info.entries[info.cursor]?info.lastAdd?.settings:null,lastEdgeCrease:lastCreaseRedo(info),lastEdgeBevelWeight:lastBevelWeightRedo(info)};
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
async function commit(id,result,event,rename=null,creaseRedo=null,bevelWeightRedo=null){
  const file=await fs.open(versionFile(id),'r+');
  try{await file.sync();}finally{await file.close();}
  const revise=event==='adjust_primitive'||event==='adjust_edge_crease'||event==='adjust_edge_bevel_weight';
  const end=info.cursor+(revise?0:1);
  const entries=info.entries.slice(0,end).concat(id).slice(-32);
  const removed=info.entries.filter(value=>!entries.includes(value));
  const lastAdd=result.primitive?{id,settings:result.primitive}:null;
  const renames=Object.fromEntries(entries.slice(1).flatMap((entry,i)=>{
    const edge=info.renames?.[entry];
    return edge?.previous===entries[i]?[[entry,edge]]:[];
  }));
  if(rename&&entries.length>1)renames[id]={...rename,previous:entries.at(-2)};
  const lastEdgeCrease=creaseRedo&&entries.length>1?{id,previous:entries.at(-2),...creaseRedo}:null;
  const lastEdgeBevelWeight=bevelWeightRedo&&entries.length>1?{id,previous:entries.at(-2),...bevelWeightRedo}:null;
  await journal({entries,labels:labels().slice(0,end).concat(event==='adjust_primitive'?'添加几何体':event==='adjust_edge_crease'?events.edge_crease:event==='adjust_edge_bevel_weight'?events.edge_bevel_weight:events[event]).slice(-32),
    cursor:entries.length-1,revision:info.revision+1,lastAdd,lastEdgeCrease,lastEdgeBevelWeight,renames});
  cache=result;
  for(const value of removed) await fs.rm(versionFile(value),{force:true}).catch(()=>{});
  return {...shape(result),...(rename?{selectionRename:rename}:{})};
}
async function importBlend(req){
  collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
  // Even same-revision intervening write intent retires a pending preview.
  if(raw?.op!=='collapse_wire')collapseProof.invalidate();
  if(raw?.op!=='delete_edge_loop')deleteLoopProof.invalidate();
  if(raw?.op!=='subdivide_wire')subdivideWireProof.invalidate();
  if(raw?.op!=='bridge_edge_loops_native')bridgeEdgeLoopsProof.invalidate();
  if(raw?.op!=='subdivide_mesh')subdivideMeshProof.invalidate();
  if(raw?.op!=='extrude_vertex_wire')extrudeVertexProof.invalidate();
  if(raw?.op!=='delete_mesh_object_preserve_material')materialPreserveProof.invalidate();
  if(!raw || typeof raw!=='object'||!allowed.has(raw.op)||!Number.isSafeInteger(raw.revision)||
    (raw.object !== null && raw.object !== undefined && (typeof raw.object !== 'string'||raw.object.length>256)))
    {collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();throw fail(400,'不支持的指令');}
  if(raw.revision!==info.revision){collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();throw fail(409,'另一个窗口已修改场景，已重新同步，请重选。');}
  if(raw.op==='reference_manage'){
    if(!referenceManagementEnabled)throw fail(422,'参考图管理功能已停用');
    if(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
      !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))throw fail(422,'参考图管理参数无效');
  }
  if(raw.op==='reference_viewport_update'){
    if(!referenceViewportEnabled)throw fail(422,'参考图视口功能已停用');
    if(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
      !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))throw fail(422,'参考图视口参数无效');
  }
  if(raw.op==='reference_image_create'||raw.op==='reference_image_update'){
    if(!referenceImageEnabled)throw fail(422,'参考图像已停用');
    if(Object.keys(raw).length!==4||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)||
       (raw.op==='reference_image_create'?raw.object!==null:typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')))
      throw fail(422,'参考图像对象或参数无效');
  }
  if(['shape_key_create','shape_key_rename','shape_key_parameters','shape_key_vertices'].includes(raw.op)){
    if(raw.op==='shape_key_vertices'&&!shapeVerticesEnabled)throw fail(422,'形态键顶点功能已停用');
    if(raw.op==='shape_key_parameters'&&!shapeParametersEnabled)throw fail(422,'形态键参数功能已停用');
    if(!shapeKeysEnabled)throw fail(422,'形态键功能已停用');
    if(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||
       !raw.data||typeof raw.data!=='object'||Array.isArray(raw.data))throw fail(422,'形态键参数无效');
  }
  let workerData=raw.data;
  let creaseAdjustment=null,bevelWeightAdjustment=null;
  if(raw.op==='intersect_faces'&&(!intersectFacesEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'相交切割参数无效');
  if(raw.op==='convex_hull'&&(!convexHullEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'凸包参数无效');
  if(raw.op==='fill_holes'&&(!fillHolesEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'填充孔洞参数无效');
  if(raw.op==='fill_grid_native'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'原生 Fill Grid 参数无效');
  if(raw.op==='edge_rotate_native'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'原生旋转边参数无效');
  if(raw.op==='edge_seam_native'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'原生 UV 接缝参数无效');
  if(raw.op==='edge_sharp_native'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'原生锐边参数无效');
  if(raw.op==='sharpness_by_angle'&&(!sharpnessByAngleEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'按角度设置锐边参数无效');
  if(raw.op==='offset_edge_loops'&&(!offsetEdgeLoopsEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'偏移边循环参数无效');
  if(raw.op==='freestyle_edge'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'Freestyle边参数无效');
  if(raw.op==='edge_collapse'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'塌陷边参数无效');
  if(raw.op==='freestyle_face'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'Freestyle面参数无效');
  if(raw.op==='average_normals'&&(Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'平均法线参数无效');
  if(raw.op==='unsubdivide'&&(!unsubdivideEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'反细分参数无效');
  if(raw.op==='edge_slide'&&(!edgeSlideEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'边滑移参数无效');
  if(raw.op==='beautify_faces'&&(!beautifyFacesEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'优化填充参数无效');
  if(raw.op==='connect_vertex_pairs'&&(!connectVertexPairsEnabled||Object.keys(raw)!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'连接顶点对参数无效');
  if(raw.op==='vertex_crease'&&(!vertexCreaseEnabled||Object.keys(raw).length!==4||typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')||!raw.data||typeof raw.data!=='object'||Array.isArray(raw.data)))
    throw fail(422,'顶点折痕参数无效');
  if(raw.op==='adjust_edge_crease'){
    if(!lastCreaseRedo(info))throw fail(409,'只能调整当前最后一次原生边折痕，原始档案未变');
    creaseAdjustment=creaseRedoRequest(info,raw);
    if(!creaseAdjustment)throw fail(422,'边折痕调整参数无效或数值未变，原始档案未变');
    workerData=creaseAdjustment.data;
  }
  if(raw.op==='adjust_edge_bevel_weight'){
    if(!lastBevelWeightRedo(info))throw fail(409,'只能调整当前最后一次原生边倒角权重，原始档案未变');
    bevelWeightAdjustment=bevelWeightRedoRequest(info,raw);
    if(!bevelWeightAdjustment)throw fail(422,'边倒角权重调整参数无效或数值未变，原始档案未变');
    workerData=bevelWeightAdjustment.data;
  }
  if(raw.op==='material_slot_base_color_texture'){
    if(!baseColorTextureEnabled)throw fail(422,'Base Color 图像功能已停用');
    const d=raw.data,fields=['index','fromCount','material','uploadId'];
    if(Object.keys(raw).length!==4||!raw.object||typeof raw.object!=='string'||!d||typeof d!=='object'||Array.isArray(d)||
       Object.keys(d).length!==fields.length||fields.some(k=>!Object.hasOwn(d,k))||
       !Number.isSafeInteger(d.index)||d.index<0||!Number.isSafeInteger(d.fromCount)||d.fromCount<=d.index||
       typeof d.material!=='string'||!d.material||d.material.length>256||d.material.includes('\u0000'))
      throw fail(422,'原生 Base Color 图像提交参数无效');
    const scope={object:raw.object,revision:raw.revision,index:d.index,fromCount:d.fromCount,material:d.material};
    const file=await textureUploads.consume(d.uploadId,scope);
    workerData={index:d.index,fromCount:d.fromCount,material:d.material,...file};
  }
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
  if(raw.op==='bridge_edge_loops_native'){
    if(!bridgeEdgeLoopsEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      bridgeEdgeLoopsProof.invalidate();throw fail(422,'原生桥接边环已禁用或参数无效');
    }
    workerData=bridgeEdgeLoopsProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生桥接边环预览确认，未写入');
  }
  if(raw.op==='subdivide_mesh'){
    if(!subdivideMeshEnabled||Object.keys(raw).length!==4||
      typeof raw.object!=='string'||!raw.object||raw.object.includes('\u0000')){
      subdivideMeshProof.invalidate();throw fail(422,'原生网格细分已禁用或参数无效');
    }
    workerData=subdivideMeshProof.consume(collapseContext(),raw.object,raw.data);
    if(!workerData)throw fail(422,'缺少当前一次性原生网格细分预览确认，未写入');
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
  if(raw.op==='undo'||raw.op==='redo'||raw.op==='history'){
    const cursor=raw.op==='history'?raw.data?.index:info.cursor+(raw.op==='undo'?-1:1);
    if(!Number.isSafeInteger(cursor)||cursor<0||cursor>=info.entries.length) throw fail(422,'没有可用的历史版本');
    if(cursor===info.cursor) return shape(cache);
    try{
      const rename=historyRename(info.cursor,cursor);
      const object=rename&&raw.object===rename.from?rename.to:raw.object;
      const r=await rpc(w,{op:'load',path:versionFile(info.entries[cursor]),object});
      await journal({...info,cursor,revision:info.revision+1}); cache=r;
      return {...shape(r),...(rename?{selectionRename:rename}:{})};
    }catch(e){await restoreWorker(w,old);throw e;}
  }
  const adjust=raw.op==='adjust_primitive'?info.lastAdd?.settings:null;
  if(raw.op==='adjust_primitive'&&(!adjust||info.lastAdd.id!==info.entries[info.cursor]||
       adjust.name!==raw.object||adjust.kind!==raw.data?.kind||
       (adjust.geometryMode||'object')!==(raw.data?.geometryMode||'object')))
    throw fail(409,'只可以调整当前最后一次添加的几何体');
  if(adjust?.geometryMode==='edit'&&(adjust.f9Disabled===true||adjust.kind==='cube'&&adjust.params?.width!==undefined))
    throw fail(409,'此编辑拖放暂不支持 F9 重算；请撤销后重新放置');
  const vid=randomUUID();
  const output=versionFile(vid);
  try{
    if(adjust?.geometryMode==='edit'){
      if(info.cursor<1)throw fail(409,'没有保留创建前的存档，不能调整当前添加');
      await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor-1]),object:raw.object});
    }
    if(creaseAdjustment)await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor-1]),object:creaseAdjustment.object});
    if(bevelWeightAdjustment)await rpc(w,{op:'load',path:versionFile(info.entries[info.cursor-1]),object:bevelWeightAdjustment.object});
    const r=await rpc(w,{op:creaseAdjustment?'edge_crease':bevelWeightAdjustment?'edge_bevel_weight':raw.op,object:raw.object,data:workerData,output});
    const creaseRedo=raw.op==='edge_crease'||creaseAdjustment?verifiedCreaseRedo(raw.object,workerData,r):null;
    if(creaseAdjustment&&!creaseRedo)throw fail(422,'无法核验原生边折痕重算结果，原始档案未变');
    const bevelWeightRedo=raw.op==='edge_bevel_weight'||bevelWeightAdjustment?verifiedBevelWeightRedo(raw.object,workerData,r):null;
    if(bevelWeightAdjustment&&!bevelWeightRedo)throw fail(422,'无法核验原生边倒角权重重算结果，原始档案未变');
    return await commit(vid,r,raw.op==='normals'&&raw.data?.method==='FLIP'?'normals_flip':raw.op,raw.op==='rename_mesh'?{from:raw.object,to:r.mesh.name}:null,creaseRedo,bevelWeightRedo);
  }catch(e){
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
async function payload(req,maxBytes=65536){
  let size=0;
  const chunks=[];
  for await(const chunk of req){
    size+=chunk.length;
    if(size>maxBytes) throw fail(413,'指令过长');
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
  if(p==='/api/version'&&req.method==='GET') return send(res,200,{revision:info.revision});
  if(p==='/api/state'&&req.method==='GET') {
    const name=url.searchParams.get('object');
    const v=await enqueue(async()=>{
      collapseProof.observeObject(name);deleteLoopProof.observeObject(name);subdivideWireProof.observeObject(name);bridgeEdgeLoopsProof.observeObject(name);subdivideMeshProof.observeObject(name);extrudeVertexProof.observeObject(name);materialPreserveProof.observeObject(name);
      return shape(name && cache?.mesh?.name!==name ? await rpc(await live(),{op:'read',object:name}) : cache);
    });
    return send(res,200,{...v,token});
  }
  if(p==='/api/material-texture'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
       (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'原生材质纹理读取未获本机授权');
    if(!materialTexturesEnabled)throw fail(422,'原生材质预览已停用');
    const params=url.searchParams,keys=['object','owner','source','revision','asset'];
    const object=params.get('object'),owner=params.get('owner'),source=params.get('source'),rawRevision=params.get('revision'),
      revision=Number(rawRevision),asset=params.get('asset');
    const validName=n=>typeof n==='string'&&!!n&&n.length<=256&&!n.includes('\u0000');
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
       !validName(object)||!validName(owner)||!['ORIGINAL','EVALUATED'].includes(source)||
       !/^(0|[1-9][0-9]*)$/.test(rawRevision)||!Number.isSafeInteger(revision)||!/^[0-9a-f]{64}$/.test(asset))
      throw fail(400,'原生材质纹理读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取材质纹理');
      const native=await rpc(await live(),{op:'read_material_texture_asset',object,data:{owner,source,asset}});
      return {...native,object,owner,source,revision,asset};
    });
    return send(res,200,value);
  }
  if(p==='/api/base-color-texture'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
       (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'Base Color 图像读取未获本机授权');
    if(!baseColorTextureEnabled)throw fail(422,'Base Color 图像功能已停用');
    const params=url.searchParams,keys=['object','revision'],object=params.get('object'),rawRevision=params.get('revision'),revision=Number(rawRevision);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||!object||object.length>256||object.includes('\u0000')||
       !/^(0|[1-9][0-9]*)$/.test(rawRevision)||!Number.isSafeInteger(revision))
      throw fail(400,'Base Color 图像读取参数无效');
    const result=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取 Base Color');
      const native=await rpc(await live(),{op:'read_base_color_texture',object});
      return {...native,revision:info.revision};
    });
    return send(res,200,result);
  }
  if((p==='/api/base-color-texture/upload'&&req.method==='POST')||
     (p==='/api/base-color-texture-content'&&req.method==='GET')){
    const upload=req.method==='POST';
    if(req.headers['x-modeler-token']!==token||upload&&(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/octet-stream')||
       !upload&&req.headers.origin!==undefined&&req.headers.origin!=='http://'+host)throw fail(403,'Base Color 图像请求未获本机授权');
    if(!baseColorTextureEnabled)throw fail(422,'Base Color 图像功能已停用');
    const params=url.searchParams,keys=['object','revision','index','fromCount','material',...(upload?['filename']:[])];
    const object=params.get('object'),rawRevision=params.get('revision'),revision=Number(rawRevision),
      i=params.get('index'),count=params.get('fromCount'),index=Number(i),fromCount=Number(count),
      material=params.get('material'),filename=params.get('filename');
    const validInt=v=>/^(0|[1-9][0-9]*)$/.test(v)&&Number.isSafeInteger(Number(v));
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
       !object||object.length>256||object.includes('\u0000')||!validInt(rawRevision)||!validInt(i)||!validInt(count)||
       index>=fromCount||fromCount>128||!material||material.length>256||material.includes('\u0000'))
      throw fail(400,'原始活动材质槽参数无效');
    const scope={object,revision,index,fromCount,material};
    if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新确认图像');
    if(!upload){
      const result=await enqueue(async()=>{
        if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取图像');
        const native=await rpc(await live(),{op:'read_base_color_texture_content',object,data:{index,fromCount,material}});
        return {...native,...scope};
      });
      return send(res,200,result);
    }
    if(!filename||Buffer.byteLength(filename,'utf8')>255||!/[.](png|jpe?g)$/i.test(filename)||/[\\/<>:"|?*\u0000-\u001f\u007f]/.test(filename))
      throw fail(422,'请选择 PNG 或 JPEG 纯文件名');
    const declared=req.headers['content-length'];
    if(declared!==undefined&&(!validInt(declared)||Number(declared)>MAX_TEXTURE_BYTES))throw fail(413,'图像上传上限 12 MiB');
    const staged=await textureUploads.stage(req,{...scope,filename});
    try{
      const result=await enqueue(async()=>{
        if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新选择图像');
        const stagedFile=await textureUploads.inspect(staged.uploadId);
        // Stage validates still-image structure and exact native slot only; it
        // never creates an Image ID or saves the project. The native decoder
        // and pack/link transaction run only on the confirmed /api/edit.
        const native=await rpc(await live(),{op:'validate_base_color_texture_upload',object,
          data:{index,fromCount,material,filename,imageBase64:stagedFile.raw.toString('base64')}});
        textureUploads.markValidated(staged.uploadId);
        return {...staged,...scope,...native};
      });
      if(req.aborted||res.destroyed){await textureUploads.discard(staged.uploadId);return}
      return send(res,200,result);
    }catch(e){await textureUploads.discard(staged.uploadId);throw e}
  }
  if(p==='/api/base-color-texture/upload'&&req.method==='DELETE'){
    if(req.headers['x-modeler-token']!==token||req.headers.origin!=='http://'+host)throw fail(403,'图像取消未获本机授权');
    const params=url.searchParams,id=params.get('uploadId');
    if([...params.keys()].length!==1||params.getAll('uploadId').length!==1||!/^[0-9a-f]{48}$/.test(id))throw fail(400,'图像上传 ID 无效');
    await textureUploads.discard(id);
    return send(res,200,{discarded:true});
  }
  if(p==='/api/image-interpolation'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||(req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'原生图像插值读取未获本机授权');
    if(!imageInterpolationEnabled)throw fail(422,'原生图像插值已停用');
    const params=url.searchParams,keys=['object','revision'],object=params.get('object'),raw=params.get('revision'),revision=Number(raw);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||!object||object.length>256||object.includes('\u0000')||
      !/^(0|[1-9][0-9]*)$/.test(raw)||!Number.isSafeInteger(revision))throw fail(400,'原生插值读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取原生插值');
      const native=await rpc(await live(),{op:'read_image_interpolation',object});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/image-extension'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||(req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'原生图像延展读取未获本机授权');
    if(!imageExtensionEnabled)throw fail(422,'原生图像延展已停用');
    const params=url.searchParams,keys=['object','revision'],object=params.get('object'),raw=params.get('revision'),revision=Number(raw);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||!object||object.length>256||object.includes('\u0000')||
      !/^(0|[1-9][0-9]*)$/.test(raw)||!Number.isSafeInteger(revision))throw fail(400,'原生延展读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取原生延展');
      const native=await rpc(await live(),{op:'read_image_extension',object});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/image-color-space'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||(req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'原生图像色彩空间读取未获本机授权');
    if(!imageColorSpaceEnabled)throw fail(422,'原生图像色彩空间已停用');
    const params=url.searchParams,keys=['object','revision'],object=params.get('object'),raw=params.get('revision'),revision=Number(raw);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||!object||object.length>256||object.includes('\u0000')||
      !/^(0|[1-9][0-9]*)$/.test(raw)||!Number.isSafeInteger(revision))throw fail(400,'原生色彩空间读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取原生色彩空间');
      const native=await rpc(await live(),{op:'read_image_color_space',object});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/shape-keys'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'形态键读取未获本机授权');
    if(!shapeKeysEnabled)throw fail(422,'形态键功能已停用');
    const params=url.searchParams,keys=['object','revision'];
    const name=params.get('object'),rawRevision=params.get('revision'),revision=Number(rawRevision);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
       !name||name.length>256||name.includes('\u0000')||!/^(0|[1-9][0-9]*)$/.test(rawRevision)||
       !Number.isSafeInteger(revision))throw fail(400,'形态键读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取形态键');
      const native=await rpc(await live(),{op:'read_shape_keys',object:name});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/shape-key-vertices'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'形态键顶点读取未获本机授权');
    if(!shapeVerticesEnabled)throw fail(422,'形态键顶点功能已停用');
    const params=url.searchParams,keys=['object','revision','key'];
    const name=params.get('object'),rawRevision=params.get('revision'),revision=Number(rawRevision),key=params.get('key');
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
       !name||name.length>256||name.includes('\u0000')||!key||Buffer.byteLength(key,'utf8')>63||key.includes('\u0000')||
       !/^(0|[1-9][0-9]*)$/.test(rawRevision)||!Number.isSafeInteger(revision))
      throw fail(400,'形态键顶点读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取形态键顶点');
      const native=await rpc(await live(),{op:'read_shape_key_vertices',object:name,data:{key}});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preview-shape-key-vertices'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'形态键顶点预览未获本机授权');
    if(!shapeVerticesEnabled)throw fail(422,'形态键顶点功能已停用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||data.revision<0||
       !Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.patch||typeof data.patch!=='object'||Array.isArray(data.patch))throw fail(400,'形态键顶点预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取形态键顶点');
      const value=await rpc(await live(),{op:'preview_shape_key_vertices',object:data.object,data:data.patch});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/shape-key-evaluation'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||
      (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'形态键求值读取未获本机授权');
    if(!shapeParametersEnabled)throw fail(422,'形态键参数功能已停用');
    const params=url.searchParams,keys=['object','revision'];
    const name=params.get('object'),rawRevision=params.get('revision'),revision=Number(rawRevision);
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1)||
       !name||name.length>256||name.includes('\u0000')||!/^(0|[1-9][0-9]*)$/.test(rawRevision)||
       !Number.isSafeInteger(revision))throw fail(400,'形态键求值读取参数无效');
    const value=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取形态键');
      const native=await rpc(await live(),{op:'evaluate_shape_keys',object:name});
      return {...native,revision:info.revision};
    });
    return send(res,200,value);
  }
  if(p==='/api/preview-shape-parameters'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'形态键预览未获本机授权');
    if(!shapeParametersEnabled)throw fail(422,'形态键参数功能已停用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||data.revision<0||
       !Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.parameters||typeof data.parameters!=='object'||Array.isArray(data.parameters))throw fail(400,'形态键预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'存档版本已变化，请重新读取形态键');
      const value=await rpc(await live(),{op:'preview_shape_parameters',object:data.object,data:data.parameters});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_apply_transform',object:data.object,data:data.transform});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if((p==='/api/preview-origin-to-cursor'||p==='/api/preview-origin-to-geometry'||p==='/api/preview-geometry-to-origin'||p==='/api/preview-origin-to-surface'||p==='/api/preview-origin-to-volume')&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||(p!=='/api/preview-origin-to-cursor'&&Object.keys(data).sort().join(',')!=='object,revision,sequence')||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256)throw fail(400,'设置原点预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:p==='/api/preview-origin-to-volume'?'preview_origin_to_volume':p==='/api/preview-origin-to-surface'?'preview_origin_to_surface':p==='/api/preview-geometry-to-origin'?'preview_geometry_to_origin':p==='/api/preview-origin-to-geometry'?'preview_origin_to_geometry':'preview_origin_to_cursor',object:data.object});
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'proportional_preview',object:data.object,
        data:{ids:data.ids,radius:data.radius,connected:data.connected}});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/select-object-mirror'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'选区请求未获本机授权');
    const data=await payload(req);
    if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).length!==3||
       !Number.isSafeInteger(data.revision)||data.revision<0||typeof data.extend!=='boolean'||
       !Array.isArray(data.selected)||!data.selected.length||data.selected.length>2048||
       new Set(data.selected).size!==data.selected.length||
       !data.selected.every(n=>typeof n==='string'&&n.length>0&&n.length<=256&&!n.includes('\u0000')&&
         Buffer.from(n,'utf8').toString('utf8')===n))throw fail(400,'镜像选择请求无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'select_object_mirror_query',data:{selected:data.selected,extend:data.extend}});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/select-grouped'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'选区请求未获本机授权');
    const data=await payload(req);
    if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).length!==4||
       !Number.isSafeInteger(data.revision)||data.revision<0||typeof data.seed!=='string'||!data.seed||
       data.seed.length>256||data.seed.includes('\u0000')||Buffer.from(data.seed,'utf8').toString('utf8')!==data.seed||
       !['CHILDREN_RECURSIVE','CHILDREN','PARENT','SIBLINGS','COLLECTION'].includes(data.type)||
       typeof data.extend!=='boolean')throw fail(400,'成组选择请求无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'select_grouped_query',data:{seed:data.seed,type:data.type,extend:data.extend}});
      return {...value,revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/select-pattern'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'选区请求未获本机授权');
    const data=await payload(req);
    if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).length!==4||
       !Number.isSafeInteger(data.revision)||data.revision<0||typeof data.pattern!=='string'||
       data.pattern.includes('\u0000')||Buffer.byteLength(data.pattern,'utf8')>64||
       Buffer.from(data.pattern,'utf8').toString('utf8')!==data.pattern||
       typeof data.caseSensitive!=='boolean'||typeof data.extend!=='boolean')throw fail(400,'名称模式请求无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'select_pattern_query',
        data:{pattern:data.pattern,caseSensitive:data.caseSensitive,extend:data.extend}});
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
       !data.selection||typeof data.selection!=='object'||(['NON_MANIFOLD','LOOSE','INTERIOR_FACES','FACES_BY_SIDES','SIMILAR_EDGE_LENGTH','SIMILAR_FACE_AREA','SIMILAR_EDGE_DIRECTION','SIMILAR_EDGE_FACES','SIMILAR_FACE_PERIMETER','SIMILAR_FACE_NORMAL','SIMILAR_FACE_MATERIAL','SIMILAR_FACE_SIDES','SIMILAR_VERT_EDGES','SIMILAR_VERT_FACES','SIMILAR_VERT_NORMAL','SIMILAR_EDGE_SEAM','SIMILAR_EDGE_SHARPNESS','SIMILAR_FACE_SMOOTH','SIMILAR_FACE_COPLANAR','SIMILAR_EDGE_FACE_ANGLE','SIMILAR_EDGE_CREASE','SIMILAR_EDGE_BEVEL','SIMILAR_VERT_CREASE','SIMILAR_VERT_GROUPS','SIMILAR_EDGE_FREESTYLE','SIMILAR_FACE_FREESTYLE','SIMILAR_FACE_REGIONS'].includes(data.selection.kind)&&Object.keys(data).sort().join(',')!=='object,revision,selection'))throw fail(400,'选区扩展参数无效');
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_limited_dissolve',object:data.object,data:data.dissolve});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-dissolve-faces'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    const data=await payload(req);
    if(!data||!Number.isSafeInteger(data.sequence)||data.sequence<1||typeof data.object!=='string'||!data.object||data.object.length>256||
       !data.dissolve||typeof data.dissolve!=='object')throw fail(400,'溶解面预览参数无效');
    const result=await enqueue(async()=>{
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_dissolve_faces',object:data.object,data:data.dissolve});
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      return {cancelled:deleteLoopProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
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
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
  if(p==='/api/preview-bridge-edge-loops'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!bridgeEdgeLoopsEnabled)throw fail(422,'桥接边环已禁用');
    const data=await payload(req,4*1024*1024);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.bridge||typeof data.bridge!=='object'||Array.isArray(data.bridge))throw fail(400,'桥接边环预览参数无效');
    const result=await enqueue(async()=>{
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_bridge_edge_loops',object:data.object,data:data.bridge});
        const proof=bridgeEdgeLoopsProof.issue(collapseContext(),data.object,data.sequence,data.bridge,value);
        if(!proof)throw fail(422,'原生桥接边环预览回执无法签发');
        return {...value,revision:info.revision,sequence:data.sequence,proof};
      }catch(e){await restoreWorker(w,old);throw e;}
    });
    return send(res,200,result);
  }
  if(p==='/api/preview-subdivide-mesh'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'预览请求未获本机授权');
    if(!subdivideMeshEnabled)throw fail(422,'原生网格细分已禁用');
    const data=await payload(req,4*1024*1024);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||data.object.includes('\u0000')||
       !data.subdivide||typeof data.subdivide!=='object'||Array.isArray(data.subdivide))throw fail(400,'原生网格细分预览参数无效');
    const result=await enqueue(async()=>{
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const w=await live(),old=versionFile(info.entries[info.cursor]);
      try{
        const value=await rpc(w,{op:'preview_subdivide_mesh',object:data.object,data:data.subdivide});
        const proof=subdivideMeshProof.issue(collapseContext(),data.object,data.sequence,data.subdivide,value);
        if(!proof)throw fail(422,'原生网格细分预览回执无法签发');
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
      deleteLoopProof.invalidate();collapseProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      return {cancelled:subdivideWireProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-bridge-edge-loops'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'取消请求未获本机授权');
    if(!bridgeEdgeLoopsEnabled)throw fail(422,'原生桥接边环已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'原生桥接边环取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:bridgeEdgeLoopsProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
    });
    return send(res,200,result);
  }
  if(p==='/api/cancel-subdivide-mesh'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'取消请求未获本机授权');
    if(!subdivideMeshEnabled)throw fail(422,'原生网格细分已禁用');
    const data=await payload(req);
    if(!data||Object.keys(data).length!==4||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.sequence)||data.sequence<1||
       typeof data.object!=='string'||!data.object||data.object.length>256||typeof data.proof!=='string'||!/^[0-9a-f]{64}$/.test(data.proof))
      throw fail(400,'原生网格细分取消参数无效');
    const result=await enqueue(async()=>{
      if(data.revision!==info.revision)throw fail(409,'项目版本已变');
      return {cancelled:subdivideMeshProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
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
      return {cancelled:extrudeVertexProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      return {cancelled:collapseProof.cancel(collapseContext(),data.object,data.sequence,data.proof),revision:info.revision};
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      return {cancelled:materialPreserveProof.cancel(materialPreserveContext(),d.object,d.sequence,d.proof),revision:info.revision};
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
      if(data.revision!==info.revision)throw fail(409,'项目版本已变，请重新选择');
      const value=await rpc(await live(),{op:'preview_bevel',object:data.object,data:data.bevel});
      return {...value,revision:info.revision,sequence:data.sequence};
    });
    return send(res,200,result);
  }
  if(p==='/api/render-frame'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(403,'渲染请求未获本机授权');
    const data=await payload(req);
    const request=validateRenderRequest(data,info.revision);
    const result=await enqueue(async()=>{
      renderGate.assert(info.revision,request.sequence);
      let native;
      try{
        native=await rpc(await live(),{op:'render_frame',frame:request.frame,scene:request.scene});
      }catch(e){
        if(!e.status)e.status=503;
        if(!e.code)e.code='RENDER_TIMEOUT_OR_NO_RESULT';
        throw e;
      }
      const output=envelopeNativeRender({revision:info.revision,sequence:request.sequence,native});
      renderGate.commit(info.revision,request.sequence);
      return output;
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
      collapseProof.invalidate();deleteLoopProof.invalidate();subdivideWireProof.invalidate();subdivideMeshProof.invalidate();extrudeVertexProof.invalidate();materialPreserveProof.invalidate();bridgeEdgeLoopsProof.invalidate();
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
  if(p==='/api/reference-image'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']!=='application/octet-stream')throw fail(403,'参考图像上传未获本机授权');
    if(!referenceImageEnabled)throw fail(422,'参考图像已停用');
    const params=url.searchParams,keys=['revision','filename','displaySize','opacity','kind'];
    if([...params.keys()].length!==keys.length||keys.some(k=>params.getAll(k).length!==1))
      throw fail(400,'参考图像上传参数无效');
    const revision=Number(params.get('revision')), filename=params.get('filename'),kind=params.get('kind'),
      displaySize=Number(params.get('displaySize')),opacity=Number(params.get('opacity'));
    const numericText=v=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(v);
    if(!/^\d+$/.test(params.get('revision'))||!Number.isSafeInteger(revision)||!filename||Buffer.byteLength(filename,'utf8')>255||
       /[\\/\u0000-\u001f\u007f]/.test(filename)||!['REFERENCE','BACKGROUND'].includes(kind)||
       !numericText(params.get('displaySize'))||!numericText(params.get('opacity'))||!Number.isFinite(displaySize)||!Number.isFinite(opacity))
      throw fail(422,'参考图像文件名或参数无效');
    if(revision!==info.revision)throw fail(409,'项目已更改，请重新选择');
    const declared=req.headers['content-length'];
    if(declared!==undefined&&Number(declared)>REF_IMAGE_CAP)throw fail(413,'参考图像上传上限 12 MiB');
    let total=0;const chunks=[];
    for await(const bytes of req){total+=bytes.length;if(total>REF_IMAGE_CAP)throw fail(413,'参考图像上传上限 12 MiB');chunks.push(bytes)}
    if(!total)throw fail(422,'参考图像为空');
    const imageBase64=Buffer.concat(chunks,total).toString('base64');
    const out=await enqueue(()=>op({op:'reference_image_create',object:null,revision,data:{filename,displaySize,opacity,kind,imageBase64}}));
    return send(res,200,out);
  }
  if(p==='/api/reference-image-content'&&req.method==='GET'){
    if(req.headers['x-modeler-token']!==token||(req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))
      throw fail(403,'参考图像读取未获本机授权');
    if(!referenceImageEnabled)throw fail(422,'参考图像已停用');
    const params=url.searchParams,name=params.get('object'),rev=params.get('revision'),revision=Number(rev);
    if([...params.keys()].length!==2||params.getAll('object').length!==1||params.getAll('revision').length!==1||
       !name||name.length>256||name.includes('\u0000')||!/^\d+$/.test(rev)||!Number.isSafeInteger(revision))
      throw fail(400,'参考图像读取参数无效');
    const out=await enqueue(async()=>{
      if(revision!==info.revision)throw fail(409,'项目已更改，请重新选择');
      const data=await rpc(await live(),{op:'read_reference_image',object:name});
      return {...data,revision:info.revision,object:name};
    });
    return send(res,200,out);
  }
  if((p==='/api/edit'||p==='/api/uv-transform')&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(403,'编辑请求未获本机授权');
    // UV corner selections have up to LIMIT*4 explicit face/corner references.
    // Keep existing 64 KiB limit on every other edit; only this authenticated
    // operation accepts a bounded 4 MiB JSON body, with the same edit queue.
    const uvTransformRoute=p==='/api/uv-transform';
    const data=await payload(req,uvTransformRoute?4*1024*1024:65536);
    if(data?.op==='reference_image_create')throw fail(400,'参考图像必须通过二进制上传接口');
    if(uvTransformRoute&&data?.op!=='uv_transform_selected')throw fail(400,'UV 变换接口只接受选角点变换');
    const out=await enqueue(()=>op(data));
    return send(res,200,out);
  }
  if(p==='/api/subdivide-mesh'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(403,'编辑请求未获本机授权');
    const data=await payload(req,4*1024*1024);
    if(data?.op!=='subdivide_mesh')throw fail(400,'不支持的指令');
    const out=await enqueue(()=>op(data));
    return send(res,200,out);
  }
  if(p==='/api/bridge-edge-loops'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
      req.headers['content-type']?.split(';')[0]!=='application/json') throw fail(403,'编辑请求未获本机授权');
    const data=await payload(req,4*1024*1024);
    if(data?.op!=='bridge_edge_loops_native')throw fail(400,'不支持的指令');
    const out=await enqueue(()=>op(data));
    return send(res,200,out);
  }
  if(p==='/api/export-gltf'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'导出请求未获本机授权');
    if(!gltfExportEnabled)throw fail(422,'原生 glTF 导出已禁用');
    const request=validateGltfExportRequest(await payload(req,4*1024*1024));
    if(!request)throw fail(400,'无效的 glTF 导出参数');
    // Immutable archive is read by a separate Blender process. Holding the
    // existing queue lease keeps cleanup, imports, and version changes ordered.
    const result=await enqueue(async()=>{
      if(request.revision!==info.revision)throw fail(409,'工程版本已变化，请重新打开导出');
      if(req.aborted||res.destroyed)throw fail(400,'导出请求已取消');
      return exportNativeGltf({binary,source:versionFile(info.entries[info.cursor]),request});
    });
    if(res.destroyed)return;
    const mime=request.format==='GLB'?'model/gltf-binary':'application/zip';
    const filename='scene-R'+request.revision+(request.format==='GLB'?'.glb':'.gltf.zip');
    if(!Buffer.isBuffer(result?.bytes)||!result.bytes.length||result.contentType!==mime||result.filename!==filename)
      throw fail(422,'未能核验原生导出结果，工程未修改');
    res.writeHead(200,{'Content-Type':mime,'Content-Disposition':'attachment; filename="'+filename+'"',
      'Content-Length':result.bytes.length,'Cache-Control':'no-store'});
    return res.end(result.bytes);
  }
  if(p==='/api/export-mesh-format'&&req.method==='POST'){
    if(req.headers.origin!=='http://'+host||req.headers['x-modeler-token']!==token||
       req.headers['content-type']?.split(';')[0]!=='application/json')throw fail(403,'导出请求未获本机授权');
    if(!meshFormatExportEnabled)throw fail(422,'原生 OBJ/FBX 导出已禁用');
    const request=validateMeshFormatExportRequest(await payload(req,4*1024*1024));
    if(!request)throw fail(400,'无效的 OBJ/FBX 导出参数');
    // Immutable archive is read by a separate Blender process. Holding the
    // existing queue lease keeps cleanup, imports, and version changes ordered.
    const result=await enqueue(async()=>{
      if(request.revision!==info.revision)throw fail(409,'工程版本已变化，请重新打开导出');
      if(req.aborted||res.destroyed)throw fail(400,'导出请求已取消');
      return exportNativeMeshFormat({binary,source:versionFile(info.entries[info.cursor]),request});
    });
    if(res.destroyed)return;
    const mime=request.format==='FBX'?'application/octet-stream':'application/zip';
    const filename='scene-R'+request.revision+(request.format==='FBX'?'.fbx':'.obj.zip');
    if(!Buffer.isBuffer(result?.bytes)||!result.bytes.length||result.contentType!==mime||result.filename!==filename)
      throw fail(422,'未能核验原生导出结果，工程未修改');
    res.writeHead(200,{'Content-Type':mime,'Content-Disposition':'attachment; filename="'+filename+'"',
      'Content-Length':result.bytes.length,'Cache-Control':'no-store'});
    return res.end(result.bytes);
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
  server.close();
  if(client){const w=client; w.child.stdin.end(); const timer=setTimeout(()=>retire(w,fail(503,'Blender 服务已关闭')),1500); timer.unref();}
  await queue.catch(()=>{});
  await textureUploads.close().catch(()=>{});
  await fs.rm(lock,{force:true});
}
for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>close().then(()=>process.exit(0)));
try{
  if(baseColorTextureEnabled)await textureUploads.init();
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
  }
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
  console.log('MODELER_READY http://127.0.0.1:'+server.address().port);
}catch(e){console.error(e.message);await close();process.exitCode=1;}

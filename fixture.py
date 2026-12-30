import importlib.util,json,sys
import bpy
root=sys.argv[-1]
spec=importlib.util.spec_from_file_location('mesh123',root+'/server/modules/mesh-123/native_set_normals_from_faces.py')
module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
def make(name,vs,fs):
 me=bpy.data.meshes.new(name+' Mesh'); me.from_pydata(vs,[],fs); me.update(); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob); return ob
def active(ob):
 bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.context.view_layer.update()
vs=[(0,0,0),(1,0,0),(1,1,0),(0,1,0),(1,1,1),(1,0,1)]; fs=[(0,1,2,3),(1,5,4,2)]
bpy.ops.wm.read_factory_settings(use_empty=True)
valid=make('MESH123 Custom',vs,fs); vals=[]
for p in valid.data.polygons: vals.extend([(0,0,1) if p.index==0 else (0,1,0) for _ in p.loop_indices])
valid.data.normals_split_custom_set(vals)
shared=make('MESH123 Shared',vs,fs); copy=bpy.data.objects.new('MESH123 Shared Copy',shared.data); bpy.context.scene.collection.objects.link(copy)
hidden=make('MESH123 Hidden',[(0,0,0)],[]); hidden.hide_viewport=True
hide=make('MESH123 Hide Select',[(0,0,0)],[]); hide.hide_select=True
empty=make('MESH123 Empty',[],[]); non=bpy.data.objects.new('MESH123 Empty Object',None); bpy.context.scene.collection.objects.link(non)
shape=make('MESH123 Shape Keys',vs,fs); active(shape); bpy.ops.object.shape_key_add(); bpy.ops.object.shape_key_add()
active(valid); before=module._digest(module._record(valid)); rs=[module.native_set_normals_from_faces_object(valid,{'keep_sharp':x}) for x in (False,True)]; after=module._digest(module._record(valid)); assert before==after and all(r['geometryUnchanged'] for r in rs) and all(r['loopNormalsChanged'] for r in rs)
bad=None
try: module.native_set_normals_from_faces_object(valid,{'keep_sharp':1})
except ValueError as e: bad=str(e)
rej=[]; gu=[]
for label,ob in [('empty',empty),('hidden',hidden),('hideSelect',hide),('nonmesh',non),('shared',shared),('shapeKeys',shape)]:
 b=module._digest(module._record(ob)) if ob.type=='MESH' else None
 try: module.native_set_normals_from_faces_object(ob,{'keep_sharp':False})
 except ValueError as e: rej.append(label+':'+str(e))
 else: raise AssertionError(label+' accepted')
 a=module._digest(module._record(ob)) if ob.type=='MESH' else None; gu.append(a==b)
print('MESH123_RESULT '+json.dumps({'version':bpy.app.version_string,'geometryUnchanged':all(r['geometryUnchanged'] for r in rs),'coordinatesUnchanged':all(r['coordinatesUnchanged'] for r in rs),'unchanged':all(r['unchanged'] for r in rs),'loopNormalsChanged':all(r['loopNormalsChanged'] for r in rs),'sourceCounts':rs[0]['sourceCounts'],'keepSharp':[r['keepSharp'] for r in rs],'invalidKeepSharp':bad,'rejections':rej,'guardSourceDigestUnchanged':before==after and all(gu)},sort_keys=True))

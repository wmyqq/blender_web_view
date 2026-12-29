from __future__ import annotations
import importlib.util,json,os,sys
import bpy
ROOT=sys.argv[sys.argv.index('--')+1];p=os.path.join(ROOT,'server/modules/mesh-157/native_merge_normals.py');s=importlib.util.spec_from_file_location('mesh157_native',p);module=importlib.util.module_from_spec(s);s.loader.exec_module(module)
def _data(mode):return {'mode':mode,'ids':[0,1]}
def _ob():return bpy.data.objects['MESH157_TARGET']
def _state(ob):
 m=ob.data;return {'topology':{'vertices':[list(map(float,v.co)) for v in m.vertices],'edges':[list(e.vertices) for e in m.edges],'faces':[list(p.vertices) for p in m.polygons],'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)]},'uv':[{'name':u.name,'data':[[float(x.uv[0]),float(x.uv[1])] for x in u.data]} for u in m.uv_layers],'uv_active':m.uv_layers.active_index,'materials':[x.name if x else None for x in m.materials],'material_indices':[p.material_index for p in m.polygons],'hidden':[sum(v.hide for v in m.vertices),sum(e.hide for e in m.edges),sum(p.hide for p in m.polygons)],'custom_normals':bool(m.has_custom_normals)}
def _mark(n,v=None):print(n+(' '+json.dumps(v,sort_keys=True,ensure_ascii=False) if v is not None else ''))
def create(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2.0);o=bpy.context.object;o.name='MESH157_TARGET';m=o.data;m.name='MESH157_TARGET_MESH';u=m.uv_layers.get('UVMap') or m.uv_layers.new(name='UVMap');a=m.uv_layers.new(name='UVAlt');m.uv_layers.active_index=0
 for idx,item in enumerate(u.data):item.uv=((idx%4)/3.0,((idx//4)%2));
 for idx,item in enumerate(a.data):item.uv=(((idx//4)%2),(idx%4)/3.0)
 for n in ('MESH157_MAT_A','MESH157_MAT_B'):m.materials.append(bpy.data.materials.new(name=n))
 for f in m.polygons:f.material_index=f.index%2
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.wm.save_as_mainfile(filepath=path);_mark('MESH157_CREATE_PASS',{'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)]})
def inspect(path):bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);_mark('MESH157_STATE',_state(_ob()))
def guards(path):
 bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);o=_ob()
 for bad in ({'mode':'e','ids':[0]},{'mode':'f','ids':[]},{'mode':'f','ids':[999]},{'mode':'v','ids':[999]},{'mode':'x','ids':[0]}):
  before=_state(o)
  try:module.apply_merge_normals(o,bad)
  except (ValueError,RuntimeError,TypeError,AttributeError,IndexError):pass
  else:raise AssertionError('invalid input unexpectedly succeeded')
  assert _state(o)==before
 o.data.polygons[0].hide=True;before=_state(o)
 try:module.apply_merge_normals(o,_data('f'))
 except (ValueError,RuntimeError,TypeError,AttributeError,IndexError):pass
 else:raise AssertionError('hidden input unexpectedly succeeded')
 assert _state(o)==before;_mark('MESH157_GUARDS_PASS')
def apply(path,out,mode):bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);r=module.apply_merge_normals(_ob(),_data(mode));bpy.ops.wm.save_as_mainfile(filepath=out);_mark('MESH157_APPLY_PASS',r)
def oracle(path,out,mode):
 bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);o=_ob();m=o.data;bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
 import bmesh
 bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
 for seq in (bm.verts,bm.edges,bm.faces):
  for item in seq:item.select_set(False)
 if mode=='v':
  for i in (0,1):bm.verts[i].select_set(True)
  bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
 else:
  for i in (0,1):bm.faces[i].select_set(True)
  bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
 bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False);assert bpy.ops.mesh.merge_normals('EXEC_DEFAULT')=={'FINISHED'};assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'};assert m.has_custom_normals;bpy.ops.wm.save_as_mainfile(filepath=out);_mark('MESH157_ORACLE_PASS',{'mode':mode,'has_custom_normals':True})
args=sys.argv[sys.argv.index('--')+2:];c=args[0]
if c=='create':create(args[1])
elif c=='inspect':inspect(args[1])
elif c=='guards':guards(args[1])
elif c=='apply':apply(args[1],args[2],args[3])
elif c=='oracle':oracle(args[1],args[2],args[3])
else:raise RuntimeError(c)

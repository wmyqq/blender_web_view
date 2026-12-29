from __future__ import annotations
import importlib.util,json,os,sys
import bpy
ROOT=sys.argv[sys.argv.index('--')+1];p=os.path.join(ROOT,'server/modules/mesh-158/native_skin_customdata.py');s=importlib.util.spec_from_file_location('mesh158_native',p);module=importlib.util.module_from_spec(s);s.loader.exec_module(module)
def _data():return {'vertex_ids':[0,1]}
def _ob():return bpy.data.objects['MESH158_TARGET']
def _state(ob):
 m=ob.data;skin=[]
 for layer in m.skin_vertices:skin.append([{'radius':list(map(float,x.radius)),'root':bool(x.use_root),'loose':bool(x.use_loose)} for x in layer.data])
 return {'topology':{'vertices':[list(map(float,v.co)) for v in m.vertices],'edges':[list(e.vertices) for e in m.edges],'faces':[list(p.vertices) for p in m.polygons],'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)]},'uv':[{'name':u.name,'data':[[float(x.uv[0]),float(x.uv[1])] for x in u.data]} for u in m.uv_layers],'uv_active':m.uv_layers.active_index,'materials':[x.name if x else None for x in m.materials],'material_indices':[p.material_index for p in m.polygons],'hidden':[sum(v.hide for v in m.vertices),sum(e.hide for e in m.edges),sum(p.hide for p in m.polygons)],'skin':skin}
def _mark(n,v=None):print(n+(' '+json.dumps(v,sort_keys=True,ensure_ascii=False) if v is not None else ''))
def create(path):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.mesh.primitive_cube_add(size=2.0);o=bpy.context.object;o.name='MESH158_TARGET';m=o.data;m.name='MESH158_TARGET_MESH';u=m.uv_layers.get('UVMap') or m.uv_layers.new(name='UVMap');a=m.uv_layers.new(name='UVAlt');m.uv_layers.active_index=0
 for idx,item in enumerate(u.data):item.uv=((idx%4)/3.0,((idx//4)%2));
 for idx,item in enumerate(a.data):item.uv=(((idx//4)%2),(idx%4)/3.0)
 for n in ('MESH158_MAT_A','MESH158_MAT_B'):m.materials.append(bpy.data.materials.new(name=n))
 for f in m.polygons:f.material_index=f.index%2
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.wm.save_as_mainfile(filepath=path);_mark('MESH158_CREATE_PASS',{'counts':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)]})
def inspect(path):bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);_mark('MESH158_STATE',_state(_ob()))
def guards(path):
 bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);o=_ob()
 for bad in ({'vertex_ids':[]},{'vertex_ids':[999]},{'vertex_ids':[0,0]}):
  before=_state(o)
  try:module.apply_skin_customdata(o,bad)
  except (ValueError,RuntimeError,TypeError,AttributeError,IndexError):pass
  else:raise AssertionError('invalid input unexpectedly succeeded')
  assert _state(o)==before
 o.data.vertices[0].hide=True;before=_state(o)
 try:module.apply_skin_customdata(o,_data())
 except (ValueError,RuntimeError,TypeError,AttributeError,IndexError):pass
 else:raise AssertionError('hidden input unexpectedly succeeded')
 assert _state(o)==before;o.data.vertices[0].hide=False
 bpy.context.view_layer.objects.active=o;o.select_set(True);assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'};bpy.ops.mesh.select_all(action='SELECT');assert bpy.ops.mesh.customdata_skin_add('EXEC_DEFAULT')=={'FINISHED'};assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'};before=_state(o)
 try:module.apply_skin_customdata(o,_data())
 except (ValueError,RuntimeError,TypeError,AttributeError,IndexError):pass
 else:raise AssertionError('existing skin input unexpectedly succeeded')
 assert _state(o)==before;_mark('MESH158_GUARDS_PASS')
def apply(path,out):bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);r=module.apply_skin_customdata(_ob(),_data());bpy.ops.wm.save_as_mainfile(filepath=out);_mark('MESH158_APPLY_PASS',r)
def oracle(path,out):
 bpy.ops.wm.open_mainfile(filepath=path,load_ui=False);o=_ob();m=o.data;bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);assert bpy.ops.object.mode_set(mode='EDIT')=={'FINISHED'}
 import bmesh
 bm=bmesh.from_edit_mesh(m);bm.verts.ensure_lookup_table();bm.edges.ensure_lookup_table();bm.faces.ensure_lookup_table()
 for seq in (bm.verts,bm.edges,bm.faces):
  for item in seq:item.select_set(False)
 for i in (0,1):bm.verts[i].select_set(True)
 bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False);bm.select_flush_mode();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False);assert bpy.ops.mesh.customdata_skin_add('EXEC_DEFAULT')=={'FINISHED'};assert bpy.ops.object.mode_set(mode='OBJECT')=={'FINISHED'};assert len(m.skin_vertices)==1;bpy.ops.wm.save_as_mainfile(filepath=out);_mark('MESH158_ORACLE_PASS',{'skin_layers':len(m.skin_vertices),'vertex_count':len(m.vertices)})
args=sys.argv[sys.argv.index('--')+2:];c=args[0]
if c=='create':create(args[1])
elif c=='inspect':inspect(args[1])
elif c=='guards':guards(args[1])
elif c=='apply':apply(args[1],args[2])
elif c=='oracle':oracle(args[1],args[2])
else:raise RuntimeError(c)

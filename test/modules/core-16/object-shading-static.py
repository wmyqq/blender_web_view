"""Pure logic guard witness using synthetic typed RNA shapes; never native."""
import importlib.util,sys,unittest
from types import SimpleNamespace as S
from pathlib import Path
fake=S(app=S(version=(5,3,1)));sys.modules['bpy']=fake
spec=importlib.util.spec_from_file_location('core16',Path(__file__).parents[3]/'server/modules/core-16/object_shading.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class Attributes(list):
 def get(self,name):return next((a for a in self if a.name==name),None)
def attr(name,domain,kind,values):
 field,_=module.TYPES[kind];return S(name=name,domain=domain,data_type=kind,data=[S(**{field:v})for v in values])
def shape():
 return S(vertices=[S(co=(0,0,0)),S(co=(1,0,0)),S(co=(0,1,0))],edges=[S(use_seam=True,use_edge_sharp=True),S(use_seam=False,use_edge_sharp=False),S(use_seam=False,use_edge_sharp=False)],
 polygons=[S(use_smooth=False,vertices=[0,1,2],normal=(0,0,1),area=.5)],loops=[None]*3,loop_triangles=[S(vertices=(0,1,2),polygon_index=0)],calc_loop_triangles=lambda:None,
 uv_layers=[S(name='UV')],attributes=Attributes([attr('sharp_face','FACE','BOOLEAN',[True]),attr('sharp_edge','EDGE','BOOLEAN',[True,False,False]),attr('uv_seam','EDGE','BOOLEAN',[True,False,False]),attr('UV','CORNER','FLOAT2',[(0,0),(1,0),(0,1)]),attr('.pn.UV','CORNER','BOOLEAN',[True,False,False])]))
class Guards(unittest.TestCase):
 def setUp(self):fake.app.version=(5,3,1)
 def test_explicit_request_no_false_edge_keep_or_batch(self):
  o=S(name='A');good={'mode':'OBJECT','selected':['A'],'smooth':True,'keepSharpEdges':True};self.assertTrue(module.request(o,good))
  for override in [{'smooth':1},{'selected':['A','B']},{'selected':['B']},{'mode':'f'},{'keepSharpEdges':False},{'unknown':1}]:
   with self.assertRaises(ValueError):module.request(o,{**good,**override})
 def test_raw_uv_shared_true_preserve_and_malformed_reject(self):
  m=shape();records=module.capture_attributes(m);self.assertNotIn('.uv_select_vert',records)
  for n,(d,kind) in module.SHARED_53.items():m.attributes.append(attr(n,d,kind,[True]+[False]*(2 if d=='CORNER'else 0)))
  got=module.capture_attributes(m);self.assertTrue(got['.uv_select_face'][2][0]);self.assertTrue(got['.pn.UV'][2][0]);self.assertEqual(got['sharp_edge'][2],(True,False,False))
  old=m.attributes.pop()
  with self.assertRaises(ValueError):module.capture_attributes(m)
  m.attributes.append(attr(old.name,'FACE','INT',[1]))
  with self.assertRaises(ValueError):module.capture_attributes(m)
  m.attributes.pop();m.attributes.append(old);m.uv_layers=[]
  with self.assertRaises(ValueError):module.capture_attributes(m)
 def test_legacy_seam_typed_and_sharp_schema(self):
  fake.app.version=(4,3,2);m=shape();m.attributes.get('uv_seam').name='.uv_seam';self.assertTrue(module.capture_attributes(m)['.uv_seam'][2][0])
  m.edges[0].use_seam=False
  with self.assertRaises(ValueError):module.capture_attributes(m)
 def test_planar_and_degenerate(self):
  m=shape();module.planar_geometry(m)
  m.vertices[2].co=(2,0,0)
  with self.assertRaises(ValueError):module.planar_geometry(m)
  m=shape();m.vertices.append(S(co=(0,1,.1)));m.polygons[0].vertices.append(3);m.loop_triangles.append(S(vertices=(0,2,3),polygon_index=0))
  with self.assertRaisesRegex(ValueError,'平面'):module.planar_geometry(m)
 def test_attribute_delta_is_only_native_sharp_face(self):
  m=shape();old=module.capture_attributes(m);m.polygons[0].use_smooth=True;m.attributes.remove(m.attributes.get('sharp_face'));m.has_custom_normals=False
  o=S(data=m);before=('identity',old);real=module.capture;module.capture=lambda ob:('identity',module.capture_attributes(ob.data))
  try:
   module.verify(o,before,True);m.attributes.get('sharp_edge').data[0].value=False;m.edges[0].use_edge_sharp=False
   with self.assertRaises(ValueError):module.verify(o,before,True)
  finally:module.capture=real
if __name__=='__main__':unittest.main()

"""Pure native-row envelope tests. Synthetic rows, not actual Blender evidence."""
import copy,struct,sys,unittest
from pathlib import Path
MODULE=Path(__file__).resolve().parents[3]/'server/modules/ui-30-cold-selection-quads-draft'
sys.path.insert(0,str(MODULE))
from cold_selection_quads_geometry import geometry,geometry_records, GeometryRefused,attribute_allowed

def f(x):return ['f32',struct.pack('<f',x).hex()]
def fixture_rows(points,faces,tris):
    """Explicit pure input rows, never a tessellator or actual receipt.
    Last tuple entry of tri supplies authored polygon index. Only constructs
    synthetic sampled rows provided by the tests."""
    faces=[list(x)for x in faces]
    edges=[];loops=[];face_loops=[]
    for poly in faces:
        face_loops.append([len(loops),len(poly)])
        for i,a in enumerate(poly):
            b=poly[(i+1)%len(poly)];e=sorted((a,b))
            if e not in edges:edges.append(e)
            loops.append([a,edges.index(e)])
    rows=[]
    for i,(a,b,c,p)in enumerate(tris):
        v=[a,b,c];start=face_loops[p][0]
        rows.append({'index':i,'vertices':v,'loops':[start+faces[p].index(k)for k in v],'polygonIndex':p})
    return {'verts':[[f(x)for x in v]for v in points],'edges':edges,'faces':faces,'loops':loops,'faceLoops':face_loops,'triangles':rows}

P=[(0,0,0),(2,0,0),(2,2,0),(0,2,0)]
CUBE=P+[(0,0,2),(2,0,2),(2,2,2),(0,2,2)]
FACES=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
# Explicit possible native rows authored for validation only, NOT prediction.
CUBE_TRIS=[(0,3,2,0),(0,2,1,0),(4,5,6,1),(4,6,7,1),(0,1,5,2),(0,5,4,2),
           (1,2,6,3),(1,6,5,3),(2,3,7,4),(2,7,6,4),(3,0,4,5),(3,4,7,5)]
MIX_F=[FACES[0],(4,5,6),(4,6,7),*FACES[2:]]
MIX_TRIS=[(0,3,2,0),(0,2,1,0),(4,5,6,1),(4,6,7,2),(0,1,5,3),(0,5,4,3),
          (1,2,6,4),(1,6,5,4),(2,3,7,5),(2,7,6,5),(3,0,4,6),(3,4,7,6)]

class QuadPure(unittest.TestCase):
    def test_fixed_fixture_author_scope_source_only(self):
        import ast
        from quad_draft_fixture_spec import shape
        self.assertEqual(shape('cube')['A'][2],(8,12,6,24,12))
        self.assertEqual(shape('mixed')['A'][2],(8,13,7,26,12))
        self.assertEqual(set(shape('mixed')),{'A','C'})
        folder=Path(__file__).parent
        a=ast.parse((folder/'quad_draft_fixture_author.py').read_text());b=ast.parse((folder/'quad_draft_fixture_inspect.py').read_text())
        self.assertEqual({ast.unparse(n)for n in ast.walk(a)if isinstance(n,ast.Attribute)and ast.unparse(n).startswith('bpy.ops.')},
                         {'bpy.ops.wm.save_as_mainfile','bpy.ops.wm'})
        self.assertFalse(any(isinstance(n,ast.Attribute)and n.attr in ('ops','save_as_mainfile','open_mainfile','select_set','mode_set')for n in ast.walk(b)))
        self.assertFalse(any(isinstance(n,ast.Attribute)and n.attr in ('select_all','select_set','mode_set','open_mainfile')for n in ast.walk(a)))

    def test_existing_typed_attribute_allowlist_unknown_reject(self):
        schema={'position':('POINT','FLOAT_VECTOR'),'ProofUV':('CORNER','FLOAT2'),'.edge_verts':('EDGE','INT32_2D')}
        self.assertTrue(attribute_allowed('position','POINT','FLOAT_VECTOR',schema))
        self.assertTrue(attribute_allowed('ProofUV','CORNER','FLOAT2',schema))
        self.assertTrue(attribute_allowed('ProofScalar','POINT','FLOAT',schema))
        for a in [('.unknown','POINT','FLOAT'),('unknown','EDGE','FLOAT'),('unknown','POINT','INT'),('position','POINT','FLOAT'),('ProofUV','CORNER','FLOAT_VECTOR'),('unknown','FACE','BOOLEAN')]:
            with self.subTest(a=a):self.assertFalse(attribute_allowed(*a,schema))

    def test_two_valid_actual_envelopes_not_diagonal_prediction(self):
        a=fixture_rows(P,[(0,1,2,3)],[(0,1,2,0),(0,2,3,0)])
        b=fixture_rows(P,[(0,1,2,3)],[(0,1,3,0),(1,2,3,0)])
        self.assertEqual(geometry(a),geometry(b));self.assertNotEqual(a['triangles'],b['triangles'])
        self.assertEqual(geometry(a),{'vertexCount':4,'edgeCount':4,'faceCount':1,'loops':4,'triangleCount':2})
    def test_cube_and_mixed(self):
        a=fixture_rows(CUBE,FACES,CUBE_TRIS);b=fixture_rows(CUBE,MIX_F,MIX_TRIS)
        self.assertEqual(geometry(a,world=a['verts']),{'vertexCount':8,'edgeCount':12,'faceCount':6,'loops':24,'triangleCount':12})
        self.assertEqual(geometry(b,world=b['verts']),{'vertexCount':8,'edgeCount':13,'faceCount':7,'loops':26,'triangleCount':12})
    def test_nonplanar_concave_collinear_duplicate_bowtie(self):
        for p in [P[:3]+[(0,2,1)],P[:3]+[(1,0.5,0)],[(0,0,0),(1,0,0),(2,0,0),(0,2,0)],
                  P[:3]+[P[0]], [P[0],P[2],P[1],P[3]]]:
            with self.subTest(p=p),self.assertRaises(GeometryRefused):geometry(fixture_rows(p,[(0,1,2,3)],[(0,1,2,0),(0,2,3,0)]))
        a=fixture_rows(P,[(0,1,2,3)],[(0,1,2,0),(0,2,3,0)])
        world=copy.deepcopy(a['verts']);world[3][2]=f(1)
        with self.assertRaises(GeometryRefused):geometry(a,world=world)
    def test_wrong_native_face_order_loop_winding_and_counts(self):
        a=fixture_rows(CUBE,FACES,CUBE_TRIS)
        changes=[lambda m:m['triangles'][0].update(polygonIndex=1),
                 lambda m:m['triangles'][0].update(index=1),
                 lambda m:m['triangles'][0]['loops'].__setitem__(0,4),
                 lambda m:m['triangles'][0]['vertices'].__setitem__(0,True),
                 lambda m:m['triangles'][0]['loops'].__setitem__(0,False),
                 lambda m:m['triangles'].pop(),
                 lambda m:m['triangles'][1].update(loops=m['triangles'][0]['loops'],vertices=m['triangles'][0]['vertices']),
                 lambda m:m['triangles'][0].update(loops=list(reversed(m['triangles'][0]['loops'])),vertices=list(reversed(m['triangles'][0]['vertices']))),
                 lambda m:m['faceLoops'][1].__setitem__(0,3),
                 lambda m:m['loops'][0].__setitem__(1,3),
                 lambda m:m['edges'].append([0,6]),
                 lambda m:m['faces'][0].append(4)]
        for change in changes:
            b=copy.deepcopy(a);change(b)
            with self.assertRaises(GeometryRefused):geometry(b)
        # Valid per-face sets but impossible native ordinal grouping.
        b=copy.deepcopy(a);b['triangles'][0],b['triangles'][2]=b['triangles'][2],b['triangles'][0]
        for i,t in enumerate(b['triangles']):t['index']=i
        with self.assertRaisesRegex(GeometryRefused,'polygon-order'):geometry(b)
    def test_native_resource_and_world_crosscheck(self):
        a=fixture_rows(P,[(0,1,2,3)],[(0,1,2,0),(0,2,3,0)])
        raw={'meshes':{'M':a},'objects':{'O':{'type':'MESH','data':'M','worldVerts':a['verts']}},
             'resource':{'objects':{'O':{'mesh':'M'}},'meshes':{'M':geometry(a)}}}
        geometry_records(raw)
        for change in [lambda r:r['objects']['O'].pop('worldVerts'),lambda r:r['resource']['meshes']['M'].update(triangleCount=1),
                       lambda r:r['resource']['meshes']['M'].update(loops=3),lambda r:r['resource']['objects']['O'].update(mesh='foreign'),
                       lambda r:r['objects'].update(P=copy.deepcopy(r['objects']['O']))]:
            bad=copy.deepcopy(raw);change(bad)
            with self.assertRaises(GeometryRefused):geometry_records(bad)
    def test_no_legal_other_diagonal_or_order_as_after_stock(self):
        # Both legal triangulation lists validate geometrically, but actual
        # before/after raw must be byte-typed same; no recomputed ordering.
        from cold_selection_quads_contract import verify_stock,Refused
        from test_cold_selection_quads_contract import record,req
        a=record(['B'],'A');b=record(['A','C'],'A')
        m=fixture_rows(P,[(0,1,2,3)],[(0,1,2,0),(0,2,3,0)])
        for q in (a,b):
            q['raw']['meshes']['AMesh']=copy.deepcopy(m);q['raw']['objects']['A']['worldVerts']=copy.deepcopy(m['verts'])
            q['raw']['resource']['meshes']['AMesh']=geometry(m)
        self.assertEqual(verify_stock(req(),a,b,{'FINISHED'}),'FINISHED')
        for new in [fixture_rows(P,[(0,1,2,3)],[(0,1,3,0),(1,2,3,0)]),fixture_rows(P,[(0,1,2,3)],[(0,2,3,0),(0,1,2,0)])]:
            after=copy.deepcopy(b);after['raw']['meshes']['AMesh']=new
            geometry_records(after['raw'])
            with self.assertRaises(Refused):verify_stock(req(),a,after,{'FINISHED'})
if __name__=='__main__':unittest.main()

"""Pure tests + exact stored real diagnostic raw replay; no bpy/native import."""
import ast, copy, hashlib, json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
LEAF=ROOT/'server/modules/mesh-beautify-faces'
sys.path.insert(0,str(LEAF))
from beautify_native_contract import (Refused, bits, raw, same, preflight, verify_stock, verify_zero_diagnostic)
from beautify_stock_wrapper import dispatch_certified
DATA=json.loads(Path(__file__).with_name('v6-actual-diagnostic-records.json').read_text())
Q={'mode':'f','ids':[0,1],'activeFace':1,'angle':'DEFAULT_180'}
def fixture(name='53/single-ac'):
    d=DATA[name]
    assert all(hashlib.sha256(v.encode()).hexdigest()==d['hashes'][k] for k,v in d['raw'].items())
    return tuple(json.loads(d['raw'][k]) for k in ('before','native','reopened'))
def target(a):return a['meshes']['TargetMesh']
def positions(a):
    m=target(a);o=a['objects']['Target'];loc=[raw(x) for x in o['location']]
    o['worldVerts']=[[bits(raw(i)+j) for i,j in zip(v['co'],loc)] for v in m['vertices']]
    m['attributes']['position']['rows']=[v['co'] for v in m['vertices']]
def topology(m):
    """Author synthetic malformed/positive PURE witness fixtures only."""
    em={tuple(sorted(e['v'])):i for i,e in enumerate(m['edges'])}
    loops=[];tris=[]
    for i,f in enumerate(m['faces']):
        f['loopStart']=len(loops);f['loopTotal']=len(f['v'])
        for j,v in enumerate(f['v']):
            e=tuple(sorted((v,f['v'][(j+1)%len(f['v'])])))
            loops.append([v,em[e]])
        for j in range(1,len(f['v'])-1):tris.append([f['v'][0],f['v'][j],f['v'][j+1],i])
    m['loops']=loops;m['triangles']=tris
    attrs={}
    for name,domain,typ,rows in (
      ('position','POINT','FLOAT_VECTOR',[v['co'] for v in m['vertices']]),
      ('.edge_verts','EDGE','INT32_2D',[e['v'] for e in m['edges']]),
      ('.corner_vert','CORNER','INT',[r[0] for r in loops]),
      ('.corner_edge','CORNER','INT',[r[1] for r in loops]),
      ('.select_vert','POINT','BOOLEAN',[v['select'] for v in m['vertices']]),
      ('.select_edge','EDGE','BOOLEAN',[e['select'] for e in m['edges']]),
      ('.select_poly','FACE','BOOLEAN',[f['select'] for f in m['faces']]),
      ('sharp_face','FACE','BOOLEAN',[not f['smooth'] for f in m['faces']]),
    ):
        attrs[name]={'domain':domain,'type':typ,'rows':rows}
    m['attributes']=attrs
def multiple(n):
    a,_,_=fixture();m=target(a);v,e,f=copy.deepcopy((m['vertices'],m['edges'],m['faces']))
    m['vertices']=[];m['edges']=[];m['faces']=[]
    for i in range(n):
        for x in v:
            z=copy.deepcopy(x);z['co'][0]=bits(raw(z['co'][0])+20*i);m['vertices'].append(z)
        for x in e:
            z=copy.deepcopy(x);z['v']=[a+4*i for a in z['v']];m['edges'].append(z)
        for x in f:
            z=copy.deepcopy(x);z['v']=[a+4*i for a in z['v']];m['faces'].append(z)
    topology(m);positions(a)
    return a,{'mode':'f','ids':list(range(2*n)),'activeFace':2*n-1,'angle':'DEFAULT_180'}

class ContractTest(unittest.TestCase):
    def test_exact_v6_all_six_reads(self):
        for key,d in DATA.items():
            with self.subTest(key=key):
                a,n,b=fixture(key);p=preflight(a,'Target',Q)
                if 'angle-zero' in key:
                    with self.assertRaises(Refused):verify_stock(a,'Target',Q,p,n,b,n['inputSha256'])
                    c=verify_zero_diagnostic(a,'Target',Q,p,n,b,n['inputSha256'])
                    self.assertEqual(c['schema'],'BEAUTIFY_ZERO_DIAGNOSTIC_ONLY')
                else:c=verify_stock(a,'Target',Q,p,n,b,n['inputSha256'])
                self.assertEqual(c,d['validatedCertificate'])
                self.assertFalse(c['publicationAuthorized'])
                self.assertEqual(c['wouldWrite'],key.endswith('single-ac'))
    def test_pure_multiple_pair_bounds(self):
        for n in (1,2,4,16):
            a,q=multiple(n);p=preflight(a,'Target',q)
            self.assertEqual(len(p['pairs']),n);self.assertEqual(p['counts'],[4*n,5*n,2*n,6*n])
        a,q=multiple(17)
        with self.assertRaises(Refused):preflight(a,'Target',q)
    def test_request_refusals(self):
        a,_,_=fixture()
        for mutation in ({'angle':'ZERO'},{'mode':'e'},{'ids':[0,0]},{'ids':[1,0]}, {'activeFace':True},{'ids':[0,1,2]},{'extra':False}):
            with self.subTest(mutation=mutation),self.assertRaises(Refused):preflight(a,'Target',{**Q,**mutation})
    def test_unknown_attrs_sharing_uv_and_malformed_bits(self):
        for case in range(9):
            a,_,_=fixture();m=target(a)
            if case==0:m['attributes']['unknown']={'domain':'EDGE','type':'FLOAT','rows':[bits(0)]*5}
            if case==1:m['UV']={'active':0,'layers':[['U',True,False,[],[]]]}
            if case==2:m['users']=2
            if case==3:a['targetOwnership']['objectExternalUsers']=[['Object','X']]
            if case==4:m['vertices'][0]['co'][0]['f64']='000000000000f03f'
            if case==5:m['edges'][0]['sharp']=True
            if case==6:m['vertices'][0]['weights']=[[0,bits(0)]]
            if case==7:a['objects']['Target']['modifiers']=[['Hidden','MIRROR']]
            if case==8:m['attributes'].pop('.corner_edge')
            with self.subTest(case=case),self.assertRaises(Refused):preflight(a,'Target',Q)
    def test_overlapping_independent_pairs_refuse(self):
        a,q=multiple(2);m=target(a)
        for x in m['vertices'][4:]:
            x['co'][0]=bits(raw(x['co'][0])-18)
            x['co'][1]=bits(raw(x['co'][1])+1)
        positions(a)
        with self.assertRaises(Refused):preflight(a,'Target',q)
    def test_unselected_geometry_selected_flags_refuse(self):
        a,q=multiple(2)
        with self.assertRaises(Refused):preflight(a,'Target',Q)
        m=target(a)
        for x in m['vertices'][4:]:x['select']=False
        for x in m['edges'][5:]:x['select']=False
        for x in m['faces'][2:]:x['select']=False
        topology(m)
        p=preflight(a,'Target',Q)
        self.assertEqual(p['counts'],[8,10,4,12]);self.assertEqual(len(p['pairs']),1)
    def test_true_geometric_nonplanar_concave(self):
        for coords in ((1,2,1),(1,0,0),(8,1,0)):
            a,_,_=fixture();m=target(a);m['vertices'][3]['co']=[bits(x) for x in coords];positions(a)
            with self.subTest(coords=coords),self.assertRaises(Refused):preflight(a,'Target',Q)
    def test_actual_alternate_wire_and_duplicate_face_refusal(self):
        a,_,_=fixture();m=target(a);z=copy.deepcopy(m['edges'][0]);z['v']=[1,3];m['edges'].append(z);topology(m)
        with self.assertRaises(Refused):preflight(a,'Target',Q)
        a,_,_=fixture();m=target(a);m['faces'].append(copy.deepcopy(m['faces'][0]));topology(m)
        with self.assertRaises(Refused):preflight(a,'Target',Q)
    def test_inconsistent_winding_and_unselected_connected(self):
        a,_,_=fixture();m=target(a);m['faces'][1]['v'].reverse();topology(m)
        with self.assertRaises(Refused):preflight(a,'Target',Q)
        a,q=multiple(2);m=target(a);z=copy.deepcopy(m['edges'][0]);z['v']=[0,4];m['edges'].append(z);topology(m)
        with self.assertRaises(Refused):preflight(a,'Target',q)
    def test_native_seed_scope_and_tamper_refusals(self):
        for case in range(8):
            a,n,b=fixture();p=preflight(a,'Target',Q)
            if case==0:n['dispatched']=False
            if case==1:n['editBefore']['activeFace']=0
            if case==2:n['editBefore']['edges'][0]['select']=False
            if case==3:n['contextBefore']['sameLiveMesh']=False
            if case==4:n['editAfter']['faces'][0]['v'].reverse()
            if case==5:n['nativeResult']=['CANCELLED']
            if case==6:n['editAfter']['selectHistory']=[['e',0]]
            if case==7:p['sourceDigest']='0'*64
            with self.subTest(case=case),self.assertRaises(Refused):verify_stock(a,'Target',Q,p,n,b,n['inputSha256'])
    def test_correlated_output_reopen_protected_state(self):
        for case in range(5):
            a,n,b=fixture();p=preflight(a,'Target',Q)
            if case==0:b['objects']['Control']['selected']=False
            if case==1:b['materials']['ControlMaterial']['fake']=True
            if case==2:target(b)['attributes']['unknown']={'domain':'EDGE','type':'FLOAT','rows':[bits(0)]*5}
            if case==3:b['targetOwnership']['children']=['X']
            if case==4:target(b)['vertices'][0]['co'][0]=bits(0.5);positions(b)
            n['after']=copy.deepcopy(b)
            with self.subTest(case=case),self.assertRaises(Refused):verify_stock(a,'Target',Q,p,n,b,n['inputSha256'])
    def test_archive_hash_and_reopen_required(self):
        a,n,b=fixture();p=preflight(a,'Target',Q)
        with self.assertRaises(Refused):verify_stock(a,'Target',Q,p,n,b,'0'*64)
        b['active']=None
        with self.assertRaises(Refused):verify_stock(a,'Target',Q,p,n,b,n['inputSha256'])
    def test_wrapper_closed_no_bpy_interaction(self):
        a,n,b=fixture();p=preflight(a,'Target',Q)
        class Never:
            def __getattribute__(self,k):raise AssertionError('wrapper touched bpy')
        with self.assertRaises(Refused):dispatch_certified(Never(),enabled=True,before=a,object_name='Target',request=Q,plan=p,
            native_edit=n['editBefore'],native_context=n['contextBefore'],angle_witness=n['angle'])
        tree=ast.parse((LEAF/'beautify_stock_wrapper.py').read_text())
        calls=[x for x in ast.walk(tree) if isinstance(x,ast.Call) and ast.unparse(x.func)=='bpy.ops.mesh.beautify_fill']
        self.assertEqual(len(calls),1)
if __name__=='__main__':unittest.main()

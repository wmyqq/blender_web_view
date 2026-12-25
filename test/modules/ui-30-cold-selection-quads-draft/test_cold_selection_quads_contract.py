"""Pure guard/protocol tests, NOT actual stock operation or product acceptance."""
import ast,copy,hashlib,json,os,sys,tempfile,unittest
from pathlib import Path
MODULE=Path(__file__).resolve().parents[3]/'server/modules/ui-30-cold-selection-quads-draft'
sys.path.insert(0,str(MODULE))
from cold_selection_quads_contract import *

def req():
    return {'protocol':PROTOCOL,'role':'ACT','requestId':'a'*32,'operationId':'b'*32,'sourceSha256':'c'*64,
            'seed':{'selectedIds':['B'],'activeId':'A'},'action':'INVERT'}

def native(selected,active):
    a=['A','B','C']
    return {'all':a,'selected':selected,'active':active,'workspace':'Layout','screen':'Layout','scene':'Scene','layer':'ViewLayer',
            'nativeArea':'VIEW_3D','nativeRegion':'WINDOW','owners':{k:True for k in OWNER_KEYS},'masks':{'MESH':{'visible':True,'select':True}},
            'types':{x:'MESH'for x in a},**{k:list(a)for k in ('V','S','visible','selectable')}}

def record(selected,active):
    from test_cold_selection_quads_geometry import fixture_rows
    m=fixture_rows([(0,0,0),(2,0,0),(0,2,0)],[(0,1,2)],[(0,1,2,0)])
    names=('A','B','C','S')
    counts={'vertexCount':3,'edgeCount':3,'faceCount':1,'loops':3,'triangleCount':1}
    return {'native':native(selected,active),'legacy':{'rows':[]},'images':expected_images(),
            'raw':{'scene':'Scene','layer':'ViewLayer','mode':'OBJECT','runtime':[5,3,1],'build':BUILD,
                   'objects':{x:{'type':'MESH','data':x+'Mesh','worldVerts':copy.deepcopy(m['verts'])}for x in names},
                   'meshes':{x+'Mesh':copy.deepcopy(m)for x in names},
                   'scenes':{'Scene':{'sceneMembers':['A','B','C'],'layers':{'ViewLayer':{'active':active,'members':[[x,False,x in selected]for x in ('A','B','C')]}}},
                             'Other':{'layers':{'OtherLayer':{'active':'S','members':[['S',False,True]]}}}},
                   'resource':{'view':{'projection':'PERSP'},'objects':{x:{'mesh':x+'Mesh'}for x in names},
                               'meshes':{x+'Mesh':copy.deepcopy(counts)for x in names}}}}

class Pure(unittest.TestCase):
    def test_exact_request_frame(self):
        r=req();self.assertEqual(parse_request(json.dumps(r).encode()+b'\n'),r)
        for data in [b'{}\n',b'[]\n',b'{"a":1,"a":2}\n',b'{}\n{}\n',b'{}',b'x'*(MAX_REQUEST+1),b'{"a":NaN}\n']:
            with self.subTest(data=data[:20]),self.assertRaises(Refused):parse_request(data)
    def test_invalid_shape_action_nonce_and_seed(self):
        for changed in [dict(action='TOGGLE'),dict(role='WARM'),dict(extra='path'),dict(requestId='B'*32),
                        dict(operationId='a'*32),dict(sourceSha256='BAD'),dict(seed={'selectedIds':['A','A'],'activeId':None}),
                        dict(seed={'selectedIds':[1],'activeId':None}),dict(seed={'selectedIds':['bad\nname'],'activeId':None}),
                        dict(seed={'selectedIds':[],'activeId':True}),dict(seed={'selectedIds':['A'*256],'activeId':None})]:
            with self.subTest(changed=changed),self.assertRaises(Refused):request({**req(),**changed})
    def test_valid_null_or_unselected_active(self):
        for seed in [{'selectedIds':['B'],'activeId':'A'},{'selectedIds':[],'activeId':None}]:
            validate_domain(native(['A'],'A'),seed)
    def test_native_domain_fail_closed(self):
        n=native(['A'],'A')
        for key,v in [('visible',['A']),('selectable',['A','B']),('S',['A','B']),('V',['B','C']),('V',['B','A','C']),
                      ('masks',{'MESH':{'visible':True,'select':False}}),('owners',{'window':1}),('owners',{}),('owners',{'window':True}),
                      ('types',{'A':'MESH','B':'CURVE','C':'MESH'}),('active','S'),('workspace','Other')]:
            with self.subTest(key=key),self.assertRaises(Refused):validate_domain({**n,key:v},req()['seed'])
        for seed in [{'selectedIds':['foreign'],'activeId':'A'},{'selectedIds':['A'],'activeId':'S'}]:
            with self.assertRaises(Refused):validate_domain(n,seed)
    def test_exact_image_rows(self):
        a=expected_images();self.assertTrue(stock_images(a))
        for x in [a[:1],a[::-1],a+a,[]]:
            self.assertFalse(stock_images(x))
        for field,value in [('users',True),('users',2),('source','FILE'),('type','IMAGE'),('library',['x','y']),
                            ('filepath','//tex.png'),('filepathRaw','//tex.png'),('customKeys',['x']),('fakeUser',True),
                            ('weakReference',['x','y']),('packedFiles',[{}]),('renderSlots',[]),('userMap',[['X']])]:
            bad=copy.deepcopy(a);bad[0][field]=value
            with self.subTest(field=field):self.assertFalse(stock_images(bad))
    def test_stock_noop_and_active_unselected(self):
        r=req();a=record(['B'],'A');b=record(['A','C'],'A')
        self.assertEqual(verify_stock(r,a,b,{'FINISHED'}),'FINISHED')
        r.update(action='DESELECT',seed={'selectedIds':[],'activeId':None})
        a=record([],None)
        self.assertEqual(verify_stock(r,a,copy.deepcopy(a),{'CANCELLED'}),'CANCELLED')
        with self.assertRaises(Refused):verify_stock(r,a,a,{'FINISHED'})
    def test_protected_other_scene_geometry_image_and_active(self):
        r=req();a=record(['B'],'A');base=record(['A','C'],'A')
        for patch in [lambda b:b['raw']['scenes']['Other']['layers']['OtherLayer']['members'][0].__setitem__(2,False),
                      lambda b:b['raw']['meshes']['AMesh']['verts'][0][0].__setitem__(1,'00000040'),
                      lambda b:b['raw']['resource']['view'].update(projection='ORTHO'),
                      lambda b:b['images'][0].update(users=True),
                      lambda b:b['native'].update(active=None),
                      lambda b:b['raw']['scenes']['Scene']['layers']['ViewLayer'].update(active=None),
                      lambda b:b['native'].update(selected=['A'])]:
            b=copy.deepcopy(base);patch(b)
            with self.assertRaises(Refused):verify_stock(r,a,b,{'FINISHED'})
        self.assertEqual(protect(record(['A'],'A'),True),protect(record(['B'],None),True))
        self.assertNotEqual(protect(record(['A'],'A')),protect(record(['B'],None)))
    def test_actual_raw_consistency_rejects_correlated_false_native_success(self):
        r=req();r.update(action='SELECT',seed={'selectedIds':['A'],'activeId':'A'})
        a=record(['A'],'A');good=record(['A','B','C'],'A')
        self.assertEqual(verify_stock(r,a,good,{'FINISHED'}),'FINISHED')
        for change in [
          lambda m:[x.__setitem__(2,False)for x in m],
          lambda m:m[0].__setitem__(2,1),
          lambda m:m[0].__setitem__(0,'S'),
          lambda m:m[0].__setitem__(0,'B'),
          lambda m:m.reverse(),
          lambda m:m[0].__setitem__(1,True),
        ]:
            b=copy.deepcopy(good);change(b['raw']['scenes']['Scene']['layers']['ViewLayer']['members'])
            with self.assertRaises(Refused):raw_correlates(b)
            with self.assertRaises(Refused):verify_stock(r,a,b,{'FINISHED'})
        for key,value in [('scene','Other'),('layer','OtherLayer'),('mode','EDIT_MESH')]:
            b=copy.deepcopy(good);b['raw'][key]=value
            with self.assertRaises(Refused):raw_correlates(b)
        b=copy.deepcopy(good);b['raw']['scenes']['Scene']['layers']['ViewLayer']['active']=None
        with self.assertRaises(Refused):verify_stock(r,a,b,{'FINISHED'})
        b=copy.deepcopy(a);b['raw']['scenes']['Scene']['layers']['ViewLayer']['members'][0][2]=False
        with self.assertRaises(Refused):verify_stock(r,b,good,{'FINISHED'})
    def test_actual_file_pin_no_symlink_or_hardlink_or_writeable(self):
        with tempfile.TemporaryDirectory()as tmp:
            p=Path(tmp)/'immutable.blend';p.write_bytes(b'test-only not Blender');p.chmod(0o400);sha=hashlib.sha256(p.read_bytes()).hexdigest()
            self.assertTrue(archive_pin(str(p),sha))
            with self.assertRaises(Refused):archive_pin(str(p),'a'*64)
            link=Path(tmp)/'link.blend';link.symlink_to(p)
            with self.assertRaises(Refused):archive_pin(str(link),sha)
            link.unlink();os.link(p,link)
            with self.assertRaises(Refused):archive_pin(str(p),sha)
            link.unlink();p.chmod(0o600)
            with self.assertRaises(Refused):archive_pin(str(p),sha)
    def test_exact_one_stock_and_no_other_native_mutation_source(self):
        src=(MODULE/'cold_selection_quads_native.py').read_text();t=ast.parse(src)
        attr=[ast.unparse(n)for n in ast.walk(t)if isinstance(n,ast.Attribute)and n.attr in ('ops','select_all')]
        self.assertEqual(sorted(attr),['bpy.ops','bpy.ops.object.select_all'])
        calls=[ast.unparse(n.func)for n in ast.walk(t)if isinstance(n,ast.Call)]
        self.assertEqual(calls.count('stock'),1)
        self.assertEqual(calls.count('o.select_set'),1)
        self.assertNotIn('runpy',src);self.assertNotIn('recovery/',src)
        bad={'save_as_mainfile','save_mainfile','open_mainfile','read_factory_settings','mode_set','frame_set','reload',
             'pixels','has_data','file_format','filepath_from_user','pack','unpack'}
        self.assertFalse(any(n.attr in bad and ast.unparse(n) not in ('struct.pack','struct.unpack') for n in ast.walk(t)if isinstance(n,ast.Attribute)))
        self.assertEqual([ast.unparse(n)for n in ast.walk(t)if isinstance(n,ast.Attribute)and isinstance(n.ctx,ast.Store)],
                         ['layer.objects.active'])
        self.assertTrue(all({x.arg:ast.unparse(x.value)for x in n.keywords}=={'window':'win','area':'area','region':'region'}
                           for n in ast.walk(t)if isinstance(n,ast.Call)and ast.unparse(n.func)=='ctx.temp_override'))
if __name__=='__main__':unittest.main()

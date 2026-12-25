"""Public-safe pure source tests. No actual native fixture, Blender or raw data."""
import ast,copy,hashlib,os,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[3]
LEAF=ROOT/'server/modules/mesh-beautify-faces'
sys.path.insert(0,str(LEAF))
import beautify_archive_adapter as adapter
import beautify_archive_child as child
import beautify_archive_capture as capture
from beautify_native_contract import Refused,bits
Q={'mode':'f','ids':[0,1],'activeFace':1,'angle':'DEFAULT_180'}
class Never:
    def __getattribute__(self,k):raise AssertionError('closed source touched Blender')
def no_access(*args,**kwargs):raise AssertionError('closed source touched filesystem')
class ArchiveSourceOnlyTest(unittest.TestCase):
    def make(self,root):
        root.mkdir(mode=0o700)
        p=root/'source.blend';p.write_bytes(b'public synthetic test bytes, not a Blender archive');p.chmod(0o400)
        lease={'schema':'BEAUTIFY_ARCHIVE_LEASE_V1','jobDir':str(root.resolve()),'sourceSha256':hashlib.sha256(p.read_bytes()).hexdigest(),
               'entry':'synthetic-entry','revision':2,'jobNonce':'a'*64}
        return lease,p
    def test_synthetic_lease_and_readonly_bytes_no_native(self):
        with tempfile.TemporaryDirectory() as t:
            lease,p=self.make(Path(t)/'beautify-job-synthetic')
            a,out=adapter.check_lease(lease);self.assertEqual(a,p);self.assertFalse(out.exists())
            out.write_bytes(b'synthetic candidate');out.chmod(0o400)
            self.assertEqual(adapter.check_lease(lease,candidate=True),(p,out))
            with self.assertRaises(Refused):adapter.check_lease(lease)
            self.assertEqual(hashlib.sha256(p.read_bytes()).hexdigest(),lease['sourceSha256'])
    def test_synthetic_lease_wrong_sha_permissions_links(self):
        for variant in range(6):
            with self.subTest(variant=variant),tempfile.TemporaryDirectory() as t:
                root=Path(t)/'beautify-job-synthetic';lease,p=self.make(root)
                if variant==0:lease['sourceSha256']='0'*64
                if variant==1:p.chmod(0o600)
                if variant==2:os.link(p,root/'hardlink.blend')
                if variant==3:
                    p.rename(root/'original.blend');p.symlink_to(root/'original.blend')
                if variant==4:root.chmod(0o755)
                if variant==5:(root/'candidate.blend').symlink_to(root/'missing')
                with self.assertRaises(Refused):adapter.check_lease(lease)
    def test_missing_private_assets_closed_even_certified_and_enabled_before_blender_or_file(self):
        obj=Never()
        with patch.object(adapter,'CERTIFIED_SCOPES',frozenset({((5,3,1),'mock',1)})),patch.object(child,'CERTIFIED_SCOPES',frozenset({((5,3,1),'mock',1)})),             patch('pathlib.Path.lstat',no_access),patch('pathlib.Path.read_bytes',no_access),patch('os.open',no_access),patch('builtins.open',no_access):
            for enabled in (False,True):
                with self.assertRaises(Refused):adapter.inspect_source(obj,None,None,None,None,None,enabled=enabled)
                with self.assertRaises(Refused):adapter.stage_candidate(obj,obj,None,None,None,None,None,None,enabled=enabled)
                with self.assertRaises(Refused):adapter.verify_candidate_reopen(obj,None,None,None,None,None,None,enabled=enabled)
            with self.assertRaises(Refused):child.run('stage','/nonexistent','b'*64)
            with self.assertRaises(Refused):capture.owner_scope(obj)
            with self.assertRaises(Refused):capture.read_summary(obj,None,'Synthetic')
            with self.assertRaises(Refused):capture.protected(obj,None)
            with self.assertRaises(Refused):capture.read_edit(obj)
            with self.assertRaises(Refused):capture.edit_context(obj,None,None)
            with self.assertRaises(Refused):adapter._run_edit(obj,obj,None,None,None,None,None,None)
            with self.assertRaises(Refused):adapter._save_candidate(obj,None)
    def test_synthetic_request_history_and_process_binding(self):
        adapter._request('SyntheticPanel',Q,[['f',1]])
        for q,h in [({**Q,'ids':[0,1,2,3],'activeFace':3},[['f',3]]),({**Q,'angle':'ZERO'},[['f',1]]),
                    ({**Q,'ids':[1,1]},[['f',1]]),(Q,[['f',0],['f',1]]),(Q,[]),(Q,[['e',1]])]:
            with self.assertRaises(Refused):adapter._request('SyntheticPanel',q,h)
        a={'pid':123,'nonce':'a'*64};adapter._different(a,{'pid':124,'nonce':'b'*64})
        for b in (a,{'pid':123,'nonce':'b'*64},{'pid':124,'nonce':'a'*64},{'pid':True,'nonce':'b'*64}):
            with self.assertRaises(Refused):adapter._different(a,b)
    def test_synthetic_indexed_selection_mapping_and_peer_protection(self):
        # Explicit authored test rows, not observed native geometry.
        faces=[[3,0,1],[1,2,3]];edges=[[0,1],[1,2],[2,3],[3,0],[1,3]]
        mesh={'vertices':[{'co':[bits(float(i)),bits(4.),bits(7.)],'select':True}for i in range(4)],
              'edges':[{'v':v,'select':True}for v in edges],'faces':[{'v':f,'select':True}for f in faces],
              'loops':[[3,3],[0,0],[1,4],[1,1],[2,2],[3,4]],'triangles':[[*f,i]for i,f in enumerate(faces)]}
        dom={'v':[0,1,2,3],'e':[0,1,2,3,4],'f':[0,1]}
        live={'faces':[{'v':faces[1]},{'v':faces[0]}],'activeFace':0,'selectHistory':[['f',0],['f',1]]}
        source={'owner':{'pure':'synthetic'},'materialsAndOwners':[],'ids':[],
                'storedSelection':{'Peer':{'activeFace':0,'history':[]},'SyntheticMesh':{'activeFace':0,'history':[['f',0]],'domains':dom}}}
        after=copy.deepcopy(source);after['storedSelection']['SyntheticMesh']={'activeFace':1,'history':[['f',1],['f',0]],'domains':copy.deepcopy(dom)}
        adapter.verify_protected_change(source,after,'SyntheticMesh',live,mesh)
        for variant in range(4):
            bad=copy.deepcopy(after)
            if variant==0:bad['owner']['pure']='changed'
            if variant==1:bad['storedSelection']['Peer']['activeFace']=1
            if variant==2:bad['storedSelection']['SyntheticMesh']['history']=[]
            if variant==3:bad['storedSelection']['SyntheticMesh']['domains']['e'].pop()
            with self.assertRaises(Refused):adapter.verify_protected_change(source,bad,'SyntheticMesh',live,mesh)
        cert={'mesh':'SyntheticMesh','pairs':[{'sourceFaces':[0,1],'oldDiagonal':[0,2],'actualDiagonal':[1,3],'newFaceKeys':[[0,1,3],[1,2,3]]}]}
        witness=adapter.indexed_private_witness(cert,{'meshes':{'SyntheticMesh':mesh},'targetOwnership':{'synthetic':True}},after)
        self.assertEqual(witness['faces'],faces);self.assertNotEqual(witness['faces'],cert['pairs'][0]['newFaceKeys'])
        self.assertEqual(witness['pairs'][0]['afterFaces'],[0,1])
    def test_synthetic_child_receipt_unique_keys_sha_and_fixed_names(self):
        for data in (b'{"a":1,"a":2}',b'{"a":NaN}'):
            with self.assertRaises(Refused):child._parse(data)
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'beautify-job-child';lease,_=self.make(root)
            h={'phase':'inspect','lease':lease,'object':'SyntheticPanel','request':Q,'history':[['f',1]],'processNonce':'b'*64,'previousReceiptSha256':None}
            digest=child._write(root/'inspect-request.json',h)
            self.assertEqual(child._read(root/'inspect-request.json',digest),h)
            a,b,out=child._request(root,'inspect','b'*64);self.assertEqual(a,h);self.assertIsNone(b);self.assertEqual(out.name,'prepared.json')
            with self.assertRaises(Refused):child._request(root,'inspect','c'*64)
            with self.assertRaises(Refused):child._read(root/'inspect-request.json','d'*64)
            with self.assertRaises(FileExistsError):child._write(root/'inspect-request.json',h)
            ps=child._write(root/'prepared.json',{'pure':'example'})
            h.update(phase='stage',processNonce='e'*64,previousReceiptSha256=ps)
            child._write(root/'stage-request.json',h)
            a,b,out=child._request(root,'stage','e'*64);self.assertEqual(b,{'pure':'example'});self.assertEqual(out.name,'staged.json')
    def test_source_only_no_alternative_stock_or_main_route(self):
        names=[]
        for f in ('beautify_archive_adapter.py','beautify_archive_capture.py','beautify_stock_wrapper.py'):
            tree=ast.parse((LEAF/f).read_text())
            names.extend((f,ast.unparse(n.func))for n in ast.walk(tree)if isinstance(n,ast.Call))
        self.assertEqual([x for x in names if x[1]=='bpy.ops.mesh.beautify_fill'],[('beautify_stock_wrapper.py','bpy.ops.mesh.beautify_fill')])
        self.assertEqual([x for x in names if x[1]=='bpy.ops.wm.save_as_mainfile'],[('beautify_archive_adapter.py','bpy.ops.wm.save_as_mainfile')])
        self.assertFalse(any('bmesh.ops.'in x[1]or x[1].endswith('.open_mainfile') for x in names))
        self.assertNotIn('beautify_archive_adapter',(ROOT/'server/worker.py').read_text())
        self.assertNotIn('beautify-private-workflow',(ROOT/'server/index.mjs').read_text())
if __name__=='__main__':unittest.main()

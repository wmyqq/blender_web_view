"""Pure source relocation proof and historical receipt replay; no bpy import."""
import ast,copy,hashlib,importlib,json,re,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
QUADS=ROOT/'server/modules/ui-30-cold-selection-quads-draft'
TETRA=ROOT/'server/modules/ui-30-cold-selection'
sys.path[:0]=[str(QUADS),str(TETRA)]
quad=importlib.import_module('cold_selection_quads_contract')
tetra=importlib.import_module('cold_selection_contract')
geom=importlib.import_module('cold_selection_quads_geometry')
def sha(b):return hashlib.sha256(b).hexdigest()
def pattern(s):return r'(?<![A-Za-z0-9_])'+re.escape(s)+r'(?![A-Za-z0-9_])'
class RelocationPure(unittest.TestCase):
    def test_source_original_hash_reverse_exact_import_relocation(self):
        proof=json.loads((QUADS/'relocation-provenance.json').read_text())
        self.assertEqual(proof['sourceNativeV3Tree'],'6ad4c109604d0c2015722999c5123726c1049229')
        self.assertEqual(proof['sourceNativeV3Count'],1360)
        self.assertEqual(proof['baseDisabledUnionTree'],'18131c74bfd9ffa27d45dcd8ed8c752919f40778')
        self.assertEqual(proof['baseDisabledUnionCount'],1384)
        self.assertTrue(proof['sourceNativeActuallyQualifiedOriginalPathsOnly'])
        self.assertFalse(proof['renamedNativeActuallyRun'])
        self.assertEqual(len(proof['files']),9)
        self.assertEqual(sha((ROOT/'server/worker.py').read_bytes()),proof['workerSha256'])
        for row in proof['files']:
            with self.subTest(path=row['relocatedPath']):
                data=(ROOT/row['relocatedPath']).read_bytes()
                self.assertEqual(sha(data),row['relocatedSha256'])
                restored=data.decode()
                for rule in reversed(row['replacementOnly']):
                    self.assertTrue(rule['wholeIdentifierBoundary'])
                    restored,n=re.subn(pattern(rule['new']),lambda m:rule['old'],restored)
                    self.assertEqual(n,rule['count'])
                self.assertEqual(sha(restored.encode()),row['originalSha256'])
        native=next(x for x in proof['files']if x['originalPath'].endswith('/cold_selection_native.py'))
        contract=next(x for x in proof['files']if x['originalPath'].endswith('/cold_selection_contract.py'))
        self.assertEqual(native['originalSha256'],'24f8fc421172182e72a23f59f44842d661d7272cf1d4c83bfc71578bf9e363cb')
        self.assertEqual(contract['originalSha256'],'3f078ad5e93bb57c23e44db7f6d60317a9864b395c23e7194e83d9604ec475d8')
    def test_unique_pure_imports_and_native_source_only_dependencies(self):
        self.assertEqual(Path(quad.__file__).resolve(),QUADS/'cold_selection_quads_contract.py')
        self.assertEqual(Path(tetra.__file__).resolve(),TETRA/'cold_selection_contract.py')
        self.assertEqual(Path(geom.__file__).resolve(),QUADS/'cold_selection_quads_geometry.py')
        self.assertEqual(quad.PROTOCOL,'UI30_COLD_SELECTION_V2_QUADS')
        self.assertEqual(tetra.PROTOCOL,'UI30_COLD_SELECTION_V1')
        self.assertIsNot(quad.Refused,tetra.Refused)
        self.assertNotIn('bpy',sys.modules,'pure test must not load native Blender')
        native=ast.parse((QUADS/'cold_selection_quads_native.py').read_text())
        names=[n.module for n in ast.walk(native)if isinstance(n,ast.ImportFrom)]
        self.assertEqual(names.count('cold_selection_quads_contract'),2)
        self.assertEqual(names.count('cold_selection_quads_geometry'),1)
        self.assertNotIn('cold_selection_contract',names)
        self.assertNotIn('quad_triangle_contract',names)
        self.assertEqual(sorted({ast.unparse(x)for x in ast.walk(native)if isinstance(x,ast.Attribute)and ast.unparse(x).startswith('bpy.ops')}),['bpy.ops','bpy.ops.object','bpy.ops.object.select_all'])
        active=['server/index.mjs','server/worker.py','server/modules/ui-30-broker/linux-broker-launcher.mjs',
                'server/modules/ui-30-broker/linux_bwrap_broker.py','src/App.vue','src/viewport.js']
        for f in active:
            s=(ROOT/f).read_text()
            self.assertNotIn('cold_selection_quads_',s)
            self.assertNotIn('ui-30-cold-selection-quads-draft',s)
        self.assertIn('broker:null',(ROOT/'server/index.mjs').read_text())
    def test_genuine_original_path_cube_native_receipt_pure_replay_only(self):
        p=ROOT/'test/modules/ui-30-object-select-quad-draft/actual-cube-stock-receipts.json';b=p.read_bytes()
        self.assertEqual(sha(b),'822a08fa677eb065d4f81cc269a484cb8ff649bf3d61411e1a9bca1a6b1d5f3b')
        f=json.loads(b)
        self.assertEqual(f['observeFileSha256'],'91d0edd3026d3872995e9fcfa475305fadae63e61ab9f9ba63abf6080b6d3da4')
        self.assertEqual(f['actFileSha256'],'715bb0b0ac4ec0cabb94fe2d51a0fde623171236c8fae0965b9cd8c3d9fe4e56')
        o,a=f['observe'],f['act'];self.assertEqual(f['archiveSha256'],'bb5765ecd1904433cc191cb318e225c3483ebd5132e37c00fe5d4272c5b4da6c')
        self.assertEqual(o['protocol'],quad.PROTOCOL);self.assertEqual(a['protocol'],quad.PROTOCOL)
        self.assertEqual(o['sourceSha256'],a['sourceSha256']);self.assertEqual(a['sourceSha256'],f['archiveSha256'])
        self.assertEqual(o['operationId'],a['operationId']);self.assertNotEqual(o['requestId'],a['requestId'])
        self.assertEqual([o['nativeDispatch'],o['seedWrites'],a['nativeDispatch'],a['seedWrites']],[0,0,1,4])
        self.assertIs(o['archiveWritten'],False);self.assertIs(a['archiveWritten'],False)
        self.assertTrue(quad.typed_same(o['before'],o['after']))
        self.assertTrue(quad.typed_same(o['before'],a['before']))
        self.assertTrue(quad.typed_same(a['before'],a['seeded']))
        for row in (o['before'],o['after'],a['before'],a['seeded'],a['after']):
            self.assertIs(quad.raw_correlates(row),row)
            self.assertTrue(quad.stock_images(row['images']))
        req={k:a[k]for k in quad.KEYS}
        self.assertEqual(quad.parse_request((json.dumps(req)+'\n').encode()),req)
        self.assertEqual(quad.verify_stock(req,a['seeded'],a['after'],{'FINISHED'}),'FINISHED')
        self.assertEqual(a['after']['native']['selected'],['A','B','C']);self.assertEqual(a['after']['native']['active'],'A')
        with self.assertRaises(tetra.Refused):tetra.parse_request((json.dumps(req)+'\n').encode())
        with self.assertRaises(quad.Refused):quad.parse_request((json.dumps({**req,'protocol':tetra.PROTOCOL})+'\n').encode())
        bad=copy.deepcopy(a['after']);bad['raw']['meshes']['AMesh']['triangles'][0]['loops'][0]=4
        with self.assertRaises(quad.Refused):quad.verify_stock(req,a['seeded'],bad,{'FINISHED'})
        self.assertNotIn('bpy',sys.modules)
if __name__=='__main__':unittest.main()

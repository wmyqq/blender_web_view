"""Pure/mock stock adapter tests. No bpy process, native operator or actual ID proof."""
import copy
import hashlib
import struct
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules/core-21-auto-smooth'),str(ROOT/'server/modules/geometry-origin'),str(ROOT/'server/modules/snap-keep-offset')]
import auto_smooth_worker_adapter as a

class ID:
    def __init__(self,name,kind,users=0):
        self.name_full=self.name=name;self.bl_rna=types.SimpleNamespace(identifier=kind)
        self.library=self.override_library=self.asset_data=self.animation_data=None
        self.is_editable=True;self.use_fake_user=False;self.use_extra_user=False;self.users=users
        self.refs={};self.node_tree=None;self.is_embedded_data=False
    def keys(self):return ()
    def as_pointer(self):return id(self)
    def user_of_id(self,x):return self.refs.get(x,0)

def project():
    m=ID('Owned Mesh','Mesh',1);m.shape_keys=None;m.has_custom_normals=False
    mat=ID('Owned Mat','Material',1);m.materials=[mat];m.refs={mat:1}
    o=ID('Owner','Object',1);o.type='MESH';o.data=m;o.material_slots=[types.SimpleNamespace(link='DATA',material=mat)];o.refs={m:1}
    data=types.SimpleNamespace(meshes=[m],materials=[mat],objects=[o],node_groups=[],libraries=[],user_map=lambda:{m:{o},mat:{m},o:set()})
    return types.SimpleNamespace(data=data),o,m,mat

class AdapterTests(unittest.TestCase):
    def test_gate_and_native_command(self):
        self.assertFalse(a.enabled({}));self.assertTrue(a.enabled({'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1'}))
        self.assertFalse(a.enabled({'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1','MODELER_DISABLE_OBJECT_AUTO_SMOOTH':'1'}))
        d={'mode':'OBJECT','selected':['A'],'angleDegrees':30}
        self.assertEqual(a.command('A',d)[0],d);self.assertEqual(a.leaf.angle_bits(a.command('A',d)[1]),'920a063f')
        for bad in ({**d,'selected':['A','B']},{**d,'angleDegrees':-0.},{**d,'assetPath':'fake.blend'},{**d,'ignoreSharpness':True}):
            with self.assertRaises(ValueError):a.command('A',bad)
        with self.assertRaises(ValueError):a.preflight(None,None,'A',d,{},editable=None,selectable=True,limit=30000)
    def test_typed_source_projection_only_permitted_flag_delta(self):
        mesh=ID('Mesh','Mesh');mat=ID('Mat','Material')
        old=(mesh,((1.,0.,0.,0.),),(),(),(((0.,-0.,1.),True,False,()),),((('DATA',mat)),),0,
             ('position',),{'sharp_face':('FACE','BOOLEAN',(True,False)),'guard':('POINT','FLOAT',(-0.,.25))})
        after=(*old[:-1],{'guard':old[-1]['guard']})
        self.assertEqual(a.digest(a.expected_source(old,2)),a.digest(a.source_projection(after,(True,True))))
        self.assertNotEqual(a.digest(a.source_projection(old,(False,True))),a.digest(a.expected_source(old,2)))
        self.assertEqual(a.digest(a.invariant_source(old)),a.digest(a.invariant_source(after)))
        changed=(*after[:-1],{'guard':('POINT','FLOAT',(0.,.25))})
        self.assertNotEqual(a.digest(a.invariant_source(changed)),a.digest(a.invariant_source(after)))
        # Stable typed identity vs private live pointer exact_typed distinction.
        rebound=(ID('Mesh','Mesh'),*after[1:])
        self.assertEqual(a.digest(a.invariant_source(after)),a.digest(a.invariant_source(rebound)))
        self.assertFalse(a.leaf.exact_typed(after,rebound))
    def test_mock_stock_known_ownership_and_negative(self):
        bpy,o,m,mat=project();c=types.SimpleNamespace(local_id=lambda x:x.library is None and x.override_library is None)
        mock=types.SimpleNamespace(material_stamp=lambda m:('mock material',m.name),outgoing_guard=lambda m,u:None)
        with patch.dict(sys.modules,{'material_preserve':mock}):
            first=a.ownership(bpy,c,());self.assertTrue(first)
            m.use_fake_user=True
            with self.assertRaisesRegex(ValueError,'orphan'):a.ownership(bpy,c,())
            m.use_fake_user=False
            mat.use_fake_user=True
            with self.assertRaisesRegex(ValueError,'orphan'):a.ownership(bpy,c,())
            mat.use_fake_user=False
            o.material_slots[0].link='OBJECT'
            with self.assertRaisesRegex(ValueError,'override'):a.ownership(bpy,c,())
            o.material_slots[0].link='DATA'
            # Exact new stock identities only after separate actual relation
            # guard. This mock tests inventory logic, not native tree ownership.
            g=ID('Smooth by Angle','GeometryNodeTree',1);p=ID('Parent','Library',1);ch=ID('Child','Library',1)
            bpy.data.node_groups=[g];bpy.data.libraries=[p,ch]
            with self.assertRaisesRegex(ValueError,'Unknown node'):a.ownership(bpy,c,())
            bpy.data.user_map=lambda:{m:{o},mat:{m},o:set(),g:{o},p:set(),ch:set()}
            self.assertEqual(first,a.ownership(bpy,c,(g,p,ch)))
            bpy.data.user_map=lambda:{m:{o},mat:{m,g},o:set(),g:{o},p:set(),ch:set()}
            with self.assertRaises(ValueError):a.ownership(bpy,c,(g,p,ch))
    def test_stock_relation_and_actual_input_types_mock_only(self):
        group=types.SimpleNamespace(name='Smooth by Angle',users=1,is_linked_packed=True,is_missing=False,is_editable=False,
           override_library=None,is_runtime_data=False,is_evaluated=False,is_embedded_data=False,library_weak_reference=None)
        parent=types.SimpleNamespace(users=1,is_archive=False,archive_parent_library=None,archive_libraries=[None],
            parent=None,packed_file=None,is_missing=False,override_library=None)
        child=types.SimpleNamespace(users=1,is_archive=True,archive_parent_library=parent,archive_libraries=[],parent=None,packed_file=None,is_missing=False,override_library=None)
        parent.archive_libraries=[child];group.library=child
        angle=types.SimpleNamespace(value=struct.unpack('<f',bytes.fromhex('920a063f'))[0])
        ignore=types.SimpleNamespace(value=False);mod=types.SimpleNamespace(name='Smooth by Angle',type='NODES',node_group=group,
              properties=types.SimpleNamespace(inputs=types.SimpleNamespace(Input_1=angle,Socket_1=ignore)))
        ob=types.SimpleNamespace(modifiers=[mod]);bpy=types.SimpleNamespace(data=types.SimpleNamespace(node_groups=[group],libraries=[parent,child]))
        path=types.SimpleNamespace(stat=lambda:types.SimpleNamespace(st_size=a.leaf.ASSET_SIZE))
        expected={'modifier':{'name':'Smooth by Angle','kind':'NODES','nodeGroup':'Smooth by Angle','pinLast':True,'showViewport':True,'showRender':True},
                  'angleRadians':angle.value,'angleBits':'920a063f','ignoreSharpness':False}
        with patch.object(a.leaf,'stock_library',return_value={'kind':'NATIVE_ARCHIVE_LINKED_ID','assetSha256':a.leaf.ASSET_SHA,'linkedPacked':True}),             patch.object(a.leaf,'graph_witness',return_value={'structureSha256':a.leaf.STOCK_STRUCTURE_SHA,'graphSha256':a.leaf.STOCK_GRAPH_SHA}),             patch.object(a.leaf,'modifier_witness',return_value=expected),patch.object(a.leaf,'stock_asset',return_value=path):
            meta,ids=a.actual_stock(bpy,ob,path,angle.value)
            self.assertFalse(meta['angleHasUseAttribute']);self.assertEqual(meta['ignoreInputType'],'bool')
            self.assertTrue(meta['stock']['relation']['childArchiveParentIsParent']);self.assertFalse(meta['stock']['relation']['childPackedFile'])
            self.assertEqual(ids,(group,parent,child))
            angle.use_attribute=False
            with self.assertRaisesRegex(ValueError,'typed input'):a.actual_stock(bpy,ob,path)
            del angle.use_attribute;ignore.value=0
            with self.assertRaisesRegex(ValueError,'typed input'):a.actual_stock(bpy,ob,path)
            ignore.value=False
            with self.assertRaisesRegex(ValueError,'typed input'):a.actual_stock(bpy,ob,path,.25)
    def test_actual_raw_normal_digest_mock_not_display(self):
        ns=types.SimpleNamespace
        edge=[ns(index=0,use_edge_sharp=True),ns(index=1,use_edge_sharp=False)]
        m=ns(edges=edge,polygons=[ns(use_smooth=True)],loops=[0,1,2],
             corner_normals=[ns(vector=(0.,0.,1.)),ns(vector=(-0.,0.,1.)),ns(vector=(0.,0.,1.))])
        expected=hashlib.sha256(b''.join(struct.pack('<3f',*x.vector)for x in m.corner_normals)).hexdigest()
        ev=ns(is_evaluated=True,original=object(),data=m);ob=ns(data=ns(edges=edge),evaluated_get=lambda dg:ev,modifiers=[ns(node_warnings=[])])
        bpy=ns(context=ns(evaluated_depsgraph_get=lambda:None))
        with patch.object(a.leaf,'evaluated_witness',return_value={'count':[3,2,1],'sharpEdgeCount':1,'cornerNormalsSha256':expected}),             patch.object(a.leaf,'exact_id',return_value=True),patch.object(a.leaf,'exact_evaluated_geometry'):
            result,actual=a.actual_evaluated(bpy,ob)
            self.assertEqual(result['cornerNormalsSha256'],expected);self.assertEqual(result['sharpEdges'],[0]);self.assertIs(actual,ev)
            m.corner_normals[1].vector=(0.,0.,1.)
            with self.assertRaisesRegex(ValueError,'raw evaluation changed'):a.actual_evaluated(bpy,ob)
    def test_capability_failure_no_native_context_evaluation(self):
        with patch.object(a.leaf,'stock_asset',side_effect=ValueError('requires exact official Blender')):
            cap,ctx,source,stock,ev=a.metadata(None,None,editable=None,selectable=False,limit=30000)
        self.assertIn('requires exact official',cap['block']);self.assertFalse(source['canAdd'])
        self.assertIsNone(stock);self.assertIsNone(ev)
    def test_round7_display_tuple_wire_only(self):
        self.assertEqual(a.wire_display([[(0.,-0.,1.)]]),[[[0.,0.,1.]]])
        self.assertNotEqual(a.digest((0.,0.,1.)),a.digest((-0.,0.,1.)))

if __name__=='__main__':unittest.main()

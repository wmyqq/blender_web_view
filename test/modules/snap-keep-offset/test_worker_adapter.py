"""Pure protocol/rollback-boundary tests, no native Blender claim."""
import importlib.util
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from types import SimpleNamespace as NS

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/'server/modules/snap-keep-offset'))
import worker_adapter as adapter
sys.path.pop(0)
leaf=adapter.leaf
ENV={'MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET':'1'}
VERSION=(5,3,1)
CMD={'target':leaf.TARGET,'objects':['B','A'],'active':'A'}

class Object:
    def __init__(self,name,location):
        self.name=name;self.location=location
        self.data=NS(vertices=[0,1],edges=[0],polygons=[],loops=[],attributes=[])
    @property
    def matrix_world(self):
        x,y,z=self.location
        return ((1.,0.,0.,x),(0.,1.,0.,y),(0.,0.,1.,z),(0.,0.,0.,1.))
    def select_get(self,view_layer=None):return self.name=='B'

class LayerObjects(list):
    active=None

class Protocol(unittest.TestCase):
    def setUp(self):
        self.a=Object('A',(-2.,0.,-0.));self.b=Object('B',(1.,0.,0.));self.obs=[self.b,self.a]
        self.objects=LayerObjects([self.a,self.b]);self.objects.active=None
        self.scene=NS(name='Scene',frame_current=4,frame_subframe=.25,
                      cursor=NS(location=(4.,0.,0.)),
                      tool_settings=NS(transform_pivot_point='MEDIAN_POINT',**dict.fromkeys(leaf.FLAGS,False)))
        self.ctx=NS(scene=self.scene,view_layer=NS(objects=self.objects))
    def witness(self,context,data,obs):
        return {'owners':tuple((o.name,id(o),id(o.data),leaf.matrix(o),tuple(o.location),
                               (0.,0.,0.),(1.,0.,0.,0.),(0.,0.,1.,0.),'XYZ',(1.,1.,1.),(),0)
                               for o in self.objects),
                'meshes':tuple((o.name,adapter.member_counts(o))for o in obs),
                'scene':1,'selected':('B',),'frame':(4,.25)}
    def plan(self,context,data,cmd):
        ordered=[self.a,self.b]
        targets,delta=leaf.native_targets([o.location for o in ordered],self.scene.cursor.location)
        return self.obs,self.witness(context,data,self.obs),dict(zip([o.name for o in ordered],targets)),delta
    def apply(self,context,data,cmd,enabled):
        self.assertIs(enabled,True)
        _,_,targets,delta=self.plan(context,data,cmd)
        for o in self.objects:o.location=targets[o.name]
        return {**cmd,'offset':list(delta)}
    def snapshot(self,name):
        self.assertEqual(name,'A')
        rows=[]
        for o in self.objects:
            origin=list(o.location);matrix=list(leaf.matrix(o))
            rows.append({'name':o.name,'kind':'MESH','count':[2,1,0],
                         'keepOffset':{'block':None,'origin':origin,'originBits':adapter.f32_hex(origin),
                                       'matrix':matrix,'matrixBits':adapter.f32_hex(matrix),'witnessCells':3}})
        return {'scene':'Scene','frame':4,'timeline':{'frame':4,'subframe':.25},
                'objectSelection':{'active':None,'selected':['B']},
                'transformPivot':{'mode':'MEDIAN_POINT','cursorWorld':[4.,0.,0.]},
                'objectKeepOffsetContext':{'block':None,'pivot':'MEDIAN_POINT','flags':dict.fromkeys(leaf.FLAGS,False),
                                           'cursor':[4.,0.,0.],'cursorBits':adapter.f32_hex([4.,0.,0.])},
                'objects':rows,
                'mesh':{'name':'A','matrix':list(leaf.matrix(self.a)),'position':list(self.a.location),'count':[2,1,0]},
                'context':[]} # Other member not necessarily rendered.
    def fake(self):
        return patch.multiple(leaf,strict_context=lambda *a:self.obs,
                              context_witness=self.witness,plan=self.plan,apply=self.apply)
    def test_gate_and_exact_request(self):
        for env in ({},{**ENV,'MODELER_DISABLE_OBJECT_KEEP_OFFSET':'1'}):
            with self.assertRaisesRegex(ValueError,'disabled'):
                adapter.preflight(None,None,'A',CMD,VERSION,env)
        with self.assertRaisesRegex(ValueError,'unsupported'):
            adapter.preflight(None,None,'A',CMD,(4,0,0),ENV)
        for name,cmd in [('B',CMD),('A',{**CMD,'extra':True}),('A',{'target':leaf.TARGET,'objects':['A','B\x01'],'active':'A'})]:
            with self.assertRaises(ValueError):adapter.command(name,cmd)
    def test_exact_preflight_and_commit_no_render_dependency(self):
        with self.fake():
            plan=adapter.preflight(self.ctx,None,'A',CMD,VERSION,ENV)
            self.assertEqual(set(plan),adapter.PLAN_KEYS)
            self.assertEqual(plan['objects'],['B','A']);self.assertEqual(plan['nativeOrder'],['A','B'])
            self.assertEqual(plan['archivedSelection'],{'active':None,'selected':['B']})
            self.assertEqual(plan['subframe'],.25)
            self.assertEqual(plan['members'][0]['beforeBits'][2],'00000080')
            self.assertEqual(self.a.location,(-2.,0.,-0.))
            result=adapter.commit(self.ctx,None,'A',{'command':CMD,'expected':plan},VERSION,ENV,self.snapshot)
            receipt=result['objectKeepOffset']
            self.assertEqual(set(receipt),adapter.PLAN_KEYS|{'archivedSelectionBefore','archivedSelectionAfter'})
            self.assertEqual(receipt['archivedSelectionBefore'],receipt['archivedSelectionAfter'])
            self.assertEqual(self.a.location,tuple(plan['members'][0]['after']))
            self.assertEqual(self.b.location,tuple(plan['members'][1]['after']))
    def test_tamper_stale_or_malformed_before_apply(self):
        with self.fake():
            plan=adapter.preflight(self.ctx,None,'A',CMD,VERSION,ENV)
            for wrapper in (
                CMD,{'command':CMD,'expected':{**plan,'offsetBits':['0'*8]*3}},
                {'command':CMD,'expected':{**plan,'subframe':False}},
                {'command':CMD,'expected':{**plan,'members':[]}},
                {'command':CMD,'expected':{**plan,'nativeOrder':['B','A']}},
                {'command':CMD,'expected':plan,'proof':'x'}):
                with self.subTest(wrapper=wrapper),patch.object(leaf,'apply',side_effect=AssertionError('apply must not run')):
                    with self.assertRaises(ValueError):adapter.commit(self.ctx,None,'A',wrapper,VERSION,ENV,self.snapshot)
            self.a.location=(-1.,0.,0.)
            with patch.object(leaf,'apply',side_effect=AssertionError('apply must not run')),self.assertRaisesRegex(ValueError,'expired'):
                adapter.commit(self.ctx,None,'A',{'command':CMD,'expected':plan},VERSION,ENV,self.snapshot)
    def test_after_snapshot_malformed_and_post_mutation_failure_signal(self):
        with self.fake():
            plan=adapter.preflight(self.ctx,None,'A',CMD,VERSION,ENV)
            def corrupt(name):
                result=self.snapshot(name);result['mesh']['matrix'][3]+=1
                return result
            with self.assertRaisesRegex(ValueError,'snapshot'):
                adapter.commit(self.ctx,None,'A',{'command':CMD,'expected':plan},VERSION,ENV,corrupt)
            # Pure adapter deliberately propagates failure. Owning worker/server
            # restores old .blend; this test is not a proof of native rollback.
            self.assertNotEqual(self.a.location,(-2.,0.,-0.))
    def test_blocked_metadata_never_scans_preview(self):
        self.ctx.mode='OBJECT'
        data=NS(scenes=[],objects=[])
        top,rows=adapter.metadata(self.ctx,data,VERSION,preview=True)
        self.assertIsNotNone(top['block']);self.assertEqual(rows,{})
        self.assertEqual(set(top),{'block','pivot','flags','cursor','cursorBits'})
        self.assertEqual(set(adapter.blocked('blocked')),
                         {'block','origin','originBits','matrix','matrixBits','witnessCells'})
    def test_worker_branch_save_only_after_adapter_and_preflight_no_output(self):
        source=(ROOT/'server/worker.py').read_text()
        self.assertIn("        result=keep_offset_commit(bpy.context,bpy.data,p.get('object'),data,bpy.app.version,os.environ,snapshot)\n        save(p['output'])\n        return result",source)
        self.assertIn('require(\'output\' not in p,"Keep Offset preflight cannot save an archive")',source)

if __name__=='__main__':unittest.main()

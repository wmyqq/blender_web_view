"""Pure adapter order and narrow actual surface arithmetic tests (no bpy)."""
import copy,sys,types,unittest,inspect
from pathlib import Path
from unittest.mock import patch,Mock
ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/x)for x in ('core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_surface_worker_adapter as a
from test_origin_to_surface import witness,object_for,P,L,V,F,D
ENV={'MODELER_ENABLE_DRAFT_ORIGIN_TO_SURFACE':'1'}
class Backend(unittest.TestCase):
    def test_gate_surface_public_and_native_exact_local_plan(self):
        self.assertFalse(a.enabled({}));self.assertTrue(a.enabled(ENV));self.assertFalse(a.enabled({**ENV,'MODELER_DISABLE_ORIGIN_TO_SURFACE':'1'}))
        for mode in ('MEDIAN','BOUNDS'):
            original={'centerMode':mode,'pivot':'MEDIAN_POINT'};self.assertEqual(a.surface_public(original),{'centerSource':'SURFACE_AREA','pivot':'MEDIAN_POINT'});self.assertIn('centerMode',original)
        original=witness();c,expected=a.local_plan(original,V)
        self.assertEqual(c,(4.,2.,0.));self.assertEqual(expected['positions'],tuple(tuple(x-y for x,y in zip(p,c))for p in P));self.assertEqual(expected['world'],original['world'])
        with self.assertRaisesRegex(ValueError,'Geometry already centered'):a.local_plan(expected,V)
    def test_metadata_actual_four_arg_version_and_distinct_center(self):
        self.assertEqual(list(inspect.signature(a.leaf.strict_context).parameters),['context','data_api','data','version'])
        ctx=types.SimpleNamespace(mode='OBJECT',scene=object());api=object();ob=object_for();old=witness();_,new=a.local_plan(old,V)
        for version,build in (((4,3,2),None),((5,3,1),'6dba84d904e6')):
            def strict(c,d,cmd,v):self.assertIs(c,ctx);self.assertIs(d,api);self.assertEqual(cmd,D);self.assertIs(v,version);return ob
            def desc(c,d,o,captured,v):self.assertIs(v,version);return {'native':captured,'mesh':'AMesh','count':[5,1,1],'cells':12,'protectedDigest':'a'*64,'ownershipDigest':'b'*64}
            p={'nativeVersion':list(version),'centerMode':'MEDIAN','pivot':'MEDIAN_POINT','flags':{},'cursor':{}}
            with patch.object(a.identity.cert,'local_id',return_value=True),patch.object(a.identity,'runtime'),patch.object(a.typed,'scene_public',return_value=p),patch.object(a,'public_build',return_value=build),patch.object(a.leaf,'strict_context',side_effect=strict)as call,patch.object(a,'capture',side_effect=[old,new]),patch.object(a,'describe',side_effect=desc):
                t,m=a.metadata(ctx,api,ob,version);self.assertIsNone(t['block']);self.assertEqual(t['centerSource'],'SURFACE_AREA');self.assertIsNone(m['actionBlock']);self.assertIsNone(m['block'])
                t,m=a.metadata(ctx,api,ob,version);self.assertIsNone(m['block']);self.assertIn('Geometry already centered',m['actionBlock']);self.assertEqual(call.call_count,2)
    def test_budget_before_capture_and_private_receipt_order(self):
        with patch.object(a.identity,'capture',side_effect=AssertionError('capture must not run'))as call:
            with self.assertRaises(ValueError):a.capture(None,None,object_for([]),V)
            call.assert_not_called()
        plan={'center':[4.,2.,0.],'centerBits':F((4.,2.,0.))};before=witness();expected={'expected':True};ob=object();receipt={'native':{'center':[4.,2.,0.],'actual':'native'}};state={'read':True};calls=[]
        def cb(name,value):
            def f(*args,**kwargs):calls.append(name);return copy.deepcopy(value)
            return f
        def run(data,pending=True,verify=None,save=None):
            with patch.object(a,'build_plan',side_effect=cb('plan',(plan,ob,before,expected))),patch.object(a.leaf,'apply',side_effect=cb('native',receipt['native'])),patch.object(a,'verify_change',side_effect=verify or cb('verify',(receipt,state))),patch.object(a,'verify_snapshot',side_effect=cb('snapshot-check',None)),patch.object(a,'_pending',(plan,before,expected)if pending is True else pending):
                return a.commit(None,None,'A',data,V,ENV,cb('snapshot',state),save or cb('save',None),'unpublished.blend')
        d={'command':D,'expected':plan};self.assertEqual(run(d),{**state,'objectOriginToSurface':receipt});self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check','save','snapshot','verify','snapshot-check'])
        for pending in (None,(plan,{**before,'catalog':('replaced pointer',)},expected)):
            calls.clear()
            with self.assertRaisesRegex(ValueError,'private preflight identity'):run(d,pending=pending)
            self.assertEqual(calls,['plan'])
        calls.clear()
        with self.assertRaisesRegex(OSError,'save failed'):run(d,save=Mock(side_effect=OSError('save failed')))
        self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check'])
        with self.assertRaisesRegex(ValueError,'save changed'):run(d,verify=Mock(side_effect=[(receipt,state),(receipt,{'drift':True})]))
if __name__=='__main__':unittest.main()

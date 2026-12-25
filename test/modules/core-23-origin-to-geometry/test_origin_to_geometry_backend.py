"""Pure adapter proof/ordering tests, never import bpy or launch native."""
import copy
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch,Mock

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/x)for x in ('core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_geometry_worker_adapter as a
from test_origin_to_geometry import before,pose,P,L
D={'target':'ORIGIN_GEOMETRY','object':'A'}
ENV={'MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY':'1'}
F=a.typed.f32_hex


class ID:
    def __init__(self,kind,name,p):
        self.bl_rna=types.SimpleNamespace(identifier=kind);self.name_full=name;self.p=p;self.library=None
    def as_pointer(self):return self.p


class BackendTests(unittest.TestCase):
    def test_gate_raw_matrix_mask_and_pointer_independent_catalog(self):
        self.assertFalse(a.enabled({}));self.assertTrue(a.enabled(ENV))
        self.assertFalse(a.enabled({**ENV,'MODELER_DISABLE_ORIGIN_TO_GEOMETRY':'1'}))
        old=pose();shifted=pose((13.,-4.,2.5))
        self.assertEqual(a.mask_transform(old),a.mask_transform(shifted))
        shifted['quaternionBits'][1]=F((.5,))[0]
        self.assertNotEqual(a.mask_transform(old),a.mask_transform(shifted))
        def cat(p):return (( (('Mesh','M'),p),1,False,(((('Object','A'),p+1),1),)),)
        self.assertEqual(a.stable_catalog(cat(1)),a.stable_catalog(cat(100)))
        x=cat(100);r=x[0]
        self.assertNotEqual(a.stable_catalog(x),a.stable_catalog(((r[0],2,*r[2:]),)))

    def test_stable_extra_preserves_actual_root_owner_and_fields(self):
        o=ID('Object','A',20);m=ID('Mesh','M',21);root=ID('Collection','Scene Collection',22)
        s=ID('Scene','Scene',23);s.collection=root
        data=types.SimpleNamespace(objects=[o],meshes=[m],collections=[],scenes=[s])
        capture={'objectsExtra':(('A',20,'MESH','OBJECT',(),(('Scene Collection',22),),'weights',-0.),),
                 'meshesExtra':(('M',21,'loopOrder','rawRole'),)}
        x=a.stable_extras(data,capture)
        for obj in (o,m,root,s):obj.p+=100
        fresh={'objectsExtra':(('A',120,'MESH','OBJECT',(),(('Scene Collection',122),),'weights',-0.),),
               'meshesExtra':(('M',121,'loopOrder','rawRole'),)}
        self.assertTrue(a.leaf.raw_equal(x,a.stable_extras(data,fresh)))
        s.name_full='Other Scene';self.assertFalse(a.leaf.raw_equal(x,a.stable_extras(data,fresh)))
        fresh['meshesExtra']=(('M',21,'loopOrder','rawRole'),)
        with self.assertRaisesRegex(ValueError,'Unresolved'):a.stable_extras(data,fresh)

    def test_describe_real_stable_projection_masks_only_target_and_detects_raw_drift(self):
        o=ID('Object','A',3);d=ID('Object','D',4);m=ID('Mesh','AMesh',7);n=ID('Mesh','DMesh',8)
        c=ID('Collection','Collection',9);scene=ID('Scene','Scene',10);layer=ID('ViewLayer','Layer',11)
        scene.collection=c;layer.name='Layer';o.data=m;d.data=n
        for mesh in (m,n):
            mesh.vertices=[None]*4;mesh.edges=[None];mesh.polygons=[None];mesh.loops=[None]*3
            mesh.attributes=[types.SimpleNamespace(data=[None]*4)]*2
        context=types.SimpleNamespace(scene=scene,view_layer=layer)
        data=types.SimpleNamespace(objects=[o,d],meshes=[m,n],collections=[c],scenes=[scene],materials=[])
        old=before();raw,_,_=old['full'];row=raw['meshes'][0];row=(*row[:8],())
        owner,peer=raw['owners'];owner=(*owner[:10],(),owner[11])
        raw={**raw,'owners':(owner,peer),'meshes':(row,),'scene':10,'layer':11,'frame':(1,0.),'mode':'OBJECT',
             'flags':('MEDIAN_POINT',(False,False,False)),'cursors':()}
        old['full']=(raw,(('DMesh',8,*row[2:]),),())
        old['ownership']=((),())
        old['catalog']=(((('Mesh','AMesh'),7),1,False,(((('Object','A'),3),1),)),
                        ((('Mesh','DMesh'),8),1,False,(((('Object','D'),4),1),)))
        old['objectsExtra']=(('A',3,'MESH','OBJECT',(),(('Collection',9),),'groups',-0.),
                             ('D',4,'MESH','OBJECT',(),(('Collection',9),),'groups',0.))
        old['meshesExtra']=(('AMesh',7,('loops',)),('DMesh',8,('loops',)))
        old['public']={'pivot':'MEDIAN_POINT'}
        def describe(x):
            with patch.object(a,'public_build',return_value='6dba84d904e6'):
                return a.describe(context,data,o,x,(5,3,1))
        middle=a.base.center_of(P,'MEDIAN',(5,3,1));q=a.base.targets_of(P,middle)
        loc,world=a.leaf.exact_world_plan(P,L,middle,q);new=a.leaf.expected_after(old,q,loc,world)
        initial=describe(old);after=describe(new)
        self.assertEqual(initial['protectedDigest'],after['protectedDigest'])
        self.assertEqual(initial['ownershipDigest'],after['ownershipDigest'])
        for mutate in (
            lambda x:x['transform']['quaternionBits'].__setitem__(2,F((0.,))[0]),
            lambda x:x.__setitem__('objectsExtra',(('A',3,'MESH','OBJECT',(),(('Collection',9),),'groups',0.),x['objectsExtra'][1])),
            lambda x:x.__setitem__('meshesExtra',(('AMesh',7,('changed loop order',)),x['meshesExtra'][1])),
            lambda x:x.__setitem__('world',tuple((p[0]+1.,*p[1:])for p in x['world'])),
            lambda x:x.__setitem__('catalog',((x['catalog'][0][0],2,*x['catalog'][0][2:]),x['catalog'][1])),
        ):
            changed=copy.deepcopy(new);mutate(changed)
            self.assertNotEqual(describe(changed)['protectedDigest'],initial['protectedDigest'])
        self.assertEqual(old['transform']['origin'],list(L),'No mutation in projection')

    def test_metadata_passes_actual_runtime_version_to_native_strict_context(self):
        # Native strict_context has four required positional args. A generic
        # Mock without a signature would hide a broken Worker call, yielding
        # a permanently blocked native metadata record despite a valid cage.
        import inspect
        self.assertEqual(list(inspect.signature(a.leaf.strict_context).parameters),
                         ['context','data_api','data','version'])
        context=types.SimpleNamespace(mode='OBJECT',scene=object());data_api=object()
        ob=types.SimpleNamespace(name='A')
        old=before();middle=a.base.center_of(P,'MEDIAN',(5,3,1));q=a.base.targets_of(P,middle)
        loc,world=a.leaf.exact_world_plan(P,L,middle,q)
        centered=a.leaf.expected_after(old,q,loc,world)
        for version,build in (((4,3,2),None),((5,3,1),'6dba84d904e6')):
            public={'nativeVersion':list(version),'pivot':'MEDIAN_POINT','flags':{},'centerMode':'MEDIAN','cursor':{}}
            def strict(ctx,api,command,actual_version):
                self.assertIs(ctx,context);self.assertIs(api,data_api)
                self.assertEqual(command,D);self.assertIs(actual_version,version)
                return ob,'MEDIAN'
            def describe(ctx,api,obj,captured,actual_version):
                self.assertIs(actual_version,version)
                return {'native':captured,'mesh':'AMesh','count':[4,1,1],'cells':12,
                        'protectedDigest':'a'*64,'ownershipDigest':'b'*64}
            with patch.object(a.leaf.cert,'local_id',return_value=True), \
                 patch.object(a.leaf,'runtime',return_value=None)as runtime, \
                 patch.object(a.typed,'scene_public',return_value=public), \
                 patch.object(a,'public_build',return_value=build), \
                 patch.object(a.leaf,'strict_context',side_effect=strict)as call, \
                 patch.object(a.leaf,'capture',side_effect=[old,centered]), \
                 patch.object(a,'describe',side_effect=describe):
                top,active=a.metadata(context,data_api,ob,version)
                self.assertIsNone(top['block']);self.assertEqual(top['nativeVersion'],list(version))
                self.assertIsNone(active['block']);self.assertIsNone(active['actionBlock'])
                self.assertEqual(active['positionsBits'],[F(p)for p in P])
                _top,after=a.metadata(context,data_api,ob,version)
                self.assertIsNone(after['block'])
                self.assertIn('Geometry already centered',after['actionBlock'])
                self.assertEqual(after['positionsBits'],[F(p)for p in q])
                self.assertEqual(call.call_count,2)
                self.assertEqual(runtime.call_count,2)
        with patch.object(a.leaf.cert,'local_id',return_value=True), \
             patch.object(a.leaf,'runtime',side_effect=ValueError('Unsupported Blender runtime')), \
             patch.object(a.leaf,'strict_context',side_effect=AssertionError('unsupported must not read target'))as call:
            top,mesh=a.metadata(context,data_api,ob,(9,9,9))
        self.assertIn('Unsupported Blender runtime',top['block']);self.assertIsNotNone(mesh['block'])
        call.assert_not_called()

    def test_actual_plan_stale_native_receipt_save_recheck_sequence(self):
        plan={'center':[3.,1.,.5],'centerBits':F((3.,1.,.5))}
        capture=before();expected={'expected':True};ob=object();receipt={'native':{'center':[3.,1.,.5],'actual':'native'}}
        state={'read':True};calls=[]
        def callback(name,value):
            def f(*args,**kwargs):calls.append(name);return copy.deepcopy(value)
            return f
        def run(data,*,verify=None,save=None,apply=None,pending=True):
            with patch.object(a,'build_plan',side_effect=callback('plan',(plan,ob,capture,expected))), \
                 patch.object(a.leaf,'apply',side_effect=apply or callback('native',receipt['native'])), \
                 patch.object(a,'verify_change',side_effect=verify or callback('verify',(receipt,state))), \
                 patch.object(a,'verify_snapshot',side_effect=callback('snapshot-check',None)), \
                 patch.object(a,'_pending',(plan,capture,expected) if pending is True else pending):
                return a.commit(None,None,'A',data,(5,3,1),ENV,callback('snapshot',state),
                                save or callback('save',None),'unpublished.blend')
        data={'command':D,'expected':plan}
        self.assertEqual(run(data),{**state,'objectOriginToGeometry':receipt})
        self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check','save','snapshot','verify','snapshot-check'])
        calls.clear()
        with self.assertRaisesRegex(ValueError,'expired'):run({**data,'expected':{}})
        self.assertEqual(calls,['plan'])
        for pending in (None,(plan,{**capture,'catalog':('same semantic but replaced native pointer',)},expected)):
            calls.clear()
            with self.assertRaisesRegex(ValueError,'private preflight identity'):run(data,pending=pending)
            self.assertEqual(calls,['plan'])
        calls.clear()
        with self.assertRaisesRegex(ValueError,'center mismatch'):run(data,apply=callback('native',{'center':[4.,1.,.5]}))
        self.assertEqual(calls,['plan','native'])
        calls.clear()
        with self.assertRaisesRegex(OSError,'save failure'):run(data,save=Mock(side_effect=OSError('save failure')))
        self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check'])
        calls.clear();verify=Mock(side_effect=[(receipt,state),(receipt,{'changed':True})])
        with self.assertRaisesRegex(ValueError,'save changed'):run(data,verify=verify)
        self.assertEqual(verify.call_count,2)
        self.assertEqual(calls,['plan','native','snapshot','snapshot-check','save','snapshot'])

if __name__=='__main__':unittest.main()

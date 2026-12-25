"""Pure source/typed mocks only; actual direct and guarded native are separate."""
import copy
import struct
import sys
import types
import unittest
from fractions import Fraction as Q
from pathlib import Path
from unittest.mock import Mock,patch

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/p)for p in (
    'core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_surface as leaf
identity=leaf.identity
F=leaf.typed.f32_hex
V=(5,3,1)
D={'target':leaf.TARGET,'object':'A'}
P=((2.,0.,0.),(8.,0.,0.),(2.,6.,0.),(20.,12.,8.),(23.,15.,10.))
L=(10.,-5.,2.)
TRI=((0,1,2),)


def witness(p=P,faces=TRI):
    t={'matrix':[1.,0.,0.,L[0],0.,1.,0.,L[1],0.,0.,1.,L[2],0.,0.,0.,1.],
       'origin':list(L),'originBits':F(L),'rotationMode':'XYZ','eulerBits':F((0.,0.,0.)),
       'quaternionBits':F((1.,0.,-0.,0.)),'axisAngleBits':F((0.,0.,1.,0.)),'scaleBits':F((1.,1.,1.))}
    t['matrixBits']=F(t['matrix'])
    owner=('A',3,7,tuple(t['matrix']),L,(0.,0.,0.),(1.,0.,-0.,0.),(0.,0.,1.,0.),'XYZ',(1.,1.,1.),(('DATA',9),),0)
    peer=('D',4,8,*owner[3:])
    row=('AMesh',7,tuple((v,True,False)for v in p),(((0,1),True,False,True,False),),
         tuple((f,False,False,True,0)for f in faces),
         (('position','POINT','FLOAT_VECTOR',p),('Mark','POINT','FLOAT',tuple(-0. for _ in p))),
         (0,1,0,0,False),(('UV',True,False,((0.,-0.),(1.,0.),(0.,1.))),),(9,))
    extra=('AMesh',7,tuple((f,i*3,3)for i,f in enumerate(faces)),tuple((v,j)for f in faces for j,v in enumerate(f)),('roles',),tuple(True for _ in faces))
    raw={'owners':(owner,peer),'meshes':(row,), 'selected':(('A',False,False),('D',True,False)), 'active':4,'cursor':(1.,-0.,3.)}
    return {'full':(raw,('other mesh',),('mats',)), 'ownership':('owners',),
            'catalog':(('DATA',2),),'objectsExtra':(('A',('weights',-0.)),),'meshesExtra':(extra,),
            'public':{'pivot':'BOUNDING_BOX_CENTER'},'transform':t,'positions':p,
            'world':tuple(tuple(x+y for x,y in zip(v,L))for v in p)}


def object_for(faces=TRI):
    return types.SimpleNamespace(name='A',data=types.SimpleNamespace(polygons=faces))


def cube_fixture():
    vs=[];fs=[]
    for center,h in [((6,6,6),3),((26,6,6),6)]:
        offset=len(vs)
        vs.extend(tuple(c+j*h for c,j in zip(center,v))for v in
                  [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)])
        for a,b,c,d in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
            fs.extend([(a+offset,b+offset,c+offset),(a+offset,c+offset,d+offset)])
    return vs,fs


class Pure(unittest.TestCase):
    def test_exact_rational_binary32_ties_and_double_round(self):
        r=leaf.round_fraction32
        self.assertEqual(r(1+Q(1,2**24)),Q(1))
        self.assertEqual(r(1+Q(3,2**24)),1+Q(2,2**23))
        self.assertEqual(r(1+Q(1,2**24)+Q(1,2**80)),1+Q(1,2**23))
        self.assertEqual(r(-1-Q(1,2**24)-Q(1,2**80)),-1-Q(1,2**23))
        self.assertEqual(r(2-Q(1,2**24)),Q(2))
        self.assertEqual(r(leaf.MIN_NORMAL),leaf.MIN_NORMAL)
        self.assertEqual(r(leaf.MAX_INTERMEDIATE),leaf.MAX_INTERMEDIATE)
        for x in (leaf.MIN_NORMAL/2,-leaf.MIN_NORMAL/2,leaf.MAX_INTERMEDIATE+1):
            with self.assertRaisesRegex(ValueError,'bounds'):r(x)
        self.assertEqual(r(0),0)

    def test_exact_surface_area_weighting_not_vertex_mean_or_bounds(self):
        unequal=P[:3]+((10.,6.,0.),(28.,6.,0.),(10.,12.,0.))
        cv,cf=cube_fixture()
        for version in leaf.base.VERSIONS:
            for vs,fs,expected in ((P,TRI,(4.,2.,0.)),
                (unequal,((0,1,2),(3,4,5)),(13.,6.5,0.)),
                (unequal,((0,1,2),(3,5,4)),(13.,6.5,0.)),
                (cv,cf,(22.,6.,6.))):
                self.assertEqual(leaf.surface_center(vs,fs,version),expected)

    def test_both_pinned_native_normal_paths_use_direct_component_division(self):
        # Official face_normal_calc in both versions selects math::normal_tri
        # for triangles; normalize_and_get_length uses v/out_length. Legacy
        # reciprocal/multiply would give 0.9999999403953552 on this axis.
        r=leaf.round_fraction32
        self.assertEqual(r(41*r(Q(1,41))),Q(16777215,16777216))
        self.assertEqual(r(Q(41,41)),1)
        a,b,c=tuple(tuple(Q(x)for x in row)for row in ((0,0,0),(41,0,0),(0,1,0)))
        traces=[]
        for version in leaf.base.VERSIONS:
            for vertices in ((a,b,c),(a,c,b)):
                with patch.object(leaf,'round_fraction32',wraps=r)as spy:
                    self.assertEqual(leaf.triangle_area(*vertices,version),Q(41,2))
                calls=tuple(x.args[0]for x in spy.call_args_list)
                self.assertNotIn(Q(1,41),calls)
                traces.append(calls)
        self.assertEqual(traces[:2],traces[2:])

    def test_math_dyadic_center_is_not_enough_source_rounding_counterexample(self):
        vs=((-10,-10,0),(-7,-10,0),(-10,11,0))
        self.assertEqual(tuple(sum(v[i]for v in vs)//3 for i in range(3)),(-9,-3,0))
        for version in leaf.base.VERSIONS:
            with self.assertRaisesRegex(ValueError,'source-order center differs'):
                leaf.surface_center(vs,TRI,version)
        # Fused multiply-add can differ even with all individual f32 inputs.
        with self.assertRaisesRegex(ValueError,'multiply-add rounding disagreement'):
            leaf.madd32(Q(-1),1+Q(1,2**23),1-Q(1,2**23))

    def test_fail_closed_faces_axis_degenerate_nondyadic_bounds(self):
        for vs,fs,message in (
            (P,(),'faces'),(P,((0,1,2,3),),'indices'),(P,((0,1,1),),'indices'),
            (P,((0,1,True),),'indices'),(P,((0,1,8),),'indices'),(P,(TRI[0],)*4097,'faces'),
            (((0,0,0),(1,0,1),(0,1,0)),TRI,'axis-aligned'),
            (((0,0,0),(1,0,0),(2,0,0)),TRI,'Degenerate'),
            (P,((0,1,2),(0,1,1)),'indices'),
            (((0,0,0),(1,0,0),(0,1,0)),TRI,'center is not exact'),
            (((0,0,0),(2.**-30,0,0),(0,2.**-30,0)),TRI,'normal would use native fallback'),
            (((-0.,0.,0.),(6.,0.,0.),(0.,6.,0.)),TRI,'Negative-zero'),
            (((0.,0.,0.),(float('nan'),0.,0.),(0.,6.,0.)),TRI,'out of bounds')):
            with self.subTest(message=message),self.assertRaisesRegex(ValueError,message):
                leaf.surface_center(vs,fs,V)

    def test_budget_before_capture_and_noop(self):
        class Faces:
            def __len__(self):return 4097
            def __iter__(self):raise AssertionError('overbudget face must not be materialized')
        ob=object_for(Faces())
        with patch.object(identity,'strict_context',return_value=(ob,'MEDIAN')),patch.object(identity,'capture',side_effect=AssertionError('late budget')):
            with self.assertRaisesRegex(ValueError,'4096'):leaf.plan(None,None,D,V)
        p=((-2.,-2.,0.),(4.,-2.,0.),(-2.,4.,0.))
        ob=object_for()
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=witness(p)):
            with self.assertRaisesRegex(ValueError,'already centered'):leaf.plan(None,None,D,V)

    def test_request_distinct_and_default_off(self):
        self.assertEqual(leaf.request(D),'A')
        for bad in ({**D,'center':'MEDIAN'},{**D,'object':'A\x00'}, {'target':'ORIGIN_CENTER_OF_MASS_VOLUME','object':'A'},
                    {'target':'ORIGIN_GEOMETRY','object':'A'}, {'target':leaf.TARGET,'object':False}):
            with self.assertRaises(ValueError):leaf.request(bad)
        for f in (False,0,1,None):
            with self.assertRaisesRegex(ValueError,'disabled'):leaf.apply(None,None,D,enabled=f)

    def test_context_reuses_guard_only_no_pivot_override(self):
        ob=object_for()
        with patch.object(identity,'strict_context',return_value=(ob,'BOUNDS'))as strict:
            self.assertIs(leaf.strict_context(None,None,D,V),ob)
            strict.assert_called_once_with(None,None,{'target':'ORIGIN_GEOMETRY','object':'A'},V)
        with patch.object(identity,'strict_context',side_effect=ValueError('locked transform')):
            with self.assertRaisesRegex(ValueError,'locked'):leaf.strict_context(None,None,D,V)

    def test_plan_world_loose_vertex_and_protected_raw_after(self):
        ob=object_for();b=witness()
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',side_effect=[b,copy.deepcopy(b)])as cap:
            found,before,after,source,center=leaf.plan(None,None,D,V)
        self.assertEqual(cap.call_count,2);self.assertIs(found,ob);self.assertIs(before,b)
        self.assertEqual(source,'SURFACE_AREA');self.assertEqual(center,(4.,2.,0.))
        self.assertEqual(after['positions'][-1],(19.,13.,10.))
        self.assertEqual(after['transform']['origin'],[14.,-3.,2.])
        self.assertEqual(b['world'],after['world'])
        self.assertEqual(b['full'][0]['meshes'][0][5][1],after['full'][0]['meshes'][0][5][1])
        for key in ('catalog','ownership','objectsExtra','meshesExtra','public'):
            self.assertTrue(identity.raw_equal(b[key],after[key]))
        leaf.verify_after(after,copy.deepcopy(after))
        wrong=copy.deepcopy(after);wrong['objectsExtra']=(('A',('weights',0.)),)
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.verify_after(after,wrong)
        wrong=copy.deepcopy(after);wrong['transform']['originBits']='tampered'
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.verify_after(after,wrong)

    def test_preflight_detects_correlated_world_face_order_and_capture_change(self):
        ob=object_for();b=witness()
        wrong=copy.deepcopy(b);wrong['world']=tuple((v[0]+1,*v[1:])for v in b['world'])
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=wrong):
            with self.assertRaisesRegex(ValueError,'preflight world bits'):leaf.plan(None,None,D,V)
        wrong=copy.deepcopy(b);x=wrong['meshesExtra'][0]
        wrong['meshesExtra']=((*x[:2],(((0,2,1),0,3),),*x[3:]),)
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=wrong):
            with self.assertRaisesRegex(ValueError,'ordered face/loop'):leaf.plan(None,None,D,V)
        wrong=copy.deepcopy(b);wrong['catalog']=()
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',side_effect=[b,wrong]):
            with self.assertRaisesRegex(ValueError,'preflight changed'):leaf.plan(None,None,D,V)

    def test_exact_center_but_nonexact_world_compensation_refuses(self):
        # Same exact center (4,2,0) but loose vertex offset and source-local
        # precision are not exactly representable after translation.
        p=P[:3]+((2.**-30,0.,0.),)
        b=witness(p);ob=object_for()
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=b):
            with self.assertRaisesRegex(ValueError,'local compensation'):leaf.plan(None,None,D,V)

    def test_only_real_surface_operator_and_restore_on_failure(self):
        class Obj:
            def __init__(self,name,selected):self.name=name;self.selected=selected
            def select_get(self,**kw):return self.selected
            def select_set(self,state,**kw):self.selected=state
        class Objects(list):pass
        a,d=Obj('A',False),Obj('D',True);objects=Objects([a,d]);objects.active=d
        layer=types.SimpleNamespace(objects=objects,update=Mock())
        class Context:
            scene=object();view_layer=layer
            @property
            def selected_editable_objects(self):return [o for o in objects if o.selected]
        ctx=Context();data=object();b=witness()
        c=leaf.surface_center(P,TRI,V);q=leaf.base.targets_of(P,c)
        l,w=identity.exact_world_plan(P,L,c,q);expected=identity.expected_after(b,q,l,w)
        def execute(**kwargs):
            self.assertEqual(kwargs,{'type':'ORIGIN_CENTER_OF_MASS','center':'MEDIAN'})
            self.assertEqual(ctx.selected_editable_objects,[a]);self.assertIs(objects.active,a)
            return {'FINISHED'}
        op=Mock(side_effect=execute);op.poll.return_value=True
        bpy=types.SimpleNamespace(context=ctx,data=data,app=types.SimpleNamespace(version=V,build_hash=b'6dba84d904e6'),
                                  ops=types.SimpleNamespace(object=types.SimpleNamespace(origin_set=op)))
        def call(actual):
            with patch.dict(sys.modules,{'bpy':bpy}),patch.object(leaf,'plan',return_value=(a,b,expected,leaf.CENTER_SOURCE,c)),patch.object(identity,'capture',return_value=actual):
                return leaf.apply(ctx,data,D,enabled=True)
        receipt=call(expected)
        op.assert_called_once_with(type='ORIGIN_CENTER_OF_MASS',center='MEDIAN')
        self.assertEqual(receipt['originAfterBits'],F(l));self.assertEqual(receipt['worldBits'],[F(p)for p in w])
        self.assertEqual(receipt['centerSource'],'SURFACE_AREA');self.assertEqual(len(receipt),9)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        changed=copy.deepcopy(expected);changed['catalog']=()
        with self.assertRaisesRegex(ValueError,'rollback required'):call(changed)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        op.side_effect=RuntimeError('native failure')
        with self.assertRaisesRegex(RuntimeError,'native failure'):call(expected)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)


if __name__=='__main__':unittest.main(verbosity=2)

"""Source-only pure math, typed guard and mocked call ordering tests.

Not Blender/native acceptance. The real independent direct/reopen oracle and
future leaf tests run in separately authorized native validation.
"""
import copy
import struct
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import Mock,patch

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/p)for p in (
    'core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_geometry as leaf

P=((2.,0.,0.),(6.,0.,0.),(2.,4.,0.),(2.,0.,2.))
L=(10.,-5.,2.)
T=leaf.TARGET
D={'target':T,'object':'A'}
F=leaf.typed.f32_hex


def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]


def pose(loc=L):
    m=[1.,0.,0.,loc[0],0.,1.,0.,loc[1],0.,0.,1.,loc[2],0.,0.,0.,1.]
    return {'matrix':m,'matrixBits':F(m),'origin':list(loc),'originBits':F(loc),
            'rotationMode':'XYZ','eulerBits':F((0.,0.,0.)),
            'quaternionBits':F((1.,0.,-0.,0.)), 'axisAngleBits':F((0.,0.,1.,0.)),
            'scaleBits':F((1.,1.,1.))}


def before():
    t=pose()
    owner=('A',3,7,tuple(t['matrix']),tuple(L),(0.,0.,0.),(1.,0.,-0.,0.),
           (0.,0.,1.,0.),'XYZ',(1.,1.,1.),(('DATA',9),),0)
    peer=('D',4,8,tuple(t['matrix']),tuple(L),(0.,0.,0.),(1.,0.,0.,0.),
          (0.,0.,1.,0.),'XYZ',(1.,1.,1.),(),0)
    row=('AMesh',7,tuple((p,True,False)for p in P),(((0,1),False,False,True,False),),
         (((0,1,2),False,False,True,0),),
         (('position','POINT','FLOAT_VECTOR',P),('Mark','POINT','FLOAT',(1.,-0.,.5,2.))),
         (0,1,0,0,False),(('UV',True,False,((0.,-0.),(1.,0.),(0.,1.))),),(9,))
    raw={'owners':(owner,peer),'meshes':(row,), 'selected':(('A',False,False),('D',True,False)),
         'active':4,'cursor':(1.,-0.,3.)}
    return {'full':(raw,('other mesh',),('mats',)), 'ownership':('owners',),
            'catalog':(('DATA',2),),'objectsExtra':(('A',('weights',-0.)),),'meshesExtra':(('loop',0),),
            'public':{'pivot':'MEDIAN_POINT'},'transform':t,'positions':P,
            'world':tuple(tuple(x+y for x,y in zip(p,L))for p in P)}


class GuardTests(unittest.TestCase):
    def test_command_disable(self):
        self.assertEqual(leaf.request(D),'A')
        for bad in ({**D,'target':'GEOMETRY_ORIGIN'},{**D,'object':'A\x00'},{**D,'center':'MEDIAN'},
                    {**D,'object':None},{**D,'objects':['A']},{'object':'A'}):
            with self.subTest(bad=bad),self.assertRaises(ValueError):leaf.request(bad)
        for enabled in (False,1,None):
            with self.assertRaisesRegex(ValueError,'disabled'):leaf.apply(None,None,D,enabled=enabled)

    def test_identity_native_dyadic_med_bounds_and_world(self):
        for version in leaf.VERSIONS:
            for mode,c,l in (('MEDIAN',(3.,1.,.5),(13.,-4.,2.5)),('BOUNDS',(4.,2.,1.),(14.,-3.,3.))):
                with self.subTest(version=version,mode=mode):
                    centre=leaf.base.center_of(P,mode,version)
                    q=leaf.base.targets_of(P,centre)
                    self.assertEqual(centre,c)
                    self.assertEqual(leaf.exact_world_plan(P,L,c,q),(l,before()['world']))
                    self.assertEqual(leaf.exact_world_plan(P,(-10.,5.,-2.),c,q)[0],tuple(x+y for x,y in zip((-10.,5.,-2.),c)))

    def test_exact_only_noop_precision_and_raw_values(self):
        p=((0.,0.,0.),);q=((-1.,0.,0.),)
        for loc,c,targets in (((1000.,0.,0.),(f32(.000001),0.,0.),q),
                              ((-1.,0.,0.),(0.,0.,0.),p),
                              ((-0.,0.,0.),(1.,0.,0.),q),
                              ((2.**-145,0.,0.),(1.,0.,0.),q),
                              ((1.,0.,0.),(1.,0.,0.),((0.,0.,0.),)),
                              ((999.,0.,0.),(2.,0.,0.),((-2.,0.,0.),))):
            with self.subTest(loc=loc,c=c),self.assertRaises(ValueError):leaf.exact_world_plan(p,loc,c,targets)
        with self.assertRaisesRegex(ValueError,'exactly representable'):
            leaf.exact_world_plan(((f32(.1),0.,0.),),(1.,0.,0.),(1.,0.,0.),((f32(f32(.1)-1.),0.,0.),))

    def test_identity_basis_strict_raw_and_inactive_rotation(self):
        self.assertEqual(leaf.identity_transform(pose()),L)
        for change in ({'rotationMode':'QUATERNION'},{'eulerBits':F((0.,0.,-0.))},
                       {'scaleBits':F((1.,2.,1.))},{'originBits':F((11.,0.,0.))}):
            with self.subTest(change=change),self.assertRaises(ValueError):leaf.identity_transform({**pose(),**change})
        for i,v in ((1,.25),(1,-0.),(3,9.),(12,.1),(15,0.)):
            t=pose();t['matrix'][i]=v;t['matrixBits']=F(t['matrix'])
            with self.subTest(i=i,v=v),self.assertRaises(ValueError):leaf.identity_transform(t)

    def test_projection_only_target_positions_and_origin(self):
        old=before();c=leaf.base.center_of(P,'MEDIAN',(5,3,1));q=leaf.base.targets_of(P,c)
        l,w=leaf.exact_world_plan(P,L,c,q)
        e=leaf.expected_after(old,q,l,w)
        self.assertEqual(e['full'][0]['owners'][1],old['full'][0]['owners'][1])
        self.assertEqual(e['transform']['originBits'],F(l))
        self.assertEqual(e['positions'],q);self.assertEqual(e['world'],old['world'])
        self.assertEqual(e['full'][0]['meshes'][0][5][1],old['full'][0]['meshes'][0][5][1])
        self.assertEqual(old,before(),'Projection may not mutate source witness')
        leaf.verify_after(e,copy.deepcopy(e))
        mutants=[]
        a=copy.deepcopy(e);a['transform']['quaternionBits']=F((1.,0.,0.,0.));mutants.append(a)
        a=copy.deepcopy(e);a['objectsExtra']=(('A',('weights',0.)),);mutants.append(a)
        a=copy.deepcopy(e);a['meshesExtra']=(('loop',1),);mutants.append(a)
        a=copy.deepcopy(e);a['catalog']=(('DATA',3),);mutants.append(a)
        a=copy.deepcopy(e);a['world']=tuple((p[0]+1.,*p[1:])for p in w);mutants.append(a)
        a=copy.deepcopy(e);a['full'][0]['owners']=(a['full'][0]['owners'][1],);mutants.append(a)
        a=copy.deepcopy(e);a['full'][0]['selected']=(('A',True,False),);mutants.append(a)
        a=copy.deepcopy(e);a['positions']=P;mutants.append(a)
        # Correlated local/location change with same net world is still wrong:
        # pinned preflight expected raw values independently reject this.
        a=copy.deepcopy(e);a['positions']=tuple((p[0]-1.,*p[1:])for p in q)
        a['transform']['origin'][0]+=1.;a['transform']['originBits']=F(a['transform']['origin']);mutants.append(a)
        for a in mutants:
            with self.assertRaisesRegex(ValueError,'rollback'):leaf.verify_after(e,a)
        a=before();a['full'][0]['owners']=(a['full'][0]['owners'][1],)
        with self.assertRaisesRegex(ValueError,'exactly one'):leaf.expected_after(a,q,l,w)

    def test_runtime_actual_context_and_build(self):
        ctx=types.SimpleNamespace(scene=object(),view_layer=object());data=object()
        b=types.SimpleNamespace(context=ctx,data=data,app=types.SimpleNamespace(version=(5,3,1),build_hash=b'6dba84d904e6'))
        with patch.dict(sys.modules,{'bpy':b}):
            leaf.runtime(ctx,data,(5,3,1))
            with self.assertRaisesRegex(ValueError,'runtime'):leaf.runtime(ctx,data,(4,3,2))
            with self.assertRaisesRegex(ValueError,'context'):leaf.runtime(ctx,object(),(5,3,1))
            b.app.build_hash=b'wrong'
            with self.assertRaisesRegex(ValueError,'build'):leaf.runtime(ctx,data,(5,3,1))

    def test_mesh_extra_native_loop_order_and_role(self):
        class ID(types.SimpleNamespace):
            def as_pointer(self):return 123
        m=ID(name_full='M',polygons=[types.SimpleNamespace(vertices=(0,1,2),loop_start=0,loop_total=3,use_smooth=True)],
             loops=[types.SimpleNamespace(vertex_index=v,edge_index=e)for v,e in ((0,0),(1,1),(2,2))],
             vertices=[0,1,2],edges=[0,1,2])
        attrs=Mock();roles=Mock(return_value=('raw','roles'))
        extra=leaf.mesh_extra(m,attrs,roles)
        self.assertEqual(extra[3],((0,0),(1,1),(2,2)))
        attrs.assert_called_once_with(m);roles.assert_called_once_with(m)
        m.loops[1].vertex_index=2
        with self.assertRaisesRegex(ValueError,'loop topology'):leaf.mesh_extra(m,attrs,roles)
        m.loops[1].vertex_index=1;m.polygons[0].loop_start=1
        with self.assertRaisesRegex(ValueError,'loop topology'):leaf.mesh_extra(m,attrs,roles)

    def test_plan_preflight_recaptures_and_refuses_correlated_world(self):
        old=before();ob=object()
        with patch.object(leaf,'strict_context',return_value=(ob,'MEDIAN')),patch.object(leaf,'capture',side_effect=[old,copy.deepcopy(old)]):
            result=leaf.plan(None,None,D,(5,3,1))
        self.assertEqual(result[0],ob);self.assertEqual(result[4],(3.,1.,.5))
        changed=copy.deepcopy(old);changed['catalog']=()
        with patch.object(leaf,'strict_context',return_value=(ob,'MEDIAN')),patch.object(leaf,'capture',side_effect=[old,changed]):
            with self.assertRaisesRegex(ValueError,'preflight changed'):leaf.plan(None,None,D,(5,3,1))
        changed=copy.deepcopy(old);changed['world']=tuple((p[0]+1.,*p[1:])for p in old['world'])
        with patch.object(leaf,'strict_context',return_value=(ob,'MEDIAN')),patch.object(leaf,'capture',return_value=changed):
            with self.assertRaisesRegex(ValueError,'preflight world bits'):leaf.plan(None,None,D,(5,3,1))

    def test_owner_vertex_budget_counts_shared_zero_membership_rows_before_reading_any_vertex(self):
        class Vertices:
            def __init__(self,n):self.n=n;self.iterations=0
            def __len__(self):return self.n
            def __iter__(self):
                self.iterations+=1
                raise AssertionError('Do not read vertices before owner row budget')
        shared=types.SimpleNamespace(vertices=Vertices(30000))
        obj=lambda:types.SimpleNamespace(type='MESH',data=shared)
        peers=[obj()for _ in range(4)]
        data=types.SimpleNamespace(objects=peers)
        # Exact cap, shared mesh identity counted four times; no mesh reads.
        self.assertEqual(leaf.bounded_owner_objects(data),tuple(peers))
        self.assertEqual(shared.vertices.iterations,0)
        data.objects=[*peers,obj()]
        with self.assertRaisesRegex(ValueError,'mesh-owner vertex rows'):
            leaf.bounded_owner_objects(data)
        # Capture guard triggers before accessing bpy/object_shading,
        # ownership or any raw/owner witness (including zero-membership rows).
        with patch.object(leaf.typed,'ownership_witness',side_effect=AssertionError('late budget')):
            with self.assertRaisesRegex(ValueError,'mesh-owner vertex rows'):
                leaf.capture(None,data,None,(5,3,1))
        self.assertEqual(shared.vertices.iterations,0)

    def test_owner_weight_budget_checked_before_materializing_group_values(self):
        class GroupRows:
            def __init__(self,rows):self.rows=rows;self.iterations=0
            def __len__(self):return len(self.rows)
            def __iter__(self):self.iterations+=1;return iter(self.rows)
        g=types.SimpleNamespace(group=0,weight=.25)
        first=GroupRows([g]);second=GroupRows([g])
        as_v=lambda x:types.SimpleNamespace(groups=x)
        # Empty rows still exist and are accounted for by prior row budget.
        empty=GroupRows([])
        weights,remaining=leaf.owner_weights([as_v(empty),as_v(first)],('g',),1)
        self.assertEqual(weights,((),((0,.25),)));self.assertEqual(remaining,0)
        with self.assertRaisesRegex(ValueError,'Aggregate weight'):
            leaf.owner_weights([as_v(first),as_v(second)],('g',),1)
        self.assertEqual(second.iterations,0)
        with self.assertRaisesRegex(ValueError,'Aggregate weight'):
            leaf.owner_weights([as_v(second)],('g',),remaining)
        self.assertEqual(second.iterations,0)
        bad=GroupRows([g,g])
        with self.assertRaisesRegex(ValueError,'Invalid native vertex'):
            leaf.owner_weights([as_v(bad)],('g',),2)
        self.assertEqual(bad.iterations,0)

    def test_operator_exactly_once_and_restore_selection(self):
        class Obj:
            def __init__(self,name,selected):self.name=name;self.selected=selected
            def select_get(self,**kw):return self.selected
            def select_set(self,state,**kw):self.selected=state
        a,d=Obj('A',False),Obj('D',True)
        class Objects(list):pass
        objects=Objects([a,d]);objects.active=d
        layer=types.SimpleNamespace(objects=objects,update=Mock())
        class Context:
            scene=object()
            view_layer=layer
            @property
            def selected_editable_objects(self):return [o for o in objects if o.selected]
        ctx=Context();data=object()
        b=before();c=leaf.base.center_of(P,'MEDIAN',(5,3,1));q=leaf.base.targets_of(P,c)
        l,w=leaf.exact_world_plan(P,L,c,q);expected=leaf.expected_after(b,q,l,w)
        def execute(**kwargs):
            self.assertEqual(kwargs,{'type':'ORIGIN_GEOMETRY','center':'MEDIAN'})
            self.assertEqual(ctx.selected_editable_objects,[a]);self.assertIs(objects.active,a)
            return {'FINISHED'}
        op=Mock(side_effect=execute);op.poll.return_value=True
        bpy=types.SimpleNamespace(context=ctx,data=data,app=types.SimpleNamespace(version=(5,3,1),build_hash=b'6dba84d904e6'),
                                  ops=types.SimpleNamespace(object=types.SimpleNamespace(origin_set=op)))
        with patch.dict(sys.modules,{'bpy':bpy}),patch.object(leaf,'plan',return_value=(a,b,expected,'MEDIAN',c)),patch.object(leaf,'capture',return_value=expected):
            receipt=leaf.apply(ctx,data,D,enabled=True)
        op.assert_called_once_with(type='ORIGIN_GEOMETRY',center='MEDIAN')
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        self.assertEqual(receipt['originAfterBits'],F(l))
        self.assertEqual(receipt['worldBits'],[F(p)for p in w])
        op.side_effect=RuntimeError('native failure')
        with patch.dict(sys.modules,{'bpy':bpy}),patch.object(leaf,'plan',return_value=(a,b,expected,'MEDIAN',c)),patch.object(leaf,'capture',return_value=expected):
            with self.assertRaisesRegex(RuntimeError,'native failure'):leaf.apply(ctx,data,D,enabled=True)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        op.side_effect=execute
        corrupted=copy.deepcopy(expected);corrupted['catalog']=()
        with patch.dict(sys.modules,{'bpy':bpy}),patch.object(leaf,'plan',return_value=(a,b,expected,'MEDIAN',c)),patch.object(leaf,'capture',return_value=corrupted):
            with self.assertRaisesRegex(ValueError,'rollback'):leaf.apply(ctx,data,D,enabled=True)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)


if __name__=='__main__':unittest.main()

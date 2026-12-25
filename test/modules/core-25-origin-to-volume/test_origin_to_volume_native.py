"""Pure isolated mock tests; no actual bpy/Blender/native/runtime launch."""
import copy,sys,types,unittest
from pathlib import Path
from unittest.mock import Mock,patch

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/x)for x in ('core-25-origin-to-volume','core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_volume_native as leaf
from test_origin_to_volume import TETRA,TF,PYRAMID,PF,ORIGIN,VERSIONS,edges,reverse

identity=leaf.identity
F=leaf.typed.f32_hex
REQUEST={'target':'ORIGIN_CENTER_OF_VOLUME','object':'A'}
V=(5,3,1)


def witness(positions=PYRAMID,faces=PF,origin=ORIGIN):
    p=tuple(tuple(float(x)for x in row)for row in positions);e=edges(faces);loc=tuple(map(float,origin))
    t={'matrix':[1.,0.,0.,loc[0],0.,1.,0.,loc[1],0.,0.,1.,loc[2],0.,0.,0.,1.],
       'origin':list(loc),'originBits':F(loc),'rotationMode':'XYZ','eulerBits':F((0.,0.,0.)),
       'quaternionBits':F((.5,.5,.5,.5)),'axisAngleBits':F((.75,1.,0.,0.)),'scaleBits':F((1.,1.,1.))}
    t['matrixBits']=F(t['matrix'])
    owner=('A',3,7,tuple(t['matrix']),loc,(0.,0.,0.),(.5,.5,.5,.5),(.75,1.,0.,0.),'XYZ',(1.,1.,1.),(('DATA',9),),0)
    peer=('D',4,8,*owner[3:]);loops=tuple((u,e.index(tuple(sorted((u,f[(j+1)%3])))))for f in faces for j,u in enumerate(f))
    row=('AMesh',7,tuple((q,True,False)for q in p),tuple((a,True,False,i==1,i==2)for i,a in enumerate(e)),
         tuple((f,True,False,i==0,0)for i,f in enumerate(faces)),
         (('position','POINT','FLOAT_VECTOR',p),('ProofScalar','POINT','FLOAT',tuple(-0. if i==0 else i/8. for i in range(len(p))))),
         (0,1,0,0,False),(('ProofUV',True,False,tuple((-0.,0.)if i==0 else(i/64.,(i%3)/4.)for i in range(len(loops)))),),(9,))
    extra=('AMesh',7,tuple((f,i*3,3)for i,f in enumerate(faces)),loops,('roles',),tuple(i==0 for i in range(len(faces))))
    raw={'owners':(owner,peer),'meshes':(row,),'selected':(('A',False,False),('D',True,False)),
         'active':4,'cursor':(1.,-0.,3.)}
    return {'full':(raw,('other mesh',),('mats',)), 'ownership':('native ownership',),
            'catalog':(('DATA',2),),'objectsExtra':(('A',('weights',-0.)),),'meshesExtra':(extra,),
            'public':{'pivot':'BOUNDING_BOX_CENTER'},'transform':t,'positions':p,
            'world':tuple(tuple(x+y for x,y in zip(row,loc))for row in p)}


def object_for(positions=PYRAMID,faces=PF):
    return types.SimpleNamespace(name='A',data=types.SimpleNamespace(vertices=positions,edges=edges(faces),polygons=faces,loops=[0]*(3*len(faces))))


class Pure(unittest.TestCase):
    def test_exact_native_enum_request_and_default_off(self):
        self.assertEqual(leaf.TARGET,'ORIGIN_CENTER_OF_VOLUME');self.assertEqual(leaf.CENTER_SOURCE,'VOLUME')
        self.assertEqual(leaf.request(REQUEST),'A')
        for data in ({**REQUEST,'center':[0,0,0]},{**REQUEST,'centerSource':'VOLUME'},
                     {'target':'ORIGIN_CENTER_OF_MASS','object':'A'},{'target':'ORIGIN_GEOMETRY','object':'A'},
                     {**REQUEST,'object':'A\x00'},{**REQUEST,'object':True}):
            with self.assertRaisesRegex(ValueError,'Invalid Origin to Volume'):leaf.request(data)
        for enabled in (False,None,0,1,'1'):
            self.assertNotIn('bpy',sys.modules)
            with self.assertRaisesRegex(ValueError,'draft disabled'):leaf.apply(None,None,REQUEST,enabled=enabled)

    def test_reuses_strict_actual_context_and_version_only_not_old_op(self):
        ctx=object();api=object();ob=object_for()
        for ver in VERSIONS:
            with patch.object(identity,'strict_context',return_value=(ob,'BOUNDS'))as inherited:
                self.assertIs(leaf.strict_context(ctx,api,REQUEST,ver),ob)
                inherited.assert_called_once_with(ctx,api,{'target':'ORIGIN_GEOMETRY','object':'A'},ver)
        for reason in ('locked transform','Unsupported peer object dependency','External library dependencies','Unsupported native ID'):
            with patch.object(identity,'strict_context',side_effect=ValueError(reason)):
                with self.assertRaisesRegex(ValueError,reason):leaf.strict_context(ctx,api,REQUEST,V)

    def test_actual_runtime_version_build_or_context_mismatch_before_leaf(self):
        ctx=types.SimpleNamespace(scene=object(),view_layer=object());api=object()
        op=Mock();op.poll.return_value=True
        for ver,build,context,data,why in (((5,3,1),b'unknown',ctx,api,'Unsupported official Blender'),
                  ((5,3,2),b'unknown',ctx,api,'Unsupported Blender runtime'),
                  ((4,3,2),b'Unknown',types.SimpleNamespace(scene=object(),view_layer=ctx.view_layer),api,'context mismatch'),
                  ((4,3,2),b'Unknown',ctx,object(),'context mismatch')):
            fake=types.SimpleNamespace(context=ctx,data=api,app=types.SimpleNamespace(version=ver,build_hash=build),
                                       ops=types.SimpleNamespace(object=types.SimpleNamespace(origin_set=op)))
            with patch.dict(sys.modules,{'bpy':fake}),patch.object(leaf,'plan',side_effect=AssertionError('plan before runtime check')):
                with self.assertRaisesRegex(ValueError,why):leaf.apply(context,data,REQUEST,enabled=True)
            op.assert_not_called()

    def test_four_five_vertex_native_bounds_before_any_raw_capture(self):
        class CountOnly:
            def __init__(self,n):self.n=n
            def __len__(self):return self.n
            def __iter__(self):raise AssertionError('must not iterate unqualified native rows')
        for n,e,f,l,why in ((6,9,6,18,'tetrahedron'),(5,8,6,18,'cardinality'),(5,9,5,15,'cardinality'),(5,9,6,17,'cardinality')):
            ob=types.SimpleNamespace(data=types.SimpleNamespace(vertices=CountOnly(n),edges=CountOnly(e),polygons=CountOnly(f),loops=CountOnly(l)))
            with patch.object(identity,'capture',side_effect=AssertionError('raw capture too early'))as cap:
                with self.assertRaisesRegex(ValueError,why):leaf.capture(None,None,ob,V)
                cap.assert_not_called()
        self.assertEqual(leaf.bounded_shell(object_for(TETRA,TF)),(4,6,4,12))
        self.assertEqual(leaf.bounded_shell(object_for()),(5,9,6,18))

    def test_actual_raw_native_topology_face_edge_loop_correlated_refusals(self):
        b=witness();count=(5,9,6,18);p,e,f=leaf.topology_from_capture(b,count)
        self.assertEqual((p,e,f),(b['positions'],edges(PF),PF))
        bad=copy.deepcopy(b);bad['positions']=tuple((x+1,y,z)for x,y,z in bad['positions'])
        with self.assertRaisesRegex(ValueError,'position or ordered face'):leaf.topology_from_capture(bad,count)
        x=b['meshesExtra'][0]
        for changed,reason in (((x[0],8,*x[2:]),'Missing or ambiguous'),
                              ((*x[:2],((x[2][0][0],1,3),*x[2][1:]),*x[3:]),'loop range'),
                              ((*x[:2],((reverse(PF)[0],0,3),*x[2][1:]),*x[3:]),'position or ordered face'),
                              ((*x[:3],((x[3][0][0],(x[3][0][1]+1)%9),*x[3][1:]),*x[4:]),'edge endpoint incidence'),
                              ((*x[:3],(((x[3][0][0]+1)%5,x[3][0][1]),*x[3][1:]),*x[4:]),'corner vertex')):
            bad=copy.deepcopy(b);bad['meshesExtra']=(changed,)
            with self.subTest(reason=reason),self.assertRaisesRegex(ValueError,reason):leaf.topology_from_capture(bad,count)

    def test_typed_native_mock_witness_cannot_dispatch_stock_operator(self):
        # These are deliberately malformed mock witness values, NOT claimed
        # Blender RNA behavior. Python numeric values compare equal to bool
        # or float aliases unless the prospective guard checks raw types.
        class Obj:
            def __init__(self,name,selected):
                self.name=name;self.selected=selected;self.data=object_for().data;self.select_set=Mock(side_effect=self.change)
            def select_get(self,**kwargs):return self.selected
            def change(self,state,**kwargs):self.selected=state
        class Objects(list):pass
        a,d=Obj('A',False),Obj('D',True);objects=Objects([a,d]);objects.active=d
        layer=types.SimpleNamespace(objects=objects,update=Mock());ctx=types.SimpleNamespace(scene=object(),view_layer=layer)
        api=object();op=Mock(return_value={'FINISHED'});op.poll.return_value=True
        fake=types.SimpleNamespace(context=ctx,data=api,app=types.SimpleNamespace(version=V,build_hash=b'6dba84d904e6'),
                                   ops=types.SimpleNamespace(object=types.SimpleNamespace(origin_set=op)))
        original=witness()
        def extra_ptr(w,p):
            r=w['meshesExtra'][0];w['meshesExtra']=((r[0],p,*r[2:]),)
        def mesh_ptr(w,p):
            r=w['full'][0]['meshes'][0];w['full'][0]['meshes']=((r[0],p,*r[2:]),)
        def loop_range(w,start=None,size=None):
            r=w['meshesExtra'][0];rows=list(r[2]);face,s,z=rows[0];rows[0]=(face,s if start is None else start,z if size is None else size)
            w['meshesExtra']=((*r[:2],tuple(rows),*r[3:]),)
        def loop_vertex(w,value,alias):
            r=w['meshesExtra'][0];loops=list(r[3]);idx=next(i for i,row in enumerate(loops)if row[0]==value)
            loops[idx]=(alias,loops[idx][1]);w['meshesExtra']=((*r[:3],tuple(loops),*r[4:]),)
        def edge_index(w):
            r=w['meshesExtra'][0];loops=list(r[3]);idx=next(i for i,row in enumerate(loops)if row[1]==1)
            loops[idx]=(loops[idx][0],True);w['meshesExtra']=((*r[:3],tuple(loops),*r[4:]),)
        def owner_ptr(w,field,value):
            rows=list(w['full'][0]['owners']);r=list(rows[0]);r[field]=value;rows[0]=tuple(r);w['full'][0]['owners']=tuple(rows)
        variants=(
            ('mesh-extra 7.0',lambda w:extra_ptr(w,7.0),'loop pointer signature'),
            ('mesh 7.0',lambda w:mesh_ptr(w,7.0),'target mesh pointer signature'),
            ('zero pointer',lambda w:extra_ptr(w,0),'loop pointer signature'),
            ('boolean pointer',lambda w:mesh_ptr(w,True),'target mesh pointer signature'),
            ('start False',lambda w:loop_range(w,start=False),'loop range'),
            ('start 0.0',lambda w:loop_range(w,start=0.0),'loop range'),
            ('size 3.0',lambda w:loop_range(w,size=3.0),'loop range'),
            ('loop vertex False',lambda w:loop_vertex(w,0,False),'corner vertex mismatch'),
            ('loop vertex True',lambda w:loop_vertex(w,1,True),'corner vertex mismatch'),
            ('loop vertex 1.0',lambda w:loop_vertex(w,1,1.0),'corner vertex mismatch'),
            ('edge index True',edge_index,'edge endpoint incidence'),
            ('owner 3.0',lambda w:owner_ptr(w,1,3.0),'owner pointer signature'),
            ('owner data 7.0',lambda w:owner_ptr(w,2,7.0),'owner pointer signature'),
            ('owner target missing',lambda w:owner_ptr(w,2,None),'actual owner pointer'),
        )
        for name,mutate,reason in variants:
            bad=copy.deepcopy(original);mutate(bad)
            with self.subTest(name=name),patch.dict(sys.modules,{'bpy':fake}),patch.object(identity,'strict_context',return_value=(a,'MEDIAN')),patch.object(identity,'capture',return_value=bad):
                with self.assertRaisesRegex(ValueError,reason):leaf.apply(ctx,api,REQUEST,enabled=True)
                op.assert_not_called();op.poll.assert_not_called();a.select_set.assert_not_called();d.select_set.assert_not_called()
                layer.update.assert_not_called();self.assertIs(objects.active,d);self.assertFalse(a.selected);self.assertTrue(d.selected)
        with self.assertRaisesRegex(ValueError,'integer shell count'):leaf.topology_from_capture(original,(5.,9,6,18))

    def test_exact_plan_protects_actual_before_and_world_for_both_versions(self):
        for ver in VERSIONS:
            for vertices,faces,center,target_origin in ((TETRA,TF,(3.,1.,1.),(13.,-4.,3.)),
                  (PYRAMID,PF,(20.,20.,6.25),(30.,15.,8.25)),(PYRAMID,reverse(PF),(20.,20.,6.25),(30.,15.,8.25))):
                b=witness(vertices,faces);ob=object_for(vertices,faces)
                with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',side_effect=[b,copy.deepcopy(b)])as cap:
                    found,raw,expected,source,c=leaf.plan(None,None,REQUEST,ver)
                self.assertEqual(cap.call_count,2);self.assertIs(found,ob);self.assertIs(raw,b);self.assertEqual(source,'VOLUME');self.assertEqual(c,center)
                self.assertEqual(tuple(expected['transform']['origin']),target_origin)
                self.assertEqual(expected['positions'],tuple(tuple(x-y for x,y in zip(p,c))for p in b['positions']))
                self.assertEqual(expected['world'],b['world'])
                # Native unrelated data raw-bit exact, not numeric -0/+0 equality.
                for key in ('ownership','catalog','objectsExtra','meshesExtra','public'):
                    self.assertTrue(identity.raw_equal(expected[key],b[key]))
                leaf.verify_after(expected,copy.deepcopy(expected))
                self.assertEqual(leaf.actual_center(b,expected,c),center)

    def test_actual_world_and_readonly_capture_changes_refused(self):
        b=witness();ob=object_for();bad=copy.deepcopy(b);bad['world']=tuple((p[0]+1,*p[1:])for p in b['world'])
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=bad):
            with self.assertRaisesRegex(ValueError,'preflight world bits'):leaf.plan(None,None,REQUEST,V)
        bad=copy.deepcopy(b);bad['objectsExtra']=(('A',('weights',0.)),)
        with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',side_effect=[b,bad]):
            with self.assertRaisesRegex(ValueError,'preflight changed native witness'):leaf.plan(None,None,REQUEST,V)

    def test_exact_guard_refuses_unsupported_geometry_without_native_op(self):
        for vertices,faces,origin,why in (
            (PYRAMID,((PF[0][0],PF[0][2],PF[0][1]),*PF[1:]),ORIGIN,'winding'),
            (((0,0,0),(2,0,0),(2,2,0),(0,2,0)),TF,ORIGIN,'Flat, nonconvex'),
            ((*TETRA[:3],(2+2.**-22,0,4)),TF,ORIGIN,'mathematical center is not exact'),
            (PYRAMID,PF,(2.**-30,-5.,2.),'origin compensation')):
            ob=object_for(vertices,faces);b=witness(vertices,faces,origin)
            with patch.object(leaf,'strict_context',return_value=ob),patch.object(identity,'capture',return_value=b):
                with self.subTest(why=why),self.assertRaisesRegex(ValueError,why):leaf.plan(None,None,REQUEST,V)

    def test_postflight_raw_and_displacement_mismatch_requires_rollback(self):
        b=witness();p=leaf.math_guard.volume_plan(b['positions'],edges(PF),PF,ORIGIN,V)
        expected=identity.expected_after(b,p.positions_after,p.origin_after,p.world_before_and_after)
        q=copy.deepcopy(expected);q['objectsExtra']=(('A',('weights',0.)),)
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.verify_after(expected,q)
        q=copy.deepcopy(expected);q['catalog']=()
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.verify_after(expected,q)
        q=copy.deepcopy(expected);q['positions']=tuple((x+1,y,z)for x,y,z in q['positions'])
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.actual_center(b,q,p.certificate.center)
        with self.assertRaisesRegex(ValueError,'rollback required'):leaf.actual_center(b,expected,(19.,20.,6.25))

    def test_only_stock_volume_operator_actual_delta_receipt_and_selection_restore(self):
        class Obj:
            def __init__(self,name,selected):self.name=name;self.selected=selected
            def select_get(self,**kwargs):return self.selected
            def select_set(self,state,**kwargs):self.selected=state
        class Objects(list):pass
        a,d=Obj('A',False),Obj('D',True);objects=Objects([a,d]);objects.active=d;layer=types.SimpleNamespace(objects=objects,update=Mock())
        class Context:
            scene=object();view_layer=layer
            @property
            def selected_editable_objects(self):return [o for o in objects if o.selected]
        ctx=Context();data=object();b=witness();p=leaf.math_guard.volume_plan(b['positions'],edges(PF),PF,ORIGIN,V)
        expected=identity.expected_after(b,p.positions_after,p.origin_after,p.world_before_and_after)
        def execute(**kw):
            self.assertEqual(kw,{'type':'ORIGIN_CENTER_OF_VOLUME','center':'MEDIAN'})
            self.assertEqual(ctx.selected_editable_objects,[a]);self.assertIs(objects.active,a);return {'FINISHED'}
        op=Mock(side_effect=execute);op.poll.return_value=True
        fake=types.SimpleNamespace(context=ctx,data=data,app=types.SimpleNamespace(version=V,build_hash=b'6dba84d904e6'),
                                   ops=types.SimpleNamespace(object=types.SimpleNamespace(origin_set=op)))
        def run(actual):
            with patch.dict(sys.modules,{'bpy':fake}),patch.object(leaf,'plan',return_value=(a,b,expected,leaf.CENTER_SOURCE,p.certificate.center)),patch.object(leaf,'capture',return_value=actual):
                return leaf.apply(ctx,data,REQUEST,enabled=True)
        receipt=run(expected);op.assert_called_once_with(type='ORIGIN_CENTER_OF_VOLUME',center='MEDIAN')
        self.assertEqual(receipt,{'target':'ORIGIN_CENTER_OF_VOLUME','object':'A','centerSource':'VOLUME','center':[20.,20.,6.25],
                                 'originBeforeBits':F(ORIGIN),'originAfterBits':F(p.origin_after),
                                 'positionsBeforeBits':[F(x)for x in b['positions']],'positionsAfterBits':[F(x)for x in p.positions_after],
                                 'worldBits':[F(x)for x in p.world_before_and_after]})
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        bad=copy.deepcopy(expected);bad['objectsExtra']=(('A',('weights',0.)),)
        with self.assertRaisesRegex(ValueError,'rollback required'):run(bad)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        op.side_effect=None;op.return_value={'CANCELLED'}
        with self.assertRaisesRegex(ValueError,'native Origin to Volume failed|Native Origin to Volume failed'):run(expected)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        op.side_effect=RuntimeError('test actual native failure')
        with self.assertRaisesRegex(RuntimeError,'native failure'):run(expected)
        self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        op.poll.return_value=False;op.reset_mock()
        with self.assertRaisesRegex(ValueError,'poll failed'):run(expected)
        op.assert_not_called();self.assertEqual(ctx.selected_editable_objects,[d]);self.assertIs(objects.active,d)
        self.assertNotIn('bpy',sys.modules)


if __name__=='__main__':unittest.main(verbosity=2)

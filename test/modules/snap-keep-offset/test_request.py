import importlib.util
from pathlib import Path
import unittest
from types import SimpleNamespace

ROOT=Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('keep_offset',ROOT/'server/modules/snap-keep-offset/object_keep_offset.py')
leaf=importlib.util.module_from_spec(spec)
spec.loader.exec_module(leaf)

class RequestTest(unittest.TestCase):
    def test_distinct_exact(self):
        self.assertEqual(leaf.request({'target':leaf.TARGET,'objects':['a','b'],'active':'b'}),(('a','b'),'b'))
        names=[str(i) for i in range(64)]
        self.assertEqual(len(leaf.request({'target':leaf.TARGET,'objects':names,'active':'0'})[0]),64)
    def test_invalid(self):
        base={'target':leaf.TARGET,'objects':['a','b'],'active':'b'}
        for update in ({'objects':['a']},{'objects':['b','b']},{'objects':['a',False]},
                       {'objects':['b']+[str(i) for i in range(64)]},{'active':'missing'},
                       {'position':[0,0,0]},{'target':'OBJECT_SELECTION'},{'objects':('a','b')}):
            with self.subTest(update=update),self.assertRaises(ValueError):
                leaf.request({**base,**update})
    def test_disabled_without_context(self):
        with self.assertRaisesRegex(ValueError,'disabled'):
            leaf.apply(None,None,None)
        with self.assertRaisesRegex(ValueError,'disabled'):
            leaf.apply(None,None,None,enabled=1)
    def test_native_binary32_rounding_and_order(self):
        def co(x):return (leaf.f32(x),0.,0.)
        targets,delta=leaf.native_targets([co(.1),co(.2),co(.3)],(.9,0,0))
        self.assertEqual(delta[0],0.6999999284744263)
        self.assertEqual([t[0] for t in targets],
                         [0.7999999523162842,0.8999999165534973,0.9999999403953552])
        # Opposite large values and tiny remainder: order provably matters.
        a,b,c=co(900),co(-900),co(.00003)
        abc,_=leaf.native_targets([a,b,c],(.00018,.2,.3))
        acb,_=leaf.native_targets([a,c,b],(.00018,.2,.3))
        self.assertEqual(abc[2][0],0.00019999999494757503)
        self.assertEqual(acb[1][0],0.0002099999983329326)
        self.assertNotEqual(abc[2],acb[1])
    def test_reject_subnormal_not_assume_runtime_FTZ(self):
        with self.assertRaisesRegex(ValueError,'Subnormal'):
            leaf.rounded(2.**-145)
    def test_exact_transform_bits_distinguish_signed_zero(self):
        base=('mesh',1,2,(1.,0.,0.,0.)*4,(0.,0.,0.),(0.,0.,0.),
              (1.,0.,0.,0.),(0.,0.,1.,0.),'XYZ',(1.,1.,1.),(),0)
        for i in (3,4,5,6,7):
            values=list(base[i])
            index=values.index(0.)
            values[index]=-0.
            changed=list(base)
            changed[i]=tuple(values)
            self.assertEqual(base,tuple(changed))
            self.assertNotEqual(leaf.owner_transform_bits(base),
                                leaf.owner_transform_bits(changed))
        self.assertNotEqual(leaf.bits((0.,)),leaf.bits((-0.,)))
    def test_required_int2_edge_witness_only(self):
        def attr(name='.edge_verts',domain='EDGE',data_type='INT32_2D',pairs=((0,1),(1,2))):
            return SimpleNamespace(name=name,domain=domain,data_type=data_type,
                                   data=[SimpleNamespace(value=p) for p in pairs])
        edges=((0,1),(1,2))
        self.assertEqual(leaf.attribute_witness(attr(),edges,3),
                         ('.edge_verts','EDGE','INT32_2D',edges))
        for a in [attr(name='custom'),attr(domain='POINT'),attr(data_type='INT'),
                  attr(pairs=((1,0),(1,2))),attr(pairs=((0,3),(1,2))),
                  attr(pairs=((False,1),(1,2))),attr(pairs=((0,1),))]:
            with self.subTest(schema=a),self.assertRaises(ValueError):
                leaf.attribute_witness(a,edges,3)
    def test_finite_and_f32(self):
        self.assertEqual(leaf.finite((1,2,3)),(1.,2.,3.))
        self.assertEqual(leaf.f32(1.),1.)
        for x in [float('nan'),float('inf'),1000.1,-1001.]:
            with self.assertRaises(ValueError): leaf.f32(x)
            with self.assertRaises(ValueError): leaf.finite([x])

if __name__=='__main__':
    unittest.main()

import importlib.util
from pathlib import Path
import struct
import sys
import unittest

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/'server/modules/snap-keep-offset'))
spec=importlib.util.spec_from_file_location('object_to_cursor',ROOT/'server/modules/snap-individual/object_to_cursor.py')
leaf=importlib.util.module_from_spec(spec)
spec.loader.exec_module(leaf)


def f(x):
    return struct.unpack('=f',struct.pack('=f',x))[0]


class RequestTest(unittest.TestCase):
    def test_request_1_and_64(self):
        self.assertEqual(leaf.request({'target':leaf.TARGET,'objects':['a'],'active':'a'}),(('a',),'a'))
        names=[str(i) for i in range(64)]
        self.assertEqual(len(leaf.request({'target':leaf.TARGET,'objects':names,'active':'0'})[0]),64)
    def test_invalid(self):
        base={'target':leaf.TARGET,'objects':['a','b'],'active':'b'}
        for update in ({'objects':[]},{'objects':['b','b']},{'objects':['a',False]},
                       {'objects':['b']+[str(i) for i in range(64)]},{'active':'missing'},
                       {'position':[0,0,0]},{'target':'OBJECT_SELECTION_KEEP_OFFSET'},
                       {'use_offset':False},{'use_rotation':False},{'objects':('a','b')},
                       {'objects':['a\x00','b']},{'objects':['a'*257,'b']}):
            with self.subTest(update=update),self.assertRaises(ValueError):
                leaf.request({**base,**update})
    def test_disabled_without_context(self):
        with self.assertRaisesRegex(ValueError,'disabled'):
            leaf.apply(None,None,None)
        with self.assertRaisesRegex(ValueError,'disabled'):
            leaf.apply(None,None,None,enabled=1)
    def test_five_known_pivots_no_median_dependency(self):
        for p in ('MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'):
            leaf.require_supported_settings(p,(False,False,False))
        for p,flags in [(None,(False,False,False)),('unknown',(False,False,False)),
                        ('MEDIAN_POINT',(0,False,False)),('CURSOR',(False,True,False)),
                        ('CURSOR',[False,False,False])]:
            with self.subTest(p=p,flags=flags),self.assertRaises(ValueError):
                leaf.require_supported_settings(p,flags)
    def test_mixed_numeric_noop_and_overlap(self):
        c=(8.,-3.,4.)
        targets,changed=leaf.per_object_targets([(-5.,1.,0.),(1.,4.,1.),c],c)
        self.assertEqual(targets,[c,c,c])
        self.assertEqual(changed,[0,1])
        targets,changed=leaf.per_object_targets([(1.,4.,1.)],c)
        self.assertEqual(targets,[c]);self.assertEqual(changed,[0])
        with self.assertRaisesRegex(ValueError,'numerically unchanged'):
            leaf.per_object_targets([c,c],c)
    def test_native_float32_individual_cancellation_order_independent(self):
        a,b,c=(900.,0.,0.),(-900.,0.,0.),(f(.00003),0.,0.)
        cursor=(f(.00018),f(.2),f(.3))
        abc,_=leaf.per_object_targets([a,b,c],cursor)
        acb,_=leaf.per_object_targets([a,c,b],cursor)
        self.assertEqual(abc[0][0],.00018310546875)
        self.assertEqual(abc[1][0],.00018310546875)
        self.assertEqual(abc[2][0],cursor[0])
        self.assertNotEqual(abc[0][0],cursor[0])
        self.assertEqual([acb[0],acb[2],acb[1]],abc)
        self.assertNotEqual(abc[0][0]-a[0],abc[2][0]-c[0])
    def test_signed_zero_only_noop_and_bits(self):
        with self.assertRaisesRegex(ValueError,'numerically unchanged'):
            leaf.per_object_targets([(-0.,0.,0.)],(0.,0.,0.))
        targets,changed=leaf.per_object_targets([(-0.,0.,0.),(1.,0.,0.)],(0.,0.,0.))
        self.assertEqual(changed,[1])
        self.assertEqual(struct.pack('=f',targets[0][0]),struct.pack('=f',0.))
    def test_unknown_coordinate_bounds_subnormal_and_double(self):
        for x in [float('nan'),float('inf'),1000.01,-1001.,2.**-145,.1,True]:
            with self.subTest(x=x),self.assertRaises(ValueError):
                leaf.per_object_targets([(0.,0.,0.)],(x,0.,0.))


if __name__=='__main__': unittest.main()

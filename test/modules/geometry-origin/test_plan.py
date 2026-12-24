import importlib.util,sys,struct,unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(ROOT/'server/modules/snap-keep-offset'))
spec=importlib.util.spec_from_file_location('geometry_origin',ROOT/'server/modules/geometry-origin/geometry_origin.py')
leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf)

def f(x):return struct.unpack('=f',struct.pack('=f',x))[0]

class PlanTest(unittest.TestCase):
    def test_strict_request(self):
        d={'target':leaf.TARGET,'object':'A'}
        self.assertEqual(leaf.request(d),'A')
        for update in ({'target':'ORIGIN_GEOMETRY'},{'objects':['A','B']},{'center':'MEDIAN'},
                       {'object':''},{'object':None},{'object':'A\x00'},{'object':'x'*257}):
            with self.subTest(update=update),self.assertRaises(ValueError):leaf.request({**d,**update})
    def test_disabled(self):
        with self.assertRaisesRegex(ValueError,'disabled'):leaf.apply(None,None,None)
        with self.assertRaisesRegex(ValueError,'disabled'):leaf.apply(None,None,None,enabled=1)
    def test_pivot_defaults(self):
        for p in ('MEDIAN_POINT','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'):
            self.assertEqual(leaf.native_center_mode(p),'MEDIAN')
        self.assertEqual(leaf.native_center_mode('BOUNDING_BOX_CENTER'),'BOUNDS')
        with self.assertRaises(ValueError):leaf.native_center_mode('UNKNOWN')
    def test_median_bounds_and_float32(self):
        p=[(2.,0.,0.),(6.,0.,0.),(2.,4.,0.),(2.,0.,2.)]
        for ver in leaf.VERSIONS:
            self.assertEqual(leaf.center_of(p,'MEDIAN',ver),(3.,1.,.5))
            self.assertEqual(leaf.center_of(p,'BOUNDS',ver),(4.,2.,1.))
            self.assertEqual(leaf.targets_of(p,leaf.center_of(p,'MEDIAN',ver)),
                             ((-1.,-1.,-.5),(3.,-1.,-.5),(-1.,3.,-.5),(-1.,-1.,1.5)))
            self.assertEqual(leaf.center_of(p+[(8.,4.,2.)],'MEDIAN',ver),(4.,f(1.6),f(.8)))
            a,b,c=(900.,0.,0.),(-900.,1.,0.),(f(.00003),0.,1.)
            self.assertNotEqual(leaf.center_of([a,b,c,(1.,2.,0.)],'MEDIAN',ver),
                                leaf.center_of([a,c,b,(1.,2.,0.)],'MEDIAN',ver))
    def test_caps_and_unknown_precision(self):
        for ver in leaf.VERSIONS:
            self.assertEqual(leaf.center_of([(1000.,1.,1.)]*1024,'MEDIAN',ver),(1000.,1.,1.))
            for n in (0,1025,1026):
                with self.assertRaises(ValueError):leaf.center_of([(0.,0.,0.)]*n,'MEDIAN',ver)
        for x in [float('nan'),float('inf'),1001.,2.**-145,.1,-0.]:
            with self.subTest(x=x),self.assertRaises(ValueError):leaf.center_of([(x,0.,0.)],'MEDIAN',(4,3,2))
        with self.assertRaises(ValueError):leaf.center_of([(1.,0.,0.)],'MEDIAN',(5,4,0))
    def test_noop(self):
        with self.assertRaisesRegex(ValueError,'already centered'):leaf.targets_of([(0.,0.,0.)],(0.,0.,0.))
        with self.assertRaisesRegex(ValueError,'numerically unchanged'):leaf.targets_of([(1000.,0.,0.)],(f(.0000001),0.,0.))
    def test_mesh_expected_projection_and_exact_bits(self):
        p=((2.,0.,0.),(6.,0.,0.));q=((-2.,0.,0.),(2.,0.,0.))
        verts=((p[0],True,False),(p[1],False,True))
        edges=(((0,1),True,False,True,False),)
        attrs=(('position','POINT','FLOAT_VECTOR',p),('a','POINT','FLOAT',(1.,2.)))
        row=('mesh',1,verts,edges,(),attrs,('meta',),('uv',),('mat',))
        # Certified mesh_witness layout: faces slot before attrs; projection
        # validates exact per-vertex position attribute and modifies only it.
        self.assertEqual(leaf.position_schema(row),p)
        expected=leaf.expected_mesh(row,q)
        self.assertEqual(expected[2],((q[0],True,False),(q[1],False,True)))
        self.assertEqual(expected[4],row[4]);self.assertEqual(expected[5][0][3],q)
        self.assertEqual(expected[5][1],attrs[1]);self.assertEqual(expected[6:],row[6:])
        with self.assertRaisesRegex(ValueError,'collapse'):leaf.expected_mesh(row,((0.,0.,0.),(0.,0.,0.)))


if __name__=='__main__':unittest.main()

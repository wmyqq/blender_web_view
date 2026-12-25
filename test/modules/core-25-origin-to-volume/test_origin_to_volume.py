"""Pure exact fixture/negative cases only; no Blender/native process or bpy."""
from fractions import Fraction as Q
from pathlib import Path
import copy,sys,unittest

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/m)for m in ('core-25-origin-to-volume','core-24-origin-to-surface','core-23-origin-to-geometry','geometry-origin','snap-keep-offset')]
import origin_to_volume as v

TETRA=((2,0,0),(6,0,0),(2,4,0),(2,0,4))
TF=((0,2,1),(0,1,3),(1,2,3),(2,0,3))
PYRAMID=((8,8,4),(32,8,4),(32,32,4),(8,32,4),(20,20,13))
PF=((0,2,1),(0,3,2),(0,1,4),(1,2,4),(2,3,4),(3,0,4))
ORIGIN=(10,-5,2)
VERSIONS=((4,3,2),(5,3,1))


def edges(faces):
    # Independent fixture generator, not the product topology helper.
    return tuple(sorted({tuple(sorted((f[i],f[(i+1)%len(f)])))for f in faces for i in range(len(f))}))


def reverse(faces):return tuple((a,c,b)for a,b,c in faces)


def result(p,f,version=(5,3,1)):return v.volume_center(p,edges(f),f,version)


class Pure(unittest.TestCase):
    def test_distinguishing_pyramid_exact_dual_versions_and_reverse(self):
        for version in VERSIONS:
            for f,sign in ((PF,1),(reverse(PF),-1)):
                with self.subTest(version=version,sign=sign):
                    a=v.volume_plan(PYRAMID,edges(f),f,ORIGIN,version)
                    c=a.certificate
                    self.assertEqual(c.shell.family,v.FAMILY_PYRAMID);self.assertEqual(c.shell.apex,4)
                    self.assertEqual(set(c.shell.base_cycle),{0,1,2,3});self.assertEqual(c.shell.orientation,sign)
                    self.assertEqual(c.reference,(20,20,6));self.assertEqual(c.signed_volume6,sign*10368)
                    self.assertEqual(abs(c.signed_volume6)/6,1728);self.assertEqual(c.moment,(0,0,sign*10368))
                    self.assertEqual(c.center,(20.,20.,6.25));self.assertEqual(a.origin_after,(30.,15.,8.25))
                    self.assertNotEqual(Q(c.center[2]),Q(17,3))  # true area-weighted surface z
                    self.assertNotEqual(Q(c.center[2]),Q(29,5))  # unique vertex mean z
                    self.assertNotEqual(c.center[2],8.5)       # bounds midpoint z
                    expected=(( -12,-12,-2.25),(12,-12,-2.25),(12,12,-2.25),(-12,12,-2.25),(0,0,6.75))
                    self.assertEqual(a.positions_after,expected)
                    self.assertEqual(a.world_before_and_after,tuple(tuple(float(x+y)for x,y in zip(p,ORIGIN))for p in PYRAMID))
                    for old,new in zip(PYRAMID,a.positions_after):
                        self.assertEqual(tuple(Q(x)+Q(y)for x,y in zip(old,ORIGIN)),tuple(Q(x)+Q(y)for x,y in zip(new,a.origin_after)))

    def test_tetra_and_full_reversed_volume_baseline(self):
        for ver in VERSIONS:
            for f,s in ((TF,1),(reverse(TF),-1)):
                c=result(TETRA,f,ver)
                self.assertEqual(c.shell.family,v.FAMILY_TETRA);self.assertEqual(c.shell.orientation,s)
                self.assertEqual(c.reference,(3,1,1));self.assertEqual(c.signed_volume6,64*s)
                self.assertEqual(c.moment,(0,0,0));self.assertEqual(c.center,(3.,1.,1.))

    def test_exact_pyramid_base_diagonal_and_face_order_relabeling(self):
        # Other base diagonal and changed face/vertex ordering remain actual
        # closed square hull. Only f32-compatible source order admitted.
        f=((0,3,1),(1,3,2),*PF[2:])
        for ver in VERSIONS:
            for order in (f,tuple(reversed(f)),tuple((b,c,a)for a,b,c in f)):
                c=result(PYRAMID,order,ver);self.assertEqual(c.center,(20.,20.,6.25))
            perm=(4,2,0,3,1);inverse={old:new for new,old in enumerate(perm)}
            renamed=tuple(tuple(inverse[i]for i in row)for row in PF)
            c=result(tuple(PYRAMID[i]for i in perm),renamed,ver)
            self.assertEqual(c.center,(20.,20.,6.25));self.assertEqual(c.shell.apex,0)

    def test_inputs_read_only_and_no_bpy_import(self):
        p,e,f,o=[list(x)for x in PYRAMID],[list(x)for x in edges(PF)],[list(x)for x in PF],list(ORIGIN)
        old=copy.deepcopy((p,e,f,o));v.volume_plan(p,e,f,o,(5,3,1));self.assertEqual((p,e,f,o),old)
        self.assertNotIn('bpy',sys.modules)

    def test_refuse_bad_topology_cardinality_before_float_materialization(self):
        # No arbitrary/open/no-face/multishell or extra loose vertex path.
        class CannotRead(list):
            def __iter__(self):raise AssertionError('must not materialize overbudget before rejection')
        for p,e,f in ((PYRAMID,edges(PF),PF[:-1]),(TETRA,edges(TF),()),(TETRA,(),()),
                      (TETRA+((9,9,9),(8,8,8)),edges(TF),TF),(PYRAMID,edges(PF),PF+PF),
                      (CannotRead(PYRAMID),edges(PF),PF)):
            with self.assertRaisesRegex(ValueError,'cardinality|tetrahedron'):v.volume_center(p,e,f,(5,3,1))

    def test_duplicate_invalid_repeat_and_unrelated_native_edges(self):
        for e,f,reason in (
            (tuple(list(edges(PF))[:-1]+[(0,1)]),PF,'Duplicate Volume native edge'),
            (tuple((1,3)if e==(0,2)else e for e in edges(PF)),PF,'Loose, missing or unrelated'),
            (edges(PF),((0,0,1),*PF[1:]),'repeated Volume topology index'),
            (edges(PF),((False,2,1),*PF[1:]),'repeated Volume topology index'),
            (edges(PF),((0,9,1),*PF[1:]),'repeated Volume topology index'),
            (edges(PF),(PF[1],*PF[1:]),'Duplicate Volume triangle')):
            with self.subTest(reason=reason),self.assertRaisesRegex(ValueError,reason):v.volume_center(PYRAMID,e,f,(5,3,1))

    def test_mixed_winding_and_nonmanifold_triple_incidence(self):
        f=(reverse(PF[:1])[0],*PF[1:]);self.assertEqual(edges(f),edges(PF))
        with self.assertRaisesRegex(ValueError,'Inconsistent Volume face winding'):result(PYRAMID,f)
        f=((*PF[:5],(0,1,3)));e=edges(f)
        # This may fail outer exact family count or link incidence, never accept.
        with self.assertRaises(ValueError):v.volume_center(PYRAMID,e,f,(5,3,1))
        # Direct internal incidence regression independent of public small caps.
        with self.assertRaisesRegex(ValueError,'exactly two distinct incident'):v.prove_closed(5,e,f)

    def test_multiple_shell_and_bowtie_vertex_link_internal_regression(self):
        f=TF+tuple(tuple(i+4 for i in r)for r in TF)
        with self.assertRaisesRegex(ValueError,'Multiple or disconnected'):v.prove_closed(8,edges(f),f)
        # Connected periodic triangulated combinatorial shell with two remote
        # vertices identified. Remaining edges pair but merged vertex's link
        # is two disjoint cycles. This is NOT publicly eligible by cardinality.
        n=6;raw=[];at=lambda x,y:(x%n)*n+(y%n)
        for x in range(n):
            for y in range(n):
                a,b,c,d=at(x,y),at(x+1,y),at(x+1,y+1),at(x,y+1)
                raw.extend(((a,b,c),(a,c,d)))
        drop=at(3,3);mapping={i:(0 if i==drop else i-1 if i>drop else i)for i in range(n*n)}
        merged=tuple(tuple(mapping[i]for i in f)for f in raw)
        with self.assertRaisesRegex(ValueError,'vertex link is not one simple cycle'):v.prove_closed(n*n-1,edges(merged),merged)

    def test_flat_zero_volume_degenerate_and_coincident(self):
        flat=((0,0,0),(2,0,0),(2,2,0),(0,2,0))
        collinear=((0,0,0),(2,0,0),(4,0,0),(0,0,2))
        for p,reason in ((flat,'Flat, nonconvex'),(collinear,'Degenerate'),((TETRA[0],TETRA[0],*TETRA[2:]),'Coincident')):
            with self.subTest(reason=reason),self.assertRaisesRegex(ValueError,reason):result(p,TF)

    def test_crossed_base_nonplanar_or_nonsquare_convex_refused(self):
        bow=(PYRAMID[0],PYRAMID[2],PYRAMID[1],*PYRAMID[3:])
        warped=(*PYRAMID[:2],(32,32,5),*PYRAMID[3:])
        non_square=((8,8,4),(32,8,4),(32,24,4),(8,24,4),(20,16,13))
        concave=((8,8,4),(32,8,4),(12,12,4),(8,32,4),(20,20,13))
        for p in (bow,warped,non_square,concave):
            with self.subTest(p=p),self.assertRaisesRegex(ValueError,'Flat, nonconvex|Inconsistent global|square base'):result(p,PF)
        # Valid non-square rectangular pyramid remains out of narrow scope.
        with self.assertRaisesRegex(ValueError,'square base'):result(non_square,PF)

    def test_nondyadic_center_reference_and_tiny_input_refused(self):
        # Exact f32 original coordinates but nonrepresentable resulting tetra
        # centroid; another true exact dyadic pyramid center has non-dyadic R.
        near=(*TETRA[:3],(2+2.**-22,0,4));pyramid=(*PYRAMID[:4],(20,20,5))
        for ver in VERSIONS:
            with self.assertRaisesRegex(ValueError,'mathematical center is not exact'):result(near,TF,ver)
            with self.assertRaisesRegex(ValueError,'mathematical reference is not exact'):result(pyramid,PF,ver)
        p=tuple(tuple(x*2.**-40 for x in row)for row in TETRA)
        with self.assertRaisesRegex(ValueError,'bounds'):result(p,TF)

    def test_actual_convex_geometry_f32_source_order_and_fma_counterexamples(self):
        # All three are genuine convex original shells with exact rational
        # centers; source order/precision, not topology, prevents admission.
        moment=((-4,96,-97),(-46,-22,62),(21,-90,93),(-35,-92,-22))
        fused=((32,-110,-45),(80,-110,-45),(80,-62,-45),(32,-62,-45),(56,-86,135))
        final=((70,-6,-28),(76,-6,-28),(76,0,-28),(70,0,-28),(73,-3,71))
        for p,f,err in ((moment,TF,'moment product is not exact'),(fused,PF,'final multiply-add rounding disagreement'),
                        (final,PF,'source-order center differs from mathematical center')):
            shell=v.prove_shell(p,edges(f),f);_,c=v.mathematical_center(shell)
            self.assertTrue(all(v.r32(q)==q for q in c))
            for ver in VERSIONS:
                with self.subTest(err=err,ver=ver),self.assertRaisesRegex(ValueError,err):result(p,f,ver)

    def test_centered_noop_and_exact_origin_compensation(self):
        p=tuple(tuple(x-c for x,c in zip(row,(3,1,1)))for row in TETRA)
        for ver in VERSIONS:
            self.assertEqual(result(p,TF,ver).center,(0.,0.,0.))
            with self.assertRaisesRegex(ValueError,'already centered'):v.volume_plan(p,edges(TF),TF,ORIGIN,ver)
            with self.assertRaisesRegex(ValueError,'origin compensation is not exactly representable'):v.volume_plan(PYRAMID,edges(PF),PF,(2.**-30,-5,2),ver)

    def test_spatial_signed_zero_nonfinite_and_version_refused(self):
        for x,reason in ((-0.,'Negative-zero'),(float('nan'),'out of bounds'),(float('inf'),'out of bounds'),(1001.,'out of bounds'),(1+2.**-25,'not exact binary32')):
            p=((x,0,0),*TETRA[1:]);self.assertNotIn('bpy',sys.modules)
            with self.assertRaisesRegex(ValueError,reason):result(p,TF)
        for ver in ((4,3,3),(4.,3,2),(5,3,True),None,'5.3.1'):
            with self.assertRaisesRegex(ValueError,'Unsupported Blender runtime'):result(TETRA,TF,ver)


if __name__=='__main__':unittest.main(verbosity=2)

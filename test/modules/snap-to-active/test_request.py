import importlib.util
from pathlib import Path
import unittest
from types import SimpleNamespace
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('snap_to_active',ROOT/'server/modules/snap-to-active/object_snap_to_active.py')
leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf)

class RequestTests(unittest.TestCase):
    def test_exact_request(self):
        base={'target':leaf.TARGET,'objects':['A','B'],'active':'B'}
        self.assertEqual(leaf.request(base),(('A','B'),'B'))
        self.assertEqual(len(leaf.request({**base,'objects':['B']+[str(i) for i in range(63)]})[0]),64)
        for bad in ({'objects':['A']},{'objects':['A','A','B']},{'objects':['A',True]},{'active':'X'},
                    {'objects':['B']+[str(i) for i in range(64)]},{'anchor':[0,0,0]},{'pivot':'CURSOR'},
                    {'cursor':[0,0,0]},{'target':'OBJECT_SELECTION_TO_CURSOR'},{'objects':('A','B')},
                    {'objects':['A','B'+'x'*256]},{'active':False}):
            with self.subTest(bad=bad),self.assertRaises(ValueError):
                leaf.request({**base,**bad})
    def test_exact_utf16_control_and_surrogate_contract(self):
        def req(n):
            return {'target':leaf.TARGET,'objects':[n,'B'],'active':n}
        self.assertEqual(leaf.request(req('字'*256))[0][0],'字'*256)
        self.assertEqual(leaf.request(req('𐀀'*128))[0][0],'𐀀'*128)
        for bad in ('𐀀'*129,'a'*257,'a\0','a\x1f','a\x7f','a\x9f','a\ud800','a\udfff',''):
            with self.subTest(bad=repr(bad)),self.assertRaises(ValueError):
                leaf.request(req(bad))
    def test_original_base_order_exact_evaluated_identity_mapping(self):
        # Deliberately differ browser, evaluated and original Base orders.
        def ob(n,p):return SimpleNamespace(name=n,as_pointer=lambda:p)
        a,b,c,d=ob('A',1),ob('B',2),ob('C',3),ob('D',4)
        context=SimpleNamespace(view_layer=SimpleNamespace(objects=[a,d,b,c]))
        raw=[(30,0,0),(10,0,0),(20,0,0)]
        with patch.object(leaf._w,'evaluated_origins',return_value=([c,a,b],raw)):
            ordered,coords=leaf.ordered_origins(context,[b,c,a])
            self.assertEqual(ordered,[a,b,c]);self.assertEqual(coords,[raw[1],raw[2],raw[0]])
        for invalid in (([c,a,a],raw),([c,a,d],raw),([c,a],raw[:2])):
            with self.subTest(invalid=invalid),patch.object(leaf._w,'evaluated_origins',return_value=invalid),self.assertRaisesRegex(ValueError,'original Base order'):
                leaf.ordered_origins(context,[b,c,a])
        context.view_layer.objects=[a,d,c]
        with patch.object(leaf._w,'evaluated_origins',return_value=([c,a,b],raw)),self.assertRaisesRegex(ValueError,'original Base order'):
            leaf.ordered_origins(context,[b,c,a])
    def test_gate_strict(self):
        for enabled in (None,False,0,1,'1'):
            with self.assertRaisesRegex(ValueError,'draft disabled'):
                leaf.apply(None,None,None,enabled=enabled)
    def test_arithmetic_ordinary_and_zero_members(self):
        q,t,changed=leaf.native_targets([(-5,1,0),(10,-2,5),(10,-2,5)],2)
        self.assertEqual(q,[(10,-2,5)]*3)
        self.assertEqual(t,(10,-2,5));self.assertEqual(changed,(0,))
    def test_fractional_native_source_formula_not_direct_assignment(self):
        o=[(900,0,0),(-900,0,0),(.00018,0,0),(.2,0,0)]
        q,t,changed=leaf.native_targets(o,2)
        self.assertEqual([leaf.bits((a[0],))[0].hex() for a in q],
                         ['00004039','00004039','62be3c39','00c03c39'])
        self.assertEqual(changed,(0,1,3));self.assertEqual(leaf.bits(t),leaf.bits(q[2]))
        qr,tr,cr=leaf.native_targets(list(reversed(o)),1)
        self.assertEqual(list(reversed(qr)),q);self.assertEqual(tr,t)
        self.assertEqual(cr,(0,2,3))
    def test_exact_active_and_noop_refusals(self):
        for o,k,reason in (
            ([(1,2,3),(1,2,3)],0,'already at active'),
            ([(0.,0.,0.),(-0.,0.,0.)],1,'signed-zero'),
            ([(1.,0.,0.),(2.**-140,0.,0.)],1,'Subnormal'),
            ([(1.,0.,0.),(1001.,0.,0.)],1,'coordinate'),
            ([(1.,0.,0.),(0.,0.,float('nan'))],1,'coordinate'),
            ([(1.,0.,0.),(0.,0.,0.)],2,'anchor/order'),
            ([(1.,0.,0.),(0.,0.)],1,'origin'),
            ([(1.,0.,0.),(0.,0.,0.)],True,'anchor/order')):
            with self.subTest(o=o,k=k),self.assertRaisesRegex(ValueError,reason):
                leaf.native_targets(o,k)
    def test_signed_nonanchor_and_mixed_numeric(self):
        q,t,changed=leaf.native_targets([(1.,0.,0.),(-0.,1.,2.),(0.,1.,2.)],2)
        self.assertEqual(changed,(0,))
        self.assertEqual(leaf.bits(q[1]),leaf.bits(t))
        self.assertNotEqual(leaf.bits((-0.,1.,2.)),leaf.bits(q[1]))
    def test_all_five_known_raw_pivots(self):
        self.assertEqual(leaf.PIVOTS,{'MEDIAN_POINT','BOUNDING_BOX_CENTER','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','CURSOR'})
        for p in leaf.PIVOTS:leaf.require_supported_settings(p,(False,False,False))
        for p,flags in [('CURSOR',(0,False,False)),('CURSOR',[False,False,False]),('CURSOR',(False,True,False)),('unknown',(False,False,False)),(None,(False,False,False))]:
            with self.subTest(p=p,flags=flags),self.assertRaises(ValueError):leaf.require_supported_settings(p,flags)
    def test_64_members_not_65(self):
        o=[(float(i),0,0) for i in range(64)]
        q,t,c=leaf.native_targets(o,63)
        self.assertEqual(t,(63.,0.,0.));self.assertEqual(c,tuple(range(63)))
        self.assertEqual(q,[t]*64)
        with self.assertRaisesRegex(ValueError,'anchor/order'):leaf.native_targets(o+[(64.,0.,0.)],63)

if __name__=='__main__':unittest.main()

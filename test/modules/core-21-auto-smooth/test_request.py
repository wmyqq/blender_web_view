import hashlib
import ast,json
import importlib.util
from pathlib import Path
import tempfile
from types import SimpleNamespace as NS
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[3]
spec=importlib.util.spec_from_file_location('auto_smooth',ROOT/'server/modules/core-21-auto-smooth/object_auto_smooth.py')
leaf=importlib.util.module_from_spec(spec);spec.loader.exec_module(leaf)

class ID:
    def __init__(self,**kw):self.__dict__.update(kw)


class PureTests(unittest.TestCase):
    def test_exact_angle_request(self):
        def data(deg):return {'mode':'OBJECT','selected':['A'],'angleDegrees':deg}
        for v,bits in [(0,'00000000'),(30,'920a063f'),(90,'db0fc93f'),(180,'db0f4940')]:
            self.assertEqual(leaf.angle_bits(leaf.request('A',data(v))[1]),bits)
        for v in (False,True,-0.,-1,180.000001,float('inf'),float('nan'),10**1000,'30',None):
            with self.subTest(value=str(v)[:24]),self.assertRaises(ValueError):leaf.request('A',data(v))
        for d in ({**data(30),'assetPath':'x'},{**data(30),'ignoreSharpness':True},{**data(30),'selected':['A','B']},
                  {**data(30),'mode':'EDIT'},{'mode':'OBJECT','selected':['A']}):
            with self.assertRaises(ValueError):leaf.request('A',d)
    def test_names(self):
        for n in ('A\0','A\x7f','\ud800','𐀀'*129,''):
            with self.assertRaises(ValueError):leaf.request(n,{'mode':'OBJECT','selected':[n],'angleDegrees':30})
    def test_default_off(self):
        for enabled in (None,1,False,'1'):
            with self.assertRaisesRegex(ValueError,'draft disabled'):
                leaf.apply(None,None,None,editable=None,selectable=True,limit=1,enabled=enabled)
    def test_stock_path_and_hash_version_guard(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);exe=root/'blender';exe.touch()
            data=root/'5.3/datafiles';asset=data/leaf.ASSET_REL;asset.parent.mkdir(parents=True);asset.write_bytes(b'stock')
            bpy=NS(app=NS(version=leaf.VERSION,build_hash=leaf.BUILD_HASH,binary_path=str(exe)),
                   utils=NS(system_resource=lambda _:str(data)))
            with patch.object(leaf,'ASSET_SIZE',5),patch.object(leaf,'ASSET_SHA',hashlib.sha256(b'stock').hexdigest()):
                self.assertEqual(leaf.stock_asset(bpy),asset)
                asset.write_bytes(b'other')
                with self.assertRaisesRegex(ValueError,'hash mismatch'):leaf.stock_asset(bpy)
                asset.write_bytes(b'stock');bpy.utils.system_resource=lambda _:str(root)
                with self.assertRaisesRegex(ValueError,'path mismatch'):leaf.stock_asset(bpy)
            bpy.app.version=(4,3,2)
            with self.assertRaisesRegex(ValueError,'4.3 unsupported'):leaf.stock_asset(bpy)
            bpy.app.version=leaf.VERSION;bpy.app.build_hash=b'Unknown'
            with self.assertRaisesRegex(ValueError,'requires exact official'):leaf.stock_asset(bpy)
    def test_packed_bytes_exact_guard(self):
        data=b'packed archive';lib=NS(packed_file=NS(size=len(data),data=data))
        self.assertEqual(leaf.packed_witness(lib),{'size':len(data),'sha256':hashlib.sha256(data).hexdigest()})
        for p in (None,NS(size=2,data=b'x'),NS(size=0,data=b''),NS(size=3,data='abc'),NS(size=leaf.MAX_PACK+1,data=b'x')):
            with self.assertRaises(ValueError):leaf.packed_witness(NS(packed_file=p))
    def archive_fixture(self,path):
        common=dict(is_missing=False,override_library=None,users=1,parent=None,packed_file=None,filepath=str(path))
        parent=ID(**common,is_archive=False,archive_parent_library=None)
        child=ID(**common,is_archive=True,archive_parent_library=parent,archive_libraries=[])
        parent.archive_libraries=[child]
        group=ID(library=child,library_weak_reference=None,is_linked_packed=True,is_missing=False,
                 override_library=None,is_editable=False,is_runtime_data=False,is_evaluated=False,
                 is_embedded_data=False,users=1)
        bpy=NS(data=NS(libraries=[parent,child]),path=NS(abspath=lambda p:p))
        return bpy,group,parent,child
    def test_native_archive_linked_id_exact_encoding(self):
        with tempfile.TemporaryDirectory()as d:
            stock=(Path(d)/'stock.blend').resolve()
            bpy,g,p,c=self.archive_fixture(stock)
            self.assertEqual(leaf.stock_library(bpy,g,stock),
                             {'assetSha256':leaf.ASSET_SHA,'kind':'NATIVE_ARCHIVE_LINKED_ID','linkedPacked':True})
            # No ordinary linked/weakref, missing group, direct blob fallback,
            # or extra archive/data dependency.
            cases=[
                ('group regular',lambda b,g,p,c:setattr(g,'library',p)),
                ('not packed',lambda b,g,p,c:setattr(g,'is_linked_packed',False)),
                ('numeric flag',lambda b,g,p,c:setattr(g,'is_linked_packed',1)),
                ('missing group',lambda b,g,p,c:setattr(g,'is_missing',True)),
                ('editable',lambda b,g,p,c:setattr(g,'is_editable',True)),
                ('weakref',lambda b,g,p,c:setattr(g,'library_weak_reference',object())),
                ('override',lambda b,g,p,c:setattr(g,'override_library',object())),
                ('runtime',lambda b,g,p,c:setattr(g,'is_runtime_data',True)),
                ('evaluated',lambda b,g,p,c:setattr(g,'is_evaluated',True)),
                ('embedded',lambda b,g,p,c:setattr(g,'is_embedded_data',True)),
                ('multi user',lambda b,g,p,c:setattr(g,'users',2)),
                ('child regular',lambda b,g,p,c:setattr(c,'is_archive',False)),
                ('no parent',lambda b,g,p,c:setattr(c,'archive_parent_library',None)),
                ('parent archive',lambda b,g,p,c:setattr(p,'is_archive',True)),
                ('parent link',lambda b,g,p,c:setattr(p,'parent',c)),
                ('child link',lambda b,g,p,c:setattr(c,'parent',p)),
                ('missing archive',lambda b,g,p,c:setattr(c,'is_missing',True)),
                ('wrong parent override',lambda b,g,p,c:setattr(p,'override_library',object())),
                ('duplicate child',lambda b,g,p,c:setattr(p,'archive_libraries',[c,c])),
                ('wrong child',lambda b,g,p,c:setattr(p,'archive_libraries',[p])),
                ('nested child',lambda b,g,p,c:setattr(c,'archive_libraries',[p])),
                ('extra library',lambda b,g,p,c:b.data.libraries.append(object())),
                ('missing library',lambda b,g,p,c:b.data.libraries.pop()),
                ('wrong path parent',lambda b,g,p,c:setattr(p,'filepath',str(stock)+'x')),
                ('wrong path child',lambda b,g,p,c:setattr(c,'filepath',str(stock)+'x')),
                ('ordinary PackedFile',lambda b,g,p,c:setattr(p,'packed_file',NS(size=1,data=b'x'))),
                ('child PackedFile',lambda b,g,p,c:setattr(c,'packed_file',NS(size=1,data=b'x')))]
            for label,mutate in cases:
                with self.subTest(label=label):
                    bpy,g,p,c=self.archive_fixture(stock);mutate(bpy,g,p,c)
                    with self.assertRaises(ValueError):leaf.stock_library(bpy,g,stock)
    def graph_fixture(self):
        sockets=[NS(item_type='SOCKET',in_out=d,identifier=i,socket_type=t,name=n) for d,i,t,n in OBSERVED['sockets']]
        nodes=[NS(name=n,bl_idname=t)for n,t in OBSERVED['nodes']]
        index={n.name:n for n in nodes}
        links=[NS(from_node=index[a],from_socket=NS(identifier=b),to_node=index[c],to_socket=NS(identifier=d))
               for a,b,c,d in OBSERVED['links']]
        return NS(name=OBSERVED['name'],bl_idname=OBSERVED['type'],interface=NS(items_tree=sockets),nodes=nodes,links=links)
    def test_exact_native_structure_digest(self):
        g=self.graph_fixture()
        self.assertEqual(leaf.graph_structure(g),leaf.STOCK_STRUCTURE_SHA)
        for mutate in (lambda x:setattr(x,'name','clone'),lambda x:x.nodes.pop(),
                       lambda x:setattr(x.nodes[0],'bl_idname','GeometryNodeUnknown'),
                       lambda x:x.links.pop(),lambda x:setattr(x.links[0].from_socket,'identifier','Unsigned Angle2'),
                       lambda x:setattr(x.interface.items_tree[2],'socket_type','NodeSocketBool'),
                       lambda x:x.nodes.reverse(),lambda x:x.interface.items_tree.reverse()):
            g=self.graph_fixture();mutate(g)
            with self.assertRaisesRegex(ValueError,'structural identity'):leaf.graph_structure(g)
    def material_fixture(self):
        def mat(ptr,evaluated=False,original=None):
            v=ID(bl_rna=NS(identifier='Material'),as_pointer=lambda:ptr,
                 is_evaluated=evaluated,is_runtime_data=evaluated,is_missing=False,is_editable=not evaluated,
                 library=None,override_library=None,name_full='same display name')
            v.original=original if original is not None else v
            return v
        a=mat(1);b=mat(2);ea=mat(11,True,a);eb=mat(12,True,b)
        return a,b,ea,eb

    def test_evaluated_material_exact_same_slot_identity(self):
        a,b,ea,eb=self.material_fixture()
        self.assertEqual(leaf.material_slot_identity(a,ea),1)
        self.assertEqual(leaf.material_slot_identity(b,eb),2)
        self.assertIsNone(leaf.material_slot_identity(None,None))
        # Display names deliberately identical; only exact actual source
        # original pointer at same slot is admissible.
        for x,y in ((a,eb),(b,ea),(a,b),(a,a),(a,None),(None,ea)):
            with self.subTest(pair=(x,y)),self.assertRaises(ValueError):leaf.material_slot_identity(x,y)
        tamper=[
            lambda a,b,e:setattr(e,'is_evaluated',False),
            lambda a,b,e:setattr(e,'is_evaluated',1),
            lambda a,b,e:setattr(e,'original',b),
            lambda a,b,e:setattr(e,'as_pointer',a.as_pointer),
            lambda a,b,e:setattr(e,'is_missing',True),
            lambda a,b,e:setattr(e,'library',object()),
            lambda a,b,e:setattr(e,'override_library',object()),
            lambda a,b,e:setattr(a,'is_evaluated',True),
            lambda a,b,e:setattr(a,'is_runtime_data',True),
            lambda a,b,e:setattr(a,'is_editable',False),
            lambda a,b,e:setattr(a,'library',object()),
            lambda a,b,e:setattr(a,'override_library',object()),
            lambda a,b,e:setattr(a,'original',b),
            lambda a,b,e:setattr(a,'is_missing',True),
            lambda a,b,e:setattr(e.bl_rna,'identifier','OtherID')]
        for i,f in enumerate(tamper):
            a,b,e,_=self.material_fixture();f(a,b,e)
            with self.subTest(tamper=i),self.assertRaises(ValueError):leaf.material_slot_identity(a,e)

    def test_exact_eval_geometry_slot_order_and_raw_bits(self):
        a,b,ea,eb=self.material_fixture()
        def mesh(mats,x=0.,uv=0.,index=0):
            return NS(vertices=[NS(co=(x,1.,2.))],edges=[],polygons=[NS(vertices=(0,1,2),material_index=index)],
                      loops=[NS(vertex_index=0,edge_index=0)],materials=mats,
                      uv_layers=[NS(name='UV',uv=[NS(vector=(uv,1.))])])
        source=mesh([a,b,None])
        self.assertEqual(leaf.exact_evaluated_geometry(source,mesh([ea,eb,None])),(1,2,None))
        for malformed in (mesh([eb,ea,None]),mesh([ea,eb]),mesh([ea,None,None]),
                          mesh([ea,eb,None],x=-0.),mesh([ea,eb,None],uv=-0.),
                          mesh([ea,eb,None],index=1)):
            with self.subTest(malformed=malformed),self.assertRaises(ValueError):
                leaf.exact_evaluated_geometry(source,malformed)

    def test_covered_native_values_exact_scalar_bits(self):
        self.assertTrue(leaf.exact_typed({'a':(0.,1,True),'b':b'x'},{'b':b'x','a':(0.,1,True)}))
        for a,b in ((0.,-0.),(1,True),((0.,),(-0.,)),({'x':(1.,0.)},{'x':(1.,-0.)}),
                    ([1],(1,)),(1.,1)):
            self.assertFalse(leaf.exact_typed(a,b))
        with self.assertRaises(ValueError):leaf.typed_value(float('nan'))
        with self.assertRaises(ValueError):leaf.typed_value(object())
        a,b,ea,eb=self.material_fixture()
        self.assertTrue(leaf.exact_typed((a,0.),(a,0.)))
        self.assertFalse(leaf.exact_typed((a,0.),(b,0.)))

    def test_expanded_raw_audit_no_numeric_approximation(self):
        # Exercise independent comparator's classification helpers without
        # importing/executing its actual native CLI or bpy fixture.
        path=Path(__file__).with_name('compare-native.py')
        tree=ast.parse(path.read_text())
        selected=[n for n in tree.body if isinstance(n,ast.FunctionDef)
                  and n.name in ('exact','negative_zero_count','signed_zero_only')]
        mod=ast.Module(body=selected,type_ignores=[])
        env={'json':json,'NEG_ZERO':'0000000000000080','POS_ZERO':'0000000000000000'}
        exec(compile(mod,str(path),'exec'),env)
        neg=['f64','0000000000000080'];pos=['f64','0000000000000000']
        other=['f64','000000000000f03f']
        self.assertEqual(env['negative_zero_count']({'a':[neg,neg,pos]}),2)
        self.assertEqual(env['signed_zero_only']({'a':[neg,other]},{'a':[pos,other]}),(True,1))
        self.assertEqual(env['signed_zero_only']({'a':neg},{'a':other}),(False,0))
        self.assertEqual(env['signed_zero_only']({'a':neg},{'b':pos}),(False,0))
        self.assertEqual(env['signed_zero_only'](neg,neg),(True,0))

    def test_raw_graph_resource_refusal(self):
        for v in (object(),float('nan'),[1,2],{'node':'pointer'}):
            with self.assertRaises(ValueError):leaf.raw_value(v)
        self.assertEqual(leaf.raw_value(True),True)
        self.assertEqual(leaf.raw_value('COMPARE'),'COMPARE')


# Independent actual observed native graph structure from absent-source reopens.
# These constants are test fixture evidence, not a reconstructed node graph.
OBSERVED = {'links': [['Edge Angle', 'Unsigned Angle', 'Compare', 'A'], ['Set Shade Smooth.001', 'Geometry', 'Group Output', 'Output_2'], ['Group Input.001', 'Input_1', 'Compare', 'B'], ['Compare', 'Result', 'Boolean Math.001', 'Boolean'], ['Group Input', 'Input_0', 'Set Shade Smooth', 'Geometry'], ['Set Shade Smooth', 'Geometry', 'Set Shade Smooth.001', 'Geometry'], ['Boolean Math.001', 'Boolean', 'Set Shade Smooth', 'Shade Smooth'], ['Group Input.002', 'Socket_1', 'Boolean Math', 'Boolean_001'], ['Is Edge Smooth', 'Smooth', 'Boolean Math', 'Boolean'], ['Boolean Math', 'Boolean', 'Set Shade Smooth', 'Selection'], ['Group Input.003', 'Socket_1', 'Boolean Math.002', 'Boolean_001'], ['Is Shade Smooth', 'Smooth', 'Boolean Math.002', 'Boolean'], ['Boolean Math.002', 'Boolean', 'Boolean Math.001', 'Boolean_001']], 'name': 'Smooth by Angle', 'nodes': [['Set Shade Smooth', 'GeometryNodeSetShadeSmooth'], ['Set Shade Smooth.001', 'GeometryNodeSetShadeSmooth'], ['Group Output', 'NodeGroupOutput'], ['Edge Angle', 'GeometryNodeInputMeshEdgeAngle'], ['Group Input', 'NodeGroupInput'], ['Is Edge Smooth', 'GeometryNodeInputEdgeSmooth'], ['Is Shade Smooth', 'GeometryNodeInputShadeSmooth'], ['Compare', 'FunctionNodeCompare'], ['Boolean Math.001', 'FunctionNodeBooleanMath'], ['Group Input.001', 'NodeGroupInput'], ['Group Input.002', 'NodeGroupInput'], ['Boolean Math', 'FunctionNodeBooleanMath'], ['Boolean Math.002', 'FunctionNodeBooleanMath'], ['Group Input.003', 'NodeGroupInput']], 'sockets': [['OUTPUT', 'Output_2', 'NodeSocketGeometry', 'Mesh'], ['INPUT', 'Input_0', 'NodeSocketGeometry', 'Mesh'], ['INPUT', 'Input_1', 'NodeSocketFloat', 'Angle'], ['INPUT', 'Socket_1', 'NodeSocketBool', 'Ignore Sharpness']], 'type': 'GeometryNodeTree'}

if __name__=="__main__":unittest.main()

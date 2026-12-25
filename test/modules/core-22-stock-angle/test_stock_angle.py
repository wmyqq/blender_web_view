"""Pure credential/schema/commit flow tests; NO bpy/native launch."""
import copy
import math
import struct
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules'/p)for p in ('core-22-stock-angle','core-21-auto-smooth','geometry-origin','snap-keep-offset','core-object-delete')]
import stock_angle_worker_adapter as a
NS=types.SimpleNamespace
ON={'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1','MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE':'1'}
F32MAX=struct.unpack('<f',bytes.fromhex('ffff7f7f'))[0]
PI=struct.unpack('<f',struct.pack('<f',math.pi))[0]


class Props(dict):
    def __iter__(self):return iter(self.values())


def sock(kind='FLOAT'):
    p=NS(identifier='value',type=kind,is_array=False,is_readonly=False,subtype='ANGLE',unit='ROTATION',
         hard_min=-F32MAX,hard_max=F32MAX,soft_min=0.,soft_max=PI)
    name=NS(identifier='name',type='STRING',subtype='NONE',is_readonly=True,as_pointer=lambda:101)
    base=NS(identifier='PropertyGroup',properties=Props(name=name))
    enum=NS(identifier='type',type='ENUM',subtype='NONE',is_readonly=False,is_enum_flag=False,
            enum_items=[NS(identifier=x)for x in (('VALUE','ATTRIBUTE','LAYER')if kind=='BOOLEAN'else('VALUE','ATTRIBUTE'))])
    attr=NS(identifier='attribute_name',type='STRING',subtype='NONE',is_readonly=False)
    row=NS(type='VALUE',attribute_name='',value=0. if kind=='FLOAT' else False,name='',
           is_property_readonly=lambda k:k=='name',
           bl_rna=NS(base=base,properties=Props(value=p,type=enum,attribute_name=attr,name=name)))
    if kind=='BOOLEAN':
        row.layer_name=''
        row.bl_rna.properties['layer_name']=NS(identifier='layer_name',type='STRING',subtype='NONE',is_readonly=False)
    return row,p


class TestAngle(unittest.TestCase):
    def test_gate(self):
        for env in ({},{'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH_ANGLE':'1'},
                    {'MODELER_ENABLE_DRAFT_OBJECT_AUTO_SMOOTH':'1'},
                    {**ON,'MODELER_DISABLE_OBJECT_AUTO_SMOOTH':'1'},{**ON,'MODELER_DISABLE_OBJECT_AUTO_SMOOTH_ANGLE':'1'}):
            self.assertFalse(a.enabled(env))
            with self.assertRaisesRegex(ValueError,'disabled'):a.preflight(None,None,None,None,env)
        self.assertTrue(a.enabled(ON))

    def test_native_schema_mock(self):
        row,p=sock()
        self.assertEqual(a.scalar_schema(row,'FLOAT'),{'type':'FLOAT','isArray':False,'readonly':False,'mode':'VALUE',
                         'attributeName':'','subtype':'ANGLE','unit':'ROTATION','hardMinBits':'ffff7fff',
                         'hardMaxBits':'ffff7f7f','softMinBits':'00000000','softMaxBits':'db0f4940'})
        for target,k,v in [('row','type','ATTRIBUTE'),('row','attribute_name','latent'),('row','value',-0.),
                           ('row','value',181.),('row','value',float('nan')),('row','value',True),
                           ('prop','is_array',True),('prop','is_readonly',True),('prop','subtype','NONE'),
                           ('prop','unit','NONE'),('prop','type','INT'),('prop','hard_min',1.),
                           ('prop','soft_max',0.),('prop','hard_max',0.),
                           ('row','is_property_readonly',lambda _:True)]:
            row,p=sock();setattr(row if target=='row' else p,k,v)
            with self.subTest(target=target,key=k),self.assertRaises(ValueError):a.scalar_schema(row,'FLOAT')
        row,p=sock();row.bl_rna.properties['unknown']=NS(identifier='unknown')
        with self.assertRaises(ValueError):a.scalar_schema(row,'FLOAT')
        row,p=sock('BOOLEAN');self.assertEqual(a.scalar_schema(row,'BOOLEAN')['type'],'BOOLEAN')
        for value in (True,0,1,None):
            row,p=sock('BOOLEAN');row.value=value
            with self.assertRaises(ValueError):a.scalar_schema(row,'BOOLEAN')

    def test_exact_bool_layer_and_geometry_fallback(self):
        row,_=sock('BOOLEAN')
        self.assertTrue(a.scalar_schema(row,'BOOLEAN'))
        for mutate in (
            lambda x:setattr(x,'layer_name','latent'),
            lambda x:setattr(x,'layer_name',False),
            lambda x:setattr(x,'type','LAYER'),
            lambda x:setattr(x.bl_rna.properties['layer_name'],'is_readonly',True),
            lambda x:setattr(x.bl_rna.properties['layer_name'],'type','INT'),
            lambda x:x.bl_rna.properties.pop('layer_name'),
            lambda x:x.bl_rna.properties['type'].enum_items.pop(),
            lambda x:x.bl_rna.properties.__setitem__('other',NS(identifier='other')),
        ):
            row,_=sock('BOOLEAN');mutate(row)
            with self.assertRaises(ValueError):a.scalar_schema(row,'BOOLEAN')
        row,_=sock();del row.bl_rna.properties['value'];del row.bl_rna.properties['attribute_name']
        row.type='FALLBACK';enum=row.bl_rna.properties['type'];enum.enum_items=[NS(identifier='FALLBACK')]
        self.assertEqual(a.geometry_schema(row)['value'],'FALLBACK')
        row.type='VALUE'
        with self.assertRaises(ValueError):a.geometry_schema(row)
        row.type='FALLBACK';enum.enum_items.append(NS(identifier='VALUE'))
        with self.assertRaises(ValueError):a.geometry_schema(row)
        class Stored:
            def __init__(self):self.values={'type':0}
            def keys(self):return self.values.keys()
            def __getitem__(self,k):return self.values[k]
        g=Stored();self.assertEqual(a.socket_storage(g,{'type'},raw_values={'type':0}),{'type':0})
        for bad in (False,1,'0'):
            g.values['type']=bad
            with self.assertRaisesRegex(ValueError,'storage value/type'):a.socket_storage(g,{'type'},raw_values={'type':0})
        g.values['type']=0
        g.values['unexpected']='latent'
        with self.assertRaisesRegex(ValueError,'storage key'):a.socket_storage(g,{'type'})

    def test_inherited_name_exact_declaration_and_storage(self):
        row,_=sock()
        self.assertEqual(a.inherited_name(row),'')
        self.assertEqual(a.field_ids(row),{'value','type','attribute_name'})
        row.name='native stored name'
        self.assertEqual(a.inherited_name(row),'native stored name')
        for mutate in (
            lambda x:setattr(x.bl_rna.base,'identifier','DifferentGroup'),
            lambda x:x.bl_rna.properties.__setitem__('name',NS(identifier='name',type='STRING',subtype='NONE',is_readonly=True,as_pointer=lambda:202)),
            lambda x:setattr(x.bl_rna.properties['name'],'is_readonly',False),
            lambda x:setattr(x.bl_rna.properties['name'],'type','INT'),
            lambda x:setattr(x.bl_rna.properties['name'],'subtype','FILE_PATH'),
            lambda x:setattr(x,'is_property_readonly',lambda _:False),
            lambda x:setattr(x,'name',123),
        ):
            row,_=sock();mutate(row)
            with self.assertRaises(ValueError):a.field_ids(row)
        class Stored:
            def keys(self):return ['name','value']
            def __getitem__(self,k):return {'name':'stored','value':1.}[k]
        self.assertEqual(a.raw_custom(Stored(),omit=('value',)),{'name':'stored'})

    def test_exact_top_level_system_only_schema(self):
        def unavailable():raise TypeError("bpy_struct.keys(): this type doesn't support IDProperties")
        ob=NS(as_pointer=lambda:101)
        props=NS(id_data=ob,path_from_id=lambda:'modifiers["Smooth by Angle"].properties',keys=unavailable,
                 bl_rna=NS(identifier='GeometryNodesModifierInterface',
                           base=NS(identifier='NodesModifierProperties',base=None),
                           properties=Props(**{k:NS(identifier=k,type='POINTER')for k in ('inputs','outputs','panels')})))
        mod=NS(keys=unavailable,bl_rna=NS(identifier='NodesModifier',base=NS(identifier='Modifier',base=None)))
        actual=a.top_properties_schema(ob,mod,props)
        self.assertEqual(actual['systemRootUserStorage'],'NATIVE_USER_IDPROPERTIES_UNAVAILABLE')
        for row in (props,mod):
            row.keys=lambda:[]
            with self.assertRaisesRegex(ValueError,'accessible'):a.top_properties_schema(ob,mod,props)
            row.keys=unavailable
        props.bl_rna.base.identifier='PropertyGroup'
        with self.assertRaisesRegex(ValueError,'top-level'):a.top_properties_schema(ob,mod,props)
        props.bl_rna.base.identifier='NodesModifierProperties'
        props.bl_rna.properties['name']=NS(identifier='name',type='STRING')
        with self.assertRaisesRegex(ValueError,'inventory'):a.top_properties_schema(ob,mod,props)
        del props.bl_rna.properties['name'];props.bl_rna.properties['inputs'].type='STRING'
        with self.assertRaisesRegex(ValueError,'pointer'):a.top_properties_schema(ob,mod,props)
        props.bl_rna.properties['inputs'].type='POINTER'
        def unexpected():raise TypeError('other failure')
        props.keys=unexpected
        with self.assertRaisesRegex(ValueError,'storage access'):a.top_properties_schema(ob,mod,props)

    def test_command_bits_and_nop(self):
        before={'stock':{'angleBits':'920a063f'},'context':{},'protectedDigest':'digest','inputSchema':{}}
        bpy=NS(app=NS(version=(5,3,1),build_hash=b'6dba84d904e6'))
        kw={'editable':None,'selectable':True,'limit':30000}
        with patch.object(a,'capture',return_value=before):
            for degree in (30,30.000000001):
                with self.assertRaisesRegex(ValueError,'no-op'):
                    a.build_plan(bpy,NS(name='A'),'A',{'mode':'OBJECT','selected':['A'],'angleDegrees':degree},**kw)
            for degree in (True,-0.,-1,181,float('inf'),'30'):
                with self.assertRaises(ValueError):a.build_plan(bpy,NS(name='A'),'A',{'mode':'OBJECT','selected':['A'],'angleDegrees':degree},**kw)
            p,_=a.build_plan(bpy,NS(name='A'),'A',{'mode':'OBJECT','selected':['A'],'angleDegrees':180},**kw)
            self.assertEqual(set(p),a.PLAN_KEYS);self.assertEqual(p['angleBits'],'db0f4940')

    def test_stale_plan_no_assignment_and_single_sole_assignment(self):
        class Socket:
            def __init__(self):self.writes=[]
            @property
            def value(self):return 0.
            @value.setter
            def value(self,v):self.writes.append(v)
        ap=Socket();o=NS(modifiers=[NS(properties=NS(inputs=NS(Input_1=ap)))])
        ticks=[];bpy=NS(context=NS(view_layer=NS(update=lambda:ticks.append('eval'))))
        plan={'angleRadians':PI,'angleBits':'db0f4940'}
        with patch.object(a,'build_plan',return_value=(plan,{})),patch.object(a,'verify_change',return_value=({'verified':True},{})):
            with self.assertRaisesRegex(ValueError,'expired'):
                a.commit_native(bpy,o,'A',{'command':{},'expected':{**plan,'angleRadians':0.}},ON)
            self.assertEqual(ap.writes,[])
            self.assertEqual(a.commit_native(bpy,o,'A',{'command':{},'expected':plan},ON),{'verified':True})
        self.assertEqual(ap.writes,[PI]);self.assertEqual(ticks,['eval'])

    def test_raw_signed_zero_and_derived_only(self):
        before={'stock':{'angleRadians':0.,'angleBits':'00000000','evaluated':{'digest':'a'},'sourceDigest':'source'},
                'state':{},'skin':{'guard':0.},'live':(1,2),'protectedDigest':'protected','context':{},'inputSchema':{}}
        after=copy.deepcopy(before);after['stock'].update(angleRadians=PI,angleBits='db0f4940')
        plan={k:None for k in a.PLAN_KEYS};plan['angleBits']='db0f4940'
        with patch.object(a.core,'same_capture',return_value=True),patch.object(a,'capture',return_value=after):
            self.assertEqual(set(a.verify_change(None,None,plan,before)[0]),a.RECEIPT_KEYS)
            # A real new Angle with equal evaluated result is allowed.
            after['skin']['guard']=-0.
            with self.assertRaisesRegex(ValueError,'protected'):a.verify_change(None,None,plan,before)
            after['skin']['guard']=0.;after['live']=(1,3)
            with self.assertRaises(ValueError):a.verify_change(None,None,plan,before)
            after['live']=(1,2);after['stock']['sourceDigest']='drift'
            with self.assertRaisesRegex(ValueError,'delta'):a.verify_change(None,None,plan,before)


if __name__=='__main__':unittest.main()

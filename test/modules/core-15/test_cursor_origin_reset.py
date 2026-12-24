"""Pure adapter/validation tests. Fake native setter intentionally separate from proof."""
import importlib.util
from pathlib import Path
from types import SimpleNamespace
import unittest

spec=importlib.util.spec_from_file_location('cursor_origin_reset',Path(__file__).parents[3]/'server/modules/core-15/cursor_origin_reset.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
IDENTITY=tuple(tuple(m.IDENTITY[i*4+j] for j in range(4)) for i in range(4))

class Cursor:
    def __init__(self, mode='XYZ', location=(0.,0.,0.), active=None):
        self.rotation_mode=mode
        self.location=location
        self.rotation_euler=(.23,.4,.51)
        self.rotation_quaternion=(.5,.5,.5,.5)
        self.rotation_axis_angle=(.45,1.,0.,0.)
        self.calls=0
        self.effect=None
        if active is not None:setattr(self,m.active_field(mode),active)
    @property
    def matrix(self):
        # Pure witness fixture: a rigid matrix independent of actual mathutils.
        # No rotation correctness is claimed by this fake setter or matrix.
        rows=[list(r) for r in IDENTITY]
        for i,x in enumerate(self.location):rows[i][3]=x
        return rows
    @matrix.setter
    def matrix(self,v):
        assert v==IDENTITY
        self.calls+=1
        self.location=(0.,0.,0.)
        f=m.active_field(self.rotation_mode)
        setattr(self,f,m.CANONICAL[f])
        if self.effect:self.effect()

class Scene:
    library=override_library=None
    is_editable=True
    frame_current=3
    frame_subframe=.25
    tool_settings=SimpleNamespace(transform_pivot_point='MEDIAN_POINT')
    def __init__(self,name,cursor):self.name_full=name;self.cursor=cursor
    def as_pointer(self):return id(self)
class Objects(list):
    active=None
class Layer:
    def __init__(self):self.objects=Objects()
    def as_pointer(self):return id(self)
def fixture(mode='XYZ',loc=(0.,0.,0.),active=None):
    c=Cursor(mode,loc,active);s=Scene('S',c);other=Scene('Other',Cursor())
    ctx=SimpleNamespace(scene=s,view_layer=Layer(),mode='OBJECT')
    return ctx,[s,other],c

class Reset(unittest.TestCase):
    def test_all_modes_canonicalization_through_one_setter_only(self):
        for mode in list(m.EULER_MODES)+['QUATERNION','AXIS_ANGLE']:
            with self.subTest(mode=mode):
                ctx,scenes,c=fixture(mode)
                old=m.pose(c)
                assert m.reset_state(ctx,scenes)['needed'] is True
                meta,_=m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
                self.assertEqual(c.calls,1)
                self.assertEqual(meta['rotationMode'],mode)
                self.assertFalse(meta['needed'])
                for k in m.KEYS:
                    self.assertEqual(getattr(c,k),m.CANONICAL[k] if k==old['field'] else old['raw'][k])
                with self.assertRaisesRegex(ValueError,'已在世界原点'):
                    m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
                self.assertEqual(c.calls,1)
    def test_noncanonical_identity_and_location_only(self):
        for mode,active in [('QUATERNION',(-1.,0.,0.,0.)),('AXIS_ANGLE',(0.,1.,0.,0.)),('XYZ',(0.,0.,0.))]:
            ctx,scenes,c=fixture(mode,(0.,0.,0.) if mode!='XYZ' else (1.,2.,3.),active)
            self.assertTrue(m.reset_state(ctx,scenes)['needed'])
            result,_=m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
            self.assertFalse(result['needed'])
    def test_refuses_bad_inputs_before_setter(self):
        for data in [{},{'target':'ORIGIN'},{'target':m.TARGET,'position':[0,0,0]},None,{'target':[m.TARGET]}]:
            ctx,scenes,c=fixture()
            with self.assertRaises(ValueError):m.apply_reset(ctx,scenes,IDENTITY,data)
            self.assertEqual(c.calls,0)
        for mode,active in [('QUATERNION',(0.,0.,0.,0.)),('AXIS_ANGLE',(1.,0.,0.,0.)),('XYZ',(float('nan'),0.,0.))]:
            ctx,scenes,c=fixture(mode,active=active)
            self.assertIsNone(m.reset_state(ctx,scenes))
            with self.assertRaises(ValueError):m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
            self.assertEqual(c.calls,0)
        ctx,scenes,c=fixture()
        ctx.scene.library=object()
        self.assertIsNone(m.reset_state(ctx,scenes))
        with self.assertRaises(ValueError):m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
        self.assertEqual(c.calls,0)
    def test_postcondition_rejects_dirty_inactive_channel_other_scene_and_context(self):
        for effect in [
            lambda ctx,scenes,c:setattr(c,'rotation_quaternion',(1.,0.,0.,0.)),
            lambda ctx,scenes,c:setattr(scenes[1].cursor,'location',(1.,2.,3.)),
            lambda ctx,scenes,c:setattr(ctx.scene,'frame_current',4),
        ]:
            ctx,scenes,c=fixture();c.effect=lambda:effect(ctx,scenes,c)
            with self.assertRaises(ValueError):m.apply_reset(ctx,scenes,IDENTITY,{'target':m.TARGET})
            self.assertEqual(c.calls,1)
            # Worker owner restores archive; fake intentionally does not implement rollback.

if __name__=='__main__':unittest.main()

"""Pure/mock adapter contract tests. No bpy/Blender or actual native proof."""
import copy
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(ROOT/'server/modules/geometry-origin'),str(ROOT/'server/modules/snap-keep-offset')]
import geometry_origin_worker_adapter as a

class ID:
    def __init__(self,name,kind,users=0):
        self.name_full=self.name=name;self.bl_rna=types.SimpleNamespace(identifier=kind)
        self.library=self.override_library=self.asset_data=self.animation_data=None
        self.is_editable=True;self.use_fake_user=False;self.use_extra_user=False;self.users=users
        self.refs={};self.node_tree=None;self.rna_kind=kind
    def keys(self):return ()
    def as_pointer(self):return id(self)
    def user_of_id(self,x):return self.refs.get(x,0)

def project():
    m=ID('Owned Mesh','Mesh',1);m.shape_keys=None;m.has_custom_normals=False
    mat=ID('Owned Mat','Material',1);m.materials=[mat];m.refs={mat:1}
    ob=ID('Owner','Object',1);ob.type='MESH';ob.data=m;ob.material_slots=[types.SimpleNamespace(link='DATA',material=mat)];ob.refs={m:1}
    data=types.SimpleNamespace(meshes=[m],materials=[mat],objects=[ob],node_groups=[],user_map=lambda:{m:{ob},mat:{m},ob:set()})
    return data,ob,m,mat

def mesh_row(position=((2.,0.,0.),(6.,0.,0.),(2.,4.,0.))):
    return ('Mesh',10,tuple((p,i==0,False)for i,p in enumerate(position)),
            (((0,1),False,False,True,False),((1,2),False,False,False,False)),
            (((0,1,2),False,False,False,0),),
            (('position','POINT','FLOAT_VECTOR',position),('Mark','POINT','FLOAT',(1.,.25,-0.0))),
            (0,1,0,0,False),(('UV',True,False,((0.,0.),(1.,0.),(0.,1.))),),(30,))

class AdapterTests(unittest.TestCase):
    def test_gate_and_singleton(self):
        self.assertFalse(a.enabled({}));self.assertTrue(a.enabled({'MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN':'1'}))
        self.assertFalse(a.enabled({'MODELER_ENABLE_DRAFT_GEOMETRY_ORIGIN':'1','MODELER_DISABLE_GEOMETRY_ORIGIN':'1'}))
        d={'target':'GEOMETRY_ORIGIN','object':'A'};self.assertEqual(a.command('A',d),d)
        for bad in ({**d,'center':'MEDIAN'},{**d,'object':'B'},{**d,'target':'ORIGIN_GEOMETRY'},{**d,'objects':['A']}):
            with self.assertRaises(ValueError):a.command('A',bad)
        with self.assertRaises(ValueError):a.preflight(None,None,'A',d,(4,3,2),{})
        with self.assertRaises(ValueError):a.commit(None,None,'A',d,(4,3,2),{},None)
    def test_typed_stable_encoding_not_lossy(self):
        for x,y in ((False,0),(1,1.),(-0.,0.),(b'A','A'),((1,),[1]),(('1',2),(1,'2'))):
            self.assertNotEqual(a.digest(x),a.digest(y))
        self.assertEqual(a.digest({'b':True,'a':1}),a.digest({'a':1,'b':True}))
        self.assertNotEqual(a.digest(1.0000000001),a.digest(1.))
        with self.assertRaises(ValueError):a.digest(float('nan'))
        with self.assertRaises(ValueError):a.digest(object())
    def test_project_only_target_position_and_stable_id(self):
        old=mesh_row();new=mesh_row(((-1.,-1.,0.),(3.,-1.,0.),(-1.,3.,0.)))
        lookup=lambda p:{10:('Mesh','Mesh'),11:('Mesh','Mesh'),30:('Material','Mat'),31:('Material','Mat')}[p]
        p=a.project_mesh(old,True,lookup)
        self.assertEqual(a.digest(p),a.digest(a.project_mesh(new,True,lookup)))
        self.assertNotEqual(a.digest(a.project_mesh(old,False,lookup)),a.digest(a.project_mesh(new,False,lookup)))
        rebound=list(new);rebound[1]=11;rebound[8]=(31,);rebound=tuple(rebound)
        self.assertEqual(a.digest(p),a.digest(a.project_mesh(rebound,True,lookup)))
        self.assertFalse(a.exact_native(new,rebound))
        changes=[]
        mutated=list(new);mutated[2]=((new[2][0][0],False,False),*new[2][1:]);changes.append(mutated)
        mutated=list(new);mutated[3]=(((0,1),False,False,False,False),new[3][1]);changes.append(mutated)
        mutated=list(new);mutated[4]=(((0,2,1),False,False,False,0),);changes.append(mutated)
        mutated=list(new);mutated[5]=(new[5][0],('Mark','POINT','FLOAT',(1.,.25,+0.0)));changes.append(mutated)
        mutated=list(new);mutated[6]=(1,1,0,0,False);changes.append(mutated)
        mutated=list(new);mutated[7]=(('UV',True,False,((.1,0.),(1.,0.),(0.,1.))),);changes.append(mutated)
        for row in changes:self.assertNotEqual(a.digest(p),a.digest(a.project_mesh(tuple(row),True,lookup)))
    def test_public_topology_bounds(self):
        row=mesh_row();count,top=a.topology_public(row,50)
        self.assertEqual(count,[3,2,1]);self.assertEqual(top['faces'],[[0,1,2]])
        for mutant in [(row[:3]+((((0,0),False,False,False,False),),)+row[4:]),
                       (row[:4]+((((0,0,2),False,False,False,0),),)+row[5:])]:
            with self.assertRaises(ValueError):a.topology_public(mutant,50)
        with self.assertRaises(ValueError):a.topology_public(row,7)
    def test_mock_known_ownership_vs_orphan_fake_and_unknown(self):
        module=types.SimpleNamespace(material_stamp=lambda mat:('mock-simple-material',mat.name),
                                     outgoing_guard=lambda m,u:None)
        with patch.dict(sys.modules,{'material_preserve':module}):
            data,ob,mesh,mat=project()
            self.assertTrue(a.ownership_witness(data))
            mesh.use_fake_user=True
            with self.assertRaisesRegex(ValueError,'orphan or unsupported'):a.ownership_witness(data)
            mesh.use_fake_user=False;mat.use_fake_user=True
            with self.assertRaisesRegex(ValueError,'orphan or external'):a.ownership_witness(data)
            mat.use_fake_user=False;data.node_groups=[object()]
            with self.assertRaisesRegex(ValueError,'node group'):a.ownership_witness(data)
            data.node_groups=[];ob.material_slots[0].link='OBJECT'
            with self.assertRaisesRegex(ValueError,'override'):a.ownership_witness(data)
            ob.material_slots[0].link='DATA';data.user_map=lambda:{mesh:{ob},mat:{mesh,ob},ob:set()}
            with self.assertRaisesRegex(ValueError,'orphan or external'):a.ownership_witness(data)
            data.user_map=lambda:{mesh:{ob},mat:{mesh},ob:set()}
            spare=ID('Orphan','Material',0);data.materials.append(spare)
            with self.assertRaisesRegex(ValueError,'orphan or external'):a.ownership_witness(data)
    def test_raw_metadata_action_block_and_snapshot_exact(self):
        captured={'mesh':'Mesh','count':[1,0,0],'cells':2,'positions':((-.0,0.,0.),),
                  'transform':{'matrix':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],'origin':[0.,0.,0.]},
                  'digest':'a'*64,
                  'public':{'nativeVersion':[4,3,2],'pivot':'MEDIAN_POINT','flags':{k:False for k in a.FLAGS},
                   'centerMode':'MEDIAN','cursor':{'location':[8,0,0]},'scene':'Scene','frame':4,'subframe':0.,
                   'archivedSelection':{'active':'D','selected':['D']}}}
        meta=a.mesh_from_capture(captured,'No-op')
        self.assertIsNone(meta['block']);self.assertEqual(meta['positionsBits'][0][0],'00000080')
        plan={**captured['public'],'object':'A','transform':captured['transform'],'count':captured['count'],
              'topology':{'edges':[],'faces':[],'hidden':{'v':[],'e':[],'f':[]}}}
        result={'version':'4.3.2','scene':'Scene','frame':4,'timeline':{'frame':4,'subframe':0.},
                'objectSelection':plan['archivedSelection'],'transformPivot':{'mode':'MEDIAN_POINT','cursorWorld':[8,0,0]},
                'geometryOriginContext':a.context_from_public(captured['public']),'objects':[{'name':'A','kind':'MESH','count':[1,0,0]}],
                'mesh':{'name':'A','count':[1,0,0],'matrix':plan['transform']['matrix'],'position':[0.,0.,0.],
                        'vertices':[[0.,0.,0.]],**plan['topology'],'geometryOrigin':meta}}
        a.verify_snapshot(result,plan,captured)
        for mutate in (lambda v:v['mesh']['vertices'][0].__setitem__(0,.001),
                       lambda v:v['mesh']['geometryOrigin']['positionsBits'][0].__setitem__(0,'00000000'),
                       lambda v:v['mesh']['geometryOrigin'].__setitem__('protectedDigest','b'*64),
                       lambda v:v['geometryOriginContext'].__setitem__('pivot','CURSOR')):
            bad=copy.deepcopy(result);mutate(bad)
            with self.assertRaises(ValueError):a.verify_snapshot(bad,plan,captured)

if __name__=='__main__':unittest.main()

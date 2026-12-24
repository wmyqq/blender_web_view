"""Independent synthetic archive ownership cases, no production adapter import."""
import bpy
import json
import runpy
import struct
import sys
from pathlib import Path

args=sys.argv[sys.argv.index('--')+1:]
mode=args[0]
def save(path):
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)=={'FINISHED'}
def ident(v):return (v.bl_rna.identifier,v.name_full)
def raw(v):
    if v is None or type(v) in (str,int,bool):return v
    if type(v)is float:return {'f32':struct.pack('<f',v).hex()}
    if isinstance(v,bpy.types.ID):return {'id':ident(v)}
    if type(v)is set:return sorted(raw(x) for x in v)
    try:return [raw(x) for x in v]
    except TypeError:return {'rna':v.bl_rna.identifier}
def scalars(v):
    return {p.identifier:raw(getattr(v,p.identifier)) for p in v.bl_rna.properties
            if p.type in ('BOOLEAN','INT','FLOAT','STRING','ENUM') and not p.is_readonly and p.identifier!='rna_type'}
def tree(t):
    if t is None:return None
    return {'name':t.name_full,'embedded':t.is_embedded_data,'nodeRows':[
        {'name':n.name,'type':n.bl_idname,'scalars':scalars(n),
         'sockets':[(s.identifier,s.bl_idname,raw(getattr(s,'default_value',None))) for s in list(n.inputs)+list(n.outputs)]}
        for n in sorted(t.nodes,key=lambda x:x.name)],
        'links':sorted((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier,l.is_valid,l.is_muted) for l in t.links)}
if mode=='create':
    variant,out=args[1:]
    previous=sys.argv[:]
    try:
        sys.argv=previous[:previous.index('--')+1]+['create','median',out]
        runpy.run_path(str(Path(__file__).with_name('native-fixture.py')),run_name='__main__')
    finally:sys.argv=previous
    a=bpy.data.objects['A'];d=bpy.data.objects['D']
    if variant=='orphan-mesh' or variant=='fake-mesh':
        m=bpy.data.meshes.new('Unowned Mesh Probe');m.from_pydata([(2,0,0)],[],[])
        if variant=='fake-mesh':m.use_fake_user=True
    elif variant=='orphan-material' or variant=='fake-material':
        m=bpy.data.materials.new('Unowned Material Probe')
        if variant=='fake-material':m.use_fake_user=True
    elif variant=='orphan-node' or variant=='fake-node':
        n=bpy.data.node_groups.new('Unowned Node Probe','ShaderNodeTree')
        if variant=='fake-node':n.use_fake_user=True
    elif variant=='object-override':
        a.material_slots[0].link='OBJECT';a.material_slots[0].material=d.data.materials[0]
    elif variant=='complex-node':
        mat=a.data.materials[0];mat.use_nodes=True
        mat.node_tree.nodes.new('ShaderNodeTexImage')
    elif variant=='shared-material':
        previous_mat=d.data.materials[0]
        d.data.materials[0]=a.data.materials[0]
        assert previous_mat.users==0
        bpy.data.materials.remove(previous_mat)
    else:raise AssertionError(variant)
    bpy.context.view_layer.update();save(out)
elif mode=='read':
    users=bpy.data.user_map()
    result={'meshes':{m.name_full:{'users':m.users,'fake':m.use_fake_user,'owners':sorted((ident(o),o.user_of_id(m)) for o in users.get(m,()))}
                      for m in bpy.data.meshes},
            'materials':{m.name_full:{'users':m.users,'fake':m.use_fake_user,'owners':sorted((ident(o),o.user_of_id(m)) for o in users.get(m,())),
                                     'diffuse':raw(m.diffuse_color),'tree':tree(m.node_tree)} for m in bpy.data.materials},
            'nodes':{n.name_full:{'users':n.users,'fake':n.use_fake_user,'tree':tree(n)} for n in bpy.data.node_groups},
            'slots':{o.name_full:[(s.link,s.material.name_full if s.material else None) for s in o.material_slots] for o in bpy.data.objects}}
    Path(args[1]).write_text(json.dumps(result,sort_keys=True,allow_nan=False),encoding='utf-8')
else:raise AssertionError(mode)

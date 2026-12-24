"""Fresh locally authored material (not renamed factory origin)."""
import bpy,sys
from pathlib import Path
p=Path(sys.argv[sys.argv.index('--')+1]).resolve();assert not p.exists()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
c=bpy.data.collections.new("Collection");scene.collection.children.link(c)
def mesh(name,data_name,coords,faces,loc,mat):
 d=bpy.data.meshes.new(data_name);d.from_pydata(coords,[],faces);d.update()
 o=bpy.data.objects.new(name,d);c.objects.link(o);o.location=loc;d.materials.append(mat);return o
mat=bpy.data.materials.new("ExclusiveWarmBlue");mat.use_nodes=True;mat.diffuse_color=(.15,.25,.65,1)
bsdf=mat.node_tree.nodes.get("Principled BSDF");bsdf.inputs["Base Color"].default_value=(.18,.28,.64,1);bsdf.inputs["Roughness"].default_value=.37
assert getattr(mat,"library_weak_reference",None) is None
target=mesh("ExclusivePanel","PanelCage",[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[(0,1,2,3)],(0,0,0),mat)
survmat=bpy.data.materials.new("SurvivorTint");survmat.use_nodes=True;survmat.diffuse_color=(.6,.2,.12,1)
assert getattr(survmat,"library_weak_reference",None) is None
surv=mesh("Survivor","SurvivorCage",[(0,0,0),(2,0,0),(0,1,0)],[(0,1,2)],(4,0,1),survmat)
camera=bpy.data.objects.new("Camera",bpy.data.cameras.new("CameraData"));c.objects.link(camera);scene.camera=camera
light=bpy.data.objects.new("Light",bpy.data.lights.new("LightData","POINT"));c.objects.link(light)
for o in scene.objects:o.select_set(o in (camera,surv))
bpy.context.view_layer.objects.active=surv;bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
assert bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True)=={"FINISHED"}

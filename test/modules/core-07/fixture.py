"""Generate tiny packed/unpacked .blend controls without another dependency."""
from pathlib import Path
import bpy
import sys

directory = Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
texture_dir = directory / "textures"
texture_dir.mkdir(exist_ok=True)
texture = texture_dir / "core07-panel.png"
image = bpy.data.images.new("Fixture Source", width=1, height=1)
image.pixels = (1.0, 0.25, 0.0, 1.0)
image.filepath_raw = str(texture)
image.file_format = 'PNG'
image.save()
bpy.data.images.remove(image)
image = bpy.data.images.load(str(texture))
image.filepath = "//textures/core07-panel.png"
bpy.ops.mesh.primitive_plane_add()
mat = bpy.data.materials.new("Panel")
mat.use_nodes = True
mat.node_tree.nodes.new('ShaderNodeTexImage').image = image
bpy.context.object.data.materials.append(mat)
bpy.ops.wm.save_as_mainfile(filepath=str(directory / "unpacked.blend"), relative_remap=False)
image.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(directory / "packed.blend"), relative_remap=False)

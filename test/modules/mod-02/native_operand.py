"""Verify independent MOD-02 operand preflight using the native depsgraph."""
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'server/modules/mod-02'))
from boolean_operands import require_nonempty_operand


def main():
    bpy.ops.wm.read_factory_settings(use_empty=False)
    valid = bpy.data.objects['Cube']
    scene = bpy.context.scene
    mesh = bpy.data.meshes.new('Wire only')
    mesh.from_pydata([(0, 0, 0), (1, 0, 0)], [(0, 1)], [])
    empty = bpy.data.objects.new('Wire only', mesh)
    scene.collection.objects.link(empty)
    names = tuple(scene.objects.keys())
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    assert require_nonempty_operand(valid, deps) is None
    for operand in (None, bpy.data.objects['Camera'], empty):
        try:
            require_nonempty_operand(operand, deps)
        except ValueError:
            pass
        else:
            raise AssertionError('Operand was expected to fail.')
    assert names == tuple(scene.objects.keys())
    assert len(valid.data.polygons) == 6 and len(empty.data.polygons) == 0
    print('MOD-02 OPERAND NATIVE OK')


if __name__ == '__main__':
    main()

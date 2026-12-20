"""Verify native topology and axial holes for both persisted stack orders."""
import hashlib
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from native_dependency import geometry


def inspect(plate, cutter, mirror_first):
    assert [m.type for m in plate.modifiers] == (
        ['MIRROR', 'BOOLEAN'] if mirror_first else ['BOOLEAN', 'MIRROR']
    )
    boolean = next(m for m in plate.modifiers if m.type == 'BOOLEAN')
    assert boolean.object == cutter and boolean.solver == 'EXACT'
    obj = plate.evaluated_get(bpy.context.evaluated_depsgraph_get())
    inv = obj.matrix_world.inverted()
    for dx, y in ((0, 0), (.09, 0), (-.09, 0), (0, .09), (0, -.09)):
        for dz in (-1, 1):
            hit = lambda x: obj.ray_cast(
                inv @ Vector((x + dx, y, -dz * 4)), inv.to_3x3() @ Vector((0, 0, dz))
            )[0]
            assert not hit(1) and hit(-1) == mirror_first and hit(0), (mirror_first,dx,y,dz)
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
        assert len(bm.verts) - len(bm.edges) + len(bm.faces) == (0 if mirror_first else -2)
    finally:
        bm.free()
    print('ORDER NATIVE OK', 'MIRROR→BOOLEAN' if mirror_first else 'BOOLEAN→MIRROR')


def main():
    source, folder = (Path(x).resolve() for x in sys.argv[sys.argv.index('--') + 1:])
    folder.mkdir(parents=True, exist_ok=True)
    before = hashlib.sha256(source.read_bytes()).digest()
    bpy.ops.wm.open_mainfile(filepath=str(source))
    plate, cutter = bpy.data.objects['Order_Plate'], bpy.data.objects['Order_Single_Cutter']
    base, tool = geometry(plate), geometry(cutter)
    modifier = plate.modifiers.new('Web Boolean', 'BOOLEAN')
    modifier.operation, modifier.solver, modifier.object = 'DIFFERENCE', 'EXACT', cutter
    for keep in (True, False):
        if not keep:
            plate.modifiers.move(1, 0)
        bpy.context.view_layer.update()
        inspect(plate, cutter, keep)
        dest = folder / ('mirror-first.blend' if keep else 'boolean-first.blend')
        assert dest != source
        bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True)
        bpy.ops.wm.open_mainfile(filepath=str(dest))
        plate, cutter = bpy.data.objects['Order_Plate'], bpy.data.objects['Order_Single_Cutter']
        inspect(plate, cutter, keep)
        assert geometry(plate) == base and geometry(cutter) == tool
    assert hashlib.sha256(source.read_bytes()).digest() == before


if __name__ == '__main__':
    main()

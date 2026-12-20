"""Prove that both real holes follow their cutting object, even when hidden."""
import hashlib
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


POS_X = (-1.6, 1.6)
DELTA_Y = 0.8
SAMPLES = ((0, 0), (.12, 0), (-.12, 0), (0, .12), (0, -.12))


def geometry(obj):
    return tuple(tuple(v.co) for v in obj.data.vertices), tuple(
        tuple(p.vertices) for p in obj.data.polygons
    )


def verify(y, target, cutter):
    deps = bpy.context.evaluated_depsgraph_get()
    evaluated = target.evaluated_get(deps)
    inverse = evaluated.matrix_world.inverted()
    cast = lambda x, py, dz: evaluated.ray_cast(
        inverse @ Vector((x, py, -dz * 5)), inverse.to_3x3() @ Vector((0, 0, dz))
    )[0]
    for x in POS_X:
        for dx, dy in SAMPLES:
            for dz in (-1, 1):
                assert not cast(x + dx, y + dy, dz), (x, y, dx, dy, dz)
                assert cast(x + dx, DELTA_Y - y + dy, dz), (x, y, dx, dy, dz)
    for dz in (-1, 1):
        assert cast(0, 0, dz) and cast(0, DELTA_Y, dz), "between holes must remain solid"
    bm = bmesh.new()
    try:
        bm.from_mesh(evaluated.data)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
        assert len(bm.verts) - len(bm.edges) + len(bm.faces) == -2
        bm.transform(evaluated.matrix_world)
        volume = bm.calc_volume(signed=True)
    finally:
        bm.free()
    (mod,) = target.modifiers
    assert (mod.type, mod.solver, mod.operation) == ("BOOLEAN", "EXACT", "DIFFERENCE")
    assert mod.object == cutter and cutter.hide_get() and cutter.hide_render
    assert abs(volume - 13.7350673) < 1e-5
    print(f"HOLES Y={y:.1f} volume={volume:.6f} closed=True")


def objects():
    layer = bpy.context.scene.objects
    return layer["Mount_Plate"], layer["Twin_Drills"]


def main():
    source, output = (Path(x).resolve() for x in sys.argv[sys.argv.index("--") + 1:])
    if source == output:
        raise ValueError("Verification requires a separate output copy.")
    before = hashlib.sha256(source.read_bytes()).digest()
    bpy.ops.wm.open_mainfile(filepath=str(source))
    target, cutter = objects()
    cage, operand = geometry(target), geometry(cutter)
    verify(0.0, target, cutter)
    cutter.location.y += DELTA_Y
    bpy.context.view_layer.update()
    assert geometry(target) == cage and geometry(cutter) == operand
    verify(DELTA_Y, target, cutter)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(output))
    target, cutter = objects()
    assert geometry(target) == cage and geometry(cutter) == operand
    verify(DELTA_Y, target, cutter)
    assert hashlib.sha256(source.read_bytes()).digest() == before
    print("MOD-02 native dependency OK")


if __name__ == "__main__":
    main()

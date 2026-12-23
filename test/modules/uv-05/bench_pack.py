"""Bounded timing probe. Run each AABB/CONCAVE size in a supervised Blender."""
import math
import os
from pathlib import Path
import random
import sys

import bpy

sys.path[0:0] = [str(Path(__file__).resolve().parent)]
sys.dont_write_bytecode = True
from probe_pack import MAIN, compact, fixture, pack, rectangle


def many_islands(n, varied_angles):
    rng = random.Random(20261223)
    points, faces, uv = [], [], []
    for j in range(n):
        x = float(j * 2)
        points.extend(((x, 0, 0), (x + 1, 0, 0), (x + 1, 1, 0), (x, 1, 0)))
        faces.append(tuple(range(4*j, 4*j+4)))
        a = rng.uniform(-.45, .45) if varied_angles else 0.
        uv.extend(rectangle(rng.uniform(.035, .11), rng.uniform(.04, .12), a,
                            rng.uniform(-4, 6), rng.uniform(-2, 8)))
    mesh = bpy.data.meshes.new("Controlled disjoint simple UV quads")
    mesh.from_pydata(points, [], faces)
    layer = mesh.uv_layers.new(name=MAIN, do_init=False)
    for i, value in enumerate(mesh.attributes[layer.name].data):
        value.vector = uv[i]
    mesh.uv_layers.new(name=" Render 补充 ", do_init=False)
    mesh.uv_layers.active_index = 0
    return mesh


def benchmark():
    count = int(os.environ.get("UV_PACK_ISLANDS", "2"))
    shape = os.environ.get("UV_PACK_SHAPE", "AABB")
    margin_method = os.environ.get("UV_PACK_MARGIN_METHOD", "FRACTION")
    margin = float(os.environ.get("UV_PACK_MARGIN", "0.01"))
    angle = os.environ.get("UV_PACK_TILTED", "1") == "1"
    shift = float(os.environ.get("UV_PACK_SHIFT", "0"))
    if count == 2:
        data = fixture("Bench micro", rectangle(.39, .13, math.radians(31) if angle else 0, 3.34 + shift, 2.35 + shift)
                       + rectangle(.18, .32, 0, 3.58 + shift, 2.31 + shift))
    else:
        data = many_islands(count, angle)
    print("UV_PACK_TIMING", count, shape, margin_method, margin, angle, shift, flush=True)
    state, raw = pack(data, rotate=True, rotate_method="CARDINAL", scale=True, pin=False,
                      merge_overlap=False, udim_source="ACTIVE_UDIM", shape_method=shape,
                      margin_method=margin_method, margin=margin, timing=True)
    print("UV_PACK_LAYOUT", state, compact(raw), flush=True)
    assert state == {"FINISHED"}


if __name__ == "__main__":
    benchmark()

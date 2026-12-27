"""Direct smoke test of the REF-02 backend (no server or external images).

Run from the repository root with Blender 4.3.2:

    blender --factory-startup -b -Y --python-exit-code 13 \
        --python test/modules/ref-02/test_native_reference_viewport_presets.py

Checks 24 signed-scale preset applications against the native VIEW_3D axes,
plus display-only writes and rejected edits. The separate native/HTTP oracle
tests exercise the saved file/revision/journal integration.
"""

from base64 import b64encode
from math import isclose
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[3]
sys.path[:0] = [
    str(ROOT / "server/modules/ref-01"),
    str(ROOT / "server/modules/ref-02"),
]

from native_reference_image import create_reference_image, reference_image_state
from native_reference_viewport import reference_viewport_state, update_reference_viewport

AXES = ("FRONT", "RIGHT", "BACK", "LEFT", "TOP", "BOTTOM")
MODES = ("XYZ", "ZYX", "QUATERNION", "AXIS_ANGLE")


def native_axes():
    """Get Blender camera orientations, not the production preset constants."""
    window = bpy.context.window
    area = next(area for area in window.screen.areas if area.type == "VIEW_3D")
    region = next(region for region in area.regions if region.type == "WINDOW")
    bpy.context.preferences.view.smooth_view = 0
    matrices = {}
    with bpy.context.temp_override(window=window, area=area, region=region):
        for axis in AXES:
            assert bpy.ops.view3d.view_axis(type=axis) == {"FINISHED"}
            view = area.spaces.active.region_3d
            assert view.view_perspective == "ORTHO"
            matrices[axis] = view.view_rotation.to_matrix()
    return matrices


def options(**overrides):
    return {
        "depth": "DEFAULT",
        "side": "DOUBLE_SIDED",
        "showPerspective": True,
        "showOrthographic": True,
        "onlyAxisAligned": True,
        "orientation": None,
        **overrides,
    }


def state(ob):
    return reference_viewport_state(ob, reference_image_state)


def update(ob, **kwargs):
    return update_reference_viewport(ob, options(**kwargs), reference_image_state)


def preserved(ob):
    """Fields outside the requested display/rotation edits."""
    image = ob.data
    return (
        image.as_pointer(),
        tuple(ob.location),
        tuple(ob.scale),
        ob.rotation_mode,
        ob.empty_display_size,
        tuple(ob.empty_image_offset),
        ob.use_empty_image_alpha,
        tuple(ob.color),
        tuple(image.display_aspect),
        image.alpha_mode,
        tuple(image.size),
        image.packed_file.data,
        tuple(image.pixels),
    )


def expect_reject(ob, **kwargs):
    before = state(ob)
    before_data = preserved(ob)
    try:
        update(ob, **kwargs)
    except ValueError:
        pass
    else:
        raise AssertionError(f"Expected rejection: {kwargs}")
    assert state(ob) == before, "Rejection changed native metadata"
    assert preserved(ob) == before_data, "Rejection changed data"


def check_matrix(rows, expected_basis, scale, loc):
    for r in range(3):
        for c in range(3):
            assert isclose(rows[r][c], expected_basis[r][c] * scale[c],
                           rel_tol=2e-6, abs_tol=3e-6), (r, c, rows)
        assert isclose(rows[r][3], loc[r], rel_tol=2e-6, abs_tol=3e-6)
    assert rows[3] == [0.0, 0.0, 0.0, 1.0]


def main():
    image_bytes = (ROOT / "test/modules/ref-01/reference-fixture.png").read_bytes()
    receipt = create_reference_image({
        "filename": "Direct Preset Fixture.png",
        "displaySize": 5,
        "opacity": .25,
        "kind": "REFERENCE",
        "imageBase64": b64encode(image_bytes).decode("ascii"),
    })
    ob = bpy.context.view_layer.objects[receipt["name"]]
    ob.location = (1.23, -7.5, 5.3)
    ob.scale = (-2.0, 3.2, .75)
    ob.data.display_aspect = (1.8, .6)
    ob.empty_image_offset = (-.35, -.7)
    ob.color = (.6, .75, .9, .25)
    bpy.context.view_layer.update()
    assert state(ob)["orientation"] == "TOP"
    assert state(ob)["canOrient"]
    assert ob.data.packed_file.data == image_bytes

    expected = native_axes()
    count = 0
    for mode in MODES:
        ob.rotation_mode = mode
        bpy.context.view_layer.update()
        before = preserved(ob)
        for target in AXES:
            result = update(ob, orientation=target)
            assert result["orientation"] == target and result["canOrient"], result
            assert result["matrixWorld"] == [list(row) for row in ob.matrix_world]
            assert result["depth"] == "DEFAULT"
            assert result["side"] == "DOUBLE_SIDED"
            assert result["showPerspective"] and result["showOrthographic"]
            assert result["onlyAxisAligned"]
            check_matrix(result["matrixWorld"], expected[target], ob.scale, ob.location)
            assert preserved(ob) == before, (mode, target)
            count += 1
    assert count == 24
    print(f"REF02 direct native orientation presets: {count}/{len(AXES)*len(MODES)}")

    # Native object-level In Front overrides image-specific depth; other
    # display flags still remain editable.
    ob.show_in_front = True
    expect_reject(ob, depth="BACK")
    matrix = state(ob)["matrixWorld"]
    changed = update(ob, side="BACK", showPerspective=False, showOrthographic=False,
                     onlyAxisAligned=False)
    assert changed["inFront"] and changed["matrixWorld"] == matrix
    assert changed["side"] == "BACK"
    assert not changed["showPerspective"] and not changed["showOrthographic"]
    assert not changed["onlyAxisAligned"]
    ob.show_in_front = False

    # A rejected rotation must not also commit flag edits. In particular,
    # another object's weak RNA constraint target need not increase ob.users.
    child = bpy.data.objects.new("Dependent", None)
    bpy.context.collection.objects.link(child)
    child.parent = ob
    bpy.context.view_layer.update()
    assert not state(ob)["canOrient"]
    expect_reject(ob, orientation="FRONT", side="FRONT")
    child.parent = None
    constraint = child.constraints.new("COPY_LOCATION")
    constraint.target = ob
    bpy.context.view_layer.update()
    assert not state(ob)["canOrient"]
    expect_reject(ob, orientation="FRONT", depth="FRONT")

    # Display-only edits do not change transforms, and native Background
    # classification follows the actual BACK+FRONT property pair.
    original = preserved(ob)
    matrix = state(ob)["matrixWorld"]
    background = update(ob, side="FRONT", depth="BACK")
    assert background["kind"] == "BACKGROUND"
    foreground = update(ob, side="FRONT", depth="FRONT")
    assert foreground["kind"] == "REFERENCE"
    assert foreground["matrixWorld"] == matrix
    assert preserved(ob) == original

    # Providing the current state without any change is a rejected no-op.
    expect_reject(ob, side="FRONT", depth="FRONT")
    ob.hide_set(True)
    assert not state(ob)["visible"] and not state(ob)["editable"]
    expect_reject(ob, orientation="BACK")
    print("REF02 direct guard and display-only checks: passed")


if __name__ == "__main__":
    main()

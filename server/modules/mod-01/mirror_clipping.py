"""Non-mutating edit-cage clipping for Blender Mirror modifiers."""
from dataclasses import dataclass
from math import isfinite

from mathutils import Matrix, Vector


@dataclass(frozen=True)
class _Plane:
    axes: tuple
    threshold: float
    to_plane: Matrix | None = None
    from_plane: Matrix | None = None


def _finite_matrix(matrix):
    return all(isfinite(value) for row in matrix for value in row)


def capture_planes(obj):
    """Capture viewport-enabled clipping planes in stack order, or reject."""
    planes = []
    for modifier in obj.modifiers:
        if modifier.type != "MIRROR" or not modifier.show_viewport or not modifier.use_clip:
            continue
        axes = tuple(bool(axis) for axis in modifier.use_axis)
        if not any(axes):
            continue
        threshold = float(modifier.merge_threshold)
        if not isfinite(threshold) or threshold < 0:
            raise ValueError("Invalid mirror clipping threshold")
        ref = modifier.mirror_object
        if ref is None:
            planes.append(_Plane(axes, threshold))
            continue
        try:
            to_plane = ref.matrix_world.inverted() @ obj.matrix_world
            from_plane = to_plane.inverted()
        except ValueError as exc:
            raise ValueError("Mirror reference transform is not invertible") from exc
        if not (_finite_matrix(to_plane) and _finite_matrix(from_plane)):
            raise ValueError("Non-finite mirror reference transform")
        planes.append(_Plane(axes, threshold, to_plane, from_plane))
    return tuple(planes)


def _vec3(value):
    v = Vector(value)
    if len(v) != 3 or not all(isfinite(component) for component in v):
        raise ValueError("Expected a finite 3D coordinate")
    return v


def clip_coordinate(previous, candidate, planes):
    """Return a new local coordinate. The mesh and all inputs remain untouched."""
    start, result = _vec3(previous), _vec3(candidate)
    for plane in planes:
        indirect = plane.to_plane is not None
        origin = plane.to_plane @ start if indirect else start
        target = plane.to_plane @ result if indirect else result.copy()
        if not all(isfinite(a) and isfinite(b) for a, b in zip(origin, target)):
            raise ValueError("Non-finite mesh coordinate in mirror plane space")
        clipped = False
        for axis, enabled in enumerate(plane.axes):
            if enabled and (
                abs(origin[axis]) <= plane.threshold or origin[axis] * target[axis] < 0
            ):
                target[axis] = 0.0
                clipped = True
        if clipped:
            result = plane.from_plane @ target if indirect else target
    return _vec3(result)

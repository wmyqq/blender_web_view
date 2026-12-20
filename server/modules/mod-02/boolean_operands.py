"""Read-only preflight for Blender Boolean operand assignment."""


def require_nonempty_operand(operand, depsgraph):
    """Allow generated surfaces, but not an operand with no evaluated faces."""
    if operand is None or operand.type != "MESH":
        raise ValueError("布尔操作需要网格切割体")
    evaluated = operand.evaluated_get(depsgraph)
    if evaluated.data is None or not evaluated.data.polygons:
        raise ValueError("布尔切割体没有可求值的面，未保存")

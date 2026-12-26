"""Read-only original cage edge length labels, Blender 4.3.2 unit semantics."""
import math
import struct


def f32(value):
    return struct.unpack(">f", struct.pack(">f", value))[0]


# Verified unsplit fixed length units from Blender's native unit table.
# Native conversion constants are float32. Omit unverified/suppressed
# fixed units and fixed+split combinations rather than fake their labels.
FIXED_UNITS = {
    "METRIC": {
        "KILOMETERS": (f32(1000), " km"), "METERS": (1.0, " m"),
        "CENTIMETERS": (f32(.01), " cm"), "MILLIMETERS": (f32(.001), " mm"),
        "MICROMETERS": (f32(.000001), " µm"),
    },
    "IMPERIAL": {
        "MILES": (f32(1609.344), " mi"), "FEET": (f32(.3048), "'"),
        "INCHES": (f32(.0254), '"'), "THOU": (f32(.0000254), " thou"),
    },
}


def length_mode(system, length_unit, scale, separate, grid):
    if system == "NONE":
        if not math.isfinite(grid) or grid < 0:
            return "原生网格精度未知"
        return None
    if system not in FIXED_UNITS or not math.isfinite(scale) or scale <= 0:
        return "未识别的原生长度单位"
    if length_unit == "ADAPTIVE":
        return None
    if separate:
        return "固定长度单位且拆分显示的原生组合格式尚未接入"
    if length_unit not in FIXED_UNITS[system]:
        return "该固定长度单位尚未完成原生格式验收"
    return None


def format_none_measure(value, grid):
    significant = 6 if grid <= f32(.01) else 5 if grid <= f32(.1) else 4 if grid <= 1 else 3 if grid <= 10 else 2
    return format(value, "." + str(significant) + "g")


def format_fixed_measure(physical, scalar, suffix):
    converted = physical / scalar
    if not math.isfinite(converted):
        return None
    integer_digits = math.floor(math.log10(abs(converted))) + 1 if converted else 0
    decimals = max(0, min(6, 3 - integer_digits))
    representation = format(converted, "." + str(decimals) + "f")
    if decimals:
        representation = representation.rstrip("0").rstrip(".")
    return representation + suffix


def valid_measure_label(label):
    # Native overlay has a 32-byte C string; never fake its truncated result.
    return label if isinstance(label, str) and 0 < len(label.encode("utf-8")) <= 31 else None


def format_edge_length(length, system, length_unit, scale, separate, grid, adaptive_formatter):
    if not math.isfinite(length) or length < 0 or length_mode(system, length_unit, scale, separate, grid):
        return None
    length = f32(length)
    if system == "NONE":
        label = format_none_measure(length, grid)
    else:
        physical = f32(length * f32(scale))
        if not math.isfinite(physical):
            return None
        if length_unit == "ADAPTIVE":
            # This Python public native API uses the same adaptive BKE
            # formatter, precision and split flag as the native overlay.
            label = adaptive_formatter(system, "LENGTH", physical, precision=3,
                                       split_unit=separate, compatible_unit=False)
        else:
            scalar, suffix = FIXED_UNITS[system][length_unit]
            label = format_fixed_measure(physical, scalar, suffix)
    return valid_measure_label(label)


def read_edge_measurement(me, matrix_world, units, grid, adaptive_formatter):
    system, length_unit = units.system, units.length_unit
    scale, separate = float(units.scale_length), bool(units.use_separate)
    meta = {"system": system, "lengthUnit": length_unit, "scaleLength": scale,
            "separate": separate, "grid": grid, "block": None, "edges": []}
    block = length_mode(system, length_unit, scale, separate, grid)
    if block:
        meta["block"] = block
        return meta
    try:
        linear = matrix_world.to_3x3()
        if not all(math.isfinite(x) for row in linear for x in row):
            raise ValueError("nonfinite matrix")
        records = []
        for edge in me.edges:
            a, b = (me.vertices[i] for i in edge.vertices)
            if edge.hide or a.hide or b.hide:
                records.append(None)
                continue
            p, q = a.co, b.co
            # Native measure overlay transforms each endpoint by the
            # object-to-world linear matrix when Global is selected.
            local = float((q-p).length)
            world = float(((linear@q)-(linear@p)).length)
            local_text = format_edge_length(local, system, length_unit, scale, separate, grid, adaptive_formatter)
            world_text = format_edge_length(world, system, length_unit, scale, separate, grid, adaptive_formatter)
            records.append([local, world, local_text, world_text] if local_text and world_text else None)
        meta["edges"] = records
        return meta
    except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError, OverflowError, IndexError):
        meta["block"] = "原生网格边长读取不可用"
        return meta

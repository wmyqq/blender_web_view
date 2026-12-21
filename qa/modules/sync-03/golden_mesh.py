"""Independent Python reference bytes for the SYNC-03 isolated codec."""
import json
from pathlib import Path
import struct
import sys

IDENTITY = {"meshId": "mesh-golden", "topologyRev": 17, "positionRev": 41}
POSITIONS = (
    -3.5, 1.25, 0.5,
    2.0, -4.75, 0.03125,
    1.5, 8.125, -0.25,
    -1024.0, 0.015625, 9.0,
    0.125, 255.5, -16.0,
)
EDGES = (0, 1, 1, 2, 2, 0, 2, 3, 3, 4, 4, 1)
POLYGON_INDICES = (0, 1, 2, 2, 1, 4, 3)
POLYGON_OFFSETS = (0, 3, 7)

# Fix these independently of the JavaScript encoder. Offsets are absolute
# within the logical packet body, not the parent's Buffer/ArrayBuffer.
LAYOUT = (
    ("positions", "f32", "f", 3, 0, 60, POSITIONS),
    ("edges", "u32", "I", 2, 60, 48, EDGES),
    ("polygonIndices", "u32", "I", 1, 108, 28, POLYGON_INDICES),
    ("polygonOffsets", "u32", "I", 1, 136, 12, POLYGON_OFFSETS),
)

def golden():
    sections = {}
    payload = bytearray(148)
    for name, label, code, components, offset, length, values in LAYOUT:
        sections[name] = {
            "meshId": IDENTITY["meshId"],
            "topologyRev": IDENTITY["topologyRev"],
            "type": label,
            "components": components,
            "elementCount": len(values) // components,
            "byteOffset": offset,
            "byteLength": length,
        }
        if name == "positions":
            sections[name]["positionRev"] = IDENTITY["positionRev"]
        fmt = f"<{len(values)}{code}"
        assert struct.calcsize(fmt) == length
        struct.pack_into(fmt, payload, offset, *values)
    return {**IDENTITY, "sections": sections}, bytes(payload)

def main():
    op, directory = sys.argv[1:]
    folder = Path(directory)
    expected_meta, expected_bytes = golden()
    if op == "emit":
        (folder / "python.json").write_text(json.dumps(expected_meta), encoding="utf-8")
        (folder / "python.bin").write_bytes(expected_bytes)
    elif op == "verify":
        actual_meta = json.loads((folder / "node.json").read_text(encoding="utf-8"))
        body = (folder / "node.bin").read_bytes()
        assert actual_meta == expected_meta, (actual_meta, expected_meta)
        assert body == expected_bytes
        for _, _, code, _, offset, _, values in LAYOUT:
            assert struct.unpack_from(f"<{len(values)}{code}", body, offset) == values
        print("Python verified 148 bytes, four descriptors and all decoded values")
    else:
        raise ValueError(f"unknown operation: {op}")

if __name__ == "__main__":
    main()

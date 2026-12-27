"""Focused native mixed-count PAIRS regression; reuses the independent rich fixture."""
import argparse
import json
import pathlib
import sys
import bpy
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import verify_native_bridge_edge_loops as oracle

CASES = [
    ("mixed pairs bridge", "e", [4, 4, 6, 6], "rim", dict(type="PAIRS")),
    ("mixed pairs merge", "e", [4, 4, 6, 6], "rim", dict(type="PAIRS", useMerge=True)),
]

def run(path):
    orig = oracle.state()
    rows = []
    for label, mode, sizes, style, options in CASES:
        obj = bpy.data.objects[label]
        ids = oracle.resolve_ids(obj, mode, oracle.geometry(mode, sizes, style)[3])
        options = dict(oracle.DEFAULTS, **options)
        before = orig["objects"][label]["mesh"]
        try:
            outcome = oracle.direct(obj, mode, ids, options)
        except RuntimeError as exc:
            outcome = [str(exc)]
        after = oracle.mesh_state(obj)
        accepted = not options["useMerge"]
        if accepted:
            assert outcome == ["FINISHED"]
            assert oracle.counts(after) == [29, 38, 12], oracle.counts(after)
        else:
            assert oracle.counts(after) == oracle.counts(before)
            # A failed merge may still change transient native selection flags.
        print(label, oracle.counts(before), "->", oracle.counts(after), outcome, flush=True)
        rows.append(dict(object=label, mode=mode, ids=ids, options=options, accepted=accepted,
                         before=oracle.counts(before), after=oracle.counts(after), mesh=after))
    path.write_text(json.dumps(dict(blender=bpy.app.version_string, original=orig, cases=rows),
                               ensure_ascii=False, allow_nan=False))

def main():
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=("create", "oracle", "inspect"))
    p.add_argument("output", type=pathlib.Path)
    a = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
    oracle.CASES = CASES
    {"create": oracle.create, "oracle": run, "inspect": oracle.inspect}[a.action](a.output)

if __name__ == "__main__":
    main()

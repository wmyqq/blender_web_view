"""Test-only one-request bridge to the real PHY-03 scheduler and Blender worker."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "server/modules/phy-03"))
sys.dont_write_bytecode = True
from blender_evaluator import open_blender_session
from frame_batch import FrameBatchScheduler


def main():
    blender, filename, command = sys.argv[1:]
    original = Path(filename)
    request = json.loads(command)
    s = FrameBatchScheduler()
    generation = s.activate(
        source_id=request["sourceId"],
        document_revision=request["documentRevision"],
        parameter_identity=request["parameterIdentity"],
        source_start=7,  # Set by the trusted PHY-03 drop fixture used in this test.
    )
    actual = s.run(generation, [request["frame"]], lambda: open_blender_session(
        blender, original, timeout=20, threads=2
    ))
    print(json.dumps({**request, "matrices": actual[request["frame"]]}, allow_nan=False))


if __name__ == "__main__":
    main()

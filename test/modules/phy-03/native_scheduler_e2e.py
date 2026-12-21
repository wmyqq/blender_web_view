"""Real Blender subprocesses exercise the controller's documented session protocol."""
from contextlib import contextmanager
import importlib.util
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BLENDER = os.environ.get("BLENDER_BIN", "blender")
START, END = 7, 48
CUBE, GROUND = "ScheduledDrop", "ScheduledGround"


def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, ROOT / "server/modules/phy-03" / filename)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    sys.dont_write_bytecode = True
    spec.loader.exec_module(module)
    return module


def fixture(mode, blend):
    args = [BLENDER, "--background", "--factory-startup", "--disable-autoexec", "-t", "2", "--python-exit-code", "17"]
    if mode != "setup":
        args.append(str(blend))
    args.extend(["--python", str(HERE / "native-drop-fixture.py"), "--", mode])
    if mode == "setup":
        args.append(str(blend))
    process = subprocess.run(args, check=True, text=True, capture_output=True, timeout=25)
    line = next(line for line in process.stdout.splitlines() if line.startswith("PHY03_TEST_FIXTURE "))
    return json.loads(line.split(" ", 1)[1])


def verify_matrices(outputs, native):
    for frame, objects in outputs.items():
        assert set(objects) == {CUBE, GROUND}
        for name, cols in objects.items():
            expected_rows = native["rows"][str(frame)][name]
            assert len(cols) == 16
            for r in range(4):
                for c in range(4):
                    assert math.isclose(cols[c * 4 + r], expected_rows[r][c], abs_tol=1e-5), (frame, name, r, c, cols)


def main():
    core = load("phy03_native_scheduler_test", "frame_batch.py")
    native = load("phy03_native_session_test", "blender_evaluator.py")
    with TemporaryDirectory(prefix="phy03-native-e2e-") as work:
        original = Path(work, "untouched.blend")
        authored = fixture("setup", original)
        source_bytes = original.read_bytes()
        direct = fixture("direct", original)
        assert authored["authored"] == direct["authored"]
        assert authored["authored"][CUBE]["location"] == [1.25, -0.75, 4.0]
        keys = {"source_id": "fixture-only", "document_revision": 1,
                "parameter_identity": "native-fixture-A", "source_start": START}
        scheduler = core.FrameBatchScheduler()
        token = scheduler.activate(**keys)
        seen = []

        @contextmanager
        def tracked_session():
            with native.open_blender_session(BLENDER, original, timeout=20, threads=2) as session:
                class Tracking:
                    def capture(self, frame):
                        seen.append(frame)
                        return session.capture(frame)
                yield Tracking()

        actual = scheduler.run(token, [END, 18, START], tracked_session)
        assert list(actual) == [END, 18, START]
        assert seen == list(range(START, END + 1)), seen
        verify_matrices(actual, direct)
        assert actual[START][CUBE][12:15] == [1.25, -0.75, 4.0]
        assert 0.99 < actual[END][CUBE][14] < 1.2

        def must_not_open():
            raise AssertionError("Reverse lookup opened a fresh Blender subprocess even though all rows were cached")

        from_cache = scheduler.run(token, [18, START], must_not_open)
        assert list(from_cache) == [18, START]
        assert from_cache[18] == actual[18] and from_cache[START] == actual[START]

        # Frame 17 was evaluated as an intermediate but never returned. A
        # reverse request for it starts a new disposable process at frame 7.
        seen.clear()
        replay = scheduler.run(token, [17], tracked_session)
        assert seen == list(range(START, 18)), seen
        verify_matrices(replay, direct)

        obsolete = scheduler.activate(**{**keys, "document_revision": 2})
        captured_until_cancel = []

        @contextmanager
        def cancellable_session():
            with native.open_blender_session(BLENDER, original, timeout=20, threads=2) as session:
                class StopAfterNativeFrame:
                    def capture(self, frame):
                        value = session.capture(frame)
                        captured_until_cancel.append(frame)
                        if frame == START + 1:
                            assert scheduler.cancel(obsolete)
                        return value
                yield StopAfterNativeFrame()

        try:
            scheduler.run(obsolete, [START, 20], cancellable_session)
        except core.FrameBatchObsolete:
            pass
        else:
            raise AssertionError("Obsolete frame matrices escaped a real native batch")
        assert captured_until_cancel == [START, START + 1]
        assert original.read_bytes() == source_bytes
        assert fixture("authored", original) == authored
        assert list(Path(work).iterdir()) == [original], "Fixture folder contains unexpected Blender writes"
        print(f"Native Blender {authored['blender']['version']} ({authored['blender']['buildHash']}); "
              "non-default start 7, native parity, reverse cache and replay, cancellation, unchanged authored file")


if __name__ == "__main__":
    main()

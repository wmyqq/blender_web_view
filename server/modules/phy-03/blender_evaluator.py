"""Private headless Blender rigid-body evaluator for trusted self-contained snapshots."""
import argparse
from contextlib import contextmanager
import json
import math
import os
from pathlib import Path
from queue import Empty, Queue
import shutil
import stat
import subprocess
import sys
import tempfile
from threading import Thread

_PREFIX = b"PHY03 "
_MAX_LINE = 8 * 1024 * 1024
_MAX_BODIES = 4096
_OTHER_SIMULATIONS = {
    "CLOTH", "SOFT_BODY", "FLUID", "FLUID_SIMULATION", "SMOKE", "DYNAMIC_PAINT",
    "PARTICLE_SYSTEM", "NODES", "OCEAN", "MESH_CACHE", "MESH_SEQUENCE_CACHE",
}


class BlenderEvaluationError(RuntimeError):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


def _ensure(condition, code, message):
    if not condition:
        raise BlenderEvaluationError(code, message)


def _safe_world(bpy):
    _ensure(bpy.app.background, "NATIVE_CONTEXT", "evaluation requires background Blender")
    scene = bpy.context.scene
    world = scene.rigidbody_world
    _ensure(world is not None and world.enabled and world.collection is not None,
            "NO_RIGID_BODY_WORLD", "snapshot has no enabled rigid body world")
    cache = world.point_cache
    _ensure(cache is not None, "NO_CACHE", "rigid body world has no point cache")
    _ensure(not cache.is_baked, "BAKED_CACHE", "baked rigid-body cache is read-only")
    _ensure(not cache.use_disk_cache and not cache.use_external,
            "EXTERNAL_CACHE", "disk or external rigid-body caches are not supported")
    # Relocating a clone must not silently change its relative asset dependencies.
    _ensure(not bpy.data.libraries and not any(bpy.utils.blend_paths(packed=True)),
            "EXTERNAL_DEPENDENCY", "snapshot has unpacked dependencies or linked libraries")
    _ensure(not bpy.app.autoexec_fail and not any(
        fcurve.driver.type == "SCRIPTED"
        for obj in scene.objects
        for owner in (obj, obj.data, getattr(obj.data, "shape_keys", None))
        for fcurve in (owner.animation_data.drivers
                       if owner is not None and getattr(owner, "animation_data", None) else ())
    ), "SCRIPTED_DRIVER", "scripted object drivers are outside isolated rigid-body evaluation")
    _ensure(not any(obj.particle_systems or any(mod.type in _OTHER_SIMULATIONS for mod in obj.modifiers)
                    for obj in scene.objects), "UNSUPPORTED_SIMULATION",
            "scene contains an unsupported simulation, cache or Geometry Nodes modifier")
    view = bpy.context.view_layer
    objects = sorted(world.collection.objects, key=lambda obj: obj.name)
    _ensure(len(world.collection.all_objects) == len(objects) and 0 < len(objects) <= _MAX_BODIES and all(
        obj.rigid_body is not None and view.objects.get(obj.name) == obj for obj in objects
    ), "UNSUPPORTED_WORLD_MEMBERSHIP",
        "rigid-body world requires directly registered bodies in the loaded view layer within the object limit")
    return scene, cache, objects


def _values(matrix):
    values = [float(matrix[row][col]) for col in range(4) for row in range(4)]
    _ensure(all(math.isfinite(value) for value in values),
            "INVALID_NATIVE_MATRIX", "evaluated rigid-body transform is not finite")
    return values


class NativeEvaluator:
    """In-Blender side; only use in an isolated process with a disposable snapshot."""

    def __init__(self, bpy):
        self._bpy = bpy
        self._scene, cache, self._objects = _safe_world(bpy)
        self._next, self._end = int(cache.frame_start), int(cache.frame_end)
        _ensure(self._next <= self._end, "INVALID_FRAME_RANGE", "invalid native cache frame range")
        self._metadata = {
            "startFrame": self._next, "endFrame": self._end, "matrixLayout": "column-major",
            "objects": [obj.name for obj in self._objects],
            "blender": {"version": bpy.app.version_string,
                        "build": bpy.app.build_hash.decode("ascii", "replace")},
        }

    def ready(self):
        return {"kind": "ready", **self._metadata}

    def capture(self, frame):
        _ensure(type(frame) is int and self._next == frame and frame <= self._end,
                "FRAME_SEQUENCE", "request must be the next integer frame within the native cache range")
        self._scene.frame_set(frame, subframe=0.0)
        _ensure(self._scene.frame_current == frame and self._scene.frame_subframe == 0.0,
                "FRAME_MISMATCH", "Blender did not evaluate the requested integer frame")
        graph = self._bpy.context.evaluated_depsgraph_get()
        matrices = {}
        for obj in self._objects:
            evaluated = obj.evaluated_get(graph)
            _ensure(evaluated.is_evaluated, "MISSING_EVALUATION",
                    "rigid-body object is absent from the evaluated dependency graph")
            matrices[obj.name] = _values(evaluated.matrix_world)
        self._next += 1
        return matrices


def _emit(payload):
    data = _PREFIX + json.dumps(payload, allow_nan=False, separators=(",", ":")).encode("ascii") + b"\n"
    _ensure(len(data) <= _MAX_LINE, "PROTOCOL_LIMIT", "native response exceeded the allowed size")
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()


def _child():
    import bpy

    try:
        parser = argparse.ArgumentParser(description=__doc__)
        parser.add_argument("--snapshot", type=Path, required=True)
        path = parser.parse_args(sys.argv[sys.argv.index("--") + 1:]).snapshot
        _ensure(path == Path.cwd() / "snapshot.blend" and not path.is_symlink(),
                "UNSAFE_SNAPSHOT_PATH", "worker expects its private snapshot.blend in its private cwd")
        try:
            opened = bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        except RuntimeError:
            raise BlenderEvaluationError("OPEN_FAILED", "native snapshot could not be opened") from None
        _ensure("FINISHED" in opened, "OPEN_FAILED", "native snapshot could not be opened")
        worker = NativeEvaluator(bpy)
        _emit(worker.ready())
        while line := sys.stdin.buffer.readline(1024):
            _ensure(line.endswith(b"\n"), "BAD_REQUEST", "invalid or oversized frame request")
            try:
                request = json.loads(line)
            except (UnicodeDecodeError, json.JSONDecodeError):
                raise BlenderEvaluationError("BAD_REQUEST", "invalid frame request JSON") from None
            _ensure(type(request) is dict and set(request) == {"frame"},
                    "BAD_REQUEST", "request must contain exactly one frame field")
            frame = request["frame"]
            _emit({"kind": "frame", "frame": frame, "objects": [
                {"name": name, "matrixWorld": values} for name, values in worker.capture(frame).items()
            ]})
    except BlenderEvaluationError as exc:
        _emit({"kind": "error", "code": exc.code, "message": str(exc)})
        raise


def _file_signature(info):
    return (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns)


def _private_copy(source, target):
    _ensure(source.suffix.lower() == ".blend" and source.is_file(),
            "INVALID_SOURCE", "a regular trusted .blend snapshot is required")
    with source.open("rb") as incoming, target.open("xb") as outgoing:
        before = os.fstat(incoming.fileno())
        _ensure(stat.S_ISREG(before.st_mode) and before.st_size > 0,
                "INVALID_SOURCE", "source snapshot must be a nonempty regular file")
        shutil.copyfileobj(incoming, outgoing, length=1024 * 1024)
        after = os.fstat(incoming.fileno())
        _ensure(_file_signature(before) == _file_signature(after) == _file_signature(source.stat())
                and outgoing.tell() == before.st_size,
                "SOURCE_CHANGED", "source snapshot changed while being copied")


class _ProcessSession:
    def __init__(self, process, timeout):
        self._process = process
        self._timeout = timeout
        self._messages = Queue()
        self._reader = Thread(target=self._read_stdout, daemon=True, name="phy03-blender-output")
        self._reader.start()

    def _read_stdout(self):
        try:
            while line := self._process.stdout.readline(_MAX_LINE + 1):
                # Ignore any other stdout/stderr output and don't relay local paths.
                if not line.startswith(_PREFIX):
                    continue
                _ensure(len(line) <= _MAX_LINE and line.endswith(b"\n"),
                        "PROTOCOL_LIMIT", "oversized native response")
                try:
                    self._messages.put(json.loads(line[len(_PREFIX):]))
                except (json.JSONDecodeError, UnicodeDecodeError):
                    raise BlenderEvaluationError("BAD_RESPONSE", "invalid native response JSON") from None
        except BlenderEvaluationError as exc:
            self._messages.put(exc)
        except OSError:
            pass
        finally:
            self._messages.put(BlenderEvaluationError("WORKER_EXITED", "Blender exited before the expected reply"))

    def _receive(self, kind):
        try:
            message = self._messages.get(timeout=self._timeout)
        except Empty:
            raise BlenderEvaluationError("WORKER_TIMEOUT", f"Blender did not send {kind} in time") from None
        if isinstance(message, BlenderEvaluationError):
            raise message
        _ensure(type(message) is dict, "BAD_RESPONSE", "native response must be an object")
        if message.get("kind") == "error":
            code, explanation = message.get("code"), message.get("message")
            _ensure(type(code) is str and type(explanation) is str, "BAD_RESPONSE", "invalid native error")
            raise BlenderEvaluationError(code, explanation)
        _ensure(message.get("kind") == kind, "BAD_RESPONSE", "unexpected native response kind")
        return message

    def start(self):
        message = self._receive("ready")
        start, end, objects = message.get("startFrame"), message.get("endFrame"), message.get("objects")
        _ensure(type(start) is int and type(end) is int and start <= end,
                "BAD_RESPONSE", "invalid native start/end frame")
        _ensure(type(objects) is list and 0 < len(objects) <= _MAX_BODIES and
                all(type(name) is str and len(name) for name in objects) and len(set(objects)) == len(objects),
                "BAD_RESPONSE", "invalid native rigid-body IDs")
        _ensure(message.get("matrixLayout") == "column-major" and type(message.get("blender")) is dict,
                "BAD_RESPONSE", "invalid native matrix/build metadata")
        self.start_frame, self.end_frame = start, end
        self.metadata = {key: value for key, value in message.items() if key != "kind"}
        self._object_names = frozenset(objects)
        self._next_frame = start
        self._healthy = True

    def capture(self, frame):
        _ensure(self._healthy, "WORKER_FENCED", "worker cannot be reused after a failed or closed frame")
        _ensure(type(frame) is int and frame == self._next_frame and frame <= self.end_frame,
                "FRAME_SEQUENCE", "request must be the next integer frame within the native cache range")
        # A partial I/O or malformed reply fences this subprocess instead of
        # letting a next caller consume a late response from the failed attempt.
        self._healthy = False
        try:
            self._process.stdin.write(json.dumps({"frame": frame}).encode("ascii") + b"\n")
            self._process.stdin.flush()
        except (ValueError, OSError):
            raise BlenderEvaluationError("WORKER_EXITED", "Blender could not receive the frame") from None
        reply = self._receive("frame")
        objects = reply.get("objects")
        _ensure(type(reply.get("frame")) is int and reply["frame"] == frame and type(objects) is list
                and len(objects) == len(self._object_names), "BAD_RESPONSE", "invalid native frame reply")
        result = {}
        for item in objects:
            _ensure(type(item) is dict and type(item.get("name")) is str and
                    item["name"] in self._object_names and item["name"] not in result,
                    "BAD_RESPONSE", "invalid native body in frame reply")
            matrix = item.get("matrixWorld")
            _ensure(type(matrix) is list and len(matrix) == 16 and all(
                type(value) is float and math.isfinite(value) for value in matrix
            ), "BAD_RESPONSE", "invalid native matrix in frame reply")
            result[item["name"]] = matrix
        self._next_frame += 1
        self._healthy = True
        return result

    def close(self, *, require_clean=False):
        healthy = getattr(self, "_healthy", False)
        self._healthy = False
        process = self._process
        try:
            process.stdin.close()
        except OSError:
            pass
        forced_exit = False
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            forced_exit = True
            process.terminate()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
        self._reader.join(timeout=1)
        process.stdout.close()
        if require_clean:
            _ensure(healthy, "WORKER_FENCED", "refusing to complete a fenced evaluator session")
            _ensure(not forced_exit and process.returncode == 0,
                    "WORKER_EXITED", "Blender did not exit cleanly")


@contextmanager
def open_blender_session(blender, snapshot, *, timeout=35, threads=2):
    """Open a fresh evaluator process using a private clone of a trusted source.

    Supply as the scheduler's context-managed session factory. Timeouts apply
    separately to startup/each native frame; callers serialize session calls.
    """
    _ensure(type(timeout) in (int, float) and 0 < timeout <= 300,
            "INVALID_TIMEOUT", "timeout must be finite and positive (up to 300 seconds)")
    _ensure(type(threads) is int and 1 <= threads <= 16, "INVALID_THREADS", "threads must be 1..16")
    binary = shutil.which(os.fspath(blender))
    _ensure(binary is not None, "NO_BLENDER", "trusted Blender executable is not available")
    source = Path(snapshot).resolve()
    script = Path(__file__).resolve()
    with tempfile.TemporaryDirectory(prefix="phy03-evaluate-") as scratch:
        scratch = Path(scratch).resolve()
        copied = scratch / "snapshot.blend"
        _private_copy(source, copied)
        env = os.environ.copy()
        for key in ("TMPDIR", "TEMP", "TMP"):
            env[key] = str(scratch)
        for key, folder in (("BLENDER_USER_CONFIG", "config"), ("BLENDER_USER_SCRIPTS", "scripts"),
                            ("BLENDER_USER_DATAFILES", "datafiles")):
            directory = scratch / folder
            directory.mkdir()
            env[key] = str(directory)
        cmd = [str(Path(binary).resolve()), "--background", "--factory-startup", "--disable-autoexec",
               "--threads", str(threads), "--python-exit-code", "1", "--python", str(script),
               "--", "--snapshot", str(copied)]
        process = subprocess.Popen(cmd, cwd=scratch, stdin=subprocess.PIPE,
                                   stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env)
        session = _ProcessSession(process, timeout)
        completed = False
        try:
            session.start()
            yield session
            completed = True
        finally:
            session.close(require_clean=completed)


if __name__ == "__main__":
    _child()

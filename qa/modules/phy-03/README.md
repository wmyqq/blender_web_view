# PHY-03: Native isolated rigid-body frame evaluation

`server/modules/phy-03/blender_evaluator.py` is the native side of the detached PHY-03 scheduler. It runs Blender in a fresh process on a private clone and returns world-space evaluated matrices; it isn't connected to the public service, viewport or timeline.

## Reproduce

```sh
python3 qa/modules/phy-03/native-evaluator-probe.py --blender /usr/bin/blender
```

The probe makes its own disposable `.blend` files and prints measured JSON. In local **Blender 4.3.2** (build hash reported as `Unknown`), a cube started at Z=4 above a passive plane. The scene timeline started at frame 1 and the saved playhead was frame 22, but the actual rigid-body point-cache range was 11–38. The adapter rejected a first request at 22, began at 11, rejected skipped and out-of-range frames, and then captured each integer through 38. The 28 captures matched direct serial Blender evaluation for both objects exactly (max absolute matrix-element delta **0**). Cube Z at frames 11, 22 and 38 was **4.0, 2.960392, 1.039964**; the plane stayed still. A separate fresh process replayed frames 11–14 identically. A real baked world and a separate source with a relative unpacked dependency were rejected. Source fixture bytes, size, mode, inode, modification/change times and directory contents stayed unchanged. The project's locked **5.3.1 / 6dba84d904e6** build and Windows process behavior have not been tested.

## Session contract

- Call from normal Python: `open_blender_session(blender_path, immutable_blend_path, timeout=35, threads=2)` as a context manager or the scheduler's factory. The entered session exposes `start_frame`, `end_frame`, `metadata` and `capture(frame)`. Frame range comes from the actual point cache, not the scene or preview range.
- `capture` starts at native cache start and accepts only its exact successor until the range ends. It obtains the evaluated dependency-graph object's `matrix_world`, not the authored object transform. Result is `{native_name: [16 finite column-major numbers]}` in Blender coordinates; translation indices are 12–14. Only direct rigid-body world members from the loaded view layer are returned, not non-body objects, constraints, or per-frame meshes. Cancelled work never writes matrices back into the file or authored channels.
- On scheduler activation, pin a specific immutable snapshot plus Blender executable/build, selected scene/view-layer identity and evaluator settings such as threads in `source_id`. Use the actual native cache start for `source_start`, the authoritative document revision, and a `parameter_identity` covering changed physics inputs and any output identity mapping (names are only meaningful within that snapshot). Names are not long-lived browser object IDs. A changed scene, body, constraint, pose, settings, identity map, or build must not reuse an old cache key. The adapter will not catch a caller reusing a semantic identity for different files.
- Each cache miss copies the snapshot and starts a fresh process. This favors deterministic resets over latency. Startup and each response have separate bounded deadlines; a late/failed response fences the session. Closing sends EOF, waits for clean exit, and terminates/kills an unresponsive child. A failed close is not a successful frame batch. Scheduler cancellation is cooperative at native-call boundaries, not an immediate interruption in the middle of a long Blender operation.

## Trust and scope

- Accept only trusted, caller-authorized, self-contained local snapshots and a trusted Blender executable. The clone is private scratch, source file is opened read-only, and Blender opens only `snapshot.blend` in scratch with factory startup, `--disable-autoexec` and `use_scripts=False`; no network operations or file-save operators are requested. This is not an OS sandbox or a safe parser for arbitrary uploaded files. Blender itself may resolve dependencies during opening before metadata is checked.
- The private clone cannot preserve arbitrary relative paths. Refuse linked libraries, file references that aren't packed, external/disk rigid-body caches, and baked worlds instead of replaying different assets or deleting caches. Also fail closed on known other cache-producing/simulation modifiers (including Geometry Nodes), unsupported world membership, and detected scripted object drivers. Those restrictions reflect the current implementation, not general Blender limitations.
- No bake, free-bake, cache deletion, persistent daemon/service, animation-keyframe conversion, UI, remote deployment, or cross-build numerical parity is provided.

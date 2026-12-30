# RENDER-01 - Headless Blender realtime render data passthrough

Issue: #723
PR: #724
Branch: work/render-01-headless-render-passthrough
Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0

## S0 boundary

This card implements one bounded native render result at a time. It does not promise an infinite stream, FFmpeg/WebRTC transport, post-processed 2D output, client-side rasterization, or scene/mesh reconstruction. Every payload must originate in Blender's own headless render pipeline.

## Audit result

- server/index.mjs currently exposes POST /api/preview-frame, but that route only asks the worker for a frame-scoped geometry snapshot and returns the browser model state.
- server/worker.py currently handles preview_frame with scene.frame_set(...) plus snapshot(..., preview=True); it does not call Blender's render operator or read Render Result.
- The existing RPC frame limit is 64 MiB. The leaf bounds one PNG payload to 32 MiB before base64 encoding and includes byte length plus SHA-256 for result validation.
- docs/模块分工与认领.md reserves server/index.mjs and server/worker.py for CORE wiring, so this PR keeps those shared entry points untouched and hands off exact hooks below.

## Leaf files

### server/modules/render-01/headless_render.py

render_frame(frame, scene_name=None) validates a finite bounded frame, temporarily evaluates that frame, calls bpy.ops.render.render(write_still=False, scene=...), reads Blender's native Render Result, saves only a temporary PNG copy, and returns:

- kind: headless-blender-render
- source scene/camera identity
- requested/actual frame and subframe
- engine, dimensions, channel count, byte length, SHA-256
- base64 PNG payload with MIME type

The source .blend is never saved. The frame and image format are restored in finally, including on render or encoding failure. No browser geometry or fake image is constructed.

### src/modules/render-01/render-result.mjs

The transport helper strictly validates request {revision, sequence, frame, object} and native PNG metadata, verifies the payload signature, exact byte lengths, canonical base64 and SHA-256, then provides createRenderResultGate() to reject stale sequences/revisions without overwriting the last accepted result.

### Tests and probe

- test/modules/render-01/render-result.test.mjs covers request allow-list/ranges, native payload/hash validation, no mesh/geometry substitute, stale sequence preservation and revision reset.
- test/modules/render-01/native_render_probe.py builds a tiny isolated test scene only inside the probe, runs the leaf in background Blender Workbench mode, asserts PNG bytes/frame metadata/size and verifies temporary frame/format restoration. It prints RENDER_01_NATIVE_OK on success.

## CORE wiring proposal

Keep the following in CORE shared entry points, not in this leaf PR:

1. Import render_frame into server/worker.py from this module and add an execute() branch for op == render_frame that passes only validated frame and optional scene/object name. Return the leaf result directly; do not call snapshot() or rebuild mesh data.
2. Add render_frame to the server allowed operation set only if the worker RPC is exposed through the existing command path.
3. Add a same-origin/token-protected POST /api/render-frame route next to /api/preview-frame. Require JSON {revision, sequence, frame, object} with the same finite/range rules as validateRenderRequest. Reject a revision mismatch before RPC.
4. Call the transport gate before publishing the RPC result and again before responding. A lower sequence or old revision returns a stale response and leaves the last accepted result untouched. Do not route this result through shape(), because shape() is the mesh/view snapshot contract.
5. Keep the existing queue and timeout policy. A Blender timeout or render failure must return an explicit error and preserve the last accepted result; the temporary PNG is deleted by the leaf.

## Verification commands

    node --test test/modules/render-01/render-result.test.mjs
    BLENDER_BIN=/path/to/blender blender -b --factory-startup --python test/modules/render-01/native_render_probe.py

The native probe is an explicit background Blender check, not a browser Three.js screenshot. The current PR was authored through the GitHub browser because the attached cloud workspace is read-only; CORE should run both commands after fetching the branch and record the actual Blender version/build hash and output line before merge review. Protected main is not merged by this card.

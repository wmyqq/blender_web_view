# CORE-RENDER-01: bounded native headless render passthrough

Issue: #725  
Dependency: RENDER-01 #723 / PR #724 (server/modules/render-01/headless_render.py)

## Scope

This card wires one verified native Blender Render Result through the existing worker stdin/stdout JSON RPC and localhost HTTP server. It does **not** rebuild a scene, serialize Three.js geometry, post-process a 2D image, write a .blend, or start an unbounded stream. One request produces at most one PNG result.

## Runtime contract

- POST /api/render-frame requires the same localhost Origin, x-modeler-token, and JSON content type as the existing preview routes.
- Request fields: revision, finite frame (absolute value <= 1,048,574), positive safe-integer sequence, optional scene name.
- Requests are serialized by the existing queue. Revision and sequence stale checks fail closed with HTTP 409.
- The server sends worker RPC {op: render_frame, frame, scene}. The worker lazily loads the RENDER-01 leaf and calls render_frame(...); the leaf invokes Blender bpy.ops.render.render and copies the native Render Result bytes.
- Successful output is kind=headless-blender-render, source=blender-headless, revision/sequence, frame, scene/camera, and render metadata (engine, width, height, PNG, colorSpace=sRGB, channels, byteLength, sha256) plus base64 PNG bytes.
- Missing leaf, timeout, protocol failure, stale request, or invalid/missing native bytes returns an explicit error. There is no geometry or 2D fallback.

## Boundaries

The native leaf caps a single result at 32 MiB and restores frame/image settings in finally. The server inherits the existing 25-second worker timeout and keeps Cache-Control: no-store. createRenderGate prevents a completed older sequence from replacing a newer result.

## Verification

Protocol tests: node --test test/modules/core-render-01/render-transport.test.mjs.

In a Blender-enabled checkout after #724 is present, run the existing project test suite and a manual authenticated POST to /api/render-frame; verify the response payload hash/byte length against the Blender Render Result and verify no mesh/geometry keys are present. This branch is intentionally not merged into protected main by the card owner.

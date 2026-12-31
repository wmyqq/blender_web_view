# RENDER-02: bounded native Render Result smoke contract

Issue: #729  
Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eabf43ddb50139c524  
Branch: work/render-02-e2e-verification

This document defines the reproducible deployment smoke for the three open render leaves (#724 -> #726 -> #728). It is independent of main and is not a merge or release claim.

## Preconditions

- Use a small trusted .blend fixture with one camera, one mesh, and a deterministic frame.
- Run Blender headless with scripts disabled for file loading. Bind the modeler only to 127.0.0.1.
- Start the worker/API with the fixture as BLEND_SOURCE and a fresh MODELER_DATA directory.
- Record exact Blender and Node versions, fixture SHA-256, API revision, and render engine.

## One-frame native smoke

1. Read GET /api/state and retain the authenticated revision and current frame.
2. POST one bounded request to /api/render-frame with revision, sequence: 1, frame, and optional scene.
3. Require kind=headless-blender-render and source=blender-headless.
4. Require a non-empty PNG/base64 payload. Check the eight-byte PNG signature after decoding, decoded byte length, width, height, format, colorSpace, requested frame, actual frame, sequence, and revision.
5. Confirm /api/preview-frame still returns the original geometry/selection payload and that the .blend file hash is unchanged.

Display the result as the native PNG bytes. Do not rebuild a scene, convert the payload to mesh/geometry JSON, or post-process pixels.

## State restoration and failure matrix

For each row, capture HTTP status, stable error code, revision/sequence, and whether the last valid image stayed unchanged:

| Case | Expected result |
| --- | --- |
| Valid frame | Native PNG envelope and direct image display |
| Render failure or timeout | Deterministic error, no partial/stale image |
| Missing Render Result | Deterministic native error, no fallback geometry |
| Empty, malformed, or oversized payload | Rejected before display |
| Wrong kind/source or malformed dimensions | Rejected before display |
| Older sequence or revision | Rejected as stale; newer image remains |
| Duplicate sequence | Rejected; no replacement |
| Client disconnect/cancel | Request stops; no stale pixels or leaked worker state |

After success and after failure, read native frame/subframe and image-format RNA state again. They must equal preflight values, and no .blend write may occur.

## Finite sequencing bound

Run a finite N-frame probe (recommended N=3) with an explicit maximum, pacing/backpressure, cancellation, and timeout. Record each request and response timestamp, sequence, revision, payload bytes, and outcome. Report measured latency and throughput only for this bounded run; never describe it as an infinite stream or realtime transport.

## Reproducible commands

From a connected workspace:

~~~bash
npm ci
npm run build
BLENDER_BIN=/path/to/blender MODELER_DATA=/tmp/render-02-data BLEND_SOURCE=/path/to/fixture.blend node server/index.mjs
# In another shell, use the authenticated API client to run the one-frame and N=3 probes.
node --test test/modules/render-02/*.test.mjs
~~~

Attach command output, fixture hash, Blender/Node versions, and a short go/no-go note to Issue #729 or its PR. Browser-only observations are not sufficient evidence for this card. No public network exposure, FFmpeg/WebRTC, compositing, filtering, or unrelated UI/mesh changes are in scope.

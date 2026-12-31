# RENDER-02 / CORE-RENDER-02: bounded native Render Result E2E

Issue: #729
Branch: work/render-02-e2e-bounded-result
Base audited: e432cac94544126c6f6c870454c5be2b5fe9a52e
Dependencies under review: PR #724 (RENDER-01), PR #726 (CORE-RENDER-01), PR #728 (UI-RENDER-01)
Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0

## Scope

This card verifies one bounded native Blender Render Result path end to end. It uses the loaded .blend and Blender's own headless render operator/result. It does not rebuild a scene from JSON, convert geometry, edit 2D output, composite/filter pixels, expose a public network stream, or change /api/preview-frame and Three.js mesh/selection behavior.

## Why this is separate

- #724 proves the isolated native leaf and PNG envelope.
- #726 proves request validation, RPC/HTTP wiring, stale gate and bounded transport units.
- #728 proves display validation and revision/sequence UI guards.
- This card is the missing cross-layer proof against a real worker + real headless Blender + HTTP route; unit tests and browser-only fixtures cannot prove that boundary.

## Verification contract

1. Start the existing service with a controlled small .blend and a headless Blender 4.3.2 executable. Do not generate a replacement scene in the test.
2. POST one valid frame to /api/render-frame with the authenticated origin/token and assert a non-empty native PNG, signature, exact byte length, dimensions, source=blender-headless, requested/actual frame, subframe, sequence and revision.
3. Compare /api/preview-frame before and after. Its geometry/result contract must be unchanged.
4. Run a finite N-frame sequence (N explicitly bounded by the test), one request at a time with measured pacing/backpressure. Cancel a queued/in-flight request and enforce the existing timeout. This is not an infinite stream claim.
5. Send duplicate, out-of-order and old-revision responses through the real transport and verify no stale result replaces the last accepted result.
6. Force render failure, missing Render Result, malformed metadata, oversize bytes and client disconnect. Each must return deterministic error metadata, preserve the last accepted result, and leave no temp PNG or source .blend write.
7. Record Blender version/build, commands, request latency, N, accepted/failed counts, timeout/cancel evidence and artifact paths. A no-display headless run is required; browser-only results are insufficient.

## Implementation boundary

Expected production changes, only if E2E exposes a defect, are limited to the render dispatcher/HTTP transport and its tests. Do not touch scene reconstruction, mesh preview, 2D post-processing, FFmpeg/WebRTC, or unrelated UI. Keep this PR independent of merging main; it must report a go/no-go recommendation for #724/#726/#728 rather than merge them.

## Commands

`node --test test/modules/render-02/render-http-e2e.test.mjs`

`BLENDER_BIN=/path/to/blender node --test test/modules/render-02/render-http-e2e.test.mjs`

Before claiming pass, the test must launch the real service/worker against the controlled .blend, assert native PNG bytes and state restoration, and clean all temporary resources in finally paths.

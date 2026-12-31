# RENDER-02: bounded native Render Result E2E handoff
Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0

Status: contract harness committed; native Blender and HTTP E2E remain pending until #724, #726, and #728 are verified together.

## Dependency order

1. [#724 RENDER-01](https://github.com/wmyqq/blender_web_view/pull/724) owns Blender's native `Render Result` leaf and temporary RNA/frame restoration.
2. [#726 CORE-RENDER-01](https://github.com/wmyqq/blender_web_view/pull/726) owns the authenticated `/api/render-frame` bounded transport and stale revision/sequence gate.
3. [#728 UI-RENDER-01](https://github.com/wmyqq/blender_web_view/pull/728) owns direct PNG/base64 display without converting bytes to Three.js geometry.

Do not treat this branch as evidence that those PRs are merged or that the production path has rendered successfully.

## Contract under test

The native response must remain a direct Blender result envelope:

- `kind: headless-blender-render` and `source: blender-headless`.
- `revision`, strictly increasing `sequence`, and frame metadata (`requested`, `actual`, `subframe`).
- `render.format: PNG`, `render.colorSpace: sRGB`, positive `width`/`height`, channel count, byte length, and digest metadata.
- `payload.encoding: base64`, `payload.mimeType: image/png`, and payload byte length equal to the render byte length.
- PNG signature and non-empty bytes must be checked before display.
- No `geometry` or `mesh` fallback is allowed in a native result envelope.

The request boundary is an authenticated `POST /api/render-frame` with finite `frame`, positive `sequence`, current `revision`, and optional scene name. The worker must use the loaded `.blend` and Blender's own renderer; it must not rebuild a scene from JSON.

## Portable harness

The committed test is independent of Blender and the HTTP server so it can check protocol behavior without pretending to be a render smoke test:

```text
node --test test/modules/render-02/render-result-contract.test.mjs
```

It checks:

- PNG signature, canonical base64, byte length and dimensions.
- `blender-headless` metadata and the absence of geometry/mesh substitution.
- revision changes, duplicate sequence, and out-of-order results fail closed.
- finite bounded sequencing and explicit frame-limit rejection.
- bad PNG bytes, mismatched lengths, and oversize output fail closed.

## Required native E2E run

Run only after the three dependency PRs are available in one checkout and a headless no-display Blender binary is installed:

```text
npm ci
npm run build
BLENDER_BIN=/path/to/blender node server/index.mjs
node --test test/modules/render-02/render-result-contract.test.mjs
```

Then issue a bounded request against the local authenticated server using a known `.blend` scene and current state revision. Record the returned envelope, PNG byte count/signature, dimensions, frame identity, render latency, and worker logs. Repeat a small finite N-frame sequence with a hard cap and cancellation/timeout; do not claim an infinite stream.

## State and failure checks

- The worker restores the requested scene's frame/subframe and image-format RNA even when render or extraction fails.
- No `.blend` write is performed by the render leaf.
- Stale revision or sequence responses never replace a newer result.
- Missing Render Result, empty/oversize PNG, malformed metadata, worker timeout/error, and client disconnect produce deterministic fail-closed errors.
- `/api/preview-frame` geometry behavior remains unchanged and is not used as a raster fallback.

## Verification status

This handoff and the contract test were authored in a browser-only workspace. No local Node test, Blender render, HTTP request, latency measurement, or browser display check was executed here. A reviewer must attach those logs/artifacts before marking RENDER-02 verified or recommending merge.

## Explicit non-goals

No scene reconstruction, geometry JSON conversion, Three.js raster substitute, 2D post-processing/compositing/filtering, FFmpeg/WebRTC, unbounded stream, public exposure, or unrelated UI/mesh changes.

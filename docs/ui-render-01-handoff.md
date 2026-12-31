# UI-RENDER-01: native headless Render Result display

Issue: #727
Dependencies: CORE-RENDER-01 (#725, PR #726) and RENDER-01 (PR #724).

## Scope

The timeline result path adds an explicit native-render action. It calls POST /api/render-frame for the authenticated project revision and displays the returned Blender Render Result directly as a PNG data URL. The result is never converted to geometry and the scene is never rebuilt. The existing /api/preview-frame geometry preview path remains unchanged for editing and selection.

## Request and result contract

The UI sends revision, monotonically increasing sequence, current frame, and project scene. A successful response must have kind=headless-blender-render, source=blender-headless, matching revision and sequence, PNG metadata, and a base64 payload with mimeType=image/png. The display exposes requested/actual frame, subframe, dimensions, format/color space, sequence, revision, byte length, scene, and camera metadata.

## Guards

- Revision changes abort in-flight requests, increment sequence, and clear the old native result.
- Stale revision or sequence responses are rejected before image replacement.
- Positive dimensions only, max 8192 per side and 16,777,216 pixels.
- Render/payload lengths must match, be positive, and be <=32 MiB; base64 syntax and decoded length are checked.
- Only PNG/base64/image-png responses are accepted. Native error, timeout, empty, or malformed responses never overwrite a valid newer result.

## Explicit non-goals

No scene rebuild, no image-to-Three geometry conversion, no 2D post-processing, no infinite stream, and no FFmpeg/WebRTC. This is a bounded one-frame native Render Result display.

## Verification

Run from a connected Node workspace:

    node --test test/modules/ui-render-01/native-render-result.test.mjs
    npm run build

Manual verification: authenticate a project with a valid revision, render one timeline frame, and confirm source=blender-headless, PNG, dimensions, sequence, and revision. Change project revision during a request and confirm the stale result is discarded.

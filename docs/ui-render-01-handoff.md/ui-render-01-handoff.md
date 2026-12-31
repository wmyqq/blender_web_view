# UI-RENDER-01: native headless Render Result display

Issue: #727
Dependencies: CORE-RENDER-01 (#725, PR #726) and RENDER-01 (PR #724).

## Scope

The timeline result path now has an explicit native-render action. It calls `POST /api/render-frame` for the authenticated project revision and displays the returned Blender Render Result directly as a PNG data URL. The result is not converted to geometry and the scene is not rebuilt. The existing `/api/preview-frame` geometry preview path remains unchanged for editing and selection.

## Request and result contract

The UI sends `revision`, monotonically increasing `sequence`, the current `frame`, and the project `scene`. A successful response must have `kind: "headless-blender-render"`, `source: "blender-headless"`, matching `revision` and `sequence`, PNG render metadata, and a base64 payload with `mimeType: "image/png"`. The display component exposes frame requested/actual/subframe, dimensions, format/color space, sequence, revision, byte length, scene, and camera metadata.

## Stale, size, and error guards

- A revision change aborts the in-flight request, increments the sequence guard, and clears the old native result.
- A response with a stale revision or sequence is rejected before image replacement.
- Only positive dimensions up to 8192 per side and 16,777,216 pixels are accepted.
- Render and payload byte lengths must match, be positive, and be at most 32 MiB. Base64 syntax and decoded length are checked.
- Only PNG/base64/image-png responses are accepted. Native error, timeout, empty, or malformed responses remain visible as an error or empty state and never overwrite a valid newer result.

## Explicit non-goals

This slice does not rebuild a scene, convert image bytes to Three geometry, apply 2D post-processing, add an infinite stream, or add FFmpeg/WebRTC transport. It is a bounded one-frame native Render Result display.

## Verification

Run from a connected Node workspace:

```sh
node --test test/modules/ui-render-01/native-render-result.test.mjs
npm run build
```

Manual verification should use an authenticated project with a valid revision, render the current timeline frame once, and confirm the image and metadata show `source=blender-headless`, PNG, dimensions, sequence, and revision. Change the project revision during a request and confirm the stale result is discarded.

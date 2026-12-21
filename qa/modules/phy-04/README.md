# PHY-04: Isolated physics timeline

`PhysicsTimeline.vue` is an actual Vue control panel, not a production timeline replacement. It takes one `timeline` controller created with `createPhysicsPlayback`, subscribes to its state, and derives the integer frame range and frame rate from the current document. The component does not own or dispose the controller. Its slider stops automatic playback before a manual request. **Requested frame** shows the last intent (including paused or failed intent); **evaluated frame** shows only the latest accepted pose.

## Reproduce

From the checkout root after installing the locked project dependencies (`npm ci`):

```sh
npm exec -- vite --host 127.0.0.1 --port 5173 --strictPort
# Open http://127.0.0.1:5173/qa/modules/phy-04/demo.html
```

The independent demo uses deliberately delayed, synthetic matrices to move a box placeholder. It doesn't start Blender, edit a file, contact a remote service, or connect to the project viewport. To check the real Vue DOM in trusted local headless Chromium:

```sh
node qa/modules/phy-04/browser-check.mjs --chrome /path/to/chromium
```

The executable must already be installed. The runner uses a private browser profile and an ephemeral loopback-only Vite server, emits JSON, and exits nonzero on assertion, startup or result-timeout failure. It uses the actual browser to mount and interact with the component, while controlling transport replies and playback ticks deterministically. It exercises initial controls, requested/actual divergence, requests resolved out of order, pause during a pending tick, late results from the previous document, manual seek during playback, current failures without clearing the previous pose, and end-of-range controls. This is not a browser-to-Blender acceptance, playback-timing measurement, actual hardware/GPU benchmark, or pixel-level Blender UI comparison.

## Integration boundary

- CORE owns the authoritative document identity (`sourceId`, `documentRevision`, `parameterIdentity`) and the reply bridge. Return request identity and finite **column-major Blender world matrices** for the requested integer frame only after authoritative completion; don't turn a rejected or cancelled backend frame into an empty success. Pass the expected stable object IDs as the document's `objectIds` when known so an incomplete or different pose membership is rejected.
- Mount the panel with the same controller as the scene renderer. Present only matrices in accepted controller state, not from a raw network callback or requested-frame display. The demo's use of `matrix[14]` just shows Blender Z on its box placeholder; the real viewport owns any coordinate-frame conversions.
- Selection locators: `physics-timeline`, `physics-play`, `physics-pause`, `physics-frame-slider`, `physics-requested-frame`, `physics-actual-frame`, `physics-status`. The two counters expose an optional `data-frame`, and status exposes `data-phase` and `data-playing`. Demo-only locators `physics-demo-pose` and `physics-demo-revision` aren't API commitments.
- The existing `src/Timeline.vue`, public transport, backend router and startup defaults are unchanged.

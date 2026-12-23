# Lasso Select frontend acceptance

From checkout root run:

```
node --test test/modules/lasso-select/*.test.mjs
node --test test/modules/circle-select/*.test.mjs test/loop-depth-pick.test.mjs test/modules/mesh-23/proportional-ui-integration.test.mjs
```

The nine Lasso tests cover real Three point/edge/face screen projection, concave simple polygon and clipped geometry, actual source face-ID/depth/context occlusion witnesses, native edge full-change priority, X-ray replacement, strict path/budget refusal, original selection/history, and release-only capture. Actual Vue App and viewport event handlers are compiled/executed from the checkout with a deterministic DOM/pointer harness, including ordinary RMB context menu, SVG path, resize, focus, modal, scope ABA and lost-pointer cancellation.

Blender 4.3.2 default selection keymap/source establishes Ctrl+RMB add / Ctrl+Shift+RMB subtract, and toolbar lasso replacement. This implementation provides X-ray-only explicit replacement, with 8k original V/E/F and 12k triangle caps, 128 path point cap, 16 ms soft release budget and 120k work budget; over-limit or ambiguous shape cancels the entire gesture. Solid-mode real geometry ray witnesses conservatively omit tiny partly visible details rather than asserting Blender GPU exactness. No geometry transaction or archive write is made. These tests are not a real Chrome, GPU, Windows or Blender 5.3.1 result.

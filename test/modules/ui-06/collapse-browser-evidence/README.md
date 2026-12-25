# UI-06 Collapse temporary browser acceptance

Exact main 2a82513dc26ab77873cfb8ac93fa3f57d3aa8feb + UI-06 leaf
cbd12bc317a032e2cf78c983b3ad0b616f0b29ec. Chrome for Testing headless shell
159.0.8154.112 (SwiftShader) and Blender 4.3.2. 31/31 focused tests,
Vite build passed, additional 2/2 real native HTTP tests on exact
integrated main (invalid/stale/replayed proof and feature opt-out).
The temporary App patch is the executed QA hookup, not production
integration. It uses mergePointerAllowed(weldScope.value), already
parameterized with collapseMenuAvailable.value, equivalent to the
documented conjunction. Production must restore canvas focus first
and reacquire and validate live context before running captured intent.

Wide 1440×900 mouse and 880×800 keyboard each exercised:
- Empty or partial path, and edge-domain selection disabled.
- First native preview sequence 1 canceled with matching nonce and actual
  server cancelled:true. Confirmed archive and journal unchanged.
- Second independent native preview provided a distinct proof, exact raw
  native coordinates and a single collapse_wire commit. Real Ctrl+S
  download independently reopened in Blender, matching direct
  bpy.ops.mesh.merge(type='COLLAPSE',uvs=False) at 1e-6 quantization.
- Two separate selected vertices, not one global center:
  (1.9672836065292358,0,0), (14.299999237060547,2.299999952316284,0).
  Protected points (30,0,0), (32,1,0), (40,0,0) and their edge preserved.
  8V/4E/0F → 5V/1E/0F, vertex mode.
- Explicit Ctrl+Z restored exact original archive bytes; original source
  never modified.

A separate actual feature-disabled server had valid complete wire
selection, but row remained disabled; zero preview/cancel/edit,
unchanged archive/journal/source. Proofs in JSON are retired or consumed
ephemeral values from isolated synthetic local test servers, not user
secrets. No claim of arbitrary geometry, full attributes, production
App wiring or Blender 5.3.1 pixel parity.

## Reproduce

Use fresh exact main, overlay exact leaf src/modules/ui-06 and
test/modules/ui-06, apply App-test-only.patch only in disposable copy.
npm ci; npm run build. Focused:
node --test test/modules/ui-06/menu*.test.mjs test/modules/mesh-43/{collapse-controller,collapse-ui,preview-proof}.test.mjs
Then BLENDER_BIN=/usr/bin/blender node --test --test-concurrency=1 test/modules/mesh-43/collapse-http.test.mjs

Copy evidence outside automatic test discovery; rename browser-check.mjs.txt
to browser-check.mjs. Run:
node browser-check.mjs --app /path/to/disposable/repo --chrome /path/to/chrome-headless-shell --leaf cbd12bc317a032e2cf78c983b3ad0b616f0b29ec
Then repeat with --disabled --layout wide. Inputs and independent oracle
are supplied or regenerate with blender -b -t 2 --python create.py -- /path/to/evidence.

The subset excludes original downloads, screenshots and logs; their
original hashes (as well as the original README and runner filename)
remain in full-run.SHA256SUMS. summary.json and enabled/disabled
browser.json record the actual results. All fixtures synthetic.

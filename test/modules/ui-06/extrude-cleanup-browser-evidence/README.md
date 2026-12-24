# UI-06 Extrude / Clean Up temporary browser acceptance

Exact main d30d55e3c2e4bf3db4e013b7de7709aded137887 + UI-06 leaf
77cc2621b1bd1d0259003724625c36c3be8955be. Chrome for Testing headless shell
159.0.8154.112, software WebGL2, Blender 4.3.2. Focused tests 37/37, Vite
build passed. All 12 primary browser cases (1440×900 real mouse, 880×800
keyboard including repeated Enter) passed, plus a separate wide Spin
negative/positive run. Each actual confirm sent exactly one existing
native edit op. Planarize is an immediate existing command; Esc before
selection does not write, and choosing it once writes exactly once.
For the other five, modal cancellation does not change confirmed archive
or journal bytes. Empty selection disables each leaf. All native downloads
were reopened independently; coordinates and coordinate-based connectivity
agreed with the separately produced native oracle at 1e-5 quantization.

| Command | Domain | Native result V/E/F |
| --- | --- | --- |
| extrude_along_normals (adjacent cuboid faces 3,5, distance .2) | face | 14/24/12 |
| spin_wire (edge chain 0,1, local Z, origin, 90°, 4 steps) | edge | 15/22/8 |
| delete_loose (vertices/edges true, isolated faces false) | vertex | 4/4/1 |
| dissolve_degenerate (short edge 1, threshold .09) | edge | 3/3/1 |
| planarize_faces (warped quad 0) | face | 4/4/1 |
| split_nonplanar_faces (faces 0,1, angle 5°) | face | 8/9/3 |

Spin face domain, incomplete single edge and invalid 360° input fail
closed; default 90°/4 selects exactly the native terminal ring
(vertices 12,13,14; edges 17,18). This does not claim full-turn support or
unrestricted native operator parity. The normals oracle uses direct native
region extrusion and independent analytical adjacent normal displacement,
rather than calling the worker. The other five use direct native bpy.ops.

## Reproduce

1. Use a disposable checkout of exact main, overlay exact leaf
   src/modules/ui-06 and test/modules/ui-06, apply App-test-only.patch.
   That patch is the executed QA integration, not proposed production
   dispatch. Production should restore canvas focus before reacquiring
   and validating live context, then dispatch the captured immutable action.
2. Run npm ci and npm run build. Node focused tests:
   node --test test/modules/ui-06/menu*.test.mjs test/modules/mesh-{35,36,37,38,39,41}/*ui.test.mjs
3. Copy the evidence directory outside automatic test discovery, rename
   browser-check.mjs.txt and spin-negative.mjs.txt to .mjs. Run:
   node browser-check.mjs --app /path/to/disposable/repo --chrome /path/to/chrome-headless-shell --blender /path/to/blender --command normals --leaf 77cc2621b1bd1d0259003724625c36c3be8955be
   Repeat with spin, loose, degenerate, planar, nonplanar. Then use
   spin-negative.mjs with --command spin --layout wide. The scripts
   use actual CDP input and native downloads, private temp state and oracles.
   The supplied synthetic source and independently generated oracle archives
   can also be regenerated using blender -b -t 2 --python create.py -- /path/to/evidence.
4. summary.json and each command's browser.json record requests/results.
   spin-negative/browser.json records the additional controls. This
   repository subset omits original download files, screenshots and logs;
   original hashes are retained in full-run.SHA256SUMS (including original
   README and runner filenames). No user character was used.

No full UV/material attribute equivalence, production App hookup, or Blender
5.3.1 pixel parity is claimed here.

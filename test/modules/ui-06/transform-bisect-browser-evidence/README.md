# UI-06 Transform / Bisect temporary browser acceptance

Exact main 01a859059097a00920a0265b57f16c5876105249 + UI-06 leaf
b1d8312d29051c70c606ffcc7aa046beafc52d46. Independent Chrome for Testing
headless shell 159.0.8154.112, software WebGL2, Blender 4.3.2. Six successful
cases: 1440×900 mouse and 880×800 keyboard (including repeated Enter) for
each of To Sphere, Shrink/Fatten and Bisect. Each confirm sends exactly one
existing edit op; empty selection disables the leaf; cancellation leaves the
journal and confirmed archive unchanged. Ctrl+S downloads independently
reopen and their coordinates/connectivity match direct native bpy.ops
oracles at 1e-5 quantization:

- to_sphere: 4V/4E/1F, factor 1, four points at radius 1.5, vertex domain.
- shrink_fatten: 8V/12E/6F, distance 0.25, coordinate magnitudes 1.14433753490448, vertex domain.
- bisect_mesh: 12V/20E/10F, local X offset 0, keep BOTH, no fill, edge domain.

Source hashes unchanged; Node focused tests 32/32 (16 leaf + 16 main
MESH31–33); Vite build passed. Not full attribute equivalence or production
integration. No Blender 5.3.1 pixel parity claim.

## Reproduce

1. Use a disposable checkout of exact main, overlay exact leaf
   src/modules/ui-06 and test/modules/ui-06, and apply App-test-only.patch.
   The patch is the executed test artifact, not a proposed production
   dispatch. In production use the leaf README's restore-focus-then-reacquire
   live scope/permissions pattern, dispatching the captured immutable action.
2. Run npm ci and npm run build. Focused tests:
   node --test test/modules/ui-06/menu*.test.mjs test/modules/mesh-{31,32,33}/*ui.test.mjs
3. Copy this evidence directory outside automatic test discovery, rename
   browser-check.mjs.txt to browser-check.mjs. Run each command:
   node browser-check.mjs --app /path/to/disposable/repo --chrome /path/to/chrome-headless-shell --blender /path/to/blender --command sphere --leaf b1d8312d29051c70c606ffcc7aa046beafc52d46
   Repeat with shrink and bisect. Real CDP keyboard/mouse, private temp
   state, download and native oracle comparison. Use supplied exact native
   synthetic inputs and oracle files, or regenerate using
   blender -b -t 2 --python create.py -- /path/to/evidence.
4. summary.json records six cases; each command's browser.json records
   details. This subset excludes the six original downloads and screenshots;
   original hashes are retained in full-run.SHA256SUMS, including original
   README and runner filenames. The included sources and native oracles
   match the full-run manifest.

The native oracle and all fixtures were generated specifically for QA, and
are not any user character asset.

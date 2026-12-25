# UI-06 individual face extrusion temporary browser acceptance

Exact main abfd990f1dfc3ec5397ff19d13fec44092a42141 and leaf
31a1949c4872fd319b8a20d0f062f3d82da447a2. Independent real browser and native
Blender 4.3.2 acceptance on a disposable App hookup only, not production integration
or Blender 5.3.1 pixel parity.

Headless Chrome for Testing 159.0.8154.112 (software WebGL2/SwiftShader):
1440×900 mouse and 880×800 keyboard (including repeat Enter). In both cases
the Mesh → Extrude → Individual Faces entry opened the existing MESH-27
dialog, wrong vertex domain was disabled, cancel left journal and confirmed
archive byte-identical, confirmation sent exactly one
`extrude_individual_faces` edit with revision 0, object Separate, face ids [0,1],
local distance 0.25. Real Ctrl+S download and independent Blender reopen:
16V/24E/10F, caps [0,5] selected, face mode, original source unchanged.
The recorded native arrays and exact request are in browser.json; no claim
of arbitrary geometry, full UV/material attribute coverage, or production
menu race acceptance. Node focused test suite 20/20; Vite build passed.

## Reproduce

1. In a disposable checkout of the exact main commit, copy src/modules/ui-06
   from the exact leaf commit. Apply temporary-App-hookup.patch only to that copy.
   The patch is the executed test artifact, not the proposed production dispatch.
   In production, follow the leaf README: restore canvas focus then reacquire
   live scope and permissions, as focus event handlers may change state.
2. Run npm ci and npm run build; the focused tests are
   node --test test/modules/ui-06/menu*.test.mjs test/modules/mesh-27/individual-extrude-ui.test.mjs
   (copy the exact leaf tests too).
3. Copy this evidence directory outside automatic test discovery. Rename
   browser-check.mjs.txt to browser-check.mjs and run:

       node browser-check.mjs --app /path/to/disposable --chrome /path/to/chrome-headless-shell --blender /path/to/blender

   The runner uses real CDP keyboard/mouse and DOM observations, private temp
   state and profiles, and independent native file readback. It prints the
   output directory. The fixture is synthetic; to regenerate rather than
   reuse its exact source.blend:

       blender --background --factory-startup --disable-autoexec --python-exit-code 17 -t 2 --python create.py -- source.blend

   New Blender archive byte hashes can differ. The original two downloads
   and two screenshots are omitted from this repository-size subset, with
   original hashes preserved in full-run.SHA256SUMS.

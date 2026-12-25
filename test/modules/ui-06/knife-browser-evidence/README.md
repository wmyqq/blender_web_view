# UI-06 Knife menu: disposable real browser / native archive acceptance

This verification used main e71860dab7e4938cae01db37bb97ba01bd794433 and exact UI-06 leaf
06b2e519d922e7c931d7a5c6eaca7ea2c73b68b5 (all five leaf source files independently byte-compared).
It does not modify or test production App wiring. Headless Chrome for Testing
159.0.8154.112 used the ANGLE SwiftShader launch flags. Both native service and
independent archive reopen used Blender 4.3.2 (build Unknown).

The wide 1440×900 actual mouse and compact 880×800 actual keyboard (including
repeat Enter) menu launch both restore canvas focus and reveal the existing
Knife instruction overlay; Knife Project stayed disabled. Escape yielded no
edit request and byte-identical history JSON and confirmed archive. Next launch
in each layout clicked two original boundaries; confirmation was the sole edit
POST. Mouse/single-face produced 8V/10E/3F and selected edge 9; keyboard/two-face
produced 9V/12E/4F and selected edges 10,11. Both independent native readbacks
showed Edge mode, original 6 vertices unchanged, and the added vertices/edges
in the recorded native arrays. Source remained byte-identical, and each actual
download hash equalled the backend confirmed checkpoint hash. The browser runner
doesn't compare every UV/material attribute; no 5.3.1 pixel parity claim.

## Reproduce

1. Assemble a disposable source checkout at the main hash above, copy the exact
   src/modules/ui-06 directory from the leaf hash, and apply
   temporary-App-hookup.patch only to that copy.
2. In the disposable checkout, run npm ci then npm run build.
3. Copy this evidence directory outside the repo's automatic test discovery,
   rename browser-check.mjs.txt to browser-check.mjs. Run:

       node browser-check.mjs --app /path/to/disposable --chrome /path/to/chrome-headless-shell --blender /path/to/blender

The runner creates private temporary state and profile and prints the result
folder. It uses real CDP keyboard and mouse plus DOM observations only; never
mutates Vue state or triggers an edit from JavaScript. It verifies real POST
payloads, native archives, and all no-write conditions.

The retained source is the two-face subset of the existing native test fixture.
To regenerate rather than reuse, run:

    MESH22_VISUAL_ONLY=two blender --background --factory-startup --disable-autoexec --python-exit-code 17 -t 2 --python path-fixture.py -- source.blend

Byte hashes of a newly generated Blender file may differ.

The two native JSON files are extracted from the browser run's independently read
native archives. The six screenshots and two actual downloaded archives are
not retained in this repository-size subset; their original SHA-256 values are
in full-run.SHA256SUMS together with the exact browser.json hash. The result
was not a product merge or formal same-version parity test.

# IO-01 + IO-02 · Shared App/native wiring recheck

The original IO01 and IO02 operator leaves remain unchanged. This wiring exposes both explicit read-only routes in the real File > Export menu. Both use the immutable current archive and shared serial queue, independent native process, exact requested scope and format, local authorization and revision validation. Export modal ownership blocks competing keyboard/menu intents even before its portal mounts. Confirmed shape-key preview/cage owners refuse opening an export dialog; no transient preview is presented as a saved export. Ordinary named `.blend`, existing REF/KEY/MAT/mesh operation guards, and strict primitive F9 guards are unaffected.

The known OBJ/FBX activity-scene hidden-object distinction is displayed next to the range selection, without changing the native export algorithms. The pre-existing App extraction fixtures explicitly model reference-image dialog closed state and inactive shape cage, rather than bypassing the real guards. Native REF pointer capability and shape-cage contextmenu guard are tested.

A joint browser/native regression can use the existing shared fixture (IO01 and IO02 native fixture content is identical). From repository root, build first:

```
npm run build
blender -b -Y -t 1 --python-exit-code 13 --python test/modules/io-01/verify_native_gltf_export.py -- create /tmp/io-joint-source.blend
```

Create an isolated evidence directory with `browser-data` as the MODELER_DATA subdirectory, and start `BLEND_SOURCE=/tmp/io-joint-source.blend MODELER_DATA=<evidence>/browser-data PORT=0 BLENDER_BIN=blender node server/index.mjs`. Copy `probe-joint-current-app.mjs.txt` into the evidence directory as .mjs, then run it with arguments `<MODELER_READY port> <evidence> <Chrome executable> /tmp/io-joint-source.blend`; provide `PLAYWRIGHT_CORE_PATH` if playwright-core is not locally installed. The script exercises both real menu routes, each dialog's cancel, selected GLB/OBJ at 1440px and entire-scene glTF/FBX at 1000px, downloads actual Blender native exports, and proves no edit request or change to archive/journal/source. Inspect the downloaded GLB and glTF ZIP using the existing IO01 `inspect` Python action; inspect OBJ ZIP and FBX using IO02 `inspect` with `OBJ X Z` or `FBX X Z`. These are functional correctness checks, not performance tests.

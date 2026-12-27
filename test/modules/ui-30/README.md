# UI-30 Native UV Editing Workspace

The factory fallback is measured from Blender 4.3.2 RNA; source layouts are accepted only for an actual UV Editing screen with a left UV Image Editor, adjacent right VIEW_3D, and the native Outliner/Properties column. The UV workspace itself is browser-only layout state; it never writes the .blend. Imported unsupported/custom layouts use the measured factory arrangement rather than claiming a source match.

Pure checks:

    node --test test/modules/ui-30/uv-workspace.test.mjs test/native-layout.test.mjs

Manual real browser checks (no benchmarks). Build the application, start a disposable server with BLEND_SOURCE set to a factory cube .blend that retains the UV Editing workspace and UVMap, unique MODELER_DATA, and random local PORT=0. Use the printed port, separate evidence folder, and installed Chrome executable. Copy the .mjs.txt probes outside the test tree before running:

    node /tmp/ui30-browser.mjs <port> <evidence-directory> <chrome-executable>
    node /tmp/ui30-ordinary-retention.mjs <port> <evidence-directory> <chrome-executable>

Set PLAYWRIGHT_CORE_PATH to the local Playwright Core entry if needed. These verify only authorized disposable synthetic data: native area proportions, horizontal 720px layout, drag and keyboard splitter, region-specific actual rendered pan/zoom and focus, ordinary workspace restoration, and exact archive SHA/revision with no write requests.

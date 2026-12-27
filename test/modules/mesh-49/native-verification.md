# MESH-49 native and HTTP verification

Run against the integrated checkout, after building once so the production HTTP server can start:

```sh
npm run build
node test/modules/mesh-49/verify_http_bridge_edge_loops.mjs --app . --evidence /tmp/mesh49-http-evidence
```

Requires Blender on PATH (or set `BLENDER_BIN`). The command uses its own fixture and temporary archive. Default Node test discovery does **not** invoke Blender or treat the independent HTTP run as complete. The fixture-and-oracle Python script only uses Blender Python APIs; it does not import any worker module.

The fixture covers positive and negative twist, open/closed loops, unequal counts, closed and pair pairing, vertex/edge/face selection, patch interiors, merge with shared boundary geometry, paths/surfaces/linear interpolation, all six profiles, and the Blender 4.3.2 upper limit of 1,000 cuts on a tiny valid selection. The comparison reopens the produced `.blend` in Blender and matches the whole cage by incidence, including oriented faces and corner-indexed attributes. Ephemeral indices may reorder; native interpolation of otherwise equivalent CLOSED/PAIRS cases has single-precision coordinate drift. UV/pin flags, generic attributes, material assignment, visibility and selection must remain semantically equivalent; unrelated objects and scene data must match exactly.

Two failure examples deliberately call Blender's operator directly. Both return `FINISHED` with an informational warning for a single rim. With one selected face fan, Blender also removes its cap and internal diagonals before failing to bridge. The web endpoint must reject both without writing; neither a native return code nor a change in element count is sufficient to authorize a commit.

The HTTP run separately validates invalid parameters, stale and unauthorized requests, one-use proofs, target/preview switching, legacy preview coexistence, cancellation, feature opt-out and exact archive-byte Undo/Redo, including after server restart. It is a functional correctness check, not a performance test or Blender-version/UI parity claim.

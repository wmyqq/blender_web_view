# MAT-19: already-evaluated classic modifier Solid Material RGB

This leaf uses real Blender via `BLENDER_BIN` (default `blender`) and an isolated HTTP worker. No renderer, browser, network service or external model is required.

- `fixture.py`: creates a native multi-object scene, then independently reopens it for a native oracle (ordered raw and evaluated vertices/edges/faces/loop triangles with polygon IDs, slot links/effective RGB, material indices, modifier settings and native selection/frame).
- `budget-domain.py`: proves exact evaluated owner/data identity, rejects raw or foreign domain, preview, mixed/disabled/GN/instances; on actual evaluated meshes checks all four independent aggregate color budget dimensions. The production caps remain 30000 faces, 120000 loops, 256 slot rows and 150000 vertices+loops. Reduced test caps let a tiny native fixture independently exercise every overflow before the color collector runs.
- `evaluated-http.test.mjs`: ten object snapshots, every available geometry row against the native oracle; 41 actual evaluated color surfaces (five active variants plus four existing evaluated context variants), all triangles carry exact matching polygon IDs. Solidify EXTRUDE and NON_MANIFOLD create different face order with identical topology counts and use authored material/rim offsets; Triangulate and Weld change face counts/order; Edge Split changes edge/vertex counts. Tests actual OBJECT color override, cleared OBJECT override with DATA fallback and DATA color. Previously unadmitted EdgeSplit context stays original; a mixed stack remains gray, disabled stack stays unpromoted, GN reorder/instance remain gray, frame preview remains read-only. Native archive/metadata/source bytes unchanged across all snapshot queries; native reopen matches full oracle.

Run after Vite build:
```sh
node --test test/modules/mat-19/evaluated-http.test.mjs
```
Verified Linux Blender 4.3.2. Other Blender versions not claimed tested. This is a test of display color only, not material/shader/texture functionality or expansion of geometry evaluation.

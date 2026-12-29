# CLEANUP-01 duplicate leaf handoff

- Dot-ID: `f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379`
- Issue: #468
- Scope: remove duplicate production leaves and isolated fixtures from MESH-124 through MESH-127. This is file-level cleanup, not a revert of historical merge commits.

## Why

A fresh-main comparison found four duplicate native adapters:

- MESH-124 `fill_holes` overlaps `server/modules/mesh-89/fill_holes.py` and `mesh-90/native_fill_holes.py`.
- MESH-125 `dissolve_degenerate` overlaps `server/modules/mesh-39/degenerate_dissolve.py`.
- MESH-126 `edge_collapse` overlaps `server/modules/mesh-96/native_edge_collapse.py`.
- MESH-127 `convex_hull` overlaps `server/modules/mesh-92/native_convex_hull.py`.

The cleanup deletes only `server/modules/mesh-124..127` and `test/modules/mesh-124..127` files. Existing adapters, historical commits, and shared CORE files remain untouched. No `docs/mesh-124..127` files were present on main.

## Verification target

After merge, rerun Python compilation for retained adapters, `node --check` for Node entry points, App source sanity, and the Vite build. Removed paths must be absent and retained adapters must remain present.
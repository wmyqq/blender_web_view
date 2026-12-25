# UI30 prospective quad/public contract – detached source only

Base: disabled App/server integration tree
`0c854b6e0c28277e59c2808f5d96448187e3e6cd/1371`. No existing files modified;
no App, viewport, server/index, worker, broker, existing request/wire DTO,
tetra-only product contract, route, default flag or dependency changes.
Neither new detached leaf is imported by the current product. The current
ordinary tetra product remains disabled pending genuine broker admission.

## Geometry boundary

Initial known source scope only: ordinary exclusive local meshes consisting of
nondegenerate original triangles and strictly convex planar quads, consistent
oriented edge incidence (no loose, duplicate, hidden or nonmanifold cage),
identity linear basis + finite translation (the actual fixture transforms
including other-scene S). No arbitrary transformed-f32 plane approximation,
n-gons, concave/nonplanar/bowtie/collinear faces, linked/override or evaluated
source, modifiers, unsupported peer/domain, unknown reserved attributes or
unknown attribute types.

- `quad-public-geometry-draft.mjs` validates the actual browser/worker public
  original local geometry, decimal round(f32,7) coordinates (integer decimal
  grid, rejection-only BigInt convexity/coplanarity), original edges/faces,
  ordered actual [v0,v1,v2,polygonIndex] triangles. Counts are independent
  V/E/F/corners/triangles; exact oriented outer boundary and opposing internal
  diagonal envelope, not an inferred triangulation. No tessellation.
- `quad-native-geometry-draft.mjs` validates exact native v3 raw f32 hex,
  original edges, original faces, faceLoops running ranges, actual loops,
  exact native triangle ordinal/corner/vertex/polygon provenance and
  corresponding resource triangleCount. All raw meshes and unique owner
  association, including unselected/other-scene S, not just active mesh.
  Local/world source convexity checked with exact f32 units. Current known
  identity+translation transform correspondence confirmed independently;
  numeric zero tolerated as signed-zero on that comparison only; raw typed
  bit strings remain exact in full protected before/after. Typed structural,
  selection/sharp/seam/material/UV attributes and exact typedCells count,
  known ordinary POINT FLOAT, exclusive DATA material ownership and budgets.
- Detached `server/modules/ui-30-object-select/selection-contract-quad-draft.mjs`
  preserves the original proof/protected-row/selection/active/one-use/OBSERVE
  first and result semantics. Its private native child ABI is explicitly
  UI30_COLD_SELECTION_V2_QUADS to match actual v3 receipts, while public
  request/result DTOs remain unchanged. Other differences are only geometry validation:
  current public vertices are **local**, matrix separate; compare native
  rounded local coordinates, the separate native matrix, exact original
  edges/faces and **exact native measured ordered triangle rows**. Both legal
  diagonals may satisfy shape alone; substituting the other native/public
  diagonal or changing triangle order fails the independent receipt binding.
  No fallback to old v2 raw shape (faceLoops/triangles/triangleCount required).
- Detached `native-select-ui-quad-draft.mjs` has the same owner/focus/epoch/
  immutable local seed/actual-result one-use lifecycle as the currently
  disabled UI leaf, only its public geometry acceptance calls the new
  rejection-only validator. It issues the existing DTO in pure tests only.
  Future integration must be separately qualified via genuine server capability;
  no detached source module confers activation or actual broker readiness.

## Exact evidence boundary

The fixture JSON contains sanitized known **test** data only, extracted from
prior genuine fixed official Linux5.3.1 native AUTHOR+independent INSPECT:

- cube: archive SHA256 bb5765ecd1904433cc191cb318e225c3483ebd5132e37c00fe5d4272c5b4da6c;
  independent proof da692259294fbcd6d986b25f03cc996f3ca00f7ff099cf06debf7c438e933d02.
  A/B/C 8V12E6F24corners12 native tri, S actual tetra protected.
- mixed: archive SHA256 339002192d2485dc7fb39d7acfd2e10eae25e080bc9219cab48c2b94597301c4;
  independent proof 321fa5fbf9fa6772254db98aef7b8cf49dc2feb4b537d918479d748551066310.
  A 8V13E7F26corners12 native tri, B/S actual tetra, C cube.

Both real fixture AUTHOR/INSPECT diagnostics had **zero stock dispatch**,
source archive unchanged. Separate subsequently authorized fixed cube cold
OBSERVE/ACT actually dispatched one stock SELECT on the exact same raw
archive. Historical original receipt SHA256 OBSERVE
91d0edd3026d3872995e9fcfa475305fadae63e61ab9f9ba63abf6080b6d3da4, ACT
715bb0b0ac4ec0cabb94fe2d51a0fde623171236c8fae0965b9cd8c3d9fe4e56.
The pure test consumes both genuine receipts unchanged with their exact
requestId/operationId, actual ABC/A FINISHED, actual source/private clone
unchanged; no new stock or HTTP. Actual fixture publication/UI envelopes
remain synthetic. The portable JSON retains exact measured native before rows and
independently called worker bits(me,matrix_world) rows. Those genuine worker
tri/face/edge arrays are reused without triangulation. World vertices are
not actual product display local publication; the pure test explicitly
constructs a synthetic local fixture projection from measured integer local
raw coordinates + separate matrix and checks that substituting measured world
vertices fails. Actual cached local product snapshot still requires separate
genuine qualification. All additional cube/mixed multi-action and negative transport wrappers are
**synthetic replay**. Only the explicitly named historical fixed cube
OBSERVE/ACT uses genuine measured prior stock receipts; no actual cached
publication, new stock, HTTP or browser evidence is claimed. Rejection tests include correlated raw wrong corner/triangle/
resource count/typed attr/world/linked-owner/unrelated state, valid alternative
diagonal/order, signed-zero drift, and strict one-use source/result/active.

No actual native runtime, HTTP service, browser, product broker or public
deployment was launched for this source qualification. Future mixed/wider native v3 stock, real main cached local publication, exact
broker admission and browser are distinct gates; no old tetra result reuse.
The obsolete preliminary f9ebe949 draft did not use the correct private ABI;
this separate v2 draft fixes it and does not reuse its synthetic pass as actual.

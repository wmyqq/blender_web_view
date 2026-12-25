# UI30 V2_QUADS prospective App/UI lane (detached, TEST-only)

This is additive source/test work from exact published renamed native source
**563fa5d5bc132d1ef97624846fa39a919fab1995 / 1396**. No existing App,
viewport, server/index, worker, tetra transport/controller, broker or
existing request/receipt files are modified. No executable production import,
real HTTP route, broker readiness, capability activation, Blender invocation,
or browser operation is introduced. `UI30_QUADS_PRODUCT_DEFAULT=false`;
the lane harness requires a separate explicit test-only DI gate. Current
tetra B-v2 fixed-fixture HTTP 15/15 is **not** a mixed/quad HTTP result.
The known cube and mixed renamed native OBSERVE/ACT two-process results
are fixed fixture native-only, not physical UI, general admission or HTTP.

## Proposed separate public test-only ABI (not deployed)

Existing tetra V1 stays unchanged. Prospective QUADS V2:
- `UI30_SELECT_SCOPE_REQUEST_V2_QUADS`: exactly `{schema,session}`.
- `UI30_SELECT_SCOPE_V2_QUADS`: exact V1 scope keys plus **only**
  `geometryProfile:'CONVEX_PLANAR_TRI_QUAD_V1'`,
  `childProtocol:'UI30_COLD_SELECTION_V2_QUADS'`, distinct schema.
  Actual backend must attest exact runtime 5.3.1 / build 6dba84d904e6,
  local source scope/archive and host-minted immutable owner/session. Browser
  does not infer native admission by inspecting faces. Test-only mock
  capabilities do not authorize any real route.
- `UI30_SELECT_REQUEST_V2_QUADS` and `UI30_SELECT_RESULT_V2_QUADS`:
  same exact field structure as the existing strict V1 DTO (lane bound
  by schema, authenticated session, revision/entry/generation, epochs,
  native action/seed and exact read-only receipt), distinct parsers.
- `UI30_SELECT_CANCEL_V2_QUADS`, `UI30_SELECT_CANCELLED_V2_QUADS`:
  same exact V1 cancel/cancel-result value fields with distinct schema;
  the original lane/auth/session/sequence captured for the issued request
  is retained even after mode switch or auth change.

No URL is invented or dispatched. Test-only mock methods `scope`, `select`,
`cancel` use two explicit separate dependency slots. This ABI is a proposal
to be agreed with host/backend source attestation and future actual
qualification before production wiring. A known V1 scope/reply must never
open V2 even if its geometry looks eligible, and vice versa. The same
authenticated session cannot be reused across lanes. Missing/unknown
schema/profile/runtime/child protocol, failed revalidation or lost scope
leaves the explicitly chosen native lane disabled; **no automatic legacy,
V1 or V2 fallback**. User can explicitly choose legacy. Only one native
controller owns operations/portal at once.

## Future minimal App/viewport wiring, not applied

Existing source anchors are exercised by pure extraction tests:
- `App.vue` native Select block (`nativeSelectRead`, capability revalidate,
  `nativeSelectKeyboardRoute`, actual Menubar refs/owned handoff, disposal),
  existing **Object** mode Select menu All/None/Invert (A / Alt+A / Ctrl+I).
  All other Select menu actions remain disabled where unsupported, no fake
  mappings. Existing mouse/keyboard/legacy/Edit/F3/other handler order stays.
- Reuse single existing viewport completed-render observer and actual
  `readNativeObjectSelectionRender()` object identity. V2 read additionally
  requires `renderStamp:actual?stamp:null`, `renderedIds:stamp.ids`.
  No second render observer, no new renderer, no unverified viewport stamp.
- Replace the isolated boolean native lane opt-in with an explicit policy
  (legacy / tetra-v1 / quads-v2) only after actual backend admission. One
  menu and one canvas route, switch invalidates prior request and scope
  before handing to next controller; revoke/closing/in-place ABA cancels
  same retired request, not another lane. Scope handshake captures exact
  authority, source/public display content, geometry and document/selection/
  render/focus epochs with sticky synchronous retirement. An idle capability
  also holds a persistent authority/original-public-source lifecycle observer,
  equivalent to the real App's state/document/workspace/display/preview/
  camera/local/online invalidation watch plus auth and same-ref geometry
  checks. Any such change revokes the capability even if it later returns;
  stop it on retirement/switch/disposal. Ordinary local selection, render
  completion and focus epoch changes do not revoke an idle capability:
  these remain per-request guards for continuous selection. No stale reply
  may publish local selection. Sequence remains within each controller.
- Do not rewrite V1 source or change default legacy behavior. V2 scope
  failure must not run tetra or legacy action. Same native Reka owner guard,
  explicit menu close/focus handoff, foreign portal ABA rejection; same
  actual ordered selected+active result publication, no-op no local edits,
  no archive/journal writes. No extra shortcut or mouse approximation.

## V2 actual rendered geometry witness

`quad-render-witness-v2-draft.mjs` consumes the existing actual
completed-render witness and actual Three object/buffer references. Compare
each original public ordered native triangle corner to the rendered index
slot's original source vertex ID, **including the actual renderer normal
split `cornerVertexCopies` map**. All Float32 buffer positions must match
the public original local source converted into Three coordinates, not
world positions. Require exact referenced buffer versions/counts,
complete drawRange, no alternate groups/material surface and full display
domain. Bind each actual absolute object world matrix to the actual
viewport's exact source conversion `convertMatrix * native matrix * undoMatrix`
(Three Matrix4 row-input / column-elements semantics); identity, translated
source rows pass, a genuine new completed stamp at a wrong world pose
rejects. Signed zero may normalize numerically through Three identity
multiplication; actual stamp matrix equality itself remains Object.is. Raw native ordered public tri rows are
already independently matched by the detached backend/native lane. A legal
other diagonal, row permutation, in-place buffer/normal-copy tamper without
version change, missing stamp or stale actual state fails closed. No
renderer or triangulation algorithm is added. Add this stricter witness
only to V2; old tetra witness remains byte unchanged.

Pure test uses the production `surfaceGeometry` function source and real
Three BufferGeometry in Node (not an actual browser renderer); known mixed
coordinates/edges/faces/ordered tri come from actual historical independent
INSPECT. Synthetic public local projection and synthetic normal rows only
exercise the existing renderer's split-slot mechanism—actual cached main
worker local display/normal arrays have not been observed for mixed.
Mock capability/transport/DOM/selection replies remain test-only. Tests
exercise actual existing App source/SFC, exact native keys, mouse menu
ownership, later auth/session cancellation and stale replies, legal wrong
diagonal rejection, no automatic fallback and default-off. A physical
browser run on newly qualified exact mixed service remains mandatory
before enabling a real V2 route; no screenshots or actual HTTP claimed.

## v2 independent repairs (ce202392 retained unchanged)

A separate frozen v1 negative-control copy demonstrated idle auth/document
ABA capability resurrection followed by a test dispatch, and acceptance of
a genuine new completed Three stamp at wrong identity matrix for translated
A/B/C. This is a source-only mock issue, not a real production App incident.
This v2 adds only persistent lifecycle retirement and exact existing
source-to-world Matrix4 conversion, with positive normal selection and
split-slot paths preserved. Old tetra and detached V1_QUADS drafts unchanged.

## v3 publication-lock deferred sticky retirement (706715 retained unchanged)

The persistent ready observer must also revoke during the controller's
synchronous three-ref local publication. A concrete v2 negative control
(auth token c→e→c inside the selectionRef setter) resurrected the prior
capability and allowed a second mock dispatch. V3 immediately clears all
capability visibility and latches the revocation and auth-session loss,
while refusing lane switches and revalidation during publication. The
already-committing owner completes all three selection/anchor/edit refs
without interruption or self-cancel. Its terminal notification, after owner
clear, drains the latch: stop ready/session watchers, advance the authority
generation, forget the prior session even if the auth returned to c, and
keep the explicit native lane disabled. A subsequent recognized native
stroke cannot dispatch or fall back; a separate genuine revalidation
would be required, with no old session and monotonically increasing
request sequence. Reentrant explicit disposal similarly waits for the
local atomic publication and then closes controllers/observers.

This is tested only with mock publication/authority changes. No production
App/backend/real browser behavior, external request, or incident is claimed.

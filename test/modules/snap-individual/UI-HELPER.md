# CORE18 isolated UI authority helper (source only)

For the future independently gated Selection to Cursor route (not Keep
Offset, not old Shift+S). This helper does not wire or enable App/menu,
does not mutate geometry or invoke a native operator. It depends on the
frozen independent CORE18 contract; both new UI and contract test envelopes
are synthetic, not native/browser/HTTP evidence. Existing CORE17 helper,
contract, menu and legacy routes are unchanged.

- captureIndividualSnapScope uses only explicit objectIndividualSnapEnabled
  true, native objectIndividualSnapContext and exact individualSnap
  member metadata. All five known raw native pivots are eligible (raw
  transformPivot must match); all three native flags false, actual raw
  cursor bits, 1–64 ordered unique browser-selected names with selected
  active, and integral witness aggregate at most120000. No render-context
  position/visibility inference or 24-row rendering cap. Actual native
  archived selection order independently preserved, even unselected active.
  Scope copies origin/world matrix bits, counts, witness cells, source
  identities, revision, epoch, generation, scene/frame/subframe and canvas.
- individualSnapPreflightCommand binds exact scope and request sequence.
  acceptIndividualSnapPreflight requires fresh scope, exact canonical
  native contract/changed subset/order and each original member's exact
  native prior bits/geometry counts. No centroid, common offset, forced
  output equal to cursor, or per-member nonempty motion assumption.
  Coincident origins and mixed no-op are genuine. All-numeric-no-op is
  rejected by the native plan contract, even if individual read-only
  eligibility metadata was valid. Raw signed-zero-only member changes
  stay part of full actual plan/receipt witness in a mixed batch.
- createIndividualSnapAuthority only returns the separate unique
  operation objects_to_cursor_individual / OBJECT_SELECTION_TO_CURSOR,
  exact selected names and proof, no legacy alias. One current proof
  closure checks actual scope before request, and exactly once before
  accepting actual receipt. Every selected compact row including unchanged
  must match plan bits, counts, stable witnessCells and collection. Scene,
  cursor, raw pivot, archived selection, unchanged structural rows and
  active mesh/visible target geometry witnesses remain exact. No visual
  simulated success or retry after an unverified reply.
- individualSnapCancelCommand uses exact original token/revision/sequence
  and active object; valid late preflight can cancel its own proof after
  scope changed, with no effect on newer peer proof. Authority.cancel
  freezes original accepted token and may retire only that token. The
  server's one-use generation/entry/revision/sequence-bound proof is the
  decisive replay barrier. App next integration must supply monotonic
  browser epoch/generation and exclusive pending owner callback, allow
  busy only for its own in-flight receipt; cancellation after submission
  never promises undo. Peer menus and legacy Shift+S remain separate.

Tests cover all five raw pivot states, singleton, 64/65 and aggregate
boundary, original/request/native order, independently saved selection,
overlap, mixed numeric unchanged and sign-bit transitions, all-no-op plan
refusal, fractional targets where actual native formula differs from cursor
number, identity/epoch/generation and in-place raw metadata staleness,
invalid context/member/proof/changed subsets, compact full-member readback,
no-repeat and exact owned cancellation. No native arithmetic is performed
by the UI helper beyond validating the shared native proof contract.

node --test --test-concurrency=1 test/modules/snap-individual/individual-snap-ui.test.mjs

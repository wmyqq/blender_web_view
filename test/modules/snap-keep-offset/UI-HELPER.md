# CORE17 Keep Offset: isolated UI authority (not a wired feature)

Pure browser-side helper for the gated, unique Object Snap target. It neither
enables the right-click row nor replaces existing Shift+S or legacy
objects_to_cursor. Backend uses the explicit native-derived member/context
metadata and a separately verified native group plan. No renderer-derived
eligibility, no browser geometry edit, no direct native operator claim.

- captureKeepOffsetScope captures only exact enabled object/select mode,
  passed canvas identity, scope references/context epoch + generation, raw
  native median/three false flags, cursor bits, 2–64 explicit ordered names
  and a selected active; every selected native row must be eligible with
  complete origin/witness matrix bits and valid counts. Aggregate witness
  cap is 120000. Archived selection is independent and its ViewLayer traversal
  order is kept unchanged, including active-but-unselected.
- keepOffsetPreflightCommand uses fresh captured scope and the explicit
  sequence. acceptKeepOffsetPreflight validates the exact agent29 contract
  and binds its server-native plan to the previously captured native origins,
  matrices, counts, cursor bits, scene/frame/subframe and archived selection.
  The rendered context may omit all 64 and is not eligibility evidence.
- createKeepOffsetAuthority binds one exact validated preflight proof
  and an App-provided live owner callback; its checkRequest is one-shot and
  checks fresh scope, exact distinct operation, active and proof. Its
  checkReceipt is one-shot and verifies exact native response via the shared
  contract plus active/selected compact metadata, witness cells, cursor,
  archived selection and unchanged object rows. No claim that every numeric
  displacement exactly equals nominal native offset. Neither result nor
  permission to retry is synthesized by UI.
- Cancellation uses only the exact original proof/revision/sequence and
  active object. A valid late preflight can be cancelled even after its UI
  source is stale, without reviving scope or cancelling a newer proof.
  createKeepOffsetAuthority freezes the accepted token before any later
  mutable response changes. A persistent server one-time proof is the
  decisive replay barrier; UI closure is not a server substitute.

App integration later must pass a real connected canvas (focused in dispatch),
one exclusive pending preflight owner, no competing modal, exact state/mesh/
selection references, no local view/preview/read-only/camera state, and a
synchronous monotonic generation on scene, selection, active, frame, epoch,
viewport and competing menu/modal changes. The owner callback permits busy
only for its own in-flight receipt. Other operations retain their current
guards; release the current context menu before requesting preflight; cancel
its own validated token on stale/failed preflight, and never re-submit an
unverified response. Actual reply may have already committed: show a history
verification status rather than retry.

Focused test command:
node --test --test-concurrency=1 test/modules/snap-keep-offset/keep-offset-ui.test.mjs

Tests use the contract agent's recorded actual native plan witnesses plus
synthetic UI state/request/receipt envelopes. They validate ordinary and
64-member cases (no rendered context dependency), raw signed-bit/metadata
scope, separate native archived selection, capability and scope refusal,
in-place stale changes/ABA, cancellation and single-use transport authority.
This is source-only helper validation, not App/actual browser/HTTP execution.

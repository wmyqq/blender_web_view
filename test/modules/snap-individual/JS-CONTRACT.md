# CORE18 isolated individual Selection to Cursor JS contract

Source-only new files on repaired exact5481b029. No server/index, worker, App,
existing CORE17 proof/contract or activation edits; no native run. Synthetic
test vectors clearly labeled; the actual native leaf dual oracle remains
separate. No common offset/offsetBits.

- Pure shared browser/server validator individual-snap-contract.mjs uses only
  existing certified CORE17 finite float32 LE encode/decode helpers (no changes
  to them, no shared geometry plan/proof). Separate exact op/target/kind
  objects_to_cursor_individual / OBJECT_SELECTION_TO_CURSOR /
  OBJECT_INDIVIDUAL_SNAP. Strict 1–64 unique ordered names, active same as
  command object, revision and sequence, no client coordinate/offset or
  expected plan fields.
- Plan exact fields kind,target,objects,active,nativeOrder,changed,members,
  cursor,cursorBits,pivot,flags,scene,frame,subframe,archivedSelection.
  Members exact object/before/after/world matrices/raw LE bits/count. Check
  native source per-axis q=f32(p+f32(cursor-p)), bounded exact arithmetic,
  no centroid/shared displacement/forced q=cursor. Permit overlapping origins
  and mixed numeric unchanged members; changed is exactly the nativeOrder
  numeric-move subset, at least1. Signed zero only does not count as move,
  but raw after bits remain authoritative in a mixed batch.
- All five native raw pivots allowed; all three native flags false. Exact
  archived selection can differ from explicit command and may have unselected
  active. Matrix basis bits unchanged; compact member metadata native origin/
  matrix/count/witnessCells and global context cursor/flags/pivot exact.
- validateIndividualSnapPlan returns immutable canonical or null.
  validateIndividualSnapPreflight returns frozen {plan,revision,sequence,proof}.
  validateIndividualSnapCommit(result,expected,oldRevision?) boolean; requires
  exact worker/public revision semantics, full actual receipt+native archived
  selection, native scene/frame/timeline subframe/cursor/pivot, all compact
  member bits/counts/witnessCells incl unchanged, active mesh and any provided
  rendered peer rows. No 64-row viewport render requirement.
- Separate server individual-snap-proof.mjs private identity-bound random
  one-use proof. issue(ctx,rawPreflight,nativePlan) returns spread native plan
  + revision,sequence,proof; consume(ctx,rawEdit) trusted {command,expected};
  cancel(ctx,rawCancel), observeObject(name), invalidate(). ctx exact private
  live worker generation ref+entry+revision, worker-generation ABA stale.
  Independent CORE17 store remains untouched; future shared route adapter
  owns all seven-family invalidation and native rollback/commit. Explicit
  default-off gate in next adapter; this leaf has no endpoint.
- Tests synthetic vectors for singleton/64/5 pivots/order/cancellation,
  overlapping and mixed no-op, signed zero, no-op refusal, wrong raw bits/
  metadata/counts/changed subset/unknown context, independent CORE17 nonce,
  stale generation/entry/revision/proof/cancel, receipt mismatch. No synthetic
  vector is claimed as actual Blender evidence. Existing CORE17 plan fixture
  used only to demonstrate independent token store binding.

Run node --test --test-concurrency=1 test/modules/snap-individual/individual-snap-contract.test.mjs.
Actual native, browser, integrated shared routes and full regression pending.

## Isolated server adapter follow-on

Source-only server/index integration on exact repaired5481 + frozen contract
04789ba. Explicit opt-in MODELER_ENABLE_DRAFT_OBJECT_INDIVIDUAL_SNAP=1
AND independent kill MODELER_DISABLE_OBJECT_INDIVIDUAL_SNAP!=1; no worker or
App changes here. Adds unique preflight/cancel routes and distinct
objects_to_cursor_individual edit/event; exact private generation reference
(client===worker, healthy) at preflight issue, consume, after live and native
reply before commit. Worker receives only server-owned {command,expected};
precommit native receipt independently checked and on error restoreWorker +
discardOutput. Previous six proof stores mutually invalidated with new seventh
across all existing preview/preflight/journal/import/other/stale/malformed
write intents, worker retire/boot, focus observations; old peer cancels do not
invalidate a new pending owner. No edits to CORE17 proof or contract.
No native code execution or production activation in this source-only leaf.

Actual tests authored, explicitly gated and **not run**:
- Twelve positive contexts independently native no-offset VIEW_3D oracle
  (five pivots, singleton, mixed unchanged, fractional/order, 64, stored native
  selection), actual archived location bits + count and protected data,
  exact one-use preflight, auth/stale/forged/cancel/cap/no-op/18 negative
  contexts. Mixed signed-zero source separately runs native oracle and checks
  observed source-origin bit mismatch: only if actual normalized, exact
  native guard refusal and byte-identical archive, not a positive claim.
- Seven peer matrix builds existing synthetic CORE17 peer fixture; twelve
  directed cancel and twelve stale confirm pairs, including same browser
  object pair via two independent snap kinds. Ordinary CORE13 preflight,
  legacy preview and passive same-object state; fresh native commit and undo.
  Disabled/kill checks; independent CORE17 remains available under CORE18 kill,
  old group command unchanged.
- Test-only private scratch project changes actual worker source at exact
  adapter marker to throw after native apply before save; separately mutates
  exact native receipt after save before serialization. Standard restore/
  discard must restore exact archive and uncached peer state, then fresh
  commit/undo. Test-only Node startup observer records own synthetic Blender
  child PID; deliberately terminate that process and passive native material
  read boots new generation without active-object focus change; stale proof
  cannot commit even same archive/revision. No production test hooks or flags.

After independent native leaf dual proof and cumulative worker integration:
MODELER_RUN_DRAFT_OBJECT_INDIVIDUAL_SNAP=1 BLENDER_BIN=/absolute/blender node
--test --test-concurrency=1 test/modules/snap-individual/individual-snap-http.test.mjs
(real native; three opted-in leaves). Before integration these are authored
tests only. Syntax, pure and static server wiring tests do not count as
native evidence.

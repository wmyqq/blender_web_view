# CORE17 isolated JS contract
No server/index, worker, App, gate or native execution in this source-only leaf.

- Pure browser/server shared `src/modules/snap-keep-offset/keep-offset-contract.mjs`.
  Strict exact command/request/confirm/cancel shape, ordered 2–64 names, selected
  active, safe revision and positive sequence. Native archived selection is a
  separate exact ordered ViewLayer witness and may differ from browser selection.
- `validateKeepOffsetPlan(native,command)` returns frozen canonical plan or null.
  Plan has kind,target,objects,active,nativeOrder,offset,offsetBits,members,cursor,
  cursorBits,pivot,flags,scene,frame,subframe,archivedSelection. All native worlds,
  locations and nominal offset carry finite exact LE float32 strings; JSON +0
  may stand for raw -0 if raw bit witness says so. Translation slots 3/7/11 match
  corresponding location bits; every other basis bit unchanged. Each selected
  member moves numerically; native order must be the exact permutation and
  member order, not request sort. Validate source-order arithmetic only as a
  certificate; never perform JS geometry movement and never require the
  per-member observed after-before delta numerically equals nominal offset.
- `validateKeepOffsetPreflight(response,request)` returns frozen
  `{plan,revision,sequence,proof}` or null.
- `validateKeepOffsetCommit(result,expected,oldRevision?)` validates exact
  plan+both native archived selections, actual snapshot scene/frame/pivot/cursor,
  active focus mesh matrix/position/count and any provided native target context
  matrices. No requirement that a rendered context contains all 64 members.
  Omit oldRevision only for raw worker precommit RPC (no revision field); supply
  oldRevision for public API result (revision must increment once).
- Server proof manager `server/modules/snap-keep-offset/keep-offset-proof.mjs`:
  `issue({entry,revision},rawPreflight,nativePlan)` returns spread validated plan
  + revision/sequence/cryptographic proof. `consume(ctx,rawEdit)` returns trusted
  `{command,expected}` one-use, strips client proof/confirm/sequence. Wrong or
  stale attempt retires pending write authorization. `cancel(ctx,rawCancel)`
  only clears exact matching nonce; late old cancel cannot retire new proof.
  `observeObject(name)` retires on focus change; `invalidate()` for future route
  adapter to retire across peer previews, commits, journal/import/undo etc.
  No shared-route integration or archive write in this leaf.

`native-plan-witnesses.json` contains compact numeric evidence extracted from
the synthetic **actual Linux Blender 4.3.2 v4 independent native VIEW_3D
operator** positive runs (median/fractional/cancellation-ABC/ACB/64). Before and
after matrices and positions use actual base/native archive summaries;
nominal offset is the leaf's rounded native-order certificate independently
checked against actual native target bits. All archived selection fields from
source traversal. These fixture tests validate the contract against recorded
native evidence, not a new native run, not HTTP adapter proof. Other test
mutations are synthetic negative witnesses. No private user assets.

## Isolated server adapter candidate
The server-index-only follow-on uses same immutable proof module and exact
request shape. Explicit opt-in MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET=1 AND
independent kill not =1; no worker or App changes in this checkout. Adds exact
preflight and cancel POST routes, separate unique edit op/event, capability flag,
and proof invalidation on all existing previews/preflights, journal/import,
stale/other edit intent and state focus, plus worker retirement. Preflight is
read-only, no output path/commit; bad native reply reloads committed old
checkpoint. One trusted command+expected wrapper into native worker; reject
malformed native commit receipt before publication, standard restoreWorker and
discardOutput on any failure. Future integration with independently authored
worker/UI pending.

Actual HTTP tests authored (three opted-in native leaves, intentionally **not
run** in this source-only tree):
- 6 variants actual native oracle/reopen including stored selection mismatch,
  64 cap; malformed/stale/auth/cancel/ABA/forged proof, disabled/kill and unchanged
  legacy group snap; native preflight rejection and exact archive stamp.
- Sixth-peer synthetic fixture reuses existing five real native proof paths:
  10 directed cancel and 10 stale-write pairs; ordinary preflight, legacy
  preview, passive same-object reads, fresh actual commit and byte undo.
- Test-only scratch copy of worker injects one throw after actual native apply
  and checks before save; separate one-shot corruption after native save and
  before reply serialization; verify restore/discard, uncached reads, exact
  archive stamp and a subsequent fresh commit/undo. No production fault flag.

After worker integration, test command:
`MODELER_RUN_DRAFT_OBJECT_KEEP_OFFSET=1 BLENDER_BIN=/absolute/blender node --test --test-concurrency=1 test/modules/snap-keep-offset/keep-offset-http.test.mjs`.
Actual dual/native/browser/full gate all required, no default activation.

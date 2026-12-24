# CORE17 gated worker adapter — source-only checkpoint

The exact v4 native-oracle leaf and corrected independent fixture sources from
0325d6b494718ae7ae9b23b74d08879e3eab52a8 are retained unchanged on the
a434a8d1ee3a14e69acb7aba030d2dad16ab05c2 shared base. No changes to
legacy objects_to_cursor, cursor_place, Shift+S, server/index.mjs or App.
This adapter does not yet have integrated native/HTTP acceptance; no release.

Worker gate: MODELER_ENABLE_DRAFT_OBJECT_KEEP_OFFSET=1 and
MODELER_DISABLE_OBJECT_KEEP_OFFSET not 1; only Linux versioned 4.3.2/5.3.1
native code contract (version check alone does not certify other platforms).
Capability and one-use nonce lifecycle belong to the separate server adapter.
Native snapshot when gate off has no new metadata. Preview/unsupported context
is explicitly blocked; no expensive selected-mesh or dependency witness for
preview. Gated ordinary snapshot builds one collection graph, user_map,
collection-instance census and evaluated pointer list, with a conservative
120000 aggregate metadata witness-cell/ref budget. Blocks nonadmitted rows
with null geometry fields. Availability is read-only member-level evidence,
never group plan permission or a no-op predictor. Global metadata exhaustion
may conservatively disable a group that would otherwise fit exact leaf scope.

## Worker RPC and receipt

- Read-only RPC preflight_objects_to_cursor_keep_offset, exact object===active,
  data={target:"OBJECT_SELECTION_KEEP_OFFSET",objects:[ordered browser names],active},
  no output field. Actual leaf validates all root local independent mesh,
  raw MEDIAN_POINT and tool settings, 2–64 group, graph, float32 order and
  aggregate bound. Independently compares actual native witness before and
  after planning. No apply/save, no private pointers exported.
- Plan exact kind,target,objects,active,nativeOrder,offset,offsetBits,members,
  cursor,cursorBits,pivot,flags,scene,frame,subframe,archivedSelection.
  Member exact object,before,after,matrixBefore,matrixAfter,beforeBits,afterBits,
  matrixBeforeBits,matrixAfterBits,count; native order separate from browser
  order, explicit LE float32 hex including signed zeros. Native archived
  active/selection follows actual ViewLayer order, separate from browser.
- Commit RPC objects_to_cursor_keep_offset, exact object===active,
  data={command: above input,expected: server-owned compact plan}, unpublished
  output path. Server already owns validated one-time exact nonce; never pass
  client geometry or proof to leaf. Recompute current plan and compare exact
  shape/value/bits before mutation. Native leaf applies bounded RNA transforms
  with independent native operator oracle evidence, not a VIEW_3D invocation.
- Verify actual after state, protected context/objects/selected meshes and
  transform bits; actual member geometry counts, native snapshot active mesh,
  cursor/pivot/flags/frame/subframe and native archived selection. Compact
  metadata required for every selected member even when ordinary rendered
  context clips them; compare any context target actually present. Recheck
  actual native witness after snapshot, then only return receipt and save.
  receipt objectKeepOffset retains plan keys and adds exact archivedSelectionBefore
  and archivedSelectionAfter; after vectors/bits read from native Blender.
- Any exception, malformed snapshot, expired plan or post-write discrepancy
  propagates through worker. The existing owning server transaction restores
  original worker/checkpoint and discards unpublished output. The adapter
  neither saves on read nor swallows exceptions nor retries a write.

Pure tests mock native data and leaf/host and prove precise wrapper, gate,
shape and failure propagation only. They do not prove Blender execution,
native rollback, HTTP proofs, browser acceptance or full regression.

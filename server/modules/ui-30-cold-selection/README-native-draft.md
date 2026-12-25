# UI30 cold isolated native leaf (draft only)

Base 70c0cbb55166d7368349ea856022375a08185695 / 1350 files. This leaf is not wired to index.mjs, worker.py or App.vue and remains unreachable from product. No default capability/flag registration. Source-only; no new Blender process, HTTP, browser, or product acceptance. Official Linux Blender 5.3.1 build 6dba84d904e6 only.

## Private child interface

Fresh genuine headless process loaded from a service-pinned absolute private clone (directory mode 0700, archive mode 0400 real regular one-link .blend, ≤16MiB, SHA256 and open-descriptor stat exact). Launch trusted binary with -Y and clean environment. Trusted host alone sets MODELER_UI30_COLD_CHILD=1, MODELER_UI30_COLD_ARCHIVE, MODELER_UI30_COLD_ARCHIVE_SHA256 and distinct per-spawn lowercase-hex32 MODELER_UI30_COLD_NONCE. Input one JSON line ≤16KiB and EOF. No client file/path/runtime selection. Host must wait clean exit and exact unique nonce-bound stdout line before accepting; child itself may print Blender startup diagnostics outside frame. Host must independently validate the original source anchor, main passive owner and all receipts before publication; no host launcher in this leaf.

Exact request protocol UI30_COLD_SELECTION_V1 with role ACT or OBSERVE, requestId and operationId distinct lowercase hex32 strings, sourceSha256 hex64, seed {selectedIds,activeId}, action SELECT/DESELECT/INVERT. IDs are actual Blender object names, unique bounded UTF-8, active independent of selected and may be null. ACT and OBSERVE must be distinct fresh child processes; never reuse persistent mirror or issue a main worker stock command.

Frame UI30_COLD_SELECTION_V1:<private nonce>:<JSON>. Exact fields protocol,role,requestId,operationId,sourceSha256,runtime,buildHash,action,seed,block,seedWrites,nativeDispatch,nativeStatus,archiveWritten,before,seeded,after. Successful ACT returns actual seed and stock RNA before/after, one native stock result, no saved archive. Successful OBSERVE returns two actual independently repeated no-write reads; no seed or dispatch. Guard refusal before staging yields block and no result, possibly null before/after when no safe witness is available; known external-library refusal has bounded actual native readback only, not full unsupported ID contents. Unexpected failure after seed or stock fails the process with no accepted result. No retry or arithmetic fallback.

Normal before/seeded/after top keys native,legacy,raw,images. Raw core12 geometry/scene/mesh/material/inventory shape preserved, plus resource map {ids,objects,meshes,materials,worlds,scenes,collections,view}; it is separately raw protected without masking. Initial native scope is intentionally more conservative than the old diagnostic: exact actual owner identity and uniform original MESH visible/selectable, exact official53 built-in VIEWER Image pair, original nondegenerate triangles, ordinary local exclusive mesh and material owners, bounded typed attributes, no unknown dependencies/custom property, animation, nontrivial material nodes, shape keys, modifiers, external IDs, hidden/locked or mixed scope. All ordinary source meshes and other scenes are read, current layer selection alone masked after stock; active only masked for baseline→authorized seed. Factory passive resource metadata is not a claim of arbitrary full Blender RNA/clipboard/notifier/undo state proof. Child destruction only is relied upon; no main worker writes or restore.

## Provenance and pending verification

Read-only native scope/owner and raw capture functions are based on the exact independent UI23 helper, CORE23 oracle and UI30 cold v2 core12 diagnostics (historical actual stock8/refusal4). Exact measured image pair from independent two read-only actual 5.3.1 opens. No runtime import or dependency on recovery artifacts. Historical actual receipts can be independently pure-replayed for the existing core math/readback guard; supplemental resource fields, security pin and stricter triangle/material scope are new source-only and **not yet proven to admit any real archive**. Fresh native validation must first compare actual stock + separate OBSERVE on the known original fixture. Any new guard refusal is a refusal, not authorization to weaken scope. Need separate JS host/main passive read, physical browser and cumulative validation before product activation.

## v2 raw/selection correlation

Each actual normal capture independently validates exact native owner/domain,
scene/layer membership, sorted raw member names, actual boolean selection
flags and active name against the native selected/active. Protect masks
cannot discard an inconsistent raw/native pair. Initial uniform context
requires identical sorted V/S/visible/selectable/current scene membership,
rather than supporting arbitrary native ordering or view exclusions.
Historical c670 is preserved; v2 pure malformed selection regression does not
claim a real native API failure. External prelaunch resource qualification
remains a separate host trust obligation. New runner is only the known
fixed self-contained archive, not arbitrary user archives.

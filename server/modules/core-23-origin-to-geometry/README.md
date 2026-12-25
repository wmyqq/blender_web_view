# CORE23 isolated JS contract (source-only draft)

Native source prerequisite: CORE23 identity-only leaf v2 exact d0d174d22977883aeb54cb5f07bcb67c09c80734/1270. This leaf adds no server route, worker command, App entry or capability advertisement. No native/server/browser verification claim.

## Proposed future adapter wire shape

- Independent op: `origin_to_geometry`, command exactly `{target:"ORIGIN_GEOMETRY",object:name}`. Preflight/confirm/cancel follow the existing envelope and cannot send arbitrary center/matrix/vertices. Separate default-off `MODELER_ENABLE_DRAFT_ORIGIN_TO_GEOMETRY=1` and kill switch `MODELER_DISABLE_ORIGIN_TO_GEOMETRY=1`. No dependency on enabling the opposite CORE20.
- Native plan flat fields: `kind:"ORIGIN_GEOMETRY_MOVE",target,object,mesh,nativeVersion,buildHash,pivot,flags,centerMode,center,centerBits,count,witnessCells,positionsBeforeBits,positionsAfterBits,topology,cursor,scene,frame,subframe,archivedSelection,protectedDigest,transformBefore,transformAfterExpected,worldBits,ownershipDigest`. Native center and transform witnesses originate from actual leaf plan/readback, not JavaScript mutation. 4.3.2 established runtime's unknown build is public `null`; official Linux5.3.1 verified build string is `6dba84d904e6`. No Windows or arbitrary transformed-scope claim.
- Public context `originToGeometryContext`: `{block:null,nativeVersion,buildHash,pivot,flags,centerMode,cursor}`. Mesh metadata `mesh.originToGeometry`: `{block:null,actionBlock,mesh,count,witnessCells,positionsBits,transform,protectedDigest,ownershipDigest,worldBits}`; before actionBlock must be null, after it may report no-op/other native refusal. Context/mesh raw metadata must be actual independent captures. A blocked/missing/unknown record must not enable the route. Public capability `originToGeometryEnabled:true` only with explicit trusted opt-in.
- Result `objectOriginToGeometry`: `{native,actualTransform,actualProtectedDigest,actualOwnershipDigest,archivedSelectionBefore,archivedSelectionAfter}`. Nested **native** is the v2 Python leaf's actual 9-field receipt exactly: `target,object,centerMode,center,originBeforeBits,originAfterBits,positionsBeforeBits,positionsAfterBits,worldBits`. Other actual fields come from independent after capture (including fresh post-save witness), not a plan echoed in a receipt.

The protected digest must represent native stable IDs and protected typed source state, excluding exactly the authorized target original co/position cells, location, and three matrix translations. The separate ownership digest binds actual stable original mesh/material ownership and real ID references. Neither digest is a certificate for arbitrary unrelated non-mesh RNA payload; the existing narrow scope and independent native checks remain required. Private live-pointer and stable reopen-semantic comparisons are different and both belong in the native adapter.

## Local before and proof lifecycle

Capture a trusted current public snapshot via `captureOriginToGeometryPublicBefore(state,plan)`; it checks exact independent native metadata, world-f32 identity, original cage, target pose, topology and all stable displayed peer rows. Public vertex values must equal Python round(f32,7), not an epsilon. The target has no modifier stack, hence visible evaluated geometry must be null; displayed peer original geometry is preserved exactly. Target and peer triangle rows require the exact native corner order, not cyclic or reversed equivalence, at the original face-group offset. Both [4.3.2 tessellation source](https://github.com/blender/blender/blob/v4.3.2/source/blender/blenkernel/intern/mesh_tessellate.cc#L43-L51) and [5.3.1 exact build source](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/blenkernel/intern/mesh_tessellate.cc#L43-L51) specify the ordered triangle path; peer n-gons keep actual published triangulation, without claiming JS polyfill reconstruction. Mandatory worker layout array and sceneCamera null/object are independently captured, never omitted when both snapshots lack a field. The immutable before is local and WeakSet-issued; it is never client-supplied or serialized. Metadata referring to other operations' dynamic eligibility is not assumed invariant. Unrendered peers are native-protected, not fabricated by JS.

Issue proof only through `createOriginToGeometryProof({enabled:true}).issue(authenticatedScope,request,actualNativePlan,before)`. Trusted server scope carries account/workspace/entry/object/revision, opaque worker/focus generations, scene/frame/subframe and ordered explicit singleton web selection. It is distinct from archived Blender selection, which may select D instead of A. Late cancel must match the exact pending token/sequence and scope; any consume retires its token. The caller must wire every old-family mutual retirement site, focus ABA, worker death/restart, history and serial queue.

Consume returns `{command,expected,publicBefore}`. The future Python adapter must revalidate the exact expected native plan and private native state before calling the leaf; raw v2 leaf recomputes plan but alone does **not** enforce a prior authenticated expected ticket. Native write/save/post-save failure must restore the previous checkpoint and leave history/revision/selection unchanged. Public receipt is accepted only with the exact locally issued before and revision+1; raw Worker receipt also needs its own independently captured before with `{rawWorker:true}` and no revision. The proof store does not persist an archive or make a worker mutation. Independent actual Blender, HTTP and physical UI tests are still necessary.

## Scope

JS independently verifies local position and origin compensation on a literal identity basis using exact binary32 dyadic integers, same raw f32 world coordinates, native center order inherited only as a pure validator, exact inactive rotation bits and ownership/protected receipt alignment. Triangle-only nondegenerate target faces, bare wires/points, finite bounded normal f32 local coordinates, no raw source/location negative zero, no-op/rounding-collapse denied. No general transform math, tolerance expansion or native execution is performed. JSON numeric signed zero can be canonicalized on the wire; authoritative native signed payloads use raw little-endian bit strings. Local received numeric fields are retained as observed.

## Backend wiring candidate (source-only until integrated actual gate)

The independent default-off HTTP routes and Worker dispatcher are now wired in
this candidate; the App is unchanged. The standalone receipt and contract
above stay the same. The native adapter captures one bounded private pending
preflight capsule (live pointers, exact source and expected witness) as well
as stable typed digests. The worker consumes it on commit, clears it on
load, and recomputes the full native plan before invoking the sole native
operator. Metadata reads don't create or replace the capsule. Actual output
is checked before and after the unpublished save; server separately binds
the actual raw and public before snapshots and validates both before journal.
The new proof has independent local account/workspace and actual
scene/frame/focus generations; all existing peer write-intent retirements
also retire it, while exact late cancellation never retires other families.

The isolated HTTP suite is opt-in `MODELER_RUN_DRAFT_ORIGIN_TO_GEOMETRY=1`
and must run independently under the established Linux4.3.2 Unknown build
and official Linux5.3.1 matched build. It contains 10 independent direct
positive fixtures, 23 exact previously witnessed refusal fixtures, 11 peer
families (documented incompatible stock scope), live raw archived-selection
stale, native mutation-before-save failure, correlated post-save receipt
tamper and real worker death/ABA tests. It is not executed in source-only
validation. `MODELER_CORE23_HTTP_KEEP=1` preserves actual temporary
archives/independent JSON evidence when a later authorized test runner sets
it. This is not an enabled release or an assertion of integrated native,
browser or Windows acceptance.

# UI30 detached host attestation (source-only, deliberately disabled)

This leaf is not the known fixture test authority and **does not enable the
product**. It is additive only. No HTTP route, index, App, worker or existing
proof store is changed; no Blender, browser or native process was run for this
leaf. The previous fixed-fixture actual HTTP result is a separate scope.
Synthetic pure tests are not native or official deployment qualification.

## Trusted host local-only provisioning

A trusted installer/service owner must deliver an absolute canonical owner-only
0600 JSON file (parent 0700) and its expected SHA-256 to the private server
closure. These are not environment/client/API arguments. The file is not part
of Git. Provisioning is explicit and bounded. Its exact schema is
UI30_LOCAL_HOST_CONFIG_V1, intent QUALIFICATION_ONLY, lane TRIANGLE_V1 or
CONVEX_PLANAR_TRI_QUAD_V1, five disjoint canonical roots (primaryRuntimeRoot,
coldRuntimeRoot, archiveRoot, privateRoot, quarantineRoot) and runtime
(version,buildHash,binarySha256,treeSha256,rows,files,directories,symlinks,
logicalBytes). Version initially official Linux 5.3.1 only. Hashes and counts
must be independently determined by the trusted local installer; matching
hashes does not itself establish official provenance. No actual path, private
fixture digest, archive bytes, machine inode or deployment authorization is
hardcoded or included in this source.

The quarantine root is the fixed service-owned child ui30-durable-quarantine
under the local config file's parent directory. It is not movable via a new
configuration digest/lane/runtime or restart. A different service/config parent
is a distinct deployment and is **not** a supported automatic recovery of a
prior unresolved service. The service owner must maintain this stable anchor;
do not relocate it to avoid a block. Archive/private/quarantine roots are owner-only 0700; the runtime roots
are canonical 0755, not group/world writable (not owner-only). All five roots
are canonical and mutually disjoint.

local-runtime.mjs reads actual file FDs no-follow, computes exact bounded
sorted relative mode/size/hash/internal symlink tree, refuses special files,
hardlinks, unknown modes, external/dangling/directory symlinks and any source
metadata drift. Both full independent scans must match the declared expected
runtime, and all file inode sets must be disjoint. Runtime integrity proof is
a module-private handle; actual path/identity metadata does not enter public
capability. Later local prerequisite check rechecks all entry stamps; it is not
a fresh full tree content scan. Full checks are required at provisioning and
before/after the future separately approved product qualification.

The actual main worker object and generation (not HTTP/client data) must be
provided by the private index closure. bindActualPrimaryWorker verifies the
live child's /proc/<pid>/exe inode equals primary and differs from cold,
repeating stable stat, then stores exact worker/generation/child references.
No PID/inode/path goes into public result. Unknown/mismatch fails. No new
main-native RPC is implemented or proposed as a shortcut.

## Durable unresolved lease protection

durable-quarantine.mjs is a detached trusted DI transport wrapper, not a
product readiness provider. Launcher must be separately actually qualified by
the host; test fakes are synthetic only. Before the first CANARY/pin callback,
an unresolved marker is written using O_EXCL, 0600, owner-only root and file+
directory fsync. Any preexisting entry (including malformed, incomplete or
unknown marker) blocks all instances, including after process exit, config
generation or service restarts. No token-bearing or path-bearing data in the
marker, no automatic stale PID kill, force-clear, or unknown lease deletion.
The ledger retains unresolved markers even for ambiguous canary/pin failures:
conservative refusal is intentional.

Only the owning in-process lease can read/clear the exact marker. Descriptor
path derived from trusted archiveRoot/UUID, no arbitrary path; child protocol
bound to selected lane, fixed OBSERVE→ACT ordering, nonce/request/operation IDs
fresh, exact same archived descriptor/action/ordered selected+active seed with
the accepted OBSERVE, one generation per native handle, actual result/reaped
promise required. The same actual owner AbortSignal is attached before CANARY
and remains attached through idle/children/final proven cleanup; cancellation
retires durably even with no active child. A substituted signal is refused.
Non-normal transport, unknown reap, invalid/malformed handle, cancel, marker or
pin drift retires wrapper and retains durable marker. Only its own declared
abort is attempted for a malformed returned handle; no guessed cleanup. The
module clears a marker only after all already launched handles are provably
reaped/validated, the accepted CANARY lease is pinned and unchanged, and its
trusted launcher returns true on verified private release. A one-shot release
blocks concurrent disposal. File unlink and directory fsync happen only then,
with exact marker identity/digest recheck. Partial marker or ambiguous release
remains blocked. There is deliberately no public recovery/clear API. Future
recovery requires separately reviewed, real evidence of ownership/reaping and
verified private cleanup; never bypass with a new anchor.

The controlled service-owned directory and local operator config are trust
boundaries; same-UID arbitrary filesystem tampering or operator choosing a new
deployment is not an automatic recovery mechanism. Tests use benign temporary
files and a synthetic Node process exiting after marker creation, not native
processes.

## Narrow future main integration

host-attestation.mjs exposes createDetachedProductHost(), with the exact
disabled readiness shape and null qualification/capability. Even valid local
filesystem integrity and current main identity cannot enable it. No function in
this leaf mints actual sourceAdmission, native/sandbox qualification or public
enabled scope; separate reviewed actual fixture-first native/product work is
needed. prepareTrustedLocalHost(configDescriptor) returns only private
prerequisite diagnostics and that same disabled broker. The safe future
injection point is existing createUI30MainBridge(... broker: disabled.broker),
never a flag, browser capability or caller-issued attestation. This leaf does
not apply the injection; existing index continues broker:null. The future
actual source declaration must independently bind current native archive
filepath/SHA, ownership/resource/raw admission, archive lineage, main worker
generation, write epoch, revision and actual publication. Existing old14 proof
retirement/queue/cache/journal untouched. Actual sandbox/BPF and independent
runtime fixture full HTTP qualification are also separately required.

Private lane proposal:
- TRIANGLE_V1 → UI30_COLD_SELECTION_V1, existing UI30_SELECT_SCOPE_V1 schema,
  existing v1 wire unchanged.
- CONVEX_PLANAR_TRI_QUAD_V1 → UI30_COLD_SELECTION_V2_QUADS, proposed distinct
  UI30_SELECT_SCOPE_V2_QUADS, geometryProfile CONVEX_PLANAR_TRI_QUAD_V1.
  Frontend proposed associated distinct V2 request/result/cancel/ack; no
  real endpoint or transport published here. Native ordered faceLoops/triangles
  and whole raw authority remain the later distinct quad lane, never V1/JS
  triangulation fallback.

Future product CI pure and actual default-off two configurations before
explicit controlled synthetic fixture admission; no arbitrary projects,
Windows/other build inference, runtime download, browser qualification,
or main mutation on this card. Never source-publish actual local config,
archive bytes, runtime installation, source proofs, private audit stamps,
raw identifiers or temporaries. Keep sourceGate default off and kill switch
winning, and obtain explicit new authorization for any native run.

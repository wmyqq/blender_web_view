# Formal App QUADS lane seam — default OFF, no new route

Base: published exact 878ac84282735cff9659f77a3319a34cacd4ad81 / 1406.
The formal App now has an optional, distinct quad/mixed lane admission seam
but the actual built-in provider `currentNativeQuadAppBinding()` is hard
`null`. The current server boot gate does not publish V2 capability or a
transport; therefore the App cannot issue **any V2 requests**. It does not
invent a URL, probe a route, inspect browser globals/storage, infer
capability from mesh shape, or silently switch to a different lane.
The existing V1 native toggle, scope URL/HTTP adapter, legacy behavior,
Select menu, mouse/ref/focus ownership, Object/Edit mode and A/Alt+A/Ctrl+I
shortcut routing retain their actual old paths when V2 is absent. No
additional renderer observation or host read is needed to determine that
the built-in provider is unavailable. The optional V2 extension button is
hidden unless explicitly qualified scope and dedicated transport have been
injected by trusted application code.

## Future trusted injection (not provided here)

A future server-authorized in-bundle adapter supplies the exact real
`UI30_SELECT_SCOPE_V2_QUADS` scope (known runtime/build and geometry profile
`CONVEX_PLANAR_TRI_QUAD_V1`, private child protocol
`UI30_COLD_SELECTION_V2_QUADS`) plus separate own data/function transport
descriptor `UI30_SELECT_TRANSPORT_V2_QUADS` bound to the same profile,
child protocol, authenticated token, session, revision, entry and main
worker generation. Binding is opaque, and cannot be reconstructed from
public JSON or a truthy ready flag. The factory only verifies value/owner
shape; it does not qualify a server or a broker. Current built-in provider
cannot reach that factory or any V2 transport. Tests use controlled
synthetic provider+transport functions; there is no actual server endpoint
assumed. Separate source gate rejects V1/malformed capabilities, mismatched
transport/profile/protocol/owner, retained same-auth tetra session reuse,
wrong App scene/revision/runtime/workspace/mode/online/preview/camera/local.
A verified scope explicitly supplied by that future adapter is consumed
once as the initial handshake; subsequent revalidation goes only to its
dedicated injected V2 scope function. Exact retired request cancellation
preserves the old captured transport/token/session even if binding changes.

Formal App chooses the lane by explicit UI action, not geometry. It shares
the existing Select menu DOM/ref handoff, complete viewport render stamp,
one observer and real marked row/keyboard behavior with the old V1 path.
V2 adds the previously verified native ordered-triangle render witness
including actual Three source→world conversion and corner-normal split
indices. A single route-controller selects V1 or V2 once; a V2 failure
does not delegate to V1 or legacy. User may explicitly turn native off.
The real App's default V1 scope functions and HTTP calls remain unchanged;
only a new conditional branch for the separately admitted V2 lane is added.
The shared lane core preserves deferred sticky publication revocation,
three-ref local publication and exact previous behavior of the detached
mock wrapper. Binding/authority ABA invalidates the selected native lane
and does not reactivate without explicit fresh admission.

## Validation boundary

Pure Node tests exercise actual App source/SFC and extracted toggle controls,
real Three buffer witness, V1/default behavior, strict scope+transport
branding, exact sole V2 injected-lane routing, local publication/cancel,
owner/profile/session mismatches, auth/binding ABA and active menu handoff.
All V2 transport replies and DOM/focus events in these tests are synthetic;
historical native fixed cube/mixed raw geometry may be reused as input, not
a new native/browser test. There is no mixed HTTP result here. V1 fixed
tetra HTTP 15/15 remains distinct. Actual mixed server admission/HTTP and
physical browser validation, plus independent review of final public
transport/gate schema, remain mandatory before a real product activation.
No server/index, worker, broker or viewport mutation in this layer.

## v2 one-use authenticated admission and tracked lifecycle

Independent mock reproduction on ec2af8f9: deactivating/reactivating the
same branded binding issued sequence 1 twice under the same session, and
rebranding that exact auth/session succeeded. The source-only v2 fix keeps
an immutable one-use admission namespace per authenticated token+session:
the private registry reserves the pair on mint, claims it exactly once on
formal lane construction, never evicts a retired pair, and fail-closes at
4096 admitted pairs. Only private tombstone keys persist; binding/transport
records themselves are weakly held. Valid continuous operations on one
active lane retain the existing monotonic sequence; after leaving it,
neither the same handle nor a rebranded identical auth/session can reopen
it. A genuinely distinct authenticated scope/session+matching transport
is required. This App-side registry is per loaded runtime; backend
authoritative session/replay controls across page reload/new process are
still mandatory, not asserted by this leaf.

Future trusted provider must supply **explicit binding lifecycle
subscription**: every binding change (including A→null→A) emits synchronously
to active consumers independently of public state/geometry changes. The
formal gate listens to both this signal and the App host/authority signal,
and the actual App separately subscribes for inactive availability/button
refresh. Current immutable hard-null provider has an explicitly inert
subscription and does not read host/viewport or dispatch requests.
The actual App's service auth is a plain variable; refresh now increments
a dedicated Quad-only reactive authority epoch synchronously when the
token changes, before publishing replacement state. The Quad subscription
explicitly tracks that epoch, not an assumed later state watcher. V1
scope functions and old watcher stay unchanged. No mutable provider may be
wired without this tracked lifecycle guarantee and actual backend/HTTP/
browser qualification.

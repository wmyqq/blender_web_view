# CORE17 gated native-shaped Object Snap UI

This isolated App wiring is default-off unless server advertises exact
objectKeepOffsetEnabled=true. It changes only Object mode RMB → Snap →
Selection to Cursor (Keep Offset), preserving the native menu order and all
other UI21/Core15/Core16 routes. Existing Shift+S and legacy objects_to_cursor
remain unchanged. This route has source-level native-oracle parity; do not
describe it as a direct native VIEW_3D operator invocation in the worker.

At menu opening the scope uses already-published compact native metadata
from worker (not rendered context). Even if a route remains enabled, its
exact selected member origin/matrix bits, raw native cursor/pivot/flags,
frame/subframe and archived-selection changes invalidate the menu. No
network/preflight/translation on opening the menu or Snap submenu.

On explicit child click, re-capture the exact owner after menu closure,
acquire one exclusive pending owner, and lock ordinary modeling interactions
while reading native preflight. Other pointer menus, F3, delete/legacy edit,
and keyboard cannot dispatch a concurrent write. Escape before preflight
completes, blur/resize, focus/pointer leaving canvas, selection/context
changes and peer/modal ABA invalidate the owner. Any later valid preflight
response is cancelled with its own revision/sequence/token only, never a
newer owner's proof. No automatic write after a stale or failed preflight.

One validated fresh proof becomes one exact new edit request under the same
owner with the pure helper's request/receipt checks. Existing generic edit
handles revision/auth/archive; only this distinct op has a narrow multi-
select permission entry, without a broad edit permission. Before adopting
native response require the same original owner and unchanged source scope
and exact actual result. Explicit error says result needs verification and
must not be submitted again. If focus/context interrupts a submitted write,
result is not adopted and the archive may already have changed; do not claim
cancelled/undone. Successful owner releases before accepting actual result
and browser-selected active/ordered names remain separate from native saved
selection. No browser-generated geometry update.

Actual source testing includes mounted Vue object-context component and App
owner lifecycle with synthetic RPC envelopes, the real extracted generic
edit transport and exact shared pure contract. Recorded native plan witnesses
serve as basis for those envelopes but are not an actual UI HTTP/browser run.
A separate actual integrated dual-native gate and physical browser acceptance
remain required. No release/default-on claim.

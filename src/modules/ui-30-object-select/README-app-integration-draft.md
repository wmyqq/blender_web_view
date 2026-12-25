# UI30 App integration draft: Object > Select (native, cold read-only)

This is an independent source-only frontend integration of the already detached
UI30 selection leaf. It does **not** qualify the host broker or enable native
selection by default. Current backend broker is still null; its explicit scope
refusal (503) leaves native actions blocked. This is not native/browser E2E
evidence and must not be described as a released Blender selection route.

## Entry and route boundary

- Blender 5.3.1 native Object-mode header order: Select All (A), None (Alt+A),
  Invert (Ctrl+I); unsupported Box/Circle/Lasso, Active Camera/Mirror/Random,
  More/Less, Type/Grouped/Linked/Pattern displayed disabled. No unsupported
  operator implementation. The separate Web opt-in toggle is clearly labeled.
- Default off: existing edit and object keyboard, F3, global menus, picking and
  legacy selection implementation remain unchanged. No native scope request,
  observer or extra frame on default-off. Explicit native mode intercepts just
  the recognized Object-mode main-canvas keys; a blocked or stale native
  invocation never calls the legacy selection operation. Other existing explicit
  legacy commands remain separate; this patch does not relabel them native.
- Only explicit opt-in or revalidate sends the dedicated scope request:
  POST /api/object-select-native-scope (initial session null, revalidate exact
  existing session); ACT POST /api/object-select-native and matching cancellation
  POST /api/cancel-object-select-native. Same-origin JSON and existing service
  token in header; session header only after issuance. No direct generic edit,
  state refresh, archive, file, optimistic selection or fallback transport.
- Scope response must pass existing exact UI30_SELECT_SCOPE_V1 parser (known
  official Linux 5.3.1 runtime/build, exact session, revision, entry, generation,
  scene/layer/workspace/domain), current environment and live app ref checks.
  A failed source/capability/epoch/scene/auth revalidation retires the active
  owner and cannot publish. Selection is written only by the existing strict
  receipt controller, preserving native active-null/active-unselected states;
  native CANCELLED/no-op retains previous selection ref and local anchor.
- Owner is the actual connected Reka MenubarRoot/trigger/content/row refs,
  unique native ARIA association and focused row; no selector-by-text fallback.
  The existing controller checks source refs, copy/epochs, foreign portal
  MutationObserver and focus/pointer lifecycle. Host closes only exact own
  menu, prevents generic Reka automatic focus restore during handoff and
  focuses the exact main canvas after DOM tick, with foreign portal check.
  Actual DOM timing/focus behavior is still to be physically verified.

## Actual renderer membership, not guessed publication membership

The opt-in read accessor observes the **existing actual Three graph** only
after a completed viewport render, invalidating an older stamp before another
scheduled render if pose or graph changed. Readback checks the actual current
camera, renderer, canvas, mesh, local selection refs, visible indexed meshes in
the same active and surrounding branches used by Object-mode picking, known
role and aids, layers/material/raycast, geometry/index/position identities,
attribute versions and world matrices, plus camera/projection/viewport pose.
It does not inspect pixels/frustum coverage, use a derived state object list
as a rendering substitute, or change any draw/pick behavior. A peer omitted
because of budget, unknown role, hidden/unpickable mesh, evaluated or solved
surface, unsupported render mode, or domain disagreement fails closed. The
leaf additionally requires W=R=V=S exact selectable-object domain, typed raw
ordinary triangular geometry, no hidden/foreign/modal state and bounded size.

## Qualification evidence boundary

New pure tests compile the actual App SFC and extract the actual App shortcut,
scope, renderer adapter and owner-close functions. Actual Three scene objects
(non-WebGL) exercise render witness identities and 30 negative variants;
mock dedicated transport tests exercise scope/ACT/cancel semantics and
retirement. Existing detached leaf tests remain, including historical measured
native core10 input replay through **synthetic public DTO**, not new actual HTTP.
No Blender, HTTP server, physical browser, production host broker or remote
publication is run by this frontend source qualification.

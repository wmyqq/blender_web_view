# DEPLOY-RENDER-01 · Fresh-main headless Render Result runtime smoke gate

Issue: #732
Dependencies: RENDER-01 #723 / PR #724, CORE-RENDER-01 #725 / PR #726, UI-RENDER-01 #727, RENDER-02 #729 / PR #730
Branch: `work/deploy-render-01-runtime-smoke`
Dot-ID: `083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0`

## Scope

This card adds an operational smoke runner only. It does not implement another
native render leaf, alter `server/worker.py`, `server/index.mjs`, or `src/App.vue`,
rebuild a scene or mesh, post-process a 2D image, or add FFmpeg/WebRTC. It must
run against a fresh main checkout after the dependent render work is merged.

## Runner

```bash
node test/modules/deploy-render-01/runtime-smoke.mjs --require-render \
  --output=/tmp/deploy-render-01-result.json
```

The runner creates a private temporary `MODELER_DATA` directory, starts the
checked-out server with `PORT=0`, waits for `MODELER_READY`, and ensures the
server advertises a `127.0.0.1` URL. It reads `/api/state` for the current
revision and token, checks wrong-host and missing-token rejection, then sends
one authenticated `/api/render-frame` request. On a checkout without the route,
the default mode records `status: blocked`; `--require-render` makes that a
failure rather than allowing a pre-merge false pass.

## Checks covered

- readiness, loopback bind, token and revision acquisition;
- wrong `Host` and missing-token rejection;
- native result kind/source, PNG signature, dimensions, byte lengths and SHA-256;
- no `geometry` or `mesh` fallback fields;
- stale revision/sequence and malformed/out-of-range frame rejection;
- source checkpoint archive digest unchanged after rendering;
- clean stop, restart, readiness and revision persistence;
- explicit `manual-required` timeout probe, because a fake kill is not evidence
  of the server's 25-second timeout behavior.

## Current verification state

This branch was prepared from `origin/main` before the dependent RENDER-02
merge. Do not report the runner as a successful render gate until all
dependencies are present and the command above has been run with
`--require-render`. Record the exact main SHA, Node/Blender/OS versions, result
JSON, and any browser decode evidence in the final update.

The runner does not claim Windows coverage, hardware-GPU parity, durable public
hosting, or complete timeout/resource-failure coverage. Those remain explicit
deployment notes rather than hidden assumptions.

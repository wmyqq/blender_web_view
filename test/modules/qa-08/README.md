# QA-08 npm test isolation

`npm test` now uses `scripts/run-node-tests.mjs` to discover files ending in
`.test.mjs` under `test/` and `qa/` in deterministic order. Browser entrypoints,
fixtures, benchmarks, and verify helpers remain available to their dedicated
commands but are not executed as Node tests.

Verify the discovery contract directly:

```bash
node --test test/modules/qa-08/runner.test.mjs
```

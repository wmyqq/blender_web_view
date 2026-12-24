# CORE-12 — test-only App.vue extraction
The actual source is parsed as Vue SFC and Babel AST. Named declaration selection preserves complete nodes (including multi-name declarations), deduplicates shared nodes, and emits them in original App script order. A named watcher must exist exactly once. Range selection fails if a boundary cuts a top-level statement.

Fixtures supply their own values and exposed names; neither helper nor fixture silently invents a missing modal or ref. For audited nodes, direct identifier `.value` (including optional/computed access) and direct Vue `watch` sources are checked before evaluated source runs, including short-circuited branches. Lexical bindings are excluded; explicit mock bindings used as refs must actually expose a value property. This is a deliberately conservative direct-reference audit, **not** a complete JavaScript free-variable/lint engine. Indirect/transitive references and branch-specific methods still rely on the integration assertions. For tests exercising one branch of generic App `edit`, an explicit `auditNames` list excludes that generic function only; the function is still extracted unchanged and executed by the original test. No other source behavior is stubbed by this helper.

Migrated only the App extraction portions of Knife21, Knife Path22, Folded24, Grid25, circle and lasso tests. Existing actual viewport/fixture/receipt/operation assertions remain. All actual component/viewport extraction tests outside these portions remain untouched. The helper's own tests check duplicate/source-order semantics, false short-circuit missing refs, optional/computed/watch sources, invalid mock types, lexical scopes, range split and explicit audit targets. Future migrations can add named tests rather than defaulting unknown new modal guards to false.

Run from checkout:
```sh
node --test --test-concurrency=1 test/modules/core-12/app-extraction.test.mjs test/modules/{mesh-21/knife-browser.test.mjs,mesh-22/knife-path-integration.test.mjs,mesh-24/folded-integration.test.mjs,mesh-25/grid-fill-ui.test.mjs,circle-select/actual-circle-ui.test.mjs,lasso-select/actual-lasso-ui.test.mjs}
```

# QA-06 App.vue source integrity guard

This leaf check protects the shared Vue entry from binary or transcript-corruption
regressions without editing `src/App.vue` or changing CORE wiring.

Run from the repository root:

```bash
node --test test/modules/qa-06/app-source-integrity.test.mjs
```

The *.test.mjs name makes the guard discoverable by npm test. The guard rejects NUL bytes, invalid UTF-8, and known transcript markers. It
intentionally allows ordinary Unicode ellipses and JavaScript spread syntax.

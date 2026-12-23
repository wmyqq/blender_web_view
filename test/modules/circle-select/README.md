# Circle Select frontend acceptance

Run from the checkout root: node --test test/modules/circle-select/*.test.mjs

10 tests exercise actual App Vue and viewport selection state, real Three world/clip projection and depth, X-ray and native face IDs, continuous selection and history, bounded atomic event refusal, and stale scope cancellation. BVH world/ID results are compared to stock Three and tile/face witness results to the independently frozen pre-optimization pure picker under qa/modules/circle-select. The reference is a CPU selection oracle only, not a substitute for Blender GPU pixel semantics or actual browser/HTTP/archive testing.

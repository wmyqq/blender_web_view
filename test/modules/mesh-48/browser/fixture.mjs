// Standalone browser fixture: actual dialog and controller, fixture-only RPC.
if (typeof document !== 'undefined') {
  const {computed, createApp, h, nextTick, ref, shallowRef, watch} = await import('vue')
  const {default: Dialog} = await import('../../../../src/modules/mesh-48/NativeTrisToQuadsDialog.vue')
  const {createTrisToQuadsController} = await import('../../../../src/modules/mesh-48/tris-to-quads-controller.mjs')
  const {captureTrisToQuadsScope, sameTrisToQuadsBase, sameTrisToQuadsScope,
    trisToQuadsDefaults, trisToQuadsEligibility} = await import('../../../../src/modules/mesh-48/tris-to-quads-ui.mjs')

  const mesh = {name: 'Samples', trisToQuadsBlock: null, count: [4, 5, 2],
    vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]], faces: [[0, 1, 2], [0, 2, 3]],
    hidden: {v: [], e: [], f: []}}
  const newMesh = {...mesh, edges: mesh.edges.slice(0, 4), faces: [[0, 1, 2, 3]], count: [4, 4, 1]}
  const selected = {v: [0, 1, 2, 3], e: [0, 1, 2, 3], f: [0]}
  const proof = 'a'.repeat(64)
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

  createApp({
    setup() {
      const shown = ref(false), scope = shallowRef(null), draft = shallowRef(null)
      const state = shallowRef({phase: 'idle'}), opener = ref(null), revision = ref(1), records = ref([])
      const behavior = ref('ok')
      const live = () => ({enabled: true, object: mesh.name, mesh, mode: 'f', ids: [1, 0],
        revision: revision.value, epoch: 0, generation: 0, workspace: 'Layout'})
      const record = (kind, cmd) => { records.value = [...records.value, {kind, cmd}] }
      const eligible = computed(() => trisToQuadsEligibility(live(), draft.value))
      const makeReceipt = ({mode, ids, ...options}) => ({object: mesh.name, kind: 'TRIS_TO_QUADS',
        mode, sourceIds: ids, options, before: mesh.count, after: newMesh.count,
        vertices: newMesh.vertices, edges: newMesh.edges, faces: newMesh.faces, hidden: newMesh.hidden,
        selected: selected.f, selectedDomains: selected, signature: 'b'.repeat(64)})
      const controller = createTrisToQuadsController({
        getLive: live, getDraft: () => draft.value, blocked: () => !shown.value,
        onState: value => { state.value = value },
        preview: async request => {
          record('preview', request); await sleep(behavior.value === 'slow' ? 500 : 25)
          if (behavior.value === 'reject') throw new Error('Fixture: no faces can be joined')
          return {...makeReceipt(request.triangles), revision: request.revision, sequence: request.sequence, proof}
        },
        cancel: async cmd => { record('cancel', cmd) },
        commit: async cmd => {
          record('commit', cmd)
          const {confirm, sequence, proof, ...params} = cmd.data
          return {revision: cmd.revision + 1, mesh: newMesh, selected: selected.f, trisToQuads: makeReceipt(params)}
        },
        onCommitted: result => { shown.value = false; revision.value = result.revision }
      })
      function open() {
        if (state.value.phase !== 'idle') return
        const base = captureTrisToQuadsScope(live())
        if (base) { scope.value = base; draft.value = trisToQuadsDefaults(); shown.value = true }
      }
      function setOpen(value) {
        if (!value && state.value.phase !== 'committing') { shown.value = false; controller.cancel() }
      }
      watch(revision, () => {
        if (shown.value && state.value.phase !== 'committing' &&
            !sameTrisToQuadsBase(captureTrisToQuadsScope(live()), scope.value)) setOpen(false)
      }, {flush: 'sync'})
      globalThis.trisFixture = {async vary(next) {
        if (next === 'stale') revision.value++
        else behavior.value = next
        await nextTick()
      }}
      return () => h('main', [
        h('button', {id: 'opener', ref: opener, onClick: open}, 'Tris to Quads'),
        h('output', {id: 'phase'}, state.value.phase),
        h('script', {id: 'records', type: 'application/json'}, JSON.stringify(records.value)),
        h(Dialog, {open: shown.value, scope: scope.value, draft: draft.value, state: state.value,
          canPreview: sameTrisToQuadsBase(eligible.value, scope.value),
          canApply: sameTrisToQuadsScope(eligible.value, state.value.scope),
          'onUpdate:open': setOpen, 'onUpdate:draft': next => { draft.value = next; controller.observe() },
          onPreview: () => controller.open(), onDiscard: () => controller.cancel(),
          onConfirm: captured => controller.apply(captured, true),
          onReturnFocus: event => { event.preventDefault(); opener.value?.focus() }})
      ])
    }
  }).mount('#app')
}

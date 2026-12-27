import {
  trisToQuadsEligibility, sameTrisToQuadsScope, trisToQuadsPreviewCommand,
  validTrisToQuadsPreview, trisToQuadsCancelCommand, trisToQuadsCommand, validTrisToQuadsReceipt
} from './tris-to-quads-ui.mjs'

// One request/session at a time. Wait for retirement before sending a new preview,
// so a delayed cancellation cannot affect a newer proof.
export function createTrisToQuadsController({
  getLive, getDraft, blocked, preview, cancel, commit, onState,
  onCommitted = () => {}, onCommitError = () => {}
}) {
  let session = null
  let sequence = 0
  let state = Object.freeze({phase: 'idle', stage: '', scope: null, sequence: null, preview: null})
  const scopeNow = () => trisToQuadsEligibility(getLive(), getDraft())

  function publish(phase, attempt, stage = '', result = null) {
    state = Object.freeze({phase, stage, scope: attempt?.scope ?? null,
      sequence: attempt?.sequence ?? null, preview: result})
    onState(state)
  }
  function idle(attempt) {
    if (session !== attempt) return
    session = null
    publish('idle', null)
  }
  function current(attempt) {
    return session === attempt && !attempt.cancelled && !blocked() &&
      sameTrisToQuadsScope(attempt.scope, scopeNow())
  }
  async function retire(attempt, result) {
    const payload = trisToQuadsCancelCommand(attempt.scope, result, attempt.sequence)
    if (payload) try { await cancel(payload) } catch { /* unrecoverable or already retired; no retry */ }
  }
  async function request(attempt, payload) {
    let result
    try { result = await preview(payload) } catch (error) {
      if (!current(attempt)) { idle(attempt); return }
      publish('error', attempt, error?.message || '未取得 Blender 原生四边化预览；未写入存档。')
      return
    }
    if (!current(attempt)) { await retire(attempt, result); idle(attempt); return }
    if (!validTrisToQuadsPreview(result, attempt.scope, attempt.sequence)) {
      await retire(attempt, result)
      if (!current(attempt)) { idle(attempt); return }
      publish('error', attempt, '预览无法核验或没有发生合并；未写入存档。')
      return
    }
    attempt.preview = result
    publish('ready', attempt, 'Blender 原生预览就绪；未写入存档。', result)
  }
  function open() {
    if (state.phase !== 'idle' || blocked() || sequence >= Number.MAX_SAFE_INTEGER) return false
    const live = getLive(), draft = getDraft(), scope = trisToQuadsEligibility(live, draft)
    if (!scope) return false
    const payload = trisToQuadsPreviewCommand(scope, live, draft, ++sequence)
    if (!payload) return false
    const attempt = {scope, sequence, cancelled: false, preview: null}
    session = attempt
    publish('pending', attempt, '正在计算 Blender 原生四边化预览…')
    if (!current(attempt)) { idle(attempt); return false }
    void request(attempt, payload)
    return true
  }
  function cancelCurrent() {
    const attempt = session
    if (!attempt || attempt.cancelled || state.phase === 'committing') return false
    attempt.cancelled = true
    if (state.phase === 'error') { idle(attempt); return true }
    const ready = state.phase === 'ready'
    publish('retiring', attempt, '正在取消原生预览…')
    if (ready) void retire(attempt, attempt.preview).finally(() => idle(attempt))
    return true
  }
  function observe() {
    if (session && ['pending', 'ready', 'error'].includes(state.phase) && !current(session)) cancelCurrent()
  }
  async function apply(captured, confirmed) {
    const attempt = session
    if (confirmed !== true || !attempt || state !== captured || state.phase !== 'ready') return false
    if (!current(attempt)) { cancelCurrent(); return false }
    const payload = trisToQuadsCommand(attempt.scope, getLive(), getDraft(),
      attempt.preview, attempt.sequence, true)
    if (!payload) { cancelCurrent(); return false }
    publish('committing', attempt, '正在提交 Blender 原生四边化…')
    let verified = false
    try {
      if (!current(attempt)) return false
      const result = await commit(payload)
      if (!validTrisToQuadsReceipt(result, attempt.scope, attempt.preview, attempt.sequence))
        throw new Error('无法核验四边化提交结果；请检查当前存档，不要重复提交。')
      verified = true
      onCommitted(result, {scope: attempt.scope, preview: attempt.preview, sequence: attempt.sequence})
    } catch (error) {
      onCommitError(error)
    } finally {
      if (!verified) await retire(attempt, attempt.preview)
      idle(attempt)
    }
    return verified
  }
  return {open, cancel: cancelCurrent, observe, apply, getState: () => state}
}

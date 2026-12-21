import {createApp, h, nextTick, shallowRef} from 'vue'
import PhysicsTimeline from '../../../src/modules/phy-04/PhysicsTimeline.vue'
import {createPhysicsPlayback} from '../../../src/modules/phy-04/playback.mjs'

const testing = new URL(location.href).searchParams.has('verify')
const pending = new Map()
const timers = new Map()
let timerId = 0
let revision = 1
const matrixAt = frame => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, Math.max(1, 4 - (frame - 11) / 7), 1]

function evaluate(request) {
  const response = {...request, matrices: {Cube: matrixAt(request.frame)}}
  if (!testing) {
    // Delay edits differently so dragging quickly can visibly exercise the
    // controller's rejection of an earlier result that arrives late.
    const delay = request.frame % 2 === 0 ? 190 : 65
    return new Promise(resolve => setTimeout(() => resolve(response), delay))
  }
  return new Promise((resolve,reject) => pending.set(request.requestId, {
    request,
    resolve: () => {pending.delete(request.requestId); resolve(response)},
    reject: () => {pending.delete(request.requestId); reject(new Error('fixture rejected'))},
  }))
}

const clock = testing ? {
  setTimer(callback) {
    timers.set(++timerId, callback)
    return timerId
  },
  clearTimer(id) { timers.delete(id) },
} : {}
const timeline = createPhysicsPlayback({requestFrame: evaluate, ...clock})
const active = shallowRef(null)
const unsubscribe = timeline.subscribe(state => {active.value = state})
function setDocument() {
  timeline.setDocument({
    sourceId:'phy-04-isolated-demo',
    documentRevision:revision,
    parameterIdentity:'synthetic-matrices-only',
    objectIds:['Cube'],
    startFrame:11,
    endFrame:38,
    fps:24,
  })
}
setDocument()

const app = createApp({
  setup() {
    return () => {
      const state = active.value
      const actual = state?.evaluatedFrame ?? null
      const z = state?.matrices?.Cube?.[14] ?? null
      return h('main', [
        h('h1', '刚体时间轴 · PHY-04'),
        h('p', {class:'muted'}, '独立交互演示。方块使用模拟矩阵，不是在浏览器里运行 Blender。'),
        h('div', {class:'mock-space', 'aria-hidden':'true'}, [
          h('div', {class:'mock-floor'}),
          z === null ? null : h('div', {class:'mock-body', style:{transform:`translateY(-${z * 24}px)`}}),
        ]),
        h('div', {class:'demo-tools'}, [
          h('button', {type:'button', 'data-testid':'physics-demo-revision', onClick:() => {revision++; setDocument()}},
            '切换到下一文档版本'),
          h('output', {'data-testid':'physics-demo-pose', 'data-frame':actual, 'aria-live':'off'},
            z === null ? '画面：未求值' : `画面：帧 ${actual}，Z = ${z.toFixed(3)}`),
        ]),
        h(PhysicsTimeline, {timeline}),
      ])
    }
  },
})
app.mount('#demo')
window.addEventListener('pagehide', event => {
  if (!event.persisted) {
    unsubscribe()
    timeline.dispose()
  }
})

const by = id => document.querySelector(`[data-testid="${id}"]`)
const flush = async () => {await new Promise(resolve => setTimeout(resolve, 0)); await nextTick()}
const ensure = (ok, message) => {if (!ok) throw new Error(message)}
const frame = id => by(id).getAttribute('data-frame')
const requested = () => frame('physics-requested-frame')
const actual = () => frame('physics-actual-frame')
const poseFrame = () => frame('physics-demo-pose')
const playing = () => by('physics-status').dataset.playing === 'true'
const phase = () => by('physics-status').dataset.phase
async function move(frameNumber) {
  const slider = by('physics-frame-slider')
  slider.value = String(frameNumber)
  slider.dispatchEvent(new InputEvent('input', {bubbles:true, inputType:'insertText'}))
  await flush()
}
function reply(frameNumber, action='resolve', expectedRevision=revision) {
  const match = [...pending.values()].find(item =>
    item.request.frame === frameNumber && item.request.documentRevision === expectedRevision)
  ensure(match, `No pending fixture request for frame ${frameNumber} on doc ${expectedRevision}`)
  match[action]()
}
async function finish(checks, failure) {
  const report = {
    schema:'phy04-vue-dom-v1', status:failure ? 'failed' : 'passed',
    transport:'deterministic mock', matrices:'synthetic', checks,
    ...(failure ? {error:String(failure.message ?? failure)} : {}),
  }
  document.body.dataset.testOutcome = report.status
  await fetch('/__phy04_result', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(report)})
}
async function runChecks() {
  const checks = []
  try {
    await flush()
    const slider = by('physics-frame-slider')
    ensure(slider.min === '11' && slider.max === '38' && !slider.disabled &&
      requested() === null && actual() === null && poseFrame() === null && by('physics-pause').disabled,
      'Initial UI did not reflect range/idle state')
    checks.push('initial native-range controls and empty indicators')
    await move(18)
    ensure(requested() === '18' && actual() === null && poseFrame() === null && phase() === 'loading',
      'Unsettled request changed the evaluated pose')
    reply(18)
    await flush()
    ensure(actual() === '18' && poseFrame() === '18', 'First evaluated pose did not reach the UI')
    checks.push('request advances before actual pose')
    await move(14)
    await move(24)
    ensure(requested() === '24' && actual() === '18' && poseFrame() === '18', 'Reordered timeline setup failed')
    reply(24)
    await flush()
    reply(14)
    await flush()
    ensure(requested() === '24' && actual() === '24' && poseFrame() === '24',
      'An older response overwrote the actual indicator or the pose')
    checks.push('out-of-order slider frames never roll back the rendered pose')
    by('physics-play').click()
    await flush()
    ensure(playing() && !by('physics-pause').disabled && timers.size === 1, 'Playback did not arm one timer')
    const [entry] = timers.entries()
    timers.delete(entry[0])
    entry[1]()
    await flush()
    ensure(requested() === '25' && actual() === '24', 'Playback failed to request next frame without early swap')
    by('physics-pause').click()
    await flush()
    reply(25)
    await flush()
    ensure(!playing() && timers.size === 0 && actual() === '24' && poseFrame() === '24',
      'An in-flight response updated the paused pose or restarted playback')
    checks.push('pause discards pending playback and stops further automatic ticks')
    await move(32)
    by('physics-demo-revision').click()
    await flush()
    await move(28)
    reply(28)
    await flush()
    reply(32, 'resolve', revision - 1)
    await flush()
    ensure(requested() === '28' && actual() === '28' && poseFrame() === '28', 'Prior revision changed the visible pose')
    checks.push('prior-document results cannot overwrite the new document')
    by('physics-play').click()
    await flush()
    ensure(playing() && timers.size === 1, 'Playback was not active before scrubbing')
    await move(29)
    ensure(!playing() && timers.size === 0 && requested() === '29' && actual() === '28',
      'Manual seek did not pause automatic ticks or preserve the old pose pending response')
    reply(29)
    await flush()
    ensure(actual() === '29' && poseFrame() === '29', 'Manual seek did not publish its evaluated pose')
    checks.push('manual scrubbing pauses automatic playback and waits for the manual result')
    await move(30)
    reply(30, 'reject')
    await flush()
    ensure(phase() === 'error' && requested() === '30' && actual() === '29' && poseFrame() === '29',
      'Failed current request did not retain prior pose and expose error')
    checks.push('transport errors show status and keep the last evaluated pose')
    await move(38)
    reply(38)
    await flush()
    ensure(actual() === '38' && poseFrame() === '38' && by('physics-play').disabled && by('physics-pause').disabled,
      'Timeline exposed unusable playback controls at the evaluated end frame')
    await move(36)
    ensure(!by('physics-play').disabled, 'Playback did not become available after scrubbing away from the end')
    reply(36)
    await flush()
    checks.push('play is disabled at the evaluated end and restored after scrubbing away')
    await finish(checks)
  } catch (error) {
    await finish(checks, error)
  }
}
if (testing) void runChecks()

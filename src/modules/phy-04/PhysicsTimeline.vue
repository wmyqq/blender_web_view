<script setup>
import {computed, shallowRef, watch} from 'vue'

const props = defineProps({
  timeline: {type: Object, required: true},
})
const state = shallowRef(null)
watch(() => props.timeline, (timeline, previous, onCleanup) => {
  state.value = null
  if (timeline) {
    // The caller owns the controller. Replacing/unmounting this view only
    // unsubscribes; it does not dispose a controller shared with the viewport.
    const unsubscribe = timeline.subscribe(next => { state.value = next })
    onCleanup(unsubscribe)
  }
}, {immediate: true})

const source = computed(() => state.value?.document ?? null)
const requested = computed(() => state.value?.requestedFrame ?? null)
const actual = computed(() => state.value?.evaluatedFrame ?? null)
const target = computed(() => requested.value ?? actual.value ?? source.value?.startFrame ?? 0)
const playing = computed(() => state.value?.playing === true)
const phase = computed(() => state.value?.status ?? 'idle')
const pending = computed(() => phase.value === 'loading')
const canPlay = computed(() => source.value && !playing.value && !(
  phase.value === 'ready' && actual.value === source.value.endFrame && requested.value === actual.value
))
const status = computed(() => {
  if (!source.value) return '无物理数据'
  if (phase.value === 'error') return '求值失败，未替换当前画面'
  if (pending.value) return playing.value ? '播放中，等待求值' : '等待求值'
  if (playing.value) return '播放中'
  return phase.value === 'ready' ? '已暂停' : '未开始'
})

function marker(frame) {
  const {startFrame, endFrame} = source.value
  return endFrame === startFrame ? '0%' : `${100 * (frame - startFrame) / (endFrame - startFrame)}%`
}

async function seek(event) {
  const frame = event.currentTarget.valueAsNumber
  const timeline = props.timeline
  const live = timeline.getState()
  const document = live.document
  if (!document || !Number.isInteger(frame) || frame < document.startFrame || frame > document.endFrame) return
  // Manual movement leaves automatic play mode before issuing a new target.
  if (live.playing) timeline.pause()
  try {
    await timeline.seek(frame)
  } catch (error) {
    // A subscriber can switch documents during pause, before this seek.
    if (!(error instanceof RangeError)) throw error
  }
}
</script>

<template>
  <section class="physics-timeline" data-testid="physics-timeline" aria-label="刚体物理时间轴">
    <header class="physics-toolbar">
      <h2>刚体时间轴</h2>
      <div class="physics-controls" role="group" aria-label="播放控制">
        <button type="button" data-testid="physics-play" :disabled="!canPlay" @click="timeline.play()">
          <span aria-hidden="true">▶</span> 播放
        </button>
        <button type="button" data-testid="physics-pause" :disabled="!playing" @click="timeline.pause()">
          <span aria-hidden="true">Ⅱ</span> 暂停
        </button>
      </div>
      <span
        class="physics-status"
        role="status"
        data-testid="physics-status"
        :data-phase="phase"
        :data-playing="String(playing)"
      >{{ status }}</span>
    </header>
    <div class="physics-counters" aria-live="off">
      <div>
        <span>请求帧</span>
        <output aria-live="off" aria-label="请求帧" data-testid="physics-requested-frame" :data-frame="requested">
          {{ requested ?? '未请求' }}
        </output>
      </div>
      <div>
        <span>已求值帧</span>
        <output aria-live="off" aria-label="已求值帧" data-testid="physics-actual-frame" :data-frame="actual">
          {{ actual ?? '未求值' }}
        </output>
      </div>
      <span v-if="source" class="physics-range">{{ source.startFrame }}–{{ source.endFrame }} · {{ source.fps }} fps</span>
    </div>
    <div class="physics-scrub">
      <div class="physics-markers" aria-hidden="true">
        <span v-if="source && requested !== null" class="physics-marker physics-marker--request" :style="{left: marker(requested)}"></span>
        <span v-if="source && actual !== null" class="physics-marker physics-marker--actual" :style="{left: marker(actual)}"></span>
      </div>
      <input
        type="range"
        step="1"
        class="physics-slider"
        data-testid="physics-frame-slider"
        aria-label="选择刚体求值帧"
        :aria-valuetext="'第 ' + target + ' 帧'"
        :min="source?.startFrame ?? 0"
        :max="source?.endFrame ?? 0"
        :value="target"
        :disabled="!source"
        @input="seek"
      >
    </div>
  </section>
</template>

<style scoped>
.physics-timeline {
  box-sizing: border-box;
  display: grid;
  gap: .75rem;
  min-width: 0;
  background: #262626;
  color: #ededed;
  border: 1px solid #444;
  border-radius: .4rem;
  padding: .8rem .9rem;
  font: 14px/1.4 system-ui, sans-serif;
}
.physics-toolbar, .physics-counters, .physics-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .55rem;
}
.physics-toolbar h2 {
  margin: 0 .35rem 0 0;
  font-size: 14px;
}
.physics-controls button {
  color: inherit;
  border: 1px solid #777;
  border-radius: .25rem;
  background: #414141;
  padding: .25rem .55rem;
  font: inherit;
  cursor: pointer;
}
.physics-controls button:hover:not(:disabled) { background: #515151; }
.physics-controls button:disabled { opacity: .5; cursor: default; }
.physics-controls button:focus-visible, .physics-slider:focus-visible {
  outline: 2px solid #acd0ff;
  outline-offset: 2px;
}
.physics-status {
  color: #d5d5d5;
  margin-inline-start: auto;
}
.physics-status[data-phase="error"] { color: #ffb4aa; }
.physics-counters > div {
  display: inline-flex;
  align-items: baseline;
  gap: .45rem;
  padding: .15rem .45rem;
  border-radius: .2rem;
  background: #333;
}
.physics-counters output { font-weight: 650; font-variant-numeric: tabular-nums; }
.physics-counters div:first-child output { color: #ffd493; }
.physics-counters div:nth-child(2) output { color: #acd0ff; }
.physics-range { color: #cecece; margin-inline-start: auto; }
.physics-scrub { display: grid; padding: 0 .25rem; }
.physics-markers {
  height: .6rem;
  position: relative;
  margin-inline: .5rem;
  pointer-events: none;
}
.physics-marker {
  position: absolute;
  height: .4rem;
  width: 2px;
  top: 0;
  background: #ffd493;
}
.physics-marker--actual { top: .3rem; background: #acd0ff; }
.physics-slider {
  display: block;
  box-sizing: border-box;
  margin: 0;
  min-width: 0;
  width: 100%;
  accent-color: #acd0ff;
}
</style>

<script setup>
import {computed} from 'vue'
import {DialogRoot, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogClose} from 'reka-ui'
import {TRIS_COMPARE_OPTIONS, trisToQuadsOptions} from './tris-to-quads-ui.mjs'

const props = defineProps({open: Boolean, scope: Object, draft: Object, state: Object,
  canPreview: Boolean, canApply: Boolean})
const emit = defineEmits(['update:open', 'update:draft', 'preview', 'discard', 'confirm', 'return-focus'])
const phase = computed(() => props.state?.phase ?? 'idle')
const valid = computed(() => !!trisToQuadsOptions(props.draft))
const angles = [['faceAngle', '最大面角 · Max Face Angle（°）'], ['shapeAngle', '最大形状角 · Max Shape Angle（°）']]

function change(key, value) {
  if (props.open && props.draft && phase.value === 'idle') emit('update:draft', {...props.draft, [key]: value})
}
function requestOpen(value) {
  if (phase.value !== 'committing') emit('update:open', value)
}
function preserveDuringCommit(event) {
  if (phase.value === 'committing') event.preventDefault()
}
</script>

<template>
  <DialogRoot :open="open" @update:open="requestOpen">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help tris-to-quads-dialog"
        @escape-key-down="preserveDuringCommit" @interact-outside="preserveDuringCommit"
        @close-auto-focus="emit('return-focus', $event)">
        <DialogTitle>三角面转四边面 · Tris to Quads</DialogTitle>
        <DialogDescription>由 Blender 原生工具合并当前选区内符合参数的三角面。预览不会写入存档。</DialogDescription>
        <template v-if="scope && draft">
          <p>对象：{{ scope.object }} · 选中 {{ scope.ids.length }} 面</p>
          <fieldset class="tris-to-quads-fields" :disabled="phase !== 'idle'">
            <legend>Blender 原生参数</legend>
            <label v-for="[key, label] in angles" :key="key">
              <span>{{ label }}</span>
              <input type="number" min="0" max="180" step="any" required
                :value="draft[key]" @input="change(key, $event.target.value)">
            </label>
            <label v-for="[key, label] in TRIS_COMPARE_OPTIONS" :key="key" class="compare">
              <input type="checkbox" :checked="draft[key]" @change="change(key, $event.target.checked)">
              <span>{{ label }}</span>
            </label>
          </fieldset>
          <p class="inset-stage" role="status" aria-live="polite">
            {{ state?.stage || (valid ? '确认前不会修改存档。' : '请输入 0–180° 范围内的有效角度。') }}
          </p>
          <template v-if="state?.preview">
            <p>点／边／面：{{ state.preview.before.join('／') }} → {{ state.preview.after.join('／') }}</p>
            <p>原生预览合并 {{ state.preview.before[2] - state.preview.after[2] }} 对三角面。</p>
          </template>
        </template>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button" :disabled="phase === 'committing'">取消</button></DialogClose>
          <button v-if="phase === 'ready' || phase === 'error'" type="button" @click="emit('discard')">调整参数</button>
          <button v-else type="button" :disabled="!canPreview || !valid || phase !== 'idle'" @click="emit('preview')">计算预览</button>
          <button type="button" class="apply" :disabled="!canApply || phase !== 'ready'" @click="emit('confirm', state)">应用四边化</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.help.inset-help.tris-to-quads-dialog{width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 44px);overflow:auto;overscroll-behavior:contain}
.tris-to-quads-fields{border:0;margin:0;padding:0;min-width:0}
.tris-to-quads-fields label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:7px 0}
.tris-to-quads-fields input[type=number]{width:6em;min-width:0}
.tris-to-quads-fields label.compare{justify-content:flex-start}
.dialog-actions{flex-wrap:wrap}
</style>

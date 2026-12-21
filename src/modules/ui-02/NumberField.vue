<script setup>
import {computed, nextTick, onBeforeUnmount, ref, useId, watch} from 'vue';
import {dragNumber, dragPixelDelta, parseNumberText} from './number-math.mjs';

const props = defineProps({
  modelValue: {type: Number, required: true},
  label: {type: String, required: true},
  min: {type: Number, default: -Infinity},
  max: {type: Number, default: Infinity},
  step: {type: Number, default: 0.1},
  precisionStep: Number,
  dragMax: Number,
  integer: Boolean,
  disabled: Boolean,
  contextKey: [String, Number, Symbol],
  suffix: {type: String, default: ''},
});
const emit = defineEmits(['update:modelValue']);
const field = ref(null);
const editing = ref(false);
const text = ref('');
const preview = ref(null);
const error = ref('');
const errorId = useId();
const step = computed(() => Number.isFinite(props.step) && props.step > 0 ? props.step : 0.1);
const fine = computed(() => Number.isFinite(props.precisionStep) && props.precisionStep > 0
  ? props.precisionStep : step.value / 10);
const options = computed(() => ({min: props.min, max: props.max, integer: props.integer}));
const draftValid = computed(() => props.disabled ||
  (!editing.value || parseNumberText(text.value, options.value).ok));
defineExpose({draftValid});
const display = computed(() => editing.value ? text.value : String(preview.value ?? props.modelValue));
const accessibleValue = computed(() => {
  const parsed = editing.value ? parseNumberText(text.value, options.value) : null;
  const n = parsed?.ok ? parsed.value : preview.value ?? props.modelValue;
  return Number.isFinite(n) ? n : undefined;
});
const errors = {syntax: '请输入有效数字。', range: '数值超出范围。', integer: '请输入整数。'};
let gesture = null;
let composing = false;
let allowComposition = true;
let ignoreClick = false;

function resetText() {
  editing.value = false;
  error.value = '';
  text.value = '';
}
function stopGesture() {
  const previous = gesture;
  gesture = null;
  preview.value = null;
  if (previous?.target.hasPointerCapture(previous.id)) {
    previous.target.releasePointerCapture(previous.id);
  }
}
function cancel() {
  stopGesture();
  if (composing) allowComposition = false;
  composing = false;
  resetText();
}
watch(
  () => [props.contextKey, props.disabled, props.modelValue, props.min, props.max, props.integer],
  cancel,
  {flush: 'sync'},
);
onBeforeUnmount(cancel);

function beginText() {
  if (props.disabled || editing.value) return;
  text.value = String(props.modelValue);
  editing.value = true;
  error.value = '';
  nextTick(() => {
    if (!editing.value || props.disabled) return;
    field.value?.focus({preventScroll: true});
    field.value?.select();
  });
}
function input(e) {
  if (props.disabled || gesture || (!allowComposition && (e.isComposing || e.inputType === 'insertCompositionText'))) return;
  text.value = e.target.value;
  editing.value = true;
  error.value = '';
}
function compositionStart() {
  composing = true;
  allowComposition = true;
}
function compositionEnd(e) {
  composing = false;
  if (allowComposition) input(e);
  else e.target.value = display.value;
}
function update(value) {
  if (!props.disabled && Number.isFinite(value) && value !== props.modelValue) emit('update:modelValue', value);
}
function commitText() {
  if (!editing.value || props.disabled || composing) return;
  const parsed = parseNumberText(text.value, options.value);
  if (!parsed.ok) {
    error.value = errors[parsed.reason] ?? errors.syntax;
    return;
  }
  resetText();
  update(parsed.value);
}
function blur() {
  if (gesture) stopGesture();
  commitText();
}
function pointerDown(e) {
  if (e.button !== 0 || e.isPrimary === false || props.disabled || editing.value || gesture) return;
  e.preventDefault();
  if (!Number.isFinite(props.modelValue)) return;
  const target = e.currentTarget;
  field.value?.focus({preventScroll: true});
  target.setPointerCapture(e.pointerId);
  const max = Number.isFinite(props.dragMax)
    ? Math.min(props.max, Math.max(props.modelValue, props.dragMax))
    : props.max;
  gesture = {target, id: e.pointerId, initialX: e.clientX, x: e.clientX, value: props.modelValue,
    bounds: {...options.value, max}, active: false};
  ignoreClick = false;
}
function advance(e) {
  const current = gesture;
  if (!current || current.id !== e.pointerId) return;
  if (!current.active && Math.abs(e.clientX - current.initialX) < 4) return;
  current.active = true;
  const units = dragPixelDelta(e.clientX - current.x, e.shiftKey ? fine.value : step.value);
  // Keep the intermediate fraction when integer output or precision drag would round it.
  current.value = dragNumber(current.value, units, {...current.bounds, integer: false});
  current.x = e.clientX;
  preview.value = dragNumber(current.value, 0, current.bounds);
}
function pointerUp(e) {
  if (gesture?.id !== e.pointerId) return;
  advance(e);
  const value = preview.value;
  ignoreClick = true;
  stopGesture();
  if (value == null) beginText();
  else update(value);
}
function pointerCanceled(e) {
  if (gesture?.id === e.pointerId) {
    ignoreClick = true;
    stopGesture();
  }
}
function click(e) {
  if (ignoreClick && e.detail !== 0) {
    ignoreClick = false;
    return;
  }
  if (e.detail === 0 && !gesture) beginText();
}
function keydown(e) {
  if (e.isComposing || composing || e.keyCode === 229) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    cancel();
  } else if (e.key === 'Enter' || (e.key === 'F2' && !editing.value)) {
    e.preventDefault();
    if (gesture) return;
    if (editing.value) commitText();
    else beginText();
  } else if (!editing.value && !gesture && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    const amount = props.integer ? Math.max(1, step.value) : e.shiftKey ? fine.value : step.value;
    update(dragNumber(props.modelValue, (e.key === 'ArrowUp' ? 1 : -1) * amount, options.value));
  }
}
</script>

<template>
  <div class="number-field" :class="{editing, dragging: preview !== null, disabled, invalid: !!error}">
    <div
      class="number-shell"
      @pointerdown.stop="pointerDown"
      @pointermove.stop="advance"
      @pointerup.stop="pointerUp"
      @pointercancel.stop="pointerCanceled"
      @lostpointercapture="pointerCanceled"
      @click.stop="click"
      @dblclick.stop
      @contextmenu.stop
    >
      <span class="number-label" aria-hidden="true">{{ label }}</span>
      <input
        ref="field"
        class="number-input"
        type="text"
        role="spinbutton"
        autocomplete="off"
        spellcheck="false"
        :inputmode="integer ? 'numeric' : 'decimal'"
        :disabled="disabled"
        :value="display"
        :aria-label="label"
        :aria-valuenow="accessibleValue"
        :aria-valuemin="Number.isFinite(min) ? min : undefined"
        :aria-valuemax="Number.isFinite(max) ? max : undefined"
        :aria-valuetext="suffix && accessibleValue !== undefined ? accessibleValue + suffix : undefined"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? errorId : undefined"
        @keydown.stop="keydown"
        @keyup.stop
        @compositionstart.stop="compositionStart"
        @compositionend.stop="compositionEnd"
        @input="input"
        @focus="!editing && $event.target.select()"
        @blur="blur"
      >
      <span v-if="suffix" class="number-suffix" aria-hidden="true">{{ suffix }}</span>
    </div>
    <small v-if="error" :id="errorId" class="number-error" role="alert">{{ error }}</small>
  </div>
</template>

<style scoped>
.number-field { min-width: 0; }
.number-shell {
  min-width: 0; min-height: 24px; display: flex; align-items: center;
  padding-inline: 6px; gap: 4px; border-radius: 3px; border: 1px solid var(--number-border,#4a4a4d);
  background: var(--number-background,#3a3a3d); color: var(--number-color,#eee); cursor: ew-resize; touch-action: none;
}
.number-label { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; pointer-events: none; }
.number-input {
  flex: 1 1 45%; min-width: 1.6ch; width: 0; border: 0; padding: 3px 0; outline: 0; background: transparent;
  color: inherit; text-align: right; cursor: ew-resize; touch-action: none; font: inherit; font-variant-numeric: tabular-nums;
}
.number-suffix { font-size: 11px; opacity: .72; pointer-events: none; }
.number-shell:focus-within, .dragging .number-shell { border-color: var(--number-accent,#78a9e8); }
.editing .number-shell { background: var(--number-edit,#222225); }
.editing .number-shell, .editing .number-input { cursor: text; }
.dragging .number-input { user-select: none; }
.invalid .number-shell { border-color: var(--number-invalid,#e39490); }
.number-error { display: block; margin-block-start: 2px; color: var(--number-invalid,#e39490); }
.disabled .number-shell { opacity: .48; }
.disabled .number-shell, .disabled .number-input { cursor: not-allowed; }
</style>

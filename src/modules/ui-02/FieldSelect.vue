<script setup>
import { computed, nextTick, ref } from 'vue'

const props = defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, required: true },
  label: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  placeholder: { type: String, default: '请选择' },
})
const emit = defineEmits(['update:modelValue'])
const control = ref(null)
const selectedIndex = computed(() => props.options.findIndex(option => option.value === props.modelValue))
const value = computed({
  get: () => selectedIndex.value === -1 ? null : props.modelValue,
  set: (next) => {
    if (
      !props.disabled && typeof next === 'string' && next !== props.modelValue
      && props.options.some(option => option.value === next && !option.disabled)
    ) {
      emit('update:modelValue', next)
    }
    // The browser changes its selection before emitting change. Reconcile
    // after the parent has had a chance to accept (or reject) the new value.
    nextTick(() => {
      const desired = Math.max(0, selectedIndex.value)
      if (control.value && control.value.selectedIndex !== desired) {
        control.value.selectedIndex = desired
      }
    })
  },
})
</script>

<template>
  <!-- Native popup handles Tab/Shift+Tab and dismisses on Escape. Already
       committed native changes (e.g. arrow keys with popup closed) remain. -->
  <select
    ref="control"
    v-model="value"
    class="field-select"
    :aria-label="label"
    :disabled="disabled"
    @keydown.stop
  >
    <option v-if="selectedIndex === -1" :value="null" disabled>{{ placeholder }}</option>
    <option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :disabled="option.disabled"
    >{{ option.label }}</option>
  </select>
</template>

<style scoped>
.field-select {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 26px;
  padding: 2px 5px;
  border: 1px solid #4b4b4b;
  border-radius: 3px;
  color: #dedede;
  background: #303030;
  color-scheme: dark;
  text-overflow: ellipsis;
  font: inherit;
}
.field-select:not(:disabled) { cursor: pointer; }
.field-select:not(:disabled):hover { border-color: #646464; }
.field-select:disabled { opacity: .5; }
.field-select:focus-visible {
  outline: 2px solid #86b7f1;
  outline-offset: -2px;
}
</style>

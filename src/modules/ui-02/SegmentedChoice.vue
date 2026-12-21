<script setup>
import { RadioGroupRoot, RadioGroupItem } from 'reka-ui'

const props = defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, required: true },
  label: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

function select(value) {
  if (props.disabled || typeof value !== 'string' || value === props.modelValue) return
  if (props.options.some(option => option.value === value && !option.disabled)) {
    emit('update:modelValue', value)
  }
}
</script>

<template>
  <!-- Keep viewport shortcuts out, but default Tab/Shift+Tab and Reka's
       capture/keyup bookkeeping must continue to work. -->
  <div class="segmented-choice" @keydown.stop>
    <RadioGroupRoot
      class="segmented-choice__items"
      :aria-label="label"
      :aria-disabled="disabled || undefined"
      :model-value="modelValue"
      :disabled="disabled"
      @update:model-value="select"
    >
      <RadioGroupItem
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
        :title="option.label"
        class="segmented-choice__item"
      >
        <span>{{ option.label }}</span>
      </RadioGroupItem>
    </RadioGroupRoot>
  </div>
</template>

<style scoped>
.segmented-choice { min-width: 0; }
.segmented-choice__items {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  min-width: 0;
  gap: 1px;
  padding: 1px;
  background: #1c1c1c;
  border-radius: 4px;
}
.segmented-choice__item {
  min-width: 0;
  min-height: 24px;
  border: 1px solid #4b4b4b;
  border-radius: 2px;
  background: #353535;
  color: #dedede;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  cursor: pointer;
}
.segmented-choice__item:first-child { border-radius: 3px 2px 2px 3px; }
.segmented-choice__item:last-child { border-radius: 2px 3px 3px 2px; }
.segmented-choice__item:only-child { border-radius: 3px; }
.segmented-choice__item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.segmented-choice__item:hover:not(:disabled) { background: #454545; }
.segmented-choice__item[data-state=checked] {
  border-color: #6484a9;
  color: #fff;
  background: #416c9f;
}
.segmented-choice__item[data-state=checked]:hover:not(:disabled) { background: #4b78ab; }
.segmented-choice__item:disabled { opacity: .5; cursor: default; }
.segmented-choice__item:focus-visible {
  outline: 2px solid #86b7f1;
  outline-offset: -2px;
}
</style>

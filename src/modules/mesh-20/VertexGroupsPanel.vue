<script setup>
import {computed, ref, useId, watch} from 'vue'
import NumberField from '../ui-02/NumberField.vue'
import {VERTEX_GROUP_MAX_COUNT, VERTEX_GROUP_MAX_IDS, VERTEX_GROUP_MAX_MEMBERSHIPS,
  selectedMemberships, vertexGroupActions, vertexGroupName} from './vertex-groups-ui.mjs'

const props = defineProps({
  info: {type: Object, default: null},
  objectName: {type: String, default: ''},
  revision: {type: Number, default: -1},
  disabled: Boolean,
  vertexEditing: Boolean,
  selectedIds: {type: Array, default: () => []},
  hiddenIds: {type: Array, default: () => []},
})
const emit = defineEmits(['write', 'select'])
const radioName = useId()
const nameErrorId = useId()
const activeName = ref(null)
const nameDraft = ref('')
const weight = ref(1)
const weightField = ref(null)
const groups = computed(() => props.info?.groups ?? [])
const group = computed(() => groups.value.find(item => item.name === activeName.value) ?? groups.value[0])
const block = computed(() => props.info?.block ?? null)
const available = computed(() => props.info != null && !props.disabled && block.value == null && !!props.objectName
  && Number.isInteger(props.revision) && props.revision >= 0)
const scope = computed(() => JSON.stringify([props.objectName, props.revision, group.value?.name]))
const hidden = computed(() => new Set(props.hiddenIds))
const members = computed(() => new Map(group.value?.members ?? []))
const membershipCount = computed(() => groups.value.reduce((total, item) => total + item.members.length, 0))
const name = computed(() => vertexGroupName(nameDraft.value, groups.value))
const nameError = computed(() => nameDraft.value !== '' ? name.value.error : null)
const groupLimit = computed(() => groups.value.length >= VERTEX_GROUP_MAX_COUNT)
const canCreate = computed(() => available.value && !groupLimit.value)
const actions = computed(() => vertexGroupActions({
  available: available.value, vertexEditing: props.vertexEditing, group: group.value, members: members.value,
  membershipCount: membershipCount.value,
  ids: props.selectedIds, hidden: hidden.value, weight: weight.value, draftValid: weightField.value?.draftValid !== false,
}))
const selected = computed(() => selectedMemberships(actions.value.selection, members.value))
const canEditWeight = computed(() => available.value && props.vertexEditing && !!group.value && !group.value.locked
  && actions.value.selection.length > 0 && actions.value.selection.length <= VERTEX_GROUP_MAX_IDS)

let pendingCreate = null
watch(() => [props.objectName, props.revision, groups.value], ([object, revision, current], [prevObject]) => {
  if (object !== prevObject) activeName.value = null
  if (!pendingCreate) return
  const pending = pendingCreate
  if (pending.object !== object) {
    pendingCreate = null
  } else if (pending.revision !== revision) {
    if (revision === pending.revision + 1 && current.some(item => item.name === pending.name)) {
      activeName.value = pending.name
    }
    pendingCreate = null
  }
})
watch(() => props.disabled, disabled => {
  if (!disabled && pendingCreate?.revision === props.revision) pendingCreate = null
})
watch(scope, () => {
  nameDraft.value = ''
  weight.value = 1
}, {flush: 'sync'})

// Capture the displayed context. Recheck it and all permissions when the input actually submits.
// A queued event from an old panel must never target the newly active object/group/revision.
const listeners = computed(() => {
  const displayed = scope.value
  const current = () => scope.value === displayed && available.value
  return {
    create: {submit: () => {
      if (!current() || !canCreate.value || name.value.error) return
      const normalized = name.value.name
      pendingCreate = {object: props.objectName, revision: props.revision, name: normalized}
      emit('write', {method: 'create', name: normalized})
    }},
    select: {click: () => {
      if (current() && actions.value.selectable) emit('select', group.value.name)
    }},
    assign: {click: () => {
      if (current() && actions.value.assign) emit('write', actions.value.assign)
    }},
    remove: {click: () => {
      if (current() && actions.value.remove) emit('write', actions.value.remove)
    }},
    weight: {'update:modelValue': value => {
      if (current() && canEditWeight.value && Number.isFinite(value) && value >= 0 && value <= 1) weight.value = value
    }},
  }
})
</script>

<template>
  <fieldset class="vertex-groups" aria-label="顶点组">
    <h4 title="Vertex Groups">顶点组</h4>
    <p v-if="!groups.length && !block" class="hint">当前没有顶点组。</p>
    <ul v-if="groups.length" class="vertex-groups-list" aria-label="顶点组列表">
      <li v-for="item in groups" :key="item.name">
        <label class="vertex-group-row" :class="{active: item.name === group?.name}" :title="item.name">
          <input type="radio" :name="radioName" :aria-label="item.name" :checked="item.name === group?.name"
            :value="item.name" @change="activeName = item.name">
          <span class="vertex-group-name">{{ item.name }}</span>
          <small class="vertex-group-count" :title="`${item.members.length} Members`">{{ item.members.length }} 点</small>
          <small v-if="item.locked" class="vertex-group-lock" title="Locked">锁定</small>
        </label>
      </li>
    </ul>
    <p v-if="block" class="hint" role="status">只读：{{ block }}</p>
    <template v-else>
      <form :key="scope" class="vertex-group-create" @submit.prevent.stop v-on="listeners.create">
        <input v-model="nameDraft" type="text" aria-label="顶点组名称" title="Vertex Group Name"
          placeholder="顶点组名称" autocomplete="off" spellcheck="false" :disabled="!canCreate"
          :aria-invalid="nameError ? 'true' : undefined" :aria-describedby="nameError ? nameErrorId : undefined"
          @keydown.stop @keyup.stop>
        <button type="submit" title="New Group: Create an empty vertex group" :disabled="!canCreate || !!name.error">新建组</button>
      </form>
      <p v-if="nameError" :id="nameErrorId" class="hint vertex-group-error" role="status">{{ nameError }}</p>
      <p v-if="groupLimit" class="hint">最多可新建 {{ VERTEX_GROUP_MAX_COUNT }} 个顶点组。</p>
      <template v-if="group">
        <button :key="'select:' + scope" type="button" class="vertex-group-select" title="Select：按组替换选区，只选可见成员，不写入存档；权重 0 仍是成员。"
          :disabled="!actions.selectable" v-on="listeners.select">选择组内可见顶点</button>
        <p v-if="vertexEditing" class="hint">按组替换选区，只选可见成员，不写入存档。</p>
        <p v-if="!vertexEditing" class="hint">在编辑模式切换至顶点选择后，可选择成员或修改权重。</p>
        <p v-else-if="group.locked" class="hint">该组已锁定。可以选中组内顶点，但不能修改成员或权重。</p>
        <p v-else-if="actions.selection.length > VERTEX_GROUP_MAX_IDS" class="hint">
          每次最多修改 {{ VERTEX_GROUP_MAX_IDS }} 个顶点。
        </p>
        <p v-else-if="actions.overMembershipLimit" class="hint">
          新增成员会超过 {{ VERTEX_GROUP_MAX_MEMBERSHIPS }} 条关联上限，仍可移除成员。
        </p>
        <p v-else-if="!actions.selection.length" class="hint">请先在视口选择要修改的可见顶点。</p>
        <div v-if="vertexEditing" :key="scope" class="vertex-group-edit">
          <p v-if="actions.selection.length" class="hint" title="Selected visible vertices and their stored membership">
            选中 {{ actions.selection.length }} 点 · 组内 {{ selected.inGroup }} 点
            <br v-if="selected.inGroup">
            <template v-if="selected.mixed">当前权重不一致</template>
            <template v-else-if="selected.display !== null">当前权重 {{ selected.display }}</template>
            <template v-if="selected.inGroup && selected.outside"> · 含未入组点</template>
          </p>
          <NumberField ref="weightField" :model-value="weight" label="目标权重" :min="0" :max="1" :step="0.1"
            :precision-step="0.01" :disabled="!canEditWeight" :context-key="scope" title="Target Weight: Set this weight with Assign"
            v-on="listeners.weight" />
          <div class="vertex-group-actions">
            <button type="button" title="Assign: Set the exact weight of the selected vertices"
              :disabled="!actions.assign" v-on="listeners.assign">分配权重</button>
            <button type="button" title="Remove: Remove selected vertices from the active group"
              :disabled="!actions.remove" v-on="listeners.remove">移除成员</button>
          </div>
          <p class="hint">权重 0 仍是组成员；要取消归属，请使用「移除成员」。</p>
        </div>
      </template>
    </template>
  </fieldset>
</template>

<style scoped>
.vertex-groups { min-width: 0; container-type: inline-size; container-name: vertexGroups; }
.vertex-groups-list { display: grid; gap: 2px; list-style: none; margin: 4px 0; padding: 0; max-height: 11rem; overflow: auto; }
.vertex-group-row { display: flex; gap: 4px; min-width: 0; align-items: center; border: 1px solid transparent; border-radius: 3px; padding: 3px; }
.vertex-group-row.active { background: #424852; }
.vertex-group-row:focus-within { border-color: var(--number-accent, #78a9e8); }
.vertex-group-row input { flex: 0 0 auto; margin: 0; }
.vertex-group-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: pre; }
.vertex-group-count, .vertex-group-lock { flex: 0 0 auto; white-space: nowrap; }
.vertex-group-count { opacity: .75; }
.vertex-group-lock, .vertex-group-error { color: #edb490; }
.vertex-group-create, .vertex-group-actions { display: flex; flex-wrap: wrap; gap: 4px; margin: 4px 0; }
.vertex-group-create input { flex: 1 1 4rem; min-width: 0; }
.vertex-group-create button, .vertex-group-actions button { flex: 1 0 auto; justify-content: center; }
.vertex-group-select { width: 100%; justify-content: center; margin: 4px 0; }
/* A narrow Properties dock must leave enough text area to verify a group
   name or the exact weight draft before submitting its existing action. */
@container vertexGroups (max-width: 160px) {
  .vertex-groups-list { grid-template-columns: minmax(0, 1fr); }
  .vertex-group-row { gap: 3px; padding-inline: 2px; }
  .vertex-group-create { display: grid; grid-template-columns: minmax(0, 1fr); }
  .vertex-group-create input { width: 100%; }
  .vertex-group-edit :deep(.number-shell) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    row-gap: 0;
    padding-block: 2px;
  }
  .vertex-group-edit :deep(.number-shell > .number-label) {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .vertex-group-edit :deep(.number-shell > .number-input) {
    width: 100%;
    min-width: 0;
  }
}
</style>

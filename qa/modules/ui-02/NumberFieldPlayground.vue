<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import NumberField from '../../../src/modules/ui-02/NumberField.vue';
import SegmentedChoice from '../../../src/modules/ui-02/SegmentedChoice.vue';
import FieldSelect from '../../../src/modules/ui-02/FieldSelect.vue';
import PreviewScene from '../ui-01/PreviewScene.vue';

const wide = ref(true);
const locked = ref(false);
const target = ref('立方体');
const sample = reactive({ X: 0, Y: 0, Z: 0, count: 1 });
const domain = ref('vertex');
const space = ref('world');
const records = ref([]);
const total = ref(0);
const shortcuts = ref(0);
const axes = ['X', 'Y', 'Z'];
const domains = [
  { value: 'vertex', label: '顶点' }, { value: 'edge', label: '边', disabled: true }, { value: 'face', label: '面' }
];
const spaces = [
  { value: 'world', label: '全局' }, { value: 'normal', label: '法线', disabled: true }, { value: 'local', label: '局部' }
];
const toggleTarget = () => { target.value = target.value === '立方体' ? '测试网格' : '立方体'; };
function note(label, value) {
  total.value += 1;
  records.value = [total.value + '. ' + label + ' → ' + value, ...records.value].slice(0, 5);
}
function updateAxis(axis, value) { sample[axis] = value; note('位置 ' + axis, value); }
function keyTest(event) {
  if (event.key === 'F3' || event.key.toLowerCase() === 'g' ||
      (event.ctrlKey && event.key.toLowerCase() === 'z')) {
    event.preventDefault();
    shortcuts.value++;
  }
}
onMounted(() => window.addEventListener('keydown', keyTest));
onUnmounted(() => window.removeEventListener('keydown', keyTest));
const width = computed(() => wide.value ? '280px' : '180px');
</script>

<template>
  <div class="app" :style="{ '--properties-width': width }">
    <header><strong>Blender Link</strong><span>建模</span><span class="chip">UI-02 · 独立样例</span></header>
    <main>
      <section class="scene" aria-label="样例视口" tabindex="0">
        <PreviewScene />
        <aside class="scene-label">用户透视<br>{{ target }}</aside>
        <div class="legend">可旋转参考视口 · 不连接 Blender</div>
      </section>
      <aside class="side">
        <h1>大纲</h1>
        <button class="object" type="button" @click="toggleTarget">{{ target }} <span>切换对象</span></button>
        <h1>属性</h1>
        <section class="panel">
          <h2>位置</h2>
          <NumberField v-for="axis in axes" :key="axis" :label="'位置 '+axis"
            :model-value="sample[axis]" :min="-10" :max="10" :step="0.1"
            :precision-step="0.01" :disabled="locked" :context-key="target+axis"
            @update:model-value="updateAxis(axis, $event)" />
          <h2>选择与坐标</h2>
          <SegmentedChoice v-model="domain" :options="domains" label="选择模式" :disabled="locked"
            @update:model-value="note('选择模式', $event)" />
          <FieldSelect v-model="space" :options="spaces" label="坐标系" :disabled="locked"
            @update:model-value="note('坐标系', $event)" />
          <NumberField v-model="sample.count" label="段数" :min="1" :max="8" :step="1" integer :disabled="locked"
            @update:model-value="note('段数', $event)" />
          <label class="check"><input type="checkbox" v-model="locked"> 锁定控件</label>
          <label class="check"><input type="checkbox" v-model="wide"> 宽属性栏</label>
          <p class="hint">拖动调整，Shift 精调；点击后键入。Esc 取消。</p>
        </section>
        <section class="events" aria-label="验收记录">
          <h2>验收记录</h2>
          <p aria-live="polite">本地提交 {{ total }} · 视口快捷键 {{ shortcuts }}</p>
          <ol><li v-for="line in records" :key="line">{{ line }}</li></ol>
        </section>
      </aside>
    </main>
    <footer>控件变更只进入本地记录 · 不修改 .blend</footer>
  </div>
</template>

<style scoped>
:global(html),:global(body),:global(#app){height:100%;margin:0}
:global(body){font:13px system-ui,sans-serif;color:#ddd;background:#282829;color-scheme:dark}
.app{height:100%;display:grid;grid-template-rows:30px minmax(0,1fr) 24px}
header,footer{display:flex;align-items:center;gap:1rem;background:#1d1e1f;padding:0 12px}
header strong{color:#f4a54e}header span{color:#ddd}.chip{margin-left:auto;color:#aaa}
main{display:grid;grid-template-columns:minmax(0,1fr) var(--properties-width);min-height:0}
.scene{position:relative;min-width:0}.scene:focus-visible{outline:2px solid #7daee4;outline-offset:-2px;z-index:1}
.scene-label,.legend{position:absolute;pointer-events:none;color:#e0e1e2}.scene-label{top:10px;left:14px}.legend{bottom:12px;left:14px}
.side{min-width:0;overflow:auto;border-left:1px solid #141414;background:#303133}
h1,h2,p{margin:0}h1{font-size:13px;font-weight:600;background:#232426;padding:7px 10px}
h2{font-size:12px;color:#bfc3c6;font-weight:600;margin:.25rem 0}
.object{display:flex;justify-content:space-between;width:calc(100% - 16px);margin:8px;border:0;border-radius:3px;background:#394e62;color:#e6edf4;text-align:left;padding:6px 8px}.object span{font-size:11px;color:#bfd2e4}
.panel,.events{display:grid;gap:6px;padding:8px 10px;min-width:0}
.events{border-top:1px solid #222;color:#bfc3c6}.events ol{margin:0;padding:0;list-style:none;font:11px ui-monospace,monospace}
.check{display:flex;align-items:center;gap:.35rem;color:#ccc}.hint,footer{color:#aaa;font-size:11px}
</style>

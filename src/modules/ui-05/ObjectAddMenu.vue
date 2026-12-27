<script setup>
import {computed, nextTick, onBeforeUnmount, ref, shallowRef, watch} from 'vue'
import Icon from '../../Icon.vue'
import {stepMenuSelection} from '../../menu-search.mjs'
import {MESH_PRIMITIVES, EDIT_MESH_PRIMITIVES, searchObjectAdd, searchEditMeshAdd, visibleViewport, fitPopup, fitMenuPair} from './add-menu.mjs'

const props = defineProps({enabled:{type:Boolean, default:true},referenceEnabled:{type:Boolean,default:false}})
const emit = defineEmits(['add','cancel'])
const width = 192
const meshPairWidth = width * 2 + 8
const categories = ['曲线','曲面','融球','文本','毛发曲线','点云','体积','蜡笔',
  '骨架','晶格','空物体','图像','灯光','光照探头','摄像机','扬声器','力场','集合实例']
const open = ref(false), stage = ref('root'), active = ref(1), rootActive = ref(1), query = ref('')
const shell = ref(null), main = ref(null), sub = ref(null), meshButton = ref(null), search = ref(null)
const bounds = shallowRef(null), mainPosition = shallowRef(null), subPosition = shallowRef(null)
const editOnly = ref(false)
const imageEntries=Object.freeze([{kind:'reference-image',label:'参考 · Reference'},{kind:'background-image',label:'背景 · Background'}])
const imageAvailable=computed(()=>!editOnly.value&&props.referenceEnabled)
const entries = computed(() => editOnly.value ? EDIT_MESH_PRIMITIVES : MESH_PRIMITIVES)
const results = computed(() => editOnly.value ? searchEditMeshAdd(query.value) : searchObjectAdd(query.value))
const narrow = computed(() => (bounds.value?.width ?? 0) < meshPairWidth)
let viewport = null, anchor = null, observer = null, generation = 0, intent = null

function pixelStyle(box) {
  return box ? {left:box.x+'px', top:box.y+'px', width:box.width+'px',
    maxHeight:box.maxHeight+'px'} : {visibility:'hidden'}
}
const backdropStyle = computed(() => bounds.value ? {
  left:bounds.value.left+'px', top:bounds.value.top+'px',
  width:bounds.value.width+'px', height:bounds.value.height+'px',
} : {})

function isOpen() { return open.value }
function close({restoreFocus = true, commit = false} = {}) {
  if (!open.value) return false
  const lastViewport = viewport, lastIntent = intent
  intent = null
  open.value = false
  ++generation
  viewport = null
  observer?.disconnect()
  observer = null
  window.removeEventListener('resize', reflow)
  window.removeEventListener('scroll', scroll, true)
  window.removeEventListener('blur', blurred)
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('focusin', outside, true)
  if (restoreFocus && lastViewport?.isConnected) lastViewport.focus({preventScroll:true})
  if (!commit) emit('cancel',lastIntent)
  return true
}
function outside(event) {
  if (open.value && shell.value && !shell.value.contains(event.target)) close({restoreFocus:false})
}
function blurred() { close({restoreFocus:false}) }
function scroll(event) {
  if (event.target === window || !shell.value?.contains(event.target)) void reflow()
}

function viewBounds(element) {
  return visibleViewport(element.getBoundingClientRect(), window.innerWidth, window.innerHeight)
}
async function reflow() {
  const ticket = generation
  if (!open.value || !viewport?.isConnected) {
    if (open.value) close({restoreFocus:false})
    return false
  }
  const rect = viewBounds(viewport)
  if (!rect) { close({restoreFocus:false}); return false }
  // Crossing the narrow threshold replaces the focused Mesh button's DOM node.
  const restoreMeshFocus = stage.value === 'mesh' &&
    narrow.value !== (rect.width < meshPairWidth) && shell.value?.contains(document.activeElement)
  bounds.value = rect
  await nextTick()
  if (!open.value || ticket !== generation || !main.value) return false

  const panel = {width:stage.value === 'search' ? 252 : width, height:main.value.offsetHeight}
  if (stage.value === 'mesh' && !narrow.value && sub.value && meshButton.value) {
    const submenu = {width, height:sub.value.offsetHeight}
    const pair = fitMenuPair(anchor, panel, submenu, rect)
    if (pair) {
      mainPosition.value = pair.main
      subPosition.value = fitPopup({
        x:pair.side === 'right' ? pair.main.x + panel.width : pair.main.x - submenu.width,
        y:pair.main.y + meshButton.value.offsetTop - main.value.scrollTop,
      }, submenu, rect)
      if (restoreMeshFocus) void focusRow({scrollIntoView:true, afterMeshReflow:true})
      return true
    }
  }
  mainPosition.value = fitPopup(anchor, panel, rect)
  subPosition.value = null
  if (restoreMeshFocus) void focusRow({scrollIntoView:true, afterMeshReflow:true})
  return true
}
function openAt({viewport: element, clientX, clientY, mode='object', request=null} = {}) {
  if (!props.enabled || open.value || !['object','edit'].includes(mode) || !element?.isConnected ||
      typeof element.getBoundingClientRect !== 'function' || typeof element.focus !== 'function') return false
  const rect = viewBounds(element)
  if (!rect) return false
  viewport = element
  anchor = {x:clientX, y:clientY}
  bounds.value = rect
  intent = request
  editOnly.value = mode==='edit'
  stage.value = editOnly.value ? 'edit' : 'root'
  rootActive.value = 1
  active.value = editOnly.value ? 0 : 1
  query.value = ''
  mainPosition.value = subPosition.value = null
  open.value = true
  ++generation
  window.addEventListener('resize', reflow)
  window.addEventListener('scroll', scroll, true)
  window.addEventListener('blur', blurred)
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside, true)
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(reflow)
    observer.observe(element)
  }
  void reflow().then(positioned => { if (positioned && ['root','edit'].includes(stage.value)) void focusRow() })
  return true
}

async function focusRow({scrollIntoView = false, afterMeshReflow = false} = {}) {
  const ticket = generation
  await nextTick()
  if (!open.value || ticket !== generation) return
  if (afterMeshReflow && (stage.value !== 'mesh' || document.activeElement !== document.body)) return
  if (stage.value === 'search') {
    search.value?.focus({preventScroll:true})
    if (scrollIntoView) main.value?.querySelector('[data-result-active]')?.scrollIntoView({block:'nearest'})
    return
  }
  const panel = stage.value === 'mesh' && !narrow.value ? sub.value : main.value
  const row = panel?.querySelector('[data-row-index="'+active.value+'"]')
  row?.focus({preventScroll:true})
  if (scrollIntoView) row?.scrollIntoView({block:'nearest'})
}
function enter(next, index, focus = true) {
  stage.value = next
  active.value = index
  if (next === 'root') rootActive.value = index
  void reflow().then(positioned => {
    if (positioned && stage.value === next && (focus || narrow.value)) void focusRow()
  })
}
function highlightSearch() {
  if (stage.value === 'mesh') enter('root', 0)
  else if (stage.value === 'root') rootActive.value = active.value = 0
}
function openImage(){
  if(!imageAvailable.value)return
  rootActive.value=2;enter('image',0)
}
function openMesh(focus = true) {
  if (stage.value !== 'mesh') {
    rootActive.value = 1
    enter('mesh', 0, focus)
  } else if (focus) void focusRow()
}
function openSearch(initial = '') {
  query.value = initial
  enter('search', results.value.length ? 0 : -1)
}
watch(query, () => {
  if (!open.value || stage.value !== 'search') return
  active.value = results.value.length ? 0 : -1
  void reflow()
}, {flush:'sync'})
watch(() => props.enabled, enabled => { if (!enabled) close() }, {flush:'sync'})

function add(kind) {
  if (!props.enabled || !open.value || !entries.value.some(row => row.kind === kind)&&!(imageAvailable.value&&imageEntries.some(row=>row.kind===kind))) return
  // Native button activation or a second event cannot dispatch the same menu twice.
  const captured = intent
  close({commit:true})
  emit('add', kind, captured)
}
function onKey(event) {
  event.stopPropagation()
  if (event.isComposing || event.keyCode === 229) return
  const key = event.key
  const prevent = () => event.preventDefault()
  if (key === 'Escape' || key === 'Tab') { prevent(); close(); return }
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (key === 'F3') { prevent(); if (!event.repeat) openSearch(); return }
  const mode = stage.value
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    prevent()
    const count = mode === 'root' ? (imageAvailable.value?3:2) : mode==='image'?imageEntries.length:['mesh','edit'].includes(mode) ? entries.value.length : results.value.length
    active.value = stepMenuSelection(active.value, count, key === 'ArrowDown' ? 1 : -1)
    if (mode === 'root') rootActive.value = active.value
    void focusRow({scrollIntoView:true})
    return
  }
  if (key === 'ArrowRight' && mode === 'root' && active.value === 1) { prevent(); openMesh(); return }
  if(key==='ArrowRight'&&mode==='root'&&active.value===2){prevent();openImage();return}
  if(key==='ArrowLeft'&&mode==='image'){prevent();enter('root',2);return}
  if (key === 'ArrowLeft' && mode === 'mesh') { prevent(); enter('root', 1); return }
  if (key === 'Enter' || (key === ' ' && mode !== 'search')) {
    prevent()
    if (event.repeat) return
    if (mode === 'root') active.value === 0 ? openSearch() : active.value===2?openImage():openMesh()
    else add((mode==='image'?imageEntries:mode === 'search' ? results.value : entries.value)[active.value]?.kind)
    return
  }
  if (mode !== 'search' && key?.length === 1 && !event.repeat) {
    prevent()
    openSearch(key)
  }
}
onBeforeUnmount(() => close({restoreFocus:false}))
defineExpose({openAt, close, isOpen})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" ref="shell" class="object-add-layer" data-ui05-popup @keydown.capture="onKey">
      <div class="add-backdrop" :style="backdropStyle" aria-hidden="true"
        @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
        @click.prevent.stop="close()" @auxclick.prevent.stop="close()" @contextmenu.prevent.stop="close()" />
      <div ref="main" class="add-popup" :style="pixelStyle(mainPosition)" @scroll.passive="stage==='mesh' && !narrow && reflow()">
        <template v-if="stage==='search'">
          <label class="search-bar">
            <Icon name="search" /><input ref="search" v-model="query"  :aria-label="editOnly?'搜索可添加网格':'搜索可添加物体'" placeholder="搜索添加项目..." />
          </label>
          <div role="menu" aria-label="搜索结果">
            <button v-for="(row,i) in results" :key="row.kind" role="menuitem" type="button" tabindex="-1"
              class="add-row" :class="{active:i===active}" :data-result-active="i===active ? '' : undefined"
              :data-kind="row.kind" @pointerenter="active=i" @click="add(row.kind)">
              <Icon :name="row.icon" /><span>{{row.label}}</span><small>网格</small>
            </button>
            <div v-if="!results.length" role="status" class="no-result">没有可添加的项目</div>
          </div>
        </template>
        <template v-else-if="stage==='image'">
          <button class="add-row" type="button" tabindex="-1" @click="enter('root',2)">‹ 返回添加</button>
          <div class="divider"/>
          <div role="menu" aria-label="图像">
            <button v-for="(row,i) in imageEntries" :key="row.kind" type="button" role="menuitem" tabindex="-1"
              class="add-row" :class="{active:i===active}" :data-row-index="i" :data-kind="row.kind"
              @pointerenter="active=i" @click="add(row.kind)">
              <Icon name="face"/><span>{{row.label}}</span>
            </button>
          </div>
        </template>
        <template v-else-if="stage==='edit'">
          <div class="menu-title">添加网格</div>
          <div role="menu" aria-label="添加网格">
            <button v-for="(row,i) in entries" :key="row.kind" type="button" role="menuitem" tabindex="-1"
              class="add-row" :class="{active:i===active}" :data-row-index="i" :data-kind="row.kind"
              @pointerenter="active=i" @click="add(row.kind)">
              <Icon :name="row.icon" /><span>{{row.label}}</span>
            </button>
          </div>
        </template>
        <template v-else-if="stage==='mesh' && narrow">
          <button class="add-row" type="button" tabindex="-1" @click="enter('root', 1)">‹ 返回添加</button>
          <div class="divider" />
          <div role="menu" aria-label="网格">
            <button v-for="(row,i) in MESH_PRIMITIVES" :key="row.kind" type="button" role="menuitem" tabindex="-1"
              class="add-row" :class="{active:i===active}" :data-row-index="i" :data-kind="row.kind"
              @pointerenter="active=i" @click="add(row.kind)">
              <Icon :name="row.icon" /><span>{{row.label}}</span>
            </button>
          </div>
        </template>
        <template v-else>
          <div class="menu-title">添加</div>
          <div role="menu" aria-label="添加物体">
            <button type="button" role="menuitem" tabindex="-1" data-row-index="0" class="add-row"
              :class="{active:rootActive===0}" @pointerenter="highlightSearch" @click="openSearch()">
              <Icon name="search" /><span>搜索...</span><kbd>F3</kbd>
            </button>
            <div class="divider" />
            <button ref="meshButton" type="button" role="menuitem" tabindex="-1" data-row-index="1" class="add-row"
              :class="{active:rootActive===1}" aria-haspopup="menu" :aria-expanded="stage==='mesh'"
              @pointerenter="!narrow && openMesh(false)" @click="openMesh()">
              <Icon name="logo" /><span>网格</span><small>▸</small>
            </button>
            <template v-for="label in categories" :key="label">
              <button v-if="label==='图像'&&imageAvailable" type="button" role="menuitem" tabindex="-1" data-row-index="2"
                class="add-row" :class="{active:rootActive===2}" aria-haspopup="menu" @pointerenter="rootActive=2" @click="openImage">
                <Icon name="face"/><span>图像</span><small>▸</small>
              </button>
              <button v-else type="button" role="menuitem" tabindex="-1" class="add-row unsupported" disabled title="此类别暂未接入">
                <Icon :name="label==='灯光'?'light':label==='摄像机'?'camera':'face'" /><span>{{label}}</span><small>▸</small>
              </button>
            </template>
          </div>
        </template>
      </div>
      <div v-if="stage==='mesh' && !narrow" ref="sub" class="add-popup add-submenu" :style="pixelStyle(subPosition)" role="menu" aria-label="网格">
        <button v-for="(row,i) in MESH_PRIMITIVES" :key="row.kind" type="button" role="menuitem" tabindex="-1"
          class="add-row" :class="{active:i===active}" :data-row-index="i" :data-kind="row.kind"
          @pointerenter="active=i" @click="add(row.kind)">
          <Icon :name="row.icon" /><span>{{row.label}}</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.object-add-layer{position:fixed;inset:0;z-index:30;pointer-events:none}
.add-backdrop{position:absolute;pointer-events:auto;touch-action:none}
.add-popup{position:absolute;box-sizing:border-box;padding:4px;overflow:auto;background:#2e2e2e;border:1px solid #535353;border-radius:5px;
  color:#ebebeb;box-shadow:0 6px 16px #0009;pointer-events:auto;font:12px/1.3 'Segoe UI','Microsoft YaHei','Noto Sans CJK SC',sans-serif;overscroll-behavior:contain}
.menu-title{padding:4px 7px;color:#bdbdbd}
.add-row{display:flex;align-items:center;justify-content:flex-start;gap:7px;box-sizing:border-box;width:100%;min-width:0;min-height:23px;
  padding:3px 6px;margin:0;border:0;border-radius:3px;background:transparent;box-shadow:none;color:inherit;text-align:left;font:inherit;cursor:pointer}
.add-row span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.add-row :is(kbd,small){margin-left:auto;color:#bdbdbd;white-space:nowrap;font:inherit}
.add-row.active,.add-row:hover,.add-row:focus-visible{background:#3e6392;color:#fff;outline:none}
.add-row.unsupported,.add-row.unsupported:hover{background:transparent;opacity:.48;cursor:default}
.add-row svg,.search-bar svg{flex:none}
.divider{height:1px;background:#4c4c4c;margin:3px 2px}
.search-bar{display:flex;align-items:center;gap:6px;padding:3px 5px;margin-bottom:4px;background:#1e1e1e;border:1px solid #5d789e;border-radius:3px}
.search-bar input{width:100%;min-width:0;border:0;padding:2px;background:transparent;color:inherit;font:inherit;outline:none}
.no-result{padding:7px;color:#bdbdbd}
</style>

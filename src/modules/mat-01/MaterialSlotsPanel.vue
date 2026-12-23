<script setup>
import {computed} from 'vue'
import MaterialSlotSelectionControls from '../mat-08/MaterialSlotSelectionControls.vue'
import {materialColorSample,materialLinkLabel,materialOriginLabel,readMaterialSlots} from './material-slots-ui.mjs'
import {captureMaterialSlotActivation} from '../mat-02/material-slot-activation.mjs'

const props=defineProps({
  info:{type:Object,default:null}, activation:{type:Object,default:null},
  pendingIndex:{type:Number,default:null},
  assignment:{type:Object,default:null}, assignPending:Boolean,
  selection:{type:Object,default:null}, selectionPending:{type:Object,default:null},
  createEnabled:Boolean, createReason:{type:String,default:null},
  attachEnabled:Boolean, attachReason:{type:String,default:null},
  removal:{type:Object,default:null},
  renameAvailability:{type:Object,default:null},
  colorEnabled:Boolean, colorReason:{type:String,default:null},
})
const emit=defineEmits(['rename-material','remove-slot','slot-selection','activate','assign','create','edit-color','attach'])
const showActions=computed(()=>props.activation!==null)
const canActivate=index=>props.pendingIndex===null&&props.activation?.scope&&
  index!==props.activation.scope.fromIndex&&typeof props.activation.scope.signatures?.[index]==="string"
function activate(index){
  if(!canActivate(index))return
  const intent=captureMaterialSlotActivation(props.activation.scope,index)
  if(intent)emit('activate',intent)
}
const table=computed(()=>readMaterialSlots(props.info))
const visible=computed(()=>table.value.slots.map(slot=>({...slot,color:materialColorSample(slot.material?.diffuseColor)})))
const active=computed(()=>table.value.activeIndex===null?null:visible.value[table.value.activeIndex])
const materialRenameAvailable=computed(()=>!!active.value?.material&&
  props.renameAvailability?.scope?.index===active.value.index&&
  props.renameAvailability.scope.fromName===active.value.material.name&&active.value.link==='DATA')
function requestMaterialRename(event){
  if(materialRenameAvailable.value)emit('rename-material',{scope:props.renameAvailability.scope,trigger:event.currentTarget})
}
const removable=computed(()=>!!active.value&&
  props.removal?.scope?.index===active.value.index&&
  props.removal.scope.link===active.value.link&&
  props.removal.scope.materialName===(active.value.material?.name??null)&&
  props.removal.scope.dataMaterialName===active.value.dataMaterialName)
function requestRemove(event){
  if(removable.value)emit('remove-slot',{scope:props.removal.scope,trigger:event.currentTarget})
}
const assignedFaceCount=computed(()=>props.assignment?.scope?.ids?.length??0)
const canAssign=computed(()=>!props.assignPending&&!!active.value&&
  props.assignment?.scope?.index===active.value.index&&
  props.assignment.scope.materialName===(active.value.material?.name??null)&&assignedFaceCount.value>0)
function assign(){
  if(canAssign.value)emit('assign',props.assignment.scope)
}
</script>

<template>
  <section class="material-slots" aria-label="原生材质槽" data-ui-region="properties">
    <h3>材质 <span>{{canAssign||assignPending?"可分配":activation?.scope?"活动槽可切换":createEnabled?"可新建":colorEnabled?"可改颜色":attachEnabled?"可追加":"只读"}}</span></h3>
    <p v-if="table.block" class="hint" role="status">{{table.block}}</p>
    <template v-else>
      <h4>材质槽（{{visible.length}}）</h4>
      <div class="material-create-entry" :title="createReason??'新建纯色材质并追加一个 DATA 槽'">
        <button type="button" class="wide" :disabled="!createEnabled" @click="createEnabled&&emit('create')">＋ 新建纯色材质…</button>
        <p v-if="!createEnabled&&createReason" class="hint">{{createReason}}</p>
        <button type="button" class="wide" :disabled="!attachEnabled"
          :title="attachReason??'查找并追加已有本地材质'" @click="attachEnabled&&emit('attach')">追加已有材质…</button>
        <p v-if="!attachEnabled&&attachReason&&attachReason!==createReason" class="hint">{{attachReason}}</p>
      </div>
      <p v-if="pendingIndex!==null" class="hint" role="status">正在设置活动材质槽 #{{pendingIndex}}…</p>
      <p v-else-if="visible.length&&activation?.reason" class="hint">{{activation.reason}}</p>
      <p v-if="!visible.length" class="hint">当前网格没有材质槽。</p>
      <ol v-else class="material-list" aria-label="材质槽，按 Blender 原生索引顺序"
        :tabindex="visible.length>5?0:undefined" @keydown.stop>
        <li v-for="slot in visible" :key="slot.index" :data-material-slot-index="slot.index"
          :class="{'is-active':slot.index===table.activeIndex}"
          :aria-current="slot.index===table.activeIndex?'true':undefined">
          <component :is="showActions?'button':'div'" class="slot-row"
            v-bind="showActions?{type:'button'}:{}"
            :aria-disabled="showActions&&!canActivate(slot.index)?'true':undefined"
            :tabindex="showActions&&!canActivate(slot.index)?-1:undefined"
            :aria-label="canActivate(slot.index)?'设置活动材质槽 #'+slot.index+'：'+(slot.material?.name??'空槽'):undefined"
            @click="activate(slot.index)">
          <span class="slot-index" title="Blender 原生槽位索引（从 0 开始）">#{{slot.index}}</span>
          <code v-if="slot.material" class="slot-name" :title="slot.material.name"><bdi>{{slot.material.name}}</bdi></code>
          <span v-else class="slot-name slot-empty">空槽</span>
          <span v-if="slot.color" class="slot-chip" :style="{'--slot-color':slot.color.css}"
            role="img" :title="'视口显示颜色 · RGBA '+slot.color.raw"
            :aria-label="'槽位 '+slot.index+' 视口显示颜色 · RGBA '+slot.color.raw"/>
          <small class="slot-role">
            {{materialLinkLabel(slot.link)}} <strong v-if="slot.index===table.activeIndex">· 活动</strong>
            <span v-if="slot.link==='OBJECT'&&slot.dataMaterialName" class="row-data-name">网格数据：<code><bdi>{{slot.dataMaterialName}}</bdi></code></span>
          </small>
          </component>
        </li>
      </ol>
      <div v-if="removal" class="material-remove-entry">
        <button type="button" class="wide" :disabled="!removable"
          :title="removal.reason??'只移除未使用的活动材质槽，不删除项目材质'"
          @click="requestRemove">− 移除活动槽…</button>
        <p v-if="!removable&&removal.reason" class="hint">{{removal.reason}}</p>
      </div>
      <template v-if="active">
        <h4>原生活动槽 #{{active.index}}</h4>
        <dl class="material-details">
          <dt>当前材质</dt><dd><code v-if="active.material"><bdi>{{active.material.name}}</bdi></code><span v-else>空槽</span></dd>
          <dt>链接到</dt><dd>{{materialLinkLabel(active.link)}}</dd>
          <template v-if="active.link==='OBJECT'">
            <dt>网格数据材质</dt>
            <dd><code v-if="active.dataMaterialName"><bdi>{{active.dataMaterialName}}</bdi></code><span v-else>无</span></dd>
          </template>
          <template v-if="active.material">
            <dt>来源</dt><dd>{{materialOriginLabel(active.material.origin)}}</dd>
            <dt>使用节点</dt><dd>{{active.material.useNodes?'是':'否'}}</dd>
          </template>
        </dl>
        <p v-if="active.link==='OBJECT'" class="hint">当前槽使用对象自己的材质设置，不从网格数据回退。</p>
        <div v-if="renameAvailability" class="material-rename-entry">
          <button type="button" class="wide" :disabled="!materialRenameAvailable"
            :title="renameAvailability.reason??'重命名当前工程中的活动本地材质'"
            @click="requestMaterialRename">重命名材质…</button>
          <p v-if="!materialRenameAvailable&&renameAvailability.reason" class="hint">{{renameAvailability.reason}}</p>
        </div>
        <div v-if="assignment" class="material-assign">
          <button type="button" class="wide" :disabled="!canAssign" @click="assign">分配给所选面</button>
          <p v-if="assignPending" class="hint" role="status">正在分配面材质…</p>
          <p v-else-if="canAssign" class="hint">将给 {{assignedFaceCount}} 个所选面分配原生活动{{active.material?'槽':'空槽'}} #{{active.index}}。<span v-if="!active.material">该槽没有材质，不会新建材质。</span></p>
          <p v-else-if="assignment.reason" class="hint">{{assignment.reason}}</p>
          <p v-if="canAssign&&assignment.scope.edgeCheckDeferred" class="hint">Blender 会检查所选面关联的隐藏边；发现隐藏边时整次不写入。</p>
          <p v-if="visible.length>1&&activation?.scope?.geometryMode==='edit'" class="hint">点击另一槽可切换分配目标，不会改变当前选面。</p>
          <p v-else-if="visible.length>1" class="hint">当前不能在编辑模式切槽；也可在物体模式切换活动槽后再选面。</p>
        </div>
        <MaterialSlotSelectionControls v-if="selection" :availability="selection" :active-index="active.index"
          :pending="selectionPending" @pick="emit('slot-selection',$event)"/>
        <details v-if="active.material" class="material-viewport">
          <summary>视口显示颜色</summary>
          <template v-if="active.color">
            <div class="slot-chip viewport-chip" aria-hidden="true" :style="{'--slot-color':active.color.css}"/>
            <p><code>diffuse_color</code> · RGBA <code>{{active.color.raw}}</code></p>
          </template>
          <p v-else class="hint">此材质的原生颜色无法读取。</p>
          <p class="hint">色块仅示意视口显示颜色，不是着色器、贴图或材质渲染预览。</p>
          <button type="button" class="wide" :disabled="!colorEnabled"
            :title="colorReason??'修改此纯色材质的视口显示色和 Principled 基础色'"
            @click="colorEnabled&&emit('edit-color')">修改纯色…</button>
          <p v-if="!colorEnabled&&colorReason" class="hint">{{colorReason}}</p>
        </details>
      </template>
      <p v-else-if="visible.length" class="hint">当前没有可读取的原生活动槽。</p>
    </template>
  </section>
</template>

<style scoped>
.material-slots { min-width:0; overflow-wrap:anywhere; }
.material-list { list-style:none; max-height:12em; overflow:auto; margin:0; padding:0; border:1px solid #4b4b4b; background:#292a2c; }
.material-list:focus-visible,.material-viewport summary:focus-visible { outline:2px solid #87aaf0; outline-offset:1px; }
.material-list li { min-width:0; border-left:2px solid transparent; }
.slot-row { display:grid; width:100%; box-sizing:border-box; grid-template-columns:auto minmax(0,1fr) auto; align-items:start; gap:2px 5px; padding:4px 3px; min-width:0; border:0; border-radius:0; background:none; color:inherit; text-align:left; }
button.slot-row[aria-disabled=true] { cursor:default; }
button.slot-row:not([aria-disabled=true]) { cursor:pointer; }
button.slot-row:not([aria-disabled=true]):hover { background:#393e4b; }
button.slot-row:focus-visible { outline:2px solid #87aaf0; outline-offset:-2px; }
.material-list li:nth-child(even) { background:#303236; }
.material-list li.is-active { border-left-color:#ffa05c; background:#494b55; }
.slot-index,.slot-empty { color:#bfc3cc; }
.slot-name { min-width:0; }
.slot-name,.material-details code { white-space:break-spaces; overflow-wrap:anywhere; }
.slot-role { grid-column:2/-1; color:#d0d3db; font-size:10px; }
.slot-role strong { color:#ffbb8c; }
.row-data-name { display:block; overflow-wrap:anywhere; }
.row-data-name code { white-space:break-spaces; }
.slot-chip { position:relative; display:block; width:13px; height:13px; border:1px solid #747781; box-sizing:border-box;
  background:repeating-conic-gradient(#41444b 0% 25%,#737780 0% 50%) 0 0 / 8px 8px; }
.slot-chip::after { content:''; position:absolute; inset:0; background:var(--slot-color); }
.material-details { display:grid; grid-template-columns:minmax(0, 3fr) minmax(0, 4fr); gap:4px 6px; margin:0 0 6px; }
.material-details dd { min-width:0; margin:0; }
.material-details dt { color:#bdc1c9; }
.material-assign { border-top:1px solid #4b4b4b; margin:5px 0; padding-top:2px; }
.material-viewport { border:1px solid #4b4b4b; padding:5px; }
.material-viewport summary { cursor:pointer; }
.material-viewport p { margin:5px 0 0; }
.viewport-chip { width:100%; height:14px; margin-top:6px; }
</style>

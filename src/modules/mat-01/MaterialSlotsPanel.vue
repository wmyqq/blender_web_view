<script setup>
import {computed} from 'vue'
import MaterialSlotSelectionControls from '../mat-08/MaterialSlotSelectionControls.vue'
import {materialColorSample,materialLinkLabel,materialOriginLabel,readMaterialSlots} from './material-slots-ui.mjs'
import {captureMaterialSlotActivation} from '../mat-02/material-slot-activation.mjs'
import {captureMaterialMove,materialMoveDirectionBlock} from '../mat-14/material-slot-move.mjs'
import {captureMaterialLinkMode,materialLinkModeControlBlock} from '../mat-15/material-slot-link-mode.mjs'
import {captureMaterialEmptyAdd,materialEmptyAddControlBlock} from '../mat-16/material-slot-empty-add.mjs'

const props=defineProps({
  info:{type:Object,default:null}, activation:{type:Object,default:null},
  pendingIndex:{type:Number,default:null},
  assignment:{type:Object,default:null}, assignPending:Boolean,
  selection:{type:Object,default:null}, selectionPending:{type:Object,default:null},
  createEnabled:Boolean, createReason:{type:String,default:null},
  attachEnabled:Boolean, attachReason:{type:String,default:null},
  bindAvailability:{type:Object,default:null}, bindPending:Boolean,
  createBindAvailability:{type:Object,default:null}, createBindPending:Boolean,
  removal:{type:Object,default:null},
  moveControls:{type:Object,default:null}, movePending:{type:Object,default:null},
  linkModeControls:{type:Object,default:null}, linkModePending:Boolean,
  emptyAddControls:{type:Object,default:null}, emptyAddPending:Boolean,
  renameAvailability:{type:Object,default:null},
  colorEnabled:Boolean, colorReason:{type:String,default:null},
})
const emit=defineEmits(['rename-material','remove-slot','slot-selection','activate','assign','create','edit-color','attach','move-slot','change-link-mode','add-empty-slot','bind-existing','create-bind'])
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
const trueEmptyData=computed(()=>active.value?.link==="DATA"&&active.value.material===null&&active.value.dataMaterialName===null)
const bindable=computed(()=>trueEmptyData.value&&!props.bindPending&&props.bindAvailability?.scope?.index===active.value.index)
function requestBindExisting(event){
  if(bindable.value)emit('bind-existing',{scope:props.bindAvailability.scope,trigger:event.currentTarget})
}
const createBindable=computed(()=>trueEmptyData.value&&!props.createBindPending&&props.createBindAvailability?.scope?.index===active.value.index)
function requestCreateBind(event){
  if(createBindable.value)emit('create-bind',{scope:props.createBindAvailability.scope,trigger:event.currentTarget})
}
const assignedFaceCount=computed(()=>props.assignment?.scope?.ids?.length??0)
const canAssign=computed(()=>!props.assignPending&&!!active.value&&
  props.assignment?.scope?.index===active.value.index&&
  props.assignment.scope.materialName===(active.value.material?.name??null)&&assignedFaceCount.value>0)
function assign(){
  if(canAssign.value)emit('assign',props.assignment.scope)
}

const moveDirs=Object.freeze([
  {value:'UP',label:'上移活动材质槽',glyph:'▲'},
  {value:'DOWN',label:'下移活动材质槽',glyph:'▼'},
])
const showMoves=computed(()=>props.moveControls!==null&&visible.value.length>1)
const moveImplication='重排槽顺序和相应的面索引；原有面的材质绑定不变。'
const moveBlocks=computed(()=>Object.fromEntries(moveDirs.map(d=>[d.value,
  materialMoveDirectionBlock(props.moveControls,table.value,d.value,props.movePending)])))
function requestMove(direction){
  const intent=captureMaterialMove(props.moveControls,table.value,direction,props.movePending)
  if(intent)emit('move-slot',intent)
}

const linkModeBlock=computed(()=>materialLinkModeControlBlock(props.linkModeControls,table.value,props.linkModePending))
function requestLinkMode(event){
  const trigger=event.currentTarget
  const requested=trigger?.value
  if(!trigger||!active.value)return
  // Native <select> changes on interaction. Restore the archived readback
  // immediately, even on blocked transitions or if no confirmation opens.
  trigger.value=active.value.link
  const intent=captureMaterialLinkMode(props.linkModeControls,table.value,requested,props.linkModePending)
  if(intent)emit('change-link-mode',{intent,trigger})
}

const emptyAddBlock=computed(()=>materialEmptyAddControlBlock(props.emptyAddControls,table.value,props.emptyAddPending))
const emptyAddDescription='在末尾添加原生空槽，不创建材质，不改变原有面的材质绑定。链接方式以 Blender 回读为准。'
function requestEmptyAdd(){
  const captured=captureMaterialEmptyAdd(props.emptyAddControls,table.value,props.emptyAddPending)
  if(captured)emit('add-empty-slot',captured)
}

const blockerGroups=computed(()=>{
  if(props.pendingIndex!==null)return []
  const groups=new Map()
  const add=(name,reason,blocked)=>{
    if(!blocked||typeof reason!=='string'||!reason)return
    if(!groups.has(reason))groups.set(reason,[])
    groups.get(reason).push(name)
  }
  if(props.emptyAddControls&&!props.emptyAddPending)
    add('添加空材质槽',props.emptyAddControls.reason,!props.emptyAddControls.scope)
  add('新建纯色材质',props.createReason,!props.createEnabled)
  add('追加已有材质',props.attachReason,!props.attachEnabled)
  add('移除活动槽',props.removal?.reason,!removable.value)
  if(showMoves.value&&!props.movePending&&props.moveControls?.reason){
    add('上移活动槽',props.moveControls.reason,!props.moveControls.scope)
    add('下移活动槽',props.moveControls.reason,!props.moveControls.scope)
  }
  if(trueEmptyData.value&&props.bindAvailability&&!props.bindPending)add('绑定已有材质',props.bindAvailability.reason,!bindable.value)
  if(trueEmptyData.value&&props.createBindAvailability&&!props.createBindPending)add('新建纯色并填入此槽',props.createBindAvailability.reason,!createBindable.value)
  if(active.value?.material)add('重命名材质',props.renameAvailability?.reason,!materialRenameAvailable.value)
  return [...groups].map(([reason,actions])=>({reason,actions}))
})
</script>

<template>
  <section class="material-slots" aria-label="原生材质槽" data-ui-region="properties">
    <h3>材质 <span>{{canAssign||assignPending?"可分配":activation?.scope?"活动槽可切换":createEnabled?"可新建":colorEnabled?"可改颜色":attachEnabled?"可追加":(bindable||createBindable)?"可绑定":"只读"}}</span></h3>
    <p v-if="table.block" class="hint" role="status">{{table.block}}</p>
    <template v-else>
      <h4 class="material-list-title">材质槽 <small>（{{visible.length}}）</small></h4>
      <div class="material-slot-listbox" :data-rows="visible.length>1?5:3">
        <div class="material-slot-actions" role="group" aria-label="材质槽操作">
          <button v-if="emptyAddControls" type="button" class="material-empty-add-button" aria-label="添加空材质槽"
            :aria-disabled="emptyAddBlock!==null?'true':undefined"
            :aria-description="emptyAddBlock??emptyAddDescription"
            :title="emptyAddBlock??'添加空材质槽 · '+emptyAddDescription"
            @click="requestEmptyAdd">
            <span aria-hidden="true" class="material-rail-glyph">＋</span>
          </button>
          <button v-if="removal" type="button" :disabled="!removable"
            aria-label="移除活动槽…" aria-haspopup="dialog" :title="removal.reason??'只移除未使用的活动材质槽，不删除项目材质'"
            @click="requestRemove">
            <span aria-hidden="true" class="material-rail-glyph">−</span>
            <span class="material-sr">− 移除活动槽…</span>
          </button>
          <template v-if="showMoves">
            <span class="material-slot-rail-separator" aria-hidden="true"/>
            <button v-for="direction in moveDirs" :key="direction.value" type="button" class="material-slot-move"
              :aria-label="direction.label" :aria-disabled="moveBlocks[direction.value]!==null?'true':undefined"
              :aria-description="moveBlocks[direction.value]??moveImplication"
              :title="direction.label+' · '+(moveBlocks[direction.value]??moveImplication)"
              @click="requestMove(direction.value)">
              <span aria-hidden="true">{{direction.glyph}}</span>
            </button>
          </template>
        </div>
        <p v-if="!visible.length" class="material-list material-empty">当前网格没有材质槽。</p>
        <ol v-else class="material-list" aria-label="材质槽，按 Blender 原生索引顺序"
          :tabindex="visible.length>(visible.length>1?5:3)?0:undefined" @keydown.stop>
          <li v-for="slot in visible" :key="slot.index" :data-material-slot-index="slot.index"
            :class="{'is-active':slot.index===table.activeIndex}"
            :aria-current="slot.index===table.activeIndex?'true':undefined">
            <component :is="showActions?'button':'div'" class="slot-row"
              v-bind="showActions?{type:'button'}:{}"
              :aria-disabled="showActions&&!canActivate(slot.index)?'true':undefined"
              :tabindex="showActions&&!canActivate(slot.index)?-1:undefined"
              :aria-label="canActivate(slot.index)?'设置活动材质槽 #'+slot.index+'：'+(slot.material?.name??'空槽'):undefined"
              @click="activate(slot.index)">
              <span v-if="slot.color" class="slot-chip" :style="{'--slot-color':slot.color.css}"
                role="img" :title="'视口显示颜色 · RGBA '+slot.color.raw"
                :aria-label="'槽位 '+slot.index+' 视口显示颜色 · RGBA '+slot.color.raw"/>
              <span v-else class="slot-chip slot-chip-missing" aria-hidden="true"/>
              <code v-if="slot.material" class="slot-name" :title="slot.material.name"><bdi>{{slot.material.name}}</bdi></code>
              <span v-else class="slot-name slot-empty">空槽</span>
              <span class="slot-index" aria-hidden="true" title="Blender 原生槽位索引（从 0 开始）">#{{slot.index}}</span>
              <span class="material-sr">槽位 #{{slot.index}} · {{materialLinkLabel(slot.link)}}
                <template v-if="slot.index===table.activeIndex"> · 活动</template>
                <template v-if="slot.link==='OBJECT'&&slot.dataMaterialName"> · 网格数据：<bdi>{{slot.dataMaterialName}}</bdi></template>
              </span>
            </component>
          </li>
        </ol>
      </div>
      <p v-if="createBindPending" class="hint material-feedback" role="status">正在新建材质并填入此槽，等待 Blender 读回…</p>
      <p v-else-if="bindPending" class="hint material-feedback" role="status">正在绑定已有材质，等待 Blender 读回…</p>
      <p v-else-if="emptyAddPending" class="hint material-feedback" role="status">正在添加空材质槽，等待 Blender 读回…</p>
      <p v-else-if="linkModePending" class="hint material-feedback" role="status">正在更改活动材质槽链接，等待 Blender 读回…</p>
      <p v-else-if="movePending" class="hint material-feedback" role="status">正在{{movePending.direction==='UP'?'上移':'下移'}}材质槽 #{{movePending.index}}，等待 Blender 读回…</p>
      <p v-else-if="pendingIndex!==null" class="hint material-feedback" role="status">正在设置活动材质槽 #{{pendingIndex}}…</p>
      <p v-else-if="visible.length&&activation?.reason" class="hint material-feedback">{{activation.reason}}</p>

      <div v-if="active&&(assignment||selection)" class="material-edit-tools" role="group" aria-label="活动槽的面编辑操作">
        <div class="material-edit-actionbar">
          <button v-if="assignment" type="button" class="material-assign-button" :disabled="!canAssign"
            aria-label="分配给所选面" :title="assignment.reason??'分配给所选面'" @click="assign">分配</button>
          <MaterialSlotSelectionControls v-if="selection" :availability="selection" :active-index="active.index"
            class="material-edit-slot-selection" :pending="selectionPending" @pick="emit('slot-selection',$event)"/>
        </div>
        <template v-if="assignment">
          <p v-if="assignPending" class="hint material-feedback" role="status">正在分配面材质…</p>
          <p v-else-if="canAssign" class="hint material-feedback">将给 {{assignedFaceCount}} 个所选面分配原生活动{{active.material?'槽':'空槽'}} #{{active.index}}。<span v-if="!active.material">该槽没有材质，不会新建材质。</span></p>
          <p v-else-if="assignment.reason" class="hint material-feedback">{{assignment.reason}}</p>
          <p v-if="canAssign&&assignment.scope.edgeCheckDeferred" class="hint material-feedback">Blender 会检查所选面关联的隐藏边；发现隐藏边时整次不写入。</p>
          <p v-if="visible.length>1&&activation?.scope?.geometryMode==='edit'" class="hint material-feedback">点击另一槽可切换分配目标，不会改变当前选面。</p>
          <p v-else-if="visible.length>1" class="hint material-feedback">当前不能在编辑模式切槽；也可在物体模式切换活动槽后再选面。</p>
        </template>
      </div>
      <div class="material-id-section" role="group" aria-label="活动材质数据块">
        <div v-if="active" class="material-idbar">
          <div class="material-id-name">
            <small>活动槽 #{{active.index}}</small>
            <code v-if="active.material" :title="active.material.name"><bdi>{{active.material.name}}</bdi></code>
            <span v-else>空槽</span>
          </div>
          <select v-if="linkModeControls" class="material-link material-link-select" aria-label="活动材质槽链接方式"
            :value="active.link" :disabled="linkModeBlock!==null" :aria-description="linkModeBlock??'选择链接方式后需确认才写入。'"
            :title="linkModeBlock??'链接方式：当前 '+materialLinkLabel(active.link)+'；选择后需确认。'"
            @change="requestLinkMode">
            <option value="DATA">DATA 网格</option>
            <option value="OBJECT">OBJECT 对象</option>
          </select>
          <span v-else class="material-link" :title="materialLinkLabel(active.link)+' · 只读'">
            {{active.link}}<span class="material-sr"> · {{materialLinkLabel(active.link)}} · 只读</span>
          </span>
          <button v-if="renameAvailability&&active.material" type="button" :disabled="!materialRenameAvailable"
            class="material-rename-button" aria-label="重命名材质…" aria-haspopup="dialog"
            :title="renameAvailability.reason??'重命名当前工程中的活动本地材质'"
            @click="requestMaterialRename"><span aria-hidden="true">✎</span></button>
        </div>
        <p v-else-if="visible.length" class="hint material-feedback">当前没有可读取的原生活动槽。</p>
        <p v-if="active&&linkModeControls&&linkModeBlock&&!linkModePending" class="hint material-feedback material-link-reason">
          链接方式：{{linkModeBlock}}
        </p>
        <button v-if="bindAvailability&&trueEmptyData" type="button" class="material-attach-button material-bind-button"
          aria-label="绑定已有材质到活动空槽…" aria-haspopup="dialog" :disabled="!bindable"
          :title="bindAvailability.reason??'只填入活动空 DATA 槽，不追加、替换或改原面索引'"
          @click="requestBindExisting">绑定已有材质到活动空槽…</button>
        <button v-if="createBindAvailability&&trueEmptyData" type="button" class="material-attach-button material-create-bind-button"
          aria-label="新建纯色材质并填入活动空槽…" aria-haspopup="dialog" :disabled="!createBindable"
          :title="createBindAvailability.reason??'创建纯色材质填入此空 DATA 槽，不追加槽，也不改变面索引'"
          @click="requestCreateBind">新建纯色并填入此槽…</button>
        <button type="button" class="material-attach-button material-create-append" :disabled="!createEnabled" aria-haspopup="dialog"
          aria-label="新建纯色材质并追加 DATA 槽…"
          :title="createReason??'创建一个纯色材质并追加新的 DATA 槽，不会给当前槽（包括空槽）绑定或替换材质'"
          @click="createEnabled&&emit('create')">新建纯色材质并追加 DATA 槽…</button>
        <button type="button" class="material-attach-button" :disabled="!attachEnabled"
          aria-label="追加已有材质…" aria-haspopup="dialog" :title="attachReason??'打开已有本地材质目录，追加到新槽，不替换当前槽'"
          @click="attachEnabled&&emit('attach')"><span aria-hidden="true">⌄</span>追加已有材质…</button>
      </div>

      <template v-if="active">
        <details v-if="active.link==='OBJECT'||active.material" class="material-disclosure material-datablock-details">
          <summary>材质数据</summary>
          <dl class="material-details">
            <template v-if="active.link==='OBJECT'">
              <dt>网格数据材质</dt>
              <dd><code v-if="active.dataMaterialName"><bdi>{{active.dataMaterialName}}</bdi></code><span v-else>无</span></dd>
            </template>
            <template v-if="active.material">
              <dt>来源</dt><dd>{{materialOriginLabel(active.material.origin)}}</dd>
              <dt>使用节点</dt><dd>{{active.material.useNodes?'是':'否'}}</dd>
            </template>
          </dl>
          <p v-if="active.link==='OBJECT'" class="hint material-feedback">这里仅显示对象槽自身的材质，不把网格数据当作该槽材质；实心视口按自己的显示规则取色。</p>
        </details>
        <details v-if="active.material" class="material-disclosure material-viewport">
          <summary>视口显示颜色</summary>
          <div v-if="active.color" class="slot-chip viewport-chip" aria-hidden="true" :style="{'--slot-color':active.color.css}"/>
          <p v-else class="hint material-feedback">此材质的原生颜色无法读取。</p>
          <button type="button" class="wide material-viewport-color-action" :disabled="!colorEnabled"
            :title="colorReason??'修改此纯色材质的视口显示色和 Principled 基础色'"
            @click="colorEnabled&&emit('edit-color')">修改纯色…</button>
          <p v-if="!colorEnabled&&colorReason" class="hint material-feedback">{{colorReason}}</p>
          <details v-if="active.color" class="material-color-native-values">
            <summary title="读取未舍入的 Blender diffuse_color 通道">原始线性 RGBA</summary>
            <dl class="material-color-channels" aria-label="原生 diffuse_color">
              <template v-for="(channel,index) in ['R','G','B','A']" :key="channel">
                <dt>{{channel}}</dt>
                <dd><code :title="String(active.material.diffuseColor[index])">{{active.material.diffuseColor[index]}}</code></dd>
              </template>
            </dl>
          </details>
          <p class="hint material-feedback">色块仅示意视口显示颜色，不是着色器、贴图或材质渲染预览。</p>
        </details>
      </template>
      <details v-if="blockerGroups.length" class="material-disclosure material-operation-blockers">
        <summary>不可用操作（{{blockerGroups.reduce((n,group)=>n+group.actions.length,0)}}）</summary>
        <dl class="material-blocker-list">
          <template v-for="group in blockerGroups" :key="group.reason">
            <dt>{{group.actions.join('、')}}</dt><dd>{{group.reason}}</dd>
          </template>
        </dl>
      </details>
    </template>
  </section>
</template>

<style scoped>
.material-slots{min-width:0;overflow-wrap:anywhere;--slot-height:24px;container-type:inline-size;container-name:materialSlots}
.material-list-title{margin:8px 0 4px}
.material-slot-listbox{display:grid;grid-template-columns:minmax(0,1fr) 25px;grid-template-rows:auto;gap:3px;min-width:0;--visible-rows:3}
.material-slot-listbox[data-rows="5"]{--visible-rows:5}
.material-list{grid-column:1;grid-row:1;box-sizing:border-box;min-width:0;block-size:calc(var(--slot-height) * var(--visible-rows) + 2px);overflow:auto;overscroll-behavior:contain;list-style:none;margin:0;padding:0;border:1px solid #505050;border-radius:3px;background:#28282a;scrollbar-gutter:stable}
.material-empty{padding:4px 6px;color:#c8cbd1;font-size:11px}
.material-slot-actions{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:stretch;gap:1px;min-width:0}
.material-slot-actions button,.material-rename-button{min-inline-size:24px;min-block-size:24px;justify-content:center;padding:0}
.material-rail-glyph{font-size:16px;line-height:1}
.material-slot-rail-separator{block-size:4px}
.material-slot-move{font-size:10px}
.material-slot-move[aria-disabled="true"],.material-empty-add-button[aria-disabled="true"]{opacity:.55;cursor:default}
.material-list li{position:relative;min-width:0;border-left:2px solid transparent}
.slot-row{display:grid;width:100%;height:var(--slot-height);grid-template-columns:13px minmax(0,1fr) auto;align-items:center;gap:4px;min-width:0;padding:2px 3px;border:0;border-radius:0;background:none;color:inherit;text-align:left}
button.slot-row[aria-disabled=true]{cursor:default}
button.slot-row:not([aria-disabled=true]):hover{background:#414851}
.material-slot-actions button:focus-visible,.material-list:focus-visible,.slot-row:focus-visible,.material-disclosure summary:focus-visible{outline:2px solid #91b3ec;outline-offset:-2px}
.material-list li:nth-child(even){background:#2f3033}
.material-list li.is-active{border-left-color:#ffa05c;background:#485468}
.slot-index,.slot-empty{color:#c9cdd6}
.slot-index{font-size:9px;white-space:nowrap}
.slot-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:pre}
.slot-chip{position:relative;display:block;width:13px;height:13px;border:1px solid #737681;box-sizing:border-box;border-radius:2px;
  background:repeating-conic-gradient(#41444b 0% 25%,#737780 0% 50%) 0 0 / 8px 8px}
.slot-chip::after{content:'';position:absolute;inset:0;background:var(--slot-color)}
.slot-chip-missing{background:#353638;border-style:dashed;border-color:#65656a}
.material-id-section{display:grid;gap:3px;margin:6px 0;min-width:0}
.material-idbar{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:3px 4px;min-width:0;border:1px solid #505050;border-radius:3px;background:#313235}
.material-id-name{display:grid;flex:1 1 min(54px,100%);gap:1px;min-width:0}
.material-id-name small{color:#bfc6d0;font-size:10px;line-height:1.1}
.material-id-name code,.material-details code{min-width:0;white-space:break-spaces;overflow-wrap:anywhere}
.material-link-select{max-inline-size:100%;inline-size:88px;min-inline-size:0;min-block-size:24px;border:1px solid #505050}
.material-link-select:focus-visible{outline:2px solid #91b3ec;outline-offset:-2px}
.material-link-reason{line-height:1.3;padding-inline:2px}
.material-link{white-space:nowrap;color:#bcc5d5;padding:2px 3px;border-radius:2px;background:#27282e;font-size:9px}
.material-attach-button{max-width:100%;justify-content:flex-start;white-space:normal;min-block-size:24px;padding:2px 4px}
.material-edit-tools{margin:6px 0;border-top:1px solid #4b4b4b;padding-top:4px}
.material-edit-actionbar{display:flex;align-items:flex-start;flex-wrap:wrap;gap:3px;min-width:0}
.material-assign-button{flex:1 0 min(36px,100%);min-width:0;min-block-size:24px;white-space:normal;justify-content:center;padding:2px 3px}
.material-edit-actionbar :deep(.material-edit-slot-selection){flex:2 0 min(99px,100%);margin:0;min-width:0}
.material-edit-actionbar :deep(.material-slot-selection-buttons){gap:3px}
.material-edit-actionbar :deep(.material-slot-selection-buttons button){min-block-size:24px;justify-content:center;padding:2px 3px}
.material-feedback{margin:3px 0 5px}
.material-disclosure{border:1px solid #4b4b4b;border-radius:3px;padding:3px 5px;margin:5px 0;min-width:0}
.material-disclosure summary{cursor:pointer;color:#e1e3e8}
.material-details{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 6px;margin:5px 0}
.material-details dt,.material-blocker-list dt{color:#c7cbd3;font-size:11px}
.material-details dd,.material-blocker-list dd{min-width:0;margin:0}
.material-blocker-list{margin:4px 0}
.material-blocker-list dd{font-size:11px;color:#c6cad0;line-height:1.3;margin-bottom:4px}
.material-viewport p{margin:5px 0}
.material-viewport-color-action{margin-top:4px}
.material-color-native-values{margin:5px 0}
.material-color-native-values summary{font-size:11px}
.material-color-channels{display:grid;grid-template-columns:auto minmax(0,1fr);margin:4px 0;gap:3px 6px}
.material-color-channels dt{color:#c7cbd3}
.material-color-channels dd{min-width:0;margin:0}
.material-color-channels code{overflow-wrap:anywhere;white-space:normal}
.viewport-chip{width:100%;height:14px;margin-top:6px}
.material-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
/* Keep the native side rail in ordinary Properties widths. At the narrowest
   dock widths the rail consumes enough space to obscure even short names.
   The same controls remain in their original order below the full-width list. */
@container materialSlots (max-width:160px){
  .material-slot-listbox{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto}
  .material-slot-actions{grid-column:1;grid-row:2;flex-flow:row wrap;align-items:center}
  .material-slot-actions button{flex:1 0 24px}
  .material-slot-rail-separator{block-size:18px;inline-size:4px;flex:none}
  .material-edit-actionbar :deep(.material-slot-selection-buttons button){padding-inline:1px}
}
</style>

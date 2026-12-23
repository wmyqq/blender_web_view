<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {MATERIAL_REUSE_QUERY_LIMIT_BYTES,validMaterialReuseQuery} from '../mat-09/material-slot-attach.mjs'

const props=defineProps({
  open:Boolean,session:{type:Object,default:null},catalog:{type:Object,default:null},
  request:{type:Number,default:null},query:{type:String,default:''},selectedName:{type:String,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},loading:Boolean,error:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:query','update:selectedName','retry','confirm','return-focus'])
const searchInput=ref(null),cancelButton=ref(null),composing=ref(false)
const queryHintId=useId()
const hasSession=computed(()=>typeof props.session?.object==='string'&&!!props.session.object&&
  Number.isSafeInteger(props.session.slotCount)&&Number.isSafeInteger(props.session.index)&&props.session.index>=0&&
  props.session.index<props.session.slotCount&&Number.isSafeInteger(props.session.faceCount)&&
  props.session.faceCount>=0&&Array.isArray(props.session.localMaterialNames))
const baseBlocked=computed(()=>props.disabled||props.stale||!!props.reason||!hasSession.value)
const mayChange=()=>props.open&&!baseBlocked.value
const queryValid=computed(()=>validMaterialReuseQuery(props.query))
const queryModel=computed({get:()=>props.query,set:value=>{
  if(mayChange()&&value!==props.query){
    emit('update:selectedName',null)
    emit('update:query',value)
  }
}})
const matchesContext=computed(()=>props.catalog?.context?.epoch===props.session?.epoch&&
  props.catalog?.context?.revision===props.session?.revision&&props.catalog?.context?.object===props.session?.object&&
  props.catalog?.context?.q===props.query&&props.catalog?.context?.index===props.session?.index&&props.catalog?.context?.request===props.request)
const entries=computed(()=>matchesContext.value&&queryValid.value&&!props.loading&&!props.error&&
  Array.isArray(props.catalog?.entries)?props.catalog.entries:[])
const selected=computed(()=>entries.value.find(row=>row.name===props.selectedName)??null)
const localSlotCount=computed(()=>selected.value&&hasSession.value?
  props.session.localMaterialNames.filter(name=>name===selected.value.name).length:0)
const canConfirm=computed(()=>mayChange()&&!composing.value&&!!selected.value)
const canRetry=computed(()=>mayChange()&&queryValid.value&&!props.loading&&!composing.value&&!!props.error)
const hasOriginalFaces=computed(()=>hasSession.value&&props.session.faceCount>0)
const status=computed(()=>props.stale?'对象、存档或原生材质槽已变化，请重新打开绑定命令。':
  props.reason??(baseBlocked.value?'当前对象不能绑定已有材质。':null))
watch(()=>props.open,open=>{if(!open)composing.value=false})
function selectMaterial(event){
  const name=event.target?.value
  if(mayChange()&&!composing.value&&entries.value.some(row=>row.name===name))emit('update:selectedName',name)
}
function onRetry(){
  if(canRetry.value){emit('update:selectedName',null);emit('retry')}
}
function focusSearch(event){
  const field=baseBlocked.value?cancelButton.value:searchInput.value
  if(!field)return
  event.preventDefault()
  field.focus({preventScroll:true})
}
function keepIme(event){
  if(composing.value||event.isComposing||event.keyCode===229)event.preventDefault()
}
function confirm(){if(canConfirm.value)emit('confirm',props.session)}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help material-attach-dialog" @open-auto-focus="focusSearch" @close-auto-focus="emit('return-focus',$event)" @escape-key-down="keepIme">
        <DialogTitle>绑定已有材质</DialogTitle>
        <DialogDescription>
          把项目中已有的本地 Blender 材质绑定到当前活动的空网格数据（DATA）槽。不追加槽、不新建材质，也不替换其他槽中的材质。
        </DialogDescription>
        <dl v-if="hasSession" class="material-attach-target">
          <dt>对象</dt><dd><code><bdi>{{session.object}}</bdi></code></dd>
          <dt>活动空槽</dt><dd>#{{session.index}} · DATA</dd>
        </dl>
        <p v-if="hasOriginalFaces" class="inset-stage material-attach-first">
          按材质显示或渲染时，已经使用此槽的面会立即采用所选材质；原有面的材质槽索引保持不变。
        </p>
        <label class="material-attach-query">
          搜索本地材质
          <input ref="searchInput" v-model="queryModel" type="search" autocomplete="off" spellcheck="false"
            :disabled="baseBlocked" :aria-invalid="queryValid?undefined:'true'" :aria-describedby="queryHintId"
            @compositionstart="composing=true" @compositionend="composing=false">
        </label>
        <p :id="queryHintId" class="hint">
          {{queryValid?'名称搜索区分大小写，空白也参与匹配。':'搜索最多 '+MATERIAL_REUSE_QUERY_LIMIT_BYTES+' 个 UTF-8 字节，不能含空字符或不完整的 Unicode。'}}
        </p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <template v-if="!status">
          <p v-if="loading&&queryValid" class="hint" role="status">正在读取这个版本的本地材质目录…</p>
          <div v-else-if="error&&queryValid">
            <p class="inset-stage" role="status">{{error}}</p>
            <button type="button" :disabled="!canRetry" @click="onRetry">重新读取</button>
          </div>
          <template v-else-if="matchesContext&&queryValid">
            <p v-if="!entries.length" class="hint" role="status">{{query?'没有符合该搜索且可唯一识别的本地材质。':'此项目没有可唯一识别的本地材质。'}}</p>
            <template v-else>
              <label class="material-attach-results">
                本地材质（{{entries.length}}{{catalog.truncated?' 条已显示':' 条'}}）
                <select size="6" aria-label="选择要绑定的现有本地材质" :value="selected?.name??''"
                  :disabled="baseBlocked||composing" @change="selectMaterial">
                  <option disabled value="">请选择一个已有材质</option>
                  <option v-for="entry in entries" :key="entry.name" :value="entry.name" :title="entry.name">「{{entry.name}}」</option>
                </select>
              </label>
              <p v-if="catalog.truncated" class="hint" role="status">这里只显示部分结果。可继续缩小搜索，也可选择这里已显示的材质。</p>
            </template>
          </template>
        </template>
        <p v-if="selected" class="hint material-attach-selection">将引用「<code><bdi>{{selected.name}}</bdi></code>」。</p>
        <p v-if="localSlotCount" class="hint">这个材质已在当前网格的 {{localSlotCount}} 个其他槽使用。这次只填入活动空槽，原有槽的引用不变。</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">绑定到此空槽</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.material-attach-target { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.material-attach-target dd { min-width:0; margin:0; }
.material-attach-target code,.material-attach-selection code { white-space:break-spaces; overflow-wrap:anywhere; }
.material-attach-query { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.material-attach-query input { min-width:0; max-width:100%; flex:1 1 8em; }
.material-attach-results { display:grid; gap:4px; min-width:0; }
.material-attach-results select { width:100%; max-width:100%; min-width:0; }
.material-attach-first { color:#ffd0a2; }
</style>

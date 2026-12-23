<script setup>
import {computed} from 'vue'
import {materialColorSample,materialLinkLabel,materialOriginLabel,readMaterialSlots} from './material-slots-ui.mjs'

const props=defineProps({info:{type:Object,default:null}})
const table=computed(()=>readMaterialSlots(props.info))
const visible=computed(()=>table.value.slots.map(slot=>({...slot,color:materialColorSample(slot.material?.diffuseColor)})))
const active=computed(()=>table.value.activeIndex===null?null:visible.value[table.value.activeIndex])
</script>

<template>
  <section class="material-slots" aria-label="原生材质槽（只读）" data-ui-region="properties">
    <h3>材质 <span>只读</span></h3>
    <p v-if="table.block" class="hint" role="status">{{table.block}}</p>
    <template v-else>
      <h4>材质槽（{{visible.length}}）</h4>
      <p v-if="!visible.length" class="hint">当前网格没有材质槽。</p>
      <ol v-else class="material-list" aria-label="材质槽，按 Blender 原生索引顺序"
        :tabindex="visible.length>5?0:undefined" @keydown.stop>
        <li v-for="slot in visible" :key="slot.index" :data-material-slot-index="slot.index"
          :class="{'is-active':slot.index===table.activeIndex}"
          :aria-current="slot.index===table.activeIndex?'true':undefined">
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
        </li>
      </ol>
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
        <details v-if="active.material" class="material-viewport">
          <summary>视口显示颜色</summary>
          <template v-if="active.color">
            <div class="slot-chip viewport-chip" aria-hidden="true" :style="{'--slot-color':active.color.css}"/>
            <p><code>diffuse_color</code> · RGBA <code>{{active.color.raw}}</code></p>
          </template>
          <p v-else class="hint">此材质的原生颜色无法读取。</p>
          <p class="hint">色块仅示意视口显示颜色，不是着色器、贴图或材质渲染预览。</p>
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
.material-list li { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:start; gap:2px 5px; padding:4px 3px; min-width:0; border-left:2px solid transparent; }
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
.material-viewport { border:1px solid #4b4b4b; padding:5px; }
.material-viewport summary { cursor:pointer; }
.material-viewport p { margin:5px 0 0; }
.viewport-chip { width:100%; height:14px; margin-top:6px; }
</style>

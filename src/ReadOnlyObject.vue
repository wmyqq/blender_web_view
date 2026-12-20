<script setup>
import {computed} from 'vue'
const props=defineProps({object:{type:Object,required:true}})
const n=x=>Number.isFinite(x)?Number(x.toFixed(4)).toString():'—'
const triplet=v=>v?.map(n).join(' / ')||'—'
const types={PERSP:'透视',ORTHO:'正交',PANO:'全景',AREA:'面光',POINT:'点光',SUN:'太阳光',SPOT:'聚光',ARROWS:'箭头'}
const rows=computed(()=>{
  const {kind,inspection:d}=props.object
  if(!d)return []
  const common=[['位置 X/Y/Z',triplet(d.location)],['物体缩放 X/Y/Z',triplet(d.scale)]]
  const type=types[d.type]||d.type
  if(kind==='CAMERA')return [...common,['投影',type],['场景相机',d.sceneCamera?'是':'否'],
    ...(d.type==='ORTHO'?[['正交尺度',n(d.orthoScale)]]:d.type==='PERSP'?[['焦距',n(d.lens)+' mm']]:[]),
    ['移轴 X/Y',triplet(d.shift)],['裁剪近/远',triplet(d.clip)]]
  if(kind==='LIGHT')return [...common,['灯光类型',type],['能量',n(d.energy)+(d.type==='SUN'?' W/m²':' W')],['颜色 RGB',triplet(d.color)],
    ...(d.area?[['面光形状',d.area.shape],['宽度',n(d.area.size)],...(d.area.sizeY!=null?[['高度',n(d.area.sizeY)]]:[])]:[])]
  return [...common,['显示类型',type],['显示尺寸',n(d.size)]]
})
</script>
<template>
  <section class="content inspect-readonly" aria-label="只读对象属性">
    <h3>{{({CAMERA:'相机',LIGHT:'灯光',EMPTY:'空对象'})[object.kind]}} <span>只读</span></h3>
    <p>这里只查看 Blender 数据。返回网格单选后才能建模。</p>
    <dl><template v-for="[label,value] in rows" :key="label"><dt>{{label}}</dt><dd>{{value}}</dd></template></dl>
  </section>
</template>

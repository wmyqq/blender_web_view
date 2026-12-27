<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem} from 'reka-ui'
const props=defineProps({active:{type:String,default:null},enabled:Boolean,editPlacement:Boolean,frontView:Boolean,rightView:Boolean,backView:Boolean,leftView:Boolean,bottomView:Boolean,objectKinds:{type:Array,default:()=>['cube','cone','cylinder','uv_sphere','ico_sphere']},editKinds:{type:Array,default:()=>[]},blockedReason:{type:String,default:''}})
const emit=defineEmits(['run'])
// Original Blender _tools_view3d_add order. Only actual adapted pointer
// tools are enabled here; existing Add menus retain all primitive commands.
const tools=[
  {id:'cube',name:'拖放立方体（顶视正交）',menu:'添加立方体',supported:true,hint:'固定／数值／鼠标高',path:'M3 8l8-5 9 5v10l-9 5-8-5zM3 8l8 5 9-5M11 13v10M19 1v5m-2.5-2.5h5'},
  {id:'cone',name:'拖放圆锥体（顶视正交）',menu:'添加圆锥体',supported:true,hint:'固定／鼠标高 · 32边',path:'M12 3 3 17a9 4 0 0 0 18 0L12 3zM3 17a9 4 0 0 1 18 0'},
  {id:'cylinder',name:'拖放圆柱体（顶视正交）',menu:'添加圆柱体',supported:true,hint:'固定／数值／鼠标高 · 32边',path:'M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0zm0 0v12a9 4 0 0 0 18 0V6'},
  {id:'uv_sphere',name:'拖放 UV 球体（顶视正交）',menu:'添加 UV 球体',supported:true,hint:'固定比例 · 32×16',path:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm0 0c-7 6-7 14 0 20m0-20c7 6 7 14 0 20M2 12h20M4 6c5 4 11 4 16 0M4 18c5-4 11-4 16 0'},
  {id:'ico_sphere',name:'拖放棱角球（顶视正交）',menu:'添加棱角球',supported:true,hint:'名义直径 · 细分2',path:'M12 2 3 7 3 17 12 22 21 17 21 7 12 2zM3 7l9 3 9-3M3 17l9-3 9 3M12 2v8l-9 7m9-7 9 7M12 14v8'},
]
const supported=item=>item.supported&&(props.editPlacement?props.editKinds.includes(item.id):props.objectKinds.includes(item.id))
const editCardinalInfo=computed(()=>props.frontView?{label:'前视',key:'Num1',axis:'Y',plane:'XZ',direction:'−Y'}:
  props.rightView?{label:'右视',key:'Num3',axis:'X',plane:'YZ',direction:'+X'}:
  props.backView?{label:'后视',key:'Ctrl Num1',axis:'Y',plane:'XZ',direction:'+Y'}:
  props.leftView?{label:'左视',key:'Ctrl Num3',axis:'X',plane:'YZ',direction:'−X'}:
  props.bottomView?{label:'底视',key:'Ctrl Num7',axis:'Z',plane:'XY',direction:'−Z'}:null)
const editCardinalTitle=computed(()=>{
  const v=editCardinalInfo.value
  return v?'编辑网格'+(current.value.id==='uv_sphere'?'固定 UV 球体32×16':current.value.id==='ico_sphere'?'棱角球细分2（名义直径）':current.value.id==='cylinder'?'固定圆柱体高=直径／32边':current.value.id==='cone'?'固定圆锥体高=底直径／32边':'固定／独立矩形立方体')+'：标准未滚转'+v.label+'（'+v.key+'），单个可写平移或旋转＋正均匀缩放对象，游标 '+v.axis+' 平面拖 '+v.plane+(current.value.id==='uv_sphere'?' 圆形，朝 '+v.direction+' 偏移半径':current.value.id==='ico_sphere'?' 名义圆形，朝 '+v.direction+' 偏移半径，非实际多边形轮廓':current.value.id==='cylinder'?' 圆形底，朝 '+v.direction+' 延伸直径长度，NGON封口':current.value.id==='cone'?' 圆形底，顶尖朝 '+v.direction+' 延伸底直径，顶半径0、NGON封口':' 方形，朝 '+v.direction+' 延伸同长度')+'，松开原生追加新元素，Esc取消。'+(current.value.id==='cube'?' 顶栏也可切换独立矩形＋鼠标定深，第二次按左键追加。':current.value.id==='cylinder'?' 顶栏也可切换独立半径＋鼠标定深，第二次按左键追加。':current.value.id==='cone'?' 顶栏也可切换独立高（鼠标），第二次按左键追加。':''):null
})
const itemHint=item=>props.editPlacement?(editCardinalInfo.value?(supported(item)?(editCardinalInfo.value.label+'正交 · '+(item.id==='uv_sphere'?'固定 UV 球体32×16':item.id==='ico_sphere'?'名义直径／细分2':item.id==='cylinder'?'高=直径／32边':item.id==='cone'?'高=底直径／32边／顶半径0':'固定立方体')+'／平移或旋转＋正均匀缩放'):'仅顶视编辑拖放'):(supported(item)?(item.id==='uv_sphere'?'编辑网格 · 固定32×16':item.id==='ico_sphere'?'编辑网格 · 名义直径／细分2':item.id==='cylinder'?'编辑网格 · 高=直径／32边':item.id==='cone'?'编辑网格 · 高=底直径／32边':'编辑网格 · 固定比例'):'当前对象变换不支持此拖放')):props.bottomView?(supported(item)?(item.id==='ico_sphere'?'底视正交 · 名义直径／细分2／朝 −Z':item.id==='cone'?'底视正交 · 固定／鼠标定深／32边／顶尖 −Z':item.id==='cylinder'?'底视正交 · 固定／鼠标定深／32边／朝 −Z':item.id==='uv_sphere'?'底视正交 · 32×16／朝 −Z':'底视正交 · 固定／鼠标定深／朝 −Z'):'仅顶视正交'):props.leftView?(supported(item)?(item.id==='ico_sphere'?'左视正交 · 名义直径／细分2／朝 −X':item.id==='cone'?'左视正交 · 固定／鼠标定深／32边／顶尖 −X':item.id==='cylinder'?'左视正交 · 固定／鼠标定深／32边／朝 −X':item.id==='uv_sphere'?'左视正交 · 32×16／朝 −X':'左视正交 · 固定／鼠标定深／朝 −X'):'仅顶视正交'):props.backView?(supported(item)?(item.id==='ico_sphere'?'后视正交 · 名义直径／细分2／朝 +Y':item.id==='cone'?'后视正交 · 固定／鼠标定深／32边／顶尖 +Y':item.id==='cylinder'?'后视正交 · 固定／鼠标定深／32边／朝 +Y':item.id==='uv_sphere'?'后视正交 · 32×16／朝 +Y':'后视正交 · 固定／鼠标定深／朝 +Y'):'仅顶视正交'):props.rightView?(supported(item)?(item.id==='ico_sphere'?'右视正交 · 名义直径／细分2／朝 +X':item.id==='cone'?'右视正交 · 固定／鼠标定深／32边／顶尖 +X':item.id==='cylinder'?'右视正交 · 固定／鼠标定深／32边／朝 +X':item.id==='uv_sphere'?'右视正交 · 32×16／朝 +X':'右视正交 · 固定／鼠标定深／朝 +X'):'仅顶视正交'):props.frontView?(supported(item)?(item.id==='ico_sphere'?'前视正交 · 名义直径／细分2／朝 −Y':item.id==='cone'?'前视正交 · 固定／鼠标定深／32边／顶尖 −Y':item.id==='cylinder'?'前视正交 · 固定／鼠标定深／32边／朝 −Y':item.id==='uv_sphere'?'前视正交 · 32×16／朝 −Y':'前视正交 · 固定／鼠标定深／朝 −Y'):'仅顶视正交'):item.hint
const last=ref('cube')
watch(()=>props.active,id=>{if(tools.some(t=>t.id===id&&supported(t)))last.value=id},{immediate:true})
const current=computed(()=>tools.find(t=>t.id===(props.active??last.value)&&supported(t))??tools[0])
const open=ref(false)
let timer=null,held=false,pending=null
function clearHold(){if(timer!==null){clearTimeout(timer);timer=null}}
function beginHold(e){clearHold();held=false;if(e.button===0&&props.enabled)timer=setTimeout(()=>{timer=null;held=true;open.value=true},450)}
function currentClick(e){clearHold();if(held){held=false;e.preventDefault();e.stopPropagation();return}if(props.enabled&&supported(current.value))emit('run',current.value.id,true)}
function choose(item){if(props.enabled&&supported(item))pending=item.id}
function closeAutoFocus(e){if(pending===null)return;const id=pending;pending=null;e.preventDefault();emit('run',id,false)}
onBeforeUnmount(clearHold)
</script>
<template>
  <div class="primitive-placement-group" role="group" aria-label="添加基本几何体工具组">
    <button type="button" class="primitive-placement-main" :disabled="!enabled" :aria-pressed="active===current.id"
      :aria-label="editPlacement?'编辑网格'+(editCardinalInfo?'拖放'+(current.id==='uv_sphere'?' UV 球体':current.id==='ico_sphere'?'棱角球':current.id==='cylinder'?'圆柱体':current.id==='cone'?'圆锥体':'立方体')+'（'+editCardinalInfo.label+'正交）':current.name):bottomView?(current.id==='ico_sphere'?'拖放棱角球（底视正交）':current.id==='cone'?'拖放圆锥体（底视正交）':current.id==='cylinder'?'拖放圆柱体（底视正交）':current.id==='uv_sphere'?'拖放 UV 球体（底视正交）':'拖放立方体（底视正交）'):leftView?(current.id==='ico_sphere'?'拖放棱角球（左视正交）':current.id==='cone'?'拖放圆锥体（左视正交）':current.id==='cylinder'?'拖放圆柱体（左视正交）':current.id==='uv_sphere'?'拖放 UV 球体（左视正交）':'拖放立方体（左视正交）'):backView?(current.id==='ico_sphere'?'拖放棱角球（后视正交）':current.id==='cone'?'拖放圆锥体（后视正交）':current.id==='cylinder'?'拖放圆柱体（后视正交）':current.id==='uv_sphere'?'拖放 UV 球体（后视正交）':'拖放立方体（后视正交）'):rightView?(current.id==='ico_sphere'?'拖放棱角球（右视正交）':current.id==='cone'?'拖放圆锥体（右视正交）':current.id==='cylinder'?'拖放圆柱体（右视正交）':current.id==='uv_sphere'?'拖放 UV 球体（右视正交）':'拖放立方体（右视正交）'):frontView?(current.id==='ico_sphere'?'拖放棱角球（前视正交）':current.id==='cone'?'拖放圆锥体（前视正交）':current.id==='cylinder'?'拖放圆柱体（前视正交）':current.id==='uv_sphere'?'拖放 UV 球体（前视正交）':'拖放立方体（前视正交）'):current.name" :title="editPlacement?(blockedReason||(editCardinalTitle||('编辑网格'+(current.id==='uv_sphere'?'固定 UV 球体32×16':current.id==='ico_sphere'?'固定棱角球细分2（名义直径）':current.id==='cylinder'?'固定圆柱体高=直径／32边':current.id==='cone'?'固定圆锥体高=底直径／顶半径0／32边':'固定正方体')+'：单个可写平移或旋转＋正均匀缩放对象'+'、Num7、游标 Z 平面；松开原生追加，Esc取消。'+(current.id==='cube'?' 顶栏也可切换独立矩形＋鼠标定深，第二次按左键追加。':current.id==='cylinder'?' 顶栏也可切换独立半径＋鼠标定深，第二次按左键追加。':current.id==='cone'?' 顶栏也可切换独立高（鼠标），第二次按左键追加。':'')))):bottomView?(current.id==='ico_sphere'?'标准未滚转底视（Ctrl Num7），在游标 Z 平面拖出 XY 名义圆形，朝 −Z 偏移半径，细分2。非实际多边形轮廓；Esc取消。':current.id==='cone'?'标准未滚转底视（Ctrl Num7），在游标 Z 平面拖出 XY 圆形底；固定或沿屏幕右上对角定顶尖朝 −Z 深度（顶栏比例），顶半径0。32边、NGON；Esc取消。':current.id==='cylinder'?'标准未滚转底视（Ctrl Num7），在游标 Z 平面拖出 XY 圆形底，固定直径深度或沿屏幕右上对角定朝视图 −Z 深度（顶栏比例）。32边、NGON；Esc取消。':current.id==='uv_sphere'?'标准未滚转底视（Ctrl Num7），在游标 Z 平面拖出 XY 圆形，朝 −Z 偏移半径，32×16。Esc取消。':'标准未滚转底视（Ctrl Num7），在游标 Z 平面拖出 XY 方形或独立矩形（顶栏比例），固定或沿屏幕右上对角定朝视图 −Z 深度；Esc取消。'):leftView?(current.id==='ico_sphere'?'标准未滚转左视（Ctrl Num3），在游标 X 平面拖出 YZ 名义圆形，朝 −X 偏移半径，细分2。非实际多边形轮廓；Esc取消。':current.id==='cone'?'标准未滚转左视（Ctrl Num3），在游标 X 平面拖出 YZ 圆形底；固定或沿屏幕右上对角定顶尖朝 −X 深度（顶栏比例），顶半径0。32边、NGON；Esc取消。':current.id==='cylinder'?'标准未滚转左视（Ctrl Num3），在游标 X 平面拖出 YZ 圆形底，固定直径深度或沿屏幕右上对角定朝视图 −X 深度（顶栏比例）。32边、NGON；Esc取消。':current.id==='uv_sphere'?'标准未滚转左视（Ctrl Num3），在游标 X 平面拖出 YZ 圆形，朝 −X 偏移半径，32×16。Esc取消。':'标准未滚转左视（Ctrl Num3），在游标 X 平面拖出 YZ 方形或独立矩形（顶栏比例），固定或沿屏幕右上对角定朝视图 −X 深度；Esc取消。'):backView?(current.id==='ico_sphere'?'标准未滚转后视（Ctrl Num1），在游标 Y 平面拖出 XZ 名义圆形，朝 +Y 偏移半径，细分2。非实际多边形轮廓；Esc取消。':current.id==='cone'?'标准未滚转后视（Ctrl Num1），在游标 Y 平面拖出 XZ 圆形底；固定或沿屏幕右上对角定顶尖朝 +Y 深度（顶栏比例），顶半径0。32边、NGON；Esc取消。':current.id==='cylinder'?'标准未滚转后视（Ctrl Num1），在游标 Y 平面拖出 XZ 圆形底，固定直径深度或沿屏幕右上对角定朝视图 +Y 深度（顶栏比例）。32边、NGON；Esc取消。':current.id==='uv_sphere'?'标准未滚转后视（Ctrl Num1），在游标 Y 平面拖出 XZ 圆形，朝 +Y 偏移半径，32×16。Esc取消。':'标准未滚转后视（Ctrl Num1），在游标 Y 平面拖出 XZ 方形或独立矩形（顶栏比例），固定或沿屏幕右上对角定朝视图 +Y 深度；Esc取消。'):rightView?(current.id==='ico_sphere'?'标准未滚转右视（Num3），在游标 X 平面拖出 YZ 名义圆形，朝 +X 偏移半径，细分2。非实际多边形轮廓；Esc取消。':current.id==='cone'?'标准未滚转右视（Num3），在游标 X 平面拖出 YZ 圆形底；固定或沿屏幕右上对角定顶尖朝 +X 深度（顶栏比例），顶半径0。32边、NGON；Esc取消。':current.id==='cylinder'?'标准未滚转右视（Num3），在游标 X 平面拖出 YZ 圆形底，固定直径深度或沿屏幕右上对角定朝视图 +X 深度（顶栏比例）。32边、NGON；Esc取消。':current.id==='uv_sphere'?'标准未滚转右视（Num3），在游标 X 平面拖出 YZ 圆形，朝 +X 偏移半径，32×16。Esc取消。':'标准未滚转右视（Num3），在游标 X 平面拖出 YZ 方形或独立矩形（顶栏比例），固定或沿屏幕右上对角定朝视图 +X 深度；Esc取消。'):frontView?(current.id==='ico_sphere'?'标准未滚转前视（Num1），在游标 Y 平面拖出 XZ 名义圆形，朝 −Y 偏移半径，细分2。非实际多边形轮廓；Esc取消。':current.id==='cone'?'标准未滚转前视（Num1），在游标 Y 平面拖出 XZ 圆形底；固定或沿屏幕右上对角定顶尖朝 −Y 深度（顶栏比例），顶半径0。32边、NGON；Esc取消。':current.id==='cylinder'?'标准未滚转前视（Num1），在游标 Y 平面拖出 XZ 圆形底，固定直径深度或沿屏幕右上对角定朝视图 −Y 深度（顶栏比例）。32边、NGON；Esc取消。':current.id==='uv_sphere'?'标准未滚转前视（Num1），在游标 Y 平面拖出 XZ 圆形，朝 −Y 偏移半径，32×16。Esc取消。':'标准未滚转前视（Num1），在游标 Y 平面拖出 XZ 方形或独立矩形（顶栏比例），固定或沿屏幕右上对角定朝视图 −Y 深度；Esc取消。'):current.name+'：Num7，游标 Z 平面，'+(current.id==='cube'?'比例可在顶栏切换；独立鼠标定深右上 +Z／左下 −Z，':current.id==='cylinder'?'固定／数值／鼠标高（顶栏切换），':current.id==='cone'?'固定／鼠标高（顶栏切换），顶半径0，':current.id==='ico_sphere'?'名义直径引导，细分2，':'比例可在顶栏切换，')+(current.id==='cube'||current.id==='cylinder'||current.id==='cone'?'拖动，按顶栏比例模式松开创建或继续定高；':'拖动，松开原生创建；')+'Esc取消；长按或点击右下角切换工具。暂不支持任意表面'"
      @pointerdown="beginHold" @pointerup="clearHold" @pointercancel="clearHold" @pointerleave="clearHold" @click="currentClick"
      @keydown.down.prevent.stop="open=enabled" @contextmenu.prevent.stop="open=enabled">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path :d="current.path"/></svg>
    </button>
    <DropdownMenuRoot v-model:open="open" :modal="false">
      <DropdownMenuTrigger as-child>
        <button type="button" class="primitive-placement-trigger" :disabled="!enabled" aria-label="添加基本几何体工具组菜单" title="切换鼠标放置几何体"><span aria-hidden="true"></span></button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="pop primitive-placement-flyout" side="right" align="start" :side-offset="5" :collision-padding="8"
          aria-label="添加基本几何体工具组菜单" @close-auto-focus="closeAutoFocus">
          <DropdownMenuItem v-for="item in tools" :key="item.id" :disabled="!enabled||!supported(item)" :aria-label="item.menu"
            :data-current="active===item.id?'yes':undefined" :title="itemHint(item)" @select="choose(item)">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path :d="item.path"/></svg>
            <span>{{item.menu}}</span><small>{{itemHint(item)}}</small>
            <span v-if="active===item.id" class="primitive-placement-current" aria-hidden="true">✓</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
<style scoped>
.primitive-placement-group{position:relative;display:flex;align-items:center;justify-content:center;flex:none}
.primitive-placement-group .primitive-placement-trigger{position:absolute;bottom:0;right:0;width:12px;height:12px;min-width:12px;min-height:12px;margin:0;padding:0;display:grid;place-items:center;background:transparent;border:0;border-radius:0 0 3px 0}
.primitive-placement-group .primitive-placement-trigger span{width:0;height:0;border-left:5px solid transparent;border-bottom:5px solid currentColor}
.primitive-placement-group .primitive-placement-trigger:hover:not(:disabled){background:#666}
.primitive-placement-group .primitive-placement-trigger:focus-visible{outline:2px solid #ffd39e;outline-offset:1px;z-index:1}
.primitive-placement-flyout{min-width:232px}
.primitive-placement-flyout [role=menuitem][data-current=yes]{background:#4772b3;color:#fff}
.primitive-placement-flyout [role=menuitem][data-highlighted]{background:#526f96}
.primitive-placement-flyout small{margin-left:auto;color:inherit;opacity:.8;font-size:10px;white-space:nowrap}
.primitive-placement-current{font-weight:700}
</style>

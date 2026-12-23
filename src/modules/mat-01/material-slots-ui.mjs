const nativeOrigins=new Set(['LOCAL','LINKED','OVERRIDE'])
const encoder=new TextEncoder()
export const MATERIAL_SLOT_UI_LIMIT=128

const isNativeName=value=>typeof value==='string'&&value.length>0&&
  !/[\u0000\ud800-\udfff]/u.test(value)&&encoder.encode(value).length<=63
const plainRecord=value=>!!value&&typeof value==='object'&&!Array.isArray(value)
const blocked=(block)=>({slots:[],activeIndex:null,block})
const invalid=()=>blocked('材质槽数据与原生快照不一致。')
const finiteRgba=(rgba)=>Array.isArray(rgba)&&rgba.length===4&&
  Number.isFinite(rgba[0])&&Number.isFinite(rgba[1])&&Number.isFinite(rgba[2])&&Number.isFinite(rgba[3])

export function readMaterialSlots(info){
  if(info==null)return blocked('当前没有可读取的网格材质槽。')
  if(!plainRecord(info))return invalid()
  if(typeof info.block==='string'&&info.block.trim())return blocked(info.block)
  if(info.block!==null||!Array.isArray(info.slots))return invalid()
  if(info.slots.length>MATERIAL_SLOT_UI_LIMIT)return blocked('当前对象的材质槽超过网页只读检查上限。')
  const activeIndex=info.activeIndex
  if(activeIndex!==null&&(!Number.isSafeInteger(activeIndex)||activeIndex<0||activeIndex>=info.slots.length))return invalid()
  const slots=[]
  for(let i=0;i<info.slots.length;i++){
    const row=info.slots[i]
    if(!plainRecord(row)||row.index!==i||(row.link!=='DATA'&&row.link!=='OBJECT')||
      (row.dataMaterialName!==null&&!isNativeName(row.dataMaterialName)))return invalid()
    let material=null
    if(row.material!==null){
      const m=row.material
      if(!plainRecord(m)||!isNativeName(m.name)||typeof m.useNodes!=='boolean'||!nativeOrigins.has(m.origin)||
        (m.diffuseColor!==null&&!finiteRgba(m.diffuseColor)))return invalid()
      material={name:m.name,useNodes:m.useNodes,origin:m.origin,diffuseColor:m.diffuseColor===null?null:[...m.diffuseColor]}
    }
    if(row.link==='DATA'&&(material?.name??null)!==row.dataMaterialName)return invalid()
    // Never fill an empty object override from dataMaterialName.
    slots.push({index:i,link:row.link,material,dataMaterialName:row.dataMaterialName})
  }
  return {slots,activeIndex,block:null}
}

const clamp01=x=>Math.min(1,Math.max(0,x))
const colorByte=(linear)=>{
  const value=clamp01(linear)
  const srgb=value<=0.0031308?value*12.92:1.055*value**(1/2.4)-0.055
  return Math.round(srgb*255)
}
export function materialColorSample(rgba){
  if(!finiteRgba(rgba))return null
  const rgb=rgba.slice(0,3).map(colorByte)
  return {css:'rgba('+rgb.join(', ')+', '+clamp01(rgba[3])+')',
    raw:rgba.map(String).join(', ')}
}

export const materialLinkLabel=link=>link==='OBJECT'?'对象（OBJECT）':'网格数据（DATA）'
export const materialOriginLabel=origin=>({LOCAL:'本地材质',LINKED:'库链接材质',OVERRIDE:'库覆盖材质'})[origin]??''

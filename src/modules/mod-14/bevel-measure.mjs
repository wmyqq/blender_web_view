import {parseNumberText} from '../ui-02/number-math.mjs'

export const bevelAffectOptions=Object.freeze([
  Object.freeze({value:'EDGES',label:'边',description:'Edges：对边倒角。'}),
  Object.freeze({value:'VERTICES',label:'顶点',description:'Vertices：只对顶点倒角，不对边倒角。'}),
])

export const bevelOffsetOptions=Object.freeze([
  Object.freeze({value:'OFFSET',label:'偏移',field:'倒角幅度',description:'Offset：从原边到倒角边的偏移距离。'}),
  Object.freeze({value:'WIDTH',label:'宽度',field:'倒角宽度',description:'Width：倒角两侧新边之间的宽度。'}),
  Object.freeze({value:'DEPTH',label:'深度',field:'倒角深度',description:'Depth：从倒角面到原边的垂直距离。'}),
  Object.freeze({value:'PERCENT',label:'百分比',field:'倒角百分比',description:'Percent：沿相邻边的长度百分比。'}),
  Object.freeze({value:'ABSOLUTE',label:'绝对距离',field:'倒角绝对距离',description:'Absolute：沿相邻边量取的距离。'}),
])

export const bevelOffsetInfo = value => bevelOffsetOptions.find(option=>option.value===value)??bevelOffsetOptions[0]

const percent = value => value==='PERCENT'
export const bevelCrossesUnits = (from, to) => percent(from)!==percent(to)
const validOption = (options,value) => options.some(option=>option.value===value)
const different = (a,b) => Math.abs(a-b)>1e-7*Math.max(Math.abs(a),Math.abs(b))

export function bevelMeasureDraft(current,draft) {
  const patch={}
  if (validOption(bevelAffectOptions,draft.affect)&&draft.affect!==current.affect) patch.affect=draft.affect
  const offsetType=validOption(bevelOffsetOptions,draft.offsetType)?draft.offsetType:current.offsetType
  const percentage=percent(offsetType)
  const widthMax=percentage?100:1000
  const crossingUnits=bevelCrossesUnits(current.offsetType,offsetType)
  const targetWidth=crossingUnits?parseNumberText(draft.targetWidth,{min:0,max:widthMax}):null

  if (crossingUnits&&!targetWidth.ok) return {patch:{},crossingUnits,percentage,widthMax,valid:false}
  if (offsetType!==current.offsetType) patch.offsetType=offsetType
  if (crossingUnits) {
    // Cross-family updates must include the number the user entered in the
    // target units, even if it equals the old native scalar.
    patch.width=targetWidth.value
  } else if (draft.width!==current.width) {
    if (!Number.isFinite(draft.width)||draft.width<0||draft.width>widthMax) {
      return {patch:{},crossingUnits,percentage,widthMax,valid:false}
    }
    if (different(draft.width,current.width)) patch.width=draft.width
  }
  return {patch,crossingUnits,percentage,widthMax,valid:true}
}

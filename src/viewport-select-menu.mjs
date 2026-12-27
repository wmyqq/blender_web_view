// Blender v4.3.2 VIEW3D_MT_select_edit_mesh order, restricted to supported tooling.
const group=(id,label,keys)=>({id,label,keys})
export const selectionMenuOrder=[
  'select-all-mesh','select-none-mesh','invert-mesh-selection','|',
  'select-box-mesh','select-circle-mesh','select-lasso-mesh','|',
  'select-mirror-mesh','select-random-mesh','select-nth-mesh','|',
  group('more-less','扩大／缩小选区',['select-more','select-less']),'|',
  group('similar','选择相似',['select-similar-vert-normal','select-similar-vert-faces','select-similar-vert-groups','select-similar-vert-edges','select-similar-vert-crease','select-similar-edge-length','select-similar-edge-direction','select-similar-edge-face-count','select-similar-edge-angle','select-similar-edge-crease','select-similar-edge-bevel','select-similar-edge-seam','select-similar-edge-sharpness','select-similar-edge-freestyle',
    'select-similar-material','select-similar-area','select-similar-face-sides','select-similar-perimeter','select-similar-normal','select-similar-coplanar','select-similar-face-smooth','select-similar-face-freestyle','select-similar-face-regions']),
  group('traits','按特征选择',['select-non-manifold','select-loose','select-interior-faces','select-faces-by-sides']),
  group('linked','选择相连',['select-linked','select-shortest-path']),
  group('loops','选择循环',['select-edge-loop','select-edge-ring','select-loop-region','select-loop-region-larger','select-face-region-boundary','select-boundary']),'|',
  'select-sharp-mesh','select-axis-mesh','|','select-by-attribute'
]
const unavailable={
  'select-circle-mesh':'刷选','select-lasso-mesh':'套索选取',
  'select-random-mesh':'随机选择','select-nth-mesh':'间隔取消选择','select-shortest-path':'选择最短路径',
  'select-sharp-mesh':'选择锐边','select-axis-mesh':'按活动元素的轴向选择','select-by-attribute':'按属性选择'
}
export function viewportSelectTree(items){
  const byId=new Map(items.map(item=>[item.id,item]))
  function node(key,i){
    if(key==='|')return {id:'separator-'+i,separator:true}
    if(typeof key==='object'){
      const children=key.keys.map(node).filter(Boolean)
      return children.length?{id:key.id,label:key.label,children}:null
    }
    if(byId.has(key))return byId.get(key)
    return unavailable[key]?{id:key,label:unavailable[key],enabled:false,unimplemented:true}:null
  }
  return selectionMenuOrder.map(node).filter(Boolean)
}

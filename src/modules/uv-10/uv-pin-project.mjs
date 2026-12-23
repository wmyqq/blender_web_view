// Identical viewport projection to UV-01 projectUv, specialized for batching.
// Output retains the first real projected position in each occupied 4px CSS cell.
export const UV_PIN_DOT_RADIUS=2.5
const CELL=4
const PADDING=UV_PIN_DOT_RADIUS+1
const MAX_TYPED_CELLS=4_194_304 // 512 KiB total, including offscreen boundary slots
const MIN_TYPED_INPUT=256

export function screenUvPinDotsOptimized(corners,{width,height,u:originU,v:originV,scale}){
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!corners.length)return []
  const columns=Math.ceil(width/CELL)+2, rows=Math.ceil(height/CELL)+2
  const size=columns*rows
  const dense=corners.length>=MIN_TYPED_INPUT&&size<=MAX_TYPED_CELLS
    ?new Uint8Array(Math.ceil(size/8)):null
  const numeric=!dense&&Number.isSafeInteger(size)?new Set():null
  // If the nominal grid is unrealistically wide/large, no dense allocation and
  // no lossy multiplication of two coordinates to build keys.
  const wide=!dense&&!numeric?new Map():null
  const halfWidth=width/2, halfHeight=height/2
  const edgeX=width+PADDING, edgeY=height+PADDING
  const dots=[]
  for(let i=0;i<corners.length;i++){
    const pair=corners[i]
    const x=halfWidth+(pair[0]-originU)*scale
    const y=halfHeight-(pair[1]-originV)*scale
    if(!Number.isFinite(x)||!Number.isFinite(y)||x< -PADDING||x>edgeX||y< -PADDING||y>edgeY)continue
    const bx=Math.floor(x/CELL)+1, by=Math.floor(y/CELL)+1
    if(dense){
      const key=by*columns+bx, slot=key>>>3, mask=1<<(key&7)
      if(dense[slot]&mask)continue
      dense[slot]|=mask
    }else if(numeric){
      const key=by*columns+bx
      if(numeric.has(key))continue
      numeric.add(key)
    }else{
      let columnsInRow=wide.get(by)
      if(!columnsInRow){columnsInRow=new Set();wide.set(by,columnsInRow)}
      if(columnsInRow.has(bx))continue
      columnsInRow.add(bx)
    }
    dots.push([x,y])
  }
  return dots
}

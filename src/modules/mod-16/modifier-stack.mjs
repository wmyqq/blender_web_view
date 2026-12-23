const pairKinds = new Set(['ARRAY','SUBSURF'])
const scopeNote = '此处仅可调整两个均启用视口的阵列与细分曲面修改器。'

export function stackReorderReason(options,block) {
  if (block!==null) return block || '当前修改器堆栈不可调整。'
  if (options.length!==2 || new Set(options.map(m=>m.kind)).size!==2 ||
      !options.every(m=>pairKinds.has(m.kind)&&m.showViewport===true)) return scopeNote
  return null
}

export function stackSelection(options,name) {
  return options.some(m=>m.name===name) ? name : (options[0]?.name ?? '')
}

export function stackMoveRequest(state,direction) {
  const {options,objectName,revision,selected,disabled,block}=state
  if (disabled || !objectName || !Number.isInteger(revision) || revision<0 ||
      stackReorderReason(options,block) || !['UP','DOWN'].includes(direction)) return null
  const order=options.map(m=>m.name)
  if (order.some(name=>!name) || new Set(order).size!==order.length) return null
  const index=order.indexOf(selected)
  const next=index+(direction==='UP'?-1:1)
  if (index<0 || next<0 || next>=order.length) return null
  return {objectName,revision,payload:{modifier:selected,order,direction}}
}

export function stackMovePayload(state,request) {
  if (!request) return null
  const now=stackMoveRequest(state,request.payload.direction)
  if (!now || now.objectName!==request.objectName || now.revision!==request.revision ||
      now.payload.modifier!==request.payload.modifier ||
      !now.payload.order.every((name,index)=>name===request.payload.order[index])) return null
  return now.payload
}

// UI-26: pure Object-menubar model for the native object shading entries.
// CORE owns the actual native handlers and supplies the current route gates.
// This leaf deliberately has no API, edit, viewport, or CORE22 angle logic.

const actionDefinitions=Object.freeze([
  Object.freeze({id:'shade-smooth-object',kind:'smooth',label:'平滑着色（保留锐边）',english:'Shade Smooth',title:'Shade Smooth · 保留已有锐边'}),
  Object.freeze({id:'shade-auto-smooth-object',kind:'auto',label:'自动平滑着色…',english:'Shade Auto Smooth',title:'Shade Auto Smooth · 原生首次添加，明确角度后确认'}),
  Object.freeze({id:'shade-flat-object',kind:'flat',label:'平直着色（保留锐边）',english:'Shade Flat',title:'Shade Flat · 保留已有锐边'})
])

const predicate=(value,context,definition)=>typeof value==='function'?value(context,definition)===true:value===true

export function objectShadeMenuRows({context,routes={},handlers={}}={}){
  return Object.freeze(actionDefinitions.map(definition=>{
    const enabled=predicate(routes[definition.kind],context,definition)
    const handler=handlers[definition.kind]
    const run=(...args)=>enabled&&typeof handler==='function'?handler(...args):false
    return Object.freeze({
      ...definition,
      focus:false,
      shortcut:'',
      title:definition.title,
      run
    })
  }))
}

export const objectShadeActionIds=Object.freeze(actionDefinitions.map(({id})=>id))
export const objectShadeActionKinds=Object.freeze(actionDefinitions.map(({kind})=>kind))
export const objectShadeActions=actionDefinitions

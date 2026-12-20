const near=(a,b)=>Math.abs(a-b)<=3
const right=a=>a.x+a.w
const top=a=>a.y+a.h
const valid=a=>['x','y','w','h'].every(k=>Number.isFinite(a?.[k]))&&a.w>0&&a.h>0
export const panelBounds={left:[44,86],outliner:[10,72],timeline:[5,48]}
export const defaultPanels={source:false,left:82.28,outliner:18.38,timeline:7.2}
export function findWorkspace(layouts=[], name='Layout'){
  return layouts.find(w=>w.name===name)||layouts.find(w=>w.name==='Layout')||layouts[0]
}
export function derivePanels(workspace){
  const areas=workspace?.areas
  if(!Array.isArray(areas)||!areas.every(valid))return {...defaultPanels}
  const [v,o,p]=['VIEW_3D','OUTLINER','PROPERTIES'].map(kind=>areas.find(a=>a.kind===kind))
  const t=areas.find(a=>a.kind==='DOPESHEET_EDITOR'&&a.ui==='TIMELINE')
  if(!v||!o||!p||areas.some(a=>![v,o,p,t].includes(a))||
     !near(right(v),o.x)||!near(o.x,p.x)||!near(o.w,p.w)||
     !near(top(p),o.y)||!near(top(o),top(v))||!near(p.y,(t||v).y)||
     (t&&(!near(t.x,v.x)||!near(t.w,v.w)||!near(top(t),v.y))))return {...defaultPanels}
  return {source:true,left:100*v.w/(v.w+o.w),outliner:100*o.h/(o.h+p.h),
    timeline:t?100*t.h/(t.h+v.h):null}
}

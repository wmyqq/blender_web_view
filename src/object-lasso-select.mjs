import {COMBINE_MODES} from './modules/ui-selection-tool-group/selection-mode.mjs'
import {projectObjectOrigins} from './object-circle-select.mjs'
export const OBJECT_LASSO_MAX_POINTS=4096

// Blender's Object Lasso tests the integer projection of each object's true
// world origin, using the integer even/odd ray-crossing rule, not surface
// visibility or bounds. Work in the native bottom-left pixel convention,
// since truncating the crossing division is direction dependent.
export function nativeObjectLassoContains(points,p){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j]
    if((a.y>p.y)!==(b.y>p.y)&&
      p.x<Math.trunc((b.x-a.x)*(p.y-a.y)/(b.y-a.y))+a.x)inside=!inside
  }
  return inside
}
const nativePixel=(p,height)=>({x:Math.trunc(p.x),y:Math.trunc(height-p.y)})
export function createObjectLassoProjection(origins,camera,width,height){
  if(![width,height].every(n=>Number.isFinite(n)&&n>=1&&n<=8192))return null
  const points=projectObjectOrigins(origins,camera,width,height)
  if(!points)return null
  return {mode:'object',width,height,eligible:origins.map(row=>row.name),rows:points.map(p=>({...nativePixel(p,height),name:p.name}))}
}
export function selectObjectLasso(projection,path,{mode='ADD',selected=[]}={}){
  const failed={ok:false,ids:[],reason:'invalid',message:'套索需要有效的拖动路径，未改变选区。'}
  if(projection?.mode!=='object'||!Array.isArray(path)||path.length<3||
     path.length>OBJECT_LASSO_MAX_POINTS||!['SET','ADD','SUB',...COMBINE_MODES].includes(mode)||!Array.isArray(selected))return failed
  if(!path.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<projection.width&&p.y>=0&&p.y<projection.height))return failed
  const polygon=path.map(p=>nativePixel(p,projection.height))
  if(new Set(polygon.map(p=>p.x+':'+p.y)).size<3)return failed
  const original=new Set(selected)
  const ids=projection.rows.filter(p=>(mode==='SET'||mode==='XOR'||(mode==='ADD'?!original.has(p.name):original.has(p.name)))&&nativeObjectLassoContains(polygon,p)).map(p=>p.name)
  return {ok:true,ids,approximate:false,...(COMBINE_MODES.includes(mode)?{eligible:projection.eligible}:{}),note:'按物体真实原点的整数多边形选取。'}
}

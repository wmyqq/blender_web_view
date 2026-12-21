// Original layout model based on the visible free editor structure.
// Host dimensions are the workspace client area, excluding global header/footer.
const panel = id => Object.freeze({id});
const split = (axis, ratio, first, second) => Object.freeze({axis,ratio,first,second});

const viewport = panel('viewport');
const inspector = split('y',160/882, panel('outliner'),panel('properties'));
export const workspaces = Object.freeze({
  Layout: split('x',1122/1363,split('y',818/882,viewport,panel('timeline')),inspector),
  Modeling: split('x',1122/1363,viewport,inspector),
});
export const minArea = Object.freeze({
  viewport: Object.freeze([300,220]),
  outliner: Object.freeze([180,100]),
  properties: Object.freeze([180,180]),
  timeline: Object.freeze([300,52]),
});

export function minimum(node){
  if(node.id)return minArea[node.id];
  const [aw,ah]=minimum(node.first),[bw,bh]=minimum(node.second);
  return node.axis==='x'?[aw+1+bw,Math.max(ah,bh)]:[Math.max(aw,bw),ah+1+bh];
}

// The one-pixel seams belong to the split, not either area. Rectangles are half-open.
export function arrange(node,width,height){
  const [w,h]=minimum(node);
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<w||height<h)
    throw new RangeError('Workspace client area is smaller than its panel minima');
  const areas=[], seams=[];
  const walk=(n,x,y,w,h,path)=>{
    if(n.id){areas.push({id:n.id,x,y,w,h});return;}
    const horizontal=n.axis==='x', k=horizontal?0:1;
    const total=(horizontal?w:h)-1;
    const a=Math.min(total-minimum(n.second)[k],Math.max(minimum(n.first)[k],Math.round(total*n.ratio)));
    if(horizontal){
      seams.push({path,axis:n.axis,firstSize:a,total,x:x+a,y,w:1,h});
      walk(n.first,x,y,a,h,path+'0');walk(n.second,x+a+1,y,total-a,h,path+'1');
    }else{
      seams.push({path,axis:n.axis,firstSize:a,total,x,y:y+a,w,h:1});
      walk(n.first,x,y,w,a,path+'0');walk(n.second,x,y+a+1,w,total-a,path+'1');
    }
  };
  walk(node,0,0,width,height,'');
  return {areas,seams};
}

function at(node,path,edit){
  if(path==='')return edit(node);
  if(node.id||!['0','1'].includes(path[0]))throw new RangeError('Unknown split path');
  const left=path[0]==='0';
  return split(node.axis,node.ratio,left?at(node.first,path.slice(1),edit):node.first,
    left?node.second:at(node.second,path.slice(1),edit));
}
export function resizeSplit(root,seam,pixels){
  if(!Number.isFinite(pixels))throw new RangeError('Invalid split position');
  return at(root,seam.path,node=>{
    if(node.id||node.axis!==seam.axis||!Number.isSafeInteger(seam.total))throw new RangeError('Invalid split');
    const k=node.axis==='x'?0:1;
    const lo=minimum(node.first)[k],hi=seam.total-minimum(node.second)[k];
    if(hi<lo)throw new RangeError('Split has no feasible size');
    return split(node.axis,Math.max(lo,Math.min(hi,Math.round(pixels)))/seam.total,node.first,node.second);
  });
}
export function joinPair(root,path,keep){
  return at(root,path,node=>{
    if(node.id||!node.first.id||!node.second.id)throw new RangeError('Select two adjacent panels');
    if(node.first.id===keep)return node.first;
    if(node.second.id===keep)return node.second;
    throw new RangeError('Unknown panel');
  });
}

export function treeFromPanels(p,showTimeline=p.timeline!==null){
  const valid=(value,fallback)=>Number.isFinite(value)&&value>0&&value<100?value/100:fallback;
  const left=showTimeline?split('y',1-valid(p.timeline,64/882),viewport,panel('timeline')):viewport;
  return split('x',valid(p.left,1122/1363),left,
    split('y',valid(p.outliner,160/882),panel('outliner'),panel('properties')));
}

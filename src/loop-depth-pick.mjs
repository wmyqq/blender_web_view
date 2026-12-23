import {Box3, DoubleSide, Matrix4, Ray, Vector3} from 'three'

// Only the editable, unskinned DoubleSide cage uses this path. Drawing,
// polygon selection and cursor placement keep the full Three.js raycast.
const trees=new WeakMap(), minTriangles=512, leafSize=16

// Partition around the median without sorting both halves at each BVH level.
// Triangle IDs break centroid ties; cap passes before falling back to native sort.
function partitionMedian(rows,start,end,middle,data,stride,q){
  const cmp=(a,b)=>data[a*stride+q]-data[b*stride+q]||a-b
  const exchange=(a,b)=>{const old=rows[a];rows[a]=rows[b];rows[b]=old}
  let lo=start,hi=end-1, budget=2*Math.ceil(Math.log2(end-start))
  while(lo<hi&&budget-->0){
    const center=(lo+hi)>>>1
    if(cmp(rows[lo],rows[center])>0)exchange(lo,center)
    if(cmp(rows[center],rows[hi])>0)exchange(center,hi)
    if(cmp(rows[lo],rows[center])>0)exchange(lo,center)
    const pivot=rows[center]
    let l=lo,r=hi
    while(l<=r){
      while(cmp(rows[l],pivot)<0)l++
      while(cmp(rows[r],pivot)>0)r--
      if(l<=r){exchange(l,r);l++;r--}
    }
    if(middle<=r)hi=r
    else if(middle>=l)lo=l
    else return
  }
  if(lo<hi)rows.subarray(lo,hi+1).sort(cmp)
}

function build(pos,idx){
  const n=idx.count/3, stride=9
  const rows=new Uint32Array(n), data=new Float64Array(n*stride)
  // Edit cages use tightly packed, non-normalized positions and scalar indices.
  // Keep accessors for interleaved or normalized attributes.
  const raw=pos.isBufferAttribute&&pos.itemSize===3&&!pos.normalized&&
    (pos.array instanceof Float32Array||pos.array instanceof Float64Array)&&
    idx.isBufferAttribute&&idx.itemSize===1&&!idx.normalized
  const positions=pos.array, indices=idx.array
  for(let t=0;t<n;t++){
    rows[t]=t
    const k=t*3,i=t*stride
    const a=raw?indices[k]:idx.getX(k),b=raw?indices[k+1]:idx.getX(k+1),c=raw?indices[k+2]:idx.getX(k+2)
    const aa=a*3,bb=b*3,cc=c*3
    for(let d=0;d<3;d++){
      const accessor=d===0?'getX':d===1?'getY':'getZ'
      const x=raw?positions[aa+d]:pos[accessor](a)
      const y=raw?positions[bb+d]:pos[accessor](b)
      const z=raw?positions[cc+d]:pos[accessor](c)
      const lo=Math.min(x,y,z),hi=Math.max(x,y,z)
      if(!Number.isFinite(lo)||!Number.isFinite(hi))return null
      const pad=Math.max(1,Math.abs(lo),Math.abs(hi))*1e-12
      data[i+d]=lo-pad;data[i+d+3]=hi+pad;data[i+d+6]=(lo+hi)*.5
    }
  }
  function split(start,end){
    const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity)
    for(let j=start;j<end;j++){
      const i=rows[j]*stride
      lo.x=Math.min(lo.x,data[i]);lo.y=Math.min(lo.y,data[i+1]);lo.z=Math.min(lo.z,data[i+2])
      hi.x=Math.max(hi.x,data[i+3]);hi.y=Math.max(hi.y,data[i+4]);hi.z=Math.max(hi.z,data[i+5])
    }
    const box=new Box3(lo,hi), members=rows.subarray(start,end)
    if(end-start<=leafSize)return {box,ids:members}
    const x=hi.x-lo.x,y=hi.y-lo.y,z=hi.z-lo.z
    const q=6+(x>=y&&x>=z?0:y>=z?1:2)
    const middle=start+((end-start)>>1)
    partitionMedian(rows,start,end,middle,data,stride,q)
    return {box,left:split(start,middle),right:split(middle,end)}
  }
  return split(0,n)
}

export function nearestLoopHit(raycaster,mesh){
  const {geometry:g,material,matrixWorld}=mesh
  const idx=g.index,pos=g.attributes.position
  const stock=()=>raycaster.intersectObject(mesh,false)[0]??null
  if(!pos||!idx||idx.count<minTriangles*3||idx.count%3||material?.side!==DoubleSide||
    mesh.isSkinnedMesh||mesh.isInstancedMesh||g.morphAttributes.position?.length||
    g.drawRange.start!==0||g.drawRange.count<idx.count)return stock()
  const determinant=matrixWorld.determinant()
  if(!Number.isFinite(determinant)||Math.abs(determinant)<1e-12)return stock()
  let entry=trees.get(g)
  if(!entry||entry.idx!==idx||entry.pos!==pos||entry.iv!==idx.version||entry.pv!==pos.version){
    entry={idx,pos,iv:idx.version,pv:pos.version,root:build(pos,idx)}
    trees.set(g,entry)
  }
  if(!entry.root)return stock()
  const ray=new Ray().copy(raycaster.ray).applyMatrix4(new Matrix4().copy(matrixWorld).invert())
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
  let dist=Infinity,offset=Infinity,best=null
  function visit(node){
    if(!ray.intersectsBox(node.box))return
    if(node.left){visit(node.left);visit(node.right);return}
    for(const triangle of node.ids){
      const i=triangle*3
      a.fromBufferAttribute(pos,idx.getX(i));b.fromBufferAttribute(pos,idx.getX(i+1));c.fromBufferAttribute(pos,idx.getX(i+2))
      if(!ray.intersectTriangle(a,b,c,false,hit))continue
      hit.applyMatrix4(matrixWorld)
      const d=hit.distanceTo(raycaster.ray.origin)
      if(d<raycaster.near||d>raycaster.far||d>dist||(d===dist&&i>=offset))continue
      dist=d;offset=i
      if(best)best.copy(hit);else best=hit.clone()
    }
  }
  visit(entry.root)
  return best?{point:best,faceIndex:offset/3}:null
}

export function nearestLoopSurface(raycaster,mesh){
  return nearestLoopHit(raycaster,mesh)?.point??null
}

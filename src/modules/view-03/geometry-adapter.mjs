/** Isolated VIEW-03 adapter for prevalidated Blender model data, without renderer or socket wiring. */
import {BufferAttribute,BufferGeometry,DynamicDrawUsage,Matrix4} from 'three';

const count = n => Number.isSafeInteger(n) && n >= 0;
function check(ok, message, code = 'INVALID_GEOMETRY') {
  if (!ok) throw Object.assign(new TypeError(message),{code});
}

function floats(values,components,name) {
  check(values instanceof Float32Array && values.length % components === 0, `Invalid ${name} layout`);
  check(values.every(Number.isFinite),`${name} must contain finite values`);
}

function uints(values,components,name) {
  check(values instanceof Uint32Array && values.length % components === 0, `Invalid ${name} layout`);
}

function index(values,components,vertices,name) {
  uints(values,components,name);
  check(values.every(value=>value < vertices),`${name} index outside positions`);
}

function ids(input) {
  const {kind,meshId,topologyRev,positionRev}=input;
  const layoutRev=input.layoutRev ?? (kind === 'base' ? topologyRev : undefined);
  check((kind === 'base' || kind === 'evaluated') && typeof meshId === 'string' && meshId.length > 0 &&
    count(topologyRev) && count(positionRev) && count(layoutRev),'Invalid geometry identity or revision');
  return {kind,meshId,topologyRev,layoutRev,positionRev};
}

function validateLayout(layout) {
  check(layout && typeof layout === 'object','Expected a geometry layout');
  const meta=ids(layout);
  floats(layout.positions,3,'positions');
  const vertices=layout.positions.length / 3;
  if (meta.kind === 'base') {
    const {edges,polygonIndices,polygonOffsets}=layout;
    index(edges,2,vertices,'edge');
    index(polygonIndices,1,vertices,'polygon');
    uints(polygonOffsets,1,'polygon offset');
    check(polygonOffsets.length > 0 && polygonOffsets[0] === 0,'Polygon offsets must start at zero');
    for (let i=1; i < polygonOffsets.length; ++i)
      check(polygonOffsets[i] >= polygonOffsets[i-1] + 3 &&
        polygonOffsets[i] <= polygonIndices.length,'Invalid polygon coverage');
    check(polygonOffsets.at(-1) === polygonIndices.length,'Polygon offsets do not cover all corners');
  } else {
    index(layout.triangles,3,vertices,'triangle');
    if (layout.normals !== undefined) {
      floats(layout.normals,3,'normals');
      check(layout.normals.length === layout.positions.length,'Expected one normal per render vertex');
    }
    if (layout.uvs !== undefined) {
      floats(layout.uvs,2,'UVs');
      check(layout.uvs.length / 2 === vertices,'Expected one UV pair per render vertex');
    }
    if (layout.materials !== undefined) {
      uints(layout.materials,1,'material slot');
      check(layout.materials.length === layout.triangles.length / 3,'Expected one material slot per triangle');
    }
  }
  return meta;
}

const dynamic = (array,size) => new BufferAttribute(array,size).setUsage(DynamicDrawUsage);

function materialGroups(geometry,materials) {
  if (!materials?.length) return;
  let start=0;
  for (let i=1; i <= materials.length; ++i) {
    if (i === materials.length || materials[i] !== materials[start]) {
      geometry.addGroup(start * 3,(i-start) * 3,materials[start]);
      start=i;
    }
  }
}

// Accumulate in doubles so valid large float32 positions do not overflow
// while building area-weighted fallback normals. Split render vertices keep
// intentional hard edges separate; supplied native normals are not recomputed.
function recomputeNormals(geometry) {
  const p=geometry.getAttribute('position').array;
  const {array:triangles}=geometry.index;
  const normal=geometry.getAttribute('normal');
  const sums=new Float64Array(p.length);
  for (let i=0; i < triangles.length; i+=3) {
    const a=triangles[i]*3, b=triangles[i+1]*3, c=triangles[i+2]*3;
    const u0=p[b]-p[a], u1=p[b+1]-p[a+1], u2=p[b+2]-p[a+2];
    const v0=p[c]-p[a], v1=p[c+1]-p[a+1], v2=p[c+2]-p[a+2];
    const x=u1*v2-u2*v1, y=u2*v0-u0*v2, z=u0*v1-u1*v0;
    for (let j=i; j < i+3; ++j) {
      const at=triangles[j]*3;
      sums[at]+=x; sums[at+1]+=y; sums[at+2]+=z;
    }
  }
  for (let i=0; i < sums.length; i+=3) {
    const length=Math.hypot(sums[i],sums[i+1],sums[i+2]) || 1;
    normal.array[i]=sums[i]/length;
    normal.array[i+1]=sums[i+1]/length;
    normal.array[i+2]=sums[i+2]/length;
  }
  normal.needsUpdate=true;
}

function refreshBounds(geometry) {
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function makeGeometry(layout,meta) {
  const geometry=new BufferGeometry();
  try {
    geometry.setAttribute('position',dynamic(layout.positions.slice(),3));
    if (meta.kind === 'base') {
      // Edge-indexed edit cage (for LineSegments), not a triangulated surface.
      geometry.setIndex(new BufferAttribute(layout.edges.slice(),1));
    } else {
      geometry.setIndex(new BufferAttribute(layout.triangles.slice(),1));
      geometry.setAttribute('normal',dynamic(layout.normals?.slice() ?? new Float32Array(layout.positions.length),3));
      if (!layout.normals) recomputeNormals(geometry);
      if (layout.uvs) geometry.setAttribute('uv',new BufferAttribute(layout.uvs.slice(),2));
      materialGroups(geometry,layout.materials);
    }
    refreshBounds(geometry);
    return geometry;
  } catch (error) {
    geometry.dispose();
    throw error;
  }
}

/**
 * The adapter solely owns the geometries it creates. Do not share them with
 * a second independently disposed object. If target is supplied, its geometry
 * reference is swapped synchronously before disposal. An existing geometry is
 * borrowed and restored on adapter disposal, never disposed by the adapter.
 */
export function createGeometryAdapter({target}={}) {
  check(target === undefined || (target !== null && typeof target === 'object' && 'geometry' in target),
    'Expected a Three object with a geometry slot');
  const original = target?.geometry;
  let active=null, authoredNormals=false;

  function replace(layout) {
    const meta=validateLayout(layout);
    if (active?.kind === meta.kind && active?.meshId === meta.meshId) {
      check(meta.topologyRev > active.topologyRev || (meta.topologyRev === active.topologyRev &&
        meta.layoutRev > active.layoutRev && meta.positionRev >= active.positionRev),
      'Replacement requires a newer topology or render layout epoch','VERSION_MISMATCH');
    }
    const geometry=makeGeometry(layout,meta);
    const polygons=meta.kind === 'base' ?
      {polygonIndices:layout.polygonIndices.slice(),polygonOffsets:layout.polygonOffsets.slice()} : {};
    const next=Object.freeze({...meta,geometry,...polygons});
    const previous=active;
    if (target) target.geometry=geometry;
    authoredNormals=meta.kind === 'evaluated' && layout.normals !== undefined;
    active=next;
    previous?.geometry.dispose();
    return next;
  }

  function updatePositions(update) {
    check(active && update && update.meshId === active.meshId && update.topologyRev === active.topologyRev &&
      update.layoutRev === active.layoutRev && count(update.positionRev) && update.positionRev > active.positionRev,
    'Update must match visible mesh and layout, with a newer position revision','VERSION_MISMATCH');
    check(Array.isArray(update.ranges) && update.ranges.length > 0,'Expected dirty position ranges');
    const {geometry}=active;
    const position=geometry.getAttribute('position');
    const ranges=update.ranges.map(range=>{
      check(range && count(range.start),'Invalid position range start');
      floats(range.positions,3,'dirty positions');
      check(range.positions.length > 0 && range.start <= position.count &&
        range.positions.length / 3 <= position.count - range.start,'Dirty range lies outside positions');
      return {start:range.start*3,values:range.positions.slice()};
    }).sort((a,b)=>a.start - b.start);
    for (let i=1; i<ranges.length; ++i)
      check(ranges[i].start >= ranges[i-1].start+ranges[i-1].values.length,'Dirty ranges overlap');

    let normals;
    if (authoredNormals || update.normals !== undefined) {
      check(active.kind === 'evaluated' && authoredNormals,'Cannot change the normal source during a position update');
      floats(update.normals,3,'updated authored normals');
      check(update.normals.length === position.array.length,'Authored normals need the complete new normal array');
      normals=update.normals.slice();
    }

    // All input is checked before touching the displayed geometry. Do not
    // discard dirty spans from earlier edits before Three drains them.
    for (const {start,values} of ranges) {
      position.array.set(values,start);
      position.addUpdateRange(start,values.length);
    }
    position.needsUpdate=true;
    if (normals) {
      const normal=geometry.getAttribute('normal');
      normal.array.set(normals);
      normal.addUpdateRange(0,normals.length);
      normal.needsUpdate=true;
    } else if (active.kind === 'evaluated') recomputeNormals(geometry);
    refreshBounds(geometry);
    active=Object.freeze({...active,positionRev:update.positionRev});
    return active;
  }

  function dispose() {
    if (!active) return false;
    const {geometry}=active;
    if (target?.geometry === geometry) target.geometry=original;
    active=null;
    geometry.dispose();
    return true;
  }
  return {replace,updatePositions,getState:()=>active,dispose};
}

/** Apply evaluated Blender world, preserving sign/shear and leaving vertex coordinates local. */
export function applyBlenderWorldMatrix(object, worldColumnMajor) {
  check(object?.isObject3D && worldColumnMajor?.length === 16 &&
    Array.from(worldColumnMajor).every(Number.isFinite),'Expected a finite column-major world matrix');
  check(worldColumnMajor[3] === 0 && worldColumnMajor[7] === 0 &&
    worldColumnMajor[11] === 0 && worldColumnMajor[15] === 1,'Expected an affine Blender world matrix');
  const local=new Matrix4().fromArray(worldColumnMajor);
  if (object.parent) {
    object.parent.updateWorldMatrix(true,false);
    const parentWorld=object.parent.matrixWorld;
    const determinant=parentWorld.determinant();
    check(Number.isFinite(determinant) && determinant !== 0,'Cannot resolve an object under a singular parent');
    local.premultiply(parentWorld.clone().invert());
    check(local.elements.every(Number.isFinite),'Derived local matrix is not finite');
  }
  object.matrix.copy(local);
  object.matrixAutoUpdate=false;
  object.matrixWorldAutoUpdate=true;
  object.matrixWorldNeedsUpdate=true;
  object.updateWorldMatrix(false,true);
  return object;
}

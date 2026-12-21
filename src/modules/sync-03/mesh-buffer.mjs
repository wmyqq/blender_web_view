/**
 * Isolated staging codec, based on development spec §3.3. The packed section
 * names and descriptor shape are local conventions, not a network protocol.
 * Work with immutable transports separately: routing, blob IDs, digest
 * verification, displayed triangles and applying a snapshot are out of scope.
 */
const fields = [
  ['positions','f32',3],
  ['edges','u32',2],
  ['polygonIndices','u32',1],
  ['polygonOffsets','u32',1],
];
const word = 4;
const defaultMaxBytes = 64 * 1024 * 1024;
const counter = n => Number.isSafeInteger(n) && n >= 0;
const scalarUint = n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const own = (x, key) => Object.hasOwn(x,key);

function requireThat(test, code, message) {
  if (!test) throw Object.assign(new TypeError(message), {code});
}

const layout = (test,message) => requireThat(test,'INVALID_LAYOUT',message);
const version = (test,message) => requireThat(test,'VERSION_MISMATCH',message);
const geometry = (test,message) => requireThat(test,'INVALID_MESH',message);

function limit(maxBytes, length) {
  layout(counter(maxBytes) && maxBytes > 0, 'Expected a positive byte limit');
  requireThat(length <= maxBytes, 'BUFFER_LIMIT', 'Mesh blob exceeds the byte limit');
}

function metadata(source) {
  const {meshId,topologyRev,positionRev} = source;
  layout(typeof meshId === 'string' && meshId.length > 0 && meshId.length <= 128 &&
    counter(topologyRev) && counter(positionRev), 'Invalid mesh identity or revision');
  return {meshId,topologyRev,positionRev};
}

function asDataView(buffer) {
  if (buffer instanceof ArrayBuffer) return new DataView(buffer);
  // Interpret offsets relative to this exact span (e.g. Buffer or a view pulled
  // from a larger response). Shared buffers are not immutable input.
  if (ArrayBuffer.isView(buffer) && buffer.buffer instanceof ArrayBuffer)
    return new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength);
  layout(false,'Expected an ArrayBuffer or an ArrayBuffer view');
}

function validateGeometry(definitions, scalar) {
  const vertexCount = definitions.positions.elementCount;
  const cornerCount = definitions.polygonIndices.elementCount;
  for (let i=0; i < vertexCount * 3; ++i)
    geometry(Number.isFinite(scalar('positions',i)), 'Position is not finite');
  for (const [name,length] of [['edges',definitions.edges.elementCount * 2],['polygonIndices',cornerCount]]) {
    for (let i=0; i < length; ++i)
      geometry(scalar(name,i) < vertexCount, `${name} index outside positions`);
  }
  const count = definitions.polygonOffsets.elementCount;
  geometry(count > 0 && scalar('polygonOffsets',0) === 0, 'Polygon offsets must start at zero');
  let previous = 0;
  for (let i=1; i < count; ++i) {
    const next = scalar('polygonOffsets',i);
    geometry(next >= previous + 3 && next <= cornerCount, 'Polygon has fewer than three corners or an invalid offset');
    previous = next;
  }
  geometry(previous === cornerCount, 'Polygon offsets do not cover all corners');
}

function readScalar(view, definitions, name, i) {
  const {byteOffset,type}=definitions[name];
  const offset=byteOffset + i * word;
  return type === 'f32' ? view.getFloat32(offset,true) : view.getUint32(offset,true);
}

/** Encode a base mesh with flat arrays. elementCount counts tuples, not scalar values. */
export function encodeMeshBuffers(mesh, {maxBytes = defaultMaxBytes} = {}) {
  layout(record(mesh),'Expected a mesh object');
  limit(maxBytes,0);
  const meta = metadata(mesh);
  const sections = {};
  let length = 0;
  for (const [name,type,components] of fields) {
    const values = mesh[name];
    layout(Array.isArray(values) || (ArrayBuffer.isView(values) && counter(values.length)),
      `${name} must be a flat numeric array`);
    layout(values.length % components === 0, `Incomplete ${name} element`);
    const byteLength = values.length * word;
    layout(counter(byteLength) && counter(length + byteLength), 'Invalid total byte count');
    sections[name] = {meshId:meta.meshId,topologyRev:meta.topologyRev,type,components,
      elementCount:values.length / components,byteOffset:length,byteLength};
    if (name === 'positions') sections[name].positionRev = meta.positionRev;
    length += byteLength;
  }
  limit(maxBytes,length);
  const buffer = new ArrayBuffer(length);
  const view = new DataView(buffer);
  for (const [name,type,components] of fields) {
    const {byteOffset,elementCount}=sections[name];
    for (let i=0; i < elementCount * components; ++i) {
      const n=mesh[name][i];
      const offset=byteOffset + i * word;
      if (type === 'f32') {
        geometry(typeof n === 'number' && Number.isFinite(Math.fround(n)), 'Position is not a finite float32');
        view.setFloat32(offset,n,true);
      } else {
        geometry(scalarUint(n), `${name} value is not a uint32`);
        view.setUint32(offset,n,true);
      }
    }
  }
  validateGeometry(sections, (name,i)=>readScalar(view,sections,name,i));
  return {...meta,buffer,sections};
}

/** Validate the packet before returning independent, host-endian typed arrays. */
export function decodeMeshBuffers(packet, {expected,maxBytes = defaultMaxBytes} = {}) {
  layout(record(packet) && record(packet.sections), 'Expected a mesh packet with section descriptors');
  const meta=metadata(packet);
  if (expected !== undefined) {
    layout(record(expected),'Expected reference metadata is invalid');
    const approved=metadata(expected);
    version(meta.meshId === approved.meshId && meta.topologyRev === approved.topologyRev &&
      meta.positionRev === approved.positionRev, 'Packet does not match the expected mesh revision');
  }
  const view=asDataView(packet.buffer);
  limit(maxBytes,view.byteLength);
  layout(Object.keys(packet.sections).length === fields.length, 'Unexpected mesh sections');

  const definitions = {};
  for (const [name,type,components] of fields) {
    const section=packet.sections[name];
    layout(own(packet.sections,name) && record(section) && section.type === type &&
      section.components === components && counter(section.elementCount) &&
      counter(section.byteOffset) && section.byteOffset % word === 0 &&
      counter(section.byteLength) && section.byteLength === section.elementCount * components * word &&
      section.byteOffset <= view.byteLength && section.byteLength <= view.byteLength - section.byteOffset,
      `Invalid ${name} layout`);
    version(section.meshId === meta.meshId && section.topologyRev === meta.topologyRev &&
      (name !== 'positions' || section.positionRev === meta.positionRev),
      `${name} belongs to a different mesh revision`);
    definitions[name] = section;
  }
  const ranges = Object.values(definitions).sort((a,b)=>a.byteOffset - b.byteOffset || a.byteLength - b.byteLength);
  let consumed = 0;
  for (const {byteOffset,byteLength} of ranges) {
    layout(byteOffset === consumed,'Mesh sections have gaps or overlap');
    consumed += byteLength;
  }
  layout(consumed === view.byteLength,'Unexpected trailing mesh bytes');

  const scalar=(name,i)=>readScalar(view,definitions,name,i);
  validateGeometry(definitions,scalar);
  const decoded={...meta};
  for (const [name,type,components] of fields) {
    const Type = type === 'f32' ? Float32Array : Uint32Array;
    const values = new Type(definitions[name].elementCount * components);
    for (let i=0; i < values.length; ++i) values[i]=scalar(name,i);
    decoded[name]=values;
  }
  return decoded;
}

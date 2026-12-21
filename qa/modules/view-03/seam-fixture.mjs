import {encodeMeshBuffers, decodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';

export const MESH_ID = 'view03-strip';
export const TOPOLOGY = 7;
export const QUADS = [[0, 2, 3, 1], [2, 4, 5, 3], [4, 6, 7, 5]];

export function cage(positionRev, z = 0) {
  const authority = {meshId: MESH_ID, topologyRev: TOPOLOGY, positionRev};
  const positions = [0, 0, z, 0, 1, 0, 1, 0, 0, 1, 1, 0, 2, 0, 0, 2, 1, 0, 3, 0, 0, 3, 1, 0];
  const edges = [0, 1, 0, 2, 1, 3, 2, 3, 2, 4, 3, 5, 4, 5, 4, 6, 5, 7, 6, 7];
  const encoded = encodeMeshBuffers({
    ...authority, positions, edges, polygonIndices: QUADS.flat(), polygonOffsets: [0, 4, 8, 12],
  });
  return decodeMeshBuffers(encoded, {expected: authority});
}

// Shift U on each quad after the selected seam. This creates two extra
// display vertices at either column, with unchanged base and display counts.
export function splitDisplay(base, seamColumn, layoutRev) {
  const positions = [], uv = [], triangles = [], displayToCage = [], slots = [];
  const seen = new Map();
  for (const [face, quad] of QUADS.entries()) {
    const uOffset = face >= seamColumn ? 0.125 : 0;
    const corner = quad.map(source => {
      const [x, y, z] = base.positions.subarray(source*3, source*3 + 3);
      const u = x / 4 + uOffset;
      const key = `${source}:${u}:${y}`;
      if (!seen.has(key)) {
        seen.set(key, displayToCage.length);
        positions.push(x, y, z);
        uv.push(u, y);
        displayToCage.push(source);
      }
      return seen.get(key);
    });
    const [a, b, c, d] = corner;
    triangles.push(a, b, c, a, c, d);
    slots.push(...(face === 0 ? [2, 2] : [5, 5]));
  }
  return {
    displayToCage: Uint32Array.from(displayToCage),
    layout: {
      kind: 'evaluated', meshId: base.meshId, topologyRev: base.topologyRev,
      positionRev: base.positionRev, layoutRev, positions: Float32Array.from(positions),
      triangles: Uint32Array.from(triangles), uvs: Float32Array.from(uv), materials: Uint32Array.from(slots),
    },
  };
}

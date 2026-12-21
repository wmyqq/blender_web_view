// Blender's nominal Mirror distance drag range is 0–1. A loaded value
// above 1 extends the soft ceiling to the next inclusive 1/2/5 step.
// Blender Link's separate hard limit is 100.
const ceilings = [1, 2, 5, 10, 20, 50, 100];

/** Compute once at drag start; do not recompute from in-flight values. */
export function mirrorDistanceDragMax(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 1;
  return ceilings.find(ceiling => value <= ceiling) ?? 100;
}

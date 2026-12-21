// Draft-only numeric input. Preserve untouched native precision.
const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const positiveZero = value => value === 0 ? 0 : value;

export function parseNumberText(raw, { min = -Infinity, max = Infinity, integer = false } = {}) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!DECIMAL.test(text)) return { ok: false, reason: 'syntax' };
  const value = Number(text);
  if (!Number.isFinite(value) || !(value >= min && value <= max)) return { ok: false, reason: 'range' };
  if (integer && !Number.isInteger(value)) return { ok: false, reason: 'integer' };
  return { ok: true, value: positiveZero(value) };
}

// Compute with shortest round-trippable decimal operands instead of
// rounding to a fixed display precision, which could erase native values.
function decimalParts(value) {
  const [significand, exponent = '0'] = String(value).split('e');
  const dot = significand.indexOf('.');
  const digits = dot === -1 ? 0 : significand.length - dot - 1;
  return [BigInt(significand.replace('.', '')), Number(exponent) - digits];
}
function decimalSum(base, units) {
  if (units === 0) return base;
  if (base === 0) return units;
  if (Number.isInteger(base) && Number.isInteger(units)) return base + units;
  const [a, aPower] = decimalParts(base);
  const [b, bPower] = decimalParts(units);
  const power = Math.min(aPower, bPower);
  const sum = a * 10n ** BigInt(aPower - power) + b * 10n ** BigInt(bPower - power);
  return Number(String(sum) + 'e' + power);
}

export function dragNumber(base, units, { min = -Infinity, max = Infinity, integer = false } = {}) {
  if (!Number.isFinite(base) || !Number.isFinite(units)) throw new TypeError('Drag base and delta must be finite numbers');
  const lo = Math.max(-Number.MAX_VALUE, integer ? Math.ceil(min) : min);
  const hi = Math.min(Number.MAX_VALUE, integer ? Math.floor(max) : max);
  if (!(lo <= hi)) throw new RangeError('No representable value in drag range');
  const sum = decimalSum(base, units);
  return positiveZero(Math.min(hi, Math.max(lo, integer ? Math.round(sum) : sum)));
}

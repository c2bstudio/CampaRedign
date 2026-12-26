export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ramp = (v, a, b) => ease((v - a) / (b - a));

/** Signed shortest distance from item i to a (fractional) position on a ring of n items. */
export const ringSlot = (i, pos, n) => {
  const d = (((i - pos) % n) + n) % n;
  return d > n / 2 ? d - n : d;
};

/** Interpolate pose keys [{at, ...numbers}], sorted by `at`. Holds the ends. */
export function samplePose(keys, at) {
  if (at <= keys[0].at) return { ...keys[0] };
  const last = keys[keys.length - 1];
  if (at >= last.at) return { ...last };
  const i = keys.findIndex((k) => k.at > at);
  const a = keys[i - 1], b = keys[i];
  const t = ease((at - a.at) / (b.at - a.at));
  return Object.fromEntries(Object.keys(a).map((k) => [k, lerp(a[k], b[k], t)]));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { flavours } from '../src/data/flavours.js';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const f of flavours) test(`${f.name}: text passes AA on every backdrop colour and button`, () => {
  for (const k of ['deep', 'mid', 'glow']) assert.ok(ratio(f.ink, f[k]) >= 4.5, `ink on ${k}: ${ratio(f.ink, f[k]).toFixed(2)}`);
});

test('white button text passes AA on both ends of the brand sweep', () => {
  for (const c of ['#d9161e', '#5b1687']) assert.ok(ratio('#ffffff', c) >= 4.5, `${c}: ${ratio('#ffffff', c).toFixed(2)}`);
});

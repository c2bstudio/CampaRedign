import art from '../data/artwork.json';
import * as THREE from 'three';

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function canvas(w, h, read = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: read })];
}
export function texture(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Grey height canvas -> tangent-space normal map. */
export function normalFrom(c, strength) {
  const { width: w, height: h } = c;
  const src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const [out, g] = canvas(w, h);
  const img = g.createImageData(w, h);
  const px = img.data, k = strength / 255;
  for (let y = 0; y < h; y++) {
    const row = y * w, above = ((y + h - 1) % h) * w, below = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const dx = (src[(row + (x + w - 1) % w) * 4] - src[(row + (x + 1) % w) * 4]) * k;
      const dy = (src[(below + x) * 4] - src[(above + x) * 4]) * k;
      const l = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), i = (row + x) * 4;
      px[i] = dx * l + 127.5; px[i + 1] = dy * l + 127.5; px[i + 2] = l + 127.5; px[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = texture(out, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Fine condensation: thousands of beads plus a few runs, as a height map. */
export function condensation() {
  const [c, g] = canvas(1024, 1024, true), r = rng(7); // read back at once, so it stays off the GPU
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  const bead = (x, y, s, sy = 1) => {
    g.save(); g.translate(x, y); g.scale(1, sy);
    const k = g.createRadialGradient(0, 0, 0, 0, 0, s);
    k.addColorStop(0, '#fff'); k.addColorStop(0.55, '#ccc'); k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); g.restore();
  };
  for (let i = 0; i < 2600; i++) bead(r() * 1024, r() * 1024, 1.5 + r() ** 4 * 9);
  for (let i = 0; i < 14; i++) { const x = r() * 1024, y = r() * 800; bead(x, y, 5, 9 + r() * 8); bead(x, y + 60, 8, 1.3); }
  return normalFrom(c, 2.2);
}

export function citrus(f, size = 1024) {
  const [c, g] = canvas(size, size), r = rng(21), R = size / 2, N = 10;
  g.translate(R, R);
  g.fillStyle = f.rind; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.fillStyle = f.pith; g.beginPath(); g.arc(0, 0, R * 0.93, 0, 7); g.fill();
  for (let i = 0; i < N; i++) {
    g.save(); g.rotate((i / N) * Math.PI * 2 + (r() - 0.5) * 0.05);
    const a = Math.PI / N * 0.9, o = R * (0.84 + r() * 0.02), n = R * 0.09;
    g.beginPath();
    g.moveTo(n, 0);
    g.lineTo(Math.cos(a) * o * 0.93, Math.sin(a) * o * 0.93);
    g.quadraticCurveTo(Math.cos(a) * o * 1.02, Math.sin(a) * o * 0.95, Math.cos(a * 0.7) * o, Math.sin(a * 0.7) * o);
    g.arc(0, 0, o, a * 0.7, -a * 0.7, true);
    g.quadraticCurveTo(Math.cos(a) * o * 1.02, -Math.sin(a) * o * 0.95, Math.cos(a) * o * 0.93, -Math.sin(a) * o * 0.93);
    g.closePath(); g.clip();
    const k = g.createRadialGradient(0, 0, n, 0, 0, o);
    k.addColorStop(0, f.core); k.addColorStop(0.45, f.flesh); k.addColorStop(1, f.flesh);
    g.fillStyle = k; g.fillRect(0, -R, R, R * 2);
    // Juice sacs: teardrops pointing at the core, light and dark for depth
    for (let j = 0; j < 190; j++) {
      const d = n + r() ** 0.7 * (o - n), t = (r() - 0.5) * 2 * a, len = R * (0.05 + r() * 0.11), w = R * (0.009 + r() * 0.014);
      g.save(); g.rotate(t); g.translate(d, 0);
      g.globalAlpha = 0.12 + r() * 0.25;
      g.fillStyle = r() > 0.45 ? '#fff' : f.rind;
      g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -w * 1.6, len * 0.4, 0); g.quadraticCurveTo(0, w * 1.6, -len, 0); g.fill();
      g.restore();
    }
    g.restore();
  }
  g.fillStyle = f.pith; g.beginPath(); g.arc(0, 0, R * 0.075, 0, 7); g.fill();
  return c;
}

export function leaf() {
  const [c, g] = canvas(256, 512);
  const k = g.createLinearGradient(0, 0, 256, 0);
  k.addColorStop(0, '#17602a'); k.addColorStop(0.5, '#2f8f38'); k.addColorStop(1, '#0f4a20');
  g.fillStyle = k; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = 'rgba(205,235,150,.55)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.stroke();
  g.lineWidth = 2;
  for (let y = 40; y < 520; y += 38) for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 60, y - 20, 128 + s * 125, y - 70); g.stroke();
  }
  return texture(c);
}

/** Out-of-focus copy: shrinking then letting the GPU stretch it is a free blur. */
export function blurred(src, px = 40) {
  const [c, g] = canvas(px, px);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, px * 0.14, px * 0.14, px * 0.72, px * 0.72);
  return texture(c);
}

export function softDot() {
  const [c, g] = canvas(128, 128);
  const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 128, 128);
  return texture(c);
}

export function bubble() {
  const [c, g] = canvas(128, 128);
  const k = g.createRadialGradient(64, 64, 30, 64, 64, 60);
  k.addColorStop(0, 'rgba(255,255,255,.04)'); k.addColorStop(0.8, 'rgba(255,255,255,.22)'); k.addColorStop(0.95, 'rgba(255,255,255,.8)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(44, 40, 10, 6, -0.7, 0, 7); g.fill();
  return texture(c);
}

const SANS = '"Montserrat Variable"', BRUSH = 'Boogaloo';
const shape = Object.fromEntries(Object.entries(art).map(([k, d]) => [k, new Path2D(d)]));

/** Set a line of text to an exact width, so it lands where the real pack has it. */
function fit(g, text, cx, y, width, font) {
  g.font = font.replace('$', 100);
  g.font = font.replace('$', (100 * width) / g.measureText(text).width);
  g.textAlign = 'center'; g.fillText(text, cx, y);
}

function logo(g, sweep) {
  const k = g.createLinearGradient(960, 1080, 2080, 420);
  sweep.forEach((c, i) => k.addColorStop(i / (sweep.length - 1), c));
  g.fillStyle = k; g.fill(shape.swoosh);
  g.fillStyle = '#fff'; g.fill(shape.letters, 'evenodd');
}

/** The retail can, redrawn: artwork traced from pack photos, front centred on u = 0.5 (x = 1536). */
export function label(f, W) {
  const H = Math.round(W * 0.5625), [c, g] = canvas(W, H), w = 3072, h = 1728;
  g.scale(W / w, W / w);
  g.fillStyle = f.can; g.fillRect(0, 0, w, h);

  if (f.id === 'powerup') {
    for (const x of [0, 1536, 3072]) {
      const k = g.createRadialGradient(x, 1100, 60, x, 1100, 1050);
      k.addColorStop(0, '#4db4e8'); k.addColorStop(0.5, '#3a7cc6'); k.addColorStop(1, 'rgba(47,92,178,0)');
      g.fillStyle = k; g.fillRect(x - 768, 0, 1536, h);
    }
    const heat = g.createLinearGradient(0, 200, 0, 1650);
    heat.addColorStop(0, '#e01f3d'); heat.addColorStop(0.45, '#8f2a91'); heat.addColorStop(0.7, '#ed1c24'); heat.addColorStop(1, '#a5238a');
    for (const x of [-1536, 0, 1536]) {
      g.save(); g.translate(1536 + x, 1050); g.scale(-0.92, 0.86); g.rotate(0.35); g.translate(-1536, -1050);
      g.fillStyle = '#63c3ee'; g.globalAlpha = 0.75; g.fill(shape.pBolts); g.restore();
      g.save(); g.translate(x, 0); g.fillStyle = heat; g.fill(shape.pBolts); g.restore();
    }
    g.fillStyle = '#20296b'; g.fill(shape.pPlate);
    g.fillStyle = '#fff'; g.fill(shape.pWhite, 'evenodd');
    // The red arrow lives inside the U, so it goes on again above the white
    g.save(); g.clip(shape.pPlate); g.fillStyle = heat; g.fill(shape.pBolts); g.restore();
    g.save(); g.translate(1195, 590); g.rotate(0.24); g.scale(0.42, 0.42); g.translate(-1530, -795);
    logo(g, ['#ed1c24', '#dc1f45', '#b3266f']); g.restore();
  } else {
    g.save(); g.translate(0, f.id === 'zero' ? 0 : 30); logo(g, f.sweep); g.restore();
    const ink = f.id === 'zero' ? '#17151a' : '#fff';
    g.fillStyle = ink;
    fit(g, 'CELEBRATING', 1526, 392, 368, `400 $px ${SANS}`);
    fit(g, '50+ YEARS', 1526, 452, 312, `700 $px ${SANS}`);
    fit(g, 'TM', 1980, 440, 88, `600 $px ${SANS}`);
    if (f.id === 'zero') {
      fit(g, 'COLA', 1526, 1256, 222, `700 $px ${SANS}`);
      fit(g, 'ZERO', 1526, 1406, 320, `900 $px ${SANS}`);
      fit(g, 'SUGAR', 1526, 1468, 216, `500 $px ${SANS}`);
      g.fillStyle = f.can; for (const x of [1398, 1480, 1570, 1652]) g.fillRect(x, 1310, 8, 100); // stencil cuts
    } else {
      fit(g, f.id.toUpperCase(), 1532, 1352, f.id === 'cola' ? 318 : 455, `700 $px ${SANS}`);
      if (f.id !== 'cola') fit(g, 'FLAVOURED', 1532, 1430, 450, `700 $px ${SANS}`);
    }
  }

  // Side strip, reading up the can as on the pack
  g.save(); g.translate(2440, 860); g.rotate(-Math.PI / 2);
  const k = g.createLinearGradient(-430, 0, 430, 0); k.addColorStop(0, '#ed1c24'); k.addColorStop(1, 'rgba(237,28,36,0)');
  g.fillStyle = k; g.beginPath(); g.roundRect(-430, -100, 860, 110, 12); g.fill();
  g.fillStyle = '#fff'; fit(g, 'REFRESH WITH THE', -80, -20, 600, `700 $px ${SANS}`);
  g.lineJoin = 'round'; g.strokeStyle = '#d9161e'; g.lineWidth = 26;
  g.font = `italic 400 132px ${BRUSH}`; g.textAlign = 'center';
  g.strokeText('GREAT INDIAN TASTE', 0, 118); g.fillText('GREAT INDIAN TASTE', 0, 118);
  g.restore();

  // The legal panel is replaced on purpose: licence marks and barcodes do not belong on a mock-up
  g.save(); g.translate(2680, 420); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 360, 470, 16); g.fill();
  g.fillStyle = '#2c0f45'; g.textAlign = 'left'; g.font = `800 44px ${SANS}`; g.fillText('Concept', 32, 74);
  g.font = `500 31px ${SANS}`;
  ['Redrawn for a private', 'website pitch by', 'C2B Studio. Not a', 'product label.'].forEach((t, i) => g.fillText(t, 32, 136 + i * 44));
  g.font = `700 36px ${SANS}`; g.fillText('185 ml', 32, 410);
  g.restore();

  const t = texture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

export function wordmark() {
  const [c, g] = canvas(2048, 1100);
  g.translate(1024, 550); g.rotate(0.38); g.scale(2.02, 2.02); g.translate(-1604, -808);
  g.fillStyle = '#fff'; g.fill(shape.letters, 'evenodd');
  return texture(c);
}

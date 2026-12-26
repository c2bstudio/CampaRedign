import * as THREE from 'three';
import { condensation, label, wordmark } from './textures.js';
import { createCans } from './can.js';
import { createBackdrop } from './backdrop.js';
import { createProps, createSea, createFizz, studio } from './props.js';
import { createRuns, createWater } from './water.js';
import { clamp, lerp, ramp, ringSlot, samplePose } from '../lib/motion.js';

const WHITE = new THREE.Color('#fff');
const HALF = 3; // world units from centre to top of frame at the can

/** Builds the 3D world. `view` is read every frame: { y, vh, marks, active, still }. Throws when WebGL is missing. */
export function createScene(el, flavours, view) {
  const low = matchMedia('(pointer: coarse), (max-width: 767px)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // the logs block loading for seconds
  let dpr = Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.transmissionResolutionScale = 0.45;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.z = HALF / Math.tan((14 * Math.PI) / 180);
  scene.environment = studio(renderer);

  const key = new THREE.DirectionalLight('#fff4e4', 2.2); key.position.set(-4, 6, 7);
  const rim = new THREE.DirectionalLight('#ffffff', 3); rim.position.set(5, 9, -4);
  scene.add(key, rim);

  // At its largest the label is about 0.76 of the screen high. The small size has 1152 rows, so use it wherever that is sharp enough.
  const labelWidth = low || innerHeight * dpr * 0.76 <= 1152 ? 2048 : 3072;
  const back = createBackdrop();
  const cans = createCans(flavours, flavours.map((f) => label(f, labelWidth)), condensation(), low);
  const { sets: props, pile } = createProps(flavours, low);
  const water = createWater(flavours, low), runs = createRuns(low), sea = createSea(), fizz = createFizz(low ? 24 : 50);
  const word = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 5.05), new THREE.MeshBasicMaterial({ map: wordmark(), transparent: true, depthWrite: false, toneMapped: false }));
  word.position.z = -2.4;
  scene.add(back.mesh, word, ...cans, ...props, pile, sea.mesh, fizz.pts);
  cans.forEach((c, i) => c.add(water[i].group)); // each can carries its own water

  const tone = flavours.map((f) => ['deep', 'mid', 'glow', 'liquid', 'word'].map((k) => new THREE.Color(f[k])));
  let aspect = 1, pos = view.active, spin = 0, spinV = 0, seaY = -9, front = -1, warmed = false;
  const ready = flavours.map(() => 0); // 0 to 1: fruit grows in once its shaders are there
  const look = { x: 0, y: 0 };

  function resize() {
    const w = innerWidth, h = el.clientHeight || innerHeight;
    aspect = w / h;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = aspect; camera.updateProjectionMatrix();
  }

  function frame(dt, t) {
    const { y, vh, marks, still } = view;
    const portrait = aspect <= 0.8;
    const wide = clamp((aspect - 0.5) / 1.1), n = flavours.length;
    // Glide to the chosen flavour the short way round the ring
    const target = pos + ringSlot(view.active, pos, n);
    pos = still ? view.active : lerp(pos, target, 1 - Math.exp(-dt * 5.5));

    spin += spinV * dt; spinV *= Math.exp(-dt * 2.2);
    const S = lerp(0.74, 1.12, wide), X = lerp(0.46, 1, wide), up = lerp(0.55, 0, wide);

    // Scroll timeline, in pixels
    const { drop, story, buy } = marks;
    const peek = -2.55 * S - 0.75;
    const keys = [
      { at: 0, x: 0, y: 0.12 + up, s: S, rx: 0.1, ry: -0.22, rz: -0.17 },
      { at: vh * 0.55, x: 0, y: -0.2, s: S * 1.12, rx: 1.35, ry: 0.5, rz: 0.1 },
      { at: vh * 0.95, x: 0, y: -7, s: S, rx: 2.4, ry: 1, rz: 0 },
      { at: drop + vh * 0.05, x: 0, y: -7, s: S * 1.2, rx: 0.3, ry: -3, rz: 0 },
      { at: drop + vh * 0.55, x: 0, y: peek, s: S * 1.2, rx: 0.3, ry: -1.6, rz: 0 },
      { at: story - vh * 0.75, x: 0, y: peek, s: S * 1.2, rx: 0.3, ry: 4.4, rz: 0 },
      { at: story, x: portrait ? 0 : lerp(1.2, 2.5, wide), y: portrait ? 1.32 : 0, s: portrait ? 0.5 : lerp(0.5, 1.08, wide), rx: 0.12, ry: 6.8, rz: -0.2 },
      { at: buy, x: 0, y: portrait ? 0.58 : 0.12, s: portrait ? 0.31 : 0.68 * Math.min(1, aspect / 1.5), rx: 0.04, ry: 12.5, rz: 0 },
    ];
    const clock = still ? 6.4 : t;
    look.x = still ? 0 : lerp(look.x, view.px || 0, 1 - Math.exp(-dt * 3)); look.y = still ? 0 : lerp(look.y, view.py || 0, 1 - Math.exp(-dt * 3));
    camera.position.set(look.x * 0.55, -look.y * 0.3, HALF / Math.tan((14 * Math.PI) / 180)); camera.lookAt(0, 0, 0);

    const p = samplePose(keys, still ? (y < drop ? 0 : y < story - vh / 2 ? story - vh * 0.75 : y < buy - vh / 2 ? story : buy) : y);

    const arc = still ? +(y > drop - vh / 2 && y < story - vh / 2) : ramp(y, vh * 0.55, drop + vh * 0.25);
    const floor = still ? 0 : clamp((y - (story - vh)) / vh);
    const line = ramp(y, story + vh * 0.25, buy);
    const calm = still ? 0 : 1;
    const away = arc * (1 - ramp(y, story - vh * 0.6, story));
    const lift = (Math.max(0, y - buy) / vh) * HALF * 2; // past the last scene, the world scrolls with the page
    const tell = ramp(y, story - vh * 0.8, story - vh * 0.1) * (1 - line);

    // Colour is blended by nearness on the ring
    const u = back.u, w = flavours.map((_, i) => clamp(1 - Math.abs(ringSlot(i, pos, n))));
    [u.uDeep, u.uMid, u.uGlow].forEach((c, k) => { c.value.setRGB(0, 0, 0); tone.forEach((q, i) => { c.value.r += q[k].r * w[i]; c.value.g += q[k].g * w[i]; c.value.b += q[k].b * w[i]; }); });
    const liquid = sea.mat.color.setRGB(0, 0, 0); tone.forEach((q, i) => { liquid.r += q[3].r * w[i]; liquid.g += q[3].g * w[i]; liquid.b += q[3].b * w[i]; });
    const mixed = (k, out) => { out.setRGB(0, 0, 0); tone.forEach((q, i) => { out.r += q[k].r * w[i]; out.g += q[k].g * w[i]; out.b += q[k].b * w[i]; }); return out; };
    u.uTime.value = t * calm; u.uAspect.value = aspect; u.uArc.value = floor >= 1 ? 0 : arc; u.uFloor.value = floor >= 1 ? 0 : floor;
    u.uCenter.value.set(0.5 + p.x / (HALF * 2 * aspect), 0.56);

    const bob = Math.sin(t * 1.1) * 0.05 * calm * (1 - arc * (1 - floor));
    cans.forEach((c, i) => {
      const slot = ringSlot(i, pos, n), order = portrait ? (i < 3 ? i - 1 : i - 3.5) * 0.88 : (i - (n - 1) / 2) * 1.78 * Math.min(1, aspect / 1.5);
      const shelf = portrait ? (i < 3 ? 0.62 : -0.62) * line : 0; // three over two on a phone
      // The can in front glides to its place; the others rise straight up into theirs
      const rest = Math.abs(slot) > 0.5 ? ramp(line, 0, 0.05) : line;
      const x = lerp(p.x + slot * 7.5 * X, order, rest);
      c.visible = (Math.abs(slot) < 0.98 && Math.abs(p.y) < 6.5) || line > 0.01;
      const stagger = Math.abs(slot) > 0.5 ? (1 - ramp(line, 0.3, 1)) * -6.5 : 0;
      c.position.set(x, p.y + bob + shelf + stagger * ramp(line, 0, 0.02) + lift, lerp(0, -Math.abs(slot) * 1.5, 1 - line));
      c.scale.setScalar(p.s);
      c.rotation.set(p.rx, p.ry + spin + slot * 2.6 * (1 - line) - order * 0.07 * line, p.rz + slot * 0.25 * (1 - line), 'XZY');
      water[i].tick(c, clock, still ? 0 : dt, (1 - clamp(away * 1.6)) * lerp(1, 0.75, line));
      const beads = c.getObjectByName('beads'); if (beads) beads.visible = Math.abs(slot) < 0.5;
    });

    // Loose drops run down whichever can is in front
    const lead = w.indexOf(Math.max(...w));
    if (lead !== front) { cans[lead].add(runs.mesh); front = lead; }
    runs.tick(clock);

    // Fruit and ice burst away while the ice wall is up, and drift back in for the story
    props.forEach((g, i) => {
      const near = w[i], k = 1 + away * 1.5 + (1 - near) * 0.9;
      g.visible = near > 0.02 && away < 0.98 && ready[i] > 0;
      if (ready[i] > 0) ready[i] = still ? 1 : Math.min(1, ready[i] + dt * 2);
      if (!g.visible) return;
      for (const m of g.children) {
        const d = m.userData, depth = 1 + d.z * 0.12;
        const sx = X * lerp(1, d.z < 0 ? 1.12 : 1.05, wide);
        m.position.set(d.x * k * sx + Math.cos(t * 0.7 + d.y * 4) * 0.09 * calm, d.y * k * lerp(1.12, 1, wide) + Math.sin(t * 1.1 + d.x * 3) * 0.15 * calm + (y < story - vh ? (y / vh) * 1.6 * depth * calm : 0) + lift, d.z);
        if (!m.isSprite) m.rotation.set(d.rx + (d.fruit ? Math.sin(t * 0.7 + d.y) * 0.3 : t * 0.28) * calm, d.ry + (d.fruit ? Math.sin(t * 0.5 + d.x) * 0.55 : t * 0.2) * calm + (d.fruit ? 0 : (y / vh) * 0.5 * calm) + (1 - near) * 2, d.rz + Math.sin(t * 0.6 + d.x) * 0.25 * calm);
        m.scale.setScalar(d.s * lerp(0.62, 1, wide) * near * ready[i] * (1 - line) * (d.x < 0.5 || portrait ? 1 - tell : 1) * (portrait && d.y < -1.2 ? 0 : 1));
      }
    });

    pile.visible = arc > 0.4 && floor < 1;
    pile.position.y = lerp(-3, 0, ramp(arc, 0.4, 1)) - floor * 4;
    pile.scale.x = lerp(0.5, 1, wide);

    seaY = lerp(-2.62, -6, Math.max(away * 1.4, 0));
    sea.mesh.position.set(0, seaY + lift, -1.4); sea.mesh.visible = seaY > -4.5; sea.time.value = t * calm;
    fizz.pts.visible = away < 0.9; if (!still) fizz.tick(dt, t);

    const fade = clamp(1 - y / (vh * 0.5));
    word.visible = fade > 0.01;
    word.material.opacity = 0.92 * fade; mixed(4, word.material.color);
    word.scale.setScalar(Math.min(1.02, aspect * 0.72) * lerp(1, 0.94, wide)); word.position.y = lerp(0.42, 0.78, wide) + up * 1.1 + (y / vh) * 1.2;

    renderer.render(scene, camera);
  }

  // Adaptive resolution: two slow stretches in a row cost sharpness, never smoothness
  let slow = 0, acc = 0, count = 0;
  function budget(ms) {
    if (!warmed) return;
    acc += ms; if (++count < 45) return;
    slow = acc / count > 26 ? slow + 1 : 0; acc = count = 0;
    if (slow >= 2 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.78); slow = 0; resize(); }
  }
  /** Compiles each material in `objects` once, side by side where the browser can. */
  function compile(objects) {
    const seen = new Set(), meshes = [];
    for (const top of objects) top.traverse((o) => {
      const mats = [o.material || []].flat();
      if (mats.some((m) => !seen.has(m))) meshes.push(o);
      mats.forEach((m) => seen.add(m));
    });
    const all = (list) => list.map((o) => renderer.compileAsync(o, camera, scene));
    // What shows through water and ice is drawn off screen first, with its own shaders. Only solid things are in that pass.
    const solid = low ? [] : meshes.filter((o) => [o.material].flat().every((m) => !m.transparent && !m.transmission));
    const off = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(off); const through = all(solid);
    renderer.setRenderTarget(null);
    return Promise.all([...through, ...all(meshes)]).finally(() => off.dispose());
  }
  /** Behind the loader: only what the first screen shows. */
  async function warm() {
    const i = view.active;
    await compile([back.mesh, word, sea.mesh, fizz.pts, runs.mesh, cans[i], props[i]]);
    ready[i] = 1;
    frame(0, 0);
  }
  /** After the page has opened: the other flavours, one texture at a time so scrolling stays smooth. */
  async function warmRest(onReady) {
    try {
      await compile([...props, ...cans, pile]);
    } finally {
      ready.forEach((v, i) => { ready[i] = v || 0.01; }); // on failure they compile when first shown
      onReady();
    }
    const maps = new Set();
    scene.traverse((o) => [o.material || []].flat().forEach((m) => Object.values(m).forEach((t) => t?.isTexture && maps.add(t))));
    for (const t of maps) { await new Promise((done) => setTimeout(done, 150)); renderer.initTexture(t); }
    warmed = true;
  }
  resize();
  return { frame, resize, budget, nudge: (v) => { spinV = clamp(spinV + v, -14, 14); }, warm, warmRest };
}

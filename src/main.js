import '@fontsource/boogaloo/latin-400.css';
import '@fontsource-variable/saira/wdth-italic.css';
import '@fontsource-variable/montserrat/wght.css';
import './styles/index.css';
import { flavours } from './data/flavours.js';
import { clamp } from './lib/motion.js';
import { createPicker } from './ui/picker.js';
import { initStockForm } from './ui/stock-form.js';

const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const view = { y: 0, vh: innerHeight, marks: { drop: 1, story: 2, buy: 3 }, active: 0, still: reduce.matches };
let world = null, dirty = true;

const choose = createPicker(flavours, (i) => { view.active = i; dirty = true; });
initStockForm();

/* ---------- Scroll ---------- */
const cards = [...document.querySelectorAll('.cards li')];
function measure() {
  const top = (s) => $(s).getBoundingClientRect().top + scrollY;
  view.vh = $('.hero').offsetHeight;
  view.marks = { drop: top('#drop'), story: top('#story'), buy: top('#buy') };
  world?.resize();
  onScroll();
}
function onScroll() {
  view.y = scrollY; dirty = true;
  const { drop, story } = view.marks, vh = view.vh;
  document.body.classList.toggle('past', view.y > view.marks.buy + 60);
  if (view.still) return;
  // The last title waits until the cans have found their places
  $('#buy-title').style.opacity = clamp((view.y - view.marks.buy + vh * 0.3) / (vh * 0.2));
  const p = (view.y - drop) / (story - vh - drop);
  const title = $('#drop-title');
  const out = clamp((p - 0.18) / 0.08), inn = clamp((p - 0.01) / 0.06);
  title.style.opacity = inn * (1 - out);
  title.style.transform = `translateY(${(1 - inn) * 40 - out * 60}px)`;
  // Cards swing over the can on one big wheel
  cards.forEach((c, i) => {
    const a = (i - (p - 0.4) / 0.23) * 30;
    c.style.transform = `translateX(-50%) rotate(${a}deg)`;
    c.style.opacity = clamp(2.1 - Math.abs(a) / 13);
    c.style.visibility = Math.abs(a) > 34 ? 'hidden' : 'visible';
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', measure);
function setStill(on) {
  view.still = on; root.classList.toggle('still', on);
  for (const n of [...cards, $('#drop-title'), $('#buy-title')]) n.removeAttribute('style');
}
function goFlat() { root.classList.add('flat'); setStill(true); }
reduce.addEventListener('change', () => { setStill(reduce.matches || root.classList.contains('flat')); measure(); });

/* ---------- Drag to spin ---------- */
let drag = null;
addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button,input,label')) drag = e.clientX; });
addEventListener('pointermove', (e) => { if (drag !== null) { world?.nudge((e.clientX - drag) * 0.05); drag = e.clientX; dirty = true; } });
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { drag = null; });

addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { view.px = (e.clientX / innerWidth) * 2 - 1; view.py = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });

/* ---------- Start ---------- */
root.classList.toggle('still', view.still);
choose(0);
const loader = $('#loader'), fill = $('#loader-fill');
const step = (v) => { fill.style.transform = `scaleX(${v})`; return new Promise((r) => setTimeout(r, 30)); };

async function start() {
  loader.hidden = false;
  const code = import('./scene/scene.js'); // fetched alongside the fonts
  code.catch(() => {}); // reported below
  await step(0.15);
  // Labels are drawn on a canvas, so the fonts have to be in first. A failed font falls back rather than blocking.
  await Promise.race([
    Promise.all(['400 40px Boogaloo', '700 40px "Montserrat Variable"', '900 40px "Montserrat Variable"'].map((f) => document.fonts.load(f, 'Campa'))).catch(() => {}),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  await step(0.4);
  try {
    const { createScene } = await code;
    await step(0.55);
    world = createScene($('#world'), flavours, view);
    measure();
    await step(0.8);
    await world.warm();
    await step(1);
  } catch (err) {
    console.error('3D scene unavailable, showing the flat page', err);
    world = null; goFlat();
  }
  measure();
  if (world) loop();
  loader.classList.add('gone');
  setTimeout(() => loader.remove(), 900);
  world?.warmRest(() => { dirty = true; }).catch((err) => console.error('Could not prepare the other flavours early', err));
}
$('#world').addEventListener('webglcontextlost', (e) => { e.preventDefault(); world = null; loader.classList.add('gone'); goFlat(); measure(); });

let last = 0;
function loop(now = performance.now()) {
  if (!world) return;
  requestAnimationFrame(loop);
  const ms = now - last; last = now;
  if (view.still && !dirty) return;
  dirty = false;
  if (ms < 200) world.budget(ms); // may resize, which clears the canvas, so it goes before the draw
  world.frame(Math.min(ms / 1000, 0.05), now / 1000);
}
start();

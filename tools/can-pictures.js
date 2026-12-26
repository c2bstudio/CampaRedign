// Draws each can from the site's own 3D model on a clear background. Development only, not part of the build.
import '@fontsource/boogaloo/latin-400.css';
import '@fontsource-variable/montserrat/wght.css';
import * as THREE from 'three';
import { flavours } from '../src/data/flavours.js';
import { createCans } from '../src/scene/can.js';
import { studio } from '../src/scene/props.js';
import { condensation, label } from '../src/scene/textures.js';

const W = 120, H = 226, HALF = 1.92, OVER = 4; // drawn larger, then shrunk for clean edges
await Promise.all(['400 40px Boogaloo', '700 40px "Montserrat Variable"', '900 40px "Montserrat Variable"'].map((f) => document.fonts.load(f, 'Campa')));

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W * OVER, H * OVER);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(14, W / H, 0.1, 60);
camera.position.set(0, 2.2, HALF / Math.tan((7 * Math.PI) / 180)); camera.lookAt(0, 0, 0);
scene.environment = studio(renderer);
const key = new THREE.DirectionalLight('#fff4e4', 2.2); key.position.set(-4, 6, 7);
scene.add(key);

const cans = createCans(flavours, flavours.map((f) => label(f, 2048)), condensation(), true);
flavours.forEach((f, i) => {
  scene.add(cans[i]); renderer.render(scene, camera); scene.remove(cans[i]);
  const small = document.createElement('canvas'); small.width = W; small.height = H;
  const g = small.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, W, H);
  const a = document.createElement('a'); a.download = `${f.id}.webp`; a.href = small.toDataURL('image/webp', 0.9);
  const img = new Image(); img.src = a.href; img.alt = f.name; a.append(img); document.body.append(a);
});
document.body.dataset.done = 'yes';

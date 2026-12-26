import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { citrus, texture, normalFrom, blurred, leaf, bubble, rng } from './textures.js';

/** Softbox studio: the long highlights on the can come from these panels. */
export function studio(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: '#5a5048', side: THREE.BackSide })));
  const panel = (w, h, x, y, z, i, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(3, 16, -10, 1, 4, 11); panel(1.6, 16, 10, 1, 5, 13); panel(12, 5, 0, 12, 2, 7);
  panel(7, 5, 4, 8, -10, 3, '#ffe4c4'); panel(20, 4, 0, -11, 4, 1.4, '#ffc48a'); panel(2, 10, 3.5, 3, 13, 1.6);
  const t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}

function fruitKit(f) {
  const c = citrus(f), map = texture(c), bump = normalFrom(citrus(f, 512), 1.1);
  const flesh = new THREE.MeshPhysicalMaterial({ map, normalMap: bump, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.28, envMapIntensity: 0.7, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.22 });
  const [pc, g] = [document.createElement('canvas')].map((k) => { k.width = k.height = 512; return [k, k.getContext('2d')]; })[0];
  const r = rng(3); g.fillStyle = '#999'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.4 ? 'rgba(30,30,30,.5)' : 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(r() * 512, r() * 512, 1.5 + r() * 3, 0, 7); g.fill(); }
  const pores = normalFrom(pc, 1.4); pores.repeat.set(3, 2);
  const rind = new THREE.MeshPhysicalMaterial({ color: f.rind, normalMap: pores, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const wheel = new THREE.CylinderGeometry(0.8, 0.8, 0.16, 72).rotateX(Math.PI / 2);
  const dome = new THREE.SphereGeometry(0.8, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2);
  const face = new THREE.CircleGeometry(0.8, 72);
  return {
    wheel: () => new THREE.Mesh(wheel, [rind, flesh, flesh]),
    half: () => { const k = new THREE.Group(); k.add(new THREE.Mesh(dome, rind), new THREE.Mesh(face, flesh)); return k; },
    blur: () => new THREE.Sprite(new THREE.SpriteMaterial({ map: blurred(c), transparent: true, depthWrite: false, opacity: 0.92 })),
  };
}

function leafKit() {
  const geo = new THREE.PlaneGeometry(0.62, 1.3, 14, 28), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 1.3 + 0.5, x = p.getX(i) * Math.sin(Math.PI * t ** 0.8) ** 0.85;
    p.setXYZ(i, x, p.getY(i), Math.abs(x) * 0.35 + Math.sin(t * 2.6) * 0.22);
  }
  geo.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ map: leaf(), side: THREE.DoubleSide, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  return () => new THREE.Mesh(geo, m);
}

function iceKit(low) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},.25)`; g.lineWidth = 1 + r() * 8;
    g.beginPath(); g.moveTo(r() * 256, r() * 256); g.quadraticCurveTo(r() * 256, r() * 256, r() * 256, r() * 256); g.stroke();
  }
  const normalMap = normalFrom(c, 1.3);
  // Trapped air: soft clouds and a few hairline fractures, faintly lit so ice stays white in any flavour
  g.fillStyle = '#2c2c2c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const x = 50 + r() * 156, y = 50 + r() * 156, s = 18 + r() * 52, k = g.createRadialGradient(x, y, 0, x, y, s);
    k.addColorStop(0, 'rgba(255,255,255,.2)'); k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k; g.fillRect(0, 0, 256, 256);
  }
  for (let i = 0; i < 9; i++) {
    let x = r() * 256, y = r() * 256, a = r() * 6.3;
    g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.45})`; g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 7; j++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 20; y += Math.sin(a) * 20; g.lineTo(x, y); }
    g.stroke();
  }
  const emissiveMap = texture(c);
  const geo = new RoundedBoxGeometry(1, 1, 1, 6, 0.16), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + 0.045 * Math.sin(x * 5 + z * 3) + 0.04 * Math.sin(y * 6 + x * 2);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  const m = low
    ? new THREE.MeshPhysicalMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.42, roughness: 0.06, normalMap, clearcoat: 1, emissive: '#d5ecfa', emissiveMap, emissiveIntensity: 0.25 })
    : new THREE.MeshPhysicalMaterial({ color: '#f4fbff', transmission: 1, ior: 1.31, emissive: '#d5ecfa', emissiveMap, emissiveIntensity: 0.8, thickness: 0.35, roughness: 0.05, normalMap, normalScale: new THREE.Vector2(0.7, 0.7), clearcoat: 1, attenuationColor: new THREE.Color('#cfeaff'), attenuationDistance: 3 });
  return () => new THREE.Mesh(geo, m);
}

// [kind, x, y, z, scale, tilt]. z in front of the can (+) or behind it (-) gives the depth.
const FRUIT = [
  ['half', -3.5, 1.55, -1.2, 1.15, 0.5], ['wheel', 3.25, 1.75, -1.6, 0.8, -0.7], ['wheel', 2.7, -0.35, 0.9, 0.8, 0.45],
  ['wheel', -1.3, -1.6, 1.3, 0.55, -0.5], ['half', 4.5, 0.8, -3.2, 1.0, -0.4],
  ['leaf', -2.75, 2.3, -1.4, 0.8, 1.1], ['leaf', 3.45, 0.5, 0.3, 0.7, -0.9], ['leaf', -4.6, -0.2, -2.4, 0.8, 0.3],
  ['ice', -3.3, 0.05, 0.2, 0.5, 0.4], ['ice', 1.9, 2.15, 0.4, 0.36, 0.9], ['ice', 1.2, -1.85, 1.5, 0.42, 0.2],
  ['blur', -4.4, -2.0, 4.2, 1.5, 0], ['blur', 3.9, 2.3, 3.8, 1.2, 0], ['blur', 5.8, 2.2, -6, 1.5, 0], ['blur', -6.6, 1.0, -6, 1.3, 0],
];
const ICE = [
  ['ice', -3.1, 1.35, -0.8, 0.95, 0.5], ['ice', 3.2, 1.5, -1.2, 0.8, -0.6], ['ice', 2.8, -0.45, 0.9, 0.72, 0.35], ['ice', -1.3, -1.65, 1.3, 0.5, -0.4],
  ['ice', 4.5, 0.55, -2.6, 0.85, 0.8], ['ice', -4.5, -0.3, -2.0, 0.8, 0.2], ['ice', 1.8, 2.2, 0.3, 0.34, 0.9], ['ice', -1.75, 2.25, -0.6, 0.42, 0.1],
  ['ice', 1.2, -1.95, 1.7, 0.4, 1.2],
];

// Loose cubes heaped at the foot of the ice wall, either side of the can
const PILE = [
  [-4.7, -2.3, 0.6, 1.25, 0.4], [-3.3, -2.65, 1.2, 1.05, 1.1], [-2.35, -2.75, 0.2, 0.8, 0.2], [-4.0, -1.35, -0.4, 0.75, 0.9], [-5.6, -1.2, -0.9, 0.9, 0.1],
  [4.6, -2.35, 0.5, 1.3, -0.5], [3.2, -2.7, 1.1, 0.95, 0.7], [2.3, -2.8, 0.1, 0.7, -0.2], [5.5, -1.1, -0.8, 0.95, 1.3], [3.75, -1.55, -0.5, 0.6, 0.5],
];

export function createProps(flavours, low) {
  const leafMesh = leafKit(), ice = iceKit(low), pile = new THREE.Group();
  for (const [x, y, z, s, t] of PILE) { const m = ice(); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(t, t * 1.7, t * 0.6); pile.add(m); }
  const sets = flavours.map((f) => {
    const g = new THREE.Group(), kit = f.fruit && fruitKit(f.fruit);
    for (const [kind, x, y, z, s, tilt] of kit ? FRUIT : ICE) {
      const m = kind === 'leaf' ? leafMesh() : kind === 'ice' ? ice() : kit[kind]();
      m.scale.setScalar(s * (kind === 'blur' ? 1.6 : 1));
      m.rotation.set(tilt * 0.8, tilt, tilt * 1.3);
      m.userData = { fruit: kind !== 'ice', x, y, z, s: m.scale.x, tilt, rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z };
      g.add(m);
    }
    return g;
  });
  return { sets, pile };
}

/** The drink's surface along the bottom of the frame. */
export function createSea() {
  const time = { value: 0 };
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 0.45, clearcoatRoughness: 0.12, envMapIntensity: 0.35, specularIntensity: 0.5, transparent: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uT;
      varying float vFar;
      float sea(vec2 p){ float r = length(p - vec2(0., 1.4)); return .1*sin(p.x*.8+uT*1.3+sin(p.y*.6+uT*.6)) + .075*sin(p.y*1.1-uT*1.5+p.x*.4) + .02*sin(p.x*2.6+p.y*2.1+uT*2.4) + .008*sin(p.x*5.7-p.y*4.+uT*3.7)
        + .11*exp(-.5*r)*sin(r*4.6-uT*4.4); }`)
      .replace('#include <beginnormal_vertex>', `float e=.03; float h0=sea(position.xz);
        vec3 objectNormal = normalize(vec3(h0-sea(position.xz+vec2(e,0.)), e, h0-sea(position.xz+vec2(0.,e))));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0., h0, 0.); vFar = smoothstep(-6.8, -2.5, position.z);');
    // Far edge melts into the backdrop instead of cutting a hard horizon
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFar;')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = vFar;');
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 14, 260, 150).rotateX(-Math.PI / 2), mat);
  return { mesh, mat, time };
}

export function createFizz(n) {
  const r = rng(29), pos = new Float32Array(n * 3), speed = [];
  for (let i = 0; i < n; i++) { pos.set([(r() - 0.5) * 13, (r() - 0.5) * 8, -4 + r() * 8], i * 3); speed.push(0.25 + r() * 0.7); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: bubble(), size: 0.16, transparent: true, depthWrite: false, opacity: 0.75 }));
  return {
    pts,
    tick(dt, t) {
      for (let i = 0; i < n; i++) {
        pos[i * 3 + 1] += speed[i] * dt; pos[i * 3] += Math.sin(t * 2 + i) * 0.0015;
        if (pos[i * 3 + 1] > 4) pos[i * 3 + 1] = -4;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

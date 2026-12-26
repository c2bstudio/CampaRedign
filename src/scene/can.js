import * as THREE from 'three';
import { rng } from './textures.js';

const TOP = 1.66, BOTTOM = -1.74, R = 0.94;

const lathe = (build, seg = 128) => {
  const p = new THREE.Path();
  build(p);
  return new THREE.LatheGeometry(p.getPoints(10), seg);
};

// 185 ml slim can, 53 mm x 104 mm, scaled so the can is 3.7 units tall
function bodyGeometry() {
  const g = lathe((p) => {
    p.moveTo(0.76, BOTTOM);
    p.quadraticCurveTo(R - 0.01, -1.6, R, -1.42);
    p.lineTo(R, 1.2);
    p.quadraticCurveTo(R, 1.36, 0.87, 1.48);
    p.quadraticCurveTo(0.79, 1.56, 0.79, TOP);
  });
  // Lathe spaces v by point index; the label needs it by height
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - BOTTOM) / (TOP - BOTTOM));
  g.rotateY(Math.PI);
  return g;
}
const baseGeometry = () => lathe((p) => {
  p.moveTo(0.001, -1.5);
  p.quadraticCurveTo(0.5, -1.52, 0.61, -1.76);
  p.quadraticCurveTo(0.64, -1.86, 0.69, -1.85);
  p.quadraticCurveTo(0.73, -1.84, 0.765, BOTTOM);
}, 96);
const lidGeometry = () => lathe((p) => {
  p.moveTo(0.785, TOP - 0.01);
  p.quadraticCurveTo(0.85, 1.67, 0.855, 1.73);
  p.quadraticCurveTo(0.86, 1.83, 0.82, 1.83);
  p.quadraticCurveTo(0.785, 1.83, 0.775, 1.77);
  p.lineTo(0.735, 1.63);
  p.quadraticCurveTo(0.71, 1.59, 0.685, 1.64);
  p.quadraticCurveTo(0.675, 1.69, 0.64, 1.69);
  p.lineTo(0.56, 1.685);
  p.quadraticCurveTo(0.53, 1.665, 0.5, 1.668);
  p.lineTo(0.001, 1.668);
}, 128);

function tab(metal) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.absellipse(0, 0.2, 0.17, 0.17, 0, Math.PI);
  s.quadraticCurveTo(-0.2, 0, -0.14, -0.2);
  s.quadraticCurveTo(0, -0.28, 0.14, -0.2);
  s.quadraticCurveTo(0.2, 0, 0.17, 0.2);
  const hole = new THREE.Path(); hole.absellipse(0, 0.2, 0.1, 0.085, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.014, bevelSegments: 5, curveSegments: 28 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, metal); m.position.y = 1.695; m.rotation.z = 0.0; m.rotation.x = 0.03;
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 24, 12, 0, 7, 0, Math.PI / 2), metal);
  rivet.scale.y = 0.5; rivet.position.set(0, 1.735, 0.06);
  const line = (rx, rz, z, t) => {
    const c = new THREE.EllipseCurve(0, 0, rx, rz, 0, Math.PI * 2);
    const pts = c.getPoints(60).map((p) => new THREE.Vector3(p.x, 0, p.y));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, -1), true), 80, t, 8, true), metal);
    mesh.position.set(0, 1.668, z); return mesh;
  };
  g.add(m, rivet, line(0.2, 0.17, 0.3, 0.008), line(0.27, 0.5, 0.02, 0.012));
  return g;
}

export function createCans(flavours, labels, normal, low) {
  const metal = new THREE.MeshStandardMaterial({ color: '#d5d8dc', metalness: 1, roughness: 0.24 });
  const body = bodyGeometry(), base = baseGeometry(), lid = lidGeometry(), pull = tab(metal);

  // Heavy beads sit proud of the can so they catch their own light
  let beads = null;
  if (!low) {
    const r = rng(5), n = 170, m = new THREE.Object3D();
    beads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshPhysicalMaterial({ roughness: 0.02, transmission: 1, ior: 1.33, thickness: 0.05, specularIntensity: 1 }), n);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, y = -1.4 + r() * 2.62, s = 0.008 + r() ** 5 * 0.038;
      m.position.set(Math.sin(a) * R, y, Math.cos(a) * R);
      m.rotation.set(0, a, 0);
      m.scale.set(s, s * (1 + r() * 0.5), s * 0.55);
      m.updateMatrix(); beads.setMatrixAt(i, m.matrix);
    }
  }
  return flavours.map((f, i) => {
    const g = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({
      map: labels[i], metalness: f.metal, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12,
      normalMap: normal, normalScale: new THREE.Vector2(0.22, 0.22),
    });
    g.add(new THREE.Mesh(body, paint), new THREE.Mesh(base, metal), new THREE.Mesh(lid, metal), pull.clone());
    if (beads) { const b = beads.clone(); b.name = 'beads'; g.add(b); }
    return g;
  });
}

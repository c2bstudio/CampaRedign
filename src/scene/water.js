import * as THREE from 'three';
import { rng } from './textures.js';

// Water, built the way the C2B Studio site builds its light stream: a bundle of many fine strands, each with
// its own width and its own waves, that pinches and flares as it runs. A clear film carries them and bends the light. Here the bundle winds round a can,
// lives in that can's space, and is dragged by the can's own speed, so it can never move alone.
const BUNDLE = /* glsl */`
  uniform float uT, uTwist;
  uniform vec3 uVel;
  vec3 spine(float u){
    float a = -2.5 + u*9.6 + .16*sin(uT*.7) + .1*sin(u*6. - uT*1.6) - uTwist*u;
    return vec3(a, 1.17 + .05*sin(u*11. - uT*2.3), -1.6 + (a + uTwist*u)*.46 + .07*sin(u*10. - uT*2.1));
  }
  vec3 wrap(vec3 s){ return vec3(sin(s.x)*s.y, s.z, cos(s.x)*s.y); }
  float spread(float u){
    float ends = mix(.3, 1., smoothstep(0., .22, u)*(1. - smoothstep(.78, 1., u)));  // drawn together at the tips
    return (.13 + .24*pow(abs(sin(u*8.2 - uT*.8 + .35)), 1.35)) * ends;
  }
  // k: place across the bundle, q: random numbers that make every strand different
  vec3 water(float u, float k, vec4 q){
    vec3 s = spine(u);
    float curl = sin(u*(9. + q.x*9.) - uT*(1.5 + q.y*1.4) + q.z*6.3)*(.03 + q.w*.05)
               + cos(u*(5. + q.y*6.) + uT*.8 + q.x*6.3)*(.02 + q.z*.05);
    s.z += k*spread(u) + curl;
    s.y += .07*sin(k*2.6 + u*8. - uT*1.9 + q.w*2.) + .05*q.x;
    vec3 p = wrap(s);
    p -= uVel * (.25 + .75*u + .3*q.y);                 // left behind a little when the can moves
    // Slide round the can, never through it
    float rad = length(p.xz), keep = mix(1.005, 0., smoothstep(1.35, 1.75, abs(p.y)));
    p.xz *= max(rad, keep) / max(rad, .001);
    return p;
  }`;

// The film, with a smooth normal: one worked out per triangle shows up as beads in the highlights
const SHEET = /* glsl */`
  varying vec3 vN; varying vec2 vS;
  vec3 sheet(float u, float v){ return water(u, v*1.12, vec4(.3, .4, .5, .35 + .2*sin(v*4.))); }
  vec3 film(vec2 s){
    vec3 p = sheet(s.x, s.y); vS = s;
    vN = normalize(normalMatrix * cross(sheet(s.x + .004, s.y) - p, sheet(s.x, s.y + .03) - p));
    return p;
  }`;

// The film's outline: ragged, never parallel, and drawn out to a point at both ends
const EDGE = /* glsl */`
  float rimAt(float u, float side){
    float e = .74 + .13*sin(u*13. - uT*1.5 + side*1.9) + .09*sin(u*29. - uT*3.1 + side*4.);
    return e * smoothstep(0., .22, u) * (1. - smoothstep(.74, 1., u));
  }
  float ripple(float u, float v){ return v*5. + 1.6*sin(u*9. - uT*1.7) + .7*sin(u*23. - uT*3.4 + v*3.); }`;

const STRAND_V = /* glsl */`
  attribute vec4 aSeed; attribute vec2 aStrand;
  varying float vB, vU, vTone, vPh, vTaper;
  ${BUNDLE}
  void main(){
    float len = .72 + .28*aSeed.y, u0 = (1. - len)*aSeed.z, u = u0 + position.x*len;
    vec4 P = modelViewMatrix * vec4(water(u, aStrand.x, aSeed), 1.);
    vec4 Q = modelViewMatrix * vec4(water(u + .008, aStrand.x, aSeed), 1.);
    vec3 t = Q.xyz - P.xyz, side = cross(t, P.xyz);
    float taper = smoothstep(0., .16, position.x) * (1. - smoothstep(.8, 1., position.x));
    float swell = .7 + .45*sin(u*21. - uT*4.2 + aSeed.w*6.3);
    P.xyz += side / max(length(side), 1e-5) * position.y * aStrand.y * max(swell, .3) * (.35 + .65*taper) * length(modelViewMatrix[0].xyz);
    vU = u; vTone = aSeed.x; vPh = aSeed.w;
    vB = position.y; vTaper = taper; gl_Position = projectionMatrix * P;
  }`;

const TINT = /* glsl */`
  uniform vec3 uC[5];
  uniform float uT, uAmt, uCover;
  vec3 tone(float x){ x = clamp(x, 0., .999)*4.; vec3 c = mix(uC[0], uC[1], clamp(x, 0., 1.));
    c = mix(c, uC[2], clamp(x - 1., 0., 1.)); c = mix(c, uC[3], clamp(x - 2., 0., 1.)); return mix(c, uC[4], clamp(x - 3., 0., 1.)); }
  // Part glow, part cover: light adds up where strands cross, as it does through moving water
  void put(vec3 c, float a){ gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    a = clamp(a*uAmt, 0., 1.); gl_FragColor = vec4(gl_FragColor.rgb*a, a*uCover); }`;

const STRAND_F = /* glsl */`
  varying float vB, vU, vTone, vPh, vTaper;
  ${TINT}
  void main(){
    float body = exp(-vB*vB*3.2) - .04;
    float run = .62 + .38*sin(vU*30. - uT*5. + vPh*6.3);  // brightness travelling along the strand
    vec3 c = tone(fract(vTone*3.7)) * (.75 + .5*run);
    put(c, max(body, 0.)*vTaper*.17*run);
  }`;

const VEIL_V = /* glsl */`
  ${BUNDLE}
  ${SHEET}
  void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(film(position.xy), 1.); }`;

const VEIL_F = /* glsl */`
  varying vec3 vN; varying vec2 vS;
  ${TINT}
  ${EDGE}
  void main(){
    float u = vS.x, v = vS.y;
    float w = ripple(u, v);
    float streak = .5 + .28*sin(w) + .22*sin(w*2.3 + u*14. - uT*2.6);
    vec3 n = normalize(vN); n *= n.z < 0. ? -1. : 1.;
    n = normalize(n + .5*vec3(cos(w)*.4 + cos(u*52. - uT*7. + v*5.)*.35, cos(w*2.3 + u*14.)*.7, 0.));
    float e = rimAt(u, sign(v)), d = e - abs(v), edge = smoothstep(0., .05, d);
    // Water piles up along its edge and catches the light there
    float lip = exp(-pow((d - .07)*17., 2.)) * (.45 + .55*sin(u*19. - uT*3. + v*2.)) * step(.05, e);
    float glint = pow(max(dot(n, normalize(vec3(-.45, .55, .8))), 0.), 46.) + .6*pow(max(dot(n, normalize(vec3(.7, .25, .7))), 0.), 60.);
    glint += pow(max(sin(w*1.7 + u*5.), 0.), 26.) * (.35 + .65*sin(u*16. - uT*3.2)) * .8;  // wet highlights sliding along the ripples
    glint = max(glint, 0.);
    float rim = pow(1. - abs(n.z), 2.);
    vec3 c = mix(uC[4], uC[1], smoothstep(.2, .8, streak))*(.55 + .75*streak) + rim*uC[3]*.5 + (glint + max(lip, 0.)*.7)*mix(uC[3], vec3(1.), .6);
    put(c, edge*(.2 + .4*streak*streak + .3*rim + .9*glint + .6*max(lip, 0.)));
  }`;

// The body of the water on desktop: a rippling film that really bends the can and the light behind it
function film(uniforms, f) {
  const m = new THREE.MeshPhysicalMaterial({
    transparent: true, depthWrite: false, roughness: 0.02, transmission: 1, ior: 1.33, thickness: 0.45, envMapIntensity: 1.1,
    color: new THREE.Color('#fff').lerp(new THREE.Color(f.water[1]), 0.45), attenuationColor: new THREE.Color(f.water[1]), attenuationDistance: 1.1,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BUNDLE}\n${SHEET}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = film(position.xy);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vN; varying vec2 vS; uniform float uT, uAmt;\n${EDGE}`)
      .replace('#include <color_fragment>', 'diffuseColor.a *= uAmt * smoothstep(0., .05, rimAt(vS.x, sign(vS.y)) - abs(vS.y));')
      .replace('#include <normal_fragment_maps>', `
        normal = normalize(vN); normal *= dot(normal, vViewPosition) < 0. ? -1. : 1.;
        float w = ripple(vS.x, vS.y);
        normal = normalize(normal + vec3(cos(w)*.3 + cos(vS.x*52. - uT*7. + vS.y*5.)*.3, cos(w*2.3 + vS.x*14. - uT*2.)*.55, 0.));`);
  };
  return m;
}

/** One bundle of water per can. Add `group` to the can; call `tick` with the can's own motion. */
export function createWater(flavours, low) {
  const N = low ? 18 : 44, S = low ? 90 : 150, r = rng(17), pos = [], seed = [], strand = [], idx = [];
  for (let i = 0; i < N; i++) {
    // Uneven spacing and mixed widths: evenly spread lines would read as a tube
    const x = (i / (N - 1)) * 2 - 1, k = Math.sign(x) * Math.abs(x) ** 1.28 + Math.sin(i * 0.42) * 0.22 * (1 - Math.abs(x));
    const q = [r(), r(), r(), r()], width = 0.08 + r() * 0.15;
    for (let j = 0; j <= S; j++) for (const b of [-1, 1]) {
      const n = pos.length / 3;
      pos.push(j / S, b, 0); seed.push(...q); strand.push(k, width);
      if (j < S && b < 0) idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lines.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 4));
  lines.setAttribute('aStrand', new THREE.Float32BufferAttribute(strand, 2));
  lines.setIndex(idx);
  const sheet = new THREE.PlaneGeometry(1, 2, low ? 110 : 200, low ? 8 : 14).translate(0.5, 0, 0);

  // Both windings, so the film shows from either side without the cost of a double-sided glass pass
  const both = sheet.clone(), w = [...sheet.index.array];
  both.setIndex([...w, ...w.slice().reverse()]);

  return flavours.map((f) => {
    const uniforms = {
      uT: { value: 0 }, uTwist: { value: 0 }, uVel: { value: new THREE.Vector3() }, uAmt: { value: 1 },
      uCover: { value: f.cover }, uC: { value: f.water.map((c) => new THREE.Color(c)) },
    };
    const group = new THREE.Group();
    if (!low) { const m = new THREE.Mesh(both, film(uniforms, f)); m.frustumCulled = false; group.add(m); }
    for (const [g, vertexShader, fragmentShader] of [[sheet, VEIL_V, VEIL_F], [lines, STRAND_V, STRAND_F]]) {
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      }));
      m.frustumCulled = false; m.renderOrder = 1; group.add(m);
    }
    const vel = new THREE.Vector3(), now = new THREE.Vector3(), was = new THREE.Vector3(), turn = new THREE.Quaternion();
    let twist = 0, wasY = null;
    return {
      group,
      /** `can` has just been placed for this frame. */
      tick(can, t, dt, amount) {
        uniforms.uT.value = t; uniforms.uAmt.value = amount; group.visible = amount > 0.01;
        now.copy(can.position);
        if (wasY === null || !can.visible || dt <= 0) { was.copy(now); wasY = can.rotation.y; vel.set(0, 0, 0); twist = 0; }
        const k = 1 - Math.exp(-dt * 7);
        vel.lerp(was.subVectors(now, was).divideScalar(Math.max(dt, 0.008)).clampLength(0, 9), k);
        twist += (Math.max(-9, Math.min(9, (can.rotation.y - wasY) / Math.max(dt, 0.008))) - twist) * k;
        was.copy(now); wasY = can.rotation.y;
        // The can's speed, seen from the can
        uniforms.uVel.value.copy(vel).applyQuaternion(turn.copy(can.quaternion).invert()).multiplyScalar(0.075 / can.scale.x);
        uniforms.uTwist.value = twist * 0.13;
      },
    };
  });
}

/** Condensation that lets go: beads cling, slip, and run down whichever can is in front. */
export function createRuns(low) {
  const n = low ? 4 : 8, r = rng(41), o = new THREE.Object3D();
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10),
    low ? new THREE.MeshPhysicalMaterial({ roughness: 0.03, transparent: true, opacity: 0.45, clearcoat: 1 })
      : new THREE.MeshPhysicalMaterial({ roughness: 0.02, transmission: 1, ior: 1.33, thickness: 0.06 }), n);
  mesh.frustumCulled = false;
  const beads = Array.from({ length: n }, () => ({ a: r() * 6.283, off: r(), speed: 0.05 + r() * 0.1, s: 0.022 + r() * 0.022 }));
  return {
    mesh,
    tick(t) {
      beads.forEach((b, i) => {
        const k = t * b.speed + b.off, cycle = Math.floor(k), f = k - cycle;
        const slip = f + Math.sin(f * 25 + b.off * 9) * 0.03, a = b.a + cycle * 2.4 + Math.sin(f * 11 + b.off * 20) * 0.025;
        const run = 1 + Math.max(0, Math.cos(f * 25 + b.off * 9)) * 1.3, s = b.s * Math.min(1, f * 8, (1 - f) * 10);
        o.position.set(Math.sin(a) * 0.945, 1.2 - slip * 2.55, Math.cos(a) * 0.945);
        o.rotation.set(0, a, 0); o.scale.set(s, s * run, s * 0.55); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

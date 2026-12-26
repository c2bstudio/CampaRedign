import * as THREE from 'three';

const fract = (v) => v - Math.floor(v);
function hash(x, y) {
  x = fract(x * 123.34); y = fract(y * 456.21);
  const d = x * (x + 45.32) + y * (y + 45.32);
  return fract((x + d) * (y + d));
}
/** Two random values per grid cell. Working them out in the shader made browsers spend seconds compiling it. */
function randoms() {
  const N = 256, px = new Uint16Array(N * N * 2), half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i < N / 2 ? i : i - N, y = j < N / 2 ? j : j - N, k = (j * N + i) * 2;
    px[k] = half(hash(x, y)); px[k + 1] = half(hash(x + 17.7, y + 17.7));
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

// One full-screen quad paints every environment: flavour light, liquid caustics, and the frosted-ice wall that rises over it.
export function createBackdrop() {
  const u = {
    uDeep: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uTime: { value: 0 }, uAspect: { value: 1 }, uArc: { value: 0 }, uFloor: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.55) },
    uRandom: { value: randoms() },
  };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform vec3 uDeep, uMid, uGlow; uniform vec2 uCenter;
      uniform float uTime, uAspect, uArc, uFloor;
      uniform sampler2D uRandom;
      vec2 hash2(vec2 p){ return texelFetch(uRandom, ivec2(p) & 255, 0).xy; }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return textureLod(uRandom, (i + f + .5) / 256., 0.).x; }
      float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 9.1; a *= .5; } return s; }
      // Distance to the nearest cell wall: reads as fractures in ice
      float cracks(vec2 p){ vec2 n = floor(p), f = fract(p), mr; float md = 8.; vec2 mg;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j), r = g + hash2(n+g) - f; float d = dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
        md = 8.;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j), r = g + hash2(n+g) - f; if(dot(mr-r,mr-r)>.0001) md = min(md, dot(.5*(mr+r), normalize(r-mr))); }
        return md; }
      void main(){
        vec2 p = (vUv - uCenter) * vec2(uAspect, 1.);
        float d = length(p * vec2(.8, 1.));
        // Flavour light: hot centre, deep corners, slow folds like light through a glass
        vec2 q = p * 1.5 + vec2(0., -uTime * .025);
        float folds = fbm(q + 1.6 * vec2(fbm(q + uTime*.03), fbm(q + 5.2 - uTime*.02)));
        vec3 col = mix(uGlow, uMid, smoothstep(0., .62, d + (folds-.5)*.34));
        col = mix(col, uDeep, smoothstep(.42, 1.25, d + (folds-.5)*.3));
        float ang = atan(p.x, 1.15 - p.y);
        float rays = noise(vec2(ang*9. + uTime*.05, 1.)) * noise(vec2(ang*23. - uTime*.04, 4.));
        col += uGlow * rays * .38 * smoothstep(-.6, .7, p.y);
        float ca = pow(1. - abs(sin((folds*3. + fbm(q*2.4)*2.) * 3.14159)), 7.);
        col += uGlow * ca * .1 * smoothstep(.1, .8, d);

        // Ice wall
        float x = (vUv.x - .5) * uAspect;
        float edge = mix(-.45, .92, uArc) - x*x*.12 + (noise(vec2(x*14., 2.))-.5)*.012;
        float ice = smoothstep(-.0015, .0015, edge - vUv.y) * step(.001, uArc);
        if (ice > 0.) {
          vec2 w = vec2(x, vUv.y - edge) * 2.4;
          float cloud = fbm(w*1.3 + fbm(w*2.)*1.2);
          float c1 = cracks(w*1.1 + fbm(w*3.)*.35), c2 = cracks(w*2.7 + 8. + fbm(w*4.)*.4);
          vec3 f = mix(vec3(.50,.67,.78), vec3(.90,.955,.98), smoothstep(.18,.72,cloud));
          f = mix(f, vec3(1.), exp(-c1*55.)*.75 + exp(-c2*70.)*.25);
          f -= vec3(.10,.06,.04) * (1. - smoothstep(.0, .10, abs(c1-.05))) * .55;
          f += pow(noise(w*90.), 14.) * .5;
          f = mix(f, uMid, .10 + .20*(1. - smoothstep(.0, .25, edge - vUv.y)));
          f = mix(f, vec3(.94,.975,.99), .62*(1. - smoothstep(.0, .75, length((vUv-vec2(.5,.62))*vec2(uAspect*.75,1.5)))));
          // Cold air drifting across the ice
          f = mix(f, vec3(.97,.985,1.), .5*smoothstep(.42,.75, fbm(w*vec2(.9,1.6) + vec2(uTime*.11, -uTime*.06) + fbm(w*1.4 - uTime*.05))));
          float lip = edge - vUv.y;
          f += (1. - smoothstep(.0, .022,lip))*.5;
          f *= 1. - .13*smoothstep(.02,.05,lip)*(1. - smoothstep(.05, .13,lip));
          col = mix(col, f, ice);
        } 
        col *= 1. - .35*step(.001,uArc)*(1.-ice)*(1. - smoothstep(.0, .1, vUv.y-edge));

        // Next flavour scene slides up over the ice
        float line = uFloor*1.14 - .06 + .012*sin(x*5. + uTime*1.6) + .007*sin(x*13. - uTime*2.3);
        if (uFloor > .001 && vUv.y < line) {
          vec3 b = mix(uGlow, uMid, smoothstep(0., .62, d + (folds-.5)*.34));
          b = mix(b, uDeep, smoothstep(.42, 1.25, d + (folds-.5)*.3)) + uGlow*rays*.38*smoothstep(-.6,.7,p.y) + uGlow*ca*.1*smoothstep(.1,.8,d);
          col = mix(b, uGlow, .5*(1. - smoothstep(.0, .012,line-vUv.y)));
        }
        col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .006;
        gl_FragColor = vec4(max(col, 0.), 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, u };
}

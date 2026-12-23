// ===================== natur-bach: the looks of what lies and grows at the bank (GBUFERMAT) – called by gbau/gb_3d.js =====================
// Two materials of their own, each one shader program for everything of its kind, compiled when the first thing at the brook is chosen:
//   stein()  every stone, pebble and wall: the flagstones' photo laid on by the side a face looks to, its colour from the stone itself (vertex
//            colour), lichen in flecks, moss in cushions on what faces up (its strength in the colour's fourth number), dark and glossy where the
//            brook wets it (up to a hand above the water)
//   gruen()  every plant: the picture of gb_bachufer_bild.js on cards and blades, both sides lit alike (a leaf has no dark back), darker inside
//            the bush (vertex colour)
// kies(): the gravel (a plain material with a picture – no new program). geo(p): a part with p.u as a BufferGeometry; fest(g, f): a part's foot
// for every one of its points; fuss(list): the feet of parts merged into one; hoehe(q, ground): the height a foot stands for.
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { ANISO, markDirty, patchSV, pbrMat, plain } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { GBUFER } from './gb_bachufer.js';
import { GBUFERBILD } from './gb_bachufer_bild.js';
export const GBUFERMAT = (() => {
  const S = { ms: 0, fertig: false };
  const NOISE = `
float uHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float uNoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(uHash(i), uHash(i + vec2(1.0, 0.0)), u.x), mix(uHash(i + vec2(0.0, 1.0)), uHash(i + vec2(1.0, 1.0)), u.x), u.y); }
uniform float uUW; float uMoos, uNass;
`;
  // after the garden's light patch (core/assets.js patchSV – it brings vSVW, the point in the world)
  function dazu(m, key, tu) {
    const vor = m.onBeforeCompile,
      k0 = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {
      vor.call(m, sh, r);
      tu(sh);
    };
    m.customProgramCacheKey = () => k0.call(m) + '|' + key;
    return m;
  }
  const WASSER = { value: -0.65 };
  let STEIN = null,
    GRUEN = null,
    KIES = null;
  function stein() {
    if (STEIN) return STEIN;
    WASSER.value = GBUFER.mass().WZ;
    const m = pbrMat('flagstone', { fallback: 0x9c9382, nrm: 1.25, rough: 1.15, tile: [1.1, 1.1] });
    m.vertexColors = true;
    m.name = 'ufer:stein';
    dazu(m, 'uferstein', sh => {
      sh.uniforms.uUW = WASSER;
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', NOISE + 'void main() {')
        .replace(
          '#include <color_fragment>',
          `
        #ifdef USE_MAP
          { vec3 ph = diffuseColor.rgb; float lu = dot( ph, vec3( 0.2126, 0.7152, 0.0722 ) ) / 0.215;
            diffuseColor.rgb = vColor.rgb * mix( vec3( lu ), ph / vec3( 0.262, 0.205, 0.134 ), 0.4 ); }
        #else
          diffuseColor.rgb = vColor.rgb;
        #endif
          { vec3 p = vSVW; vec3 nW = normalize( inverseTransformDirection( normalize( vNormal ), viewMatrix ) );
            float n1 = uNoise( p.xz * 7.0 + vec2( p.y * 3.0, - p.y * 2.0 ) ), n2 = uNoise( vec2( p.x * 26.0 + 7.0, p.z * 26.0 + p.y * 19.0 ) ), n3 = uNoise( vec2( p.x, p.z + p.y * 0.8 ) * 95.0 );
            // lichen: pale flecks, more on what sees the sky
            float li = smoothstep( 0.68, 0.8, uNoise( vec2( p.x * 17.0 + 31.0, p.z * 17.0 + p.y * 11.0 + 5.0 ) ) ) * smoothstep( 0.35, 0.62, n2 ) * smoothstep( -0.2, 0.5, nW.y ) * 0.5;
            diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.41, 0.42, 0.32 ), li );
            // moss: cushions with a frayed edge on what faces up, more to the north (model north is - z)
            uMoos = smoothstep( 0.0, 0.17, vColor.a * ( 0.25 + 0.8 * smoothstep( 0.05, 0.85, nW.y ) + 0.14 * smoothstep( 0.0, 0.8, - nW.z ) ) + ( n1 - 0.5 ) * 0.75 + ( n2 - 0.5 ) * 0.34 - 0.5 );
            vec3 mo = mix( vec3( 0.045, 0.062, 0.014 ), vec3( 0.15, 0.185, 0.04 ), n3 * ( 0.45 + 0.55 * n2 ) );
            diffuseColor.rgb = mix( diffuseColor.rgb, mo * ( 0.8 + 0.5 * n1 ), uMoos );
            // wet: up to a hand above the water
            uNass = 1.0 - smoothstep( uUW + 0.02, uUW + 0.09 + 0.06 * n1, p.y );
            diffuseColor.rgb *= 1.0 - 0.55 * uNass; }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix( mix( roughnessFactor, 0.22, uNass ), 1.0, uMoos * ( 1.0 - 0.5 * uNass ) );`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal = normalize( mix( normal, nonPerturbedNormal, uMoos * 0.8 ) );`
        );
    });
    return (STEIN = m);
  }
  // The picture is painted cell by cell between the frames (about a second in all): until it is there the plants are not drawn
  function gruen() {
    if (GRUEN) return GRUEN;
    const n = GBUFERBILD.N,
      t = new THREE.DataTexture(new Uint8Array(n * n * 4), n, n, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(4, ANISO);
    t.name = 'ufer:gruen';
    t.needsUpdate = true;
    const m = patchSV(
      new THREE.MeshStandardMaterial({
        map: t,
        alphaTest: 0.42,
        vertexColors: true,
        roughness: 0.78,
        metalness: 0,
        envMapIntensity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    m.name = 'ufer:gruen';
    m.color.setRGB(0.97, 0.96, 0.84); // (a touch warmer: beside the meadow the leaves looked bluish)
    dazu(m, 'ufergruen', sh => {
      // the crown's light on both sides of a card
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'
        )
        // leaves are not varnished: without this the sky lies on them like flour
        .replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.45; reflectedLight.indirectSpecular *= 0.35;'
        )
        // fine blades stay whole in the distance: the smaller pictures of the mip chain thin them out, so their cover is raised with every step
        .replace(
          '#include <alphatest_fragment>',
          `#ifdef USE_MAP
          { vec2 gx = dFdx( vMapUv ) * ${n}.0, gy = dFdy( vMapUv ) * ${n}.0;
            diffuseColor.a *= 1.0 + 0.32 * clamp( 0.5 * log2( max( max( dot( gx, gx ), dot( gy, gy ) ), 1e-4 ) ), 0.0, 4.0 ); }
          #endif
          #include <alphatest_fragment>`
        );
    });
    GRUEN = m;
    const t0 = performance.now(),
      G = GBUFERBILD.malen();
    const weiter = () => {
      const a = performance.now();
      let r = null;
      do r = G.next();
      while (!r.done && performance.now() - a < 14);
      if (!r.done) return void setTimeout(weiter, 0);
      t.image = { data: new Uint8Array(r.value.data.buffer), width: n, height: n };
      t.needsUpdate = true;
      S.ms = Math.round(performance.now() - t0);
      S.fertig = true;
      markDirty(true);
    };
    if (navigator.webdriver) {
      // under a test at once
      let r = G.next();
      while (!r.done) r = G.next();
      t.image = { data: new Uint8Array(r.value.data.buffer), width: n, height: n };
      t.needsUpdate = true;
      S.ms = Math.round(performance.now() - t0);
      S.fertig = true;
    } else setTimeout(weiter, 0);
    return m;
  }
  function kies() {
    if (KIES) return KIES;
    const B = GBUFERBILD.kies(),
      t = new THREE.DataTexture(new Uint8Array(B.data.buffer), B.w, B.h, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / GBUFERBILD.KIES_M, 1 / GBUFERBILD.KIES_M);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = ANISO;
    t.name = 'ufer:kies';
    t.needsUpdate = true;
    KIES = plain({ color: 0xffffff, map: t, roughness: 1 });
    KIES.color.setRGB(1.42, 1.36, 1.24); // washed gravel dries light
    KIES.name = 'ufer:kies';
    return KIES;
  }
  // grey, washed-out wood along the grain, two tones (the photo of weathered boards – the program of every photo material; the photo is dark:
  // 6 % of the light, a board grey from the weather throws back about 20 %)
  const HOLZ = {};
  const holz = braun => {
    const k = braun ? 'braun' : 'grau';
    if (!HOLZ[k]) {
      const m = (HOLZ[k] = pbrMat('weatherwood', {
        fallback: braun ? 0x6f5b45 : 0x8f8374,
        nrm: 1.1,
        rough: 1.05,
        tile: [0.7, 1.5],
      }));
      if (m.map) m.color.setRGB(...(braun ? [1.95, 1.55, 1.2] : [3.1, 2.85, 2.6]));
      m.name = 'ufer:holz:' + k;
    }
    return HOLZ[k];
  };
  // ---------------- geometry ----------------
  function geo(p) {
    const n = GBUFER.netz(p),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(n.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(n.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(n.uv, 2));
    // (only the two materials above read colours: a picture on the ground carries none)
    if (p.m === 'u_stein' || p.m === 'u_gruen') g.setAttribute('color', new THREE.BufferAttribute(n.col, 4));
    g.userData.fuss = n.fuss;
    return g;
  }
  function fest(g, f, wasser) {
    const n = g.attributes.position.count,
      F = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      F[i * 2] = f[0] + (wasser ? GBUFER.WASSER : 0);
      F[i * 2 + 1] = f[1];
    }
    g.userData.fuss = F;
    return g;
  }
  function fuss(list) {
    if (!list.some(g => g.userData.fuss)) return null;
    let n = 0;
    for (const g of list) n += g.attributes.position.count;
    const F = new Float32Array(n * 2).fill(NaN);
    let o = 0;
    for (const g of list) {
      if (g.userData.fuss) F.set(g.userData.fuss, o * 2);
      o += g.attributes.position.count;
    }
    return F;
  }
  // gb_3d.js drape(): the points of one mesh on their feet's ground. e: { g, base, fuss }, toSite, ground, gz: the group's own height
  function stelle(e, r, toSite, ground, gz) {
    const p = e.g.attributes.position,
      b = e.base,
      F = e.fuss;
    let lx = NaN,
      ly = NaN,
      h = 0;
    for (let i = 0; i < p.count; i++) {
      let x = F[i * 2],
        y = F[i * 2 + 1];
      if (x !== x) {
        const q = toSite(r, b[i * 3], -b[i * 3 + 2]);
        p.setY(i, b[i * 3 + 1] + ground(q[0], q[1]) - gz);
        continue;
      }
      if (x !== lx || y !== ly) {
        lx = x;
        ly = y;
        const w = x > GBUFER.WASSER / 2;
        if (w) x -= GBUFER.WASSER;
        const q = toSite(r, x, y);
        h = w ? GBUFER.wasser(q[0], q[1]) : ground(q[0], q[1]);
      }
      p.setY(i, b[i * 3 + 1] + h - gz);
    }
  }
  // the preview at the pointer (gg/gg_geist.js) lays every point on its own ground: what stands in one piece on its foot is bent the other way
  // beforehand – so a bridge spans the ditch while it is still held. → the points for the preview
  function vorschau(e, T, o) {
    const p = e.g.attributes.position.array,
      F = e.fuss,
      q = p.slice(),
      a0 = GBUFER.mitteVon(T, o),
      WZ = GBUFER.mass().WZ;
    for (let i = 0, j = 0; j < p.length; i += 2, j += 3) {
      const x = F[i];
      if (x !== x) continue;
      const z = x > GBUFER.WASSER / 2 ? WZ : GBUFER.prof(a0 - F[i + 1]);
      q[j + 1] = p[j + 1] + z - GBUFER.prof(a0 + p[j + 2]); // (three's z is −y)
    }
    return q;
  }
  // both programs compiled before the first thing stands (when one of the types is chosen)
  let warm = false;
  function vorbereiten() {
    if (warm) return;
    warm = true;
    const g = new THREE.Group(),
      box = new THREE.BoxGeometry(0.1, 0.1, 0.1).toNonIndexed();
    box.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 4).fill(0.5), 4)
    );
    for (const m of [stein(), gruen()]) {
      const x = new THREE.Mesh(box, m);
      x.castShadow = x.receiveShadow = true;
      g.add(x);
    }
    warmUp(g);
    box.dispose();
  }
  KERN.on('gg:arm', a => {
    const K = a && a.art === 'bau' && window.GBKAT,
      T = K ? K.typ(a.id) || K.vorlage(String(a.id).replace(/^v:/, '')) : null;
    if (T && T.ufer) vorbereiten();
  });
  return { S, stein, gruen, kies, holz, geo, fest, fuss, stelle, vorschau, vorbereiten };
})();
window.GBUFERMAT = GBUFERMAT;

// ===================== natur-aussen: fire that moves, the halo of a lamp, sparks (GGSCHEIN) =====================
// What burns or shines in the garden is drawn here, all of it in one go: a field of small sheets that turn to the eye – the tongues of a fire, the still
// drop of a candle, the soft glow round a bulb, sparks that rise –, one instanced mesh, one shader, added to what is behind. Nothing moves on the
// processor: tongues, flicker and sparks run in the shader, every one after its own number. What the light does to the grass, the wall, the chair next to
// it is worked out in gg_dinge_abend.js (GGABEND).
//   GGSCHEIN.merke(g, an, punkte, lampen)   a thing (its group) burns or goes out; both in the thing's own frame as gg_dinge.js collects them
//   GGSCHEIN.frei(key, punkte, lampen)      the same in the world (site metres) for what is no thing: a fire place, a string of lights; null: gone
//   a point: { a: 'feuer' | 'kerze' | 'hof' | 'funke' | 'rauch', p: [x, y, z] (site axes: z up), w, h, k: strength, c: 0x… (halo), fl: flicker 0 … 1, s: number,
//              vor: a halo so far before its middle, towards the eye (m, below 0.49: written behind the comma of its kind) }
//   a lamp: { p, cd, w: reach, gr: size, fl, c, s } → GGABEND.melde
// The clock runs only while something burns, and a still picture is drawn anew only when flames are near the camera.
import * as THREE from 'three';
import { cam, R, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { warmUp } from '../render/render.js';
import { GGABEND } from './gg_dinge_abend.js';
export const GGSCHEIN = (() => {
  const S = { an: 0, n: 0, bauten: 0, warm: false };
  const U = { uT: { value: 0 }, uK: { value: 1 }, uH: { value: 1 }, uR: { value: 0.2 } };
  const AN = new Map(), // group → { k: its name for the lamps, punkte, lampen, n: lamps noted }
    WELT = new Map(); // key → points in the world
  let nr = 0;
  const ART = { feuer: 0, kerze: 1, hof: 2, funke: 3, rauch: 4 };
  let MAT = null,
    FELD = null,
    neu = true;
  function material() {
    if (MAT) return MAT;
    MAT = new THREE.ShaderMaterial({
      name: 'gg-schein',
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aP, aG, aC; attribute float aB; uniform float uT; varying vec2 vUv; varying vec4 vC; varying vec3 vA;
        float sh( float n ) { return fract( sin( n * 127.1 ) * 43758.5453 ); }
        void main() {
          vec3 q = aP.xyz, R = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), O = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
          vec2 g = aG.yz; float k = aG.w, fuss = 0.5;
          if ( aG.x < 1.5 || aG.x > 3.5 ) {
            // flames and smoke stand upright and turn to the eye; seen from above they lean a little towards it
            R = normalize( vec3( R.x, 0.0001, R.z ) ); O = normalize( mix( vec3( 0.0, 1.0, 0.0 ), O, 0.28 ) ); fuss = 0.0;
          } else if ( aG.x > 2.5 ) {
            // a spark: rises, swirls, dies – and starts again somewhere else
            float per = 1.5 + 2.1 * sh( aP.w ), t = uT / per + sh( aP.w + 3.0 ), i = floor( t ), a = 6.283 * sh( aP.w + i * 1.7 ), b = sh( aP.w * 2.0 + i );
            t -= i;
            float r = 0.10 + 0.32 * t * ( 0.4 + b );
            q += vec3( cos( a + t * 3.5 ) * r + 0.12 * t * sin( uT * 0.7 ), t * ( 0.7 + 1.5 * b ), sin( a + t * 3.5 ) * r );
            k *= step( 0.35, b ) * smoothstep( 0.0, 0.06, t ) * ( 1.0 - t ) * ( 0.55 + 0.45 * sin( uT * 31.0 + a * 9.0 ) );
            g *= 0.6 + 0.8 * b;
          } else {
            // a halo lies in front of its lamp, not in it – that of a glowing ball, a paper lantern just before its skin: brightest in the middle
            vec3 z = cameraPosition - q; float vor = aG.x - 2.0; q += z * min( 0.4, ( vor > 0.001 ? vor : min( 0.09, g.x * 0.4 ) ) / max( 0.05, length( z ) ) );
          }
          vec3 w = q + R * ( position.x * g.x ) + O * ( ( position.y - fuss ) * g.y );
          vUv = vec2( position.x + 0.5, position.y ); vC = vec4( aC.rgb, aP.w ); vA = vec3( aG.x, k, aB > -90.0 ? smoothstep( -0.02, 0.10 + g.y * 0.22, w.y - aB ) : 1.0 );
          // the flicker of the whole light
          float f = uT * 5.0 + aP.w * 13.0, j = floor( f ), e = f - j; e = e * e * ( 3.0 - 2.0 * e );
          vA.y *= 1.0 - aC.w * mix( sh( j ), sh( j + 1.0 ), e );
          gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
        }`,
      fragmentShader: `uniform float uT, uK, uH, uR; varying vec2 vUv; varying vec4 vC; varying vec3 vA;
        float fh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float fn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( fh( i ), fh( i + vec2( 1.0, 0.0 ) ), f.x ), mix( fh( i + vec2( 0.0, 1.0 ) ), fh( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        float fb( vec2 p ) { return 0.55 * fn( p ) + 0.28 * fn( p * 2.03 + vec2( 3.1, 1.7 ) ) + 0.17 * fn( p * 4.1 + vec2( 7.7, 5.3 ) ); }
        void main() {
          float v = vUv.y, x = ( vUv.x - 0.5 ) * 2.0, s = vC.a, f, h; vec3 c;
          if ( vA.x < 0.5 ) {
            // a fire: long tongues of noise running upwards, darker threads between them, torn at the tips
            float r = ( uT + s * 17.0 ) * 1.6;
            x += ( fn( vec2( v * 1.5 - r * 0.7, s * 9.1 ) ) - 0.5 ) * v + ( fn( vec2( v * 4.4 - r * 1.6, s * 5.3 ) ) - 0.5 ) * 0.34 * v;
            float n = fb( vec2( x * 2.3 + s * 11.0, v * 1.25 - r ) ), m = fb( vec2( x * 4.2 - s * 7.0, v * 2.4 - r * 1.9 ) );
            float a = min( 1.0, abs( x ) / ( 0.5 + 0.42 * smoothstep( 0.0, 0.3, v ) ) );
            float q = ( 1.0 - a * a ) * ( 0.26 + 1.04 * n ) - v * 0.92 + ( m - 0.5 ) * ( 0.4 + 0.25 * v );
            f = smoothstep( 0.0, 0.34, q ) * smoothstep( 0.0, 0.16, v + 0.1 * ( m - 0.5 ) ) * ( 1.0 - smoothstep( 0.84, 1.0, v ) ) * ( 1.0 - smoothstep( 0.8, 1.0, abs( vUv.x - 0.5 ) * 2.0 ) );
            h = smoothstep( 0.2, 0.62, q ) * smoothstep( 0.02, 0.26, v ) * ( 1.0 - 0.75 * v ) * ( 0.25 + 1.25 * m );
            c = vec3( 1.0, 0.17 + 0.16 * f + 0.33 * h, 0.012 + 0.022 * f + 0.17 * h * h ) * ( 0.26 + 0.62 * f + 1.7 * h ) * f * 0.85 * uK;
          } else if ( vA.x < 1.5 ) {
            // a candle: a drop, its tip leaning a little in the air, dark round the wick, blue at the foot
            float t = uT * 1.2 + s * 23.0, e;
            x += ( fn( vec2( t, s ) ) - 0.5 ) * 0.5 * v * v + ( fn( vec2( t * 3.3, s + 7.0 ) ) - 0.5 ) * 0.18 * v;
            h = v / ( 0.8 + 0.18 * fn( vec2( t * 1.4, s + 3.0 ) ) );
            e = abs( x ) / max( 0.02, 0.98 * pow( clamp( h, 0.0, 1.0 ), 0.5 ) * pow( clamp( 1.0 - h, 0.0, 1.0 ), 0.86 ) );
            f = ( 1.0 - smoothstep( 0.6, 1.12, e ) ) * step( h, 1.0 );
            float b = ( 1.0 - smoothstep( 0.0, 0.3, h ) ) * f;
            c = vec3( 1.0, 0.52 + 0.24 * ( 1.0 - smoothstep( 0.1, 1.0, e ) ), 0.15 + 0.28 * ( 1.0 - smoothstep( 0.0, 0.9, e ) ) );
            c *= ( 0.7 + 1.7 * ( 1.0 - smoothstep( 0.15, 0.95, e ) ) * smoothstep( 0.1, 0.38, h ) ) * ( 0.25 + 0.75 * smoothstep( 0.05, 0.36, h + 0.25 * e * e ) );
            c = ( c * ( 1.0 - 0.75 * b ) + vec3( 0.03, 0.07, 0.42 ) * b ) * f * uK;
          } else if ( vA.x < 2.5 ) {
            // the glow round a lamp as an eye sees it: tight and bright, then wide and faint
            float r = min( 1.0, length( vec2( x, v * 2.0 - 1.0 ) ) ), w = 1.0 - r;
            c = vC.rgb * ( 0.62 * exp( -r * r * 26.0 ) + 0.2 * w * w * w + 0.05 * w * w ) * w * uH;
          } else if ( vA.x < 3.5 ) {
            float r = min( 1.0, length( vec2( x, v * 2.0 - 1.0 ) ) );
            c = vec3( 1.0, 0.36, 0.07 ) * ( 1.0 - r ) * ( 1.0 - r ) * 5.0 * uK;
          } else {
            // the smoke of an open fire: thin pale threads that rise, sway, spread and fade; the fire's red on them only just over the flames
            float r = uT * 0.34 + s * 9.0, b = 0.13 + 0.8 * pow( v, 0.75 );
            x -= ( fn( vec2( v * 1.2 - r * 0.55, s * 3.1 ) ) - 0.45 ) * 0.95 * v;
            float n = fb( vec2( x * 1.5 / b + s * 7.0, v * 2.3 - r * 1.5 ) ), m = fb( vec2( x * 3.6 / b - s, v * 5.2 - r * 2.5 ) );
            float e = 1.0 - smoothstep( 0.15, 1.0, abs( x ) / b );
            f = e * smoothstep( 0.36, 0.86, n + 0.34 * ( m - 0.5 ) ) * smoothstep( 0.0, 0.1, v ) * pow( 1.0 - v, 1.35 ) * ( 1.0 - smoothstep( 0.82, 1.0, abs( vUv.x - 0.5 ) * 2.0 ) );
            c = ( vec3( 0.52, 0.54, 0.58 ) * uR + vec3( 1.0, 0.36, 0.1 ) * 0.09 * uK * ( 1.0 - smoothstep( 0.02, 0.3, v ) ) ) * f;
          }
          gl_FragColor = vec4( c * vA.y * vA.z, 1.0 );
        }`,
    });
    return MAT;
  }
  // ---------------- the field: one mesh, its instances written anew when something is lit, put out or moved ----------------
  const KAP = 64;
  function feld(n) {
    if (FELD && FELD.kap >= n) return FELD;
    const kap = Math.max(KAP, Math.ceil((n * 1.4) / 64) * 64),
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const A = {};
    for (const [k, w] of [
      ['aP', 4],
      ['aG', 4],
      ['aC', 4],
      ['aB', 1],
    ]) {
      A[k] = new THREE.InstancedBufferAttribute(new Float32Array(kap * w), w);
      A[k].setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, A[k]);
    }
    g.instanceCount = 0;
    const m = new THREE.Mesh(g, material());
    m.name = 'gg-schein';
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = false;
    m.renderOrder = 6; // after what is see-through (glass 2, smoke 4)
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.visible = false;
    if (FELD) {
      scene.remove(FELD.m);
      FELD.m.geometry.dispose();
    }
    scene.add(m);
    FELD = { m, A, kap };
    if (!S.warm) {
      // the only program of these lights, made ready before the first one is lit
      S.warm = true;
      const w = new THREE.Mesh(g, material());
      setTimeout(() => warmUp(w), 60);
    }
    return FELD;
  }
  const C = new THREE.Color(),
    P = new THREE.Vector3(),
    NAH = { n: 0, L: [] }; // where flames are (three's world), for the clock
  const sieht = g => {
    // (planer „Ideen“: it is being built just now, grund/ideen/bau_schau.js – no flame over an empty place)
    if (g.userData.baut) return false;
    for (let q = g; q; q = q.parent) if (!q.visible) return false;
    return !!g.parent;
  };
  function schreibe() {
    neu = false;
    S.bauten++;
    let n = 0;
    for (const L of AN.values()) n += L.punkte.length;
    for (const L of WELT.values()) n += L.length;
    const F = feld(n);
    let i = 0;
    NAH.L.length = 0;
    const setz = (q, x, y, z, s) => {
      const art = ART[q.a];
      F.A.aP.setXYZW(i, x, y, z, (q.s ?? 0.37) + ((x * 0.37 + z * 0.61) % 1)); // the same thing elsewhere burns to another rhythm
      F.A.aG.setXYZW(i, art === 2 ? 2 + Math.min(0.48, (q.vor || 0) * s) : art, q.w * s, q.h * s, q.k ?? 1);
      C.setHex(q.c ?? 0xffa850);
      F.A.aC.setXYZW(i, C.r, C.g, C.b, q.fl ?? 0);
      // the glow ends softly where the ground is (a sheet that dips into the lawn would be cut off along a line)
      F.A.aB.setX(i, art === 2 && q.b !== undefined ? y - q.b * s : -99);
      i++;
      if (art < 2 || art === 3) NAH.L.push([x, y, z, art === 0 ? 1 : 0.35]);
    };
    for (const [g, L] of AN) {
      g.updateWorldMatrix(true, false);
      const s = g.matrixWorld.getMaxScaleOnAxis(),
        da = sieht(g);
      L.lampen.forEach((q, j) => {
        P.set(q.p[0], q.p[2], -q.p[1]).applyMatrix4(g.matrixWorld);
        GGABEND.melde(L.k + j, {
          x: P.x,
          y: -P.z,
          z: P.y,
          farbe: q.c,
          cd: q.cd,
          weite: q.w,
          gr: q.gr,
          fl: q.fl,
          s: q.s + (P.x * 3.1 + P.z * 1.7),
          an: da,
        });
      });
      if (!da) continue;
      for (const q of L.punkte) {
        P.set(q.p[0], q.p[2], -q.p[1]).applyMatrix4(g.matrixWorld);
        setz(q, P.x, P.y, P.z, s);
      }
    }
    for (const L of WELT.values()) for (const q of L) setz(q, q.p[0], q.p[2], -q.p[1], 1);
    F.m.geometry.instanceCount = i;
    F.m.visible = i > 0;
    for (const k of Object.keys(F.A)) F.A[k].needsUpdate = true;
    S.n = i;
    markDirty();
  }
  // by day a lamp hardly shines, at dusk it does: the strength follows the sun; flames keep their look whatever the exposure is
  function hell() {
    const d = sun.visible ? Math.min(1, Math.max(0, sun.intensity) / 1.4) : 0;
    U.uH.value = 1 - 0.88 * d;
    U.uK.value = 1.9 / Math.max(0.7, R.toneMappingExposure || 1.5);
    U.uR.value = 0.035 + 0.3 * d; // smoke has no light of its own: pale by day, a breath of grey at night
  }
  const SIG = new Map();
  const lage = g => {
    const e = g.matrixWorld.elements;
    return e[12].toFixed(3) + e[13].toFixed(3) + e[14].toFixed(3) + e[0].toFixed(3) + e[2].toFixed(3) + sieht(g);
  };
  const aus = L => L.lampen.forEach((q, j) => GGABEND.weg(L.k + j));
  function merke(g, an, punkte, lampen) {
    const alt = AN.get(g);
    if (alt) aus(alt);
    if (an && ((punkte && punkte.length) || (lampen && lampen.length)))
      AN.set(g, { k: alt ? alt.k : 'ding' + ++nr + ':', punkte: punkte || [], lampen: lampen || [] });
    else if (!AN.delete(g)) return;
    else SIG.delete(g);
    S.an = AN.size + WELT.size;
    neu = true;
    hell();
  }
  const FREIL = new Map(); // key → its lamps
  function frei(key, punkte, lampen) {
    for (let j = (FREIL.get(key) || []).length - 1; j >= 0; j--) GGABEND.weg('frei:' + key + ':' + j);
    FREIL.delete(key);
    if (punkte && punkte.length) WELT.set(key, punkte);
    else if (!WELT.delete(key)) return;
    if (punkte && lampen && lampen.length) {
      FREIL.set(key, lampen);
      lampen.forEach((q, j) =>
        GGABEND.melde('frei:' + key + ':' + j, {
          x: q.p[0],
          y: q.p[1],
          z: q.p[2],
          farbe: q.c,
          cd: q.cd,
          weite: q.w,
          gr: q.gr,
          fl: q.fl,
          s: q.s,
        })
      );
    }
    S.an = AN.size + WELT.size;
    neu = true;
    hell();
  }
  let acc = 0,
    bild = 0;
  KERN.tick(dt => {
    if (!AN.size && !WELT.size) {
      if (neu && FELD) schreibe();
      return;
    }
    U.uT.value = (U.uT.value + Math.min(dt, 0.1)) % 1000;
    acc += dt;
    bild += dt;
    if (acc > 0.2) {
      acc = 0;
      hell();
      for (const g of AN.keys()) {
        if (!g.parent) {
          aus(AN.get(g));
          AN.delete(g);
          SIG.delete(g);
          neu = true;
          continue;
        }
        const s = lage(g);
        if (SIG.get(g) !== s) {
          SIG.set(g, s);
          neu = true;
        }
      }
      S.an = AN.size + WELT.size;
    }
    if (neu) schreibe();
    // flames within sight keep the picture alive: a fire from afar less often than a candle on the table in front of one
    let takt = 9;
    for (const [x, y, z, k] of NAH.L) {
      const d = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) / k;
      takt = Math.min(takt, d < 14 ? 0.03 : d < 34 ? 0.08 : d < 70 ? 0.25 : 9);
    }
    if (bild >= takt) {
      bild = 0;
      markDirty(false, true);
    }
  }, 'gg/gg_dinge_schein');
  return { S, AN, WELT, U, material, merke, frei, hell, schreibe, neu: () => (neu = true) };
})();
window.GGSCHEIN = GGSCHEIN;

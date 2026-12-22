// ===================== natur-aussen: fire that moves, the halo of a lamp, its pool of light (GGSCHEIN) =====================
// The things of the garden shine without a light of their own (no new point lights: the garden has one, garden/garten_in.js, it goes to the lit lamp
// next to the walker). What the eye sees of all the others is drawn: a soft halo round the bulb and a pool of light on the ground – sheets with one
// round picture, added to what is behind them (the material of the smoke puffs in gg_feuer.js, so no new shader program), fainter by day. Flames
// are crossed sheets with one small shader of moving noise (the only new program, made ready when the first thing with a flame is built): a fire's
// tongues or the still drop of a candle, by the sheet's own coordinates (gg_dinge_daten.js geo 'lohe').
// The clock runs only while something burns; the picture is drawn anew for it only when the camera is near.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { warmUp } from '../render/render.js';
export const GGSCHEIN = (() => {
  const S = { an: 0, warm: false };
  const U = { uT: { value: 0 }, uK: { value: 1 } };
  const AN = new Set();
  let FM = null,
    TEX = null;
  const SM = {};
  function flamme() {
    if (FM) return FM;
    FM = new THREE.ShaderMaterial({
      name: 'gg-flamme',
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `uniform float uT, uK; varying vec2 vUv;
        float fh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float fn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( fh( i ), fh( i + vec2( 1.0, 0.0 ) ), f.x ), mix( fh( i + vec2( 0.0, 1.0 ) ), fh( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
        void main() {
          float s = floor( vUv.x ), u = fract( vUv.x ), k = floor( vUv.y ), v = fract( vUv.y ), f; vec3 c;
          if ( k > 0.5 ) {
            // a candle: a drop, its tip leaning a little in the air, blue at the wick
            float t = uT * 1.3 + s * 3.7, x = ( u - 0.5 ) * 2.0 + ( fn( vec2( t, s ) ) - 0.5 ) * 0.9 * v * v + ( fn( vec2( t * 3.1, s + 7.0 ) ) - 0.5 ) * 0.25 * v;
            float h = v / ( 0.86 + 0.14 * fn( vec2( t * 1.7, s + 3.0 ) ) ), w = 0.74 * pow( clamp( h, 0.0, 1.0 ), 0.5 ) * pow( clamp( 1.0 - h, 0.0, 1.0 ), 0.7 ) * 1.6;
            f = 1.0 - smoothstep( w * 0.45, w + 0.04, abs( x ) );
            c = mix( vec3( 1.0, 0.45, 0.1 ), vec3( 1.0, 0.86, 0.55 ), clamp( 1.25 - abs( x ) / max( w, 0.05 ) - h * 0.35, 0.0, 1.0 ) );
            c = mix( vec3( 0.12, 0.2, 0.7 ), c, smoothstep( 0.04, 0.3, h ) ) * 1.5;
          } else {
            // a fire: noise running upwards, wide at the root, torn into tongues at the tips
            float t = uT * 1.55 + s * 5.3, x = ( u - 0.5 ) * 2.0;
            x += ( fn( vec2( v * 2.2 - t * 0.9, s * 1.7 ) ) - 0.5 ) * 0.7 * v;
            float n = 0.6 * fn( vec2( u * 3.4 + s, v * 2.3 - t * 1.35 ) ) + 0.4 * fn( vec2( u * 7.3 - s, v * 5.2 - t * 2.3 ) );
            float w = ( 1.0 - v ) * 1.12 - abs( x ) * ( 0.62 + 0.75 * v );
            f = smoothstep( 0.06, 0.5, w + ( n - 0.5 ) * 0.95 );
            f *= smoothstep( 0.0, 0.05, v ) * ( 1.0 - smoothstep( 0.8, 1.0, v ) ) * ( 1.0 - smoothstep( 0.8, 1.0, abs( ( u - 0.5 ) * 2.0 ) ) );
            c = mix( vec3( 0.95, 0.16, 0.015 ), vec3( 1.0, 0.56, 0.16 ), smoothstep( 0.25, 0.8, f ) );
            c = mix( c, vec3( 1.0, 0.85, 0.5 ), smoothstep( 0.75, 1.0, f ) * ( 1.0 - v ) * 0.75 );
          }
          gl_FragColor = vec4( c * f * uK, 1.0 );
        }`,
    });
    return FM;
  }
  // a round shine: bright in the middle, running out softly
  function bild() {
    if (TEX) return TEX;
    const n = 128,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const c = cv.getContext('2d'),
      I = c.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const r = Math.min(1, Math.hypot(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1)),
          v = 0.62 * Math.pow(1 - r, 3.2) + 0.38 * Math.pow(1 - r, 1.7) * (1 - r),
          i = (y * n + x) * 4;
        I.data[i] = I.data[i + 1] = I.data[i + 2] = 255;
        I.data[i + 3] = Math.round(255 * v);
      }
    c.putImageData(I, 0, 0);
    TEX = new THREE.CanvasTexture(cv);
    TEX.colorSpace = THREE.SRGBColorSpace;
    return TEX;
  }
  // rot: the shine of a fire
  function schein(rot) {
    const k = rot ? 'rot' : 'warm';
    if (!SM[k]) {
      SM[k] = new THREE.MeshBasicMaterial({
        name: 'gg-schein-' + k,
        map: bild(),
        color: rot ? 0xff8038 : 0xffbe72,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      hell(true);
    }
    return SM[k];
  }
  // by day a lamp hardly shines, at dusk it does: the strength follows the sun
  let letzte = -1;
  function hell(neu) {
    const d = sun.visible ? Math.min(1, Math.max(0, sun.intensity) / 1.4) : 0;
    if (!neu && Math.abs(d - letzte) < 0.02) return;
    letzte = d;
    for (const m of Object.values(SM)) m.opacity = 0.62 - 0.54 * d;
    U.uK.value = 1.15 - 0.15 * d;
  }
  // a mesh of flames or shine as it must be drawn: no shadow, after what is see-through, never in the way of a click
  function richte(m, art) {
    m.castShadow = m.receiveShadow = false;
    m.renderOrder = art === 'lohe' ? 6 : 5;
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.userData.schein = art;
    if (art === 'lohe' && !S.warm) {
      S.warm = true;
      const w = new THREE.Mesh(m.geometry, flamme());
      setTimeout(() => warmUp(w), 60);
    }
  }
  function merke(g, an) {
    if (an) AN.add(g);
    else AN.delete(g);
    S.an = AN.size;
    hell(false);
  }
  let acc = 0;
  const P = new THREE.Vector3();
  KERN.tick(dt => {
    if (!AN.size) return;
    U.uT.value = (U.uT.value + Math.min(dt, 0.1)) % 1000;
    acc += dt;
    if (acc < 0.06) return;
    acc = 0;
    hell(false);
    let nah = false;
    for (const g of AN) {
      if (!g.parent) {
        AN.delete(g);
        continue;
      }
      if (nah) continue;
      let lohe = g.userData.lohe;
      if (lohe === undefined) {
        lohe = false;
        g.traverse(m => {
          if (m.userData.schein === 'lohe') lohe = true;
        });
        g.userData.lohe = lohe;
      }
      if (lohe && P.setFromMatrixPosition(g.matrixWorld).distanceTo(cam.position) < 24) nah = true;
    }
    S.an = AN.size;
    if (nah) markDirty();
  }, 'gg/gg_dinge_schein');
  return { S, AN, flamme, schein, richte, merke, hell, U };
})();

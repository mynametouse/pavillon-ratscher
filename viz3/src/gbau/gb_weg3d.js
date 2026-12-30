// ===================== natur-wege 2: what lies on the ground in free forms, drawn (GBWEG3D) =====================
// The free surfaces of gb_weg.js (K.netz: gravel, chippings, bark, soil laid into an outline; loose stones, blades, edgings) as three.js geometry and
// material. One program of its own ('wegflur'): the photo of the grain with its height in the alpha channel and its normals, seen at two sizes that take
// turns (no tiles); each point brings its tone, how trodden it is and its distance from the edge. The rest is drawn per pixel, with a soft noise: the edge
// frays by hands' breadths, the thinner the cover the higher a grain must stand to be left – single stones on a hem of dark soil and moss, then lawn –, the
// trodden middle is lighter and firmer, at the sides humus and algae darken what lies deep. Cut out, nothing see-through. Everything loose, bricks and
// steel are a plain material with colours per point (the program of the animals), wood and stones are photos with a tone per piece.
// Pictures: extra/natur-wege (CC0, sources in QUELLE.md), 512 px, fetched when the first such surface is built; until then a painted grain.
//   GBWEG3D.mat(key, holen)       the material of a key 'weg_…' (holen(key): a material of gb_3d.js)
//   GBWEG3D.netz(p)               a K.netz part as geometry in the group's frame
//   GBWEG3D.schatten(key)         does it throw a shadow
//   GBWEG3D.lege(L, e, toSite)    called when a thing is laid on the ground: the picture in site metres, broad tones, damp places
//   GBWEG3D.treffen(LIVE, toSite, drape)   where ways meet each other, a bed or a meadow (see there)
//   GBWEG3D.bereit                Promise: the pictures asked for so far are there (tests, catalogue pictures)
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { ANISO, markDirty, patchSV, pbrMat, plain, TXL } from '../core/assets.js';
import { GBFORM } from './gb_form.js';
import { GBWEG } from './gb_weg.js';
import { GBPFLASTER3D } from './gb_pflaster3d.js'; // v65-dinge
import { GBWEGGRUEN } from './gb_weg_gruen.js';
import { GBGRUEN } from './gb_gruen.js';
import { GBKARTEN } from './gb_karten.js';
import { GBLINBILD } from './gb_linie_bild.js';
export const GBWEG3D = (() => {
  const S = { bilder: 0, fehlt: [], laden: [], lege: 0, treffen: 0 };
  Object.assign(GBGRUEN.ARTEN, GBWEGGRUEN.ARTEN); // the plants of the ways are built with those of the beds
  // datei: the picture's name, kachel: metres it covers, ton: a factor on its colour, grund: the painted grain until it is there
  // … saum: the width over which its edge thins out, moos: moss inside too, hell: how light its trodden middle is against its mean tone
  const FLUR = {
    weg_kies: {
      datei: 'kies',
      kachel: 1.1,
      ton: [0.84, 0.77, 0.67],
      grund: 0x9b9282,
      nrm: 1,
      rauh: 0.95,
      saum: 0.26,
      moos: 0,
      hell: 1.1,
    },
    weg_splitt: {
      datei: 'splitt',
      kachel: 1,
      ton: [1, 1, 1],
      grund: 0x86847f,
      nrm: 1,
      rauh: 0.95,
      saum: 0.2,
      moos: 0,
      hell: 1.12,
    },
    weg_mulch: {
      datei: 'mulch',
      kachel: 1.2,
      ton: [1, 1, 1],
      grund: 0x54402f,
      nrm: 1.1,
      rauh: 1,
      saum: 0.24,
      moos: 0,
      hell: 1.18,
      saft: 0.45,
    },
    weg_erde: {
      datei: 'erde',
      kachel: 1.4,
      ton: [1, 1, 1],
      grund: 0x6b5a45,
      nrm: 1,
      rauh: 1,
      saum: 0.2,
      moos: 0.75,
      hell: 1.5,
      // (v25-stimmig: the bed between slabs. Drawn towards the eye by the slope of the view it rose above its own slabs from ten metres on: a path of stone
      // looked like bark from the bird's eye, a stone terrace like bare earth)
      vor: [0, -1],
    },
  };
  // v65-dinge: paving is a covering too, with a program of its own (gb_pflaster3d.js); its picture lies along the bond, not in metres of the garden
  const PFLASTER = { eigen: true, sanft: 0.5 },
    flurVon = key => FLUR[key] || (key.startsWith('weg_pf_') ? PFLASTER : null),
    flach = key => !!flurVon(key);
  const A0 = 0.35; // the alpha of the lowest grain (a picture's colour is lost where its alpha is near nothing)

  // ---------------- pictures ----------------
  // a painted grain: pebbles of many greys with their height in the alpha – what one sees for the moment until the photo is there
  function gemalt(hex) {
    const N = 128,
      c = document.createElement('canvas');
    c.width = c.height = N;
    const q = c.getContext('2d'),
      I = q.createImageData(N, N),
      B = new THREE.Color(hex).convertLinearToSRGB(),
      P = [];
    let seed = 7919 + (hex % 9973);
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 700; i++) P.push([r() * N, r() * N, 2 + r() * 3.4, 0.72 + r() * 0.5]);
    const H = new Float32Array(N * N),
      T = new Float32Array(N * N).fill(0.55);
    for (const [x, y, s, t] of P)
      for (let j = -5; j <= 5; j++)
        for (let i = -5; i <= 5; i++) {
          const d = Math.hypot(i, j) / s;
          if (d >= 1) continue;
          const u = (Math.floor(x + i + N) % N) + (Math.floor(y + j + N) % N) * N,
            h = Math.sqrt(1 - d * d) * (s / 5.4);
          if (h > H[u]) {
            H[u] = h;
            T[u] = t * (0.8 + 0.3 * h);
          }
        }
    for (let i = 0; i < N * N; i++) {
      I.data[i * 4] = Math.min(255, B.r * 255 * T[i]);
      I.data[i * 4 + 1] = Math.min(255, B.g * 255 * T[i]);
      I.data[i * 4 + 2] = Math.min(255, B.b * 255 * T[i]);
      I.data[i * 4 + 3] = 255 * (A0 + (1 - A0) * H[i]);
    }
    q.putImageData(I, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  let EBEN = null;
  const eben = () => {
    if (!EBEN) {
      EBEN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
      EBEN.needsUpdate = true;
    }
    return EBEN;
  };
  function hole(m, datei) {
    for (const [slot, art] of [
      ['map', 'col'],
      ['normalMap', 'nrm'],
    ])
      S.laden.push(
        new Promise(fertig =>
          TXL.load(
            `${BASE}natur/${datei}_${art}.webp`,
            t => {
              t.wrapS = t.wrapT = THREE.RepeatWrapping;
              if (slot === 'map') t.colorSpace = THREE.SRGBColorSpace;
              t.anisotropy = ANISO;
              const alt = m[slot];
              m[slot] = t;
              if (alt && alt !== EBEN) alt.dispose();
              S.bilder++;
              markDirty(true);
              fertig(true);
            },
            undefined,
            () => {
              S.fehlt.push(datei + '_' + art);
              fertig(false);
            }
          )
        )
      );
  }
  // ---------------- materials ----------------
  let RAUSCH = null;
  function rauschen() {
    if (!RAUSCH) {
      const B = GBWEG.rauschbild();
      RAUSCH = new THREE.DataTexture(B.px, B.n, B.n, THREE.RGBAFormat, THREE.UnsignedByteType);
      RAUSCH.wrapS = RAUSCH.wrapT = THREE.RepeatWrapping;
      RAUSCH.magFilter = THREE.LinearFilter;
      RAUSCH.minFilter = THREE.LinearMipmapLinearFilter;
      RAUSCH.generateMipmaps = true;
      RAUSCH.needsUpdate = true;
      RAUSCH.name = 'weg-rauschen';
    }
    return RAUSCH;
  }
  // wgK: metres a picture covers, width of the thinning edge, moss inside the edge too (soil between slabs), how light the trodden middle gets; wgG0: how much
  // humus and green lies between the grains at the sides
  const KOPF = `uniform sampler2D wgRausch;
uniform vec4 wgK;
uniform float wgG0;
float wgM = 0.0, wgT2 = 0.0;
vec2 wgU2 = vec2( 0.0 );
// v25-blick: what the wind leaves on it – a dry leaf or a scrap of bark in a cell of a hand's breadth or two, each its own shape and turn (rgb, cover)
float wgHs( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
vec4 wgFund( vec2 q, float fw ) {
  vec2 p = q / 0.42, i = floor( p ); float a = wgHs( i + 7.1 ), b = wgHs( i.yx + 19.7 ), w = wgHs( i + 41.3 ) * 6.2832;
  vec2 o = ( fract( p ) - 0.5 - 0.7 * vec2( a - 0.5, b - 0.5 ) ) * 0.42, d = mat2( cos( w ), - sin( w ), sin( w ), cos( w ) ) * o;
  float l = mix( 0.012, 0.03, a ); d.y += ( b - 0.5 ) * d.x * d.x * 22.0;
  float e = length( vec2( d.x / l, d.y / ( l * mix( 0.28, 0.62, b ) * ( 1.0 - 0.55 * d.x / l ) ) ) );
  vec3 c = mix( vec3( 0.21, 0.125, 0.045 ), vec3( 0.105, 0.062, 0.03 ), wgHs( i + 3.3 ) ) * ( 0.8 + 0.4 * smoothstep( 0.0, 0.004, abs( d.y ) ) );
  return vec4( c, step( wgHs( i + 11.9 ), 0.3 ) * ( 1.0 - smoothstep( 0.85, 1.0 + fw / l, e ) ) );
}
`,
    FARBGANG = `{ vec2 wgP = vMapUv * wgK.x;   // metres of the garden
  vec4 wgN = texture2D( wgRausch, wgP * 0.145 ), wgF = texture2D( wgRausch, wgP * 0.83 );
  // the same grain turned and larger, in patches: no tiles, here coarser, there finer
  wgU2 = vec2( - vMapUv.y, vMapUv.x ) * 0.71 + 0.37;
  vec4 wgA = texture2D( map, vMapUv ), wgB = texture2D( map, wgU2 );
  wgT2 = smoothstep( 0.42, 0.6, wgN.r + ( wgB.a - wgA.a ) * 0.3 );
  vec4 wgC = mix( wgA, wgB, wgT2 );
  float wgH = clamp( ( wgC.a - ${A0.toFixed(2)} ) / ${(1 - A0).toFixed(2)}, 0.0, 1.0 );   // how high the grain stands here
  float wgHell = vColor.r, wgS = ( vColor.a - 0.5 ) * 1.2;   // metres inside the edge
  float wgFw = length( fwidth( wgP ) );
  bool wgFest = vColor.a > 0.995;   // it ends at an edging, or it is far from the edge
  float wgE = wgS + ( wgN.g - 0.5 ) * 0.24 + ( wgF.g - 0.5 ) * 0.12;
  float wgD = wgFest ? 1.0 : smoothstep( 0.0, wgK.y, wgE );   // the cover, 0 to 1
  float wgR = wgD * 1.18 + ( wgH - 1.0 ) * 0.66;   // the thinner the cover, the higher a grain must stand to be left
  float wgMoos = smoothstep( 0.42, 0.66, wgN.a + ( wgF.b - 0.5 ) * 0.25 );
  vec3 wgErde = mix( vec3( 0.118, 0.09, 0.06 ), vec3( 0.125, 0.16, 0.04 ), wgMoos ) * ( 0.5 + 1.0 * wgF.b );
  wgM = smoothstep( 0.3, 0.72, vColor.b / max( vColor.r, 0.001 ) + ( wgN.b - 0.5 ) * 0.22 + ( wgF.r - 0.5 ) * 0.3 );
  if ( wgR < 0.0 ) {
    // a hem of soil and moss between the last stones and the first blades
    if ( wgS + ( wgF.r - 0.5 ) * 0.17 + ( wgN.g - 0.5 ) * 0.08 + ( wgF.b - 0.5 ) * 0.07 < 0.035 ) discard;
    diffuseColor.rgb = wgErde * wgHell;
  } else {
    vec3 wgG = wgC.rgb, wgMittel = textureLod( map, vMapUv, 9.0 ).rgb;
    // dust and fines between the stones of the trodden middle: lighter and flatter
    wgG = mix( wgG, wgMittel * wgK.w, wgM * ( 0.62 - 0.42 * wgH ) );
    // at the sides lies humus between them, green in the damp; soil between slabs is mossy everywhere
    float wgQ = max( wgFest ? 0.0 : 1.0 - smoothstep( 0.05, 0.42, wgE ), wgK.z * wgMoos ) * ( 1.0 - 0.8 * wgH );
    wgG = mix( wgG, wgErde * 1.25, wgQ * wgG0 );
    diffuseColor.rgb *= wgG * vec3( vColor.r, vColor.g, vColor.g * vColor.g / max( vColor.r, 0.001 ) ) * mix( 0.6, 1.0, smoothstep( 0.0, 0.2, wgR ) );
    // v25-blick: a place is not of one tone – swept pale here, damp and dark there, warmer and greyer by the load; a leaf now and then
    diffuseColor.rgb *= ( 0.78 + 0.3 * wgN.a + 0.16 * wgF.r ) * mix( vec3( 1.05, 1.0, 0.92 ), vec3( 0.95, 1.0, 1.04 ), smoothstep( 0.3, 0.7, wgN.g ) );
    if ( wgFw < 0.03 ) { vec4 wgL = wgFund( wgP, wgFw ); diffuseColor.rgb = mix( diffuseColor.rgb, wgL.rgb, wgL.a * ( 1.0 - smoothstep( 0.015, 0.03, wgFw ) ) ); }
  }
  diffuseColor.a = 1.0; }`,
    NORMALE = `vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0, mapN2 = texture2D( normalMap, wgU2 ).xyz * 2.0 - 1.0;
	mapN = mix( mapN, vec3( mapN2.y, - mapN2.x, mapN2.z ), wgT2 );
	mapN.xy *= normalScale * ( 1.0 - 0.5 * wgM );`;
  function flur(key) {
    const B = FLUR[key],
      m = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(...B.ton),
        map: gemalt(B.grund),
        normalMap: eben(),
        vertexColors: true,
        roughness: B.rauh,
        metalness: 0,
        envMapIntensity: 0.8,
      });
    m.normalScale.set(B.nrm, B.nrm);
    // drawn a little towards the eye, so that the ground below never flickers through
    m.polygonOffset = true;
    [m.polygonOffsetFactor, m.polygonOffsetUnits] = B.vor || [-2, -4];
    m.name = key;
    const K = new THREE.Vector4(B.kachel, B.saum, B.moos, B.hell);
    m.onBeforeCompile = sh => {
      sh.uniforms.wgRausch = { value: rauschen() };
      sh.uniforms.wgK = { value: K };
      sh.uniforms.wgG0 = { value: B.saft ?? 0.85 };
      sh.fragmentShader =
        KOPF +
        sh.fragmentShader
          .replace('#include <map_fragment>', '')
          .replace('#include <color_fragment>', FARBGANG)
          .replace(
            '#include <normal_fragment_maps>',
            THREE.ShaderChunk.normal_fragment_maps.replace(
              /vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;\s*mapN\.xy \*= normalScale;/,
              NORMALE
            )
          );
    };
    m.customProgramCacheKey = () => 'wegflur';
    patchSV(m);
    hole(m, B.datei);
    return m;
  }
  let FARBE = null; // everything with colours per point: loose stones, blades, edgings, pegs
  const farbe = () =>
    FARBE || (FARBE = plain({ vertexColors: true, roughness: 0.92, metalness: 0, envMapIntensity: 0.75 }));
  let HOLZ = null; // edgings and boards of wood: the photo of weathered boards, a tone per piece
  const holz = () => {
    if (!HOLZ) {
      HOLZ = pbrMat('deck', { fallback: 0x6f665a, nrm: 1, rough: 1.2, env: 0.7 });
      HOLZ.vertexColors = true;
      HOLZ.name = 'weg_holz';
    }
    return HOLZ;
  };
  function mat(key, holen) {
    if (FLUR[key]) return flur(key);
    if (key.startsWith('weg_pf_')) return GBPFLASTER3D.mat(key, rauschen);
    if (key === 'weg_randstein') return GBLINBILD.mat('ln_beton');
    if (key === 'weg_feld') return GBLINBILD.mat('ln_stein'); // field stones: with those of the dry-stone walls, moss in patches
    if (key === 'weg_holz') return holz();
    if (/^weg_(feld|platte)[123]$/.test(key) && holen) return holen('gel_stein' + key.slice(-1)); // (feld1 … 3: stones of the beds)
    return farbe();
  }
  // (edgings, slabs and boards stand up; what lies flat or is a few millimetres high throws none one could see)
  const schatten = key => /^weg_(rand|feld|platte|holz)/.test(key);

  // ---------------- geometry ----------------
  function netz(p) {
    const T = p.tri,
      n = T.length,
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      uv = new Float32Array(n * 2),
      F = p.f || p.c,
      fk = p.f ? 4 : 3,
      col = F ? new Float32Array(n * fk) : null;
    for (let i = 0; i < n; i++) {
      const j = T[i];
      pos[i * 3] = p.pos[j * 3];
      pos[i * 3 + 1] = p.pos[j * 3 + 2];
      pos[i * 3 + 2] = -p.pos[j * 3 + 1];
      if (p.nor) {
        nor[i * 3] = p.nor[j * 3];
        nor[i * 3 + 1] = p.nor[j * 3 + 2];
        nor[i * 3 + 2] = -p.nor[j * 3 + 1];
      } else nor[i * 3 + 1] = 1;
      uv[i * 2] = p.uv ? p.uv[j * 2] : p.pos[j * 3];
      uv[i * 2 + 1] = p.uv ? p.uv[j * 2 + 1] : p.pos[j * 3 + 1];
      if (col) for (let k = 0; k < fk; k++) col[i * fk + k] = F[j * fk + k];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, fk));
    // which piece (a stone, a blade, a brick) each triangle belongs to – treffen() lets whole pieces go
    if (p.stk) g.userData.stk = p.stk;
    return g;
  }
  // several parts of one material become one geometry (gb_3d.js merged): their pieces are numbered through, one without pieces counts as one
  function stuecke(L) {
    const out = [];
    let n = -1;
    for (const g of L) {
      const s = g.userData.stk,
        m = g.attributes.position.count / 3;
      for (let i = 0; i < m; i++) {
        if (!i || (s && s[i] !== s[i - 1])) n++;
        out.push(n);
      }
    }
    return out;
  }

  // ---------------- laid on the ground ----------------
  // the picture in metres of the garden, the tone of the place (gb_weg.js ort)
  function lege(L, e, toSite) {
    const E = flurVon(e.m);
    if (!E) return;
    const uv = e.g.attributes.uv,
      c = e.g.attributes.color,
      b = e.base,
      t = E.eigen ? 0 : 1 / E.kachel;
    if (!e.farbe) e.farbe = c.array.slice();
    for (let i = 0; i < uv.count; i++) {
      const q = toSite(L.r, b[i * 3], -b[i * 3 + 2]);
      if (t) uv.setXY(i, q[0] * t, q[1] * t);
      GBWEG.ort(c.array, i * 4, q[0], q[1], e.farbe);
      if (E.sanft) {
        // (what is laid is of one kind: the tone of the place shows through it only half as much)
        const k = i * 4,
          tr = e.farbe[k + 2] / Math.max(1e-3, e.farbe[k]);
        for (let j = 0; j < 2; j++) c.array[k + j] = e.farbe[k + j] + (c.array[k + j] - e.farbe[k + j]) * E.sanft;
        c.array[k + 2] = c.array[k] * tr;
      }
    }
    if (t) uv.needsUpdate = true;
    c.needsUpdate = true;
    S.lege++;
  }
  // ---------------- where ways meet ----------------
  // what carries the walker lies at the ground's height at its own place (steps and the tops of walls have their own height: B.info.eigenhoch)
  function hebe(L, toSite) {
    if (!L.hubWeg) L.hubWeg = L.B.walks.map(w => w[4]);
    L.B.walks.forEach((w, i) => {
      const m = w[5] ? [w[5].x, w[5].y] : [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2],
        q = toSite(L.r, m[0], m[1]);
      w[4] = L.hubWeg[i] + (KERN.ground ? KERN.ground(q[0], q[1]) || 0 : 0) - L.gz;
    });
  }
  // Two ways that meet become one: edging stones, blades and loose stones of the one do not stand on the other. Of two different coverings one gives way –
  // the way that ends on the other, else the softer one, and any way to a place –: its cover thins out over the other's edge like into a lawn, its slabs and boards stop there.
  // And what grows in a bed or a meadow does not grow on a way that leads through it.
  const WEG = /^weg_(rand|feld|lose)/,
    PLATTE = /^weg_platte/,
    HAERTE = {
      gras: 0,
      tritt: 1,
      mulch: 1,
      kies: 2,
      splitt: 2,
      platten: 3,
      rasengitter: 3.2,
      pflaster: 3.5,
      klinker: 3.6,
      bohlen: 4,
    };
  // (q: { P outline, K its box }; thousands of places are asked of each)
  const drin = (q, x, y, r = 0) => {
    const K = q.K;
    if (!(x > K[0] - r && x < K[1] + r && y > K[2] - r && y < K[3] + r)) return -1e9;
    return (q.R || (q.R = GBFORM.randVon(q.P))).abstand(x, y);
  };
  function weicht(d, o) {
    if (!d.art) return false;
    if (!o.art) return o.platz; // a way ends at the edge of a place, whatever lies there
    const a = d.E.some(q => drin(o, q[0], q[1]) > 0),
      b = o.E.some(q => drin(d, q[0], q[1]) > 0);
    if (a !== b) return a;
    const u = HAERTE[d.art] ?? 2,
      v = HAERTE[o.art] ?? 2;
    return u !== v ? u < v : d.L.it.id > o.L.it.id;
  }
  // where in the drawn geometry one plant of a part ends and the next begins: built once more, plant by plant, only where a way meets it
  function pflanzen(L) {
    const doy = L.doy ?? GBKARTEN.doy(),
      w = L.key + doy;
    if (L.pflIdx && L.pflIdx.w === w) return L.pflIdx;
    const Q = [];
    let v = 0;
    for (const p of L.B.parts) {
      if (p.t !== 'gruen') continue;
      const G = GBGRUEN.neu();
      for (const e of p.liste) {
        const v0 = v + G.v;
        GBGRUEN.netz([e], { G, tag: p.tag ?? doy, fein: p.fein ?? 1, schnitt: p.schnitt });
        Q.push([e.x, e.y, v0, v + G.v]);
      }
      v += G.v;
    }
    return (L.pflIdx = { w, Q, n: v });
  }
  // the plants of a drawn part: [x, y, first corner, the one after its last]. What is put together from ready-made pieces knows its stalks itself
  // (natur-flaechen, gbau/gb_wiese_3d.js); else they are counted out by building once more
  function staende(L, e) {
    const T = e.g.userData.stiele;
    if (T) {
      const Q = [];
      for (let i = 0; i < T.length; i += 4) Q.push([T[i + 2], T[i + 3], T[i], T[i] + T[i + 1]]);
      return Q;
    }
    if (e.m !== 'gruen') return [];
    const J = pflanzen(L);
    return J.n === e.g.attributes.position.count ? J.Q : [];
  }
  // v26-fluss: ms – not more than that at a time → true: there is more to do, ask again (gb_3d.js steige)
  function treffen(LIVE, toSite, drape, ms = 0) {
    const D = [],
      t0 = ms ? performance.now() : 0;
    let tat = false;
    for (const L of LIVE.values())
      if (L.B.foot.form && L.B.walks.length && !(L.B.extra && L.B.extra.eigenhoch)) hebe(L, toSite);
    for (const L of LIVE.values())
      if (L.own && L.B.foot.form && L.B.facts.flaeche) {
        const site = Q => Q.map(q => toSite(L.r, q[0], q[1])),
          P = site(L.B.foot.form),
          o = L.B.o,
          weg = L.it.typ === 'weg-frei',
          p = weg && o.f.p;
        D.push({
          L,
          P,
          K: GBFORM.kasten(P),
          art: weg ? o.belag : '',
          stoff: o.belag || '',
          platz: /^platz/.test(L.it.typ),
          beet: /^beet/.test(L.it.typ),
          E: weg ? site([p[0], p[p.length - 1]]) : [],
          // does it cover the ground (a mown path, single stones do not; soil and plants of beds and meadows are no way either)
          deckt: weg
            ? !/^(gras|tritt)$/.test(o.belag)
            : (L.own.some(e => flach(e.m) && e.m !== 'weg_erde') || !!L.B.deckt) &&
              !/^(beet|wiese|rasen|huegel)/.test(L.it.typ),
          // (single stones cover only their own places)
          steine:
            weg && o.belag === 'tritt' ? L.B.foot.bareForm.map(site).map(S => ({ P: S, K: GBFORM.kasten(S) })) : null,
        });
      }
    for (const d of D) {
      // (wood: the edging of one way, the boards of another)
      const istHart = m => PLATTE.test(m) || (m === 'weg_holz' && d.art === 'bohlen'),
        T = d.L.own.filter(e => (WEG.test(e.m) || e.m === 'weg_holz' || PLATTE.test(e.m)) && e.g.userData.stk),
        flur = d.art && d.art !== 'gras' && d.art !== 'tritt' ? d.L.own.filter(e => flach(e.m)) : [],
        gruen = d.L.own.filter(e => e.m === 'gruen' || e.m === 'wiese'); // (natur-flaechen: a meadow's stalks are a part of their own)
      if (!T.length && !flur.length && !gruen.length) continue;
      // (V57: a bed all inside a place is an island in its gravel: nothing of it gives way)
      const insel = o => d.beet && o.platz && d.P.every(q => GBFORM.drin(o.P, q[0], q[1])),
        N = D.filter(
          o =>
            o !== d &&
            (o.deckt || o.art) &&
            o.K[0] < d.K[1] + 0.3 &&
            o.K[1] > d.K[0] - 0.3 &&
            o.K[2] < d.K[3] + 0.3 &&
            o.K[3] > d.K[2] - 0.3 &&
            !insel(o)
        ),
        key = N.map(o => o.L.it.id + ':' + o.L.it.x + ',' + o.L.it.y + ',' + o.L.it.az + '|' + o.L.key).join(';');
      if (key === (d.L.trifft || '') && d.L.trifftR === d.L.r) continue;
      if (ms && tat && performance.now() - t0 > ms) return true;
      tat = true;
      if (d.L.trifft) drape(d.L); // (what was let go comes back first)
      d.L.trifft = key;
      d.L.trifftR = d.L.r;
      if (!N.length) continue;
      const decken = N.filter(o => o.deckt),
        vor = decken.filter(o => weicht(d, o));
      // whole pieces: stones, blades, bricks – and of the way that gives way its slabs and boards
      for (const e of T) {
        const harte = istHart(e.m),
          M = harte ? vor : decken,
          r = harte ? 0.14 : 0.02;
        if (!M.length) continue;
        const p = e.g.attributes.position,
          b = e.base,
          stk = e.g.userData.stk;
        let weg = 0;
        for (let i = 0; i < stk.length;) {
          let j = i,
            x = 0,
            y = 0;
          while (j < stk.length && stk[j] === stk[i]) {
            x += b[j * 9];
            y -= b[j * 9 + 2];
            j++;
          }
          const q = toSite(d.L.r, x / (j - i), y / (j - i));
          if (M.some(o => drin(o, q[0], q[1], r) > (harte && !/platten|bohlen/.test(o.art) ? 0.02 : -r))) {
            for (let v = i * 3; v < j * 3; v++) p.setY(v, p.getY(v) - 0.6);
            weg++;
          }
          i = j;
        }
        if (weg) fertig(e);
      }
      // the cover of the way that gives way thins out over the other's edge and dips under it (the same covering runs on without a seam)
      // (v65-dinge: not so paving, its bond runs another way there; it is cut off at the other's edge)
      const gelegt = GBWEG.PFLASTER.has(d.stoff),
        andere = vor.filter(o => gelegt || o.stoff !== d.stoff);
      if (andere.length)
        for (const e of flur) {
          const p = e.g.attributes.position,
            c = e.g.attributes.color,
            b = e.base;
          let weg = 0;
          for (let i = 0; i < p.count; i++) {
            const q = toSite(d.L.r, b[i * 3], -b[i * 3 + 2]);
            let t = -1e9;
            for (const o of andere) t = Math.max(t, drin(o, q[0], q[1], 0.6));
            if (t < -0.6) continue;
            c.setW(i, Math.min(c.getW(i), GBWEG.RAND.a((gelegt ? 0 : 0.14) - t)));
            p.setY(i, p.getY(i) - 0.034 * Math.max(0, Math.min(1, (t + 0.02) / 0.2)));
            weg++;
          }
          if (weg) {
            c.needsUpdate = true;
            fertig(e);
          }
        }
      // what grows here does not grow on a way
      const wege = N.filter(o => o.art);
      if (gruen.length && wege.length) {
        let weg = 0;
        for (const e of gruen) {
          const p = e.g.attributes.position,
            Q = staende(d.L, e);
          let n = 0;
          for (const [x, y, v0, v1] of Q) {
            const q = toSite(d.L.r, x, y);
            if (
              !wege.some(o =>
                o.steine
                  ? o.steine.some(t => drin(t, q[0], q[1], 0.05) > -0.05)
                  : drin(o, q[0], q[1], 0.05) > (d.art ? -0.02 : 0.06)
              )
            )
              continue;
            for (let v = v0; v < v1; v++) p.setY(v, p.getY(v) - 3);
            n++;
          }
          if (n) fertig(e);
          weg += n;
        }
        S.pflanzen = weg;
      }
      S.treffen++;
    }
    return false;
  }
  function fertig(e) {
    e.g.attributes.position.needsUpdate = true;
    e.g.computeBoundingSphere();
  }
  return {
    S,
    mat,
    netz,
    stuecke,
    schatten,
    lege,
    treffen,
    flach,
    FLUR,
    get bereit() {
      return Promise.all(S.laden.slice());
    },
  };
})();
window.GBWEG3D = GBWEG3D;

// ===================== natur-wege 2: what lies on the ground in free forms, drawn (GBWEG3D) =====================
// The free surfaces of gb_weg.js (K.netz: gravel, chippings, bark, soil laid into an outline; loose stones, blades, edgings) as three.js geometry and
// material. One program of its own ('wegflur'): the photo of the grain with its height in the alpha channel and its normals, a colour and a cover per point.
// Where the cover falls – a soft edge – only the highest grains stay: single stones in the lawn instead of a cut or a blurred edge, and without
// any see-through drawing. Everything loose and every edging is a plain material with colours per point (the program of the animals).
// Pictures: extra/natur-wege (CC0, sources in QUELLE.md), 512 px, fetched when the first such surface is built; until then a painted grain.
//   GBWEG3D.mat(key, holen)       the material of a key 'weg_…' (holen(key): a material of gb_3d.js)
//   GBWEG3D.netz(p)               a K.netz part as geometry in the group's frame
//   GBWEG3D.schatten(key)         does it throw a shadow
//   GBWEG3D.lege(L, e, toSite)    called when a thing is laid on the ground: the picture in site metres, broad tones, damp places
//   GBWEG3D.treffen(LIVE, toSite, drape)   where ways meet: edgings, blades and loose stones of the one do not stand on the other
//   GBWEG3D.bereit                Promise: the pictures asked for so far are there (tests, catalogue pictures)
import * as THREE from 'three';
import { BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { ANISO, markDirty, patchSV, plain, TXL } from '../core/assets.js';
import { GBFORM } from './gb_form.js';
export const GBWEG3D = (() => {
  const S = { bilder: 0, fehlt: [], laden: [], lege: 0, treffen: 0 };
  // datei: the picture's name, kachel: metres it covers, ton: a factor on its colour, grund: the painted grain until it is there
  const FLUR = {
    weg_kies: { datei: 'kies', kachel: 1.1, ton: [1, 1, 1], grund: 0x9b9282, nrm: 1, rauh: 0.95 },
    weg_splitt: { datei: 'splitt', kachel: 1, ton: [1, 1, 1], grund: 0x86847f, nrm: 1, rauh: 0.95 },
    weg_mulch: { datei: 'mulch', kachel: 1.2, ton: [1, 1, 1], grund: 0x54402f, nrm: 1.1, rauh: 1 },
    weg_erde: { datei: 'erde', kachel: 1.4, ton: [1, 1, 1], grund: 0x6b5a45, nrm: 1, rauh: 1 },
  };
  const flach = key => !!FLUR[key];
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
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    m.name = key;
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <color_fragment>',
        `{ float wgH = ( diffuseColor.a - ${A0.toFixed(2)} ) / ${(1 - A0).toFixed(2)};   // how high the grain stands here
         float wgR = vColor.a * 1.18 + ( wgH - 1.0 ) * 0.66;   // the thinner the cover, the higher a grain must stand to be left
         if ( wgR < 0.0 ) discard;
         diffuseColor.rgb *= vColor.rgb * mix( 0.62, 1.0, smoothstep( 0.0, 0.2, wgR ) );
         diffuseColor.a = 1.0; }`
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
  function mat(key, holen) {
    if (FLUR[key]) return flur(key);
    if (/^weg_feld[123]$/.test(key) && holen) return holen('gel_stein' + key.slice(-1));
    return farbe();
  }
  // (edgings, slabs and boards stand up; what lies flat or is a few millimetres high throws none one could see)
  const schatten = key => /^weg_(rand|feld|kante|bohle)/.test(key);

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
  const glatt = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const h2 = (i, j) => {
    const v = Math.sin(i * 127.1 + j * 311.7 + 0.137) * 43758.5453;
    return v - Math.floor(v);
  };
  // soft noise over the ground, 0 … 1
  function rausch(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = glatt(0, 1, x - i),
      v = glatt(0, 1, y - j),
      a = h2(i, j),
      b = h2(i + 1, j),
      c = h2(i, j + 1),
      d = h2(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function lege(L, e, toSite) {
    if (!FLUR[e.m]) return;
    const uv = e.g.attributes.uv,
      c = e.g.attributes.color,
      b = e.base,
      t = 1 / FLUR[e.m].kachel;
    if (!e.farbe) e.farbe = c.array.slice();
    const f0 = e.farbe;
    for (let i = 0; i < uv.count; i++) {
      const q = toSite(L.r, b[i * 3], -b[i * 3 + 2]);
      uv.setXY(i, q[0] * t, q[1] * t);
      // broad lighter and darker patches, a warmer or cooler tint, damp places that dry last
      const w = 0.62 * rausch(q[0] * 0.31, q[1] * 0.31) + 0.38 * rausch(q[0] * 0.93 + 7.3, q[1] * 0.93 - 3.1) - 0.5,
        warm = (rausch(q[0] * 0.22 - 11.7, q[1] * 0.22 + 5.9) - 0.5) * 0.12,
        nass = glatt(0.62, 0.8, rausch(q[0] * 0.55 + 31.4, q[1] * 0.55 - 17.2)),
        f = (1 + 0.34 * w) * (1 - 0.24 * nass);
      c.setXYZW(
        i,
        f0[i * 4] * f * (1 + warm),
        f0[i * 4 + 1] * f,
        f0[i * 4 + 2] * f * (1 - warm + 0.03 * nass),
        // (the edge frays: here a hand's width more, there less)
        f0[i * 4 + 3] >= 1 || f0[i * 4 + 3] <= 0
          ? f0[i * 4 + 3]
          : Math.max(0, Math.min(1, f0[i * 4 + 3] + (rausch(q[0] * 2.6, q[1] * 2.6) - 0.5) * 0.45))
      );
    }
    uv.needsUpdate = c.needsUpdate = true;
    S.lege++;
  }
  // ---------------- where ways meet ----------------
  // what carries the walker lies at the ground's height at its own place
  function hebe(L, toSite) {
    if (!L.hubWeg) L.hubWeg = L.B.walks.map(w => w[4]);
    L.B.walks.forEach((w, i) => {
      const m = w[5] ? [w[5].x, w[5].y] : [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2],
        q = toSite(L.r, m[0], m[1]);
      w[4] = L.hubWeg[i] + (KERN.ground ? KERN.ground(q[0], q[1]) || 0 : 0) - L.gz;
    });
  }
  const WEG = /^weg_(rand|feld|lose)/;
  function treffen(LIVE, toSite, drape) {
    const D = [];
    for (const L of LIVE.values()) if (L.B.foot.form && L.B.walks.length) hebe(L, toSite);
    for (const L of LIVE.values())
      if (L.own && L.B.foot.form && L.B.facts.flaeche) {
        const P = L.B.foot.form.map(q => toSite(L.r, q[0], q[1]));
        D.push({ L, P, K: GBFORM.kasten(P), deckt: L.own.some(e => FLUR[e.m] && e.m !== 'weg_erde') || !!L.B.deckt });
      }
    for (const d of D) {
      const T = d.L.own.filter(e => WEG.test(e.m) && e.g.userData.stk);
      if (!T.length) continue;
      const N = D.filter(
          o =>
            o !== d &&
            o.deckt &&
            o.K[0] < d.K[1] + 0.3 &&
            o.K[1] > d.K[0] - 0.3 &&
            o.K[2] < d.K[3] + 0.3 &&
            o.K[3] > d.K[2] - 0.3
        ),
        key = N.map(o => o.L.it.id + ':' + o.L.it.x + ',' + o.L.it.y + ',' + o.L.it.az + '|' + o.L.key).join(';');
      if (key === (d.L.trifft || '') && d.L.trifftR === d.L.r) continue;
      if (d.L.trifft) drape(d.L); // (what was let go comes back first)
      d.L.trifft = key;
      d.L.trifftR = d.L.r;
      if (!N.length) continue;
      for (const e of T) {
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
          if (
            N.some(
              o =>
                q[0] > o.K[0] &&
                q[0] < o.K[1] &&
                q[1] > o.K[2] &&
                q[1] < o.K[3] &&
                GBFORM.abstand(o.P, q[0], q[1]) > -0.02
            )
          ) {
            for (let v = i * 3; v < j * 3; v++) p.setY(v, p.getY(v) - 0.6);
            weg++;
          }
          i = j;
        }
        if (weg) {
          p.needsUpdate = true;
          e.g.computeBoundingSphere();
        }
      }
      S.treffen++;
    }
  }
  return {
    S,
    mat,
    netz,
    stuecke,
    schatten,
    lege,
    treffen,
    rausch,
    flach,
    get bereit() {
      return Promise.all(S.laden.slice());
    },
  };
})();
window.GBWEG3D = GBWEG3D;

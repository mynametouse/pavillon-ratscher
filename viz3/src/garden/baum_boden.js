// ===================== natur-baeume (23.12.2026): what lies under the trees (BAUMBODEN) =====================
// Leaves under every tree and shrub of the garden from October on – more from day to day, thick by the trunk and thin beyond the crown, a little
// further to the lee, each kind's own colour, dull in December, brown and fewer until March –, the petals of cherry and apple in May, windfalls
// under the apple trees from the end of August.
// Flat patches of a good metre with a picture of scattered leaves (laub_boden.webp, tools/garten/baum_blatt.mjs BODEN), lying on the ground as it
// slopes, drawn with the leaves' own shader program (garden/trees.js blattStoff): one draw call for the round leaves, one for the fine ones, one
// for the petals, one for the apples – and only in their weeks: nothing of it is built before the season asks for it the first time.
// The day comes from LAUBJAHR (folge); a tree felled in a draft of the garden mode takes its litter along (its instance has no size then).
//   BAUMBODEN.jetzt()   { doy, rund, fein, alt, blueten, aepfel: how many patches (apples) lie there now } (tests)
import * as THREE from 'three';
import { V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain, vegReady } from '../core/assets.js';
import { leafTextureLater } from '../eztree/textures.js';
import { BAUMARTEN } from './baum_arten.js';
import { STREAM } from './stream_geo.js';
import { BAUMLISTE, blattStoff, inBuilding, TREEG } from './trees.js';
import { LAUBREIN } from './laub_jahr_rein.js';
import { LAUBJAHR } from './laub_jahr.js';
export const BAUMBODEN = (() => {
  // which picture a kind's leaves show, and the factors on it
  const FEIN = { ash: 1, weide: 1 },
    TON = {
      kirsche: [1.12, 0.84, 0.8],
      birke: [1.08, 1.06, 0.8],
      alder: [0.6, 0.72, 0.62],
      ash: [0.92, 1.02, 0.8],
      oakA: [0.9, 0.82, 0.8],
      oakB: [0.86, 0.8, 0.82],
      bushC: [1.05, 0.8, 0.8],
      bushD: [1.05, 0.9, 0.8],
    },
    STILL = { pine: 1 }; // (no leaves to lose)
  const S = { netze: {}, tag: null, stoff: null, weg: '' };
  let k = 1;
  const z = () => {
    k = (k * 16807) % 2147483647;
    return k / 2147483647;
  };
  const M = new THREE.Matrix4(),
    P = new THREE.Vector3(),
    Q = new THREE.Quaternion(),
    G = new THREE.Vector3(),
    N = new THREE.Vector3(),
    AUF = new THREE.Vector3(0, 1, 0),
    D = new THREE.Quaternion(),
    C = new THREE.Color();
  // a patch lying on the ground at (x, y), gr large
  function lege(x, y, gr) {
    const h = KERN.ground(x, y),
      e = 0.5;
    if (!Number.isFinite(h)) return null;
    N.set(
      KERN.ground(x - e, y) - KERN.ground(x + e, y),
      2 * e,
      KERN.ground(x, y + e) - KERN.ground(x, y - e)
    ).normalize();
    if (!(N.y > 0.6)) return null; // (a wall, a steep bank)
    Q.setFromUnitVectors(AUF, N).multiply(D.setFromAxisAngle(AUF, z() * 6.283));
    return new THREE.Matrix4().compose(P.copy(V(x, y, h + 0.018 + 0.012 * z())), Q, G.set(gr, gr, gr));
  }
  // places under a crown of radius r, denser by the trunk, drawn a little to the east (the west wind)
  function* unter(t, n, weit) {
    for (let i = 0; i < n; i++) {
      const a = z() * 6.283,
        q = t.r * weit * Math.pow(z(), 0.62),
        x = t.x + Math.cos(a) * q + 0.16 * t.r,
        y = t.y + Math.sin(a) * q;
      if (inBuilding(x, y, 0.35) || STREAM.inDitch(x, y, 0.15)) continue;
      yield [x, y];
    }
  }
  const strauch = t => /^bush/.test(t.kind);
  // the patches of one picture: L [{ m, tag: the day it is there, c, idx }] sorted by that day – the first `count` of them are drawn
  function netz(name, viertel, L) {
    L.sort((a, b) => a.tag - b.tag);
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3));
    BAUMARTEN.viertel(geo, viertel);
    const im = new THREE.InstancedMesh(geo, S.stoff, Math.max(1, L.length));
    L.forEach((e, i) => (im.setMatrixAt(i, e.m), im.setColorAt(i, C.setRGB(...e.c))));
    return fertig(name, im, L);
  }
  function fertig(name, im, L) {
    im.name = 'under the trees: ' + name;
    im.userData.noMerge = true;
    im.castShadow = false;
    im.receiveShadow = true;
    im.count = L.length;
    vegReady(im, 75);
    TREEG.parent.add(im);
    return (S.netze[name] = { im, L, n: -1 });
  }
  const BAU = {
    // (the round and the fine leaves; the old ones: two thirds of both places)
    laub() {
      const R = [],
        F = [],
        A = [];
      for (const t of BAUMLISTE) {
        if (STILL[t.kind]) continue;
        const n = strauch(t) ? 5 : Math.round(Math.min(150, 9 + 4 * t.r * t.r)),
          ton = TON[t.kind] || [1, 1, 1];
        for (const [x, y] of unter(t, n, 1.25)) {
          const m = lege(x, y, 0.85 + 0.6 * z());
          if (!m) continue;
          const v = 0.82 + 0.3 * z();
          (FEIN[t.kind] ? F : R).push({ m, tag: LAUBREIN.fallTag(t.kind, z()), c: ton.map(q => q * v), idx: t.idx });
          if (z() < 0.66) A.push({ m, tag: z(), c: [v, v, v], idx: t.idx });
        }
      }
      netz('rund', 0, R);
      netz('fein', 1, F);
      netz('alt', 3, A);
    },
    blueten() {
      const L = [];
      for (const t of BAUMLISTE) {
        const B = (LAUBREIN.BILDER[t.kind] || []).find(b => b.bild === 'laub_bluete');
        if (!B) continue;
        for (const [x, y] of unter(t, Math.round(10 + 3 * t.r * t.r), 1.1)) {
          const m = lege(x, y, 0.8 + 0.6 * z()),
            u = z();
          if (m) L.push({ m, tag: B.von + 5 + u * (B.bis - B.von), bis: B.bis + 9, c: [1, 1, 1], idx: t.idx });
        }
      }
      netz('blueten', 2, L);
    },
    // windfalls: apples a hand's width apart in the grass, half of them with a brown or a green side
    aepfel() {
      const L = [],
        B = LAUBREIN.BILDER.apple.find(b => b.was === 'frucht');
      for (const t of BAUMLISTE) {
        if (t.kind !== 'apple') continue;
        for (const [x, y] of unter(t, 26, 0.95)) {
          const g = 0.031 + 0.011 * z(),
            h = KERN.ground(x, y);
          if (!Number.isFinite(h)) continue;
          Q.setFromAxisAngle(G.set(z() - 0.5, z() - 0.5, z() - 0.5).normalize(), z() * 6.283);
          const m = new THREE.Matrix4().compose(P.copy(V(x, y, h + g * 0.75)), Q, G.set(g, g * 0.9, g)),
            w = z(),
            c = w < 0.45 ? [0.52, 0.09, 0.05] : w < 0.8 ? [0.6, 0.42, 0.08] : [0.24, 0.13, 0.06];
          L.push({ m, tag: B.von + 6 + z() * (B.bis - B.von), c, idx: t.idx });
        }
      }
      L.sort((a, b) => a.tag - b.tag);
      const im = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(1, 1),
        plain({ roughness: 0.55 }),
        Math.max(1, L.length)
      );
      L.forEach((e, i) => (im.setMatrixAt(i, e.m), im.setColorAt(i, C.setRGB(...e.c))));
      fertig('aepfel', im, L);
    },
  };
  const bis = (L, d) => {
    let n = 0;
    while (n < L.length && L[n].tag <= d) n++;
    return n;
  };
  function zeig(name, n) {
    const E = S.netze[name];
    if (!E) return false;
    n = Math.min(E.L.length, Math.max(0, Math.round(n)));
    if (E.n === n) return false;
    E.n = n;
    E.im.count = n;
    // (none: not even an empty draw call – the layer no camera draws, core/assets.js CULL)
    E.im.layers.mask = n ? 1 : 1 << ((window.CULL && window.CULL.BIT) || 29);
    return true;
  }
  function setze(doy) {
    const d = ((Math.round(doy) - 1 + 366) % 366) + 1,
      T = LAUBREIN.streu(d),
      B = LAUBREIN.BILDER,
      kb = B.kirsche.find(b => b.was === 'bluete'),
      ab = B.apple.find(b => b.was === 'bluete'),
      af = B.apple.find(b => b.was === 'frucht'),
      will = {
        laub: T.frisch > 0 || T.alt > 0,
        blueten: d >= kb.von + 5 && d < ab.bis + 9,
        aepfel: d >= af.von + 6 && d < af.bis + 24,
      };
    S.tag = d;
    let neu = false;
    // the picture is asked for in its season only; the patches come when it is there
    if ((will.laub || will.blueten) && !S.stoff) {
      if (!S.wartet) {
        S.wartet = true;
        leafTextureLater('laub_boden', t => {
          S.stoff = blattStoff(t, 0xffffff, { px: 256, flach: 1 });
          if (setze(S.tag)) markDirty();
        });
      }
      will.laub = will.blueten = false;
    }
    for (const n of ['laub', 'blueten', 'aepfel'])
      if (will[n] && !BAU[n].da) {
        BAU[n].da = true;
        k = 7 + n.length * 31;
        BAU[n]();
        neu = true;
      }
    const L = n => (S.netze[n] ? S.netze[n].L : []),
      spaet = d > 300 || d < 100;
    for (const n of ['rund', 'fein']) neu = zeig(n, T.frisch ? bis(L(n), d) * T.frisch : 0) || neu;
    neu = zeig('alt', spaet ? L('alt').length * T.alt : 0) || neu;
    neu =
      zeig(
        'blueten',
        will.blueten
          ? d > kb.bis + 9
            ? L('blueten').filter(e => e.tag <= d && d < e.bis).length
            : bis(L('blueten'), d)
          : 0
      ) || neu;
    neu = zeig('aepfel', will.aepfel ? bis(L('aepfel'), d) : 0) || neu;
    weg(true);
    return neu;
  }
  // a tree felled in the draft: its litter goes with it (looked at once a second while something lies there)
  const eins = new THREE.Matrix4().makeScale(0, 0, 0);
  function weg(immer) {
    const R = window.BAUMREG;
    if (!R || !Object.values(S.netze).some(E => E.n > 0)) return;
    const F = new Set();
    for (const [idx, e] of R) {
      const q = e.inst[0];
      if (!q) continue;
      q[0].getMatrixAt(q[1], M);
      if (Math.abs(M.elements[5]) + Math.abs(M.elements[4]) < 1e-6) F.add(idx);
    }
    const sig = [...F].join();
    if (sig === S.weg && !immer) return;
    if (sig === '' && S.weg === '') return;
    S.weg = sig;
    for (const { im, L } of Object.values(S.netze)) {
      L.forEach((e, i) => im.setMatrixAt(i, e.idx != null && F.has(e.idx) ? eins : e.m));
      im.instanceMatrix.needsUpdate = true;
    }
    markDirty();
  }
  if (!LAUBJAHR.aus) {
    LAUBJAHR.folge(setze);
    let t = 0;
    KERN.tick(dt => {
      t += dt || 0;
      if (t < 1) return;
      t = 0;
      weg(false);
    }, 'garden/baum_boden');
  }
  return {
    jetzt: () => ({
      doy: S.tag,
      ...Object.fromEntries(Object.entries(S.netze).map(([n, E]) => [n, Math.max(0, E.n)])),
    }),
  };
})();
window.BAUMBODEN = BAUMBODEN;

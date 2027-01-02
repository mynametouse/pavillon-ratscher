// ===================== V55: the planned trees and shrubs, drawn – each as what it is (GPHOLZ) =====================
// Until V54 gplan/gplan_3d.js drew them all in seven shapes, whole and at every distance. Now a plant has the shape, the leaves and the bark of its kind (gplan/gp_gehoelz_rein.js),
// grown once in the page (gbau/gb_baumform.js) for the trees that stand and those that are planned; its size, its colours, its blossom and fruit still come from gplan_3d.js.
// All plants that look alike are one set of nets: boughs and leaves, each near (whole), from 30 m and from 110 m, as the garden's own trees have them (garden/trees.js
// treeLeafLevels: the leaves know the way from one to the next). In winter a crown is a bush of bare twigs, not only its boughs.
// A shape is grown when its first plant is wanted, one a step, so that nothing stops; until then the plant is not there yet (a few hundredths of a second each).
//   const S = GPHOLZ.satz(p, h)   the set of a plant h metres high – S.da: its shape is grown; if not, it is asked for, and GPHOLZ.neu() is called when all that were asked for are there
//       S.H, S.R: height and radius of the shape, S.laub: its leaves near (blossom and fruit sit on them), S.mittel: THREE.Color, the mean of its leaves as they are shown
//   GPHOLZ.beginne(group)         a new drawing: every set is empty
//   S.stelle(m4 of the boughs, m4 of the leaves, colour, bild)               one plant more; bild: '' leaves in that colour, 'reisig' bare twigs, 'bluete' all blossom, 'eigen' all
//                                                                            blossom in the picture of its kind (GPGEHOELZ.WIE voll: an almond, a bougainvillea)
//   GPHOLZ.fertig()               … done: what stands where near and far is worked out, now and whenever the camera has moved a step
//   GPHOLZ.topf(p, h)             { bg, lg, rinde, stoff, tiefe, H, R, mittel, key } for a plant in a container (grown at once)
//   GPHOLZ.wachse(p, h)           its shape ahead of time      GPHOLZ.jetzt()   everything asked for at once (tests, pictures)
//   GPHOLZ.neu = fn               set by gplan/gplan_3d.js      GPHOLZ.zustand()   { saetze: { key: { n, stufen, kahl, bluete } }, netze: nets drawn, warten } (tests)
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, VEG } from '../core/assets.js';
import { blattStoff } from '../garden/trees.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { LAUBJAHR } from '../garden/laub_jahr.js';
import { getLeafTexture, leafTextureLater } from '../eztree/textures.js';
import { GBBAUMFORM } from '../gbau/gb_baumform.js';
import { GPGEHOELZ } from './gp_gehoelz_rein.js';
export const GPHOLZ = (() => {
  const SATZ = new Map(), // key → its set
    WARTE = new Map(), // key → what is to be grown
    NAH = 30,
    FERN = 110, // (garden/trees.js STUFEN, garden/baum_licht.js)
    P = new THREE.Vector3(1e9, 0, 0);
  let G = null,
    modus = '',
    weite = 0,
    neu = null;
  // the other pictures a crown can wear, one material for all of them: its picture comes when the first crown wants it (stoff: null, or false while it is on the way)
  const ANDERS = {
    reisig: {
      datei: 'laub_reisig',
      korn: 'reisig',
      anteil: LAUBREIN.KAHLREIS.anteil,
      ton: LAUBREIN.KAHLREIS.ton,
      stoff: null,
    },
    bluete: { datei: 'laub_bluete', korn: 'laub', anteil: 1, ton: [0.92, 0.92, 0.92], stoff: null },
  };
  // (… and the pictures of a single kind, painted in the page: one a name)
  const EIGEN = {},
    eigen = name => EIGEN[name] || (EIGEN[name] = { korn: 'laub', anteil: 1, ton: [0.96, 0.96, 0.96], stoff: blattStoff(getLeafTexture(name), 0xffffff) }), // prettier-ignore
    ART = ['', 'reisig', 'bluete', 'eigen'];
  // what a look wears, once: the shape, its materials, the mean colour of its leaves
  const KLEID = new Map();
  function kleid(L) {
    let k = KLEID.get(L.key);
    if (k) return k;
    let q = L,
      K = GBBAUMFORM.form(L.form);
    if (!K) {
      q = { ...L, form: 'ash', bild: null, rinde: null }; // (a shape that cannot be grown: a tree all the same)
      K = GBBAUMFORM.form('ash');
    }
    if (!K) return null;
    const s = GBBAUMFORM.kleid(q);
    k = {
      key: L.key,
      K,
      H: K.H,
      R: K.R,
      lg: K.gbStufen,
      bg: [K.bg, K.bgMid, K.bgFar],
      stoff: s.stoff,
      rinde: s.rinde,
      tiefe: s.tiefe,
      mittel: new THREE.Color().setRGB(...s.mittel),
    };
    KLEID.set(L.key, k);
    return k;
  }
  // ---------------- a set ----------------
  class Satz {
    constructor(L) {
      this.key = L.key;
      this.L = L;
      this.k = KLEID.get(L.key) || null;
      this.n = 0;
      this.kap = 0;
      this.lv = null; // [boughs, leaves, { reisig, bluete }] × 3
      this.setzeKap(4);
    }
    get da() {
      return !!this.k;
    }
    get H() {
      return this.k.H;
    }
    get R() {
      return this.k.R;
    }
    get laub() {
      return this.k.lg[0];
    }
    get mittel() {
      return this.k.mittel;
    }
    setzeKap(n) {
      const alt = [this.MB, this.ML, this.F];
      this.kap = n;
      this.MB = new Float32Array(n * 16);
      this.ML = new Float32Array(n * 16);
      this.F = new Float32Array(n * 4); // colour, and 1: bare twigs, 2: all blossom
      this.stufe = new Int8Array(n);
      [this.MB, this.ML, this.F].forEach((a, i) => alt[i] && a.set(alt[i]));
      this.raeume();
    }
    raeume() {
      if (!this.lv) return;
      for (const [b, l, a] of this.lv)
        for (const m of [b, l, ...Object.values(a)]) {
          if (m.parent) m.parent.remove(m);
          m.dispose();
        }
      this.lv = null;
    }
    stelle(mb, ml, farbe, bild) {
      const i = this.n++;
      if (i >= this.kap) this.setzeKap(this.kap * 2);
      this.MB.set(mb.elements, i * 16);
      this.ML.set(ml.elements, i * 16);
      if (bild) {
        const A = this.anders(bild);
        hole(A);
        this.F.set([...A.ton, ART.indexOf(bild)], i * 4);
      } else this.F.set([farbe.r, farbe.g, farbe.b, 0], i * 4);
      return i;
    }
    anders(art) {
      return art === 'eigen' ? eigen(this.L.voll[0]) : ANDERS[art];
    }
    netz(geo, stoff, name, j) {
      const m = new THREE.InstancedMesh(geo, stoff, this.kap);
      m.count = 0;
      m.visible = false;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      m.name = 'Plan: ' + this.key + ', ' + name + ' ' + j;
      G.add(m);
      return m;
    }
    netze() {
      const k = this.k;
      this.lv = [0, 1, 2].map(j => {
        const b = this.netz(k.bg[j], k.rinde, 'Holz', j),
          l = this.netz(k.lg[j], k.stoff, 'Laub', j);
        l.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.kap * 3).fill(1), 3);
        // (a palm's trunk is drawn by the program of the leaves, and that one has a colour for each plant)
        if (k.K.fest) b.instanceColor = l.instanceColor.clone();
        l.customDepthMaterial = k.tiefe;
        b.castShadow = l.castShadow = j < 2;
        return [b, l, {}];
      });
    }
    // the same cards with another picture; of bare twigs only a few of them
    andere(j, art) {
      const e = this.lv[j][2],
        A = this.anders(art);
      if (e[art] || !A.stoff) return e[art] || null;
      const g = A.anteil < 1 ? LAUBJAHR.zwillingNeu(this.k.lg[j]) || this.k.lg[j] : this.k.lg[j],
        n = g.userData.laubKarten | 0;
      if (n && A.anteil < 1) g.setDrawRange(0, Math.round(n * A.anteil) * 6);
      const m = (e[art] = this.netz(g, A.stoff, art, j));
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.kap * 3).fill(1), 3);
      m.castShadow = art !== 'reisig' && j < 2;
      return m;
    }
    // which plant in which set of nets; alles: new places, not only another distance → something changed
    verteile(alles) {
      if (!this.k) return false;
      const w = VEG.lodK,
        lim = modus === 'walk' ? 2 : 1,
        { MB, ML, F, stufe, n } = this;
      let anders = alles;
      for (let i = 0; i < n; i++) {
        const o = i * 16,
          d = Math.hypot(MB[o + 12] - P.x, MB[o + 13] - P.y, MB[o + 14] - P.z),
          s = Math.min(lim, d < NAH * w ? 0 : d < FERN * w ? 1 : 2);
        if (stufe[i] !== s) {
          stufe[i] = s;
          anders = true;
        }
      }
      if (!anders) return false;
      if (!n && !this.lv) return false;
      if (!this.lv) this.netze();
      const dazu = (m, i) => {
        const z = m.count++;
        m.instanceMatrix.array.set(ML.subarray(i * 16, i * 16 + 16), z * 16);
        m.instanceColor.array.set(F.subarray(i * 4, i * 4 + 3), z * 3);
      };
      for (let j = 0; j < 3; j++) {
        const [b, l, a] = this.lv[j];
        b.count = l.count = 0;
        for (const m of Object.values(a)) m.count = 0;
        for (let i = 0; i < n; i++) {
          if (stufe[i] !== j) continue;
          const o = i * 16;
          b.instanceMatrix.array.set(MB.subarray(o, o + 16), b.count++ * 16);
          const art = F[i * 4 + 3];
          if (art) {
            const m = this.andere(j, ART[art]);
            if (m) dazu(m, i);
          } else if (ML[o + 5] || ML[o + 4] || ML[o + 6]) dazu(l, i);
        }
        for (const m of [b, l, ...Object.values(a)]) {
          m.visible = m.count > 0 && m.geometry.index.count > 0; // (an agave has no leaves beside itself, a young palm no trunk)
          if (!m.visible) continue;
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          m.computeBoundingSphere();
        }
      }
      return true;
    }
  }
  function satz(p, h) {
    const L = GPGEHOELZ.wie(p, h);
    let s = SATZ.get(L.key);
    if (!s) SATZ.set(L.key, (s = new Satz(L)));
    if (!s.k && !(s.k = KLEID.get(L.key) || null)) {
      // (grown already for somebody else: only its dress is missing)
      if (GBBAUMFORM.da(L.form)) s.k = kleid(L);
      else WARTE.set(L.key, L);
    }
    return s;
  }
  function beginne(gruppe) {
    G = gruppe;
    for (const s of SATZ.values()) s.n = 0;
  }
  function blick() {
    modus = (window.GAME && window.GAME.P && window.GAME.P.mode) || 'walk';
    weite = VEG.lodK;
    P.copy(cam.position);
  }
  function fertig() {
    blick();
    for (const s of SATZ.values()) s.verteile(true);
  }
  function hole(A) {
    if (A.stoff !== null) return;
    A.stoff = false;
    leafTextureLater(A.datei, t => {
      A.stoff = blattStoff(t, 0xffffff);
      A.stoff.userData.korn.value = BAUMLICHT.KORN[A.korn];
      if (neu) neu();
    });
  }
  function wachse(p, h) {
    return kleid(GPGEHOELZ.wie(p, h));
  }
  function topf(p, h) {
    const k = wachse(p, h);
    return (
      k && {
        bg: k.bg[1],
        lg: k.lg[1],
        rinde: k.rinde,
        stoff: k.stoff,
        tiefe: k.tiefe,
        H: k.H,
        R: k.R,
        mittel: k.mittel,
        key: k.key,
      }
    );
  }
  function eins() {
    const [key, L] = WARTE.entries().next().value;
    WARTE.delete(key);
    kleid(L);
  }
  function jetzt() {
    const n = WARTE.size;
    while (WARTE.size) eins();
    if (n && neu) neu();
  }
  let t = 0,
    gebaut = false;
  KERN.tick(dt => {
    if (WARTE.size) {
      eins();
      gebaut = true;
      if (WARTE.size) return;
    }
    if (gebaut) {
      gebaut = false;
      if (neu) neu();
      return;
    }
    if (!G || !G.visible || !SATZ.size) return;
    t += dt;
    const m = (window.GAME && window.GAME.P && window.GAME.P.mode) || 'walk';
    if (t < 0.2 || (m === modus && VEG.lodK === weite && P.distanceToSquared(cam.position) < 2)) return;
    t = 0;
    blick();
    let anders = false;
    for (const s of SATZ.values()) if (s.n && s.verteile(false)) anders = true;
    if (anders) markDirty(true);
  }, 'gplan/gehoelz');
  function zustand() {
    const saetze = {};
    let netze = 0;
    for (const s of SATZ.values()) {
      const Z = [0, 0, 0];
      const B = [0, 0, 0, 0];
      for (let i = 0; i < s.n; i++) {
        Z[s.stufe[i]]++;
        B[s.F[i * 4 + 3]]++;
      }
      if (s.n) saetze[s.key] = { n: s.n, stufen: Z, kahl: B[1], bluete: B[2] + B[3] };
      if (s.lv) for (const [b, l, a] of s.lv) for (const m of [b, l, ...Object.values(a)]) if (m.visible) netze++;
    }
    return { saetze, netze, warten: WARTE.size, gebaut: GBBAUMFORM.S.gebaut, ms: GBBAUMFORM.S.ms };
  }
  return {
    satz,
    beginne,
    fertig,
    topf,
    wachse,
    jetzt,
    zustand,
    set neu(f) {
      neu = f;
    },
  };
})();
window.GPHOLZ = GPHOLZ;

// ===================== v27-arten: the trees and shrubs that already stand and the model lacked, drawn (GBBAUMART) =====================
// gbau/gb_bestand.js keeps them (GBBEST.baumNeu: kind, place, height, crown), this module draws them – up to four hundred, of forty-six kinds, up to 400 m away.
// Before, each had six meshes of its own: two hundred of them were four hundred draw calls. Now a kind has one set for all its trees: bark and leaves, each near
// (whole), beyond 30 m and beyond 110 m; which tree is drawn in which set is worked out again when the camera has moved a step. The leaves know the way from
// one set to the next (garden/baum_licht.js), each tree at its own distance. No shader program of its own: the materials are those of the garden's trees
// with another colour, picture or bark. A kind's shape is grown when its first tree stands (one kind a step), nothing before.
// The places are kept in a mesh that is never drawn, one a kind (its „Leitnetz“): a tree has its instance there for good, in metres (scale: crown radius, height,
// crown radius). Whoever moves, hides or lets grow the trees of today (BAUMREG: gbau/gb_bestand.js, gg/gg_jahre_heute.js …) does it there as with any other tree.
//   GBBAUMART.platz(idx, t)    tree idx = { id, art } gets its place → [the kind's mesh, i] for BAUMREG    GBBAUMART.raus(idx)   gives it up
//   GBBAUMART.geist({ art, x, y, h, r } | null)   the tree in the hand, shown where the pointer is
//   GBBAUMART.boden(x, y)      the ground there (m; 0 in the garden)
//   GBBAUMART.zustand()        { baeume, arten: { art: { n, stufen: [near, mid, far], bild, anteil, farbe, H, R } }, netze: meshes drawn } (tests)
//   GBBAUMART.jetzt()          everything that is waiting done at once (tests, pictures of the cards)
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, patchSV, VEG } from '../core/assets.js';
import { blattStoff, buildTreeKind, TREEG, treeLeafLevels, TREES } from '../garden/trees.js';
import { BAUMARTEN } from '../garden/baum_arten.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { LAUBJAHR } from '../garden/laub_jahr.js';
import { getBarkTexture, getLeafTexture, leafTextureLater } from '../eztree/textures.js';
import { GPBLFORM } from '../gplan/gp_bluete_form.js';
import { GP3D } from '../gplan/gplan_3d.js';
import { GBBAUMREIN } from './gb_baumart_rein.js';
import { GBBESTREIN } from './gb_bestand_rein.js';
import { GBSCHMUCK } from './gb_baumschmuck_rein.js';
export const GBBAUMART = (() => {
  const { LOOK, BAU, stofffarbe, rindenfarbe } = GBBAUMREIN,
    HILF = { karten: BAUMARTEN.karten, wuchs: BAUMARTEN.wuchs, borke: BAUMARTEN.borke, kraft: BAUMARTEN.kraft },
    G = new Map(), // kind → its set
    WO = new Map(), // idx → [set, i]
    FORM = new Map(), // shape → the kit's kind, or null when it cannot be built
    NETZE = new THREE.Group(),
    LEER = new THREE.BufferGeometry(),
    STUMM = new THREE.MeshBasicMaterial(),
    S = { ms: 0, gebaut: 0 },
    NAH = 30,
    FERN = 110, // (garden/trees.js STUFEN, garden/baum_licht.js)
    // whose shadow has the outline of which picture
    TIEFE = {
      laub_eiche: 'oakA',
      laub_rund: 'kirsche',
      laub_esche: 'ash',
      laub_weide: 'weide',
      laub_birke: 'birke',
      pine: 'pine',
    },
    P = new THREE.Vector3(1e9, 0, 0);
  LEER.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  LEER.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  LEER.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
  NETZE.name = 'Bestand: gesetzte Bäume';
  NETZE.userData.noMerge = true;
  let offen = false, // something waits for the next step
    modus = '',
    weite = 0;
  const wuerfel = (id, k) => {
    const v = Math.sin((id + 1) * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  // ---------------- the shapes ----------------
  // (the trunk is the first branch of every bark net, ring by ring: garden/trees.js barkLOD)
  const NACH = {
    // a pollard's head: the trunk swells at the top and is closed above
    kopf(K) {
      for (const [g, kSec, kSeg] of [
        [K.bg, 1, 1],
        [K.bgMid, 0.5, 0.5],
        [K.bgFar, 0.34, 0.4],
      ]) {
        const ns = kSec === 1 ? 9 : Math.max(1, Math.round(9 * kSec)),
          ng = kSeg === 1 ? 12 : Math.max(3, Math.round(12 * kSeg)),
          A = g.attributes.position;
        for (let m = 0; m <= ns; m++) {
          const u = m / ns,
            f = u > 0.97 ? 0.3 : u > 0.6 ? 1 + 0.55 * Math.sin(((u - 0.6) / 0.37) * Math.PI * 0.62) : 1;
          let x = 0,
            y = 0,
            z = 0;
          for (let k = 0; k < ng; k++) {
            const v = m * (ng + 1) + k;
            x += A.getX(v) / ng;
            y += A.getY(v) / ng;
            z += A.getZ(v) / ng;
          }
          for (let k = 0; k <= ng; k++) {
            const v = m * (ng + 1) + k,
              // (years of cutting: no two knobs alike)
              q = u > 0.6 && u < 0.97 ? f * (1 + 0.16 * Math.sin(((k % ng) / ng) * 18.85 + m)) : f;
            A.setXYZ(v, x + (A.getX(v) - x) * q, u > 0.97 ? y + 0.25 : A.getY(v), z + (A.getZ(v) - z) * q);
          }
        }
        A.needsUpdate = true;
        g.computeVertexNormals();
      }
    },
    // the upper stem and the boughs of a Scots pine are fox-red
    kiefer(K) {
      for (const g of [K.bg, K.bgMid, K.bgFar]) {
        const C = g.attributes.color,
          A = g.attributes.position;
        if (!C) continue;
        for (let i = 0; i < C.count; i++) {
          const t = THREE.MathUtils.smoothstep(A.getY(i) / K.H, 0.3, 0.58);
          C.setXYZ(i, C.getX(i) * (1 + 0.75 * t), C.getY(i) * (1 + 0.02 * t), C.getZ(i) * (1 - 0.38 * t));
        }
        C.needsUpdate = true;
      }
    },
  };
  function form(name) {
    if (FORM.has(name)) return FORM.get(name);
    const t0 = performance.now(),
      B = BAU[name];
    let K = null;
    try {
      K = B
        ? buildTreeKind({
            key: 'gb-' + name,
            preset: B.preset,
            seed: B.seed,
            tint: 0xffffff,
            hoch: B.hoch,
            look: B.look,
            viertel: B.viertel, // (undefined: the whole picture)
            mod: o => B.mod(o, HILF),
          })
        : TREES[name] || null;
      if (K && B && B.nach) NACH[B.nach](K);
      if (K) K.gbStufen = treeLeafLevels(K);
    } catch (e) {
      console.warn('Bestand: Baumform', name, e);
      K = null;
    }
    FORM.set(name, K);
    S.gebaut++;
    S.ms = Math.max(S.ms, Math.round(performance.now() - t0));
    return K;
  }
  // ---------------- a kind's set ----------------
  function satz(art) {
    let g = G.get(art);
    if (g) return g;
    g = {
      art,
      L: LOOK[art] || LOOK.tree,
      K: undefined, // (its shape: not asked for yet)
      kap: 8,
      wer: [], // i → idx | null
      ton: [], // i → its own shade of green
      tage: [], // i → days ahead of its kind or behind
      stufe: [],
      putz: [], // the meshes of its blossom and its fruit
      putzNetz: {}, // … and their nets: 'bl' | 'frucht' → [near, further off]
      leit: null,
      lv: null,
      doy: null,
      v: -1,
      neu: true,
    };
    g.leit = new THREE.InstancedMesh(LEER, STUMM, g.kap);
    g.leit.name = 'Bestand: ' + art;
    g.leit.visible = false;
    g.leit.count = 0;
    g.leit.userData.noMerge = true;
    G.set(art, g);
    return g;
  }
  function wachse(g) {
    const a = g.leit.instanceMatrix.array;
    g.kap *= 2;
    g.leit.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(g.kap * 16), 16);
    g.leit.instanceMatrix.array.set(a);
    if (g.lv) netze(g);
    g.v = -1;
  }
  function platz(idx, t) {
    const da = WO.get(idx);
    if (da && da[0].art === t.art) return [da[0].leit, da[1]];
    if (da) raus(idx);
    const g = satz(t.art);
    let i = g.wer.indexOf(null);
    if (i < 0) i = g.wer.length;
    while (i >= g.kap) wachse(g);
    g.wer[i] = idx;
    g.leit.count = g.wer.length;
    const hell = 0.88 + wuerfel(t.id, 1) * 0.2,
      ton = wuerfel(t.id, 3) * 2 - 1;
    g.ton[i] = [hell * (1 + 0.1 * ton), hell * (1 + 0.03 * ton), hell * (1 - 0.14 * ton)];
    g.tage[i] = Math.round((wuerfel(t.id, 5) - 0.5) * 15);
    g.stufe[i] = -1;
    g.neu = true;
    WO.set(idx, [g, i]);
    offen = true;
    return [g.leit, i];
  }
  function raus(idx) {
    const w = WO.get(idx);
    if (!w) return false;
    const [g, i] = w;
    WO.delete(idx);
    g.wer[i] = null;
    while (g.wer.length && g.wer[g.wer.length - 1] === null) g.wer.pop();
    g.leit.count = g.wer.length;
    g.neu = offen = true;
    return true;
  }
  // its materials and leaf cards, once its shape is there
  function kleide(g) {
    const L = g.L,
      K = g.K,
      bild = L.bild || null,
      eigen = BAU[L.form] ? null : bild; // (a shape grown here has its picture already)
    g.stoff = K.eigen();
    if (bild && !(BAU[L.form] && bild === 'pine')) g.stoff.map = getLeafTexture(bild);
    g.grund = g.stoff.map;
    const nenn =
      bild ||
      {
        oakA: 'laub_eiche',
        oakB: 'laub_eiche',
        ash: 'laub_esche',
        birke: 'laub_birke',
        weide: 'laub_weide',
        pine: 'pine',
      }[L.form] ||
      (K.strauch ? 'laub_hecke' : 'laub_rund');
    g.farbe = stofffarbe(nenn, L.laub);
    g.stoff.color.setRGB(...g.farbe);
    g.tiefe = (eigen && TREES[TIEFE[eigen]] && TREES[TIEFE[eigen]].depth) || K.depth;
    if (L.rinde) {
      const [typ, ton, x, y] = L.rinde,
        T = n => getBarkTexture(typ, n, { x, y });
      g.rinde = patchSV(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color().setRGB(...rindenfarbe(typ, ton)),
          map: T('color'),
          normalMap: T('normal'),
          roughnessMap: T('roughness'),
          aoMap: T('ao'),
          roughness: 1,
          envMapIntensity: 1.1,
          vertexColors: true,
        })
      );
    } else g.rinde = K.bark;
    // (evergreens draw all their cards all year: no order of their own needed)
    g.geos = K.gbStufen.map(q => (L.jahr.immer ? q : LAUBJAHR.zwillingNeu(q) || q));
    netze(g);
  }
  function netze(g) {
    // (its blossom and fruit hang on the places of its leaves: they come again with the day)
    for (const m of g.putz) {
      NETZE.remove(m);
      m.dispose();
    }
    g.putz.length = 0;
    g.doy = null;
    if (g.lv)
      for (const [b, l] of g.lv) {
        NETZE.remove(b, l);
        b.dispose();
        l.dispose();
      }
    const K = g.K;
    g.lv = [K.bg, K.bgMid, K.bgFar].map((bg, j) => {
      const l = new THREE.InstancedMesh(g.geos[j], g.stoff, g.kap),
        b = new THREE.InstancedMesh(bg, g.rinde, g.kap);
      l.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(g.kap * 3).fill(1), 3);
      b.instanceMatrix = l.instanceMatrix;
      l.customDepthMaterial = g.tiefe;
      for (const m of [b, l]) {
        m.castShadow = j < 2;
        m.receiveShadow = true;
        m.userData.noMerge = true;
        m.count = 0;
        m.visible = false;
        m.name = g.leit.name + (m === b ? ', Holz ' : ', Laub ') + j;
        NETZE.add(m);
      }
      return [b, l];
    });
    g.v = -1;
  }
  // ---------------- blossom and fruit: bunches at the tips of the twigs, one net a kind, drawn where its leaves are (gbau/gb_baumschmuck_rein.js) ----------------
  let BLSTOFF = null;
  function putzNetz(g, was) {
    if (g.putzNetz[was]) return g.putzNetz[was];
    const q = g.L[was],
      A = GBBESTREIN.ARTEN[g.art],
      [form, w, hoch, je] = was === 'bl' ? GBSCHMUCK.BL[q.id] : [q.form, q.w, q.t, q.n],
      V = GPBLFORM.strauss(), // (the plain spot beside the leaves in the picture, and what makes white of it)
      n = GBSCHMUCK.zahl(je, A.r, A.h),
      b = GBSCHMUCK.netz(GP3D.spitzen(g.K.gbStufen[0]), {
        form,
        w,
        t: hoch,
        n,
        ux: g.K.R / A.r,
        uy: g.K.H / A.h,
        hex: q.hex,
        uv: [V.uv[0], V.uv[1]],
        farbe: [0, 1, 2].map(i => V.col[i] / 0.62),
        los: A.h * 7,
      }),
      att = [
        ['position', b.pos, 3],
        ['normal', b.nor, 3],
        ['uv', b.uv, 2],
        ['color', b.col, 3],
      ].map(([k, a, i]) => [k, new THREE.BufferAttribute(a, i)]),
      geo = [0, 1].map(() => {
        const o = new THREE.BufferGeometry();
        for (const [k, a] of att) o.setAttribute(k, a);
        o.computeBoundingSphere();
        return o;
      });
    return (g.putzNetz[was] = { geo, n: b.n, je: b.je });
  }
  // k: how much of it is out (0 … 1)
  function putze(g, was, k) {
    let L = g.putz.filter(m => m.userData.was === was);
    if (k > 0 && !L.length) {
      const N = putzNetz(g, was);
      const weiss = new THREE.InstancedBufferAttribute(new Float32Array(g.kap * 3).fill(1), 3);
      if (!BLSTOFF) BLSTOFF = blattStoff((TREES.oakA || TREES.ash).leaf.map, 0xffffff);
      L = g.lv.map(([, l], s) => {
        const m = new THREE.InstancedMesh(N.geo[s ? 1 : 0], BLSTOFF, 1);
        m.instanceMatrix = l.instanceMatrix;
        m.instanceColor = weiss; // (as the leaves have it: without it three.js builds a shader program of its own for blossom)
        m.receiveShadow = true;
        m.userData.noMerge = true;
        m.userData.was = was;
        m.userData.stufe = s;
        m.count = 0;
        m.visible = false;
        m.name = g.leit.name + (was === 'bl' ? ', Blüten ' : ', Früchte ') + s;
        NETZE.add(m);
        g.putz.push(m);
        return m;
      });
    }
    if (!L.length) return;
    const N = g.putzNetz[was];
    // (further off half of them)
    N.geo.forEach((o, i) => o.setDrawRange(0, Math.round(N.n * k * (i ? 0.5 : 1)) * N.je));
    for (const m of L) m.userData.an = k > 0;
  }
  // ---------------- the year ----------------
  const tag = () => (LAUBJAHR.aus ? 172 : (LAUBJAHR.tag() ?? 172));
  function zeige(g, name) {
    if (g.bild === (name || null)) return true;
    const setz = (t, korn) => {
      g.bild = name || null;
      g.stoff.map = t;
      if (g.stoff.userData.korn) g.stoff.userData.korn.value = korn;
    };
    if (!name) {
      setz(g.grund, BAUMLICHT.KORN.laub);
      return true;
    }
    let da = false;
    leafTextureLater(name, t => {
      if (da === null) {
        // (it came later: the day once more)
        g.doy = null;
        offen = true;
        return;
      }
      da = true;
      setz(t, name === 'laub_reisig' ? BAUMLICHT.KORN.reisig : BAUMLICHT.KORN.laub);
    });
    if (!da) da = null;
    return !!da;
  }
  function jahr(g, d) {
    g.doy = d;
    const L = g.L,
      J = L.jahr,
      Z = J.immer ? { phase: 'sommer', sichtbar: true, anteil: 1, farbe: [1, 1, 1], f: 0 } : LAUBREIN.zustand(d, J),
      bl = L.bl && d >= L.bl.von && d < L.bl.bis ? L.bl : null;
    let f = Z.farbe.slice(),
      anteil = Z.sichtbar ? Z.anteil : 0,
      eigen = false;
    if (bl && bl.voll && zeige(g, 'laub_bluete')) {
      const c = g.farbe;
      f = [1, 1, 1].map(() => 0.92 / Math.max(0.2, 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]));
      anteil = Math.max(anteil, 0.92);
    } else if (!Z.sichtbar) {
      if (zeige(g, 'laub_reisig')) {
        const t = L.reisig || LAUBREIN.KAHLREIS.ton;
        f = t.map((v, i) => v / Math.max(0.2, g.farbe[i]));
        anteil = LAUBREIN.KAHLREIS.anteil;
      }
    } else {
      zeige(g, null);
      eigen = !J.immer && (Z.phase !== 'sommer' || Z.f > 0.8);
    }
    for (const was of ['bl', 'frucht']) {
      const q = L[was];
      if (q && !q.voll)
        putze(g, was, d >= q.von && d < q.bis ? Math.min(1, (d - q.von + 2) / 6, (q.bis - d + 1) / 5) : 0);
    }
    g.f = i => (eigen ? LAUBREIN.eigen(d, J, g.tage[i]).farbe : f);
    g.anteil = anteil;
    g.phase = Z.phase;
    for (const q of g.geos) {
      const n = q.userData.laubKarten | 0;
      if (n) q.setDrawRange(0, anteil >= 1 ? Infinity : Math.max(0, Math.round(n * anteil)) * 6);
    }
    for (const [, l] of g.lv) l.castShadow = Z.sichtbar && l !== g.lv[2][1];
    g.v = -1;
  }
  // ---------------- which tree in which set ----------------
  function verteile(g) {
    const M = g.leit.instanceMatrix.array,
      k = VEG.lodK,
      lim = modus === 'walk' ? 2 : 1,
      n = g.wer.length,
      H = g.K.H,
      R = g.K.R;
    let anders = g.v !== g.leit.instanceMatrix.version || g.neu;
    for (let i = 0; i < n; i++) {
      const o = i * 16;
      let s = -1;
      if (g.wer[i] !== null && (M[o + 5] || M[o + 4] || M[o + 6])) {
        const d = Math.hypot(M[o + 12] - P.x, M[o + 13] - P.y, M[o + 14] - P.z);
        s = Math.min(lim, d < NAH * k ? 0 : d < FERN * k ? 1 : 2);
      }
      if (g.stufe[i] !== s) {
        g.stufe[i] = s;
        anders = true;
      }
    }
    if (!anders) return false;
    g.v = g.leit.instanceMatrix.version;
    g.neu = false;
    const Z = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const s = g.stufe[i];
      if (s < 0) continue;
      const [, l] = g.lv[s],
        A = l.instanceMatrix.array,
        C = l.instanceColor.array,
        z = Z[s]++ * 16,
        o = i * 16,
        f = g.f(i),
        t = g.ton[i];
      for (let q = 0; q < 16; q++) A[z + q] = M[o + q] / (q < 4 || (q > 7 && q < 12) ? R : q < 8 ? H : 1);
      for (let q = 0; q < 3; q++) C[(z / 16) * 3 + q] = t[q] * f[q];
    }
    g.lv.forEach(([b, l], s) => {
      b.count = l.count = Z[s];
      b.visible = Z[s] > 0;
      l.visible = Z[s] > 0 && g.anteil > 0;
      if (!Z[s]) return;
      l.instanceMatrix.needsUpdate = true;
      l.instanceColor.needsUpdate = true;
      b.computeBoundingSphere();
      l.computeBoundingSphere();
    });
    for (const m of g.putz) {
      const n1 = m.userData.an ? Z[m.userData.stufe] : 0;
      m.count = n1;
      m.visible = n1 > 0;
      if (n1) m.computeBoundingSphere();
    }
    return true;
  }
  function schritt(alles) {
    let neu = false,
      bau = 0;
    const d = tag();
    for (const g of G.values()) {
      if (!g.wer.length && !g.lv) continue;
      if (g.K === undefined) {
        // (one new shape a step: each takes a few hundredths of a second)
        if (bau && !alles) {
          offen = true;
          continue;
        }
        if (!FORM.has(g.L.form)) bau++;
        g.K = form(g.L.form);
        if (g.K) kleide(g);
      }
      if (!g.K) continue;
      if (g.doy !== d) jahr(g, d);
      if (verteile(g)) neu = true;
    }
    if (neu) {
      if (!NETZE.parent) TREEG.add(NETZE);
      // (the shadows of a tree in the hand follow three times a second)
      const jetzt = performance.now(),
        sch = !hand || jetzt - schatten > 320;
      if (sch) schatten = jetzt;
      markDirty(sch);
    }
    return neu;
  }
  let t = 0;
  KERN.tick(dt => {
    if (!G.size) return;
    t += dt;
    const m = (window.GAME && window.GAME.P && window.GAME.P.mode) || 'walk';
    if (!offen && (t < 0.2 || (m === modus && VEG.lodK === weite && P.distanceToSquared(cam.position) < 2))) {
      // (somebody moved one: gbau/gb_bestand.js, gg/gg_jahre_heute.js)
      let v = false;
      for (const g of G.values()) if (g.lv && g.v !== g.leit.instanceMatrix.version) v = true;
      if (!v) return;
    }
    t = 0;
    offen = false;
    modus = m;
    weite = VEG.lodK;
    P.copy(cam.position);
    schritt(false);
  }, 'gbau/baumart');
  LAUBJAHR.folge(() => {
    if (G.size) offen = true;
    return false;
  });
  // the tree in somebody's hand (gg/gg_bestand.js): one more, where the pointer is – it counts for nobody else
  const M4 = new THREE.Matrix4(),
    Q4 = new THREE.Quaternion(),
    V3 = new THREE.Vector3(),
    S3 = new THREE.Vector3();
  let hand = null,
    schatten = 0;
  function geist(q) {
    if (hand && (!q || q.art !== hand)) {
      raus('hand');
      hand = null;
    }
    if (!q) return;
    hand = q.art;
    const [im, i] = platz('hand', { id: 3, art: q.art });
    im.setMatrixAt(i, M4.compose(V3.set(q.x, boden(q.x, q.y) - 0.03, -q.y), Q4, S3.set(q.r, q.h, q.r)));
    im.instanceMatrix.needsUpdate = true;
  }
  // the ground anywhere (outside the garden it is a landscape; before it is loaded: as in the garden)
  function boden(x, y) {
    let z = 0;
    try {
      z = KERN.ground(x, y);
    } catch (e) {}
    return Number.isFinite(z) && Math.abs(z) < 200 ? z : 0;
  }
  function jetzt() {
    modus = (window.GAME && window.GAME.P && window.GAME.P.mode) || 'walk';
    weite = VEG.lodK;
    P.copy(cam.position);
    for (let i = 0; i < 60; i++) {
      offen = false;
      schritt(true);
      if (!offen) break;
    }
  }
  function zustand() {
    const arten = {};
    let n = 0;
    for (const g of G.values()) {
      const m = g.wer.filter(q => q !== null && q !== 'hand').length;
      n += m;
      arten[g.art] = {
        n: m,
        stufen: [0, 1, 2].map(
          s => g.stufe.slice(0, g.wer.length).filter((q, i) => q === s && g.wer[i] !== null).length
        ),
        bild: g.bild || null,
        anteil: g.anteil ?? null,
        phase: g.phase || null,
        putz: [...new Set(g.putz.filter(m => m.userData.an).map(m => m.userData.was))],
        farbe: g.farbe ? g.farbe.map(v => Math.round(v * 1000) / 1000) : null,
        H: g.K ? g.K.H : null,
        R: g.K ? g.K.R : null,
      };
    }
    return { baeume: n, arten, netze: NETZE.children.filter(m => m.visible).length, gebaut: S.gebaut, ms: S.ms };
  }
  return { platz, raus, geist, boden, zustand, jetzt, form, gruppe: NETZE, S };
})();
window.GBBAUMART = GBBAUMART;

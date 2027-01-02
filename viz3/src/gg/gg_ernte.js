// ===================== natur-ernte 8: harvesting by hand, the basket, the sheet „Vom Beet auf den Teller“ (GGERNTE) =====================
// Falko, 23.12.2026, ticked: „Vom Beet auf den Teller – Kräuter und Gemüse ernten, trocknen, einkochen, am Feuer kochen“. What stands in the draft and
// what was planted in the game bears in its season (gplan/gp_ernte.js: the days of the plant data, the kilos of the ten-year page): ripe fruit hangs on the
// plants – on the leaves of the very crown, in trusses at the stake, on the ground –, near the walker as fine models, far off as small balls, all in two
// meshes. On foot E picks: one kneels or stands before the plant, the own hands take, cut, pull, and the basket fills with just these things. What is not
// ripe says so in a sentence. The sheet (tool „Ernten“) lists what is ripe now, the basket, the stores and the recipes (gg/gg_ernte_kueche.js).
//   GGERNTE.zeige(bool) · .orte() · .ernte(key, sofort) · .anlegen() · .datum(doy) · .korb · .Z (state) · .zustand() (tests)
//   for gplan/gplan_3d.js and gbau/gb_3d.js:  .rest(e)  .beetRest(id, n, art)  .schluessel(id)  .sitze(e, cards, matrix)  .sitzeNeu()  .zeichnet(e)
// Saved: pav-ernte-v1 (through SAVE). Nothing runs away from the garden; standing still nothing is computed but a glance every 0.4 s.
import * as THREE from 'three';
import { $, cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GERAET } from '../boot/geraet.js';
import { markDirty, schattenSpaeter } from '../core/assets.js';
import { SAVE } from '../core/save.js';
import { PLAY, SFX } from '../game/play.js';
import { CAM3, setView3 } from '../game/player.js';
import { P } from '../game/walkable.js';
import { audio, toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPJAHRE } from '../gplan/gp_jahre.js';
import { GPJDAT } from '../gplan/gp_jahre_daten.js';
import { GPERNTE as E } from '../gplan/gp_ernte.js';
import { GPKUECHE } from '../gplan/gp_ernte_arten.js';
import { GBGRUEN } from '../gbau/gb_gruen.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGBLUETE } from './gg_bluete.js';
import { GGERNTEBILD as B } from './gg_ernte_bild.js';
import { GGORD } from './gg_ordnung.js';
export const GGERNTE = (() => {
  const F = B.F,
    S = E.SORTEN,
    { min, max, round, floor, hypot, atan2, sin, cos, PI, abs } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => t * t * (3 - 2 * t),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    safe = (f, d) => {
      try {
        return f();
      } catch (e) {
        console.warn('gg_ernte', e);
        return d;
      }
    },
    rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const U = {
    an: false,
    el: null,
    L: [], // the places of harvest
    sig: '',
    ver: 0, // counts up with every harvest
    nahSig: '',
    nahWas: '', // … without who is near
    nahe: new Set(), // who is, by key
    lauf: null, // a picking under way
    raus: '', // the place whose plants are being pulled right now
    trage: false, // the basket goes along
    haelt: false, // … and the left hand shows on its handle
    steht: null, // natur-korb: set down: { x, y, z, a, art } (gg/gg_korb.js)
    halt: false, // … on its way there or back
    voll: false, // … a plate is in the other hand
    zuletzt: null,
    buch: [], // what went into the planner's harvest book in this visit
    uhr: 0,
    n: { ernten: 0, griffe: 0, netze: 0, ms: 0 },
  };
  // ---------------- what is kept ----------------
  const KEY = 'pav-ernte-v1',
    ok = v => v === null || (!!v && typeof v === 'object' && v.v === 1);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Ernte: Korb, Vorrat, was gepflückt ist', kind: 'json', def: null, check: ok });
  let Z = E.sanitize(safe(() => SAVE.get(KEY), null));
  // v25-haerte: picked in another window of the page
  SAVE.folge(KEY, () => {
    Z = E.sanitize(SAVE.get(KEY));
    if (window.GGKORB) safe(() => window.GGKORB.lade()); // natur-korb
  });
  let spT = 0;
  function speichere() {
    clearTimeout(spT);
    spT = setTimeout(() => safe(() => SAVE.set(KEY, Z)), 250);
  }
  const tagNr = () => floor(CLOCK.t / 1440),
    tag = () => DN.e0 + tagNr(),
    doy = () => E.doyVon(tag());
  // ---------------- the places of harvest ----------------
  const DB = () => (GPLAN.ready ? GPLAN.data.db : null);
  // the kilos a planned bed gives in a year: the ten-year page's own numbers
  function soll(it) {
    const f = safe(() => GPJAHRE.flaeche(it), null),
      g = GPJDAT.GEMUESE;
    if (!f || f.art !== 'gemuese') return 0;
    const k =
      it.typ === 'hochbeet'
        ? g.hochbeet
        : it.typ === 'gewaechshaus'
          ? g.glas
          : it.typ === 'fruehbeet'
            ? g.fruehbeet
            : g.beet * g.weg;
    return f.m2 * k;
  }
  // a bed's harvests are kept under its number and its place: the drafts count their things alike
  const vor = it => 'b:' + it.id + '@' + round(it.x) + ',' + round(it.y) + ':';
  // the groups of plants of a planned bed – as it was built, whatever was harvested
  const GR = new Map();
  function gruppen(it) {
    const db = DB();
    if (!db) return null;
    const k = vor(it) + it.typ + JSON.stringify(it.o || {});
    let q = GR.get(it.id);
    if (q && q.k === k) return q;
    const G = safe(() => GBAU.built(it), null),
      L = G ? GPKUECHE.pflanzen(G) : [];
    q = { k, L: L.length ? E.gruppen(L, db, soll(it)) : [], von: new Map() };
    for (const g of q.L) {
      g.key = vor(it) + g.art + ':' + g.n[0];
      for (const n of g.n) q.von.set(n, g);
    }
    if (GR.size > 400) GR.clear(); // (v26-haerte: more beds than a plan holds)
    GR.set(it.id, q);
    return q;
  }
  const itemVon = id => ((GBAU.state && GBAU.state.items) || []).find(q => q.id === id) || null;
  // how much of a plant stands: 0 taken whole this season, less than 1 cut and growing again
  function restVon(key, s, p) {
    if (U.raus === key) return 0; // just being pulled: drawn one by one in the hand
    const m = Z.geerntet[key];
    if (!m || !s) return 1;
    const q = S[s],
      f = E.fenster(p),
      d = doy(),
      j = E.jahrVon(tag());
    if (!f || (m.sa ?? m.j) !== (f[0] > f[1] && d <= f[1] ? j - 1 : j)) return 1;
    if (q.ganz) return 0;
    if (q.tat !== 'schneiden' || !q.bund) return 1;
    const t = (tag() - m.t) / q.alle;
    return t >= 1 || t < 0 ? 1 : 0.52 + 0.48 * t;
  }
  const rest = e => restVon('p:' + e.seed, E.sorte(e.p), e.p);
  function beetRest(id, n) {
    const it = itemVon(id),
      q = it && gruppen(it),
      g = q && q.von.get(n);
    return g ? restVon(g.key, g.s, g.p) : 1;
  }
  function schluessel(id) {
    const it = itemVon(id);
    if (!it) return '';
    const v = vor(it);
    const L = [],
      A = Object.keys(Z.geerntet);
    if (U.raus && !A.includes(U.raus)) A.push(U.raus);
    for (const k of A)
      if (k.startsWith(v)) {
        const q = gruppen(it),
          g = q && q.L.find(x => x.key === k),
          r = g ? restVon(k, g.s, g.p) : 1;
        if (r < 1) L.push('|e' + k.slice(v.length) + r.toFixed(1));
      }
    return L.sort().join('');
  }
  // where fruit can hang on a tree or a shrub of the plan: the leaf cards of its own crown (gplan/gplan_3d.js hands them over when it draws)
  const SITZ = new Map();
  let sitzVer = 0;
  function sitzeNeu() {
    SITZ.clear();
    sitzVer++;
  }
  function sitze(e, C, m4) {
    if (E.sorte(e.p)) SITZ.set(e.seed, { C, m: m4.elements.slice(), P: null });
  }
  function blatt(seed) {
    const q = SITZ.get(seed);
    if (!q) return null;
    if (!q.P) {
      const n = q.C.length / 3,
        m = q.m;
      q.P = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const x = q.C[i * 3],
          y = q.C[i * 3 + 1],
          z = q.C[i * 3 + 2];
        q.P[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
        q.P[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
        q.P[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
    }
    return q.P;
  }
  // while the garden shows another year („Jahre“, gg/gg_jahre.js) the planner's own small dots are its fruit – its trees have another size then
  const jahre = () => !!(window.GGJAHRE && window.GGJAHRE.an);
  // this plant's fruit is drawn here: no dots for it
  const zeichnet = e => !jahre() && !!E.sorte(e.p);
  // the old trees of the garden: their windfalls lie in the grass
  const HEUTE = {
    apple: {
      s: 'apfel',
      p: {
        id: 'alt-apfel',
        name: 'Der alte Apfelbaum',
        form: 'hochstamm',
        schicht: 'baum',
        ernte: { monate: [9, 10], kg_jahr: [35, 55] },
      },
    },
    // v27-arten: set as „steht schon da“
    birne: {
      s: 'birne',
      p: {
        id: 'alt-birne',
        name: 'Der alte Birnbaum',
        form: 'hochstamm',
        schicht: 'baum',
        ernte: { monate: [9, 10], kg_jahr: [30, 60] },
      },
    },
    pflaume: {
      s: 'zwetsche',
      p: {
        id: 'alt-pflaume',
        name: 'Der alte Pflaumenbaum',
        form: 'hochstamm',
        schicht: 'baum',
        ernte: { monate: [8, 9], kg_jahr: [20, 40] },
      },
    },
    walnuss: {
      s: 'walnuss',
      p: {
        id: 'alt-walnuss',
        name: 'Der alte Walnussbaum',
        form: 'hochstamm',
        schicht: 'baum',
        ernte: { monate: [9, 10], kg_jahr: [15, 40] },
      },
    },
    hasel: {
      s: 'haselnuss',
      p: {
        id: 'alt-hasel',
        name: 'Die Hasel',
        form: 'strauch',
        schicht: 'strauch',
        ernte: { monate: [9, 9], kg_jahr: [1, 3] },
      },
    },
  };
  // the very plants that stand for one of the plan (a row of carrots is four of them), as gplan/gplan_3d.js draws them
  function tuffs(e, sz, z) {
    if (!GPKUECHE.fuer(e.p.id)) return [{ x: e.x, y: e.y, z, h: 1 }];
    const L = GPKUECHE.liste([{ e, s: sz, z0: z }], doy(), null).liste;
    return L.length
      ? L.map(q => ({ x: q.x, y: q.y, z, h: q.h, kind: q.art, hw: q.h, k: q.k }))
      : [{ x: e.x, y: e.y, z, h: 1 }];
  }
  function sammle() {
    const db = DB(),
      out = [];
    if (!db) return out;
    const y = GPLAN.year();
    for (const e of GPLAN.entries()) {
      if (e.vis === false || e.age === null) continue;
      const s = E.sorte(e.p);
      if (!s || !E.fenster(e.p)) continue;
      const sz = M.sizeAt(e.p, e.age, e.seed),
        A = GBGRUEN.ARTEN[GPKUECHE.ART[e.p.id]],
        z = KERN.ground(e.x, e.y),
        holz = M.isTree(e.p) || e.p.schicht === 'strauch' || e.p.schicht === 'kletter';
      out.push({
        key: 'p:' + e.seed,
        s,
        p: e.p,
        x: e.x,
        y: e.y,
        z,
        k: 1,
        alter: e.age,
        seed: e.seed,
        holz,
        baum: M.isTree(e.p),
        h: A ? A.h : sz.h,
        w: A ? A.b : sz.w,
        pts: tuffs(e, sz, z),
        e,
        fertig: e.it.h === y,
      });
    }
    for (const it of (GBAU.state && GBAU.state.items) || []) {
      const q = gruppen(it);
      if (!q || !q.L.length) continue;
      const l = GB3D.LIVE.get(it.id);
      if (!l) continue;
      for (const g of q.L) {
        const A = GBGRUEN.ARTEN[GPKUECHE.ART[g.art]] || { h: 0.4, b: 0.4 },
          pts = g.pts.map(t => {
            const [x, y2] = GB3D.toSite(l.r, t.x, t.y);
            return Object.assign({}, t, { x, y: y2, z: (l.B.foot.drape ? KERN.ground(x, y2) : l.gz) + t.z });
          }),
          m = c => pts.reduce((a, t) => a + t[c], 0) / pts.length;
        out.push({
          key: g.key,
          s: g.s,
          p: g.p,
          x: m('x'),
          y: m('y'),
          z: m('z'),
          k: g.k,
          alter: 3,
          seed: g.key,
          holz: false,
          h: A.h,
          w: A.b,
          pts,
          it: it.id,
        });
      }
    }
    const T = safe(() => GPLAN.site().trees, []) || [];
    T.forEach((t, i) => {
      const q = HEUTE[t[4]];
      // (v27-arten: site() names trees up to eight metres beyond the fence, too: what falls there is the neighbour's)
      if (!q || (window.GBFERN && GBFERN.wo && GBFERN.wo(t[0], t[1]) !== 'garten')) return;
      const z = KERN.ground(t[0], t[1]);
      out.push({
        key: 'h:' + t[4] + i,
        s: q.s,
        p: q.p,
        x: t[0],
        y: t[1],
        z,
        k: 1,
        alter: 40,
        seed: 'alt' + i,
        holz: true,
        baum: true,
        alt: true,
        h: 4,
        w: t[2] * 2,
        pts: [{ x: t[0], y: t[1], z, h: 1 }],
      });
    });
    return out;
  }
  function pruefe(o) {
    o.st = o.fertig
      ? { reif: false, warum: 'leer', satz: `Alles gepflückt. Nächstes Jahr gibt es wieder ${S[o.s].n}.` }
      : E.stand({ s: o.s, p: o.p, tag: tag(), alter: o.alter, seed: o.seed, m: Z.geerntet[o.key] || null, k: o.k });
    o.fr = null;
    return o;
  }
  // looks whether something changed; → the places
  function orte(jetzt) {
    if (!GPLAN.ready) return U.L;
    const sig =
      GPLAN.state.items.length +
      JSON.stringify(GPLAN.state.items) +
      (GPLAN.state.show ? 1 : 0) +
      GPLAN.state.age +
      '|' +
      ((GBAU.state && GBAU.state.items) || [])
        .map(
          q =>
            q.id +
            q.typ +
            q.x +
            ',' +
            q.y +
            ',' +
            q.az +
            (q.o && q.o.pflanzung ? q.o.pflanzung + JSON.stringify(q.o.f || 0).length : '') +
            (GB3D.LIVE.has(q.id) ? '' : '-')
        )
        .join() +
      '|' +
      tag() +
      '|' +
      U.ver +
      '|' +
      sitzVer;
    if (sig === U.sig && !jetzt) return U.L;
    U.sig = sig;
    U.nahSig = U.nahWas = '';
    U.L = safe(sammle, []).map(pruefe);
    return U.L;
  }
  // ---------------- ripe fruit drawn: near the walker as models, far off as balls ----------------
  // the pieces at one place; a tomato carries ripe ones below and green ones above
  function stuecke(o) {
    if (o.fr) return o.fr;
    const q = S[o.s],
      st = o.st,
      out = [];
    if (!q.sitz) return (o.fr = out);
    const n = o.pts.length,
      sitz = o.alt ? ['fall', 0, 0, 0.75, 16] : q.sitz,
      tu = (t, i, m, reif, zu) => {
        const alt = q.sitz;
        if (o.alt) q.sitz = sitz;
        out.push(
          ...E.fruechte({
            s: o.s,
            x: t.x,
            y: t.y,
            z: t.z,
            h: o.h * t.h,
            w: o.w * (o.alt ? 1 : t.h),
            n: m,
            seed: o.seed + ':' + i + (zu || ''),
            reif,
            blatt: o.holz && !o.alt ? blatt(o.e.seed) : null,
          })
        );
        q.sitz = alt;
      };
    o.pts.forEach((t, i) => {
      if (st.reif) tu(t, i, max(1, round(st.n / n)), 1);
      else if (st.gruen > 0) tu(t, i, q.zweig ? 12 : o.holz ? 24 : 5, st.gruen * 0.7);
      else if (st.warum === 'gerade' && !q.zweig) tu(t, i, 2, 0.45, 'g');
      // the next ones ripen above them
      if (q.zweig && (st.reif || st.warum === 'gerade') && st.warum !== 'leer') {
        const s0 = q.sitz;
        q.sitz = [s0[0], 0.52, 0.86, s0[3], 12];
        tu(t, i, 6, 0.45, 'h');
        q.sitz = [s0[0], 0.72, 0.9, s0[3], 12];
        tu(t, i, 5, 0, 'k');
        q.sitz = s0;
      }
    });
    return (o.fr = out);
  }
  let G = null,
    NAH = null,
    FERN = null;
  function gruppe() {
    if (G) return;
    G = new THREE.Group();
    G.name = 'ernte';
    G.userData.noMerge = true;
    NAH = B.mesh([], 'nah');
    FERN = B.mesh([], 'fern', false);
    G.add(NAH, FERN);
    scene.add(G);
  }
  const NAHW = 8.5,
    MAXT = 60000;
  function zeichne(gleich) {
    const L = orte();
    if (!L.length && !G) return;
    const t0 = performance.now(),
      fuss = P.mode === 'walk',
      weg = U.lauf ? U.lauf.o.key : '',
      // (from above it counts how far the eye is from it: the person stands somewhere else)
      [ax, ay, az] = fuss ? [P.x, P.y, 0] : [cam.position.x, -cam.position.z, cam.position.y],
      D = L.map(o => [o, hypot(o.x - ax, o.y - ay, fuss ? 0 : (o.z || 0) - az) - o.w / 2]).sort((a, b) => a[1] - b[1]),
      nah = [],
      fern = [];
    let tris = 0;
    for (const [o, d] of D) {
      const st = o.st;
      if (!(st.reif || st.gruen > 0 || st.warum === 'gerade') || o.key === weg) continue;
      const fr = stuecke(o);
      if (!fr.length) continue;
      // (planer/scharf: on a phone who is near stays near a little longer: every change makes both nets anew)
      if (d < NAHW + (GERAET.leicht && U.nahe.has(o.key) ? 2.5 : 0) && tris < MAXT) {
        nah.push(o);
        for (const f of fr) tris += f.hoch ? 20 : B.proto(f.ding, f.o).idx.length / 3;
      } else fern.push(o);
    }
    const was = U.sig.length + ':' + U.ver + ':' + tag() + ':' + sitzVer + weg,
      sig = was + nah.map(o => o.key).join();
    if (sig === U.nahSig && !gleich) return;
    const nurNah = was === U.nahWas && !gleich;
    U.nahSig = sig;
    U.nahWas = was;
    U.nahe = new Set(nah.map(o => o.key));
    gruppe();
    B.setze(
      NAH,
      nah.flatMap(o => stuecke(o).map(f => ({ ding: f.ding, o: f.o, M: f.M, fern: f.hoch })))
    );
    B.setze(
      FERN,
      fern.flatMap(o => stuecke(o).map(f => ({ ding: f.ding, o: f.o, M: f.M, fern: true })))
    );
    U.n.netze++;
    U.n.ms = +(performance.now() - t0).toFixed(1);
    if (nurNah) schattenSpaeter();
    else markDirty(true);
  }
  // ---------------- the basket ----------------
  const K = { g: null, korb: null, inhalt: null, wo: '' };
  function korbDa() {
    if (K.g) return K.g;
    K.g = new THREE.Group();
    K.g.name = 'ernte-korb';
    K.g.userData.noMerge = true;
    K.korb = B.mesh([{ ding: 'korb', o: {} }], 'korb');
    K.inhalt = B.mesh([], 'inhalt');
    K.g.add(K.korb, K.inhalt);
    K.g.visible = false;
    scene.add(K.g);
    fuelle();
    return K.g;
  }
  const korbTeile = () => {
    const L = E.korb.stuecke(Z.korb),
      k = F.KORB;
    return F.packe(L, { a: k.a * 0.9, b: k.b * 0.88, h: k.h, boden: k.boden, k: 3 }).map(e => ({
      ding: e.ding,
      o: { k: e.k % 4 },
      M: F.stell(e),
    }));
  };
  function fuelle() {
    if (!K.g) return;
    B.setze(K.inhalt, korbTeile());
    markDirty(true);
  }
  const _v = new THREE.Vector3(),
    _r = new THREE.Vector3(),
    _f = new THREE.Vector3(),
    AUF = new THREE.Vector3(0, 1, 0);
  // the way one looks, level: r to the right, f ahead (three's frame)
  function richtung() {
    const a = (P.yaw * PI) / 180;
    _f.set(sin(a), 0, -cos(a));
    _r.set(cos(a), 0, sin(a));
  }
  // beside the plant on the ground, or on the left arm
  function korbAn(wo, x, y, z) {
    korbDa();
    K.wo = wo;
    richtung();
    if (wo === 'boden') K.g.position.set(x, z, -y);
    K.g.rotation.y = -((P.yaw * PI) / 180) + (wo === 'boden' ? 0.35 : PI / 2);
    if (!K.g.visible) {
      K.g.visible = true;
      markDirty(true);
    }
  }
  // natur-korb: where it hangs on the arm: { p, r }
  function armPlatz() {
    richtung();
    const T = CAM3.on
      ? _v
          .set(P.x, P.feet + 0.42, -P.y)
          .addScaledVector(_r, -0.33)
          .addScaledVector(_f, 0.05)
      : _v.copy(cam.position).addScaledVector(AUF, -0.83).addScaledVector(_r, -0.33).addScaledVector(_f, 0.47);
    return { p: T, r: -((P.yaw * PI) / 180) + PI / 2 };
  }
  function korbArm() {
    const T = armPlatz();
    K.g.position.copy(T.p);
    K.g.rotation.y = T.r;
  }
  // natur-korb: it stands where it was set down
  function korbSteht() {
    const o = U.steht;
    if (!o) return;
    korbDa();
    K.wo = 'steht';
    K.g.position.set(o.x, o.z, -o.y);
    K.g.rotation.y = o.a;
    if (!K.g.visible) K.g.visible = true;
    markDirty(true);
  }
  // … or beside the seat while one sits
  function korbNeben() {
    const b = PLAY.seat.back,
      a = (P.yaw * PI) / 180,
      x = b[0] - cos(a) * 0.3,
      y = b[1] + sin(a) * 0.3;
    korbDa();
    K.wo = 'neben';
    K.g.position.set(x, KERN.ground(x, y), -y);
    if (abs(b[2] - K.g.position.y) < 0.6) K.g.position.y = max(K.g.position.y, b[2]);
    K.g.rotation.y = -a + 0.4;
    K.g.visible = true;
    markDirty(true);
  }
  // the left hand on the handle, when one looks down at it (null: not to be seen)
  function haltHand() {
    if (!U.trage || K.wo !== 'arm' || CAM3.on || P.pitch >= -10) return null;
    richtung();
    lp.copy(K.g.position);
    lp.y += 0.385;
    zL.copy(cam.position).addScaledVector(AUF, -0.3).addScaledVector(_r, -0.24).sub(lp).normalize();
    return { p: lp, z: zL, y: _f, pose: 'grip' };
  }
  function korbWeg() {
    if (K.g && K.g.visible) {
      K.g.visible = false;
      markDirty(true);
    }
    K.wo = '';
  }
  // ---------------- small sounds the page has no recording of ----------------
  function ton(art, vol = 1) {
    const w = audio && audio.raw && audio.raw();
    if (!w) return;
    safe(() => {
      const { ctx, sfx } = w,
        t = ctx.currentTime,
        n = (at, f, q, peak, d, typ = 'bandpass') => {
          const b = ctx.createBuffer(1, max(1, floor(ctx.sampleRate * (d + 0.02))), ctx.sampleRate),
            c = b.getChannelData(0);
          for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
          const s = ctx.createBufferSource(),
            fl = ctx.createBiquadFilter(),
            g = ctx.createGain();
          s.buffer = b;
          fl.type = typ;
          fl.frequency.value = f;
          fl.Q.value = q;
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(peak * vol, at + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, at + d);
          s.connect(fl);
          fl.connect(g);
          g.connect(sfx);
          s.start(at);
        };
      if (art === 'schere') {
        n(t, 5200, 3, 0.16, 0.045);
        n(t + 0.09, 3600, 4, 0.22, 0.05);
      } else if (art === 'knack') {
        n(t, 2400, 2.2, 0.2, 0.03);
        n(t + 0.02, 900, 1.2, 0.12, 0.07);
      } else if (art === 'erde') {
        n(t, 420, 0.8, 0.3, 0.22, 'lowpass');
        n(t + 0.1, 1500, 0.9, 0.06, 0.2);
      } else if (art === 'laub') {
        n(t, 4200, 0.7, 0.05, 0.22);
        n(t + 0.07, 5600, 0.8, 0.04, 0.2);
      } else if (art === 'korb') {
        n(t, 750, 1.4, 0.14, 0.07);
        n(t + 0.03, 1900, 1.6, 0.05, 0.06);
      } else if (art === 'geschirr') {
        // natur-korb: a plate touches wood
        n(t, 3300, 14, 0.2, 0.12);
        n(t + 0.004, 5200, 16, 0.09, 0.08);
        n(t, 480, 1.2, 0.12, 0.05);
      } else if (art === 'hack') {
        // … the knife through a carrot onto the board
        n(t, 1500, 1.6, 0.13, 0.03);
        n(t + 0.012, 330, 1.4, 0.26, 0.055);
      }
    });
  }
  // ---------------- picking ----------------
  // the nearest place within reach of the walker
  function naechster() {
    let best = null,
      bd = 1e9;
    const a = (P.yaw * PI) / 180,
      b = (P.pitch * PI) / 180,
      fx = sin(a) * cos(b),
      fy = cos(a) * cos(b),
      fz = sin(b),
      auge = P.feet + 1.6;
    for (const o of U.L) {
      let d = 1e9,
        t = null;
      for (const q of o.pts) {
        const e = hypot(q.x - P.x, q.y - P.y);
        if (e < d) {
          d = e;
          t = q;
        }
      }
      d -= o.baum ? o.w / 2 : o.holz ? min(0.6, o.w / 2) : 0;
      if (d > (o.baum ? 0.5 : 1.45)) continue;
      // (natur-innen: not through the lids of a closed cold frame, nor from outside through the panes of a glass house)
      if (o.it !== undefined && window.GGNUTZEN && !window.GGNUTZEN.erreicht(o.it, t.x, t.y)) continue;
      // (… nor through the wall of any planned house: the tree stands behind it)
      if (window.GGNUTZEN && window.GGNUTZEN.hinterWand(t.x, t.y)) continue;
      // what one looks at comes first, then the nearer one; ripe things before those that are not
      const dx = t.x - P.x,
        dy = t.y - P.y,
        dz = o.baum ? 0.2 : t.z + min(1.3, o.h * 0.55) - auge,
        l = hypot(dx, dy, dz) || 1,
        w = max(0, d) * 0.5 + 1.5 * Math.acos(clamp((dx * fx + dy * fy + dz * fz) / l, -1, 1)) + (o.st.reif ? 0 : 0.8);
      if (w < bd) {
        bd = w;
        best = o;
      }
    }
    return best;
  }
  const vorGriff = () => (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
  const TAT = {
    pfluecken: 'Pflücken',
    schneiden: 'Schneiden',
    ziehen: 'Ziehen',
    graben: 'Ausgraben',
    sammeln: 'Aufsammeln',
    schuetteln: 'Ernten',
  };
  let CUR = null,
    curT = -1;
  const cur = () => {
    if (U.uhr !== curT) {
      curT = U.uhr;
      CUR = P.mode === 'walk' && !PLAY.seat && !U.lauf ? naechster() : null;
    }
    return CUR;
  };
  KERN.act({
    id: 'ggernte',
    r: 2.6,
    gest3: null,
    get prio() {
      const o = cur();
      return o && o.st.reif ? 0.6 + vorGriff() : -0.5;
    },
    label: () => {
      const o = cur();
      if (!o || (!o.st.reif && !(o.st.warum === 'frueh' || o.st.warum === 'jung' || o.st.warum === 'gerade') && !U.an))
        return null;
      return o.st.reif ? TAT[S[o.s].tat] + ' · ' + o.st.menge : 'Schon reif? · ' + S[o.s].n;
    },
    pos: () => {
      const o = cur();
      if (!o) return null;
      const d = hypot(o.x - P.x, o.y - P.y) || 1,
        k = min(1, 0.7 / d);
      return [P.x + (o.x - P.x) * k, P.y + (o.y - P.y) * k, P.feet + 0.8];
    },
    run: () => {
      const o = cur();
      if (o) ernte(o.key);
    },
  });
  // the single grips: what the hand goes to, one after the other. T: { x, y, z (site), M, ding, o, n }
  const TIEF = { moehre: 0.17, lauch: 0.2, zwiebel: 0.035, knoblauch: 0.035, kartoffel: 0.07 }; // how deep what one pulls or digs sits in the earth
  function griffe(o) {
    const q = S[o.s],
      st = o.st,
      R = 2.15 + o.z,
      fr = stuecke(o).filter(f => f.z < R && (!f.o.reif || f.o.reif > 0.6)),
      out = [];
    if (fr.length) {
      fr.sort((a, b) => hypot(a.x - P.x, a.y - P.y) - hypot(b.x - P.x, b.y - P.y));
      for (const f of fr.slice(0, 5)) out.push({ x: f.x, y: f.y, z: f.z, ding: f.ding, o: f.o, M: f.M });
    } else if (o.holz) {
      // all fruit hangs high: one reaches for the lowest branch
      const d = hypot(o.x - P.x, o.y - P.y) || 1;
      for (let i = 0; i < 4; i++)
        out.push({
          x: P.x + ((o.x - P.x) / d) * 0.6 + (i - 1.5) * 0.07,
          y: P.y + ((o.y - P.y) / d) * 0.6,
          z: o.z + 1.86 + 0.05 * (i % 2),
          ding: q.ding,
          o: { k: i },
        });
    } else {
      const L = o.pts.slice().sort((a, b) => hypot(a.x - P.x, a.y - P.y) - hypot(b.x - P.x, b.y - P.y));
      for (let i = 0; i < clamp(L.length > 1 ? L.length : st.n, 1, 5); i++) {
        const t = L[i % L.length],
          hoch = q.tat === 'ziehen' || q.tat === 'graben' ? 0.05 : q.bund ? o.h * 0.4 : 0.06,
          x = t.x + (L.length > 1 ? 0 : ((i % 3) - 1) * 0.035);
        out.push({
          x,
          y: t.y,
          z: t.z + hoch,
          ding: q.ding,
          o: { k: i % 4 },
          // a bunch is held where it is tied, a root still sits in the earth, a head stands on it
          M: B.ort(x, t.y, q.bund ? t.z + hoch : t.z - (TIEF[o.s] || 0), i * 1.7),
          neu: true,
          pt: t,
        });
      }
    }
    return out;
  }
  // picks at a place. sofort: without the show (tests, third person far off)
  function ernte(key, sofort) {
    const o = orte().find(q => q.key === key);
    if (!o || U.lauf) return false;
    if (!o.st.reif) {
      PLAY.think(o.st.satz, 4200);
      return false;
    }
    const T = griffe(o),
      N = clamp(T.length, 1, 5),
      q = S[o.s];
    const lauf = {
      o,
      q,
      T: T.slice(0, N),
      i: 0,
      t: 0,
      im: 0, // kilos in the basket so far
      kg: o.st.kg,
      je: o.st.kg / N,
      stufe: '',
      v3: null,
      m: null,
      d: hypot(o.x - P.x, o.y - P.y),
    };
    if (sofort || P.mode !== 'walk' || !T.length) {
      korbDa();
      return fertig(lauf);
    }
    // in the first person, close to it, eyes on the hands
    if (CAM3.on) {
      lauf.v3 = true;
      setView3(false, true);
    }
    const a = T[0],
      mx = T.reduce((s, t) => s + t.x, 0) / T.length,
      my = T.reduce((s, t) => s + t.y, 0) / T.length,
      mz = T.reduce((s, t) => s + t.z, 0) / T.length,
      dx = mx - P.x,
      dy = my - P.y,
      yaw = hypot(dx, dy) > 0.12 ? (atan2(dx, dy) * 180) / PI : P.yaw,
      s = (yaw * PI) / 180,
      g = KERN.ground(mx - sin(s) * 0.62, my - cos(s) * 0.62),
      tief = mz - g < 0.72,
      eye = g + (tief ? 0.96 : 1.6),
      ab = tief ? 0.6 : 0.62;
    lauf.tief = tief;
    // natur-korb: set down within the hand's reach it stays there and gets filled; from farther away it comes along again
    {
      const w = U.steht;
      lauf.dabei = !!w && hypot(w.x - mx + sin(s) * ab, w.y - my + cos(s) * ab) < 0.95 && abs(w.z - g) < 0.4;
      if (w && !lauf.dabei) U.steht = null;
    }
    U.lauf = lauf;
    U.n.ernten++;
    PLAY.sit({
      x: mx - sin(s) * ab,
      y: my - cos(s) * ab,
      eye,
      yaw,
      pitch: (atan2(mz - eye + (tief ? 0.06 : -0.04), ab) * 180) / PI,
      kind: 'pflueckt',
      lock: true,
      lockMsg: '',
      leaveLabel: '',
      primary: () => {},
      primaryLabel: () => '',
      onLeave: () => {
        if (U.lauf) fertig(U.lauf);
      },
    });
    lauf.yaw = yaw;
    ton('laub');
    zeichne(true);
    // whole plants: they leave the bed now and stand there singly until the hand pulls them
    if (q.ganz) {
      U.raus = o.key;
      if (o.it !== undefined) safe(() => GB3D.sync(GBAU.state.items));
      else safe(() => GPLAN.view3d());
      const G3 = window.GBGRUEN3D;
      lauf.pfl = o.pts.map(t => {
        if (!G3 || !t.kind) return null;
        const m = new THREE.Mesh(
          G3.geo({ liste: [{ art: t.kind, x: t.x, y: t.y, z: t.z, h: t.hw, k: t.k }], tag: doy() }),
          G3.material()
        );
        m.castShadow = m.receiveShadow = true;
        m.userData.noMerge = true;
        m.name = 'ernte:pflanze';
        m.matrixAutoUpdate = false;
        scene.add(m);
        return m;
      });
    }
    // the pieces that wait to be picked stay until the hand has them
    lauf.m = lauf.T.map(t => {
      const m = B.mesh([{ ding: t.ding, o: t.o, M: t.M || B.ort(t.x, t.y, t.z) }], 'griff');
      m.visible = !t.neu;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      scene.add(m);
      return m;
    });
    // … and those behind them, that go into the basket with the last grip
    const rest = stuecke(o).filter(f => !lauf.T.some(t => t.M === f.M));
    lauf.hinten = B.mesh(
      rest.map(f => ({ ding: f.ding, o: f.o, M: f.M, fern: f.hoch })),
      'dahinter'
    );
    scene.add(lauf.hinten);
    markDirty(true);
    return true;
  }
  function raeume(L) {
    for (const m of [...(L.m || []), ...(L.pfl || []), L.hinten, L.schere])
      if (m) {
        m.removeFromParent();
        m.geometry.dispose();
      }
    L.m = L.pfl = L.hinten = L.schere = null;
    if (window.GGERNTEHAND) GGERNTEHAND.aus();
  }
  // it is in the basket: entered, the garden drawn anew
  function fertig(L) {
    const o = L.o,
      q = S[o.s];
    if (L.kg - L.im > 0.0005) E.korb.dazu(Z.korb, o.s, L.kg - L.im, tag());
    U.lauf = null;
    raeume(L);
    E.merke(Z, o.key, o.s, L.kg, tag(), o.st.saison);
    U.raus = '';
    U.ver++;
    U.zuletzt = { s: o.s, kg: L.kg, key: o.key };
    if (o.e && o.e.planted && !q.ganz && (o.st.voll || 0) <= (Z.geerntet[o.key].kg || 0) + 0.02)
      o.e.it.h = GPLAN.year();
    // what was planted in the game stands in the planner's harvest book too (gplan/gplan_game.js)
    if (o.e && o.e.planted && L.kg >= 0.05) {
      const y = M.yearOfDay(GPLAN.gday());
      M.addHarvest(GPLAN.state.ernte, y, o.e.it.id, L.kg);
      U.buch.push({ y, id: o.e.it.id, kg: L.kg, t: tag(), it: o.e.it });
      KERN.emit('gplan:geerntet', { id: o.e.it.id, i: o.e.i, kg: round(L.kg * 100) / 100, jahr: y });
      GPLAN.changed({ game: true });
    }
    speichere();
    if (PLAY.seat && PLAY.seat.kind === 'pflueckt') PLAY.stand(true);
    if (L.v3) setView3(true, true);
    if (!L.dabei) {
      U.trage = true;
      U.steht = null;
    }
    // whole plants are gone, cut herbs shorter
    if (o.it !== undefined) {
      if (q.ganz || q.bund) safe(() => GB3D.sync(GBAU.state.items));
    } else if (o.e && (q.ganz || q.bund)) safe(() => GPLAN.view3d());
    orte(true);
    zeichne(true);
    fuelle();
    toast(o.st.menge.charAt(0).toUpperCase() + o.st.menge.slice(1) + ' im Korb.', 2600);
    if (q.tipp) setTimeout(() => PLAY.think(q.tipp, 5200), 500);
    KERN.emit('ernte:geerntet', { s: o.s, kg: L.kg, key: o.key });
    neu();
    markDirty(true);
    return true;
  }
  // ---- one frame of the picking: the hand reaches, takes, carries to the basket, lets go ----
  const hp = new THREE.Vector3(),
    hq = new THREE.Vector3(),
    zp = new THREE.Vector3(),
    kp = new THREE.Vector3(),
    zR = new THREE.Vector3(),
    zL = new THREE.Vector3(),
    yR = new THREE.Vector3(),
    lp = new THREE.Vector3();
  const GREIFEN = [0.34, 0.2, 0.42, 0.12], // reach, hold, carry, let go (s)
    ZIEHEN = [0.36, 0.62, 0.46, 0.12];
  function lauf(dt) {
    const L = U.lauf;
    if (!L) return;
    // still going there
    if (!PLAY.seat) return void fertig(L);
    L.t += dt;
    const los = 0.5;
    richtung();
    // the basket hangs on the left arm, held up a little, so that one sees what falls in
    if (L.dabei) korbDa();
    else {
      if (K.wo !== 'arm') ton('korb');
      korbDa();
      K.wo = 'arm';
      K.g.visible = true;
      korbArm();
      K.g.position.addScaledVector(AUF, 0.3).addScaledVector(_f, 0.12);
    }
    kp.copy(K.g.position);
    kp.y += 0.24;
    const T = L.T[L.i],
      m = L.m[L.i],
      t = L.t - los,
      heraus = L.q.tat === 'ziehen' || L.q.tat === 'graben',
      schnitt = L.q.tat === 'schneiden',
      // what one pulls comes slowly, one sees the root leave the earth
      TZ = heraus ? ZIEHEN : GREIFEN;
    if (!T) return void fertig(L);
    zp.set(T.x, T.z + (T.neu ? 0 : 0.025), -T.y);
    // at rest: low on the right
    hq.copy(cam.position).addScaledVector(AUF, -0.42).addScaledVector(_r, 0.26).addScaledVector(_f, 0.36);
    const von = L.i ? kp : hq;
    let p = 0,
      pose = 'relax',
      hoch = 0;
    if (t < 0) hp.copy(hq);
    else if (t < TZ[0]) {
      p = glatt(t / TZ[0]);
      hp.lerpVectors(von, zp, p);
      hp.y += sin(p * PI) * 0.05;
      pose = p > 0.8 ? 'grip' : 'relax';
    } else if (t < TZ[0] + TZ[1]) {
      p = (t - TZ[0]) / TZ[1];
      hp.copy(zp);
      pose = 'grip';
      if (L.stufe !== 'halt' + L.i) {
        L.stufe = 'halt' + L.i;
        U.n.griffe++;
        ton(heraus ? 'erde' : schnitt ? 'schere' : L.q.tat === 'sammeln' ? 'laub' : 'knack');
        if (SFX.pick && !schnitt && !heraus) SFX.pick();
      }
      // a small tug: down for fruit, up for what sits in the earth
      if (heraus) hoch = glatt(p) * 0.3 + sin(p * 22) * 0.006;
      else hp.y -= sin(p * PI) * 0.018;
      hp.y += hoch;
    } else if (t < TZ[0] + TZ[1] + TZ[2]) {
      p = glatt((t - TZ[0] - TZ[1]) / TZ[2]);
      hoch = heraus ? 0.3 : 0;
      zp.y += hoch;
      hp.lerpVectors(zp, kp, p);
      hp.y += sin(p * PI) * 0.09;
      pose = 'grip';
    } else {
      hp.copy(kp);
      pose = 'relax';
      if (L.stufe !== 'los' + L.i) {
        L.stufe = 'los' + L.i;
        ton('korb', 0.7);
        const kg = L.i === L.T.length - 1 ? L.kg - L.im : L.je;
        E.korb.dazu(Z.korb, L.o.s, kg, tag());
        L.im += kg;
        m.visible = false;
        if (L.i === L.T.length - 1 && L.hinten) L.hinten.visible = false;
        fuelle();
      }
      if (t >= TZ[0] + TZ[1] + TZ[2] + TZ[3]) {
        L.i++;
        L.t = los;
        if (L.i >= L.T.length) return void fertig(L);
      }
    }
    // what the hand holds goes with it
    if (m && t >= TZ[0] && t < TZ[0] + TZ[1] + TZ[2]) {
      m.visible = true;
      m.matrix.makeTranslation(hp.x - T.x, hp.y - T.z - (T.neu ? 0 : 0.025), hp.z + T.y);
      m.matrixWorldNeedsUpdate = true;
    }
    if (L.pfl) {
      const mit = L.q.tat !== 'schneiden', // pulled: root and leaves; cut: the head alone
        b = L.pfl[L.o.pts.indexOf(T.pt)];
      if (b && t >= TZ[0]) {
        b.visible = mit && t < TZ[0] + TZ[1] + TZ[2];
        if (b.visible) {
          b.matrix.makeTranslation(hp.x - T.x, hp.y - T.z, hp.z + T.y);
          b.matrixWorldNeedsUpdate = true;
        }
      }
      // those one has no grip for go with the last
      if (L.i === L.T.length - 1 && t >= TZ[0])
        for (const [i, p] of L.pfl.entries()) if (p && !L.T.some(q => q.pt === L.o.pts[i])) p.visible = false;
    }
    // the hands: the right one takes, the left one steadies the basket or the stalk
    zR.copy(cam.position).addScaledVector(AUF, -0.32).addScaledVector(_r, 0.26).sub(hp).normalize();
    yR.copy(AUF).addScaledVector(_r, -0.35);
    const T2 = { R: { p: hp, z: zR, y: yR, pose } };
    lp.copy(K.g.position);
    lp.y += 0.385;
    zL.copy(cam.position).addScaledVector(AUF, -0.3).addScaledVector(_r, -0.24).sub(lp).normalize();
    if (!L.dabei) T2.L = { p: lp, z: zL, y: _f, pose: 'grip' };
    const mit = window.GGERNTEHAND && GGERNTEHAND.zeig(T2, dt);
    // the scissors in the cutting hand
    if (schnitt && mit) {
      if (!L.schere) {
        L.schere = B.mesh([{ ding: 'schere', o: {} }], 'schere');
        L.schere.matrixAutoUpdate = false;
        scene.add(L.schere);
      }
      // the blades ahead, closed once the stalk is through
      const auf = t < TZ[0] + 0.06 ? 0.55 : 0.06;
      if (L.auf !== auf) {
        L.auf = auf;
        B.setze(L.schere, [{ ding: 'schere', o: { auf }, M: F.reihe(F.an(0, 0, 0.055), F.um.y(PI)) }]);
      }
      _m4.lookAt(hp, _v.copy(hp).sub(zR), yR);
      _m4.setPosition(_v.copy(hp).addScaledVector(zR, -0.05));
      L.schere.matrix.copy(_m4);
      L.schere.matrixWorldNeedsUpdate = true;
      L.schere.visible = t < TZ[0] + TZ[1] + 0.05;
    }
    markDirty();
  }
  const _m4 = new THREE.Matrix4();
  // ---------------- every frame ----------------
  let schau = 0,
    war = '';
  function daheim() {
    const s = safe(() => GPLAN.site(), null);
    if (!s || !s.boundary || !s.boundary.length) return false;
    const b = s.boundary[0];
    return hypot(P.x - b[0], P.y - b[1]) < 160;
  }
  KERN.tick(dt => {
    U.uhr += dt;
    if (U.lauf) return lauf(min(dt, 0.1));
    schau -= dt;
    if (schau <= 0) {
      schau = 0.4;
      const da = GPLAN.ready && daheim();
      if (!da) {
        if (G && G.visible) G.visible = false;
        if (K.wo) korbWeg();
      } else {
        const j = jahre();
        // the finer models of tomato, bean, pumpkin and strawberry (gbau/gb_staude.js) come without their own fruit while the real one hangs there
        if (window.GBSTAUDE && window.GBSTAUDE.fruechte) window.GBSTAUDE.fruechte(j);
        if (G && G.visible === j) {
          G.visible = !j;
          markDirty(true);
        }
        if (!j) zeichne();
      }
    }
    // the basket on the arm while one walks; set down, it stands there (natur-korb); one sits: it stands beside the seat
    const KU = window.GGERNTEKUECHE,
      spielt = !!(KU && KU.SP && KU.SP.L),
      sitz = PLAY.seat,
      mein = !!sitz && ['pflueckt', 'kocht', 'isst'].includes(sitz.kind),
      geht = P.mode === 'walk' && !jahre();
    if (!U.halt && !spielt) {
      if (U.trage && geht && !sitz) {
        korbDa();
        if (!K.g.visible) K.g.visible = true;
        if (K.wo !== 'arm') war = '';
        K.wo = 'arm';
        const s = P.x.toFixed(3) + P.y.toFixed(3) + P.yaw.toFixed(2) + P.pitch.toFixed(1) + CAM3.on;
        if (s !== war) {
          war = s;
          korbArm();
        }
        // the own left hand on the handle, when one looks down at it
        const h = U.voll ? null : haltHand();
        if (h && window.GGERNTEHAND) U.haelt = GGERNTEHAND.zeig({ L: h }, dt);
        else if (U.haelt) {
          U.haelt = false;
          if (!U.voll) GGERNTEHAND.aus();
        }
      } else {
        if (U.haelt) {
          U.haelt = false;
          if (window.GGERNTEHAND && !U.voll) GGERNTEHAND.aus();
        }
        if (U.trage && geht && sitz && !mein) {
          if (K.wo !== 'neben') korbNeben();
        } else if (U.steht && !jahre()) {
          if (K.wo !== 'steht' && K.wo !== 'boden') korbSteht();
        } else if (['arm', 'neben', 'steht'].includes(K.wo)) korbWeg();
      }
    }
  }, 'gg/gg_ernte');
  // ---------------- the date ----------------
  // the garden on another day of the year, late in the morning; → the day
  function datum(d) {
    if (!U.heim) U.heim = { e0: DN.e0, t: CLOCK.t };
    const y = E.jahrVon(tag());
    CLOCK.t = tagNr() * 1440 + 10.5 * 60;
    DN.e0 = Date.UTC(y, 0, 1) / 864e5 + d - 1 - tagNr();
    U.e0 = DN.e0;
    if (CLOCK.ui) CLOCK.ui();
    safe(() => GPLAN.view3d());
    safe(() => GB3D.sync(GBAU.state.items));
    orte(true);
    zeichne(true);
    neu();
    markDirty(true);
    return doy();
  }
  // back from the time travel: what was hung up there has hung as long as it did; what was picked in a summer to come is not picked yet
  function zurueck() {
    if (!U.heim || DN.e0 !== U.e0) return;
    const d = DN.e0 - U.heim.e0,
      t = tag() - d;
    if (!d) return;
    for (const q of [...Z.trocken, ...Z.glaeser, ...Z.korb]) if (q.tag > t) q.tag -= d;
    for (const [k, q] of Object.entries(Z.geerntet)) if (q.t > t) delete Z.geerntet[k];
    // … nor does it stand in the planner's harvest book
    const B0 = GPLAN.state.ernte;
    for (const q of U.buch)
      if (q.t > t) {
        const J = B0[q.y],
          kg = J ? round(((J[q.id] || 0) - q.kg) * 10) / 10 : 0;
        if (J && kg > 0) J[q.id] = kg;
        else if (J) delete J[q.id];
        if (J && !Object.keys(J).length) delete B0[q.y];
        if (q.it.h === q.y) delete q.it.h;
      }
    if (U.buch.length) GPLAN.changed({ game: true, no3d: true });
    U.buch = [];
    U.ver++;
  }
  function heim() {
    if (!U.heim) return;
    zurueck();
    if (DN.e0 === U.e0) DN.e0 = U.heim.e0;
    U.heim = null;
    speichere();
    if (CLOCK.ui) CLOCK.ui();
    safe(() => GPLAN.view3d());
    safe(() => GB3D.sync(GBAU.state.items));
    orte(true);
    zeichne(true);
    neu();
    markDirty(true);
  }
  // days pass while something dries (gg/gg_ernte_kueche.js)
  function tage(n) {
    if (!U.heim) U.heim = { e0: DN.e0, t: CLOCK.t };
    DN.e0 += n;
    U.e0 = DN.e0;
    if (CLOCK.ui) CLOCK.ui();
    safe(() => GPLAN.view3d());
    safe(() => GB3D.sync(GBAU.state.items));
    orte(true);
    zeichne(true);
    neu();
    markDirty(true);
  }
  // ---------------- a kitchen garden with one click ----------------
  const hatBeet = () =>
    ((GBAU.state && GBAU.state.items) || []).some(
      q =>
        ['gemuese', 'hochbeet', 'gewaechshaus', 'fruehbeet'].includes(q.typ) ||
        (q.typ === 'beet-frei' && q.o && q.o.pflanzung === 'gemuese')
    );
  function anlegen() {
    // as large as the garden has room for
    let platz = null,
      w = 0,
      d = 0;
    for (const [a, b, breit] of [
      [6.2, 3.1, 6.5],
      [5, 2.8, 5.4],
      [3.6, 2.4, 4.1],
    ]) {
      w = a;
      d = b;
      platz = safe(
        () =>
          GGBLUETE.platzFuer({
            id: 'kuechengarten',
            name: 'Küchengarten',
            form: 'staude',
            schicht: 'kraut',
            licht: ['sonne'],
            boden: { feuchte: ['frisch'], staunaesse: 'nein' },
            hoehe_m: [0.5, 0.6],
            breite_m: [breit - 0.1, breit + 0.1],
            pflanzhoehe_m: 0.2,
            wuchs_jahre: 1,
            abstand_m: 9,
            einzeln: true,
          }),
        null
      );
      if (platz) break;
    }
    if (!platz) {
      toast('Kein freier Platz für einen Küchengarten – im Garten steht schon viel.', 3600);
      return 0;
    }
    // an outline with soft corners; its back to the north
    const p = [],
      e = 0.42;
    for (const [cx, cy, a0] of [
      [w / 2 - e, d / 2 - e, 0],
      [-w / 2 + e, d / 2 - e, 90],
      [-w / 2 + e, -d / 2 + e, 180],
      [w / 2 - e, -d / 2 + e, 270],
    ])
      for (const a of [0, 45, 90])
        p.push([+(cx + e * cos(((a0 + a) * PI) / 180)).toFixed(3), +(cy + e * sin(((a0 + a) * PI) / 180)).toFixed(3)]);
    const o = { w, d, pflanzung: 'gemuese', rand: 'holz', f: { p, zu: true } };
    let id = 0;
    const tu = () => {
        id = GBAU.add('beet-frei', platz.x, platz.y, { az: 90, o });
      },
      R = rahmen();
    if (R && R.verlauf && R.verlauf.gruppe) R.verlauf.gruppe('Küchengarten', tu);
    else tu();
    if (R) R.waehle(null);
    safe(() => GB3D.sync(GBAU.state.items));
    orte(true);
    // outside high summer little of it is ripe – no tomato, no bean: then the garden is shown in the middle of August
    const spaet = doy() < 200 || doy() > 262;
    if (spaet) datum(228);
    neu();
    toast(spaet ? 'Küchengarten angelegt – hier siehst du ihn Mitte August.' : 'Küchengarten angelegt.', 3200);
    return id;
  }
  // goes there: on foot, a step before the place, eyes on it
  function hin(key) {
    const o = orte().find(q => q.key === key);
    if (!o) return false;
    const R = rahmen(),
      t = o.pts[0],
      r = o.baum ? min(1.6, o.w / 2 + 0.3) : o.holz ? o.w / 2 + 0.55 : 0.95,
      // from the side one is on, else from the south
      a = P.mode === 'walk' && hypot(P.x - o.x, P.y - o.y) < 60 ? atan2(P.x - o.x, P.y - o.y) : PI,
      yaw = ((atan2(-sin(a), -cos(a)) * 180) / PI + 360) % 360,
      x = t.x + sin(a) * r,
      y = t.y + cos(a) * r;
    if (P.mode !== 'walk') {
      if (R && R.ansicht) R.ansicht('fuss', { x, y, yaw, fokus: null });
      else if (window.GGANSICHT) GGANSICHT.geh('fuss', { x, y, yaw, fokus: null });
    }
    const da = () => {
      P.x = x;
      P.y = y;
      P.yaw = yaw;
      P.pitch = o.baum
        ? 14
        : o.holz
          ? -12
          : (atan2(t.z + min(1.3, o.h * 0.55) - KERN.ground(x, y) - 1.6, r) * 180) / PI;
      markDirty(true);
    };
    if (P.mode === 'walk' && !(window.GGANSICHT && GGANSICHT.fliegt)) da();
    else setTimeout(() => P.mode === 'walk' && da(), 1500);
    return true;
  }
  // natur-korb: before the basket, eyes on it
  function korbHin() {
    const o = U.steht;
    if (!o) return false;
    const R = rahmen(),
      p = window.GGANSICHT && GGANSICHT.platz ? safe(() => GGANSICHT.platz(o.x, o.y), null) : null,
      x0 = p ? (p.x ?? p[0]) : o.x,
      y0 = p ? (p.y ?? p[1]) : o.y,
      d = hypot(x0 - o.x, y0 - o.y),
      x = d > 0.5 ? x0 : o.x,
      y = d > 0.5 ? y0 : o.y - 0.95,
      yaw = (atan2(o.x - x, o.y - y) * 180) / PI,
      da = () => {
        P.x = x;
        P.y = y;
        P.yaw = yaw;
        P.pitch = -36;
        markDirty(true);
      };
    zeige(false);
    if (P.mode === 'walk') return (da(), true);
    if (R && R.ansicht) R.ansicht('fuss', { x, y, yaw, fokus: null });
    else if (window.GGANSICHT) GGANSICHT.geh('fuss', { x, y, yaw, fokus: null });
    setTimeout(() => P.mode === 'walk' && da(), 1500);
    return true;
  }
  // ---------------- the sheet ----------------
  function mache() {
    if (U.el) return U.el;
    const el = document.createElement('section');
    el.id = 'ggernte';
    el.className = 'gg-pan gg-er';
    el.hidden = true;
    el.setAttribute('aria-label', 'Gartenjahr: Ernte');
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', klick);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    el.addEventListener('click', ev => {
      const b = ev.detail > 0 && ev.target.closest ? ev.target.closest('button') : null;
      if (b && document.activeElement === b) b.blur();
    });
    return (U.el = el);
  }
  const bild = (s, reif) => {
    const q = S[s],
      u = q ? B.bildchen(q.ding, reif === undefined ? { k: 1 } : { k: 1, reif }) : '';
    return u ? `<img alt="" src="${u}" width="40" height="40">` : '';
  };
  const datumText = () => {
    const d = new Date(tag() * 864e5);
    return d.getUTCDate() + '. ' + M.monthName(d.getUTCMonth() + 1);
  };
  // what is ripe now, kind by kind: { s, kg, L: [places] }
  function reif() {
    const A = new Map();
    for (const o of U.L)
      if (o.st.reif) {
        const q = A.get(o.s) || { s: o.s, kg: 0, L: [] };
        q.kg += o.st.kg;
        q.L.push(o);
        A.set(o.s, q);
      }
    return [...A.values()].sort((a, b) => (S[b.s].bund ? 0 : 1) - (S[a.s].bund ? 0 : 1) || b.kg - a.kg);
  }
  function bald() {
    const A = new Map();
    for (const o of U.L)
      if (!o.st.reif && o.st.warum === 'frueh') {
        const q = A.get(o.s);
        if (!q || o.st.in < q.st.in) A.set(o.s, o);
      }
    return [...A.values()].sort((a, b) => a.st.in - b.st.in);
  }
  function render() {
    const el = U.el;
    if (!el || !U.an) return;
    orte();
    const R = reif(),
      Bd = bald(),
      KU = window.GGERNTEKUECHE,
      roll = [...el.querySelectorAll('.gg-er-l')].map(q => q.scrollTop);
    el.hidden = false;
    // v26-praxis: the head of all windows, with the tabs of „Gartenjahr“
    let h =
      GGORD.kopf(
        'ernte',
        'data-akt="zu"',
        `<span class="gg-kopf-s">${esc(datumText())}: ${
          R.length
            ? 'reif ' +
              (R.length === 1 ? 'ist ' : 'sind ') +
              esc(
                R.slice(0, 4)
                  .map(q => S[q.s].n)
                  .join(', ')
              ) +
              (R.length > 4 ? ' und mehr' : '')
            : 'im Garten ist gerade nichts reif'
        }</span>${U.heim ? '<button type="button" class="gg-chip sm" data-akt="heim">Zurück zu heute</button>' : ''}`
      ) + '<div class="gg-er-sp">';
    // 1: ripe now
    h += `<div class="gg-er-t"><h4>Jetzt reif</h4><div class="gg-er-l">`;
    for (const q of R)
      h += `<button type="button" class="gg-er-z" data-hin="${q.s}" title="Hingehen: ${esc(S[q.s].reif)}">${bild(q.s)}<span><b>${esc(S[q.s].n)}</b><small>etwa ${esc(E.menge(q.s, q.kg).replace(' ' + S[q.s].n, ''))}</small></span><i>Hin</i></button>`;
    if (!R.length) {
      h +=
        hatBeet() || U.L.length
          ? `<p class="gg-leise">${Bd.length ? 'Als Nächstes: ' + esc(S[Bd[0].s].n) + ' ab ' + esc(E.wann(E.fenster(Bd[0].p)[0])) + '.' : 'Nichts gepflanzt, was man ernten kann.'}</p>`
          : '<p class="gg-leise">Noch wächst hier nichts zum Ernten.</p>';
    }
    if (!hatBeet())
      h +=
        '<button type="button" class="gg-btn acc" data-akt="anlegen" title="Ein Beet mit Gemüse, Kräutern und Erdbeeren an einem sonnigen Platz">Küchengarten anlegen</button>';
    else if (R.length < 3 && doy() !== 228)
      h += '<button type="button" class="gg-btn sm" data-akt="august">Mitte August zeigen</button>';
    if (Bd.length && R.length)
      h += `<p class="gg-leise gg-er-b">Bald: ${Bd.slice(0, 3)
        .map(o => esc(S[o.s].n) + ' ' + esc(E.wann(E.fenster(o.p)[0])))
        .join(', ')}</p>`;
    h += '</div></div>';
    // 2: the basket
    h += `<div class="gg-er-t"><h4>Im Korb${Z.korb.length ? ' · ' + esc(E.gewicht(E.korb.gewicht(Z.korb))) : ''}</h4><div class="gg-er-l">`;
    // what one can do with it first, then the things themselves
    if (KU && Z.korb.length) h += KU.korbKnoepfe();
    // natur-korb: where it stands
    if (U.steht && !U.trage)
      h +=
        '<button type="button" class="gg-btn sm" data-akt="korbhin" title="Hingehen, wo du ihn abgestellt hast">Zum Korb</button>';
    h += Z.korb.length
      ? '<div class="gg-er-g">' +
        Z.korb
          .map(
            q =>
              `<span class="gg-er-s" title="${esc(E.menge(q.s, q.kg))}">${bild(q.s)}<b>${esc(E.menge(q.s, q.kg))}</b></span>`
          )
          .join('') +
        '</div>'
      : window.GGFINGER && window.GGFINGER.an()
        ? '<p class="gg-leise">Leer. Geh zu etwas Reifem und tipp es an: Die Hand pflückt, der Korb füllt sich.</p>'
        : '<p class="gg-leise">Leer. Geh zu etwas Reifem und drück E: Die Hand pflückt, der Korb füllt sich.</p>';
    h += '</div></div>';
    // 3, 4: the kitchen
    if (KU) h += KU.html(bild);
    h += '</div>';
    el.innerHTML = h;
    el.querySelectorAll('.gg-er-l').forEach((q, i) => (q.scrollTop = roll[i] || 0));
    document.body.style.setProperty('--gg-bl-h', el.offsetHeight + 'px');
  }
  let neuT = 0;
  function neu(gleich) {
    if (!U.an) return;
    clearTimeout(neuT);
    if (gleich) return render();
    neuT = setTimeout(render, 90);
  }
  function klick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const a = b.dataset.akt,
      s = b.dataset.hin;
    if (s) {
      const L = U.L.filter(o => o.s === s && o.st.reif).sort((x, y) => y.st.kg - x.st.kg);
      if (!L[0]) return;
      // one is in the garden now: the sheet makes room for the hands
      zeige(false);
      hin(L[0].key);
      return;
    }
    if (a === 'zu') return void zeige(false);
    if (a === 'heim') return void heim();
    if (a === 'anlegen') {
      const id = anlegen();
      if (id) {
        const it = itemVon(id);
        safe(() => GGBLUETE.blick(it.x, it.y, 7, 34));
      }
      return;
    }
    if (a === 'august') return void datum(228);
    if (a === 'korbhin') return void korbHin();
    if (a && window.GGERNTEKUECHE) window.GGERNTEKUECHE.klick(a, b.dataset);
  }
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (v) {
      const G0 = rahmen();
      if (window.GGBLUETE && GGBLUETE.an) GGBLUETE.zeige(false);
      if (G0 && G0.zeigeFenster) safe(() => G0.zeigeFenster(null));
      mache();
      document.body.dataset.ggernte = '1';
      if (!GPLAN.ready && GPLAN.load) safe(() => GPLAN.load());
      render();
    } else {
      if (U.el) U.el.hidden = true;
      delete document.body.dataset.ggernte;
    }
    KERN.emit('gg:werkzeug', { id: 'ernte', an: v });
    markDirty(true);
    return U.an;
  }
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gplan:daten', 'gbau:entwurf', 'phase'])
    KERN.on(k, () => neu());
  KERN.on('gbau:modus', d => {
    if (d && !d.on) zeige(false);
  });
  window.addEventListener('pagehide', () => {
    if (U.heim && DN.e0 === U.e0) {
      zurueck();
      DN.e0 = U.heim.e0;
      U.heim = null;
    }
    safe(() => SAVE.set(KEY, Z));
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug) GG.werkzeug({ id: 'ernte', name: 'Ernte', order: 23, an: () => U.an, schalte: v => zeige(v) });
    if (GG.taste) GG.taste('escape', () => (zeige(false), true), { wenn: () => U.an, fenster: 'ggernte' });
    if (GG.hilfe && GG.hilfe.zeile)
      GG.hilfe.zeile({
        id: 'ernte',
        order: 89,
        ansicht: ['fuss'],
        was: 'Ernten',
        wie: 'Vor reifem Obst, Gemüse oder Kräutern <span class="gg-key">E</span> – was noch nicht reif ist, sagt es dir.',
      });
  });
  return {
    U,
    E,
    get Z() {
      return Z;
    },
    zeige,
    neu,
    orte,
    ernte,
    hin,
    anlegen,
    hatBeet,
    datum,
    heim,
    tage,
    tag,
    doy,
    reif,
    bald,
    rest,
    beetRest,
    schluessel,
    sitze,
    sitzeNeu,
    zeichnet,
    zeichne,
    fuelle,
    ton,
    speichere,
    bild,
    richtung,
    esc,
    korbDa,
    korbAn,
    korbWeg,
    korbSteht,
    armPlatz,
    haltHand,
    sofort: () => (clearTimeout(spT), safe(() => SAVE.set(KEY, Z))),
    trage: v => {
      U.trage = !!v;
      if (!v && K.wo === 'arm') korbWeg();
    },
    leere: () => {
      Z = E.LEER();
      speichere();
      U.ver++;
      fuelle();
      orte(true);
      neu();
    },
    get an() {
      return U.an;
    },
    zustand: () => ({
      an: U.an,
      tag: doy(),
      lauf: !!U.lauf,
      orte: U.L.length,
      reif: U.L.filter(o => o.st.reif).map(o => ({ key: o.key, s: o.s, kg: o.st.kg, n: o.st.n, menge: o.st.menge })),
      korb: Z.korb.map(q => ({ s: q.s, kg: q.kg, n: q.n })),
      inhalt: K.inhalt ? K.inhalt.geometry.index.count / 3 : 0,
      nah: NAH ? NAH.geometry.index.count / 3 : 0,
      fern: FERN ? FERN.geometry.index.count / 3 : 0,
      korbDa: !!(K.g && K.g.visible),
      korbWo: K.wo,
      haende: !!(window.GGERNTEHAND && GGERNTEHAND.S.an),
      n: U.n,
    }),
  };
})();
window.GGERNTE = GGERNTE;

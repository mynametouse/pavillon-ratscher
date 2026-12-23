// ===================== natur-aussen: strings of lights, lanterns, pennants between trees, houses and posts (GGKETTE) =====================
// gbau/gb_kette.js says where a string is held and how it hangs; here it is built: the cord sagging from hook to hook, what hangs on it, the posts in the
// grass, the loop round a trunk – from the parts and materials of the garden's things (GGDINGE.ausTeilen), one group per string. It is made anew when the
// string, a tree or a house near it changes. At dusk it comes on with the other lights (gg_dinge_abend.js).
import * as THREE from 'three';
import { cam, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKETTE } from '../gbau/gb_kette.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBHUELLE } from '../gbau/gb_huelle.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGKETTEREIN as REIN } from './gg_dinge_kette_rein.js';
import { GGDINGE } from './gg_dinge.js';
import { GGSCHEIN } from './gg_dinge_schein.js';
import { GGABEND } from './gg_dinge_abend.js';
import { GGWAND } from './gg_dinge_wand.js';
import { GGTUN } from './gg_dinge_tun.js';
export const GGKETTE = (() => {
  const S = { n: 0, bauten: 0, ms: 0 };
  const DA = new Map(); // id → { sig, g, LI, St: what holds it, an }
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // what stands near a line: the trees of today, the walls of the houses of today and of the planned ones, the beams of a pergola
  function umfeld(P) {
    const x = P.map(p => p[0]),
      y = P.map(p => p[1]),
      K = [Math.min(...x) - 3, Math.max(...x) + 3, Math.min(...y) - 3, Math.max(...y) + 3],
      nah = p => p[0] > K[0] && p[0] < K[1] && p[1] > K[2] && p[1] < K[3],
      Si = GPLAN.site(),
      baeume = (Si.trees || []).filter(nah).map(t => [t[0], t[1], t[2] || 2, t[3] || 5]),
      waende = [];
    const rund = (F, z) => {
      const m = [0, 1].map(i => F.reduce((s, p) => s + p[i], 0) / F.length);
      F.forEach((a, i) => {
        const b = F[(i + 1) % F.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l < 0.6) return;
        let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        if (((a[0] + b[0]) / 2 - m[0]) * n[0] + ((a[1] + b[1]) / 2 - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
        waende.push({ a, b, n, z });
      });
    };
    for (const b of Si.buildings || []) {
      // (today the tin garage stands on the slab where the pavilion would: its walls count)
      const heute = b.key === 'pavillon' && (window.PHASE | 0) < 1,
        F = heute ? b.platte || b.foot : b.foot;
      if (!F.some(nah) || (heute && window.GARAGE && GARAGE.off)) continue;
      if (heute) {
        rund(F, 2.5);
        continue;
      }
      const W = GBHUELLE.kann(b.key) ? GBHUELLE.waende(b.key) : null;
      if (W && W.length)
        for (const w of W)
          waende.push({ a: w.a, b: w.b, n: w.n, z: Math.min(...(w.zw || [[0, 2.4]]).map(q => q[1])) + 0.05 });
      else rund(F, b.h); // (an open one: the hook goes to the first board or beam below its roof, fein())
    }
    for (const L of GB3D.LIVE.values()) {
      const T = GBKAT.typ(L.it.typ);
      if (!T || (T.kind !== 'haus' && T.kind !== 'offen') || !nah([L.it.x, L.it.y])) continue;
      rund(GBREGELN.corners(L.it, GBREGELN.wallRect(L.B)), (L.B.o.h || 2.3) + 0.1);
    }
    // … and the trees the visitor planted, as big as they are in the year shown
    if (GPLAN.state.show !== false)
      for (const e of GPLAN.entries()) {
        if (e.age === null || !['baum', 'kleinbaum'].includes(e.p.schicht) || !nah([e.x, e.y])) continue;
        const g = GPLAN.M.sizeAt(e.p, e.age, e.seed);
        if (g.h > 3.2) baeume.push([e.x, e.y, g.w / 2, g.h]);
      }
    // a post of its own does not stand in a table, a bed, a house
    const frei = (px, py) => {
      const Q = [
        [px - 0.15, py - 0.15],
        [px + 0.15, py - 0.15],
        [px + 0.15, py + 0.15],
        [px - 0.15, py + 0.15],
      ];
      for (const b of Si.buildings || []) if (b.foot && b.foot.length > 2 && GBREGELN.overlap(Q, b.foot)) return false;
      for (const L of GB3D.LIVE.values()) {
        const T = GBKAT.typ(L.it.typ);
        if (!T || T.luft || T.fl || (L.B.innen && L.B.innen.haengt)) continue;
        if (GBREGELN.overlap(Q, GBREGELN.grundriss(L.it, L.B))) return false;
      }
      return true;
    };
    return { baeume, waende, frei };
  }
  // ---- what the model really shows there: the trunk at that height, the board of the wall ----
  const M = new THREE.Matrix4(),
    RC = new THREE.Raycaster();
  // a level slice through the bark of the tree at (x, y) at the height z: short lines [[x, y], [x, y]] within `weit` metres; stamm(): the trunk in it
  function schnitt(x, y, z, weit = 1.1) {
    let best = null;
    const nimm = inst => {
      for (const [im, i] of inst) {
        im.getMatrixAt(i, M);
        const d = Math.hypot(M.elements[12] - x, -M.elements[14] - y);
        if (d < 0.6 && (!best || d < best.d - 1e-3)) best = { d, inst };
      }
    };
    for (const e of (window.BAUMREG || new Map()).values()) nimm(e.inst);
    // (a planted one: the planner draws them, bark and leaves, as instances of its own)
    if (GPLAN.G3 && GPLAN.G3.group)
      GPLAN.G3.group.traverse(o => {
        if (!o.isInstancedMesh || !o.visible) return;
        const mt = Array.isArray(o.material) ? o.material[0] : o.material;
        if (mt.alphaTest > 0 || mt.transparent) return;
        for (let i = 0; i < o.count; i++) nimm([[o, i]]);
      });
    const S0 = [];
    if (!best) return S0;
    for (const [im, i] of best.inst) {
      const mt = Array.isArray(im.material) ? im.material[0] : im.material,
        G = im.geometry,
        A = G.attributes.position,
        ix = G.index;
      if (!A || mt.alphaTest > 0 || mt.transparent) continue; // (leaves)
      im.getMatrixAt(i, M);
      const m = M.elements,
        n = A.count,
        W = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) {
        const a = A.getX(k),
          b = A.getY(k),
          c = A.getZ(k);
        W[k * 3] = m[0] * a + m[4] * b + m[8] * c + m[12];
        W[k * 3 + 1] = m[1] * a + m[5] * b + m[9] * c + m[13] - z;
        W[k * 3 + 2] = m[2] * a + m[6] * b + m[10] * c + m[14];
      }
      const N = ix ? ix.count : n;
      for (let k = 0; k < N; k += 3) {
        const T = [0, 1, 2].map(j => (ix ? ix.getX(k + j) : k + j) * 3),
          s = [];
        for (let j = 0; j < 3; j++) {
          const p = T[j],
            q = T[(j + 1) % 3],
            hp = W[p + 1],
            hq = W[q + 1];
          if (hp < 0 === hq < 0) continue;
          const t = hp / (hp - hq);
          s.push([W[p] + (W[q] - W[p]) * t, -(W[p + 2] + (W[q + 2] - W[p + 2]) * t)]);
        }
        if (s.length === 2 && Math.hypot(s[0][0] - x, s[0][1] - y) < weit) S0.push(s);
      }
    }
    return S0;
  }
  const stamm = (x, y, z) => REIN.scheibe(schnitt(x, y, z));
  // the boughs one can reach with a ladder: what the tree shows at a few heights, away from its trunk → [{ x, y, z over the origin, r }]
  function aeste(s, z0) {
    const A = [];
    for (const h of [2.15, 2.4, 2.65, 2.95, 3.3, 3.7]) {
      const S0 = schnitt(s.x, s.y, s.zb + h, 2.4),
        G = REIN.ringe(S0),
        m = G.slice().sort((a, b) => b.r - a.r)[0];
      for (const g of G)
        if (g !== m && g.r > 0.012 && g.r < 0.09 && Math.hypot(g.c[0] - s.x, g.c[1] - s.y) > 0.45)
          A.push({ x: g.c[0], y: g.c[1], z: s.zb + h - z0, r: g.r });
    }
    return A;
  }
  // the supports as the model has them; a wall that is none there becomes a post on the lawn
  function fein(St, h) {
    return St.map(s => {
      const z0 = boden(s.x, s.y);
      if (s.art === 'baum') {
        for (const z of [s.z, s.z - 0.35, s.z - 0.7, 1.7]) {
          const b = z > 1.5 && stamm(s.x, s.y, z0 + z);
          if (b) return Object.assign({}, s, { z }, b);
        }
        return s;
      }
      if (s.art !== 'wand') return s;
      // from the eaves downwards: the first upright board or wall one meets there
      for (let hoch = s.z + 0.05; hoch > 1.65; hoch -= 0.07) {
        const z = z0 + hoch;
        RC.set(V(s.x + s.n[0] * 1.3, s.y + s.n[1] * 1.3, z), V(-s.n[0], -s.n[1], 0));
        const p = GGWAND.unter(RC, { mass: [0, 0, 0] });
        if (p && Math.hypot(p[0] - s.x, p[1] - s.y) < 0.75) {
          const a = ((p.wand.az - 90) * Math.PI) / 180;
          return Object.assign({}, s, { x: p[0], y: p[1], z: p[2] - boden(p[0], p[1]), n: [Math.sin(a), Math.cos(a)] });
        }
      }
      return { art: 'pfosten', x: s.x + s.n[0] * 0.2, y: s.y + s.n[1] * 0.2, z: h };
    }).map(s => Object.assign(s, { zb: boden(s.x, s.y) }));
  }
  // ---------------- standing in the garden ----------------
  function weg(id) {
    const E = DA.get(id);
    if (!E) return;
    if (E.g) {
      GGSCHEIN.merke(E.g, false);
      if (E.g.parent) E.g.parent.remove(E.g);
      GGDINGE.freigeben(E.g);
    }
    DA.delete(id);
    S.n = DA.size;
    markDirty(true);
  }
  // it hangs in the group of its planned thing, so that it is picked, dragged, hidden and shown with it; its own axes are the site's
  function haenge(L, g, z) {
    g.position.set(0, z - L.group.position.y, 0);
    g.rotation.y = -L.group.rotation.y;
    L.group.add(g);
    L.group.updateMatrixWorld(true);
  }
  function baue(id, L, sig, St) {
    const t0 = performance.now();
    weg(id);
    const O = [L.it.x, L.it.y, boden(L.it.x, L.it.y)],
      o = GBKAT.opts(L.it.typ, L.it.o),
      B = o.kette === 'baum' ? St.filter(s => s.art === 'baum') : [],
      T = B.length
        ? REIN.imBaum(
            B,
            B.map(s => aeste(s, O[2])),
            O
          )
        : REIN.teile(St, o, O),
      { g, LI } = GGDINGE.ausTeilen('kette', T);
    g.name = 'gg-kette:' + id;
    g.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      m.userData.gbau = id;
      m.userData.noMerge = true;
    });
    haenge(L, g, O[2]);
    // the spans: their meshes with the line they swing about, in three's axes
    const sp = [];
    g.traverse(m => {
      const a = m.userData.achse;
      if (a) sp.push([m, new THREE.Vector3(a[0], a[2], -a[1]), +m.userData.teil.slice(8) || 0]);
    });
    DA.set(id, { sig, g, LI, St, sp, z: O[2], f: O[0], an: null });
    S.n = DA.size;
    S.bauten++;
    S.ms = +(performance.now() - t0).toFixed(1);
    markDirty(true);
  }
  let neu = true,
    acc = 0;
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'gplan:zeitraffer', 'phase', 'gbau:entwurf'])
    KERN.on(e, () => (neu = true));
  function pruefe() {
    neu = false;
    const da = new Set(),
      posten = []; // of the strings before it: strings that meet hang on one post
    for (const [id, L] of GB3D.LIVE) {
      if (L.it.typ !== GBKETTE.ID) continue;
      da.add(id);
      const o = GBKAT.opts(L.it.typ, L.it.o),
        P = GBFORM.welt(L.it, (o.f && o.f.p) || []);
      if (P.length < 2) continue;
      const St = fein(GBKETTE.stuetzen(P, Object.assign(umfeld(P), { posten }), { h: o.h }), o.h),
        sig = [
          o.kette,
          L.it.x,
          L.it.y,
          ...St.map(q => q.art + q.x.toFixed(2) + ',' + q.y.toFixed(2) + ',' + q.z.toFixed(2)),
        ].join('|');
      const E = DA.get(id);
      if (!E || E.sig !== sig) baue(id, L, sig, St);
      else haenge(L, E.g, E.z); // (the thing was made anew or turned, the string is the same)
      for (const s of DA.get(id).St) {
        const q = s.kopf;
        if (q) posten.push([q[0], q[1], q[2] - boden(q[0], q[1]), q[3]]);
        // (the next one is tied a hand's breadth lower)
        else if (s.art === 'mast') for (const m of posten) if (m[0] === s.x && m[1] === s.y) m[2] = s.z - 0.045;
      }
    }
    for (const id of [...DA.keys()]) if (!da.has(id)) weg(id);
  }
  function schalte(E, an) {
    if (E.an === an) return;
    E.an = an;
    GGDINGE.glimme(E.g, an);
    GGSCHEIN.merke(E.g, an, E.LI && E.LI.punkte, E.LI && E.LI.lampen);
    markDirty();
  }
  let hand = null; // tests and pictures: on (true) or off whatever the hour
  function tick() {
    let n = 0;
    for (const L of GB3D.LIVE.values()) if (L.it.typ === GBKETTE.ID) n++;
    if (!n && !DA.size) return;
    if (neu || n !== DA.size) pruefe();
    for (const [id, E] of DA) {
      const L = GB3D.LIVE.get(id);
      if (L && E.g.parent !== L.group) neu = true;
      const an = hand ?? (GGABEND.an && (!L || GGABEND.dran(L.it.x, L.it.y))); // v25-erleben: dran
      schalte(E, an && !!E.LI && !!L && L.group.visible);
    }
  }
  // in the wind: every span to its own beat, only where one stands near enough to see it, thirty times a second at most
  let uhr = 0,
    takt = 0;
  function schwinge(dt) {
    uhr = (uhr + dt) % 3600;
    takt += dt;
    if (takt < 0.033) return;
    takt = 0;
    const w = GGTUN.wind();
    let was = false;
    for (const E of DA.values()) {
      if (!E.sp.length || !E.g.parent || !E.g.parent.visible) continue;
      const nah = E.St.some(
        s => Math.hypot(s.x - cam.position.x, -s.y - cam.position.z) < 15 && Math.abs(cam.position.y - s.zb) < 12
      );
      if (!nah) continue;
      for (const [m, a, k] of E.sp) {
        const f = k * 2.1 + E.f;
        m.quaternion.setFromAxisAngle(
          a,
          (0.008 + 0.035 * w) * (Math.sin(uhr * (2.3 + 0.17 * k) + f) + 0.7 * Math.sin(uhr * 0.61 + f * 1.7) + 0.5 * w)
        );
      }
      was = true;
    }
    if (was) markDirty(false, true);
  }
  KERN.tick(dt => {
    if (DA.size) schwinge(dt);
    acc += dt;
    if (acc < 0.3) return;
    acc = 0;
    tick();
  }, 'gg/gg_dinge_kette');
  // ---------------- its cards stand with the lamps on the shelf „Einrichtung“ ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    const R = GG.regale.find(r => r.id === 'einrichtung');
    if (!R || !R.eintraege || R.ketten) return;
    const alt = R.eintraege;
    R.ketten = true;
    R.eintraege = () => {
      const T = GBKAT.typ(GBKETTE.ID),
        Z = window.GGZEICHNEN,
        E = alt();
      if (!T || !Z || !T.karten) return E;
      const K = T.karten.map(k => ({
          id: T.id + ':' + k.id,
          art: 'bau',
          name: k.name,
          gruppe: 'Licht',
          bild: (window.GBBILD && GBBILD.url && GBBILD.url('bau', T.id + '-' + k.id)) || skizze(k.id),
          zeile: preis(GBKETTE.ARTEN[k.id]),
          text: k.text,
          such: 'Lichterkette Girlande Lampion Laterne Wimpel Fest Party Abend Baum Seil',
          klick: () => Z.starte(T.id, k.o, { b: 0.2, karte: { id: k.id, name: k.name } }),
          an: () => Z.S.typ === T.id && !!Z.S.karte && Z.S.karte.id === k.id,
        })),
        i = E.findIndex(e => e.gruppe === 'Licht');
      return i < 0 ? [...E, ...K] : [...E.slice(0, i), ...K, ...E.slice(i)];
    };
  });
  const preis = A =>
    A.stueck
      ? `${A.stueck} Stück · etwa ${A.stueck * A.eur} €`
      : `${A.eur.toFixed(A.eur % 1 ? 2 : 0).replace('.', ',')} €/m · gespannt`; /* v26-menue: it fits the card */
  // until its picture is there: a line of lights over a dusky lawn
  function skizze(art) {
    const F =
      {
        birnen: '#ffcf87',
        punkte: '#ffe0a8',
        lampions: '#f2a07c',
        laternen: '#ffb45c',
        wimpel: '#b8463a',
        laub: '#7fa06a',
      }[art] || '#ffcf87';
    let p = '';
    for (let i = 0; i < 7; i++) {
      const x = 8 + i * 8,
        y = 14 + 9 * Math.sin((i / 6) * Math.PI);
      p +=
        art === 'wimpel'
          ? `<path d="M${x - 3},${y} L${x + 3},${y} L${x},${y + 7} Z" fill="${i % 2 ? F : '#e9dcc0'}"/>`
          : `<circle cx="${x}" cy="${y + 2}" r="${art === 'lampions' ? 3.6 : 1.9}" fill="${F}"/>`;
    }
    return `<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="2" y="3" width="60" height="38" rx="3" fill="#2c3a4c"/><rect x="2" y="30" width="60" height="11" fill="#3f5a3a"/><path d="M5,12 Q32,32 59,12" fill="none" stroke="#1a1a1a" stroke-width=".8"/>${p}</svg>`;
  }
  return {
    S,
    DA,
    umfeld,
    stamm,
    fein,
    // what holds a string: 'baum' | 'wand' | 'pfosten' | 'mast' (the post of another string), one by one
    stand: id => (DA.get(id) ? DA.get(id).St.map(s => s.art) : null),
    // at once, without waiting for the clock (tools/garten/bilder.py, tests); an: true – lit whatever the hour, null: as the evening has it
    sofort(an) {
      if (an !== undefined) hand = an;
      neu = true;
      tick();
    },
    gruppe: id => (DA.get(id) ? DA.get(id).g : null),
  };
})();
window.GGKETTE = GGKETTE;

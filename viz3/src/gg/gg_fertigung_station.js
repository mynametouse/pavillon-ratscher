// ===================== V39: people at every machine, from the panel to the parcel – to watch (GGFSTAT) =====================
// The scenes of „Vom Block zum Brett“ that fert/fert_station.js names: one or two people at one machine, all of it drawn and moved here. Every scene has a frame of its own: x along the
// front of the machine, +y the side one stands at, z up, metres – who stands before it looks to −y and has +x at his left. A heading az: 0 looks to +y, 90 to +x, 180 to −y.
//   GGFSTAT.zeichne(id, { bau(Z), bild(Z, teil, u, t), blick(Z, teil, u, t), sperr })      one scene, in a file gg_fs_*.js
//       bau    once: Z.dazu(object, x, y, z, az) what stands there and what moves; keep what moves in Z.d
//       bild   this moment (u: 0 … 1 through the step `teil`, t: its seconds): put everything where it is now – from u alone, one jumps to and fro – and return
//              { leute: [w, w | null], ton, span, licht }
//              w = { x, y, az (none: he looks where he goes), an: [x, y, z] what he looks at, e: an object he holds (Z.griff says where), tut: 'holen' | 'setzen' (he bends down for e),
//                    l, r: [x, y, z] places for his left and right hand (oben: from above), beside e too, when only one hand holds that (its pkt has only l or only r); one of them
//                    left out hangs. lh, rh: how that hand lies there, all of it may be left out: { art, f, n, r } – art: 'flach' the palm on the place · 'greif' round something
//                    (r: its radius, m) · 'spitz' the pointing finger's tip on it (a key, a button) · 'haken' under an edge · 'kante' a sheet's or board's edge between thumb and
//                    fingers · 'faust' · 'locker'; f: [x, y, z] the way of the fingers, n: where the palm looks. beugt: true – with e in his hands he bends after them, too }
//                    Places may move, jump, change from step to step: a hand goes on from where it is
//              ton = { rpm, last, v, sauger }     span = [x, y, z, how much] where dust flies
//       blick  → [[x, y, z] eye, [x, y, z] aim, angle of view, name of the shot] (another name: a cut)
//       sperr  [[x0, x1, y0, y1] …] on the floor where a machine stands (only for the check on the workbench)
//   Z: G the frame, B the board (l, b, h in mm), wie the way chosen, d for the scene's own things, S the story
//      .dazu(o, x, y, z, az, kx, ky) .hin(…) the same for what is there: turned to az, its +y side raised by kx, its +x side by ky (degrees)
//      .neu() a net to draw with (FNETZ), .netz(nets, part) → group     .masch(MOD => …, piece => true) the workshop's machines (werk/mod_*.js) → group
//      .brett(state) → one board, its middle at its zero, x its length (roh: the blank, no groove yet | fein | nass | rauch: as it comes out of the box | oel; after the box all of
//                       them are dark where the oak is smoked)     .farbe(board, state)
//      .bretter(n, state) → { G, setz(i, x, y, z, az, kx, ky), zahl(k) } many of them     .tisch({ w, d, h, matte }) a plain work table, its top at h
//      .griff(o, { l, r, oben, kasten: [lx, ly, lz], mitte }) where his hands take hold of o (in the frame of o, z up)
//      .weg([[x, y] …], k) → { x, y, az } so far along a way     .fahne({ n, farbe, mass, leben, weit, g, streu }) → { G, stelle(t, p, v, an) } dust, chips, drops, mist
//   What wanders – boards, chips, what is brought along – has userData.lose; all else is furniture and stands there all the time: gg/gg_fertigung_halle.js makes a still picture of it
// The story asks: GGFSTAT.bau(G, r, S, lage) .erst .stelle(H, s, u, S) .ruht(H) .blick(H, s, u) .leute(H, dt) .ton(H) .licht(H, v) .frei(H)
//       lage(id)  → { x, y, z, az }: the place of a scene in G – its zero lies there, its +y side looks to az (0: to +y of G, 90: to +x); left out: all of them at the zero of G
//       erst(H, s, S, u, fn)   the scene at u of step s, only for as long as fn(Z) looks at it      .stelle   this moment; Z.schritt: the step, with what fert/fert_station.js says about the one before it (vor)
//       .lege(o, p)   an object to such a place      .rein(F, G, v)   a point of the frame F, seen from G      .bretter(H, n, state) → { G, setz, zahl }  boards for whoever carries them
import * as THREE from 'three';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FFORM } from '../fert/fert_form.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { MODFORM } from '../werk/mod_form.js';
import { MODSTOFF } from '../werk/mod_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFSTAT = (() => {
  const { v3, ort, setz, clamp } = GGFKIT,
    { sin, max, min, hypot, atan2, abs, PI } = Math,
    D2R = PI / 180,
    SZENEN = new Map();
  const zeichne = (id, d) => SZENEN.set(id, d);
  // how the oak looks: the colour over its grain, how much it shines
  const ZUSTAND = {
    roh: [[0.93, 0.87, 0.79], 0.8],
    fein: [[1, 1, 1], 0.66],
    nass: [[0.7, 0.58, 0.46], 0.42],
    oel: [[0.86, 0.71, 0.53], 0.4],
    rauch: [[0.55, 0.44, 0.35], 0.66], // (on the workbench; in the page: the picture of the smoked oak)
  };
  ZUSTAND.dunkel = ZUSTAND.rauch;
  const NACHHER = /^(oel|gravur|packen)$/; // the chapters after the box: there the smoked oak is dark
  const still = g => {
    g.traverse(m => {
      m.userData.noMerge = true;
      m.frustumCulled = false;
    });
    return g;
  };
  const _e = new THREE.Euler(0, 0, 0, 'YXZ');
  const dreh = (q, az = 0, kx = 0, ky = 0) => q.setFromEuler(_e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ'));
  // ---------------------------------------------------------------- places ----------------------------------------------------------------
  function lege(o, p) {
    setz(o, p.x, p.y, p.z || 0);
    o.rotation.set(0, -(p.az || 0) * D2R, 0);
    return o;
  }
  const rein = (F, G, v) => (F && F !== G ? G.worldToLocal(F.localToWorld(v)) : v);
  // ---------------------------------------------------------------- boards ----------------------------------------------------------------
  // the oak in every state it goes through: with the picture of its grain in the page, in strips of colour on the workbench. nachher: the smoked oak is dark by now
  function holzer(H) {
    const r = H.r,
      B = H.B,
      mats = {};
    const holz = (zu, nachher) => {
      const dunkel = !!r.dunkel && (/^(rauch|dunkel)$/.test(zu) || (nachher && zu !== 'roh')),
        k = zu + (dunkel ? '+' : '');
      if (mats[k]) return mats[k];
      const [c, gl] = dunkel && zu !== 'oel' ? ZUSTAND.fein : ZUSTAND[zu] || ZUSTAND.fein,
        m = FSTOFF.holz(dunkel ? r.dunkel.tex : r.hirn.tex);
      m.color.setRGB(...c);
      m.roughness = gl;
      return (mats[k] = m);
    };
    return {
      // its meshes: [geometry, material] …, its middle at its zero
      brett(zu, nachher) {
        // (V58: whole slices of the block, and the strips that are cut off them)
        if (r && r.P && r.P.teil && (zu === 'scheibe' || zu === 'streifen')) {
          const P = r.P,
            w = P.w / 2,
            k = zu + 'M';
          if (!r[k]) {
            const x0 = zu === 'scheibe' ? -w : w - 1 - P.teil.streif;
            r[k] = GGFKIT.stueck(P, x0, zu === 'scheibe' ? w : w - 1, -P.t / 2, P.t / 2, 400, 400 + P.dicke);
            r[k].translate(zu === 'scheibe' ? 0 : -(x0 + w - 1) / 2000, -(400 + P.dicke / 2) / 1000, 0);
          }
          return [[r[k], [r.mHirn, r.mLang]]];
        }
        if (r && r.brettG) {
          const k = zu === 'roh' ? 'rohM' : 'brettM';
          if (!r[k]) {
            r[k] = zu === 'roh' ? FSTOFF.geo(FFORM.netz(Object.assign({}, B, { rille: false, unten: 'gerade', kante: 'gerade' }))) : r.brettG.clone(); // prettier-ignore
            r[k].translate(0, -B.h / 2000, 0);
          }
          return [[r[k], holz(zu, nachher)]];
        }
        const N = FNETZ.neu();
        N.teil('fest');
        FZELLE.brett(N, 0, 0, -B.h / 2000, { l: B.l / 1000, b: B.b / 1000, h: B.h / 1000, n: 12, oel: zu === 'oel' || zu === 'nass' }); // prettier-ignore
        return GGFKIT.ausNetz(N.fertig(), 'fest');
      },
      frei() {
        for (const k in mats) mats[k].dispose();
      },
    };
  }
  function viele(L, n) {
    const V = GGFKIT.viele(L, n),
      p = v3(),
      q = new THREE.Quaternion();
    V.G.userData.lose = true;
    return {
      G: V.G,
      zahl: V.zahl,
      setz: (i, x, y, z, az, kx, ky) => V.setz(i, ort(x, y, z, p), dreh(q, az, kx, ky)),
    };
  }
  const bretter = (H, n, zu = 'fein') => viele((H.holz ||= holzer(H)).brett(zu, zu === 'oel'), n);
  // (V65: one of them, in somebody's hands)
  function einBrett(H, zu) {
    const g = new THREE.Group();
    g.userData.noMerge = g.userData.lose = true;
    for (const [k, m] of (H.holz ||= holzer(H)).brett(zu, zu === 'oel')) g.add(GGFKIT.netz(k, m, 'brett'));
    return g;
  }
  // ---------------------------------------------------------------- one scene ----------------------------------------------------------------
  function kontext(H, id, kap = '') {
    const G = new THREE.Group(),
      B = H.B,
      r = H.r,
      weg0 = [];
    G.name = 'szene:' + id;
    G.userData.noMerge = true;
    G.visible = false;
    const ort1 = (H.lage && H.lage(id)) || { x: 0, y: 0, z: 0, az: 0 };
    lege(G, { x: ort1.x, y: ort1.y, z: 0, az: ort1.az });
    H.G.add(G);
    const kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [B.l / 1000, B.b / 1000, B.h / 1000] }, // prettier-ignore
      nachher = NACHHER.test(kap),
      brettL = zu => (H.holz ||= holzer(H)).brett(zu, nachher);
    const Z = {
      G,
      B,
      r,
      d: {},
      boden: ort1.z || 0, // (how high its floor is: that is the height of the group it hangs in)
      wege: H.wege,
      hin(o, x, y, z, az, kx, ky) {
        setz(o, x, y, z);
        if (az !== undefined) dreh(o.quaternion, az, kx, ky);
        return o;
      },
      dazu(o, x = 0, y = 0, z = 0, az = 0, kx = 0, ky = 0) {
        G.add(still(o));
        return Z.hin(o, x, y, z, az, kx, ky);
      },
      neu: () => FNETZ.neu(),
      netz: (N, teil = 'fest') => FSTOFF.gruppe(N, teil),
      masch(fn, ja) {
        const s = MODFORM.sammler();
        s.spiegel(() => fn(s));
        return ja ? MODSTOFF.gruppe({ fertig: () => s.fertig().filter(ja) }) : MODSTOFF.gruppe(s);
      },
      brett(zu = 'fein') {
        const g = new THREE.Group();
        g.userData.kasten = kasten;
        g.userData.zu = zu;
        g.userData.lose = g.userData.holz = true; // (what wanders from station to station: not part of the furniture)
        for (const [k, m] of brettL(zu)) g.add(GGFKIT.netz(k, m, 'brett'));
        return g;
      },
      farbe(g, zu) {
        if (g.userData.zu === zu) return;
        g.userData.zu = zu;
        const L = brettL(zu);
        g.children.forEach((m, i) => L[i] && ((m.geometry = L[i][0]), (m.material = L[i][1])));
      },
      bretter: (n, zu = 'fein') => {
        const V = viele(brettL(zu), n);
        V.G.userData.holz = true;
        return V;
      },
      tisch({ w = 1.6, d = 0.75, h = 0.9, matte = true } = {}) {
        const N = FNETZ.neu(),
          a = '#a9824f';
        N.teil('fest').stoff('matt');
        N.quader(-w / 2, w / 2, -d / 2, d / 2, h - 0.038, h, '#c39a68', { f: 0.004 });
        for (const x of [-w / 2 + 0.22, w / 2 - 0.22]) {
          N.quader(x - 0.03, x + 0.03, -d / 2 + 0.03, d / 2 - 0.03, h - 0.1, h - 0.038, a, { f: 0.003 });
          for (const y of [-d / 2 + 0.07, d / 2 - 0.07]) N.quader(x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0, h - 0.1, a, { f: 0.003 }); // prettier-ignore
          N.quader(x - 0.02, x + 0.02, -d / 2 + 0.09, d / 2 - 0.09, 0.22, 0.27, a, { f: 0.002 });
        }
        N.quader(-w / 2 + 0.24, w / 2 - 0.24, -0.02, 0.02, 0.225, 0.265, a, { f: 0.002 });
        if (matte) N.quader(-w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.08, d / 2 - 0.03, h, h + 0.0045, '#33463f', { f: 0.001 }); // prettier-ignore
        return FSTOFF.gruppe(N.fertig(), 'fest');
      },
      griff(o, { l, r: re, oben, kasten: K, mitte = [0, 0, 0] } = {}) {
        const u = o.userData,
          P = p => [p[0], p[2], -p[1]];
        if (K) {
          const L = [[K[0], v3(1, 0, 0)], [K[1], v3(0, 0, -1)], [K[2], v3(0, 1, 0)]].sort((a, b) => b[0] - a[0]); // prettier-ignore
          u.ghBox = { c: v3(...P(mitte)), a: L.map(e => e[1]), h: L.map(e => e[0] / 2) };
          delete u.kasten;
        }
        u.pkt = l || re ? Object.assign({ lokal: true }, l && { l: P(l) }, re && { r: P(re) }, oben && { oben: true }) : null; // prettier-ignore
        return o;
      },
      weg(P, k) {
        const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])),
          s = L.reduce((a, b) => a + b, 0) || 1;
        let r = clamp(k, 0, 1) * s,
          i = 0;
        while (i < L.length - 1 && r > L[i]) r -= L[i++];
        const f = L[i] ? r / L[i] : 0,
          [a, b] = [P[i], P[i + 1] || P[i]];
        return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, az: atan2(b[0] - a[0], b[1] - a[1]) / D2R };
      },
      // n small things on their way from p: each lives `leben` seconds, flies with v (m/s) and what it strays from it, falls with g; from t alone
      fahne({
        n = 80,
        farbe = '#b98a55',
        mass = [0.004, 0.003, 0.0015],
        leben = 0.8,
        g = 9.8,
        streu = 0.5,
        weit = 0,
        wachs = 0,
        deck = 1,
      } = {}) {
        // prettier-ignore
        const M = new THREE.MeshStandardMaterial({ color: farbe, roughness: 0.9, transparent: deck < 1, opacity: deck, depthWrite: deck === 1 }), // prettier-ignore
          V = GGFKIT.viele([[wachs ? new THREE.SphereGeometry(mass[0], 7, 5) : new THREE.BoxGeometry(mass[0], mass[2], mass[1]), M]], n), // prettier-ignore
          z = FNETZ.zufall(n + 7),
          R = Array.from({ length: n }, () => [z(), z() - 0.5, z() - 0.5, z() - 0.5, z(), z() * 6]),
          p = v3(),
          q = new THREE.Quaternion();
        weg0.push(M);
        V.zahl(0);
        V.G.userData.lose = true;
        return {
          G: V.G,
          M,
          stelle(t, o, v = [0, 0, 0], an = 1) {
            let k = 0;
            const m = an > 0 ? Math.round(n * min(1, an)) : 0;
            for (let i = 0; i < m; i++) {
              const a = R[i],
                τ = (((t / leben + a[0]) % 1) + 1) % 1, // how old it is
                s = τ * leben;
              if (t - s < 0) continue;
              ort(
                o[0] + a[1] * weit + (v[0] + a[1] * streu) * s,
                o[1] + a[2] * weit + (v[1] + a[2] * streu) * s,
                max(0.002, o[2] + (v[2] + a[3] * streu) * s - (g * s * s) / 2),
                p
              );
              _e.set(a[5] + s * 9, a[5] * 2, s * 7);
              V.setz(k++, p, q.setFromEuler(_e), wachs ? (0.4 + wachs * τ) * sin(PI * min(1, 0.12 + τ * 0.88)) : 1);
            }
            V.zahl(k);
          },
        };
      },
    };
    Z.frei = () => {
      G.removeFromParent();
      for (const m of weg0) m.dispose();
      if (Z.d.frei) Z.d.frei();
    };
    return Z;
  }
  // ---------------------------------------------------------------- the two ----------------------------------------------------------------
  // free hands: each on a place of its own (gg/gg_hand.js F.frei) – where nothing is in them, or beside a thing that the other hand holds
  const HAND = [0, 1].map(() => ({ L: { p: null }, R: { p: null }, o: { L: null, R: null } }));
  const WER = [{}, {}];
  function hand(w, i) {
    const H = HAND[i];
    for (const [k, p, x] of [
      ['L', w.l, w.lh],
      ['R', w.r, w.rh],
    ])
      // prettier-ignore
      H.o[k] = p ? Object.assign(H[k], { p, art: null, f: null, n: null, r: undefined, oben: !!w.oben }, x) : null;
    return H.o;
  }
  function person(w, i) {
    if (!w) return null;
    return Object.assign(WER[i], { x: w.x, y: w.y, az: w.az, an: w.an || null, e: w.e || null, pkt: w.pkt || (w.e && w.e.userData.pkt) || null, tut: w.tut || null, eilt: w.eilt, nach: w.nach || null, hand: w.l || w.r || (w.e && w.beugt !== false) ? hand(w, i) : null }); // prettier-ignore
  }
  // ---------------------------------------------------------------- the story's side ----------------------------------------------------------------
  // (only the scene that plays hangs in G: a dozen of them asked for their places at every picture would cost more than they are worth)
  function bau(G0, r, S, lage) {
    const G = new THREE.Group();
    G.name = 'szenen';
    G.userData.noMerge = true;
    G0.add(G);
    return { G, r, S, B: S.B, wege: S.wege, lage: lage || null, Z: new Map(), z: null, o: null, s: null, u: 0 };
  }
  function szene(H, id, kap) {
    let Z = H.Z.get(id);
    if (!Z) {
      const D = SZENEN.get(id);
      if (!D) throw new Error('GGFSTAT: no scene ' + id);
      H.Z.set(id, (Z = kontext(H, id, kap)));
      Z.D = D;
      Z.S = H.S;
      D.bau(Z);
      still(Z.G);
      if (H.z !== Z) Z.G.removeFromParent();
    }
    return Z;
  }
  function moment(H, Z, s, u, S) {
    Z.S = S;
    Z.schritt = s;
    Z.wie = H.wege[s.schritt];
    return Z.D.bild(Z, s.teil, u, u * s.d) || {};
  }
  function erst(H, s, S, u, tu) {
    const Z = szene(H, s.szene, s.kap),
      z = H.z;
    if (z && z !== Z) z.G.visible = false;
    H.G.add(Z.G);
    H.G.position.y = Z.boden;
    Z.G.visible = true;
    const o = moment(H, Z, s, u, S);
    Z.G.updateWorldMatrix(true, true);
    tu(Z, o);
    if (z === Z) return;
    Z.G.visible = false;
    Z.G.removeFromParent();
    if (!z) return;
    z.G.visible = true;
    H.G.position.y = z.boden;
  }
  function stelle(H, s, u, S) {
    const Z = szene(H, s.szene, s.kap);
    if (H.z !== Z) {
      ruht(H);
      H.G.add(Z.G);
      H.G.position.y = Z.boden;
      Z.G.visible = true;
      H.z = Z;
    }
    H.s = s;
    H.u = u;
    H.o = moment(H, Z, s, u, S);
    return H.o;
  }
  function ruht(H) {
    if (!H.z) return;
    H.z.G.visible = false;
    H.z.G.removeFromParent();
    H.z = H.o = H.s = null;
  }
  // (in the frame of the scene: H.z.G)
  const blick = (H, s, u) => H.z.D.blick(H.z, s.teil, u, u * s.d);
  function leute(H, dt) {
    const L = (H.o && H.o.leute) || [];
    if (!H.z) return false;
    H.z.G.updateWorldMatrix(true, true);
    return GGFZWEI.arbeit(H.z.G, [person(L[0], 0), person(L[1], 1)], dt);
  }
  const TON = {};
  const ton = H => {
    const t = (H.o && H.o.ton) || null;
    return Object.assign(TON, { an: !!t && t.rpm > 60, rpm: t ? t.rpm : 0, schneiden: (t && t.schneiden) || 2, last: (t && t.last) || 0, v: (t && t.v) || 0, sauger: !!(t && t.sauger), pumpe: false, nah: 0.7, agg: 0 }); // prettier-ignore
  };
  const licht = (H, v) => (H.z ? v.addVectors(H.G.position, H.z.G.position) : v.copy(H.G.position));
  function frei(H) {
    for (const Z of H.Z.values()) Z.frei();
    H.Z.clear();
    if (H.holz) H.holz.frei();
    H.G.removeFromParent();
  }
  return { SZENEN, zeichne, bau, szene, erst, stelle, ruht, blick, person, leute, ton, licht, frei, lege, rein, bretter, einBrett, ZUSTAND }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.GGFSTAT = GGFSTAT;

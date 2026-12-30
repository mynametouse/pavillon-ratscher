// ===================== natur-hand: one's own hands at the building itself (GGSBAU) =====================
// The other half of gg/gg_selbst_kern.js: not at the trestles but where the plan has the grip. The level on the real beam, which one lifts at its end
// until the bubble stands between the lines; the post one pushes upright in two directions, each held by a brace; the drill square to the wood; the
// screw that draws the real board up to the post; the nail with a tap and three blows. The parts of the stage move with the hand.
//   K = GGSBAU.stelle(U, B, a, { w })   U as for GGSKERN.bank, B the stage (gg/gg_schau_kern.js), a a task of GGSREIN.aufgaben, w who works
//   K has the same calls as the bank: beginne, zeiger, taste, takt, kam, hilfe, fertig, ende.
// Frame: x to the worker's right, y ahead, z up, metres; its origin the place of the grip (on the wood).
import * as THREE from 'three';
import { GGSCHREIN as Q } from './gg_schau_rein.js';
import { GGSREIN as R } from './gg_selbst_rein.js';
import { GGSBILD as B3 } from './gg_selbst_bild.js';
import { GGSGRIFFE } from './gg_selbst_griffe.js';
import { GGSKERN } from './gg_selbst_kern.js';
import { GGFINGER } from './gg_finger.js';
const FINGER = () => GGFINGER.an(); // V60: words and ways for a finger
// a fingertip covers three centimetres of the wood: near the cross or the head of the nail it finds it
const nah = q => (FINGER() && Math.hypot(q[0], q[1]) < 0.03 ? [q[0] * 0.15, q[1] * 0.15] : q);
export const GGSBAU = (() => {
  const { clamp, glatt, misch } = R,
    RAD = Math.PI / 180,
    Z = GGSGRIFFE.Z,
    KANN = new Set(['waage', 'bohren', 'schrauben', 'nageln', 'einpassen']),
    flachAuf = GGSGRIFFE.flachAuf;
  const flachZ = m => Math.abs(m.a[0][2]) < 0.06,
    steil = m => Math.abs(m.a[0][2]) > 0.985, // (the leaning legs of a swing are no posts)
    EINBAU = /^(platte|gestell)-/; // benches round a corner: one part with many heights, no single upper side for a level
  // ---------------------------------------------------------------- where exactly ----------------------------------------------------------------
  // the stage as it will be when this step is done: every part of it sits
  function fertigerStand(B, i) {
    B.S.teile.clear();
    B.bau(Math.min(i + 1, B.N));
    const i0 = B.i;
    B.i = Math.min(i + 1, B.N);
    try {
      B.loecher();
    } finally {
      B.i = i0;
    }
    B.Z.schicke();
  }
  const steht = (B, id, i) => Q.zustand(B.P, id, i + 1) === 'steht';
  // the part under a place: the one whose upper side is nearest to it
  function unter(B, an, i) {
    let best = null;
    for (const [id, m] of B.P.M) {
      if (!steht(B, id, i) || m.lager === 'schuett' || m.lager === 'klein') continue;
      const b = m.box,
        d = Math.abs(b[5] - an[2]);
      if (an[0] < b[0] - 0.05 || an[0] > b[1] + 0.05 || an[1] < b[2] - 0.05 || an[1] > b[3] + 0.05 || d > 0.12)
        continue;
      if (!best || d < best.d) best = { id, d };
    }
    return best && best.id;
  }
  // a place to stand at the distance ab from the point p, first the way n points; → [nx, ny] to the person, in the building's frame
  function vonWo(F, p, L, ab) {
    let best = null;
    L.forEach((n, k) => {
      let w = k * 0.4;
      for (const [d, q] of [
        [ab, 0],
        [ab + 0.15, 0],
        [ab, 0.2],
        [ab, -0.2],
      ])
        if (!Q.freiBei(F, p[0] + n[0] * d - n[1] * q, p[1] + n[1] * d + n[0] * q)) w += 1;
      if (!best || w < best.w - 1e-9) best = { n, w };
    });
    return best.n;
  }
  // Is something standing at (x, y) between the heights z0 and z1? (its box alone says little of a brace that runs aslant)
  function belegt(B, i, x, y, z0, z1, ohne) {
    const R0 = 0.012;
    for (const [q, e] of B.P.M) {
      const c = e.box;
      if (x < c[0] - R0 || x > c[1] + R0 || y < c[2] - R0 || y > c[3] + R0 || c[4] > z1 || c[5] < z0) continue;
      if (ohne(q) || !steht(B, q, i)) continue;
      for (let z = z0; z < z1 + 0.01; z += 0.05)
        if (
          e.a.every(
            (a, k) => Math.abs((x - e.c[0]) * a[0] + (y - e.c[1]) * a[1] + (z - e.c[2]) * a[2]) < e.l[k] / 2 + R0
          )
        )
          return true;
    }
    return false;
  }
  // What the level of step i is laid on or held against, by the grip's place an:
  // → { art: 'wand' a frame just raised | 'liegt' | 'steht' | 'stein' | 'latte' nothing fitting, id, m, gruppe: what moves together, hilft: the
  //     plan's own supports, neben: neighbours that come later }
  function wofuer(B, i, an, F) {
    const PL = B.P,
      M = id => PL.M.get(id),
      s = B.W.schritte[i],
      N = (s.setzt || []).filter(q => PL.M.has(q) && steht(B, q, i)),
      hilft = N.filter(q => /^((pfosten)?stuetze|firstlatte|hilfs|abstuetz)/.test(q)),
      L = N.filter(q => !hilft.includes(q)),
      Y = { art: 'latte', id: null, m: null, gruppe: [], hilft, neben: [] },
      quer = b => Math.hypot(Math.max(b[0] - an[0], an[0] - b[1], 0), Math.max(b[2] - an[1], an[1] - b[3], 0)),
      stamm = q => q.replace(/[-\d]+$/, ''),
      nimm = (art, id, mehr) => Object.assign(Y, { art, id, m: M(id), gruppe: [id] }, mehr);
    // a wall raised in this step: one of its end studs, seen along the wall from where there is room
    const r = s.richtet && (s.richtet.teile || []).filter(q => PL.M.has(q));
    if (r && r.length) {
      const a = Q.achseVon ? Q.achseVon(s.richtet.achse) : s.richtet.achse === 'y' ? [0, 1, 0] : [1, 0, 0],
        st = r
          .filter(q => steil(M(q)) && M(q).l[0] > 1.2)
          .map(q => ({ q, u: M(q).c[0] * a[0] + M(q).c[1] * a[1] }))
          .sort((x, y) => x.u - y.u);
      if (st.length && Math.abs(a[2]) < 0.1) {
        const E = [
            { q: st[0].q, n: [-a[0], -a[1]] },
            { q: st[st.length - 1].q, n: [a[0], a[1]] },
          ],
          frei = e => {
            const c = M(e.q).c;
            let k = 0;
            for (const d of [0.5, 0.65, 0.8]) if (!Q.freiBei(F, c[0] + e.n[0] * d, c[1] + e.n[1] * d)) k++;
            // (a corner post of the wall that stands already, right before it: no room for the hands)
            const z = M(e.q).box[4] + 1.2;
            if (belegt(B, i, c[0] + e.n[0] * 0.08, c[1] + e.n[1] * 0.08, z, z + 0.3, q => r.includes(q))) k += 5;
            return k;
          },
          e = frei(E[1]) < frei(E[0]) ? E[1] : E[0],
          H = PL.bauH || [-1, 1, -1, 1],
          c = M(e.q).c,
          q = [-a[1], a[0]],
          v = (c[0] - (H[0] + H[1]) / 2) * q[0] + (c[1] - (H[2] + H[3]) / 2) * q[1] >= 0 ? 1 : -1;
        return nimm('wand', e.q, { gruppe: r, n: e.n, um: s.richtet.um, aus: [q[0] * v, q[1] * v] });
      }
    }
    // lying: its upper side is where the level goes
    let best = null;
    for (const q of L) {
      const m = M(q),
        d = Math.abs(m.box[5] - an[2]) + quer(m.box) * 0.5;
      if (
        EINBAU.test(q) ||
        m.l[0] < (m.lager === 'stein' ? 0.36 : 0.28) ||
        !flachZ(m) ||
        m.lager === 'schuett' ||
        m.lager === 'glas' ||
        quer(m.box) > 0.06 ||
        Math.abs(m.box[5] - an[2]) > 0.07
      )
        continue;
      if (!best || d < best.d) best = { q, d };
    }
    if (best)
      return nimm(
        'liegt',
        best.q,
        L.length < 8 && !L.some(q => q !== best.q && stamm(q) === stamm(best.q)) ? { gruppe: L } : null
      );
    // upright: a post, a board, a jamb, a pipe
    for (const q of L) {
      const m = M(q),
        d = quer(m.box) + Math.max(0, m.box[4] - an[2], an[2] - m.box[5]) * 0.5;
      if (!steil(m) || m.l[0] < 0.5 || m.l[1] > 0.45 || m.lager === 'glas' || d > 0.4) continue;
      if (!best || d < best.d) best = { q, d };
    }
    if (best) {
      const b = M(best.q).box,
        // a head or a sill that touches it: a frame moves as one
        rahmen = L.some(q => {
          const c = M(q).box;
          return (
            flachZ(M(q)) &&
            q !== best.q &&
            (Math.abs(c[4] - b[5]) < 0.1 || Math.abs(c[5] - b[4]) < 0.1) &&
            c[0] < b[1] + 0.02 &&
            c[1] > b[0] - 0.02 &&
            c[2] < b[3] + 0.02 &&
            c[3] > b[2] - 0.02
          );
        });
      return nimm(
        'steht',
        best.q,
        rahmen ? { gruppe: L } : { neben: L.filter(q => q !== best.q && steil(M(q)) && M(q).lager === 'bretter') }
      );
    }
    // stones: a straight batten from one to the next
    const st = L.filter(q => M(q).lager === 'stein')
      .map(q => ({ q, c: M(q).c, z: M(q).box[5], d: Math.hypot(M(q).c[0] - an[0], M(q).c[1] - an[1]) }))
      .sort((x, y) => x.d - y.d);
    if (st.length > 1 && st[0].d < 0.6) {
      const e = st
        .slice(1)
        .map(q => ({ ...q, w: Math.hypot(q.c[0] - st[0].c[0], q.c[1] - st[0].c[1]) }))
        .filter(q => Math.abs(q.z - st[0].z) < 0.02 && q.w > 0.55 && q.w < 2.6)
        .sort((x, y) => x.w - y.w)[0];
      if (e) {
        let A = st[0],
          C = e;
        const g = Q.norm2(C.c[0] - A.c[0], C.c[1] - A.c[1]),
          n = vonWo(
            F,
            [(A.c[0] + C.c[0]) / 2, (A.c[1] + C.c[1]) / 2],
            [
              [-g[1], g[0]],
              [g[1], -g[0]],
            ],
            0.5
          ),
          re = [-n[1], n[0]];
        if (g[0] * re[0] + g[1] * re[1] < 0) [A, C] = [C, A];
        const bei = Math.min(0.42, e.w * 0.4);
        return nimm('stein', A.q, {
          id2: C.q,
          weit: e.w,
          bei,
          e: re,
          n,
          p: [C.c[0] - re[0] * bei, C.c[1] - re[1] * bei, e.z],
        });
      }
    }
    const u = unter(B, an, i);
    return u && !EINBAU.test(u) && flachZ(M(u)) && M(u).l[0] > 0.36 && M(u).l[1] < 0.5 ? nimm('liegt', u) : Y;
  }
  // the part a hole goes into: what the step has put there, else whatever stands there, by the way from an to its box
  function woran(B, i, an) {
    const PL = B.P,
      N = new Set((B.W.schritte[i] && B.W.schritte[i].setzt) || []);
    let best = null;
    for (const [id, m] of PL.M) {
      if (!steht(B, id, i) || /^(schuett|klein|glas)$/.test(m.lager)) continue;
      const b = m.box;
      let d = 0;
      for (let k = 0; k < 3; k++) d += Math.max(b[2 * k] - an[k], an[k] - b[2 * k + 1], 0) ** 2;
      d = Math.sqrt(d) + (N.has(id) ? 0 : 0.015);
      if (d < 0.07 && (!best || d < best.d)) best = { id, d };
    }
    return best && best.id;
  }
  // The first long timber that this step lays down: two carry it, one lowers one's own end onto the pencil marks. → { id, m, dir: from its middle
  // to one's own end, um: metres from that end to the middle of what carries it there, auf } or null
  function balken(B, i, F) {
    const PL = B.P,
      s = B.W.schritte[i];
    for (const id of (s && s.setzt) || []) {
      const m = PL.M.get(id);
      if (!m || m.lager !== 'holz' || !flachZ(m) || m.l[0] < 1.7 || m.l[0] > 6.5 || m.l[1] > 0.3 || m.l[2] < 0.035)
        continue;
      // (a wall that is put together lying on the floor is not there yet: its timbers lie elsewhere)
      if (!steht(B, id, i) || Q.lage(PL, id, i) || Q.lage(PL, id, i + 1)) continue;
      let best = null;
      for (const sg of [1, -1]) {
        const dir = Q.norm2(m.a[0][0] * sg, m.a[0][1] * sg),
          E = [m.c[0] + (dir[0] * m.l[0]) / 2, m.c[1] + (dir[1] * m.l[0]) / 2];
        let auf = null;
        for (const [q, e] of PL.M) {
          const b = e.box;
          if (q === id || Math.abs(b[5] - m.box[4]) > 0.015 || !steht(B, q, i) || Q.lage(PL, q, i + 1)) continue;
          let u0 = null,
            u1 = 0;
          for (let u = 0.01; u < 0.8; u += 0.02) {
            const x = E[0] - dir[0] * u,
              y = E[1] - dir[1] * u;
            if (x > b[0] && x < b[1] && y > b[2] && y < b[3]) {
              if (u0 === null) u0 = u;
              u1 = u;
            }
          }
          if (u0 !== null && u0 < 0.5 && (!auf || u0 < auf.u0)) auf = { q, u0, um: Math.min((u0 + u1) / 2, u0 + 0.12) };
        }
        if (!auf) continue;
        let w = sg > 0 ? 0 : 0.2;
        for (const d of [0.35, 0.5, 0.65]) if (!Q.freiBei(F, E[0] + dir[0] * d, E[1] + dir[1] * d)) w++;
        if (!best || w < best.w) best = { id, m, dir, um: auf.um, auf: auf.q, w };
      }
      if (best && best.w < 3) return best;
    }
    return null;
  }
  // can this work be done here? (what fits nothing is left to the others)
  function passt(B, i, a) {
    if (a.art !== 'waage' || !B.P) return KANN.has(a.art);
    return wofuer(B, i, a.g.an, Q.feld(B.P, Math.min(i + 1, B.N))).art !== 'latte';
  }
  // ---------------------------------------------------------------- the workplace ----------------------------------------------------------------
  function stelle(U, B, a, o = {}) {
    GGSGRIFFE.anmelden(U);
    const i = o.i != null ? o.i : B.i,
      PL = B.P,
      ORT = (B.D && a.g && B.D.orte.get(a.g)) || null,
      an0 = ((ORT && ORT.an) || (a.g && a.g.an) || [0, 0, 0]).slice(),
      P0 = ORT && ORT.Z && ORT.Z[0],
      F = Q.feld(PL, Math.min(i + 1, B.N)),
      ZIEL = a.art === 'waage' ? wofuer(B, i, an0, F) : null,
      weg = new Set(), // parts of the stage that are not there yet
      vorher = new Map(); // building along on foot (o.zuFuss): where the parts lay that are moved here, and where they were put last
    function setz(pid, c, q, s, da) {
      const E = o.zuFuss && B.Z.TE && B.Z.TE.get(pid);
      if (E) vorher.set(pid, { z: vorher.has(pid) ? vorher.get(pid).z : E.z.slice(), neu: null });
      B.Z.setze(pid, c, q, s, da);
      if (E) vorher.get(pid).neu = E.z.slice();
    }
    // back to where they lay – what the others have moved meanwhile stays with them
    function legZurueck() {
      for (const [pid, e] of vorher) {
        const z = B.Z.TE.get(pid).z;
        if (!e.neu || e.neu.some((x, k) => x !== z[k])) continue;
        const a = e.z;
        if (a[0] === a[0]) B.Z.setze(pid, [a[0], a[1], a[2]], [a[3], a[4], a[5], a[6]], a[7], !!a[8]);
      }
      B.Z.schicke();
    }
    if (o.zuFuss) {
      for (const q of B.W.schritte[i].setzt || []) if (PL.M.has(q)) setz(q, PL.M.get(q).c, [0, 0, 0, 1], 1, true);
      B.Z.schicke();
    } else fertigerStand(B, i);
    const LAST = a.art === 'einpassen' ? balken(B, i, F) : null;
    const id = LAST
        ? LAST.id
        : ZIEL
          ? ZIEL.id
          : a.teil && PL.M.has(a.teil) && steht(B, a.teil, i)
            ? a.teil
            : woran(B, i, an0),
      m = id ? PL.M.get(id) : null,
      zumMir = P0 ? Q.norm2(P0.x - an0[0], P0.y - an0[1]) : a.g && a.g.n ? Q.norm2(a.g.n[0], a.g.n[1]) : [0, -1];
    const S = {
      art: a.art,
      ph: '',
      t: 0,
      an: false,
      frisch: false,
      los: false, // the button was just let go
      n: 0, // mm per metre
      nah: 0, // how far one has bent closer
      zahl: 0,
      fertig: null,
      hinweis: '',
      id,
      ziel: ZIEL && ZIEL.art,
      streben: [],
    };
    const eigen = []; // what is taken away again at the end
    const HOLZ = () => U.holz || U.mat({ color: 0xcfa56c, roughness: 0.85 }),
      STAHL = () => U.mat({ color: 0xb9bdc0, roughness: 0.35, metalness: 0.6 });
    let P = null;
    // planks on two trestles across the way one looks: y ahead (bench), their upper side and the ground there against the frame's origin, s the side
    // away from the work
    function buehneBei(y, z, boden, s, x0 = 0) {
      for (const x of [-0.62, 0.62]) {
        const bo = B3.bock(U, z - boden - 0.045);
        bo.position.set(x0 + x + 0.05, boden, -y + s * 0.06);
        P.G.add(bo);
        eigen.push(bo.geometry);
      }
      for (const q of [-0.135, 0.135])
        mesh(
          new THREE.BoxGeometry(1.75, 0.045, 0.25).translate(x0 + 0.05, z - 0.0225, -y + s * 0.06 + q),
          HOLZ()
        ).castShadow = true;
    }
    // the frame: origin p (building), n the way to the person, who stands ab away; what is too high to reach is done from planks on two trestles
    const ortVon = (p, n) => {
      const w = B.zuOrt(p[0], p[1]);
      return { x: w[0], y: w[1], z: B.gz + p[2], az: B.azOrt(Q.azVon(-n[0], -n[1])) + 90 }; // (one looks against n)
    };
    const fussVon = (x, y) => {
      const q = B.vonOrt(x, y);
      return B.fuss(q[0], q[1], Q.hoeheWeich(F, q[0], q[1]));
    };
    function rahmen(p, n, ab = 0.5, hand = 1.42) {
      const ort = ortVon(p, n);
      const alt = P;
      P = GGSKERN.platz(U, ort);
      P.bau = p;
      P.vor = [-n[0], -n[1]]; // ahead, in the building's frame
      P.re = [-n[1], n[0]]; // to the right
      const gr = Q.hoeheWeich(F, p[0] + n[0] * ab, p[1] + n[1] * ab),
        z = p[2] - hand;
      if (p[2] - gr > 1.95) {
        buehneBei(-ab, z - p[2], gr - p[2], 1);
        P.fuss = () => B.gz + z;
        P.u = hand;
      } else {
        P.fuss = fussVon;
        P.u = p[2] - gr; // how high the work lies over one's feet
      }
      if (alt) {
        // the camera goes on from where it was
        const p0 = alt.welt(alt.K.p),
          z0 = alt.welt(alt.K.z);
        P.kamera(P.zurueck(p0), P.zurueck(z0), alt.K.fov, 0.5, true);
        P.zeig = alt.zeig;
        alt.nurGruppe();
      }
      K.P = P;
    }
    // ---- the parts of the stage: turned about a point by the quaternion q, moved by d (building's frame), hidden ----
    const _z = new THREE.Vector3(0, 0, 1),
      WENDE = new THREE.Quaternion(1, 0, 0, 0),
      _q = [0, 0, 0, 1],
      _v = [0, 0, 0],
      STILL = [0, 0, 0, 1];
    function dreheUm(pid, piv, q) {
      const T = PL.M.get(pid);
      if (!T) return;
      Q.dreheQ(q, [T.c[0] - piv[0], T.c[1] - piv[1], T.c[2] - piv[2]], _v);
      setz(pid, [piv[0] + _v[0], piv[1] + _v[1], piv[2] + _v[2]], q, 1, true);
    }
    // about the axis through piv by w (rad): the way one looks
    function kippe(pid, piv, w) {
      const s = Math.sin(w / 2);
      _q[0] = -P.vor[0] * s;
      _q[1] = -P.vor[1] * s;
      _q[2] = 0;
      _q[3] = Math.cos(w / 2);
      dreheUm(pid, piv, _q);
    }
    function verschiebe(pid, d) {
      const c = PL.M.get(pid).c;
      setz(pid, [c[0] + d[0], c[1] + d[1], c[2] + d[2]], STILL, 1, true);
    }
    function zeigeTeil(pid, da) {
      setz(pid, PL.M.get(pid).c, STILL, 1, da);
      if (da) weg.delete(pid);
      else weg.add(pid);
    }
    if (ZIEL) for (const q of ZIEL.neben) zeigeTeil(q, false);
    const mesh = (G, mt, zu) => {
      const me = new THREE.Mesh(G, mt);
      me.userData.noMerge = true;
      me.receiveShadow = true;
      (zu || P.G).add(me);
      eigen.push(G);
      return me;
    };
    const ton = (n, p, q) => U.ton && U.ton(n, P.welt(p), q || {});
    const ph = p => {
      S.ph = p;
      S.t = 0;
      S.frisch = S.los = false;
    };
    const HI = { kopf: '', text: '', taste: '', zahl: '', warn: '' };
    let HILFE = {},
      TAKT = {},
      sicht = () => {},
      haende = () => {},
      starte = () => {};
    // ================================================================ the level ================================================================
    // One end lifted or let down until the bubble stands between the lines: by a wedge on a block where something goes under the beam, by the hand
    // where nothing does, by gravel and mallet under a stone.
    function waageLiegt(L, W, BL, start) {
      const { m, art } = ZIEL,
        stein = art === 'stein',
        ruht = art === 'liegt',
        lang = ruht ? m.l[0] : stein ? ZIEL.weit + 0.34 : 1.2,
        e = ruht ? Q.norm2(m.a[0][0], m.a[0][1]) : stein ? ZIEL.e : Q.norm2(-zumMir[1], zumMir[0]),
        q1 = [-e[1], e[0]],
        vz = q1[0] * zumMir[0] + q1[1] * zumMir[1] >= 0 ? 1 : -1,
        p = an0.slice();
      if (ruht) {
        // along it not at its very end, across it on its middle – on something broad where the plan has the grip
        const c = m.c,
          u = clamp((an0[0] - c[0]) * e[0] + (an0[1] - c[1]) * e[1], -m.l[0] / 2 + L * 0.6, m.l[0] / 2 - L * 0.6),
          v =
            m.l[1] > 0.2
              ? clamp((an0[0] - c[0]) * q1[0] + (an0[1] - c[1]) * q1[1], -m.l[1] / 2 + 0.04, m.l[1] / 2 - 0.04)
              : 0;
        p[0] = c[0] + e[0] * u + q1[0] * v;
        p[1] = c[1] + e[1] * u + q1[1] * v;
        p[2] = m.box[5];
      } else if (stein) for (let k = 0; k < 3; k++) p[k] = ZIEL.p[k];
      const rand = n =>
          ruht
            ? Math.max(0, ...[0, 1, 2, 3].map(k => (m.box[k & 1] - p[0]) * n[0] + (m.box[2 + (k >> 1)] - p[1]) * n[1]))
            : 0.04,
        n = vonWo(
          F,
          p,
          [
            [q1[0] * vz, q1[1] * vz],
            [-q1[0] * vz, -q1[1] * vz],
          ],
          0.48
        ),
        br = ruht ? (m.l[1] > 0.2 ? rand(n) : m.l[1] / 2) : 0.04, // from the level to the front edge
        ab = Math.max(0.48, br + 0.2);
      rahmen(p, n, ab);
      // nothing that lies there: a straight batten carries the level, from one stone to the other
      let latte = null;
      const re = P.re,
        dl = ruht ? 0 : 0.03,
        // metres from the level to the left end, about which it turns
        um = ruht
          ? -((m.c[0] - p[0]) * re[0] + (m.c[1] - p[1]) * re[1]) + lang / 2
          : stein
            ? ZIEL.weit - ZIEL.bei
            : 0.6;
      if (!ruht) {
        latte = mesh(
          new THREE.BoxGeometry(lang, 0.03, 0.08).translate(lang / 2 - um - (stein ? 0.17 : 0), 0.015, 0),
          HOLZ()
        );
        latte.castShadow = true;
      }
      P.G.add(W.g);
      const hd = ruht ? m.l[2] : 0.03,
        piv = [p[0] - re[0] * um, p[1] - re[1] * um, p[2] - (ruht ? hd / 2 : 0)],
        xk = stein ? ZIEL.bei : Math.min(L * 0.5 - 0.05, lang - um - 0.07), // where it is lifted
        LUFT = 0.01, // the joint a wedge fills when the beam is level
        STEIG = 0.14; // … and how steep the wedge is
      // what carries the beam from below, and how much room there is over the ground
      const TR = [];
      if (ruht)
        for (const [q, e2] of PL.M) {
          const b = e2.box,
            c = m.box;
          if (q === id || !steht(B, q, i) || ZIEL.gruppe.includes(q)) continue;
          if (Math.abs(b[5] - c[4]) > 0.012 || b[0] > c[1] || b[1] < c[0] || b[2] > c[3] || b[3] < c[2]) continue;
          TR.push({
            id: q,
            u: (e2.c[0] - p[0]) * re[0] + (e2.c[1] - p[1]) * re[1],
            hb: (Math.abs(re[0]) * (b[1] - b[0]) + Math.abs(re[1]) * (b[3] - b[2])) / 2,
            m: e2,
          });
        }
      const grund = Q.hoeheWeich(F, p[0] + re[0] * xk + n[0] * (br + 0.12), p[1] + re[1] * xk + n[1] * (br + 0.12)),
        traeger = TR.find(q => Math.abs(q.u - xk) < q.hb + 0.05 && q.hb < 0.4),
        frei = p[2] - hd - grund,
        keil =
          ruht &&
          br < 0.12 &&
          um + xk > 0.35 &&
          TR.every(q => q.hb < 0.6) &&
          (!!traeger || (frei > 0.045 && frei < 0.6));
      let KEIL = null;
      if (keil) {
        const lk = 0.18, // a prism: thin ahead, thick towards the worker
          G = new THREE.BoxGeometry(0.034, 1, lk),
          po = G.attributes.position,
          zk = -hd - LUFT;
        for (let k = 0; k < po.count; k++) {
          const s2 = po.getZ(k) + lk / 2; // 0 at the thin end
          po.setXYZ(k, po.getX(k), po.getY(k) > 0 ? Math.max(0.0008, s2 * STEIG) : 0, s2);
        }
        G.computeVertexNormals();
        KEIL = { g: mesh(G, HOLZ()), lk, hinten: 0 };
        KEIL.g.castShadow = true;
        if (!traeger) {
          const hoch = Math.max(0.03, frei - LUFT + 0.02),
            kl = mesh(new THREE.BoxGeometry(0.1, hoch, 0.15), HOLZ());
          kl.position.set(xk, zk - hoch / 2, br - 0.03);
          kl.castShadow = true;
        }
        KEIL.g.position.set(xk, zk, 0);
        // the stones on which it does not lie yet have settled a little – that is why one wedges
        for (const q of TR) if (q.u > -um + 0.3) verschiebe(q.id, [0, 0, -LUFT - (q === traeger ? 0 : 0.002)]);
      }
      const arm = um + xk, // from the turning point to where it is lifted
        mehr = keil ? Math.min(13, ((LUFT - 0.0012) / arm) * 1000) : 13,
        HL = { p: [0, 0, 0], f: [1, 0, 0], fl: [0, 0, -1] },
        xr = Math.min(L * 0.5 + 0.1, Math.max(xk, lang - um - 0.05)),
        // too thick for a hand, or no room for fingers under its front edge (a wall, a board)? Then the hand lies on top
        zu =
          !keil &&
          (hd >= 0.06 ||
            belegt(
              B,
              i,
              P.bau[0] + P.re[0] * xr - P.vor[0] * (br - 0.06),
              P.bau[1] + P.re[1] * xr - P.vor[1] * (br - 0.06),
              P.bau[2] - hd - 0.05,
              P.bau[2] - hd - 0.01,
              q => ZIEL.gruppe.includes(q)
            )),
        HR = keil
          ? { p: [xk + 0.012, 0, 0], f: [-0.3, 0.92, -0.2], t: [-0.75, 0, 0.65], h: 'spitz', r: 0, kneif: true }
          : {
              p: [xr, -br, 0],
              f: [-0.3, 0.93, 0.12],
              t: [-0.95, -0.25, 0.1],
              h: 'kante',
              r: hd < 0.06 ? hd / 2 : 0.012,
              ...(zu && { fl: [0, 0, -1] }),
            };
      if (!keil) HR.z = -Math.min(hd / 2, 0.015) + (ruht ? 0 : 0.015);
      const lege = () => {
        const w = S.n / 1000;
        if (ruht) for (const q of ZIEL.gruppe) kippe(q, piv, w);
        else if (stein) verschiebe(ZIEL.id2, [0, 0, ZIEL.weit * Math.sin(w)]);
        B.Z.schicke();
        W.g.rotation.z = w;
        W.g.position.set(0, um * Math.sin(w) + dl, 0);
        if (latte) {
          latte.rotation.z = w;
          latte.position.y = um * Math.sin(w);
        }
        if (KEIL) {
          // it is in as far as the joint at the beam's front edge is wide
          const tief = (LUFT + arm * Math.sin(w)) / STEIG;
          KEIL.g.position.z = br - tief;
          KEIL.hinten = -(br - tief + KEIL.lk); // its thick end, ahead (y)
        }
      };
      starte = () => {
        S.n = clamp(start(), -mehr * 0.92, mehr * 0.92);
        S.v0 = null;
        BL.x = Math.sign(S.n) * R.ENDE;
        ph('legen');
      };
      // near the middle one bends closer: then half a line's breadth can be seen
      sicht = (dt, sofort) => {
        if (S.ph === 'legen') P.kamera([0.1, -0.42, 0.42], [0.06, 0.02, 0.0], 48, 0.7, sofort);
        else {
          const k = S.ph === 'fest' ? 1 : 1 - glatt((Math.abs(BL.x) - 3) / 8),
            x = xk < 0.3 ? xk * 0.4 : 0.1;
          S.nah += (k - S.nah) * Math.min(1, dt * 2.2);
          P.kamera(
            [misch(x, 0.035, S.nah), misch(-0.3, -0.2, S.nah), misch(0.3, 0.215, S.nah)],
            [misch(x, 0.02, S.nah), -0.01, misch(-0.01, 0.03, S.nah)],
            misch(47, 32, S.nah),
            0.6
          );
        }
        P.kamTakt(dt);
      };
      haende = dt => {
        Z.ab = ab;
        Z.quer = 0.03;
        Z.beuge = 0.3;
        Z.links = HL;
        Z.rechts = HR;
        Z.schau = [0, 0, 0.03];
        // from above on the level, the thumb before it
        const auf = dl + um * Math.sin(S.n / 1000) + (S.ph === 'legen' ? 0.12 * (1 - glatt(S.t / 0.7)) : 0);
        flachAuf(
          HL,
          [Math.max(-0.2, -L / 2 + 0.045), 0.004, 0.052 + auf],
          [0, 0, -1],
          [0.97, 0.22, 0],
          'kantig',
          0.016
        );
        if (KEIL) {
          HR.p[1] = KEIL.hinten + 0.006;
          HR.p[2] = -hd - LUFT + KEIL.lk * STEIG;
        } else if (zu) {
          HR.r = undefined;
          flachAuf(HR, [xr, 0, (um + xr) * Math.sin(S.n / 1000)], [0, 0, -1], [-0.45, 0.9, 0]);
        } else HR.p[2] = HR.z + (um + HR.p[0]) * Math.sin(S.n / 1000);
        Z.seite = 'oben';
        P.figur('selbst-hand', [0, 0, 0], dt);
      };
      const hebt = keil
        ? 'schiebt den Keil hinein, runter zieht ihn heraus'
        : stein
          ? 'füllt Kies unter den rechten Stein, runter klopft ihn tiefer'
          : 'hebt das rechte Ende, runter senkt es';
      TAKT = {
        // the level comes down onto the wood
        legen(dt) {
          lege();
          W.g.position.y += 0.12 * (1 - glatt(S.t / 0.7));
          BL.takt(dt, S.n);
          if (S.t > 0.7 && !S.gelegt) {
            S.gelegt = true;
            ton('waage', [0, 0, 0]);
          }
          if (S.t > 1.15) ph('stellen');
        },
        stellen(dt) {
          if (S.v0 === null) {
            S.v0 = P.zeig[1];
            S.n0 = S.n;
          }
          // up in the picture pushes the wedge in and lifts the right end; an arm gives half a millimetre at a time, it does not jump
          const will = clamp(S.n0 + (P.zeig[1] - S.v0) * 13, -mehr, mehr);
          S.n += clamp((will - S.n) * Math.min(1, dt * 7), -11 * dt, 11 * dt);
          lege();
          BL.takt(dt, S.n);
          S.hinweis =
            Math.abs(BL.x) >= R.ENDE - 0.1 && S.t > 5
              ? BL.x > 0
                ? `Rechts ist höher: ${keil ? 'Keil herausziehen' : stein ? 'Stein tiefer klopfen' : 'Ende sinken lassen'}.`
                : `Links ist höher: ${keil ? 'Keil hineinschieben' : stein ? 'Kies unterfüllen' : 'rechtes Ende anheben'}.`
              : '';
          if (S.frisch && S.t > 0.3) {
            // „Halt!“: fixed as it lies; the bubble may still be on its way
            ton('schlag', [xk, 0, 0], { laut: 0.5 });
            ph('fest');
          }
        },
        fest(dt) {
          lege();
          BL.takt(dt, S.n);
          if (S.t > 0.35 && !S.zwei) {
            S.zwei = true;
            ton('schlag', [xk, 0, 0], { laut: 0.6 });
          }
          if (S.t > 1.5 && !S.fertig) S.fertig = { art: 'waage', e: { n: Math.round(S.n * 100) / 100 } };
        },
      };
      HILFE = {
        stellen: [
          'Ins Wasser stellen',
          FINGER()
            ? `Finger hoch ${hebt}. Die Blase braucht einen Moment`
            : `Maus hoch ${hebt}. Die Blase braucht einen Moment`,
          FINGER() ? 'Loslassen, wenn sie mittig steht' : 'Klick, wenn sie mittig steht',
        ],
      };
      S.mitKeil = keil;
      S.steht = false;
    }
    // A post, a wall just raised, a board: the level upright at its side, one pushes its head. A post in two directions, each held by a brace.
    function waageSteht(L, W, BL, start) {
      const { m, art } = ZIEL,
        wand = art === 'wand',
        ecke = m.lager !== 'holz' && m.l[1] < 0.2 && m.l[2] > 0.06, // a corner board: two boards at right angles
        zwei = art === 'steht' && m.lager === 'holz' && !m.brett && m.l[2] > 0.045,
        unten = Math.min(...ZIEL.gruppe.map(q => PL.M.get(q).box[4])),
        hoch = m.box[5] - m.box[4],
        ax = [m.c[0], m.c[1]],
        // the sides of the thing itself: one looks square at it
        eck = n => {
          const u =
              Math.abs(n[0] * m.a[1][0] + n[1] * m.a[1][1]) > Math.abs(n[0] * m.a[2][0] + n[1] * m.a[2][1])
                ? m.a[1]
                : m.a[2],
            s = Math.sign(n[0] * u[0] + n[1] * u[1]) || 1;
          return Q.norm2(u[0] * s, u[1] * s);
        },
        // half the breadth one sees, half the depth
        halb = n =>
          Math.abs(n[0] * m.a[1][0] + n[1] * m.a[1][1]) > 0.7 ? [m.l[2] / 2, m.l[1] / 2] : [m.l[1] / 2, m.l[2] / 2],
        n1 = wand ? ZIEL.n : vonWo(F, ax, zwei ? [eck(zumMir), eck([-zumMir[0], -zumMir[1]])] : [eck(zumMir)], 0.62),
        n2 = vonWo(
          F,
          ax,
          [
            [-n1[1], n1[0]],
            [n1[1], -n1[0]],
          ],
          0.62
        ),
        zf = Q.hoeheWeich(F, ax[0] + n1[0] * 0.62, ax[1] + n1[1] * 0.62),
        auge = clamp(zf + 1.38, m.box[4] + Math.min(0.5, hoch * 0.4), m.box[5] - Math.min(0.12, hoch * 0.2)),
        fuss = [wand ? ZIEL.um[0] : m.c[0], wand ? ZIEL.um[1] : m.c[1], unten],
        lehne = [0, 0]; // mm per metre: seen from the first side, from the second
      // is there room beside it, so far from its middle, that deep behind its front? (n: seen from there) – for the level, for a hand
      function platzNeben(n, sx, weit = 0.03, tief = [0.012]) {
        const [b, t] = halb(n),
          o = (b + weit) * sx;
        return !tief.some(d =>
          belegt(
            B,
            i,
            ax[0] - n[1] * o + n[0] * (t - d),
            ax[1] + n[0] * o + n[1] * (t - d),
            auge - 0.3,
            auge + 0.1,
            q => q === id || weg.has(q) || ZIEL.hilft.includes(q)
          )
        );
      }
      let seite = 0,
        hb,
        sx = 1, // the level at the right (1) or at the left side (−1)
        frei2 = true; // the other side is free too: the hand can push there
      const stellRahmen = n => {
        hb = halb(n);
        // room for the level, and before it for the hand that holds it: at the right, else at the left, else at least for the level
        const [re, li] = [1, -1].map(
          k => (platzNeben(n, k) ? 1 : 0) * (platzNeben(n, k, 0.09, [-0.03]) && platzNeben(n, k, 0.15, [-0.03]) ? 2 : 1)
        );
        sx = re >= li ? 1 : -1;
        frei2 = S.frei2 = platzNeben(n, -sx, 0.03, [0, 0.05, 0.1, 0.15]);
        rahmen([m.c[0], m.c[1], auge], n, 0.6 + hb[1]);
        P.G.add(W.g);
      };
      stellRahmen(n1);
      const HW = { p: [0, 0, 0], f: [0, 0, 1], fl: [0, 1, 0] }, // the hand at the level
        HD = { p: [0, 0, 0], f: [0, 0.55, 0.8], fl: [1, 0, 0] }; // the hand that pushes
      const lege = () => {
        const w0 = lehne[0] / 1000,
          w1 = lehne[1] / 1000,
          // the head goes to the right: a turn about the way to the person
          ex = -(n1[0] * w0 + n2[0] * w1),
          ey = -(n1[1] * w0 + n2[1] * w1),
          w = Math.hypot(ex, ey),
          s = w > 1e-9 ? Math.sin(w / 2) / w : 0;
        for (const q of ZIEL.gruppe) dreheUm(q, fuss, [ex * s, ey * s, 0, Math.cos(w / 2)]);
        B.Z.schicke();
        // the level's underside at the side, its long way up; its second vial at the eye's height
        const wn = lehne[seite] / 1000,
          hh = auge - unten,
          vz = L / 2 - 0.075;
        W.g.quaternion.setFromAxisAngle(_z, Math.PI / 2 - wn);
        if (sx > 0) W.g.quaternion.multiply(WENDE); // its sole to the other side
        S.sx = sx;
        W.g.visible = S.ph !== 'strebe' || S.t < 0.2; // (put away while the brace comes)
        W.g.position.set(
          sx * (hb[0] + 0.0004) + (hh - vz) * Math.sin(wn),
          -vz * Math.cos(wn),
          hb[1] - 0.012 // flush in front, so that one hand lies on both
        );
      };
      starte = () => {
        lehne[0] = start();
        lehne[1] = zwei ? start() : 0;
        seite = 0;
        S.x0 = null;
        BL.x = Math.sign(-lehne[0]) * R.ENDE;
        for (const e of S.streben.splice(0)) e.removeFromParent();
        for (const q of ZIEL.hilft) zeigeTeil(q, false);
        if (P.vor[0] !== -n1[0] || P.vor[1] !== -n1[1]) stellRahmen(n1);
        ph('legen');
      };
      sicht = (dt, sofort) => {
        const x = sx * (hb[0] + 0.02);
        if (S.ph === 'legen') P.kamera([sx * 0.05, -0.6, 0.06], [x * 0.5, 0, -0.06], 52, 0.7, sofort);
        else if (S.ph === 'strebe') P.kamera([-0.1, -1.25, 0.1], [0, 0.1, -0.55], 58, 0.8);
        else {
          const k = S.ph === 'fest' ? 1 : 1 - glatt((Math.abs(BL.x) - 3) / 8);
          S.nah += (k - S.nah) * Math.min(1, dt * 2.2);
          P.kamera(
            [x - sx * 0.03, -hb[1] - misch(0.34, 0.26, S.nah), 0.035],
            [x - sx * 0.018, 0, -0.012],
            misch(44, 30, S.nah),
            0.6
          );
        }
        P.kamTakt(dt);
      };
      haende = dt => {
        const wn = lehne[seite] / 1000,
          hh = auge - unten;
        Z.ab = 0.6 + hb[1];
        Z.quer = 0.02;
        Z.beuge = 0.06;
        Z.schau = [sx * hb[0], 0, 0];
        Z.seite = 'vorn';
        // One hand lies across the front, over the level and the post: it holds the one against the other. The other hand pushes, flat on the free
        // side; where there is no room for it, it lies on the front too, below the first. (Fingers up on the front no wrist can do.)
        const schief = z => (hh + z) * Math.sin(wn);
        if (frei2)
          flachAuf(HD, [-sx * hb[0] + schief(-0.13), -hb[1] * 0.2, -0.13], [sx, 0, 0], [0, 0.57, 0.82], 'kantig');
        else
          flachAuf(HD, [-sx * 0.01 + schief(-0.235), -hb[1], -0.235], [0, 1, 0], [sx * 0.98, 0, 0.2], 'platt', 0.033);
        flachAuf(HW, [sx * (hb[0] + 0.026) + schief(-0.13), -hb[1], -0.13], [0, 1, 0], [-sx * 0.98, 0, 0.2]);
        Z.links = sx > 0 ? HD : HW;
        Z.rechts = sx > 0 ? HW : HD;
        P.figur('selbst-hand', [0, 0, 0], dt, S.ph !== 'strebe');
      };
      // what holds it: the plan's own support, else a batten slanting to a peg in the ground
      function strebe(k) {
        const h = ZIEL.hilft.find(q => {
          const a = PL.M.get(q).a[0],
            l = Math.hypot(a[0], a[1]);
          return l > 0.2 && Math.abs(a[0] * P.re[0] + a[1] * P.re[1]) / l > 0.6 && !S.da.has(q);
        });
        if (h) {
          S.da.add(h);
          S.neu = { teil: h };
          return;
        }
        const s = wand ? Math.sign(ZIEL.aus[0] * P.re[0] + ZIEL.aus[1] * P.re[1]) || 1 : k ? 1 : -1,
          z1 = Math.min(1.35, hoch * 0.62),
          weit = Math.min(0.95, z1 * 0.85),
          x = m.c[0] + P.re[0] * s * (weit + hb[0]),
          y = m.c[1] + P.re[1] * s * (weit + hb[0]),
          tief = clamp(unten - Q.hoeheWeich(F, x, y), 0, 0.5), // the ground may lie lower than the foot
          len = Math.hypot(weit, z1 + tief),
          g = new THREE.Group(),
          st = mesh(new THREE.BoxGeometry(0.06, len + 0.12, 0.024), HOLZ(), g),
          pf = mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), HOLZ(), g),
          kopfe = mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 10).rotateX(Math.PI / 2), STAHL(), g);
        st.castShadow = pf.castShadow = true;
        st.position.set((s * weit) / 2 + s * hb[0], (z1 - tief) / 2 + 0.03, hb[1] + 0.014);
        st.rotation.z = s * Math.atan2(weit, z1 + tief);
        pf.position.set(s * (weit + hb[0] + 0.03), 0.12 - tief, hb[1] + 0.045);
        kopfe.position.set(s * hb[0] * 0.3, z1, hb[1] + 0.028);
        g.position.y = unten - auge;
        P.G.add(g);
        S.streben.push(g);
        S.neu = { g };
      }
      S.da = new Set();
      TAKT = {
        legen(dt) {
          lege();
          W.g.position.x += sx * 0.1 * (1 - glatt(S.t / 0.7));
          BL.takt(dt, -lehne[seite]);
          if (S.t > 0.7 && !S.gelegt) {
            S.gelegt = true;
            ton('waage', [sx * hb[0], 0, 0]);
          }
          if (S.t > 1.1) {
            S.gelegt = false;
            S.x0 = null;
            ph('stellen');
          }
        },
        stellen(dt) {
          if (S.x0 === null) {
            S.x0 = P.zeig[0];
            S.n0 = lehne[seite];
          }
          const will = clamp(S.n0 + (P.zeig[0] - S.x0) * 20, -13, 13);
          lehne[seite] += clamp((will - lehne[seite]) * Math.min(1, dt * 7), -11 * dt, 11 * dt);
          lege();
          BL.takt(dt, -lehne[seite]);
          S.hinweis =
            Math.abs(BL.x) >= R.ENDE - 0.1 && S.t > 5
              ? BL.x > 0
                ? 'Oben hängt es nach links: nach rechts drücken.'
                : 'Oben hängt es nach rechts: nach links ziehen.'
              : '';
          if (S.frisch && S.t > 0.3) {
            if (zwei || wand) {
              strebe(seite);
              ton('schlag', [sx * hb[0], 0, -0.3], { laut: 0.6 });
              ph('strebe');
            } else {
              ton('schlag', [0, 0, -0.1], { laut: 0.5 });
              ph('fest');
            }
          }
        },
        // the brace is screwed on; after the first one goes round the corner
        strebe(dt) {
          lege();
          BL.takt(dt, -lehne[seite]);
          const k = glatt(S.t / 0.5),
            g = S.neu.g;
          if (g) {
            g.position.z = 0.25 * (1 - k);
            g.position.y = unten - auge + 0.05 * (1 - k);
          } else if (S.neu.teil) verschiebe(S.neu.teil, [-P.vor[0] * 0.3 * (1 - k), -P.vor[1] * 0.3 * (1 - k), 0]);
          B.Z.schicke();
          for (const [t, n] of [
            [0.6, 1],
            [0.95, 2],
          ])
            if (S.t > t && S.zahl < n) {
              S.zahl = n;
              ton('schraube', [0, -hb[1], -0.4]);
            }
          if (S.t > 1.7) {
            S.zahl = 0;
            if (zwei && seite === 0) {
              // the first brace keeps its place in the world while the frame turns
              if (g) {
                g.updateMatrixWorld(true);
                const w = g.matrixWorld.clone();
                B.G.updateMatrixWorld(true);
                B.G.add(g);
                w.premultiply(B.G.matrixWorld.clone().invert()).decompose(g.position, g.quaternion, g.scale);
              }
              seite = 1;
              stellRahmen(n2);
              BL.x = Math.sign(-lehne[1]) * R.ENDE;
              S.nah = 0;
              ph('legen');
            } else ph('fest');
          }
        },
        fest(dt) {
          lege();
          BL.takt(dt, -lehne[seite]);
          if (S.t > 0.9 && !S.fertig) {
            const n = Math.abs(lehne[0]) > Math.abs(lehne[1]) ? lehne[0] : lehne[1];
            S.fertig = {
              art: 'waage',
              e: {
                n: Math.round(n * 100) / 100,
                pfosten: true,
                was: wand ? 'Die Wand' : zwei ? 'Der Pfosten' : m.lager === 'blech' ? 'Das Rohr' : 'Das Brett',
              },
            };
          }
        },
      };
      HILFE = {
        stellen: [
          wand ? 'Wand ins Lot stellen' : zwei ? 'Pfosten ins Lot stellen' : 'Ins Lot stellen',
          FINGER()
            ? `Finger links und rechts drückt ${wand ? 'die Wand' : 'es oben'} hin und her. Die Blase braucht einen Moment`
            : `Maus links und rechts drückt ${wand ? 'die Wand' : 'es oben'} hin und her. Die Blase braucht einen Moment`,
          zwei || wand
            ? FINGER()
              ? 'Loslassen: Strebe fest'
              : 'Klick: Strebe fest'
            : FINGER()
              ? 'Loslassen, wenn sie mittig steht'
              : 'Klick, wenn sie mittig steht',
        ],
      };
      S.lehne = lehne;
      S.steht = true;
      Object.defineProperty(S, 'seite', { get: () => seite, configurable: true });
    }
    function machWaage() {
      const lang = ZIEL.m ? (ZIEL.art === 'wand' ? 2 : ZIEL.m.l[0]) : 1.2,
        // 60 cm is what lies in every box; on something short a smaller one
        L = clamp(Math.min(0.6, lang * 0.8), 0.3, 0.6),
        W = B3.waage(U, L),
        BL = R.blase({ x: R.ENDE }),
        zuf = R.zufall(7 + i * 5 + a.art.length),
        start = () => (zuf() > 0.5 ? 1 : -1) * (4.6 + 3.4 * zuf());
      eigen.push(W);
      S.nah = 0;
      if (ZIEL.art === 'steht' || ZIEL.art === 'wand') waageSteht(L, W, BL, start);
      else waageLiegt(L, W, BL, start);
      S.blase = BL;
      const alt = K.takt;
      K.takt = dt => {
        const q = alt(dt);
        if (S.steht) W.blase2(BL.x * -0.47 * S.sx);
        else W.blase(BL.x);
        return q;
      };
    }
    // ================================================================ a beam for two ================================================================
    // One's own end in both hands, the other at the far end: over the pencil marks, then down. The beam is heavy, it follows the hand late.
    function machBalken() {
      const { dir, um } = LAST,
        l = m.l[0],
        L2 = l - um, // from the marks to the other end
        liegend = Math.abs(m.a[1][2]) < 0.5,
        b = liegend ? m.l[1] : m.l[2],
        h = liegend ? m.l[2] : m.l[1],
        E = [m.c[0] + (dir[0] * l) / 2, m.c[1] + (dir[1] * l) / 2],
        p = [E[0] - dir[0] * um, E[1] - dir[1] * um, m.box[4]],
        zwei = PL.da ? PL.da.find(w => w !== o.w) : undefined,
        name = (zwei !== undefined && B.LEUTE && B.LEUTE[zwei] && B.LEUTE[zwei].name) || '';
      // one stands beside one's end
      const n = vonWo(
        F,
        p,
        [
          [-dir[1], dir[0]],
          [dir[1], -dir[0]],
        ],
        0.5
      );
      rahmen(p, n, 0.5 + b / 2, 1.12);
      const sg = P.re[0] * dir[0] + P.re[1] * dir[1] > 0 ? 1 : -1; // one's own end lies to the right (1) or to the left
      // what is laid down after it is not there yet
      const N = B.W.schritte[i].setzt || [];
      for (const q of N.slice(N.indexOf(id) + 1))
        if (PL.M.has(q) && steht(B, q, i) && !/^stuetze/.test(q)) zeigeTeil(q, false);
      // The marks: on what carries it a line along either edge and a tick across; the beam has its own tick on top and in front, which has to
      // meet the other one. (Both are there before one lifts.)
      const RISS = 0.0013,
        am = new THREE.Group(),
        strich = (g, x, y, nn) => {
          const e = B3.linie(U, x, y, nn, RISS);
          g.add(e);
          eigen.push(e.geometry);
        };
      for (const s of [-1, 1]) {
        strich(P.G, [-0.075, (s * b) / 2, 0.0006], [0.075, (s * b) / 2, 0.0006], [0, 0, 1]);
        strich(P.G, [0, (s * b) / 2, 0.0006], [0, s * (b / 2 + 0.03), 0.0006], [0, 0, 1]);
      }
      strich(am, [0, -b / 2, h + 0.0004], [0, b / 2, h + 0.0004], [0, 0, 1]);
      strich(am, [0, -b / 2 - 0.0004, 0], [0, -b / 2 - 0.0004, h], [0, -1, 0]);
      P.G.add(am);
      // the other one stands at the far end; up high on planks too
      const st = [E[0] - dir[0] * (l + 0.36), E[1] - dir[1] * (l + 0.36)],
        gr2 = Q.hoeheWeich(F, st[0], st[1]),
        hoch2 = p[2] - gr2 > 1.95 ? p[2] - 1.12 : null;
      if (zwei !== undefined && hoch2 !== null) buehneBei(0, hoch2 - p[2], gr2 - p[2], 1, -sg * (l - um + 0.42));
      // his own place there, with the same hands: he looks along the beam, to me
      const wer = zwei !== undefined && B.LEUTE && B.LEUTE[zwei],
        P2 =
          wer && wer.fig
            ? GGSKERN.platz(
                { ...U, figur: () => wer.fig },
                ortVon([E[0] - dir[0] * (l - 0.07), E[1] - dir[1] * (l - 0.07), m.box[4]], [-dir[0], -dir[1]])
              )
            : null;
      if (P2) P2.fuss = hoch2 !== null ? () => B.gz + hoch2 : fussVon;
      S.zweiter = P2;
      const L1 = { p: [0, 0, 0], f: [0.35, 0.6, 0.72], t: [-0.55, 0.75, 0.2], h: 'rund', r: 0.016 },
        R1 = { p: [0, 0, 0], f: [-0.35, 0.6, 0.72], t: [0.55, 0.75, 0.2], h: 'rund', r: 0.016 };
      function zweiter(dt) {
        if (!P2) return;
        // (seen from his side my right is his left)
        const q = -X.y2 * sg,
          v = X.x * sg - 0.01;
        L1.p = [q - b / 2 + 0.004, v, X.z2 + 0.012];
        R1.p = [q + b / 2 - 0.004, v, X.z2 + 0.012];
        Z.ab = 0.42;
        Z.quer = 0;
        Z.beuge = 0.3;
        Z.schau = [0, Math.min(2, L2 * 0.8), S.ph === 'richten' ? 0.5 : 0.1];
        Z.seite = 'oben';
        Z.links = L1;
        Z.rechts = R1;
        P2.figur('selbst-hand', [0, 0, 0], dt);
      }
      // x along the beam, y across it; y2 the far end
      const X = { x: 0, y: 0, z: 0.09, y2: 0, z2: 0.09, vx: 0, vy: 0 },
        q1 = [0, 0, 0, 1],
        q2 = [0, 0, 0, 1],
        mal = (e, f) => [
          e[3] * f[0] + e[0] * f[3] + e[1] * f[2] - e[2] * f[1],
          e[3] * f[1] - e[0] * f[2] + e[1] * f[3] + e[2] * f[0],
          e[3] * f[2] + e[0] * f[1] - e[1] * f[0] + e[2] * f[3],
          e[3] * f[3] - e[0] * f[0] - e[1] * f[1] - e[2] * f[2],
        ];
      S.last = X;
      const lege = () => {
        const k = (l / 2 - um) / L2,
          y = X.y + (X.y2 - X.y) * k,
          z = X.z + (X.z2 - X.z) * k,
          gier = Math.atan2((X.y - X.y2) * sg, L2), // seen from above, against the clock
          nick = Math.atan2((X.z2 - X.z) * sg, L2); // the far end higher
        q1[2] = Math.sin(gier / 2);
        q1[3] = Math.cos(gier / 2);
        q2[0] = P.vor[0] * Math.sin(nick / 2);
        q2[1] = P.vor[1] * Math.sin(nick / 2);
        q2[3] = Math.cos(nick / 2);
        const q = mal(q1, q2),
          c = [m.c[0] + P.re[0] * X.x + P.vor[0] * y, m.c[1] + P.re[1] * X.x + P.vor[1] * y, m.c[2] + z];
        setz(id, c, q, 1, true);
        B.Z.schicke();
        B.S.teile.set(id, { id, m: c, q, s: 1, da: true });
        am.position.set(X.x, X.z, -X.y);
        am.rotation.y = gier;
      };
      K.helfer = zwei;
      const weitR = sg > 0 ? Math.min(0.2, um - 0.035) : 0.24,
        weitL = sg > 0 ? 0.24 : Math.min(0.2, um - 0.035),
        // it lies on the open hands
        hand = () => ({ p: [0, 0, 0], f: [0, 1, 0], fl: [0, 0, 1] }),
        HR = hand(),
        HL = hand(),
        FREI = { p: [0, 0, 0], f: [0, 1, 0], fl: [0, 0, -1] };
      S.hande = [HL, HR];
      starte = () => {
        const z = R.zufall(5 + i * 7);
        X.y = (z() > 0.5 ? 1 : -1) * (0.035 + 0.03 * z());
        X.x = (z() > 0.5 ? 1 : -1) * (0.035 + 0.04 * z());
        X.y2 = (z() - 0.5) * 0.09;
        X.z = 0.17;
        X.z2 = 0.15;
        X.vx = X.vy = 0;
        S.v0 = null;
        ph('heran');
      };
      sicht = (dt, sofort) => {
        if (S.ph === 'heran' && S.t < 1.3)
          // first a look along the beam at the other one
          P.kamera([sg * 0.06, -0.09, 0.94], [-sg * Math.min(1.9, L2 * 0.7), 0.0, 0.3], 60, 0.7, sofort);
        else {
          const k = S.ph === 'heran' ? 0 : S.ph === 'schau' ? 1 : 1 - glatt((Math.hypot(X.x, X.y) * 1000 - 4) / 20);
          S.nah += (k - S.nah) * Math.min(1, dt * 2);
          // from where the head is, bent over the end of the beam: both arms come from below, the marks lie open before and behind the beam
          P.kamera(
            [sg * misch(0.06, 0.03, S.nah), misch(-0.16, -0.14, S.nah), misch(0.8, 0.6, S.nah)],
            [sg * misch(0.06, 0.015, S.nah), 0.01, 0.03],
            misch(36, 30, S.nah),
            0.7,
            sofort
          );
        }
        P.kamTakt(dt);
      };
      haende = dt => {
        // the fingers are out from under it before it lies; then one hand rests on it
        const raus = S.ph === 'schau' || (S.ph === 'ab' && X.z < 0.045),
          los = S.ph === 'schau' && S.t > 0.3,
          an = x => X.y + ((X.y2 - X.y) * -sg * x) / L2; // where the beam is across, x along it
        for (const [H, x, s] of [
          [HR, weitR, 1],
          [HL, -weitL, -1],
        ])
          flachAuf(
            H,
            raus ? [X.x + x, an(x) - b / 2 - 0.13, 0.075] : [X.x + x, an(x) - b / 2 + 0.045, X.z],
            [0, 0, 1],
            [-0.2 * s, 0.97, 0]
          );
        const y0 = X.y + Math.max(0, b / 2 - 0.045);
        flachAuf(FREI, [X.x + (sg > 0 ? -weitL : weitR), y0, h + X.z], [0, 0, -1], [0.1, 0.98, 0], 'greifend');
        zweiter(dt);
        Z.ab = 0.5 + b / 2;
        Z.quer = 0;
        Z.beuge = 0.3;
        Z.schau = S.ph === 'heran' && S.t < 1.2 ? [-sg * 1.5, 0, 0.3] : [0, 0, 0];
        Z.links = los && sg > 0 ? FREI : HL;
        Z.rechts = los && sg < 0 ? FREI : HR;
        P.figur('selbst-hand', [0, 0, 0], dt);
      };
      // what the other one says from his end
      const ansage = () => {
        const mmX = X.x * 1000,
          mmY = X.y * 1000,
          q = Math.abs(mmX) >= Math.abs(mmY),
          a = Math.max(Math.abs(mmX), Math.abs(mmY)),
          viel = a > 34 ? 'zwei Finger' : a > 13 ? 'einen Finger' : a > 5 ? 'ein kleines Stück' : 'ein Haar',
          wohin = q ? (mmX > 0 ? 'nach links' : 'nach rechts') : mmY > 0 ? 'zu dir' : 'von dir weg';
        return `${name ? name + ': ' : ''}${a <= 1.8 ? 'Passt! Langsam ablassen.' : `Noch ${viel} ${wohin}.`}`;
      };
      TAKT = {
        // both bring it over its place
        heran(dt) {
          const k = glatt(S.t / 1.5);
          X.z = 0.17 - 0.1 * k;
          X.z2 = 0.15 - 0.08 * k;
          lege();
          if (S.t > 2.3) {
            S.v0 = P.zeig.slice();
            S.wx = X.x;
            S.wy = X.y;
            ph('richten');
          }
        },
        richten(dt) {
          // the hand leads as far as the mouse goes in the picture – near as it is just now –, the weight follows
          const k = P.bild([0, 0, 0.07])[2] * Math.tan((P.K.fov * RAD) / 2),
            as = U.seite ? U.seite() : 16 / 9;
          S.wx = clamp(S.wx + (P.zeig[0] - S.v0[0]) * k * as, -0.12, 0.12);
          S.wy = clamp(S.wy + (P.zeig[1] - S.v0[1]) * k * 1.25, -0.12, 0.12);
          S.v0[0] = P.zeig[0];
          S.v0[1] = P.zeig[1];
          const wx = S.wx,
            wy = S.wy;
          X.vx += ((wx - X.x) * 34 - X.vx * 10.5) * dt;
          X.vy += ((wy - X.y) * 34 - X.vy * 10.5) * dt;
          X.x += X.vx * dt;
          X.y += X.vy * dt;
          // the last hair is found by itself: the eye sees the line
          if (Math.abs(X.x) < 0.003 && Math.abs(wx) < 0.007) X.x *= 1 - Math.min(1, dt * 5);
          if (Math.abs(X.y) < 0.003 && Math.abs(wy) < 0.007) X.y *= 1 - Math.min(1, dt * 5);
          // the other one sets his end by himself
          if (S.t > 0.8) X.y2 -= clamp(X.y2, -0.03, 0.03) * Math.min(1, dt * 1.6);
          X.z = 0.07 + 0.003 * Math.sin(S.t * 2.1);
          X.z2 = 0.07 + 0.003 * Math.sin(S.t * 1.7 + 1);
          lege();
          S.hinweis = S.t > 0.9 ? ansage() : '';
          if (S.frisch && S.t > 0.3) {
            S.hinweis = '';
            ph('ab');
          }
        },
        ab(dt) {
          X.z = 0.07 * Math.max(0, 1 - (S.t / 0.75) ** 2);
          X.z2 = 0.07 * Math.max(0, 1 - (Math.max(0, S.t - 0.06) / 0.75) ** 2);
          X.y2 *= 1 - Math.min(1, dt * 3);
          lege();
          if (X.z <= 0 && !S.zwei) {
            S.zwei = true;
            ton('balken', [0, 0, 0], { kg: Math.max(4, l * b * h * 480) });
          }
          if (S.t > 0.95) ph('schau');
        },
        schau() {
          X.z = X.z2 = X.y2 = 0;
          lege();
          if (S.t > 0.9 && !S.fertig)
            S.fertig = { art: 'einpassen', e: { x: Math.round(X.x * 10000) / 10, y: Math.round(X.y * 10000) / 10 } };
        },
      };
      HILFE = {
        heran: ['Balken zu zweit', 'Jeder fasst an seinem Ende an', 'Eins, zwei, hoch'],
        richten: [
          'Einpassen',
          FINGER()
            ? 'Den Balken mit dem Finger auf die Bleistiftstriche führen'
            : 'Den Balken mit der Maus auf die Bleistiftstriche führen',
          FINGER() ? 'Loslassen lässt ihn ab' : 'Klick lässt ihn ab',
        ],
        ab: ['Einpassen', 'Langsam und beide zugleich', ''],
      };
    }
    // ================================================================ drill, screw, nail ================================================================
    // the face one works at: from above when it lies low, else from the front; the origin exactly on the wood
    function machLoch() {
      const u = an0[2] - Q.hoeheWeich(F, an0[0] + zumMir[0] * 0.5, an0[1] + zumMir[1] * 0.5),
        platte = m && m.l[2] < m.l[1] * 0.7, // a board: one goes through its broad side
        s =
          a.g.seite === 'oben' || a.g.seite === 'vorn'
            ? a.g.seite
            : platte
              ? Math.abs(m.a[2][2]) > 0.7
                ? 'oben'
                : 'vorn'
              : (!m || Math.abs(m.a[0][2]) < 0.35) && u < 1.2
                ? 'oben'
                : 'vorn',
        oben = s === 'oben',
        p = an0.slice();
      let tief = false, // at a wall close to the ground
        n0 = oben
          ? zumMir
          : Math.abs(zumMir[0]) > Math.abs(zumMir[1])
            ? [Math.sign(zumMir[0]), 0]
            : [0, Math.sign(zumMir[1])];
      if (m) {
        // onto the part's face: the upper one, or the one towards the person; not at its very edge
        const n3 = oben ? [0, 0, 1] : [zumMir[0], zumMir[1], 0];
        const wie = m.a.map(q => Math.abs(Q.dot(q, n3)));
        let k = wie[1] > wie[0] ? 1 : 0;
        if (wie[2] > wie[k] || (platte && !oben && wie[2] > 0.3)) k = 2;
        const sg = Q.dot(m.a[k], n3) < 0 ? -1 : 1,
          e = m.a[k].map(x => x * sg);
        for (let j = 0; j < 3; j++) {
          const q = j === k ? e : m.a[j],
            t = (p[0] - m.c[0]) * q[0] + (p[1] - m.c[1]) * q[1] + (p[2] - m.c[2]) * q[2],
            rand = Math.min(0.03, m.l[j] * 0.25),
            soll = j === k ? m.l[j] / 2 : clamp(t, -m.l[j] / 2 + rand, m.l[j] / 2 - rand);
          for (let r = 0; r < 3; r++) p[r] += q[r] * (soll - t);
        }
        if (!oben) n0 = Q.norm2(e[0], e[1]);
        // an upright board has its screws at every rail: one takes the rail that one reaches standing
        if (!oben && steil(m)) {
          const gr = Q.hoeheWeich(F, p[0] + n0[0] * 0.5, p[1] + n0[1] * 0.5),
            gut = clamp(gr + 1.2, m.box[4] + 0.08, m.box[5] - 0.08);
          let r = null;
          if (Math.abs(p[2] - gr - 1.2) > 0.35)
            for (const [q, e2] of PL.M) {
              const b = e2.box,
                x = p[0] - n0[0] * (m.l[2] + 0.02),
                y = p[1] - n0[1] * (m.l[2] + 0.02),
                z = (b[4] + b[5]) / 2;
              if (q === id || e2.lager !== 'holz' || !flachZ(e2) || !steht(B, q, i)) continue;
              if (
                x < b[0] - 0.02 ||
                x > b[1] + 0.02 ||
                y < b[2] - 0.02 ||
                y > b[3] + 0.02 ||
                z < m.box[4] ||
                z > m.box[5]
              )
                continue;
              if (r === null || Math.abs(z - gut) < Math.abs(r - gut)) r = z;
            }
          if (r !== null && Math.abs(r - gut) < Math.abs(p[2] - gut)) p[2] = r;
        }
        tief = !oben && p[2] - Q.hoeheWeich(F, p[0] + n0[0] * 0.5, p[1] + n0[1] * 0.5) < 0.6;
      }
      rahmen(p, vonWo(F, p, [n0], 0.5), 0.5, oben ? 1.0 : 1.38);
      // a point on the face: x right, v ahead (from above) or up (at a wall), t out of the wood → bench frame
      const ort = (x, v, t = 0) => (oben ? [x, v, t] : [x, -t, v]),
        N = oben ? [0, 0, 1] : [0, -1, 0],
        legeAuf = (g, x, v, t = 0) => {
          const q = ort(x, v, t);
          g.position.set(q[0], q[2], -q[1]);
          if (!oben) g.rotation.x = Math.PI / 2;
        };
      const stahl = U.mat({ color: 0xb9bdc0, roughness: 0.35, metalness: 0.6 }),
        dunkel = U.mat({ color: 0x2a1c10, roughness: 1 }),
        span = U.mat({ color: 0xe2bd84, roughness: 0.95 });
      // the pencil cross where it goes, a try square standing beside the bit
      const KR = [
        B3.linie(U, ort(-0.011, 0), ort(0.011, 0), N, 0.0009),
        B3.linie(U, ort(0, -0.011), ort(0, 0.011), N, 0.0009),
      ];
      for (const e of KR) {
        P.G.add(e);
        eigen.push(e.geometry);
      }
      const WI = B3.winkel(U);
      eigen.push(WI);
      // standing on its stock beside the hole, its blade away from the wood; along the timber, where there is room for it
      const wg = new THREE.Group(),
        wd = new THREE.Group();
      WI.g.scale.setScalar(0.72);
      WI.g.rotation.x = Math.PI / 2;
      WI.g.position.set(-0.03, 0.0, 0);
      wd.add(WI.g);
      wg.add(wd);
      legeAuf(wg, 0, 0);
      let kopf = 1; // to which side one bends the head to see the point: 1 right, −1 left – never to where the square stands
      if (m) {
        const q = m.a[0],
          ex = q[0] * P.re[0] + q[1] * P.re[1],
          ev = oben ? q[0] * P.vor[0] + q[1] * P.vor[1] : q[2],
          t = (p[0] - m.c[0]) * q[0] + (p[1] - m.c[1]) * q[1] + (p[2] - m.c[2]) * q[2],
          platzVor = m.l[0] / 2 - t,
          platzNach = m.l[0] / 2 + t;
        // (to the left or behind the hole, if the timber goes on there)
        let sn = ex - ev * 0.6 < 0 ? 1 : -1;
        if ((sn > 0 ? platzVor : platzNach) < 0.15) sn = -sn;
        wd.rotation.y = Math.atan2(-ev * sn, -ex * sn);
        if (a.art === 'bohren' && ex * sn > 0.25) kopf = -1;
      }
      P.G.add(wg);
      wg.visible = a.art === 'bohren';
      // the hole with its rim of splinters, the chips round it
      const lochG = new THREE.Group();
      mesh(new THREE.CircleGeometry(0.0027, 18).rotateX(-Math.PI / 2).translate(0, 0.0004, 0), dunkel, lochG);
      mesh(new THREE.RingGeometry(0.0027, 0.0046, 18).rotateX(-Math.PI / 2).translate(0, 0.0003, 0), span, lochG);
      P.G.add(lochG);
      lochG.visible = false;
      const SP = B3.spaene(U, 120);
      P.G.add(SP.g);
      eigen.push(SP);
      const x0 = () => S.lx || 0,
        v0 = () => S.lv || 0;
      // the pointer on the face – or t above it, where the head of the nail is: metres from the cross
      const aufFlaeche = (t = 0) => {
        if (oben) return P.auf(t);
        // a wall: the ray met with the upright plane there
        const b = P.bild(ort(0, 0, t)),
          k = b[2] * Math.tan((P.K.fov * RAD) / 2);
        return [(P.zeig[0] - b[0]) * k * (U.seite ? U.seite() : 16 / 9), (P.zeig[1] - b[1]) * k];
      };
      const zuf = R.zufall(31 + i * 3),
        W = { x: 0, y: 0, vx: 0, vy: 0 }; // the unrest of a hand
      const wackel = (dt, stark) => {
        W.vx += ((zuf() - 0.5) * 60 * stark - W.x * 9 - W.vx * 3) * dt;
        W.vy += ((zuf() - 0.5) * 60 * stark - W.y * 9 - W.vy * 3) * dt;
        W.x += W.vx * dt;
        W.y += W.vy * dt;
      };
      sicht = (dt, sofort) => {
        const w = S.ph;
        if (a.art === 'nageln') {
          if (oben) P.kamera([-0.1, -0.34, 0.45], [0.0, 0.0, 0.02], 42, 0.6, sofort);
          else P.kamera([-0.17, -0.42, 0.13], [0.0, 0, 0.0], 46, 0.6, sofort);
        } else if (w === 'schau') {
          if (oben) P.kamera([0.05, -0.2, 0.2], [x0(), v0(), 0], 36, 0.6);
          else P.kamera([-0.15, -0.21, 0.05], [x0(), 0, v0()], 38, 0.6);
        } else if (oben)
          // the head bent to the side and down, as one does it to see whether the bit stands square: straight from above the battery hides the cross
          P.kamera([0.24 * kopf, -0.52, 0.52], [0.0, -0.05, 0.16], 44, 0.6, sofort);
        else if (tief) P.kamera([-0.46, -0.2, 0.15], [-0.04, -0.06, 0.01], 44, 0.6, sofort);
        else P.kamera([-0.27, -0.42, 0.16], [0.0, -0.09, 0.0], 48, 0.6, sofort);
        P.kamTakt(dt);
      };
      const stand = () => {
        Z.seite = s;
        Z.ab = oben ? 0.44 : 0.62;
        Z.quer = -0.09;
        Z.schau = ort(x0(), v0(), 0.01);
      };
      // the joint: a board that still stands off a little is drawn up by the screw
      const spalt0 = m && m.l[2] < 0.13 ? 2.6 : 0,
        ruecke = mmS => {
          if (!m || !spalt0) return;
          const d = mmS / 1000;
          verschiebe(id, oben ? [0, 0, d] : [-P.vor[0] * d, -P.vor[1] * d, 0]);
          B.Z.schicke();
          // what one works on moves with the board
          const q = ort(0, 0, d);
          for (const g of [lochG, ...KR]) g.position.set(g === lochG ? x0() : 0, q[2], -q[1]);
          if (g0) g0();
        };
      let g0 = null;
      if (a.art === 'bohren') {
        let BO = R.bohrer();
        starte = () => {
          BO = R.bohrer();
          S.lx = S.lv = 0;
          S.tipp = 0.03;
          S.u0 = null;
          lochG.visible = false;
          ph('ansetzen');
        };
        haende = dt => {
          stand();
          Z.werk = 'vorbohrer';
          Z.spitze = ort(x0(), v0(), 0);
          Z.tipp = S.tipp;
          P.figur('selbst-maschine', [0, 0, 0], dt);
        };
        let motor = null;
        const aus = () => {
          if (motor) motor.aus();
          motor = null;
        };
        S.aus = aus;
        TAKT = {
          // the point of the bit follows the pointer; near the cross it finds it
          ansetzen(dt) {
            const q = nah(aufFlaeche()),
              x = clamp(q[0], -0.05, 0.05),
              v = clamp(q[1], -0.05, 0.05),
              k = Math.min(1, dt * 13);
            S.lx += (x - S.lx) * k;
            S.lv += (v - S.lv) * k;
            if (Math.hypot(S.lx, S.lv) < 0.004) {
              S.lx *= 1 - Math.min(1, dt * 14);
              S.lv *= 1 - Math.min(1, dt * 14);
            }
            wackel(dt, 0.5);
            Z.kipp = [W.x * RAD, W.y * RAD];
            S.tipp = 0.018;
            if (S.frisch) {
              S.u0 = [P.zeig[0], P.zeig[1]];
              if (U.lauf) motor = U.lauf('bohrer', P.welt([0, 0, 0]));
              lochG.position.set(...(q => [q[0], q[2], -q[1]])(ort(S.lx, S.lv)));
              if (!oben) lochG.rotation.x = Math.PI / 2;
              ph('bohren');
            }
          },
          // held: it turns and sinks in. The mouse holds the machine square – the unrest of the hand works against it
          bohren(dt) {
            const gas = S.an ? 1 : 0;
            wackel(dt, 1.5 + 1.2 * BO.dreh);
            const kx = (P.zeig[0] - S.u0[0]) * 34 + W.x * 3.2,
              ky = (P.zeig[1] - S.u0[1]) * 26 + W.y * 2.6;
            Z.kipp = [clamp(kx, -16, 16) * RAD, clamp(ky, -16, 16) * RAD];
            Z.dreht = BO.dreh;
            const t0 = BO.tief;
            BO.takt(dt, gas, clamp(kx, -16, 16), clamp(ky, -16, 16));
            S.tipp = misch(0.001, -0.072, BO.tief);
            if (motor) {
              motor.vol(BO.dreh);
              motor.tempo(0.5 + 0.6 * BO.dreh - 0.12 * BO.tief);
            }
            if (BO.tief > 0.02) lochG.visible = true;
            S.staub = (S.staub || 0) + (BO.tief - t0) * 90;
            if (S.staub > 1) {
              const n = Math.floor(S.staub);
              S.staub -= n;
              SP.wirf(ort(S.lx, S.lv, 0.003), oben ? [0, 0, 0.35] : [0, -0.35, 0.05], n);
            }
            S.hinweis =
              Math.hypot(kx, ky) > 7 && BO.dreh > 0.2
                ? 'Die Maschine kippt. Der Winkel daneben zeigt, wo senkrecht ist.'
                : '';
            if (BO.fertig) {
              aus();
              Z.dreht = 0;
              S.hinweis = '';
              ph('heraus');
            }
          },
          heraus(dt) {
            S.tipp = misch(-0.072, 0.09, glatt(S.t / 0.7));
            wackel(dt, 0.4);
            if (S.t > 0.7) {
              wg.visible = false;
              ph('schau');
            }
          },
          schau() {
            S.tipp = 0.09 + 0.27 * glatt(S.t * 1.4); // (out of the picture: one looks at the hole)
            if (S.t > 0.5 && !S.fertig)
              S.fertig = {
                art: 'bohren',
                e: { winkel: BO.winkel(), daneben: Math.round(Math.hypot(S.lx, S.lv) * 1000) },
              };
          },
        };
        HILFE = {
          ansetzen: [
            'Vorbohren',
            'Die Spitze genau auf das Kreuz',
            FINGER() ? 'Loslassen setzt sie an' : 'Halten bohrt',
          ],
          bohren: ['Vorbohren', 'Maschine senkrecht halten, wie der Winkel daneben', 'Halten, bis sie durch ist'],
        };
        S.bohrer = () => BO;
      } else if (a.art === 'schrauben') {
        let SC = R.schraube();
        const gr = new THREE.Group(),
          LAENGE = 0.07,
          sch = mesh(new THREE.CylinderGeometry(0.0021, 0.0021, 1, 8).translate(0, 0.5, 0), stahl, gr),
          ko = mesh(new THREE.CylinderGeometry(0.0052, 0.0024, 0.0036, 16).translate(0, -0.0018, 0), stahl, gr),
          stern = mesh(new THREE.CircleGeometry(0.0026, 6).rotateX(-Math.PI / 2).translate(0, 0.0002, 0), dunkel, gr);
        // threads: a dozen fine rings that seem to climb while it turns
        const RI = [];
        for (let k = 0; k < 12; k++)
          RI.push(mesh(new THREE.TorusGeometry(0.0024, 0.00035, 5, 12).rotateX(Math.PI / 2), stahl, gr));
        P.G.add(gr);
        const gebohrt = o.gebohrt !== false,
          // sunk too far: the wood is pressed in round the head
          krater = mesh(
            new THREE.RingGeometry(0.0051, 0.0066, 22).rotateX(-Math.PI / 2).translate(0, 0.0003, 0),
            U.mat({ color: 0x4d3018, roughness: 1 })
          );
        krater.visible = false;
        g0 = () => {
          // how far the head stands out of the wood
          const h = misch(LAENGE - 0.012, 0.0008, SC.tief) - SC.senk / 1000,
            // (sunk it stays in sight: a countersunk head fills its hole up to the upper side)
            q = ort(x0(), v0(), Math.max(0.0004, h) + SC.spalt / 1000);
          gr.position.set(q[0], q[2], -q[1]);
          if (SC.tief >= 1) lochG.visible = false;
          krater.visible = SC.senk > 0.9;
          if (krater.visible) {
            krater.position.copy(gr.position);
            if (!oben) krater.rotation.x = Math.PI / 2;
            krater.scale.setScalar(1 + Math.min(0.5, SC.senk * 0.09));
          }
          if (!oben) gr.rotation.x = Math.PI / 2;
          gr.rotation.order = 'XYZ';
          ko.position.y = 0;
          stern.position.y = 0;
          const l = Math.max(0.0004, h - 0.003);
          sch.scale.y = l;
          sch.position.y = -0.003 - l;
          RI.forEach((e, k) => {
            const y = ((k + SC.um * 0.9) % 12) / 12;
            e.position.y = -0.004 - y * Math.max(0, h - 0.006);
            e.visible = h > 0.012;
          });
          ko.rotation.y = stern.rotation.y = -SC.um * Math.PI * 2;
          S.hoch = Math.max(0.0004, h) + SC.spalt / 1000;
        };
        starte = art => {
          SC = R.schraube({ spalt: spalt0 || 0.4, gebohrt: art === 'dick' ? true : gebohrt });
          S.lx = S.lv = 0;
          S.u0 = null;
          S.ruhe = 0;
          sch.scale.x = sch.scale.z = ko.scale.x = ko.scale.z = art === 'dick' ? 1.25 : 1;
          lochG.visible = true;
          for (const e of KR) e.visible = false;
          ruecke(SC.spalt);
          g0();
          ph('schrauben');
        };
        haende = dt => {
          stand();
          Z.werk = 'akkuschrauber';
          Z.spitze = ort(x0(), v0(), 0);
          Z.tipp = S.hoch + (S.ph === 'schau' ? 0.36 * glatt(S.t * 1.4) : 0.0004);
          P.figur('selbst-schrauber', [0, 0, 0], dt);
        };
        let motor = null;
        S.aus = () => {
          if (motor) motor.aus();
          motor = null;
        };
        TAKT = {
          schrauben(dt) {
            if (S.u0 === null) S.u0 = [P.zeig[0], P.zeig[1]];
            const d0 = SC.dreh;
            wackel(dt, 1 + SC.dreh);
            const kx = (P.zeig[0] - S.u0[0]) * 30 + W.x * 2,
              ky = (P.zeig[1] - S.u0[1]) * 24 + W.y * 2;
            Z.kipp = [clamp(kx, -14, 14) * RAD, clamp(ky, -14, 14) * RAD];
            const sp = SC.spalt;
            SC.takt(dt, S.an ? 1 : 0, Math.hypot(kx, ky));
            Z.dreht = SC.dreh * (1 + 2 * Math.max(0, SC.moment - 0.8));
            if (S.an && !motor && U.lauf) motor = U.lauf('schrauber', P.welt([0, 0, 0]));
            if (motor) {
              motor.vol(SC.dreh);
              motor.tempo((0.45 + 0.75 * SC.dreh) * (1.12 - 0.42 * Math.min(1.1, SC.moment)));
            }
            if (sp !== SC.spalt) ruecke(SC.spalt);
            g0();
            if (sp > 0.02 && SC.spalt <= 0.02 && spalt0) ton('klack', [0, 0, 0], { laut: 0.9 });
            S.hinweis =
              SC.sitzt() && SC.senk > 0.7 && S.an
                ? 'Loslassen: Der Kopf ist bündig.'
                : SC.moment > 0.5 && SC.tief < 1 && !gebohrt
                  ? 'Es knackt: Ohne Loch spaltet das Holz.'
                  : '';
            S.ruhe = SC.dreh < 0.05 && d0 < 0.05 ? S.ruhe + dt : 0;
            if (SC.ueber || (SC.sitzt() && !S.an && S.ruhe > 0.25)) {
              S.aus();
              Z.dreht = 0;
              ph('schau');
            }
          },
          schau() {
            if (S.t > 0.9 && !S.fertig)
              S.fertig = {
                art: 'schrauben',
                e: {
                  spalt: Math.round(SC.spalt * 10) / 10,
                  senk: Math.round(SC.senk * 10) / 10,
                  ueber: SC.ueber,
                  platzt: Math.round(SC.platzt * 100) / 100,
                },
              };
          },
        };
        HILFE = {
          schrauben: [
            'Schrauben',
            spalt0 ? 'Der Kopf zieht das Brett heran' : 'Bis der Kopf bündig sitzt',
            'Halten schraubt, rechtzeitig loslassen',
          ],
        };
        S.schraube = () => SC;
      } else {
        let NA = R.nagel();
        const gr = new THREE.Group(),
          LANG = 0.055,
          sch = mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 1, 8).translate(0, 0.5, 0), stahl, gr),
          ko = mesh(new THREE.CylinderGeometry(0.0043, 0.0041, 0.0016, 16), stahl, gr);
        P.G.add(gr);
        const delle = mesh(
          new THREE.RingGeometry(0.0045, 0.0125, 24, 1).rotateX(-Math.PI / 2).translate(0.004, 0.0004, 0.002),
          U.mat({ color: 0xa57c4c, roughness: 0.9, transparent: true, opacity: 0.55 })
        );
        delle.visible = false;
        const hoch = (S.kopfHoch = () => misch(LANG, 0.0008, NA.tief));
        g0 = () => {
          const h = hoch(),
            w = NA.krumm * RAD * (1 - NA.tief * 0.7);
          legeAuf(gr, 0, 0, 0);
          sch.scale.y = h;
          // bent: it leans over to where the hammer slipped
          gr.children.forEach(e => (e.rotation.z = -w * (S.seitK || 1)));
          ko.position.set(Math.sin(w) * h * (S.seitK || 1), Math.cos(w) * h, 0);
        };
        starte = () => {
          NA = R.nagel();
          S.hub = 0.15;
          S.zx = S.zv = 0;
          S.halt = 0;
          S.schlagT = -1;
          delle.visible = false;
          for (const e of KR) e.visible = false;
          g0();
          ph('nageln');
        };
        const HN = oben
          ? { p: [0, 0, 0], f: [0.55, 0.7, -0.45], t: [-0.2, -0.3, 0.93], h: 'spitz', r: 0, kneif: true }
          : { p: [0, 0, 0], f: [0.62, 0.78, 0.05], t: [-0.05, 0, 1], h: 'spitz', r: 0, kneif: true };
        const HW = oben
          ? flachAuf({ p: [], f: [], fl: [] }, [-0.17, 0.02, 0], [0, 0, -1], [0.3, 0.95, 0], 'greifend')
          : flachAuf({ p: [], f: [], fl: [] }, [-0.2, 0, -0.05], [0, 1, 0], [0.98, 0, 0.2]);
        S.hn = HN;
        haende = dt => {
          stand();
          Z.quer = -0.1;
          Z.ab = oben ? 0.5 : 0.52;
          Z.hub = S.hub;
          Z.spitze = ort(S.zx, S.zv, hoch() + 0.001);
          const erst = NA.schlaege === 0;
          HN.p = ort(-0.003, 0, 0.028);
          S.lh = clamp((S.lh === undefined ? 0 : S.lh) + (erst ? -1 : 1) * dt * 3, 0, 1);
          Z.links = S.lh < 0.5 ? HN : HW;
          P.figur('selbst-hammer', [0, 0, 0], dt);
        };
        TAKT = {
          // held: the hammer is drawn back; let go: it strikes where the pointer is
          nageln(dt) {
            const q = nah(aufFlaeche(hoch())),
              x = clamp(q[0], -0.04, 0.04),
              v = clamp(q[1], -0.04, 0.04);
            if (S.schlagT < 0) {
              S.zx += (x - S.zx) * Math.min(1, dt * 12);
              S.zv += (v - S.zv) * Math.min(1, dt * 12);
              // the eye leads the hand: near the head it finds it
              if (Math.hypot(S.zx, S.zv) < 0.0045) {
                S.zx *= 1 - Math.min(1, dt * 9);
                S.zv *= 1 - Math.min(1, dt * 9);
              }
              if (S.an) S.halt += dt;
              const ziel = S.an ? 0.25 + 0.75 * glatt(S.halt / 0.6) : 0.16;
              S.hub += (ziel - S.hub) * Math.min(1, dt * 12);
              if (S.los) {
                S.kraft = clamp(0.3 + S.halt / 0.75, 0.3, 1);
                S.schlagT = 0;
                S.hub0 = S.hub;
                S.halt = 0;
              }
            } else {
              S.schlagT += dt;
              const T0 = 0.11;
              S.hub = S.schlagT < T0 ? S.hub0 * (1 - (S.schlagT / T0) ** 2) : 0.16 * glatt((S.schlagT - T0) / 0.25);
              if (S.schlagT >= T0 && !S.traf) {
                S.traf = true;
                S.seitK = S.zx < 0 ? -1 : 1;
                const n0 = NA.schlaege;
                NA.schlag(S.kraft, Math.hypot(S.zx, S.zv) * 1000);
                if (NA.schlaege > n0)
                  ton(NA.letzter === 'holz' ? 'schlag' : 'nagel', [0, 0, 0], { p: NA.tief, laut: 0.5 + 0.5 * S.kraft });
                delle.visible = NA.delle > 0.3;
                if (delle.visible) legeAuf(delle, S.zx * 0.6, S.zv * 0.6);
                g0();
              }
              if (S.schlagT > 0.34) {
                S.schlagT = -1;
                S.traf = false;
                if (NA.fertig || NA.krumm >= 28) ph('schau');
              }
            }
            S.hinweis =
              NA.schlaege === 1 && NA.letzter === 'gut'
                ? 'Er steckt. Finger weg, jetzt kräftig.'
                : NA.letzter === 'schief'
                  ? 'Er wird krumm: genau auf den Kopf.'
                  : NA.letzter === 'holz'
                    ? 'Daneben. Der Blick bleibt auf dem Nagelkopf.'
                    : '';
          },
          schau() {
            S.hub += (0.25 - S.hub) * 0.1;
            S.hinweis = '';
            if (S.t > 0.6 && !S.fertig)
              S.fertig = {
                art: 'nageln',
                e: { schlaege: NA.schlaege, krumm: Math.round(NA.krumm), delle: NA.delle, tief: NA.tief },
              };
          },
        };
        HILFE = {
          nageln: [
            'Nageln',
            'Auf den Nagelkopf zielen. Erst sacht, dann drei kräftige Schläge',
            'Halten holt aus, loslassen schlägt',
          ],
        };
        S.nagel = () => NA;
      }
      S.oben = oben;
      const alt = K.takt;
      K.takt = dt => {
        const q = alt(dt);
        return SP.takt(dt, oben ? 0 : -1.2) || q;
      };
    }
    const K = {
      P: null,
      S,
      H: null,
      art: 'bau',
      name: a.name || '',
      get fertig() {
        return S.fertig;
      },
      get hilfe() {
        const q = HILFE[S.ph];
        HI.kopf = q ? q[0] : '';
        HI.text = q ? q[1] : '';
        HI.taste = q ? q[2] : '';
        HI.warn = S.hinweis;
        HI.sagt = !!LAST; // (words of the one at the other end)
        return HI;
      },
      get weit() {
        return S.fertig ? 1 : clamp(S.t / 8, 0, 0.95);
      },
      beginne(art, wie) {
        S.fertig = null;
        S.hinweis = '';
        S.gelegt = S.zwei = false;
        S.nah = S.zahl = 0;
        starte(wie);
        sicht(0, !P.K.da);
      },
      zeiger(u, v) {
        P.zeig[0] = u;
        P.zeig[1] = v;
      },
      taste(unten) {
        if (unten && !S.an) S.frisch = true;
        if (!unten && S.an) S.los = true;
        S.an = !!unten;
      },
      takt(dt) {
        dt = Math.min(Math.max(dt, 0), 0.1);
        if (!K.wartet) S.t += dt; // (nothing begins before the eyes are there)
        const p0 = S.ph;
        if (TAKT[S.ph] && !S.fertig) TAKT[S.ph](dt);
        if (S.ph === p0) S.frisch = S.los = false;
        sicht(dt);
        haende(dt);
        P.G.updateMatrixWorld(true);
        U.dirty(false);
        return false;
      },
      get kam() {
        return P.kamWelt();
      },
      still: () => S.aus && S.aus(),
      ende() {
        K.still();
        if (S.zweiter) S.zweiter.nurGruppe();
        for (const e of S.streben) e.removeFromParent();
        P.weg();
        for (const e of eigen) e.weg ? e.weg() : e.dispose();
        if (o.zuFuss) legZurueck();
        else B.S.teile.clear();
        U.dirty(true);
      },
    };
    if (a.art === 'waage') machWaage();
    else if (LAST) machBalken();
    else machLoch();
    U.dirty(true);
    return K;
  }
  GGSKERN.stelle = stelle;
  GGSKERN.kann = (art, B, i, a) => KANN.has(art) && (!B || passt(B, i, a));
  return { stelle, passt, wofuer, balken, KANN, unter, vonWo, fertigerStand, belegt };
})();
if (typeof window !== 'undefined') window.GGSBAU = GGSBAU;

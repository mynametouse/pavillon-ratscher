// ===================== V28c, V29: the two who carry the glued block into the saw (GGFZWEI) =====================
// The people of the building film (gg/gg_hand.js) at the saw of „Vom Block zum Brett“. fert/fert_heben.js says where they are and what they do; files, light and shadow
// come from gg/gg_schau.js. Their hands go round two long edges of the block, the body follows them down and up; one of them kneels at the clamps. Before that they draw the
// press tight, one in front and one behind, both at the same beam (V29b).
//   GGFZWEI.hol()                 loads them (as soon as the story opens)        .da()  both can be seen
//   GGFZWEI.kanten(block, o)      once per story: the two edges to take hold of   (o as in FHEBEN, griffe: [x, y, z] the clamps' handles, y: so far beside the middle)
//   GGFZWEI.bild(w, s, o, G, dt)  one picture at second s of their way w (null: they are not there), G: the frame → true: they are at work
//   GGFZWEI.schluessel(k, l, h)   once per wrench: what of it is held (its handle runs along its own −x, l to the middle of the grip, h high)
//   GGFZWEI.zwinge(k)             the same for the handle of a clamp
//   GGFZWEI.presse(q, G, dt)      at the press: q = { x, y: the beam's two nuts at ±y, z: of the handles, keys: [in front, behind], da: [seen, seen], geht }
//   GGFZWEI.arbeit(G, L, dt)      at a machine: L[i] = null or { x, y, az (degrees against G's +y), an: [x, y, z] what he looks at, e: what he holds, pkt } → true: seen
//                                 tut: 'holen' | 'setzen': he bends for e, low as it is, his feet stay; 'wartet': stands; else he walks as it is said. eilt: a time lapse
//                                 nach(f): once his pose of this picture is worked out (what he wears on his head)
//                                 hand: { L, R } free hands, each null or { p, f, n, art, r, oben } in the frame of G (gg/gg_hand.js F.frei): the body bends after them, he stands or walks
//   GGFZWEI.sonst(f)              V65: whom a step does without: f(i) → { G: its frame, x, y, z, az, an } on his way in or out, or null: he is not there (gg/gg_fertigung_block.js)
//   GGFZWEI.wo(i)                 where the one (0) or the other (1) stands by now: [x, y, z, heading] of the site
//   GGFZWEI.figur(i)              the figure itself (V65: what he wears hangs on it), or null
//   GGFZWEI.neu()                 the story has jumped: at the next picture they stand there afresh
//   GGFZWEI.aus()                 gone, nothing in the hands
import * as THREE from 'three';
import { FHEBEN } from '../fert/fert_heben.js';
export const GGFZWEI = (() => {
  const WER = ['falko', 'christoph'],
    D2R = Math.PI / 180,
    V3 = THREE.Vector3;
  // (the building film has them while it runs)
  const leute = () => {
    const Q = window.GGSCHAU;
    return Q && Q.wer && !Q.an ? WER.map(w => Q.wer(w)) : [];
  };
  // (from now on they belong to this scene: nobody stands about in the garden meanwhile)
  const hol = () => {
    for (const f of leute()) if (f) f.g.visible = false;
  };
  const da = () => {
    const L = leute();
    return L.length === 2 && L.every(f => f && f.da());
  };
  let K = null, // the two edges
    an = false;
  function kanten(block, o) {
    // (the frame of the block, gg/gg_fertigung_block.js: x along the panels' breadth, y up the grain, z against the way from panel to panel)
    K = [1, -1].map(v => {
      const e = new THREE.Object3D();
      // a bar in the wood along the edge, as gg_hand.js reads a part: middle, axes (long, second, thin), halves – so thick that the palm lies on the wood and
      // the fingers go hooked under it
      const h = 0.043;
      e.position.set(-(o.t / 2 - h), o.l / 2, -v * (o.w / 2 - h));
      e.userData.ghBox = {
        c: new V3(),
        a: [new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0)],
        h: [o.l / 2 - 0.02, h, h],
      };
      block.add(e);
      return { e, pkt: { l: [0, 0, 0], r: [0, 0, 0], lokal: true } };
    });
  }
  const _p = new V3();
  const ORT = [0, 1].map(() => ({ p: [0, 0, 0, 0], an: [0, 0, 0], n: [0, 0], zu: [0, 0, 0], o: {}, k: {} }));
  function bild(weg, s, o, G, dt) {
    if (s === null || !K) {
      if (an) aus();
      return false;
    }
    const L = leute();
    if (L.length < 2 || !L.every(f => f && f.da())) return false;
    an = true;
    const dreh = G.rotation.y / D2R,
      hin = (x, y, z, out) => {
        _p.set(x, z, -y);
        G.localToWorld(_p);
        out[0] = _p.x;
        out[1] = -_p.z;
        out[2] = _p.y;
        return out;
      },
      W = L.map((f, i) => FHEBEN.wer(weg, i, s, o)),
      B = FHEBEN.block(weg, s, o),
      hoch = FHEBEN.griff(B.fuss, B.h);
    // the one in front has the lower end at his left, the one behind at his right
    for (const [i, q] of K.entries()) {
      q.pkt.l[1] = hoch[i] - o.l / 2;
      q.pkt.r[1] = hoch[1 - i] - o.l / 2;
    }
    for (const [i, f] of L.entries()) {
      const w = W[i],
        a = W[1 - i],
        Q = ORT[i],
        neu = !f.g.visible;
      f.g.visible = w.tut !== 'fort';
      f.spur = false;
      if (!f.g.visible) {
        f.traegt(null);
        continue;
      }
      hin(w.x, w.y, 0, Q.p);
      const az = w.az === null ? null : w.az - dreh;
      f.traegt(w.hand ? K[i].e : null, w.hand ? K[i].pkt : null);
      if (w.tut === 'spannt') {
        // on his knees at the end of the rails, a handle in either hand
        f.stelle(Q.p[0], Q.p[1], Q.p[2], az);
        hin(o.griffe[0], w.y, o.griffe[2], Q.an);
        hin(o.griffe[0] - 1, w.y, 0, Q.zu);
        Q.n[0] = Q.zu[0] - Q.an[0];
        Q.n[1] = Q.zu[1] - Q.an[1];
        f.griff('zwingen', Object.assign(Q.k, { an: Q.an, n: Q.n, weit: o.griffe[1], dauer: w.dauer, boden: Q.p[2] }), w.t); // prettier-ignore
      } else if (w.tut === 'wartet') {
        f.stelle(Q.p[0], Q.p[1], Q.p[2], az);
        // (he looks at what comes: the block being rolled, the board)
        hin(weg === 'rest' ? o.saege[0] : B.p[0], 0, weg === 'rest' ? o.brett : B.p[2], Q.an);
        f.ruhe(Q.an);
      } else if (w.tut === 'holen' || w.tut === 'setzen') {
        f.stelle(Q.p[0], Q.p[1], Q.p[2], az);
        // (he stays where he stands: the place he looks at is just as far away as the grip wants it)
        const d = w.tut === 'holen' ? 0.48 : 0.55,
          v = i ? 1 : -1;
        hin(w.x, w.y + v * d, B.fuss + (B.kipp ? (hoch[0] + hoch[1]) / 2 : 0), Q.an);
        hin(w.x, w.y + v, 0, Q.zu);
        Q.n[0] = Q.p[0] - Q.zu[0];
        Q.n[1] = Q.p[1] - Q.zu[1];
        hin(a.x, a.y, L[1 - i].person.h * 0.93, Q.zu);
        f.griff(w.tut, Object.assign(Q.o, { an: Q.an, n: Q.n, zu: Q.zu, teil: 'block', dauer: w.dauer, boden: Q.p[2] }), w.t); // prettier-ignore
      } else {
        Q.p[3] = az === null ? undefined : az;
        // (which hand takes which end is settled as he takes it: he has to face the right way by then)
        if (neu) f.stelle(Q.p[0], Q.p[1], Q.p[2], Q.p[3]);
        f.geh(Q.p, dt);
      }
      f.takt(dt);
    }
    return true;
  }
  // ---- at the press ----
  const HALB = 0.17, // so far beside the nut: the wrench lies before his chest
    AB = 0.5; // … and so far from it
  function schluessel(k, l, h) {
    k.userData.ghBox = {
      c: new V3(-l / 2, h, 0),
      a: [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)],
      h: [l / 2 + 0.08, 0.017, 0.017],
    };
    k.userData.pkt = { l: [-0.03, h, 0], r: [-l, h, 0], lokal: true, oben: true };
  }
  // a clamp instead of a wrench: one hand round the wooden handle of its spindle (the zero of k), the other on its jaw. One stands right before it
  function zwinge(k) {
    k.userData.ghBox = {
      c: new V3(0, 0, 0),
      a: [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)],
      h: [0.016, 0.055, 0.016],
    };
    k.userData.pkt = { l: [0.05, -0.12, 0.03], r: [0, 0, 0], lokal: true, oben: true };
    k.userData.halb = 0.02;
  }
  function presse(q, G, dt) {
    const L = leute();
    if (L.length < 2 || !L.every(f => f && f.da())) return false;
    an = true;
    const dreh = G.rotation.y / D2R;
    for (const [i, f] of L.entries()) {
      const v = i ? -1 : 1, // in front or behind; his right is −x in front, +x behind
        Q = ORT[i],
        key = q.keys[i],
        neu = !f.g.visible;
      f.g.visible = q.da[i];
      f.spur = false;
      if (!f.g.visible) {
        f.traegt(null);
        continue;
      }
      _p.set(q.x - v * (key.userData.halb ?? HALB), 0, -v * (q.y + AB));
      G.localToWorld(_p);
      Q.p[0] = _p.x;
      Q.p[1] = -_p.z;
      Q.p[2] = _p.y;
      Q.p[3] = (i ? 0 : 180) - dreh;
      f.traegt(key, key.userData.pkt);
      if (q.geht && !neu) f.geh(Q.p, dt);
      else {
        f.stelle(Q.p[0], Q.p[1], Q.p[2], Q.p[3]);
        _p.set(q.x - v * 0.08, q.z, -v * q.y);
        G.localToWorld(_p);
        Q.an[0] = _p.x;
        Q.an[1] = -_p.z;
        Q.an[2] = _p.y;
        f.ruhe(Q.an);
      }
      f.takt(dt);
    }
    return true;
  }
  // ---- at a machine: each stands or steps where it is said, his hands on e as long as it is within reach ----
  const welt = out => {
    out[0] = _p.x;
    out[1] = -_p.z;
    out[2] = _p.y;
    return out;
  };
  const _r = new V3();
  // V39: free hands, from the frame of G into the site's
  const HD = [0, 1].map(() => ({
    L: null,
    R: null,
    an: null,
    hL: { p: [0, 0, 0] },
    hR: { p: [0, 0, 0] },
    a: [0, 0, 0],
  }));
  const richtung = (G, v, out) => {
    _r.set(v[0], v[2], -v[1]).transformDirection(G.matrixWorld);
    out[0] = _r.x;
    out[1] = -_r.z;
    out[2] = _r.y;
    return out;
  };
  function haende(G, i, q) {
    const o = HD[i];
    for (const sd of ['L', 'R']) {
      const h = q.hand[sd],
        z = o['h' + sd];
      o[sd] = h ? z : null;
      if (!h) continue;
      G.localToWorld(_p.set(h.p[0], h.p[2], -h.p[1]));
      welt(z.p);
      z.f = h.f ? richtung(G, h.f, z.f0 || (z.f0 = [0, 0, 0])) : null;
      z.n = h.n ? richtung(G, h.n, z.n0 || (z.n0 = [0, 0, 0])) : null;
      z.art = h.art;
      z.r = h.r;
      z.oben = !!h.oben;
      z.schnell = q.eilt ? 0.5 : 1;
    }
    if (q.an) G.localToWorld(_p.set(q.an[0], q.an[2], -q.an[1]));
    o.an = q.an ? welt(o.a) : null;
    return o;
  }
  let unterwegs = null;
  const sonst = f => (unterwegs = f);
  function arbeit(G0, L2, dt) {
    const L = leute();
    if (L.length < 2 || !L.every(f => f && f.da())) return false;
    an = true;
    for (const [i, f] of L.entries()) {
      const q = L2[i] || (unterwegs && unterwegs(i)),
        G = (q && q.G) || G0,
        Q = ORT[i],
        neu = !f.g.visible;
      f.g.visible = !!q;
      f.spur = false;
      if (!q) {
        f.traegt(null);
        continue;
      }
      // the heading of the frame's +y
      _r.set(0, 0, -1).transformDirection(G.matrixWorld);
      const nord = Math.atan2(_r.x, -_r.z) / D2R;
      G.localToWorld(_p.set(q.x, q.z || 0, -q.y));
      Q.p[0] = _p.x;
      Q.p[1] = -_p.z;
      Q.p[2] = _p.y;
      Q.p[3] = q.az == null ? undefined : q.az + nord; // (none: he looks where he goes)
      f.traegt(q.e || null, q.pkt || null);
      if (q.tut) {
        f.stelle(Q.p[0], Q.p[1], Q.p[2], Q.p[3]);
        if (q.tut === 'wartet') {
          G.localToWorld(_p.set(q.an[0], q.an[2], -q.an[1]));
          f.ruhe(welt(Q.an));
        } else {
          // (as in bild(): the place he works at lies before him, so far away as the grip wants it)
          const a = q.az * D2R,
            d = q.tut === 'holen' ? 0.48 : 0.55,
            hoch = q.e ? q.e.position.y : 0.8;
          if (Q.tut !== q.tut) Q.hoch = hoch;
          G.localToWorld(_p.set(q.x + d * Math.sin(a), Q.hoch, -(q.y + d * Math.cos(a))));
          welt(Q.an);
          G.localToWorld(_p.set(q.x - Math.sin(a), 0, -(q.y - Math.cos(a))));
          Q.n[0] = _p.x - Q.p[0];
          Q.n[1] = -_p.z - Q.p[1];
          Q.t = Q.tut === q.tut ? Q.t + dt : 0;
          f.griff(q.tut, Object.assign(Q.o, { an: Q.an, n: Q.n, zu: null, teil: 'block', dauer: 1, boden: Q.p[2], film: q.eilt ? 0.5 : 0 }), Q.t); // prettier-ignore
        }
        Q.tut = q.tut;
        f.takt(dt);
        continue;
      }
      if (neu || !(dt > 0)) f.stelle(Q.p[0], Q.p[1], Q.p[2], Q.p[3]);
      else f.geh(Q.p, dt);
      if (q.hand) f.frei(haende(G, i, q));
      else if (!q.e && q.an) {
        G.localToWorld(_p.set(q.an[0], q.an[2], -q.an[1]));
        Q.an[0] = _p.x;
        Q.an[1] = -_p.z;
        Q.an[2] = _p.y;
        f.ruhe(Q.an);
      }
      f.takt(dt);
      if (q.nach) q.nach(f); // V50: what he wears goes where his head is by now
    }
    return true;
  }
  const wo = i => ORT[i].p.slice();
  // one has jumped to another moment: they begin there afresh, nothing of what they held before is left
  function neu() {
    for (const f of leute())
      if (f) {
        f.traegt(null);
        f.g.visible = false;
      }
  }
  function aus() {
    an = false;
    if (window.GGFSCHUTZ) window.GGFSCHUTZ.aus(); // (V65: nobody walks home with ear defenders on)
    for (const f of leute()) {
      if (!f) continue;
      f.traegt(null);
      f.g.visible = false;
      f.spur = true;
    }
  }
  return {
    hol,
    da,
    kanten,
    bild,
    schluessel,
    zwinge,
    presse,
    arbeit,
    sonst,
    figur: i => leute()[i] || null,
    wo,
    neu,
    aus,
    WER,
    get an() {
      return an;
    },
  };
})();
if (typeof window !== 'undefined') window.GGFZWEI = GGFZWEI;

// ===================== V28c: the two who carry the glued block into the saw (GGFZWEI) =====================
// The people of the building film (gg/gg_hand.js) in the yard of „Vom Block zum Brett“. fert/fert_heben.js says where they are and what they do; files, light
// and shadow come from gg/gg_schau.js. Their hands go round the two long lower edges of the block, the body follows them down and up.
//   GGFZWEI.hol()              loads them (as soon as the story opens)        .da()  both can be seen
//   GGFZWEI.kanten(block, o)   once per yard: the two edges to take hold of   (o as in FHEBEN)
//   GGFZWEI.bild(s, o, G, dt)  one picture at second s of the lifting (null: they are not there), G: the yard → true: they are at work
//   GGFZWEI.aus()              gone, nothing in the hands
import * as THREE from 'three';
import { FHEBEN } from '../fert/fert_heben.js';
import { MODSAEGE } from '../werk/mod_saege.js';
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
  const KEIL = MODSAEGE.BANK + 0.076; // the top of the wedge when it is in
  let K = null, // the two edges
    an = false;
  function kanten(block, o) {
    K = [1, -1].map(v => {
      const e = new THREE.Object3D();
      // a bar in the wood along the edge, as gg_hand.js reads a part: middle, axes (long, second, thin), halves – so thick that the palm lies on the wood and
      // the fingers go hooked under it
      const h = 0.043;
      e.position.set(v * (o.w / 2 - h), o.l / 2, o.t / 2 - h);
      e.userData.ghBox = {
        c: new V3(),
        a: [new V3(0, 1, 0), new V3(1, 0, 0), new V3(0, 0, 1)],
        h: [o.l / 2 - 0.02, h, h],
      };
      block.add(e);
      const g = FHEBEN.GRIFF * v;
      return { e, pkt: { l: [0, g, 0], r: [0, -g, 0], lokal: true } };
    });
  }
  const _p = new V3();
  const ORT = [0, 1].map(() => ({ p: [0, 0, 0, 0], an: [0, 0, 0], n: [0, 0], zu: [0, 0, 0], o: {}, k: {} }));
  function bild(s, o, G, dt) {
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
      W = L.map((f, i) => FHEBEN.wer(i, s, o));
    for (const [i, f] of L.entries()) {
      const w = W[i],
        a = W[1 - i],
        Q = ORT[i];
      f.g.visible = w.tut !== 'fort';
      f.spur = false;
      if (!f.g.visible) {
        f.traegt(null);
        continue;
      }
      hin(w.x, w.y, 0, Q.p);
      const az = w.az === null ? null : w.az - dreh;
      f.traegt(w.hand ? K[i].e : null, w.hand ? K[i].pkt : null);
      if (w.tut === 'keilt') {
        // on his knees, the mallet from above on the wedge
        f.stelle(Q.p[0], Q.p[1], Q.p[2], az);
        hin(o.saege[0], o.saege[1] + o.w / 2 + 0.025, KEIL, Q.an);
        hin(o.saege[0], o.saege[1] + o.w / 2 + 1.025, 0, Q.zu);
        Q.n[0] = Q.zu[0] - Q.an[0];
        Q.n[1] = Q.zu[1] - Q.an[1];
        f.griff('klopfen', Object.assign(Q.k, { an: Q.an, n: Q.n, seite: 'oben', dauer: w.dauer, boden: Q.p[2] }), w.t); // prettier-ignore
      } else if (w.tut === 'holen' || w.tut === 'setzen') {
        f.stelle(Q.p[0], Q.p[1], Q.p[2], az);
        // (he stays where he stands: the place he looks at is just as far away as the grip wants it)
        const d = w.tut === 'holen' ? 0.48 : 0.55,
          v = i ? 1 : -1;
        hin(w.x, w.y + v * d, w.tut === 'holen' ? o.tisch[2] - o.t / 2 : o.saege[2] + o.l / 2, Q.an);
        hin(w.x, w.y + v, 0, Q.zu);
        Q.n[0] = Q.p[0] - Q.zu[0];
        Q.n[1] = Q.p[1] - Q.zu[1];
        hin(a.x, a.y, L[1 - i].person.h * 0.93, Q.zu);
        f.griff(w.tut, Object.assign(Q.o, { an: Q.an, n: Q.n, zu: Q.zu, teil: 'block', dauer: w.dauer, boden: Q.p[2] }), w.t); // prettier-ignore
      } else {
        Q.p[3] = az === null ? undefined : az;
        f.geh(Q.p, dt);
      }
      f.takt(dt);
    }
    return true;
  }
  function aus() {
    an = false;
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
    aus,
    WER,
    get an() {
      return an;
    },
  };
})();
if (typeof window !== 'undefined') window.GGFZWEI = GGFZWEI;

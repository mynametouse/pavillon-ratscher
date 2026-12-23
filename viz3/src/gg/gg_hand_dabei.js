// ===================== natur-trupp: the tool comes along in the hand (GGDABEI, only three.js) =====================
// A handle puts its tool at the work from its first moment on, while the body still takes half a second to get there: the drill waited in the air.
// Here it lies in the hand on the way – taken out at the hip –, goes back there with it afterwards, and stays in the hand between two places of
// the same work (gg/gg_schau_buch.js says where: the stretch's `werk`).
//   neu() → X   vor(R, H, K)   before the body is mixed with the picture of before: how the tools lie in the hands, from the handle's own posture
//               nach(K, w, bleibt)   after it: the tool where the hand really is; w how far the way is (0…1), bleibt: it is carried on
//               faust(bleibt)   the fingers stay closed round what is carried · weg() · abstand() → { L, R } metres hand–handle as one sees it (tests; -1: none)
import * as THREE from 'three';
export const GGDABEI = (() => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const _q = new QT(),
    _v = new V3(),
    _u = new V3();
  const WEG = 0.72; // back at the hip: there it is put away
  const fach = () => ({ W: null, sd: '', h: 'greif', j: null, p: new V3(), q: new QT() });
  // the hand that holds it: the one that took its place from the tool, the right one first
  const wer = (H, W) => (H.R.w && H.R.qw === W.g.quaternion ? 'R' : H.L.w && H.L.qw === W.g.quaternion ? 'L' : '');
  function neu() {
    const F = [fach(), fach()];
    let R0 = null;
    // where the hands belong on the first tool: in its frame (z) and in that of the hand (h)
    const M = {
      an: false,
      L: { da: false, z: new V3(), h: new V3() },
      R: { da: false, z: new V3(), h: new V3() },
      aus: { L: -1, R: -1 },
    };
    function merkeMass(R, H, W) {
      for (const sd of ['L', 'R']) {
        const m = M[sd],
          Z = H[sd];
        m.da = !!(W && Z.w && Z.qw === W.g.quaternion);
        if (!m.da) continue;
        m.z.subVectors(Z.P, W.g.position).applyQuaternion(_q.copy(W.g.quaternion).invert());
        // (a handle the arm cannot reach counts as that far away)
        const j = R.hand[sd].H;
        m.h.subVectors(Z.P, j.wp).applyQuaternion(_q.copy(j.wq).invert());
        m.zu = R.mess[sd].d;
      }
    }
    const setze = f => {
      f.W.g.position.copy(f.p).applyQuaternion(f.j.wq).add(f.j.wp);
      f.W.g.quaternion.multiplyQuaternions(f.j.wq, f.q);
      f.W.g.visible = true;
    };
    return {
      vor(R, H, K) {
        R0 = R;
        if (M.an) merkeMass(R, H, K.W);
        for (let i = 0; i < 2; i++) {
          const f = F[i],
            W = i ? K.W2 : K.W;
          if (!W) {
            f.W = null;
            continue;
          }
          const sd = wer(H, W);
          if (f.W !== W) f.sd = '';
          f.W = W;
          // (a hand that is just going round to somewhere else keeps what it held: the tool stands or lies by itself then)
          if (!sd) {
            f.sd = '';
            continue;
          }
          f.sd = sd;
          f.h = H[sd].h;
          f.j = R.hand[sd].H;
          _q.copy(f.j.wq).invert();
          f.p.subVectors(W.g.position, f.j.wp).applyQuaternion(_q);
          f.q.multiplyQuaternions(_q, W.g.quaternion);
        }
      },
      nach(K, w, bleibt) {
        for (const f of F) {
          if (!f.W || !f.sd) continue;
          if (K) {
            if (w < 1) setze(f);
          } else if (bleibt || w < WEG) setze(f);
          else {
            f.W.g.visible = false;
            f.W = null;
          }
        }
      },
      // (the clip of walking opens the hand)
      faust(bleibt) {
        if (R0 && bleibt) for (const f of F) if (f.W && f.sd) R0.finger(f.sd, f.h);
      },
      abstand() {
        const W = F[0].W;
        M.an = true;
        for (const sd of ['L', 'R']) {
          const m = M[sd];
          M.aus[sd] = -1;
          if (!W || !m.da) continue;
          const j = R0.hand[sd].H;
          _v.copy(m.z).applyQuaternion(W.g.quaternion).add(W.g.position);
          _u.copy(m.h).applyQuaternion(j.wq).add(j.wp);
          M.aus[sd] = _v.distanceTo(_u) + m.zu;
        }
        return M.aus;
      },
      weg() {
        for (const f of F) {
          if (f.W) f.W.g.visible = false;
          f.W = null;
        }
      },
      F,
    };
  }
  return { neu };
})();
if (typeof window !== 'undefined') window.GGDABEI = GGDABEI;

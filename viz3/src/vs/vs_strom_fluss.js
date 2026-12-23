// ===================== natur-strom 18: seeing the current run (VSFLUSS) =====================
// Falko, 22.12.2026: „Hier möchte ich verstehen, wie das funktioniert.“ While one measures at the switchboard small beads run along its wires: from the
// modules through the controller to the rail, into the battery, on to the inverter – and on the black wire back, for current only runs in a circle.
// They run as fast as much flows, and turn round at the battery when evening comes. At 230 volts they only swing to and fro. Yellow comes from the
// sun, blue goes into the house – the colours of the display. On the green-yellow wire nothing ever runs.
// One mesh of small balls (one draw call) that lives in the group of the device, only while somebody measures; without the meter the picture is as it is.
//   VSFLUSS.an(L)            L: the living device (gbau/gb_3d.js LIVE) – its ways: L.B.extra.vs.wege (vs/vs_strom_bau.js)
//   VSFLUSS.takt(dt, F)      F: VSJETZT.fluss(…) or null · VSFLUSS.aus()
//   VSFLUSS.laenge(P)        → { P, S: metres to each point, L } · .ort(W, s, out) → the place s metres along it (pure)
//   VSFLUSS.tempo(w)         metres a second for so many watts (pure)
import * as THREE from 'three';
import { markDirty } from '../core/assets.js';
export const VSFLUSS = (() => {
  const LUECKE = 0.042, // metres from bead to bead
    R = 0.0062,
    GELB = 0xffcf4a,
    BLAU = 0x7fd0ff;
  function laenge(P) {
    const S = [0];
    for (let i = 1; i < P.length; i++)
      S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    return { P, S, L: S[S.length - 1] };
  }
  function ort(W, s, out = [0, 0, 0]) {
    const { P, S, L } = W,
      q = Math.max(0, Math.min(L, s));
    let i = 1;
    while (i < S.length - 1 && S[i] < q) i++;
    const t = (q - S[i - 1]) / (S[i] - S[i - 1] || 1);
    for (let k = 0; k < 3; k++) out[k] = P[i - 1][k] + (P[i][k] - P[i - 1][k]) * t;
    return out;
  }
  // (in a wire the electrons creep, their number does not change: more current means faster – here so fast that one sees it)
  const tempo = w => (Math.abs(w) < 3 ? 0 : Math.sign(w) * (0.03 + 0.3 * Math.sqrt(Math.min(1, Math.abs(w) / 2000))));
  let A = null, // { L, m, W: [{ f, … laenge, n, von, x }] }
    t = 0;
  const M4 = new THREE.Matrix4(),
    C = new THREE.Color(),
    o = [0, 0, 0];
  function an(L) {
    aus();
    const w = L && L.B.extra && L.B.extra.vs && L.B.extra.vs.wege;
    if (!w) return false;
    let n = 0;
    const W = w.map(q => {
      const l = laenge(q.P),
        e = Object.assign(
          {
            f: q.f,
            g: ((q.r || 0.004) + 0.0026) / R,
            n: Math.max(1, Math.round(l.L / LUECKE)),
            von: n,
            x: 0,
            farbe: -1,
            zeigt: false,
          },
          l
        );
      n += e.n;
      return e;
    });
    const g = new THREE.IcosahedronGeometry(R, 1),
      m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    m.frustumCulled = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    M4.makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) {
      m.setMatrixAt(i, M4);
      m.setColorAt(i, C.setHex(GELB));
    }
    L.group.add(m);
    A = { L, m, W };
    t = 0;
    markDirty();
    return true;
  }
  function takt(dt, F) {
    if (!A) return;
    t += dt;
    let neu = false,
      bunt = false;
    for (const q of A.W) {
      const w = (F && F[q.f]) || 0,
        v = tempo(w);
      if (!v) {
        if (!q.zeigt) continue;
        q.zeigt = false;
        M4.makeScale(0, 0, 0);
        for (let j = 0; j < q.n; j++) A.m.setMatrixAt(q.von + j, M4);
        neu = true;
        continue;
      }
      q.zeigt = neu = true;
      const farbe = q.f === 'wr' || q.f === 'ac' || (q.f === 'akku' && w < 0) ? BLAU : GELB,
        wechsel = q.f === 'ac',
        sp = q.L / q.n;
      // (to and fro: twice a second instead of fifty times, or nobody would see it)
      const dx = wechsel ? 0.3 * sp * Math.sin(t * Math.PI * 4) : (q.x = (((q.x + v * dt) % sp) + sp) % sp);
      if (farbe !== q.farbe) {
        q.farbe = farbe;
        C.setHex(farbe);
        for (let j = 0; j < q.n; j++) A.m.setColorAt(q.von + j, C);
        bunt = true;
      }
      for (let j = 0; j < q.n; j++) {
        ort(q, (j + (wechsel ? 0.5 : 0)) * sp + dx, o);
        M4.makeScale(q.g, q.g, q.g).setPosition(o[0], o[2], -o[1]); // (a little thicker than its wire)
        A.m.setMatrixAt(q.von + j, M4);
      }
    }
    if (neu) {
      A.m.instanceMatrix.needsUpdate = true;
      markDirty();
    }
    if (bunt) A.m.instanceColor.needsUpdate = true;
  }
  function aus() {
    if (!A) return;
    if (A.m.parent) A.m.parent.remove(A.m);
    A.m.geometry.dispose();
    A.m.material.dispose();
    A.m.dispose();
    A = null;
    markDirty();
  }
  // (tests) how many beads are seen, of which flows
  const stand = () =>
    A && { n: A.m.count, W: A.W.map(q => ({ f: q.f, n: q.n, zeigt: q.zeigt, x: q.x, farbe: q.farbe })) };
  return { an, takt, aus, laenge, ort, tempo, stand, GELB, BLAU };
})();
if (typeof window !== 'undefined') window.VSFLUSS = VSFLUSS;

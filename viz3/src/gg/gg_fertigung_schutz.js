// ===================== V65: the two put on goggles, ear defenders and mask – and wear them at every loud machine (GGFSCHUTZ) =====================
// Which step asks for what, in which order it goes on, where the board with the hooks stands: fert/fert_schutz.js (FSCHUTZ). Here it is drawn. A thing on its way goes from its hook before his
// chest and from there to his head, led by both hands; where his head is only his figure knows, once its pose of this picture is worked out, so it calls back (w.nach of GGFZWEI.arbeit). What
// he has on afterwards hangs on the joint of his head and goes along with every pose of every scene, without a line of code in them. (The routing place one works by hand has hooks of its own at
// the end of its boom, gg/gg_fs_handfraes.js: the same hands, the same heads.)
//   the way of one thing: c = { ich: { x, y, az, L, R, an } he, O: { brille, ohr, maske: [x, y, z, az] } the hooks, W: { … } how far each is (0 on its hook, 1 on his head), d: { … } the objects }
//   GGFSCHUTZ.hebt(c, item, k)        his hands and his eyes, with the thing at k        .sitzt(c)  all things of c.d go to where they are        .amKopf(G, c) → f => …  for w.nach
//   GGFSCHUTZ.dinge(G, farbe)         one set of its own in G: { brille, buegel, ohr, maske, band }
//   the board: .bau(GR, q, hoch) → H   q: { x, y, az } (FSCHUTZ.platz)      .zeig(H, [w, w])  what hangs there, who wears what (w as in FSCHUTZ.dazu)
//              .stelle(H, s, u)  the step s in which they put it on or take it off      .leute(H, dt)      .blick(H, u, frei) → [eye, aim, angle, name]      .frei(H)
//   GGFSCHUTZ.traegt([w, w])          what the two have on just now, wherever they work        .aus()  nothing any more
import * as THREE from 'three';
import { FMHAND } from '../fert/fert_mod_handfraes.js';
import { FSCHUTZ } from '../fert/fert_schutz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFSCHUTZ = (() => {
  const { teil, mix, clamp, v3, ort, fahrt } = GGFKIT,
    { sin, cos, max } = Math,
    D2R = Math.PI / 180,
    TEILE = ['maske', 'brille', 'ohr'];
  // ---------------------------------------------------------------- his head ----------------------------------------------------------------
  //   so far the zeros of the things are from the joint of his head (metres, his own: right, forward, up), how wide and how high the ear defenders are drawn for him
  const KOPF = {
    player_m: { brille: [0, 0.113, 0.1], ohr: [0, 0.002, 0.085], maske: [0, 0.104, 0.03], b: 1, h: 1, m: 1 },
    player_christoph: { brille: [0, 0.107, 0.107], ohr: [0, 0.002, 0.08], maske: [0, 0.098, 0.034], b: 0.9, h: 0.95, m: 0.94 }, // prettier-ignore
  };
  const _e = new THREE.Euler(0, 0, 0, 'YXZ'),
    _q = new THREE.Quaternion(),
    _m = new THREE.Matrix4(),
    _x = v3(),
    _y = v3(),
    _z = v3(),
    _s = v3(),
    _w = v3(),
    _r = new THREE.Quaternion();
  const dreht = az => _q.setFromEuler(_e.set(0, -(az || 0) * D2R, 0, 'YXZ'));
  // the axes of his head in the frame of its joint: right, up, backwards
  const achsen = (R, q) => {
    _y.copy(R.scheitel);
    _z.copy(R.nase).negate();
    _x.crossVectors(_y, _z);
    return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  };
  const kopf = c =>
    c.kopf ||
    // (nobody has said it yet: he stands upright)
    (c.kopf = {
      p: ort(c.ich.x + 0.03 * sin(c.ich.az * D2R), c.ich.y + 0.03 * cos(c.ich.az * D2R), 1.56, v3()),
      q: new THREE.Quaternion().copy(dreht(c.ich.az)),
      m: KOPF.player_m,
    });
  // before his chest it is held so high, so near his face it comes last
  const HOCH = { ohr: 1.6, brille: 1.46, maske: 1.4 };
  // k: 0 on its hook, 1 on his head; between them before his chest, then past his face or over his crown → p, q in three's frame of the scene, s how wide and high, offen the arms of the glasses,
  // band: how far the bands of the mask are drawn round his head
  function wo(c, was, k, out) {
    const K = kopf(c),
      ohr = was === 'ohr',
      { ich, O } = c,
      a = ich.az * D2R,
      A = fahrt([[0.2, O[was].slice(0, 4)], [0.52, [ich.x + 0.36 * sin(a), ich.y + 0.36 * cos(a), HOCH[was], ich.az]]], k), // prettier-ignore
      S = K.m[was],
      V = fahrt(ohr ? [[0.46, [0, 0.3, 0.12]], [0.7, [0, 0.07, S[2] + 0.17]], [0.88, S]] : was === 'maske' ? [[0.46, [0, 0.33, -0.09]], [0.72, [0, 0.25, S[2] - 0.035]], [0.86, S]] : [[0.46, [0, 0.33, 0.0]], [0.72, [0, 0.25, S[2] - 0.01]], [0.88, S]], k), // prettier-ignore
      w = teil(k, 0.44, 0.66);
    ort(A[0], A[1], A[2], out.p).lerp(
      ort(...V, _w)
        .applyQuaternion(K.q)
        .add(K.p),
      w
    );
    out.q.copy(dreht(A[3])).slerp(K.q, w);
    // (over his crown he pulls the cups apart)
    out.s = ohr ? [mix(1, K.m.b, w) * (1 + 0.13 * (teil(k, 0.5, 0.62) - teil(k, 0.8, 0.9))), mix(1, K.m.h, w)] : was === 'maske' ? [mix(1, K.m.m, w), mix(1, K.m.m, w)] : [1, 1]; // prettier-ignore
    out.offen = teil(k, 0.32, 0.5);
    out.band = teil(k, 0.8, 0.96);
    return out;
  }
  const WO = { p: v3(), q: new THREE.Quaternion(), s: [1, 1], offen: 0, band: 0 };
  function hebt(c, was, w) {
    c.W[was] = w;
    const P = wo(c, was, w, WO),
      ohr = was === 'ohr',
      // a place on it, a direction of it, in the frame of the scene
      auf = (x, y, z) => (ort(x * P.s[0], y, z * P.s[1], _w).applyQuaternion(P.q).add(P.p), [_w.x, -_w.z, _w.y]),
      zu = (x, y, z) => (ort(x, y, z, _w).applyQuaternion(P.q), [_w.x, -_w.z, _w.y]),
      // the mask by its two filters; once it sits both hands go back with the bands, as far as behind his ears
      b = teil(w, 0.8, 0.93),
      hand = s =>
        ohr
          ? { p: auf(s * 0.127, 0, -0.004), art: 'greif', r: 0.045, f: zu(0, 0.25, 0.95), n: zu(-s, 0, 0) }
          : was === 'maske'
            ? { p: auf(s * mix(0.082, 0.103, b), mix(0.03, -0.1, b), mix(-0.02, 0.024, b)), art: b > 0.4 ? 'kante' : 'greif', r: 0.036, f: zu(-s * 0.25, mix(0.45, -0.1, b), 0.85), n: zu(-s, 0.05, 0.1) } // prettier-ignore
            : { p: auf(s * FMHAND.TRAGE.scharnier, -0.012, 0.012), art: 'kante', f: zu(-s * 0.3, 0.55, 0.75), n: zu(-s * 0.8, -0.1, 0.1) }; // prettier-ignore
    // (his left hand takes the cup that hangs towards him, his right one the glasses; the other hand comes before his chest. At the board, c.beide, the ear defenders hang across: both at once,
    // and from the glasses his hands go straight on to them)
    const von = c.beide ? -1 : 0.02,
      bis = c.beide ? (c.ab ? 2 : 0.97) : 0.95;
    c.ich.L = w < bis && (ohr ? w > von : w > 0.36) ? hand(-1) : null;
    c.ich.R = w < bis && (ohr && !c.beide ? w > 0.4 : w > von) ? hand(1) : null;
    const a = c.ich.az * D2R,
      n = teil(w, 0.4, 0.6),
      p = auf(0, 0, 0);
    c.ich.an = [mix(p[0], c.ich.x + 2 * sin(a), n), mix(p[1], c.ich.y + 2 * cos(a), n), mix(p[2], 1.35, n)];
  }
  function sitzt(c) {
    const { d, W } = c;
    for (const was of TEILE) {
      const o = d[was];
      if (!o) continue;
      const P = wo(c, was, W[was], WO);
      o.position.copy(P.p);
      o.quaternion.copy(P.q);
      o.scale.set(P.s[0], P.s[1], 1);
      if (was === 'brille') buegel(d.buegel, P.offen);
      if (was === 'maske') d.band.scale.z = max(0.02, P.band);
    }
  }
  const buegel = (L, k) => L.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * -mix(FMHAND.BUEGEL.zu, FMHAND.BUEGEL.auf, k) * D2R)); // prettier-ignore
  // f: the figure. Its head in the frame of the scene
  function amKopf(G, c) {
    return f => {
      const R = f.rig,
        K = c.kopf || (c.kopf = { p: v3(), q: new THREE.Quaternion() }),
        b = R && R.n.Head.b;
      if (!b) return;
      b.updateWorldMatrix(true, false);
      _m.copy(G.matrixWorld).invert().multiply(b.matrixWorld).decompose(K.p, K.q, _s);
      K.q.multiply(achsen(R, _r));
      K.m = KOPF[f.person.figur] || KOPF.player_m;
      for (const was of TEILE) if (c.d[was]) c.d[was].visible = true;
      sitzt(c);
    };
  }
  // ---------------------------------------------------------------- the things ----------------------------------------------------------------
  const FARBE = ['#c8651f', '#2f6f9e']; // the cups: his orange, his brother's blue
  const NETZE = {};
  const netze = farbe => (NETZE[farbe] ||= { S: FMHAND.schutz(farbe), M: FSCHUTZ.maske() });
  function dinge(G, farbe) {
    const { S, M } = netze(farbe),
      d = {},
      dazu = (g, o = G) => {
        g.traverse(m => {
          m.userData.noMerge = true;
          m.frustumCulled = false;
        });
        o.add(g);
        return g;
      };
    d.ohr = dazu(FSTOFF.gruppe(S, 'ohr'));
    d.brille = dazu(FSTOFF.gruppe(S, 'brille'));
    d.buegel = [1, -1].map(s => {
      const g = dazu(FSTOFF.gruppe(S, 'buegel'), d.brille);
      g.position.x = s * FMHAND.TRAGE.scharnier;
      return g;
    });
    d.maske = dazu(FSTOFF.gruppe(M, 'maske'));
    d.band = dazu(FSTOFF.gruppe(M, 'band'), d.maske);
    return d;
  }
  // ---------------------------------------------------------------- what they have on ----------------------------------------------------------------
  const AN = [null, null];
  // it hangs on the joint of the head of figure f, once for the whole visit
  function amGelenk(i, f) {
    const b = f.rig.n.Head.b,
      G = new THREE.Group(),
      K = KOPF[f.person.figur] || KOPF.player_m,
      d = dinge(G, FARBE[i]);
    G.name = 'fert-schutz';
    G.userData.noMerge = true;
    b.updateWorldMatrix(true, false);
    b.matrixWorld.decompose(_w, _r, _s);
    G.scale.setScalar(1 / (_s.x || 1));
    G.quaternion.copy(achsen(f.rig, _r));
    for (const was of TEILE) d[was].position.copy(ort(...K[was], _w));
    d.ohr.scale.set(K.b, K.h, 1);
    d.maske.scale.set(K.m, K.m, 1);
    buegel(d.buegel, 1);
    // (the sun's map is drawn only now and then: a shadow of its own would trail behind his head)
    G.traverse(m => m.isMesh && (m.castShadow = false));
    b.add(G);
    return { f, G, d, b };
  }
  function traegt(L) {
    for (const i of [0, 1]) {
      const w = L && L[i],
        T = AN[i],
        f = w || T ? GGFZWEI.figur(i) : null;
      if (!f || !f.da() || !f.rig || !f.rig.n.Head.b) continue;
      const q = !T || T.f !== f || T.b !== f.rig.n.Head.b ? (w ? (AN[i] = amGelenk(i, f)) : null) : T;
      if (!q) continue;
      for (const was of TEILE) q.d[was].visible = !!(w && w[was]);
      q.G.visible = !!w;
    }
  }
  const aus = () => traegt(null);
  // ---------------------------------------------------------------- the board ----------------------------------------------------------------
  function bau(GR, q, hoch) {
    const G = new THREE.Group(),
      H = { G, q, C: [], s: null, leute: [null, null], kam: null };
    G.name = 'fert-schutzbrett';
    G.userData.noMerge = true;
    ort(q.x, q.y, hoch ? hoch(q.x, q.y) : 0, G.position);
    G.rotation.y = -q.az * D2R;
    H.brett = FSTOFF.gruppe(FSCHUTZ.brett(), 'fest');
    G.add(H.brett);
    for (const i of [0, 1]) {
      const O = Object.fromEntries(TEILE.map(w => [w, FSCHUTZ.haken(i, w)])),
        [x, y] = FSCHUTZ.STEH(i),
        c = { ich: { x, y, az: 180, L: null, R: null, an: null }, O, W: { brille: 0, ohr: 0, maske: 0 }, d: dinge(G, FARBE[i]), beide: true }; // prettier-ignore
      c.nach = amKopf(G, c);
      sitzt(c);
      H.C.push(c);
    }
    GR.add(G);
    return H;
  }
  // what hangs there: all that nobody has on
  function zeig(H, L) {
    if (H)
      for (const [i, c] of H.C.entries())
        for (const was of TEILE) {
          const an = !!(L && L[i] && L[i][was]);
          c.W[was] = an ? 1 : 0;
          c.d[was].visible = !an;
          if (!an) continue;
        }
    if (H) for (const c of H.C) if (TEILE.some(w => c.d[w].visible)) haengt(c);
    traegt(L);
  }
  const haengt = c => {
    // (nobody's head is asked for: they hang still)
    const W = c.W;
    c.W = { brille: 0, ohr: 0, maske: 0 };
    sitzt(c);
    c.W = W;
  };
  // Second t of the step s: each of them comes, takes one thing after the other, goes. What he has on by now is on his head, what is on its way is his hands' business, all else hangs
  function stelle(H, s, u) {
    const q = s.schutzt,
      t = u * s.d;
    H.s = s;
    for (const [i, c] of H.C.entries()) {
      const w = q.wer[i];
      H.leute[i] = null;
      c.jetzt = '';
      if (!w) {
        for (const was of TEILE) c.W[was] = s.schutz[i] && s.schutz[i][was] ? 1 : 0;
        continue;
      }
      const T = FSCHUTZ.griffe(q, i),
        [x, y] = FSCHUTZ.STEH(i),
        ich = c.ich,
        da = teil(t, -0.3, T.von);
      Object.assign(ich, { x: mix(x * 1.4, x, da), y: mix(y + 0.7, y, da), az: 180, L: null, R: null });
      ich.an = [x * 0.7, 0, 1.34];
      for (const was of TEILE) c.W[was] = s.schutz[i] && s.schutz[i][was] ? 1 : 0;
      c.ab = !q.an;
      for (const [j, [was, a, b]] of T.L.entries()) {
        const k = clamp((t - a) / (b - a), 0, 1);
        c.W[was] = q.an ? k : 1 - k;
        // (a moment before it is its turn his hands are on their way to it)
        const vor = j ? T.L[j - 1][2] - 0.02 : a - 0.05;
        if (t < vor || t > b) continue;
        c.jetzt = was;
        hebt(c, was, q.an ? k : 1 - k);
      }
      H.leute[i] = { x: ich.x, y: ich.y, az: ich.az, an: ich.an, l: ich.L && ich.L.p, r: ich.R && ich.R.p, lh: ich.L, rh: ich.R, nach: f => nachher(c, f) }; // prettier-ignore
    }
    for (const c of H.C) for (const was of TEILE) c.d[was].visible = !(c.W[was] >= 1);
  }
  // his head is known: what is on its way to it, or already there, goes along (the thing itself, not a second one)
  function nachher(c, f) {
    const an = TEILE.map(was => c.W[was] > 0);
    c.nach(f);
    TEILE.forEach((was, i) => an[i] || (c.d[was].visible = true));
  }
  function leute(H, dt, person) {
    H.G.updateWorldMatrix(true, false);
    traegt(null);
    // (whoever is not at it here hangs his things as they were)
    for (const [i, c] of H.C.entries())
      if (!H.leute[i]) {
        for (const was of TEILE) c.d[was].visible = !(c.W[was] >= 1);
        haengt(c);
      }
    return GGFZWEI.arbeit(H.G, [person(H.leute[0], 0), person(H.leute[1], 1)], dt);
  }
  // Over the board one sees their faces and their hands. Where a machine or a post stands before the eye: from the side, at last over their shoulders
  const AUGEN = [
    [0.55, -1.55, 1.92],
    [-0.55, -1.55, 1.92],
    [1.25, -1.15, 1.86],
    [-1.25, -1.15, 1.86],
    [1.7, -0.35, 1.8],
    [-1.7, -0.35, 1.8],
    [1.8, 0.35, 1.78],
    [-1.8, 0.35, 1.78],
    [1.5, 1.5, 1.95],
    [-1.5, 1.5, 1.95],
  ];
  function blick(H, u, frei) {
    const wer = H.s.schutzt.wer,
      zwei = wer[0] && wer[1],
      i = wer[0] ? 0 : 1,
      x = zwei ? 0 : FSCHUTZ.STEH(i)[0] * 0.75,
      key = `${H.s.id} ${!!frei}`;
    if (!H.kam || H.kam.key !== key) {
      const sieht = E =>
        !frei ||
        [0, 1].every(j => {
          if (!wer[j]) return true;
          const [a, b] = FSCHUTZ.STEH(j);
          return [
            [a, b, 1.62],
            [a * 0.8, b - 0.2, 1.4],
          ].every(p => frei(gr(H, E), gr(H, p)));
        });
      const L = AUGEN.map(([a, b, c]) => (zwei ? [a, b, c] : [x + a * 0.86, b * 0.86 + 0.06, c - 0.05]));
      H.kam = { key, E: L.find(sieht) || L[0] };
    }
    return [H.kam.E, [x, 0.4, 1.4], zwei ? 41 : 37, H.s.id];
  }
  // a point of the board's frame, seen from the saw
  const gr = (H, p) => {
    H.G.updateMatrix();
    ort(...p, _w).applyMatrix4(H.G.matrix);
    return [_w.x, -_w.z, _w.y];
  };
  function frei(H) {
    H.G.removeFromParent();
    H.G.traverse(o => o.isMesh && o.geometry.dispose());
  }
  return { KOPF, wo, hebt, sitzt, amKopf, dinge, traegt, aus, bau, zeig, stelle, leute, blick, frei, get an() { return AN.map(T => (T && T.G.visible ? TEILE.filter(w => T.d[w].visible) : [])); } }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.GGFSCHUTZ = GGFSCHUTZ;

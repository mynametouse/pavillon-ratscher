// ===================== planer: the outline of a turned thing, out of the photograph (BAUPROFIL, pure) =====================
// A pot, a vase, a bowl, a bird bath is turned: what makes it this one and no other is how broad it is at every height. A pattern of ours (bau_muster.js) has one belly and one rim; the thing in the
// picture has its own. Once the pattern lies over the photograph (bau_wahl.js), the edge of the cut says for every height how much broader or narrower it is. That goes into the plan
// (form: [[height, times], …], bau_form.js), and so the back has it too.
//   BAUPROFIL.form(plan, q, foto) → [[y, f], …], or null: nothing turned, or the pattern is right as it is      q: how it lies in the picture (sx, sz in plan.fit already)
//     foto: { breit, hoch, M, px } as everywhere      What hangs over the edge – leaves, the pot next to it – is left out: another colour, or one side much broader than the other
import { BAUFORM } from './bau_form.js';
import { BAUPASST } from './bau_passt.js';
import { BAUPLAN } from './bau_plan.js';
export const BAUPROFIL = (() => {
  const { abs, max, min, round, log, exp, hypot } = Math;
  const STUFEN = 40, // so many heights are looked at
    FEIN = 220, // so many points has the long side of the thing
    ENGE = [0.45, 2.2]; // no narrower and no broader than that
  // the parts turned about its middle: [{ mat, y: its foot, P: its outline }]      (the same ones bau_form.js makes broader)
  const gedrehtes = plan => BAUPLAN.stuecke(plan).filter(({ is, q, M }) => is === 'lathe' && !q.sides && hypot(M[9], M[11]) < 0.02 && min(M[0], M[4], M[8]) > 0.999).map(({ mat, q, M }) => ({ mat, y: M[10], P: q.profile })); // prettier-ignore
  // how broad the turned parts are at a height, from outside
  function weite(L, y) {
    let r = 0;
    for (const { y: fuss, P } of L)
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]],
          [u, o] = [min(a[1], b[1]) + fuss, max(a[1], b[1]) + fuss];
        if (y < u || y > o) continue;
        r = max(r, o - u < 1e-6 ? max(a[0], b[0]) : a[0] + ((b[0] - a[0]) * (y - fuss - a[1])) / (b[1] - a[1]));
      }
    return r;
  }
  // the photograph and its cut on the field the thing is drawn on
  function feld({ breit, hoch, M, px }, n) {
    const l = max(breit, hoch),
      [b, h] = [round((breit / l) * n), round((hoch / l) * n)],
      a = new Uint8Array(b * h),
      f = new Uint8Array(b * h * 3);
    for (let j = 0; j < h; j++) {
      const v = ((j + 0.5) / h - M.y0) / (M.y1 - M.y0);
      if (v < 0 || v >= 1) continue;
      for (let i = 0; i < b; i++) {
        const u = ((i + 0.5) / b - M.x0) / (M.x1 - M.x0);
        if (u < 0 || u >= 1) continue;
        const k = min(M.h - 1, (v * M.h) | 0) * M.b + min(M.b - 1, (u * M.b) | 0);
        a[j * b + i] = M.a[k] > 127 ? 1 : 0;
        for (let e = 0; e < 3; e++) f[(j * b + i) * 3 + e] = px[k * 4 + e];
      }
    }
    return { a, f, b, h };
  }
  const gruen = (f, k) => f[k + 1] > f[k] * 1.04 && f[k + 1] > f[k + 2] * 1.08;
  function form(plan, q, foto) {
    const L = gedrehtes(plan);
    if (!L.length || !foto || !foto.px) return null;
    const stoffe = new Set(L.map(p => p.mat)),
      M = foto.M,
      l = max(foto.breit, foto.hoch),
      n = round(FEIN / max(((M.x1 - M.x0) * foto.breit) / l, ((M.y1 - M.y0) * foto.hoch) / l)),
      F = feld(foto, n),
      hoch = L.flatMap(p => p.P.map(v => v[1] + p.y)),
      [u0, o0] = [min(...hoch), max(...hoch)],
      Y = Array.from({ length: STUFEN }, (_, i) => u0 + ((i + 0.5) / STUFEN) * (o0 - u0)),
      an = Y.map(y => weite(L, y)),
      f = Y.map(() => 1),
      fit = plan.fit ? (plan.fit[0] + plan.fit[2]) / 2 : 1,
      sicher = Y.map(() => 0),
      bau = f =>
        BAUFORM.baue(f ? { ...plan, form: Y.map((y, i) => [y, f[i]]) } : plan, { ziel: 4000, schatten: false });
    let vorher = null;
    for (let mal = 0; mal < 4; mal++) {
      const E = bau(mal ? f : null),
        B = BAUPASST.bild(E, q, foto, n),
        h = E.box[4] - E.box[1],
        c = [0, 1, 2].map(e => (E.box[e] + E.box[e + 3]) / 2),
        dreht = E.L.map(t => stoffe.has(t.mat));
      if (!mal) {
        // (a pot under a shrub is still a pot; a table with a turned foot is a table)
        let [alle, davon] = [0, 0];
        for (const v of B.nr) if (v >= 0) (alle++, dreht[v] && davon++);
        if (davon < 0.3 * alle) return null;
        vorher = E;
      }
      // where its axis stands in the picture at each of the heights (plan.bend moves them, the fit does not)
      const P = new Float32Array(Y.flatMap(y => [-c[0] / h, (hoehe(plan, E, y) - c[1]) / h, -c[2] / h])),
        Q = BAUPASST.wirf({ P, Q: new Float32Array(P.length) }, q);
      const neu = Y.map((_, i) => {
        sicher[i] = 0;
        const x = round((Q[i * 3] + foto.breit / l / 2) * n - 0.5),
          y = round((Q[i * 3 + 1] + foto.hoch / l / 2) * n - 0.5);
        if (!(an[i] > 0) || y < 0 || y >= F.h || x < 1 || x >= F.b - 1) return NaN;
        const z = y * F.b,
          seite = (voll, s) => {
            let [w, leer] = [0, 0];
            for (let k = x + (s < 0 ? 0 : 1), m = 1; k >= 0 && k < F.b; k += s, m++) {
              if (voll(z + k)) ((w = m), (leer = 0));
              else if (++leer > 2) break;
            }
            return w;
          },
          R = [-1, 1].map(s => seite(k => B.nr[k] >= 0 && dreht[B.nr[k]], s)),
          W = [-1, 1].map(s => seite(k => B.nr[k] >= 0, s)),
          // (leaves that hang over the rim, grass before its foot)
          G = [-1, 1].map(s => seite(k => F.a[k] && !gruen(F.f, k * 3), s)),
          A = [-1, 1].map(s => seite(k => F.a[k], s)),
          // (a foot that a belly hides: what is seen at this place belongs to another height)
          selbst = (an[i] * f[i] * fit * n * q.f) / (h * Q[i * 3 + 2]),
          gut = [0, 1].filter(s => R[s] < selbst * 1.1 + 1.2 && R[s] > 1 && R[s] >= W[s] - 1 && G[s] > 1 && G[s] >= A[s] - 2 && !rand(F, x, s ? 1 : -1, A[s])); // prettier-ignore
        if (!gut.length) return NaN;
        let m = gut.map(s => log(G[s] / R[s]));
        // (one side much broader than the other: there stands something else)
        if (m.length > 1 && abs(m[0] - m[1]) > 0.22) m = [abs(m[0]) < abs(m[1]) ? m[0] : m[1]];
        sicher[i] = m.length;
        return m.reduce((s, v) => s + v, 0) / m.length;
      });
      const da = neu.map((v, i) => [v, i]).filter(([v]) => v === v);
      if (da.length < STUFEN * 0.25) return null;
      // (between two heights that are known, and beyond the last)
      const voll = Y.map((_, i) => {
        if (neu[i] === neu[i]) return neu[i];
        const a = da.findLast(([, k]) => k < i),
          b = da.find(([, k]) => k > i);
        return !a ? b[0] : !b ? a[0] : a[0] + ((b[0] - a[0]) * (i - a[1])) / (b[1] - a[1]);
      });
      const mitte = voll.map(
        (_, i) => [voll[max(0, i - 1)], voll[i], voll[min(STUFEN - 1, i + 1)]].sort((a, b) => a - b)[1]
      );
      for (let i = 0; i < STUFEN; i++) {
        const s = 0.25 * mitte[max(0, i - 1)] + 0.5 * mitte[i] + 0.25 * mitte[min(STUFEN - 1, i + 1)];
        f[i] = max(ENGE[0], min(ENGE[1], f[i] * exp(s)));
      }
    }
    if (max(...f) - min(...f) < 0.05 && abs(log(f[STUFEN >> 1])) < 0.03) return null;
    const P = BAUPASST.platz(M, foto).F[3],
      [w0, w1] = [vorher, bau(f)].map(E => BAUPASST.guete(BAUPASST.haufen(E), { ...q }, P));
    return w1.deckt > w0.deckt + 0.005 ? duenner(Y.map((y, i) => [y, f[i]])) : null;
  }
  // the height a point has once the plan is bent (bau_form.js biege)
  function hoehe({ bend }, E, y) {
    if (!bend) return y;
    const [a, b] = bend,
      [u, o] = [E.box[1], E.box[4]];
    return y < a ? u + ((y - u) * (b - u)) / (a - u) : o - ((o - y) * (o - b)) / (o - a);
  }
  // (the picture ends there: nobody knows how it goes on)
  const rand = (F, x, s, w) => x + s * w <= 1 || x + s * w >= F.b - 2;
  // as few points as will do
  function duenner(L) {
    const A = [L[0]];
    for (let a = 0, b; a < L.length - 1; a = b) {
      b = a + 1;
      for (let c = a + 2; c < L.length; c++) {
        let ab = 0;
        for (let i = a + 1; i < c; i++) ab = max(ab, abs(L[i][1] - L[a][1] - ((L[c][1] - L[a][1]) * (L[i][0] - L[a][0])) / (L[c][0] - L[a][0]))); // prettier-ignore
        if (ab > 0.006) break;
        b = c;
      }
      A.push(L[b]);
    }
    return A;
  }
  return { form };
})();

// ===================== natur-hirnholz 2: pieces of a trunk (GBHIRN, pure) =====================
// Falko, 22.12.2026: „Klingenholz im Garten – Wege aus Hirnholz, Außenküche mit deinem Stirnholzbrett, Möbel aus dem eigenen Stamm.“
// Every piece here is cut out of a trunk and knows where it lay in it: its ends show the year rings of exactly that place, its sawn faces the grain along
// the trunk, its rounded sides the bark (or the wood under it). So a halved log shows half circles, a plank from beside the pith flat arcs, a leg a corner of
// rings – the pictures are painted by gb_hirn_bild.js, made into materials by gb_hirn3d.js.
//   H = GBHIRN.kit(K, { art, zu, k })     K: the kit of gb_bau.js; art: the kind of wood; zu: 'roh' | 'oel' | 'grau' | 'nass'; k: seed
//                                         ('boden': grey, lying in the ground – drawn over the bed of sand it lies in)
//   H.teil(name, which, phase)            what follows is one piece (gb_werk.js puts it up as one)
//   H.strang({ F, sec, st, R, … })        a body along the trunk: cross-section sec, stations st along the axis F.u
//   H.platte({ F, P, z0, z1, … })         a flat board of any outline, the grain along F.u
//   H.feld({ F, nx, ny, a, dick, … })     a board glued from end-grain blocks
//   H.fertig()                            hand everything to K
//   GBHIRN.sec.rund | bohle | kant | segment   cross-sections
//   GBHIRN.belag(K, P, o)                 a ground of slices laid like a puzzle, or of wooden blocks in arcs, into the outline P (gb_weg.js: belag 'hirnholz';
//                                         o: { art, muster: 'scheiben' | 'pflaster', L: a way's centre line, k, rand }) → { n, m2, fm, … }
//   GBHIRN.palisade(K, L, o)              an edging of split robinia along a line → pieces
import { GBFORM } from './gb_form.js';
import { GBWEG } from './gb_weg.js';
import { GBHIRNBILD } from './gb_hirn_bild.js';
export const GBHIRN = (() => {
  const TAU = Math.PI * 2,
    h2 = GBHIRNBILD.h2,
    rausch = GBHIRNBILD.rausch,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    };
  // a frame: o its origin (on the pith, at the piece's beginning), u along the trunk, w what points upwards in the trunk's cross-section, v to the side; v × w = u
  function rahmen(o, u, w = [0, 0, 1]) {
    const U = norm(u);
    if (Math.abs(U[0] * w[0] + U[1] * w[1] + U[2] * w[2]) > 0.98) w = Math.abs(U[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
    const V = norm(kreuz(w, U));
    return { o, u: U, v: V, w: kreuz(U, V) };
  }
  // from a to b
  const von = (a, b, w) =>
    Object.assign(rahmen(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w), {
      l: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    });
  const pt = (F, s, y, z) => [
    F.o[0] + F.u[0] * s + F.v[0] * y + F.w[0] * z,
    F.o[1] + F.u[1] * s + F.v[1] * y + F.w[1] * z,
    F.o[2] + F.u[2] * s + F.v[2] * y + F.w[2] * z,
  ];
  const ri = (F, s, y, z) => [
    F.u[0] * s + F.v[0] * y + F.w[0] * z,
    F.u[1] * s + F.v[1] * y + F.w[1] * z,
    F.u[2] * s + F.v[2] * y + F.w[2] * z,
  ];

  // ---------------- cross-sections: { P: [[y, z] …] from the pith (anticlockwise seen against u), E: the kind of the side from point i to the next } ----------------
  //   'r' bark    's' wood under the bark, turned or barked: round    'l' sawn: flat
  // no trunk is a circle: a factor on the radius per angle
  const beule = (k, m = 1) => {
    const a = h2(k, 201) * TAU,
      b = h2(k, 202) * TAU,
      c = h2(k, 203) * TAU;
    return w => 1 + m * (0.028 * Math.cos(2 * w + a) + 0.02 * Math.cos(3 * w + b) + 0.011 * Math.cos(5 * w + c));
  };
  const sec = {
    rund(R, k, n = 18, e = 'r', m = 1) {
      const b = beule(k, m),
        P = [];
      for (let i = 0; i < n; i++) {
        const w = (i / n) * TAU,
          r = R * b(w);
        P.push([Math.cos(w) * r, Math.sin(w) * r]);
      }
      return { P, E: P.map(() => e), b, R };
    },
    // what lies between the heights z0 and z1 above the pith: a plank with its natural edges; z0 = −R, z1 = 0: a halved log
    bohle(R, k, z0, z1, e = 's', m = 5) {
      const b = beule(k),
        P = [],
        E = [],
        rand = z => {
          const y = Math.sqrt(Math.max(1e-6, R * R - z * z));
          return y;
        };
      const lo = Math.max(z0, -R * 0.985),
        hi = Math.min(z1, R * 0.985);
      for (const s of [1, -1])
        for (let i = 0; i <= m; i++) {
          const t = i / m,
            // evenly round the bark, not evenly in height
            a0 = Math.asin(lo / R),
            a1 = Math.asin(hi / R),
            z = R * Math.sin(s > 0 ? mix(a0, a1, t) : mix(a1, a0, t)),
            y = s * rand(z);
          P.push([y * b(Math.atan2(z, y)), z]);
          E.push(i < m ? e : 'l');
        }
      return { P, E, b, R };
    },
    // a squared timber b × h whose middle lay at (y, z)
    kant(b, h, y = 0, z = 0, R = 0.18) {
      return {
        P: [
          [y + b / 2, z - h / 2],
          [y + b / 2, z + h / 2],
          [y - b / 2, z + h / 2],
          [y - b / 2, z - h / 2],
        ],
        E: ['l', 'l', 'l', 'l'],
        m: [y, z], // (its own middle comes to lie on the frame's axis)
        b: () => 1,
        R: Math.max(R, Math.hypot(Math.abs(y) + b / 2, Math.abs(z) + h / 2) * 1.02),
      };
    },
    // a piece split off: a wedge with w0 … w1 of the round, from r0 (rough) to the bark
    keil(R, k, w0, w1, r0, e = 's', m = 4) {
      const b = beule(k),
        P = [],
        E = [];
      for (let i = 0; i <= m; i++) {
        const w = mix(w0, w1, i / m),
          r = R * b(w);
        P.push([Math.cos(w) * r, Math.sin(w) * r]);
        E.push(i < m ? e : 'l');
      }
      const wm = (w0 + w1) / 2;
      if (r0 > 0.01) {
        P.push([Math.cos(w1) * r0, Math.sin(w1) * r0], [Math.cos(w0) * r0, Math.sin(w0) * r0]);
        E.push('l', 'l');
      } else {
        P.push([Math.cos(wm) * 0.004, Math.sin(wm) * 0.004]);
        E.push('l');
      }
      return { P, E, b, R };
    },
  };
  const inhalt = P => {
    let a = 0;
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      a += p[0] * q[1] - q[0] * p[1];
    });
    return Math.abs(a / 2);
  };

  // ---------------- the kit ----------------
  const key = (blick, art, zu) =>
    blick === 'rinde' ? `hirn_rinde_${art}${zu === 'boden' ? '_boden' : ''}` : `hirn_${blick}_${art}_${zu}`;
  function kit(K, o = {}) {
    const art0 = GBHIRNBILD.ARTEN[o.art] ? o.art : 'eiche',
      zu0 = o.zu || 'roh',
      k0 = o.k || 0;
    let M = new Map(),
      nr = 0,
      T = { bt: '', bg: '', ph: o.ph || 0, vol: 0 };
    const S = m => {
      if (!M.has(m)) M.set(m, { pos: [], nor: [], uv: [], c: [], tri: [], n: 0 });
      return M.get(m);
    };
    const put = (s, p, n, u, v, c) => {
      s.pos.push(p[0], p[1], p[2]);
      s.nor.push(n[0], n[1], n[2]);
      s.uv.push(u, v);
      // near the ground wood is darker and dirtier; o.boden: how high the splash reaches
      const d = o.boden === 0 ? 1 : 1 - 0.34 * (1 - clamp(p[2] / (o.boden || 0.09), 0, 1));
      s.c.push(c[0] * d, c[1] * d, c[2] * d * (d < 1 ? 0.97 : 1));
      return s.n++;
    };
    // a tone of its own for every piece
    const ton = (k, m = 1) => {
      const f = 1 + m * 0.2 * (h2(k, 211) - 0.55),
        w = m * 0.05 * (h2(k, 212) - 0.5);
      return [f * (1 + w), f, f * (1 - w)];
    };
    function fertig() {
      if (!M.size) return;
      const a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
      for (const s of M.values())
        for (let i = 0; i < s.pos.length; i++) {
          const j = i % 3;
          a[2 * j] = Math.min(a[2 * j], s.pos[i]);
          a[2 * j + 1] = Math.max(a[2 * j + 1], s.pos[i]);
        }
      let v = T.vol;
      for (const [m, s] of M) {
        const x = { pos: s.pos, nor: s.nor, uv: s.uv, c: s.c, tri: s.tri, a, vol: v, ph: T.ph };
        if (T.bt) x.bt = T.bt;
        if (T.bg) x.bg = T.bg;
        K.netz(m, x);
        v = 0;
      }
      M = new Map();
      T.vol = 0;
    }
    function teil(bt, bg, ph) {
      fertig();
      if (ph != null && ph !== T.ph) K.phase(ph);
      T = { bt: bt || '', bg: bg == null ? '' : String(bg), ph: ph == null ? T.ph : ph, vol: 0 };
      K.teil(T.bt, T.bg);
    }
    // F: frame; sec: a cross-section, or t → one (0 … 1 along); st: stations [[s metres, factor on the section, dy?, dz?] …]; ende: [at the beginning, at the end]:
    // true – end grain, false – open, 'lang' – grain; ab: metres along the trunk where the picture begins; rauf: 'satz' takes its slices from the picture of four
    function strang(x) {
      const F = x.F,
        k = (x.k == null ? nr : x.k) + k0,
        art = x.art || art0,
        zu = x.zu || zu0,
        st = x.st || [
          [0, 1],
          [x.l || F.l || 1, 1],
        ],
        L = st[st.length - 1][0] - st[0][0],
        Q = typeof x.sec === 'function' ? st.map(q => x.sec((q[0] - st[0][0]) / (L || 1))) : st.map(() => x.sec),
        c = x.ton || ton(k, x.bunt == null ? 1 : x.bunt),
        n = Q[0].P.length,
        ab = x.ab == null ? h2(k, 221) * 1.6 : x.ab,
        breit = Math.max(0.4, 2 * Q[0].R * 1.03);
      nr++;
      const at = (i, j) => {
        const q = st[i],
          p = Q[i].P[j % n];
        return [
          q[0],
          (p[0] - (Q[i].m ? Q[i].m[0] : 0)) * q[1] + (q[2] || 0),
          (p[1] - (Q[i].m ? Q[i].m[1] : 0)) * q[1] + (q[3] || 0),
        ];
      };
      T.vol += st
        .slice(1)
        .reduce(
          (s, q, i) => s + ((inhalt(Q[i].P) * st[i][1] ** 2 + inhalt(Q[i + 1].P) * q[1] ** 2) / 2) * (q[0] - st[i][0]),
          0
        );
      // the sides
      const flach = (i, j) => {
          const a = Q[i].P[j % n],
            b = Q[i].P[(j + 1) % n],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        },
        rund = (i, j) => {
          const E = Q[i].E,
            a = E[(j + n - 1) % n] === 'l' ? null : flach(i, (j + n - 1) % n),
            b = E[j % n] === 'l' ? null : flach(i, j % n),
            m = a && b ? [a[0] + b[0], a[1] + b[1]] : a || b,
            l = Math.hypot(m[0], m[1]) || 1;
          return [m[0] / l, m[1] / l];
        },
        // how the outside leans where the piece grows thicker or thinner
        neigung = (i, j) => {
          const a = Math.max(0, i - 1),
            b = Math.min(st.length - 1, i + 1),
            p = at(a, j),
            q = at(b, j);
          return -(Math.hypot(q[1], q[2]) - Math.hypot(p[1], p[2])) / (Math.abs(st[b][0] - st[a][0]) || 1);
        };
      let um = 0;
      for (let j = 0; j < n; j++) {
        const e = Q[0].E[j],
          m = S(key(e === 'r' ? 'rinde' : 'lang', art, zu)),
          p0 = Q[0].P[j],
          p1 = Q[0].P[(j + 1) % n],
          len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
          // which way a sawn face lies in the trunk: a flat one shows the parabolas over the pith, a standing one plain lines
          liegt = Math.abs(p1[0] - p0[0]) > Math.abs(p1[1] - p0[1]),
          I = [];
        // turned from a whole trunk: where it is thick one sees the sapwood, where it is slim the heart – each band of its length for itself
        const kernBis = x.gedreht ? 1 - GBHIRNBILD.ARTEN[art].sp / 168 : 0,
          ganz = GBHIRNBILD.ARTEN[art].weich ? 1 : 0,
          B = x.gedreht ? st.slice(1).flatMap((_, i) => [i, i + 1]) : st.map((_, i) => i);
        for (const [bi, i] of B.entries()) {
          const sl = e === 'l' ? 0 : neigung(i, j),
            bd = bi >> 1,
            splint = x.gedreht && !ganz && (st[bd][1] + st[Math.min(bd + 1, st.length - 1)][1]) / 2 > kernBis;
          for (const [q, uu] of [
            [j, 0],
            [j + 1, len],
          ]) {
            const p = at(i, q),
              nn = e === 'l' ? flach(i, j) : rund(i, q % n),
              s = p[0],
              N = norm(ri(F, sl * 0.9, nn[0], nn[1]));
            let u, v;
            if (e === 'r') {
              u = um + uu + k * 0.37;
              v = s + ab;
            } else if (e === 's') {
              u = (s + ab) / 1.6;
              if (x.gedreht) {
                // there and back again, so that the round closes without a seam
                const w = (q % n) / n,
                  t = q >= n ? 0 : w < 0.5 ? w * 2 : 2 - 2 * w;
                v = splint ? 0.945 + 0.045 * t : 0.2 + 0.55 * t;
              } else v = 0.905 + ((um + uu) / 0.4) * 0.3;
            } else {
              const y = Q[0].P[q % n];
              u = (s + ab) / 1.6;
              v = liegt ? 0.5 + y[0] / breit : 0.2 + (y[1] + (y[0] > 0 ? 0 : 0.11)) / 0.4;
            }
            I.push(put(m, pt(F, p[0], p[1], p[2]), N, u, v, c));
          }
        }
        for (let i = 0; i + 1 < B.length; i += x.gedreht ? 2 : 1) {
          const a = i * 2;
          m.tri.push(I[a], I[a + 1], I[a + 3], I[a], I[a + 3], I[a + 2]);
        }
        um += len;
      }
      // the ends
      const E = x.ende || [true, true];
      for (const [w, i] of [
        [0, 0],
        [1, st.length - 1],
      ]) {
        if (!E[w]) continue;
        const lang = E[w] === 'lang',
          m = S(lang ? key('lang', art, zu) : key(x.satz ? 'satz' : 'stirn', art, zu)),
          sc = Q[i],
          f = st[i][1],
          vm = sc.m || [0, 0],
          viertel = Math.floor(h2(k, 231) * 4),
          dr = x.satz ? h2(k, 232) * TAU : 0,
          N = ri(F, w ? 1 : -1, 0, 0),
          uv = (y, z) => {
            if (lang) return [y / 1.6 + ab, 0.5 + z / breit];
            // (without bark: the picture's own ring of bark stays outside)
            const g = sc.R * sc.b(Math.atan2(z, y)) * (sc.E.includes('r') ? 2.01 : sc.E.includes('s') ? 2.24 : 2.01);
            let a = y / g,
              b = z / g;
            if (!x.satz) return [0.5 + a, 0.5 + b];
            const co = Math.cos(dr),
              si = Math.sin(dr);
            [a, b] = [a * co - b * si, a * si + b * co];
            return [(0.5 + a) / 2 + (viertel & 1) * 0.5, (0.5 + b) / 2 + (viertel >> 1) * 0.5];
          };
        // from the pith when it lies inside, else from the middle
        let my = 0,
          mz = 0;
        if (!sc.E.every(e => e !== 'l')) {
          for (const p of sc.P) {
            my += p[0] / n;
            mz += p[1] / n;
          }
        }
        const cc = w || x.hell ? c : c.map(v => v * 0.92),
          M0 = put(
            m,
            pt(F, st[i][0], (my - vm[0]) * f + (st[i][2] || 0), (mz - vm[1]) * f + (st[i][3] || 0)),
            N,
            ...uv(my, mz),
            cc
          ),
          R = sc.P.map(p =>
            put(
              m,
              pt(F, st[i][0], (p[0] - vm[0]) * f + (st[i][2] || 0), (p[1] - vm[1]) * f + (st[i][3] || 0)),
              N,
              ...uv(p[0], p[1]),
              cc
            )
          );
        for (let j = 0; j < n; j++) {
          const a = R[j],
            b = R[(j + 1) % n];
          if (w) m.tri.push(M0, a, b);
          else m.tri.push(M0, b, a);
        }
      }
      return F;
    }
    // a flat board: outline P [[x, y] …] in the frame (x along the grain F.u, y along F.v), from z0 to z1 along F.w; E: per side 'l' sawn or 's' natural edge;
    // faserX: where along the grain the picture begins; breit: metres the picture spans across (default: the board's own width, sapwood to sapwood)
    function platte(x) {
      const F = x.F,
        P = x.P,
        n = P.length,
        k = (x.k == null ? nr : x.k) + k0,
        art = x.art || art0,
        zu = x.zu || zu0,
        c = x.ton || ton(k),
        ab = x.ab == null ? h2(k, 221) * 1.6 : x.ab,
        ys = P.map(p => p[1]),
        y0 = x.mitte == null ? (Math.min(...ys) + Math.max(...ys)) / 2 : x.mitte,
        br = Math.max(0.4, (x.breit || Math.max(...ys) - Math.min(...ys)) * 1.02),
        m = S(key('lang', art, zu)),
        f = x.fase == null ? 0.003 : x.fase;
      nr++;
      T.vol += inhalt(P) * (x.z1 - x.z0);
      // middle: the outline is seen from it (boards here are star-shaped)
      const mi = x.stern || [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n],
        innen = P.map(p => {
          const d = Math.hypot(p[0] - mi[0], p[1] - mi[1]) || 1;
          return [p[0] - ((p[0] - mi[0]) / d) * f, p[1] - ((p[1] - mi[1]) / d) * f];
        });
      for (const [z, s, O] of [
        [x.z1, 1, innen],
        [x.z0, -1, P],
      ]) {
        const N = ri(F, 0, 0, s),
          cc = s > 0 ? c : c.map(v => v * 0.72),
          uv = p => [(p[0] + ab) / 1.6, 0.5 + (p[1] - y0) / br],
          M0 = put(m, pt(F, mi[0], mi[1], z), N, ...uv(mi), cc),
          R = O.map(p => put(m, pt(F, p[0], p[1], z), N, ...uv(p), cc));
        for (let j = 0; j < n; j++) {
          const a = R[j],
            b = R[(j + 1) % n];
          if (s > 0) m.tri.push(M0, a, b);
          else m.tri.push(M0, b, a);
        }
      }
      for (let j = 0; j < n; j++) {
        const a = P[j],
          b = P[(j + 1) % n],
          a2 = innen[j],
          b2 = innen[(j + 1) % n],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          N = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
          // a board's short side is end grain, a natural or sawn long side shows the grain
          stirn = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) * 1.2 && (!x.E || x.E[j] !== 's'),
          m2 = stirn ? S(key('stirn', art, zu)) : m,
          uv = (p, z) =>
            stirn
              ? [0.5 + ((p[1] - y0) / br) * 0.86, 0.6 + ((z - x.z0) / br) * 0.86]
              : [(p[0] + ab) / 1.6, 0.93 + ((z - x.z0) / 0.4) * 0.5],
          zf = x.z1 - f,
          A = put(m2, pt(F, a[0], a[1], x.z0), ri(F, N[0], N[1], 0), ...uv(a, x.z0), c),
          B = put(m2, pt(F, b[0], b[1], x.z0), ri(F, N[0], N[1], 0), ...uv(b, x.z0), c),
          C = put(m2, pt(F, b[0], b[1], zf), ri(F, N[0], N[1], 0), ...uv(b, zf), c),
          D = put(m2, pt(F, a[0], a[1], zf), ri(F, N[0], N[1], 0), ...uv(a, zf), c);
        m2.tri.push(A, B, C, A, C, D);
        if (f > 0) {
          const q = norm(ri(F, N[0], N[1], 1)),
            e = c.map(v => v * 1.06),
            a3 = put(m2, pt(F, a[0], a[1], zf), q, ...uv(a, zf), e),
            b3 = put(m2, pt(F, b[0], b[1], zf), q, ...uv(b, zf), e),
            c3 = put(m2, pt(F, b2[0], b2[1], x.z1), q, ...uv(b2, x.z1), e),
            d3 = put(m2, pt(F, a2[0], a2[1], x.z1), q, ...uv(a2, x.z1), e);
          m2.tri.push(a3, b3, c3, a3, c3, d3);
        }
      }
    }
    // a board glued from end-grain blocks a × a (nx × ny of them), its middle at F.o, F.u and F.v along its sides, dick thick (F.o lies on its underside);
    // streifen: rows of another wood [index …] with art2; dreht: every block turned by a quarter against the next, as one lays them so that the wood stays calm
    function feld(x) {
      const F = x.F,
        { nx, ny, a, dick } = x,
        b = x.b || a,
        k = (x.k == null ? nr : x.k) + k0,
        zu = x.zu || zu0,
        W = nx * a,
        D = ny * b,
        fuge = 0.0004;
      nr++;
      T.vol += W * D * dick;
      const grund = S(key('fein', x.art || art0, zu));
      // the glue lines: what lies a hair deeper between the blocks
      {
        const N = ri(F, 0, 0, 1),
          c = [0.3, 0.27, 0.24],
          q = (i, j) => put(grund, pt(F, (i * W) / 2, (j * D) / 2, dick - 0.0012), N, 0.5 + i * 0.4, 0.5 + j * 0.4, c),
          A = q(-1, -1),
          B = q(1, -1),
          C = q(1, 1),
          E = q(-1, 1);
        grund.tri.push(A, B, C, A, C, E);
      }
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const r = i * 37 + j * 101 + k,
            zwei = x.art2 && x.zweit && x.zweit(i, j),
            m = S(key('fein', zwei ? x.art2 : x.art || art0, zu)),
            c = ton(r, 1.25),
            gu = a / 0.16,
            gv = b / 0.16,
            u0 = h2(r, 241) * (1 - gu),
            v0 = h2(r, 242) * (1 - gv),
            sp = h2(r, 243) > 0.5,
            x0 = -W / 2 + i * a + fuge,
            x1 = x0 + a - 2 * fuge,
            y0 = -D / 2 + j * b + fuge,
            y1 = y0 + b - 2 * fuge,
            N = ri(F, 0, 0, 1),
            q = (px, py, s, t) => put(m, pt(F, px, py, dick), N, u0 + (sp ? 1 - s : s) * gu, v0 + t * gv, c),
            A = q(x0, y0, 0, 0),
            B = q(x1, y0, 1, 0),
            C = q(x1, y1, 1, 1),
            E = q(x0, y1, 0, 1);
          m.tri.push(A, B, C, A, C, E);
          // the sides at the edge: the fibre stands upright there
          for (const [an, p, t, n] of [
            [i === 0, [x0, y1], [x0, y0], [-1, 0]],
            [i === nx - 1, [x1, y0], [x1, y1], [1, 0]],
            [j === 0, [x0, y0], [x1, y0], [0, -1]],
            [j === ny - 1, [x1, y1], [x0, y1], [0, 1]],
          ]) {
            if (!an) continue;
            const ms = S(key('lang', zwei ? x.art2 : x.art || art0, zu)),
              g = ri(F, n[0], n[1], 0),
              v = 0.1 + h2(r, 244) * 0.6,
              e = (o, z, vv) => put(ms, pt(F, o[0], o[1], z), g, z / 1.6 + h2(r, 245), vv, c),
              a1 = e(p, 0, v),
              b1 = e(t, 0, v + a / 0.4),
              c1 = e(t, dick, v + a / 0.4),
              d1 = e(p, dick, v);
            ms.tri.push(a1, b1, c1, a1, c1, d1);
          }
        }
    }
    return { K, teil, strang, platte, feld, fertig, ton, art: art0, zu: zu0 };
  }

  // ---------------- on the ground ----------------
  // slices thrown into the outline: the big ones first, each pushed into the gap where it fits best, then smaller and smaller ones – as one lays the puzzle
  function puzzle(P, k, o = {}) {
    const F = GBFORM,
      KA = F.kasten(P),
      A = F.inhalt(P),
      out = [],
      z = 0.24,
      G = new Map(),
      g = (x, y) => Math.floor(x / z) + ':' + Math.floor(y / z),
      fuge = o.fuge || 0.007,
      max = o.max || 4200;
    const platz = (x, y) => {
      // the room round a point: to the edge, to the slices already there
      let d = F.abstand(P, x, y) + (o.ueber || 0);
      if (d < 0.02) return d;
      const i = Math.floor(x / z),
        j = Math.floor(y / z);
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++)
          for (const q of G.get(i + a + ':' + (j + b)) || []) {
            const e = Math.hypot(q.x - x, q.y - y) - q.r - fuge;
            if (e < d) d = e;
          }
      return d;
    };
    let nr = 0;
    for (const [r1, r0, n] of [
      [0.2, 0.15, 2.2],
      [0.155, 0.105, 7],
      [0.11, 0.068, 26],
      [0.07, 0.044, 90],
      [0.046, 0.031, 150],
    ]) {
      const N = Math.min(26000, Math.round(A * n * 3));
      for (let i = 0; i < N && out.length < max; i++) {
        nr++;
        let x = mix(KA[0], KA[1], h2(nr, k + 1)),
          y = mix(KA[2], KA[3], h2(nr, k + 2)),
          d = platz(x, y);
        if (d < r0 * 0.45) continue;
        // a few steps to where there is more room
        for (let s = 0, w = r0 * 0.5; s < 7; s++, w *= 0.72) {
          let b = d,
            bx = x,
            by = y;
          for (let q = 0; q < 6; q++) {
            const a = (q / 6) * TAU + s,
              e = platz(x + Math.cos(a) * w, y + Math.sin(a) * w);
            if (e > b) {
              b = e;
              bx = x + Math.cos(a) * w;
              by = y + Math.sin(a) * w;
            }
          }
          x = bx;
          y = by;
          d = b;
        }
        if (d < r0) continue;
        const q = { x, y, r: Math.min(d, r1) * (0.985 + 0.015 * h2(nr, k + 3)), k: nr };
        out.push(q);
        const c = g(x, y);
        if (!G.has(c)) G.set(c, []);
        G.get(c).push(q);
      }
    }
    return out;
  }
  // the bed: sand and fine soil between the wood, moss where nobody treads
  function bett(K, P, k, hoch, weich) {
    const N = GBFORM.netz(P, 0.3, 0.12),
      n = N.s.length,
      pos = new Array(n * 3),
      f = new Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = N.pos[i * 2],
        y = N.pos[i * 2 + 1],
        s = N.s[i],
        moos = clamp(0.5 + 1.4 * rausch(x * 1.7, y * 1.7, k + 5) - s * 0.35, 0, 1);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = weich ? mix(0.006, hoch, clamp(s / 0.14, 0, 1)) : hoch;
      f[i * 4] = mix(1.18, 0.5, moos);
      f[i * 4 + 1] = mix(1.28, 0.86, moos);
      f[i * 4 + 2] = mix(1.36, 0.5, moos);
      f[i * 4 + 3] = weich ? (s <= 1e-6 ? 0 : clamp(0.25 + s * 6, 0, 1)) : 1;
    }
    K.netz('weg_erde', { pos, tri: N.tri, f });
  }
  const MOOS = [
    [0.075, 0.115, 0.022],
    [0.1, 0.15, 0.03],
    [0.055, 0.085, 0.02],
    [0.14, 0.165, 0.04],
  ];
  function belag(K, P, o = {}) {
    const k = o.k || 0,
      art = o.art || 'robinie',
      weich = (o.rand || 'weich') === 'weich',
      hoch = 0.03,
      W = GBWEG,
      H = kit(K, { art, zu: 'boden', k, boden: 0 }),
      S = W.sammler(),
      A = GBFORM.inhalt(P);
    let n = 0,
      holz = 0,
      ringe = [];
    bett(K, P, k, hoch - 0.008, weich);
    if (o.muster === 'pflaster') {
      // blocks sawn from squared timber, end up, laid in arcs from edge to edge – the arc passes the pressure on to the edging
      const a = 0.098,
        st = a + 0.006,
        Z = o.L && o.L.length > 1 ? W.zug(o.L) : null,
        KA = GBFORM.kasten(P),
        lang = Z ? Z.L : KA[1] - KA[0],
        breit = Z ? o.b || 1.2 : KA[3] - KA[2],
        // (a wide place: arcs of about 1.3 m side by side)
        bw = Z ? breit : breit / Math.max(1, Math.round(breit / 1.35)),
        stich = bw * 0.105,
        zeilen = Math.ceil((lang + 2 * stich) / st);
      for (let j = -1; j < zeilen; j++)
        for (let q = 0; q * bw < breit - 1e-6; q++) {
          const m = Math.max(3, Math.round(bw / st) + (j % 2 ? 1 : 0));
          for (let i = 0; i < m; i++) {
            const t = -bw / 2 + ((i + 0.5) / m) * bw,
              s = j * st + stich * (1 - ((2 * t) / bw) ** 2) - stich * 0.4,
              w = (-8 * stich * t) / (bw * bw),
              r = j * 977 + q * 131 + i * 7 + k;
            let x, y, ux, uy;
            if (Z) {
              if (s < 0 || s > lang) continue;
              const z = Z.bei(s),
                v = t;
              x = z.p[0] + z.n[0] * v;
              y = z.p[1] + z.n[1] * v;
              const e = [z.n[0] + z.u[0] * w, z.n[1] + z.u[1] * w];
              ux = e[1];
              uy = -e[0];
            } else {
              x = KA[0] + s;
              y = KA[2] + (q + 0.5) * bw + t;
              ux = 1;
              uy = -w;
            }
            if (GBFORM.abstand(P, x, y) < (weich ? 0.03 : 0.045)) continue;
            const l = Math.hypot(ux, uy) || 1,
              F = { o: [x, y, -0.04], u: [0, 0, 1], v: [ux / l, uy / l, 0], w: [-uy / l, ux / l, 0] },
              top = 0.04 + hoch + 0.012 + 0.007 * (h2(r, 3) - 0.5),
              b = a * (0.95 + 0.05 * h2(r, 4)),
              c = sec.kant(b, a * (0.95 + 0.05 * h2(r, 5)), (h2(r, 6) - 0.5) * 0.17, (h2(r, 7) - 0.5) * 0.17, 0.16);
            H.strang({
              F,
              sec: c,
              st: [
                [0.036, 1],
                [top, 0.965],
              ],
              ende: [false, true],
              k: r,
              bunt: 1.7,
            });
            n++;
            holz += a * a;
          }
        }
    } else {
      ringe = puzzle(P, k, { ueber: weich ? 0.03 : -0.01 });
      for (const q of ringe) {
        const gross = q.r > 0.115,
          kl = q.r < 0.052,
          sn = gross ? 12 : kl ? 6 : q.r < 0.065 ? 7 : 8,
          c = sec.rund(q.r, q.k + k, sn, 'r', 0.75),
          top = hoch + (gross ? 0.018 : 0.012) + 0.009 * (h2(q.k, k + 6) - 0.5),
          // laid by hand: none quite level
          kx = (h2(q.k, k + 7) - 0.5) * 0.035,
          ky = (h2(q.k, k + 8) - 0.5) * 0.035,
          F = rahmen([q.x, q.y, 0], [kx, ky, 1], [0, 1, 0]);
        H.strang({
          F,
          sec: c,
          st: !gross
            ? [
                [0.012, 1],
                [top, 0.985],
              ]
            : [
                [0.01, 1.005],
                [top - 0.005, 1],
                [top, 0.975],
              ],
          ende: [false, true],
          satz: true,
          k: q.k,
          bunt: 1.9,
        });
        n++;
        holz += Math.PI * q.r * q.r;
      }
    }
    H.fertig();
    // moss in the joints, more of it at the edges; blades of grass
    const KA = GBFORM.kasten(P),
      nm = Math.min(1500, Math.round(A * 55));
    for (let i = 0; i < nm; i++) {
      const x = mix(KA[0], KA[1], h2(i, k + 301)),
        y = mix(KA[2], KA[3], h2(i, k + 302)),
        s = GBFORM.abstand(P, x, y);
      if (s < 0.01 || h2(i, k + 303) > 0.32 + 0.6 * rausch(x * 1.7, y * 1.7, k + 5) + (s < 0.25 ? 0.3 : 0)) continue;
      if (ringe.some(q => Math.abs(q.x - x) < 0.22 && Math.hypot(q.x - x, q.y - y) < q.r - 0.004)) continue;
      const r = 0.012 + 0.018 * h2(i, k + 304),
        c = MOOS[Math.floor(h2(i, k + 305) * 4)];
      W.kuppe(S, x, y, hoch - 0.012, r, r * 0.8, 0.012 + r * 0.35, h2(i, k + 306) * TAU, c, { n: 6, k: i });
    }
    if (weich) {
      const Z = W.zug([...P, P[0]]),
        m = Math.min(900, Math.round(Z.L * 8));
      for (let i = 0; i < m; i++) {
        const q = Z.bei(((i + h2(i, k + 311)) / m) * Z.L),
          inn = GBFORM.drin(P, q.p[0] + q.n[0] * 0.03, q.p[1] + q.n[1] * 0.03) ? 1 : -1,
          w = (0.05 * h2(i, k + 312) - 0.01) * inn;
        W.buschel(S, q.p[0] + q.n[0] * w, q.p[1] + q.n[1] * w, q.n[0] * inn, q.n[1] * inn, i * 7 + k, 0.09, 4);
      }
    }
    W.ablegen(K, 'weg_lose', S);
    return { n, m2: A, holz, dicht: holz / A };
  }
  // short split posts side by side, end up, no two of one height; aussen: ±1 the side away from the covering
  function palisade(K, L, o = {}) {
    if (!L || L.length < 2) return 0;
    const Z = GBWEG.zug(L, !!o.zu),
      k = (o.k || 0) + 401,
      H = kit(K, { art: o.art || 'robinie', zu: o.zu2 || 'grau', k, boden: 0.05 });
    let s = 0.02,
      n = 0;
    while (s < Z.L - 0.03 && n < 1400) {
      const R = 0.075 + 0.03 * h2(n, k),
        w = 1.05 + 0.5 * h2(n, k + 1),
        b = 2 * R * Math.sin(w / 2) * 0.98,
        q = Z.bei(s + b / 2),
        h = 0.085 + 0.055 * h2(n, k + 2),
        au = o.aussen || 1,
        // the bark side outwards, the wedge's point towards the way
        n3 = [q.n[0] * au, q.n[1] * au, 0],
        r0 = R * 0.42,
        F0 = rahmen(
          [q.p[0] - n3[0] * (R * 0.7), q.p[1] - n3[1] * (R * 0.7), -0.05],
          [(h2(n, k + 3) - 0.5) * 0.05, (h2(n, k + 4) - 0.5) * 0.05, 1],
          n3
        );
      H.strang({
        F: F0,
        sec: sec.keil(R, n + k, Math.PI / 2 - w / 2, Math.PI / 2 + w / 2, r0, 's', 2),
        st: [
          [0, 1],
          [h + 0.05, 0.985, 0, 0.001],
        ],
        ende: [false, true],
        k: n,
        bunt: 1.8,
      });
      s += b;
      n++;
    }
    H.fertig();
    return n;
  }
  // ---------------- small coloured things (jars, bowls, fruit, handles) as one part with a colour per point: one draw call for all of them ----------------
  const FARBE = {
    tomate: 0xb8352a,
    orange: 0xd8842c,
    kiste: 0xa9855a,
    kartoffel: 0xa88a5c,
    tasse: 0xece8dc,
    ton: 0x9c5b3c,
    tonne: 0x2f4a3a,
    stiel: 0x94744e,
    sack: 0x1c1c1e,
    mulch: 0x54402c,
    blattgrau: 0x84936f,
    stroh: 0xc4a75f,
    brot: 0x9a6a3a,
  };
  const linear = hex =>
    [16, 8, 0].map(s => {
      const v = ((hex >> s) & 255) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
  // → parts for K.netz: { zyl(m, r0, r1, [x, y], z0, z1, n), kugel(m, [x, y, z], [rx, ry, rz], n), stab(m, a, b, [width, height], n), fertig(x) }
  function bunt() {
    let S = { pos: [], nor: [], c: [], tri: [], n: 0 };
    const p = (q, n, c) => {
        S.pos.push(q[0], q[1], q[2]);
        S.nor.push(n[0], n[1], n[2]);
        S.c.push(c[0], c[1], c[2]);
        return S.n++;
      },
      ton = (m, k) => linear(FARBE[m]).map(v => v * (0.9 + 0.2 * h2(k, 251)));
    return {
      hat: m => m in FARBE,
      zyl(m, r0, r1, o, z0, z1, n = 10) {
        const c = ton(m, S.n),
          A = [],
          B = [],
          D = [];
        for (let i = 0; i < n; i++) {
          const w = (i / n) * TAU,
            x = Math.cos(w),
            y = Math.sin(w);
          A.push(p([o[0] + x * r0, o[1] + y * r0, z0], [x, y, 0], c));
          B.push(p([o[0] + x * r1, o[1] + y * r1, z1], [x, y, 0], c));
          D.push(p([o[0] + x * r1, o[1] + y * r1, z1], [0, 0, 1], c));
        }
        const t = p([o[0], o[1], z1], [0, 0, 1], c);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          S.tri.push(A[i], A[j], B[j], A[i], B[j], B[i], D[i], D[j], t);
        }
      },
      kugel(m, o, r, n = 8) {
        const c = ton(m, S.n),
          K = [];
        for (let j = 0; j <= 4; j++) {
          const b = -Math.PI / 2 + (j / 4) * Math.PI,
            L = [];
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU,
              q = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
            L.push(
              p(
                [o[0] + q[0] * r[0], o[1] + q[1] * r[1], o[2] + q[2] * r[2]],
                norm([q[0] / r[0], q[1] / r[1], q[2] / r[2]]),
                c
              )
            );
          }
          K.push(L);
        }
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < n; i++) {
            const e = (i + 1) % n;
            if (j > 0) S.tri.push(K[j][i], K[j][e], K[j + 1][i]);
            if (j < 3) S.tri.push(K[j][e], K[j + 1][e], K[j + 1][i]);
          }
      },
      stab(m, a, b, q, n0) {
        const c = ton(m, S.n),
          F = von(a, b, n0),
          h = q[1] / 2,
          w = q[0] / 2;
        for (const [n, E] of [
          [
            [0, 0, 1],
            [
              [0, -w, h],
              [1, -w, h],
              [1, w, h],
              [0, w, h],
            ],
          ],
          [
            [0, 0, -1],
            [
              [0, w, -h],
              [1, w, -h],
              [1, -w, -h],
              [0, -w, -h],
            ],
          ],
          [
            [0, 1, 0],
            [
              [0, w, h],
              [1, w, h],
              [1, w, -h],
              [0, w, -h],
            ],
          ],
          [
            [0, -1, 0],
            [
              [0, -w, -h],
              [1, -w, -h],
              [1, -w, h],
              [0, -w, h],
            ],
          ],
          [
            [1, 0, 0],
            [
              [1, -w, -h],
              [1, w, -h],
              [1, w, h],
              [1, -w, h],
            ],
          ],
          [
            [-1, 0, 0],
            [
              [0, w, -h],
              [0, -w, -h],
              [0, -w, h],
              [0, w, h],
            ],
          ],
        ]) {
          const I = E.map(e => p(pt(F, e[0] * F.l, e[1], e[2]), ri(F, n[0], n[1], n[2]), c));
          S.tri.push(I[0], I[1], I[2], I[0], I[2], I[3]);
        }
      },
      // everything so far as one part; x: { ph, bt, bg }
      fertig(K, x) {
        if (!S.tri.length) return;
        const a = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
        S.pos.forEach((v, i) => {
          const j = i % 3;
          a[2 * j] = Math.min(a[2 * j], v);
          a[2 * j + 1] = Math.max(a[2 * j + 1], v);
        });
        K.netz(
          'weg_rand',
          Object.assign(
            {
              pos: S.pos,
              nor: S.nor,
              c: S.c,
              uv: S.pos.flatMap((v, i) => (i % 3 < 2 ? [v] : [])),
              tri: S.tri,
              a,
              vol: 0.0004,
            },
            x
          )
        );
        S = { pos: [], nor: [], c: [], tri: [], n: 0 };
      },
    };
  }

  // the words of a signpost: where each stands in the picture painted by gb_hirn3d.js (four rows of 512 × 64, breit: width by height)
  const WORTE = ['Bach', 'Wald', 'Werkstatt', 'Feuer'];
  // … each a strip of 512 × 64 of one picture of 1024 × 1024 (gb_hirn3d.js paints it, and again when a word came in); no room left: null
  let gemerkt = null; // told when a word is new
  function wort(t) {
    let i = WORTE.indexOf(t);
    if (i < 0 && WORTE.length < 32) {
      i = WORTE.push(t) - 1;
      if (gemerkt) gemerkt();
    }
    if (i < 0) return null;
    const b = Math.min(1, (t.length * 34 + 30) / 512) / 2,
      u = i % 2 ? 0.75 : 0.25,
      z = i >> 1;
    return { u0: u - b / 2, u1: u + b / 2, v0: 1 - (z + 1) / 16, v1: 1 - z / 16, breit: (b * 1024) / 64 };
  }
  return {
    WORTE,
    wort,
    beiWort: f => (gemerkt = f),
    bunt,
    kit,
    sec,
    rahmen,
    von,
    beule,
    key,
    belag,
    palisade,
    puzzle,
    inhalt,
    pt,
  };
})();
if (typeof window !== 'undefined') window.GBHIRN = GBHIRN;

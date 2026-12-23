// ===================== natur-strom 4: the devices as they stand in the garden (VSSBAU, pure) =====================
// Built from the parts of gbau/gb_bau.js (K: box, prism, pipe, stab …), neutral: no name, no mark, no maker's shape. The own frame of a device: its
// front looks to +y (that is where a module looks to), x along it, z up. Colours of the wires as an electrician knows them: plus red, minus black
// on the direct-current side; at 230 V brown, blue, green-yellow inside, a black sheath outside.
//   lage(anz)          how so many modules stand together: { sp, re, quer }
//   module(K, M, …)    one field of modules on its rails       kabel(K, P, r, m)  a wire along points
//   bau[id](K, o, w)   a device; hands back { top, info }
export const VSSBAU = (() => {
  const R = Math.PI / 180,
    { sin, cos, tan, max, min } = Math;
  const SPALT = 0.02;
  // one to four upright side by side, six and eight across in two rows: never longer than the 9 m a stand may have without a permit
  const lage = anz => (anz <= 4 ? { sp: anz, re: 1, quer: false } : { sp: anz / 2, re: 2, quer: true });
  const feld = (M, L) => {
    const mb = L.quer ? M.mass[1] : M.mass[0],
      mh = L.quer ? M.mass[0] : M.mass[1];
    return { mb, mh, b: L.sp * (mb + SPALT) - SPALT, h: L.re * (mh + SPALT) - SPALT };
  };
  function kabel(K, P, r = 0.006, m = 'sack') {
    for (let i = 0; i < P.length - 1; i++) K.stab(m, P[i], P[i + 1], [2 * r, 2 * r], { rund: 6, cast: false });
  }
  // what moves gets a mesh of its own: its material key is 'vsb:<name>:<material>' (gbau/gb_3d.js, vs/vs_strom_leben.js turns it)
  const beweglich = (K, name) => {
    const n = m => `vsb:${name}:${m}`;
    return Object.assign({}, K, {
      box: (m, ...r) => K.box(n(m), ...r),
      prism: (m, ...r) => K.prism(n(m), ...r),
      pipe: (m, ...r) => K.pipe(n(m), ...r),
      ball: (m, ...r) => K.ball(n(m), ...r),
      stab: (m, ...r) => K.stab(n(m), ...r),
    });
  };
  // a wire that hangs: from a to b through a sagging bow
  const bogen = (a, b, h, n = 6) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t - (k === 2 ? h * 4 * t * (1 - t) : 0));
    });
  // a field of modules: its lower edge at y = yF, z = z0, rising to −y. Rails across the slope, two under every row, clamps, junction boxes and
  // the wires of the row on the back
  function module(K, M, L, neig, yF, z0, o = {}) {
    const F = feld(M, L),
      c = cos(neig * R),
      s = sin(neig * R),
      n = [0, s, c],
      at = (x, t, ab) => [x, yF - t * c + ab * s, z0 + t * s + ab * c],
      xl = -F.b / 2,
      d = M.mass[2];
    K.teil('Schiene');
    for (let r = 0; r < L.re; r++)
      for (const q of [0.22, 0.78]) {
        const t = r * (F.mh + SPALT) + q * F.mh;
        K.stab('vs_alu', at(xl - 0.06, t, -0.022), at(xl + F.b + 0.06, t, -0.022), [0.04, 0.04], { n });
      }
    let i = 0;
    for (let r = 0; r < L.re; r++)
      for (let k = 0; k < L.sp; k++) {
        const x = xl + (k + 0.5) * F.mb + k * SPALT,
          t0 = r * (F.mh + SPALT),
          a = at(x, t0, d / 2),
          b = at(x, t0 + F.mh, d / 2);
        i++;
        K.teil('Modul', String(i));
        // frame, then the glass with its cells a hair above it
        K.stab(M.bif ? 'vs_rahmen' : 'vs_alu', a, b, [F.mb, d], { n });
        K.stab(
          'vs_zellen',
          at(x, t0 + 0.012, d + 0.0008),
          at(x, t0 + F.mh - 0.012, d + 0.0008),
          [F.mb - 0.024, 0.002],
          {
            n,
            uv1: L.quer ? 'q' : 'l',
            cast: false,
          }
        );
        K.teil('Klemme', String(i));
        for (const q of [0.22, 0.78])
          for (const sx of k ? [1] : [-1, 1]) {
            const p = x + sx * (F.mb / 2 + (sx > 0 && k < L.sp - 1 ? SPALT / 2 : 0.006)),
              t = t0 + q * F.mh;
            K.stab('vs_alu', at(p, t - 0.025, d + 0.003), at(p, t + 0.025, d + 0.003), [0.034, 0.006], {
              n,
              cast: false,
            });
          }
        K.teil('Kabel', String(i));
        // the junction boxes in the middle of the back, plus and minus to the neighbours
        for (const q of [-0.16, 0, 0.16])
          K.stab(
            'sack',
            at(x + q, t0 + F.mh * 0.5 - 0.03, -0.012),
            at(x + q, t0 + F.mh * 0.5 + 0.03, -0.012),
            [0.06, 0.022],
            { n, cast: false }
          );
        const e = k < L.sp - 1 ? x + F.mb + SPALT - 0.16 : x + F.mb * 0.42;
        kabel(K, bogen(at(x + 0.17, t0 + F.mh * 0.5, -0.02), at(e, t0 + F.mh * 0.5, -0.02), 0.05), 0.0032, 'sack');
      }
    return { F, at, n };
  }
  // ---------------------------------------------------------------- modules ----------------------------------------------------------------
  // on the ground: triangles of galvanised steel or of timber (o.traeger) on slabs, the lower edge half a metre over the grass (snow slides off, no blade
  // throws shade)
  const UNTEN = 0.5;
  function gestell(K, o, M) {
    const L = lage(+o.anz),
      F = feld(M, L),
      c = cos(o.neig * R),
      s = sin(o.neig * R),
      yF = (F.h * c) / 2,
      zO = UNTEN + F.h * s;
    K.phase(1);
    const nB = max(2, Math.round(F.b / 1.7) + 1),
      xs = Array.from({ length: nB }, (_, i) => -F.b / 2 + 0.22 + (i * (F.b - 0.44)) / (nB - 1));
    const holz = o.traeger === 'holz',
      q = [0.04, 0.04],
      A = (x, t, ab) => [x, yF - t * c + ab * s, UNTEN + t * s + ab * c];
    xs.forEach((x, i) => {
      K.teil('Platte', String(i + 1));
      for (const y of [yF - 0.02, -yF + 0.02]) K.box('beton', x - 0.2, x + 0.2, y - 0.2, y + 0.2, -0.01, 0.05, 'x');
      const u = A(x, 0.06, holz ? -0.085 : -0.066),
        ob = A(x, F.h - 0.06, holz ? -0.085 : -0.066);
      if (holz) {
        // built at home from squared timber, piece by piece on its slabs: a sleeper, two posts, the rafter, a brace; a third slab on the sleeper holds it down
        const b = String(i + 1),
          bolzen = (y, z) => K.pipe('stahl', 'x', [x + 0.092, y, z], 0.012, 0.011, { cap: true, seg: 6, cast: false });
        K.teil('Schwelle', b);
        K.stab('holz', [x, yF + 0.08, 0.1], [x, -yF - 0.08, 0.1], [0.06, 0.08]);
        for (const y of [u[1], ob[1]])
          K.box('stahl', x + 0.03, x + 0.034, y - 0.03, y + 0.03, 0.05, 0.11, 'z', { cast: false });
        for (const [e, w] of [
          [u, 'v'],
          [ob, 'h'],
        ]) {
          K.teil('Pfosten', b + w);
          K.stab('holz', [x + 0.06, e[1], 0.055], [x + 0.06, e[1], e[2] + 0.05], [0.06, 0.06]);
          bolzen(e[1], 0.1);
        }
        K.teil('Balken', b);
        K.stab('holz', A(x, -0.02, -0.085), A(x, F.h + 0.02, -0.085), [0.06, 0.08], { n: [0, s, c] });
        for (const e of [u, ob]) bolzen(e[1], e[2] - 0.02);
        if (zO > 1.1) {
          K.teil('Strebe', b);
          K.stab('holz', [x - 0.045, u[1] - 0.06, 0.12], [x - 0.045, ob[1], ob[2] * 0.6], [0.03, 0.06]);
        }
        K.teil('Ballast', b);
        K.box('beton', x - 0.2, x + 0.2, -0.2, 0.2, 0.142, 0.192, 'x');
        return;
      }
      K.teil('Bock', String(i + 1));
      K.stab('stahl', u, ob, q, { n: [0, s, c] });
      K.stab('stahl', [x, u[1], 0.05], [x, u[1], u[2]], q);
      K.stab('stahl', [x, ob[1], 0.05], [x, ob[1], ob[2]], q);
      K.stab('stahl', [x, u[1], 0.09], [x, ob[1], 0.09], [0.035, 0.035]);
      if (zO > 1.3) K.stab('stahl', [x, u[1] - 0.05, 0.1], [x, ob[1], ob[2] * 0.62], [0.03, 0.03]);
      for (const y of [u[1], ob[1]])
        K.box('stahl', x - 0.05, x + 0.05, y - 0.05, y + 0.05, 0.05, 0.058, 'x', { cast: false });
    });
    // one cross behind: the wind pushes sideways, too
    if (F.b > 1.6) {
      const y = A(0, F.h - 0.06, -0.066)[1] - (holz ? 0.045 : 0.025),
        z1 = zO - 0.15;
      K.teil('Kreuz');
      if (holz) {
        K.stab('moebel', [xs[0], y, 0.14], [xs[1], y, z1], [0.024, 0.048], { n: [0, 1, 0] });
        K.stab('moebel', [xs[1], y - 0.025, 0.14], [xs[0], y - 0.025, z1], [0.024, 0.048], { n: [0, 1, 0] });
      } else {
        K.stab('stahl', [xs[0], y, 0.12], [xs[1], y, z1], [0.03, 0.005]);
        K.stab('stahl', [xs[1], y - 0.008, 0.12], [xs[0], y - 0.008, z1], [0.03, 0.005]);
      }
    }
    K.phase(2);
    const G = module(K, M, L, o.neig, yF, UNTEN);
    // the two wires down the last post into the ground, in a conduit
    K.phase(3);
    K.teil('Ableitung');
    const xk = xs[nB - 1] + 0.05,
      yk = -yF + 0.09,
      a = G.at(F.b / 2 - 0.1, F.h * 0.55, -0.05);
    kabel(K, [a, [xk, yk, max(0.6, zO * 0.6)], [xk, yk, 0.42]], 0.0035, 'tomate');
    kabel(
      K,
      [
        [a[0] - 0.02, a[1], a[2]],
        [xk + 0.012, yk, max(0.6, zO * 0.6)],
        [xk + 0.012, yk, 0.42],
      ],
      0.0035,
      'sack'
    );
    K.pipe('sack', 'z', [xk + 0.006, yk, 0.2], 0.46, 0.0125);
    K.col(-F.b / 2, F.b / 2, -yF - 0.05, yF + 0.05, 0, min(2.2, zO));
    return { top: zO + 0.03, b: F.b, t: 2 * yF, anschl: [xk, yk, 0.1] };
  }
  // on a roof: hooks under the covering, rails, modules ten centimetres above it; o.hoch: the roof's height under the lower edge
  function dach(K, o, M) {
    const L = lage(+o.anz),
      F = feld(M, L),
      c = cos(o.neig * R),
      s = sin(o.neig * R),
      yF = (F.h * c) / 2,
      AB = 0.1,
      z0 = o.hoch + AB * c,
      A = (x, t, ab) => [x, yF - t * c + (AB + ab) * s, z0 + t * s + ab * c];
    const nH = max(2, Math.round(F.b / 1.1) + 1);
    K.phase(1);
    let i = 0;
    for (let r = 0; r < L.re; r++)
      for (const q of [0.22, 0.78])
        for (let k = 0; k < nH; k++) {
          const x = -F.b / 2 + 0.15 + (k * (F.b - 0.3)) / (nH - 1),
            t = r * (F.mh + SPALT) + q * F.mh;
          K.teil('Haken', String(++i));
          K.stab('stahl', A(x, t - 0.02, -0.04), A(x, t - 0.02, -0.098), [0.03, 0.006], { cast: false });
          K.stab('stahl', A(x, t - 0.02, -0.095), A(x, t + 0.16, -0.095), [0.03, 0.006], { n: [0, s, c], cast: false });
        }
    K.phase(2);
    const G = module(K, M, L, o.neig, yF + AB * s, z0);
    K.phase(3);
    K.teil('Ableitung');
    // down the slope beside the field to the eaves, then down the wall
    const xk = F.b / 2 + 0.1,
      a = G.at(F.b / 2 - 0.05, F.h * 0.5, -0.05),
      b = A(xk, 0.1, -0.07);
    for (const [m, dx] of [
      ['tomate', 0],
      ['sack', 0.012],
    ])
      kabel(
        K,
        [
          [a[0], a[1], a[2]],
          [xk + dx, A(0, F.h * 0.5, -0.07)[1], A(0, F.h * 0.5, -0.07)[2]],
          [xk + dx, b[1], b[2]],
        ],
        0.0035,
        m
      );
    return { top: z0 + F.h * s + 0.03, b: F.b, t: 2 * yF, dach: true, anschl: [xk, b[1], b[2]] };
  }
  // at a wall: upright or leaning out a little, on brackets
  function wand(K, o, M) {
    const L = lage(+o.anz),
      F = feld(M, L),
      c = cos(o.neig * R),
      s = sin(o.neig * R),
      t = F.h * c,
      yW = -t / 2 - 0.09, // the wall
      yF = t / 2,
      z0 = o.hoch,
      A = (x, q, ab) => [x, yF - q * c + ab * s, z0 + q * s + ab * c];
    const nB = max(2, Math.round(F.b / 1.7) + 1);
    K.phase(1);
    for (let k = 0; k < nB; k++) {
      const x = -F.b / 2 + 0.2 + (k * (F.b - 0.4)) / (nB - 1),
        u = A(x, 0.08, -0.06),
        ob = A(x, F.h - 0.08, -0.06);
      K.teil('Konsole', String(k + 1));
      K.stab('stahl', u, ob, [0.035, 0.035], { n: [0, s, c] });
      K.stab('stahl', [x, yW, u[2]], u, [0.035, 0.035]);
      K.stab('stahl', [x, yW, ob[2]], ob, [0.035, 0.035]);
      K.box('stahl', x - 0.03, x + 0.03, yW, yW + 0.008, u[2] - 0.08, ob[2] + 0.08, 'z');
    }
    K.phase(2);
    const G = module(K, M, L, o.neig, yF, z0);
    K.phase(3);
    K.teil('Ableitung');
    const a = G.at(F.b / 2 - 0.1, F.h * 0.4, -0.05),
      xk = F.b / 2 + 0.05;
    kabel(K, [a, [xk, yW + 0.02, a[2]], [xk, yW + 0.02, 0.3]], 0.0035, 'tomate');
    kabel(
      K,
      [
        [a[0], a[1], a[2] - 0.02],
        [xk + 0.012, yW + 0.02, a[2] - 0.02],
        [xk + 0.012, yW + 0.02, 0.3],
      ],
      0.0035,
      'sack'
    );
    if (z0 < 2) K.col(-F.b / 2, F.b / 2, yW, yF, max(0, z0 - 0.1), z0 + F.h * s);
    return { top: z0 + F.h * s, b: F.b, t: max(0.2, t + 0.1), dach: true, anschl: [xk, yW + 0.03, 0.3] };
  }
  // the foldable one: four leaves on two props, a carrying handle, the wire in the grass
  function falt(K, o, M) {
    const b = M.mass[1],
      h = M.mass[0],
      c = cos(o.neig * R),
      s = sin(o.neig * R),
      yF = (h * c) / 2,
      n = [0, s, c],
      A = (x, t, ab) => [x, yF - t * c + ab * s, 0.03 + t * s + ab * c];
    K.phase(1);
    for (let i = 0; i < 4; i++) {
      const x = -b / 2 + (i + 0.5) * (b / 4),
        w = b / 4 - 0.012,
        k = (i % 2 ? 1 : -1) * 0.004; // never quite flat: it hangs in its cloth hinges
      K.teil('Feld', String(i + 1));
      K.stab('vs_stoff', A(x, 0, 0.006 + k), A(x, h, 0.006 - k), [w + 0.012, 0.012], { n });
      K.stab('vs_zellen', A(x, 0.03, 0.0135 + k), A(x, h - 0.03, 0.0135 - k), [w - 0.04, 0.002], {
        n,
        uv1: 'l',
        cast: false,
      });
      for (const t of [0.02, h - 0.02])
        K.stab('stahl', A(x - 0.012, t, 0.014), A(x + 0.012, t, 0.014), [0.024, 0.003], { n, cast: false });
    }
    K.teil('Stütze');
    for (const x of [-b / 4, b / 4])
      K.stab('vs_stoff', A(x, h * 0.86, 0), [x, yF - h * c - 0.28 * s, 0.012], [0.22, 0.008]);
    K.teil('Griff');
    kabel(K, [A(-0.07, h, 0), A(-0.05, h + 0.05, 0), A(0.05, h + 0.05, 0), A(0.07, h, 0)], 0.01, 'vs_stoff');
    K.phase(2);
    K.teil('Ableitung');
    kabel(
      K,
      [
        A(b / 2 - 0.1, 0.1, -0.02),
        [b / 2 + 0.05, -0.1, 0.012],
        [b / 2 + 0.2, -0.35, 0.01],
        [b / 2 + 0.16, -0.55, 0.01],
      ],
      0.005,
      'sack'
    );
    K.col(-b / 2, b / 2, -yF, yF, 0, h * s);
    return { top: h * s + 0.05, b, t: 2 * yF + 0.2, anschl: [b / 2 + 0.16, -0.5, 0.02] };
  }
  // ---------------------------------------------------------------- sockets, plugs, boxes ----------------------------------------------------------------
  // a socket seen from +y at (x, z) of a face at y: rim, well, the two earth clips
  function dose(K, x, y, z, m = 'vs_weiss', r = 0.021) {
    K.pipe(m, 'y', [x, y + 0.002, z], 0.004, r + 0.005, { cap: true, seg: 18 });
    K.pipe('sack', 'y', [x, y + 0.0045, z], 0.0012, r - 0.002, { cap: true, seg: 18 });
    for (const s of [-1, 1]) {
      K.box(
        'stahl',
        x - 0.003,
        x + 0.003,
        y + 0.004,
        y + 0.0062,
        z + s * (r - 0.004) - 0.003,
        z + s * (r - 0.004) + 0.003,
        'x',
        { cast: false }
      );
      K.pipe('stahl', 'y', [x + s * 0.0095, y + 0.0052, z], 0.0008, 0.0028, { cap: true, seg: 8 });
    }
  }
  // a plug in it with its wire going down
  function stecker(K, x, y, z, bis) {
    K.pipe('sack', 'y', [x, y + 0.022, z], 0.036, 0.0185, { cap: true, seg: 14 });
    kabel(
      K,
      [[x, y + 0.036, z], [x, y + 0.06, z - 0.03], [x + (bis[0] - x) * 0.3, y + 0.05, z * 0.35], bis],
      0.0042,
      'sack'
    );
  }
  // a box with a chamfer all round its front – nothing one can buy has a knife's edge
  function gehaeuse(K, m, x0, x1, y0, y1, z0, z1, f = 0.02) {
    K.prism(m, 'x', x0, x1, [
      [y0 + f, z0],
      [y1 - f, z0],
      [y1, z0 + f],
      [y1, z1 - f],
      [y1 - f, z1],
      [y0 + f, z1],
      [y0, z1 - f],
      [y0, z0 + f],
    ]);
  }
  // ---------------------------------------------------------------- the power station ----------------------------------------------------------------
  function kasten(K, x, w, d, h, z, zweit) {
    const f = 0.022;
    K.teil(zweit ? 'Zusatzakku' : 'Gehäuse');
    gehaeuse(K, 'vs_dunkel', x - w / 2, x + w / 2, -d / 2, d / 2, z + 0.015, z + h, f);
    // a lighter band round the middle, the feet, the handles on both sides
    gehaeuse(
      K,
      'vs_grau',
      x - w / 2 - 0.003,
      x + w / 2 + 0.003,
      -d / 2 - 0.003,
      d / 2 + 0.003,
      z + h * 0.62,
      z + h * 0.7,
      f
    );
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.pipe('sack', 'z', [x + sx * (w / 2 - 0.05), sy * (d / 2 - 0.045), z + 0.008], 0.016, 0.016, { cap: true });
    for (const sx of [-1, 1]) {
      const gx = x + sx * (w / 2 + 0.014);
      K.box('vs_dunkel', gx - 0.012, gx + 0.012, -d * 0.24, d * 0.24, z + h - 0.055, z + h - 0.03, 'y');
      for (const y of [-d * 0.24, d * 0.24])
        K.box(
          'vs_dunkel',
          min(gx, x + sx * (w / 2)) - 0.004,
          max(gx, x + sx * (w / 2)) + 0.004,
          y - 0.014,
          y + 0.014,
          z + h - 0.07,
          z + h - 0.03,
          'x'
        );
      // the fan's slats
      for (let i = 0; i < 6; i++)
        K.box(
          'sack',
          x + sx * (w / 2 + 0.0005) - 0.001,
          x + sx * (w / 2 + 0.0005) + 0.001,
          -d * 0.28,
          d * 0.28,
          z + h * 0.2 + i * 0.018,
          z + h * 0.2 + i * 0.018 + 0.007,
          'y',
          { cast: false }
        );
    }
  }
  function station(K, o, S) {
    const [w, d, h] = S.mass,
      ax = +o.zusatz || 0,
      z0 = 0.1,
      y = d / 2;
    K.phase(1);
    // it stands on a slatted board: cold and damp come from the floor
    K.teil('Rost');
    const bw = w + ax * (w + 0.1) + 0.14,
      bx = (ax * (w + 0.1)) / 2;
    for (const yy of [-d / 2 + 0.03, d / 2 - 0.03])
      K.box('holz', bx - bw / 2, bx + bw / 2, yy - 0.025, yy + 0.025, 0, 0.075, 'x');
    for (let i = 0, n = Math.round(bw / 0.12); i < n; i++) {
      const x = bx - bw / 2 + ((i + 0.5) * bw) / n;
      K.box('moebel', x - 0.047, x + 0.047, -d / 2 - 0.05, d / 2 + 0.05, 0.075, z0, 'y');
    }
    K.phase(2);
    kasten(K, 0, w, d, h, z0, false);
    // the face: display, buttons, sockets
    const f = y + 0.0005,
      dh = min(0.075, h * 0.24),
      zd = z0 + h * 0.8;
    K.teil('Front');
    K.box('sack', -w * 0.17, w * 0.17, f, f + 0.003, zd - dh / 2, zd + dh / 2, 'x', { cast: false });
    K.box('vs_anzeige', -w * 0.15, -w * 0.03, f + 0.003, f + 0.0036, zd - dh * 0.24, zd + dh * 0.24, 'x', {
      cast: false,
    });
    for (let i = 0; i < 5; i++)
      K.box(
        i < 4 ? 'vs_gruen' : 'vs_grau',
        w * (0.01 + i * 0.027),
        w * (0.028 + i * 0.027),
        f + 0.003,
        f + 0.0036,
        zd - dh * 0.2,
        zd + dh * 0.2,
        'x',
        { cast: false }
      );
    const n = o.produkt === 's1' ? 2 : 4,
      zs = z0 + h * 0.4;
    for (let i = 0; i < n; i++) dose(K, w * 0.06 + i * min(0.062, (w * 0.4) / n), f, zs);
    // USB on the left, the round one of the car
    for (let i = 0; i < 4; i++)
      K.box('sack', -w * 0.42 + i * 0.024, -w * 0.42 + i * 0.024 + 0.014, f, f + 0.002, zs + 0.012, zs + 0.019, 'x', {
        cast: false,
      });
    K.pipe('sack', 'y', [-w * 0.36, f + 0.002, zs - 0.025], 0.004, 0.014, { cap: true });
    K.pipe('vs_gruen', 'y', [-w * 0.18, f + 0.002, zs - 0.025], 0.003, 0.006, { cap: true, cast: false });
    K.phase(3);
    K.teil('Anschluss');
    // plugged in: a lead to the garden from the first socket, the two module wires at the back
    stecker(K, w * 0.06, f, zs, [w * 0.12, d / 2 + 0.17, 0.012]);
    for (const [m, dx] of [
      ['tomate', 0],
      ['sack', 0.025],
    ])
      kabel(
        K,
        [
          [w * 0.2 + dx, -d / 2 + 0.002, z0 + h * 0.35],
          [w * 0.2 + dx, -d / 2 - 0.05, z0 + h * 0.33],
          [w * 0.24 + dx, -d / 2 - 0.07, 0.012],
        ],
        0.0035,
        m
      );
    for (let i = 0; i < ax; i++) {
      const x = (i + 1) * (w + 0.1);
      kasten(K, x, w, d, h, z0, true);
      kabel(
        K,
        bogen([x - w / 2 + 0.05, f, z0 + h * 0.2], [x - w - 0.1 + w / 2 - 0.05, f, z0 + h * 0.2], 0.03).map((p, j) => [
          p[0],
          p[1] + 0.03 * sin((j / 6) * Math.PI),
          p[2],
        ]),
        0.009,
        'sack'
      );
    }
    K.col(bx - bw / 2, bx + bw / 2, -d / 2 - 0.05, d / 2 + 0.05, 0, z0 + h);
    return { top: z0 + h, b: w, t: d };
  }
  // ---------------------------------------------------------------- the „Stromzentrale“ ----------------------------------------------------------------
  // everything on one board, in the order the current takes: modules → switch → charge controller → fuse → battery → fuse → inverter → board with
  // residual-current device and breakers → sockets. One sees the way.
  // (thought from left to right as one reads it: who stands before it has +x on the left – so it is built through a mirror)
  const spiegel = (K, dy = 0) => ({
    phase: K.phase,
    teil: K.teil,
    box: (m, x0, x1, y0, y1, ...r) => K.box(m, -x1, -x0, y0 + dy, y1 + dy, ...r),
    prism: (m, ax, a0, a1, P, x) =>
      K.prism(
        m,
        ax,
        -a1,
        -a0,
        P.map(p => [p[0] + dy, p[1]]),
        x
      ), // (only prisms that run along x)
    pipe: (m, ax, c, l, r, x) => K.pipe(m, ax, [-c[0], c[1] + dy, c[2]], l, r, x),
    stab: (m, a, b, q, x) => K.stab(m, [-a[0], a[1] + dy, a[2]], [-b[0], b[1] + dy, b[2]], q, x),
    col: (x0, x1, y0, y1, ...r) => K.col(-x1, -x0, y0 + dy, y1 + dy, ...r),
  });
  // outside the switchboard gets a cupboard of its own: larch boards, a tin roof that sheds the rain to the front, air from below and out at the top, two
  // doors on long hinges (built wide open: vs/vs_strom_leben.js closes and opens them). Its floor stands on slabs, clear of the wet ground
  const SCHRANK = { b: 1.42, t: 0.56, h: 2.08 };
  function schrank(K) {
    const { b, t } = SCHRANK,
      d = 0.022,
      zR = y => 2.045 - ((y + t / 2) / (t + 0.1)) * 0.12; // the underside of its roof
    K.phase(1);
    K.teil('Schrank');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.box('platte', sx * 0.52 - 0.15, sx * 0.52 + 0.15, sy * 0.15 - 0.11, sy * 0.15 + 0.11, -0.04, 0.015, 'x');
    for (const y of [-0.17, 0.17]) K.box('holz', -b / 2 + 0.03, b / 2 - 0.03, y - 0.03, y + 0.03, 0.015, 0.075, 'x');
    K.box('moebel', -b / 2 + d, b / 2 - d, -t / 2 + d, t / 2 - 0.012, 0.075, 0.095, 'x');
    K.box('moebel', -b / 2, b / 2, -t / 2, -t / 2 + d, 0.06, 2.02, 'z');
    K.box('vs_faser', -b / 2 + d, b / 2 - d, -t / 2 + d, -t / 2 + d + 0.008, 0.095, 2.0, 'z', { cast: false }); // (lined: nothing burns behind the battery)
    const n = 4,
      w = (t - d) / n;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? -b / 2 : b / 2 - d;
      for (let i = 0; i < n; i++) {
        const y = -t / 2 + d + i * w;
        K.box('moebel', x0, x0 + d, y + 0.0015, y + w - 0.0015, 0.06, zR(y + w) - 0.004, 'z');
      }
      // a corner post inside, the louvres low and high
      K.box(
        'holz',
        s < 0 ? x0 + d : x0 - 0.045,
        s < 0 ? x0 + d + 0.045 : x0,
        t / 2 - 0.05,
        t / 2 - 0.004,
        0.095,
        1.92,
        'z'
      );
      for (const z of [0.24, 1.78])
        for (let i = 0; i < 4; i++)
          K.stab(
            'stahl',
            [s * (b / 2 + 0.001), -0.1, z + i * 0.028],
            [s * (b / 2 + 0.001), 0.12, z + i * 0.028],
            [0.012, 0.012],
            { rund: 6, cast: false }
          );
    }
    // the roof: boards, tin with a folded edge
    const [y0, y1] = [-t / 2 - 0.004, t / 2 + 0.12];
    K.teil('Schrankdach');
    for (const [m, x, ab, dick, vor] of [
      ['moebel', b / 2 + 0.05, 0, 0.02, 0],
      ['dach_blech', b / 2 + 0.065, 0.02, 0.004, 0.014],
    ])
      K.prism(m, 'x', -x, x, [
        [y0, zR(y0) + ab],
        [y1 + vor, zR(y1 + vor) + ab],
        [y1 + vor, zR(y1 + vor) + ab + dick],
        [y0, zR(y0) + ab + dick],
      ]);
    K.box('dach_blech', -b / 2 - 0.065, b / 2 + 0.065, y1 + 0.012, y1 + 0.015, zR(y1) - 0.012, zR(y1) + 0.022, 'x');
    for (const s of [-1, 1])
      K.prism('dach_blech', 'x', s * (b / 2 + 0.0635) - 0.0015, s * (b / 2 + 0.0635) + 0.0015, [
        [y0, zR(y0) - 0.012],
        [y1 + 0.014, zR(y1) - 0.012],
        [y1 + 0.014, zR(y1) + 0.022],
        [y0, zR(y0) + 0.022],
      ]);
    // the lines come up in a pipe beside it, the earth rod with its wire
    K.teil('Leerrohr');
    K.pipe('vs_grau', 'z', [b / 2 + 0.032, -t / 2 + 0.08, 0.16], 0.42, 0.025, { seg: 12 });
    K.pipe('vs_grau', 'x', [b / 2 + 0.018, -t / 2 + 0.08, 0.37], 0.05, 0.025, { seg: 12, cap: true });
    K.pipe('messing', 'z', [-b / 2 - 0.12, -t / 2 + 0.1, 0.0], 0.16, 0.01, { cap: true });
    kabel(
      K,
      [
        [-b / 2 - 0.12, -t / 2 + 0.1, 0.055],
        [-b / 2 - 0.05, -t / 2 + 0.1, 0.1],
        [-b / 2 + 0.01, -t / 2 + 0.1, 0.16],
      ],
      0.005,
      'vs_erde'
    );
    // two doors: five boards each, rails and a brace that hangs them on their hinges
    const bt = b / 2 - 0.004,
      yh = t / 2,
      zu = 0.085,
      zo = 1.915;
    for (const s of [-1, 1]) {
      const T = beweglich(K, s < 0 ? 'tuerL' : 'tuerR'),
        aus = s * (b / 2), // its outer skin lies beyond this line while it stands open
        x = (a, e) => (s < 0 ? [aus - e, aus - a] : [aus + a, aus + e]);
      T.teil('Schranktür');
      for (let i = 0; i < 5; i++)
        T.box('moebel', ...x(0, d), yh + (i * bt) / 5 + 0.0015, yh + ((i + 1) * bt) / 5 - 0.0015, zu, zo, 'z');
      for (const z of [0.3, 1.6]) {
        T.box('moebel', ...x(-0.02, 0), yh + 0.05, yh + bt - 0.03, z, z + 0.095, 'y');
        // the strap of the hinge outside, its pin at the corner
        T.box('stahl', ...x(d, d + 0.004), yh + 0.01, yh + 0.4, z + 0.03, z + 0.062, 'y', { cast: false });
        T.pipe('stahl', 'z', [aus + s * (d / 2), yh - 0.004, z + 0.046], 0.075, 0.009, { cap: true });
        for (const q of [0.1, 0.22, 0.34])
          T.pipe('stahl', 'x', [aus + s * (d + 0.005), yh + q, z + 0.046], 0.004, 0.007, {
            cap: true,
            seg: 8,
            cast: false,
          });
      }
      T.stab('moebel', [aus - s * 0.01, yh + 0.1, 0.4], [aus - s * 0.01, yh + bt - 0.12, 1.6], [0.09, 0.02], {
        n: [s, 0, 0],
      });
      if (s > 0) {
        T.pipe('stahl', 'x', [aus + d + 0.012, yh + bt - 0.06, 1.05], 0.024, 0.011, { cap: true });
        T.stab(
          'stahl',
          [aus + d + 0.026, yh + bt - 0.06, 1.05],
          [aus + d + 0.026, yh + bt - 0.19, 1.05],
          [0.02, 0.012],
          { rund: 8 }
        );
      } else {
        // the general sign for dangerous voltage
        const q = (m, h, tief, dz = 0) =>
          T.prism(
            m,
            'x',
            ...x(tief, tief + 0.0015),
            [
              [yh + bt / 2 - h * 0.577, 1.34 - h / 3 + dz],
              [yh + bt / 2 + h * 0.577, 1.34 - h / 3 + dz],
              [yh + bt / 2, 1.34 + (h * 2) / 3 + dz],
            ],
            { cast: false }
          );
        q('sack', 0.165, d);
        q('vs_gelb', 0.14, d + 0.0015);
        const c = [yh + bt / 2, 1.345];
        T.prism(
          'sack',
          'x',
          ...x(d + 0.003, d + 0.0045),
          [
            [c[0] + 0.012, c[1] + 0.05],
            [c[0] - 0.014, c[1] + 0.004],
            [c[0] + 0.0, c[1] + 0.004],
            [c[0] - 0.006, c[1] - 0.034],
            [c[0] + 0.018, c[1] + 0.014],
            [c[0] + 0.004, c[1] + 0.014],
          ].map(p => [p[0], p[1]]),
          { cast: false }
        );
      }
    }
    K.col(-b / 2, b / 2, -t / 2, t / 2, 0, 2.05);
    return {
      tuerL: { um: [-b / 2, yh, 0], achse: [0, 0, 1], zu: -90, auf: 22 },
      tuerR: { um: [b / 2, yh, 0], achse: [0, 0, 1], zu: 90, auf: -22 },
    };
  }
  function zentrale(K0, o) {
    const K = spiegel(K0, o.schrank ? -0.1 : -0.035),
      dreh = o.schrank ? schrank(K0) : null;
    const gross = o.sys !== '12',
      B = 1.3,
      y0 = -0.11, // the board's face
      m = 'sack';
    K.phase(1);
    K.teil('Tafel');
    // two posts and a board of fibre cement (makers ask for a ground that does not burn): its back stays free, it can stand at any wall; in the cupboard it
    // hangs on two battens
    for (const x of [-B / 2 + 0.05, B / 2 - 0.05]) {
      if (o.schrank) {
        K.box('holz', x - 0.025, x + 0.025, y0 - 0.047, y0 - 0.022, 0.7, 1.92, 'z');
        continue;
      }
      K.box('holz', x - 0.035, x + 0.035, y0 - 0.095, y0 - 0.022, 0, 1.98, 'z');
      K.box('holz', x - 0.035, x + 0.035, y0 - 0.095, y0 + 0.28, 0, 0.06, 'y');
    }
    const zt = o.schrank ? 1.93 : 1.98;
    K.box('vs_faser', -B / 2, B / 2, y0 - 0.022, y0, 0.72, zt, 'x');
    for (const x of [-B / 2 + 0.05, 0, B / 2 - 0.05])
      for (const z of [0.78, zt - 0.05])
        K.pipe('stahl', 'y', [x, y0 + 0.001, z], 0.004, 0.006, { cap: true, seg: 6, cast: false });
    if (!o.schrank) K.box('moebel', -B / 2, B / 2, y0 - 0.02, y0 + 0.36, 0.06, 0.085, 'x');
    const f = y0;
    K.phase(2);
    // charge controller, left at the top: cooling fins above and below, a small light; a second one beside it for a second field (its own light, its own volts)
    const rx = -0.42,
      rz = 1.42,
      rh = gross ? 0.22 : 0.13,
      REG = [[rx, gross ? 0.2 : 0.14]].concat(o.regler === '2' ? [[-0.205, gross ? 0.165 : 0.14]] : []);
    for (const [cx, rw] of REG) {
      K.teil('Laderegler');
      gehaeuse(K, 'vs_regler', cx - rw / 2, cx + rw / 2, f, f + 0.075, rz, rz + rh, 0.01);
      for (let i = 0; i < 7; i++)
        K.box(
          'vs_regler',
          cx - rw / 2 + 0.008 + (i * (rw - 0.02)) / 6,
          cx - rw / 2 + 0.012 + (i * (rw - 0.02)) / 6,
          f + 0.075,
          f + 0.082,
          rz + 0.045,
          rz + rh - 0.01,
          'z',
          { cast: false }
        );
      K.box('sack', cx - rw / 2 + 0.008, cx + rw / 2 - 0.008, f + 0.06, f + 0.0765, rz + 0.004, rz + 0.034, 'x', {
        cast: false,
      });
      K.pipe('vs_gruen', 'y', [cx + rw * 0.3, f + 0.084, rz + rh - 0.025], 0.003, 0.004, { cap: true, cast: false });
      // the modules' switch: red knob on yellow
      K.teil('Modulschalter');
      K.box('vs_weiss', cx - 0.045, cx + 0.045, f, f + 0.055, 1.74, 1.86, 'z');
      K.box('vs_gelb', cx - 0.034, cx + 0.034, f + 0.055, f + 0.058, 1.766, 1.834, 'z', { cast: false });
      K.pipe('tomate', 'y', [cx, f + 0.066, 1.8], 0.018, 0.02, { cap: true });
      K.box('tomate', cx - 0.006, cx + 0.006, f + 0.07, f + 0.084, 1.777, 1.823, 'z', { cast: false });
    }
    // main fuses between battery and everything else, plus and minus rail under clear covers
    K.teil('Sicherung');
    for (const [k, x] of [
      [0, -0.17],
      [1, -0.06],
    ]) {
      K.box('sack', x - 0.035, x + 0.035, f, f + 0.03, 1.02, 1.17, 'z');
      K.box('vs_glut', x - 0.014, x + 0.014, f + 0.03, f + 0.046, 1.055, 1.135, 'z', { cast: false });
      for (const z of [1.035, 1.155]) K.pipe('messing', 'y', [x, f + 0.036, z], 0.012, 0.007, { cap: true, seg: 6 });
    }
    K.teil('Schiene');
    for (const [z, mm] of [
      [0.93, 'tomate'],
      [0.83, 'sack'],
    ]) {
      K.box(mm, -0.3, 0.08, f, f + 0.018, z - 0.022, z + 0.022, 'x');
      K.box('messing', -0.28, 0.06, f + 0.018, f + 0.022, z - 0.01, z + 0.01, 'x', { cast: false });
      for (let i = 0; i < 6; i++)
        K.pipe('stahl', 'y', [-0.25 + i * 0.056, f + 0.026, z], 0.01, 0.006, { cap: true, seg: 6 });
    }
    // inverter in the middle, on the right the board with its breakers and two sockets under it
    K.teil('Wechselrichter');
    const ix = 0.03,
      iw = gross ? 0.275 : 0.16,
      ih = gross ? 0.5 : 0.26,
      iz = gross ? 1.3 : 1.42;
    gehaeuse(K, 'vs_regler', ix - iw / 2, ix + iw / 2, f, f + (gross ? 0.14 : 0.1), iz, iz + ih, 0.016);
    K.box(
      'vs_grau',
      ix - iw / 2 + 0.02,
      ix + iw / 2 - 0.02,
      f + (gross ? 0.14 : 0.1),
      f + (gross ? 0.142 : 0.102),
      iz + ih * 0.35,
      iz + ih - 0.03,
      'z',
      { cast: false }
    );
    for (let i = 0; i < 3; i++)
      K.pipe(
        i ? 'vs_grau' : 'vs_gruen',
        'y',
        [ix - 0.03 + i * 0.03, f + (gross ? 0.143 : 0.103), iz + ih * 0.22],
        0.003,
        0.004,
        { cap: true, cast: false }
      );
    K.phase(3);
    K.teil('Verteiler');
    const vx = 0.44,
      vz = 1.4;
    K.box('vs_weiss', vx - 0.15, vx + 0.15, f, f + 0.095, vz, vz + 0.3, 'z');
    K.box('vs_grau', vx - 0.125, vx + 0.125, f + 0.095, f + 0.098, vz + 0.105, vz + 0.205, 'x', { cast: false });
    // a residual-current device four modules wide, then the breakers: every one its toggle
    for (let i = 0; i < 6; i++) {
      const x = vx - 0.112 + i * 0.0365 + (i ? 0.02 : 0.009),
        b = i ? 0.0165 : 0.034;
      K.box('vs_weiss', x - b, x + b, f + 0.098, f + 0.106, vz + 0.115, vz + 0.195, 'z', { cast: false });
      K.box(i ? 'sack' : 'vs_blau', x - 0.006, x + 0.006, f + 0.106, f + 0.118, vz + 0.155, vz + 0.175, 'z', {
        cast: false,
      });
    }
    K.box('vs_gelb', vx - 0.098, vx - 0.088, f + 0.106, f + 0.11, vz + 0.125, vz + 0.135, 'z', { cast: false });
    K.teil('Steckdose');
    for (const x of [vx - 0.05, vx + 0.05]) {
      K.box('vs_weiss', x - 0.04, x + 0.04, f, f + 0.012, 1.13, 1.21, 'z');
      dose(K, x, f + 0.012, 1.17);
    }
    K.phase(2);
    const nA = o.sys === '48x2' ? 2 : 1;
    // outside: its compartment, 4 cm of wood fibre round it, a mat with a thin wire under it (the front panel stands beside it while one looks)
    if (o.schrank) {
      K.teil('Akkufach');
      const h = gross ? 0.1 + nA * 0.185 + 0.02 : 0.36,
        b = gross ? 0.25 : 0.2;
      for (const s of [-1, 1])
        K.box('vsw_holzfaser', s * (b + 0.02) - 0.02, s * (b + 0.02) + 0.02, f - 0.04, f + 0.33, 0.096, h, 'z');
      K.box('vsw_holzfaser', -b - 0.04, b + 0.04, f - 0.04, f + 0.33, h, h + 0.04, 'x');
      K.box('vsw_holzfaser', 0.4, 0.44, f - 0.02, f + 0.28, 0.096, 0.096 + 0.3, 'y'); // the front panel, put aside
      K.box('vs_dunkel', -b + 0.01, b - 0.01, f + 0.0, f + 0.32, 0.0955, 0.0985, 'x', { cast: false });
    }
    // the battery below: flat 19-inch blocks on top of each other, or two upright blocks
    K.teil('Akku');
    if (gross)
      for (let i = 0; i < nA; i++) {
        const z = 0.1 + i * 0.185,
          by = f + 0.02;
        gehaeuse(K, 'vs_grau', -0.221, 0.221, by - 0.08, by + 0.33, z, z + 0.161, 0.006);
        K.box('vs_dunkel', -0.221, 0.221, by + 0.33, by + 0.334, z + 0.004, z + 0.157, 'x', { cast: false });
        for (const s of [-1, 1]) {
          K.stab('stahl', [s * 0.185, by + 0.36, z + 0.045], [s * 0.185, by + 0.36, z + 0.116], [0.01, 0.01], {
            rund: 8,
          });
          for (const zz of [0.045, 0.116])
            K.stab('stahl', [s * 0.185, by + 0.334, z + zz], [s * 0.185, by + 0.36, z + zz], [0.01, 0.01], { rund: 8 });
        }
        for (let j = 0; j < 6; j++)
          K.pipe(j < 5 ? 'vs_gruen' : 'vs_grau', 'y', [-0.05 + j * 0.02, by + 0.335, z + 0.12], 0.002, 0.004, {
            cap: true,
            cast: false,
          });
        K.pipe('tomate', 'y', [0.1, by + 0.34, z + 0.05], 0.014, 0.011, { cap: true });
        K.pipe('sack', 'y', [0.14, by + 0.34, z + 0.05], 0.014, 0.011, { cap: true });
      }
    else {
      gehaeuse(K, 'vs_dunkel', -0.165, 0.165, f + 0.06, f + 0.232, 0.09, 0.3, 0.008);
      for (const [mm, x] of [
        ['tomate', -0.12],
        ['sack', 0.12],
      ])
        K.pipe(mm, 'z', [x, f + 0.146, 0.31], 0.024, 0.016, { cap: true });
    }
    // the wires, in the order of the current
    K.phase(3);
    K.teil('Kabel');
    const y = f + 0.012,
      dick = gross ? 0.0065 : 0.0055,
      zP = 0.1 + (nA - 1) * 0.185 + 0.05; // the poles of the upper block
    for (const [cx] of REG)
      for (const [mm, dx] of [
        ['tomate', -0.012],
        ['sack', 0.012],
      ])
        for (const [z1, z0] of [
          [zt, 1.86], // from the roof
          [1.74, rz + rh],
        ])
          kabel(
            K,
            [
              [cx + dx, y, z1],
              [cx + dx, y, z0],
            ],
            0.0034,
            mm
          );
    const ek = (P, mm, r = dick) => kabel(K, P, r, mm);
    // the same wires once more as ways of the current, for the one who measures (vs/vs_strom_fluss.js): f which flow, r: how thick it is, from the first point to the last,
    // in the frame of the device (behind the mirror above)
    const wege = [],
      dy = o.schrank ? -0.1 : -0.035,
      weg = (f, P, rk = 0.004) => wege.push({ f, r: rk, P: P.map(p => [-p[0], p[1] + dy, p[2]]) }),
      zurueck = P => P.slice().reverse(),
      ys = f + 0.032; // (on the brass of a rail)
    REG.forEach(([cx], i) => {
      weg(i ? 'pv2' : 'pv', [[cx - 0.012, y, zt], [cx - 0.012, y, rz + rh]]); // prettier-ignore
      weg(i ? 'pv2' : 'pv', [[cx + 0.012, y, rz + rh], [cx + 0.012, y, zt]]); // prettier-ignore
    });
    // from the controller down to the rails; the second one's pair beside the first one's
    const paar = [
      [
        'pv',
        [
          [rx - 0.02, y + 0.03, rz],
          [rx - 0.02, y, rz - 0.06],
          [rx - 0.02, y, 0.93],
          [-0.3, y, 0.93],
        ],
        [
          [rx + 0.03, y + 0.03, rz],
          [rx + 0.03, y, rz - 0.08],
          [rx + 0.03, y, 0.83],
          [-0.3, y, 0.83],
        ],
      ],
    ];
    if (REG[1])
      paar.push([
        'pv2',
        ...[
          [-0.03, -0.375, 1.31, 0.943],
          [0.02, -0.358, 1.285, 0.817],
        ].map(([dx, xs, zq, zr]) => [
          [REG[1][0] + dx, y + 0.03, rz],
          [REG[1][0] + dx, y + 0.012, rz - 0.05],
          [REG[1][0] + dx, y + 0.012, zq],
          [xs, y + 0.012, zq],
          [xs, y + 0.012, zr],
          [-0.3, y + 0.012, zr],
        ]),
      ]);
    for (const [id, plus, minus] of paar) {
      ek(plus, 'tomate', 0.004);
      ek(minus, 'sack', 0.004);
      weg(id, plus);
      weg(id, zurueck(minus));
    }
    weg('pvs', [[-0.3, ys, 0.93], [-0.17, ys, 0.93]]); // prettier-ignore
    weg('wr', [[-0.17, ys, 0.93], [-0.06, ys, 0.93]]); // prettier-ignore
    weg('wr', [[0.07, ys, 0.83], [0.03, ys, 0.83]]); // prettier-ignore
    weg('pvs', [[0.03, ys, 0.83], [-0.3, ys, 0.83]]); // prettier-ignore
    // rail – fuse – battery, and back; rail – fuse – inverter, and back
    const fuss = x => [
        [x, y + 0.02, 1.02],
        [x, y + 0.01, 0.955],
      ],
      durch = x => [[x, ys, 0.93], ...zurueck(fuss(x)), [x, f + 0.05, 1.095]],
      pol = (s, xp) =>
        gross
          ? [
              [s * 0.27, f + 0.03, 0.5],
              [s * 0.27, f + 0.06, zP + 0.05],
              [s * 0.262, f + 0.39, zP - 0.012],
              [xp, f + 0.385, zP],
            ]
          : [[s * 0.12, f + 0.146, 0.322]],
      akkuP = [[-0.17, y + 0.02, 1.17], [-0.17, y, 1.23], [-0.33, y, 1.23], [-0.33, y, 0.62], ...pol(-1, 0.1)], // prettier-ignore
      akkuM = [[0.03, y, 0.81], [0.03, y, 0.6], ...pol(1, 0.14)], // prettier-ignore
      wrP = [[-0.06, y + 0.02, 1.17], [-0.06, y, 1.24], [ix - 0.05, y + 0.02, iz]], // prettier-ignore
      wrM = [[0.07, y, 0.85], [0.07, y, 1.24], [ix + 0.04, y + 0.02, iz]]; // prettier-ignore
    for (const x of [-0.17, -0.06]) ek(fuss(x), 'tomate');
    ek(akkuP, 'tomate');
    ek(akkuM, 'sack');
    ek(wrP, 'tomate');
    ek(wrM, 'sack');
    weg('akku', [...durch(-0.17), ...akkuP], dick);
    weg('akku', zurueck([[0.03, ys, 0.83], ...akkuM]), dick);
    weg('wr', [...durch(-0.06), ...wrP], dick);
    weg('wr', zurueck([[0.07, ys, 0.83], ...wrM]), dick);
    // 230 volts: inverter – breakers – sockets, and out to the houses
    for (const [P, r] of [
      [
        [
          [ix + iw / 2 - 0.03, y + 0.03, iz],
          [ix + iw / 2 - 0.03, y + 0.02, iz - 0.05],
          [vx - 0.1, y, iz - 0.05],
          [vx - 0.1, y, vz],
        ],
        0.005,
      ],
      [
        [
          [vx, y, vz],
          [vx, y, 1.21],
        ],
        0.005,
      ],
      [
        [
          [vx + 0.11, y, vz],
          [vx + 0.11, y, 0.6],
          [vx + 0.11, f + 0.02, 0.09],
        ],
        0.0055,
      ],
    ]) {
      ek(P, m, r);
      weg('ac', P, r);
    }
    // earth: green-yellow from the inverter to the rail at the bottom and to the rod outside
    ek(
      [
        [ix - iw / 2 + 0.03, y, iz],
        [ix - iw / 2 + 0.03, y, 1.27],
        [0.27, y, 1.27],
        [0.27, y, 0.76],
      ],
      'vs_erde',
      0.004
    );
    ek(
      [
        [vx - 0.13, y, vz],
        [vx - 0.13, y, 0.76],
        [0.27, y, 0.76],
        [0.24, f + 0.02, 0.09],
      ],
      'vs_erde',
      0.004
    );
    K.box('messing', 0.23, 0.35, f, f + 0.012, 0.75, 0.77, 'x', { cast: false });
    if (!o.schrank) K.col(-B / 2, B / 2, y0 - 0.1, y0 + 0.38, 0, 1.98);
    return o.schrank ? { top: SCHRANK.h, b: SCHRANK.b, t: SCHRANK.t, dreh, wege } : { top: 2, b: B, t: 0.5, wege };
  }
  // ---------------------------------------------------------------- outside: sockets, light ----------------------------------------------------------------
  function dosensaeule(K) {
    K.phase(1);
    K.teil('Fundament');
    K.box('beton', -0.15, 0.15, -0.15, 0.15, -0.02, 0.03, 'x');
    K.phase(2);
    K.teil('Säule');
    gehaeuse(K, 'anthrazit', -0.065, 0.065, -0.065, 0.065, 0.03, 0.82, 0.008);
    K.box('stahl', -0.085, 0.085, -0.085, 0.085, 0.03, 0.036, 'x');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.pipe('stahl', 'z', [sx * 0.075, sy * 0.075, 0.04], 0.01, 0.006, { cap: true, seg: 6 });
    // a slanting lid sheds the rain
    K.prism('anthrazit', 'x', -0.075, 0.075, [
      [-0.075, 0.82],
      [0.085, 0.82],
      [0.085, 0.828],
      [-0.075, 0.85],
    ]);
    K.teil('Dose');
    for (const z of [0.6, 0.46]) {
      K.box('sack', -0.044, 0.044, 0.065, 0.082, z - 0.044, z + 0.044, 'z');
      K.prism('vs_dunkel', 'x', -0.04, 0.04, [
        [0.082, z - 0.04],
        [0.09, z - 0.034],
        [0.094, z + 0.034],
        [0.082, z + 0.042],
      ]);
      K.stab('sack', [-0.04, 0.086, z + 0.044], [0.04, 0.086, z + 0.044], [0.008, 0.008], { rund: 6, cast: false });
    }
    // the lower one in use: flap half open, a lead in it
    K.stab('sack', [0, 0.1, 0.44], [0, 0.16, 0.3], [0.009, 0.009], { rund: 6 });
    K.stab('sack', [0, 0.16, 0.3], [0.05, 0.22, 0.012], [0.009, 0.009], { rund: 6 });
    K.col(-0.1, 0.1, -0.1, 0.1, 0, 0.84);
    return { top: 0.85, b: 0.3, t: 0.3 };
  }
  function leuchte(K, o) {
    const hoch = o.leuchte === 'wand' ? 0 : o.leuchte === 'strahler' ? 0.28 : 0.62;
    if (o.leuchte === 'strahler') {
      K.phase(1);
      K.teil('Strahler');
      K.stab('anthrazit', [0, 0, -0.05], [0, 0, 0.16], [0.012, 0.012], { rund: 8 });
      K.stab('anthrazit', [0, -0.03, 0.15], [0, 0.07, 0.23], [0.075, 0.075], { rund: 16 });
      K.stab('lampe', [0, 0.0705, 0.2304], [0, 0.0735, 0.2328], [0.062, 0.062], { rund: 16, cast: false });
      kabel(
        K,
        [
          [0, -0.03, 0.15],
          [0.02, -0.07, 0.06],
          [0.03, -0.09, 0.0],
        ],
        0.004,
        'sack'
      );
      return { top: 0.28, b: 0.2, t: 0.2 };
    }
    K.phase(1);
    K.teil('Fuß');
    K.pipe('beton', 'z', [0, 0, 0.0], 0.05, 0.09, { cap: true });
    K.phase(2);
    K.teil('Leuchte');
    // a larch post with a cap of steel, the light shines down onto the path
    K.box('moebel', -0.04, 0.04, -0.04, 0.04, 0.03, hoch - 0.1, 'z');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.box(
          'anthrazit',
          sx * 0.034 - 0.004,
          sx * 0.034 + 0.004,
          sy * 0.034 - 0.004,
          sy * 0.034 + 0.004,
          hoch - 0.1,
          hoch - 0.02,
          'z',
          { cast: false }
        );
    K.box('lampe', -0.026, 0.026, -0.026, 0.026, hoch - 0.1, hoch - 0.028, 'z', { cast: false });
    K.box('anthrazit', -0.06, 0.06, -0.06, 0.06, hoch - 0.02, hoch - 0.008, 'x');
    K.prism('anthrazit', 'x', -0.052, 0.052, [
      [-0.052, hoch - 0.008],
      [0.052, hoch - 0.008],
      [0, hoch + 0.03],
    ]);
    K.col(-0.05, 0.05, -0.05, 0.05, 0, hoch);
    return { top: hoch + 0.03, b: 0.2, t: 0.2 };
  }
  // ---------------------------------------------------------------- wind ----------------------------------------------------------------
  // a small wheel on a guyed mast of steel tube; three carved blades, a tail that turns it into the wind
  function windrad(K, o, W) {
    const D = beweglich(K, 'fluegel');
    const H = +o.mast || 6,
      r = W.d / 2,
      wd = [sin(0.5), cos(0.5)], // it looks a little off the axis, as the wind had it
      at = (l, q, z) => [wd[0] * l - wd[1] * q, wd[1] * l + wd[0] * q, z];
    K.phase(1);
    K.teil('Fundament');
    K.box('beton', -0.25, 0.25, -0.25, 0.25, -0.05, 0.06, 'x');
    const G = [90, 210, 330].map(a => [cos(a * R) * H * 0.42, sin(a * R) * H * 0.42]);
    G.forEach((g, i) => {
      K.teil('Anker', String(i + 1));
      K.stab('beton', [g[0], g[1], -0.05], [g[0], g[1], 0.03], [0.36, 0.36]);
      K.pipe('stahl', 'z', [g[0], g[1], 0.06], 0.1, 0.01);
    });
    K.phase(2);
    K.teil('Mast');
    K.pipe('stahl', 'z', [0, 0, H / 2], H, 0.03, { r2: 0.026 });
    K.box('stahl', -0.09, 0.09, -0.09, 0.09, 0.06, 0.075, 'x');
    G.forEach((g, i) => {
      K.teil('Seil', String(i + 1));
      K.stab('stahl', [g[0], g[1], 0.1], [0, 0, H * 0.82], [0.006, 0.006], { rund: 5, cast: false });
      const t = 0.09;
      K.stab('stahl', [g[0], g[1], 0.1], [g[0] * (1 - t), g[1] * (1 - t), 0.1 + H * 0.72 * t], [0.018, 0.018], {
        rund: 6,
        cast: false,
      });
    });
    K.phase(3);
    K.teil('Windrad');
    const z = H + 0.1;
    K.pipe('vs_weiss', 'z', [0, 0, H + 0.03], 0.1, 0.035);
    K.stab('vs_weiss', at(-0.16, 0, z), at(0.17, 0, z), [0.13, 0.13], { rund: 16 });
    D.stab('vs_weiss', at(0.17, 0, z), at(0.23, 0, z), [0.1, 0.1], { rund: 16 });
    D.ball('vs_weiss', at(0.23, 0, z), 0.05, 1, 2);
    K.stab('stahl', at(-0.16, 0, z), at(-0.75, 0, z + 0.05), [0.022, 0.022], { rund: 8 });
    K.stab('vs_weiss', at(-0.66, 0, z + 0.05), at(-0.98, 0, z + 0.09), [0.006, 0.26]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 2 * Math.PI + 0.35,
        n = 5;
      // a blade: broad and steep at the root, slim and flat at the tip
      for (let j = 0; j < n; j++) {
        const p = 0.05 + ((r - 0.05) * j) / n,
          q = 0.05 + ((r - 0.05) * (j + 1)) / n,
          b = 0.105 - 0.065 * ((j + 0.5) / n),
          tw = (0.55 * (1 - (j + 0.3) / n) + 0.05) * 1,
          P = l => at(0.2, cos(a) * l, z + sin(a) * l),
          // across the blade: mostly in the wheel's plane, turned out by the twist
          nn = [
            wd[0] * cos(tw) - -wd[1] * -sin(a) * sin(tw),
            wd[1] * cos(tw) + wd[0] * -sin(a) * sin(tw),
            cos(a) * sin(tw),
          ];
        D.stab('vs_weiss', P(p), P(q + 0.004), [b, 0.011], { n: nn });
      }
    }
    kabel(
      K,
      [
        [0.035, 0, H * 0.7],
        [0.035, 0, 0.1],
        [0.12, 0.05, 0.03],
      ],
      0.006,
      'sack'
    );
    K.col(-0.09, 0.09, -0.09, 0.09, 0, H);
    return { dreh: { fluegel: { um: at(0.2, 0, z), achse: [wd[0], wd[1], 0] } }, top: H + 0.1 + r, b: 0.6, t: 0.6 };
  }
  // ---------------------------------------------------------------- the water wheel ----------------------------------------------------------------
  // undershot, larch on a steel axle, between two trestles over the brook; the box with gear and generator stands dry on one side
  function wasserrad(K, o) {
    const D = beweglich(K, 'rad');
    const d = +o.rad || 1.2,
      r = d / 2,
      b = 0.42,
      za = r - 0.12, // the paddles reach 12 cm under the ground line: into the water
      n = 12,
      w = 0.78;
    K.phase(1);
    for (const s of [-1, 1]) {
      const y = s * (w / 2);
      K.teil('Bock', s > 0 ? 'r' : 'l');
      for (const q of [-1, 1]) K.stab('eiche', [q * 0.42, y, -0.35], [q * 0.05, y, za + 0.02], [0.09, 0.09]);
      K.stab('eiche', [-0.36, y, 0.16], [0.36, y, 0.16], [0.05, 0.09]);
      K.box('stahl', -0.06, 0.06, y - 0.05, y + 0.05, za - 0.02, za + 0.05, 'x');
      for (const q of [-1, 1]) K.stab('w_stein2', [q * 0.42, y, -0.42], [q * 0.42, y, -0.28], [0.28, 0.24]);
    }
    K.phase(2);
    K.teil('Welle');
    D.stab('stahl', [0, -w / 2 - 0.1, za], [0, w / 2 + 0.26, za], [0.036, 0.036], { rund: 12 });
    D.stab('eiche', [0, -b / 2 - 0.02, za], [0, b / 2 + 0.02, za], [0.13, 0.13], { rund: 12 });
    K.teil('Rad');
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.3) / n) * 2 * Math.PI,
        a2 = ((i + 1.3) / n) * 2 * Math.PI,
        P = (q, ang, y) => [cos(ang) * q, y, za + sin(ang) * q];
      for (const s of [-1, 1]) {
        const y = s * (b / 2);
        if (i % 2 === 0) D.stab('moebel', P(0.05, a, y), P(r - 0.05, a, y), [0.03, 0.055], { n: [-sin(a), 0, cos(a)] });
        D.stab('moebel', P(r - 0.085, a, y), P(r - 0.085, a2, y), [0.03, 0.06], {
          n: [cos((a + a2) / 2), 0, sin((a + a2) / 2)],
        });
      }
      // the paddle: a board across, standing on the rim
      const m = P(r - 0.07, a, 0);
      D.stab('moebel', [m[0], -b / 2 - 0.015, m[2]], [m[0], b / 2 + 0.015, m[2]], [0.022, 0.15], {
        n: [cos(a), 0, sin(a)],
      });
    }
    K.phase(3);
    K.teil('Generator');
    gehaeuse(K, 'anthrazit', -0.14, 0.14, w / 2 + 0.12, w / 2 + 0.4, za - 0.14, za + 0.16, 0.012);
    for (const q of [-1, 1])
      K.stab('eiche', [q * 0.1, w / 2 + 0.26, -0.1], [q * 0.1, w / 2 + 0.26, za - 0.14], [0.06, 0.06]);
    kabel(
      K,
      [
        [0.1, w / 2 + 0.4, za - 0.1],
        [0.14, w / 2 + 0.5, 0.2],
        [0.18, w / 2 + 0.62, 0.02],
      ],
      0.005,
      'sack'
    );
    K.col(-0.5, 0.5, -w / 2 - 0.1, w / 2 + 0.42, -0.3, za + r);
    return { dreh: { rad: { um: [0, 0, za], achse: [0, 1, 0] } }, top: Math.max(za + r, 1.16), b: d, t: 1.6 };
  }
  // ---------------------------------------------------------------- the mower at its station ----------------------------------------------------------------
  function maeher(K, o) {
    const D = beweglich(K, 'maeher');
    K.phase(1);
    K.teil('Ladestation');
    // a flat plate pegged to the lawn, the charging tower behind, a small roof
    K.prism('vs_dunkel', 'x', -0.24, 0.24, [
      [-0.36, 0],
      [0.42, 0],
      [0.4, 0.012],
      [-0.36, 0.03],
    ]);
    for (const sx of [-1, 1])
      for (const yy of [-0.28, 0.32]) K.pipe('stahl', 'z', [sx * 0.2, yy, 0.028], 0.012, 0.011, { cap: true, seg: 6 });
    gehaeuse(K, 'vs_dunkel', -0.13, 0.13, -0.36, -0.24, 0.02, 0.27, 0.02);
    K.pipe('vs_gruen', 'y', [0, -0.238, 0.225], 0.003, 0.006, { cap: true, cast: false });
    for (const s of [-1, 1])
      K.box('messing', s * 0.035 - 0.006, s * 0.035 + 0.006, -0.24, -0.2, 0.13, 0.142, 'y', { cast: false });
    if (o.produkt === 'frei') {
      // without a wire in the lawn: the small mast that listens to the satellites
      K.teil('Empfänger');
      K.stab('stahl', [0.34, -0.3, -0.05], [0.34, -0.3, 0.95], [0.022, 0.022], { rund: 10 });
      K.pipe('vs_weiss', 'z', [0.34, -0.3, 0.97], 0.045, 0.065, { cap: true, r2: 0.05 });
      kabel(
        K,
        [
          [0.34, -0.3, 0.3],
          [0.3, -0.33, 0.02],
          [0.13, -0.34, 0.03],
        ],
        0.004,
        'sack'
      );
    }
    K.phase(2);
    K.teil('Mäher');
    // body: low, rounded nose, two big wheels behind with tread, a small one in front, a red stop button
    const S = [
      [-0.17, 0.075],
      [-0.185, 0.16],
      [-0.12, 0.225],
      [0.05, 0.245],
      [0.2, 0.215],
      [0.31, 0.15],
      [0.325, 0.085],
      [0.27, 0.06],
      [-0.13, 0.055],
    ];
    D.prism('vs_grau', 'x', -0.15, 0.15, S);
    for (const s of [-1, 1])
      D.prism(
        'vs_dunkel',
        'x',
        s > 0 ? 0.15 : -0.185,
        s > 0 ? 0.185 : -0.15,
        S.map(([y, z]) => [y * 0.93, 0.06 + (z - 0.06) * 0.84])
      );
    D.prism('vs_dunkel', 'x', -0.1, 0.1, [
      [-0.1, 0.236],
      [0.05, 0.249],
      [0.17, 0.228],
      [0.17, 0.233],
      [0.05, 0.256],
      [-0.1, 0.243],
    ]);
    D.pipe('tomate', 'z', [0, -0.03, 0.258], 0.02, 0.026, { cap: true });
    for (const s of [-1, 1]) {
      D.pipe('reifen', 'x', [s * 0.205, -0.07, 0.105], 0.045, 0.1, { cap: true, seg: 22 });
      D.pipe('vs_grau', 'x', [s * 0.23, -0.07, 0.105], 0.004, 0.055, { cap: true, seg: 16 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 2 * Math.PI;
        D.stab(
          'reifen',
          [s * 0.183, -0.07 + cos(a) * 0.1, 0.105 + sin(a) * 0.1],
          [s * 0.227, -0.07 + cos(a + 0.12) * 0.1, 0.105 + sin(a + 0.12) * 0.1],
          [0.012, 0.01],
          { n: [0, cos(a), sin(a)], cast: false }
        );
      }
    }
    D.pipe('reifen', 'x', [0, 0.24, 0.045], 0.03, 0.04, { cap: true, seg: 14 });
    K.col(-0.25, 0.25, -0.38, 0.34, 0, 0.28);
    return { top: 0.31, b: 0.6, t: 0.8 };
  }
  return {
    SPALT,
    UNTEN,
    lage,
    feld,
    module,
    gestell,
    dach,
    wand,
    falt,
    station,
    zentrale,
    dosensaeule,
    leuchte,
    windrad,
    wasserrad,
    maeher,
  };
})();

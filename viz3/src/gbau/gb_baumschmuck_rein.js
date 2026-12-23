// ===================== v27-arten: blossom and fruit of the trees that already stand – geometry only, pure (GBSCHMUCK) =====================
// The trees of today are recognised in their blossom from ten metres (Falko, 23.12.2026: „Bäume aller Couleur … um erstmal den heutigen Stand hinzubekommen“): the candles of a horse
// chestnut, the hanging bunches of a black locust, the plates of an elder, the yellow cloud of a forsythia; in autumn the red bunches of a rowan, apples, haws.
// A whole crown's bunches are one net of a few hundred small plates, grown once a kind (gbau/gb_baumart.js draws it for all its trees at once).
//   GBSCHMUCK.BL[id]                [shape, width, height (m), how many on a square metre of the crown]
//   GBSCHMUCK.zahl(je, r, h)        how many bunches a crown of r metres radius on a tree of h metres gets
//   GBSCHMUCK.netz(T, o)            → { pos, nor, uv, col, je: corners of a bunch, n } – T: the tips of the twigs [x, y, z …] in the shape's own measure;
//                                   o: { form, w, t: width and height (m), n, ux, uy: the shape's own measure per metre across and up, hex, uv: [u, v], farbe: [r, g, b], los }
//   shapes: kerze (stands on the twig), traube (hangs from it), dolde (a plate of florets), wolke (all round it), stern (one flower), kugel (a fruit), beeren (a bunch of berries, hangs)
export const GBSCHMUCK = (() => {
  const BL = {
    rosskastanie: ['kerze', 0.17, 0.32, 2.6],
    flieder: ['kerze', 0.13, 0.23, 5],
    liguster: ['kerze', 0.055, 0.085, 11],
    robinie: ['traube', 0.11, 0.2, 5],
    hasel: ['traube', 0.05, 0.14, 14],
    schwarzerle: ['traube', 0.05, 0.13, 5],
    winterlinde: ['traube', 0.13, 0.1, 6],
    holunder: ['dolde', 0.2, 0.06, 7],
    eberesche: ['dolde', 0.15, 0.05, 7],
    hartriegel: ['dolde', 0.09, 0.03, 9],
    weissdorn: ['wolke', 0.12, 0.08, 40],
    schlehe: ['wolke', 0.1, 0.1, 60],
    forsythie: ['wolke', 0.1, 0.15, 80],
    salweide: ['wolke', 0.06, 0.085, 14],
    faulbaum: ['wolke', 0.2, 0.15, 6],
    hundsrose: ['stern', 0.085, 0.085, 17],
    brombeere: ['stern', 0.05, 0.05, 20],
  };
  const MEHR = 900, // so many bunches a crown at most
    ECKEN = { kerze: 27, traube: 24, dolde: 57, wolke: 30, stern: 9, kugel: 60, beeren: 24 };
  const zahl = (je, r, h) => {
    const hk = Math.max(r, h * 0.7);
    return Math.max(24, Math.min(MEHR, Math.round(je * 2 * Math.PI * r * ((r + hk) / 2 + r / 2) * 0.8)));
  };
  const los1 = (a, b) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + 4.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const lin = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const farbe = hex => {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(q => lin(q / 255));
  };
  // the twenty faces of an icosahedron
  const KUGEL = (() => {
    const t = (1 + Math.sqrt(5)) / 2,
      l = Math.hypot(1, t),
      E = [
        [-1, t, 0],
        [1, t, 0],
        [-1, -t, 0],
        [1, -t, 0],
        [0, -1, t],
        [0, 1, t],
        [0, -1, -t],
        [0, 1, -t],
        [t, 0, -1],
        [t, 0, 1],
        [-t, 0, -1],
        [-t, 0, 1],
      ].map(e => e.map(v => v / l)),
      F =
        '0 11 5 0 5 1 0 1 7 0 7 10 0 10 11 1 5 9 5 11 4 11 10 2 10 7 6 7 1 8 3 9 4 3 4 2 3 2 6 3 6 8 3 8 9 4 9 5 2 4 11 6 2 10 8 6 7 9 8 1';
    return F.split(' ').map(i => E[+i]);
  })();
  // a bunch's plates in its own frame (height 1, width 1, y up): [x, y, z, normal x, y, z, size, stretch upwards]
  const PLATTEN = {
    kerze: i =>
      i < 8
        ? (([k, y, r, g]) => [Math.sin(k) * r, y, Math.cos(k) * r, Math.sin(k), 0.25, Math.cos(k), g, 1.1])(
            i < 3
              ? [i * 2.094, 0.18, 0.2, 0.42]
              : i < 6
                ? [i * 2.094 + 1, 0.46, 0.16, 0.34]
                : [i * 3.14 + 0.5, 0.72, 0.09, 0.24]
          )
        : [0, 0.92, 0, 0.3, 0.6, 0.6, 0.15, 1.2],
    traube: i =>
      (([k, y, r, g]) => [Math.sin(k) * r, y, Math.cos(k) * r, Math.sin(k), -0.1, Math.cos(k), g, 1.1])(
        i < 3
          ? [i * 2.094, -0.2, 0.18, 0.4]
          : i < 6
            ? [i * 2.094 + 1, -0.5, 0.14, 0.34]
            : [i * 3.14 + 0.5, -0.8, 0.07, 0.24]
      ),
    // (nineteen little florets on a shallow dome with air between them: seven larger ones looked like folded paper)
    dolde: i => {
      const ring = i < 1 ? 0 : i < 7 ? 1 : 2,
        k = ring === 1 ? i * 1.047 : i * 0.5236 + 0.26,
        r = [0, 0.2, 0.41][ring] * (0.9 + 0.2 * los1(i, 11)),
        a = Math.sin(k),
        b = Math.cos(k);
      return [a * r, 0.45 - 1.6 * r * r + 0.12 * los1(i, 12), b * r, a * r * 1.3, 1, b * r * 1.3, 0.15, 1];
    },
    // (ten florets with air between them – larger ones closed to a ball of paper)
    wolke: i => {
      const y = 1 - (i + 0.5) / 5,
        r = Math.sqrt(1 - y * y),
        k = i * 2.39996,
        e = 0.34 + 0.12 * los1(i, 13);
      return [Math.cos(k) * r * e, y * e, Math.sin(k) * r * e, Math.cos(k) * r, y, Math.sin(k) * r, 0.27, 1];
    },
    stern: i => (i < 2 ? [0, 0, 0, 0, 1, 0, 0.55, 1] : [0, 0.12, 0, 0, 1, 0, 0.2, 1]),
  };
  PLATTEN.beeren = i => {
    const q = PLATTEN.wolke(i);
    return [q[3] * 0.33, q[4] * 0.3 - 0.45, q[5] * 0.33, q[3], q[4], q[5], 0.34, 1];
  };
  function netz(T, o) {
    // (arching shrubs reach into the grass: no blossom there)
    const U = [];
    for (let i = 0; i + 2 < T.length; i += 3) if (T[i + 1] / o.uy > 0.12 + o.t) U.push(T[i], T[i + 1], T[i + 2]);
    T = U;
    const nT = T.length / 3,
      n = nT ? o.n : 0,
      je = ECKEN[o.form],
      pos = new Float32Array(n * je * 3),
      nor = new Float32Array(n * je * 3),
      uv = new Float32Array(n * je * 2),
      col = new Float32Array(n * je * 3),
      F = farbe(o.hex).map((v, i) => v * o.farbe[i]),
      GELB = farbe('#e8c040').map((v, i) => v * o.farbe[i]),
      M = [0, 0, 0],
      s0 = o.los || 0;
    for (let i = 0; i < nT * 3; i++) M[i % 3] += T[i] / nT;
    M[0] /= o.ux;
    M[1] /= o.uy;
    M[2] /= o.ux;
    // bunches beyond the first to a tip lie on the way to one of its three nearest neighbours: anywhere else some would float in the sky beside the crown
    const nachbar = new Map();
    const naechste = j => {
      if (nachbar.has(j)) return nachbar.get(j);
      const L = [];
      for (let k = 0; k < nT; k++) {
        if (k === j) continue;
        const d =
          ((T[k * 3] - T[j * 3]) / o.ux) ** 2 +
          ((T[k * 3 + 1] - T[j * 3 + 1]) / o.uy) ** 2 +
          ((T[k * 3 + 2] - T[j * 3 + 2]) / o.ux) ** 2;
        if (L.length < 3 || d < L[2][0]) {
          L.push([d, k]);
          L.sort((p, q) => p[0] - q[0]);
          if (L.length > 3) L.pop();
        }
      }
      const N = L.map(q => q[1]);
      nachbar.set(j, N);
      return N;
    };
    const platten = je / 3,
      flach = o.form === 'dolde' || o.form === 'stern';
    let v = 0;
    const ecke = (x, y, z, a, b, c, C, f) => {
      const l = Math.hypot(a, b, c) || 1;
      pos[v * 3] = x * o.ux;
      pos[v * 3 + 1] = y * o.uy;
      pos[v * 3 + 2] = z * o.ux;
      nor[v * 3] = a / l;
      nor[v * 3 + 1] = b / l;
      nor[v * 3 + 2] = c / l;
      uv[v * 2] = o.uv[0];
      uv[v * 2 + 1] = o.uv[1];
      for (let q = 0; q < 3; q++) col[v * 3 + q] = C[q] * f;
      v++;
    };
    for (let i = 0; i < n; i++) {
      const j = i % nT,
        a = i + s0;
      let x = T[j * 3] / o.ux,
        y = T[j * 3 + 1] / o.uy,
        z = T[j * 3 + 2] / o.ux;
      if (i >= nT && nT > 1) {
        const N = naechste(j),
          k = N[(((i / nT) | 0) - 1) % N.length],
          u = 0.2 + 0.6 * los1(a, 1),
          s = o.w * 0.8;
        x += (T[k * 3] / o.ux - x) * u + (los1(a, 2) - 0.5) * s;
        y += (T[k * 3 + 1] / o.uy - y) * u + (los1(a, 3) - 0.5) * s;
        z += (T[k * 3 + 2] / o.ux - z) * u + (los1(a, 8) - 0.5) * s;
      }
      const dl = Math.hypot(x - M[0], y - M[1], z - M[2]) || 1,
        dx = (x - M[0]) / dl,
        dy = (y - M[1]) / dl,
        dz = (z - M[2]) / dl,
        g = 0.78 + 0.44 * los1(a, 4),
        w = o.w * g,
        t = o.t * g,
        dreh = los1(a, 5) * 6.283,
        cd = Math.cos(dreh),
        sd = Math.sin(dreh),
        hell = 0.8 + 0.3 * los1(a, 6);
      // a little out of the leaves
      x += dx * w * 0.35;
      y += dy * w * 0.2;
      z += dz * w * 0.35;
      y = Math.max(y, 0.1 + t);
      if (o.form === 'kugel') {
        for (const e of KUGEL)
          ecke(
            x + e[0] * w * 0.5,
            y - t * 0.6 + e[1] * t * 0.5,
            z + e[2] * w * 0.5,
            e[0],
            e[1],
            e[2],
            F,
            hell * (0.9 + 0.12 * e[1])
          );
        continue;
      }
      // a plate or a single flower looks up and outwards, everything else keeps the plumb line
      let ax = 0,
        ay = 1,
        az = 0;
      if (flach) {
        const u = o.form === 'dolde' ? 0.45 : 1.1,
          l = Math.hypot(dx * u, 0.75 + Math.max(0, dy) * u, dz * u);
        ax = (dx * u) / l;
        ay = (0.75 + Math.max(0, dy) * u) / l;
        az = (dz * u) / l;
      }
      // its frame: (bx …) and (cx …) across, a up
      let bx = ay,
        by = -ax,
        bz = 0;
      const bl = Math.hypot(bx, by) || 1;
      bx /= bl;
      by /= bl;
      const cx = ay * bz - az * by,
        cy = az * bx - ax * bz,
        cz = ax * by - ay * bx;
      for (let k = 0; k < platten; k++) {
        const q = PLATTEN[o.form](k),
          px = q[0] * cd - q[2] * sd,
          pz = q[0] * sd + q[2] * cd,
          nx = q[3] * cd - q[5] * sd,
          nz = q[3] * sd + q[5] * cd,
          ny = q[4],
          mx = x + (bx * px + cx * pz) * w + ax * q[1] * t,
          my = y + (by * px + cy * pz) * w + ay * q[1] * t,
          mz = z + (bz * px + cz * pz) * w + az * q[1] * t;
        // the plate's own directions: along (level) and up
        const Nx = bx * nx + cx * nz + ax * ny,
          Ny = by * nx + cy * nz + ay * ny,
          Nz = bz * nx + cz * nz + az * ny,
          nl = Math.hypot(Nx, Ny, Nz) || 1,
          ex = Nz / nl,
          ez = -Nx / nl,
          steil = Math.hypot(ex, ez),
          ux = steil > 0.2 ? ex / steil : 1,
          uz = steil > 0.2 ? ez / steil : 0,
          vx = ((Ny * uz) / nl) * 1,
          vy = (Nz * ux - Nx * uz) / nl,
          vz = (-Ny * ux) / nl,
          W = o.form === 'stern' && k === 1 ? 1.047 : los1(a, 7 + k) * 2.094,
          hoch = q[7] * (o.form === 'kerze' || o.form === 'traube' ? Math.min(2, (t / w) * 0.62) : 1),
          C = o.form === 'stern' && k === 2 ? GELB : F,
          f = hell * (0.88 + 0.24 * los1(a, 17 + k));
        for (let e = 0; e < 3; e++) {
          const b = W + e * 2.0944,
            ca = Math.cos(b) * q[6] * w,
            sa = Math.sin(b) * q[6] * w * hoch;
          ecke(
            mx + ux * ca + vx * sa,
            my + vy * sa,
            mz + uz * ca + vz * sa,
            Nx / nl + dx * 0.6,
            Ny / nl + dy * 0.6 + 0.25,
            Nz / nl + dz * 0.6,
            C,
            f
          );
        }
      }
    }
    return { pos, nor, uv, col, je, n };
  }
  return { BL, netz, zahl, farbe, ECKEN, MEHR };
})();
window.GBSCHMUCK = GBSCHMUCK;

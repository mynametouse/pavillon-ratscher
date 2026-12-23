// ===================== V28: what stands over the board all round until it is trimmed (FRAND, pure) =====================
// A blank as it comes from the sawmill has the sides of the block: every panel stands a little further out or in than the next, glue has run out of the joints.
// Falko, 23.12.2026: today every board is trimmed on the table saw, „soll künftig die Fräse machen“. The board's own field (fert/fert_feld.js) has its finished
// outline from the start; here is the rim outside it, one to three millimetres, and the cutter that goes round takes it away bit by bit – from above on the
// first side, the rest after the board was turned.
//   const F = FRAND.neu(B, R)          B: the board, R: the blank (FBRETT.roh); null when nothing stands over
//   F.schnitt(seite, art, a, b, r)     a cutter of radius r from a to b (frame of that side, as FFELD) → volume taken in mm³
//   F.netz()  .frisch()  .weiter(n)    { pos, nor, uv, col, idx } in metres; writes what changed (true when something did); goes on in the arrays of another net
import { FBRETT } from './fert_brett.js';
export const FRAND = (() => {
  const { min, max, abs, hypot, floor } = Math;
  function neu(B, R) {
    if (!(R.rl > 0.05) && !(R.rb > 0.05)) return null;
    const { quer, L } = FBRETT.lagen(B),
      T = R.dicke,
      X = R.l / 2,
      Y = R.b / 2,
      innen = FBRETT.kontur(B.l, B.b, B.ecke),
      s = B.saat,
      P = []; // { x, y: outside, ix, iy: on the board's outline, nx, ny, t: shade }
    // a side of the blank: from a to b; ends: here one sees the ends of the panels, each stands where it likes
    const seite = (ax, ay, bx, by, nx, ny) => {
      const l = hypot(bx - ax, by - ay),
        enden = quer ? ny !== 0 : nx !== 0,
        D = [];
      if (enden) {
        // (two places for every panel: the step between two of them is a step)
        const h = quer ? X : Y,
          vor = quer ? bx > ax : by > ay;
        for (const [i, e] of L.entries())
          for (const v of [max(-h, e.v0 + 0.05), min(h, e.v1 - 0.05)])
            if (v > -h - 0.01 && v < h + 0.01)
              D.push([vor ? v + h : h - v, 0.9 * FBRETT.h01(s, i, nx + ny > 0 ? 21 : 22), i]);
        D.sort((p, q) => p[0] - q[0]);
        if (D[0][0] > 0) D.unshift([0, D[0][1], D[0][2]]);
        if (D[D.length - 1][0] < l) D.push([l, D[D.length - 1][1], D[D.length - 1][2]]);
      } else
        for (let i = 0, n = max(4, Math.round(l / 22)); i <= n; i++)
          D.push([(l * i) / n, 0.12 * (1 + Math.sin(i * 1.7 + s)), 40]);
      for (const [t, ein, i] of D) {
        const e = min(ein, (nx ? R.rl : R.rb) * 0.6),
          x = ax + ((bx - ax) * t) / l - nx * e,
          y = ay + ((by - ay) * t) / l - ny * e,
          k = innen(x, y);
        P.push({ x, y, ix: k.x, iy: k.y, nx, ny, t: 0.8 + 0.24 * FBRETT.h01(i, s, 4), o: R.h, u: 0, st: 0 });
      }
    };
    seite(X, -Y, X, Y, 1, 0);
    seite(X, Y, -X, Y, 0, 1);
    seite(-X, Y, -X, -Y, -1, 0);
    seite(-X, -Y, X, -Y, 0, -1);
    const n = P.length,
      V = 6; // wall above, wall below; upper face outside, inside; lower face outside, inside
    let pos = new Float32Array(n * V * 3),
      nor = new Float32Array(n * V * 3),
      col = new Float32Array(n * V * 3);
    const uv = new Float32Array(n * V * 2),
      idx = [];
    for (let i = 0; i < n; i++) {
      const a = i * V,
        b = ((i + 1) % n) * V;
      // (three's frame: y is up, z = −y; counter-clockwise from above, seen from outside)
      idx.push(a, a + 1, b + 1, a, b + 1, b);
      idx.push(a + 3, a + 2, b + 2, a + 3, b + 2, b + 3);
      idx.push(a + 5, b + 4, a + 4, a + 5, b + 5, b + 4);
      const p = P[i];
      for (let k = 0; k < V; k++) {
        const drin = k === 3 || k === 5;
        uv[(a + k) * 2] = (drin ? p.ix : p.x) / R.l + 0.5;
        uv[(a + k) * 2 + 1] = (drin ? p.iy : p.y) / R.b + 0.5;
      }
    }
    const F = { roh: [0.6, 0.53, 0.45], plan: [1, 0.985, 0.965], wand: [0.74, 0.66, 0.56] };
    function schreib(i) {
      const p = P[i],
        weg = p.o - p.u < 0.05,
        x = weg ? p.ix : p.x,
        y = weg ? p.iy : p.y,
        o = i * V * 3,
        setz = (k, X, Y, Z, a, b, c, f, t) => {
          const q = o + k * 3;
          pos[q] = X / 1000;
          pos[q + 1] = Z / 1000;
          pos[q + 2] = -Y / 1000;
          nor[q] = a;
          nor[q + 1] = c;
          nor[q + 2] = -b;
          col[q] = f[0] * t;
          col[q + 1] = f[1] * t;
          col[q + 2] = f[2] * t;
        },
        ob = p.st & 1 ? F.plan : F.roh,
        un = p.st & 2 ? F.plan : F.roh;
      setz(0, x, y, p.o, p.nx, p.ny, 0, F.wand, p.t);
      setz(1, x, y, p.u, p.nx, p.ny, 0, F.wand, p.t * 0.9);
      setz(2, x, y, p.o, 0, 0, 1, ob, p.t);
      setz(3, p.ix, p.iy, p.o, 0, 0, 1, ob, p.t);
      setz(4, x, y, p.u, 0, 0, -1, un, p.t);
      setz(5, p.ix, p.iy, p.u, 0, 0, -1, un, p.t);
    }
    for (let i = 0; i < n; i++) schreib(i);
    let neuDa = false,
      weg = 0;
    const seg = (x, y, a, b, sy) => {
      const ax = a[0],
        ay = a[1] * sy,
        dx = b[0] - ax,
        dy = b[1] * sy - ay,
        l = dx * dx + dy * dy,
        t = l ? max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
      return [hypot(ax + dx * t - x, ay + dy * t - y), a[2] + (b[2] - a[2]) * t];
    };
    function schnitt(sd, art, a, b, r) {
      const sy = sd === 'B' ? -1 : 1;
      let vol = 0;
      for (let i = 0; i < n; i++) {
        const p = P[i];
        if (p.o - p.u < 0.05) continue;
        // the facing cutter reaches what it goes over, the one that trims what lies right at the outline before it
        const [d, z] = art === 'plan' ? seg(p.x, p.y, a, b, sy) : seg(p.ix, p.iy, a, b, sy);
        if (d > (art === 'plan' ? r : r + 0.75)) continue;
        const alt = p.o - p.u;
        if (sd === 'A') {
          if (z >= p.o - 1e-4) continue;
          p.o = max(p.u, z);
          if (art === 'plan') p.st |= 1;
        } else {
          if (T - z <= p.u + 1e-4) continue;
          p.u = min(p.o, T - z);
          if (art === 'plan') p.st |= 2;
        }
        vol += (alt - (p.o - p.u)) * hypot(p.x - p.ix, p.y - p.iy) * 9;
        p.neu = true;
        neuDa = true;
      }
      weg += vol;
      return vol;
    }
    function frisch() {
      if (!neuDa) return false;
      for (let i = 0; i < n; i++)
        if (P[i].neu) {
          P[i].neu = false;
          schreib(i);
        }
      neuDa = false;
      return true;
    }
    return {
      P,
      n,
      schnitt,
      frisch,
      netz: () => ({ pos, nor, uv, col, idx: Uint32Array.from(idx) }),
      weiter(q) {
        q.pos.set(pos);
        q.nor.set(nor);
        q.col.set(col);
        pos = q.pos;
        nor = q.nor;
        col = q.col;
      },
      // the share of the rim that still stands, 1 … 0
      steht: () => P.reduce((m, p) => m + (p.o - p.u), 0) / (n * R.h),
      get weg() {
        return weg;
      },
      floor,
      abs,
    };
  }
  return { neu };
})();

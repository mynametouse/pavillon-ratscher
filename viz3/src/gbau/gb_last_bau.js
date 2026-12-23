// ===================== natur-last 2: what makes a planned building stronger, built (GBLASTBAU, pure) =====================
// One option of a building, `stark`, kept by GBKAT.opts and worked in by GBBAU.build at its very end: the parts gbau/gb_bau.js has drawn are made
// thicker or get company, the timber list with them – so the model, the list, the cost and the step-by-step plan all show the stronger building.
//   s: [b, h]  rafters (cm)                       f: [b, h]  a ridge beam on king posts (a glass roof has one: a stronger one)
//   p: [b, h]  the beams on the posts             m: 1       one more post in the middle of the widest bay
//   q: 1       knee braces across (a wood store: boards from corner to corner)
//   a: 4 … 12  ground anchors with steel straps   b: [b, h]  the bearers under the floor      j: 1  its joists twice as wide
//   z: 1       the lintel over a wide opening filled up to the wall's plate
// Imports nothing (the catalogue checks with it).
export const GBLASTBAU = (() => {
  const { max, min, abs } = Math,
    TAN = d => Math.tan((d * Math.PI) / 180),
    COS = d => Math.cos((d * Math.PI) / 180);
  const Q = {
    s: [
      [6, 14],
      [6, 16],
      [8, 16],
      [8, 18],
      [8, 20],
      [10, 20],
      [10, 24],
    ],
    // a lean-to under the eaves of a house has no room for higher rafters: wider ones
    sb: [
      [8, 12],
      [10, 12],
      [12, 12],
    ],
    f: [
      [8, 16],
      [8, 20],
      [10, 20],
      [10, 24],
      [12, 24],
      [14, 28],
    ],
    p: [
      [8, 16],
      [10, 16],
      [10, 20],
      [12, 20],
      [12, 24],
    ],
    b: [
      [8, 8],
      [8, 10],
      [10, 10],
    ],
    a: [4, 6, 8, 10, 12],
  };
  const PREIS = { anker: 28 };
  const paar = (v, L) => (Array.isArray(v) ? L.find(q => q[0] === v[0] && q[1] === v[1]) || null : null);
  // the option cleaned: only what a type can have; null when nothing is left
  function norm(v, T) {
    if (!v || typeof v !== 'object' || !T || T.ganz || (T.kind !== 'haus' && T.kind !== 'offen')) return null; // (ganz: natur-haeuser's round houses)
    const r = {};
    for (const k of ['s', 'f', 'p', 'b']) {
      const q = paar(v[k], k === 's' ? [...Q.s, ...Q.sb] : Q[k]);
      if (q) r[k] = q.slice();
    }
    for (const k of ['m', 'q', 'j', 'z']) if (v[k] === 1 || v[k] === true) r[k] = 1;
    if (Q.a.includes(v.a)) r.a = v.a;
    if (T.kind !== 'haus') for (const k of ['b', 'j', 'z']) delete r[k];
    if (T.kind === 'haus') for (const k of ['q', 'm']) delete r[k];
    return Object.keys(r).length ? r : null;
  }
  const heb = (p, d) => {
    if (p.t === 'box') {
      p.a[4] += d;
      p.a[5] += d;
    } else if (p.t === 'prism') p.poly = p.poly.map(([b, z]) => [b, z + d]);
    else if (p.t === 'pipe') p.c = [p.c[0], p.c[1], p.c[2] + d];
    else if (p.t === 'stab') {
      p.von = [p.von[0], p.von[1], p.von[2] + d];
      p.bis = [p.bis[0], p.bis[1], p.bis[2] + d];
    }
  };
  const mitte = (a, i) => (a[2 * i] + a[2 * i + 1]) / 2;
  const lang = a => (a[1] - a[0] >= a[3] - a[2] ? 0 : 1);
  // K: the kit of gb_bau.js with everything it drew, o the options, B what the builders handed back (R: the roof), facts: read by the adviser
  function anwenden(K, T0, o, B, facts) {
    const S = o.stark;
    if (!S) return;
    // (the parts are this call's own, but a cross-section may be shared: copy what is changed)
    const P = K.P,
      R = B.R || null,
      an = !!(R && R.wand) || !!(facts.anbau && facts.anbau.an && facts.anbau.form !== 'frei');
    const nimm = n => P.filter(p => p.bt === n),
      box = L => L.filter(p => p.t === 'box');
    const zeile = (bez, q, kat) => {
      for (const e of K.L) if (e.q && e.bez === bez && (!kat || e.kat === kat)) e.q = q.slice();
    };
    // ---- rafters ----
    if (S.s && R) {
      const L = nimm('Sparren').filter(p => p.t === 'prism');
      if (L.length) {
        const cos = COS(R.neig),
          alt = abs(L[0].poly[3][1] - L[0].poly[0][1]),
          b = S.s[0] / 100,
          h = an ? alt * cos : S.s[1] / 100,
          d = h / cos - alt;
        for (const p of L) {
          const m = (p.a0 + p.a1) / 2;
          p.a0 = m - b / 2;
          p.a1 = m + b / 2;
          p.poly = p.poly.map(([x, z], i) => [x, i > 1 ? z + d : z]);
        }
        if (abs(d) > 1e-6) {
          for (const p of P)
            if (
              ['Dachschalung', 'Deckung', 'Firstabdeckung', 'Wandanschluss', 'Querholz'].includes(p.bt) ||
              ['Lichtplatte', 'Dachlatte'].includes(p.bt) // v25-werkstatt
            )
              heb(p, d);
            else if (p.bt === 'Ortgangbrett' && p.t === 'prism')
              p.poly = p.poly.map(([x, z], i) => [x, i > 1 ? z + d : z]);
            else if ((p.bt === 'Traufbrett' || p.bt === 'Firstpfette') && p.t === 'box') p.a[5] += d;
          facts.first = Math.round((facts.first + d) * 100) / 100;
        }
        zeile('Sparren', [S.s[0], Math.round(h * 100)]);
      }
    }
    // ---- the beams on the posts: their top stays, the posts and braces under them give way ----
    if (S.p) {
      const [b, h] = S.p.map(v => v / 100);
      let d = 0;
      for (const n of ['Pfette', 'Fußpfette', 'Zange', 'Verandarähm'])
        for (const p of box(nimm(n))) {
          const j = 1 - lang(p.a),
            m = mitte(p.a, j),
            unten = p.a[4];
          d = max(d, h - (p.a[5] - p.a[4]));
          p.a[4] = p.a[5] - h;
          p.a[2 * j] = m - b / 2;
          p.a[2 * j + 1] = m + b / 2;
          for (const q of [...box(nimm('Pfosten')), ...box(nimm('Verandapfosten'))])
            if (abs(q.a[5] - unten) < 0.02) q.a[5] = p.a[4];
        }
      for (const p of nimm('Kopfband')) heb(p, -d);
      for (const n of ['Pfette', 'Fußpfette', 'Zange']) zeile(n, S.p);
      zeile('Rähm', S.p, 'Veranda');
      if (facts.anbau && Number.isFinite(facts.anbau.licht))
        facts.anbau.licht = Math.round((facts.anbau.licht - d) * 100) / 100;
    }
    // ---- one more post in the widest bay of every row ----
    if (S.m)
      for (const L of box(nimm('Pfette'))) {
        const i = lang(L.a),
          j = 1 - i,
          R0 = box(nimm('Pfosten'))
            .filter(p => abs(mitte(p.a, j) - mitte(L.a, j)) < 0.05)
            .sort((x, y) => x.a[2 * i] - y.a[2 * i]);
        if (R0.length < 2) continue;
        let k = 0;
        for (let q = 1; q + 1 < R0.length; q++)
          if (mitte(R0[q + 1].a, i) - mitte(R0[q].a, i) > mitte(R0[k + 1].a, i) - mitte(R0[k].a, i) + 0.01) k = q;
        const x = (mitte(R0[k].a, i) + mitte(R0[k + 1].a, i)) / 2,
          d = x - mitte(R0[k].a, i),
          q = R0[k].a,
          br = q[2 * i + 1] - q[2 * i];
        if (d < 0.7) continue;
        const f = box(nimm('Fundament')).find(
          p => abs(mitte(p.a, i) - mitte(q, i)) < 0.05 && abs(mitte(p.a, j) - mitte(q, j)) < 0.05
        );
        const schieb = a => a.map((v, n) => (n === 2 * i || n === 2 * i + 1 ? v + d : v));
        K.phase(3, { beton: 1, Fundament: 1 });
        if (f) {
          K.teil('Fundament');
          K.box('beton', ...schieb(f.a), 'z');
          K.fl('Fundament', 'Punktfundamente mit Pfostenschuh', 1, 'Stück');
        }
        K.teil('Pfosten', R0[k].bg);
        K.box('holz', ...schieb(q), 'z');
        K.holz('Tragwerk', 'Pfosten', [br * 100, br * 100].map(Math.round), q[5] - q[4], 1);
        K.col(x - br / 2 - 0.02, x + br / 2 + 0.02, q[2] - 0.02, q[3] + 0.02, 0, q[5]);
        // its two knee braces, where the row has them
        const kb = nimm('Kopfband').filter(p => p.t === 'prism' && abs((p.a0 + p.a1) / 2 - mitte(q, j)) < 0.05);
        if (kb.length) {
          const zt = L.a[4];
          K.teil('Kopfband', R0[k].bg);
          for (const s of [-1, 1])
            K.prism('holz', kb[0].ax, kb[0].a0, kb[0].a1, [
              [x + (s * br) / 2, zt - 0.55],
              [x + s * (br / 2 + 0.55), zt],
              [x + s * (br / 2 + 0.55 - 0.07 * Math.SQRT2), zt],
              [x + (s * br) / 2, zt - 0.55 + 0.07 * Math.SQRT2],
            ]);
          K.holz('Tragwerk', 'Kopfband', [7, 7], 0.55 * Math.SQRT2, 2);
        }
      }
    // ---- a ridge beam: the rafters rest on it instead of leaning on each other ----
    if (S.f && R && R.kind === 'sattel') {
      const [b, h] = S.f.map(v => v / 100),
        tan = TAN(R.neig),
        zr = R.zE + R.half * tan,
        alt = box(nimm('Firstpfette'))[0];
      let unten;
      if (alt) {
        // a glass roof's, between the rafters' heads: grown downwards
        const i = lang(alt.a),
          j = 1 - i;
        unten = alt.a[5] - h;
        alt.a[4] = unten;
        alt.a[2 * j] = -b / 2;
        alt.a[2 * j + 1] = b / 2;
        zeile('Firstpfette', S.f);
      } else {
        // the rafters notched 2 cm over its edges; it reaches out under the verge
        const oben = zr - (b / 2) * tan + 0.02;
        unten = oben - h;
        K.phase(4);
        K.teil('Firstpfette');
        if (R.ax === 'y') K.box('holz', -b / 2, b / 2, R.a0 + 0.02, R.a1 - 0.02, unten, oben, 'y');
        else K.box('holz', R.a0 + 0.02, R.a1 - 0.02, -b / 2, b / 2, unten, oben, 'x');
        K.holz('Dach', 'Firstpfette', S.f, R.a1 - R.a0 - 0.04, 1);
      }
      for (const p of box(nimm('Giebelpfosten'))) p.a[5] = unten;
      const steh = (x, y, z, q, kat) => {
        if (unten - z < 0.04) return;
        K.phase(4);
        K.teil('Giebelpfosten', x === 0 ? (y > 0 ? 'v' : 'h') : x > 0 ? 'r' : 'l');
        K.box('holz', x - q / 2, x + q / 2, y - q / 2, y + q / 2, z, unten, 'z');
        K.holz(kat, 'Firstpfosten', [q * 100, q * 100].map(Math.round), unten - z, 1);
      };
      // king posts where nothing stands yet: on the porch's plate, on the beams of a roof on posts
      if (T0.kind === 'haus') {
        if (o.veranda > 0) steh(0, o.d / 2 + o.veranda - 0.06, R.zE, 0.09, 'Veranda');
        // … and a stud under each of the gables' king posts, unless a door or a window is in its way
        for (const g of box(nimm('Giebelpfosten'))) {
          const i = R.ax === 'y' ? 0 : 1, // the gable wall runs across the ridge
            j = 1 - i,
            rm = box(nimm('Rähm')).find(p => lang(p.a) === i && abs(mitte(p.a, j) - mitte(g.a, j)) < 0.04),
            sw = rm && box(nimm('Schwelle')).find(p => p.bg === rm.bg && p.a[2 * i] < -0.03 && p.a[2 * i + 1] > 0.03);
          if (!rm || !sw) continue;
          const weg = box([...nimm('Sturz'), ...nimm('Brüstungsriegel')]).some(
            p => p.bg === rm.bg && p.a[2 * i] < 0.04 && p.a[2 * i + 1] > -0.04
          );
          if (weg || box(nimm('Pfosten')).some(p => p.bg === rm.bg && abs(mitte(p.a, i)) < 0.05)) continue;
          const a = rm.a.slice();
          a[2 * i] = -0.035;
          a[2 * i + 1] = 0.035;
          a[4] = sw.a[5];
          a[5] = rm.a[4];
          K.phase(3);
          K.teil('Pfosten', rm.bg);
          K.box(rm.m === 'trim' ? 'trim' : 'holz', ...a, 'z');
          K.holz('Wände', 'Pfosten', [7, 7], a[5] - a[4], 1);
        }
      } else {
        const ps = o.latten ? 0.09 : 0.12;
        for (const s of [-1, 1])
          if (R.ax === 'y') steh(0, s * (o.d / 2 - ps / 2), R.zE, 0.1, 'Tragwerk');
          else steh(s * (o.w / 2 - ps / 2), 0, R.zE, 0.1, 'Tragwerk');
      }
    }
    // ---- braces across ----
    if (S.q && T0.kind === 'offen') quer(K, o, box(nimm('Pfosten')), box([...nimm('Fußpfette'), ...nimm('Zange')]), an);
    // ---- the floor's bearers and joists ----
    if (S.b && o.fund !== 'beton') {
      const h = S.b[1] / 100;
      let d = 0;
      for (const p of box(nimm('Lagerholz'))) {
        const j = 1 - lang(p.a),
          m = mitte(p.a, j);
        d = max(d, h - (p.a[5] - p.a[4]));
        p.a[4] = p.a[5] - h;
        p.a[2 * j] = m - S.b[0] / 200;
        p.a[2 * j + 1] = m + S.b[0] / 200;
      }
      for (const p of nimm('Fundament')) {
        if (p.t === 'pipe') {
          p.len -= d;
          p.c = [p.c[0], p.c[1], p.c[2] - d / 2];
        } else if (p.a[4] > 0) heb(p, -d);
        else p.a[5] -= d;
      }
      for (const p of nimm('Kiesbett')) p.a[5] -= d;
      zeile('Lagerholz', S.b);
    }
    if (S.j) {
      for (const p of box(nimm('Bodenbalken'))) {
        const j = 1 - lang(p.a),
          m = mitte(p.a, j),
          b = p.a[2 * j + 1] - p.a[2 * j];
        p.a[2 * j] = m - b;
        p.a[2 * j + 1] = m + b;
      }
      for (const e of K.L) if (e.q && e.bez === 'Bodenbalken') e.q = [e.q[0] * 2, e.q[1]];
    }
    // ---- the lintel over a wide opening, up to the plate ----
    if (S.z)
      for (const p of box(nimm('Sturz'))) {
        const i = lang(p.a),
          rm = box(nimm('Rähm')).find(q => q.bg === p.bg),
          l = p.a[2 * i + 1] - p.a[2 * i];
        if (!rm || rm.a[4] - p.a[5] < 0.03 || l < 1.1) continue;
        K.L.push({
          kat: 'Wände',
          bez: 'Verstärkung über der Öffnung',
          q: [7, Math.round((rm.a[4] - p.a[5]) * 100)],
          len: Math.ceil(l * 20) / 20,
          n: 1,
          ph: 3,
        });
        p.a[5] = rm.a[4];
      }
    if (S.a) anker(K, T0, o, B, S.a, box(nimm('Pfosten')), an);
    K.phase(8);
  }
  // knee braces between front and back at both ends of a roof on posts; a wood store gets a board from corner to corner in every field
  function quer(K, o, PF, ZA, an) {
    if (!PF.length) return;
    const xs = [min(...PF.map(p => mitte(p.a, 0))), max(...PF.map(p => mitte(p.a, 0)))],
      q = PF[0].a[1] - PF[0].a[0];
    K.phase(3);
    if (o.latten) {
      const hw = o.w / 2,
        hd = o.d / 2,
        rein = 0.034; // just inside the slats, between the posts
      let n = 0,
        l = 0;
      const brett = (von, bis) => {
        K.stab('holz', von, bis, [0.024, 0.1], { ph: 3, bt: 'Diagonalbrett' });
        n++;
        l = max(l, Math.hypot(...bis.map((v, i) => v - von[i])));
      };
      for (const s of [-1, 1]) {
        const E = PF.filter(p => abs(mitte(p.a, 0) - (s > 0 ? xs[1] : xs[0])) < 0.05),
          hoch = p => p.a[5] - 0.08;
        const v = E.find(p => mitte(p.a, 1) > 0),
          h = E.find(p => mitte(p.a, 1) < 0);
        if (v && h) brett([s * (hw - rein), h.a[3], 0.2], [s * (hw - rein), v.a[2], hoch(v)]);
      }
      const H = PF.filter(p => mitte(p.a, 1) < 0).sort((a, b) => a.a[0] - b.a[0]);
      for (let i = 0; i + 1 < H.length; i++) {
        const a = [H[i].a[1], -hd + rein, i % 2 ? H[i].a[5] - 0.08 : 0.2],
          b = [H[i + 1].a[0], -hd + rein, i % 2 ? 0.2 : H[i].a[5] - 0.08];
        brett(a, b);
      }
      if (n) K.holz('Wände', 'Diagonalbrett', [10, 2.4], l, n);
      return;
    }
    if (an) return;
    let nq = 0,
      lq = 0,
      nk = 0;
    for (const x of xs) {
      const E = PF.filter(p => abs(mitte(p.a, 0) - x) < 0.05).sort((a, b) => a.a[2] - b.a[2]);
      if (E.length < 2) continue;
      const h = E[0],
        v = E[E.length - 1],
        yh = mitte(h.a, 1),
        yv = mitte(v.a, 1),
        z = ZA.find(p => abs(mitte(p.a, 0) - x) < 0.08),
        dick = z ? z.a[5] - z.a[4] : 0.14,
        // the underside of what the braces hold: the beam there, or a new one from post to post, as steep as the roof
        uh = z ? z.a[4] : h.a[5],
        uv = z ? z.a[4] : v.a[5],
        u = y => uh + ((uv - uh) * (y - yh)) / (yv - yh);
      if (!z) {
        K.stab('holz', [x, yh + 0.04, u(yh + 0.04) + dick / 2], [x, yv - 0.04, u(yv - 0.04) + dick / 2], [0.08, dick], {
          ph: 3,
          bt: 'Querbalken',
        });
        nq++;
        lq = Math.hypot(yv - yh, uv - uh);
      }
      const r = min(0.55, (yv - yh) * 0.3);
      for (const [y, s] of [
        [yh, 1],
        [yv, -1],
      ]) {
        const zk = u(y + s * (q / 2 + r));
        K.stab(
          'holz',
          [x, y + s * (q / 2 - 0.02), zk - r - 0.02],
          [x, y + s * (q / 2 + r + 0.02), zk + 0.02],
          [0.07, 0.07],
          {
            ph: 3,
            bt: 'Kopfband quer',
          }
        );
        nk++;
      }
    }
    if (nq) K.holz('Tragwerk', 'Querbalken', [8, 14], lq, nq);
    if (nk) K.holz('Tragwerk', 'Kopfband quer', [7, 7], 0.55 * Math.SQRT2 + 0.05, nk);
  }
  // ground screws beside the corners, a steel strap from each up to the frame
  function anker(K, T0, o, B, n, PF, an) {
    const haus = T0.kind === 'haus',
      hw = o.w / 2,
      hd = o.d / 2,
      v = o.veranda || 0,
      L = [];
    if (haus) {
      // along the side walls, the corners first
      const je = n / 2,
        y0 = -hd + 0.25,
        y1 = hd + v - 0.25;
      for (const s of [-1, 1])
        for (let i = 0; i < je; i++) L.push([s * (hw + 0.09), je > 1 ? y0 + ((y1 - y0) * i) / (je - 1) : 0, -s, 0]);
    } else {
      const xs = [min(...PF.map(p => mitte(p.a, 0))), max(...PF.map(p => mitte(p.a, 0)))],
        E = PF.slice().sort(
          (a, b) =>
            // the corners first, then the others; at a house only the free row stands on the ground
            min(abs(mitte(a.a, 0) - xs[0]), abs(mitte(a.a, 0) - xs[1])) -
            min(abs(mitte(b.a, 0) - xs[0]), abs(mitte(b.a, 0) - xs[1]))
        );
      for (let i = 0; i < n && E.length; i++) {
        const p = E[i % E.length].a,
          s = i < E.length ? (mitte(p, 0) >= 0 ? 1 : -1) : mitte(p, 0) >= 0 ? -1 : 1;
        L.push([mitte(p, 0) + s * 0.26, mitte(p, 1), -s, (p[1] - p[0]) / 2]);
      }
    }
    K.phase(7, { Fundament: 7 });
    for (const [i, [x, y, s, q]] of L.entries()) {
      K.teil('Windanker', i);
      K.pipe('stahl', 'z', [x, y, 0.02], 0.36, 0.024, { cap: true });
      K.teil('Ankerband', i);
      K.pipe('stahl', 'z', [x, y, 0.2], 0.012, 0.05, { cap: true }); // its head
      if (haus) {
        // (outside on the boards and their battens)
        const w = x + s * 0.071;
        K.box('zink', min(x, w), max(x, w), y - 0.025, y + 0.025, 0.206, 0.213, 'x', { cast: false });
        K.box('zink', w - 0.003, w + 0.003, y - 0.025, y + 0.025, 0.206, y > hd ? 0.245 : 0.5, 'z', { cast: false });
      } else
        K.stab('zink', [x, y, 0.2], [x + s * (0.26 - q), y, 0.52], [0.045, 0.006], {
          ph: 7,
          bt: 'Ankerband',
          bg: String(i),
          n: [s, 0, -0.8],
        });
    }
    K.fl('Fundament', 'Windanker (Erdschraube 80 cm, Stahlband)', L.length, 'Stück');
    return an;
  }
  // a step of the building plan (gbau/gb_werk.js) for what only this module draws – names: what is set in it; null: not ours
  function schritt(namen) {
    const N = new Set(namen),
      hat = (...L) => L.some(n => N.has(n)),
      nur = (...L) => [...N].every(n => L.includes(n));
    if (hat('Windanker') && nur('Windanker', 'Ankerband'))
      return {
        titel: 'Windanker eindrehen',
        was: 'Neben jede Ecke eine Erdschraube von 80 cm senkrecht in den gewachsenen Boden drehen, bis nur noch der Kopf herausschaut. Das Stahlband am Kopf festschrauben, straff zum Holz hinaufziehen und dort mit vier Schrauben halten.',
        achten: 'Am Kopf mit beiden Händen ziehen: Nichts rührt sich, und jedes Band sitzt stramm.',
        fehler: 'In frisch aufgefüllte Erde drehen. Dort zieht der Sturm den Anker heraus wie einen Korken.',
        sicher: 'Vorher nach Leitungen fragen, 80 cm sind tief.',
        werkzeug: ['Brechstange', 'Akkuschrauber', 'Wasserwaage'],
        material: ['Erdschrauben 80 cm', 'Stahlband 40 × 2', 'Schrauben 5 × 60'],
      };
    if (hat('Kopfband quer') && nur('Kopfband quer', 'Querbalken'))
      return {
        titel: 'Kopfbänder quer einsetzen',
        was: `${N.has('Querbalken') ? 'An beiden Enden einen Querbalken 8 × 14 cm zwischen vorderen und hinteren Pfosten einpassen. Darunter kommt in' : 'In'} jede Ecke ein schräges Holz 7 × 7 cm unter 45°. So hält der Bau auch von vorn nach hinten im Winkel.`,
        achten: 'Einer drückt vorn gegen den Pfosten, einer schaut von der Seite: Der Winkel bleibt.',
        fehler: 'Nur längs aussteifen. Dann legt sich das Dach bei Wind nach vorn oder hinten.',
        sicher: '',
        werkzeug: ['Handsäge', 'Akkuschrauber', 'Winkel'],
        material: ['Kanthölzer 7 × 7', 'Schrauben 6 × 160'],
      };
    if (hat('Diagonalbrett') && nur('Diagonalbrett'))
      return {
        titel: 'Bretter von Ecke zu Ecke',
        was: 'Innen an die Latten in jedes Feld ein Brett 10 × 2,4 cm schräg von unten nach oben schrauben, an jedem Ende vier Schrauben in den Pfosten. Vorher den Bau mit der Wasserwaage ins Lot drücken.',
        achten: 'An der oberen Ecke rütteln: Es wackelt nichts mehr.',
        fehler: 'Das Brett nur an die Latten schrauben. Es muss an beiden Enden im Pfosten sitzen.',
        sicher: '',
        werkzeug: ['Handsäge', 'Akkuschrauber', 'Wasserwaage'],
        material: ['Bretter 10 × 2,4', 'Schrauben 5 × 60'],
      };
    return null;
  }
  // the price of a list row of ours, or null
  const preis = r => (r.bez.startsWith('Windanker') ? [r.m2 * PREIS.anker, false] : null);
  return { Q, PREIS, norm, anwenden, schritt, preis };
})();

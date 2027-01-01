// ===================== planer: a thing out of a picture comes to be, piece by piece (BAUFILM) =====================
// Falko, 1.1.2027 (F23): „… um zu sehen wie es stück um stück sinnvoll entsteht und warum.“ bau_schritte.js says what comes when. Here it is shown: all its pieces lie beside the site, sorted –
// what is long on one stack, what is broad on another, pots and plants in rows, screws in a crate –, and step by step each one goes to its place in a small arc. Nothing comes out of nowhere:
// earth, sand and concrete are taken from a heap that gets smaller, water from a bucket.
//   BAUFILM.neu(G, { S, steps, art, kiste, karton, boden, seite, nebenan }) → F or null (its bodies do not say which piece is where: geometry.userData.st, bau_form.js)
//     G: the group it stands in, its front to −z (bau_stoff.js netze)      S, steps, art: as BAUSCHRITTE.film says them (a house: what comes late goes in at the front)
//     kiste, karton: materials for the crate, and for the box of what was bought      boden(x, z) → how high the ground is there, in G's own measures      seite: 1 or -1: on which side
//     the pieces lie; nebenan: what is broad on the other side (false: there is no room)
//   F.N, F.dauer[k] seconds      F.zeit(k, t): step k at t seconds, the steps before it done, the later ones on the stacks → did anything move      F.stelle(n): the first n steps, nothing else
//   F.kasten(k): [x0, y0, z0, x1, y1, z1] of the thing and what still lies beside it before step k, F.ding: of the thing      F.da: how many pieces are at their place      F.weg(): as it was
// One body per material as the finished thing has it, the same materials, no program more for the graphics card: a piece that moves has only its own few points written anew (as gg_schau_kern.js).
import * as THREE from 'three';
export const BAUFILM = (() => {
  const { abs, max, min, hypot, sin, sqrt, ceil, floor } = Math,
    LESEN = 0.27, // seconds for every word of the sentence that says why
    // (a hut's doors, a chair, a lamp: what is a thing of its own comes in one piece)
    STEIN = new Set(['stone', 'brick', 'concrete', 'gravel']),
    GANZ = new Set(['fenster', 'ausbau', 'klein', 'aufsatz', 'dazu', 'licht', 'kissen']);
  const weich = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
    grenze = (v, a, b) => max(a, min(b, v)),
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    worte = t =>
      String(t || '')
        .split(/\s+/)
        .filter(Boolean).length;

  // ---------------- its bodies, each in one piece as before, every piece found again in them ----------------
  function netze(G) {
    G.updateWorldMatrix(true, true);
    const heim = new THREE.Matrix4().copy(G.matrixWorld).invert(),
      L = [];
    G.traverse(n => {
      const g = n.isMesh && n.geometry;
      if (!g || !g.userData.st || !g.userData.st.length) return;
      const M = new THREE.Matrix4().multiplyMatrices(heim, n.matrixWorld),
        gleich = M.equals(new THREE.Matrix4()),
        h = new THREE.BufferGeometry(),
        p = g.attributes.position.clone(),
        o = g.attributes.normal.clone();
      if (!gleich) (p.applyMatrix4(M), o.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(M)));
      const N = { alt: n, bp: p.array.slice(), bn: o.array.slice(), pos: p, nor: o };
      // (alles: the whole of it has to go over to the graphics card, not only a few ranges)
      for (const a of [p, o])
        (a.setUsage(THREE.DynamicDrawUsage), (a.alles = false), a.onUpload(() => (a.alles = false)));
      h.setAttribute('position', p);
      h.setAttribute('normal', o);
      for (const k of ['uv', 'color']) if (g.attributes[k]) h.setAttribute(k, g.attributes[k]);
      h.setIndex(g.index);
      N.netz = new THREE.Mesh(h, n.material);
      N.netz.castShadow = n.castShadow;
      N.netz.receiveShadow = n.receiveShadow;
      N.netz.renderOrder = n.renderOrder;
      N.netz.frustumCulled = false; // (its pieces fly about)
      N.netz.name = 'bau-film';
      N.netz.userData.noMerge = true;
      L.push(N);
    });
    return L;
  }
  // what comes in one go: a single piece, or all of a group that is a thing of its own. Where its points are, its middle, and a box round it along its own axes
  function teile(L, S, steps) {
    const wer = new Int32Array(S.length).fill(-1),
      E = [],
      da = new Map();
    // a group is a thing of its own as far as its pieces touch: a door with its handle. Two windows of one wall are two, and the screws of a trestle none (→ the number of its first piece)
    const nah = (p, q) => [0, 1, 2].every(e => p[e] - 0.04 < q[3 + e] && q[e] - 0.04 < p[3 + e]),
      eins = new Map();
    steps.forEach((s, k) => {
      if (!GANZ.has(s.id)) return;
      const F = new Map();
      for (const i of s.stuecke) {
        const g = S[i].in && S[i].in[0];
        if (g) F.set(g.use + '|' + g.k, [...(F.get(g.use + '|' + g.k) || []), i]);
      }
      for (const M of F.values())
        for (const offen = new Set(M); offen.size;) {
          const Z = [offen.values().next().value];
          offen.delete(Z[0]);
          for (let n = 0; n < Z.length; n++) for (const j of offen) if (nah(S[Z[n]].k.b, S[j].k.b)) (Z.push(j), offen.delete(j)); // prettier-ignore
          if (Z.length > 1 && max(...Z.map(i => S[i].k.l[0])) > 0.15) for (const i of Z) eins.set(i, k + '|' + Z[0]);
        }
    });
    steps.forEach((s, k) =>
      s.stuecke.forEach(i => {
        // (what was bought comes whole)
        const n = s.id === 'hin' ? 'hin' : eins.get(i) || '';
        if (n && da.has(n)) return void ((wer[i] = da.get(n)), E[wer[i]].L.push(i));
        wer[i] = E.length;
        if (n) da.set(n, E.length);
        E.push({ k, L: [i], W: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], hin: n === 'hin' });
      })
    );
    for (const N of L) {
      const st = N.alt.geometry.userData.st;
      for (let i = 0; i < st.length; i += 3) {
        const t = E[wer[st[i]]];
        if (!t) continue;
        t.W.push([N, st[i + 1], st[i + 2]]);
        for (let v = st[i + 1] * 3; v < (st[i + 1] + st[i + 2]) * 3; v += 3)
          for (let e = 0; e < 3; e++) {
            t.b[e] = min(t.b[e], N.bp[v + e]);
            t.b[3 + e] = max(t.b[3 + e], N.bp[v + e]);
          }
      }
    }
    for (const t of E) {
      if (!t.W.length) continue;
      // (a group lies as its largest piece does)
      const K = t.L.map(i => S[i].k).sort((p, q) => q.l[0] * q.l[1] - p.l[0] * p.l[1])[0],
        // (the plan's front is +z, the garden's −z)
        um = ([x, y, z]) => [-x, y, -z];
      const misst = W => {
        const Q = W.map(() => [1e9, -1e9]);
        for (const [N, v0, n] of t.W)
          for (let v = v0 * 3; v < (v0 + n) * 3; v += 3)
            W.forEach((e, j) => {
              const w = N.bp[v] * e[0] + N.bp[v + 1] * e[1] + N.bp[v + 2] * e[2];
              if (w < Q[j][0]) Q[j][0] = w;
              if (w > Q[j][1]) Q[j][1] = w;
            });
        return Q;
      };
      // (a bent tube lies down on its side like any other bar)
      t.kern = !t.hin && (K.kern || !!K.quer);
      let [a, c] = t.kern ? [um(K.lauf || K.d), um(K.quer || K.n)] : [[0, 0, 1], [0, 1, 0]], // prettier-ignore
        b = kreuz(c, a),
        Q = misst([a, b, c]);
      // (a door, a window: flat, whatever its largest piece is. A chair, a lamp on its foot have a top and a bottom: they stay upright)
      if (t.kern && t.L.length > 1) {
        const X = [a, b, c],
          w = Q.map(q => q[1] - q[0]),
          R = [0, 1, 2].sort((i, j) => w[j] - w[i]);
        t.kern = w[R[2]] < 0.3 * w[R[1]];
        [a, c] = t.kern ? [X[R[0]], X[R[2]]] : [[0, 0, 1], [0, 1, 0]]; // prettier-ignore
        b = kreuz(c, a);
        Q = misst([a, b, c]);
      }
      t.A = [a, b, c];
      t.l = Q.map(q => q[1] - q[0]); // (along, across, thick)
      const m = Q.map(q => (q[0] + q[1]) / 2);
      t.c = [0, 1, 2].map(e => a[e] * m[0] + b[e] * m[1] + c[e] * m[2]);
      // (what is large takes its time)
      t.flug = grenze(0.8 + 0.3 * sqrt(max(0, t.l[0] * t.l[1])), 0.8, 1.7);
    }
    return E.filter(t => t.W.length);
  }

  // ---------------- the stacks ----------------
  // the turn that lays a piece down: its long side along z, its thin side up, the nearest of the four ways to do that
  const _m = new THREE.Matrix4();
  function gelegt([a, , c]) {
    let best = null;
    for (const s of [1, -1])
      for (const u of [1, -1]) {
        const A = a.map(v => v * s),
          C = c.map(v => v * u),
          B = kreuz(C, A);
        // (A → z, B → x, C → y)
        _m.set(B[0], B[1], B[2], 0, C[0], C[1], C[2], 0, A[0], A[1], A[2], 0, 0, 0, 0, 1);
        const q = new THREE.Quaternion().setFromRotationMatrix(_m);
        if (!best || abs(q.w) > abs(best.w)) best = q;
      }
    return best.w < 0 ? best.set(-best.x, -best.y, -best.z, -best.w) : best;
  }
  // what is long on one side of the thing, what is broad on the other (or behind it: nebenan), pots and plants and the crate in front of the stack
  function stapel(T, B, seite, nebenan, boden) {
    const hoch = L => L.sort((p, q) => q.k - p.k || q.l[0] - p.l[0]), // (what is needed first lies on top)
      da = T.filter(t => !t.fest),
      winzig = t => max(...t.l) < 0.13 || (t.l[0] < 0.3 && t.l[1] < 0.05 && t.l[2] < 0.05),
      klein = da.filter(winzig),
      lang = da.filter(t => !winzig(t) && t.kern && t.l[1] <= 0.42 && t.l[2] < 0.3),
      breit = da.filter(t => !winzig(t) && t.kern && t.l[1] > 0.42 && t.l[2] < 0.3),
      M = t => [t.b[3] - t.b[0], t.b[4] - t.b[1], t.b[5] - t.b[2]],
      sonst = da.filter(t => !winzig(t) && !lang.includes(t) && !breit.includes(t)),
      // (the ring of a trampoline, the dome of an oven: too large for the strip in front)
      riesig = sonst.filter(t => max(M(t)[0], M(t)[2]) > 0.95),
      rest = sonst.filter(t => !riesig.includes(t)),
      mitteZ = (B[2] + B[5]) / 2,
      rand = s => (s > 0 ? B[3] : B[0]),
      ort = (t, s, x, y, z, q) => {
        const p = [rand(s) + s * x, 0, z];
        p[1] = boden(p[0], p[2]) + y;
        Object.assign(t, { p0: p, q0: q || new THREE.Quaternion() });
      };
    let x = 0.55, // (so far away from the thing)
      vorn = B[2] - 0.35; // (and the strip in front of the stacks begins here)
    // what is long: layer upon layer, side by side; what is short lies in several rows, one behind the other
    for (const [von, bis] of [
      [1, 99],
      [0.45, 1],
      [0, 0.45],
    ]) {
      const L = lang.filter(t => t.l[0] >= von && t.l[0] < bis);
      if (!L.length) continue;
      const weit = max(...L.map(t => t.l[0])) + 0.06,
        reihen = grenze(floor(max(1.5, B[5] - B[2]) / weit), 1, L.length > 12 ? 4 : 1),
        quer = L.reduce((a, t) => a + (t.l[1] + 0.012) * (t.l[2] + 0.012), 0) / reihen,
        w = grenze(quer / 0.45, max(0.24, ...L.map(t => t.l[1] + 0.02)), 1.7);
      // (a row of its own for each: first come, first served)
      const R = Array.from({ length: reihen }, () => [0, 0.04, 0]);
      hoch(L).forEach((t, n) => {
        const r = n % reihen,
          [, b, d] = t.l;
        let [u, y, h] = R[r];
        if (u + b > w + 1e-6 && u > 0) [u, y, h] = [0, y + h + 0.012, 0];
        ort(t, seite, x + u + b / 2, y + d / 2, mitteZ + (r - (reihen - 1) / 2) * weit, gelegt(t.A));
        R[r] = [u + b + 0.012, y, max(h, d)];
      });
      vorn = min(vorn, mitteZ - (reihen * weit) / 2 - 0.3);
      x += w + 0.3;
    }
    // what is broad: one upon the other, no stack higher than one can lift
    const s2 = nebenan ? -seite : seite;
    let weiter = nebenan ? 0.55 : x;
    if (breit.length) {
      let [y, w] = [0.04, 0];
      for (const t of hoch(breit)) {
        const [, b, d] = t.l;
        if (y > 0.04 && y + d > 1.05) ((weiter += w + 0.3), ([y, w] = [0.04, 0]));
        ort(t, s2, weiter + b / 2, y + d / 2, mitteZ, gelegt(t.A));
        y += d + 0.01;
        w = max(w, b);
      }
      weiter += w + 0.3;
    }
    // what is large and of no simple shape: flat ones on one another, the others side by side
    if (riesig.length) {
      const flach = t => M(t)[1] < 0.3 * max(M(t)[0], M(t)[2]);
      let [y, w] = [0.02, 0];
      for (const t of hoch(riesig.filter(flach))) {
        const [b, h] = M(t);
        if (y > 0.02 && y + h > 1.05) ((weiter += w + 0.3), ([y, w] = [0.02, 0]));
        ort(t, s2, weiter + b / 2, y + h / 2, mitteZ);
        y += h + 0.01;
        w = max(w, b);
      }
      if (w) weiter += w + 0.3;
      let [z, bis] = [B[5], 0];
      for (const t of riesig.filter(t => !flach(t)).sort((p, q) => p.k - q.k || M(q)[0] - M(p)[0])) {
        const [b, h, d] = M(t);
        if (z < B[5] && z - d < B[2] - 0.3) ((weiter += bis + 0.25), ([z, bis] = [B[5], 0]));
        ort(t, s2, weiter + b / 2, h / 2 + 0.005, z - d / 2);
        z -= d + 0.15;
        bis = max(bis, b);
      }
    }
    // what is tiny: in a crate; what stands by itself – pots, plants, bowls, chairs – beside it in rows, as it is
    let kiste = null,
      u = 0.55;
    if (klein.length) {
      const p = [rand(seite) + seite * (u + 0.26), 0, vorn - 0.2];
      p[1] = boden(p[0], p[2]);
      kiste = p;
      u += 0.7;
      let s = 7;
      const zufall = () => ((s = (s * 16807) % 2147483647) % 1000) / 1000 - 0.5;
      for (const t of klein) Object.assign(t, { p0: [p[0] + zufall() * 0.34, p[1] + 0.07 + (zufall() + 0.5) * 0.12, p[2] + zufall() * 0.22], q0: gelegt(t.A) }); // prettier-ignore
    }
    if (rest.length) {
      const bis = u + max(2.2, x - 0.55),
        // (many of a kind, leaves and stones: on a heap)
        gross = rest.reduce((a, t) => a + max(...M(t)), 0) / rest.length,
        haufen = rest.length > 24 && gross < 0.45 ? ceil(sqrt(rest.length / 3)) : 0,
        g = 0.55 * gross + 0.02;
      let [a, z, tief] = [u, vorn, 0];
      rest
        .sort((p, q) => p.k - q.k || M(q)[0] - M(p)[0])
        .forEach((t, n) => {
          const [b, h, d] = M(t);
          if (haufen) return ort(t, seite, u + 0.15 + (n % haufen) * g, h / 2 + floor(n / haufen / haufen) * 0.4 * g, vorn - 0.15 - (floor(n / haufen) % haufen) * g); // prettier-ignore
          if (a > u && a + b > bis) [a, z, tief] = [u, z - tief - 0.1, 0];
          ort(t, seite, a + b / 2, h / 2 + 0.005, z - d / 2);
          a += b + 0.1;
          tief = max(tief, d);
        });
    }
    return kiste;
  }
  // five boards, open above
  function kistchen(p, stoff) {
    const G = new THREE.Group(),
      [b, h, t, d] = [0.52, 0.24, 0.36, 0.016],
      brett = (w, y, z, x, v, u) => {
        const n = new THREE.Mesh(new THREE.BoxGeometry(w, y, z), stoff);
        n.position.set(x, v, u);
        n.castShadow = n.receiveShadow = true;
        G.add(n);
      };
    brett(b, d, t, 0, d / 2, 0);
    for (const s of [1, -1]) {
      brett(b, h, d, 0, h / 2, (s * (t - d)) / 2);
      brett(d, h, t - 2 * d, (s * (b - d)) / 2, h / 2, 0);
    }
    G.position.set(...p);
    G.name = 'bau-kiste';
    return G;
  }

  // the box something came in, round where it stands: two flaps above
  function paket(t, stoff) {
    const [b, h, d] = [0, 1, 2].map(e => t.b[3 + e] - t.b[e] + 0.05),
      G = new THREE.Group(),
      x = 0.008,
      wand = (w, y, z, px, py, pz, in_ = G) => {
        const n = new THREE.Mesh(new THREE.BoxGeometry(w, y, z), stoff);
        n.position.set(px, py, pz);
        n.castShadow = n.receiveShadow = true;
        in_.add(n);
      },
      K = [1, -1].map(s => {
        const k = new THREE.Group();
        k.position.set((s * b) / 2, h, 0);
        wand(b / 2, x, d, (-s * b) / 4, 0, 0, k);
        G.add(k);
        return [k, s];
      });
    wand(b, x, d, 0, x / 2, 0);
    for (const s of [1, -1]) {
      wand(b, h, x, 0, h / 2, (s * d) / 2);
      wand(x, h, d, (s * b) / 2, h / 2, 0);
    }
    G.position.set(t.p0[0], t.p0[1] - (h - 0.05) / 2, t.p0[2]);
    G.name = 'bau-karton';
    return { G, h: h + 0.15, auf: s => K.forEach(([k, e]) => (k.rotation.z = -e * s * 4)) };
  }

  // what is poured in: a heap of it, a bucket of water, and lumps of it on their way. One for each step and stuff, as large as what goes in
  function haufen(T, S) {
    const M = new Map();
    for (const t of T)
      if (t.fest === 'fuellt') {
        const n = t.k + '|' + S[t.L[0]].art;
        M.set(n, [...(M.get(n) || []), t]);
      }
    return [...M].map(([n, F]) => {
      const k = F[0].k,
        nass = n.endsWith('|water'),
        V = F.reduce((a, t) => a + (t.b[3] - t.b[0]) * (t.b[5] - t.b[2]) * grenze(t.b[4] - t.b[1], 0.04, 0.3), 0),
        r = nass ? 0.17 : grenze((3.6 * V) ** (1 / 3), 0.2, 0.85),
        h = nass ? 0.3 : 0.62 * r,
        t = { k, W: [], l: [2 * r, 2 * r, h], b: [-r, 0, -r, r, h, r], kern: false };
      // (the surfaces of a built thing take their shade from every point)
      const weiss = g => (g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)), g), // prettier-ignore
        netz = (g, m) => {
          const e = new THREE.Mesh(weiss(g), m);
          e.castShadow = e.receiveShadow = !m.transparent;
          return e;
        },
        rund = L => new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), 20); // prettier-ignore
      let berg = null,
        K = [];
      t.auf = eimer => {
        const stoff = F[0].W[0][0].alt.material;
        t.G = new THREE.Group();
        t.G.name = 'bau-haufen';
        if (nass && eimer) t.G.add(netz(rund([[0.001, 0.01], [0.12, 0.01], [0.17, h], [0.155, h], [0.11, 0.03]]), eimer)); // prettier-ignore
        berg = netz(nass ? rund([[0.15, h - 0.05], [0.001, h - 0.05]]) : rund([[r, 0], [0.72 * r, 0.3 * h], [0.38 * r, 0.72 * h], [0.14 * r, 0.96 * h], [0.001, h]]), stoff); // prettier-ignore
        K = Array.from({ length: 7 }, (_, j) => netz(new THREE.IcosahedronGeometry(nass ? 0.035 : 0.045 + 0.012 * (j % 3), 1), stoff)); // prettier-ignore
        t.G.add(berg, ...K);
        t.G.position.set(t.p0[0], t.p0[1] - h / 2, t.p0[2]);
        return t.G;
      };
      // (step k at t seconds) → is some of it on its way
      t.stand = (jetzt, zeit) => {
        const s = jetzt < k ? 0 : jetzt > k ? 1 : grenze((zeit - F[0].ab) / F[0].flug, 0, 1),
          rest = nass ? 1 : (1 - 0.999 * s) ** (1 / 3),
          fliegt = jetzt === k && s > 0 && s < 1;
        t.G.visible = true;
        berg.visible = s < 1;
        berg.scale.setScalar(rest);
        K.forEach((e, j) => {
          const u = fliegt ? (zeit * 0.9 + j / 7) % 1 : 0,
            // (what starts late would not arrive in time)
            an = fliegt && zeit - u / 0.9 >= F[0].ab && zeit + (1 - u) / 0.9 <= F[0].ab + F[0].flug + 0.25;
          e.visible = an;
          if (!an) return;
          const z = F[j % F.length],
            w = [0.5 + 0.38 * sin(j * 2.4), 0.5 + 0.38 * sin(j * 4.1 + 1)],
            a = [0, h * rest, 0],
            b = [z.b[0] + (z.b[3] - z.b[0]) * w[0], z.b[1] + (z.b[4] - z.b[1]) * s, z.b[2] + (z.b[5] - z.b[2]) * w[1]].map((v, i) => v - t.G.position.getComponent(i)), // prettier-ignore
            hoch = 0.45 + 0.16 * hypot(b[0], b[2]);
          e.position.set(...[0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u + (i === 1 ? 4 * hoch * u * (1 - u) : 0)));
          e.rotation.set(u * 7 + j, u * 5, 0);
        });
        return fliegt;
      };
      return t;
    });
  }

  // ---------------- the film ----------------
  function neu(G, { S, steps, art = '', kiste = null, karton = null, boden = () => 0, seite = 1, nebenan = true }) {
    const L = netze(G),
      haus = art === 'haus';
    if (!L.length || !steps.length) return null;
    const T = teile(L, S, steps);
    if (!T.length) return null;
    const B = T.reduce((a, t) => a.map((v, i) => (i < 3 ? min(v, t.b[i]) : max(v, t.b[i]))), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); // prettier-ignore
    for (const t of T) {
      const a = t.L.length > 1 ? '' : S[t.L[0]].art,
        gross = (t.b[3] - t.b[0]) * (t.b[5] - t.b[2]);
      // (poured in: earth, water, a slab of concrete as large as the thing, the stones of a wire basket. Lit: a flame, a lamp; and the jets of a fountain rise)
      const id = steps[t.k].id;
      if (
        a === 'soil' ||
        a === 'water' ||
        (a === 'gravel' && gross > 0.05) ||
        (a === 'concrete' && gross > 1.4 && t.b[1] < B[1] + 0.05) ||
        (id === 'steine' && STEIN.has(a) && gross > 0.2)
      )
        t.fest = 'fuellt'; // prettier-ignore
      else if (a === 'glow' || (id === 'wasser' && a === 'glass')) t.fest = 'leuchtet';
    }
    const H = haufen(T, S);
    const wo = stapel([...T, ...H], B, seite, nebenan, boden),
      K = wo && kiste ? kistchen(wo, kiste) : null,
      ganz = T.find(t => t.hin && !t.fest),
      // (as tall as somebody is it still comes in a box; a cart stands there as it is)
      P = ganz && karton && max(...ganz.l) < 2.3 ? paket(ganz, karton) : null,
      vorn = B[2]; // (its front)
    for (const N of L) ((N.sah = N.alt.visible), (N.alt.visible = false), G.add(N.netz));
    for (const k of [K, P && P.G]) if (k) G.add(k);
    for (const h of H) G.add(h.auf(kiste));
    if (P) ((ganz.ab0 = 1), (ganz.hoch = P.h), (ganz.flug = 2.4));
    // each step: as long as its pieces need one after the other, and as it takes to read why
    const je = steps.map((_, k) => T.filter(t => t.k === k)),
      D = steps.map((s, k) => {
        const n = je[k].filter(t => !t.fest).length,
          fliegt = n ? max(...je[k].map(t => t.flug + (t.ab0 || 0))) + grenze(0.3 * n ** 0.72, 0.6, 7) : 1.6;
        return grenze(max(fliegt + 0.5, 1 + LESEN * worte(s.why)), 3, 9);
      });
    // (one of them: when it starts within its step)
    je.forEach((F, k) => F.forEach((t, n) => (t.ab = (t.ab0 || 0.2) + (F.length > 1 ? (n / (F.length - 1)) * (D[k] - t.flug - 0.55) : 0)))); // prettier-ignore
    // (what is poured takes the whole of it)
    for (const t of T) if (t.fest === 'fuellt') ((t.ab = 0.35), (t.flug = max(1.4, D[t.k] - 1.1)));
    const _q = new THREE.Quaternion(),
      EINS = new THREE.Quaternion();
    // one piece: s 0 on its stack … 1 at its place; -1: not to be seen
    function setz(t, s) {
      if (t.s === s) return;
      t.s = s;
      let [x, y, z] = [0, 0, 0],
        f = 1;
      _q.copy(EINS);
      if (s < 0 || (t.fest && s === 0)) f = 0;
      else if (t.fest === 'leuchtet') f = weich(s);
      else if (!t.fest && s < 1) {
        // (out of its box: straight up first)
        const auf = t.hoch ? 0.4 : 0,
          k = weich(auf ? max(0, (s - auf) / (1 - auf)) : s),
          a = auf ? [t.p0[0], t.p0[1] + t.hoch * weich(s / auf), t.p0[2]] : t.p0,
          b = t.c,
          r = 1 - k,
          weit = hypot(b[0] - a[0], b[2] - a[2]),
          // (up from the stack, and down to its place; what belongs inside a house goes in at the front)
          hub = 0.3 + 0.14 * weit,
          c1 = [a[0], max(a[1], b[1] * 0.6) + hub, a[2]],
          innen = haus && t.innen,
          c2 = innen ? [b[0] * 0.5, b[1] + 0.12, vorn - 1.1] : [b[0] + (b[0] - (B[0] + B[3]) / 2) * 0.25, b[1] + hub * 0.9, b[2] + (b[2] - (B[2] + B[5]) / 2) * 0.25]; // prettier-ignore
        [x, y, z] = [0, 1, 2].map(e => r * r * r * a[e] + 3 * r * r * k * c1[e] + 3 * r * k * k * c2[e] + k * k * k * b[e]); // prettier-ignore
        ((x -= b[0]), (y -= b[1]), (z -= b[2]));
        _q.copy(t.q0).slerp(EINS, weich(grenze((s - 0.1) / 0.75, 0, 1)));
      }
      const [qx, qy, qz, qw] = _q,
        gedreht = qw < 0.999999,
        fuellt = t.fest === 'fuellt' && s > 0 && s < 1 ? weich(s) : 1,
        [cx, cy, cz] = f !== 1 && t.fest === 'leuchtet' ? [t.c[0], t.b[1], t.c[2]] : t.c,
        // (a fill rises: from the floor of what holds it, and as thick as it is going to be at the end)
        tief = fuellt < 1 ? (t.b[1] - max(B[1], min(t.b[1], B[1] + 0.05))) * (1 - fuellt) : 0;
      for (const [N, v0, n] of t.W) {
        const P = N.pos.array,
          Q = N.nor.array;
        for (let v = v0 * 3; v < (v0 + n) * 3; v += 3) {
          let [a, b, c] = [N.bp[v], N.bp[v + 1], N.bp[v + 2]];
          if (fuellt < 1) b = t.b[1] + (b - t.b[1]) * fuellt - tief;
          ((a = (a - cx) * f), (b = (b - cy) * f), (c = (c - cz) * f));
          let [l, m, o] = [N.bn[v], N.bn[v + 1], N.bn[v + 2]];
          if (gedreht) {
            // (v + 2w(q × v) + 2 q × (q × v))
            let [u, w, e] = [2 * (qy * c - qz * b), 2 * (qz * a - qx * c), 2 * (qx * b - qy * a)];
            ((a += qw * u + qy * e - qz * w), (b += qw * w + qz * u - qx * e), (c += qw * e + qx * w - qy * u));
            [u, w, e] = [2 * (qy * o - qz * m), 2 * (qz * l - qx * o), 2 * (qx * m - qy * l)];
            ((l += qw * u + qy * e - qz * w), (m += qw * w + qz * u - qx * e), (o += qw * e + qx * w - qy * u));
          }
          P[v] = a + cx + x;
          P[v + 1] = b + cy + y;
          P[v + 2] = c + cz + z;
          Q[v] = l;
          Q[v + 1] = m;
          Q[v + 2] = o;
        }
        for (const a of [N.pos, N.nor]) if (!a.alles) a.addUpdateRange(v0 * 3, n * 3);
        N.neu = true;
      }
    }
    // (many at once, or a few pictures left out in between: the whole of it goes over, and until it has nothing less will do)
    function schick() {
      let bewegt = false;
      for (const N of L) {
        if (!N.neu) continue;
        N.neu = false;
        bewegt = true;
        for (const a of [N.pos, N.nor]) {
          if (a.updateRanges.length > 90) ((a.alles = true), a.clearUpdateRanges());
          a.needsUpdate = true;
        }
      }
      return bewegt;
    }
    // what stands within the walls while they are there already goes in at the front
    if (haus) {
      const w = steps.findIndex(s => s.id === 'wand' || s.id === 'dach');
      for (const t of T) t.innen = (t.k > max(w, 0) && t.b[0] > B[0] + 0.12 * (B[3] - B[0]) && t.b[3] < B[3] - 0.12 * (B[3] - B[0]) && t.b[2] > B[2] + 0.1 * (B[5] - B[2]) && t.b[5] < B[5] - 0.06 * (B[5] - B[2]) && t.b[4] < B[1] + 0.88 * (B[4] - B[1])); // prettier-ignore
    }
    // (a house in the garden has its doors on hinges of their own: once all is there those hang, and not these too)
    const haengt = alles => L.forEach(N => N.sah || (N.netz.visible = !alles));
    const F = {
      N: steps.length,
      dauer: D,
      da: 0,
      netze: L.map(N => N.netz),
      zeit(k, t) {
        if (K) K.visible = true;
        haengt(k >= steps.length);
        if (P) ((P.G.visible = true), P.auf(k > ganz.k ? 1 : k < ganz.k ? 0 : weich(grenze((t - 0.2) / 0.8, 0, 1))));
        F.da = 0;
        for (const q of T) {
          const s = q.k < k ? 1 : q.k > k ? 0 : grenze((t - q.ab) / q.flug, 0, 1);
          if (s === 1) F.da++;
          setz(q, s);
        }
        let giesst = false;
        for (const h of H) giesst = h.stand(k, t) || giesst;
        return schick() || giesst;
      },
      stelle(n) {
        for (const k of [K, P && P.G, ...H.map(h => h.G)]) if (k) k.visible = false;
        for (const q of T) setz(q, q.k < n ? 1 : -1);
        haengt(n >= steps.length);
        return schick();
      },
      weg() {
        for (const N of L) {
          G.remove(N.netz);
          // (what it shares with the thing stays: only its own points go)
          for (const k of ['uv', 'color']) N.netz.geometry.deleteAttribute(k);
          N.netz.geometry.setIndex(null);
          N.netz.geometry.dispose();
          N.alt.visible = N.sah;
        }
        for (const k of [K, P && P.G, ...H.map(h => h.G)]) if (k) (G.remove(k), k.traverse(n => n.isMesh && n.geometry.dispose())); // prettier-ignore
      },
      teile: T,
      kasten: k =>
        [...T, ...H].reduce((a, t) => {
          if (!t.p0 || t.k < k) return a;
          // (lying: along z, as gelegt has it; what stands: as it is)
          const r = t.kern ? [t.l[1] / 2, t.l[2], t.l[0] / 2] : [0, 1, 2].map(e => (t.b[3 + e] - t.b[e]) / 2);
          return a.map((v, e) => (e < 3 ? min(v, t.p0[e] - r[e]) : max(v, t.p0[e - 3] + r[e - 3] + (e === 4 && t.hoch ? t.hoch + 0.1 : 0)))); // prettier-ignore
        }, B.slice()),
      ding: B,
    };
    return F;
  }
  return { neu };
})();

// ===================== planer: a thing out of a picture comes to be, piece by piece (BAUFILM) =====================
// Falko, 1.1.2027 (F23): „… um zu sehen wie es stück um stück sinnvoll entsteht und warum.“ bau_schritte.js says what comes when. Here it is shown: all its pieces lie beside the site, sorted –
// what is long on one stack, what is broad on another, pots and plants in rows, screws in a crate –, and step by step each one goes to its place in a small arc. Nothing comes out of nowhere.
//   BAUFILM.neu(G, { S, steps, mats, haus, kiste, boden, seite, nebenan }) → F or null (its bodies do not say which piece is where: geometry.userData.st, bau_form.js)
//     G: the group it stands in, its front to −z (bau_stoff.js netze)      S: BAUPLAN.stuecke(plan), steps: BAUSCHRITTE.von(plan).steps      haus: what comes late goes in at the front
//     kiste: a material for the crate      boden(x, z) → how high the ground is there, in G's own measures      seite: 1 or -1: on which side the pieces lie;
//     nebenan: what is broad on the other side (false: there is no room)
//   F.N, F.dauer[k] seconds      F.zeit(k, t): step k at t seconds, the steps before it done, the later ones on the stacks      F.stelle(n): the first n steps and nothing else
//   F.kasten: [x0, y0, z0, x1, y1, z1] with the stacks      F.weg(): the thing as it was
// One body per material as the finished thing has it, the same materials, no program more for the graphics card: a piece that moves has only its own few points written anew (as gg_schau_kern.js).
import * as THREE from 'three';
import { BAUSCHRITTE } from './bau_schritte.js';
export const BAUFILM = (() => {
  const { abs, max, min, hypot, sqrt, ceil, floor } = Math,
    LESEN = 0.27, // seconds for every word of the sentence that says why
    // (a hut's doors, a chair, a lamp: what is a thing of its own comes in one piece)
    GANZ = new Set(['fenster', 'ausbau', 'klein', 'aufsatz', 'dazu', 'licht', 'kissen']);
  const weich = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)),
    grenze = (v, a, b) => max(a, min(b, v)),
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    worte = t => String(t || '').split(/\s+/).filter(Boolean).length;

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
      for (const a of [p, o]) a.setUsage(THREE.DynamicDrawUsage);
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
    // (screws of one kind are a group too, but no thing)
    const gross = new Map();
    S.forEach((s, i) => s.in && gross.set(s.in[0].use, max(gross.get(s.in[0].use) || 0, BAUSCHRITTE.koerper(S[i]).l[0])));
    steps.forEach((s, k) =>
      s.stuecke.forEach(i => {
        const g = GANZ.has(s.id) && S[i].in && gross.get(S[i].in[0].use) > 0.15 && S[i].in,
          n = g ? k + '|' + g[0].use + '|' + g[0].k : '';
        if (n && da.has(n)) return void ((wer[i] = da.get(n)), E[wer[i]].L.push(i));
        wer[i] = E.length;
        if (n) da.set(n, E.length);
        E.push({ k, L: [i], W: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] });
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
      const K = t.L.map(i => BAUSCHRITTE.koerper(S[i])).sort((p, q) => q.l[0] * q.l[1] - p.l[0] * p.l[1])[0],
        // (the plan's front is +z, the garden's −z)
        um = ([x, y, z]) => [-x, y, -z];
      // (a chair, a lamp on its foot: something with a top and a bottom, it stays upright; a door is flat)
      t.kern = K.kern && (t.L.length < 2 || K.l[0] * K.l[1] > 0.5 * max(...[[0, 1], [1, 2], [0, 2]].map(([e, f]) => (t.b[3 + e] - t.b[e]) * (t.b[3 + f] - t.b[f])))); // prettier-ignore
      const a = t.kern ? um(K.d) : [0, 0, 1],
        c = t.kern ? um(K.n) : [0, 1, 0],
        b = kreuz(c, a),
        Q = [a, b, c].map(() => [1e9, -1e9]);
      for (const [N, v0, n] of t.W)
        for (let v = v0 * 3; v < (v0 + n) * 3; v += 3)
          [a, b, c].forEach((e, j) => {
            const w = N.bp[v] * e[0] + N.bp[v + 1] * e[1] + N.bp[v + 2] * e[2];
            if (w < Q[j][0]) Q[j][0] = w;
            if (w > Q[j][1]) Q[j][1] = w;
          });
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
      rest = da.filter(t => !winzig(t) && !lang.includes(t) && !breit.includes(t)),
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
    if (breit.length) {
      const s = nebenan ? -seite : seite;
      let [y, w, z] = [0.04, 0, nebenan ? 0.55 : x];
      for (const t of hoch(breit)) {
        const [, b, d] = t.l;
        if (y > 0.04 && y + d > 1.05) ((z += w + 0.3), ([y, w] = [0.04, 0]));
        ort(t, s, z + b / 2, y + d / 2, mitteZ, gelegt(t.A));
        y += d + 0.01;
        w = max(w, b);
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
      const M = t => [t.b[3] - t.b[0], t.b[4] - t.b[1], t.b[5] - t.b[2]],
        bis = u + max(2.2, x - 0.55),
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

  // ---------------- the film ----------------
  function neu(G, { S, steps, mats = {}, haus = false, kiste = null, boden = () => 0, seite = 1, nebenan = true }) {
    const L = netze(G);
    if (!L.length || !steps.length) return null;
    const T = teile(L, S, steps);
    if (!T.length) return null;
    const B = T.reduce((a, t) => a.map((v, i) => (i < 3 ? min(v, t.b[i]) : max(v, t.b[i]))), [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); // prettier-ignore
    for (const t of T) {
      const s = S[t.L[0]],
        a = t.L.length > 1 ? '' : s.is === 'plant' ? 'plant' : (mats[s.mat] || {}).kind,
        gross = (t.b[3] - t.b[0]) * (t.b[5] - t.b[2]);
      // (poured in: earth, water, a slab of concrete as large as the thing. Lit: a flame, a lamp)
      if (a === 'soil' || a === 'water' || (a === 'gravel' && gross > 0.05) || (a === 'concrete' && gross > 1.4 && t.b[1] < B[1] + 0.05)) t.fest = 'fuellt'; // prettier-ignore
      else if (a === 'glow') t.fest = 'leuchtet';
    }
    const wo = stapel(T, B, seite, nebenan, boden),
      K = wo && kiste ? kistchen(wo, kiste) : null,
      vorn = B[2]; // (its front)
    for (const N of L) ((N.sah = N.alt.visible), (N.alt.visible = false), G.add(N.netz));
    if (K) G.add(K);
    // each step: as long as its pieces need one after the other, and as it takes to read why
    const je = steps.map((_, k) => T.filter(t => t.k === k)),
      D = steps.map((s, k) => {
        const n = je[k].filter(t => !t.fest).length,
          fliegt = n ? max(...je[k].map(t => t.flug)) + grenze(0.3 * n ** 0.72, 0.6, 7) : 1.6;
        return grenze(max(fliegt + 0.5, 1 + LESEN * worte(s.why)), 3, 9);
      });
    // (one of them: when it starts within its step)
    je.forEach((F, k) => F.forEach((t, n) => (t.ab = 0.2 + (F.length > 1 ? (n / (F.length - 1)) * (D[k] - t.flug - 0.55) : 0)))); // prettier-ignore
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
        const k = weich(s),
          [a, b] = [t.p0, t.c],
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
        N.pos.addUpdateRange(v0 * 3, n * 3);
        N.nor.addUpdateRange(v0 * 3, n * 3);
        N.neu = true;
      }
    }
    // (many at once: the whole of it goes over)
    function schick() {
      let bewegt = false;
      for (const N of L) {
        if (!N.neu) continue;
        N.neu = false;
        bewegt = true;
        for (const a of [N.pos, N.nor]) {
          if (a.updateRanges.length > 90) a.clearUpdateRanges();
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
    const F = {
      N: steps.length,
      dauer: D,
      netze: L.map(N => N.netz),
      zeit(k, t) {
        if (K) K.visible = true;
        for (const q of T) setz(q, q.k < k ? 1 : q.k > k ? 0 : grenze((t - q.ab) / q.flug, 0, 1));
        return schick();
      },
      stelle(n) {
        if (K) K.visible = false;
        for (const q of T) setz(q, q.k < n ? 1 : -1);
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
        if (K) (G.remove(K), K.traverse(n => n.isMesh && n.geometry.dispose()));
      },
    };
    const Z = T.filter(t => t.p0);
    F.kasten = Z.reduce((a, t) => {
      const r = [t.l[1] / 2, t.l[2], t.l[0] / 2];
      return a.map((v, e) => (e < 3 ? min(v, t.p0[e] - r[e]) : max(v, t.p0[e - 3] + r[e - 3])));
    }, B.slice());
    F.ding = B;
    return F;
  }
  return { neu };
})();

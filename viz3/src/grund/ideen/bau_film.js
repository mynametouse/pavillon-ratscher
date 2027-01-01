// ===================== planer: a thing out of a picture comes to be, piece by piece (BAUFILM) =====================
// Falko, 1.1.2027 (F23): „… um zu sehen wie es stück um stück sinnvoll entsteht und warum.“ bau_schritte.js says what comes when. Here it is shown: all its pieces lie beside the site, sorted –
// what is long on one stack, what is broad on another, pots and plants in rows, screws in a crate –, and step by step each one goes to its place in a small arc. Nothing comes out of nowhere:
// earth, sand and concrete are taken from a heap that gets smaller, water from a bucket. What is bought stands at its place in its box from the start, and the box is opened round it: nobody lifts
// 80 kg out of a carton. Only what is small is taken out; a cart rolls, what is too tall for a box is carried close over the ground (bau_schritte.js weise).
//   BAUFILM.neu(G, { S, steps, art, kiste, karton, boden, frei, seite, nebenan }) → F or null (its bodies do not say which piece is where: geometry.userData.st, bau_form.js)
//     G: the group it stands in, its front to −z (bau_stoff.js netze)      S, steps, art: as BAUSCHRITTE.film says them (a house: what comes late goes in at the front)
//     kiste, karton: materials for the crate, and for the box of what was bought      boden(x, z) → how high the ground is there, in G's own measures      frei(x, z): is there room
//     on the lawn      seite: 1 or -1: on which side the pieces lie; nebenan: what is broad on the other side (false: there is no room)
//   F.N, F.dauer[k] seconds      F.zeit(k, t): step k at t seconds, the steps before it done, the later ones on the stacks → did anything move      F.stelle(n): the first n steps, nothing else
//   F.kasten(k): [x0, y0, z0, x1, y1, z1] of the thing and what still lies beside it before step k, F.ding: of the thing      F.da: how many pieces are at their place, F.wandel: a number that
//     changes whenever one has come there, or a side of the box has (the sun's shadow is drawn anew then)      F.weg(): as it was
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
        const n = s.id === 'hin' ? (S[i].liegt ? '' : 'hin') : eins.get(i) || '';
        if (n && da.has(n)) return void ((wer[i] = da.get(n)), E[wer[i]].L.push(i));
        wer[i] = E.length;
        if (n) da.set(n, E.length);
        E.push({ k, L: [i], W: [], b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], hin: n === 'hin', liegt: !!S[i].liegt });
      })
    );
    for (const N of L) {
      const st = N.alt.geometry.userData.st;
      for (let i = 0; i < st.length; i += 3) {
        const t = E[wer[st[i]]];
        if (!t) continue;
        t.W.push([N, st[i + 1], st[i + 2], st[i]]);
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

  // the box something came in, p: the middle of its foot. Two flaps above; its four sides have their hinges at the foot and lie down on the lawn one after the other, in front, right, left, behind.
  // Then they are laid on one another beside it, carried round it, not through it. A side that has no room – a wall stands behind it – stays up until then and is pulled out along the thing
  function paket([b, h, d], p, stoff, { boden, frei, seite, offen }) {
    const { PI, sign } = Math,
      G = new THREE.Group(),
      x = 0.008,
      OBEN = new THREE.Vector3(0, 1, 0),
      dreht = (v, w) => new THREE.Quaternion().setFromAxisAngle(v, w),
      platte = (in_, w, y, z, px, py, pz) => {
        const n = new THREE.Mesh(new THREE.BoxGeometry(w, y, z), stoff);
        n.position.set(px, py, pz);
        n.castShadow = n.receiveShadow = true;
        in_.add(n);
      };
    G.position.set(...p);
    G.name = 'bau-karton';
    const W = [
      [0, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
    ].map(([u, v]) => {
      // prettier-ignore
      const g = new THREE.Group(),
        fuss = [(u * b) / 2, (v * d) / 2],
        breit = u ? d : b;
      let klappe = null;
      g.position.set(fuss[0], 0, fuss[1]);
      platte(g, u ? x : b, h, u ? d : x, 0, h / 2, 0);
      // (the flaps are on the long sides)
      if (u ? b <= d : b > d) {
        klappe = new THREE.Group();
        klappe.position.set(u * x, h, v * x);
        platte(klappe, u ? b / 2 : b, x, u ? d : d / 2, (-u * b) / 4, 0, (-v * d) / 4);
        g.add(klappe);
      }
      G.add(g);
      return {
        g,
        u,
        v,
        breit,
        fuss,
        auf: q => klappe && (klappe.rotation[u ? 'z' : 'x'] = (v - u) * q),
      };
    });
    if (!offen) {
      // (it stays as it is, and is empty afterwards)
      platte(G, b, x, d, 0, x / 2, 0);
      return { G, h: h + 0.1, auf: s => W.forEach(w => w.auf(4 * s)) };
    }
    // the ground at a place, seen from its foot (on a deck the lawn is lower all round: then only how it slopes counts)
    const erde0 = (u, v) => boden(p[0] + u, p[2] + v) - p[1],
      rings = max(erde0(0, 0), ...W.map(w => erde0(...w.fuss))),
      erde = rings < -0.12 ? (u, v) => erde0(u, v) - rings : erde0,
      luft = (u, v) => frei(p[0] + u, p[2] + v),
      // a sheet lies on it there, its middle at (u, v): → { q: how it is tilted, y: how high }
      liegt = (u, v, r) => {
        const H = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([m, n]) => erde(u + m, v + n)), // prettier-ignore
          steil = [(H[0] - H[1]) / 2 / r, (H[2] - H[3]) / 2 / r].map(w => grenze(w, -0.7, 0.7)),
          y = (H[0] + H[1] + H[2] + H[3]) / 4;
        return { q: new THREE.Quaternion().setFromUnitVectors(OBEN, new THREE.Vector3(-steil[0], 1, -steil[1]).normalize()), y: max(y, erde(u, v)) + 0.02 }; // prettier-ignore
      };
    for (const w of W) {
      const ort = (weit, e) => [w.fuss[0] + w.u * weit + w.v * e * w.breit, w.fuss[1] + w.v * weit + w.u * e * w.breit]; // prettier-ignore
      w.luft = [0.5, 1].flatMap(f => [-0.45, 0, 0.45].map(e => ort(max(0.3, f * h), e))).filter(q => luft(...q)).length; // prettier-ignore
      w.platz = w.luft > 4;
      // (its long side, when it lies: 0 along x, 1 along z)
      w.lang = h >= w.breit === !!w.u ? 0 : 1;
      w.mitte = [w.fuss[0] + (w.u * h) / 2, w.fuss[1] + (w.v * h) / 2];
    }
    // where they are laid on one another: beside it, along or across, where there is room; and where the fewest have to be turned
    const [L, S] = [max(...W.map(w => max(h, w.breit))), max(...W.map(w => min(h, w.breit)))],
      O = [];
    for (const [u, v, n] of [
      [seite, 0, 0],
      [-seite, 0, 1.5],
      [0, 1, 2],
      [0, -1, 2.5],
    ])
      // prettier-ignore
      for (const o of [0, 1])
        for (const r of [0, 1, -1]) {
          const [X, Z] = o ? [S, L] : [L, S],
            c = [u * (b / 2 + 0.25 + X / 2) + (v ? (r * (b - X)) / 2 : 0), v * (d / 2 + 0.25 + Z / 2) + (u ? (r * (d - Z)) / 2 : 0)]; // prettier-ignore
          let da = 0;
          for (const e of [-0.45, 0, 0.45]) for (const f of [-0.45, 0, 0.45]) if (luft(c[0] + e * X, c[1] + f * Z)) da++; // prettier-ignore
          O.push({ c, o, X, Z, wert: 20 * da - n - W.filter(w => w.lang !== o).length - (r ? 0.5 : 0) });
        }
    const wo = O.reduce((a, q) => (q.wert > a.wert ? q : a)),
      dort = liegt(...wo.c, 0.4 * S),
      fallen = W.filter(w => w.platz);
    fallen.forEach((w, i) => (w.ab = 1.25 + 0.5 * i));
    const unten = fallen.length ? fallen[fallen.length - 1].ab + 0.85 : 1.3, // (the last one has come down)
      // on which side of it a place is, once round: 0 in front, 1 right, 2 behind, 3 left. And the corner before each of them, as wide as a sheet needs it
      wand = ([m, n]) => (abs(m) - b / 2 > abs(n) - d / 2 ? (m > 0 ? 1 : 3) : n > 0 ? 2 : 0),
      eck = (k, r) => [(k === 1 || k === 2 ? 1 : -1) * (b / 2 + r), (k > 1 ? 1 : -1) * (d / 2 + r)],
      frei4 = k => W[[0, 1, 3, 2][k % 4]].luft + (k % 4 ? 0 : 0.5) + (k % 4 === (seite > 0 ? 1 : 3) ? 0.5 : 0),
      weit = w => hypot(w.mitte[0] - wo.c[0], w.mitte[1] - wo.c[1]),
      // the one that lies there goes first, then those that still stand, then the nearest
      erste = fallen.reduce((a, w) => (a && weit(a) <= weit(w) ? a : w), null),
      reihe = W.slice().sort((v, w) => (w === erste) - (v === erste) || v.platz - w.platz || weit(v) - weit(w));
    let los = unten + 0.45,
      ende = 0;
    reihe.forEach((w, n) => {
      const achse = new THREE.Vector3(w.v, 0, -w.u),
        da = liegt(...w.mitte, 0.4 * min(h, w.breit)),
        // (one that is pulled out goes along the thing to where the others lie, or to the front)
        s = (w.platz ? 0 : w.v ? sign(wo.c[0]) || 1 : wo.c[1] > d / 2 ? 1 : -1) * (w.breit + 0.06),
        zieht = w.v ? [s, 0] : [0, s],
        von = w.platz ? [w.mitte[0], da.y, w.mitte[1]] : [w.fuss[0] + zieht[0], h / 2, w.fuss[1] + zieht[1]],
        // (outwards on the lawn; what has stood at a wall is laid down away from it)
        flach = dreht(achse, ((w.platz ? 1 : -1) * PI) / 2),
        // round its corners, where there is more room
        k = wand([von[0], von[2]]),
        um = (wand(wo.c) - k + 4) % 4,
        schritte = um === 2 ? (frei4(k + 1) > frei4(k + 3) ? 2 : -2) : um === 3 ? -1 : um,
        P = [[von[0], von[2]], ...Array.from({ length: abs(schritte) }, (_, i) => eck((schritte > 0 ? k + 1 + i : k - i + 4) % 4, max(h, w.breit) / 2 + 0.1)), wo.c].map(q => new THREE.Vector3(q[0], 0, q[1])), // prettier-ignore
        lang = P.reduce((a, q, i) => a + (i ? q.distanceTo(P[i - 1]) : 0), 0);
      w.q1 = w.platz ? da.q.clone().multiply(flach) : new THREE.Quaternion();
      // (where its foot is then)
      const f = new THREE.Vector3(0, -h / 2, 0).applyQuaternion(w.q1);
      w.fuss1 = [von[0] + f.x, von[1] + f.y, von[2] + f.z];
      // it turns with its way, if its long side has to come round
      w.dreh = w.lang === wo.o ? 0 : (-PI / 2) * (sign(schritte) || 1);
      w.q2 = dreht(OBEN, -w.dreh).multiply(dort.q).multiply(dreht(OBEN, w.dreh)).multiply(flach);
      w.raus = w.platz ? 0 : 0.6;
      w.dauer = w.raus + grenze(0.45 + 0.3 * lang, 0.7, 1.9);
      w.hin = los;
      Object.assign(w, { achse, zieht, y1: von[1], y2: dort.y + 0.022 * n, kipp: da.q, weg: P.length > 2 ? new THREE.CatmullRomCurve3(P, false, 'centripetal') : new THREE.LineCurve3(...P) }); // prettier-ignore
      ende = max(ende, los + w.dauer);
      los += w.platz ? 0.42 : 0.7;
    });
    const _q = new THREE.Quaternion(),
      _m = new THREE.Vector3(),
      _w = new THREE.Vector3(),
      rand = [0, 1].map(e => [...fallen.map(w => w.fuss[e] + [w.u, w.v][e] * h), wo.c[e] - [wo.X, wo.Z][e] / 2, wo.c[e] + [wo.X, wo.Z][e] / 2, -[b, d][e] / 2, [b, d][e] / 2]); // prettier-ignore
    let vor = -1;
    return {
      G,
      dauer: ende,
      // from when on it stands there free
      ab: max(unten, ...W.filter(w => !w.platz).map(w => w.hin + w.raus)),
      // what of the lawn it takes
      weit: [min(...rand[0]), 0, min(...rand[1]), max(...rand[0]), h, max(...rand[1])].map((v, i) => v + p[i % 3]),
      // t seconds after its step has begun → { da: how many of its sides have come where they go, bewegt: is it another picture }
      zeit(t) {
        t = grenze(t, 0, ende);
        const bewegt = t !== vor,
          auf = weich((t - 0.4) / 0.9);
        vor = t;
        let da = 0;
        for (const w of W) {
          const f = w.platz ? grenze((t - w.ab) / 0.85, 0, 1) : 0,
            r = grenze((t - w.hin - w.raus) / (w.dauer - w.raus), 0, 1),
            s = weich(r),
            Q = w.g.quaternion;
          da += (f === 1) + (r === 1);
          if (r) {
            Q.setFromAxisAngle(OBEN, w.dreh * s).multiply(_q.copy(w.q1).slerp(w.q2, s));
            _m.set(0, h / 2, 0).applyQuaternion(Q);
            w.weg.getPointAt(s, _w);
            w.g.position.set(_w.x - _m.x, w.y1 + (w.y2 - w.y1) * s + 0.25 * sin(PI * s) - _m.y, _w.z - _m.z);
          } else if (w.platz) {
            // (slowly at first, as what falls does; and as the lawn slopes at last)
            const k = weich(f) ** 1.3;
            Q.identity().slerp(w.kipp, k * k).multiply(_q.setFromAxisAngle(w.achse, (k * PI) / 2)); // prettier-ignore
            w.g.position.set(w.fuss[0] + (w.fuss1[0] - w.fuss[0]) * k, w.fuss1[1] * k, w.fuss[1] + (w.fuss1[2] - w.fuss[1]) * k); // prettier-ignore
          } else {
            const z = weich((t - w.hin) / w.raus);
            Q.identity();
            w.g.position.set(w.fuss[0] + w.zieht[0] * z, 0, w.fuss[1] + w.zieht[1] * z);
          }
          // (a flap hangs down outside – where a wall is it only stands up –, and lies flat on its side at last)
          const offen = w.platz ? 4 : 1.7;
          w.auf(offen * auf + (1.5 * PI - offen) * max(weich(f), weich(2 * r - 1)));
        }
        return { da, bewegt };
      },
    };
  }

  // on its wheels, the way they roll, as far as it takes to see it. What has them at one end is pushed, wheel first, its legs off the ground; anything else comes from where there is more room
  function anrollen(t, S, { boden, frei }) {
    const [ax, , az] = S[t.L.find(i => S[i].rad)].rad.a,
      d = [az / hypot(ax, az), -ax / hypot(ax, az)],
      lang = abs(d[0]) * (t.b[3] - t.b[0]) + abs(d[1]) * (t.b[5] - t.b[2]),
      breit = abs(d[1]) * (t.b[3] - t.b[0]) + abs(d[0]) * (t.b[5] - t.b[2]),
      weit = grenze(0.6 * lang, 1.4, 3.2),
      luft = v => {
        let n = 0;
        for (const e of [0.3, 0.65, 1]) for (const q of [-0.45, 0, 0.45]) if (frei(t.c[0] + d[0] * v * (lang / 2 + e * weit) + d[1] * q * breit, t.c[2] + d[1] * v * (lang / 2 + e * weit) + d[0] * q * breit)) n++; // prettier-ignore
        return n;
      },
      R = []; // its wheels: a box round each, its middle and how high it is above the ground
    for (const [N, v0, n, i] of t.W) {
      if (!S[i].rad) continue;
      const b = (R[S[i].rad.nr] = R[S[i].rad.nr] || [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      for (let v = v0 * 3; v < (v0 + n) * 3; v++) ((b[v % 3] = min(b[v % 3], N.bp[v])), (b[3 + (v % 3)] = max(b[3 + (v % 3)], N.bp[v]))); // prettier-ignore
    }
    const rad = R.map(b => ({ c: [0, 1, 2].map(e => (b[e] + b[3 + e]) / 2), r: (b[4] - b[1]) / 2 })),
      // (where they are, from its middle the way it rolls)
      wo = rad.map(({ c }) => (c[0] - t.c[0]) * d[0] + (c[2] - t.c[2]) * d[1]),
      eins = max(...wo) - min(...wo) < 0.1 && abs(wo[0]) > 0.15 * lang,
      // (from the front, if it is all the same)
      gern = eins ? (wo[0] > 0 ? -1 : 1) : d[1] > 0.5 ? -1 : 1,
      v = luft(-gern) > luft(gern) + (eins ? 4 : 0) ? -gern : gern,
      [x, z] = [t.c[0] + d[0] * v * weit, t.c[2] + d[1] * v * weit];
    Object.assign(t, {
      rollt: true,
      p0: [x, t.c[1] + boden(x, z) - boden(t.c[0], t.c[2]), z],
      // (its wheels turn about this, as far as it rolls; and about its only axle it is tipped a little)
      achse: new THREE.Vector3(-d[1] * v, 0, d[0] * v),
      rad: new Map(t.L.flatMap(i => (S[i].rad ? [[i, rad[S[i].rad.nr]]] : []))),
      kippt: eins ? { c: rad[0].c, w: 0.1 * (wo[0] * v < 0 ? 1 : -1) } : null,
      flach: 0,
      ab0: 0.5,
      flug: grenze(weit / 0.75, 2.2, 4.5),
    });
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
  function neu(
    G,
    { S, steps, art = '', kiste = null, karton = null, boden = () => 0, frei = () => true, seite = 1, nebenan = true }
  ) {
    // prettier-ignore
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
    // what was bought: in its box at its place, or on its wheels beside it. What one fills in lies farther out then
    const ganz = T.find(t => t.hin && !t.fest),
      weise = (ganz && steps[ganz.k].weise) || '',
      mass = ganz && [0, 1, 2].map(e => ganz.b[3 + e] - ganz.b[e] + (e === 1 ? 0.04 : 0.08)),
      fuss = ganz && [0, 1, 2].map(e => (e === 1 ? ganz.b[1] : (ganz.b[e] + ganz.b[3 + e]) / 2)),
      // (on a table, on a wall nothing is unfolded)
      dort = weise === 'karton' && karton && boden(fuss[0], fuss[2]) > ganz.b[1] - 0.3;
    let P = dort ? paket(mass, fuss, karton, { boden, frei, seite, offen: true }) : null;
    if (P) ((ganz.steht = true), (ganz.flug = P.dauer));
    else if (weise === 'rollen') anrollen(ganz, S, { boden, frei });
    const weit = P
        ? P.weit
        : weise === 'rollen'
          ? [0, 1, 2, 3, 4, 5].map(i => ganz.b[i] + ganz.p0[i % 3] - ganz.c[i % 3])
          : B,
      wo = stapel([...T.filter(t => !t.steht && !t.rollt && !t.liegt), ...H], B.map((v, i) => (i < 3 ? min(v, weit[i]) : max(v, weit[i]))), seite, nebenan, boden), // prettier-ignore
      K = wo && kiste ? kistchen(wo, kiste) : null,
      vorn = B[2]; // (its front)
    if (ganz && !P && karton && weise !== 'rollen' && weise !== 'tragen') {
      P = paket(mass, [ganz.p0[0], ganz.p0[1] - (ganz.b[4] - ganz.b[1]) / 2, ganz.p0[2]], karton, { offen: false });
      ((ganz.ab0 = 1), (ganz.hoch = P.h), (ganz.flug = 2.4));
    } else if (weise === 'tragen') ((ganz.ab0 = 0.5), (ganz.flach = 0.1), (ganz.flug = 2.8));
    for (const N of L) ((N.sah = N.alt.visible), (N.alt.visible = false), G.add(N.netz));
    for (const k of [K, P && P.G]) if (k) G.add(k);
    for (const h of H) G.add(h.auf(kiste));
    // each step: as long as its pieces need one after the other, and as it takes to read why
    const je = steps.map((_, k) => T.filter(t => t.k === k && !t.liegt)),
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
      _w = new THREE.Quaternion(),
      [_u, _v] = [new THREE.Vector3(), new THREE.Vector3()],
      EINS = new THREE.Quaternion();
    // one piece: s 0 on its stack … 1 at its place; -1: not to be seen
    function setz(t, s) {
      if (t.s === s) return;
      t.s = s;
      let [x, y, z] = [0, 0, 0],
        f = 1,
        fahrt = 0,
        kipp = null;
      _q.copy(EINS);
      if (s < 0 || (t.fest && s === 0)) f = 0;
      else if (t.fest === 'leuchtet') f = weich(s);
      else if (!t.fest && s < 1 && t.flach !== undefined) {
        // (on its wheels, or carried close over the ground)
        const k = weich(s),
          [a, b] = [t.p0, t.c];
        [x, z] = [(a[0] - b[0]) * (1 - k), (a[2] - b[2]) * (1 - k)];
        y = (a[1] - b[1]) * (1 - k) + max(0, boden(b[0] + x, b[2] + z) - boden(a[0], a[2]) * (1 - k) - boden(b[0], b[2]) * k) + t.flach * weich(min(s, 1 - s) * 6); // prettier-ignore
        fahrt = t.rad ? hypot(x, z) : 0;
        if (t.kippt) {
          _q.setFromAxisAngle(t.achse, t.kippt.w * weich(min(s, 1 - s) * 7));
          _v.set(...t.kippt.c.map((v, e) => v - b[e]));
          _u.copy(_v).applyQuaternion(_q).sub(_v);
          kipp = [x - _u.x, y - _u.y, z - _u.z];
        }
      } else if (!t.fest && s < 1) {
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
      const fuellt = t.fest === 'fuellt' && s > 0 && s < 1 ? weich(s) : 1,
        mitte = f !== 1 && t.fest === 'leuchtet' ? [t.c[0], t.b[1], t.c[2]] : t.c,
        // (a fill rises: from the floor of what holds it, and as thick as it is going to be at the end)
        tief = fuellt < 1 ? (t.b[1] - max(B[1], min(t.b[1], B[1] + 0.05))) * (1 - fuellt) : 0;
      for (const [N, v0, n, i] of t.W) {
        const P = N.pos.array,
          Q = N.nor.array,
          rad = fahrt && t.rad.get(i),
          [qx, qy, qz, qw] = rad ? _w.setFromAxisAngle(t.achse, -fahrt / rad.r) : _q,
          gedreht = qw < 0.999999,
          [cx, cy, cz] = rad ? rad.c : mitte,
          [ox, oy, oz] = rad || !kipp ? [x, y, z] : kipp;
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
          P[v] = a + cx + ox;
          P[v + 1] = b + cy + oy;
          P[v + 2] = c + cz + oz;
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
      wandel: 0,
      netze: L.map(N => N.netz),
      zeit(k, t) {
        if (K) K.visible = true;
        haengt(k >= steps.length);
        const nun = ganz && (k > ganz.k ? 99 : k < ganz.k ? 0 : t);
        let auf = null;
        if (P) ((P.G.visible = true), (auf = P.zeit ? P.zeit(nun) : P.auf(weich(grenze((nun - 0.2) / 0.8, 0, 1)))));
        F.da = F.wandel = 0;
        for (const q of T) {
          // (in its box it stands at its place from the start; there it is once the box is open)
          const s = q.liegt
            ? 1
            : q.steht
              ? nun >= P.ab
                ? 1
                : 0
              : q.k < k
                ? 1
                : q.k > k
                  ? 0
                  : grenze((t - q.ab) / q.flug, 0, 1);
          if (s === 1) F.da++;
          // (something large on its way takes its shadow along)
          else if (s && q.flach !== undefined) F.wandel += floor(t * 3) / 100;
          setz(q, q.steht ? 1 : s);
        }
        F.wandel += F.da + (auf ? auf.da : 0);
        let giesst = false;
        for (const h of H) giesst = h.stand(k, t) || giesst;
        return schick() || giesst || !!(auf && auf.bewegt);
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
        }, P && P.weit && k <= ganz.k ? B.map((v, i) => (i < 3 ? min(v, P.weit[i]) : max(v, P.weit[i]))) : B.slice()), // prettier-ignore
      ding: B,
    };
    return F;
  }
  return { neu };
})();

// ===================== natur-baeume (23.12.2026): the young trees of today and the earth they were set into (BAUMJUNG) =====================
// Falko planted them this autumn in the meadow west of the wooden house (garden/garten_heute.js). Until now each was a stick with four spokes and
// some eighty loose leaves as long as a hand, standing in a smooth brown disc – beside a camp fire in the evening the first thing one looked at.
//   the tree   a thin stem that is not quite straight, boughs all round it (each a golden angle on from the last, short ones at the top), fine twigs on
//              them, and on those real leaves of four to seven centimetres, folded along the rib, tips drooping: some hundreds, one net in all, their
//              colours in the vertices. They lie in the net in a shuffled order: a share of it is a crown thinned evenly (jahr)
//   the earth  dug with a spade: a rim of soil that holds the water, clods from a crumb to a fist, fewer and fewer into the grass. A hole for the
//              next tree is dark inside, what came out of it lies beside it in a heap
// Pure: geometry in metres round the tree's foot, y up; no page, no clock.
//   BAUMJUNG.baum(art, h)      → { holz, laub, beeren | null, blaetter: how many } (art: red, berry, apple, yellow)
//   BAUMJUNG.erde(r, o)        → the earth round a foot, r its radius; o: { loch: a hole, saat } – a map of two pictures a metre, vertex colours
//   BAUMJUNG.haufen(r, saat)   → the heap beside a hole
//   BAUMJUNG.anteil(doy)       → how much of the leaves hangs on that day (0 bare … 1)
import * as THREE from 'three';
export const BAUMJUNG = (() => {
  // ab: where the first bough leaves the stem (share of the height), n: boughs, breit: how far the longest reach (m), hoch: how steeply they rise
  // (0 flat … 1), stamm: stems from the ground, dick: the stem's radius at the foot, blatt: a leaf's length (m), schmal: its width's share of it,
  // farben: the leaves' colours, the frequent ones named more often
  const ARTEN = {
    red: {
      ab: 0.3,
      n: 17,
      breit: 0.46,
      hoch: 0.62,
      stamm: 1,
      dick: 0.015,
      blatt: 0.056,
      schmal: 0.58,
      farben: [0xb0442a, 0xc05a2c, 0xa03626, 0xb84e2e, 0x8a2c2a, 0xca7434, 0x93352c, 0xd08f42, 0x74282a],
    },
    apple: {
      ab: 0.38,
      n: 13,
      breit: 0.44,
      hoch: 0.7,
      stamm: 1,
      dick: 0.017,
      blatt: 0.064,
      schmal: 0.58,
      farben: [0x7c8c36, 0x8a9a3a, 0x6c7f33, 0x98a03c, 0xaaa644, 0x74883a],
    },
    yellow: {
      ab: 0.32,
      n: 15,
      breit: 0.42,
      hoch: 0.66,
      stamm: 1,
      dick: 0.014,
      blatt: 0.054,
      schmal: 0.6,
      farben: [0xc9a43a, 0xd8b84a, 0xbf9632, 0xd2ae40, 0x9aa246, 0xe0c25a],
    },
    berry: {
      ab: 0.28,
      n: 7,
      breit: 0.3,
      hoch: 0.7,
      stamm: 4,
      dick: 0.009,
      blatt: 0.05,
      schmal: 0.5,
      farben: [0x7a3b2c, 0x6f7a3a, 0x86502f, 0x5f7036, 0x6a3430, 0x7d7a3c],
      beeren: 0x24161c,
    },
  };
  const GOLD = 2.39996,
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    AUF = V(0, 1, 0);
  const wuerfel = saat => {
    let s = (Math.imul(saat, 48271) ^ 0x2f6b) & 0x7fffffff || 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  // a thin round stick through the points P, r0 thick at its foot, r1 at its end
  function stab(A, P, r0, r1, seg) {
    const b0 = A.pos.length / 3,
      n = P.length,
      q = V(1, 0, 0),
      t = V(0, 0, 0),
      u = V(0, 0, 0),
      w = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      t.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
      if (Math.abs(t.dot(q)) > 0.94) q.set(0, 0, 1);
      u.crossVectors(t, q).normalize();
      w.crossVectors(u, t);
      const r = r0 + (r1 - r0) * (i / (n - 1));
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * 6.28319,
          c = Math.cos(a),
          s = Math.sin(a);
        A.nor.push(u.x * c + w.x * s, u.y * c + w.y * s, u.z * c + w.z * s);
        A.pos.push(
          P[i].x + (u.x * c + w.x * s) * r,
          P[i].y + (u.y * c + w.y * s) * r,
          P[i].z + (u.z * c + w.z * s) * r
        );
        A.uv.push(k / seg, P[i].y);
      }
    }
    for (let i = 0; i + 1 < n; i++)
      for (let k = 0; k < seg; k++) {
        const a = b0 + i * seg + k,
          b = b0 + i * seg + ((k + 1) % seg);
        A.idx.push(a, a + seg, b, b, a + seg, b + seg);
      }
  }
  // a bough or twig from p along d, L long: it bends upwards by `hoch` on its way → its points
  function weg(p, d, L, n, hoch) {
    const P = [p.clone()],
      e = d.clone();
    for (let i = 1; i <= n; i++) {
      e.lerp(AUF, hoch / n).normalize();
      P.push(P[i - 1].clone().addScaledVector(e, L / n));
    }
    return P;
  }
  const auf = (P, s) => {
    const x = Math.min(P.length - 1.001, Math.max(0, s * (P.length - 1))),
      i = Math.floor(x);
    return {
      p: P[i].clone().lerp(P[i + 1], x - i),
      d: P[i + 1].clone().sub(P[i]).normalize(),
    };
  };
  function geometrie(A) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2));
    if (A.col) g.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
    g.setIndex(A.idx);
    return g;
  }
  // a leaf: foot, two sides, tip and the rib between them, folded a little and bent down at the tip – from its foot p along d, l long, b wide, turned
  // by w about its rib (none lies flat: from the side one sees leaves, not lines), its colour c
  function blatt(A, { p, d, l, b, w, c }) {
    const seite = V(0, 0, 0).crossVectors(d, AUF);
    if (seite.lengthSq() < 1e-4) seite.set(1, 0, 0);
    seite.normalize().applyAxisAngle(d, w);
    const n = V(0, 0, 0).crossVectors(seite, d).normalize(),
      b0 = A.pos.length / 3,
      ecke = (v, s, t, f, hell) => {
        const q = p
          .clone()
          .addScaledVector(d, l * v)
          .addScaledVector(seite, b * s)
          .addScaledVector(n, f);
        q.y -= l * t;
        A.pos.push(q.x, q.y, q.z);
        const m = n
          .clone()
          .addScaledVector(seite, s * 0.9)
          .normalize();
        A.nor.push(m.x, m.y, m.z);
        A.uv.push(s + 0.5, v);
        A.col.push(c.r * hell, c.g * hell, c.b * hell);
      };
    ecke(0, 0, 0, 0, 0.72);
    ecke(0.44, 0.5, 0.02, 0, 1);
    ecke(0.44, -0.5, 0.02, 0, 0.94);
    ecke(1, 0, 0.2, 0, 1.12);
    ecke(0.46, 0, 0.03, -0.16 * b, 0.84);
    A.idx.push(b0, b0 + 1, b0 + 4, b0 + 1, b0 + 3, b0 + 4, b0 + 4, b0 + 3, b0 + 2, b0, b0 + 4, b0 + 2);
  }
  function baum(art, h, saat = 1) {
    const S = ARTEN[art],
      R = wuerfel(saat * 31 + art.length * 7),
      H = { pos: [], nor: [], uv: [], idx: [] },
      L = [], // the leaves, not yet in the net
      B = [], // where berries hang
      F = S.farben.map(f => new THREE.Color(f)),
      laubAn = (P, von, dicht) => {
        // leaves to the left and right in turn, one at the end
        let len = 0;
        for (let i = 1; i < P.length; i++) len += P[i].distanceTo(P[i - 1]);
        const n = Math.max(1, Math.round((len * (1 - von)) / dicht));
        for (let i = 0; i <= n; i++) {
          const { p, d } = auf(P, von + ((1 - von) * i) / n),
            end = i === n,
            s = i % 2 ? 1 : -1,
            q = V(0, 0, 0).crossVectors(d, AUF);
          if (q.lengthSq() < 1e-3) q.set(R() - 0.5, 0, R() - 0.5);
          q.normalize();
          const r = d
            .clone()
            .multiplyScalar(end ? 1 : 0.55)
            .addScaledVector(q, end ? 0 : s * (0.7 + 0.3 * R()))
            .add(V((R() - 0.5) * 0.5, -0.38 + (R() - 0.5) * 0.7, (R() - 0.5) * 0.5))
            .normalize();
          const l = S.blatt * (0.72 + 0.5 * R()),
            hell = 0.82 + 0.36 * R();
          L.push({
            p,
            d: r,
            l,
            b: l * S.schmal,
            w: (R() - 0.5) * 2.1,
            c: F[Math.floor(R() * F.length)].clone().multiplyScalar(hell),
          });
        }
      };
    for (let st = 0; st < S.stamm; st++) {
      // (several stems: a shrub – they lean apart from one foot)
      const a0 = st * GOLD + R(),
        mehr = S.stamm > 1,
        hs = mehr ? h * (1 - 0.13 * st) : h,
        neig = mehr ? 0.2 + 0.05 * st : 0.012,
        P = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9,
          k = Math.sin(t * 5.1 + a0) * 0.013 * (mehr ? 1 : 1.2) * Math.min(1, t * 3);
        P.push(
          V(
            Math.cos(a0) * neig * hs * t * (mehr ? 1 : t) + k,
            hs * t - 0.02,
            Math.sin(a0) * neig * hs * t * (mehr ? 1 : t) + k * 0.7
          )
        );
      }
      stab(H, P, S.dick, 0.003, 7);
      for (let i = 0; i < S.n; i++) {
        const t = i / (S.n - 1),
          { p } = auf(P, S.ab + (0.96 - S.ab) * Math.pow(t, 0.9)),
          a = i * GOLD + a0 * 3 + (R() - 0.5) * 0.7,
          steil = S.hoch * (0.55 + 0.6 * t),
          len = S.breit * (1 - 0.7 * Math.pow(t, 1.3)) * (0.8 + 0.32 * R()),
          Z = weg(
            p,
            V(Math.cos(a) * Math.cos(steil), Math.sin(steil), Math.sin(a) * Math.cos(steil)),
            len,
            5,
            0.4 + 0.2 * R()
          );
        stab(H, Z, 0.0058 - 0.0026 * t, 0.0016, 5);
        laubAn(Z, 0.36, 0.024);
        const m = 2 + Math.round(len * 9);
        for (let j = 0; j < m; j++) {
          const { p: q, d } = auf(Z, 0.28 + (0.64 * (j + R() * 0.5)) / m),
            u = V(0, 0, 0).crossVectors(d, AUF).normalize(),
            s = j % 2 ? 1 : -1,
            e = d
              .clone()
              .addScaledVector(u, s * (0.75 + 0.4 * R()))
              .add(V(0, (R() - 0.35) * 0.5, 0))
              .normalize(),
            W = weg(q, e, (0.1 + 0.11 * R()) * (1 - 0.35 * t), 3, 0.3);
          stab(H, W, 0.0021, 0.0009, 3);
          laubAn(W, 0.1, 0.019);
          if (S.beeren && R() < 0.3) B.push(auf(W, 0.9).p);
        }
      }
    }
    // the leaves in a shuffled order
    for (let i = L.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [L[i], L[j]] = [L[j], L[i]];
    }
    const N = { pos: [], nor: [], uv: [], idx: [], col: [] };
    for (const b of L) blatt(N, b);
    let beeren = null;
    if (B.length) {
      const E = { pos: [], nor: [], uv: [], idx: [] },
        K = new THREE.IcosahedronGeometry(1, 0).attributes.position;
      for (const p of B)
        for (let k = 0; k < 4; k++) {
          const r = 0.0055 + 0.002 * R(),
            x = p.x + (R() - 0.5) * 0.03,
            y = p.y - 0.012 - 0.022 * R(),
            z = p.z + (R() - 0.5) * 0.03,
            b0 = E.pos.length / 3;
          for (let i = 0; i < K.count; i++) {
            E.pos.push(x + K.getX(i) * r, y + K.getY(i) * r, z + K.getZ(i) * r);
            E.nor.push(K.getX(i), K.getY(i), K.getZ(i));
            E.uv.push(0, 0);
            E.idx.push(b0 + i);
          }
        }
      beeren = geometrie(E);
    }
    return { holz: geometrie(H), laub: geometrie(N), beeren, blaetter: L.length };
  }
  // ---------------- the earth ----------------
  const welle = (a, s) =>
    1 +
    0.13 * Math.sin(a * 2 + s * 7) +
    0.06 * Math.sin(a * 5 + s * 5) +
    0.035 * Math.sin(a * 11 + s) +
    0.02 * Math.sin(a * 17 + s * 3);
  // clods on a surface hoehe(rho, a), rho 0 … about 1.3 of the outline w(a)
  function klumpen(A, R, n, w, hoehe, gross, ton = 1) {
    const KLUMP = new THREE.IcosahedronGeometry(1, 0).attributes.position,
      KRUME = new THREE.OctahedronGeometry(1, 0).attributes.position,
      nrm = V(0, 0, 0);
    for (let k = 0; k < n; k++) {
      const a = R() * 6.28319,
        rand = R(),
        // (most of them towards the rim, one in three beyond it: that is how the earth runs out into the grass)
        rho = 0.25 + 0.75 * Math.sqrt(rand) + (rand > 0.45 ? 0.5 * R() * R() : 0),
        g = (0.004 + gross * Math.pow(R(), 3)) * (rho > 1.05 ? 0.7 : 1),
        Q = g > 0.012 ? KLUMP : KRUME,
        x = Math.cos(a) * w(a) * rho,
        z = Math.sin(a) * w(a) * rho,
        y = Math.max(0.002, hoehe(rho, a)) + g * 0.12, // (v25-blick: sunk in, not laid on)
        dreh = R() * 6.28,
        c = Math.cos(dreh),
        s = Math.sin(dreh),
        fl = 0.55 + 0.35 * R(),
        hell = (0.8 + 0.4 * R()) * ton,
        b0 = A.pos.length / 3;
      // (every clod its own shape: the corners of a ball of twenty faces pushed in and out)
      const stoss = new Map();
      for (let i = 0; i < Q.count; i++) {
        const key = [Q.getX(i), Q.getY(i), Q.getZ(i)].map(v => v.toFixed(3)).join();
        if (!stoss.has(key)) stoss.set(key, 0.72 + 0.5 * R());
        const f = stoss.get(key) * g,
          px = Q.getX(i) * f,
          py = Math.max(Q.getY(i) * f * fl, -0.25 * g), // (what lies under the surface stays shallow)
          pz = Q.getZ(i) * f;
        A.pos.push(x + px * c - pz * s, y + py, z + px * s + pz * c);
        nrm.set(Q.getX(i) * c - Q.getZ(i) * s, Q.getY(i) / fl, Q.getX(i) * s + Q.getZ(i) * c).normalize();
        A.nor.push(nrm.x, nrm.y, nrm.z);
        A.uv.push((x + px) * 2, (z + pz) * 2 + py * 2);
        A.col.push(hell, hell * 0.97, hell * 0.93);
        A.idx.push(b0 + i);
      }
    }
  }
  function flaeche(A, w, hoehe, farbe, ringe, n) {
    const P = [],
      b0 = A.pos.length / 3;
    for (let k = 0; k <= ringe; k++)
      for (let i = 0; i < (k ? n : 1); i++) {
        const a = (i / n) * 6.28319,
          rho = (1.16 * k) / ringe;
        const y = hoehe(rho, a);
        P.push([Math.cos(a) * w(a) * rho, y, Math.sin(a) * w(a) * rho, farbe(rho, a, y)]);
      }
    const ix = (k, i) => (k ? 1 + (k - 1) * n + (((i % n) + n) % n) : 0),
      idx = [];
    for (let i = 0; i < n; i++) {
      idx.push(0, ix(1, i + 1), ix(1, i));
      for (let k = 1; k < ringe; k++)
        idx.push(ix(k, i), ix(k, i + 1), ix(k + 1, i), ix(k, i + 1), ix(k + 1, i + 1), ix(k + 1, i));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        P.flatMap(p => p.slice(0, 3)),
        3
      )
    );
    g.setIndex(idx);
    g.computeVertexNormals();
    const N = g.attributes.normal;
    P.forEach(([x, y, z, f], i) => {
      A.pos.push(x, y, z);
      A.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      A.uv.push(x * 2, z * 2);
      A.col.push(f, f * 0.98, f * 0.95);
    });
    for (const i of idx) A.idx.push(b0 + i);
  }
  // v25-blick: dug earth lies as it fell – more on the side the spade threw it to, crumbling out level with the grass, pale where it has dried, dark in
  // the hole. (It was a moulded bowl with a wall all round, chocolate brown, a string of black beads on its rim.)
  function erde(r, { loch = false, saat = 1 } = {}) {
    const R = wuerfel(saat * 97 + 5),
      A = { pos: [], nor: [], uv: [], idx: [], col: [] },
      w = a => r * welle(a, saat),
      a0 = saat * 2.1,
      // the rim round the foot; a hole falls away inside it, as far as a net on the lawn can
      hoehe = (rho, a) => {
        const wurf = 0.5 + 0.5 * Math.cos(a - a0 + 0.6 * Math.sin(2 * a + saat)),
          buckel =
            0.0065 * Math.sin(a * 7 + rho * 9 + saat) +
            0.0055 * Math.sin(a * 13 - rho * 17) +
            0.004 * Math.sin(a * 23 + rho * 31 + saat * 3),
          wall =
            (loch ? 0.012 + 0.052 * wurf : 0.008 + 0.024 * wurf) *
            Math.exp(-(((rho - 0.7 - 0.07 * Math.sin(a * 3 + saat)) / 0.21) ** 2)),
          innen = loch ? 0.005 : 0.028,
          t = Math.min(1, Math.max(0, (1.06 - rho) / 0.3)),
          aus = t * t * (3 - 2 * t); // (it runs out level with the lawn, ragged by its lumps)
        return (innen + wall + buckel * (loch && rho < 0.5 ? 0.3 : 1)) * aus - 0.005 - Math.max(0, rho - 1) * 0.1;
      },
      farbe = (rho, a, y) => {
        const korn = 0.88 + 0.24 * Math.abs(Math.sin(a * 41.3 + rho * 57.7 + saat)),
          trocken = Math.min(1, Math.max(0, (y - 0.008) / 0.05)),
          tief = loch ? Math.min(1, Math.max(0, (rho - 0.22) / 0.42)) ** 1.4 : 1;
        return korn * (0.38 + 0.72 * tief) * (1 + 0.55 * trocken * tief);
      };
    flaeche(A, w, hoehe, farbe, 11, 52);
    klumpen(A, R, 150, w, hoehe, 0.021, 1.22);
    return geometrie(A);
  }
  function haufen(r, saat = 3) {
    const R = wuerfel(saat * 131 + 11),
      A = { pos: [], nor: [], uv: [], idx: [], col: [] },
      w = a => r * (1 + 0.6 * (welle(a, saat) - 1)),
      hoehe = (rho, a) =>
        0.62 * r * Math.max(0, 1 - rho) ** 1.25 + 0.01 * Math.sin(a * 6 + rho * 11) - (rho > 1 ? (rho - 1) * 0.2 : 0);
    flaeche(
      A,
      w,
      hoehe,
      (rho, a, y) => (0.92 + 0.2 * Math.abs(Math.sin(a * 37.1 + rho * 43.7))) * (1 + 1.6 * Math.max(0, y)),
      8,
      30
    );
    klumpen(A, R, 110, w, hoehe, 0.024, 1.2);
    return geometrie(A);
  }
  // they keep their colour all year; bare from the end of November to mid-April (the days of the garden's other trees: garden/laub_jahr_rein.js)
  const anteil = doy => {
    if (doy < 109 || doy >= 326) return 0;
    if (doy < 142) return 0.2 + (0.8 * (doy - 109)) / 33;
    return doy < 304 ? 1 : 1 - (0.9 * (doy - 304)) / 22;
  };
  return { ARTEN, baum, erde, haufen, anteil };
})();

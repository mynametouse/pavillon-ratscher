// ===================== V45: a thing of the model taken apart into the pieces people carry (GGZERL) =====================
// Falko, 25.12.2026, 13:06: „Und natürlich wollen wir auch hier wieder zuschauen können, wie das Ganze aufgebaut wird … Und es muss wirklich jeder Schritt gezeigt werden … Und nichts soll einfach
// erscheinen oder plötzlich spawnen.“ The garage, today's lean-to, a machine stand in the model as a few merged nets. A film in which they are taken down and put up again needs their sheets, posts
// and bars one by one. Here the triangles of these nets are sorted into pieces by where they lie; long sheets are cut where one sheet ends and the next begins. Nothing is drawn anew: at the first
// moment of the film the pieces stand where the building stood and wear its own materials.
//   GGZERL.nimm(netze, zu, regeln) → { teile: [the pieces, as gg/gg_umzug.js wants them], rest: [box, material] of what no rule wanted }
//     netze    meshes, as they stand in the world          zu   Matrix4: from the world into the building's own frame (three's axes there: x, up, −y)
//     regeln   [{ id, name, art, kg, lager, roll, n: [x, y] outwards, passt(box, material, mesh) → true, je: every piece one of its own (id-1, id-2 …), schnitt: { achse: 'x' | 'y' | 'z', bei: [metres] } or
//              two of them → id-1 …, haufen: metres – what lies no farther apart than this is one thing (ab: only from this size on) → id-1 …, mass(box, k): { c, A, l } where it does not lie along the axes }]: the first one that fits takes it; name, kg, n may be functions of (box, k). box: [x0, x1, y0, y1, z0, z1]
//   GGZERL.dreh(geo, pose) · GGZERL.matrix(pose)
//   GGZERL.geoOf(p) · GGZERL.mat(key)   what the stage asks for a piece (gg/gg_schau_kern.js: U.geoOf, U.mat); null: none of ours
import * as THREE from 'three';
export const GGZERL = (() => {
  const STOFF = [], // the materials, by number: a key is 'z:<number>'
    key = m => {
      let i = STOFF.indexOf(m);
      if (i < 0) i = STOFF.push(m) - 1;
      return 'z:' + i;
    };
  const _p = new THREE.Vector3(),
    _n = new THREE.Vector3(),
    _m4 = new THREE.Matrix4(),
    _m3 = new THREE.Matrix3();
  // a net as single triangles in the plan's frame: [x, y, z, nx, ny, nz, u, v, r, g, b, a] for each corner (still in three's axes)
  const E = 12,
    DR = 3 * E,
    VIER = new Set(); // materials whose corners have a fourth number beside their colour (what it means is their shader's affair)
  function dreiecke(o, zu) {
    const g = o.geometry,
      P = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv,
      F = g.attributes.color,
      ix = g.index,
      n = ix ? ix.count : P.count,
      G =
        g.groups && g.groups.length && Array.isArray(o.material)
          ? g.groups
          : [{ start: 0, count: n, materialIndex: 0 }],
      out = [];
    if (F && F.itemSize > 3) for (const m of [].concat(o.material)) VIER.add(m);
    _m4.multiplyMatrices(zu, o.matrixWorld);
    _m3.getNormalMatrix(_m4);
    const wende = _m4.determinant() < 0; // (a mirrored thing: its triangles run the other way round)
    for (const q of G) {
      const m = Array.isArray(o.material) ? o.material[q.materialIndex] : o.material,
        D = new Float32Array(Math.floor(Math.min(q.count, n - q.start) / 3) * DR);
      for (let i = 0; i < D.length / E; i++) {
        const t = Math.floor(i / 3) * 3,
          j = q.start + (wende ? t + [0, 2, 1][i - t] : i),
          v = ix ? ix.getX(j) : j;
        _p.fromBufferAttribute(P, v).applyMatrix4(_m4);
        if (N) _n.fromBufferAttribute(N, v).applyMatrix3(_m3).normalize();
        D.set([_p.x, _p.y, _p.z, _n.x, _n.y, _n.z, U ? U.getX(v) : 0, U ? U.getY(v) : 0, F ? F.getX(v) : 1, F ? F.getY(v) : 1, F ? F.getZ(v) : 1, F && F.itemSize > 3 ? F.getW(v) : 1], i * E); // prettier-ignore
      }
      out.push({ m, D });
    }
    return out;
  }
  // which triangles hang together: corners at the same place (a tenth of a millimetre) are one
  function haufen(D) {
    const n = D.length / DR,
      ecke = new Map(),
      ober = [];
    const wurzel = a => {
      while (ober[a] !== a) a = ober[a] = ober[ober[a]];
      return a;
    };
    const id = new Int32Array(n);
    for (let t = 0; t < n; t++) {
      let r = -1;
      for (let k = 0; k < 3; k++) {
        const i = t * DR + k * E,
          s = Math.round(D[i] * 1e4) + ',' + Math.round(D[i + 1] * 1e4) + ',' + Math.round(D[i + 2] * 1e4);
        let e = ecke.get(s);
        if (e === undefined) {
          e = ober.length;
          ober.push(e);
          ecke.set(s, e);
        }
        e = wurzel(e);
        if (r < 0) r = e;
        else ober[e] = r;
        r = wurzel(r);
      }
      id[t] = r;
    }
    const by = new Map();
    for (let t = 0; t < n; t++) {
      const r = wurzel(id[t]);
      if (!by.has(r)) by.set(r, []);
      by.get(r).push(t);
    }
    return [...by.values()].map(L => {
      const Q = new Float32Array(L.length * DR);
      L.forEach((t, i) => Q.set(D.subarray(t * DR, t * DR + DR), i * DR));
      return Q;
    });
  }
  const jedes = D => {
    const L = [];
    for (let i = 0; i < D.length; i += DR) L.push(D.subarray(i, i + DR));
    return L;
  };
  const zusammen = (a, q) => a.map((v, i) => (i % 2 ? Math.max(v, q[i]) : Math.min(v, q[i])));
  // its box in the plan's axes: x, y = −z, z = up
  function kasten(D) {
    const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < D.length; i += E)
      [D[i], -D[i + 2], D[i + 1]].forEach((v, k) => {
        if (v < b[2 * k]) b[2 * k] = v;
        if (v > b[2 * k + 1]) b[2 * k + 1] = v;
      });
    return b;
  }
  // what of it lies below and above c on one of its axes (k: the number's place in a corner, s: its sign) → [below, above]
  function schneide(D, k, s, c) {
    const L = [[], []];
    for (let t = 0; t < D.length; t += DR) {
      const K = [0, E, 2 * E].map(o => Array.from(D.subarray(t + o, t + o + E))),
        d = K.map(e => s * e[k] - c);
      for (const seite of [0, 1]) {
        const v = seite ? 1 : -1,
          Q = [];
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          if (v * d[i] >= -1e-6) Q.push(K[i]);
          if ((d[i] > 1e-6 && d[j] < -1e-6) || (d[i] < -1e-6 && d[j] > 1e-6)) {
            const w = d[i] / (d[i] - d[j]);
            Q.push(K[i].map((x, a) => x + (K[j][a] - x) * w));
          }
        }
        if (Q.length > 2 && d.some(x => v * x > 1e-6))
          for (let i = 2; i < Q.length; i++) L[seite].push(...Q[0], ...Q[i - 1], ...Q[i]);
      }
    }
    return L.map(l => new Float32Array(l));
  }
  const viele = L => {
    const D = new Float32Array(L.reduce((s, d) => s + d.length, 0));
    let i = 0;
    for (const d of L) {
      D.set(d, i);
      i += d.length;
    }
    return D;
  };
  // (m: its material – only one that asks for the colours of the corners gets them)
  function geometrie(D, m) {
    const n = D.length / E,
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      U = new Float32Array(n * 2),
      f = VIER.has(m) ? 4 : 3,
      F = m && m.vertexColors ? new Float32Array(n * f) : null;
    for (let i = 0; i < n; i++) {
      P.set(D.subarray(i * E, i * E + 3), i * 3);
      N.set(D.subarray(i * E + 3, i * E + 6), i * 3);
      U.set(D.subarray(i * E + 6, i * E + 8), i * 2);
      if (F) F.set(D.subarray(i * E + 8, i * E + 8 + f), i * f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    if (F) g.setAttribute('color', new THREE.BufferAttribute(F, f));
    return g;
  }
  // the measure of a piece that lies along the axes: its middle, its axes from the longest to the thinnest, their lengths
  function quader(b) {
    const l = [b[1] - b[0], b[3] - b[2], b[5] - b[4]],
      o = [0, 1, 2].sort((i, j) => l[j] - l[i] || i - j),
      e = i => [0, 1, 2].map(k => (k === i ? 1 : 0)),
      a = [e(o[0]), e(o[1])];
    a.push([a[0][1] * a[1][2] - a[0][2] * a[1][1], a[0][2] * a[1][0] - a[0][0] * a[1][2], a[0][0] * a[1][1] - a[0][1] * a[1][0]]); // prettier-ignore
    return { c: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2], A: a, l: o.map(i => Math.max(l[i], 0.004)) };
  }
  // a whole thing (a machine, a bench with what stands on it) as one piece: x as in nimm's rules
  function ganz(netze, zu, x) {
    const S = new Map(),
      B = [];
    for (const o of netze)
      for (const { m, D } of dreiecke(o, zu)) {
        if (!D.length) continue;
        B.push(kasten(D));
        if (!S.has(m)) S.set(m, []);
        S.get(m).push(D);
      }
    if (!B.length) return null;
    const b = B.reduce(zusammen);
    return Object.assign({ art: x.id, box: b, mass: quader(b), netze: [...S].map(([m, L]) => ({ m: key(m), geo: geometrie(viele(L), m) })) }, x); // prettier-ignore
  }
  // a pose of the plan (gg/gg_umzug.js: { q, t }, z up) in three's axes
  const matrix = P => new THREE.Matrix4().compose(new THREE.Vector3(P.t[0], P.t[2], -P.t[1]), new THREE.Quaternion(P.q[0], P.q[2], -P.q[1], P.q[3]), new THREE.Vector3(1, 1, 1)); // prettier-ignore
  const dreh = (geo, P) => geo.clone().applyMatrix4(matrix(P));
  // einzeln(material): its triangles are sorted one by one (walls whose sheets meet at a corner hang together all the way round). What no rule wants goes with the piece it lies in or on, not
  // farther off than `nah` (screws, stains, what hangs on a wall), else to `rest`
  function nimm(netze, zu, regeln, { einzeln = () => false, nah = 0.05 } = {}) {
    const T = new Map(), // id → { r: its rule, k: which of them, S: Map material → [pieces] }
      zahl = new Map();
    const lose = new Map(), // rule → what lies about, sorted into heaps below
      uebrig = [],
      rest = [];
    const lege = (r, k, m, D) => {
      if (!D.length) return;
      const id = r.je || r.schnitt || r.haufen ? r.id + '-' + (k + 1) : r.id;
      if (!T.has(id)) T.set(id, { id, r, k, S: new Map() });
      const S = T.get(id).S;
      if (!S.has(m)) S.set(m, []);
      S.get(m).push(D);
    };
    for (const o of netze)
      for (const { m, D } of dreiecke(o, zu))
        for (const Q of einzeln(m) ? jedes(D) : haufen(D)) {
          const b = kasten(Q),
            r = regeln.find(q => q.passt(b, m, o));
          if (!r) {
            uebrig.push({ b, m, Q });
            continue;
          }
          if (r.haufen) {
            if (!lose.has(r)) lose.set(r, []);
            lose.get(r).push({ b, m, Q });
          } else if (r.schnitt) {
            // one cut after the other along each axis: the pieces count row by row
            let L = [[0, Q]];
            for (const { achse, bei } of [].concat(r.schnitt)) {
              const [k, s] = { x: [0, 1], y: [2, -1], z: [1, 1] }[achse],
                L2 = [];
              for (const [n, D0] of L) {
                let D2 = D0;
                bei.forEach((c, i) => {
                  const [u, d] = schneide(D2, k, s, c);
                  if (u.length) L2.push([n * (bei.length + 1) + i, u]);
                  D2 = d;
                });
                if (D2.length) L2.push([n * (bei.length + 1) + bei.length, D2]);
              }
              L = L2;
            }
            for (const [k, D2] of L) lege(r, k, m, D2);
          } else if (r.je) {
            // (its faces of another material go with it: the same place, another net)
            const mitte = [0, 2, 4].map(i => Math.round((b[i] + b[i + 1]) * 5)).join();
            const n = zahl.get(r.id) || zahl.set(r.id, new Map()).get(r.id);
            if (!n.has(mitte)) n.set(mitte, n.size);
            lege(r, n.get(mitte), m, Q);
          } else lege(r, 0, m, Q);
        }
    // what lies close together is one thing (a bucket with its handle and the sponge in it)
    for (const [r, L] of lose) {
      const G = [];
      for (const e of L.sort((a, c) => a.b[0] - c.b[0])) {
        const nahe = G.filter(g => g.some(q => [0, 2, 4].every(i => q.b[i] < e.b[i + 1] + r.haufen && e.b[i] < q.b[i + 1] + r.haufen))); // prettier-ignore
        const neu = [e, ...nahe.flat()];
        for (const g of nahe) G.splice(G.indexOf(g), 1);
        G.push(neu);
      }
      // (crumbs are no things)
      G.filter(g => (b => Math.max(b[1] - b[0], b[3] - b[2], b[5] - b[4]) >= (r.ab || 0))(g.map(e => e.b).reduce(zusammen))).forEach((g, k) => g.forEach(e => lege(r, k, e.m, e.Q))); // prettier-ignore
    }
    for (const e of T.values()) e.b = [...e.S.values()].flat().map(kasten).reduce(zusammen);
    for (const { b, m, Q } of uebrig) {
      const c = [0, 2, 4].map(i => (b[i] + b[i + 1]) / 2);
      let best = null,
        bd = nah;
      for (const e of T.values()) {
        const d = Math.max(...c.map((v, i) => Math.max(e.b[2 * i] - v, v - e.b[2 * i + 1])));
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (!best) rest.push([b.map(v => +v.toFixed(3)), m]);
      else if (best.S.has(m)) best.S.get(m).push(Q);
      else best.S.set(m, [Q]);
    }
    const teile = [...T.values()].map(({ id, r, k, S, b }) => {
      const v = f => (typeof f === 'function' ? f(b, k) : f);
      return {
        id,
        name: v(r.name),
        art: r.art || r.id,
        kg: v(r.kg),
        lager: r.lager,
        roll: r.roll,
        tuer: r.tuer,
        n: v(r.n),
        box: b,
        mass: r.mass ? r.mass(b, k) : quader(b),
        netze: [...S].map(([m, L]) => ({ m: key(m), geo: geometrie(viele(L), m) })),
      };
    });
    // (in the order of the rules)
    const rang = new Map(regeln.map((r, i) => [r, i]));
    teile.sort((a, c) => rang.get(T.get(a.id).r) - rang.get(T.get(c.id).r) || T.get(a.id).k - T.get(c.id).k);
    return { teile, rest };
  }
  // (the measure of a piece – 'z:mass' – is not drawn)
  const geoOf = p => (p.t === 'netz' ? p.geo : null);
  const mat = k => (/^z:\d/.test(k) ? STOFF[+k.slice(2)] : null),
    eigen = p => /^z:/.test(p.m);
  return { nimm, ganz, dreh, matrix, quader, eigen, geoOf, mat, key, haufen, schneide, kasten };
})();
window.GGZERL = GGZERL;

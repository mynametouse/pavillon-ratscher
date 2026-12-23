// ===================== natur-nah 5: the buildings of today, read back from their merged meshes (NAHHEUTE) =====================
// The bungalow, the wooden house, the carport … are built from boxes and merged per material when the page loads (render/zmerge.js). For the near
// layer the boxes are read back from the triangles: 36 corners in the order three writes a box, six normals that belong together – with the material's
// name that says what they are of. Then gbau/gb_nah.js treats them like the parts of a planned thing. Their cladding is one box a wall with the boards in
// its picture and no frame behind it: rails and studs stand where a carpenter puts them (every 62 cm, at the corners) – only for the nails.
//   kisten(geometry, zu) → [{ c, e, h, u, du }]      pure: boxes of a triangle soup (zu: maps a point of three's axes to the frame wanted)
//   teile(root) → the parts of a building of today in the frame of its root group (x, −z, y), or a generator's steps
import { BUILD, inRect } from '../core/geo.js';
import { GBNAH } from '../gbau/gb_nah.js';
export const NAHHEUTE = (() => {
  // the materials by name (core/mats.js: the picture's name; garden/site_base.js: 'boards', 'shingle')
  const STOFF = {
    larch: 'holz',
    oak: 'eiche',
    deck: 'boden',
    weatherwood: 'grauholz',
    boards: 'fass',
    concrete: 'beton',
    flagstone: 'platte',
    plaster_ext: 'putz',
    shingle: 'dach_schindel',
    rooftiles: 'dach_ziegel',
    roofmetal: 'dach_blech',
    fibrecement: 'dach_well',
    corrugated: 'dach_well',
  };
  const hyp = Math.hypot;
  // boxes among triangles without an index: positions P, normals N, uv U (arrays), from corner a to corner b
  function* suche(P, N, U, a, b, out) {
    const n = (i, k) => N[i * 3 + k],
      dot = (i, j) => n(i, 0) * n(j, 0) + n(i, 1) * n(j, 1) + n(i, 2) * n(j, 2);
    let c = 0;
    for (let i = a; i + 36 <= b;) {
      if (++c % 400 === 0) yield;
      // six faces of six corners: opposite pairs, square to each other, each face flat
      const ja =
        dot(i, i + 6) < -0.999 &&
        dot(i + 12, i + 18) < -0.999 &&
        dot(i + 24, i + 30) < -0.999 &&
        Math.abs(dot(i, i + 12)) < 0.002 &&
        Math.abs(dot(i, i + 24)) < 0.002 &&
        Math.abs(dot(i + 12, i + 24)) < 0.002 &&
        dot(i, i + 5) > 0.999 &&
        dot(i + 12, i + 17) > 0.999 &&
        dot(i + 24, i + 29) > 0.999;
      if (!ja) {
        i += 3;
        continue;
      }
      const K = { e: [], h: [], c: [0, 0, 0], v: i };
      for (const f of [0, 12, 24]) {
        const x = n(i + f, 0),
          y = n(i + f, 1),
          z = n(i + f, 2);
        let lo = 1e9,
          hi = -1e9;
        for (let k = i; k < i + 36; k++) {
          const d = P[k * 3] * x + P[k * 3 + 1] * y + P[k * 3 + 2] * z;
          if (d < lo) lo = d;
          if (d > hi) hi = d;
        }
        const m = (lo + hi) / 2;
        K.e.push([x, -z, y]);
        K.h.push((hi - lo) / 2);
        K.c[0] += x * m;
        K.c[1] += -z * m;
        K.c[2] += y * m;
      }
      if (Math.min(...K.h) > 0.0004) {
        // how the picture lies on the largest face: u at its middle and which way it grows (the boards' seams stand at fixed u)
        const g = K.h.indexOf(Math.min(...K.h)),
          f = i + g * 12;
        let uc = 0;
        for (let k = 0; k < 6; k++) uc += U[(f + k) * 2] / 6;
        const du = [0, 0, 0];
        for (const [p, q] of [
          [0, 1],
          [0, 2],
          [1, 2],
        ]) {
          const d = [
              P[(f + q) * 3] - P[(f + p) * 3],
              -(P[(f + q) * 3 + 2] - P[(f + p) * 3 + 2]),
              P[(f + q) * 3 + 1] - P[(f + p) * 3 + 1],
            ],
            w = U[(f + q) * 2] - U[(f + p) * 2];
          for (let a1 = 0; a1 < 3; a1++) {
            const t = d[0] * K.e[a1][0] + d[1] * K.e[a1][1] + d[2] * K.e[a1][2],
              l = hyp(...d);
            if (l > 1e-5 && Math.abs(Math.abs(t) - l) < l * 1e-3) du[a1] = w / t;
          }
        }
        K.u = uc;
        K.du = du;
        out.push(K);
      }
      i += 36;
    }
  }
  function kisten(P, N, U) {
    const out = [],
      g = suche(P, N, U, 0, P.length / 3, out);
    while (!g.next().done);
    return out;
  }
  // one box → a part as gbau/gb_nah.js takes it
  function teil(K, mat) {
    const name = mat.name || '',
      s = STOFF[name];
    if (!s) return null;
    const h = K.h,
      rot = mat.map ? mat.map.rotation : 0,
      // the axis the boards' width runs along in the picture: u without a turn, v with one – the grain is the other one of the face
      dick = h.indexOf(Math.min(...h)),
      a = (dick + 1) % 3,
      b = (dick + 2) % 3;
    let m = s,
      g = null,
      nut = null;
    if (s === 'fass') {
      const breit =
        Math.abs(rot) < 0.1
          ? Math.abs(K.du[a]) > Math.abs(K.du[b])
            ? a
            : b
          : Math.abs(K.du[a]) > Math.abs(K.du[b])
            ? b
            : a;
      g = 3 - dick - breit;
      m = Math.abs(K.e[g][2]) > 0.5 ? 'fassV' : 'fassH';
      if (Math.abs(rot) < 0.1 && K.du[breit]) nut = { o: K.u, s: Math.sign(K.du[breit]) };
    } else if (s === 'dach_blech' || s === 'dach_well') {
      // sheet metal: a roof, or a wall of it
      if (Math.abs(K.e[dick][2]) < 0.5) m = 'blechwand';
    }
    return {
      t: 'kiste',
      m,
      c: K.c,
      e: K.e,
      h: K.h,
      g,
      nut,
      farbe: mat.color ? [mat.color.r, mat.color.g, mat.color.b] : null,
      bt: '',
    };
  }
  // all of a building: steps of a millisecond
  function* teile(root) {
    const L = [];
    const netze = [];
    root.traverse(o => {
      // (v25-werkstatt: a machine or a bench taken out of the net stands somewhere else than its corners say)
      if (
        o.isMesh &&
        o.userData.merged &&
        !o.userData.wsStueck &&
        o.visible &&
        STOFF[(o.material && o.material.name) || '']
      )
        netze.push(o);
    });
    for (const o of netze) {
      const g = o.geometry,
        A = g.attributes;
      if (!A.uv || !A.normal || A.position.count > 200000) continue;
      const out = [];
      yield* suche(A.position.array, A.normal.array, A.uv.array, 0, A.position.count, out);
      // (garden/huelle.js leaves parts out by an index over the same corners)
      const da = g.index ? new Set(g.index.array) : null;
      for (const K of out) {
        if (da && !da.has(K.v)) continue;
        const p = teil(K, o.material);
        if (p) L.push(p);
      }
      yield;
    }
    return L;
  }
  // buildings of today that bring their own nails, moss and webs: their keys in here, and this layer leaves them alone
  const AUS = new Set();
  // the houses of today near a point: { key, x, y, r, sig, an }
  function haeuser() {
    const out = [];
    for (const B of Object.values(BUILD)) {
      if (!B.root || !B.rects.length || AUS.has(B.key)) continue;
      const q = B.rects[0],
        [x, y] = B.tf(q.c0[0], q.c0[1]);
      out.push({
        key: B.key,
        B,
        x,
        y,
        r: hyp(q.hx, q.hy),
        // (the construction phase says what of it stands: the garage at the south end only from phase 1 on – teile() reads what is shown)
        // (v25-werkstatt: stand – how often a piece was taken out of its nets)
        sig:
          B.dx.toFixed(2) +
          ',' +
          B.dy.toFixed(2) +
          ',' +
          B.da.toFixed(1) +
          ',p' +
          (window.PHASE | 0) +
          (B.stand ? ',' + B.stand() : ''),
        an: B.root.visible && !B.weg,
      });
    }
    return out;
  }
  // how old they are (0 new … 1): the bungalow and the garage of the seventies, the wooden house younger
  const ALTER = {
    bungalow: 0.95,
    garage: 1,
    holzhaus: 0.8,
    washhouse: 0.9,
    greenhouse: 0.6,
    carport: 0.6,
    werkstatt: 0.6,
  };
  // is a place of a house, in its own frame, indoors? By its outline – and by its rooms (v25-drinnen): the floors of bungalow and washhouse lie low, leaves,
  // raindrops and a snail's trail lay on them, and moss grew on the inner side of the washhouse's boards
  function innen(h) {
    const R = h.B.rects.map(q => ({
        c: [q.c0[0] - h.B.pivot[0], q.c0[1] - h.B.pivot[1]],
        az: q.az0,
        hx: q.hx - 0.36,
        hy: q.hy - 0.36,
      })),
      raum = window.RAUMLICHT && window.RAUMLICHT.boden(h.x, h.y, h.r);
    return p =>
      (p[2] > 0.3 && R.some(q => inRect(q, p[0], p[1]))) ||
      !!(raum && raum(...h.B.tf(p[0] + h.B.pivot[0], p[1] + h.B.pivot[1]), p[2]));
  }
  function* baue(h, monat) {
    const P = yield* teile(h.B.root);
    // (its own frame has no turn: the walls stand askew in it, so the compass is the site's)
    const drinnen = innen(h),
      g = GBNAH.erzeuge(
        { typ: h.key, o: {}, parts: P, doors: [], foot: { hx: 0, hy: 0 }, facts: {} },
        { az: 90 - h.B.da, alter: ALTER[h.key] || 0.7, key: 'heute:' + h.key, monat, heute: true, drinnen }
      );
    let r = g.next();
    while (!r.done) {
      yield;
      r = g.next();
    }
    h.B.root.updateMatrixWorld(true);
    return {
      D: r.value.D,
      F: r.value.F,
      M: h.B.root.matrixWorld.clone(),
      n: Object.assign({ kisten: P.length }, r.value.n),
      netze: r.value.netze,
    };
  }
  return { kisten, teil, teile, haeuser, innen, baue, STOFF, ALTER, AUS };
})();

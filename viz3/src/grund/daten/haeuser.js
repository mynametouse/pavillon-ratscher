// ===================== planer: the official buildings with their roofs (HAEUSER, pure) =====================
// basemap.de 3D buildings of the BKG (LoD2 of all states) as b3dm tiles: triangles of roofs and walls, which building each belongs to and what it is for. Out of them:
// an outline, the heights of eaves and ridge, the kind of roof and the roof's true faces, in metres around ort.
//   await HAEUSER.hole({ ort: { lat, lon }, grenze? }, { netz: NETZ.mach(…), radius = 120, meldung(text, 0 … 1), stand })
//     → { haeuser: [{ typ: 'haus', grundriss, loecher?, traufe, first, dach, az, flaechen: [[[x, y, z above the ground] …] …], neigung, funktion, kennung, quelle: 'lod2', sicher }],
//         quelle, hinweise: [German] }                  trouble never throws, only giving up (error.art 'abbruch') does
//   HAEUSER.suche(netz, url, [w, e, s, n]) → [{ url, null: [x, y, z] }]     the tiles that touch a square of Web Mercator, and what their points count from
//   HAEUSER.b3dm(bytes) → { pos, index, batch, tafel, mitte }    one tile read (glTF: x east, y up, z south)
//   HAEUSER.formen(dach, wand) → [{ grundriss, loecher?, traufe, first, dach, az, neigung, flaechen } …]        triangles [[x, y, z] × 3] of one building, which may stand
//     in several pieces, the largest first        HAEUSER.form(dach, wand) → the first of them | null
//   HAEUSER.funktion('31001_2463' | 'Garage') → 'garage'     '' not known     null: no house (a wall, a bridge)
//   HAEUSER.ehrlich(haus, funktion) → the same house, or with less in it: heights and roofs that only fill a gap in the model are marked or go
//   HAEUSER.unvermessen(haus) → the same as if nobody had measured it: no heights, no roof, both marks
//   HAEUSER.dachflaechen(haus) → its flaechen, or the faces its kind of roof makes on four corners, or null         HAEUSER.einfach(haus): would the latter do as well?
// az: where the ridge points (0 north, clockwise, below 180). A single pitch (pult) tells more: it falls to the right of az, so az goes up to 360.
// Heights count from the lowest ground along the walls (that is where the official model puts a building's 0); daten.js turns them to the ground in the house's middle.
// Pitfalls:
// – Web Mercator stretches x and y by 1 / cos(latitude), and this service stretches the heights as well: by 1.62 wherever it is (HOCH). „null“ in the address: every
//   building stands on 0.
// – Not every height was measured: ehrlich() marks those that stand for „nobody knows“.
// – The points are 32 bit numbers up to 700 km from their origin: they jump by 4 cm. So what nearly meets is joined, what is nearly a right angle becomes one, and
//   a roof's faces are grown by their distance to a common plane, not by the direction of small triangles.
// – A building of several parts has walls inside: seen from both sides, they are left out of the outline.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
export const HAEUSER = (() => {
  const WURZEL = 'https://sgx.geodatenzentrum.de/gdz_basemapde_3d_gebaeude/lod2_3857_null.json',
    // (a licence of its own, for testing: the data may be used with the service only and must not be kept – docs/planer/daten.md)
    QUELLE = { was: 'Häuser und Dächer', von: '© GeoBasis-DE/BKG', lizenz: 'Testlizenz basemap.de 3D-Beta', link: 'https://basemap.de/data/produkte/3d/lizenzen/lizenz_basemapde_3D-Beta.pdf' }; // prettier-ignore
  const { inhalt, r2 } = GRUND,
    { drin, kasten } = GBFORM,
    GRAD = 180 / Math.PI,
    HOCH = 1.62, // how much too high all is here. Found on 27.12.2026 against the same houses in the service's variant on the terrain (lod2_4326_dgm5): 1100 in four states, ± 1 cm
    NAH = 0.07, // points nearer than this (m) are one
    EBEN = 0.1; // so far (m) a point may lie off the plane of its face

  // ================ which files hold the place ================
  // the service lists its tiles in a short form of its own (made by pg2b3dm), not the one of the 3D Tiles standard:
  //   the root:  { root: { box: [x, y, …, …, z], children: [{ box: [x, y, width, height, z, 'folder/block.json'] } …] } }     strips of the country, eight or more tiles
  //              wide; width and height tell how far the middles of their tiles reach
  //   a block:   { root: { children: [{ b: [dx, dy, 'number'] } …] } }      a tile's middle, counted from the root's; its file: tiles/number.b3dm beside the block
  const UEBER = 40, // a house lies in the tile that holds its middle: so far (units of Web Mercator) it is looked for beyond the edge
    BREIT = 2000; // a tile is not wider than this (they are 1000 now)
  // half a tile: the middles above each other are one tile apart
  function halb(K) {
    let s = BREIT;
    for (let i = 1; i < K.length; i++)
      if (K[i].b[0] === K[i - 1].b[0]) s = Math.min(s, Math.max(1, Math.abs(K[i].b[1] - K[i - 1].b[1])));
    return s / 2;
  }
  async function suche(netz, url, [w, e, s, n]) {
    const j = await netz.hole(url, 'json', { zeit: 30000 }),
      [x0, y0, , , z0] = j.root.box,
      trifft = (x, y, b, h) => x + b >= w && x - b <= e && y + h >= s && y - h <= n,
      rand = BREIT / 2 + UEBER,
      out = [];
    await Promise.all(
      j.root.children
        .filter(c => trifft(c.box[0], c.box[1], c.box[2] / 2 + rand, c.box[3] / 2 + rand))
        .map(async c => {
          const u = new URL(c.box[5], url).href,
            B = await netz.hole(u, 'json', { zeit: 30000 }),
            K = (B && B.root.children) || [],
            r = halb(K) + UEBER;
          for (const { b } of K)
            if (trifft(x0 + b[0], y0 + b[1], r, r))
              out.push({ url: new URL(`tiles/${b[2]}.b3dm`, u).href, null: [x0, y0, z0] });
        })
    );
    return out;
  }

  // ================ one tile: b3dm around a glTF ================
  const EINS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; // 4 × 4, column by column
  function mal(A, B) {
    const C = new Array(16);
    for (let s = 0; s < 4; s++)
      for (let z = 0; z < 4; z++) {
        let v = 0;
        for (let k = 0; k < 4; k++) v += A[k * 4 + z] * B[s * 4 + k];
        C[s * 4 + z] = v;
      }
    return C;
  }
  const trage = (M, x, y, z) => [0, 1, 2].map(k => M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]);
  const ART = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, // prettier-ignore
    TEILER = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 },
    WEITE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const text = b => new TextDecoder().decode(b);
  function b3dm(bytes) {
    const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      wort = o => d.getUint32(o, true);
    let glb = 0,
      tafel = {},
      mitte = [0, 0, 0];
    if (text(bytes.subarray(0, 4)) === 'b3dm') {
      const [fj, fb, bj, bb] = [12, 16, 20, 24].map(wort),
        kopf = fj ? JSON.parse(text(bytes.subarray(28, 28 + fj))) : {};
      if (Array.isArray(kopf.RTC_CENTER)) mitte = kopf.RTC_CENTER;
      if (bj) tafel = JSON.parse(text(bytes.subarray(28 + fj + fb, 28 + fj + fb + bj)));
      glb = 28 + fj + fb + bj + bb;
    }
    if (text(bytes.subarray(glb, glb + 4)) !== 'glTF' || wort(glb + 4) !== 2) throw new Error('kein glTF 2');
    let g = null,
      bin = null;
    for (let o = glb + 12; o + 8 <= Math.min(bytes.length, glb + wort(glb + 8)); o += 8 + wort(o)) {
      const t = wort(o + 4),
        teil = bytes.subarray(o + 8, o + 8 + wort(o));
      if (t === 0x4e4f534a) g = JSON.parse(text(teil));
      else if (t === 0x004e4942 && !bin) bin = teil;
    }
    for (const x of g.extensionsRequired || [])
      if (/draco|meshopt/i.test(x)) throw new Error('verdichtetes glTF: ' + x);
    // the numbers of an accessor, one after the other
    function werte(i) {
      const a = g.accessors[i],
        n = WEITE[a.type],
        v = g.bufferViews[a.bufferView],
        T = ART[a.componentType],
        schritt = v.byteStride || n * T.BYTES_PER_ELEMENT,
        ab = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
      let L;
      if (schritt === n * T.BYTES_PER_ELEMENT && ab % T.BYTES_PER_ELEMENT === 0) L = new T(bin.buffer, ab, a.count * n);
      else {
        L = new T(a.count * n);
        const roh = new Uint8Array(L.buffer),
          z = n * T.BYTES_PER_ELEMENT;
        for (let k = 0; k < a.count; k++) roh.set(new Uint8Array(bin.buffer, ab + k * schritt, z), k * z);
      }
      return a.normalized && TEILER[a.componentType] ? Float64Array.from(L, x => Math.max(-1, x / TEILER[a.componentType])) : L; // prettier-ignore
    }
    const pos = [],
      index = [],
      batch = [];
    function knoten(k, M0) {
      const N = g.nodes[k];
      let M = M0;
      if (N.matrix) M = mal(M0, N.matrix);
      else if (N.translation || N.rotation || N.scale) {
        const [x, y, z, w] = N.rotation || [0, 0, 0, 1],
          s = N.scale || [1, 1, 1],
          t = N.translation || [0, 0, 0];
        M = mal(M0, [
          (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
          2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
          2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
          ...t, 1,
        ]); // prettier-ignore
      }
      if (N.mesh !== undefined)
        for (const p of g.meshes[N.mesh].primitives) {
          if (p.mode !== undefined && p.mode !== 4) continue;
          const P = werte(p.attributes.POSITION),
            b = p.attributes._BATCHID ?? p.attributes.BATCHID ?? p.attributes._FEATURE_ID_0,
            B = b === undefined ? null : werte(b),
            ab = pos.length / 3,
            n = P.length / 3;
          for (let i = 0; i < n; i++) {
            if (M === EINS) pos.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
            else pos.push(...trage(M, P[3 * i], P[3 * i + 1], P[3 * i + 2]));
            batch.push(B ? B[i] : 0);
          }
          if (p.indices === undefined) for (let i = 0; i < n; i++) index.push(ab + i);
          else for (const i of werte(p.indices)) index.push(ab + i);
        }
      for (const c of N.children || []) knoten(c, M);
    }
    const S = g.scenes && g.scenes[g.scene || 0];
    for (const k of S ? S.nodes || [] : (g.nodes || []).keys()) knoten(k, EINS);
    return { pos, index, batch, tafel, mitte };
  }

  // ================ from triangles to a house ================
  // points that nearly meet become one; k: how many numbers of a point count
  function sammler(weite, k) {
    const zellen = new Map(),
      P = [],
      n = [],
      z = v => Math.floor(v / weite);
    return {
      P,
      nimm(p) {
        const c = p.slice(0, k).map(z);
        let i = -1,
          best = weite;
        const nachbar = (tiefe, name) => {
          if (tiefe === k) {
            for (const j of zellen.get(name) || []) {
              let d = 0;
              for (let q = 0; q < k; q++) d += (P[j][q] - p[q]) ** 2;
              if ((d = Math.sqrt(d)) < best) ((best = d), (i = j));
            }
            return;
          }
          for (let d = -1; d <= 1; d++) nachbar(tiefe + 1, name + (c[tiefe] + d) + '|');
        };
        nachbar(0, '');
        if (i < 0) {
          i = P.push(p.slice(0, k)) - 1;
          n.push(0);
          const name = c.join('|') + '|';
          if (!zellen.has(name)) zellen.set(name, []);
          zellen.get(name).push(i);
        }
        n[i]++;
        return i;
      },
    };
  }
  // the sides that only one of the pieces has, strung together to rings of point numbers; P: the points in plan
  function umrisse(kanten, P) {
    // sides are broken where another corner lies on them, so that pieces of different length find each other
    const teile = [];
    for (const [a, b] of kanten) {
      const A = P[a],
        B = P[b],
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        l2 = dx * dx + dy * dy;
      if (l2 < 1e-6) continue;
      const auf = [];
      for (const c of new Set(kanten.flat())) {
        if (c === a || c === b) continue;
        const t = ((P[c][0] - A[0]) * dx + (P[c][1] - A[1]) * dy) / l2;
        if (t <= 0 || t >= 1) continue;
        if (Math.hypot(A[0] + dx * t - P[c][0], A[1] + dy * t - P[c][1]) < NAH / 2) auf.push([t, c]);
      }
      let v = a;
      for (const [, c] of auf.sort((p, q) => p[0] - q[0])) (teile.push([v, c]), (v = c));
      teile.push([v, b]);
    }
    const zahl = new Map(),
      name = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
    for (const [a, b] of teile) zahl.set(name(a, b), (zahl.get(name(a, b)) || 0) + 1);
    const rand = new Map(); // point → its neighbours along the edge
    const dazu = (a, b) => (rand.has(a) ? rand.get(a).push(b) : rand.set(a, [b]));
    for (const [n, k] of zahl)
      if (k % 2) {
        const [a, b] = n.split(' ').map(Number);
        dazu(a, b);
        dazu(b, a);
      }
    const ringe = [],
      weg = (a, b) => rand.get(a).splice(rand.get(a).indexOf(b), 1);
    for (const start of rand.keys())
      while (rand.get(start).length) {
        const R = [start];
        let v = -1,
          p = start;
        for (;;) {
          const N = rand.get(p);
          if (!N || !N.length) return null; // an open end: no ring
          // where two corners touch: the sharpest turn to the left keeps the rings apart
          let c = N[0];
          if (N.length > 1 && v >= 0) {
            const w0 = Math.atan2(P[v][1] - P[p][1], P[v][0] - P[p][0]);
            let best = 9;
            for (const q of N) {
              let w = w0 - Math.atan2(P[q][1] - P[p][1], P[q][0] - P[p][0]);
              while (w <= 1e-9) w += 2 * Math.PI;
              if (w < best) ((best = w), (c = q));
            }
          }
          weg(p, c);
          weg(c, p);
          if (c === start) break;
          R.push(c);
          v = p;
          p = c;
          if (R.length > 4000) return null;
        }
        if (R.length > 2) ringe.push(R);
      }
    return ringe;
  }
  // corners on a straight side go: one after the other, the least of them first, as long as nothing that stood there is further away than tol
  function gerade(R, tol) {
    const n = R.length,
      vor = R.map((_, i) => (i + n - 1) % n),
      nach = R.map((_, i) => (i + 1) % n),
      weg = i => {
        const a = R[vor[i]],
          b = R[nach[i]],
          u = [b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)],
          l2 = u[0] ** 2 + u[1] ** 2 + u[2] ** 2;
        let w = 0;
        for (let k = (vor[i] + 1) % n; k !== nach[i]; k = (k + 1) % n) {
          const v = [R[k][0] - a[0], R[k][1] - a[1], (R[k][2] || 0) - (a[2] || 0)],
            t = l2 ? Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / l2)) : 0;
          w = Math.max(w, Math.hypot(v[0] - u[0] * t, v[1] - u[1] * t, v[2] - u[2] * t));
          if (w > tol) break;
        }
        return w;
      },
      w = R.map((_, i) => weg(i)),
      da = R.map(() => true);
    for (let rest = n; rest > 3; rest--) {
      let i = -1;
      for (let k = 0; k < n; k++) if (da[k] && w[k] <= tol && (i < 0 || w[k] < w[i])) i = k;
      if (i < 0) break;
      const [a, b] = [vor[i], nach[i]];
      da[i] = false;
      nach[a] = b;
      vor[b] = a;
      w[a] = weg(a);
      w[b] = weg(b);
    }
    return R.filter((_, i) => da[i]);
  }
  // nearly right angles become right ones: along the building's own two directions the sides are laid on common lines. P is changed
  function richte(P, ringe) {
    let sx = 0,
      sy = 0;
    const seiten = [];
    for (const R of ringe)
      R.forEach((a, i) => {
        const b = R[(i + 1) % R.length],
          dx = P[b][0] - P[a][0],
          dy = P[b][1] - P[a][1],
          l = Math.hypot(dx, dy),
          w = 4 * Math.atan2(dy, dx);
        if (l < 0.2) return;
        seiten.push([a, b, l]);
        sx += l * Math.cos(w);
        sy += l * Math.sin(w);
      });
    const lang = seiten.reduce((s, e) => s + e[2], 0);
    if (!lang || Math.hypot(sx, sy) < 0.6 * lang) return; // no common direction
    const w = Math.atan2(sy, sx) / 4,
      c = Math.cos(w),
      s = Math.sin(w),
      Q = P.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]);
    for (const k of [0, 1]) {
      const chef = P.map((_, i) => i),
        find = i => (chef[i] === i ? i : (chef[i] = find(chef[i])));
      for (const [a, b, l] of seiten) {
        const quer = Math.abs(Q[a][k] - Q[b][k]);
        if (quer < 0.12 && quer < 0.06 * l) chef[find(a)] = find(b);
      }
      const sum = new Map();
      Q.forEach((q, i) => {
        const f = find(i),
          z = sum.get(f) || [0, 0];
        sum.set(f, [z[0] + q[k], z[1] + 1]);
      });
      Q.forEach((q, i) => {
        const [v, n] = sum.get(find(i));
        if (n > 1 && Math.abs(v / n - q[k]) < 0.2) q[k] = v / n;
      });
    }
    Q.forEach((q, i) => {
      P[i][0] = q[0] * c - q[1] * s;
      P[i][1] = q[0] * s + q[1] * c;
    });
  }

  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // the roof's faces: triangles of one plane together. tri: [[a, b, c] numbers of P3]
  function ebenen(tri, P3) {
    const T = tri
      .map(t => {
        const [a, b, c] = t.map(i => P3[i]),
          n = kreuz(minus(b, a), minus(c, a)),
          l = Math.hypot(...n);
        return { t, l, n: n.map(v => (v * (n[2] < 0 ? -1 : 1)) / (l || 1)), plan: Math.abs(n[2]) / 2 };
      })
      .filter(x => x.l > 1e-4 && x.plan > 0.004);
    const kante = new Map(),
      name = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
    T.forEach((x, i) =>
      x.t.forEach((a, k) => {
        const s = name(a, x.t[(k + 1) % 3]);
        if (!kante.has(s)) kante.set(s, []);
        kante.get(s).push(i);
      })
    );
    const zu = new Array(T.length).fill(-1),
      out = [];
    for (const start of T.map((_, i) => i).sort((a, b) => T[b].l - T[a].l)) {
      if (zu[start] >= 0) continue;
      const nr = out.length,
        G = { nr, dreiecke: [], N: [0, 0, 0], n: T[start].n, o: P3[T[start].t[0]], plan: 0 },
        reihe = [start];
      zu[start] = nr;
      while (reihe.length) {
        const i = reihe.shift(),
          x = T[i];
        G.dreiecke.push(x.t);
        G.plan += x.plan;
        for (let k = 0; k < 3; k++) G.N[k] += x.n[k] * x.l;
        const l = Math.hypot(...G.N);
        G.n = G.N.map(v => v / l);
        for (let k = 0; k < 3; k++)
          for (const j of kante.get(name(x.t[k], x.t[(k + 1) % 3]))) {
            if (zu[j] >= 0) continue;
            const y = T[j],
              cos = y.n[0] * G.n[0] + y.n[1] * G.n[1] + y.n[2] * G.n[2],
              ab = Math.max(...y.t.map(p => Math.abs(minus(P3[p], G.o).reduce((s, v, q) => s + v * G.n[q], 0))));
            if (ab < EBEN && cos > 0.94) ((zu[j] = nr), reihe.push(j));
          }
      }
      out.push(G);
    }
    // what each face is like
    for (const G of out) {
      const z = G.dreiecke.flat().map(p => P3[p][2]);
      G.unten = Math.min(...z);
      G.oben = Math.max(...z);
      G.neigung = Math.acos(Math.min(1, G.n[2])) * GRAD;
      G.fall = (Math.atan2(G.n[0], G.n[1]) * GRAD + 360) % 360; // it falls towards there
    }
    return out;
  }
  // a face that lies under others all over
  function verdeckt(e, alle, P3) {
    const hoeher = alle.filter(o => o !== e && o.oben > e.unten + 0.1),
      z = (t, x, y) => {
        const [a, b, c] = t.map(i => P3[i]),
          n = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]),
          u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / n,
          v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / n;
        return u >= 0 && v >= 0 && u + v <= 1 ? a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]) : -1e9;
      };
    return e.dreiecke.every(t =>
      [[1, 1, 1], [8, 1, 1], [1, 8, 1], [1, 1, 8]].every(w => {
        const [x, y] = [0, 1].map(k => t.reduce((s, i, j) => s + P3[i][k] * w[j], 0) / (w[0] + w[1] + w[2])),
          hier = z(t, x, y);
        return hoeher.some(o => o.dreiecke.some(d => z(d, x, y) > hier + 0.1));
      })
    ); // prettier-ignore
  }
  const zwischen = (a, b) => Math.abs(((a - b + 540) % 360) - 180); // the angle between two headings

  // what kind of roof the faces make. → { dach, az, traufe, first, neigung }
  function dachart(E) {
    const summe = L => L.reduce((s, e) => s + e.plan, 0),
      ganz = summe(E),
      schraeg = E.filter(e => e.neigung >= 6),
      mittel = (L, f) => L.reduce((s, e) => s + f(e) * e.plan, 0) / (summe(L) || 1),
      flachE = E.filter(e => e.neigung < 6).sort((a, b) => b.plan - a.plan);
    if (summe(schraeg) < 0.35 * ganz) {
      const h = mittel(
        flachE.filter(e => e.plan > 0.3 * flachE[0].plan),
        e => (e.unten + e.oben) / 2
      );
      return { dach: 'flach', az: 0, traufe: h, first: Math.max(h, flachE[0].oben), neigung: 0 };
    }
    // the slopes by the direction they fall
    const R = [];
    for (const e of schraeg.slice().sort((a, b) => b.plan - a.plan)) {
      const r = R.find(q => zwischen(q.fall, e.fall) < 24);
      if (r) (r.E.push(e), (r.plan += e.plan));
      else R.push({ fall: e.fall, E: [e], plan: e.plan });
    }
    R.sort((a, b) => b.plan - a.plan);
    const eins = R[0],
      hoch = Math.max(...schraeg.map(e => e.oben)),
      zwei = R.find(r => r !== eins && zwischen(r.fall, eins.fall) > 156),
      alle = summe(schraeg),
      // (an edge has two ends: a point alone is none, in however many triangles it stands)
      teilt = (a, b) =>
        a.E.some(e => b.E.some(f => [...new Set(e.dreiecke.flat())].filter(p => f.dreiecke.some(t => t.includes(p))).length > 1)); // prettier-ignore
    const neigung = Math.round(mittel(eins.E, e => e.neigung));
    if (!zwei || zwei.plan < 0.12 * eins.plan) {
      if (eins.plan > 0.62 * alle)
        return {
          dach: 'pult',
          az: (eins.fall + 270) % 360,
          traufe: mittel(eins.E, e => e.unten),
          first: hoch,
          neigung,
        };
      return { dach: 'unbekannt', az: (eins.fall + 90) % 180, traufe: mittel(schraeg, e => e.unten), first: hoch, neigung }; // prettier-ignore
    }
    const haupt = [...eins.E, ...zwei.E],
      gross = haupt.filter(e => e.plan > 0.12 * eins.plan),
      // the ridge's own direction: both slopes speak
      az = (((eins.fall + (((zwei.fall - eins.fall + 540) % 360) - 180 + 180) / 2 + 90) % 180) + 180) % 180,
      ridge = ((zwei.fall - eins.fall + 360) % 360) - 180, // how far the two are from opposite
      achse = (eins.fall + ridge / 2 + 90 + 360) % 180,
      traufe = mittel(gross, e => e.unten),
      // the ridge: how long both main slopes stay at the top
      spitzen = new Set(haupt.flatMap(e => (e.oben > hoch - 0.35 ? e.dreiecke.flat() : []))),
      R0 = { az: Number.isFinite(achse) ? achse : az, traufe, first: hoch, neigung, spitzen };
    // many small directions: a round or many-sided spire
    if (R.length >= 6 && eins.plan < 0.3 * alle) return { ...R0, dach: 'zelt' };
    // a steep lower and a flatter upper slope on both sides
    const knick = r => {
      const s = r.E.filter(e => e.plan > 0.04 * eins.plan).sort((a, b) => a.unten - b.unten);
      return (
        s.length > 1 && s[0].neigung > 48 && s.some(e => e.neigung < s[0].neigung - 14 && e.unten > s[0].oben - 0.6)
      );
    };
    if (knick(eins) && knick(zwei)) return { ...R0, dach: 'mansard', traufe: Math.min(...gross.map(e => e.unten)) };
    const quer = R.filter(r => zwischen(r.fall, eins.fall) > 60 && zwischen(r.fall, eins.fall) < 120 && r.plan > 0.02 * eins.plan); // prettier-ignore
    if (quer.length >= 2 && !teilt(quer[0], quer[1])) {
      const tief = mittel(quer.slice(0, 2).flatMap(r => r.E), e => e.unten); // prettier-ignore
      if (tief > traufe + 0.2 * (hoch - traufe)) return { ...R0, dach: 'krueppelwalm' };
      return { ...R0, dach: 'walm' };
    }
    return { ...R0, dach: 'sattel' };
  }

  // What one sees of the triangles from above. In their plan a side with a triangle to its left and one to its right lies inside; the others are cut where they cross, and those
  // pieces with roof on one side only are the edge. → pairs of point numbers. N: triangles as point numbers, S: the collection the points come from
  function saum(N, S) {
    const P = S.P,
      seiten = new Map(),
      quer = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]);
    for (const w of N)
      for (let k = 0; k < 3; k++) {
        let [a, b] = [w[k], w[(k + 1) % 3]];
        if (a > b) [a, b] = [b, a];
        const s = seiten.get(a + ' ' + b) || [a, b, false, false];
        s[quer(a, b, w[(k + 2) % 3]) > 0 ? 2 : 3] = true;
        seiten.set(a + ' ' + b, s);
      }
    const K = [...seiten.values()].filter(s => !(s[2] && s[3])).map(s => ({ a: s[0], b: s[1], auf: [] })),
      punkte = [...new Set(K.flatMap(k => [k.a, k.b]))];
    for (const k of K) {
      const A = P[k.a],
        B = P[k.b],
        d = [B[0] - A[0], B[1] - A[1]],
        l2 = d[0] ** 2 + d[1] ** 2;
      k.box = [Math.min(A[0], B[0]), Math.max(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[1], B[1])];
      for (const c of punkte) {
        if (c === k.a || c === k.b) continue;
        const t = ((P[c][0] - A[0]) * d[0] + (P[c][1] - A[1]) * d[1]) / l2;
        if (t > 0 && t < 1 && Math.hypot(A[0] + d[0] * t - P[c][0], A[1] + d[1] * t - P[c][1]) < NAH / 2)
          k.auf.push([t, c]);
      }
    }
    K.forEach((k, i) => {
      for (let j = i + 1; j < K.length; j++) {
        const m = K[j];
        if (k.box[0] > m.box[1] || k.box[1] < m.box[0] || k.box[2] > m.box[3] || k.box[3] < m.box[2]) continue;
        const [A, B, C, D] = [P[k.a], P[k.b], P[m.a], P[m.b]],
          u = [B[0] - A[0], B[1] - A[1]],
          v = [D[0] - C[0], D[1] - C[1]],
          n = u[0] * v[1] - u[1] * v[0];
        if (Math.abs(n) < 1e-9) continue;
        const s = ((C[0] - A[0]) * v[1] - (C[1] - A[1]) * v[0]) / n,
          t = ((C[0] - A[0]) * u[1] - (C[1] - A[1]) * u[0]) / n;
        if (s <= 0 || s >= 1 || t <= 0 || t >= 1) continue;
        const c = S.nimm([A[0] + u[0] * s, A[1] + u[1] * s]);
        if (c !== k.a && c !== k.b) k.auf.push([s, c]);
        if (c !== m.a && c !== m.b) m.auf.push([t, c]);
      }
    });
    const da = (x, y) =>
        N.some(w => {
          const [a, b, c] = w.map(i => P[i]),
            s = (p, q) => (q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1]),
            [d, e, f] = [s(a, b), s(b, c), s(c, a)];
          return (d >= 0 && e >= 0 && f >= 0) || (d <= 0 && e <= 0 && f <= 0);
        }),
      out = new Map();
    for (const k of K) {
      let v = k.a;
      for (const [, c] of [...k.auf.sort((p, q) => p[0] - q[0]), [1, k.b]]) {
        if (c === v) continue;
        const l = Math.hypot(P[c][0] - P[v][0], P[c][1] - P[v][1]),
          m = [(P[c][0] + P[v][0]) / 2, (P[c][1] + P[v][1]) / 2],
          n = [(P[v][1] - P[c][1]) / l, (P[c][0] - P[v][0]) / l],
          // (a crack of a hand's breadth between two parts is none)
          neben = s => [0.25 * NAH, 0.9 * NAH, 2 * NAH].some(w => da(m[0] + s * w * n[0], m[1] + s * w * n[1]));
        if (neben(1) !== neben(-1)) out.set(v < c ? v + ' ' + c : c + ' ' + v, [v, c]);
        v = c;
      }
    }
    // where the roof is all splinters an end may stay loose: joined to the next one
    const grad = new Map();
    for (const e of out.values()) for (const i of e) grad.set(i, (grad.get(i) || 0) + 1);
    const lose = [...grad].filter(g => g[1] % 2).map(g => g[0]);
    while (lose.length > 1) {
      let best = [2];
      for (let i = 0; i < lose.length; i++)
        for (let j = i + 1; j < lose.length; j++) {
          const d = Math.hypot(P[lose[i]][0] - P[lose[j]][0], P[lose[i]][1] - P[lose[j]][1]);
          if (d < best[0]) best = [d, i, j];
        }
      if (best.length < 3) break;
      const [b] = lose.splice(best[2], 1),
        [c] = lose.splice(best[1], 1),
        name = b < c ? b + ' ' + c : c + ' ' + b;
      if (!out.delete(name)) out.set(name, [b, c]);
    }
    return [...out.values()];
  }
  // rings → the pieces they bound: [{ ringe: [outline, court …], a: m² }], the largest first
  function stuecke(ringe, P) {
    const L = (ringe || [])
        .map(R => ({ R, F: R.map(i => P[i]) }))
        .map(r => ({ ...r, a: Math.abs(inhalt(r.F)) }))
        .filter(r => r.a > 0.3)
        .sort((a, b) => b.a - a.a),
      aussen = [];
    for (const r of L) {
      const [p, q] = r.F,
        um = L.filter(o => o.a > r.a && drin(o.F, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
      if (um.length % 2) {
        const o = aussen.filter(x => um.includes(x.r)).pop();
        if (o) (o.ringe.push(r.R), (o.a -= r.a));
      } else aussen.push({ r, ringe: [r.R], a: r.a });
    }
    return aussen.map(({ ringe, a }) => ({ ringe, a }));
  }

  const form = (dach, wand) => formen(dach, wand)[0] || null;
  function formen(dach, wand) {
    let boden = 1e9;
    for (const t of [...dach, ...wand]) for (const p of t) boden = Math.min(boden, p[2]);
    // A roof as low as the ground is none: courts and passages are told so. What looks down is the underside of a part that sticks out
    const eben = t => ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2,
      summe = L => L.reduce((s, t) => s + Math.abs(eben(t)), 0);
    dach = dach.filter(t => Math.abs(eben(t)) > 0.002 && Math.max(t[0][2], t[1][2], t[2][2]) > boden + 0.5);
    const rauf = dach.filter(t => eben(t) > 0);
    if (summe(rauf) > 0.5 * summe(dach)) dach = rauf;
    const ganz = summe(dach);
    if (ganz < 0.5) return [];
    // plan first, then the heights over each place
    const S = sammler(NAH, 2),
      nr = t => t.map(p => S.nimm(p)),
      dachP = dach.map(nr),
      P = S.P,
      unten = wand.flatMap(t => {
        const w = nr(t),
          L = [];
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3;
          if (t[k][2] < boden + 0.15 && t[j][2] < boden + 0.15 && w[k] !== w[j]) L.push([w[k], w[j]]);
        }
        return L;
      }),
      // the edge as the feet of the walls tell it, or the roof when it lies in one layer, or – part above part – what one sees from above
      passt = T => T.length && Math.abs(T.reduce((s, t) => s + t.a, 0) - ganz) < 0.04 * ganz + 0.3;
    let T = stuecke(umrisse(unten, P), P),
      schichten = false;
    if (!passt(T)) {
      const wege = [
        () => umrisse(dachP.flatMap(w => [[w[0], w[1]], [w[1], w[2]], [w[2], w[0]]]), P), // prettier-ignore
        () => {
          const N = dachP.filter(w => w[0] !== w[1] && w[1] !== w[2] && w[2] !== w[0]);
          return umrisse(saum(N, S), P);
        },
      ];
      const D = stuecke(wege[0](), P);
      if (passt(D)) T = D;
      else {
        const O = stuecke(wege[1](), P);
        schichten = O.length > 0;
        T = schichten ? O : T.length ? T : D;
      }
    }
    if (!T.length) return [];
    richte(P, T.flatMap(t => t.ringe)); // prettier-ignore
    const F = T.map(t => t.ringe.map(R => R.map(i => P[i])));
    return T.flatMap((t, k) => {
      if (k && t.a < 2) return [];
      // the triangles over this piece
      const hier = dach
        .map((d, i) => i)
        .filter(i => {
          if (T.length === 1) return true;
          const w = dachP[i],
            m = [0, 1].map(j => (P[w[0]][j] + P[w[1]][j] + P[w[2]][j]) / 3);
          return drin(F[k][0], ...m) && !F[k].slice(1).some(l => drin(l, ...m));
        });
      const f = eins(t, hier.map(i => dach[i]), hier.map(i => dachP[i]), P, boden, schichten); // prettier-ignore
      return f ? [f] : [];
    });
  }
  // one piece: U its rings, dach its triangles, dachP the same as point numbers in the plan P
  function eins(U, dach, dachP, P, boden, schichten) {
    // the roof's corners: the place in plan and the height there
    const S3 = sammler(NAH, 3),
      tri = dach
        .map((t, i) => t.map((p, k) => S3.nimm([P[dachP[i][k]][0], P[dachP[i][k]][1], p[2] - boden])))
        .filter(t => t[0] !== t[1] && t[1] !== t[2] && t[2] !== t[0]),
      alle = ebenen(tri, S3.P),
      E = schichten ? alle.filter(e => !verdeckt(e, alle, S3.P)) : alle;
    if (!E.length) return null;
    const flaechen = [];
    for (const e of E) {
      const R = umrisse(
        e.dreiecke.flatMap(t => [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]), // prettier-ignore
        S3.P
      );
      const zug = R && R.length === 1 && R[0];
      const L = zug ? [zug] : e.dreiecke; // (a face with a hole stays in its triangles)
      for (const r of L) {
        let F = gerade(r.map(i => S3.P[i]), 0.04); // prettier-ignore
        if (inhalt(F) < 0) F = F.reverse();
        if (Math.abs(inhalt(F)) > 0.02) flaechen.push(F.map(p => p.map(r2)));
      }
    }
    const grund = U.ringe.map((R, k) => {
      const F = gerade(R.map(i => P[i]), 0.05); // prettier-ignore
      return inhalt(F) > 0 === !k ? F : F.reverse();
    });
    const D = dachart(E),
      halb = D.traufe + 0.5 * (D.first - D.traufe);
    // a gable climbs to the top at its ends, a hip nowhere: its eaves run all around the house
    if (/^(sattel|krueppelwalm)$/.test(D.dach) && !flaechen.flat().some(p => p[2] > halb && Math.abs(GBFORM.abstand(grund[0], p[0], p[1])) < 0.3)) D.dach = 'walm'; // prettier-ignore
    if (D.dach === 'walm') {
      // no ridge to speak of: a tent
      const top = [...D.spitzen].map(i => S3.P[i]).filter(p => p[2] > D.first - 0.35),
        K = kasten(top),
        B = kasten(grund[0]);
      if (Math.hypot(K[1] - K[0], K[3] - K[2]) < 0.14 * Math.hypot(B[1] - B[0], B[3] - B[2])) D.dach = 'zelt';
    }
    delete D.spitzen;
    // a dome or a spire of many faces: only the lowest ring of them meets the wall
    if (D.dach === 'zelt' && E.length > 6) {
      const Z = U.ringe[0].map(i => Math.min(...S3.P.filter(q => Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) < NAH).map(q => q[2]))).filter(z => z < 1e9); // prettier-ignore
      if (Z.length) D.traufe = Z.reduce((s, z) => s + z, 0) / Z.length;
    }
    const o = {
      grundriss: grund[0].map(p => [r2(p[0]), r2(p[1])]),
      traufe: r2(D.traufe),
      first: r2(Math.max(D.first, D.traufe)),
      dach: D.dach,
      az: Math.round(D.az * 10) / 10,
      neigung: D.neigung,
      flaechen,
    };
    if (grund.length > 1) o.loecher = grund.slice(1).map(R => R.map(p => [r2(p[0]), r2(p[1])]));
    return o;
  }

  // ================ what a building is for ================
  // the official lists (ALKIS) in a few plain words: the longest beginning of the number counts. 31001 are the buildings; the others are structures that the 3D model has,
  // too, always with walls down to the ground. null: nothing one would call a house (walls, bridges, weirs)
  const ZWECK = {
    31001: { 1: 'wohnhaus', 102: 'wohnheim', 122: 'bauernhaus', 1223: 'forsthaus', 13: 'ferienhaus', 1310: 'gartenhaus', 1313: 'gartenhaus',
      2: 'gewerbe', 202: 'buero', 203: 'buero', 204: 'buero', 205: 'laden', 207: 'gasthaus', 208: 'gasthaus', 209: 'oeffentlich', 21: 'halle', 212: 'werkstatt', 213: 'tankstelle', 216: 'buero',
      221: 'muehle', 23: 'wohnhaus', 24: 'technik', 2422: 'halle', 2431: 'halle', 2441: 'halle', 2444: 'schuppen', 246: 'garage', 2461: 'parkhaus', 2462: 'parkhaus', 2464: 'halle',
      25: 'technik', 26: 'technik', 27: 'scheune', 2723: 'schuppen', 2724: 'stall', 2727: 'stall', 2728: 'halle', 273: 'huette', 274: 'gewaechshaus',
      3: 'oeffentlich', 302: 'schule', 3031: 'schloss', 3038: 'burg', 304: 'kirche', 3043: 'kapelle', 3044: 'oeffentlich', 305: 'klinik', 3065: 'kindergarten', 3072: 'feuerwehr', 308: 'kapelle',
      309: 'bahnhof', 3211: 'sporthalle', 322: 'schwimmbad', 3264: 'stall', 3272: 'gewaechshaus', 3273: 'gewaechshaus', 3281: 'huette' },
    51001: { 1: 'turm', 9: 'turm' },
    51002: { 1: 'technik', 1290: 'schornstein' },
    51003: { 1: 'silo', 9: 'silo' },
    51006: { 1: null, 143: 'tribuene' },
    51009: { 1: null, 1610: 'ueberdachung', 1611: 'carport' },
  }; // prettier-ignore
  const WORTE = [
    [/gew(ä|ae)chshaus|treibhaus/, 'gewaechshaus'],
    [/tiefgarage|parkhaus|parkdeck/, 'parkhaus'],
    [/garage|carport/, 'garage'],
    [/gartenhaus|laube/, 'gartenhaus'],
    [/schuppen|abstell|nebengeb(ä|ae)ude/, 'schuppen'],
    [/scheune|landwirtschaftliches betriebs|betriebsgeb(ä|ae)ude/, 'scheune'],
    [/stall/, 'stall'],
    [/kirche|dom|kloster|gotteshaus/, 'kirche'],
    [/kapelle/, 'kapelle'],
    [/schule|bildung|universit|hochschul/, 'schule'],
    [/kindergarten|kinderkrippe|kindertag/, 'kindergarten'],
    [/schloss|schloß|palais/, 'schloss'],
    [/burg|festung/, 'burg'],
    [/ferienhaus|wochenend/, 'ferienhaus'],
    [/bauernhaus|wohn- und betriebs/, 'bauernhaus'],
    [/wohn/, 'wohnhaus'],
    [/halle|lager|fabrik|industrie/, 'halle'],
    [/werkstatt/, 'werkstatt'],
    [/gast|hotel|restaurant/, 'gasthaus'],
    [/turm/, 'turm'],
    [/verwaltung|museum|theater|rathaus|(ö|oe)ffentlich/, 'oeffentlich'],
    [/b(ü|ue)ro|gewerbe|handel|gesch(ä|ae)ft/, 'gewerbe'],
    [/trafo|umspann|pump|versorgung/, 'technik'],
  ];
  function funktion(v) {
    const s = String(v ?? '').trim(),
      [, art = '31001', nr] = /^(?:(\d{5})_)?(\d{4})$/.exec(s) || [];
    if (nr) {
      const L = ZWECK[art];
      if (!L) return null;
      for (let k = nr; k; k = k.slice(0, -1)) if (L[k] !== undefined) return L[k];
      return '';
    }
    const w = WORTE.find(q => q[0].test(s.toLowerCase()));
    return w ? w[1] : '';
  }
  // ================ the other way round: the faces of a roof out of its kind ================
  // for a house on four corners that came without its flaechen (umgebung). null: its kind does not tell them
  function dachflaechen(h) {
    if (h.flaechen) return h.flaechen;
    const G = h.grundriss;
    if (h.dach === 'flach') return h.loecher ? null : [G.map(p => [p[0], p[1], h.first])];
    if (G.length !== 4 || h.loecher || h.az === undefined || !['pult', 'sattel', 'walm', 'zelt'].includes(h.dach)) return null; // prettier-ignore
    const w = h.az / GRAD,
      u = [Math.sin(w), Math.cos(w)], // along the ridge
      v = [Math.cos(w), -Math.sin(w)], // to its right
      m = [0, 1].map(k => (G[0][k] + G[1][k] + G[2][k] + G[3][k]) / 4),
      // each corner by where it lies: in front or behind along the ridge, to the right or the left of it
      ecke = (a, b) => G.reduce((x, p) => (wert(p, a, b) > wert(x, a, b) ? p : x)),
      wert = (p, a, b) => a * ((p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1]) + b * ((p[0] - m[0]) * v[0] + (p[1] - m[1]) * v[1]), // prettier-ignore
      [vr, hr, hl, vl] = [ecke(1, 1), ecke(-1, 1), ecke(-1, -1), ecke(1, -1)];
    if (new Set([vr, hr, hl, vl]).size < 4) return null;
    const t = p => [p[0], p[1], h.traufe],
      o = p => [p[0], p[1], h.first],
      halb = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    if (h.dach === 'pult') return [[t(hr), t(vr), o(vl), o(hl)]];
    const vorn = halb(vr, vl),
      hinten = halb(hr, hl),
      lang = Math.hypot(vorn[0] - hinten[0], vorn[1] - hinten[1]),
      tief = Math.hypot(vr[0] - vl[0], vr[1] - vl[1]),
      k = h.dach === 'sattel' ? 0 : h.dach === 'zelt' ? 0.5 : Math.min(0.5, tief / 2 / lang),
      a = o(halb(vorn, hinten, k)),
      b = o(halb(hinten, vorn, k)),
      seiten =
        k > 0.499
          ? [[t(hr), t(vr), a], [t(vl), t(hl), a]]
          : [[t(hr), t(vr), a, b], [t(vl), t(hl), b, a]]; // prettier-ignore
    if (k) seiten.push([t(vr), t(vl), a], [t(hl), t(hr), k > 0.499 ? a : b]);
    return seiten;
  }
  // does its kind tell the roof as well as the faces do (to half a metre)?
  function einfach(h) {
    if (!h.flaechen) return true;
    const F = dachflaechen({ ...h, flaechen: undefined });
    if (!F || F.length !== h.flaechen.length) return false;
    const P = F.flat();
    return h.flaechen.flat().every(p => P.some(q => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.5));
  }

  // ================ what was never measured ================
  // Without data the surveyors put up a box: of 9 m in Baden-Württemberg and Bavaria (https://bayernlabs.bayern.de/mam/ldbv/dateien/lod2_kundeninformation.pdf), of 3 m in Saxony, Berlin and
  // Thuringia (47, 14 and 14 of the 106 found in 143 quarters), everywhere for what is under 25 m². Flat houses of three storeys and bungalows are as high: a box has its height to the
  // centimetre, and no roof around is nearly as high (rund: the other houses). And the top of a canopy that is higher than any canopy is the roof of the house above it, which the laser hit instead.
  // A dwelling whose roof is lower than a door was a building site when they measured: nine of ten such stand there by now, up to 16 m high (Potsdam, Chemnitz, Berlin)
  const ohneDach = ({ flaechen, traufe, first, neigung, az, ...o }) => o, // eslint-disable-line no-unused-vars
    unvermessen = h => ({ ...ohneDach(h), dach: 'unbekannt', hoeheGeschaetzt: true, dachGeschaetzt: true });
  function ehrlich(h, zweck, rund = []) {
    const a = Math.abs(inhalt(h.grundriss)),
      { first } = h,
      kiste = z => Math.abs(first - z) < 0.006;
    if (/^(ueberdachung|carport)$/.test(zweck) && a < 40 && first > 4) return { ...ohneDach(h), dach: 'flach', az: 0, traufe: 2.6, first: 2.6, hoeheGeschaetzt: true }; // prettier-ignore
    if (a >= 40 && first < 1.9 && /^(haus|(wohn|ferien|bauern|forst)haus|wohnheim|buero)$/.test(zweck || nachGroesse(a, first))) return unvermessen(h); // prettier-ignore
    if (h.dach !== 'flach' || !(kiste(3) || (kiste(9) && a >= 25))) return h;
    const nah = q => q !== h && q.dach === 'flach' && !(Math.abs(q.first - first) < 0.006) && Math.abs(q.first - first) < 0.35; // prettier-ignore
    if (a >= 25 && rund.filter(nah).length > 2) return h;
    return kiste(3) && (a < 40 || /garage|carport|ueberdachung|schuppen|gartenhaus|stall|technik/.test(zweck || nachGroesse(a, first))) // prettier-ignore
      ? { ...h, hoeheGeschaetzt: true, dachGeschaetzt: true }
      : unvermessen(h);
  }
  // what it is for when nobody says: by its size
  const nachGroesse = (a, hoch) => (a < 14 ? 'schuppen' : a < 60 && hoch < 4.2 ? 'garage' : 'haus');

  // ================ the whole ================
  // one tile's triangles, sorted by building; N: what its points count from, q: [w, e, s, n], both in Web Mercator; only what touches q
  function sortiere(K, N, ort, q, nach) {
    const { pos, index, batch, tafel, mitte } = K,
      spalte = n => tafel[Object.keys(tafel).find(k => k.toLowerCase().replace(/[^a-z]/g, '') === n)] || [],
      kennung = spalte('gmlid'),
      zweck = spalte('gebaeudefunktion'),
      seite = spalte('surface'),
      punkt = new Map(),
      // (glTF: y up, z south)
      welt = i => [N[0] + mitte[0] + pos[3 * i], N[1] + mitte[1] - pos[3 * i + 2], (N[2] + mitte[2] + pos[3 * i + 1]) / HOCH]; // prettier-ignore
    const meter = i => {
      let p = punkt.get(i);
      if (!p) {
        const [e, n, h] = welt(i),
          [lon, lat] = GRUNDGEO.mercGrad(e, n);
        punkt.set(i, (p = [...GRUNDGEO.meter(ort, lon, lat), h]));
      }
      return p;
    };
    // which buildings touch the square
    const da = new Set();
    for (let i = 0; i < batch.length; i++) {
      const [e, n] = welt(i);
      if (e >= q[0] && e <= q[1] && n >= q[2] && n <= q[3]) da.add(kennung[batch[i]] ?? batch[i]);
    }
    for (let i = 0; i + 2 < index.length; i += 3) {
      const b = batch[index[i]],
        id = kennung[b] ?? b,
        s = String(seite[b] ?? '').toLowerCase();
      if (!da.has(id) || s === 'bridge') continue;
      if (!nach.has(id)) nach.set(id, { kennung: String(id), dach: [], wand: [], zweck: '' });
      const H = nach.get(id),
        t = [meter(index[i]), meter(index[i + 1]), meter(index[i + 2])];
      H.zweck = H.zweck || zweck[b] || '';
      if (s === 'roof') H.dach.push(t);
      else if (s === 'wall') H.wand.push(t);
      else {
        // not told: what stands upright is a wall
        const n = kreuz(minus(t[1], t[0]), minus(t[2], t[0]));
        (Math.abs(n[2]) > 0.05 * Math.hypot(...n) ? H.dach : H.wand).push(t);
      }
    }
  }
  async function hole({ ort }, { netz, radius = 120, meldung = () => {}, stand } = {}) {
    const hinweise = [],
      leer = () => ({ haeuser: [], quelle: null, hinweise: [T('Die amtlichen Häuser waren gerade nicht zu bekommen. Du kannst sie später noch einmal laden oder selbst zeichnen.')] }); // prettier-ignore
    const [e, n] = GRUNDGEO.merc(ort.lon, ort.lat),
      r = radius * GRUNDGEO.streckung(ort.lat),
      q = [e - r, e + r, n - r, n + r];
    let K;
    try {
      meldung(T('Häuser suchen'), 0.1);
      K = await suche(netz, WURZEL, q);
    } catch (f) {
      if (f.art === 'abbruch') throw f;
      return leer();
    }
    const nach = new Map();
    let fertig = 0,
      schlecht = 0;
    await Promise.all(
      K.map(async k => {
        try {
          const b = await netz.hole(k.url, 'bytes', { zeit: 40000 });
          if (b) sortiere(b3dm(b), k.null, ort, q, nach);
        } catch (f) {
          if (f.art === 'abbruch') throw f;
          schlecht++;
        }
        meldung(T('Häuser laden'), 0.2 + (0.7 * ++fertig) / K.length);
      })
    );
    if (schlecht && schlecht === K.length) return leer();
    if (schlecht) hinweise.push(T('Ein Teil der Häuser fehlt noch, weil der Dienst nicht alles geliefert hat.'));
    const teile = [];
    for (const { zweck, dach, wand, kennung } of nach.values()) {
      const w = funktion(zweck);
      if (w === null) continue;
      for (const f of formen(dach, wand)) {
        if (Math.abs(inhalt(f.grundriss)) < 1 || f.first < 0.8) continue;
        teile.push({ f, w, kennung, x: f.grundriss[0][0], y: f.grundriss[0][1] });
      }
    }
    const rund = t => (t.f.dach === 'flach' ? teile.filter(q => q !== t && Math.hypot(q.x - t.x, q.y - t.y) < 60).map(q => q.f) : []), // prettier-ignore
      haeuser = teile.map(t => ({
        typ: 'haus',
        ...ehrlich(t.f, t.w, rund(t)),
        ...(t.w ? { funktion: t.w } : { funktion: nachGroesse(Math.abs(inhalt(t.f.grundriss)), t.f.first), funktionGeschaetzt: true }), // prettier-ignore
        kennung: t.kennung,
        quelle: 'lod2',
        sicher: 0.95,
      }));
    haeuser.sort((a, b) => (a.kennung < b.kennung ? -1 : 1));
    const jahr = String(stand || new Date().getFullYear()).slice(0, 4);
    return { haeuser, quelle: haeuser.length ? { ...QUELLE, von: `${QUELLE.von} ${jahr} (Daten verändert)`, stand: jahr } : null, hinweise }; // prettier-ignore
  }
  return {
    hole,
    suche,
    b3dm,
    form,
    formen,
    funktion,
    nachGroesse,
    ehrlich,
    unvermessen,
    einfach,
    dachflaechen,
    WURZEL,
  };
})();

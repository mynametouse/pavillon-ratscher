// ===================== planer: Mapbox vector tiles, read and written (MVT, pure, imports nothing) =====================
// The files (.pbf) vector maps come in, after the open specification 2.1 (github.com/mapbox/vector-tile-spec): protobuf messages, taken apart by hand.
//   MVT.lies(bytes, nur) → { [layer]: { umfang, dinge: [{ art: 'punkt' | 'linie' | 'flaeche', geo, werte: { … }, id? } …] } }      umfang: units along an edge, mostly 4096
//       geo of a punkt: [[x, y] …]    of a linie: [[[x, y] …] …]    of a flaeche: [{ aussen: ring, loecher: [ring …] } …], ring = [[x, y] …], its first point not repeated
//       nur: only these layers, a list of names or name → true; the others are stepped over unread          throws an Error on broken or cut off bytes
//   MVT.auf(bytes) → Promise of the plain bytes: gzip is unpacked, anything else given back (a browser has unpacked it already where the server said so)
//   MVT.schreib({ [layer]: { umfang, dinge } }) → bytes: small sample tiles for tests, from what lies gives. Points are rounded to whole units, rings turned the way they
//       have to run. A number finds its type by itself, { float: 1.2 } asks for one (float, double, int, uint, sint)
// Pitfalls: y runs DOWN. Tiles overlap: points below 0 and beyond umfang are normal, and what lies there comes with the neighbour once more. Outline or hole is told by the sign of
// a ring's area; where a tile turns all of them round, the first ring of a thing is still an outline. Lines of one point and rings without area are left out. A float comes with its
// noise (1.2 → 1.2000000476837158). Whole numbers are exact up to 2^53.
export const MVT = (() => {
  const ART = ['', 'punkt', 'linie', 'flaeche'],
    W = 2 ** 32,
    kaputt = was => new Error('Vektorkachel unlesbar: ' + was);
  // twice the area as the specification counts it (outlines positive), measured from the ring's own corner: far from the origin the digits would not do
  function drehsinn(R) {
    let s = 0;
    for (let i = 2; i < R.length; i++)
      s += (R[i - 1][0] - R[0][0]) * (R[i][1] - R[0][1]) - (R[i][0] - R[0][0]) * (R[i - 1][1] - R[0][1]);
    return Math.sign(s);
  }
  const gleich = (a, b) => a[0] === b[0] && a[1] === b[1];

  // ---------------- reading ----------------
  function lies(b, nur) {
    const sicht = new DataView(b.buffer, b.byteOffset, b.byteLength),
      worte = new TextDecoder(),
      will = !nur ? () => true : typeof nur === 'function' ? nur : n => nur.includes(n),
      text = (von, bis) => worte.decode(b.subarray(von, bis)),
      aus = {};
    let p = 0, // the next byte
      hi = 0; // a number has up to 64 bits: varint() gives the lower 32, the upper ones are here
    function varint(ende) {
      let lo = 0;
      hi = 0;
      for (let s = 0; s < 70; s += 7) {
        if (p >= ende) throw kaputt('abgeschnitten');
        const c = b[p++],
          v = c & 127;
        if (s < 32) lo |= v << s;
        if (s > 27) hi |= s < 32 ? v >> (32 - s) : v << (s - 32);
        if (c < 128) {
          hi >>>= 0;
          return lo >>> 0;
        }
      }
      throw kaputt('Zahl ohne Ende');
    }
    // the fields of the message from p to ende: f(tag, its number) or f(tag, start, end of its bytes). The tag is field · 8 + wire type; what f does not know is stepped over; false: enough
    function felder(ende, f) {
      while (p < ende) {
        const t = varint(ende),
          w = t & 7;
        if (hi || t < 8) throw kaputt('Feld 0');
        if (w === 0) {
          if (f(t, varint(ende)) === false) return;
          continue;
        }
        const n = w === 2 ? varint(ende) : w === 1 ? 8 : w === 5 ? 4 : -1,
          z = p + n;
        if (n < 0 || hi || z > ende) throw kaputt('abgeschnitten');
        if (f(t, p, z) === false) return;
        p = z;
      }
    }
    function wert([von, bis]) {
      let x;
      p = von;
      felder(bis, (t, v, z) => {
        if (t === 10) x = text(v, z);
        else if (t === 21) x = sicht.getFloat32(v, true);
        else if (t === 25) x = sicht.getFloat64(v, true);
        else if (t === 32) x = (hi | 0) * W + v;
        else if (t === 40) x = hi * W + v;
        else if (t === 48) x = v & 1 ? -(hi * W + v + 1) / 2 : (hi * W + v) / 2;
        else if (t === 56) x = v > 0;
      });
      return x;
    }
    function ding([von, bis], K, V) {
      const T = [],
        G = [],
        werte = {};
      let art = 0,
        id;
      p = von;
      felder(bis, (t, v, z) => {
        if (t === 8) id = hi * W + v;
        else if (t === 24) art = v;
        else if (t === 18) while (p < z) T.push(varint(z));
        else if (t === 34) while (p < z) G.push(varint(z));
        else if (t === 16)
          T.push(v); // (the same two, not packed)
        else if (t === 32) G.push(v);
      });
      for (let i = 0; i < T.length; i += 2) {
        if (!(T[i] < K.length && T[i + 1] < V.length)) throw kaputt('Eigenschaft');
        if (V[T[i + 1]] !== undefined) werte[K[T[i]]] = V[T[i + 1]];
      }
      const geo = formen(ART[art], zuege(G));
      return geo.length ? { art: ART[art], geo, werte, ...(id === undefined ? {} : { id }) } : null;
    }
    felder(b.length, (t, von, bis) => {
      if (t !== 26) return;
      const D = [],
        K = [],
        V = [];
      let name,
        umfang = 4096;
      felder(bis, (t, v, z) => {
        if (t === 10) return will((name = text(v, z))) ? undefined : false;
        if (t === 18) D.push([v, z]);
        else if (t === 26) K.push(text(v, z));
        else if (t === 34) V.push([v, z]);
        else if (t === 40) umfang = v;
      });
      if (name === undefined) throw kaputt('Ebene ohne Namen');
      if (!will(name)) return;
      if (!umfang) throw kaputt('Ebene ohne Umfang');
      const L = V.map(wert);
      aus[name] = { umfang, dinge: D.map(d => ding(d, K, L)).filter(Boolean) };
    });
    return aus;
  }
  // the commands of a geometry → its strokes, one for each MoveTo
  function zuege(G) {
    const Z = [],
      zz = v => (v >>> 1) ^ -(v & 1);
    let x = 0,
      y = 0;
    for (let i = 0; i < G.length;) {
      const c = G[i] & 7,
        n = G[i++] >>> 3,
        ende = i + 2 * n;
      if (c === 7 && n === 1) continue; // ClosePath
      if ((c !== 1 && c !== 2) || (c === 2 && !Z.length) || ende > G.length) throw kaputt('Geometrie');
      for (; i < ende; i += 2) {
        x += zz(G[i]);
        y += zz(G[i + 1]);
        if (c === 1) Z.push([[x, y]]);
        else Z[Z.length - 1].push([x, y]);
      }
    }
    return Z;
  }
  function formen(art, Z) {
    if (art === 'punkt') return Z.map(z => z[0]);
    if (art === 'linie') return Z.filter(z => z.length > 1);
    if (art !== 'flaeche') return [];
    const F = [];
    let aussen = 0;
    for (const R of Z) {
      if (R.length > 1 && gleich(R[0], R[R.length - 1])) R.pop();
      const s = drehsinn(R);
      if (!s) continue;
      aussen = aussen || s;
      if (s === aussen) F.push({ aussen: R, loecher: [] });
      else F[F.length - 1].loecher.push(R);
    }
    return F;
  }
  // (a tile cannot begin with these two: 1f would be a field of wire type 7)
  async function auf(bytes) {
    if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
    const strom = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(strom).arrayBuffer());
  }

  // ---------------- writing ----------------
  function schreib(ebenen) {
    const text = s => new TextEncoder().encode(s),
      zz = v => (v < 0 ? -2 * v - 1 : 2 * v),
      aus = [];
    function varint(B, v) {
      let h = Math.floor(v / W), // (a negative number: two's complement, all 64 bits)
        l = v - h * W;
      for (h >>>= 0; h || l > 127; h >>>= 7) {
        B.push((l & 127) | 128);
        l = ((l >>> 7) | (h << 25)) >>> 0;
      }
      B.push(l);
    }
    const feld = (B, tag, S) => {
      B.push(tag);
      varint(B, S.length);
      for (const c of S) B.push(c);
    };
    function wert(v) {
      const B = [],
        [typ, z] =
          typeof v === 'object'
            ? Object.entries(v)[0]
            : typeof v !== 'number'
              ? [typeof v, v]
              : [Number.isSafeInteger(v) ? (v < 0 ? 'int' : 'uint') : Math.fround(v) === v ? 'float' : 'double', v];
      if (typ === 'string') feld(B, 10, text(z));
      else if (typ === 'float' || typ === 'double') {
        const Z = typ === 'float' ? new Float32Array([z]) : new Float64Array([z]);
        B.push(typ === 'float' ? 21 : 25, ...new Uint8Array(Z.buffer)); // (little endian, as every machine we meet)
      } else {
        B.push({ int: 32, uint: 40, sint: 48, boolean: 56 }[typ]);
        varint(B, typ === 'sint' ? zz(z) : Number(z));
      }
      return B;
    }
    for (const [name, E] of Object.entries(ebenen)) {
      const L = [120, 2], // version 2
        K = new Map(),
        V = new Map(),
        nr = (M, k) => (M.has(k) ? 0 : M.set(k, M.size), M.get(k));
      feld(L, 10, text(name));
      for (const d of E.dinge) {
        const F = [],
          T = [],
          G = [];
        let x = 0,
          y = 0;
        const zug = (c, P) => {
          varint(G, P.length * 8 + c);
          for (const [a, b] of P) {
            varint(G, zz(a - x));
            varint(G, zz(b - y));
            x = a;
            y = b;
          }
        };
        const ganz = P => P.map(q => [Math.round(q[0]), Math.round(q[1])]);
        const linie = P => {
          const Q = P.filter((q, i) => !i || !gleich(q, P[i - 1]));
          zug(1, Q.slice(0, 1));
          zug(2, Q.slice(1));
        };
        if (d.id !== undefined) {
          F.push(8);
          varint(F, d.id);
        }
        for (const [k, v] of Object.entries(d.werte || {})) {
          varint(T, nr(K, k));
          varint(T, nr(V, wert(v).join()));
        }
        if (d.art === 'punkt') zug(1, ganz(d.geo));
        else if (d.art === 'linie') d.geo.forEach(P => linie(ganz(P)));
        else
          for (const f of d.geo)
            [f.aussen, ...(f.loecher || [])].forEach((R, i) => {
              const Q = ganz(R);
              linie(drehsinn(Q) === (i ? 1 : -1) ? Q.reverse() : Q);
              G.push(15);
            });
        feld(F, 18, T);
        F.push(24, ART.indexOf(d.art));
        feld(F, 34, G);
        feld(L, 18, F);
      }
      for (const k of K.keys()) feld(L, 26, text(k));
      for (const v of V.keys()) feld(L, 34, v.split(',').map(Number));
      L.push(40);
      varint(L, E.umfang || 4096);
      feld(aus, 26, L);
    }
    return Uint8Array.from(aus);
  }
  return { lies, auf, schreib };
})();

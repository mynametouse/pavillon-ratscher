// ===================== planer: where a photo was taken and which way it looks, as its file says (FOTOEXIF, pure, imports nothing) =====================
// A phone writes notes into every photo. gg/gg_tagebuch_rein.js (bilddaten) reads time and lens and leaves the place alone on purpose; here the place is what saves one from
// showing it by hand. It is read when the photo comes in and forgotten: what is kept of the photo is drawn anew, without notes, beside a camera in metres of the garden.
//   FOTOEXIF.lies(bytes: the beginning of the file, some hundred kB) → { lat, lon, genau (m) | null, hoehe (m above the sea) | null, richtung (0 north) | null, magnetisch } | null
export const FOTOEXIF = (() => {
  const GROESSE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };
  // JPEG, HEIC, PNG and WebP put a box of their own around the same block: found by the name before it and the head of the TIFF
  function kopf(B, i) {
    const le = B[i] === 0x49 && B[i + 1] === 0x49 && B[i + 2] === 42 && B[i + 3] === 0,
      be = B[i] === 0x4d && B[i + 1] === 0x4d && B[i + 2] === 0 && B[i + 3] === 42;
    return le || be;
  }
  function bloecke(B) {
    const L = [];
    for (let i = 0; i + 12 < B.length; i++) {
      if ((B[i] | 32) !== 0x65 || (B[i + 1] | 32) !== 0x78 || (B[i + 2] | 32) !== 0x69 || (B[i + 3] | 32) !== 0x66)
        continue; // „exif“
      for (const n of [6, 4, 8]) if (kopf(B, i + n)) L.push(i + n); // („Exif“ and two zeros, the chunk of a PNG, that of a WebP with its length)
    }
    return L;
  }
  function ort(B, o) {
    const D = new DataView(B.buffer, B.byteOffset, B.byteLength),
      le = B[o] === 0x49,
      da = (i, n) => i >= 0 && o + i + n <= B.length,
      u16 = i => (da(i, 2) ? D.getUint16(o + i, le) : 0),
      u32 = i => (da(i, 4) ? D.getUint32(o + i, le) : 0);
    // a sheet of notes: tag → where its values stand
    function blatt(i) {
      const n = u16(i),
        G = new Map();
      if (n > 500) return G;
      for (let q = 0; q < n; q++) {
        const e = i + 2 + q * 12,
          typ = u16(e + 2),
          anz = u32(e + 4);
        G.set(u16(e), { typ, anz, wo: (GROESSE[typ] || 0) * anz > 4 ? u32(e + 8) : e + 8 });
      }
      return G;
    }
    const zeiger = blatt(u32(4)).get(0x8825);
    if (!zeiger) return null;
    const G = blatt(u32(zeiger.wo)),
      zeichen = t => (G.has(t) && da(G.get(t).wo, 1) ? String.fromCharCode(B[o + G.get(t).wo]) : ''),
      bruch = (t, i = 0) => {
        const E = G.get(t);
        if (!E || E.typ !== 5 || i >= E.anz || !da(E.wo + i * 8, 8)) return null;
        const n = u32(E.wo + i * 8 + 4);
        return n ? u32(E.wo + i * 8) / n : null;
      },
      grad = (t, minus) => {
        const g = bruch(t);
        return g === null
          ? null
          : (g + (bruch(t, 1) || 0) / 60 + (bruch(t, 2) || 0) / 3600) * (zeichen(t - 1) === minus ? -1 : 1);
      },
      lat = grad(2, 'S'),
      lon = grad(4, 'W');
    // (without reception some write zeros: a spot in the Atlantic)
    if (lat === null || lon === null || (!lat && !lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null;
    const h = bruch(6),
      r = bruch(17),
      f = bruch(31);
    return {
      lat,
      lon,
      genau: f > 0 ? f : null,
      hoehe: h === null ? null : h * (G.has(5) && B[o + G.get(5).wo] === 1 ? -1 : 1),
      richtung: r === null || r > 360 ? null : r % 360,
      magnetisch: r !== null && zeichen(16) === 'M',
    };
  }
  function lies(B) {
    for (const i of bloecke(B)) {
      const n = ort(B, i);
      if (n) return n;
    }
    return null;
  }
  return { lies };
})();

// planer: a picture with the notes a phone writes into its photos (tests only – the program itself never writes any). Pure, imports nothing.
//   notizen({ lat, lon, hoehe, genau, dop, richtung, bezug: 'T' | 'M', zeit: '2027:05:09 10:42:31', b35, w, h }, le = true) → the block, from the head of its TIFF on
//   mitNotizen(bytes of a JPEG, the same) → the JPEG with them
const GROESSE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };
export function notizen(o, le = true) {
  const bruch = (v, n = 1e6) => [Math.round(v * n), n],
    grad = v => {
      const a = Math.abs(v),
        g = Math.floor(a),
        m = Math.floor((a - g) * 60);
      return [[g, 1], [m, 1], bruch(((a - g) * 60 - m) * 60, 1e4)]; // prettier-ignore
    },
    // the sheets: [tag, type, values] with rising tags; a value 'exif' or 'ort' becomes the place of that sheet
    EXIF = [],
    ORT = [],
    A = [];
  if (o.zeit) EXIF.push([0x9003, 2, o.zeit + '\0']);
  if (o.w) EXIF.push([0xa002, 4, [o.w]], [0xa003, 4, [o.h]]);
  if (o.b35) EXIF.push([0xa405, 3, [o.b35]]);
  if (o.lat !== undefined)
    ORT.push([1, 2, (o.lat < 0 ? 'S' : 'N') + '\0'], [2, 5, grad(o.lat)], [3, 2, (o.lon < 0 ? 'W' : 'E') + '\0'], [4, 5, grad(o.lon)]); // prettier-ignore
  if (o.hoehe !== undefined) ORT.push([5, 1, [o.hoehe < 0 ? 1 : 0]], [6, 5, [bruch(Math.abs(o.hoehe), 100)]]);
  if (o.dop !== undefined) ORT.push([11, 5, [bruch(o.dop, 100)]]);
  if (o.richtung !== undefined) ORT.push([16, 2, (o.bezug || 'T') + '\0'], [17, 5, [bruch(o.richtung, 100)]]);
  if (o.genau !== undefined) ORT.push([31, 5, [bruch(o.genau, 1000)]]);
  if (EXIF.length) A.push([0x8769, 4, 'exif']);
  if (ORT.length) A.push([0x8825, 4, 'ort']);
  const lang = L => (L.length ? 6 + 12 * L.length : 0),
    wo = { exif: 8 + lang(A), ort: 8 + lang(A) + lang(EXIF) };
  let frei = wo.ort + lang(ORT);
  const B = new Uint8Array(frei + 600),
    D = new DataView(B.buffer);
  B[0] = B[1] = le ? 0x49 : 0x4d;
  D.setUint16(2, 42, le);
  D.setUint32(4, 8, le);
  const setze = (i, typ, W) =>
    [...W].forEach((w, k) => {
      if (typ === 5) (D.setUint32(i + k * 8, w[0], le), D.setUint32(i + k * 8 + 4, w[1], le));
      else if (typ === 4) D.setUint32(i + k * 4, w, le);
      else if (typ === 3) D.setUint16(i + k * 2, w, le);
      else B[i + k] = typ === 2 ? w.charCodeAt(0) : w;
    });
  for (const [L, i] of [
    [A, 8],
    [EXIF, wo.exif],
    [ORT, wo.ort],
  ]) {
    if (!L.length) continue;
    D.setUint16(i, L.length, le);
    L.forEach(([tag, typ, w], n) => {
      const e = i + 2 + n * 12,
        W = wo[w] ? [wo[w]] : w,
        g = GROESSE[typ] * W.length;
      D.setUint16(e, tag, le);
      D.setUint16(e + 2, typ, le);
      D.setUint32(e + 4, W.length, le);
      if (g <= 4) return setze(e + 8, typ, W);
      D.setUint32(e + 8, frei, le);
      setze(frei, typ, W);
      frei += g + (g & 1);
    });
  }
  return B.slice(0, frei);
}
export function mitNotizen(J, o, le = true) {
  const T = notizen(o, le),
    n = T.length + 8,
    B = new Uint8Array(J.length + n + 2);
  B.set([0xff, 0xd8, 0xff, 0xe1, n >> 8, n & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]);
  B.set(T, 12);
  B.set(J.subarray(2), 12 + T.length);
  return B;
}

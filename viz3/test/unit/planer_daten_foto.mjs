// Made-up aerial photos and measured heights for the tests of the roofs: a lawn, and houses in the light of a sun in the south-south-east
//   FOTO.eck(x, y, width, depth) → an outline      FOTO.haus(x, y, width, depth, dach, traufe, first, more) → an official house. az 90: its ridge runs from west to east
//   FOTO.von([house …], side in metres) → the photo that shows them, 20 cm a point, its middle at 0, 0
//   (a flat one whose eaves lie below its top has a terrace along its southern half; a pent roof has its eaves to the right of az)
//   FOTO.oben([house …], boden) → (x, y) → metres above the ground      FOTO.zelle(f, x, y, m) → its mean over a cell of m metres      FOTO.tiff(b, h, wert(column, row)) → a GeoTIFF
//   FOTO.hoehen([house …], { m: metres a cell, seite, boden(x, y), baum: [[x, y, radius, height] …] }) → the heights above the ground somebody measured there (karte/oberflaeche.js)
export const FOTO = (() => {
  const eck = (x, y, b, t) => [[x, y], [x + b, y], [x + b, y + t], [x, y + t]], // prettier-ignore
    SONNE = [0.35 * 0.77, -0.94 * 0.77, 0.64], // from where it shines: east, north, up
    grad = z => (Math.atan(z) * 180) / Math.PI;
  function haus(x, y, b, t, dach, traufe, first, w = {}) {
    const az = w.az ?? 90,
      [u, o, mx, my] = [traufe, first, x + b / 2, y + t / 2],
      P = eck(x, y, b, t),
      auf = (L, z) => L.map((p, i) => [...p, z[i]]),
      flaechen =
        dach === 'flach'
          ? [auf(P, [o, o, o, o])]
          : dach === 'zelt'
            ? P.map((p, i) => auf([p, P[(i + 1) % 4], [mx, my]], [u, u, o]))
            : az === 90
              ? [auf([P[0], P[1], [x + b, my], [x, my]], [u, u, o, o]), auf([P[2], P[3], [x, my], [x + b, my]], [u, u, o, o])] // prettier-ignore
              : [auf([P[1], P[2], [mx, y + t], [mx, y]], [u, u, o, o]), auf([P[3], P[0], [mx, y], [mx, y + t]], [u, u, o, o])]; // prettier-ignore
    const neigung = dach === 'flach' ? 0 : Math.round(grad((o - u) / ((dach === 'zelt' ? Math.min(b, t) : az === 90 ? t : b) / 2))); // prettier-ignore
    return { typ: 'haus', grundriss: P, dach, az, traufe, first, neigung, flaechen, funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95, ...w }; // prettier-ignore
  }
  function von(L, seite = 120) {
    const m = 0.2,
      W = Math.round(seite / m),
      d = new Uint8ClampedArray(4 * W * W);
    let z = 7;
    const zufall = () => ((z = (z * 48271) % 2147483647) / 2147483647 - 0.5) * 14,
      male = (x0, y0, x1, y1, farbe) => {
        for (let j = Math.max(0, Math.ceil((seite / 2 - y1) / m - 0.5)); (j + 0.5) * m < seite / 2 - y0 && j < W; j++)
          for (
            let i = Math.max(0, Math.ceil((x0 + seite / 2) / m - 0.5));
            (i + 0.5) * m < x1 + seite / 2 && i < W;
            i++
          ) {
            const F = farbe((i + 0.5) * m - seite / 2, seite / 2 - (j + 0.5) * m),
              n = zufall();
            for (let c = 0; c < 3; c++) d[4 * (j * W + i) + c] = F[c] + n;
            d[4 * (j * W + i) + 3] = 255;
          }
      },
      h = seite / 2;
    male(-h, -h, h, h, () => [88, 104, 62]);
    // the shadows first, a house may stand in that of its neighbour
    for (const q of L) male(q.grundriss[0][0] - 1, q.grundriss[2][1], q.grundriss[2][0] - 1, q.grundriss[2][1] + 4, () => [30, 36, 34]); // prettier-ignore
    for (const q of L) {
      const [[x0, y0], , [x1, y1]] = q.grundriss,
        [mx, my, b, t] = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2],
        auf = q.first - q.traufe;
      male(x0, y0, x1, y1, (x, y) => {
        const rand = Math.min(x - x0, x1 - x, y - y0, y1 - y),
          quer = q.dach === 'zelt' ? Math.abs(x - mx) / b > Math.abs(y - my) / t : q.az !== 90; // falls to the east or west
        // the rim of a flat roof
        if (q.dach === 'flach' && rand < 0.4) return [205, 203, 198];
        const s = q.dach === 'flach' ? [0, 0] : quer ? [(x > mx ? -auf : auf) / b, 0] : [0, (y > my ? -auf : auf) / t], // prettier-ignore
          hell = 0.35 + Math.max(0, (-s[0] * SONNE[0] - s[1] * SONNE[1] + SONNE[2]) / Math.hypot(...s, 1));
        return [150, 142, 135].map(c => c * hell);
      });
    }
    return { data: { width: W, height: W, data: d }, x0: -h, y0: h, mProPx: m };
  }
  // how high the roofs stand above the ground at a place (a house counts its heights from the ground in its middle)
  const oben = (L, boden = () => 0) => (x, y) => Math.max(0, ...L.map(q => {
    const [[x0, y0], , [x1, y1]] = q.grundriss,
      [b, t] = [(x1 - x0) / 2, (y1 - y0) / 2],
      rein = [b - Math.abs(x - (x0 + x1) / 2), t - Math.abs(y - (y0 + y1) / 2)];
    if (Math.min(...rein) < 0) return 0;
    const auf = q.dach === 'flach' ? +(y > (y0 + y1) / 2 || q.traufe === q.first) : q.dach === 'pult' ? { 0: x1 - x, 90: y - y0, 180: x - x0, 270: y1 - y }[q.az] / (q.az % 180 ? 2 * t : 2 * b) : /zelt|walm/.test(q.dach) ? Math.min(...rein) / Math.min(b, t) : q.az === 90 ? rein[1] / t : rein[0] / b; // prettier-ignore
    return q.traufe + auf * (q.first - q.traufe) + boden((x0 + x1) / 2, (y0 + y1) / 2) - boden(x, y);
  })); // prettier-ignore
  // … as somebody measured it: each cell the mean of what is in it
  const zelle = (f, x, y, m) => { let s = 0; for (let k = 0; k < 16; k++) s += f(x + (((k % 4) + 0.5) / 4 - 0.5) * m, y + (((k >> 2) + 0.5) / 4 - 0.5) * m) / 16; return s; }; // prettier-ignore
  function hoehen(L, { m = 1, seite = 120, boden, baum = [] } = {}) {
    const n = Math.round(seite / m),
      h = seite / 2,
      H = new Float32Array(n * n),
      dach = oben(L, boden),
      f = (x, y) => Math.max(dach(x, y), ...baum.map(([a, b, r, w]) => w * +(Math.hypot(x - a, y - b) < r)));
    let z = 11;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        z = (z * 48271) % 2147483647;
        H[j * n + i] = zelle(f, (i + 0.5) * m - h, h - (j + 0.5) * m, m) + (z / 2147483647 - 0.5) * 0.2;
      }
    return { H, b: n, h: n, m, x0: -h, y1: h, decke: Infinity, art: 'laser', land: 'NW' };
  }
  // a GeoTIFF of floats as the services send it, b × h of them: wert(column, row)
  function tiff(b, h, wert) {
    const F = [[256, b], [257, h], [258, 32], [259, 1], [273, 8], [277, 1], [278, h], [279, 4 * b * h], [339, 3]], // prettier-ignore
      an = 8 + 4 * b * h,
      v = new DataView(new ArrayBuffer(an + 2 + 12 * F.length + 4));
    v.setUint16(0, 0x4949);
    v.setUint16(2, 42, true);
    v.setUint32(4, an, true);
    for (let k = 0; k < b * h; k++) v.setFloat32(8 + 4 * k, wert(k % b, Math.floor(k / b)), true);
    v.setUint16(an, F.length, true);
    F.forEach(([t, w], i) => {
      v.setUint16(an + 2 + 12 * i, t, true);
      v.setUint16(an + 4 + 12 * i, 4, true);
      v.setUint32(an + 6 + 12 * i, 1, true);
      v.setUint32(an + 10 + 12 * i, w, true);
    });
    return v.buffer;
  }
  return { eck, haus, von, oben, zelle, hoehen, tiff };
})();

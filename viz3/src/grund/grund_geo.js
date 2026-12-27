// ===================== planer: where on earth – degrees, metres of a property, UTM, Web Mercator (GRUNDGEO, pure, imports nothing) =====================
// A property is planned in real metres on a flat piece of ground: x east, y north, its origin at `ort` = { lat, lon } (docs/planer/KONZEPT.md). The services speak
// other languages: degrees (GeoJSON, OSM), UTM zone 32 or 33 on ETRS89 (the states' parcels and aerial photos), Web Mercator (map tiles, the official buildings).
//   GRUNDGEO.meter(ort, lon, lat) → [x, y]          .grad(ort, x, y) → [lon, lat]          (within 2 km of the origin true to a few cm)
//   GRUNDGEO.utm(lon, lat, zone) → [east, north]    .utmGrad(e, n, zone) → [lon, lat]      .zone(lon) → 32 | 33 …     (EPSG:258xx, to a tenth of a mm)
//   GRUNDGEO.merc(lon, lat) → [e, n]                .mercGrad(e, n) → [lon, lat]           .streckung(lat): Web Mercator stretches x and y by this (not heights)
//   GRUNDGEO.kachel(z, lon, lat) → [x, y] with the place inside the tile behind the point  .kachelGrad(z, x, y) → [lon, lat] (whole numbers: its north west corner)
// Order everywhere: longitude before latitude, east before north, as in GeoJSON.
export const GRUNDGEO = (() => {
  const RAD = Math.PI / 180,
    A = 6378137, // WGS84 and GRS80 (ETRS89): the same but for a tenth of a millimetre
    F = 1 / 298.257223563,
    E2 = F * (2 - F);
  // ---------------- metres of a property ----------------
  // metres per degree at a latitude: along the parallel and along the meridian of the ellipsoid
  function mass(lat) {
    const s = Math.sin(lat * RAD),
      w = Math.sqrt(1 - E2 * s * s);
    return [((A * Math.cos(lat * RAD)) / w) * RAD, ((A * (1 - E2)) / (w * w * w)) * RAD];
  }
  // (east is measured at the point's own latitude, north half way: the ground is round)
  function meter(ort, lon, lat) {
    return [(lon - ort.lon) * mass(lat)[0], (lat - ort.lat) * mass((lat + ort.lat) / 2)[1]];
  }
  function grad(ort, x, y) {
    let lat = ort.lat;
    for (let i = 0; i < 3; i++) lat = ort.lat + y / mass((lat + ort.lat) / 2)[1];
    return [ort.lon + x / mass(lat)[0], lat];
  }
  // ---------------- UTM (Krüger's series, order 4 in n) ----------------
  const N = F / (2 - F),
    N2 = N * N,
    N3 = N2 * N,
    N4 = N3 * N,
    K0 = 0.9996,
    R = (A / (1 + N)) * (1 + N2 / 4 + N4 / 64),
    HIN = [
      N / 2 - (2 / 3) * N2 + (5 / 16) * N3 + (41 / 180) * N4,
      (13 / 48) * N2 - (3 / 5) * N3 + (557 / 1440) * N4,
      (61 / 240) * N3 - (103 / 140) * N4,
      (49561 / 161280) * N4,
    ],
    HER = [
      N / 2 - (2 / 3) * N2 + (37 / 96) * N3 - (1 / 360) * N4,
      (1 / 48) * N2 + (1 / 15) * N3 - (437 / 1440) * N4,
      (17 / 480) * N3 - (37 / 840) * N4,
      (4397 / 161280) * N4,
    ],
    E = Math.sqrt(E2);
  const zone = lon => Math.floor((lon + 180) / 6) + 1,
    mitte = z => z * 6 - 183;
  function utm(lon, lat, z) {
    const s = Math.sin(lat * RAD),
      dl = (lon - mitte(z)) * RAD,
      t = Math.sinh(Math.atanh(s) - E * Math.atanh(E * s)),
      xi = Math.atan2(t, Math.cos(dl)),
      eta = Math.asinh(Math.sin(dl) / Math.hypot(t, Math.cos(dl)));
    let x = xi,
      y = eta;
    HIN.forEach((a, i) => {
      const k = 2 * (i + 1);
      x += a * Math.sin(k * xi) * Math.cosh(k * eta);
      y += a * Math.cos(k * xi) * Math.sinh(k * eta);
    });
    return [500000 + K0 * R * y, K0 * R * x + (lat < 0 ? 1e7 : 0)];
  }
  function utmGrad(e, n, z) {
    const xi = n / (K0 * R),
      eta = (e - 500000) / (K0 * R);
    let x = xi,
      y = eta;
    HER.forEach((b, i) => {
      const k = 2 * (i + 1);
      x -= b * Math.sin(k * xi) * Math.cosh(k * eta);
      y -= b * Math.cos(k * xi) * Math.sinh(k * eta);
    });
    // from the conformal latitude back to the true one
    const t = Math.sin(x) / Math.hypot(Math.sinh(y), Math.cos(x));
    let s = t / Math.hypot(1, t);
    for (let i = 0; i < 8; i++) s = Math.tanh(Math.asinh(t) + E * Math.atanh(E * s));
    return [mitte(z) + Math.atan2(Math.sinh(y), Math.cos(x)) / RAD, Math.asin(s) / RAD];
  }
  // ---------------- Web Mercator ----------------
  const merc = (lon, lat) => [A * lon * RAD, A * Math.atanh(Math.sin(lat * RAD))],
    mercGrad = (e, n) => [e / A / RAD, Math.asin(Math.tanh(n / A)) / RAD],
    WELT = 2 * Math.PI * A,
    streckung = lat => 1 / Math.cos(lat * RAD);
  function kachel(z, lon, lat) {
    const [e, n] = merc(lon, lat),
      k = 2 ** z;
    return [(e / WELT + 0.5) * k, (0.5 - n / WELT) * k];
  }
  const kachelGrad = (z, x, y) => mercGrad((x / 2 ** z - 0.5) * WELT, (0.5 - y / 2 ** z) * WELT);
  return { mass, meter, grad, zone, utm, utmGrad, merc, mercGrad, streckung, kachel, kachelGrad };
})();

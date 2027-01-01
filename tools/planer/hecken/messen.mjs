// How many of the hedges along real borders does the planner see on the photo?  (docs/planer/hecken.md)
//   python lernen.py holen; python lernen.py gaerten; node messen.mjs ORT [LAND …]     the finder without and with the net, side by side; ORT: lernen.py's folder, outside the repo
//   node messen.mjs flur ORT LAND                                                      (lernen.py asks for it: the parcels round the windows)
import fs from 'fs';
const S = new URL('../../../viz3/src/grund/', import.meta.url),
  NETZ = new URL('../../../viz3/planer/', import.meta.url),
  W = 48; // half a window in metres
const { RINGSUM } = await import(new URL('baeume/ringsum_rein.js', S)),
  lies = p => JSON.parse(fs.readFileSync(p));

async function flur(ort, land) {
  const { FLUR } = await import(new URL('karte/flurstuecke.js', S)),
    { GRUNDGEO } = await import(new URL('grund_geo.js', S)),
    { LAND } = await import(new URL('karte/laender.js', S));
  const O = lies(`${ort}/orte_${land}.json`),
    zone = LAND.zone(land),
    aus = O.map(() => null),
    inhalt = P => Math.abs(P.reduce((s, a, i) => ((s += a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1]), s), 0) / 2);
  const eins = async ([lat, lon], k) => {
    const [e, n] = GRUNDGEO.utm(lon, lat, zone),
      c = Math.cos((lat * Math.PI) / 180);
    for (let v = 0; v < 3 && !aus[k]; v++)
      try {
        const r = await fetch(FLUR.adresse(land, [e - W + 2, n - W + 2, e + W - 2, n + W - 2]), { signal: AbortSignal.timeout(40000) }),
          L = FLUR.lies(await r.text(), land).filter(f => f.teile.length === 1 && !f.teile[0].innen.length);
        aus[k] = L.map(f => f.teile[0].aussen.map(([a, b]) => [(a - lon) * 111320 * c, (b - lat) * 110574])).filter(P => P.flat().every(x => Math.abs(x) < W - 2) && inhalt(P) > 200 && inhalt(P) < 3000);
      } catch (x) {
        await new Promise(r => setTimeout(r, 1500));
      }
  };
  let i = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { while (i < O.length) await eins(O[i], i++); })); // prettier-ignore
  fs.writeFileSync(`${ort}/flur_${land}.json`, JSON.stringify(aus));
}

// how much of a side has a hedge, and how much nobody knows
function wahr(L, f, w) {
  let ja = 0, weg = 0, zahl = 0; // prettier-ignore
  const nah = (a, b, x, y, ux, uy) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l / l)); // prettier-ignore
    return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < 1.8 && Math.abs((dx * ux + dy * uy) / l) > 0.82;
  };
  for (let i = 1; i < L.length; i++) {
    const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]), ux = (L[i][0] - L[i - 1][0]) / l, uy = (L[i][1] - L[i - 1][1]) / l; // prettier-ignore
    for (let t = 0.5; t < l; t += 0.5, zahl++) {
      const x = L[i - 1][0] + ux * t, y = L[i - 1][1] + uy * t; // prettier-ignore
      if (!w) { ja += f.hecken.some(P => P.some((q, k) => k && nah(P[k - 1], q, x, y, ux, uy))); continue; } // prettier-ignore
      let h = 0, u = 0; // prettier-ignore
      for (let d = -1.5; d <= 1.5; d += 0.5) {
        const v = w[Math.floor((W - y + d * ux) * 2) * 4 * W + Math.floor((x + W - d * uy) * 2)]; // (the first row lies in the north)
        h ||= v === 1;
        u ||= v === 2;
      }
      ja += h;
      weg += !h && u;
    }
  }
  return { ja: ja / zahl, weg: weg / zahl };
}

async function miss(ort, laender) {
  const { BAEUME } = await import(new URL('baeume/baeume_finde.js', S)),
    { HECKENNETZ } = await import(new URL('baeume/hecken_netz.js', S)),
    { FUNDEREIN } = await import(new URL('baeume/funde_rein.js', S)),
    // what of it stands in the garden afterwards: that is what people see in step 3 (what belongs to the neighbours does not count)
    imGarten = (grenze, X) => FUNDEREIN.neu({ v: 1, id: 'g', name: 'g', ort: { lat: 52, lon: 13 }, grenze, bestand: [], umgebung: {}, quellen: [] }).finde(X).dinge,
    holen = async p => new Response(fs.readFileSync(new URL(p, NETZ))),
    T = {};
  for (const land of laender)
    for (const f of lies(`${ort}/gaerten_${land}.json`)) {
      const p = `${ort}/${land}${String(f.i).padStart(3, '0')}`,
        B = fs.readFileSync(p + '.rgba'),
        w = f.hecken ? null : fs.readFileSync(p + '.w');
      for (const G0 of f.g) {
        const G = G0.slice(0, String(G0[0]) === String(G0.at(-1)) ? -1 : undefined),
          k = (v, d) => Math.max(0, Math.min(480, Math.round((v + d) / 0.2))),
          X = G.map(q => q[0]), Y = G.map(q => q[1]), // prettier-ignore
          a = k(Math.min(...X), W - 15), b = k(Math.max(...X), W + 15), c = k(-Math.max(...Y), W - 15), d = k(-Math.min(...Y), W + 15), // prettier-ignore
          data = new Uint8ClampedArray((b - a) * (d - c) * 4);
        for (let j = c; j < d; j++) data.set(B.subarray((j * 480 + a) * 4, (j * 480 + b) * 4), (j - c) * (b - a) * 4);
        const bild = { data: { data, width: b - a, height: d - c }, x0: a * 0.2 - W, y0: W - c * 0.2, mProPx: 0.2 },
          o = { grenze: G, haeuser: f.h.map(grundriss => ({ grundriss })) };
        for (const [name, L] of [['ohne Netz', BAEUME.finde(bild, o)], ['mit Netz', await HECKENNETZ.finde(bild, { ...o, holen })]]) {
          const H = imGarten(G, L).filter(q => q.typ === 'hecke'),
            z = ((T[land === 'SN' ? 'Sachsen (Laser)' : 'andere Länder (gezeichnet)'] ||= {})[name] ||= { hat: 0, da: 0, fest: 0, ohne: 0, falsch: 0, falschFest: 0 });
          for (const s of RINGSUM.seiten(G)) {
            if (s.laenge < 4) continue;
            const { ja, weg } = wahr(s.linie, f, w),
              an = X => (q => q.art === 'hecke' && q.anteil > 0.4)(RINGSUM.steht(s.linie, X)),
              alle = an(H),
              fest = an(H.filter(q => q.sicher >= 0.5));
            if (ja >= 0.6) (z.hat++, (z.da += alle), (z.fest += fest));
            else if (ja <= 0.1 && weg <= 0.25) (z.ohne++, (z.falsch += alle), (z.falschFest += fest));
          }
        }
      }
    }
  const v = (a, b) => `${((100 * a) / b).toFixed(1)} %`;
  for (const [wo, Z] of Object.entries(T)) for (const [name, z] of Object.entries(Z)) console.log(`${wo}, ${name}: von ${z.hat} Seiten mit Hecke sicher ${v(z.fest, z.hat)}, alle ${v(z.da, z.hat)}; von ${z.ohne} ohne Hecke fälschlich sicher ${v(z.falschFest, z.ohne)}, alle ${v(z.falsch, z.ohne)}`); // prettier-ignore
}

const [a, ...rest] = process.argv.slice(2);
if (a === 'flur') await flur(...rest);
else await miss(a, rest.length ? rest : fs.readdirSync(a).flatMap(n => n.match(/^gaerten_(\w+)\.json$/)?.[1] || []));

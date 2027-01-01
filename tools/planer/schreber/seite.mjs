// What lernen.py takes from the planner's own modules, so that the lessons see a photo the way the page does. ort: the folder with the material (never in the repo)
//   node seite.mjs adressen <ort> <windows.json> <target.json>              where the open photo of each window lies: { id: [state, address] }
//   node seite.mjs anlagen  <ort> <state> <how many>                        colonies the land register itself cuts up into gardens → flur/<state>_<id>.json
//   node seite.mjs blick    <ort> <photos.rgb> <net> <target> <part/parts>  where a net that has learnt already sees borders: 192 × 192 bytes a window
//   node seite.mjs kette    <ort> <set> <net> <target> <part/parts>         the page's whole way from photo to proposals, for each click of a set; and how good the huts are
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const SRC = '../../../viz3/src/',
  hol = async (f, name) => (await import(SRC + f))[name],
  [was, ort, ...rest] = process.argv.slice(2),
  lies = f => JSON.parse(readFileSync(`${ort}/${f}`)),
  W = 48, // half a window in metres
  ICH = { 'User-Agent': 'garden-planner-test/1.0' };
const netz = (await hol('grund/karte/schreber_netz.js', 'SCHREBERNETZ')),
  gewichte = name => {
    const b = readFileSync(name + '.bin');
    return [JSON.parse(readFileSync(name + '.json')).lagen, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)];
  },
  inhalt = P => Math.abs(P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2,
  rund = P => P.reduce((s, p, i) => s + Math.hypot(P[(i + 1) % P.length][0] - p[0], P[(i + 1) % P.length][1] - p[1]), 0);
// the i-th picture of a file, n × n × 3 bytes each, as a canvas would give it
function bild(datei, n, i) {
  const r = Buffer.alloc(n * n * 3),
    d = new Uint8ClampedArray(4 * n * n).fill(255);
  readSync(datei, r, 0, r.length, i * r.length);
  for (let k = 0; k < n * n; k++) for (let c = 0; c < 3; c++) d[4 * k + c] = r[3 * k + c];
  return d;
}
// what two outlines have in common, of what they cover together: along rows, any shape
function gleich(A, B, d = 0.25) {
  const Y = [...A, ...B].map(p => p[1]),
    schnitt = (P, y) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return a[1] > y !== b[1] > y ? [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])] : []; }).sort((p, q) => p - q),
    laenge = X => { let s = 0; for (let i = 0; i + 1 < X.length; i += 2) s += X[i + 1] - X[i]; return s; };
  let u = 0, s = 0;
  for (let y = Math.min(...Y) + d / 2; y < Math.max(...Y); y += d) {
    const a = schnitt(A, y), b = schnitt(B, y);
    let g = 0;
    for (let i = 0; i + 1 < a.length; i += 2) for (let k = 0; k + 1 < b.length; k += 2) g += Math.max(0, Math.min(a[i + 1], b[k + 1]) - Math.max(a[i], b[k]));
    s += g;
    u += laenge(a) + laenge(b) - g;
  }
  return u ? s / u : 0;
}

if (was === 'adressen') {
  const LUFTBILD = await hol('grund/karte/luftbild.js', 'LUFTBILD'), aus = {};
  for (const f of lies(rest[0])) {
    const L = LUFTBILD.ausschnitt({ ort: { lat: f.o[0], lon: f.o[1] }, kasten: [-W, -W, W, W], mProPx: 0.25 }),
      q = L.find(q => q.land === f.land) || L[0];
    if (q && q.land !== 'HE') aus[f.id] = [q.land, q.url]; // (Hesse wants no machines: its robots.txt)
  }
  writeFileSync(`${ort}/${rest[1]}`, JSON.stringify(aus));
}

if (was === 'anlagen') {
  const [land, viele] = [rest[0], +rest[1]],
    FLUR = await hol('grund/karte/flurstuecke.js', 'FLUR'), GEO = await hol('grund/grund_geo.js', 'GRUNDGEO'), LAND = await hol('grund/karte/laender.js', 'LAND'),
    zone = LAND.zone(land);
  mkdirSync(`${ort}/flur`, { recursive: true });
  // the compact parcels of a garden's size in a box round a place, in metres from it
  const garten = P => { const a = inhalt(P); return a >= 150 && a <= 700 && rund(P) ** 2 / a < 34; },
    parzellen = async (o, hx, hy, n) => {
      const [e, no] = GEO.utm(o[1], o[0], zone),
        a = await fetch(FLUR.adresse(land, [e - hx, no - hy, e + hx, no + hy], n), { headers: ICH, signal: AbortSignal.timeout(60000) });
      if (!a.ok) throw new Error('HTTP ' + a.status);
      return FLUR.lies(await a.text(), land).flatMap(f => f.teile).filter(t => !t.innen.length).map(t => t.aussen.map(p => GEO.meter({ lat: o[0], lon: o[1] }, p[0], p[1]).map(v => Math.round(v * 100) / 100))).filter(garten); // prettier-ignore
    },
    K = JSON.parse(gunzipSync(readFileSync(`${ort}/osm/anlage_${land}.json.gz`))).elements.filter(k => (k.geometry || []).length > 3);
  let z = 5;
  for (let i = K.length - 1; i > 0; i--) { const k = Math.floor(((z = (z * 16807) % 2147483647) / 2147483647) * (i + 1)); [K[i], K[k]] = [K[k], K[i]]; } // (the same order every time)
  const L = K.slice(0, viele);
  let i = 0, gut = 0, n = 0, fehlt = 0;
  // two at a time: first the middle of a colony, then, where that is cut up into gardens, all of it
  await Promise.all([0, 1].map(async () => {
    while (i < L.length) {
      const k = L[i++], ziel = `${ort}/flur/${land}_${k.id}.json`, A = k.geometry.map(p => p.lat), O = k.geometry.map(p => p.lon), c = Math.cos((A[0] * Math.PI) / 180);
      if (existsSync(ziel)) continue;
      const [a0, a1, o0, o1] = [Math.min(...A), Math.max(...A), Math.min(...O), Math.max(...O)], o = [(a0 + a1) / 2, (o0 + o1) / 2],
        halb = m => Math.min(250, Math.max(60, m / 2 + 15));
      try {
        let F = await parzellen(o, W, W, 400);
        if (F.length >= 5) F = await parzellen(o, halb((o1 - o0) * 111320 * c), halb((a1 - a0) * 110574), 1000);
        else F = [];
        writeFileSync(ziel, JSON.stringify({ o, F, form: k.geometry.map(p => [(p.lon - o[1]) * 111320 * c, (p.lat - o[0]) * 110574]) }));
        gut += F.length > 4; n += F.length;
      } catch (e) { if (++fehlt < 3) console.log(land, k.id, String(e.message).slice(0, 90)); }
    }
  }));
  console.log(land, L.length, 'colonies looked at,', gut, 'cut up into gardens by the register,', n, 'gardens,', fehlt, 'failed');
}

if (was === 'blick') {
  const [fotos, name, ziel, t] = rest, [teil, teile] = t.split('/').map(Number), [lagen, bytes] = gewichte(name), f = openSync(`${ort}/${fotos}`), n = 384, h = 192,
    viele = readFileSync(`${ort}/${fotos}`).length / n / n / 3, aus = [];
  for (let i = teil; i < viele; i += teile) {
    const d = bild(f, n, i), S = new Float32Array(h * h), Z = new Float32Array(h * h);
    for (const u of [0, 96]) for (const v of [0, 96]) {
      const q = new Uint8ClampedArray(4 * 288 * 288);
      for (let j = 0; j < 288; j++) q.set(d.subarray(4 * ((j + v) * n + u), 4 * ((j + v) * n + u + 288)), 4 * 288 * j);
      const { kante } = netz.rechne(netz.norm(q, 288), 288, lagen, bytes);
      for (let j = 0; j < 144; j++) for (let k = 0; k < 144; k++) { const o = (j + v / 2) * h + k + u / 2; S[o] += kante[j * 144 + k]; Z[o]++; }
    }
    aus.push(Buffer.from(S.map((v, o) => Math.round((255 * v) / Z[o]))));
  }
  closeSync(f);
  writeFileSync(`${ort}/${ziel}_${teil}.bin`, Buffer.concat(aus));
}

if (was === 'kette') {
  const BILD = await hol('grund/karte/schreber_bild.js', 'SCHREBERBILD'), WAHL = await hol('grund/karte/schreber_wahl.js', 'SCHREBERWAHL'), LAUBE = await hol('grund/karte/schreber_laube.js', 'SCHREBERLAUBE'), FORM = await hol('gbau/gb_form.js', 'GBFORM'),
    [satz, name, ziel, t] = rest, [teil, teile] = t.split('/').map(Number), J = lies(satz + '.json'), [lagen, bytes] = gewichte(name), f = openSync(`${ort}/${satz}.rgb`), n = 384, Z = [], H = [],
    mitte = P => [0, 1].map(k => P.reduce((s, p) => s + p[k], 0) / P.length),
    // (a hut stands parallel to one of the five longest sides, as in schreber_laube.js)
    seiten = P => P.map((a, i) => [P[(i + 1) % P.length][0] - a[0], P[(i + 1) % P.length][1] - a[1]]).filter(u => Math.hypot(...u) > 12).sort((p, q) => Math.hypot(...q) - Math.hypot(...p)).slice(0, 5).map(([u, v]) => Math.atan2(v, u)); // prettier-ignore
  let ms = 0;
  const frag = async (d, m) => { const t0 = performance.now(), r = netz.rechne(netz.norm(d, m), m, lagen, bytes); ms += performance.now() - t0; return r; };
  for (let i = teil; i < J.length; i += teile) {
    const a = await BILD.karten(bild(f, n, i), n, n, 0.25, [n / 2, n / 2], { netz: frag }), z = 72 / a.n, x = (a.x - n / 2) * 0.25, y = (a.y - n / 2) * 0.25,
      um = P => P.map(([u, v]) => [(u - x) / z + 72, (-v - y) / z + 72]), P = um(J[i].P);
    for (const k of WAHL.lesarten(a, z, 72 - x / z, 72 - y / z)) Z.push({ i, f: J[i].f, P: k.P.map(p => p.map(v => Math.round(v * 100) / 100)), m: k.m.map(v => +v.toFixed(5)), gut: +gleich(k.P, P).toFixed(4) });
    // the largest hut somebody has drawn in the garden, where nearly every garden has one: is it found, and how sure is what is shown?
    if (J[i].voll < 0.8) continue;
    const [da, glas] = [J[i].H, J[i].G].map(L => L.map(um)), hier = Q => FORM.drin(P, ...mitte(Q)), echt = da.filter(h => inhalt(h) > 16 && inhalt(h) < 360 && hier(h)).sort((p, q) => inhalt(q) - inhalt(p)),
      D = LAUBE.daecher(a.laube, a.n, { richtungen: seiten(P) }).filter(d => hier(d.P) && inhalt(d.P) > 20 && !glas.some(g => gleich(g, d.P) > 0.3));
    H.push({ hat: !!echt.length, best: echt.length ? Math.max(0, ...D.map(d => gleich(d.P, echt[0]))) : 0, D: D.map(d => [+d.sicher.toFixed(3), da.some(h => gleich(d.P, h) > 0.25)]) });
  }
  closeSync(f);
  writeFileSync(`${ort}/${ziel}_${teil}.json`, JSON.stringify({ Z, H, ms: ms / Math.max(1, Math.ceil((J.length - teil) / teile)) }));
}

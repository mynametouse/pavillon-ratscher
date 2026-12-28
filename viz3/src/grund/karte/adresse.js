// ===================== planer, map: an address and its official place (ADRESSE; pure but for the requests) =====================
// The search finds an address in OpenStreetMap, where volunteers have put it. The surveying offices keep a point of their own for every house number, in the house; the vector map of
// Germany (basemap.de, layer „Adresse“) carries them all. And in eleven states the land register names the address with the parcel. Both are asked for the address the person has typed.
//   await ADRESSE.finde({ lon, lat, strasse, nr, weit = 250 }, { holen }) → { lon, lat, strasse, nr, ort, weg } | null     the official point nearest to that place, weg: metres to it
//   ADRESSE.nennt(text, strasse, nr) → does this location text of the land register name the address?      ADRESSE.nummern(text, strasse) → how many numbers of that street it names
//   ADRESSE.getippt(text, strasse) → the house number typed behind the street, '' without one             ADRESSE.gemeint(of the house found, typed) → which of the two is meant
// Nothing of it is kept: the texts are read, compared and forgotten with the page (docs/planer/karte.md, „Was nicht gespeichert wird“).
import { MVT } from '../daten/mvt.js';
import { GRUNDGEO } from '../grund_geo.js';
export const ADRESSE = (() => {
  const KACHEL = 'https://sgx.geodatenzentrum.de/gdz_basemapde_vektor/tiles/v2/bm_web_de_3857/15/',
    LAUT = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };
  // lower case without accents, „Straße“, „Str.“ and „Sankt“ short, no brackets („Marktplatz (Stgt)“: a town with two of them names the district)
  const glatt = s => String(s ?? '').replace(/\([^)]*\)/g, ' ').normalize('NFC').toLowerCase().replace(/[äöüß]/g, c => LAUT[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/str(asse|\.)?(?![a-z])/g, 'str').replace(/\bsankt\b/g, 'st'); // prettier-ignore
  const kurz = s => glatt(s).replace(/[^a-z0-9]/g, ''),
    gleich = (a, b) => kurz(a) === kurz(b);

  // ---------------- texts ----------------
  // behind the street: its numbers, „7“, „7 a“, „3, 5, 5a“, „7-11“, „7 und 8“, „12/1“
  const muster = strasse => new RegExp('(?<![a-z0-9])(?<![a-z0-9][^a-z0-9,;.]{1,3})' + [...kurz(strasse)].join('[^a-z0-9]*') + '(?![a-z])((?:(?:[\\s,;./&+-]|und\\b|u\\b)*\\d+(?:\\s?[a-z](?![a-z0-9]))?)+)', 'g'); // prettier-ignore
  // … one by one: { n, name, bis: „-“ stands before it }. „79/81“ are two houses, „12/1“ is one: the second on number 12, as Baden-Württemberg writes it
  const zahlen = s =>
    [
      ...glatt(s).matchAll(/(-?)\s*(\d+)(?:\s?([a-z])(?![a-z0-9]))?(?:\s?\/\s?(\d+)(?:\s?([a-z])(?![a-z0-9]))?)?/g),
    ].flatMap(([, bis, n, b = '', n2, b2 = '']) => {
      const a = { n: +n, name: +n + b, bis: !!bis };
      if (!n2) return [a];
      return +n2 > +n ? [a, { n: +n2, name: +n2 + b2, bis: false }] : [{ ...a, name: `${a.name}/${+n2}${b2}` }];
    });
  function nennt(text, strasse, nr) {
    const W = zahlen(nr);
    if (!W.length || !kurz(strasse)) return false;
    for (const m of glatt(text).matchAll(muster(strasse))) {
      const Z = zahlen(m[1]);
      if (W.some(w => Z.some(z => z.name === w.name))) return true;
      // „7-11“: one side of the street
      if (W.some(w => w.name === String(w.n) && Z.some((z, i) => i && z.bis && w.n > Z[i - 1].n && w.n < z.n && (w.n - z.n) % 2 === 0))) return true; // prettier-ignore
    }
    return false;
  }
  const nummern = (text, strasse) => new Set(kurz(strasse) ? [...glatt(text).matchAll(muster(strasse))].flatMap(m => zahlen(m[1]).map(z => z.name)) : []).size; // prettier-ignore
  function getippt(text, strasse) {
    if (!kurz(strasse)) return '';
    for (const m of glatt(text).matchAll(muster(strasse))) {
      const z = m[1].match(
        /^\s*(\d{1,4})(?!\d)(?:\s?([a-z])(?![a-z0-9]))?(?:\s?([/-])\s?(\d{1,4})(?!\d)(?:\s?([a-z])(?![a-z0-9]))?)?/
      );
      if (z) return z.slice(1).filter(Boolean).join('');
    }
    // (the map calls the street by another name, an older one was typed: the number at the end of what stands before the comma)
    if (kurz(text).includes(kurz(strasse))) return '';
    const z = glatt(text)
      .split(',')[0]
      .match(/^\D+\s(\d{1,3})(?:\s?([a-z])(?![a-z0-9]))?\s*(?:\d{5}\b.*)?$/);
    return z ? z.slice(1).filter(Boolean).join('') : '';
  }
  // („79“ of „79-81“; but 7a when that was picked from the list)
  const gemeint = (gefunden, getippt) => (!gefunden || zahlen(getippt).some(w => zahlen(gefunden).some(z => z.name === w.name)) ? getippt : gefunden); // prettier-ignore

  // ---------------- the official points ----------------
  const kacheln = new Map(); // 'x/y' → Promise of its points, null when it did not come
  async function lade(k, holen) {
    const r = await holen(KACHEL + k + '.pbf', { signal: AbortSignal.timeout(10000) });
    if (r.status === 404 || r.status === 204) return [];
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const E = MVT.lies(await MVT.auf(new Uint8Array(await r.arrayBuffer())), n => n === 'Adresse').Adresse,
      [x, y] = k.split('/').map(Number),
      A = [];
    for (const { geo, werte: w } of E ? E.dinge : [])
      for (const [px, py] of geo) {
        if (px < 0 || py < 0 || px >= E.umfang || py >= E.umfang) continue; // (its neighbour has that one)
        const [lon, lat] = GRUNDGEO.kachelGrad(15, x + px / E.umfang, y + py / E.umfang);
        A.push({
          lon,
          lat,
          strasse: String(w.strasse ?? ''),
          nr: String(w.hausnummer ?? ''),
          ort: String(w.ort ?? ''),
        });
      }
    return A;
  }
  const punkte = (k, holen) => {
    if (!kacheln.has(k))
      kacheln.set(
        k,
        lade(k, holen).catch(() => (kacheln.delete(k), null))
      );
    return kacheln.get(k);
  };
  async function finde({ lon, lat, strasse, nr, weit = 250 }, { holen = (...a) => fetch(...a) } = {}) {
    const N = zahlen(nr).map(z => z.name);
    if (!kurz(strasse) || !N.length) return null;
    const o = { lon, lat },
      [x, y] = GRUNDGEO.kachel(15, lon, lat),
      breit = (2 * Math.PI * 6378137) / 2 ** 15 / GRUNDGEO.streckung(lat), // metres a tile
      K = [];
    for (let a = Math.floor(x - weit / breit); a <= x + weit / breit; a++)
      for (let b = Math.floor(y - weit / breit); b <= y + weit / breit; b++) {
        const d = Math.hypot(Math.max(a - x, x - a - 1, 0), Math.max(b - y, y - b - 1, 0)) * breit;
        if (d <= weit) K.push({ k: a + '/' + b, d });
      }
    K.sort((a, b) => a.d - b.d);
    let gut = null;
    // (four at a time, from the inside out, until no tile can hold a nearer one)
    for (let i = 0; i < K.length && i < 36; i += 4) {
      const L = K.slice(i, i + 4).filter(q => !gut || q.d < gut.weg);
      if (!L.length) break;
      for (const P of await Promise.all(L.map(q => punkte(q.k, holen))))
        for (const p of P || []) {
          if (!gleich(p.strasse, strasse) || !zahlen(p.nr).some(z => N.includes(z.name))) continue;
          const weg = Math.hypot(...GRUNDGEO.meter(o, p.lon, p.lat));
          if (weg <= weit && (!gut || weg < gut.weg)) gut = { ...p, weg };
        }
    }
    return gut;
  }
  return { finde, nennt, nummern, getippt, gemeint };
})();

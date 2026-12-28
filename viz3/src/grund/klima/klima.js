// ===================== planer: the climate of a place (KLIMA, pure) =====================
// Hardiness zone, frost, rain and sunshine, from two sources: thirty years of days from Open-Meteo (one question), and a map of the weather stations' readings that is
// built in (klima_karte.js). In Germany the mean of both is nearer to the truth than either; without network the map alone answers. docs/planer/klima.md
//   await KLIMA.hole({ lat, lon, hoehe }, { holen = fetch, abbruch, zeit, versuche })
//       → { zone: '7b', tmin (°C, the coldest night of a winter, mean), frostfrei: ['04-28', '10-14'] (last and first night with frost, mean), regen: [12 × mm],
//           sonne: [12 × hours a day],   spaet: '05-12' (in nine years of ten the last frost is over by then), heiss (days of 30 °C and more), kalt (of thirty winters),
//           geschaetzt (only the map), hinweis (German, '' when all is well), quelle (German), quellen: [as in the packet] }
//       null: no network and no station near.   Throws only when given up (error.art === 'abbruch').
//   KLIMA.schaetze({ lat, lon, hoehe })  the map alone, at once; null abroad        KLIMA.auswerten(answer of the service, ort)
//   KLIMA.zone(tmin) → '7b'   .grad('7b') → [-15, -12.2]   .tag('04-28') → 118   .datum(118) → '04-28'   .wort('04-28') → '28. April'   .monat(4) → 'April'
//   KLIMA.sued(klima)  south of the equator?     .nord(klima) → the same with its winter in January, for months of the plant data     .frei(klima) → days without frost
//   KLIMA.saetze(klima) → [what it means, German]      KLIMA.trageEin(paket, klima) → a packet with the climate and its sources
import { NETZ } from '../daten/netz.js';
import { T } from '../grund_text.js';
import { KLIMAKARTE as K } from './klima_karte.js';
export const KLIMA = (() => {
  const Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
    VON = 1996,
    BIS = 2025,
    zahl = Number.isFinite,
    r1 = v => Math.round(v * 10) / 10;
  // ---------------- days of the year (a year without a 29 February) ----------------
  const LANG = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    AB = LANG.map((_, m) => LANG.slice(0, m).reduce((a, b) => a + b, 0)),
    MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']; // prettier-ignore
  const tagVon = (m, d) => AB[m - 1] + Math.min(d, LANG[m - 1]),
    tag = s => tagVon(+s.slice(0, 2), +s.slice(3, 5)),
    monat = m => T(MONAT[m - 1]);
  function datum(n) {
    const t = Math.max(1, Math.min(365, Math.round(n)));
    let m = 11;
    while (AB[m] >= t) m--;
    return `${String(m + 1).padStart(2, '0')}-${String(t - AB[m]).padStart(2, '0')}`;
  }
  const wort = s => T('{tag}. {monat}', { tag: +s.slice(3, 5), monat: monat(+s.slice(0, 2)) });

  // South of the equator the year is reckoned with its winter around New Year, as here, and its dates are turned by half a year at the end. The last frost then comes after the
  // first one in the calendar, and that is how one sees where a climate belongs.
  const halb = m => ((m + 5) % 12) + 1,
    drehe = s => datum(tag(String(halb(+s.slice(0, 2))).padStart(2, '0') + s.slice(2))),
    sued = k => !!k.frostfrei && tag(k.frostfrei[0]) > tag(k.frostfrei[1]),
    nord = k =>
      sued(k)
        ? {
            ...k,
            frostfrei: k.frostfrei.map(drehe),
            ...(k.spaet ? { spaet: drehe(k.spaet) } : {}),
            regen: [...k.regen.slice(6), ...k.regen.slice(0, 6)],
          }
        : k,
    frei = k => (tag(k.frostfrei[1]) - tag(k.frostfrei[0]) + 365) % 365;

  // ---------------- hardiness zones: ten degrees Fahrenheit each, from −60 °F on, in halves ----------------
  function zone(tmin) {
    const halb = Math.max(0, Math.min(25, Math.floor((tmin * 1.8 + 32 + 60) / 5)));
    return Math.floor(halb / 2) + 1 + (halb % 2 ? 'b' : 'a');
  }
  function grad(z) {
    const m = /^(\d+)([ab]?)$/.exec(z || '');
    if (!m) return null;
    const f = -60 + (m[1] - 1) * 10 + (m[2] === 'b' ? 5 : 0);
    return [f, f + (m[2] ? 5 : 10)].map(v => r1((v - 32) / 1.8));
  }

  // ---------------- the built-in map ----------------
  // between the four points of the grid around the place; those without a station near do not count
  function feld([von, schritt, , s], G, lat, lon) {
    const x = (lon - G.lon) / G.dlon,
      y = (lat - G.lat) / G.dlat;
    if (!(x >= 0 && y >= 0 && x <= G.nx - 1 && y <= G.ny - 1)) return null;
    const i = Math.min(Math.floor(x), G.nx - 2),
      j = Math.min(Math.floor(y), G.ny - 2);
    let summe = 0,
      gewicht = 0;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      // prettier-ignore
      const v = Z.indexOf(s[(j + b) * G.nx + i + a]),
        w = (a ? x - i : 1 - x + i) * (b ? y - j : 1 - y + j);
      if (v >= 0) ((summe += w * (von + v * schritt)), (gewicht += w));
    }
    return gewicht > 0.35 ? summe / gewicht : null;
  }
  function sonne(lat, lon, h) {
    const b = lat - 51;
    return K.sonne.map(c => r1(Math.max(0.5, c[0] + c[1] * b + c[2] * (lon - 10.5) + (c[3] * h) / 100 + c[4] * b * b)));
  }
  function karte({ lat, lon, hoehe } = {}) {
    if (!zahl(lat) || !zahl(lon)) return null;
    const h = zahl(hoehe) ? hoehe : 0,
      o = {};
    for (const k of ['tmin', 'kalt', 'lf', 'lf90', 'ff', 'heiss', 'regen']) {
      const v = feld(K[k], K.fein, lat, lon);
      if (v === null) return null;
      o[k] = v + (K[k][2] * h) / 100;
    }
    const jahr = Math.exp(o.regen),
      teil = K.monat.map(m => Math.max(0.02, (feld(m, K.grob, lat, lon) ?? 1 / 12) + (m[2] * h) / 100)),
      alle = teil.reduce((a, b) => a + b, 0);
    return { ...o, regen: teil.map(t => (jahr * t) / alle), sonne: sonne(lat, lon, h) };
  }
  const STATIONEN = {
      was: 'Klima',
      von: 'Deutscher Wetterdienst und Nachbarn, Tageswerte der Wetterstationen (über NOAA GHCN-Daily), eigene Auswertung',
      lizenz: 'CC0 1.0 (NOAA Open Data)',
      stand: VON + '–' + BIS,
      link: 'https://www.ncei.noaa.gov/products/land-based-station/global-historical-climatology-network-daily',
    },
    SONNE = {
      was: 'Klima',
      von: 'Deutscher Wetterdienst, vieljährige Mittelwerte der Sonnenscheindauer',
      lizenz: 'CC BY 4.0',
      stand: '1991–2020',
      link: 'https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/multi_annual/mean_91-20/',
    },
    DIENST = {
      was: 'Klima',
      von: 'Open-Meteo.com (ERA5, Copernicus/ECMWF)',
      lizenz: 'CC BY 4.0',
      stand: VON + '–' + BIS,
      link: 'https://open-meteo.com/',
    };
  // rough values → what everybody reads
  function fertig(w, dazu) {
    const tmin = r1(w.tmin);
    return {
      zone: zone(tmin),
      tmin,
      frostfrei: [datum(w.lf), datum(w.ff)],
      regen: w.regen.map(Math.round),
      sonne: w.sonne,
      spaet: datum(Math.max(w.lf90, w.lf)),
      heiss: r1(Math.max(0, w.heiss)),
      kalt: r1(w.kalt),
      ...dazu,
    };
  }
  function schaetze(ort) {
    const w = karte(ort);
    return w && fertig(w, { geschaetzt: true, hinweis: T('Das Klima ist geschätzt, nach den Wetterstationen der Umgebung.'), quelle: T('Wetterstationen des Deutschen Wetterdienstes'), quellen: [STATIONEN, SONNE] }); // prettier-ignore
  }

  // ---------------- thirty years of days ----------------
  function adresse({ lat, lon, hoehe }) {
    const h = zahl(hoehe) && hoehe !== 0 ? `&elevation=${Math.round(hoehe)}` : ''; // 0 is what a packet says when nobody knows: then the service's own height
    return `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}${h}&start_date=${VON}-01-01&end_date=${BIS}-12-31&daily=temperature_2m_min,temperature_2m_max,precipitation_sum,sunshine_duration&timezone=GMT&models=era5_seamless`;
  }
  const mittel = L => L.reduce((a, b) => a + b, 0) / L.length;
  function quantil(L, q) {
    const S = [...L].sort((a, b) => a - b),
      i = (S.length - 1) * q,
      u = Math.floor(i);
    return S[u] + (S[Math.min(u + 1, S.length - 1)] - S[u]) * (i - u);
  }
  // Two metres above the ground the service's nights are too mild: 1 °C there is frost at the station (54 stations, docs/planer/klima.md). So a „frost“ is a night
  // below 1.5 °C in spring, below 2 °C in autumn and for the late ones
  const GRENZE = { lf: 1.5, lf90: 2, ff: 2 };
  function lesen(j, unten) {
    const d = j && j.daily,
      t = d && d.time,
      n = d && d.temperature_2m_min,
      x = d && d.temperature_2m_max,
      p = d && d.precipitation_sum,
      s = d && d.sunshine_duration;
    if (![t, n, x, p].every(Array.isArray) || t.length < 20 * 365 || [n, x, p].some(L => L.length !== t.length))
      return null;
    const winter = {},
      jahr = {},
      regen = Array(12).fill(0),
      licht = Array(12).fill(0),
      tage = Array(12).fill(0);
    let heiss = 0,
      fehlt = 0;
    for (let i = 0; i < t.length; i++) {
      const echt = +t[i].slice(5, 7),
        m = unten ? halb(echt) : echt,
        y = +t[i].slice(0, 4) + (unten && echt > 6 ? 1 : 0),
        k = tagVon(m, +t[i].slice(8, 10)),
        v = n[i];
      if (!zahl(v)) {
        fehlt++;
        continue;
      }
      if (m >= 10 || m <= 4) {
        const w = m >= 10 ? y + 1 : y;
        winter[w] = Math.min(winter[w] ?? 99, v);
      }
      const J = (jahr[y] = jahr[y] || { lf: 1, lf90: 1, ff: 365 });
      for (const g of ['lf', 'lf90']) if (k <= 196 && v < GRENZE[g]) J[g] = k;
      if (k > 196 && v < GRENZE.ff && J.ff === 365) J.ff = k;
      if (x[i] >= 30) heiss++;
      regen[echt - 1] += p[i] || 0;
      tage[echt - 1]++;
      if (s && zahl(s[i])) licht[echt - 1] += s[i] / 3600;
    }
    // the first and the last winter are only halves
    const W = Object.keys(winter).map(Number).sort((a, b) => a - b).slice(1, -1).map(w => winter[w]), // prettier-ignore
      // (turned, the first and the last year are halves, too)
      J = unten ? Object.values(jahr).slice(1, -1) : Object.values(jahr),
      jahre = Object.keys(jahr).length - (unten ? 1 : 0);
    if (fehlt > t.length / 20 || W.length < 15 || tage.some(z => !z)) return null;
    return {
      tmin: mittel(W),
      kalt: Math.min(...W),
      lf: mittel(J.map(o => o.lf)),
      lf90: quantil(J.map(o => o.lf90), 0.9), // prettier-ignore
      ff: mittel(J.map(o => o.ff)),
      heiss: heiss / jahre,
      regen: regen.map(r => r / jahre / 1.064), // it counts 6 % too much
      sonne: licht.map((l, m) => r1((l / tage[m]) * K.sonneOM[unten ? halb(m + 1) - 1 : m])),
    };
  }
  function auswerten(j, ort) {
    const unten = ort.lat < 0,
      d = lesen(j, unten);
    if (!d) return null;
    const m = karte(zahl(ort.hoehe) && ort.hoehe !== 0 ? ort : { ...ort, hoehe: j.elevation });
    // abroad: only what the service is off on the average
    const dreh = k => (unten ? { ...k, frostfrei: k.frostfrei.map(drehe), spaet: drehe(k.spaet) } : k);
    if (!m) return dreh(fertig({ ...d, tmin: d.tmin - 1.1, kalt: d.kalt - 1.1, heiss: d.heiss > 0.5 ? d.heiss + 4.7 : d.heiss }, { geschaetzt: false, hinweis: '', quelle: 'Open-Meteo', quellen: [DIENST] })); // prettier-ignore
    // in Germany: the lines through the 54 stations, then half and half with the map
    const mitte = (a, b) => (a + b) / 2;
    return fertig(
      {
        tmin: mitte(0.661 * d.tmin - 5.09, m.tmin),
        kalt: m.kalt,
        lf: mitte(0.781 * d.lf + 24.8, m.lf),
        lf90: mitte(0.712 * d.lf90 + 36.1, m.lf90),
        ff: mitte(0.632 * d.ff + 111.2, m.ff),
        heiss: mitte(1.836 * d.heiss + 1.54, m.heiss),
        regen: d.regen.map((r, i) => mitte(r, m.regen[i])),
        sonne: m.sonne,
      },
      { geschaetzt: false, hinweis: '', quelle: T('Open-Meteo und Wetterstationen des Deutschen Wetterdienstes'), quellen: [DIENST, STATIONEN, SONNE] } // prettier-ignore
    );
  }
  async function hole(ort, { holen, abbruch, zeit = 20000, versuche = 2 } = {}) {
    let j = null;
    try {
      j = await NETZ.mach({ holen, abbruch, zeit, versuche }).hole(adresse(ort), 'json');
    } catch (e) {
      if (e.art === 'abbruch') throw e;
    }
    return (j && auswerten(j, ort)) || schaetze(ort);
  }

  // ---------------- in words ----------------
  const minus = v => String(Math.round(v)).replace('-', '−');
  const NIE = 350; // days without frost, on the average: whoever has more need not know the date
  function saetze(k) {
    const jahr = k.regen.reduce((a, b) => a + b, 0),
      S = [
        T('Winterhärtezone {zone}: In der kältesten Nacht des Winters sind es hier im Mittel {grad} °C.', { zone: k.zone, grad: minus(k.tmin) }), // prettier-ignore
        frei(k) >= NIE
          ? T('Hier friert es fast nie.')
          : T('Der letzte Frost kommt meist um den {a}, der erste um den {b}.', { a: wort(k.frostfrei[0]), b: wort(k.frostfrei[1]) }), // prettier-ignore
      ];
    if (k.spaet && frei(k) < NIE) S.push(T('Nach dem {tag} friert es nur noch in einem von zehn Jahren: Dann darf Empfindliches hinaus.', { tag: wort(k.spaet) })); // prettier-ignore
    S.push(
      jahr < 620
        ? T('Es regnet wenig: {mm} mm im Jahr.', { mm: Math.round(jahr) })
        : jahr > 950
          ? T('Es regnet viel: {mm} mm im Jahr.', { mm: Math.round(jahr) })
          : T('Es regnet {mm} mm im Jahr.', { mm: Math.round(jahr) })
    );
    if (zahl(k.heiss) && k.heiss >= 1) S.push(T('An etwa {n} Tagen im Jahr wird es 30 °C und mehr.', { n: Math.round(k.heiss) })); // prettier-ignore
    return S;
  }
  function trageEin(paket, k) {
    const { quelle, quellen, hinweis, ...klima } = k;
    return { ...paket, klima, quellen: [...(paket.quellen || []).filter(q => q.was !== 'Klima'), ...quellen.map(q => ({ ...q }))] }; // prettier-ignore
  }
  return {
    hole,
    schaetze,
    auswerten,
    adresse,
    zone,
    grad,
    tag,
    datum,
    wort,
    monat,
    sued,
    nord,
    frei,
    NIE,
    saetze,
    trageEin,
  };
})();

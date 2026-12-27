// ===================== planer: measures and money by the country of the plot (MASSE, pure) =====================
// The program reckons in metres and euros. In English a plot in the United States is shown in feet and inches, one in Britain with prices in pounds: the finished English
// text is converted on its way to the screen (sprache.js), nothing else changes. Only a number with its unit is touched, so whatever stays metric is still true.
//   const um = MASSE.baue('US')                  null where metres and euros are right
//   um('Fence 1.2 m high, €340')                 'Fence 3′11″ high, $360'
// What somebody types into a field stays in metres and euros, and so does the unit beside it.
export const MASSE = (() => {
  // how much of it a euro is (reference rates of the European Central Bank of that day; the prices themselves are rough ones for Germany)
  const TAG = '18 Dec 2026',
    GELD = {
      US: ['$', 1.0704], GB: ['£', 0.83648], CH: ['CHF ', 0.9293], CA: ['CA$', 1.5453], AU: ['A$', 1.6548], NZ: ['NZ$', 1.9989], DK: ['DKK ', 7.4756], SE: ['SEK ', 11.283],
      NO: ['NOK ', 10.7], PL: ['PLN ', 4.4383], CZ: ['CZK ', 24.5], HU: ['HUF ', 365.7], RO: ['RON ', 5.3497], IS: ['ISK ', 136.4], ZA: ['R', 18.9676], JP: ['¥', 172.87],
    }, // prettier-ignore
    FUSS = new Set(['US']);
  const kommas = v => {
    const [g, k] = String(v).split('.');
    return g.replace(/\B(?=(?:\d{3})+$)/g, ',') + (k ? '.' + k : '');
  };
  // whole from ten on (three digits that count), below that one or two behind the point
  const rund = (v, d = 1) =>
    kommas(Math.abs(v) >= 1000 ? +v.toPrecision(3) : Math.abs(v) >= 9.95 ? Math.round(v) : +v.toFixed(d));
  const fuss = m => rund(m * 3.28084),
    zoll = (m, d = 1) => rund(m * 39.3701, d);
  const fz = m => {
    const z = Math.round(m * 39.3701);
    return Math.floor(z / 12) + '′' + (z % 12 ? (z % 12) + '″' : '');
  };
  // [the units, what becomes of the numbers in front of them and the unit behind; the numbers of „1.8 × 0.7 m“ come together]
  const mal = (f, unit) => V => [V.map(v => rund(v * f)), unit],
    laenge = V => (V.every(v => Math.abs(v) < 1) ? [V.map(v => zoll(v)), ' in'] : V.every(v => v >= 0 && v < 5) ? [V.map(fz), ''] : [V.map(fuss), ' ft']), // prettier-ignore
    flaeche = V => (Math.max(...V) < 4046 ? [V.map(v => rund(v * 10.7639)), ' sq ft'] : [V.map(v => rund(v / 4046.86, 2)), ' acres']), // prettier-ignore
    raum = V => (Math.max(...V) < 1 ? [V.map(v => rund(v * 35.3147)), ' cu ft'] : [V.map(v => rund(v * 1.30795)), ' cu yd']); // prettier-ignore
  // (water by the glass, by the bucket, by the tank; what runs in a minute or an hour always in gallons)
  const nass = (a, b, c) => (V, danach) => mal(...(danach[0] === '/' || Math.max(...V) >= 3.785 ? [0.264172, c] : Math.max(...V) < 1 ? [33.814, a] : [1.05669, b]))(V); // prettier-ignore
  // („4 millimetre gaps“: no plural in front of a word)
  const EINZAHL = { feet: 'foot', inches: 'inch' };
  const einzahl = u => u.replace(/\w+$/, w => EINZAHL[w] || w.replace(/s$/, ''));
  const EINHEIT = [
    ['kN/m²', mal(20.8854, ' lb/sq ft')],
    ['kg/m²', mal(0.204816, ' lb/sq ft')],
    ['km/h', mal(0.621371, ' mph')],
    ['m/s', mal(2.23694, ' mph')],
    ['m²', flaeche],
    ['m³', raum],
    ['mm', V => [V.map(v => zoll(v / 1000, v < 10 ? 2 : 1)), ' in']],
    ['cm', V => [V.map(v => zoll(v / 100)), ' in']],
    ['km', mal(0.621371, ' miles')],
    ['m', laenge],
    ['ha', V => [V.map(v => rund(v * 2.47105, 2)), ' acres']],
    ['ml', mal(0.033814, ' fl oz')],
    ['l', nass(' fl oz', ' qt', ' gal')],
    ['kg', mal(2.20462, ' lb')],
    ['g', mal(0.035274, ' oz')],
    ['t', mal(1.10231, ' tons')],
    ['°C', (V, danach) => (/^ (?:warmer|cooler|colder|hotter|higher|lower|more|less|difference)/.test(danach) ? [V.map(v => rund(v * 1.8)), ' °F'] : [V.map(v => String(Math.round(v * 1.8 + 32))), ' °F'])], // prettier-ignore
    ['square metres?', mal(10.7639, ' square feet')],
    ['cubic metres?', mal(1.30795, ' cubic yards')],
    ['centimetres?', V => [V.map(v => zoll(v / 100)), ' inches']],
    ['millimetres?', V => [V.map(v => zoll(v / 1000, v < 10 ? 2 : 1)), ' inches']],
    ['kilometres?', mal(0.621371, ' miles')],
    ['metres?', mal(3.28084, ' feet')],
    ['litres?', nass(' fluid ounces', ' quarts', ' gallons')],
    ['hectares?', V => [V.map(v => rund(v * 2.47105, 2)), ' acres']],
    ['kilo(?:gram)?s?', mal(2.20462, ' pounds')],
    ['grams?', mal(0.035274, ' ounces')],
    ['tonnes?', mal(1.10231, ' tons')],
  ].sort((a, b) => b[0].length - a[0].length);
  const N = '\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:\\.\\d+)?',
    ZWISCHEN = ' ?[×x–/-] ?| to | by | and | or ',
    ALLE = EINHEIT.map(e => e[0]).join('|'),
    ZAHLEN = new RegExp(`${N}`, 'g'),
    MASS = new RegExp(`(?<![\\p{L}\\d.,/])(-?(?:(?:(?:${N}), )+(?=(?:${N}),? (?:and|or) (?:${N}) ?(?:${ALLE})(?![\\p{L}\\d²³-])))?(?:${N})(?:(?:${ZWISCHEN})(?:${N}))*) ?(${ALLE})(?![\\p{L}\\d²³-])`, 'gu'), // prettier-ignore
    ORT = new RegExp(`(?<!\\p{L})x (-?(?:${N})) / y (-?(?:${N})) m(?![\\p{L}\\d²³/-])`, 'gu'),
    PREIS = new RegExp(`€((?:${N})(?:(?: ?– ?| to )(?:${N}))*)(?:( ?/ ?| per )(m²|m³|m|kg|l)(?![\\p{L}\\d²³]))?`, 'gu'),
    ALLEIN = EINHEIT.map(([re, f]) => [new RegExp(`^(?:${re})$`), f]),
    JE = { 'm²': [10.7639, 'sq ft'], 'm³': [1.30795, 'cu yd'], m: [3.28084, 'ft'], kg: [2.20462, 'lb'], l: [0.264172, 'gal'] }; // prettier-ignore
  const wert = z => +z.replace(/,/g, '');

  function messen(s) {
    return s
      .replace(ORT, (w, x, y) => `x ${fuss(wert(x))} / y ${fuss(wert(y))} ft`)
      .replace(MASS, (w, z, e, i, ganz) => {
        const danach = ganz.slice(i + w.length, i + w.length + 12);
        // („3 kg/week“: what is measured by something else stays as it is, but for water)
        if (danach[0] === '/' && !/^(?:l|litres?)$/.test(e)) return w;
        const minus = z[0] === '-' ? -1 : 1,
          V = (z.match(ZAHLEN) || []).map((q, n) => (n ? 1 : minus) * wert(q)),
          [T, unit] = ALLEIN.find(q => q[0].test(e))[1](V, danach);
        let n = 0;
        return z.replace(/^-/, '').replace(ZAHLEN, () => T[n++]) + (/^[a-z ]{4,}[^s]$/.test(e) && V[0] > 1 ? einzahl(unit) : unit); // prettier-ignore
      })
      .replace(/(?<=\p{L} in )(?:metres|m)(?=[).,:;]|$)/gu, 'feet');
  }
  // as many digits as before, two at least; below ten a whole amount stays whole
  function betrag(z, kurs, je) {
    const v = wert(z) * kurs,
      n = Math.max(2, z.replace(/[,.]/g, '').replace(/^0+|0+$/g, '').length);
    if (!je && v < 9.95 && !z.includes('.')) return String(Math.max(1, Math.round(v)));
    const r = v >= 10 && v < 10 ** n ? Math.round(v) : +v.toPrecision(n);
    return kommas(Number.isInteger(r) ? r : r.toFixed(2));
  }
  const zahlen = (s, [zeichen, kurs], um) =>
    s.replace(PREIS, (w, z, je, e) => {
      const q = je && um && JE[e];
      return zeichen + z.replace(ZAHLEN, x => betrag(x, q ? kurs / q[0] : kurs, q)) + (je ? je + (q ? q[1] : e) : '');
    });

  function baue(land) {
    const geld = GELD[land],
      um = FUSS.has(land);
    if (!geld && !um) return null;
    const satz = geld && `Converted from euros: €1 = ${geld[0]}${geld[1].toFixed(2)} (ECB, ${TAG})`;
    return text => {
      let s = text;
      if (/\d/.test(s) || / in m/.test(s)) {
        if (geld && s.includes('€')) s = zahlen(s, geld, um);
        if (um) s = messen(s);
      }
      return satz && /^(?:Prices|Rough \d{4} prices)(?!\p{L}).{8}/su.test(text) ? s + (/[.!]$/.test(s) ? ' ' : ' · ') + satz : s; // prettier-ignore
    };
  }
  return { baue };
})();

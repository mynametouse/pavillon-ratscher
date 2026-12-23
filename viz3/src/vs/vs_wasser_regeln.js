// ===================== natur-wasser: the physics of a garden's water (VSWR, pure, imports nothing) =====================
// Falko, 22.12.2026: „Wasser, sauberes Wasser, Trinkwasser, Duschwasser, all das muss gut ineinander greifen und funktionieren … Wie kann die
// vielleicht auch im Winter funktionieren, wenn es Frost wird“. Everything that is counted stands here, in plain functions with units in their
// names; what is a rule of thumb is marked „Annahme“. Sources: docs/features/natur-wasser.md.
//   VSWR.ROHRE                          pipes and hoses: inner diameter mm, name, price
//   VSWR.verlust(lmin, di, m, bogen)    pressure lost by friction in bar (Darcy–Weisbach, water of 10 °C)
//   VSWR.arbeitspunkt(kurve, hoch, rohr, bar)   what a pump really delivers: { lmin, kopf, reib }     kurve(l/min) → head in m
//   VSWR.duenn(lmin, m, hoechst)        the thinnest pipe that loses no more than so many bar
//   VSWR.kessel(l, ein, aus)            litres a pressure vessel gives between two starts of the pump
//   VSWR.STOFFE .STUFEN                 what may be in a well's water, and what each filter stage takes out (2 all · 1 part · 0 nothing)
//   VSWR.kette(stufen, werte)           a row of stages: { rest: {stoff: 0…2}, trinkbar, bar, watt, hinweise: [{ lv, text, warum }] }
//   VSWR.frosttiefe(kd) .einfrieren({…}) .heizkabel(m, wm, tage)
//   VSWR.warm(l, von, auf) → kWh        .holz(kWh, eta) → kg
//   VSWR.regen(m2, mm, x) → litres      .giessen(monat, m2, mm) → litres a month
//   VSWR.regner(lh, r) → mm an hour     .tropf(m, x) → { lh, bar }
//   VSWR.bedarf(nutzung, leute, aus)    litres a day, by use
export const VSWR = (() => {
  const G = 9.81,
    RHO = 1000,
    NUE = 1.307e-6, // kinematic viscosity at 10 °C, m²/s
    BAR_M = 1e5 / (RHO * G), // metres of water in one bar: 10.19
    RAU = 0.0001; // roughness of a laid plastic pipe with its joints, m (assumed)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100;

  // ---------------------------------------------------------------- pipes ----------------------------------------------------------------
  // PE 100, SDR 11, PN 16 (DIN EN 12201): outer diameter × wall; hoses by their inner diameter. eur: a metre, December 2026 (32 mm: 84.79 € for
  // 50 m, stabilo-sanitaer.de; the others in proportion to their weight – assumed)
  const ROHRE = [
    { id: 'pe20', name: 'PE-Rohr 20 mm', da: 20, di: 16, eur: 0.9, erde: true },
    { id: 'pe25', name: 'PE-Rohr 25 mm', da: 25, di: 20.4, eur: 1.2, erde: true },
    { id: 'pe32', name: 'PE-Rohr 32 mm', da: 32, di: 26, eur: 1.7, erde: true },
    { id: 'pe40', name: 'PE-Rohr 40 mm', da: 40, di: 32.6, eur: 2.7, erde: true },
    { id: 'pe50', name: 'PE-Rohr 50 mm', da: 50, di: 40.8, eur: 4.2, erde: true },
    { id: 's13', name: 'Gartenschlauch ½ Zoll', da: 18, di: 13, eur: 1.3 },
    { id: 's19', name: 'Gartenschlauch ¾ Zoll', da: 25, di: 19, eur: 2.4 },
  ];
  const rohr = id => ROHRE.find(r => r.id === id) || null;
  const tempo = (lmin, di) => lmin / 60000 / ((Math.PI * (di / 1000) ** 2) / 4); // m/s
  function reibzahl(v, di) {
    const d = di / 1000,
      Re = (v * d) / NUE;
    if (Re < 1) return 0;
    const lam = 64 / Re,
      turb = 0.25 / Math.log10(RAU / (3.7 * d) + 5.74 / Re ** 0.9) ** 2; // Swamee and Jain
    if (Re <= 2300) return lam;
    if (Re >= 4000) return turb;
    return lam + ((turb - lam) * (Re - 2300)) / 1700;
  }
  // bogen: elbows, tees and valves, each about one and a half times the pressure of the moving water (assumed)
  function verlust(lmin, di, m, bogen = 0) {
    if (!(lmin > 0) || !(di > 0)) return 0;
    const v = tempo(lmin, di);
    return ((reibzahl(v, di) * Math.max(0, m)) / (di / 1000) + 1.5 * bogen) * ((RHO * v * v) / 2) * 1e-5;
  }
  // the head a pump has to give for so many litres: the height, the pressure wanted at the tap, the friction
  const hoehe = (lmin, hoch, R, bar) => hoch + bar * BAR_M + verlust(lmin, R.di, R.m, R.bogen) * BAR_M;
  function arbeitspunkt(kurve, hoch, R, bar = 0) {
    if (kurve(0) <= hoch + bar * BAR_M) return { lmin: 0, kopf: 0, reib: 0 };
    let a = 0,
      b = 1;
    while (b < 4000 && kurve(b) > hoehe(b, hoch, R, bar)) b *= 2;
    for (let i = 0; i < 60; i++) {
      const c = (a + b) / 2;
      if (kurve(c) > hoehe(c, hoch, R, bar)) a = c;
      else b = c;
    }
    return { lmin: r2(a), kopf: r1(kurve(a)), reib: r2(verlust(a, R.di, R.m, R.bogen)) };
  }
  // a pump's curve through the points of its data sheet [[l/min, m] …] (l/min rising), straight between them, falling on beyond the last
  const kurveAus = P => q => {
    if (q <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++)
      if (q <= P[i][0]) {
        const [a, b] = [P[i - 1], P[i]];
        return a[1] + ((b[1] - a[1]) * (q - a[0])) / (b[0] - a[0]);
      }
    const [a, b] = P.slice(-2);
    return b[1] + Math.min(-0.05, (b[1] - a[1]) / (b[0] - a[0])) * (q - b[0]);
  };
  // only the two ends are given on the box: a parabola between them (assumed; usual for centrifugal pumps)
  const kurveBogen = (qmax, hmax) => q => hmax * (1 - (q / qmax) ** 2);
  // the thinnest pipe in the ground that loses no more than hoechst bar and runs no faster than 2 m/s
  const duenn = (lmin, m, hoechst = 0.5) =>
    ROHRE.filter(r => r.erde).find(r => verlust(lmin, r.di, m, 4) <= hoechst && tempo(lmin, r.di) <= 2) || rohr('pe50');
  // A suction pump lifts by the air's pressure alone: 10.33 m at sea level, less with height, warm water and friction; 7 to 8 m remain
  const saughoehe = (ueberNN = 390) => r1((10.33 - ueberNN / 900 - 0.12) * 0.78);

  // Boyle: between switch-off and switch-on pressure (bar on the gauge) the air cushion gives back so much of the vessel's volume
  const kessel = (l, ein, aus, vor = ein - 0.2) => r1((l * (vor + 1) * (aus - ein)) / ((ein + 1) * (aus + 1)));
  // pumps like no more than about 20 starts an hour: the least time between two starts at the worst draw (half the pump's flow), minutes
  const takt = (nutz, lmin) => r1((4 * nutz) / Math.max(0.1, lmin));

  // ---------------------------------------------------------------- what is in the water ----------------------------------------------------------------
  // grenze: the limit of the drinking-water ordinance (TrinkwV 2023, annexes 1 to 3)
  const STOFFE = [
    { id: 'sand', name: 'Sand und Trübung', einheit: 'NTU', grenze: 1 },
    { id: 'eisen', name: 'Eisen', einheit: 'mg/l', grenze: 0.2 },
    { id: 'mangan', name: 'Mangan', einheit: 'mg/l', grenze: 0.05 },
    { id: 'geruch', name: 'Geruch und Geschmack', einheit: '', grenze: null },
    { id: 'pestizid', name: 'Pflanzenschutzmittel', einheit: 'µg/l', grenze: 0.1 },
    { id: 'bakterien', name: 'Bakterien', einheit: 'in 100 ml', grenze: 0 },
    { id: 'viren', name: 'Viren', einheit: '', grenze: null },
    { id: 'nitrat', name: 'Nitrat', einheit: 'mg/l', grenze: 50 },
    { id: 'metalle', name: 'Blei, Arsen, Uran', einheit: '', grenze: null },
    { id: 'kalk', name: 'Kalk', einheit: '°dH', grenze: null },
  ];
  // The stages in the order water runs through them. weg: 2 nearly all, 1 a part. vor: what must stand before (one of each inner list).
  // bar: pressure it takes at 10 l/min (assumed after data sheets), w: watts while it runs, frost: breaks when water freezes in it
  const STUFEN = [
    {
      id: 'sieb',
      name: 'Rückspülfilter',
      kurz: 'Sieb 100 µm',
      tut: 'Hält Sand zurück, bevor er Pumpen, Ventile und feine Filter abschleift.',
      weg: { sand: 1 },
      vor: [],
      bar: 0.1,
      w: 0,
      wechsel: 'alle zwei Monate spülen',
    },
    {
      id: 'eisen',
      name: 'Enteisenung',
      kurz: 'Eisen und Mangan',
      tut: 'Gelöstes Eisen ist unsichtbar. Am Filtermaterial trifft es auf Sauerstoff, wird zu Rost und bleibt hängen. Einmal in der Woche spült klares Wasser den Rost hinaus.',
      weg: { eisen: 2, mangan: 1, sand: 1, geruch: 1 },
      vor: [],
      bar: 0.3,
      w: 4,
      wechsel: 'spült selbst, rund 550 l je Spülung',
    },
    {
      id: 'fein',
      name: 'Feinfilter',
      kurz: '5 µm',
      tut: 'Eine gewickelte Kerze für das, was man noch als Trübung sieht. Sie schützt die Kohle und die Membran dahinter.',
      weg: { sand: 2 },
      vor: [],
      bar: 0.15,
      w: 0,
      wechsel: 'Kerze alle 6 Monate',
    },
    {
      id: 'kohle',
      name: 'Aktivkohle',
      kurz: 'Geruch, Pestizide',
      tut: 'In den Poren der Kohle bleiben Geruch, Geschmack und viele organische Stoffe hängen. Keime, Nitrat und Kalk nicht.',
      weg: { geruch: 2, pestizid: 2, metalle: 1 },
      vor: [['fein', 'eisen']],
      bar: 0.25,
      w: 0,
      wechsel: 'Block alle 6 Monate, sonst wachsen Keime darin',
    },
    {
      id: 'uf',
      name: 'Ultrafiltration',
      kurz: '0,02 µm',
      tut: 'Fasern mit Poren von 0,02 Tausendstel Millimetern. Bakterien passen nicht hindurch, Viren kaum. Mineralien bleiben im Wasser. Braucht keinen Strom.',
      weg: { sand: 2, bakterien: 2, viren: 2 },
      vor: [['fein']],
      bar: 0.4,
      w: 0,
      wechsel: 'täglich kurz spülen, Membran nach etwa 5 Jahren',
    },
    {
      id: 'osmose',
      name: 'Umkehrosmose',
      kurz: 'Nitrat, Metalle',
      tut: 'Presst Wasser durch eine fast dichte Haut. Hält auch Nitrat und Uran zurück, dazu alle Mineralien. Ein Teil des Wassers läuft ab, eine Pumpe braucht Strom. Lohnt nur, wenn das Labor Nitrat oder Metalle findet.',
      weg: {
        sand: 2,
        eisen: 2,
        mangan: 2,
        geruch: 1,
        pestizid: 2,
        bakterien: 1,
        viren: 1,
        nitrat: 2,
        metalle: 2,
        kalk: 2,
      },
      vor: [['fein'], ['kohle']],
      bar: 0,
      w: 80,
      wechsel: 'Membran alle 2 bis 3 Jahre',
      abfall: 0.6, // litres to the drain for one litre clean (data sheet of a tankless system: „≤ 1 : 0,6“)
    },
    {
      id: 'uv',
      name: 'UV-Licht',
      kurz: 'gegen Keime',
      tut: 'Ultraviolettes Licht macht Keime unfruchtbar, ohne Chemie. Es wirkt nur in klarem Wasser und nur, solange Strom da ist. Deshalb steht es ganz am Ende.',
      weg: { bakterien: 2, viren: 2 },
      vor: [['fein'], ['eisen', 'osmose', 'uf']],
      bar: 0.05,
      w: 10,
      wechsel: 'Lampe nach 10 000 Stunden',
    },
  ];
  const stufe = id => STUFEN.find(s => s.id === id) || null;
  // werte: the laboratory's numbers by STOFFE's ids ({ eisen: 1.2, nitrat: 30, bakterien: 3, ph: 7 }) – missing: not examined
  function kette(ids, werte = null) {
    const L = ids.map(stufe).filter(Boolean),
      H = [],
      sag = (lv, text, warum) => H.push({ lv, text, warum }),
      rest = {};
    for (const s of STOFFE) rest[s.id] = 2;
    const da = new Set();
    L.forEach((s, i) => {
      for (const g of s.vor)
        if (!g.some(v => da.has(v))) {
          const w = stufe(g[0]);
          // the lamp behind plain fine filters works when the laboratory finds no iron
          if (s.id === 'uv' && g.includes('uf') && werte && werte.eisen != null && werte.eisen <= 0.2) continue;
          sag(
            1,
            s.id === 'uv' && g.includes('uf')
              ? 'Vor dem UV-Licht fehlt etwas gegen Eisen und feine Trübung.'
              : `Vor ${s.id === 'uv' ? 'das UV-Licht' : s.id === 'kohle' ? 'die Aktivkohle' : 'die ' + s.name} gehört: ${w.name}.`,
            s.id === 'uv'
              ? 'Rost und Trübung werfen Schatten. In diesem Schatten überleben Keime.'
              : 'Sonst setzt sie sich in wenigen Wochen zu.'
          );
        }
      if (i && STUFEN.indexOf(s) < STUFEN.indexOf(L[i - 1]))
        sag(1, `${s.name} steht hinter ${L[i - 1].name}, andersherum ist richtig.`, 'Grob vor fein, Keime zuletzt.');
      da.add(s.id);
      for (const [k, v] of Object.entries(s.weg)) rest[k] = Math.min(rest[k], 2 - v);
    });
    if (da.has('kohle') && !da.has('uf') && !da.has('uv') && !da.has('osmose'))
      sag(
        2,
        'Nach der Aktivkohle fehlt eine Sperre gegen Keime.',
        'Kohle nimmt Geruch, aber in ihr können Bakterien sogar wachsen.'
      );
    if (werte && werte.ph != null && werte.ph < 6.8 && da.has('eisen'))
      sag(
        1,
        'Das Wasser ist zu sauer für die Enteisenung.',
        `pH ${de(werte.ph)}. Unter 6,8 bleibt Eisen gelöst und läuft durch.`
      );
    const zuviel = s => werte && werte[s.id] != null && s.grenze != null && werte[s.id] > s.grenze;
    for (const s of STOFFE)
      if (zuviel(s) && rest[s.id] > 0)
        sag(
          1,
          `${s.name}: ${de(werte[s.id])} ${s.einheit}, erlaubt sind ${de(s.grenze)}.`,
          s.id === 'nitrat' || s.id === 'metalle'
            ? 'Das hält nur eine Umkehrosmose zurück.'
            : `Dagegen hilft: ${hilft(s.id)}.`
        );
    const sperre = da.has('uf') || (da.has('uv') && da.has('fein')),
      offen = H.some(h => h.lv === 1);
    if (sperre && !werte)
      sag(
        2,
        'Noch kein Trinkwasser: Erst das Labor fragen.',
        'Nitrat, Uran oder Pflanzenschutzmittel sieht, riecht und schmeckt man nicht.'
      );
    return {
      stufen: L,
      rest,
      sperre,
      trinkbar: sperre && !offen && !!werte,
      bar: r2(L.reduce((s, e) => s + e.bar, 0)),
      watt: L.reduce((s, e) => s + e.w, 0),
      hinweise: H,
    };
  }
  const hilft = stoff =>
    STUFEN.filter(s => s.weg[stoff] === 2)
      .map(s => s.name)
      .slice(0, 2)
      .join(' oder ');
  const de = v => String(r2(v)).replace('.', ',');

  // ---------------------------------------------------------------- frost ----------------------------------------------------------------
  // How deep a winter freezes the ground (Stefan's formula). kd: the winter's degree-days below zero (mild 100, usual 200, hard 350 K·d);
  // frozen loam 1.8 W/mK, 15 % water by weight at 1700 kg/m³ (assumed). Without snow; a cleared path freezes deeper than a meadow
  const frosttiefe = kd => r2(Math.sqrt((2 * 1.8 * Math.max(0, kd) * 86400) / (0.15 * 1700 * 334000)));
  // Hours until standing water in a pipe outdoors is at 0 °C, and until the pipe is frozen shut. da, di: mm; daemm: insulation mm; t0: the
  // water's temperature, ta: the air's (below zero); lam: W/mK of the insulation, 10 W/m²K at its surface
  function einfrieren({ da, di, daemm = 0, t0 = 10, ta = -5, lam = 0.04 }) {
    const ra = da / 2000,
      rd = ra + daemm / 1000,
      R =
        Math.log(ra / (di / 2000)) / (2 * Math.PI * 0.4) +
        (daemm ? Math.log(rd / ra) / (2 * Math.PI * lam) : 0) +
        1 / (10 * 2 * Math.PI * rd),
      kg = RHO * Math.PI * (di / 2000) ** 2,
      C = kg * 4190;
    if (ta >= 0) return { kalt: Infinity, zu: Infinity };
    const kalt = (R * C * Math.log((t0 - ta) / -ta)) / 3600,
      zu = kalt + (R * kg * 334000) / -ta / 3600;
    return { kalt: r1(kalt), zu: r1(zu) };
  }
  // a heating cable on m metres of pipe, wm watts a metre, on for so many days a year: { watt, tag, jahr } kWh
  const heizkabel = (m, wm = 10, tage = 90) => ({
    watt: r1(m * wm),
    tag: r2((m * wm * 24) / 1000),
    jahr: Math.round((m * wm * 24 * tage) / 1000),
  });

  // ---------------------------------------------------------------- hot water ----------------------------------------------------------------
  const warm = (l, von = 10, auf = 40) => r2((l * 4.186 * Math.max(0, auf - von)) / 3600);
  // dry split beech and spruce give about 4 kWh a kilogram; a bath stove brings a good half of it into the water (assumed)
  const holz = (kWh, eta = 0.55) => r1(kWh / (4 * eta));
  // litres of 40° water from a store: mixed with cold
  const mischen = (l, heiss, kalt = 10, soll = 40) =>
    heiss <= soll ? (heiss < soll - 2 ? 0 : l) : Math.round((l * (heiss - kalt)) / (soll - kalt));

  // ---------------------------------------------------------------- rain, watering ----------------------------------------------------------------
  // from a hard pitched roof about 80 % of the rain reaches the pipe, the filter lets 90 % of it into the tank (rules of thumb)
  const regen = (m2, mm, x = {}) => Math.round(m2 * mm * (x.dach || 0.8) * (x.filter || 0.9));
  // reference evaporation of grass in Thuringia, mm a month (assumed); a vegetable bed wants about that much
  const VERD = [12, 20, 40, 65, 90, 100, 105, 92, 58, 32, 14, 9];
  // what rain leaves open, April to September; two thirds of the rain are used by the roots
  const giessen = (monat, m2, mm) =>
    monat < 3 || monat > 8 ? 0 : Math.round(m2 * Math.max(0, VERD[monat] - 0.67 * mm));
  const regner = (lh, r, teil = 1) => r1(lh / (Math.PI * r * r * teil));
  // drip pipe: a dripper every 30 cm gives 1.6 l/h; friction in 13.7 mm pipe with falling flow counts a third
  function tropf(m, x = {}) {
    const lh = (m / (x.abstand || 0.3)) * (x.lh || 1.6);
    return { lh: Math.round(lh), bar: r2(verlust(lh / 60, x.di || 11.5, m) / 3) };
  }

  // ---------------------------------------------------------------- what people need ----------------------------------------------------------------
  // litres a person a day (assumed; at home Germans use 122 l, a third of it for the toilet – a dry one needs none). dusche: 5 minutes at 7 l/min
  const BEDARF = {
    trinken: { name: 'Trinken und Kochen', l: 4, netz: 'trink' },
    hand: { name: 'Hände und Zähne', l: 6, netz: 'trink' },
    spuelen: { name: 'Geschirr', l: 9, netz: 'warm' },
    dusche: { name: 'Dusche, 5 Minuten', l: 35, netz: 'warm' },
    waesche: { name: 'Wäsche', l: 12, netz: 'kalt' },
  };
  const NUTZUNG = {
    tag: { trinken: 0.6, hand: 0.6, spuelen: 0.4, dusche: 0, waesche: 0 },
    wochenende: { trinken: 1, hand: 1, spuelen: 1, dusche: 0.7, waesche: 0 },
    sommer: { trinken: 1, hand: 1, spuelen: 1, dusche: 1, waesche: 0.5 },
    jahr: { trinken: 1, hand: 1, spuelen: 1, dusche: 0.9, waesche: 1 },
  };
  function bedarf(nutzung, leute = 2, ohne = []) {
    const N = NUTZUNG[nutzung] || NUTZUNG.wochenende,
      teile = {};
    let summe = 0,
      warmL = 0,
      trink = 0;
    for (const [k, b] of Object.entries(BEDARF)) {
      if (ohne.includes(k)) continue;
      const l = r1(b.l * (N[k] || 0) * leute);
      teile[k] = l;
      summe += l;
      if (b.netz === 'warm') warmL += l;
      if (b.netz === 'trink') trink += l;
    }
    return { teile, summe: r1(summe), warm: r1(warmL), trink: r1(trink) };
  }
  // a toilet that parts the two: litres of urine a person a day, days until its canister is full
  const kanister = (l, leute) => Math.floor(l / (1.4 * Math.max(1, leute)));
  // a planted filter for grey water: 2 m² a person (assumed – half of what full household waste water asks), at least 2 m²
  const schilf = leute => Math.max(2, 2 * leute);

  return {
    BAR_M,
    ROHRE,
    rohr,
    tempo,
    verlust,
    hoehe,
    arbeitspunkt,
    kurveAus,
    kurveBogen,
    duenn,
    saughoehe,
    kessel,
    takt, // prettier-ignore
    STOFFE,
    STUFEN,
    stufe,
    kette,
    hilft,
    frosttiefe,
    einfrieren,
    heizkabel,
    warm,
    holz,
    mischen,
    regen,
    VERD,
    giessen, // prettier-ignore
    regner,
    tropf,
    BEDARF,
    NUTZUNG,
    bedarf,
    kanister,
    schilf,
    clamp,
    r1,
    r2,
    de, // prettier-ignore
  };
})();

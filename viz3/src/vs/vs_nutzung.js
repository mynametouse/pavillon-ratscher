// ===================== natur versorgung: who is there when, and what they need (VSNUTZ, pure, imports nothing) =====================
// Two questions of the tool: „Wie oft bist du da?“ (WIE) and „Wie viele?“ (1–6). From them comes who is in the garden at an hour, and the share of a
// need that falls into it. All amounts are assumptions after usual values, spelled out in ANNAHMEN (the tool shows them on request).
//   a use:   N = { wie: 'tag' | 'wochenende' | 'sommer' | 'jahr', leute: 1 … 6 }     VSNUTZ.ok(n) cleans one
//   a need:  { id, name, netz, W?, wh? | l? | kwh?, wann, ab?, anlauf?, monate?, kopf?, art? }
//     netz    what it asks for: 'ac230' | 'dc12' (wh: watt hours a day of use) · 'kalt' | 'trink' | 'warm' (l: litres a day of use) · 'heiz' (kwh of heat)
//     W       the power while it runs, anlauf the peak when it starts (W), kopf: true – the amount is per person
//     wann    'immer' (day and night, also when nobody is there) · 'steht' (day and night while the season runs: a fridge) · 'da' (while someone is
//             there) · 'abend' · 'morgen' · 'tag' (9 – 17 while there) · 'nacht' · [from, to] hours while there
//     samstag only on Saturdays (planer: a sauna that runs on current), drei: on three wires of 230 volts
//     ab      the least use it belongs to ('wochenende': not for day visits), monate [0 … 11]: only then
//   VSNUTZ.da(N, m, d, h)            how many people are there in hour h of day d (0 … 29) of month m
//   VSNUTZ.anteil(e, N, m, d, h)     the share of the need's daily amount in this hour (0 when nobody asks for it), people counted in
export const VSNUTZ = (() => {
  const WIE = [
    { id: 'tag', name: 'Tagesbesuch', text: 'ein- bis zweimal in der Woche, ohne Übernachtung' },
    { id: 'wochenende', name: 'Wochenende', text: 'Freitagabend bis Sonntag, das ganze Jahr' },
    { id: 'sommer', name: 'Sommer', text: 'Mai bis September durchgehend, sonst Tagesbesuch' },
    { id: 'jahr', name: 'Ganzes Jahr', text: 'jeden Tag, auch im Winter' },
  ];
  const RANG = { tag: 0, wochenende: 1, sommer: 2, jahr: 3 };
  const ok = n => ({
    wie: n && RANG[n.wie] != null ? n.wie : 'wochenende',
    leute: Math.max(1, Math.min(6, Math.round((n && n.leute) || 2))),
  });
  const sommer = m => m >= 4 && m <= 8;
  // is it a day somebody is there? 0 no, 1 by day, 2 with the night to it, 3 arrives in the evening, 4 leaves in the afternoon
  function tagArt(N, m, d) {
    const w = d % 7; // 0 Monday … 6 Sunday
    if (N.wie === 'jahr' || (N.wie === 'sommer' && sommer(m))) return 2;
    if (N.wie === 'wochenende') return w === 4 ? 3 : w === 5 ? 2 : w === 6 ? 4 : 0;
    return w === 2 || w === 5 ? 1 : 0;
  }
  function da(N, m, d, h) {
    const a = tagArt(N, m, d);
    const v =
      a === 2
        ? 1
        : a === 1
          ? h >= 10 && h < 18
            ? 1
            : 0
          : a === 3
            ? h >= 17
              ? 1
              : 0
            : a === 4
              ? h < 17
                ? 1
                : 0
              : 0;
    return v * N.leute;
  }
  // from when light is needed in the evening (solar hour), by month
  const DUNKEL = [16, 17, 18, 19, 20, 20, 20, 19, 18, 17, 16, 16];
  const fenster = (e, m) =>
    e.wann === 'abend'
      ? [Math.min(DUNKEL[m], 21), 23]
      : e.wann === 'morgen'
        ? [6, 10]
        : e.wann === 'tag'
          ? [9, 17]
          : e.wann === 'nacht'
            ? [22, 30]
            : Array.isArray(e.wann)
              ? e.wann
              : [7, 23];
  function gilt(e, N, m) {
    if (e.monate && !e.monate.includes(m)) return false;
    if (e.ab && RANG[N.wie] < RANG[e.ab]) return false;
    // (a summer guest is a day visitor in winter: what belongs to staying overnight rests then)
    if (e.ab && RANG[e.ab] > 0 && N.wie === 'sommer' && !sommer(m)) return false;
    return true;
  }
  function anteil(e, N, m, d, h) {
    if (!gilt(e, N, m) || (e.samstag && d % 7 !== 5)) return 0;
    const kopf = e.kopf ? N.leute : 1;
    if (e.wann === 'immer') return kopf / 24;
    if (e.wann === 'steht') {
      // it stays switched on over the season; at the weekend house from Friday to Sunday only
      if (N.wie === 'jahr' || (N.wie === 'sommer' && sommer(m))) return kopf / 24;
      return da(N, m, d, h) ? kopf / 24 : 0;
    }
    const [a, b] = fenster(e, m),
      in_ = (h >= a && h < b) || (b > 24 && h < b - 24);
    if (!in_ || !da(N, m, d, h)) return 0;
    return kopf / (b - a);
  }
  // people themselves: water and small power, whatever building they are in (litres a day and head by the kind of use)
  const LITER = {
    tag: { trink: 2.5, kalt: 8, warm: 0 },
    wochenende: { trink: 4, kalt: 20, warm: 15 },
    sommer: { trink: 4, kalt: 25, warm: 20 },
    jahr: { trink: 4, kalt: 30, warm: 25 },
  };
  function menschen(N) {
    const L = LITER[N.wie];
    return [
      { id: 'laden', name: 'Handy und Laptop', netz: 'ac230', W: 60, wh: 90, kopf: true, wann: 'da' },
      { id: 'trinken', name: 'Trinken und Kochen', netz: 'trink', l: L.trink, kopf: true, wann: 'da' },
      { id: 'waschen', name: 'Waschen, Abwasch, Spülen', netz: 'kalt', l: L.kalt, kopf: true, wann: 'da' },
      {
        id: 'duschen',
        name: 'Duschen, warm waschen',
        netz: 'warm',
        l: L.warm,
        kopf: true,
        wann: 'morgen',
        ab: 'wochenende',
      },
    ].filter(e => !(e.l === 0));
  }
  // how many days (and nights) a month somebody is there
  function tage(N, m) {
    let t = 0,
      n = 0;
    for (let d = 0; d < 30; d++) {
      const a = tagArt(N, m, d);
      if (a) t++;
      if (a === 2 || a === 3) n++;
    }
    return { tage: t, naechte: n };
  }
  const ANNAHMEN = [
    'Trinken und Kochen: 2,5 bis 4 Liter am Tag und Kopf.',
    'Waschen, Abwasch, warme Dusche: 8 Liter beim Tagesbesuch, 35 bis 55 Liter, wenn man bleibt. Zu Hause sind es rund 120.',
    'Handy und Laptop: 90 Wh am Tag und Kopf.',
    'Wochenende: Freitag 17 Uhr bis Sonntag 17 Uhr. Tagesbesuch: zweimal in der Woche, 10 bis 18 Uhr.',
  ];
  return { WIE, RANG, ok, da, anteil, gilt, menschen, tage, tagArt, sommer, LITER, ANNAHMEN };
})();
if (typeof window !== 'undefined') window.VSNUTZ = VSNUTZ;

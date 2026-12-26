// Messknopf (E1.6): die reinen Zahlen → Text, ohne Browser. Die Zahlen kommen aus gg/gg_messen.js
// (Bildzeiten über requestAnimationFrame, Zeichenaufrufe/Dreiecke je Bild aus dem Renderer).
// Diese Datei macht daraus nur den Text, damit sie sich unter node testen lässt
// (viz3/test/unit/gg_messen_rein.test.mjs).
// Bildzeiten in ms → n, Mittelwert, langsamste, Anteil über 50 ms, Bilder pro Sekunde
export const stat = t => {
  const n = t.length;
  if (!n) return { n: 0, ms: 0, max: 0, over: 0, bps: 0 };
  let s = 0,
    max = 0,
    ue = 0;
  for (const x of t) {
    s += x;
    if (x > max) max = x;
    if (x > 50) ue++;
  }
  return { n, ms: s / n, max, over: (ue / n) * 100, bps: 1000 / (s / n) };
};
// deutsche Zahl: 26.4 → „26,4"
export const de = (v, s = 1) => v.toFixed(s).replace('.', ',');
// große Zahlen kurz: 1500000 → „1,5 Mio.", 12345 → „12,3 Tsd."
export const zahl = v => {
  if (v >= 1e6) return de(v / 1e6).replace(/,0$/, '') + ' Mio.';
  if (v >= 1e4) return de(v / 1e3, 1).replace(/,0$/, '') + ' Tsd.';
  return String(Math.round(v));
};
// eine Zeile der Auswertung je Sektion; optionales zusatz wird angehängt
export const zeile = a => {
  const s = a.stat;
  let t = `${a.name}: ${Math.round(s.bps)} Bilder/s · Ø ${de(s.ms)} ms · langsamste ${Math.round(s.max)} ms · ${Math.round(s.over)} % über 50 ms · ${zahl(a.calls)} Zeichenaufrufe · ${zahl(a.tris)} Dreiecke je Bild`;
  if (a.zusatz) t += ` · ${a.zusatz}`;
  return t;
};
// der ganze Text: Gerät, Datum, die Sektionen, Browser
export const text = o =>
  [
    'Gartenmodus – Messung (Plan, Vogelblick, Ziehen)',
    `vom ${o.datum}`,
    `Grafik: ${o.gpu}`,
    `Bild ${o.px} · Stufe „${o.stufe}"`,
    ...o.abs.map(zeile),
    `Browser: ${o.brauser}`,
  ].join('\n');

// ===================== entwurf 5: the ideas a garden can follow, and which of them suit a plot (ENTKONZEPT, pure) =====================
// A concept is one leading thought and one language of forms, never a list of things. Every concept is drawn on the plot's own measures, so two plots never get the same garden.
//   ENTKONZEPT.KONZEPTE            [{ id, name, idee, sprache, mitte, raeume, fuell, belag, pflanz, programm, eignung(L) → { wert 0 … 1, warum } }]
//   ENTKONZEPT.fuer(L)             the concepts that suit this plot, the best first: [{ K, wert, warum }]
import { ENTWORTE } from './entwurf_worte.js';
export const ENTKONZEPT = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sonnig = L => {
    let a = 0,
      n = 0;
    for (let k = 0; k < L.R.n; k += 5)
      if (L.gebiet[k] === 1) {
        n++;
        if (L.sonne[k] >= 6) a++;
      }
    return n ? a / n : 0;
  };
  const e = (wert, satz, werte) => ({ wert: clamp(wert, 0, 1), warum: ENTWORTE.T(satz, werte) });
  const KONZEPTE = [
    {
      id: 'klar',
      name: 'Klare Linien',
      sprache: 'gerade',
      idee: 'Alles folgt den Kanten des Hauses: ein klares Rechteck Rasen, breite Beete als Rahmen, ein Weg, der eine Linie zieht.',
      mitte: { art: 'rasen', anteil: 0.32, max: 260 },
      raeume: ['ziel', 'hof', 'kueche', 'spiel', 'wasser', 'feuer', 'haeuschen'],
      fuell: ['wiese', 'obst'],
      belag: { terrasse: 'platten', weg: 'platten', platz: 'platten', neben: 'splitt' },
      holz: 'grau',
      pflanz: { sonne: ['graeser', 'praerie', 'stauden'], schatten: 'schatten', hecke: 'schnitt' },
      programm: { spiel: true },
      eignung: L => (L.typ.schmal ? e(0.74, 'Quer liegende Räume brechen die Länge.') : e(0.84, 'Passt zu fast jedem Grundstück, weil das Raster vom Haus kommt.')), // prettier-ignore
    },
    {
      id: 'diagonal',
      name: 'Über Eck',
      sprache: 'diagonal',
      idee: 'Um 45 Grad gedreht: Der Blick läuft über die längste Linie des Gartens, dadurch wirkt er größer.',
      mitte: { art: 'rasen', anteil: 0.34, max: 240 },
      raeume: ['ziel', 'hof', 'kueche', 'spiel', 'wasser', 'feuer', 'haeuschen'],
      fuell: ['wiese', 'rasen'],
      belag: { terrasse: 'platten', weg: 'splitt', platz: 'platten', neben: 'splitt' },
      pflanz: { sonne: ['stauden', 'falter', 'graeser'], schatten: 'schatten', hecke: 'schnitt' },
      programm: { spiel: true },
      eignung: L => (L.typ.breite < 5.4 ? e(0.3, 'Hier nur im Kleinen: Für die lange Diagonale ist es sehr schmal.') : L.typ.schmal || L.typ.klein ? e(0.92, 'Die Diagonale ist die längste Linie, das hilft kleinen und schmalen Gärten am meisten.') : e(0.66, 'Bringt Bewegung in ein ruhiges Rechteck.')), // prettier-ignore
    },
    {
      id: 'kreise',
      name: 'Runde Räume',
      sprache: 'kreis',
      idee: 'Runde Räume, die ineinander greifen: Rasen, Sitzplatz und Wasser als Kreise, dazwischen dichte Pflanzen.',
      mitte: { art: 'rasen', anteil: 0.34, max: 260 },
      raeume: ['ziel', 'hof', 'wasser', 'kueche', 'spiel', 'feuer', 'haeuschen'],
      fuell: ['wiese', 'obst'],
      belag: { terrasse: 'platten', weg: 'kies', platz: 'kies', neben: 'kies' },
      pflanz: { sonne: ['stauden', 'rosen', 'falter'], schatten: 'schatten', hecke: 'wolke' },
      programm: { wasser: true },
      eignung: L => (L.typ.breite < 7.5 || L.typ.garten < 100 ? e(0.35, 'Hier nur im Kleinen: kleine Kreise statt großer, dafür viel Grün dazwischen.') : L.typ.winkel ? e(0.9, 'Kreise machen aus einer schwierigen Form eine ruhige: Die schrägen Ecken verschwinden in den Beeten.') : e(0.76, 'Nimmt einem Rechteck die Strenge.')), // prettier-ignore
    },
    {
      id: 'fluss',
      name: 'Naturnah',
      sprache: 'fluss',
      idee: 'Weiche Buchten, Wiese statt Rasen am Rand, ein Teich: Der Garten sieht aus, als wäre er so gewachsen.',
      mitte: { art: 'rasen', anteil: 0.3, max: 240, name: 'Kräuterrasen' },
      raeume: ['ziel', 'hof', 'wasser', 'kueche', 'spiel', 'feuer', 'haeuschen'],
      fuell: ['wiese', 'obst', 'hain'],
      belag: { terrasse: 'platten', weg: 'kies', platz: 'kies', neben: 'mulch' },
      pflanz: { sonne: ['falter', 'praerie', 'stauden'], schatten: 'schatten', hecke: 'wild' },
      programm: { wasser: true, feuer: true },
      eignung: L => (L.typ.garten < 140 ? e(0.4, 'Hier nur im Kleinen: sanfte Bögen, für große Schwünge ist es zu eng.') : L.typ.gross || L.typ.hang > 0.08 ? e(0.92, L.typ.hang > 0.08 ? 'Weiche Linien laufen mit den Höhen, das spart Mauern.' : 'Auf viel Fläche spart Wiese die meiste Arbeit.') : e(0.82, 'Weiche Linien ohne Ecken: Der Blick läuft weiter, der Garten wirkt tiefer.')), // prettier-ignore
    },
    {
      id: 'achse',
      name: 'Achse und Rahmen',
      sprache: 'achse',
      idee: 'Ein gerader Weg aus der Tür bis zu einem Ziel, links und rechts das Gleiche: niedrige Hecken, Rosen, Lavendel.',
      mitte: { art: 'rasen', anteil: 0.3, max: 180 },
      raeume: ['ziel', 'hof', 'kueche', 'spiel', 'wasser', 'haeuschen'],
      fuell: ['obst', 'wiese'],
      belag: { terrasse: 'platten', weg: 'kies', platz: 'kies', neben: 'kies' },
      pflanz: { sonne: ['rosen', 'lavendel', 'bauern'], schatten: 'schatten', hecke: 'schnitt' },
      programm: {},
      eignung: L => (L.typ.breite < 7 || L.typ.laenge < 9 ? e(0.3, 'Hier nur im Kleinen: eine kurze Achse, denn an den Seiten fehlt der Platz.') : L.typ.hang > 0.08 ? e(0.3, 'Mit Stufen: Am Hang geht die gerade Linie bergauf und bergab.') : L.typ.winkel ? e(0.5, 'Nur der Teil am Haus kann gespiegelt werden.') : e(0.78, 'Der Blick aus der Tür bekommt ein Ziel.')), // prettier-ignore
    },
    {
      id: 'ernte',
      name: 'Ernte zuerst',
      sprache: 'gerade',
      idee: 'Der sonnigste Platz gehört dem Gemüse, dahinter Obst im Gras, Beeren an der Grenze. Schön ist er trotzdem.',
      mitte: { art: 'rasen', anteil: 0.16, max: 90 },
      raeume: ['kueche', 'hof', 'haeuschen', 'ziel', 'spiel', 'wasser'],
      fuell: ['obst', 'wiese'],
      belag: { terrasse: 'platten', weg: 'splitt', platz: 'splitt', neben: 'mulch' },
      pflanz: { sonne: ['bauern', 'falter', 'stauden'], schatten: 'schatten', hecke: 'beeren' },
      programm: { gemueseMal: 2.4, haus: 'gewaechs', obst: true },
      eignung: L => {
        const s = sonnig(L);
        return L.typ.garten < 90 ? e(0.35, 'Hier nur im Kleinen: ein paar Beete, die reichen für Salat, Kräuter und Tomaten.') : s < 0.35 ? e(0.35, 'Viel Schatten: Die Beete liegen dort, wo die Sonne am längsten hinkommt.') : e(0.62 + 0.25 * s, 'Auf {p} Prozent des Gartens scheint lange genug die Sonne.', { p: Math.round(s * 100) }); // prettier-ignore
      },
    },
    {
      id: 'wild',
      name: 'Waldrand und Wiese',
      sprache: 'fluss',
      idee: 'Eine Lichtung am Haus, darum herum Sträucher, Obst und kleine Bäume in Stufen, dazwischen ein gemähter Pfad.',
      mitte: { art: 'wiese', anteil: 0.36, max: 420, name: 'Lichtung' },
      raeume: ['ziel', 'hof', 'feuer', 'wasser', 'kueche', 'haeuschen', 'spiel'],
      fuell: ['obst', 'hain', 'wiese'],
      belag: { terrasse: 'holz', weg: 'gras', platz: 'splitt', neben: 'mulch' },
      pflanz: { sonne: ['falter', 'praerie'], schatten: 'schatten', hecke: 'wild' },
      programm: { feuer: true, wasser: true, obst: true, pflege: 1 },
      eignung: L => (L.typ.garten < 280 ? e(0.38, 'Hier nur im Kleinen: eine kleine Lichtung, ringsum dicht bepflanzt.') : L.typ.gross ? e(0.95, 'So viel Fläche pflegt sich als Wiese und Waldrand fast von selbst.') : e(0.72, 'Wenig Arbeit, viel Leben.')), // prettier-ignore
    },
  ];
  const fuer = L =>
    KONZEPTE.map(K => ({ K, ...K.eignung(L) })).sort((a, b) => b.wert - a.wert || KONZEPTE.indexOf(a.K) - KONZEPTE.indexOf(b.K)); // prettier-ignore
  return { KONZEPTE, fuer, sonnig };
})();

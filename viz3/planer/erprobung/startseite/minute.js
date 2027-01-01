// What the minute says, second by second (pure: start.js shows it, planer_startseite.test.mjs reads it). The film is cut to these times: dreh/schnitt.py.
//   KAPITEL [{ t, name }] the marks under the rule      WORTE [{ t, titel, satz }] what stands beside the button from second t on
export const SEKUNDEN = 60;
export const KAPITEL = [
  { t: 0, name: 'Adresse' },
  { t: 10, name: 'Garten von heute' },
  { t: 20, name: 'Vorschläge' },
  { t: 35, name: 'Hindurchgehen' },
  { t: 43, name: 'Abend, Winter' },
  { t: 50, name: 'Plan' },
];
export const WORTE = [
  { t: 0, titel: 'Adresse.', satz: 'Du gibst sie ein, und der Planer sucht dein Grundstück auf dem Luftbild.' },
  { t: 6, titel: 'Adresse.', satz: 'Die Grenze zeichnet er von selbst. Passt sie, geht es weiter.' },
  { t: 10, titel: 'Garten von heute.', satz: 'Haus, Bäume und Gefälle stehen schon da. Was nicht stimmt, rückst du zurecht.' },
  { t: 20, titel: 'Vorschläge.', satz: 'Ein Klick legt einen fertigen Garten auf dein Grundstück, hier einen für Selbstversorger.' },
  { t: 25.4, titel: 'Vorschläge.', satz: 'Jeder ist für genau deine Fläche gezeichnet, auch der moderne.' },
  { t: 30.4, titel: 'Vorschläge.', satz: 'Oder ein Naturgarten mit Blumenwiese und einem Weg aus Stein.' },
  { t: 35, titel: 'Hindurchgehen.', satz: 'Dann gehst du hinein und schaust, wie es sich anfühlt.' },
  { t: 38.6, titel: 'Hindurchgehen.', satz: 'Ein Klick setzt einen Apfelbaum. So groß ist er in zehn Jahren.' },
  { t: 43, titel: 'Abend, Winter.', satz: 'Stell die Uhr auf Abend.' },
  { t: 47.4, titel: 'Abend, Winter.', satz: 'Und den Kalender auf Dezember.' },
  { t: 50, titel: 'Plan.', satz: 'Zum Schluss druckst du ihn im Maßstab, mit Pflanzliste, Einkaufsliste und geschätzten Preisen.' },
];
const letztes = (L, t) => {
  let i = 0;
  while (i + 1 < L.length && L[i + 1].t <= t + 1e-6) i++;
  return i;
};
export const kapitelBei = t => letztes(KAPITEL, t);
export const bei = t => WORTE[letztes(WORTE, t)];

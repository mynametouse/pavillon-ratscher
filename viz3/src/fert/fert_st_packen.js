// V39: checking and packing, as one watches it (fert/fert_station.js) – drawn in gg/gg_fs_packen.js
import { FSTATION } from './fert_station.js';
const cm = v => (Math.round(v) / 10).toString().replace('.', ',');
FSTATION.neu({
  id: 'pruefen',
  schritt: 'kontrolle',
  wege: ['auge', 'lehre'],
  kap: 'packen',
  schritte: (B, weg) => [
    ['lineal', 8, 'Ist es eben?', weg === 'lehre' ? 'Streiflicht von der Seite, das Haarlineal dreimal quer und einmal schräg: Kein Licht darunter heißt eben.' : 'Das Lineal dreimal quer und einmal schräg auflegen, gegen das Licht schauen: Kein Spalt heißt eben.'], // prettier-ignore
    ['dicke', weg === 'lehre' ? 5.5 : 7.5, weg === 'lehre' ? 'Durch die Lehre schieben' : 'Mit dem Messschieber nachmessen', weg === 'lehre' ? `Die Brücke steht auf ${cm(B.h)} cm. Klemmt nichts und wackelt nichts, stimmt die Dicke überall.` : `${cm(B.h)} cm soll es dick sein, an jeder Stelle gleich.`], // prettier-ignore
    ['kante', 7, 'Mit der Hand über Fläche und Kanten', 'Was man fühlt, sieht man nach dem ersten Abwasch. Raue Stellen gehen zurück zum Schleifen.'], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'packen',
  schritt: 'verpacken',
  wege: ['hand', 'platz'],
  kap: 'packen',
  schritte: (B, weg) =>
    [
      ['papier', 7.5, 'In Papier einschlagen', 'Das Brett liegt auf dem Bogen: erst die vordere Seite darüber, dann die hintere, zuletzt die Enden.'],
      weg === 'hand' && ['falten', 9.5, 'Karton falten', 'Flach vom Stapel, aufdrücken, auf den Kopf: erst die kurzen Laschen, dann die langen, ein Streifen Klebeband.'],
      ['karton', weg === 'platz' ? 8.8 : 5.5, weg === 'platz' ? 'Karton in Passform' : 'Hinein damit', weg === 'platz' ? 'Er steht schon bereit, eine Größe je Brettgröße.' : 'Die hintere Kante zuerst, so stößt sich keine Ecke.'],
      ['set', 7.6, 'Das Pflegeset dazu', 'Leinölfirnis, Schleifschwamm und Tuch, obenauf der Zettel mit der Pflege.'],
      ['zu', 7.5, 'Zu und kleben', 'Erst die kurzen Laschen, dann die langen, ein Streifen Klebeband darüber.'],
      ['weg', 7, 'Ein Paket mehr', 'Adresse darauf, ab auf den Stapel für den Paketdienst.', { schau: 'paket' }],
    ].filter(Boolean), // prettier-ignore
});

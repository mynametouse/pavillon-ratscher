// V39: checking and packing, as one watches it (fert/fert_station.js) – drawn in gg/gg_fs_packen.js
import { FSTATION } from './fert_station.js';
const cm = v => (Math.round(v) / 10).toString().replace('.', ',');
FSTATION.neu({
  id: 'pruefen',
  schritt: 'kontrolle',
  wege: ['auge', 'lehre'],
  kap: 'packen',
  schritte: (B, weg) => [
    ['lineal', 6.5, 'Ist es eben?', weg === 'lehre' ? 'Streiflicht von der Seite, das Haarlineal dreimal quer und einmal schräg: Kein Licht darunter heißt eben.' : 'Das Lineal dreimal auflegen und gegen das Licht schauen: Kein Spalt heißt eben.'], // prettier-ignore
    ['dicke', 5, weg === 'lehre' ? 'In die Lehre schieben' : 'Mit dem Messschieber nachmessen', `${cm(B.h)} cm soll es dick sein, an allen vier Ecken gleich.`], // prettier-ignore
    ['kante', 5.5, 'Mit der Hand über Fläche und Kanten', 'Was man fühlt, sieht der Kunde nach dem ersten Abwasch. Raue Stellen gehen zurück zum Schleifen.'], // prettier-ignore
  ],
});
FSTATION.neu({
  id: 'packen',
  schritt: 'verpacken',
  wege: ['hand', 'platz'],
  kap: 'packen',
  schritte: (B, weg) => [
    [
      'papier',
      7,
      'In Papier einschlagen',
      'Das Brett liegt auf dem Bogen, erst die vordere Seite darüber, dann die hintere.',
    ],
    ['karton', 8, weg === 'platz' ? 'Karton in Passform' : 'Karton falten', weg === 'platz' ? 'Er steht schon bereit, eine Größe je Brettgröße.' : 'Boden zu, Laschen auf, dann das Brett hinein.'], // prettier-ignore
    ['set', 6, 'Das Pflegeset dazu', 'Leinölfirnis, Schleifschwamm und Tuch, dazu der Zettel mit der Pflege.'],
    ['zu', 7, 'Zu und kleben', 'Erst die kurzen Laschen, dann die langen, ein Streifen Klebeband darüber.'],
    ['weg', 6, 'Ein Paket mehr', 'Adresse darauf, ab auf den Stapel für den Paketdienst.', { schau: 'paket' }],
  ],
});

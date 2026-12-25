// V39: the arm at work, a person beside it (fert/fert_station.js) – drawn in gg/gg_fs_arm.js, the cell they all play in: gg/gg_fertigung_zelle.js
// V42 (Falko, 25.12.2026, 0:17: „Ich werde mir ja wohl nicht 2 Greifarme holen, sondern einen mit unterschiedlichen Greifern“): kopf – what the arm wears, dock – what stands docked before
// it. What the arm's scene before this one has left (o.vor) is changed first, by hand: 'greifer', 'andocken'
import { FSTATION } from './fert_station.js';
const GERAET = {
    schleiftisch: ['Der Schleiftisch', 'den Schleiftisch auf seinen Platz'],
    tauchbad: ['Das Tauchbad', 'das Tauchbad auf seinen Platz'],
    laser: ['Der Laser', 'den Laser auf seinen Platz'],
    rollenbahn: ['Die Rollenbahn', 'die Rollenbahn auf ihren Platz'],
  },
  KOPF = { greifer: 'den Greifer', teller: 'den Schleifkopf' };
// the table for sanding and the one for packing are one: rollers, for sanding a plate with suckers lies on them
const TISCH = /^(schleiftisch|rollenbahn)$/,
  nurPlatte = (vor, dock) => !!vor && vor.dock !== dock && TISCH.test(vor.dock) && TISCH.test(dock);
function vorher(kopf, dock, vor) {
  const L = [];
  if (vor && KOPF[vor.kopf] && vor.kopf !== kopf)
    L.push(['greifer', 7, 'Greifer wechseln', `Hebel auf, ${KOPF[vor.kopf]} an die Säule hängen, ${KOPF[kopf]} ansetzen, Hebel zu. Es ist immer derselbe Arm.`]); // prettier-ignore
  if (vor && GERAET[vor.dock] && vor.dock !== dock)
    L.push(
      nurPlatte(vor, dock)
        ? ['andocken', 3.8, 'Saugerplatte herunter', 'Sie kommt in ihr Fach unter den Rollen. Der Tisch bleibt, wo er ist.']
        : ['andocken', 6.8, GERAET[dock][0] + ' kommt an den Arm', `Bolzen lösen, ${GERAET[vor.dock][1]} am Rand rollen, ${dock === 'tauchbad' ? 'das Bad' : dock === 'laser' ? 'den Laser' : 'den Tisch'} heran, einrasten. So steht jedes Gerät immer genau gleich.`] // prettier-ignore
    );
  return L;
}
// its first scene of all: did it serve the router, it still wears the yoke. Each step has that as `davor`, the scene draws by it
const davor = o => (o && (o.vor || (o.wege && o.wege.wenden === 'arm' && { kopf: 'greifer', dock: '' }))) || null;
// a scene of the arm: the steps before it, then its own ones; the first of them takes `weit` seconds longer when he comes from the dock
const szene = (id, schritt, kap, kopf, dock, weit, S) =>
  FSTATION.neu({
    id,
    schritt,
    wege: ['arm'],
    kap,
    kopf,
    dock,
    schritte: (B, weg, o) => {
      const vor = davor(o),
        V = vorher(kopf, dock, vor),
        mehr = V.length ? weit + (nurPlatte(vor, dock) ? 0.8 : 0) : 0; // (then the carton does not come with the table)
      return [...V, ...S].map(([teil, d, text, tun, x], i) => [teil, i === V.length ? d + mehr : d, text, tun, vor ? { ...x, davor: vor } : x]); // prettier-ignore
    },
  });
szene('arm_laser', 'gravur', 'gravur', 'greifer', 'laser', 2.6, [
  [
    'legt',
    5.4,
    'Auf den Heber legen',
    'Die Bretter kommen auf den Heber. Er hält das oberste immer auf gleicher Höhe.',
  ],
  ['start', 5, 'Knopf drücken, hinter die Linie', 'Ab jetzt arbeitet der Arm, im gelben Feld steht niemand mehr.'],
  ['holt', 6.6, 'Der Arm legt ein', 'Greifer auf, an beiden Schmalseiten fassen, heben, schwenken, in den Laser.'],
  ['brennt', 7, 'Linie für Linie', 'Deckel zu, der Strahl brennt das Zeichen ein, der Rauch wird abgesaugt. Rund acht Minuten je Brett.'], // prettier-ignore
  ['stapel', 8.4, 'Heraus auf die Ablage', 'Und gleich das nächste. Allein bleibt der Laser trotzdem nie, einer ist immer in der Nähe.'], // prettier-ignore
]);
szene('arm_tauch', 'oelen', 'oel', 'greifer', 'tauchbad', 2.6, [
  ['legt', 5.4, 'Auf den Heber legen', 'Fertig geschliffen und entstaubt. Was jetzt noch an Staub darauf liegt, schwimmt später im Öl.'], // prettier-ignore
  ['deckel', 4.4, 'Deckel auf', 'Das Bad ist nur offen, solange es gebraucht wird. An der Luft wird das Öl zäh.'],
  ['start', 3.4, 'Knopf drücken, hinter die Linie', 'Der Arm fährt erst los, wenn niemand mehr im gelben Feld steht.'],
  ['holt', 5.6, 'Der Arm holt das oberste', 'Er fasst es an beiden Schmalseiten und schwenkt es über das Bad.'],
  ['taucht', 6.2, 'Schräg ins Öl', 'Mit einer Längskante zuerst, dann waagerecht: So bleibt kaum Luft darunter.'],
  ['tropft', 5, 'Abtropfen lassen', 'Heraus und auf die Kante gedreht. Was abläuft, fließt ins Bad zurück.'],
  ['wagen', 6.8, 'In den Rechen', 'Auf der Kante zwischen die Stäbe. Luft kommt an beide Seiten, das Öl zieht ein.'],
  ['wischt', 9.6, 'Abwischen, auf den Rollwagen', 'Nach einer Viertelstunde abwischen, was noch steht. Zwei Tage, bis man es anfassen kann. Deckel zu.'], // prettier-ignore
]);
szene('arm_packen', 'verpacken', 'packen', 'greifer', 'rollenbahn', 1, [
  ['karton', 7.2, 'Karton in Passform', 'Laschen auf, über die Rollen bis an den Anschlag, dann der Knopf.'],
  ['greift', 6.6, 'Der Arm legt ein', 'Senkrecht hinein, damit sich keine Ecke stößt. Der Greifer öffnet erst, wenn das Brett liegt.'], // prettier-ignore
  ['set', 9, 'Das Pflegeset dazu', 'Ein Bogen Papier, dann Leinölfirnis, Schleifschwamm und Tuch. Der Arm holt schon das nächste Brett.'], // prettier-ignore
  ['zu', 7.5, 'Zu und kleben', 'Erst die kurzen Laschen, dann die langen, ein Streifen Klebeband darüber.'],
  ['weg', 6, 'Ein Paket mehr', 'Auf den Rollwagen damit. Kartons sind für Hände gemacht: Falten und Kleben bleibt beim Menschen.', { schau: 'paket' }], // prettier-ignore
]);
szene('arm_schleif', ['schleifen', 'fein'], 'hand', 'teller', 'schleiftisch', 1.6, [
  ['legt', 5.8, 'Auf die Sauger legen', 'Unterdruck hält das Brett von unten fest, so bleiben Fläche und Kanten frei.'],
  ['start', 3.8, 'Knopf drücken, hinter die Linie', 'Die Bleistiftstriche zeigen später, wo der Teller schon war.'],
  ['flaeche', 9, 'Bahn neben Bahn', 'Immer gleich schnell und gleich fest: Zu viel Druck gibt Mulden. Der Staub geht durch den Schlauch.'], // prettier-ignore
  [
    'kanten',
    8.5,
    'Dann die Kanten',
    'Der Teller klappt hoch: hinten, links und rechts. Die vierte kommt nach dem Wenden.',
  ],
  ['wendet', 6.8, 'Wenden', 'Der Arm steht still, erst dann greift jemand hinein. Hebel auf, umdrehen, Hebel zu.'],
  ['zweite', 10.2, 'Die andere Seite', 'Rille und Fasen bleiben Handarbeit, für die ist der Teller zu groß.'],
]);

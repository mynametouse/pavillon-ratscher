// ===================== entwurf 12: the library of gardens – one for everybody (ENTVORLAGEN, pure) =====================
// Falko, 28.12.2026, 15:52: „Ich will nur nicht, dass es 10 oder 20 verschiedene Arten von Vorlagen gibt … Ich hätte gerne eine Vorlagenbibliothek … und es sollten keine doppelt erstellt werden.“
// Before there were three collections: eleven gardens to feel at home in (gbau/gb_ideen_gaerten.js), eight styles (gb_ideen_daten.js GESTALT) and the seven ideas of the engine (ENTKONZEPT).
// Now every theme is here once, for every plot. What the seven ideas know is how the lines of a garden run; a template says what it is about and which lines suit it, and the plot chooses.
//   ENTVORLAGEN.LISTE          [{ id, name, kurz, idee, such, alt, formen, ecken, … }]
//        such     words the search finds it by, the names of the merged ones among them
//        alt      { fertig | stil: id } the garden of the old collections with this name (its voice in the tour, its paint and roofs: gg/gg_ideen.js)
//        formen   [[id of a concept, how well it suits the theme 0 … 1]]   the plot decides among them; antworten.form: somebody has said which lines he likes
//        ecken    [[id of a ready-made corner (entwurf_ecken.js), from how many square metres of garden]]   the first is what the garden is about, it chooses its place early
//        licht    { art: 'laterne-haken' | 'wegleuchten', abstand: metres between two lights along the ways, max, kette: the string of lights from the tree of a court to the house }
//        beete    how much more or less of it is planted than usual (1)
//        grund    what lies under the shrubs: 'saum' high grass, 'mulch' bark (without it: grass with round lines, bark with straight ones)
//        blick    the pieces one is led to and shown (their st, entwurf_dinge.js), when it is not the first corner
//        sicht    { st: 'vorn' }: such a piece is looked at from where its seat looks to – over the pond, say (gbau/gb_ideen_blick.js)
//        mitte, raeume, fuell, belag, holz, pflanz, programm: as in ENTKONZEPT, over what the concept says (mitte.art 'platz': no lawn, a paved or gravelled middle; fuell []: no meadow either)
//        passt    (L) → is it for this plot at all: a template for a court or for a narrow strip says so (without it: for every plot)
//        mal      (L) → how much better or worse than its lines alone it suits this plot (1), with the reason: [1.15, 'sentence']
//        kulissen up to so many hedges that reach half across, from one side and then from the other: rooms one behind the other (entwurf_plan.js)
//        inseln   the plantings of the islands in a middle of gravel      mulde: a hollow the rain of the roof runs into, planted      hofbaum: a tree with a bench round it in the paving
//        ranken   { sonne, schatten }: what climbs up the walls
//        on a slope:  hang     so many level steps of lawn (entwurf_plan.js hangRasen); without it the slope stays a meadow
//                     unter    what the ground under shrubs is planted with where one sits and walks beside it, where else bark would lie open: 'decke' ground cover, 'kiesbeet' plants in
//                              chippings, where it is sunny and not steep (entwurf_pflanzung.js)
//                     baender  what grows in the bands that lie across it, one planting after the other ('wolke': a wave of clipped evergreens); without it there are none (baender)
//                     mauer    what holds its level places and stairs: 'beton' | 'gabionen' | 'palisaden'; without it dry walls of natural stone (grund/entwuerfe/entw_motor.js)
//   ENTVORLAGEN.mitForm(K, form)       the same template with other lines
//   ENTVORLAGEN.blicke(id, items, teile?)   the pieces of a garden as it lies (their st) that one is led to and shown, the template's own first; teile: on a large plot the pond, the beds, the
//        hut of one of its parts ('ent-z1-wasser') count as those the template names
//   ENTVORLAGEN.fuer(L, antworten)     the templates for this plot, what suits it best first: [{ K, wert, warum, eigen: said of this theme, not of its lines }]   K: a concept with the theme in it, always the same object for the same two
import { ENTKONZEPT } from './entwurf_konzept.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTVORLAGEN = (() => {
  const LISTE = [
    {
      id: 'waldgarten',
      name: 'Waldgarten',
      kurz: 'Lichtung, essbare Inseln, Beeren, Nüsse',
      idee: 'Eine Lichtung in der Sonne, ringsum Inseln aus Obst, Beeren und Kräutern, die einander helfen.',
      such: 'Waldrandgarten Waldrand und Wiese Wildgarten Permakultur essbar ernähren Nüsse Pilze Obst Beeren Mischkultur wenig Arbeit',
      alt: { fertig: 'waldgarten' },
      formen: [['wild', 1], ['fluss', 0.92]], // prettier-ignore
      ecken: [['insel-apfel', 260], ['insel-beeren', 200], ['insel-schatten', 420], ['insel-nuss', 600], ['insel-pilz', 900]], // prettier-ignore
      strauchig: true,
      mitte: { art: 'wiese', anteil: 0.3, max: 360, name: 'Lichtung' },
      belag: { terrasse: 'holz', weg: 'mulch', platz: 'splitt', neben: 'mulch' },
      pflanz: { sonne: ['essbar', 'falter'], hecke: 'wild', haus: ['quitte', 'mispel'], rand: ['kornelkirsche', 'wildapfel', 'felsenbirne'], strauch: ['aronia', 'hasel', 'holunder', 'johannisbeere-gold', 'hundsrose', 'jostabeere'] }, // prettier-ignore
      programm: { feuer: false, wasser: false, obst: true },
      licht: { abstand: 10, max: 6 },
    },
    {
      id: 'naturgarten',
      name: 'Naturgarten',
      kurz: 'Teich, Blumenwiese, Bienen, Wildhecke',
      idee: 'Ein Teich, eine Wiese voller Blumen, und ringsum darf wachsen, was hier zu Hause ist.',
      such: 'Naturnah Bienenwiese Bienen Insekten Schmetterlinge Igel Vögel heimisch wild Blumenwiese',
      alt: { stil: 'naturgarten' },
      formen: [['fluss', 1], ['wild', 0.95], ['kreise', 0.8]], // prettier-ignore
      ecken: [['bienenplatz', 260], ['insel-hummel', 380], ['trockenmauer', 700]], // prettier-ignore
      mitte: { art: 'wiese', anteil: 0.34, max: 420, name: 'Blumenwiese' },
      belag: { terrasse: 'holz', weg: 'kies', platz: 'kies', neben: 'mulch' },
      pflanz: { sonne: ['falter', 'praerie'], hecke: 'wild', haus: ['felsenbirne', 'kornelkirsche'], strauch: ['holunder', 'hundsrose', 'gemeiner-schneeball', 'weissdorn', 'pfaffenhuetchen'] }, // prettier-ignore
      programm: { wasser: true, teich: 1.4, feuer: false, natur: true },
      licht: { abstand: 11, max: 4 },
    },
    {
      id: 'familiengarten',
      name: 'Familiengarten',
      kurz: 'Spielwiese, Schaukel, Naschbeeren, Feuer',
      idee: 'Feuer, Tisch und Schaukel schauen auf die Wiese: So sieht man von jedem Platz, was gespielt wird.',
      such: 'Kinder Enkel spielen Schaukel Sandkasten Toben Stockbrot',
      alt: { fertig: 'familiengarten' },
      formen: [['fluss', 1], ['kreise', 1], ['klar', 0.92], ['diagonal', 0.92]], // prettier-ignore
      grund: 'saum',
      blick: ['ent-ecke-picknick', 'ent-ecke-feuerplatz'],
      ecken: [['feuerplatz', 300], ['picknick', 520], ['insel-beeren', 380]], // prettier-ignore
      mitte: { art: 'rasen', anteil: 0.38, max: 340, name: 'Spielwiese' },
      hang: 2, // so many steps of lawn on a slope (entwurf_plan.js hangRasen); without it the slope stays a meadow
      belag: { weg: 'kies', platz: 'splitt', neben: 'kies' },
      pflanz: { sonne: ['bauern', 'falter'], hecke: 'schnitt', haus: ['felsenbirne', 'mispel'], strauch: ['johannisbeere-rot', 'himbeere-sommer', 'aronia', 'forsythie', 'jostabeere'] }, // prettier-ignore
      programm: { personen: 5, spiel: true, wasser: false, feuer: false, obst: true },
      licht: { abstand: 9, max: 6 },
    },
    {
      id: 'abendgarten',
      name: 'Abendgarten',
      kurz: 'Laternen, Feuer, weiße Blüten, Sterne',
      idee: 'Laternen führen zum Feuer, und was blüht, blüht weiß: So bleibt der Garten hell, wenn die Sonne weg ist.',
      such: 'Sternengarten Sterne Nacht Licht Laternen Lichterkette Kerzen romantisch Feierabend',
      alt: { fertig: 'abendgarten' },
      formen: [['kreise', 1], ['fluss', 0.95], ['diagonal', 0.92]], // prettier-ignore
      grund: 'saum',
      ecken: [['feuerplatz', 170], ['kerzentisch', 260], ['sterne', 560], ['abendbank', 420]], // prettier-ignore
      belag: { weg: 'splitt', platz: 'splitt', neben: 'splitt' },
      pflanz: { sonne: ['weiss', 'graeser'], hecke: 'wolke', haus: ['zierapfel', 'felsenbirne'], strauch: ['pfeifenstrauch', 'rispenhortensie', 'gemeiner-schneeball', 'holunder'] }, // prettier-ignore
      baender: ['weiss', 'graeser'],
      programm: { feuer: false, wasser: false },
      licht: { abstand: 6.2, max: 14 },
    },
    {
      id: 'selbstversorger',
      name: 'Selbstversorger',
      kurz: 'Gemüse, Obst, Gewächshaus, Kompost',
      idee: 'Kurze Wege von der Ernte in die Küche: Gemüse in der Sonne, Obst daneben, der Kompost in Reichweite.',
      such: 'Ernte zuerst Nutzgarten Küchengarten Gemüse Hochbeet Tomaten Obst Beeren Vorrat essbar',
      alt: { stil: 'selbstversorger' },
      formen: [['ernte', 1]],
      grund: 'saum',
      blick: ['ent-kueche', 'ent-ecke-insel-beeren'],
      ecken: [['insel-beeren', 420], ['kraeuterspirale', 520], ['insel-apfel', 900]], // prettier-ignore
      pflanz: { sonne: ['bauern', 'essbar', 'falter'], hecke: 'beeren', haus: ['quitte', 'mispel'] },
      licht: { abstand: 11, max: 5 },
    },
    {
      id: 'bauerngarten',
      name: 'Bauerngarten',
      kurz: 'Gerader Weg, Gemüse, Stauden, Obst',
      idee: 'Ein gerader Weg, links und rechts Beete, darin Gemüse, Kräuter und Blumen durcheinander, dahinter die Obstwiese.',
      such: 'Achse und Rahmen Wegekreuz Buchs Kloster ländlich Dahlien Stockrosen',
      alt: { stil: 'bauerngarten' },
      formen: [['achse', 1], ['klar', 0.9], ['kreise', 0.75]], // prettier-ignore
      grund: 'saum',
      blick: ['ent-kueche', 'ent-ecke-kraeuterspirale'],
      ecken: [['kraeuterspirale', 320], ['bienenplatz', 700]], // prettier-ignore
      fuell: ['obst', 'wiese'],
      belag: { weg: 'kies', platz: 'kies', neben: 'kies' },
      holz: 'gruen',
      pflanz: { sonne: ['bauern', 'rosen', 'kraeuter'], hecke: 'schnitt', haus: ['quitte', 'zierapfel'], strauch: ['flieder', 'pfeifenstrauch', 'johannisbeere-rot', 'hundsrose'] }, // prettier-ignore
      baender: ['bauern', 'kraeuter'],
      programm: { gemueseMal: 1.5, obst: true, spiel: false, wasser: false },
      licht: { abstand: 9, max: 7 },
    },
    {
      id: 'rosengarten',
      name: 'Rosengarten',
      kurz: 'Rosenbogen, Lavendel, Kräuter, Duft',
      idee: 'Unter einem Rosenbogen hindurch zu einer Bank mitten im Duft: Rosen, Lavendel und Salbei in Griffweite.',
      such: 'Duftgarten Duft Kräuter Lavendel Rosenbogen romantisch',
      alt: { fertig: 'rosenbogen' },
      formen: [['achse', 1], ['kreise', 1], ['fluss', 0.88]], // prettier-ignore
      grund: 'saum',
      ecken: [['rosenbogen', 150], ['kraeuterspirale', 300], ['abendbank', 520]], // prettier-ignore
      belag: { weg: 'kies', platz: 'kies', neben: 'kies' },
      holz: 'weiss',
      beete: 1.25,
      pflanz: { sonne: ['rosen', 'lavendel', 'stauden'], hecke: 'schnitt', haus: ['zierapfel', 'quitte'], strauch: ['flieder', 'pfeifenstrauch', 'hundsrose', 'weigelie'] }, // prettier-ignore
      baender: ['rosen', 'lavendel'],
      programm: { spiel: false, wasser: false },
      licht: { abstand: 9, max: 6 },
    },
    {
      id: 'wassergarten',
      name: 'Wassergarten',
      amBach: 'Bachgarten',
      kurz: 'Teich, Steg, Plätze am Wasser',
      idee: 'Alles führt ans Wasser: ein Steg, eine Bank, und am Ufer wächst, was nasse Füße mag.',
      such: 'Bachgarten Bach Teich Steg Libellen Schilf Seerosen',
      alt: { fertig: 'bachgarten' },
      formen: [['fluss', 1], ['kreise', 0.95], ['diagonal', 0.85]], // prettier-ignore
      blick: ['ent-wasser', 'ent-ecke-teich'],
      sicht: { 'ent-ecke-teich': 'vorn' },
      ecken: [['teich', 210], ['leseecke', 480], ['abendbank', 650]], // prettier-ignore
      belag: { terrasse: 'holz', weg: 'kies', platz: 'kies', neben: 'mulch' },
      pflanz: { sonne: ['falter', 'graeser'], hecke: 'wild', haus: ['felsenbirne', 'salweide'], strauch: ['roter-hartriegel', 'holunder', 'gemeiner-schneeball', 'faulbaum'] }, // prettier-ignore
      baender: ['falter', 'graeser'],
      programm: { wasser: true, spiel: false, feuer: false },
      licht: { abstand: 9, max: 6 },
    },
    {
      id: 'tafelgarten',
      name: 'Tafelgarten',
      kurz: 'Lange Tafel, Grill, Lichter, Schnittblumen',
      idee: 'Alles führt zu einem langen Tisch: das Licht darüber, der Grill daneben, die Blumen für die Vase am Rand.',
      such: 'Gäste Feste Feiern Grillen Essen Freunde Lichterkette',
      alt: { fertig: 'tafelgarten' },
      formen: [['klar', 1], ['diagonal', 1], ['kreise', 0.95]], // prettier-ignore
      grund: 'saum',
      blick: ['ent-ecke-grillabend', 'ent-ecke-kaffeetafel'],
      ecken: [['kaffeetafel', 210], ['grillabend', 420], ['musikecke', 800]], // prettier-ignore
      pflanz: { sonne: ['bauern', 'stauden'], hecke: 'schnitt', haus: ['kugeltrompetenbaum', 'felsenbirne'], strauch: ['flieder', 'rispenhortensie', 'forsythie', 'hundsrose'] }, // prettier-ignore
      baender: ['stauden', 'bauern'],
      programm: { personen: 8, spiel: false, wasser: false },
      licht: { abstand: 7.5, max: 9 },
    },
    {
      id: 'haengematte',
      name: 'Hängemattengarten',
      kurz: 'Hängematte, Lesesessel, hohes Gras',
      idee: 'Hohes Gras, ein paar Bäume, eine Hängematte. Mehr braucht es nicht.',
      such: 'Ruhe Entspannen Nichtstun lesen faul wenig Arbeit pflegeleicht',
      alt: { fertig: 'haengematte' },
      formen: [['wild', 1], ['fluss', 0.95]], // prettier-ignore
      ecken: [['haengematte', 200], ['leseecke', 380], ['abendbank', 600]], // prettier-ignore
      blick: ['ent-ecke-haengematte', 'ent-matte', 'ent-ecke-leseecke'],
      beete: 0.5,
      pflanz: { sonne: ['graeser', 'praerie'], hecke: 'wild', haus: ['felsenbirne', 'kornelkirsche'], strauch: ['hasel', 'hundsrose', 'gemeiner-schneeball', 'holunder'] }, // prettier-ignore
      programm: { feuer: false, wasser: false, gemueseMal: 0.5 },
      licht: { abstand: 10, max: 5 },
    },
    {
      id: 'modern',
      name: 'Modern',
      kurz: 'Rasen, Gräser, klare Kanten',
      idee: 'Ein ruhiges Stück Rasen, breite Bänder aus Gräsern, eine geschnittene Hecke. Wenig, aber genau.',
      such: 'Klare Linien Über Eck weich und modern Architektur minimalistisch Stahl Gräser',
      alt: { stil: 'modern' },
      formen: [['klar', 1], ['diagonal', 1]], // prettier-ignore
      ecken: [['kerzentisch', 380], ['abendbank', 600]], // prettier-ignore
      hang: 1,
      holz: 'grau',
      pflanz: { sonne: ['graeser', 'praerie'], hecke: 'schnitt', haus: ['kugelahorn', 'felsenbirne'], rand: ['felsenbirne', 'zierkirsche', 'feldahorn'], strauch: ['rispenhortensie', 'berberitze', 'eibe'] }, // prettier-ignore
      baender: ['graeser', 'praerie'],
      unter: 'decke',
      mauer: 'beton',
      programm: { spiel: false, wasser: false },
      licht: { art: 'wegleuchten', abstand: 7, max: 6 },
    },
    {
      id: 'landhaus',
      name: 'Landhausgarten',
      kurz: 'Großer Rasen, Staudenbeete, Rosenbogen',
      idee: 'Ein Rasen wie ein See, und an beiden Ufern Staudenbeete, die mit jedem Monat ihre Farbe wechseln.',
      such: 'Runde Räume englisch England Cottage Rabatte Border Stauden',
      alt: { stil: 'landhaus' },
      formen: [['fluss', 1], ['kreise', 1]], // prettier-ignore
      blick: ['ent-ecke-fruehstueck', 'ent-ecke-rosenbogen'],
      ecken: [['rosenbogen', 260], ['fruehstueck', 380], ['leseecke', 700]], // prettier-ignore
      beete: 1.5,
      mitte: { art: 'rasen', anteil: 0.4, max: 420, name: 'Rasen' },
      hang: 1,
      belag: { weg: 'kies', platz: 'kies', neben: 'kies' },
      holz: 'weiss',
      pflanz: { sonne: ['stauden', 'rosen'], hecke: 'schnitt', haus: ['tulpenmagnolie', 'zierkirsche'], strauch: ['flieder', 'weigelie', 'rispenhortensie', 'pfeifenstrauch'] }, // prettier-ignore
      baender: ['stauden', 'rosen'],
      programm: { spiel: false, wasser: false, feuer: false },
      licht: { abstand: 9, max: 7 },
    },
    {
      id: 'mediterran',
      name: 'Mediterran',
      kurz: 'Kies, Lavendel, warme Mauer, Boule',
      idee: 'Warmer Kies, graues Laub und eine Mauer, die am Abend noch Wärme abgibt: ein Stück Süden, das den Winter übersteht.',
      such: 'Süden Italien Toskana Provence Olive Oliven winterhart trocken Urlaub',
      alt: { stil: 'mediterran' },
      formen: [['klar', 1], ['diagonal', 1], ['fluss', 0.88]], // prettier-ignore
      blick: ['ent-ecke-sueden', 'ent-ecke-trockenmauer'],
      ecken: [['trockenmauer', 260], ['sueden', 120], ['boule', 480]], // prettier-ignore
      mitte: { art: 'wiese', anteil: 0.24, max: 260, name: 'Trockene Wiese' },
      belag: { terrasse: 'kies', weg: 'splitt', platz: 'kies', neben: 'splitt' },
      holz: 'ocker',
      pflanz: { sonne: ['lavendel', 'steingarten', 'graeser'], hecke: 'schnitt', haus: ['feige', 'quitte', 'mispel'], strauch: ['sommerflieder', 'garteneibisch', 'berberitze'] }, // prettier-ignore
      baender: ['lavendel', 'steingarten', 'graeser'],
      unter: 'kiesbeet',
      programm: { spiel: false, wasser: false, gemueseMal: 0.6 },
      licht: { abstand: 8.5, max: 7 },
    },
    {
      id: 'japanisch',
      name: 'Japanisch',
      kurz: 'Wasser, Kies, Ahorn, Stille',
      idee: 'Wenig, und das mit Bedacht: Wasser, Kies, Steine, ein Ahorn.',
      such: 'Japan Zen asiatisch Bambus Kirschblüte Moos Meditation',
      alt: { stil: 'japanisch' },
      formen: [['diagonal', 1], ['fluss', 1], ['kreise', 0.9]], // prettier-ignore
      blick: ['ent-wasser', 'ent-ecke-trockenmauer'],
      ecken: [['leseecke', 360], ['trockenmauer', 620]], // prettier-ignore
      belag: { terrasse: 'holz', weg: 'kies', platz: 'kies', neben: 'kies' },
      holz: 'schwarz',
      beete: 0.8,
      pflanz: { sonne: ['graeser', 'schatten'], hecke: 'wolke', haus: ['faecherahorn', 'felsenbirne'], rand: ['faecherahorn', 'zierkirsche', 'felsenbirne'], hain: ['zierkirsche', 'feldahorn'], strauch: ['fargesia', 'rhododendron', 'eibe', 'berberitze'] }, // prettier-ignore
      baender: ['wolke', 'graeser'],
      programm: { wasser: true, teich: 1.2, spiel: false, feuer: false, gemueseMal: 0.5 },
      licht: { abstand: 8.5, max: 6 },
    },
    {
      id: 'skandinavisch',
      name: 'Skandinavisch',
      kurz: 'Holzdeck, Sauna, Birken, Feuer',
      idee: 'Eine Lichtung zwischen Birken, ein Deck in der Abendsonne, eine Sauna am Rand.',
      such: 'Skandinavien nordisch Schweden Norwegen Finnland Sauna Wellness Birke Kiefer',
      alt: { stil: 'wald' },
      formen: [['wild', 1], ['fluss', 0.92], ['diagonal', 0.9], ['klar', 0.85]], // prettier-ignore
      blick: ['ent-bau', 'ent-ecke-feuerplatz'],
      ecken: [['feuerplatz', 340], ['abendbank', 700]], // prettier-ignore
      belag: { terrasse: 'holz', weg: 'splitt', platz: 'holz', neben: 'splitt' },
      holz: 'rot',
      pflanz: { sonne: ['graeser', 'praerie'], hecke: 'wild', haus: ['felsenbirne', 'eberesche'], rand: ['eberesche', 'birke', 'feldahorn'], hain: ['birke', 'eberesche'], strauch: ['hasel', 'aronia', 'gemeiner-schneeball', 'holunder'] }, // prettier-ignore
      baender: ['graeser'],
      programm: { haus: 'sauna', muss: { haus: true }, wasser: false, feuer: false, spiel: false, gemueseMal: 0.6 },
      licht: { abstand: 9, max: 6 },
    },
    {
      id: 'kiesgarten',
      name: 'Kiesgarten',
      kurz: 'Kies, Gräser, Blüten, fast kein Gießen',
      idee: 'Kies statt Rasen, darin Inseln aus Gräsern und Blüten, die Trockenheit lieben. Sind sie angewachsen, muss hier kaum noch jemand gießen.',
      such: 'Trockengarten Steppe Steppengarten Prärie Kies Splitt Sand Sandboden ohne Gießen trocken Hitze Klimawandel',
      // (gravel rolls away on a slope)
      passt: L => L.typ.hang < 0.07,
      mal: L => {
        const b = (L.site.ort || {}).boden || {};
        return b.nass || /^(ton|moor)$/.test(b.art)
          ? [0.62, 'Der Boden hält hier viel Wasser: Unter den Kies gehört eine dicke Schicht Splitt.']
          : b.art === 'sand'
            ? [1.12, 'Sandboden trocknet schnell aus. Was hier wächst, kommt damit zurecht.']
            : ENTKONZEPT.sonnig(L) < 0.45
              ? [0.6, 'Für die meisten Kiesgarten-Pflanzen ist es hier zu schattig.']
              : [0.92];
      },
      formen: [['fluss', 1], ['kreise', 0.96], ['diagonal', 0.88]], // prettier-ignore
      blick: ['ent-mitte', 'ent-ecke-abendbank'],
      ecken: [['abendbank', 300], ['bienenplatz', 900]], // prettier-ignore
      mitte: { art: 'platz', belag: 'kies', anteil: 0.3, max: 130, name: 'Kiesfläche' },
      inseln: ['graeser', 'lavendel', 'steingarten'],
      beete: 1.35,
      belag: { terrasse: 'platten', weg: 'kies', platz: 'kies', neben: 'kies' },
      pflanz: { sonne: ['praerie', 'graeser', 'steingarten'], hecke: 'wild', haus: ['felsenbirne', 'mispel', 'zierapfel'], strauch: ['sommerflieder', 'berberitze', 'hundsrose', 'johannisbeere-gold'] }, // prettier-ignore
      programm: { spiel: false, wasser: false, feuer: false, gemueseMal: 0.5 },
      licht: { abstand: 9, max: 6 },
    },
    {
      id: 'regengarten',
      name: 'Regengarten',
      kurz: 'Mulde für das Dachwasser, feuchte Blüten',
      idee: 'Der Regen vom Dach fließt nicht in den Kanal, sondern in eine flache Mulde voller Iris und Weiderich. Nach ein, zwei Tagen ist er versickert.',
      such: 'Regenwasser Mulde Versickerung Starkregen Schwammstadt Dachwasser Klimawandel nass feucht Lehm Iris',
      // (the ground has to be shaped for it: where the page cannot do that, a bed called a hollow would be none)
      passt: L => !!L.site.formen,
      mal: L => {
        const b = (L.site.ort || {}).boden || {};
        return L.regen && !L.regen.alles
          ? [1.14, 'Nach Starkregen sammelt sich hier Wasser. Der Regengarten liegt genau dort.']
          : b.nass || b.art === 'moor'
            ? [0.7, 'Der Boden ist hier oft schon nass. Vorher prüfen, ob das Wasser überhaupt versickert.']
            : b.art === 'ton'
              ? [0.86, 'Tonboden lässt Wasser nur langsam durch: Die Mulde wird dafür größer.']
              : [0.96];
      },
      formen: [['fluss', 1], ['kreise', 0.95], ['klar', 0.85]], // prettier-ignore
      blick: ['ent-rinne', 'ent-mulde', 'ent-ziel'],
      ecken: [['insel-hummel', 380], ['leseecke', 700]], // prettier-ignore
      mulde: true,
      mitte: { art: 'rasen', anteil: 0.25, max: 180 },
      belag: { weg: 'splitt', platz: 'splitt', neben: 'mulch' },
      pflanz: { sonne: ['falter', 'stauden', 'praerie'], hecke: 'wild', haus: ['felsenbirne', 'salweide'], strauch: ['roter-hartriegel', 'faulbaum', 'gemeiner-schneeball', 'holunder'] }, // prettier-ignore
      baender: ['falter', 'stauden'],
      programm: { wasser: false, feuer: false },
      licht: { abstand: 9, max: 6 },
    },
    // ---- for plots of a kind of their own
    {
      id: 'gartenzimmer',
      name: 'Gartenzimmer',
      kurz: 'Kleine Räume, halbe Hecken dazwischen',
      idee: 'Kleine Räume hintereinander statt eines langen Schlauchs: Halbe Hecken stehen quer, der Weg geht um sie herum, und nie sieht man alles auf einmal.',
      such: 'Reihenhaus Reihenhausgarten Handtuch Handtuchgarten Doppelhaus schmal lang Schlauch Querhecke Kulissen',
      passt: L => L.typ.breite < 9.5 && L.typ.laenge >= 11 && L.typ.laenge > 1.6 * L.typ.breite,
      mal: () => [1.16, 'Hecken quer brechen die Länge: Aus einem schmalen Garten wird eine Folge kleiner Räume.'],
      formen: [['klar', 1]],
      kulissen: 2,
      mitte: { art: 'rasen', anteil: 0.27, max: 70 },
      raeume: ['ziel', 'kueche', 'hof', 'spiel'],
      belag: { terrasse: 'platten', weg: 'platten', platz: 'platten', neben: 'splitt' },
      pflanz: { sonne: ['stauden', 'graeser', 'falter'], hecke: 'schnitt', haus: ['felsenbirne', 'kugelahorn'], strauch: ['rispenhortensie', 'weigelie', 'aronia', 'berberitze'] }, // prettier-ignore
      programm: { wasser: false, feuer: false },
      licht: { abstand: 4.5, max: 6 },
    },
    {
      id: 'hof',
      name: 'Kleiner Hof',
      kurz: 'Pflaster, ein Baum, grüne Wände',
      idee: 'Kein Rasen zum Mähen: ein ruhiger Platz unter einem Baum, und an den Wänden wächst es hoch.',
      such: 'Innenhof Hinterhof Stadtgarten Patio Atrium ohne Rasen klein Pflaster Kletterpflanzen Kübel Rundbank',
      // (all of it counts, what lies beside the house, too: without lawn and meadow a larger garden would be beds from end to end)
      passt: L => L.typ.garten < 170 && L.typ.hang < 0.08 && L.m2.reduce((a, m, i) => a + (i && i !== L.vorn ? m : 0), 0) < 190, // prettier-ignore
      mal: L =>
        L.typ.garten < 110
          ? [1.18, 'So klein ist ein Rasen nur Arbeit. Ein Platz unter einem Baum macht mehr daraus.']
          : [1.02],
      formen: [['klar', 1], ['diagonal', 0.9], ['kreise', 0.94]], // prettier-ignore
      blick: ['ent-hofbaum', 'ent-mitte'],
      mitte: { art: 'platz', belag: 'platten', anteil: 0.4, max: 44, name: 'Hofplatz' },
      raeume: ['ziel', 'kueche'],
      fuell: [],
      hofbaum: true,
      ranken: { sonne: ['kletterrose', 'clematis', 'wein-regent', 'blauregen'], schatten: ['clematis', 'wilder-wein', 'efeu'] }, // prettier-ignore
      belag: { terrasse: 'platten', weg: 'platten', platz: 'platten', neben: 'splitt' },
      pflanz: { sonne: ['weiss', 'graeser', 'stauden'], hecke: 'schnitt', haus: ['felsenbirne', 'kugelahorn', 'faecherahorn'], strauch: ['rispenhortensie', 'berberitze', 'fargesia'] }, // prettier-ignore
      programm: { spiel: false, wasser: false, feuer: false, obst: false, gemuese: 0 },
      licht: { abstand: 4.5, max: 5, kette: 'birnen' },
    },
  ];
  const FORM = new Map(ENTKONZEPT.KONZEPTE.map(k => [k.id, k])),
    // what somebody calls the lines he likes (entwurf_fragen.js 'form') → the concepts that draw them
    LINIEN = { weich: ['fluss', 'wild'], rund: ['kreise'], gerade: ['klar', 'ernte', 'achse'], schraeg: ['diagonal'] },
    FERTIG = new Map();
  // which soil a theme likes and which it does not (L.erde; nobody knows the soil: nothing changes): how much better or worse it suits, and why
  const ERDE = {
    mediterran: {
      sand: [0.08, 'Sandiger Boden: Genau das mögen Lavendel und Kräuter.'],
      stein: [0.08, 'Steiniger Boden: Genau das mögen Lavendel und Kräuter.'],
      ton: [-0.3, 'Der Boden ist schwer: Lavendel gedeiht hier nur in einem Beet mit viel Kies.'],
      nass: [-0.5, 'Für Lavendel und Kräuter ist der Boden hier zu nass.'],
    },
    rosengarten: {
      ton: [0.05, 'Rosen mögen schweren Boden, und den gibt es hier.'],
      sand: [-0.25, 'Der Boden ist sandig: Rosen brauchen hier viel Kompost und Wasser.'],
      nass: [-0.4, 'Für Rosen ist der Boden hier zu nass.'],
    },
    naturgarten: { nass: [0.08, 'Auf nassem Boden wächst eine Wiese, die es sonst kaum noch gibt.'] },
    wassergarten: { nass: [0.1, 'Der Boden ist nass: Hier wächst alles, was am Wasser zu Hause ist.'] },
    selbstversorger: { nass: [-0.25, 'Der Boden ist nass: Gemüse wächst hier nur in hohen Beeten gut.'] },
    bauerngarten: { nass: [-0.25, 'Der Boden ist nass: Gemüse wächst hier nur in hohen Beeten gut.'] },
    waldgarten: { nass: [-0.2, 'Die meisten Obstbäume mögen keine nassen Füße.'] },
    japanisch: { moor: [0.12, 'Saurer Boden: Ahorn und Rhododendren fühlen sich hier wohl.'] },
    skandinavisch: {
      sand: [0.08, 'Auf sandigem Boden wachsen Birken von allein.'],
      moor: [0.1, 'Auf moorigem Boden wachsen Birken von allein.'],
    },
  };
  function boden(id, E = {}) {
    const A = ERDE[id] || {};
    for (const k of [E.art === 'moor' && 'moor', (E.nass || E.art === 'moor') && 'nass', E.stein && 'stein', E.art])
      if (k && A[k]) return A[k];
    return [0, ''];
  }
  // the theme over the concept: always the same object for the same two
  function vorlage(V, form, bach) {
    const k = V.id + '|' + form + (bach && V.amBach ? '|bach' : '');
    if (!FERTIG.has(k)) {
      const F = FORM.get(form),
        ueber = q => ({ ...F[q], ...V[q] });
      FERTIG.set(k, {
        ...F,
        ...V,
        ...(bach && V.amBach ? { name: V.amBach } : {}),
        form,
        // (the other lines that suit the theme: where these find no room, a long axis on a short plot, say)
        anders: V.formen.map(q => q[0]).filter(q => q !== form),
        sprache: F.sprache,
        mitte: ueber('mitte'),
        belag: ueber('belag'),
        pflanz: ueber('pflanz'),
        programm: ueber('programm'),
      });
    }
    return FERTIG.get(k);
  }
  function fuer(L, antworten = {}) {
    const B = (L.site.bach && L.site.bach.line) || [],
      bd = L.site.boundary || [],
      // (a brook along the garden or through it)
      bach = B.some(p => bd.some((a, i) => {
        const b = bd[(i + 1) % bd.length],
          l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1,
          t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2));
        return Math.hypot(a[0] + t * (b[0] - a[0]) - p[0], a[1] + t * (b[1] - a[1]) - p[1]) < 4;
      })), // prettier-ignore
      mag = [].concat(antworten.form || []).flatMap(q => LINIEN[q] || []),
      eignung = new Map([...FORM].map(([id, F]) => [id, F.eignung(L)]));
    return LISTE.filter(V => !V.passt || V.passt(L)).map(V => {
      const passt = V.formen.filter(([id]) => mag.includes(id)),
        // (the lines somebody likes, even where the theme would have chosen others: a little less well then)
        wahl = passt.length || !mag.length ? (passt.length ? passt : V.formen) : mag.slice(0, 2).map(id => [id, 0.85]);
      let best = null;
      for (const [id, w] of wahl) {
        const e = eignung.get(id);
        if (!best || e.wert * w > best.wert) best = { id, wert: e.wert * w, warum: e.warum };
      }
      // what the plot itself says to a theme: its own words first (mal), then the soil (ERDE)
      const [mal, eigen] = V.mal ? V.mal(L) : [1, ''],
        [mehr, satz] = boden(V.id, L.erde);
      return { K: vorlage(V, best.id, bach), wert: V.mal ? best.wert * mal : Math.max(0.1, Math.min(1, best.wert + mehr)), warum: eigen || satz ? ENTWORTE.T(eigen || satz) : best.warum, eigen: !!(eigen || satz) }; // prettier-ignore
    }).sort((a, b) => b.wert - a.wert || LISTE.findIndex(V => V.id === a.K.id) - LISTE.findIndex(V => V.id === b.K.id)); // prettier-ignore
  }
  const finde = id => LISTE.find(V => V.id === id) || null,
    mitForm = (K, form) => vorlage(finde(K.id), form, !!K.amBach && K.name === K.amBach);
  function blicke(id, items, teile = false) {
    const V = finde(id) || {},
      da = [...new Set(items.map(it => it.st).filter(Boolean))],
      echt = st => (da.includes(st) ? st : (teile && da.find(q => q.replace(/^ent-z\d+-/, 'ent-') === st)) || null);
    // (in a small garden its middle, too: what the theme is about lies there. entwurf_klein.js)
    return [...new Set([...(V.blick || []), ...(V.ecken || []).map(q => 'ent-ecke-' + q[0]), 'ent-ziel', ...(teile ? ['ent-wasser', 'ent-kueche', 'ent-parterre', 'ent-mulde', 'ent-spiel', 'ent-mitte'] : []), 'terrasse'].map(echt).filter(Boolean))]; // prettier-ignore
  }
  return { LISTE, LINIEN, fuer, finde, mitForm, blicke };
})();

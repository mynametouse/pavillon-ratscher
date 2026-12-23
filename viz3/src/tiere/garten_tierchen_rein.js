// ===================== natur-tierchen 1: who lives in the garden, when and why – the rules, pure (GTREIN) =====================
// Falko, 22.12.2026: „Kleine Tiere überall – Igel am Abend, Rotkehlchen beim Graben, Eichhörnchen, Frösche am Teich, Schnecken nach Regen.“
//   GTREIN.A                        the species: name, body, times, what the garden must have, the profile for the discovery book
//   GTREIN.aktiv(id, lage) → 0…1    is this its hour, its season, its weather
//     lage: { el: sun's height °, vor: before noon, m: month 0–11, doy, temp °C, regen mm/h, nass 0–1, wolken 0–1, wind m/s, schnee }
//   GTREIN.merkmale(items) → { hecke, laub, holz, stein, teich … }   what the planned things offer (counts)
//   GTREIN.lohnt(id, G) → 0…1       does this garden suit it (0: it does not come)
//   GTREIN.wer(lage, G) → [{ id, p }] sorted, only those with p > 0
//   GTREIN.zieht(typ) → [tags]      GTREIN.zeile(typ, G) → { text, wer } | null   the quiet line in the plan
// The numbers are what the species' descriptions say, simplified: a season as months, an hour as the sun's height.
export const GTREIN = (() => {
  const W = (t, p) => [[t + ' (Wikipedia)', 'https://de.wikipedia.org/wiki/' + (p || t)]];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    auf = (a, b, x) => clamp((x - a) / (b - a), 0, 1), // rises from a to b
    tag = l => auf(-3, 3, l.el),
    nacht = l => auf(-1, -6, l.el),
    daemm = l => auf(8, 0, l.el) * auf(-16, -9, l.el),
    trocken = l => 1 - auf(0.2, 2, l.regen),
    mon = (l, ...M) => (M.includes(l.m) ? 1 : 0),
    zw = (l, a, b) => (l.doy >= a && l.doy <= b ? 1 : 0);
  // braucht: what draws it – { tag: how much }; grund: how much it comes without any of it (0: never)
  const A = {
    amsel: {
      name: 'Amsel',
      latin: 'Turdus merula',
      grund: 0.75,
      braucht: { rasen: 0.15, hecke: 0.2, kompost: 0.1, laub: 0.2 },
      zeit: l => tag(l) * (0.6 + 0.4 * auf(35, 5, l.el)) * (1 - 0.5 * auf(1, 5, l.regen)),
      size: '24–25 cm, 80–110 g',
      wann: 'Ganzjährig; am eifrigsten morgens und abends und nach Regen, wenn die Würmer hoch sitzen. Gesang von März bis Juli.',
      wo: 'Auf dem Rasen, unter Hecken und im Laub – sie rennt ein Stück, bleibt stehen, lauscht und zieht einen Regenwurm.',
      nahrung: 'Regenwürmer, Schnecken und Käfer; im Herbst Beeren und Fallobst.',
      spuren: 'Umgedrehtes Laub am Heckenrand; bei Gefahr ein lautes Zetern, „tix-tix-tix“.',
      rolle: 'Verbreitet Samen von Beerensträuchern und hält Schnecken kurz. Eine dichte Hecke genügt ihr zum Brüten.',
      schutz: 'Als europäische Vogelart geschützt; Hecken vom 1. März bis 30. September nicht stark schneiden.',
      sources: W('Amsel'),
    },
    rotkehlchen: {
      name: 'Rotkehlchen',
      latin: 'Erithacus rubecula',
      grund: 0.55,
      braucht: { hecke: 0.25, laub: 0.2, holz: 0.15, kompost: 0.1 },
      zeit: l => auf(-6, 0, l.el) * trocken(l),
      size: '13–14 cm, 15–18 g',
      wann: 'Ganzjährig, vom ersten bis zum letzten Licht. Es singt auch im Winter.',
      wo: 'Nah am Boden, unter Sträuchern – und dort, wo jemand gräbt: es wartet auf Würmer aus der frischen Erde.',
      nahrung: 'Insekten, Spinnen, kleine Würmer; im Winter auch Beeren und Fettfutter.',
      spuren: 'Ein feines, hartes „tick, tick-tick“ aus dem Gebüsch; es knickst und zuckt mit dem Schwanz.',
      rolle: 'Früher folgte es den Wildschweinen durch den Wald, im Garten folgt es dem Spaten.',
      schutz: 'Als europäische Vogelart geschützt. Ihm hilft Unterholz: Hecke, Reisig, liegendes Laub.',
      sources: W('Rotkehlchen'),
    },
    kohlmeise: {
      name: 'Kohlmeise',
      latin: 'Parus major',
      grund: 0.5,
      braucht: { nist: 0.35, futter: 0.35, hecke: 0.1 },
      zeit: l => tag(l) * trocken(l),
      size: '13–15 cm, 14–22 g',
      wann: 'Ganzjährig am Tag; ab Februar ruft sie „zizibäh“, im April und Mai füttert sie bis zu 500-mal am Tag.',
      wo: 'An Stämmen und Zweigen der Bäume am Bach, am Nistkasten, im Winter am Futterhaus.',
      nahrung: 'Raupen, Spinnen, Käfer; im Winter Samen und Nüsse.',
      spuren: 'Der gelbe Bauch mit dem schwarzen Strich; ein Einflugloch von 32 mm passt ihr genau.',
      rolle: 'Ein Paar holt für seine Brut viele tausend Raupen aus den Obstbäumen.',
      schutz: 'Als europäische Vogelart geschützt. Nistkästen im Herbst leeren.',
      sources: W('Kohlmeise'),
    },
    blaumeise: {
      name: 'Blaumeise',
      latin: 'Cyanistes caeruleus',
      grund: 0.4,
      braucht: { nist: 0.35, futter: 0.35, hecke: 0.1 },
      zeit: l => tag(l) * trocken(l),
      size: '11–12 cm, 9–12 g',
      wann: 'Ganzjährig am Tag.',
      wo: 'Turnt an den dünnsten Zweigen und an der Rinde, oft kopfüber.',
      nahrung: 'Blattläuse, kleine Raupen, Spinnen; im Winter Samen und Fett.',
      spuren:
        'Die blaue Kappe und der dunkle Strich durchs Auge; ein Loch von 26–28 mm lässt sie ein und die Kohlmeise nicht.',
      rolle: 'Pickt Blattläuse und ihre Eier von den Obstbäumen.',
      schutz: 'Als europäische Vogelart geschützt.',
      sources: W('Blaumeise'),
    },
    haussperling: {
      name: 'Haussperling (Spatz)',
      latin: 'Passer domesticus',
      grund: 0.3,
      gruppe: 3,
      braucht: { hecke: 0.35, beet: 0.15, futter: 0.3, sand: 0.25, haus: 0.1 },
      zeit: l => tag(l) * trocken(l) * (l.el > 8 ? 1 : 0.6),
      size: '14–16 cm, 25–35 g',
      wann: 'Ganzjährig am Tag, immer in Gesellschaft; an trockenen warmen Tagen baden sie im Staub.',
      wo: 'An Häusern und in dichten Hecken; auf offener Erde scharren sie sich Mulden für das Staubbad.',
      nahrung: 'Samen und Körner; die Jungen brauchen Insekten.',
      spuren: 'Kleine runde Mulden in trockener Erde, vielstimmiges Tschilpen aus der Hecke.',
      rolle: 'Lebt seit Jahrtausenden beim Menschen; wo Hecken und offene Erde fehlen, wird er selten.',
      schutz: 'Als europäische Vogelart geschützt; steht vielerorts auf der Vorwarnliste.',
      sources: W('Haussperling'),
    },
    bachstelze: {
      name: 'Bachstelze',
      latin: 'Motacilla alba',
      grund: 0.55,
      braucht: { teich: 0.25, lauf: 0.2, holz: 0.1 },
      zeit: l => tag(l) * mon(l, 2, 3, 4, 5, 6, 7, 8, 9) * trocken(l),
      size: '16–19 cm, davon die Hälfte Schwanz; 20–25 g',
      wann: 'Von März bis Oktober, am Tag. Den Winter verbringt sie in Südwesteuropa und am Mittelmeer.',
      wo: 'Am Bachufer und auf kurzem Rasen; sie brütet in Mauernischen und Holzstapeln.',
      nahrung: 'Mücken, Fliegen, Wasserinsekten – oft im Laufen aus der Luft gefangen.',
      spuren: 'Der lange Schwanz wippt immerzu; im Flug ruft sie „zi-lipp“.',
      rolle: 'Fängt am Wasser viele Mücken.',
      schutz: 'Als europäische Vogelart geschützt.',
      sources: W('Bachstelze'),
    },
    wasseramsel: {
      name: 'Wasseramsel',
      latin: 'Cinclus cinclus',
      grund: 0.35,
      braucht: {},
      zeit: l => tag(l),
      size: '17–20 cm, 50–75 g',
      wann: 'Ganzjährig am Tag, auch bei Schnee; sie singt sogar im Winter.',
      wo: 'Auf Steinen im schnellen, klaren Bach. Sie knickst, dann läuft sie unter Wasser weiter.',
      nahrung: 'Larven von Köcher- und Eintagsfliegen, die sie vom Grund holt.',
      spuren: 'Weiße Kleckse auf Steinen mitten im Bach.',
      rolle: 'Der einzige Singvogel hier, der taucht. Wo sie lebt, ist das Wasser sauber.',
      schutz: 'Als europäische Vogelart geschützt; braucht Bäche mit natürlichen Ufern.',
      sources: W('Wasseramsel'),
    },
    eisvogel: {
      name: 'Eisvogel',
      latin: 'Alcedo atthis',
      grund: 0.14,
      braucht: {},
      zeit: l => tag(l) * trocken(l),
      size: '16–18 cm, 35–40 g',
      wann: 'Ganzjährig am Tag – meist nur zwei Sekunden lang.',
      wo: 'Als blauer Blitz dicht über dem Bach, unterwegs zwischen seinen Fischplätzen am Stausee.',
      nahrung: 'Kleine Fische, Kaulquappen, Wasserinsekten.',
      spuren: 'Zuerst hört man ihn: ein hoher, scharfer Pfiff, „tiiit“.',
      rolle: 'Gräbt seine Brutröhre in steile Uferwände; strenge Winter kosten viele das Leben.',
      schutz: 'Streng geschützt.',
      sources: W('Eisvogel', 'Eisvogel_(Art)'),
    },
    eichhoernchen: {
      name: 'Eichhörnchen',
      latin: 'Sciurus vulgaris',
      grund: 0.5,
      braucht: { futter: 0.15, hecke: 0.1, baum: 0.1 },
      zeit: l =>
        tag(l) * trocken(l) * (l.wind > 10 ? 0.2 : 1) * (l.m === 11 || l.m <= 1 ? 0.6 : 1) * (l.el > 45 ? 0.5 : 1),
      size: '20–25 cm und 15–20 cm Schwanz, 200–400 g',
      wann: 'Ganzjährig am Tag, vor allem morgens. Im Herbst vergräbt es Nüsse, im Winter kommt es nur kurz heraus.',
      wo: 'An den Bäumen am Bach und bei der großen Kirsche; am Stamm immer auf der Seite, die man nicht sieht.',
      nahrung: 'Nüsse, Samen, Knospen, Pilze.',
      spuren: 'Genagte Zapfen und halbierte Nussschalen, kleine Grabstellen im Rasen.',
      rolle: 'Vergessene Nüsse keimen: so pflanzt es Hasel und Walnuss.',
      schutz: 'Besonders geschützt.',
      sources: W('Eichhörnchen'),
    },
    igel: {
      name: 'Igel',
      latin: 'Erinaceus europaeus',
      grund: 0.18,
      braucht: { igelhaus: 0.45, hecke: 0.35, laub: 0.4, holz: 0.2, kompost: 0.1, wiese: 0.15 },
      zeit: l => auf(1, -4, l.el) * zw(l, 85, 318) * auf(3, 7, l.temp),
      size: '20–30 cm, 0,8–1,5 kg; bis 8000 Stacheln',
      wann: 'Von Ende März bis Mitte November, ab der Dämmerung. Den Winter verschläft er in einem Nest aus Laub.',
      wo: 'Unter Hecken, im Laub, hinter dem Holzstapel; in einer Nacht läuft er ein bis zwei Kilometer.',
      nahrung: 'Laufkäfer, Raupen, Regenwürmer, auch Schnecken. Milch macht ihn krank.',
      spuren: 'Lautes Schnaufen und Rascheln, glänzend schwarzer Kot mit Käferflügeln.',
      rolle: 'Zeigt, dass ein Garten wild genug ist. Ein Durchschlupf im Zaun von 13 × 13 cm genügt ihm.',
      schutz: 'Besonders geschützt. Laub- und Reisighaufen vor dem Anzünden umsetzen; Mähroboter nachts ausschalten.',
      sources: W('Braunbrustigel'),
    },
    maus: {
      name: 'Waldmaus',
      latin: 'Apodemus sylvaticus',
      grund: 0.12,
      braucht: { kompost: 0.5, holz: 0.3, laub: 0.2, stein: 0.15, hecke: 0.1 },
      zeit: l => (0.12 + 0.88 * auf(3, -4, l.el)) * (l.schnee ? 0.4 : 1),
      size: '8–10 cm und ein ebenso langer Schwanz, 20–30 g',
      wann: 'Ganzjährig, fast nur nachts und in der Dämmerung.',
      wo: 'Am Kompost, unter dem Holzstapel, in Mauerritzen – immer dicht an der Deckung entlang.',
      nahrung: 'Samen, Eicheln, Insekten.',
      spuren: 'Huschende Bewegung am Rand des Lichts, angenagte Kirschkerne in einem Versteck.',
      rolle: 'Sie ernährt Eule, Fuchs und Katze.',
      schutz: 'Besonders geschützt.',
      sources: W('Waldmaus'),
    },
    katze: {
      name: 'Nachbars Katze',
      latin: 'Felis catus',
      grund: 0.4,
      braucht: { beet: 0.05, platz: 0.1, holz: 0.05 },
      zeit: l => (0.55 + 0.45 * auf(-14, 5, l.el)) * (1 - auf(0.1, 0.8, l.regen)) * auf(-10, 2, l.temp),
      size: 'etwa 46 cm und 28 cm Schwanz, 3,5–5 kg',
      wann: 'Das ganze Jahr, auf ihrer Runde durch die Gärten; bei Sonne liegt sie gern eine Weile.',
      wo: 'Kommt durch den Zaun, setzt sich, schaut, geht weiter.',
      nahrung: 'Bekommt ihr Futter zu Hause – und fängt trotzdem Mäuse.',
      spuren: 'Pfotenabdrücke ohne Krallen, eine warme Kuhle im Beet.',
      rolle: 'Vögel und Eidechsen gehen ihr aus dem Weg. Nistkästen hängen darum besser hoch und frei.',
      schutz: 'Haustier.',
      gruppeTier: 'nutz',
      sources: W('Hauskatze'),
    },
    frosch: {
      name: 'Grasfrosch',
      latin: 'Rana temporaria',
      grund: 0.35,
      braucht: { teich: 0.6, lauf: 0.25, wiese: 0.2, laub: 0.05 },
      zeit: l => zw(l, 60, 300) * auf(4, 9, l.temp) * (0.45 + 0.55 * Math.max(nacht(l), l.nass)),
      size: '6–9 cm',
      wann: 'Von März bis Oktober; im März knurren die Männchen leise am Laichgewässer.',
      wo: 'Am Rand von Teich und Bach und im feuchten Gras. Kommt man näher: ein Satz, ein Plumps.',
      nahrung: 'Schnecken, Käfer, Fliegen, Würmer.',
      spuren: 'Laichballen im flachen Wasser im März; der dunkle Fleck hinter dem Auge.',
      rolle: 'Frisst Nacktschnecken. Er kommt von selbst, sobald es flaches Wasser ohne Fische gibt.',
      schutz: 'Besonders geschützt; Laich darf man nicht umsetzen.',
      sources: W('Grasfrosch'),
    },
    teichfrosch: {
      name: 'Teichfrosch',
      latin: 'Pelophylax kl. esculentus',
      koerper: 'frosch',
      variante: { gruen: true },
      grund: 0,
      braucht: { teich: 0.8 },
      zeit: l => zw(l, 110, 260) * auf(9, 14, l.temp) * (l.doy < 185 ? 1 : 0.5),
      size: '6–10 cm',
      wann: 'Von April bis September am und im Wasser; das Konzert gibt es an warmen Abenden im Mai und Juni.',
      wo: 'Sonnt sich am Teichrand und auf den Blättern der Seerosen.',
      nahrung: 'Fliegen, Libellen, Mücken, Käfer.',
      spuren: 'Lautes Quaken; beim Männchen wölben sich zwei Schallblasen.',
      rolle: 'Eigentlich ein Mischling aus Seefrosch und Kleinem Wasserfrosch, der sich trotzdem fortpflanzt.',
      schutz: 'Besonders geschützt.',
      sources: W('Teichfrosch'),
    },
    kroete: {
      name: 'Erdkröte',
      latin: 'Bufo bufo',
      grund: 0.12,
      braucht: { teich: 0.35, holz: 0.2, laub: 0.2, stein: 0.2, beet: 0.1, kompost: 0.1 },
      zeit: l => zw(l, 70, 300) * nacht(l) * auf(4, 9, l.temp) * (0.5 + 0.5 * l.nass),
      size: '6–11 cm',
      wann: 'Von März bis Oktober, nachts; in den ersten milden Regennächten wandert sie zum Teich.',
      wo: 'Tags unter Holz und Steinen, nachts zu Fuß durch die Beete. Sie springt kaum.',
      nahrung: 'Schnecken, Würmer, Asseln, Ameisen.',
      spuren: 'Laichschnüre zwischen Wasserpflanzen.',
      rolle: 'Ein guter Schneckenjäger, der sein Revier jahrelang behält.',
      schutz: 'Besonders geschützt.',
      sources: W('Erdkröte'),
    },
    molch: {
      name: 'Bergmolch',
      variante: { wasser: true },
      latin: 'Ichthyosaura alpestris',
      grund: 0,
      braucht: { teich: 0.7 },
      zeit: l => zw(l, 75, 215) * auf(5, 10, l.temp),
      size: '8–11 cm',
      wann: 'Von März bis Juli im Wasser, danach an Land unter Steinen und Holz.',
      wo: 'Im klaren, flachen Teich ohne Fische. Von oben sieht man ihn schweben und Luft holen.',
      nahrung: 'Mückenlarven, Wasserflöhe, Kaulquappen.',
      spuren: 'Einzelne Eier, in Wasserpflanzenblätter gefaltet.',
      rolle: 'Hält Mückenlarven kurz.',
      schutz: 'Besonders geschützt.',
      sources: W('Bergmolch'),
    },
    eidechse: {
      name: 'Zauneidechse',
      latin: 'Lacerta agilis',
      grund: 0.08,
      braucht: { stein: 0.6, holz: 0.2, sand: 0.1, wiese: 0.15 },
      zeit: l => zw(l, 95, 270) * auf(12, 24, l.el) * auf(13, 18, l.temp) * auf(0.85, 0.5, l.wolken) * trocken(l),
      size: '18–24 cm mit Schwanz',
      wann: 'Von April bis September, wenn die Sonne die Steine wärmt.',
      wo: 'Auf warmen Steinen, an der Trockenmauer, auf altem Holz mit offener Erde daneben.',
      nahrung: 'Heuschrecken, Käfer, Spinnen.',
      spuren: 'Ein kurzes Rascheln, und sie ist in der Fuge.',
      rolle: 'Eine Mauer ohne Mörtel und ein Fleck Sand für die Eier genügen ihr.',
      schutz: 'Streng geschützt.',
      sources: W('Zauneidechse'),
    },
    blindschleiche: {
      name: 'Blindschleiche',
      latin: 'Anguis fragilis',
      grund: 0.05,
      braucht: { kompost: 0.3, laub: 0.2, stein: 0.2, holz: 0.15, wiese: 0.25 },
      zeit: l => zw(l, 90, 285) * auf(0, 8, l.el) * auf(35, 20, l.el) * auf(11, 16, l.temp),
      size: '30–45 cm',
      wann: 'Von April bis Oktober, morgens und am späten Nachmittag.',
      wo: 'Am Kompost, unter Brettern, im hohen Gras am Rand.',
      nahrung: 'Nacktschnecken und Regenwürmer.',
      spuren: 'Glatt und glänzend wie Bronze; eine Eidechse ohne Beine, keine Schlange.',
      rolle: 'Frisst Nacktschnecken. Harmlos – fasst man zu, wirft sie den Schwanz ab.',
      schutz: 'Besonders geschützt.',
      sources: W('Blindschleiche', 'Westliche_Blindschleiche'),
    },
    schnecke: {
      name: 'Weinbergschnecke',
      latin: 'Helix pomatia',
      grund: 0.35,
      braucht: { beet: 0.15, hecke: 0.15, stein: 0.15, laub: 0.1, wiese: 0.1 },
      zeit: l => zw(l, 95, 300) * auf(6, 10, l.temp) * auf(0.15, 0.5, l.nass),
      size: 'Gehäuse bis 5 cm',
      wann: 'Von April bis Oktober, nach Regen und in feuchten Nächten. Sie schafft etwa sieben Zentimeter in der Minute.',
      wo: 'Auf Wegen und Platten, an der Mauer, unter der Hecke.',
      nahrung: 'Welke Blätter und Algen – frische Salatköpfe lässt sie meist in Ruhe.',
      spuren: 'Die silberne Kriechspur am Morgen.',
      rolle: 'Kann über 20 Jahre alt werden und frisst auch die Gelege von Nacktschnecken.',
      schutz: 'Besonders geschützt; nicht sammeln.',
      sources: W('Weinbergschnecke'),
    },
    baenderschnecke: {
      name: 'Hain-Bänderschnecke',
      latin: 'Cepaea nemoralis',
      grund: 0.35,
      braucht: { beet: 0.15, hecke: 0.2, wiese: 0.2 },
      zeit: l => zw(l, 85, 305) * auf(5, 9, l.temp) * auf(0.15, 0.5, l.nass),
      size: 'Gehäuse etwa 2 cm',
      wann: 'Von März bis Oktober, nach Regen.',
      wo: 'An Hecken, Stauden und auf nassen Wegen.',
      nahrung: 'Welke Pflanzenteile und Algen.',
      spuren: 'Gelb, rosa oder braun, mit keinem bis fünf Bändern – kaum zwei sind gleich.',
      rolle: 'Futter der Singdrossel, die ihr Haus an einem Stein aufschlägt.',
      schutz: 'Nicht besonders geschützt.',
      sources: W('Hain-Bänderschnecke'),
    },
    fledermaus: {
      name: 'Zwergfledermaus',
      latin: 'Pipistrellus pipistrellus',
      grund: 0.5,
      braucht: { teich: 0.2, wiese: 0.15, lampe: 0.15, hecke: 0.1 },
      zeit: l =>
        zw(l, 90, 300) * auf(-0.5, -3, l.el) * (0.45 + 0.55 * auf(-18, -10, l.el)) * auf(6, 11, l.temp) * trocken(l),
      size: '4–5 cm, Spannweite 18–24 cm, 4–7 g',
      wann: 'Von April bis Oktober, kurz nach Sonnenuntergang.',
      wo: 'In engen Schleifen um Laternen, über Teich und Hecke; tags in Spalten hinter Brettern und Fensterläden.',
      nahrung: 'Mücken und kleine Falter, bis zu tausend in einer Nacht.',
      spuren: 'Winziger, krümelnder Kot unter der Hauswand.',
      rolle: 'Der beste Mückenfänger im Garten.',
      schutz: 'Streng geschützt.',
      sources: W('Zwergfledermaus'),
    },
  };
  for (const id in A) A[id].koerper = A[id].koerper || id;
  const LEER = { el: 30, vor: true, m: 5, doy: 160, temp: 16, regen: 0, nass: 0, wolken: 0.4, wind: 2, schnee: false };
  function aktiv(id, lage) {
    const v = A[id] ? A[id].zeit(Object.assign({}, LEER, lage)) : 0;
    return Number.isFinite(v) ? clamp(v, 0, 1) : 0;
  }
  // ---------- what the planned things offer ----------
  const TAGS = [
    ['hecke', /hecke|benjes/],
    ['laub', /laub(?!e)/],
    ['igelhaus', /igelhaus/],
    ['holz', /holzlager|holzsto|holzstapel|brennholz|totholz|reisig|benjes|steinundholz/],
    ['stein', /trockenmauer|steingarten|steinhaufen|lesestein|hangterrasse|gabion|mauer-frei|findling/],
    ['teich', /teich/],
    ['lauf', /wasserlauf|quellstein/],
    ['nist', /nistkasten|nisthilfe|meisenkasten/],
    ['futter', /futterhaus|futterstelle|vogelfutter|vogeltraenke|vogeltränke|vogelbad/],
    ['kompost', /kompost/],
    ['wiese', /wiese/],
    ['beet', /beet|stauden|gemuese|kraeuter/],
    ['sand', /sandkasten|sand\b|steinhaufen/], // (the heap of field stones has its bed of sand)
    ['platz', /platten|platz|holzdeck|terrasse/],
    ['lampe', /lampe|laterne|leuchte|licht/],
    ['haus', /laube|haus$|schuppen|sauna|orangerie|kubus/],
  ];
  function zieht(typ, o) {
    let s = String(typ || '').toLowerCase();
    if (typ === 'ding' && o && Array.isArray(o.moebel) && o.moebel[0]) s = String(o.moebel[0].d || '').toLowerCase();
    if (o && (o.pflanzung === 'steingarten' || o.decke === 'stein')) s += ' steingarten';
    if (o && o.decke === 'wiese') s += ' wiese';
    if (o && o.hecke === 'benjes') s += ' benjes'; // v27-fenster: a hedge of brushwood is dead wood as well
    // (a feeder and a hedgehog's hut are no houses one goes into)
    return TAGS.filter(([t, re]) => re.test(s) && !(t === 'haus' && /futter|igel/.test(s))).map(t => t[0]);
  }
  function merkmale(items) {
    const G = {};
    for (const it of items || []) for (const t of zieht(it.typ, it.o)) G[t] = (G[t] || 0) + 1;
    return G;
  }
  // a second hedge helps less than the first
  function lohnt(id, G) {
    const S = A[id];
    if (!S) return 0;
    let v = S.grund;
    for (const t in S.braucht) if (G && G[t]) v += S.braucht[t] * (1 + 0.3 * Math.min(2, G[t] - 1));
    return clamp(v, 0, 1);
  }
  function wer(lage, G) {
    const L = [];
    for (const id in A) {
      const p = aktiv(id, lage) * lohnt(id, G);
      if (p > 0.02) L.push({ id, p });
    }
    return L.sort((a, b) => b.p - a.p);
  }
  // ---------- the line in the plan: whom this thing brings, and what would still help the most wanted of them ----------
  const WORT = {
    hecke: 'Hecke',
    laub: 'Laubhaufen',
    igelhaus: 'Igelhaus',
    holz: 'Holzstapel',
    stein: 'Trockenmauer',
    teich: 'Teich',
    lauf: 'Bachlauf',
    nist: 'Nistkasten',
    futter: 'Futterhaus',
    kompost: 'Kompost',
    wiese: 'Blumenwiese',
    beet: 'Beet',
    sand: 'offener Sand',
    platz: 'warme Platten',
    lampe: 'Licht am Abend',
  };
  const KURZ = { haussperling: 'Spatzen', katze: 'die Katze', baenderschnecke: 'Bänderschnecke' };
  const namen = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1]);
  function zeile(typ, G, o) {
    const T = zieht(typ, o).filter(t => WORT[t] && t !== 'platz' && t !== 'beet');
    if (!T.length) return null;
    const t = T[0],
      W2 = Object.keys(A)
        .filter(id => id !== 'katze' && (A[id].braucht[t] || 0) >= 0.2)
        .sort((a, b) => A[b].braucht[t] - A[a].braucht[t])
        .slice(0, 3);
    if (!W2.length) return null;
    // one that would come more surely with one more thing
    let tipp = null;
    const WUNSCH = ['igel', 'eidechse', 'frosch', 'kohlmeise'],
      rang = id => (WUNSCH.includes(id) ? WUNSCH.indexOf(id) : 9);
    for (const id of W2.slice().sort((a, b) => rang(a) - rang(b))) {
      if (lohnt(id, G) >= 0.75) continue;
      const f = Object.keys(A[id].braucht)
        .filter(q => WORT[q] && !(G && G[q]) && A[id].braucht[q] >= 0.2)
        .sort((a, b) => A[id].braucht[b] - A[id].braucht[a])[0];
      if (f) {
        tipp = { id, tag: f };
        break;
      }
    }
    const nm = id => KURZ[id] || A[id].name;
    return {
      wer: W2,
      tipp,
      text:
        `Hierher kommen: ${namen(W2.map(nm))}.` +
        (tipp
          ? ` ${W2.length > 1 ? nm(tipp.id) + ' noch' : 'Noch'} lieber mit ${{ hecke: 'einer Hecke', laub: 'einem Laubhaufen', igelhaus: 'einem Igelhaus', holz: 'einem Holzstapel', stein: 'einer Trockenmauer', teich: 'einem Teich', lauf: 'einem Bachlauf', nist: 'einem Nistkasten', futter: 'einem Futterhaus', kompost: 'einem Kompost', wiese: 'einer Blumenwiese', sand: 'offenem Sand', lampe: 'Licht am Abend' }[tipp.tag]}.`
          : ''),
    };
  }
  return { A, TAGS, WORT, aktiv, zieht, merkmale, lohnt, wer, zeile, auf };
})();

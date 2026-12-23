// ===================== natur-innen: ready rooms with one click (GBRAEUME, pure) =====================
// Falko, 22.12.2026: „mehr Interieur … aller Couleur“, „wirklich schöne kleine Details, sowohl in den Gebäuden als auch um die Gebäude herum“. Whole
// furnishings with a character of their own, laid out by gbau/gb_innen.js lege() for a building at its size: the requests in order of importance, each thing
// set where it fits and every seat stays reachable, else left out. More kinds of requests than the plain sets have:
//   oder: [ids]     one of these, another one in the next variant; the rest are tried when it does not fit
//   ueber: id       a wall thing above a placed thing (a picture over the bed);  bei: id  on the floor beside a placed thing
//   auf + p: [[u, v] …]  where on the table: shares of its half width and depth;  dreh: degrees it is turned there (± wirr at random)
//   sims: n         on the window sills;  fenster: true  a curtain at every window (up to n)
//   schraeg: true   a corner thing looks to the middle of the room
//   decke + h       a hanging thing whose lower end is h m above the floor
// look: walls, ceiling and floor that go with it (gbau/gb_innen_raum.js) – they hold unless one chooses others.
// „Anders einrichten“ (o.einr 'leseecke-2'): the sides of the room swapped, other things of `oder`, other small turns.
export const GBRAEUME = (() => {
  const RAEUME = {
    laube: {
      leseecke: {
        name: 'Leseecke',
        text: 'Sessel am Licht, Bücher bis unters Dach, eine Tasse Tee.',
        look: { wand: 'weiss', decke: 'weiss', boden: 'geoelt' },
        satz: [
          {
            oder: ['fellsessel', 'sessel', 'sofa-klein'],
            ecke: ['hl', 'hr'],
            schraeg: true,
            alt: ['schaukelstuhl'],
            id: 'S',
          },
          { oder: ['baumscheibe', 'nachttisch', 'beistelltisch'], bei: 'S', id: 'N' },
          {
            d: 'buecherregal',
            wand: ['r', 'l', 'h'],
            an: 'hinten',
            alt: ['kistenregal', 'wandregal-buecher'],
            id: 'R',
          },
          { d: 'lesezeug', auf: 'N', p: [[0, 0]], alt: ['tischlampe'] },
          { oder: ['stehlampe', 'wandlampe'], bei: 'S', wand: ['l', 'h', 'r'], an: 'hinten' },
          { oder: ['rundteppich', 'kelim', 'rundteppich-klein'], vor0: 'S', mitte: true, id: 'T' },
          { d: 'truhenbank', wand: ['r', 'l', 'v'], an: 'vorn', alt: ['sitzpuff'], id: 'B' },
          { d: 'papierlampe', decke: true, h: 1.98 },
          { d: 'vorhang-leinen', fenster: true, n: 2, alt: ['vorhang-kurz'] },
          {
            oder: ['bild-wald', 'bild-see', 'bilder-klein'],
            wand: ['h', 'l', 'r'],
            an: 'mitte',
            alt: ['trockenkranz'],
          },
          { d: 'fensterblatt', ecke: ['vl', 'vr', 'hl', 'hr'], alt: ['topfpflanze'] },
          { oder: ['sitzpuff', 'dreibein'], mitte: true },
          { oder: ['strickkorb', 'katzenkorb'], wand: ['l', 'r', 'h'], an: 'mitte' },
          { d: 'kakteen', sims: true },
          { d: 'einmachglaeser', regal: 0, alt: ['sukkulente'] },
          { d: 'buecherreihe', regal: 1, alt: ['buecher'] },
          { d: 'geschirrreihe', regal: 0 },
          { d: 'bilder-klein', wand: ['l', 'r', 'h'], an: 'vorn' },
          { d: 'wanduhr', wand: ['v', 'r', 'l'], an: 'mitte' },
          { d: 'schaukelstuhl', veranda: true },
          { d: 'beistelltisch', veranda: true, id: 'VT' },
          { d: 'teetablett', auf: 'VT', alt: ['laterne'] },
        ],
      },
      gaestebett: {
        name: 'Gästebett',
        text: 'Frisch bezogen, eine Decke am Fußende, Platz für die Jacke.',
        look: { wand: 'salbei', decke: 'weiss', boden: 'hell' },
        satz: [
          {
            oder: ['bett-einzel', 'bett-doppel'],
            wand: ['h', 'l', 'r'],
            an: 'ecke',
            alt: ['bett-einzel', 'tagesbett-kissen', 'schlafmatte'],
            id: 'B',
          },
          { d: 'nachttisch', bei: 'B', alt: ['hocker', 'schemel'], id: 'N' },
          { d: 'tischlampe', auf: 'N', p: [[-0.35, -0.2]], alt: ['windlichter'] },
          { oder: ['schaffell', 'rundteppich-klein'], vor0: 'B' },
          { d: 'garderobe-jacken', wand: ['r', 'l', 'v'], an: 'vorn' },
          { oder: ['waschtisch', 'schreibtisch'], wand: ['r', 'l', 'h'], an: 'mitte', id: 'W' },
          { oder: ['bild-see', 'bild-wald', 'bilder-klein'], ueber: 'B' },
          { d: 'korblampe', decke: true, h: 1.98 },
          { d: 'vorhang-leinen', fenster: true, n: 2, alt: ['vorhang-kurz'] },
          { d: 'holzstuhl', wand: ['l', 'r', 'h'], an: 'vorn', id: 'ST', alt: ['dreibein'] },
          { d: 'spiegel-rund', wand: ['l', 'r', 'v'], an: 'vorn' },
          { d: 'wiesenstrauss', sims: true, alt: ['sukkulente'] },
          { d: 'deckenstapel', regal: 0, alt: ['buecher'] },
          { d: 'buecherreihe', regal: 1, alt: ['buecher'] },
          { d: 'geschirrreihe', regal: 0 },
          { d: 'truhe', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'trockenkranz', wand: ['l', 'h', 'r'], an: 'mitte' },
          { d: 'schaukelstuhl', veranda: true },
        ],
      },
      kueche: {
        name: 'Kräuterküche',
        text: 'Kochen, trocknen, einmachen – und am Tisch sitzen bleiben.',
        look: { wand: 'putz', decke: 'hell', boden: 'fliesen' },
        satz: [
          { d: 'kuechenzeile', wand: ['h', 'l', 'r'], an: 'ecke', id: 'K' },
          { d: 'wandregal-kueche', ueber: 'K', hoch: 1.3 },
          { d: 'tisch-rund', mitte: true, id: 'T', alt: ['tisch-holz', 'beistelltisch'] },
          { oder: ['bauernstuhl', 'holzstuhl'], um: 'T', n: 3, wirr: 9 },
          {
            d: 'brotbrett',
            auf: 'T',
            p: [
              [-0.1, 0.25],
              [0, 0],
            ],
            wirr: 14,
          },
          {
            d: 'wiesenstrauss',
            auf: 'T',
            p: [
              [0.35, -0.35],
              [0.4, 0.3],
            ],
          },
          { oder: ['korblampe', 'glaslampe'], decke: 'T', h: 1.42 },
          { d: 'kraeuterleiste', wand: ['r', 'l', 'h', 'v'], an: 'mitte' },
          { oder: ['anrichte', 'kistenregal'], wand: ['r', 'l', 'h'], an: 'hinten' },
          { d: 'einmachglaeser', regal: 0 },
          { d: 'apfelschale', regal: 0, alt: ['krug'] },
          { d: 'emailletopf', regal: 1 },
          { d: 'fensterkraeuter', sims: true, n: 2 },
          { d: 'trockenkranz', wand: ['v', 'l', 'r'], an: 'vorn' },
          { d: 'milchkanne', ecke: ['vl', 'vr', 'hl', 'hr'] },
          { d: 'korb', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'gartengarnitur', veranda: true, alt: ['bank'] },
        ],
      },
      atelier: {
        name: 'Atelier',
        text: 'Die Staffelei am Fenster, das nächste Bild lehnt schon an der Wand.',
        look: { wand: 'weiss', decke: 'weiss', boden: 'roh' },
        satz: [
          { d: 'staffelei', ecke: ['hr', 'hl'], schraeg: true, id: 'E' },
          { d: 'tisch-holz', wand: ['h', 'l', 'r'], an: 'mitte', alt: ['tisch-rund', 'beistelltisch'], id: 'T' },
          {
            d: 'malzeug',
            auf: 'T',
            p: [
              [-0.35, 0],
              [0, 0],
            ],
            wirr: 8,
          },
          { d: 'krug', auf: 'T', p: [[0.6, -0.3]] },
          { oder: ['hocker', 'dreibein'], um: 'T', wirr: 20 },
          { d: 'leinwaende', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'farbeimer', wand: ['r', 'l', 'h'], an: 'vorn' },
          { oder: ['sofa-klein', 'tagesbett-kissen'], wand: ['l', 'r', 'h'], an: 'mitte', alt: ['truhenbank'] },
          { oder: ['bild-wald', 'bild-winter', 'bilder-klein'], wand: ['h', 'l', 'r'], an: 'mitte', n: 1 },
          { d: 'glaslampe', decke: true, h: 1.98 },
          { d: 'bilder-klein', wand: ['r', 'l', 'h'], an: 'mitte' },
          { d: 'haengepflanze', decke: 'ecke', h: 1.35 },
          { d: 'kakteen', sims: true },
          { d: 'einmachglaeser', regal: 0, alt: ['vase'] },
          { d: 'buecherreihe', regal: 1, alt: ['buecher'] },
          { d: 'geschirrreihe', regal: 0 },
          { d: 'gartenstuhl', veranda: true, n: 2 },
        ],
      },
      kinderbude: {
        name: 'Kinderbude',
        text: 'Hochbett oder Zelt, Eisenbahn auf dem Boden, Wimpel unterm Dach.',
        look: { wand: 'blau', decke: 'weiss', boden: 'hell' },
        satz: [
          {
            oder: ['etagenbett', 'kinderzelt'],
            wand: ['h', 'l', 'r'],
            an: 'ecke',
            alt: ['kinderzelt', 'schlafmatte'],
            id: 'B',
          },
          { d: 'kindertisch', wand: ['l', 'r', 'h'], an: 'mitte', id: 'T' },
          { d: 'wimpelkette', wand: ['h', 'l', 'r', 'v'], an: 'mitte' },
          { d: 'rundteppich', mitte: true, alt: ['rundteppich-klein'], id: 'TE' },
          { d: 'bauklotz', auf0: 'TE' },
          { d: 'bodenkissen', wand: ['l', 'r', 'h'], an: 'vorn' },
          { d: 'kistenregal', wand: ['r', 'l', 'h'], an: 'hinten', alt: ['truhe'] },
          { d: 'papierlampe', decke: true, h: 1.98 },
          { d: 'teddy', regal: 0 },
          { d: 'lichterglas', regal: 0 },
          { d: 'buecherreihe', regal: 1, alt: ['buecher'] },
          { d: 'geschirrreihe', regal: 0 },
          { d: 'kakteen', sims: true },
          { d: 'garderobe-jacken', wand: ['v', 'r', 'l'], an: 'vorn' },
          { d: 'bild-wald', wand: ['l', 'r', 'h'], an: 'mitte' },
          { d: 'vorhang-kurz', fenster: true, n: 2 },
          { d: 'gartenstuhl', veranda: true },
        ],
      },
      winterabend: {
        name: 'Winterabend am Ofen',
        text: 'Das Feuer brennt, zwei Sitze davor, die Decke liegt bereit.',
        look: { wand: 'bretter', decke: 'hell', boden: 'dunkel' },
        satz: [
          { d: 'kaminofen', ecke: ['hl', 'hr'], schraeg: true, alt: ['holzofen'], id: 'O', wandweg: 0.24 },
          { d: 'holzkiste', wand: ['h', 'l', 'r'], an: 'mitte', ofenfern: true },
          { oder: ['sofa-klein', 'fellsessel'], wand: ['r', 'l'], an: 'mitte', alt: ['fellsessel', 'sessel'], id: 'S' },
          { d: 'baumscheibe', vor: 'S', alt: ['dreibein', 'beistelltisch'], id: 'T' },
          { oder: ['brettspiel', 'teetablett'], auf: 'T', p: [[0, 0]], wirr: 16, alt: ['windlichter'] },
          { oder: ['fellsessel', 'schaukelstuhl'], ecke: ['vr', 'vl', 'hr'], schraeg: true },
          { oder: ['kelim', 'rundteppich'], unter: 'T' },
          { d: 'schaffell', wand: ['h', 'l'], an: 'mitte' },
          { d: 'bilder-klein', wand: ['h', 'l', 'r'], an: 'mitte' },
          { d: 'gitarre', ecke: ['hr', 'hl', 'vr', 'vl'], schraeg: true },
          { d: 'plattenspieler', wand: ['h', 'l', 'r'], an: 'mitte' },
          { d: 'bild-winter', wand: ['r', 'l', 'h'], an: 'mitte' },
          { d: 'strickkorb', wand: ['r', 'l', 'h'], an: 'vorn' },
          { d: 'glaslampe', decke: true, h: 1.98 },
          { d: 'windlichter', sims: true, n: 1 },
          { d: 'deckenstapel', regal: 0 },
          { d: 'buecherreihe', regal: 1, alt: ['buecher'] },
          { d: 'geschirrreihe', regal: 0 },
          { d: 'vorhang-leinen', fenster: true, n: 2, alt: ['vorhang-kurz'] },
          { d: 'holzkiste', veranda: true },
        ],
      },
      werkraum: {
        name: 'Werkstatt',
        text: 'Hobelbank unterm Werkzeug, Späne auf der Platte.',
        look: { wand: 'bretter', decke: 'roh', boden: 'roh' },
        satz: [
          { d: 'werkbank', wand: ['h', 'l', 'r'], an: 'mitte', id: 'W' },
          { d: 'werkzeugwand', ueber: 'W', hoch: 1.2 },
          { d: 'hocker', um: 'W', wirr: 25 },
          { d: 'schraubenglaeser', wand: ['l', 'r', 'v'], an: 'hinten' },
          { d: 'regal-stahl', wand: ['l', 'r'], an: 'hinten', alt: ['kistenregal'] },
          { d: 'farbeimer', wand: ['r', 'l'], an: 'vorn' },
          { d: 'besen', wand: ['r', 'l'], an: 'vorn' },
          { d: 'stehleiter', wand: ['l', 'r'], an: 'mitte' },
          { d: 'werkzeugkasten', regal: 0 },
          { d: 'einmachglaeser', regal: 1 },
          { d: 'buecherreihe', regal: 1 },
          { d: 'glaslampe', decke: true, h: 2.0 },
          { d: 'wanduhr', wand: ['l', 'r', 'v', 'h'], an: 'mitte' },
          { d: 'holzkiste', wand: ['r', 'l', 'h'], an: 'hinten' },
          { d: 'wasserkessel', sims: true, alt: ['becher'] },
          { d: 'bank', veranda: true },
        ],
      },
    },
    schuppen: {
      werkstatt: {
        name: 'Kleine Werkstatt',
        text: 'Werkzeug an der Wand, Schrauben in Gläsern.',
        satz: [
          { d: 'werkzeugwand', wand: ['l', 'r'], an: 'mitte', alt: ['schraubenglaeser'] },
          { d: 'schraubenglaeser', wand: ['r', 'l'], an: 'mitte' },
          { d: 'wandklapptisch', wand: ['r', 'l'], an: 'mitte', hoch: 0.4 },
          { d: 'hocker', ecke: ['vl', 'vr'] },
          { d: 'farbeimer', regal: 0 },
          { d: 'werkzeugkasten', regal: 0 },
          { d: 'zinkeimer', regal: 0 },
          { d: 'einmachglaeser', regal: 1, n: 2 },
          { d: 'werkzeugkiste', regal: 1 },
          { d: 'klappkiste', regal: 2 },
          { d: 'besen', wand: ['l', 'r'], an: 'vorn' },
          { d: 'spaten', wand: ['r', 'l'], an: 'vorn' },
        ],
      },
      topfkammer: {
        name: 'Topfkammer',
        text: 'Tontöpfe, Saatgut, Kräuter unter der Decke.',
        satz: [
          { d: 'kraeuterleiste', wand: ['l', 'r'], an: 'mitte' },
          { d: 'topfstapel', wand: ['r', 'l'], an: 'mitte' },
          { d: 'saatkasten', regal: 1 },
          { d: 'tontopf', regal: 1, n: 3 },
          { d: 'anzuchtschalen', regal: 0 },
          { d: 'giesskanne', regal: 0 },
          { d: 'korb', regal: 2 },
          { d: 'zinkeimer', regal: 2 },
          { d: 'gummistiefel', ecke: ['vl', 'vr'] },
          { d: 'rechen', wand: ['r', 'l'], an: 'vorn' },
          { d: 'hacke', wand: ['l', 'r'], an: 'vorn' },
          { d: 'trockenkranz', wand: ['r', 'l'], an: 'mitte' },
        ],
      },
      holz: {
        name: 'Holz und Schnitzen',
        text: 'Hocker in der Tür, Axt an der Wand, Kleinholz in der Kiste.',
        satz: [
          { d: 'holzkiste', wand: ['l', 'r'], an: 'hinten' },
          { d: 'axt', wand: ['l', 'r'], an: 'mitte' },
          { oder: ['dreibein', 'schemel'], mitte: true },
          { d: 'garderobe-jacken', wand: ['r', 'l', 'v'], an: 'vorn' },
          { d: 'werkzeugkiste', regal: 0, alt: ['werkzeugkasten'] },
          { d: 'holzeimer', regal: 0 },
          { d: 'klappkiste', regal: 0 },
          { d: 'sturmlaterne', regal: 1 },
          { d: 'farbeimer', regal: 1 },
          { d: 'einmachglaeser', regal: 1 },
          { d: 'klappkiste', regal: 2 },
          { d: 'stehleiter', wand: ['r', 'l'], an: 'hinten', alt: ['leiter'] },
          { d: 'besen', wand: ['l', 'r'], an: 'vorn' },
          { d: 'wanduhr', wand: ['l', 'r'], an: 'mitte' },
        ],
      },
      erntekammer: {
        name: 'Erntekammer',
        text: 'Gläser auf dem Brett, Kräuter an der Leiste, Kisten für die Äpfel.',
        satz: [
          { d: 'kraeuterleiste', wand: ['r', 'l'], an: 'mitte' },
          { d: 'regal-vorrat', wand: ['l', 'r'], an: 'mitte', alt: ['kistenregal', 'regal-klein'] },
          { d: 'holzfass', ecke: ['vl', 'vr'] },
          { d: 'klappkiste', regal: 0, n: 2 },
          { d: 'milchkanne', regal: 0 },
          { d: 'einmachglaeser', regal: 1, n: 3 },
          { d: 'korb', regal: 2 },
          { d: 'tontopf', regal: 2, n: 2 },
          { d: 'schemel', ecke: ['vr', 'vl'], alt: ['dreibein'] },
          { d: 'trockenkranz', wand: ['l', 'r'], an: 'hinten' },
          { d: 'sturmlaterne', regal: 1 },
          { d: 'besen', wand: ['r', 'l'], an: 'vorn' },
        ],
      },
    },
    sauna: {
      ruhe: {
        name: 'Ruhe danach',
        text: 'Tücher und Bademantel liegen bereit, draußen warten Liege, Kerzen und Fußbad.',
        satz: [
          { d: 'saunakuebel', bank: 'unten', alt: ['holzeimer'] },
          { d: 'saunalampe', wand: ['l', 'r', 'h'], an: 'mitte' },
          { d: 'kopfstuetze', bank: 'oben', n: 1 },
          { d: 'badetuecher', bank: 'unten' },
          { d: 'bademantel', wand: ['v', 'l', 'r'], an: 'vorn' },
          { d: 'klimamesser', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'sanduhr', wand: ['r', 'l', 'h'], an: 'hinten' },
          { d: 'saunahocker', ecke: ['vl', 'vr'] },
          { oder: ['liegestuhl', 'bank'], veranda: true },
          { d: 'dreibein', veranda: true, id: 'VH' },
          { d: 'windlichter', auf: 'VH' },
          { d: 'fusswanne', veranda: true },
        ],
      },
      aufguss: {
        name: 'Aufguss mit Birke',
        text: 'Birkenreisig, Öl und Bürste auf dem Hocker, Sanduhr an der Wand.',
        satz: [
          { d: 'saunakuebel', bank: 'unten', alt: ['holzeimer'] },
          { d: 'saunalampe', wand: ['l', 'r', 'h'], an: 'mitte' },
          { d: 'sanduhr', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'klimamesser', wand: ['r', 'l', 'h'], an: 'hinten' },
          { d: 'kopfstuetze', bank: 'oben', n: 2 },
          { d: 'saunahocker', ecke: ['vl', 'vr', 'hl', 'hr'] },
          { d: 'badetuecher', bank: 'oben' },
          { d: 'handtuch', veranda: true },
          { d: 'bank', veranda: true },
          { d: 'fusswanne', veranda: true },
        ],
      },
      kraeuter: {
        name: 'Kräuterdampf',
        text: 'Minze und Salbei hängen an der Wand, der Kübel steht am Ofen.',
        satz: [
          { d: 'saunakuebel', bank: 'unten', alt: ['holzeimer'] },
          { d: 'kraeuterleiste', wand: ['l', 'r', 'v'], an: 'vorn' },
          { d: 'saunalampe', wand: ['r', 'l', 'h'], an: 'mitte' },
          { d: 'kopfstuetze', bank: 'oben', n: 2 },
          { d: 'zinkeimer', ecke: ['vl', 'vr'], alt: ['holzeimer'] },
          { d: 'sanduhr', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'klimamesser', wand: ['r', 'l', 'h'], an: 'hinten' },
          { d: 'handtuch', wand: ['v', 'r', 'l'], an: 'vorn' },
          { d: 'holzbottich', veranda: true },
          { d: 'bank', veranda: true },
          { d: 'kraeuter', veranda: true, alt: ['tontopf'] },
        ],
      },
    },
    gewaechshaus: {
      anzucht: {
        name: 'Anzucht im Frühling',
        text: 'Keimlinge, Saatgut und Töpfe am Pflanztisch.',
        satz: [
          { d: 'pflanztisch', wand: ['h'], an: 'mitte', alt: ['topfstapel'], id: 'P' },
          { d: 'topfstapel', wand: ['h'], an: 'mitte' },
          { d: 'giesskanne', wand: ['h'], an: 'mitte' },
          { d: 'dreibein', mitte: true },
          { d: 'haengepflanze', decke: 'ecke', h: 1.05, n: 2 },
          { d: 'zinkeimer', wand: ['h'], an: 'mitte' },
        ],
      },
      pause: {
        name: 'Pause bei den Tomaten',
        text: 'Ein Stuhl am Ende des Wegs, die Tasse daneben, Blumen von der Wiese.',
        satz: [
          { oder: ['gartenstuhl', 'holzstuhl'], wand: ['h'], an: 'mitte', alt: ['hocker'], id: 'S' },
          { d: 'blumenhocker', bei: 'S', alt: ['dreibein'], id: 'N' },
          { oder: ['wiesenstrauss', 'krug'], auf: 'N', p: [[0, 0]] },
          { d: 'wimpelkette', wand: ['h'], an: 'mitte' },
          { d: 'haengepflanze', decke: 'ecke', h: 1.05, n: 2 },
          { d: 'giesskanne', wand: ['h'], an: 'mitte' },
          { d: 'korb', wand: ['h'], an: 'mitte' },
          { d: 'gummistiefel', wand: ['h'], an: 'mitte' },
        ],
      },
      lichter: {
        name: 'Abend unter Glas',
        text: 'Lichterkette am First, zwei Stühle, Kerzen auf dem Tisch.',
        satz: [
          { d: 'lichterkette', decke: true, alt: ['korblampe'] },
          { d: 'tisch-rund', wand: ['h'], an: 'mitte', alt: ['tisch-rund'], id: 'T' },
          { oder: ['holzstuhl', 'bauernstuhl'], um: 'T', n: 2, wirr: 9, alt: ['hocker'] },
          { oder: ['glaeser-licht', 'windlichter'], auf: 'T', p: [[0, 0]] },
          { d: 'laternen-gruppe', wand: ['h'], an: 'mitte' },
          { d: 'haengepflanze', decke: 'ecke', h: 1.05 },
        ],
      },
    },
    orangerie: {
      wintergarten: {
        name: 'Sitzen im Grünen',
        text: 'Sofa zwischen Zitrone und Fensterblatt, Tee auf dem Tablett.',
        satz: [
          { oder: ['sofa-klein', 'tagesbett-kissen'], wand: ['h', 'l', 'r'], an: 'mitte', id: 'S' },
          { d: 'baumscheibe', vor: 'S', alt: ['beistelltisch'], id: 'T' },
          { d: 'teetablett', auf: 'T', p: [[0, 0]], wirr: 14 },
          { d: 'kelim', unter: 'T' },
          { d: 'zitrone', ecke: ['hl', 'hr'], alt: ['lorbeer'] },
          { d: 'fensterblatt', ecke: ['hr', 'hl', 'vl'] },
          { d: 'olive', ecke: ['vl', 'vr'] },
          { d: 'feige', ecke: ['vr', 'vl'] },
          { d: 'fellsessel', wand: ['l', 'r'], an: 'mitte', alt: ['korb'] },
          { d: 'haengepflanze', decke: 'ecke', h: 1.4 },
          { d: 'papierlampe', decke: true, h: 2.05 },
          { d: 'strickkorb', wand: ['l', 'r', 'h'], an: 'vorn' },
        ],
      },
      fruehstueck: {
        name: 'Frühstück unter Glas',
        text: 'Gedeckter Tisch, frisches Brot, Blumen von der Wiese.',
        satz: [
          { d: 'tisch-rund', mitte: true, id: 'T' },
          { oder: ['bauernstuhl', 'holzstuhl'], um: 'T', n: 3, wirr: 10 },
          {
            d: 'brotbrett',
            auf: 'T',
            p: [
              [-0.1, 0.3],
              [0, 0.1],
            ],
            wirr: 16,
          },
          {
            d: 'wiesenstrauss',
            auf: 'T',
            p: [
              [0.4, -0.35],
              [0.45, 0.35],
            ],
          },
          {
            d: 'apfelschale',
            auf: 'T',
            p: [
              [-0.45, -0.4],
              [-0.5, 0],
            ],
          },
          { d: 'korblampe', decke: 'T', h: 1.5 },
          { d: 'zitrone', wand: ['h'], an: 'ecke' },
          { d: 'olive', wand: ['h'], an: 'ecke' },
          { d: 'lorbeer', wand: ['h', 'l', 'r'], an: 'ecke' },
          { d: 'kistenregal', wand: ['l', 'r', 'h'], an: 'hinten' },
          { d: 'fensterblatt', ecke: ['vl', 'vr'] },
          { d: 'haengetuch', decke: 'ecke', h: 0.3 },
        ],
      },
      winterquartier: {
        name: 'Winterquartier',
        text: 'Zitrone, Olive und Feige dicht an dicht, ein Sessel dazwischen.',
        satz: [
          { oder: ['lehnsessel', 'fellsessel'], ecke: ['hr', 'hl'], schraeg: true, alt: ['holzstuhl'], id: 'S' },
          { d: 'blumenhocker', bei: 'S', id: 'N' },
          { oder: ['krug', 'lesezeug'], auf: 'N', p: [[0, 0]], alt: ['windlichter'] },
          { d: 'zitrone', wand: ['h', 'l'], an: 'ecke' },
          { d: 'olive', wand: ['l', 'r'], an: 'hinten' },
          { d: 'feige', wand: ['l', 'r'], an: 'mitte' },
          { d: 'lorbeer', wand: ['l', 'r'], an: 'vorn' },
          { d: 'zitrone', wand: ['r', 'l'], an: 'mitte' },
          { d: 'terrakotta-gruppe', wand: ['r', 'l', 'h'], an: 'vorn', alt: ['topfstapel'] },
          { d: 'giesskanne', wand: ['h', 'r', 'l'], an: 'mitte' },
          { d: 'kakteen', sims: true },
          { d: 'haengepflanze', decke: 'ecke', h: 1.4 },
          { d: 'korblampe', decke: true, h: 2.05 },
        ],
      },
      lichter: {
        name: 'Abend unter Glas',
        text: 'Kissenlager, Lichterkette und Kerzen – draußen wird es dunkel.',
        satz: [
          { oder: ['tagesbett-kissen', 'sofa-klein'], wand: ['h', 'l', 'r'], an: 'mitte', id: 'S' },
          { d: 'baumscheibe', vor: 'S', alt: ['dreibein'], id: 'T' },
          { oder: ['windlichter', 'kerzenkranz', 'glaeser-licht'], auf: 'T', p: [[0, 0]] },
          { oder: ['kelim', 'rundteppich'], unter: 'T' },
          { d: 'lichterkette', decke: true, alt: ['papierlampe'] },
          { oder: ['bodenkissen', 'fellsessel'], wand: ['l', 'r'], an: 'mitte' },
          { d: 'laternen-gruppe', ecke: ['vl', 'vr'] },
          { d: 'fensterblatt', ecke: ['hl', 'hr'] },
          { d: 'olive', ecke: ['hr', 'hl', 'vr'] },
          { d: 'lichterglas', sims: true },
          { d: 'haengepflanze', decke: 'ecke', h: 1.4 },
        ],
      },
    },
  };
  // 'leseecke-2' → { id: 'leseecke', v: 2 } (v 1: as it is written above)
  const teile = einr => {
    const m = /^([a-z]{2,16})(?:-([2-9]))?$/.exec(einr || '');
    return m ? { id: m[1], v: m[2] ? +m[2] : 1 } : { id: '', v: 1 };
  };
  const raum = (kind, einr) => (RAEUME[kind] && RAEUME[kind][teile(einr).id]) || null;
  const VARIANTEN = 4;
  // the next variant of a room (after the last one the first again)
  const naechste = einr => {
    const t = teile(einr),
      v = (t.v % VARIANTEN) + 1;
    return v > 1 ? t.id + '-' + v : t.id;
  };
  // the requests of a room in variant v: sides swapped, other things of `oder`
  const TAUSCH = { l: 'r', r: 'l', hl: 'hr', hr: 'hl', vl: 'vr', vr: 'vl' };
  function satz(kind, einr) {
    const R = raum(kind, einr);
    if (!R) return null;
    const v = teile(einr).v - 1,
      um = L => (L && v % 2 ? L.map(k => TAUSCH[k] || k) : L);
    return R.satz.map((q, i) => {
      const r = Object.assign({}, q, { nr: i, v });
      if (q.wand) r.wand = um(q.wand);
      if (q.ecke) r.ecke = um(q.ecke);
      if (q.oder) {
        const n = q.oder.length,
          k = v % n;
        r.d = q.oder[k];
        r.alt = q.oder.slice(k + 1).concat(q.oder.slice(0, k), q.alt || []);
      }
      return r;
    });
  }
  return { RAEUME, VARIANTEN, teile, raum, satz, naechste };
})();

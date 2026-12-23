// ===================== natur-gaeste 0: what one celebrates – the occasions, who may come, what they bring, what must be bought (GBGAFESTE, pure data) =====================
// Falko, 23.12.2026: „… realistische Simulationen bei typischen Partys wie Toilettenbedarfe, Essen mitbringen, kochen, grillen, Lagerfeuer, Musik, parken, anreisen,
// abfahren, übernachten und vieles mehr“ and „von wirklichen Gäste-Szenarien, von denen es auch unterschiedliche geben kann“.
//   FESTE      id → { name, kurz: one line, bild: the sign of its card, gruppe: 'tag' | 'abend' | 'nacht', von, bis: minutes of the day, tisch: what the food is called,
//                essen: [from, to] minutes when one may help oneself, grill, feuer, laut: sound power of one who talks, bringt: [what the groups carry in], haus: [what stands on the table already],
//                prog: [[minute, id of a moment (gb_gaeste_programm.js), name]], ab: the smallest number of guests, monat }
//   FIGUREN    the people of the streets and the village as the game knows them by name; KINDER the children
//   EINKAUF    liste(fest, G, o) → [{ gruppe, was, menge, eur }] what to buy for these guests, with rough prices
// Amounts: meat and sausages 300–400 g a grown-up, 150–200 g a child, salad 200 g, bread 150 g (haus-garten-test.de, „Die perfekte Grillparty planen“); a kettle grill of 57 cm
// takes about 2 kg of charcoal or briquettes, charcoal glows after 15–25 minutes (baur.de, „Grillen mit Holzkohle“). The rest are rules of thumb.
export const GBGAFESTE = (() => {
  const h = (a, b = 0) => a * 60 + b;
  const FESTE = {
    kaffee: {
      name: 'Kaffee am Nachmittag',
      kurz: 'Kuchen, Sonne, ein Rundgang durch den Garten',
      gruppe: 'tag',
      von: h(15),
      bis: h(18),
      tisch: 'Kuchen',
      essen: [h(15, 12), h(17, 20)],
      laut: 65,
      bringt: ['kuchen', 'blumen', 'torte', 'getraenke', 'obst'],
      haus: ['kuchen', 'kaffee'],
      prog: [[h(16, 5), 'rundgang', 'Rundgang']],
    },
    offen: {
      name: 'Offener Garten',
      kurz: 'Besucher kommen und gehen, um drei ist Führung',
      gruppe: 'tag',
      von: h(13, 30),
      bis: h(17),
      tisch: 'Kuchen',
      essen: [h(13, 40), h(16, 30)],
      laut: 65,
      bringt: ['', '', 'blumen'],
      haus: ['kuchen', 'kaffee', 'torte'],
      einzeln: true,
      schauen: 3,
      prog: [[h(15), 'rundgang', 'Führung durch den Garten']],
    },
    kinder: {
      name: 'Kindergeburtstag',
      kurz: 'Kerzen, Schatzsuche, Topfschlagen',
      gruppe: 'tag',
      von: h(15),
      bis: h(18, 30),
      tisch: 'Kuchen',
      essen: [h(15, 46), h(18)],
      laut: 68,
      bringt: ['geschenk', 'torte', 'geschenk', 'obst', 'getraenke'],
      haus: ['kuchen', 'kaffee'],
      ballons: true,
      prog: [
        [h(15, 32), 'staendchen', 'Kerzen auspusten'],
        [h(16, 20), 'topfschlagen', 'Topfschlagen'],
        [h(17, 5), 'schatzsuche', 'Schatzsuche'],
      ],
    },
    grill: {
      name: 'Grillabend',
      kurz: 'Rostbratwurst, Wikingerschach, Lagerfeuer',
      gruppe: 'abend',
      von: h(17, 30),
      bis: h(22, 36),
      tisch: 'Salate',
      essen: [h(18, 5), h(20, 40)],
      grill: true,
      feuer: h(21, 5),
      laut: 70,
      bringt: ['salat', 'getraenke', 'brot', 'nachtisch', 'wein', 'salat'],
      haus: ['schuessel', 'brot'],
      prog: [
        [h(18, 16), 'anstossen', 'Anstoßen'],
        [h(19, 45), 'spiel', 'Wikingerschach'],
        [h(21, 25), 'gitarre', 'Am Feuer'],
      ],
    },
    geburtstag: {
      name: 'Runder Geburtstag',
      kurz: 'Ständchen, Rede, Gruppenfoto, Tanz',
      gruppe: 'abend',
      von: h(16),
      bis: h(23, 10),
      tisch: 'Torte und Salate',
      essen: [h(17, 5), h(20, 40)],
      grill: true,
      grillAb: h(18, 10),
      feuer: h(21, 20),
      laut: 70,
      bringt: ['geschenk', 'blumen', 'torte', 'wein', 'salat', 'geschenk'],
      haus: ['kuchen', 'kaffee', 'wein'],
      ab: 4,
      prog: [
        [h(16, 48), 'staendchen', 'Ständchen'],
        [h(18, 0), 'rede', 'Eine Rede'],
        [h(19, 25), 'foto', 'Gruppenfoto'],
        [h(20, 45), 'tanz', 'Tanz'],
        [h(21, 50), 'polonaise', 'Polonaise'],
      ],
    },
    wein: {
      name: 'Weinabend',
      kurz: 'Käse, drei Flaschen, lange Gespräche',
      gruppe: 'abend',
      von: h(19),
      bis: h(23),
      tisch: 'Käse und Wein',
      essen: [h(19, 15), h(21, 45)],
      feuer: h(21, 20),
      laut: 67,
      bringt: ['wein', 'kaese', 'brot', 'wein', 'obst'],
      haus: ['kaese', 'wein'],
      prog: [
        [h(19, 28), 'anstossen', 'Die erste Flasche'],
        [h(20, 40), 'anstossen', 'Die zweite Flasche'],
        [h(21, 40), 'gitarre', 'Am Feuer'],
      ],
    },
    film: {
      name: 'Filmabend',
      kurz: 'Leinwand, Decken, Popcorn',
      gruppe: 'abend',
      von: h(20, 15),
      bis: h(23, 45),
      tisch: 'Popcorn und Brote',
      essen: [h(20, 25), h(22)],
      laut: 65,
      bringt: ['popcorn', 'decke', 'getraenke', 'decke', 'brot'],
      haus: ['popcorn', 'brot'],
      leinwand: true,
      prog: [[h(21, 48), 'film', 'Der Film']],
    },
    gluehwein: {
      name: 'Glühwein im Schnee',
      kurz: 'Dezember, ein Feuer, heiße Becher',
      gruppe: 'abend',
      von: h(15, 40),
      bis: h(19, 30),
      tisch: 'Plätzchen und Glühwein',
      essen: [h(15, 50), h(19)],
      feuer: h(15, 45),
      laut: 67,
      bringt: ['plaetzchen', 'getraenke', 'stollen', 'geschenk'],
      haus: ['kessel', 'plaetzchen'],
      winter: true,
      monat: 12,
      prog: [
        [h(16, 25), 'anstossen', 'Anstoßen'],
        [h(17, 40), 'gitarre', 'Lieder am Feuer'],
      ],
    },
    nacht: {
      name: 'Sommerfest über Nacht',
      kurz: 'Zelte, Kesselgulasch, Lagerfeuer, Frühstück in der Sonne',
      gruppe: 'nacht',
      von: h(16),
      bis: h(24 + 9, 50),
      tisch: 'Salate',
      essen: [h(18, 50), h(21)],
      fruehstueck: [h(24 + 7, 45), h(24 + 9, 10)],
      grill: true, // (a kettle on a tripod instead of the grill: lit at grillAb, two hours over the fire)
      kessel: true,
      grillAb: h(16, 48),
      feuer: h(21),
      laut: 70,
      bringt: ['zelt', 'salat', 'zelt', 'getraenke', 'zelt', 'brot'],
      haus: ['schuessel', 'brot'],
      bett: h(23, 15),
      auf: h(24 + 7, 10),
      prog: [
        [h(16, 36), 'schnippeln', 'Gemüse schneiden'],
        [h(17, 15), 'zelte', 'Zelte aufbauen'],
        [h(18, 20), 'anstossen', 'Anstoßen'],
        [h(20, 5), 'spiel', 'Wikingerschach'],
        [h(21, 30), 'gitarre', 'Am Feuer'],
        [h(23, 15), 'schlafen', 'Gute Nacht'],
      ],
    },
  };
  const ZAHLEN = [2, 4, 8, 12];
  // the figures (Microsoft Rocketbox): who they are in the game, how old, how tall; warm: dressed for a winter's evening; rock: in a skirt
  const FIGUREN = [
    { fig: 'vk_f02', name: 'Sabine', g: 'f', h: 1.68, alter: 44, warm: 1, rock: 1 },
    { fig: 'vk_m07', name: 'Frank', g: 'm', h: 1.78, alter: 48, warm: 1 },
    { fig: 'vk_f14', name: 'Bettina', g: 'f', h: 1.64, alter: 63, warm: 1 },
    { fig: 'vk_m02', name: 'Thomas', g: 'm', h: 1.8, alter: 54, warm: 1 },
    { fig: 'dorf_heike', name: 'Heike', g: 'f', h: 1.7, alter: 47 },
    { fig: 'dorf_jens', name: 'Jens', g: 'm', h: 1.82, alter: 34 },
    { fig: 'dorf_ingrid', name: 'Ingrid', g: 'f', h: 1.67, alter: 58, warm: 1 },
    { fig: 'dorf_gerhard', name: 'Gerhard', g: 'm', h: 1.76, alter: 72, warm: 1 },
    { fig: 'vk_f15', name: 'Claudia', g: 'f', h: 1.67, alter: 41, rock: 1 },
    { fig: 'dorf_uwe', name: 'Uwe', g: 'm', h: 1.8, alter: 46, warm: 1 },
    { fig: 'dorf_katrin', name: 'Katrin', g: 'f', h: 1.68, alter: 39, warm: 1 },
    { fig: 'dorf_manfred', name: 'Manfred', g: 'm', h: 1.78, alter: 56 },
    { fig: 'vk_f07', name: 'Anja', g: 'f', h: 1.7, alter: 35, warm: 1 },
    { fig: 'dorf_wolfgang', name: 'Wolfgang', g: 'm', h: 1.79, alter: 59, warm: 1 },
    { fig: 'vk_m11', name: 'Stefan', g: 'm', h: 1.79, alter: 38 },
  ];
  const NACHBARN = [
    { fig: 'hubert_rb', name: 'Hubert', g: 'm', h: 1.73, alter: 73, warm: 1, nachbar: true },
    { fig: 'ronald_rb', name: 'Ronald', g: 'm', h: 1.76, alter: 60, warm: 1, nachbar: true },
  ];
  // children: the youngest figures made small, with a bigger head and clothes of their own colours (gg/gg_gaeste_fig.js)
  const KINDER = [
    { fig: 'vk_m16', name: 'Emil', g: 'm', h: 1.24, alter: 8, farbe: 0 },
    { fig: 'vk_m20', name: 'Ben', g: 'm', h: 1.36, alter: 10, farbe: 1 },
    { fig: 'vk_m16', name: 'Finn', g: 'm', h: 1.31, alter: 9, farbe: 2 },
    { fig: 'vk_m20', name: 'Theo', g: 'm', h: 1.18, alter: 7, farbe: 3 },
    { fig: 'vk_m16', name: 'Paul', g: 'm', h: 1.4, alter: 11, farbe: 4 },
    { fig: 'vk_m20', name: 'Max', g: 'm', h: 1.27, alter: 8, farbe: 5 },
  ];
  // what is carried in, what one says about it
  const DINGE = {
    kuchen: 'ein Blech Kuchen',
    torte: 'eine Torte',
    blumen: 'einen Blumenstrauß',
    getraenke: 'eine Kiste Getränke',
    obst: 'eine Schale Obst',
    geschenk: 'ein Geschenk',
    salat: 'eine Schüssel Salat',
    brot: 'frisches Brot',
    nachtisch: 'den Nachtisch',
    wein: 'eine Flasche Wein',
    kaese: 'ein Käsebrett',
    popcorn: 'Popcorn',
    decke: 'Decken',
    plaetzchen: 'Plätzchen',
    stollen: 'einen Stollen',
    zelt: 'ein Zelt',
  };
  // ---------------------------------------------------------------- the shopping list ----------------------------------------------------------------
  const rund = (v, s) => Math.max(s, Math.ceil(v / s - 1e-9) * s);
  const de = (v, n = 1) => v.toFixed(n).replace('.', ',').replace(/,0+$/, '');
  // G: the guests (kind, alter); o: { grill: is there a grill for it, regen }
  function einkauf(fest, G) {
    const D = FESTE[fest] || FESTE.kaffee,
      k = G.filter(q => q.kind).length,
      e = G.length - k + 1, // the host eats too
      L = [],
      zu = (gruppe, was, menge, eur) => L.push({ gruppe, was, menge, eur: Math.round(eur) });
    const std = Math.min(7, (D.bis - D.von) / 60);
    if (D.kessel) {
      // 1 kg of beef, three onions, three peppers and 300 g of potatoes for four to six (berliner-kurier.de, Kesselgulasch)
      const kg = rund(e * 0.2 + k * 0.12, 0.25);
      zu('Kesselgulasch', 'Rindergulasch', `${de(kg, 2)} kg`, kg * 14);
      zu('Kesselgulasch', 'Zwiebeln', `${rund((e + k) * 0.6, 1)} Stück`, (e + k) * 0.2);
      zu('Kesselgulasch', 'Rote Paprika', `${rund((e + k) * 0.6, 1)} Stück`, (e + k) * 0.6);
      zu('Kesselgulasch', 'Kartoffeln', `${de(rund((e + k) * 0.08, 0.25), 2)} kg`, (e + k) * 0.15);
      zu('Kesselgulasch', 'Tomatenmark, Brühe, Paprikapulver', 'je 1', 6);
      zu('Beilagen', 'Brot', `${de(rund(e * 0.15 + k * 0.075, 0.5))} kg`, e * 0.8 + k * 0.4);
    } else if (D.grill) {
      const w = Math.ceil(e * 2 + k * 1.5),
        s = Math.ceil(e * 0.6);
      zu('Vom Rost', 'Thüringer Rostbratwürste (je 120 g)', `${w} Stück`, w * 1.3);
      zu('Vom Rost', 'Rostbrätel oder Steaks (je 200 g)', `${s} Stück`, s * 2.6);
      zu(
        'Vom Rost',
        'Gemüsespieße, Grillkäse',
        `${Math.max(2, Math.round(e * 0.35))} Portionen`,
        Math.max(2, Math.round(e * 0.35)) * 2.2
      );
      zu('Vom Rost', 'Senf, Ketchup, Grillsoße', '3 Flaschen', 7);
      const kg = rund(2 + Math.max(0, (w + s) / 14 - 1) * 1.2, 0.5);
      zu('Feuer', 'Holzkohle oder Briketts', `${de(kg)} kg`, kg * 2.2);
      zu(
        'Beilagen',
        'Kartoffel-, Nudel- und grüner Salat',
        `${de(rund(e * 0.2 + k * 0.1, 0.5))} kg`,
        e * 1.4 + k * 0.7
      );
      zu('Beilagen', 'Brot und Brötchen', `${de(rund(e * 0.15 + k * 0.075, 0.5))} kg`, e * 0.8 + k * 0.4);
    }
    if (['kaffee', 'kinder', 'offen', 'geburtstag'].includes(fest)) {
      const st = Math.ceil(e * 1.6 + k * 1.5);
      zu('Kaffeetafel', 'Kuchen und Torte', `${st} Stücke (${Math.max(1, Math.ceil(st / 12))} Kuchen)`, st * 1.1);
      zu('Kaffeetafel', 'Kaffee', `${rund(e * 16, 50)} g für ${e * 2} Tassen`, e * 0.5);
      zu('Kaffeetafel', 'Milch, Sahne, Zucker', 'je 1', 5);
    }
    if (fest === 'wein') {
      zu('Zum Wein', 'Käse, drei bis vier Sorten', `${rund(e * 90, 100)} g`, e * 2.2);
      zu('Zum Wein', 'Baguette, Trauben, Nüsse', 'nach Gefühl', e * 1.6);
    }
    if (fest === 'film') zu('Zum Film', 'Popcornmais', `${rund((e + k) * 40, 100)} g`, 2 + (e + k) * 0.2);
    if (fest === 'gluehwein') {
      zu('Am Feuer', 'Glühwein', `${Math.ceil((e * 0.45) / 0.75)} Flaschen`, Math.ceil((e * 0.45) / 0.75) * 4.5);
      zu(
        'Am Feuer',
        'Kinderpunsch',
        `${Math.max(1, Math.ceil((k + 2) * 0.4))} l`,
        Math.max(1, Math.ceil((k + 2) * 0.4)) * 2
      );
      zu('Am Feuer', 'Bratwürste im Brötchen', `${e + k} Stück`, (e + k) * 1.8);
    }
    if (fest === 'nacht') {
      zu('Frühstück', 'Brötchen', `${e * 2 + k * 2} Stück`, (e + k) * 0.9);
      zu('Frühstück', 'Eier, Butter, Käse, Marmelade', `für ${e + k}`, (e + k) * 2.1);
      zu('Frühstück', 'Kaffee und Milch', `${rund(e * 16, 50)} g, 2 l`, 6);
    }
    zu('Getränke', 'Wasser', `${rund((e + k) * (0.45 + std * 0.12), 1)} l`, (e + k) * 0.6);
    zu('Getränke', 'Saft und Limonade', `${rund(e * 0.35 + k * 0.7, 1)} l`, e * 0.5 + k);
    if (['grill', 'geburtstag', 'nacht'].includes(fest))
      zu('Getränke', 'Bier (auch alkoholfrei)', `${Math.ceil(e * 2.4)} Flaschen`, Math.ceil(e * 2.4) * 1.1);
    if (fest === 'wein' || fest === 'geburtstag') {
      const f = Math.ceil((e * (fest === 'wein' ? 0.55 : 0.3)) / 0.75);
      zu('Getränke', 'Wein', `${f} ${f === 1 ? 'Flasche' : 'Flaschen'}`, f * 7);
    }
    if (D.feuer)
      zu(
        'Feuer',
        'Trockenes Brennholz',
        `${rund((((D.bett || D.bis) - D.feuer) / 60) * 5, 5)} kg`,
        rund((((D.bett || D.bis) - D.feuer) / 60) * 5, 5) * 0.4
      );
    if (D.ballons)
      zu('Dazu', 'Luftballons, Kerzen, kleine Schätze', `für ${k || 1} ${k === 1 ? 'Kind' : 'Kinder'}`, 6 + k * 3);
    return L;
  }
  const summe = L => L.reduce((s, q) => s + q.eur, 0);
  return { FESTE, ZAHLEN, FIGUREN, NACHBARN, KINDER, DINGE, einkauf, summe, h, de };
})();
if (typeof window !== 'undefined') window.GBGAFESTE = GBGAFESTE;

// ===================== natur-jahre 1: rates of the garden over the years – growth, care, harvest, bloom (GPJDAT, data) =====================
// What gplan/gp_jahre.js reckons with. Times are minutes per m² and year unless said otherwise, [at least, at most]. Where a number has no source it
// is our own estimate and says so (q: 'eigen'); docs/features/natur-jahre.md lists them for people.
//   lwg   Bayerische Landesanstalt für Weinbau und Gartenbau, Merkblatt „Zeit für Grün“ (Landesgartenschau 2021): care in minutes per m² and year
//         https://lwg.bayern.de/mam/cms06/landespflege/dateien/2021_lgs_in_merkblatt_zeit_fuer_gruen_bf.pdf
//   lwgS  LWG, „Streuobstbau“: about 35 hours of pruning per tree in 50 years (0.7 h a year)
//         https://www.lwg.bayern.de/mam/cms06/landespflege/dateien/streuobstbau_in.pdf
//   lfl   LfL Bayern, Kalkulation Streuobst: tall apple trees bear from the 5th to the 8th year, 20 kg in years 6–10, 60 kg in years 11–20
//         https://lfl.bayern.de/mam/cms07/iab/dateien/anleitung_zur_kalkulation.pdf
//   beet  sanier.de, „Welche Anbauflächen sind für welche Erträge nötig?“: kg per m² of the vegetables
//         https://www.sanier.de/garten/nutzgarten/welche-anbauflaechen-sind-fuer-welche-ertraege-noetig
//   hain  gartenjournal.net: a hornbeam hedge grows 30–35 cm a year, three to four plants a metre
//         https://www.gartenjournal.net/hainbuchenhecke-wachstum-pro-jahr
//   nabu  NABU, „Wildblumenwiese“: poppy and cornflower for the first year, most species flower from the second year on, mown twice a year
//         https://nabu.de/imperia/md/content/nabude/verbraucher-tipps/240606-nabu-anleitung-garten-wildblumenwiese.pdf
export const GPJDAT = {
  // how much care: anteil – the share of the full hours; the other values: what comes of it (gp_jahre.js zustand)
  STUFEN: {
    wenig: { name: 'wenig Zeit', wild: 0.24, bluete: 0.45, ernte: 0.55 },
    normal: { name: 'normal', wild: 0, bluete: 1, ernte: 1 },
    liebe: { name: 'mit Liebe', wild: 0, bluete: 1.2, ernte: 1.15 },
  },
  // what is an area worth caring for. min: the care per m² and year; mon: how it spreads over the months (shares, any sum);
  // jung: how much more in the first and second year (own estimate); art: the task it counts as
  FLAECHEN: {
    rasen: { name: 'Rasen mähen', min: [5, 15], mon: [0, 0, 0.5, 2, 3, 3, 2, 2, 2, 1, 0, 0], jung: [1, 1], q: 'lwg' },
    wiese: { name: 'Wiese mähen', min: [1, 2], mon: [0, 0, 0, 0, 0, 3, 1, 0, 3, 0, 0, 0], jung: [2, 1.2], q: 'lwg' },
    stauden: {
      name: 'Beete jäten und schneiden',
      min: [8, 12],
      mon: [0, 1, 3, 3, 4, 3, 2, 2, 2, 2, 1, 0],
      jung: [1.5, 1.2],
      q: 'lwg',
    },
    gemuese: {
      name: 'Gemüse säen, pflanzen, jäten',
      min: [15, 30],
      mon: [0, 0, 2, 4, 5, 4, 3, 3, 2, 1, 0, 0],
      jung: [1.2, 1],
      q: 'lwg',
    },
    hecke: {
      name: 'Hecke schneiden',
      min: [15, 25],
      mon: [0, 1, 0, 0, 0, 4, 0, 1, 0, 0, 0, 0],
      jung: [0.3, 0.6],
      q: 'lwg',
    },
    wildhecke: {
      name: 'Sträucher auslichten',
      min: [5, 8],
      mon: [1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      jung: [0.3, 0.6],
      q: 'lwg',
    },
    teich: { name: 'Teich pflegen', min: [4, 8], mon: [0, 0, 2, 1, 1, 1, 1, 1, 1, 2, 2, 0], jung: [1, 1], q: 'eigen' },
    kies: {
      name: 'Wege und Plätze jäten',
      min: [1, 3],
      mon: [0, 0, 1, 2, 2, 2, 2, 2, 1, 1, 0, 0],
      jung: [0.3, 0.7],
      q: 'eigen',
    },
  },
  // lawns and meadows: a large one takes less per m² (the mower is out anyway) – up to m2 the full time, beyond it these minutes per m² and year in
  // normal care: ten cuts at 0.08 min, twice what a push mower needs on an open field (anker.com: about 37 minutes for 1000 m²), two cuts of a meadow
  // with raking at 0.2 (own estimate)
  GROSS: { m2: 30, rasen: 0.8, wiese: 0.4 },
  // the trees that stand today: how high their kind gets here and how much a young one grows a year (m; own estimates after the usual tree books;
  // fruit trees are kept in shape with normal care); hecke: the bushes along the border when nobody cuts them
  HEUTE: {
    tree: { h: 24, je: 0.4 },
    alder: { h: 24, je: 0.4 },
    willow: { h: 12, je: 0.5 },
    cherry: { h: 13, je: 0.3, obst: true },
    apple: { h: 8, je: 0.15, obst: true },
    // v27-arten: the kinds one sets as „steht schon da“ (gbau/gb_bestand_rein.js ARTEN)
    birne: { h: 13, je: 0.25, obst: true },
    pflaume: { h: 7, je: 0.25, obst: true },
    walnuss: { h: 16, je: 0.35 },
    eiche: { h: 25, je: 0.3 },
    buche: { h: 28, je: 0.4 },
    linde: { h: 26, je: 0.4 },
    bergahorn: { h: 26, je: 0.45 },
    spitzahorn: { h: 22, je: 0.4 },
    feldahorn: { h: 12, je: 0.3 },
    esche: { h: 28, je: 0.5 },
    hainbuche: { h: 18, je: 0.35 },
    birch: { h: 20, je: 0.5 },
    silberweide: { h: 20, je: 0.6 },
    kopfweide: { h: 6, je: 0.2 }, // (cut back every few years, or it is none)
    trauerweide: { h: 14, je: 0.5 },
    salweide: { h: 9, je: 0.4 },
    espe: { h: 20, je: 0.5 },
    pappel: { h: 28, je: 0.7 },
    saeulenpappel: { h: 26, je: 0.7 },
    kastanie: { h: 22, je: 0.4 },
    robinie: { h: 20, je: 0.5 },
    eberesche: { h: 11, je: 0.35 },
    vogelkirsche: { h: 20, je: 0.5 },
    spruce: { h: 32, je: 0.45 },
    blaufichte: { h: 20, je: 0.3 },
    tanne: { h: 32, je: 0.4 },
    kiefer: { h: 25, je: 0.35 },
    laerche: { h: 30, je: 0.5 },
    thuja: { h: 9, je: 0.25 },
    eibe: { h: 10, je: 0.1 },
    busch: { h: 3.5, je: 0.25 },
    hasel: { h: 5, je: 0.4 },
    holunder: { h: 6, je: 0.4 },
    weissdorn: { h: 6.5, je: 0.25 },
    schlehe: { h: 3.5, je: 0.25 },
    flieder: { h: 5.5, je: 0.25 },
    forsythie: { h: 3.2, je: 0.3 },
    hundsrose: { h: 2.8, je: 0.3 },
    hartriegel: { h: 4, je: 0.35 },
    liguster: { h: 3.5, je: 0.3 },
    brombeere: { h: 2.2, je: 0.3 },
    hecke: { h: 6, je: 0.35 },
  },
  // hours of single plants a year (own estimates but the fruit tree's)
  EINZELN: {
    obstbaum: { name: 'Obstbäume schneiden', h: [0.4, 1], mon: [2, 4, 3, 0, 0, 0, 1, 1, 0, 0, 0, 0], q: 'lwgS' },
    beere: { name: 'Beerensträucher schneiden', h: [0.15, 0.4], mon: [1, 3, 1, 0, 0, 0, 1, 2, 0, 0, 0, 0], q: 'eigen' },
    ranke: {
      name: 'Kletterpflanzen binden und schneiden',
      h: [0.6, 1.5],
      mon: [0, 3, 1, 0, 2, 3, 2, 2, 0, 0, 0, 0],
      q: 'eigen',
    },
  },
  // watering in the first two summers (gplan_model.js thirst: once a week from May to September): minutes a time for one tree, one shrub, one
  // perennial, a metre of hedge, a m² of bed; vegetables every summer (own estimate)
  GIESSEN: {
    baum: 3,
    strauch: 1.2,
    staude: 0.3,
    hecke: 0.6,
    beet: 0.35,
    gemuese: 0.5,
    mon: [0, 0, 0, 0, 4, 4, 5, 5, 4, 0, 0, 0],
  },
  MULCHEN: { baum: 10, strauch: 5, beet: 1.5, mon: [0, 0, 1, 2, 0, 0, 0, 0, 0, 1, 0, 0] }, // minutes a year, tree discs the first five years (own estimate)
  TEILEN: { alle: 4, min: 4, mon: [0, 0, 2, 1, 0, 0, 0, 0, 2, 1, 0, 0] }, // perennials every fourth year, minutes per m² (own estimate)
  LAUB: { min: 0.6, mon: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 5, 1] }, // raking, minutes per m² of crown (own estimate)
  PFLUECKEN: { baum: 25, beere: 4, beet: 8 }, // kg an hour with a basket (own estimate)
  // a bed of vegetables over the season, kg per m² with its paths left out (beet: carrots 2–3.5, potatoes 3–4, beans 1.2–1.8, courgettes 4–6 …)
  GEMUESE: { beet: 2.6, hochbeet: 4, glas: 6, fruehbeet: 2, weg: 0.65 },
  // a clipped hedge: planted at h0 (m), zuwachs m a year, dicht: years until one does not see through it (hain; closing: own estimate)
  HECKE: { h0: 0.7, zuwachs: 0.33, dicht: 4 },
  WILDHECKE: { h0: 0.6, jahre: 7 },
  STAUDEN: { h0: 0.42, jahre: 3 }, // perennials fill their bed in the third summer (own estimate)
  RANKE: { h0: 0.3, jahre: 4 },
  // a meadow's kinds by year: share of the flowers in the 1st, 2nd, 3rd, 5th and 10th summer when mown twice (nabu: annuals only at first; own shares)
  WIESE: {
    jahre: [0, 1, 2, 4, 9],
    arten: {
      klatschmohn: [5, 1, 0.2, 0, 0],
      kornblume: [4, 1, 0.2, 0, 0],
      kamille: [3, 1, 0.2, 0, 0],
      margerite: [0.3, 5, 4, 3, 2.5],
      wiesenpippau: [0.1, 1, 1.5, 1.5, 1.2],
      hahnenfuss: [0, 0.5, 1, 1.5, 1.5],
      rotklee: [0.2, 1.5, 1.8, 1.5, 1.2],
      flockenblume: [0, 0.6, 1.8, 2.5, 2.5],
      glockenblume: [0, 0.3, 0.9, 1.4, 1.6],
      storchschnabel: [0, 0.2, 0.8, 1.4, 1.6],
      labkraut: [0, 0.5, 1, 1.3, 1.5],
      schafgarbe: [0, 0.7, 1, 1, 1],
      wilde_moehre: [0, 1.4, 1, 0.8, 0.6],
    },
  },
  // when planned areas bloom (months, how much per m²; what the beds of gbau/gb_bau.js hold)
  BLUEHEN: {
    stauden: [0, 0, 0, 0.2, 0.5, 1, 1, 1, 0.9, 0.5, 0, 0],
    praerie: [0, 0, 0, 0, 0.1, 0.5, 1, 1, 1, 0.6, 0, 0],
    schatten: [0, 0, 0.3, 0.8, 1, 0.6, 0.3, 0.2, 0.1, 0, 0, 0],
    kraeuter: [0, 0, 0, 0.1, 0.5, 1, 1, 0.8, 0.3, 0, 0, 0],
    steingarten: [0, 0, 0.3, 0.9, 1, 0.6, 0.3, 0.2, 0.2, 0, 0, 0],
    kiesbeet: [0, 0, 0, 0.2, 0.5, 1, 1, 0.6, 0.4, 0.1, 0, 0],
    teppich: [0, 0, 0, 0.3, 0.5, 0.7, 0.5, 0.4, 0.3, 0.1, 0, 0],
    polster: [0, 0, 0, 0, 0.5, 1, 0.8, 0.5, 0.5, 0.1, 0, 0],
    gemuese: [0, 0, 0, 0, 0, 0.1, 0.15, 0.15, 0.1, 0, 0, 0],
    wiese: [0, 0, 0, 0.2, 0.8, 1, 0.5, 0.6, 0.3, 0, 0, 0],
    wildhecke: [0, 0.2, 0.5, 0.9, 1, 0.5, 0, 0, 0, 0, 0, 0],
    rasen: [0, 0, 0.02, 0.06, 0.06, 0.05, 0.05, 0.05, 0.03, 0, 0, 0],
  },
};

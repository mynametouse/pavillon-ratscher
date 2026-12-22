// ===================== natur-wasser: things for the garden's water that can be bought (VSPRODW, pure data) =====================
// Looked up on 22./23.12.2026 (WebSearch, shops and data sheets). eur: the shop's price that day incl. VAT, without postage. Names only as plain
// text in lists – the models in 3D carry no brand. annahme: what the source does not say and was assumed. weg: the page said it was sold out.
//   VSPRODW.P[key] = { art, name, von, stufe: 1 günstig · 2 solide · 3 sehr gut, eur, stand, url, w: { … data sheet … }, annahme?, weg? }
//   VSPRODW.liste(art) → the products of one kind, cheapest first     VSPRODW.RECHT: the rules with their sources
export const VSPRODW = (() => {
  const S = '2026-12';
  const P = {
    // ---- pumps: kurve [[l/min, m head] …] ----
    'pumpe-hand': {
      art: 'brunnenpumpe', name: 'Schwengelpumpe Typ 75, Gusseisen, 1¼ Zoll', von: 'Haus und Werkstatt 24', stufe: 1, eur: 80, stand: S, // prettier-ignore
      url: 'https://www.hausundwerkstatt24.de/Schwengelpumpe-Typ-75-schwarz-Gartenpumpe-mit-Rundflansch',
      w: { lmin: 28, saug: 7, hoch: 0.65, watt: 0 },
      annahme: 'Auf Dauer pumpt ein Mensch etwa 15 l/min.',
    },
    'pumpe-solar': {
      art: 'brunnenpumpe', name: 'SHURflo 9300, Tauchpumpe 24 V Gleichstrom', von: 'Pentair (solarbag-shop.de)', stufe: 3, eur: 648, stand: S, // prettier-ignore
      url: 'https://www.solarbag-shop.de/shurflo-9300-tauchpumpe-24v.html',
      w: { volt: 24, ampere: 2.6, watt: 62, wattMax: 150, tauch: 30, brunnenMm: 100, kurve: [[0, 75], [5.17, 70], [6.17, 48], [6.67, 18], [7.33, 6]], modulWp: 120 }, // prettier-ignore
      annahme: 'Kennlinie nach dem Datenblatt mit zwei Modulen; der Druck bei geschlossenem Hahn ist angenommen.',
    },
    'pumpe-hww': {
      art: 'brunnenpumpe', name: 'GARDENA Hauswasserwerk 3700/4', von: 'GARDENA (OBI)', stufe: 2, eur: 144, stand: S,
      url: 'https://www.obi.de/p/8590457/gardena-pumpe-hauswasserwerk-3700-4',
      w: { volt: 230, watt: 800, qmax: 61.7, hmax: 41, saug: 7, barMax: 4.1, kg: 10.8 },
      annahme: 'Kennlinie zwischen den beiden Endwerten als Parabel.',
    },
    'pumpe-druck': {
      art: 'druckpumpe', name: 'SHURflo Trail King 10, 24 V, mit Druckschalter', von: 'Pentair (obelink.de)', stufe: 2, eur: 95, stand: S, // prettier-ignore
      url: 'https://www.obelink.de/shurflo-trailking-10l-24v-druckpompe-247929.html',
      w: { volt: 24, ampere: 3.5, watt: 84, qmax: 10, barMax: 2 },
    },
    // ---- pressure vessels ----
    'kessel-25': {
      art: 'kessel', name: 'Reflex Refix DD 25 l, Trinkwasser', von: 'Reflex (pumpendiscounter.de)', stufe: 2, eur: 105, stand: S, // prettier-ignore
      url: 'https://www.pumpendiscounter.de/ReigaGbR_p1531h180s414-Reflex-Refix-DD-Ausd.html',
      w: { l: 25, vor: 4, mm: [280, 515] },
    },
    'kessel-80': {
      art: 'kessel', name: 'Flamco Airfix A 80 l, Trinkwasser', von: 'Flamco (raleo.de)', stufe: 3, eur: 471, stand: S,
      url: 'https://raleo.de/category/heizung/ausdehnungsgefaesse/trinkwasser',
      w: { l: 80, mm: [480, 640] },
      annahme: 'Maße des Kessels angenommen.',
    },
    // ---- filters ----
    'filter-eisen': {
      art: 'eisen', name: 'Birm-Filter 1,7 m³/h, Rückspülung automatisch', von: 'wasseraufbereitung-shop24.de', stufe: 2, eur: 845, stand: S, // prettier-ignore
      url: 'https://www.wasseraufbereitung-shop24.de/de/birm-enteisenung-entmanganung-1-7-m-h',
      w: { lmin: 28, eisenMax: 2.5, phMin: 6.8, spuelen: 550, mm: [350, 400, 1700], volt: 230 },
    },
    'filter-drei': {
      art: 'fein', name: 'Dreistufiger Wasserfilter 10 Zoll, 5 µm und Aktivkohle', von: 'shopping-kobolde.de', stufe: 1, eur: 38, stand: S, // prettier-ignore
      url: 'https://www.shopping-kobolde.de/p/10-3-stufen-wasserfilter-system-hauswasser-zisterne-brunnen-pumpe-1-zoll',
      w: { lmin: 7, um: 5, barMax: 5 },
    },
    'filter-haus': {
      art: 'fein', name: 'Dreistufiger Haus- und Brunnenfilter 10 Zoll Premium', von: 'wasserfilter-zentrum.de', stufe: 3, eur: 959, stand: S, // prettier-ignore
      url: 'https://www.wasserfilter-zentrum.de/dreistufiger-haus-brunnenfilter-inkl.-filterpatronen-10-zoll-sediment-carbon-eisenfilter-premium',
      w: { lmin: 9, um: 0.5, barMax: 4.5, eisenMax: 3, wechsel: 6 },
    },
    'filter-uf': {
      art: 'uf', name: 'Seccua UrSpring BeWell, Ultrafiltration', von: 'Seccua (bauen-wohnen-technik.de)', stufe: 3, eur: 3150, stand: S, // prettier-ignore
      url: 'https://bauen-wohnen-technik.de/shop/product/seccua-wasserfilter-urspring-bewell-bio-filter/',
      w: { lmin: 15, viren: 99.99, bakterien: 99.99999, barMax: 5, tMin: 4, mm: [150, 162, 1254], watt: 5.4 },
    },
    'filter-uv-led': {
      art: 'uv', name: 'UV-C-LED UV-8, 11 bis 30 V Gleichstrom', von: 'WM aquatec', stufe: 2, eur: 299, stand: S,
      url: 'https://wm-aquatec.de/en/product/uv-8-series-uv-c-led-water-disinfection',
      w: { watt: 4, volt: 12, lmin: 5, stunden: 10000 },
      annahme: '5 l/min bei 99,99 % weniger E. coli.',
    },
    'filter-uv': {
      art: 'uv', name: 'PURION 400, UV-C 400 J/m²', von: 'PURION (uvconcept.com)', stufe: 3, eur: 415, stand: S,
      url: 'https://uvconcept.com/en-lv/products/purion-400-110-240-v-ac',
      w: { watt: 10, volt: 230, lmin: 5, stunden: 10000 },
    },
    'filter-osmose': {
      art: 'osmose', name: 'ULTRAFLAT Umkehrosmose ohne Tank', von: 'wertach-quelle.shop', stufe: 3, eur: 1847, stand: S, // prettier-ignore
      url: 'https://wertach-quelle.shop/product/ultraflat-umkehrosmose-untertischanlage/',
      w: { lmin: 1.9, watt: 80, ruhe: 2, abfall: 0.6 },
    },
    tischfilter: {
      art: 'tisch', name: 'British Berkefeld 8,5 l, Edelstahl, zwei Keramikkerzen', von: 'wasserfilter-experten.de', stufe: 2, eur: 215, stand: S, weg: true, // prettier-ignore
      url: 'https://www.wasserfilter-experten.de/outdoor-wasserfilter/British-Berkefeld-W9361120.html',
      w: { lh: 1.7, l: 8.5, bakterien: 99.99, monate: 6 },
      annahme: 'Zu Viren sagt der Händler nichts: Bei Brunnenwasser abkochen.',
    },
    // ---- storage ----
    'erdtank-1500': {
      art: 'erdtank', name: 'GRAF Flachtank Platin 1 500 l', von: 'GRAF (franke-baustoffe.de)', stufe: 1, eur: 829, stand: S,
      url: 'https://www.franke-baustoffe.de/graf-flachtank-platin.html',
      w: { l: 1500, m: [2.1, 1.25, 1.015], kg: 82, decke: 1.2 },
    },
    'erdtank-3000': {
      art: 'erdtank', name: 'GRAF Flachtank Platin 3 000 l', von: 'GRAF (franke-baustoffe.de)', stufe: 2, eur: 1559, stand: S,
      url: 'https://www.franke-baustoffe.de/graf-flachtank-platin.html',
      w: { l: 3000, m: [2.45, 2.1, 1.05], kg: 180, decke: 1.2 },
    },
    'erdtank-5000': {
      art: 'erdtank', name: 'GRAF Flachtank Platin 5 000 l', von: 'GRAF (franke-baustoffe.de)', stufe: 3, eur: 2259, stand: S,
      url: 'https://www.franke-baustoffe.de/graf-flachtank-platin.html',
      w: { l: 5000, m: [2.89, 2.3, 1.315], kg: 250, decke: 1.2 },
    },
    regendieb: {
      art: 'regen', name: 'GRAF Regendieb Pro mit Feinsieb', von: 'GRAF (benz24.de)', stufe: 2, eur: 56, stand: S,
      url: 'https://benz24.de/graf-regendieb-pro-grau-2.html',
      w: {},
    },
    // ---- hot water, washing ----
    badeofen: {
      art: 'warm', name: 'Edelstahl-Badeofen Z 100, 100 l, druckfest', von: 'thermona-shop.de', stufe: 3, eur: 1306, stand: S,
      url: 'https://www.thermona-shop.de/heizen/holz/',
      w: { l: 100, kw: 8 },
      annahme: 'Leistung wie beim Schwestermodell ZW 100.',
    },
    'badeofen-einfach': {
      art: 'warm', name: 'Badeofen 100 l, Holz und Kohle, drucklos', von: 'Wittigsthal (thermona-shop.de)', stufe: 2, eur: 846, stand: S, // prettier-ignore
      url: 'https://www.thermona-shop.de/heizen/holz/',
      w: { l: 100, kw: 7.5 },
    },
    'badeofen-bg': {
      art: 'warm', name: 'Holz-Badeofen 80 l mit Mischbatterie', von: 'Silistra (ebay.de)', stufe: 1, eur: 485, stand: S,
      url: 'https://www.ebay.de/itm/265406385797',
      w: { l: 80 },
    },
    'boiler-15': {
      art: 'warm', name: 'STIEBEL ELTRON EB 15 SL, 15 l, 2 kW', von: 'STIEBEL ELTRON (Preisvergleich geizhals.de)', stufe: 2, eur: 600, stand: '2025', // prettier-ignore
      url: 'https://geizhals.de/stiebel-eltron-eb15sl-2kw-warmwasserspeicher-a159592.html',
      w: { l: 15, watt: 2000, volt: 230 },
    },
    solardusche: {
      art: 'dusche', name: 'Solardusche basic 35 l', von: 'stabilo-sanitaer.de', stufe: 1, eur: 190, stand: S,
      url: 'https://www.stabilo-sanitaer.de/solardusche-basic-35l/a-446582/',
      w: { l: 35, hoch: 1.99, grad: 60, bar: 3.5 },
    },
    trenntoilette: {
      art: 'klo', name: 'Separett Villa, Trenntoilette 12/230 V', von: 'Separett (fritz-berger.de)', stufe: 3, eur: 798, stand: S, // prettier-ignore
      url: 'https://www.fritz-berger.de/artikel/separett-villa-trenntoilette-67,2-x-46,6-x-54,1-cm-12-230-v-271546',
      w: { watt: 2.5, volt: 12, mm: [456, 672, 541] },
    },
    // ---- pipes, taps, watering ----
    'rohr-32': {
      art: 'rohr', name: 'PE 100 Trinkwasserrohr 32 × 3,0 mm, PN 16, 50 m', von: 'stabilo-sanitaer.de', stufe: 2, eur: 85, stand: S, // prettier-ignore
      url: 'https://www.stabilo-sanitaer.de/pe-100-hd-rohr-32-x-3-0-mm-1-zoll-50-m-trinkwasserleitung-dvgw/a-440821/',
      w: { di: 26, m: 50, bar: 16 },
    },
    'hahn-frost': {
      art: 'hahn', name: 'Frostsicheres Standventil, rostfrei, 147 cm', von: 'averde.de', stufe: 3, eur: 400, stand: S,
      url: 'https://www.averde.de/product/traenken-traenkebecken-heizkabel/frostsicherer-wasserhahn-gartenhydrant/frostsicherer-rostfreier-wasserhahn-standventil-gartenhydrant-mit-langen-bedienhebel-avwaha3.html',
      w: { tief: 0.8, bar: 10, zoll: '¾' },
    },
    giessuhr: {
      art: 'uhr', name: 'GARDENA MultiControl duo, zwei Ausgänge', von: 'GARDENA', stufe: 2, eur: 145, stand: S, weg: true,
      url: 'https://www.gardena.com/de/produkte/bewaesserung/bewaesserungssteuerung/multicontrol-duo/966769401.html',
      w: { barMin: 0.5, barMax: 12, batterie: '9 V' },
    },
    bodenfeuchte: {
      art: 'uhr', name: 'GARDENA Bodenfeuchtesensor', von: 'GARDENA', stufe: 2, eur: 57, stand: S,
      url: 'https://www.gardena.com/de/produkte/bewaesserung/bewaesserungssteuerung/bodenfeuchtesensor/967926801.html',
      w: { kabel: 5 },
    },
    regner: {
      art: 'regner', name: 'GARDENA Premium Impulsregner', von: 'GARDENA', stufe: 2, eur: 43, stand: S,
      url: 'https://www.gardena.com/de/produkte/bewaesserung/regner/premium-impuls--kreis--und-sektorenregnerkopf/901153801.html',
      w: { rMin: 5, rMax: 12.5, m2: 490 },
    },
    tropfrohr: {
      art: 'tropf', name: 'GARDENA Micro-Drip Tropfrohr 13,7 mm, 50 m', von: 'GARDENA (schlauch-profi.de)', stufe: 2, eur: 77, stand: S, // prettier-ignore
      url: 'https://www.schlauch-profi.de/Tropfrohr-unterirdisch-13-7-mm-GARDENA-1389-20/G1389-20',
      w: { lh: 1.6, abstand: 0.3, m: 50 },
    },
    // ---- the laboratory ----
    'labor-keime': {
      art: 'labor', name: 'Brunnenwasser-Test, fünf Keimwerte', von: 'hyprolab.de', stufe: 1, eur: 75, stand: S,
      url: 'https://www.hyprolab.de/trinkwasseranalyse/brunnenwasser/',
      w: { tage: 10 },
      annahme: 'Ohne Nitrat und Eisen. Fürs Gesundheitsamt muss ein zugelassenes Labor die Probe selbst nehmen.',
    },
  };
  // what the law asks, in plain words; as looked up in December 2026, no legal advice
  const RECHT = {
    brunnen: {
      text: 'Einen neuen Brunnen vorher bei der unteren Wasserbehörde anzeigen, spätestens einen Monat vor dem Bohren. Ein Thüringer Merkblatt nennt drei Monate – am besten früh im Landratsamt fragen.',
      quelle: 'WHG § 49; ThürWG § 41 (Merkblatt Weimarer Land, 2020)',
      url: 'https://www.gesetze-im-internet.de/whg_2009/__49.html',
    },
    entnahme: {
      text: 'Wasser für Haushalt und Garten darf man in kleinen Mengen ohne Erlaubnis entnehmen. Als Haushalt zählt aber nur, wer dort dauerhaft wohnt.',
      quelle: 'WHG § 46; ThürWG § 39 (Merkblatt Weimarer Land, 2020)',
      url: 'https://www.weimarerland.de/datei/anzeigen/id/1878,31/informationsblatt_erlaubnisfreiegrundwasserentnahmen.pdf',
    },
    trinken: {
      text: 'Trinkwasser aus dem eigenen Brunnen vier Wochen vorher beim Gesundheitsamt anzeigen und jedes Jahr von einem zugelassenen Labor auf Keime prüfen lassen.',
      quelle: 'TrinkwV §§ 11, 28, 29',
      url: 'https://www.gesetze-im-internet.de/trinkwv_2023/__11.html',
    },
    abwasser: {
      text: 'Auch Wasser aus Dusche und Spüle ist Abwasser. Wer es versickern lässt, braucht vorher eine Erlaubnis der unteren Wasserbehörde, auch hinter einem Schilfbeet.',
      quelle: 'WHG §§ 8 bis 10',
      url: 'https://www.kreis-dueren.de/kreishaus/amt/amt66/pdf/Merkblatt_Abwasserbehandlung_nicht_kanalisierter_Grundstuecke_Stand_03-2021.pdf',
    },
    strom: {
      text: 'Steckdosen und feste 230-Volt-Leitungen für Pumpe und Boiler setzt eine Elektrofachkraft.',
      quelle: 'NAV § 13, DIN VDE 0100',
      url: '',
    },
  };
  const liste = art =>
    Object.entries(P)
      .filter(([, p]) => p.art === art)
      .map(([key, p]) => Object.assign({ key }, p))
      .sort((a, b) => a.eur - b.eur);
  return { P, RECHT, liste };
})();

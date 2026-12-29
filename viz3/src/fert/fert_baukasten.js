// ===================== V52: the workshop as a box of bricks – what stands in it and how one works, ticked on and off (FBK, pure) =====================
// Falko, 27.12.2026, 11:00: „… wenn ich auf Einrichten klicke, und dort möchte ich mit Häkchen bestimmen, welche Maschinen aktiviert sind oder in der Werkstatt stehen und welche nicht. Dann möchte
// ich sehen, was das jeweils auch kostet und was es an Zeit spart … also nicht nur Maschinen, sondern auch wirklich, wie ich mit den Maschinen umgehe, ob ich zum Beispiel den Block mit dem
// Handhobel nutze oder nicht, oder ob ich diese Rillen mit V-Nut reinsäge oder nicht … Das muss ich alles anklicken können“.
// A brick is a machine, a helper that has its place, or a knack. What is ticked says which ways of every step (fert/fert_wege.js) are open; of those the one is taken that was ticked last –
// whoever ticks the bridge wants to see it work –, among equals the cheapest, one's own time reckoned in. So nobody has to know the steps, and every tick shows at once what it is worth.
//   FBK.LISTE   [{ id, art: 'maschine' | 'helfer' | 'kniff', g: its part of the work, name, tut, da: they have it, fest: why it stays, typ: the thing of the planner, ort: its place (FHALLE.ORT),
//                  braucht: [ids], ding: its name in the plan of purchases (fert/fert_kauf.js) and in the instructions, spaeter: far ahead, nur: offered only beside that brick }]        .GRUPPEN  [[g, name, steps]]
//   FBK.finde(id)     .HEUTE  the ticks of today        .stufe(id)  … of a ready stage        .gleich(a, b)   .name(an) the stage these ticks are, or ''
//   an: the ticks in the order they were set       FBK.mit(an, id)   ticked with all it needs        .ohne(an, id)  taken away with all that needs it        .um(an, id)
//   FBK.wege(an, B, lieber)   → the ways of all steps (FABLAUF.rechne takes them); lieber: { step: way } where one wants another one        .wahl(step, an)  the open ways of a step
//   FBK.nutzt(an, wege)       → Map id → [steps] it is used for (a machine that is not in it only stands there)
//   FBK.aufgabe(E, an, o)     → E with the ways of these ticks, as FABLAUF.rechne takes it; o: { lieber, var: the makes chosen (fert/fert_varianten.js) { brick: { group: make } } }
//   FBK.wirkung(E, an, id, o) → { an, m: minutes a board it spares, eur: € a board, kauf: [lo, hi] with what it needs, ab: boards until it is paid }
//   FBK.kauf(an, hat)         → { L: [{ id, name, eur }], eur: [lo, hi] } what is still to be bought for these ticks        .fehlt(an)  steps nobody here can do
import { FABLAUF as A } from './fert_ablauf.js';
import { FHANDF } from './fert_handfraes.js';
import { FKAUF } from './fert_kauf.js';
import { FVAR } from './fert_varianten.js';
export const FBK = (() => {
  const { max, ceil } = Math;
  const GRUPPEN = [
    ['block', 'Der Block', ['platten', 'leimen', 'saegen', 'format']],
    ['flaechen', 'Flächen', ['planen-o', 'planen-u', 'wenden']],
    ['kanten', 'Rille und Kanten', ['rille', 'kante', 'schweizer']],
    ['schliff', 'Schleifen', ['schleifen', 'waessern', 'fein']],
    ['oel', 'Räuchern und Ölen', ['raeuchern', 'oelen']],
    ['ende', 'Zeichen und Paket', ['gravur', 'kontrolle', 'verpacken']],
  ];
  // prettier-ignore
  const LISTE = [
    // ---- the block
    { id: 'saege', g: 'block', art: 'maschine', name: 'Blockbandsäge', tut: 'sägt den Block in Scheiben', da: true, fest: 'Ohne sie wird aus dem Block kein Brett.', typ: 'ws-blockbandsaege', ort: 'saege' },
    { id: 'presse', g: 'block', art: 'helfer', name: 'Pressrahmen', tut: 'presst den Block überall gleich fest', ding: 'presse', ort: 'leim' },
    { id: 'walze', g: 'block', art: 'helfer', name: 'Leimgerät mit Walze', tut: 'trägt den Leim in einem Zug auf', braucht: ['presse'], ding: 'walze', ort: 'leim' },
    { id: 'hub', g: 'block', art: 'helfer', name: 'Hubtisch', tut: 'hebt den Block, einer allein reicht', ding: 'hub', ort: 'saege' },
    { id: 'plattenwagen', g: 'block', art: 'helfer', name: 'Plattenwagen', tut: 'bringt die Platten an den Leimtisch', typ: 'ws-plattenwagen', ding: 'plattenwagen', ort: 'platten' },
    { id: 'block', g: 'block', art: 'kniff', name: 'Block mit dem Hobel abrichten', tut: 'zwei Flächen statt vieler Schnitte', ding: 'block', ort: 'leim' },
    { id: 'rundum', g: 'block', art: 'kniff', name: 'Block rundum fertig schleifen', tut: 'die Seiten einmal am Block, nicht an jedem Brett', braucht: ['block'], ding: 'rundum', ort: 'leim' },
    { id: 'klotz', g: 'block', art: 'kniff', name: 'Rest auf einen Klotz schrauben', tut: 'holt noch Bretter aus dem letzten Stück', ding: 'klotz', ort: 'saege' },
    { id: 'ganz', g: 'block', art: 'kniff', name: 'Ganze Platten verleimen', tut: 'geteilt wird erst die Scheibe, aus Streifen werden Bretter', braucht: ['kreis'], ding: 'ganz', ort: 'leim' },
    { id: 'zugabe', g: 'block', art: 'kniff', name: 'Gerader sägen, 2 mm Zugabe', tut: 'ein Drittel weniger zu schleifen', ding: 'zugabe', ort: 'saege' },
    { id: 'band', g: 'block', art: 'kniff', name: 'Geschärftes Band für jeden Block', tut: 'dann reichen anderthalb Millimeter', braucht: ['zugabe'], ding: 'band', ort: 'saege' },
    { id: 'rahmenpresse', g: 'block', art: 'maschine', name: 'Rahmenpresse aus Stahl', tut: 'presst den Block mit Spindeln', typ: 'ws-presse', ding: 'rahmenpresse', ort: 'leim', spaeter: true },
    { id: 'mass', g: 'block', art: 'maschine', name: 'Säge mit elektrischer Höhe', tut: 'senkt sich selbst auf Maß', ding: 'mass', ort: 'saege', spaeter: true },
    // ---- the faces
    { id: 'trommel', g: 'flaechen', art: 'maschine', name: 'Trommelschleifer', tut: 'schleift die Rohlinge eben', da: true, typ: 'ws-trommelschleifer', ort: 'trommel' },
    { id: 'serie', g: 'flaechen', art: 'kniff', name: 'Alle Bretter in einem Zug', tut: 'Stoß an Stoß durch die Trommel', braucht: ['trommel'], ding: 'serie', ort: 'trommel' },
    { id: 'grob', g: 'flaechen', art: 'kniff', name: '40er Band auf die vordere Walze', tut: 'nimmt doppelt so viel weg', braucht: ['serie'], ding: 'grob', ort: 'trommel' },
    { id: 'bruecke', g: 'flaechen', art: 'helfer', name: 'Fräsbrücke am Fräsplatz', tut: 'fräst beide Flächen eben, von Hand geführt', braucht: ['fraesplatz'], ding: 'bruecke', ort: 'fraesplatz' },
    { id: 'fraese', g: 'flaechen', art: 'maschine', name: 'Portalfräse', tut: 'fräst Seiten, Flächen, Rille und Kanten von selbst', typ: 'fert-fraese', ding: 'fraese', ort: 'fraese', dazu: ['nebenher'] },
    // (Falko: „… dass während die automatische Fräse zum Beispiel läuft, der Mensch natürlich in der Zeit was anderes machen kann, nämlich zum Beispiel final schleifen oder ölen“. Nobody
    // would do without it, so it comes along with the router; taken away one sees what it is worth)
    { id: 'nebenher', g: 'flaechen', art: 'kniff', name: 'Neben der Fräse weiterarbeiten', tut: 'das vorige Brett schleifen, ölen, packen', braucht: ['fraese'], nur: 'fraese' },
    { id: 'staub', g: 'flaechen', art: 'helfer', name: 'Absaugung mit Feinfilter', tut: 'spart keine Zeit, schützt aber die Lunge', typ: 'ws-absaugung', ding: 'staub', ort: 'staub' },
    { id: 'lohn', g: 'flaechen', art: 'kniff', name: 'Zum Tischler geben', tut: 'sein Breitbandschleifer braucht eine halbe Stunde je Block', ding: 'lohn' },
    { id: 'breitband', g: 'flaechen', art: 'maschine', name: 'Breitbandschleifer', tut: 'schleift eben und fein', typ: 'ws-breitband', ding: 'breitband', ort: 'breitband', spaeter: true },
    // ---- groove and edges
    { id: 'kreis', g: 'kanten', art: 'maschine', name: 'Tischkreissäge', tut: 'besäumt die Seiten, schneidet die Schweizer Kante', da: true, typ: 'ws-tischkreissaege', ort: 'kreis' },
    { id: 'kanten', g: 'kanten', art: 'maschine', hand: true, name: 'Kantenfräse', tut: 'bricht die Kanten, zieht mit Schablone die Rille', da: true, ort: 'bank' },
    { id: 'rahmen', g: 'kanten', art: 'helfer', name: 'Rahmen für die Saftrille', tut: 'fällt über das Brett und sitzt', braucht: ['kanten'], ding: 'rahmen', ort: 'bank' },
    { id: 'schraeg', g: 'kanten', art: 'helfer', name: 'Lade für die Schweizer Kante', tut: 'alle Bretter hintereinander durch die Kreissäge', braucht: ['kreis'], ding: 'schraeg', ort: 'kreis' },
    { id: 'vnut', g: 'kanten', art: 'kniff', name: 'V-Nut um den Block', tut: 'die Kanten sind gebrochen, ehe gesägt wird', ding: 'vnut', ort: 'leim' },
    { id: 'fraesplatz', g: 'kanten', art: 'maschine', name: 'Fräsplatz von Hand', tut: 'das Brett liegt fest, bis Rille und Kanten fertig sind', typ: 'fert-fraesplatz', ding: 'fraesplatz', ort: 'fraesplatz' },
    { id: 'schraege', g: 'kanten', art: 'helfer', name: 'Schweizer Kante am Fräsplatz', tut: 'auf dem Klotz, mit dem Fasenfräser', braucht: ['fraesplatz'], ding: 'fraesplatz', ort: 'fraesplatz' },
    { id: 'tisch', g: 'kanten', art: 'maschine', name: 'Frästisch', tut: 'der Fräser steht, das Brett fährt', typ: 'fert-fraestisch', ding: 'tisch', ort: 'fraestisch' },
    { id: 'format', g: 'kanten', art: 'maschine', name: 'Formatkreissäge', tut: 'genaue Seiten mit dem Schiebetisch', typ: 'ws-formatsaege', ding: 'format', ort: 'format', spaeter: true },
    // ---- sanding
    { id: 'exzenter', g: 'schliff', art: 'maschine', hand: true, name: 'Exzenterschleifer', tut: 'für Kanten und den letzten Schliff', da: true, fest: 'Kanten und Rille gehen nur von Hand.', ort: 'bank' },
    { id: 'gang', g: 'schliff', art: 'kniff', name: 'Den 120er Gang macht die Trommel', tut: 'von Hand bleiben nur die Kanten', braucht: ['trommel'], ding: 'gang', ort: 'trommel' },
    { id: 'glatt', g: 'schliff', art: 'kniff', name: 'Feinschliff auf der Trommel', tut: '120 und 150, danach ein Gang mit 240', braucht: ['trommel'], ding: 'glatt', ort: 'trommel' },
    { id: 'fein', g: 'schliff', art: 'kniff', name: 'Bei Korn 240 aufhören', tut: 'unter Öl sieht man kaum einen Unterschied', ding: 'fein', ort: 'bank' },
    { id: 'feld', g: 'schliff', art: 'kniff', name: 'Sechs Bretter als eine Fläche', tut: 'der Schleifer kippt an keiner Kante', braucht: ['fein'], ding: 'feld', ort: 'bank' },
    // ---- smoke and oil
    { id: 'gross', g: 'oel', art: 'helfer', name: 'Große Räucherkiste', tut: 'ein ganzer Block über Nacht', typ: 'fert-raeucherkiste', ding: 'gross', ort: 'rauch' },
    { id: 'spitzen', g: 'oel', art: 'helfer', name: 'Gestell mit Spitzen', tut: 'beide Seiten in einem Gang', typ: 'fert-oeltisch', ding: 'spitzen', ort: 'oel' },
    { id: 'regal', g: 'oel', art: 'helfer', name: 'Trockenregal auf Rollen', tut: 'Luft an beide Seiten', typ: 'ws-trockenregal', ding: 'regal', ort: 'oel' },
    { id: 'tauch', g: 'oel', art: 'helfer', name: 'Tauchbad für Öl', tut: 'eintauchen, abtropfen, abwischen', typ: 'fert-tauchbad', ding: 'tauch', ort: 'oel' },
    { id: 'schrank', g: 'oel', art: 'helfer', name: 'Räucherschrank mit Lüfter', tut: 'verteilt das Gas gleichmäßig', ding: 'schrank', ort: 'rauch', spaeter: true },
    // ---- the mark and the parcel
    { id: 'laser', g: 'ende', art: 'maschine', name: 'Laser', tut: 'brennt Zeichen und Namen ein', da: true, typ: 'fert-laser', ding: 'laser', ort: 'gravur' },
    { id: 'packen', g: 'ende', art: 'helfer', name: 'Platz zum Prüfen und Packen', tut: 'Anschlag, Streiflicht, Kartons im Griff', typ: 'ws-packtisch', ding: 'packen', ort: 'ende' },
    { id: 'arm', g: 'ende', art: 'maschine', name: 'Greifarm mit Magazin', tut: 'legt ein und schleift, auch nach Feierabend', braucht: ['fraese'], typ: 'fert-arm', ding: 'arm', ort: 'arm', spaeter: true },
  ];
  const BY = new Map(LISTE.map(b => [b.id, b])),
    finde = id => BY.get(id) || null;
  // which way of a step asks for which bricks (a way that is not named is open to everybody)
  const BRAUCHT = {
    'platten.wagen': ['plattenwagen'],
    'leimen.rahmen': ['presse'],
    'leimen.geraet': ['presse', 'walze'],
    'leimen.presse': ['rahmenpresse'],
    'leimen.warm': null, // (null: nobody offers it here)
    'saegen.zwei': ['saege'],
    'saegen.klotz': ['saege', 'klotz'],
    'saegen.hub': ['saege', 'hub'],
    'saegen.mass': ['saege', 'mass'],
    'format.schlitten': ['kreis'],
    'format.hobel': ['block'],
    'format.fein': ['block', 'rundum'],
    'format.format': ['format'],
    'format.cnc': ['fraese'],
    'rille.schablone': ['kanten'],
    'rille.rahmen': ['kanten', 'rahmen'],
    'rille.tisch': ['tisch'],
    'rille.platz': ['fraesplatz'],
    'rille.cnc': ['fraese'],
    'kante.kantenfraese': ['kanten'],
    'kante.tisch': ['tisch'],
    'kante.vnut': ['vnut'],
    'kante.platz': ['fraesplatz'],
    'kante.cnc': ['fraese'],
    'wenden.anschlag': ['fraese'],
    'wenden.arm': ['arm'],
    'schweizer.blatt': ['kreis'],
    'schweizer.serie': ['kreis', 'schraeg'],
    'schweizer.platz': ['fraesplatz', 'schraege'],
    'schweizer.cnc': ['fraese'],
    'schleifen.trommel': ['trommel', 'gang'],
    'schleifen.fein': ['trommel', 'glatt'],
    'schleifen.zwei': ['fraese'],
    'schleifen.breitband': ['breitband'],
    'schleifen.arm': ['arm'],
    'waessern.spitzen': ['spitzen'],
    'waessern.spruehen': ['regal'],
    'waessern.nebel': null,
    'fein.kurz': ['fein'],
    'fein.feld': ['feld'],
    'fein.eins240': ['glatt'],
    'fein.eins': ['fraese'],
    'fein.breitband': ['breitband'],
    'fein.arm': ['arm'],
    'raeuchern.gross': ['gross'],
    'raeuchern.schrank': ['schrank'],
    'oelen.spitzen': ['spitzen'],
    'oelen.regal': ['regal'],
    'oelen.tauch': ['tauch'],
    'oelen.arm': null,
    'gravur.laser': ['laser'],
    'gravur.vier': null,
    'gravur.arm': null,
    'kontrolle.lehre': ['packen'],
    'kontrolle.kamera': null,
    'verpacken.platz': ['packen'],
    'verpacken.arm': null,
  };
  for (const s of ['planen-o', 'planen-u'])
    Object.assign(BRAUCHT, {
      [s + '.trommel']: ['trommel'],
      [s + '.serie']: ['trommel', 'serie'],
      [s + '.grob']: ['trommel', 'grob'],
      [s + '.lohn']: ['lohn'],
      [s + '.breitband']: ['breitband'],
      [s + '.bruecke']: ['fraesplatz', 'bruecke'],
      [s + '.cnc']: ['fraese'],
    });
  // ---------------------------------------------------------------- the ticks ----------------------------------------------------------------
  const HEUTE = LISTE.filter(b => b.da).map(b => b.id);
  const gleich = (a, b) => a.length === b.length && a.every(i => b.includes(i));
  // the ready stages as ticks, what is to be used in the end last; with the router drum and table saw have gone
  const TIPPS = ['serie', 'grob', 'zugabe', 'gang', 'block', 'rahmen', 'fein', 'schraeg', 'spitzen', 'packen', 'klotz', 'presse'], // prettier-ignore
    STUFE = {
      heute: HEUTE,
      ganz: [...HEUTE, 'klotz', 'ganz'],
      schnell: [...HEUTE, ...TIPPS],
      ideen: [...HEUTE, ...TIPPS, 'band', 'rundum', 'vnut', 'feld'],
      // (what the table does itself – planing, groove, edges – needs none of the knacks for the drum, the jig and the saw)
      fraesplatz: [...HEUTE, 'zugabe', 'block', 'spitzen', 'packen', 'klotz', 'presse', 'fraesplatz', 'bruecke', 'schraege', 'glatt'], // prettier-ignore
      halb: ['saege', 'kanten', 'exzenter', 'laser', 'presse', 'walze', 'hub', 'plattenwagen', 'gross', 'regal', 'packen', 'fraese', 'nebenher'], // prettier-ignore
    };
  // (the same ticks in another order are the ready stage again)
  const wie = L => Object.values(STUFE).find(q => gleich(q, L)) || L;
  function mit(an, id) {
    const L = an.slice(),
      dazu = i => {
        if (L.includes(i) || !BY.has(i)) return;
        for (const q of BY.get(i).braucht || []) dazu(q);
        L.push(i);
      };
    dazu(id);
    for (const q of BY.get(id).dazu || []) dazu(q);
    return wie(L);
  }
  function ohne(an, id) {
    const b = finde(id);
    if (!b || b.fest) return an.slice();
    let L = an.filter(i => i !== id);
    // (what goes by it goes with it)
    for (let n = -1; n !== L.length;) {
      n = L.length;
      L = L.filter(i => (BY.get(i).braucht || []).every(q => L.includes(q)));
    }
    return wie(L);
  }
  const um = (an, id) => (an.includes(id) ? ohne(an, id) : mit(an, id));
  // hat: what they have bought since (ids of the plan of purchases)
  const stufe = (id, hat = []) => hat.reduce((an, h) => (BY.has(h) ? mit(an, h) : an), (STUFE[id] || HEUTE).slice());
  const name = (an, hat = []) => Object.keys(STUFE).find(k => gleich(an, stufe(k, hat))) || '';
  const sauber = v => {
    const L = [...new Set(Array.isArray(v) ? v.filter(i => BY.has(i)) : HEUTE)];
    return LISTE.filter(b => b.fest && !L.includes(b.id)).reduce((q, b) => [b.id, ...q], L);
  };
  // ---------------------------------------------------------------- which way every step goes ----------------------------------------------------------------
  const NACH = new Map(A.SCHRITTE.map(s => [s.id, s]));
  const offen = (s, W, S) => {
    const q = BRAUCHT[s + '.' + W.k];
    return q === undefined || (q !== null && q.every(i => S.has(i)));
  };
  function wahl(id, an) {
    const S = new Set(an),
      s = NACH.get(id);
    return s ? s.wege.filter(W => offen(id, W, S)) : [];
  }
  const TROMMEL = new Set(A.TROMMEL);
  // € of a step for one board, one's own time in it
  const kostet = (s, W, B, wege) => {
    const q = A.je(s, W, B, undefined, undefined, wege);
    return ((q.m + q.e) * A.VOR.satz) / 60 + q.vb;
  };
  function wege(an, B, lieber = {}) {
    const Z = { zugabe: an.includes('band') ? 1.5 : an.includes('zugabe') ? 2 : 3, platte: an.includes('ganz') ? 'ganz' : 'heute' }, // prettier-ignore
      T = Object.assign({}, B),
      // (the brick of it that was ticked last)
      rang = (id, W) => (BRAUCHT[id + '.' + W.k] || []).reduce((n, i) => max(n, an.indexOf(i)), -1),
      nimm = (id, L) => {
        const s = NACH.get(id),
          mag = L.find(W => W.k === lieber[id]);
        if (mag) return (Z[id] = mag.k);
        let best = null;
        for (const W of L) {
          const g = rang(id, W),
            v = kostet(s, W, T, Object.assign({}, Z, { [id]: W.k }));
          if (!best || g > best.g || (g === best.g && v < best.v - 1e-9)) best = { g, v, k: W.k };
        }
        return (Z[id] = best ? best.k : s.wege[0].k);
      };
    // the faces first, both the same way: what sands after them goes by it
    const flaeche = wahl('planen-o', an);
    // (nothing at all to plane with: then the joiner does it)
    nimm('planen-o', flaeche.length ? flaeche : NACH.get('planen-o').wege.filter(W => W.k === 'lohn'));
    Z['planen-u'] = Z['planen-o'];
    const o = Z['planen-o'],
      nach = W =>
        !W.nach || (W.nach === 'cnc' ? o === 'cnc' : W.nach === 'fein' ? Z.schleifen === 'fein' : TROMMEL.has(o));
    // (behind the bridge one pass with 120 alone would leave its lanes: FABLAUF.passend)
    nimm(
      'schleifen',
      wahl('schleifen', an).filter(W => nach(W) && !(o === 'bruecke' && W.k === 'trommel'))
    );
    nimm('fein', wahl('fein', an).filter(nach));
    for (const s of A.SCHRITTE) if (!Z[s.id]) nimm(s.id, wahl(s.id, an));
    return A.passend(Z);
  }
  function nutzt(an, w, B) {
    const M = new Map();
    for (const s of A.SCHRITTE) {
      if (B && s.wenn && !s.wenn(B)) continue;
      for (const i of BRAUCHT[s.id + '.' + w[s.id]] || []) if (an.includes(i)) M.set(i, [...(M.get(i) || []), s.id]);
    }
    if (w.zugabe === 2 && an.includes('zugabe')) M.set('zugabe', ['saegen']);
    if (w.zugabe === 1.5 && an.includes('band')) M.set('band', ['saegen']);
    if (w.platte === 'ganz' && an.includes('ganz')) M.set('ganz', ['leimen', 'saegen']);
    M.set('exzenter', [...(M.get('exzenter') || []), 'schleifen', 'fein']);
    if (M.has('fraese') && an.includes('nebenher')) M.set('nebenher', M.get('fraese').slice(0, 1));
    // (what another brick goes by is used with it)
    for (const i of [...M.keys()]) for (const q of finde(i).braucht || []) if (an.includes(q) && !M.has(q)) M.set(q, M.get(i)); // prettier-ignore
    return M;
  }
  // what the makes chosen change (fert/fert_varianten.js): minutes at the first step their brick is used for, a smaller router – and whether one works while the router runs or looks on
  function dazu(an, w, B, v = {}) {
    const mehr = {};
    let klein = null;
    for (const [id, S] of nutzt(an, w, B))
      for (const q of FVAR.wahl(id, v[id])) {
        const k = S[0] + '.' + w[S[0]];
        if (q.mehr) mehr[k] = (mehr[k] || 0) + q.mehr;
        if (q.klein) klein = q.klein;
      }
    return { mehr, klein, zusehen: an.includes('fraese') && !an.includes('nebenher') };
  }
  const aufgabe = (E, an, { lieber = {}, var: v = {} } = {}) => {
    const W = wege(an, E.B, lieber);
    return Object.assign({}, E, { wege: W }, dazu(an, W, E.B, v));
  };
  // a step for which there is nothing here: the joiner has to do it (wege)
  const fehlt = an => (wahl('planen-o', an).length ? [] : ['planen-o', 'planen-u']);
  // what a brick costs: as the plan of purchases has it; the swiss edge at the routing place is an addition to it
  const PREIS = new Map(),
    EIGEN = new Set(LISTE.filter(b => b.da && b.typ).map(b => b.typ));
  function rechnePreis(b) {
    const d = b.ding && FKAUF.ding(b.ding);
    if (b.da || !d) return [0, 0];
    if (b.id === 'schraege') {
      const mitKante = v => FHANDF.preis({ bruecke: 'nein', schraege: v });
      return mitKante('ja').map((v, i) => v - mitKante('nein')[i]);
    }
    if (d.eur) return d.eur;
    // (a machine that serves several steps is bought once, one they have not at all)
    const M = new Map(),
      eur = [0, 0],
      dazu = p => ((eur[0] += p[0]), (eur[1] += p[1]));
    for (const [k, v] of Object.entries(d.wege || {})) {
      const s = NACH.get(k);
      if (!s) continue;
      const W = A.weg(s, v);
      dazu(W.eur);
      for (const [typ, o] of W.mit) if (!EIGEN.has(typ)) M.set(typ, Object.assign({}, M.get(typ), o));
    }
    for (const [typ, o] of M) dazu(A.masch(typ).technik(o).preis);
    return eur;
  }
  function preis(id, v) {
    if (!PREIS.has(id)) PREIS.set(id, rechnePreis(finde(id)));
    const p = PREIS.get(id),
      q = FVAR.eur(id, v);
    return p.map((x, i) => max(0, x + q[i]));
  }
  function kauf(an, hat = [], v = {}) {
    const L = an
      .filter(i => !finde(i).da && !hat.includes(i))
      .map(id => ({ id, name: finde(id).name, eur: preis(id, v[id]) }));
    return { L: L.filter(q => q.eur[1] > 0), eur: L.reduce((s, q) => [s[0] + q.eur[0], s[1] + q.eur[1]], [0, 0]) };
  }
  // what one tick more or less makes of a board, against the ticks as they are. E: as FABLAUF.rechne takes it, J: its result for them (reckoned when it is not handed in)
  function wirkung(E, an, id, { J = null, lieber = {}, hat = [], var: v = {} } = {}) {
    const rechne = L => A.rechne(aufgabe(E, L, { lieber, var: v })),
      war = J || rechne(an),
      da = an.includes(id),
      neu = um(an, id),
      N = rechne(neu),
      [ohneJ, mitJ] = da ? [N, war] : [war, N],
      eur = ohneJ.kosten.alles - mitJ.kosten.alles,
      // (what comes with it, or goes with it, is part of the price)
      dabei = (da ? an.filter(i => !neu.includes(i)) : neu.filter(i => !an.includes(i))).filter(i => !hat.includes(i)),
      k = dabei.reduce((s, i) => (p => [s[0] + p[0], s[1] + p[1]])(preis(i, v[i])), [0, 0]);
    return { an: da, m: ohneJ.m - mitJ.m, eur, kauf: k, dabei: dabei.filter(i => i !== id), ab: eur > 0.05 ? k.map(v => max(0, ceil(v / eur))) : null, J: N }; // prettier-ignore
  }
  return { LISTE, GRUPPEN, BRAUCHT, finde, HEUTE, STUFE, stufe, gleich, name, sauber, mit, ohne, um, wahl, wege, nutzt, aufgabe, fehlt, preis, kauf, wirkung }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FBK = FBK;

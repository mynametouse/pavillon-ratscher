// ===================== V42: what to buy when – the plan of purchases (FKAUF, pure) =====================
// Falko, 25.12.2026, 0:23: „… ich brauche eine schöne Darstellung, die zeigt, was sich wirklich rechnet, also was wirklich am meisten sinnvoll ist, zu welcher Zeit, sowohl was Kosten,
// Zeiteffizienz und natürlich Qualität angeht. Also die Reihenfolge vorschlagen der Beschaffung“ – and „auf Kosten achten, also nicht die teuersten Dinge nehmen“.
// The staircase of fert/fert_treppe.js with everything one could buy, and a calendar: so many boards a month, so many months until a thing is paid. First what costs next to nothing, then
// what the lungs and the joints need whatever it saves, then always what is paid soonest, as long as that takes no more than two years. What is left over is reckoned each for itself on
// top of that: from how many boards a month on it would be paid in two years, or why it is not worth it.
//   FKAUF.plan(E, hat, { monat, akku })   E, hat as FTREPPE.bau takes them, monat: boards a month, akku: { q, n } the battery they have
//        → { monat, heute: J, davor, L: [purchase, …] in the order proposed, ab: [purchase …] from more boards on, nicht: [purchase …], gruppen: [{ id, name, satz, L, eur, minuten }],
//            kurve: [point, …] today and after every purchase of L, weiter: { s, p: point } the one of ab that spares the most time, ziel: J, start: € of a board at the very beginning }
//     a purchase: { id, name, nr, wann: 'sofort' | 'next' | 'spaeter' | 'ab' | 'nicht', eur, summe, gebraucht, sonst, selbst (FANLEIT.selbst), minuten, jeBrett, ab: boards, monate, schwelle: boards a
//                   month, rettet: paid once it has saved so many boards, mehr: boards more out of a block, q: 0 … 3 and gut: what the board gains, vor: [{ text, ok: true it is there | false see to it | number: that purchase before }],
//                   warum: why not, typ: the thing of the planner, wahl: its size there, bau: one makes it oneself, wege, alle, J, spaeter: true – the router does it as well, V: FSTROM.vorschlag for the sun }
//     a point: { id, nr, wann, eur: spent so far, m: minutes, mat, zeit, geraet: € of a board – what is bought spread over the boards of two years –, summe: all three }
//   FKAUF.ding(id)   { id, name, wege … } of a purchase        .stand(ids)   FWEGE.stand, and the purchases it does not know
import { FABLAUF as A } from './fert_ablauf.js';
import { FTREPPE } from './fert_treppe.js';
import { FANLEIT } from './fert_anleitung.js';
import { FHANDF } from './fert_handfraes.js';
import { FHALLE } from './fert_halle.js';
import { FSTROM } from './fert_strom.js';
export const FKAUF = (() => {
  const { ceil, max } = Math;
  const MONAT = 20, // boards a month, until they say otherwise: a block of the middle size (assumed)
    HALB = 6, // months: „Als Nächstes“ …
    ZWEI = 24, // … and at the latest; so long a thing is spread over the boards
    VIEL = 100, // boards a month: more than two people make in their spare time
    KLEIN = 50; // €: next to nothing
  const ZEIT = [
    ['sofort', 'Sofort', 'Kostet fast nichts.'],
    ['next', 'Als Nächstes', 'In höchstens einem halben Jahr bezahlt, oder nötig für Lunge und Fugen.'],
    ['spaeter', 'Später', 'In höchstens zwei Jahren bezahlt.'],
    // (V47: reckoned only, so it moves nothing in the order above – not the router either)
    ['idee', 'Neue Ideen zum Ausprobieren', 'Mit euren Maschinen, gerechnet, noch nicht gemessen.'],
    ['ab', 'Erst ab mehr Brettern im Monat', 'So viele braucht es, bis es in zwei Jahren bezahlt ist.'],
    ['nicht', 'Lohnt sich nicht', ''],
  ];
  // ---- what there is. Those of FWEGE.TIPPS and .NEU keep their ways and their price; name: short, for a line. q, gut: what the board gains by it, ort: its place in FHALLE.ORT, typ: the
  // thing of the planner, braucht: purchases that have to be there before, boden: firm and level ground, gebraucht: € second-hand (about, December 2026, partly estimated), muss: its place
  // is right after what costs nothing, versuch: nobody sells it ready-made for a small shop, bau: one makes it oneself, its price is the timber,
  // sonst: a cheaper way to something like it, or what the price holds, wahl: the size meant, in the planner's own words (it sets its usual one), statt: it stands in the big router's stead –
  // where that mills already it has nothing to do –, viel: „Erst ab …“ is worth a word up to so many boards a month
  const fraese = A.NEU.find(t => t.id === 'fraese').wege;
  // „400 bis 830 €“: what the parts for one of its additions cost
  const teile = k => FHANDF.TEILE.filter(t => t.fuer === k).reduce((n, t) => [n[0] + t.eur[0], n[1] + t.eur[1]], [0, 0]).map(v => Math.round(v / 10) * 10).join(' bis ') + ' €'; // prettier-ignore
  const DINGE = [
    { id: 'serie', name: 'Alle Bretter in einem Zug', q: 1, gut: 'Alle werden gleich dick, und die Enden bekommen keine Delle.', ort: 'trommel' }, // prettier-ignore
    { id: 'gang', name: '120er Gang auf der Trommel', q: 1, gut: 'Die Fläche wird gleichmäßiger als mit dem Teller von Hand.', ort: 'trommel' }, // prettier-ignore
    { id: 'fein', name: 'Schluss bei Korn 240', q: 0, gut: 'Unter Öl sieht man den Unterschied kaum.', ort: 'bank' },
    { id: 'klotz', name: 'Rest auf einen Klotz schrauben', bau: true, q: 0, gut: 'Am Brett ändert sich nichts, es bleibt nur weniger Eiche liegen.', ort: 'saege' }, // prettier-ignore
    { id: 'schraeg', name: 'Lade für die Schweizer Kante', bau: true, q: 2, gut: 'Die Fase ist rundum gleich breit und trifft sich an den Ecken.', ort: 'kreis' }, // prettier-ignore
    { id: 'grob', name: '40er Band auf die vordere Walze', q: 0, gut: 'Am fertigen Brett ändert sich nichts.', ort: 'trommel', braucht: ['serie'] }, // prettier-ignore
    { id: 'rahmen', name: 'Rahmen für die Saftrille', bau: true, q: 2, gut: 'Die Rille sitzt überall gleich weit vom Rand und bekommt keine Beulen.', ort: 'bank' }, // prettier-ignore
    { id: 'zugabe', name: 'Gerader sägen, 2 mm Zugabe', q: 1, gut: 'Gerade Rohlinge brennen beim Planen seltener.', ort: 'saege' }, // prettier-ignore
    { id: 'staub', name: 'Absaugung mit Feinfilter', q: 1, gut: 'Ohne Staub unter dem Teller gibt es weniger Kringel, und die Trommel brennt seltener.', wege: {}, eur: [180, 480], muss: true, typ: 'ws-absaugung', o: { groesse: 1 }, wahl: 'Größe „ein Sack“', gebraucht: [80, 250] }, // prettier-ignore
    { id: 'presse', name: 'Pressrahmen statt Zwingen', bau: true, q: 3, gut: 'Dichte Fugen bis in die Mitte. Daran entscheidet sich, ob ein Brett nach Jahren noch hält.', ort: 'leim', muss: true, sonst: 'Der kleine Schritt davor: zehn Kanthölzer längs unter euren Balken, rund 65 €.' }, // prettier-ignore
    { id: 'block', name: 'Block hobeln statt besäumen', q: 1, gut: 'Die Seiten sind mit der Faser gehobelt, keine Ecke bricht aus.', ort: 'leim', gebraucht: [30, 80] }, // prettier-ignore
    // (V47: the ideas of FWEGE.IDEEN – reckoned only; each comes after the proposal it goes beyond)
    { id: 'rundum', name: 'Block rundum fertig machen', q: 1, gut: 'Alle Seiten sind gleich glatt, und die Ecken haben überall denselben Radius.', ort: 'leim', braucht: ['block'] }, // prettier-ignore
    { id: 'vnut', name: 'V-Nut, ehe die Säge kommt', bau: true, q: 1, gut: 'Die Fase ist überall gleich, und beim Sägen bricht am Rand nichts mehr aus.', ort: 'leim' }, // prettier-ignore
    { id: 'feld', name: 'Rahmen für sechs Bretter', bau: true, q: 1, gut: 'Der Schleifer kippt nicht mehr über die Kanten, die Flächen bleiben bis zum Rand eben.', ort: 'bank', braucht: ['fein'] }, // prettier-ignore
    { id: 'glatt', name: 'Feinschliff auf der Trommel', q: 1, gut: 'Bis Korn 150 ist die Fläche überall gleich, ohne Mulden vom Teller.', ort: 'trommel', braucht: ['gang', 'fein'] }, // prettier-ignore
    { id: 'band', name: 'Geschärftes Band für jeden Block', q: 1, gut: 'Gerade Rohlinge mit feinen Sägespuren.', ort: 'saege', braucht: ['zugabe'] }, // prettier-ignore
    // (V58: Falko, 29.12.2026: the panels of the store in Suhl as they are)
    { id: 'ganz', name: 'Block aus ganzen Platten', q: 0, gut: 'Das große Brett wird 3 mm kürzer. Bretter aus Streifen haben vier gerade Fugen.', ort: 'leim' }, // prettier-ignore
    { id: 'spitzen', name: 'Gestell mit Spitzen', bau: true, q: 2, gut: 'Beide Seiten trocknen gleich schnell, das Brett bleibt eben.', ort: 'oel', typ: 'fert-oeltisch' }, // prettier-ignore
    { id: 'packen', name: 'Platz zum Prüfen und Packen', bau: true, q: 2, gut: 'Kringel und schiefe Kanten fallen auf, ehe das Brett im Karton liegt.', ort: 'ende', typ: 'ws-packtisch', gebraucht: [40, 120] }, // prettier-ignore
    { id: 'hub', name: 'Hubtisch an der Säge', q: 0, gut: 'Am Brett ändert sich nichts, aber an eurem Rücken.', ort: 'saege', boden: true, typ: 'fert-hubtisch', gebraucht: [120, 250] }, // prettier-ignore
    { id: 'walze', name: 'Leimgerät mit Walze', q: 2, gut: 'Überall gleich viel Leim, keine trockene Stelle in der Fuge.', ort: 'leim', braucht: ['presse'], sonst: 'Breite Geräte mit 18 cm kosten eher um 210 €.' }, // prettier-ignore
    { id: 'gross', name: 'Große Räucherkiste', bau: true, q: 1, gut: 'Mehr Abstand zwischen den Brettern, weniger helle Streifen.', wege: { raeuchern: 'gross' }, ort: 'rauch', typ: 'fert-raeucherkiste', wahl: 'Platz für „24 Bretter“' }, // prettier-ignore
    // V50 (Falko, 26.12.2026, 20:55: „Anstatt jetzt für über 7.000 € diese Fräse zu kaufen …“): the table for groove and edges by itself, the bridge only where the drum will not do it
    { id: 'fraesplatz', name: 'Fräsplatz von Hand', bau: true, statt: true, q: 2, gut: 'Rille und Kanten sitzen bei jedem Brett gleich, und nichts verrutscht.', ort: 'fraesplatz', typ: 'fert-fraesplatz', sonst: `Dazu bauen könnt ihr eine Brücke zum Planen (${teile('bruecke')}), wenn das 40er Band zu langsam ist, und eine dritte Fräse für die Schweizer Kante (${teile('schraege')}). Die spart aber kaum Zeit gegenüber der Tischkreissäge.` }, // prettier-ignore
    { id: 'bruecke', name: 'Fräsbrücke zum Planen', statt: true, q: 2, gut: 'Jedes Brett wird gleich dick, auch wenn der Rohling krumm war.', ort: 'fraesplatz', typ: 'fert-fraesplatz', wahl: 'Brücke zum Planen „Mit Brücke“', braucht: ['fraesplatz'], warum: 'Plant das 40er Band so schnell wie gerechnet, kostet die Brücke mehr Zeit, als sie spart. Schafft es das nicht, spart sie rund neun Minuten je Brett.' }, // prettier-ignore
    { id: 'fraese', name: 'Portalfräse', viel: 200, warum: 'Nach allem davor spart sie zu wenig für ihren Preis.', q: 3, gut: 'Jedes Brett wird auf Zehntelmillimeter gleich, Rille und Kanten sitzen immer.', ort: 'fraese', boden: true, typ: 'fert-fraese', sonst: 'Ohne automatischen Werkzeugwechsel 2.000 bis 4.000 €. Dann wechselt ihr die Fräser bei jedem Brett mehrmals von Hand.' }, // prettier-ignore
    { id: 'tauch', name: 'Tauchbad für Öl', q: 1, gut: 'Das Hirnholz saugt sich gleichmäßig voll, auch in Rille und Kanten.', wege: { oelen: 'tauch' }, ort: 'oel', typ: 'fert-tauchbad', gebraucht: [160, 500], sonst: 'Neu und gebraucht mit einem Trockenwagen. Habt ihr das Gestell mit Spitzen, braucht ihr ihn nicht.', warum: 'Nimmt mehr Öl, und die Wanne will erst einmal gefüllt sein.' }, // prettier-ignore
    { id: 'tisch', name: 'Frästisch für Rille und Kante', q: 1, gut: 'Rille und Kanten werden gleichmäßig, so wie mit dem Rahmen.', ort: 'fraestisch', typ: 'fert-fraestisch', gebraucht: [80, 300], warum: 'Der Rahmen macht die Rille fast genauso schnell und kostet nur ein Zehntel.' }, // prettier-ignore
    { id: 'lohn', name: 'Planschleifen beim Tischler', q: 2, gut: 'Sehr eben und überall gleich dick.', fremd: true, warum: 'Seit alle Bretter in einem Zug laufen, seid ihr selbst billiger. Gut, falls die Trommel einmal ausfällt.' }, // prettier-ignore
    { id: 'breitband', name: 'Breitbandschleifer', q: 2, gut: 'Sehr eben, aber mit geraden Riefen quer zum Muster.', ort: 'breitband', boden: true, typ: 'ws-breitband', gebraucht: [5000, 10000], warum: 'Braucht 400 Volt und Druckluft. Nach allen Stufen davor spart er nur noch wenig.' }, // prettier-ignore
    { id: 'format', name: 'Formatkreissäge', q: 1, gut: 'Genaue Winkel, glatte Schnitte.', wege: { format: 'format' }, ort: 'format', boden: true, typ: 'ws-formatsaege', wahl: 'Schiebetisch „1,6 m“', sonst: 'Gebraucht gibt es vor allem größere, ab rund 2.800 €.', warum: 'Ist der Block gehobelt, gibt es kaum noch etwas zu besäumen.' }, // prettier-ignore
    { id: 'rahmenpresse', name: 'Rahmenpresse aus Stahl', q: 3, gut: 'Guter Druck auf der ganzen Fläche, so wie im Pressrahmen.', wege: { leimen: 'presse' }, ort: 'leim', boden: true, typ: 'ws-presse', wahl: 'Länge „2,5 m“', gebraucht: [600, 2000], warum: 'Der selbst gebaute Rahmen drückt genauso gut und kostet ein Achtel.' }, // prettier-ignore
    { id: 'plattenwagen', name: 'Plattenwagen', q: 0, gut: 'Am Brett ändert sich nichts.', wege: { platten: 'wagen' }, ort: 'platten', typ: 'ws-plattenwagen', gebraucht: [50, 150], warum: 'Die Platten für einen Block trägt man schneller, als man den Wagen belädt.' }, // prettier-ignore
    { id: 'regal', name: 'Trockenregal auf Rollen', q: 1, gut: 'Luft an beide Seiten, das Brett bleibt eben.', wege: { waessern: 'spruehen', oelen: 'regal' }, ort: 'oel', typ: 'ws-trockenregal', gebraucht: [60, 200], warum: 'Das Gestell mit Spitzen kann dasselbe und kostet ein Drittel.' }, // prettier-ignore
    { id: 'schrank', name: 'Räucherschrank mit Lüfter', bau: true, q: 1, gut: 'Der Lüfter verteilt das Gas, die Farbe wird gleichmäßiger.', wege: { raeuchern: 'schrank' }, ort: 'rauch', typ: 'fert-raeucherschrank', versuch: true, warum: 'In die große Kiste passt auch ein ganzer Block, und eine Nacht wartet ihr sowieso.' }, // prettier-ignore
    { id: 'mass', name: 'Säge mit elektrischer Höhe', q: 1, gut: 'Jede Scheibe wird gleich dick.', wege: { saegen: 'mass' }, ort: 'saege', versuch: true, warum: 'Fertig gibt es das nicht, und der Umbau spart nur rund eine Minute je Brett.' }, // prettier-ignore
    { id: 'arm', name: 'Greifarm mit Magazin', q: 0, gut: 'Er arbeitet nur so genau wie der Anschlag, an dem das Brett liegt.', wege: { wenden: 'arm', schleifen: 'arm', fein: 'arm' }, ohne: fraese, ort: 'arm', boden: true, typ: 'fert-arm', braucht: ['fraese'], sonst: 'Darin der Arm selbst für 7.000 bis 18.000 €, gebraucht 3.000 bis 8.000 €.', versuch: true, warum: 'Kommt erst nach der Portalfräse infrage, und Schleifen mit dem Arm ist noch ein Versuch.' }, // prettier-ignore
    { id: 'laser', name: 'Laser zum Gravieren', q: 1, gut: 'Zeichen und Namen werden jedes Mal gleich.', wege: { gravur: 'laser' }, ort: 'gravur', typ: 'fert-laser', immer: true, warum: 'Zeit spart er keine, die Gravur kommt dazu.' }, // prettier-ignore
  ].map(d => {
    const t = [...A.TIPPS, ...A.IDEEN, ...A.NEU].find(q => q.id === d.id),
      idee = A.IDEEN.includes(t);
    return t
      ? Object.assign({}, d, { wege: t.wege, eur: t.eur, ohne: t.ohne, tipp: idee || A.TIPPS.includes(t), idee })
      : d.immer
        ? Object.assign({}, d, { eur: A.masch(d.typ).technik({}).preis })
        : d;
  });
  const SONNE = { id: 'sonne', name: 'Powerstation und Sonne statt Benzin', q: 0, gut: 'Am Brett ändert sich nichts. Es ist leise und riecht nicht nach Benzin.', warum: 'So viel Benzin steckt nicht in euren Brettern.' }; // prettier-ignore
  const ding = id => DINGE.find(d => d.id === id) || (id === 'sonne' ? SONNE : null);
  // a step the board has not: nothing to spare there
  const FEHLT = {
    rille: 'Nur für Bretter mit Saftrille.',
    schweizer: 'Nur für Bretter mit Schweizer Kante.',
    raeuchern: 'Nur für geräucherte Bretter. Wählt oben „geräuchert“, dann rechnet der Plan damit.',
    gravur: 'Nur, wenn ihr etwas einbrennt. Zeit spart er keine.',
  };
  const mitte = eur => (eur[0] + eur[1]) / 2;
  const wegeVon = d =>
    Object.entries(d.wege || {})
      .map(([k, v]) => [A.SCHRITTE.find(s => s.id === k), v])
      .filter(q => q[0])
      .map(([s, v]) => A.weg(s, v));
  // the machine with the options its way asks for
  function technik(d) {
    const T = d.typ && A.masch(d.typ),
      m = wegeVon(d).flatMap(W => W.mit).find(q => q[0] === d.typ); // prettier-ignore
    return T ? T.technik((m && m[1]) || d.o || {}) : null;
  }
  // its price, whether this board needs it or not
  function preis(d) {
    if (d.eur) return d.eur;
    const eur = [0, 0],
      dazu = p => {
        eur[0] += p[0];
        eur[1] += p[1];
      };
    for (const W of wegeVon(d)) {
      dazu(W.eur);
      for (const [typ, o] of W.mit) dazu(A.masch(typ).technik(o).preis);
    }
    return eur;
  }

  function vorher(d, L, hat) {
    const V = [],
      t = technik(d),
      O = FHALLE.ORT[d.ort] || {};
    const kauf = (id, text) => {
      const s = L.find(q => q.id === id);
      V.push({ text, ok: hat.includes(id) ? true : s ? s.nr : false });
    };
    for (const id of d.braucht || []) kauf(id, ding(id).name);
    if (t && t.volt) {
      const kw = t.kw.toLocaleString('de-DE', { maximumFractionDigits: 1 }),
        reicht = t.volt < 400 && t.kw * 1000 < FSTROM.QUELLEN[0].ac;
      V.push({ text: `${t.volt} Volt, ${kw} kW${reicht ? ', das schafft euer Stromerzeuger' : ', das schafft euer Stromerzeuger nicht'}`, ok: reicht }); // prettier-ignore
    }
    if (t && t.druckluft) V.push({ text: 'Druckluft', ok: false });
    if (t && t.luft && d.id !== 'staub') kauf('staub', 'eine Absaugung');
    // (the machines that are there have their place already)
    if (t && O.dach === 'muss') V.push({ text: 'ein Dach: Es muss trocken stehen', ok: false });
    if (O.dach === 'egal' && d.typ) V.push({ text: 'ein Platz im Freien, weit weg vom Haus', ok: false });
    if (d.boden) V.push({ text: 'fester, ebener Boden', ok: false });
    return V;
  }

  function plan(E = {}, hat = [], o = {}) {
    const monat = o.monat > 0 ? o.monat : MONAT,
      benzin = J => (o.akku ? FSTROM.rechne(J, o.akku).rest.eur : J.kosten.strom),
      kosten = J => J.kosten.alles - J.kosten.strom + benzin(J),
      // less than that is not worth a step, unless the board is better for it
      lohnt = s => s.minuten >= 0.75 || s.jeBrett >= 0.5 || (s.t.q > 1 && s.jeBrett >= 0.1),
      // (a frame is no gain where they press better already)
      besser = d => d.muss && Object.keys(d.wege).some(k => A.STUFEN[0].wege[k] !== A.ANFANG[k]),
      T = FTREPPE.bau(E, hat, {
        L: DINGE.filter(d => !d.immer && !besser(d)),
        kosten,
        lohnt: s => s.jeBrett > 0.02 && lohnt(s),
        // (what nobody sells ready-made is no advice, however well it reckons)
        rang: (d, s) => (d.versuch || d.idee ? Infinity : d.id === 'staub' ? 1 : d.muss ? 2 : d.tipp && mitte(s.eur) <= KLEIN ? 0 : 3), // prettier-ignore
        genug: s => s.rang < 3 || s.genau / monat <= ZWEI + 1e-6,
      });
    const { heute, davor, ziel: J } = T;
    const kauf = (d, s, x) => {
      const monate = s.genau / monat;
      return Object.assign({ id: d.id, name: d.name, idee: !!d.idee, nr: 0, wann: '', eur: s.eur, summe: s.summe || null, gebraucht: d.gebraucht || null, sonst: d.sonst || '', wahl: d.wahl || '', selbst: FANLEIT.selbst(d.id), minuten: s.minuten, jeBrett: s.jeBrett, ab: s.ab, monate, schwelle: ceil(s.genau / ZWEI - 1e-9), mehr: 0, q: d.q, gut: d.gut, muss: !!d.muss, rettet: d.muss && d.q > 1 ? ceil(mitte(s.eur) / kosten(heute)) : 0, fremd: !!d.fremd, vor: [], warum: '', typ: d.typ || '', bau: !!d.bau, wege: d.immer ? null : d.wege || null, alle: s.alle || null, J: s.J, spaeter: false }, x); // prettier-ignore
    };
    // ---- the order proposed
    const L = [];
    let i = 0,
      davorJ = heute;
    const zeit = (s, monate) => (s.rang === 0 ? 0 : s.rang < 3 || monate <= HALB ? 1 : 2);
    for (const s of T.L) {
      // (never earlier than the one before: it stands on it)
      i = max(i, zeit(s, s.genau / monat));
      const k = kauf(s.t, s, { nr: L.length + 1, wann: ZEIT[i][0], mehr: s.J.block.n - davorJ.block.n });
      k.vor = vorher(s.t, L, hat);
      L.push(k);
      davorJ = s.J;
    }
    // ---- the sun: no way of a step, so for itself – last in the row once it is paid soon enough
    const V = o.akku || hat.includes('sonne') ? null : FSTROM.vorschlag(J),
      sonne = V && kauf(SONNE, { eur: [V.eur, V.eur], minuten: 0, jeBrett: V.spart, ab: ceil(V.ab), genau: V.ab, J, alle: J.wege }, { V }); // prettier-ignore
    if (sonne && sonne.monate <= ZWEI) {
      const S = L.length ? L[L.length - 1].summe : [0, 0];
      Object.assign(sonne, { nr: L.length + 1, wann: ZEIT[(i = max(i, sonne.monate <= HALB ? 1 : 2))][0], summe: [S[0] + V.eur, S[1] + V.eur] }); // prettier-ignore
      L.push(sonne);
    }
    // ---- what is left
    const ab = [],
      nicht = [],
      ideen = [],
      rest = T.rest.concat(DINGE.filter(d => d.immer && !hat.includes(d.id)).map(d => ({ t: d, eur: d.eur, minuten: 0, jeBrett: 0, ab: Infinity, genau: Infinity, J, alle: J.wege }))); // prettier-ignore
    for (const s of rest) {
      const d = s.t,
        k = kauf(d, s, { wann: 'nicht', warum: d.warum || '' }),
        S = Object.keys(d.wege).filter(q => J.S[q]),
        ohne = S.filter(q => !J.S[q].da && FEHLT[q]);
      k.vor = vorher(d, L, hat);
      // (a trick for a step that is done at the routing place by now)
      if (d.tipp && !d.idee && S.some(q => J.S[q].da && ['bruecke', 'platz'].includes(J.wege[q]))) continue; // prettier-ignore
      if (d.idee) {
        // (after the big router one pass is enough anyway: nothing to better there)
        const cnc = J.wege['planen-o'] === 'cnc';
        if (S.some(q => J.wege[q] === 'cnc' || !J.S[q].da || (cnc && q === 'fein')) || (!S.length && cnc) || s.minuten < 0.05) continue; // prettier-ignore
        k.wann = 'idee';
        ideen.push(k);
        continue;
      }
      if (ohne.length && ohne.length === S.length) Object.assign(k, { warum: FEHLT[ohne[0]], eur: preis(d) });
      else if (S.length && S[d.statt ? 'some' : 'every'](q => J.wege[q] === 'cnc')) {
        if (d.tipp) continue;
        k.warum = hat.includes('fraese') ? 'Das macht eure Portalfräse schon.' : 'Das macht dann die Portalfräse.';
      } else if (!d.versuch && k.schwelle <= (d.viel || VIEL) && lohnt(s)) {
        k.wann = 'ab';
        ab.push(k);
        continue;
      } else if (d.tipp) continue; // (a trick a better way has taken over)
      nicht.push(k);
    }
    if (sonne && !sonne.nr) {
      if (sonne.schwelle <= VIEL) ab.push(Object.assign(sonne, { wann: 'ab' }));
      else nicht.push(Object.assign(sonne, { wann: 'nicht', warum: SONNE.warum }));
    }
    ab.sort((a, b) => a.schwelle - b.schwelle);
    ideen.sort((a, b) => b.minuten - a.minuten);
    // what the router takes over again, if it comes: worth a word where it costs something
    const f = L.find(s => s.id === 'fraese') || ab.find(s => s.id === 'fraese');
    if (f)
      for (const s of L)
        if (s !== f && s.wege && mitte(s.eur) > KLEIN)
          s.spaeter = Object.keys(s.wege).length > 0 && Object.keys(s.wege).every(k => fraese[k] === 'cnc');
    // ---- the picture: what a board costs after so much has been spent
    let sonst = 0; // € of petrol the sun has taken away
    const punkt = (s, N, eur) => {
      const zeit = N.kosten.arbeit,
        mat = kosten(N) - zeit - sonst,
        geraet = eur / (ZWEI * monat);
      return { id: s ? s.id : '', nr: s ? s.nr : 0, wann: s ? s.wann : '', eur, m: N.m, mat, zeit, geraet, summe: mat + zeit + geraet }; // prettier-ignore
    };
    const kurve = [punkt(null, heute, 0)];
    for (const s of L) {
      if (s.V) sonst = s.jeBrett;
      kurve.push(punkt(s, s.J, mitte(s.summe)));
    }
    const groesster = ab.filter(s => s.wege).sort((a, b) => b.minuten - a.minuten)[0],
      aus = kurve[kurve.length - 1],
      weiter = groesster ? { s: groesster, p: punkt(groesster, groesster.J, aus.eur + mitte(groesster.eur)) } : null;
    const gruppen = ZEIT.map(([id, name, satz]) => {
      const G = id === 'idee' ? ideen : id === 'ab' ? ab : id === 'nicht' ? nicht : L.filter(s => s.wann === id);
      return { id, name, satz, L: G, eur: G.reduce((n, s) => [n[0] + s.eur[0], n[1] + s.eur[1]], [0, 0]), minuten: G.reduce((n, s) => n + s.minuten, 0) }; // prettier-ignore
    }).filter(g => g.L.length);
    return { monat, heute, davor, L, ideen, ab, nicht, gruppen, kurve, weiter, ziel: J, start: davor.length ? davor[0].eur : kosten(heute) }; // prettier-ignore
  }
  // „Haben wir jetzt“: today goes along with it (FWEGE.stand), also with what stands only here
  function stand(ids = []) {
    A.stand(ids);
    for (const id of ids) {
      const d = ding(id);
      if (d && d.wege && d.tipp === undefined)
        for (const s of A.STUFEN.slice(0, 2)) s.wege = Object.assign({}, s.wege, d.wege);
    }
    return A.STUFEN[0].wege;
  }
  return { plan, ding, stand, DINGE, ZEIT, MONAT, HALB, ZWEI, VIEL };
})();
if (typeof window !== 'undefined') window.FKAUF = FKAUF;

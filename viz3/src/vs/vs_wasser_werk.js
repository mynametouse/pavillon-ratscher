// ===================== natur-wasser: how the water devices are set up, step by step (VSWWERK, pure) =====================
// Falko, 22.12.2026: „wo ich auch wie bei den anderen Gebäuden beobachten kann, wie sie eingerichtet werden können … in den Gebäuden richtig installiert“.
// The work plans in the form of gbau/gb_werk_klein.js: for each device a few steps, each naming the parts it sets (K.teil in vs_wasser_geraete.js), who
// does it, for how long, what to look for, what goes wrong. VSWWERK.bau(id)(W, K) fills the plan W with the tools K of gbau/gb_werk.js (called by
// VSWERK.plan through T.vs.werk); VSWWERK.PHASEN[id] names the phases for „Aufbau zeigen“.
import { VSWBAU } from './vs_wasser_geraete.js';
import { VSPROD_WASSER } from './vs_produkte_wasser.js';
export const VSWWERK = (() => {
  const P = VSPROD_WASSER.produkte,
    WW = 'Wasserwaage',
    BAND = 'Maßband',
    AS = 'Akkuschrauber',
    SPATEN = 'Spaten',
    ZANGE = 'zwei Rohrzangen',
    DICHT = 'Hanf oder Dichtband';
  const de = v => String(Math.round(v * 10) / 10).replace('.', ','),
    m = v => de(v) + ' m';
  // what a component weighs (kg) – the shapes have no volume the plan could reckon with
  const KG = {
    Brunnenrohr: 12,
    Abdeckung: 95,
    Sockel: 62,
    Pumpe: 14,
    Schwengel: 3,
    Eimer: 2,
    Brunnenkopf: 4,
    Steigrohr: 3,
    Pfosten: 6,
    Regler: 3,
    Schild: 0.3, // prettier-ignore
    Kessel: 14,
    Leitung: 4,
    Armatur: 3,
    Stufe: 6,
    Zapfstelle: 1.5,
    Bord: 1,
    Filter: 4,
    Glas: 0.6,
    Tank: 24,
    Dom: 18,
    Deckel: 5,
    Lüfter: 2, // prettier-ignore
    Anschluss: 1.5,
    Sockelstein: 22,
    Fallrohr: 4,
    Hahn: 0.6,
    Gießkanne: 1.5,
    Unterofen: 38,
    Rauchrohr: 7,
    Holzkorb: 8,
    Säule: 18,
    Kleinkram: 1.5, // prettier-ignore
    Becken: 4,
    Abfluss: 1,
    Geschirr: 7,
    Toilette: 17,
    Sitzkasten: 11,
    Einsatz: 2,
    Streueimer: 4,
    Palette: 18,
    Gitter: 24,
    Hülle: 2,
    Zulauf: 4,
    Duschsack: 0.6,
    Kanister: 0.8,
    Regalbrett: 3,
    Behälter: 1.2,
    Tür: 16,
    Verteilrohr: 4,
    Schacht: 14,
    Schilf: 0.5,
    Rohr: 1,
    Gießuhr: 0.8,
    Fühler: 0.2, // prettier-ignore
    Erdspieß: 0.3,
    Schlauch: 1.5,
    Regnerkopf: 0.4,
    Folie: 12,
    Randstein: 9,
  };
  const S = (titel, was, achten, fehler, werkzeug, material = [], sicher = '') => ({ titel, was, achten, fehler, sicher, werkzeug, material }); // prettier-ignore

  // ---------------------------------------------------------------- the plans ----------------------------------------------------------------
  // { id, ph, l: people, min: minutes, teile: [names] | one: true (each part for itself), t: text, grab: m³ dug (a heap that stays till `zu`),
  //   zu: true (the heap goes back), dreh: grips at the end, warten: hours }
  const PLAN = {
    'vs-brunnen': o => {
      const a = VSWBAU.pumpeArt(o),
        L = [
          { id: 'platz', ph: 0, l: 2, min: 60, grab: 0.15, t: S('Den Platz wählen', `Der Brunnen liegt höher als Kompost und Toilette und mindestens 10 m davon entfernt. Einen Kreis von ${m(1.2)} abstecken und spatentief ausheben.`, 'Nach starkem Regen läuft kein Wasser aus dem Garten auf den Brunnen zu.', 'Neben dem Schilfbeet bohren. Was dort versickert, holt man hier wieder hoch.', [SPATEN, BAND, 'Schnur und Pflock'], [], 'Vorher die Anzeige beim Landratsamt und die Leitungsauskunft abwarten.') }, // prettier-ignore
          { id: 'rohr', ph: 1, l: 3, min: 480, teile: ['Brunnenrohr'], t: S('Bohren und das Rohr setzen', 'Mit dem Handbohrer drehen, bis nasser Kies kommt, dann im Schutzrohr mit der Kiespumpe weiter. Unten sitzt das geschlitzte Filterrohr, ringsum Filterkies, oben ein Meter Ton als Dichtung (nicht gezeichnet).', 'Das Rohr steht im Lot, und das Wasser im Rohr steigt nach jedem Schöpfen rasch nach.', 'Den Ton weglassen. Dann läuft Regenwasser am Rohr entlang ungefiltert ins Grundwasser.', ['Handbohrgerät 180 mm', 'Kiespumpe', WW], ['Brunnenrohr DN 125', 'Filterrohr 0,5 mm', 'Filterkies', 'Tonpellets']) }, // prettier-ignore
          { id: 'kies', ph: 1, l: 2, min: 60, zu: true, teile: ['Kiesbett', 'Abdeckung', 'Randstein'], t: S('Abdecken', 'Kies rund um das Rohr füllen und die schwere Platte darauflegen, das Loch genau über dem Rohr. Ein Kranz aus Feldsteinen hält den Kies zusammen.', 'Die Platte liegt satt auf und fällt nach außen leicht ab.', 'Den Brunnen offen lassen, und sei es für eine Nacht. Mäuse und Frösche fallen hinein.', ['Schaufel', WW, 'Sackkarre'], ['0,1 t Kies 8/16', '1 Brunnenabdeckung', 'Feldsteine'], 'Die Platte wiegt so viel wie ein Mensch. Zu zweit kippen, Finger weg von der Kante.') }, // prettier-ignore
        ];
      if (a === 'hand')
        L.push(
          { id: 'sockel', ph: 1, l: 2, min: 40, teile: ['Sockel'], t: S('Den Sockelstein aufsetzen', 'Ein gelochter Sandstein hebt die Pumpe so hoch, dass ein Eimer unter den Auslauf passt. In Mörtel setzen und ausrichten.', 'Die Oberseite liegt in beide Richtungen waagerecht.', 'Die Pumpe direkt auf die Platte schrauben. Dann muss man sich zu jedem Eimer bücken.', [WW, 'Maurerkelle'], ['1 Sandstein 34 × 34 × 28 cm', 'Trasszementmörtel']) }, // prettier-ignore
          { id: 'pumpe', ph: 2, l: 2, min: 90, teile: ['Pumpe', 'Schwengel'], t: S('Saugrohr und Pumpe anschließen', 'Das Saugrohr mit Fußventil in den Brunnen hängen, einen halben Meter über dem Grund. Oben in den Pumpenfuß schrauben, die vier Bolzen über Kreuz anziehen, zuletzt den Schwengel einhängen.', 'Einen Eimer Wasser oben hineingießen und pumpen: Nach zehn Hüben kommt es.', 'Am Dichtband sparen. Saugt die Pumpe irgendwo Luft, kommt nie ein Tropfen.', [ZANGE, 'Schraubenschlüssel', DICHT], ['Saugrohr 1¼ Zoll', 'Fußventil', '4 Steinschrauben']) }, // prettier-ignore
          { id: 'fertig', ph: 3, l: 1, min: 20, teile: ['Eimer'], t: S('Klar pumpen', 'Eine Viertelstunde pumpen, bis das Wasser klar ist. Dann den Eimer unterstellen, er bleibt hier.', 'Ein Glas gegen den Himmel halten: Es schwebt nichts mehr darin.', 'Die Pumpe im Herbst vergessen. Vor dem Frost den Hahn am Fuß öffnen, sonst sprengt das Eis den Guss.', ['Eimer', 'Trinkglas']) } // prettier-ignore
        );
      else if (a === 'solar')
        L.push(
          { id: 'pumpe', ph: 2, l: 2, min: 120, teile: ['Brunnenkopf', 'Steigrohr'], t: S('Die Tauchpumpe einhängen', 'Pumpe, Steigrohr und Kabel oben auf der Wiese verbinden, das Kabel alle zwei Meter ans Rohr binden. Am Edelstahlseil langsam hinablassen, bis sie einen halben Meter über dem Grund hängt (Pumpe und Seil nicht gezeichnet). Den Brunnenkopf verschrauben.', 'Das Seil trägt das Gewicht, das Kabel hängt locker.', 'Die Pumpe auf den Grund stellen. Sie saugt Sand und ist nach einem Sommer hin.', [ZANGE, 'Seitenschneider', 'Kabelbinder'], [P['pumpe-solar'].name, 'Edelstahlseil 4 mm', 'Unterwasserkabel 2 × 4 mm²']) }, // prettier-ignore
          { id: 'pfosten', ph: 2, l: 2, min: 90, teile: ['Pfosten'], t: S('Einen Pfosten für den Regler', 'Eine Einschlaghülse neben den Kies treiben (nicht gezeichnet) und den Lärchenpfosten hineinstellen.', 'Er steht im Lot und wackelt nicht.', 'Den Regler am Brunnenrohr befestigen. Dort tropft im Sommer das Schwitzwasser herunter.', ['Vorschlaghammer', WW, AS], ['1 Pfosten 9 × 9, 1,2 m', '1 Einschlaghülse']) }, // prettier-ignore
          { id: 'regler', ph: 2, l: 2, min: 60, teile: ['Regler', 'Schild'], t: S('Regler anschließen, Wasser marsch', 'Erst das Pumpenkabel anklemmen, dann das Kabel von den Modulen, Plus an Plus. Scheint die Sonne, läuft die Pumpe an, und das Manometer steigt.', 'Der Regler schaltet ab, wenn der Brunnen leer ist: einmal mit fast geschlossenem Hahn probieren.', 'Plus und Minus vertauschen. Vorher messen, das kostet eine Minute.', ['Multimeter', 'Schraubendreher', 'Abisolierzange'], ['Laderegler mit Trockenlaufschutz', 'Schild „Kein Trinkwasser“'], '24 Volt Gleichstrom sind für Menschen ungefährlich, ein Kurzschluss macht trotzdem Brandflecken. Module beim Anschließen abdecken.') } // prettier-ignore
        );
      else
        L.push(
          { id: 'haube', ph: 2, l: 2, min: 180, teile: ['Brunnenkopf', 'Haubenpfosten', 'Haubenwand', 'Dachbrett', 'Dachhaut', 'Blende'], t: S('Eine Haube gegen Regen', 'Vier kurze Pfosten auf die Platte schrauben, hinten Bretter davor, oben ein Dach mit Gefälle nach vorn. Vorn bleibt es offen, der Motor braucht Luft.', 'Das Dach steht ringsum eine Handbreit über.', 'Die Pumpe ohne Dach stehen lassen. Der Schalter ist nach einem Winter verrostet.', ['Akku-Kreissäge', AS, WW], ['4 Pfosten 6 × 6', 'Lärchenbretter', 'Bitumenschindeln']) }, // prettier-ignore
          { id: 'pumpe', ph: 2, l: 2, min: 90, teile: ['Pumpe'], t: S('Das Hauswasserwerk aufstellen', 'Auf Gummifüße stellen, damit es nicht brummt, und mit Wasser füllen, bis es am Einfüllstutzen steht.', 'Die Luft im Kessel misst man am Ventil: 1,5 bar, wenn kein Wasser drin ist.', 'Trocken einschalten. Schon eine Minute ohne Wasser verbrennt die Dichtung.', ['Luftpumpe mit Manometer', 'Eimer', 'Trichter'], [P['pumpe-hww'].name]) }, // prettier-ignore
          { id: 'rohr2', ph: 2, l: 2, min: 60, teile: ['Steigrohr'], t: S('Saugen und Drücken verbinden', 'Unten kommt das Saugrohr mit Rückflussverhinderer an, oben geht ein biegsamer Panzerschlauch ab, danach ein Kugelhahn. Dann den Stecker in die Powerstation.', 'Alle Hähne zu: Die Pumpe schaltet nach einer halben Minute ab und bleibt aus.', 'Das Saugrohr mit einem Buckel verlegen. Dort sammelt sich Luft, und die Säule reißt ab.', [ZANGE, DICHT], ['Panzerschlauch', 'Kugelhahn', 'Rückflussverhinderer'], 'Feste Leitungen und Steckdosen mit 230 Volt setzt eine Elektrofachkraft.') } // prettier-ignore
        );
      return L;
    },
    'vs-druck': o => [
      {
        id: 'platz',
        ph: 0,
        l: 2,
        min: 20,
        t: S(
          'Einen trockenen Platz suchen',
          'Drinnen neben dem Tank, dort friert nichts ein. 80 mal 50 Zentimeter genügen, davor bleibt Platz zum Hinhocken.',
          'Die Wege zu Tank und Küche sind kurz.',
          'Unter das Bett stellen. Die Pumpe brummt leise, aber sie brummt.',
          [BAND]
        ),
      },
      { id: 'brett', ph: 1, l: 2, min: 90, teile: ['Platte', 'Brett'], t: S('Platte und Montagebrett', 'Eine Steinplatte legen, dahinter zwei Kanthölzer mit Brettern. Am Brett hängt später alles, was man warten muss, auf Augenhöhe.', 'Nichts wackelt, wenn man am Brett zieht.', 'Rohre frei in der Luft lassen. Sie schlagen bei jedem Schalten.', [AS, WW], ['1 Steinplatte', 'Kanthölzer', 'Lärchenbretter']) }, // prettier-ignore
      { id: 'kessel', ph: 2, l: 2, min: 45, teile: ['Kessel'], t: S('Den Kessel vorbereiten', 'In der Kugel trennt eine Gummihaut Luft und Wasser. Vor dem Anschließen am Ventil oben die Luft auf 1,3 bar ablassen, das ist etwas weniger als der Einschaltdruck.', `Von ${P[o.produkt].w.l} Litern Inhalt kommen je Schaltspiel nur rund ${de((P[o.produkt].w.l * 2.3 * 0.5) / (2.5 * 3))} heraus. Das ist richtig so.`, 'Den Vordruck ab Werk lassen. Mit 4 bar Luft passt kein Wasser hinein, und die Pumpe taktet im Sekundentakt.', ['Luftdruckprüfer', 'Maulschlüssel'], [P[o.produkt].name]) }, // prettier-ignore
      { id: 'pumpe', ph: 2, l: 2, min: 60, teile: ['Pumpe', 'Leitung'], t: S('Pumpe und Rohre', 'Die Pumpe auf ihre Gummiplatte schrauben, davor ein Sieb. Dann Kupferrohr biegen und mit Klemmverbindern stecken: vom Tank zur Pumpe, zum Kessel, zu den Hähnen.', 'Jedes Rohr hat alle 60 Zentimeter eine Schelle.', 'Löten, wo direkt daneben Kunststoff sitzt. Klemmverbinder sind hier die bessere Wahl.', ['Biegefeder', 'Rohrabschneider', 'Entgrater'], ['4 m Kupferrohr 15 mm', 'Klemmverbinder', P['pumpe-druck'].name]) }, // prettier-ignore
      { id: 'druck', ph: 2, l: 1, min: 60, teile: ['Armatur'], t: S('Druckschalter einstellen und prüfen', 'Einschalten bei 1,5 bar, aus bei 2 bar, mehr schafft die kleine Pumpe nicht. Das Sicherheitsventil öffnet bei 6 bar, wenn alles andere versagt.', 'Nach einer Stunde steht der Zeiger noch genau dort.', 'Ein Tröpfeln hinnehmen. Die Pumpe läuft dann nachts alle zehn Minuten und leert den Akku.', ['Schraubendreher', 'trockenes Papier zum Suchen von Lecks'], ['Druckschalter', 'Manometer', 'Sicherheitsventil', '2 Kugelhähne']) }, // prettier-ignore
    ],
    'vs-filter': o => {
      const L = VSWBAU.FILTER[o.stufen] || VSWBAU.FILTER.trink,
        frei = o.platz !== 'haus',
        TX = {
          sieb: ['Das Sieb', 'Ein feines Edelstahlnetz hält Sand zurück. Unten sitzt ein Hahn: einmal im Monat öffnen, und der Sand schießt in den Eimer.', 'Zwischen Manometer davor und dahinter liegen höchstens 0,2 bar.', 'Es zwei Jahre nicht spülen. Dann reißt das Netz, und der Sand steckt in allen Ventilen.'], // prettier-ignore
          eisen: ['Der Eisenfilter', 'Leer aufstellen, erst Stützkies, dann das Filtermaterial einfüllen, halbvoll reicht. Der Kopf spült einmal in der Woche von unten nach oben, das rostige Wasser läuft ins Beet.', 'Nach der ersten Spülung kommt es klar statt bernsteinfarben.', 'Zu viel einfüllen. Beim Spülen braucht das Material Platz zum Aufwirbeln.'], // prettier-ignore
          fein: ['Der Feinfilter', 'Eine gewickelte Kerze mit 5 Tausendstel Millimetern. Im klaren Becher sieht man, wie sie sich braun färbt.', 'Der Dichtring liegt in seiner Nut und glänzt vor Silikonfett.', 'Den Becher mit der Zange zuknallen. Handfest genügt, sonst bricht er.'], // prettier-ignore
          kohle: ['Die Aktivkohle', 'Ein gepresster Block aus Kokosschalen. Er nimmt Geruch, Farbe und viele Pflanzenschutzmittel.', 'Die ersten zehn Liter weglaufen lassen, sie sind grau vom Staub.', 'Den Block länger als ein halbes Jahr nutzen. Dann wohnen Bakterien darin.'], // prettier-ignore
          uf: ['Die Membran', 'Im weißen Rohr stecken tausende hohle Fasern mit winzigen Poren. Was größer ist als ein Virus, bleibt draußen. Einmal am Tag spült sie sich zehn Sekunden lang selbst.', 'Sie bleibt immer nass. Trocknet sie aus, ist sie dicht.', 'Im Winter draußen hängen lassen. Einmal gefroren, sind die Fasern gerissen, und niemand sieht es.'], // prettier-ignore
          osmose: ['Die Umkehrosmose', 'Eine Pumpe presst Wasser durch eine fast dichte Haut. Nitrat und Uran bleiben zurück und laufen mit einem Teil des Wassers ab.', 'Der Ablauf führt ins Beet, nicht zurück in den Brunnen.', 'Sie einbauen, ohne dass das Labor einen Grund nennt. Sie kostet Strom, Wasser und Mineralien.'], // prettier-ignore
          uv: ['Das UV-Licht', 'Eine Lampe im Edelstahlrohr, das Wasser läuft daran entlang. Ihr Licht zerstört das Erbgut der Keime, sie vermehren sich nicht mehr.', 'Im kleinen Fenster schimmert es blau, und der Zähler läuft.', 'Die Lampe im Sommer ausschalten, um Strom zu sparen. Gerade dann wachsen Keime.'], // prettier-ignore
        },
        MAT = { sieb: 'Rückspülfilter', eisen: P['filter-eisen'].name, fein: P['filter-drei'].name, kohle: 'Aktivkohleblock 10 Zoll', uf: P['filter-uf'].name, osmose: P['filter-osmose'].name, uv: L.includes('uf') ? P['filter-uv-led'].name : P['filter-uv'].name }; // prettier-ignore
      return [
        { id: 'labor', ph: 0, l: 2, min: 30, warten: 240, t: S('Zuerst eine Wasserprobe', 'Das Wasser eine Viertelstunde laufen lassen, dann die Flaschen des Labors randvoll füllen und gekühlt hinbringen. Eisen, Mangan, Nitrat, pH-Wert und Keime sagen, welche Stufen es braucht.', 'Hahn abflammen und den Flaschenrand nicht berühren, sonst findet das Labor die eigenen Keime.', 'Erst kaufen, dann messen. Wer kein Eisen im Wasser hat, spart sich 800 Euro.', ['Laborflaschen', 'Kühltasche', 'Gasbrenner'], [P['labor-keime'].name]) }, // prettier-ignore
        { id: 'wand', ph: 1, l: 3, min: 180, teile: ['Platte'], t: S('Den Boden legen', `Platten in Splitt, ${m(o.w)} breit. Darauf steht man trocken, wenn man die Kerzen wechselt.`, 'Die Platten fallen einen Fingerbreit nach vorn, dort läuft Wasser ab.', 'Den Filter ohne festen Boden aufbauen. Beim Wechseln läuft immer ein Becher voll aus.', ['Gummihammer', WW, 'Handstampfer'], ['Natursteinplatten', 'Splitt']) }, // prettier-ignore
        { id: 'gestell', ph: 2, l: 3, min: 240, teile: ['Pfosten', 'Wandbrett', 'Dachbrett', 'Dachhaut', 'Blende'], t: S(frei ? 'Wand und Dach' : 'Die Rückwand', `Zwei Pfosten, davor Lärchenbretter von unten nach oben${frei ? ', obenauf ein kleines Dach gegen Regen und Sonne' : ''}. An Holz lässt sich jederzeit eine neue Schelle schrauben.`, 'Die Bretter tragen: Ein voller Eisenfilter und das Wasser wiegen zusammen über 80 Kilo.', frei ? 'Klare Filterbecher in die Sonne hängen. Nach drei Wochen sind sie grün von Algen.' : 'An eine Gipswand schrauben. Die Dübel halten das Gewicht nicht.', [AS, WW, 'Akku-Kreissäge'], ['2 Pfosten 8 × 8', 'Lärchenbretter', ...(frei ? ['Bitumenschindeln'] : [])]) }, // prettier-ignore
        { id: 'zulauf', ph: 3, l: 2, min: 60, teile: ['Leitung'], t: S('Zulauf und Haupthahn', 'Das Rohr kommt links aus dem Boden, mit blauem Hebel. Hier sperrt man alles ab. Am tiefsten Punkt gehört ein Hahn zum Leeren.', 'Der Pfeil auf jedem Gehäuse zeigt mit dem Wasser.', 'Eine Umgehung ohne Schild einbauen. Irgendwann trinkt jemand ungefiltertes Wasser.', [ZANGE, DICHT, 'Rohrabschneider'], ['Kupferrohr 15 mm', '2 Kugelhähne']) }, // prettier-ignore
        ...L.map((k, i) => (k === 'uf' && o.stufen === 'klein' ? { id: 'stufe-uf', ph: 3, l: 1, min: 45, teile: [['Stufe', String(i + 1), 3]], t: S(`${i + 1}. Der Keimfilter`, 'Im dritten Becher stecken tausende hohle Fasern, deren Wände Bakterien und Viren aufhalten. Er braucht keinen Strom und hält etwa 30 000 Liter.', 'Der Dichtring sitzt sauber, sonst laufen Keime daran vorbei.', 'Einmal gefrieren lassen. Die Fasern reißen, und niemand sieht es.', [ZANGE], [P['filter-keim'].name]) } : { id: 'stufe-' + k, ph: 3, l: k === 'eisen' ? 3 : 2, min: k === 'eisen' ? 150 : 45, teile: [['Stufe', String(i + 1), k === 'eisen' ? 48 : k === 'uf' ? 12 : 3]], t: S(`${i + 1}. ${TX[k][0]}`, ...TX[k].slice(1), k === 'eisen' ? ['Trichter', 'Eimer', ZANGE] : [k === 'uv' ? 'Baumwollhandschuhe' : 'Filterschlüssel', AS, 'Silikonfett'], [MAT[k]], k === 'uv' ? 'Nie in die brennende Lampe schauen, das Licht verbrennt die Augen. Strom aus, bevor das Rohr geöffnet wird.' : '') })), // prettier-ignore
        { id: 'zapf', ph: 3, l: 2, min: 90, teile: ['Zapfstelle', 'Bord'], t: S('Entkeimen, spülen, probieren', 'Einmal mit Trinkwasser-Desinfektion füllen, zwei Stunden stehen lassen, gründlich spülen. Danach eine zweite Probe aus dem letzten Hahn ins Labor.', 'Kein Hahn und kein Verbinder tropft, der Druck fällt über Nacht nicht.', 'Schon am ersten Abend davon trinken. Erst wenn das Labor keine Keime mehr findet.', ['Eimer', 'Laborflaschen', 'Schraubendreher'], ['Probehahn', 'Schild', 'Desinfektionsmittel für Trinkwasser'], 'Trinkwasser aus dem Brunnen vier Wochen vorher beim Gesundheitsamt anzeigen.') }, // prettier-ignore
      ];
    },
    'vs-tischfilter': () => [
      {
        id: 'platz',
        ph: 0,
        l: 1,
        min: 10,
        t: S(
          'Ein schattiger Platz',
          'Im Schatten und nah an der Küche. In der Sonne wachsen Algen, auch im besten Filter.',
          'Der Boden ist eben.',
          'Ins Fenster stellen, weil er so schön glänzt.',
          [BAND]
        ),
      },
      { id: 'gestell', ph: 1, l: 2, min: 120, teile: ['Bein', 'Zarge'], t: S('Beine und Zarge', 'Vier Beine und vier Bretter auf Gehrung oder stumpf verschrauben, die Schrauben von innen.', 'Beide Diagonalen sind gleich lang.', 'Vier Beine einzeln ablängen. Alle in einem Schnitt sägen, dann kippelt nichts.', ['Feinsäge', AS, 'Winkel'], ['4 Beine 5 × 5', 'Zargenbretter']) }, // prettier-ignore
      { id: 'tischplatte', ph: 2, l: 1, min: 45, teile: ['Tischplatte'], t: S('Die Platte', 'Fünf Bretter mit 4 Millimetern Fuge, damit Wasser abläuft. Ölen, trocknen lassen.', 'Wasser perlt ab und bleibt nicht stehen.', 'Bretter ohne Fuge legen. Nass quellen sie und wölben sich.', [AS, 'Lappen'], ['5 Bretter Lärche', 'Leinöl']) }, // prettier-ignore
      { id: 'filter', ph: 3, l: 1, min: 40, warten: 24, teile: ['Filter', 'Glas'], t: S('Kerzen einsetzen, erste Füllung weggießen', 'Die Keramikkerzen unter Wasser bürsten und mit der Mutter handfest in den oberen Behälter schrauben. Oben auffüllen und zwei Füllungen zum Gießen nehmen.', 'Mit roter Lebensmittelfarbe prüfen: Kommt unten klares Wasser, sitzt alles dicht.', 'Seife an die Kerzen lassen. Sie verstopft die Poren für immer.', ['weiche Bürste'], [P.tischfilter.name]) }, // prettier-ignore
    ],
    'vs-wassertank': () => [
      { id: 'platz', ph: 0, l: 2, min: 20, t: S('Trägt der Boden?', 'Voll wiegt der Tank 320 Kilo auf einem halben Quadratmeter. Am besten quer über drei Balken stellen, dicht an der Wand.', 'Der Boden federt nicht, wenn man daneben springt.', 'Mitten ins Zimmer stellen, wo die Balken am weichsten sind.', [BAND, 'Balkensucher']) }, // prettier-ignore
      { id: 'unterlage', ph: 1, l: 1, min: 20, teile: ['Unterlage'], t: S('Eine Unterlage aus Lärche', 'Eine dicke Platte verteilt die Last und hält den Tank trocken, falls es einmal tropft.', 'Sie liegt waagerecht und satt auf.', 'Den Tank auf Teppich stellen. Darunter schimmelt es unbemerkt.', [WW, AS], ['Lärchenbohlen']) }, // prettier-ignore
      { id: 'tank', ph: 2, l: 2, min: 30, teile: ['Tank'], t: S('Tank auswischen und stellen', 'Leer ist er leicht. Innen mit warmem Wasser auswischen, die flache Seite an die Wand.', 'Der Deckel lässt sich oben noch ganz öffnen.', 'Den Tank hell in die Sonne stellen. Licht macht Wasser grün.', ['Schwamm', 'Eimer'], [P['tank-300'].name]) }, // prettier-ignore
      { id: 'anschluss', ph: 3, l: 2, min: 60, teile: ['Anschluss'], t: S('Zulauf, Ablauf, Überlauf', 'Oben kommt das Wasser herein, unten geht es zur Pumpe. Der graue Schlauch ist der Überlauf und führt nach draußen, mit einem Netz gegen Mücken.', 'Randvoll füllen: Es läuft durch den Überlauf und nirgends sonst.', 'Den Überlauf weglassen. Bleibt das Zulaufventil hängen, steht das Zimmer unter Wasser.', [ZANGE, DICHT], ['Kugelhahn', 'Klemmverbinder', 'Schlauch']) }, // prettier-ignore
    ],
    'vs-erdtank': o => {
      const q = P[o.produkt].w,
        [l, b, h] = q.m,
        tief = 0.8 + h + 0.12,
        v = (l + 0.9) * (b + 0.9) * tief;
      return [
        { id: 'grube', ph: 0, l: 3, min: 90 + v * 25, grab: Math.min(v, 2.5), t: S('Die Grube ausheben', `${m(l + 0.9)} lang, ${m(b + 0.9)} breit und ${m(tief)} tief, das sind ${de(v)} Kubikmeter. Dafür einen Minibagger für einen Tag leihen. Den Mutterboden getrennt lagern.`, 'Steht unten Wasser, ist der Platz falsch: Der leere Tank schwimmt auf.', 'Die Wände senkrecht lassen. Ab 1,25 m Tiefe müssen sie schräg sein oder gestützt werden.', ['Minibagger', SPATEN, BAND], [], 'Nie allein in eine tiefe Grube steigen. Erdreich rutscht ohne Vorwarnung.') }, // prettier-ignore
        { id: 'tank', ph: 2, l: 4, min: 120, teile: [['Tank', null, q.kg]], t: S('Kiesbett und Tank', `Zwölf Zentimeter Kies einfüllen und abziehen (nicht gezeichnet). Der Tank wiegt leer ${q.kg} Kilo: zu viert an Gurten hinablassen.`, 'Die Wasserwaage liegt längs und quer gerade, der Dom sitzt mittig.', 'Spitze Steine unter dem Tank lassen. Voll drückt er mit Tonnen darauf.', ['Hebegurte', WW, 'Rechen'], [P[o.produkt].name, 'Kies 8/16']) }, // prettier-ignore
        { id: 'fuellen', ph: 2, l: 3, min: 240, teile: ['Dom', 'Leitung'], t: S('Rohre anschließen, Lage für Lage verfüllen', 'Auf einer Seite kommt das Wasser an, gegenüber geht es ab, beide Rohre frostfrei tief. Immer im Wechsel: 30 Zentimeter Wasser in den Tank, 30 Zentimeter Kies und Erde außen herum.', 'Der Tank behält seine Form, nichts beult sich ein.', 'Mit dem Stampfer dicht an die Wand gehen. Von Hand verdichten, eine Schuhbreite Abstand halten.', ['Schaufel', 'Handstampfer', 'Rohrsäge'], ['Rohr DN 100', 'PE-Rohr 32 mm']) }, // prettier-ignore
        { id: 'deckel', ph: 3, l: 2, min: 60, zu: true, teile: ['Deckel', 'Lüfter', 'Randstein'], t: S('Deckel, Lüfter, Rasen', 'Den Deckel auflegen und verschrauben. Daneben ragt das Lüftungsrohr heraus, mit feinem Netz. Mutterboden darüber, Rasen säen, ein paar Feldsteine als Kranz.', 'Der Deckel ist mit einem Werkzeug gesichert, das kein Kind in der Hand hat.', 'Mit dem Auto darüberfahren. Dafür gibt es andere Deckel und Tanks.', ['Inbusschlüssel', 'Rechen'], ['Lüftungsrohr DN 75', 'Rasensaat'], 'Ein Tank im Garten ist für Kinder lebensgefährlich. Der Deckel bleibt immer zu.') }, // prettier-ignore
      ];
    },
    'vs-kanister': o => [
      { id: 'platz', ph: 0, l: 1, min: 10, t: S('Kühl und dunkel', 'Ein Platz im Schatten, drinnen oder unter dem Dach, nah am Herd. Licht und Wärme lassen Algen und Keime wachsen.', 'Der Weg vom Auto ist kurz: Ein voller Kanister wiegt 21 Kilo.', 'Neben Benzin oder Lack abstellen. Kunststoff nimmt den Geruch an.', [BAND]) }, // prettier-ignore
      { id: 'gestell', ph: 1, l: 2, min: 75, teile: ['Bein', 'Zarge'], t: S('Ein kleines Gestell', 'Vier Beine, vier Bretter dazwischen, von innen verschraubt.', 'Es wackelt nicht, wenn man sich darauf stützt.', 'Zu zart bauen. Zwei volle Kanister wiegen über 40 Kilo.', ['Säge', AS, WW], ['4 Beine 5 × 5', 'Lärchenbretter']) }, // prettier-ignore
      { id: 'bretter', ph: 1, l: 1, min: 30, teile: ['Regalbrett'], t: S('Zwei Bretter hoch', 'Oben stehen die vollen auf 80 Zentimetern, so passt ein Topf unter den Hahn. Unten warten die leeren.', 'Zwischen den Brettern bleibt ein Spalt, Tropfen laufen ab.', 'Das obere Brett tiefer setzen. Dann bückt man sich für jedes Glas.', [AS], ['Lärchenbretter']) }, // prettier-ignore
      { id: 'kanister', ph: 2, l: 1, min: 25, teile: ['Kanister', 'Glas'], t: S('Ausspülen, füllen, beschriften', 'Beim ersten Mal mit heißem Wasser und einem Schuss Essig schwenken, leeren, zweimal spülen. Zu Hause am Küchenhahn füllen, randvoll ohne Luft.', `Das Datum steht mit Kreide darauf. ${+o.zahl === 4 ? '80' : '40'} Liter sind da.`, 'Reste vom letzten Wochenende trinken. Damit lieber gießen.', ['Flaschenbürste', 'Trichter'], [P['kanister-20'].name]) }, // prettier-ignore
    ],
    'vs-regentank': o =>
      o.bauart === 'gitter'
        ? [
            { id: 'platz', ph: 0, l: 2, min: 60, grab: 0.12, t: S('Ein Platz, der eine Tonne trägt', 'Voll wiegt er so viel wie ein kleines Auto. Die Grasnarbe abheben und 10 Zentimeter Schotter feststampfen (nicht gezeichnet).', 'Die Fläche ist waagerecht und federt nicht.', 'Auf lockere Erde stellen. Nach dem ersten Gewitter steht er schief.', [SPATEN, 'Handstampfer', WW], ['Schotter']) }, // prettier-ignore
            { id: 'sockel', ph: 1, l: 2, min: 30, teile: ['Sockelstein'], t: S('Sechs Betonsteine', 'Sie heben die Palette vom Boden, damit sie nicht fault und eine Kanne unter den Hahn passt.', 'Eine lange Latte liegt auf allen sechs Steinen auf.', 'Vier Steine nehmen. Die Palette biegt sich in der Mitte durch.', [WW, 'Gummihammer'], ['6 Betonsteine']) }, // prettier-ignore
            { id: 'tank', ph: 2, l: 3, min: 45, teile: [['Palette', null, 18], ['Tank', null, 20], ['Gitter', null, 24]], t: S('Behälter prüfen und aufstellen', 'Auf dem Schild am Gitter steht, was darin war. Nur Lebensmittel nehmen, etwa Sirup oder Glukose. Leer tragen ihn drei Leute.', 'Er riecht nach nichts, der Deckel schließt.', 'Einen nehmen, in dem Reiniger oder Spritzmittel war. Das bekommt man nie heraus.', ['Handschuhe', WW], [P.ibc.name]) }, // prettier-ignore
            { id: 'huelle', ph: 2, l: 2, min: 20, teile: ['Hülle'], t: S('Eine dunkle Hülle', 'Im hellen Behälter wird das Wasser in zwei Wochen grün. Die Hülle hält das Licht draußen und den Kunststoff jung.', 'Der Deckel bleibt zugänglich.', 'Schwarz anstreichen. Auf diesem Kunststoff hält keine Farbe.', ['Kabelbinder'], ['Lichtdichte Hülle']) }, // prettier-ignore
            { id: 'zulauf', ph: 3, l: 2, min: 60, teile: ['Rohrhalter', 'Zulauf'], t: S('Den Regendieb einsetzen', 'Das Fallrohr knapp über dem Behälter durchsägen und den Sammler einschieben. Ist der Behälter voll, läuft der Regen von selbst weiter nach unten.', 'Beim nächsten Regen: Es läuft innen, nicht an der Wand.', 'Im Winter offen lassen. Eis drückt den Behälter auf.', ['Metallsäge', 'Lochsäge 32 mm', WW], [P.regendieb.name]) }, // prettier-ignore
            { id: 'hahn', ph: 3, l: 1, min: 25, zu: true, teile: ['Hahn', 'Gießkanne'], t: S('Hahn und Schild', 'Der große Auslauf hat ein eigenes Gewinde. Ein Zwischenstück bringt es auf den Gartenhahn.', 'Der rote Hebel steht offen, dicht macht der Messinghahn.', 'Das Gewinde schätzen. Es heißt S60 × 6, mit dieser Zahl findet man das richtige Stück.', [DICHT], ['Auslaufhahn', 'Schild „Kein Trinkwasser“']) }, // prettier-ignore
          ]
        : [
            { id: 'platz', ph: 0, l: 2, min: 40, grab: 0.08, t: S('Unter das Fallrohr', `Voll wiegt der Speicher ${de(((o.w - 0.1) * (o.d - 0.11) * (o.h - 0.42) + 0.06) * 1000)} Kilo. Die Grasnarbe abheben, 10 Zentimeter Schotter feststampfen (nicht gezeichnet).`, 'Der Überlauf führt zurück ins Fallrohr, nicht an die Hauswand.', 'Auf Rasen stellen. Nach dem ersten Gewitter lehnt er am Haus.', [SPATEN, 'Handstampfer', WW], ['Schotter 0–32']) }, // prettier-ignore
            { id: 'podest', ph: 1, l: 2, min: 60, teile: ['Sockelstein', 'Bohle'], t: S('Ein Podest für die Gießkanne', 'Drei Betonsteine und drei Bohlen heben den Tank um 34 Zentimeter. So passt die Kanne unter den Hahn.', 'Alles liegt waagerecht, längs und quer.', 'Höher bauen, damit mehr Druck kommt. Ein Meter bringt nur 0,1 bar, und ein voller Tank kippt.', [WW, 'Gummihammer'], ['3 Betonsteine', '3 Bohlen']) }, // prettier-ignore
            { id: 'tank', ph: 2, l: 2, min: 30, teile: ['Tank'], t: S('Den Tank aufstellen', 'Mittig auf die Bohlen setzen, die Öffnung für den Hahn nach vorn.', 'Er steht auf ganzer Fläche auf.', 'Einen durchsichtigen Tank ohne Verkleidung nehmen. Das Wasser wird grün wie ein Teich.', [WW], ['Regenspeicher']) }, // prettier-ignore
            { id: 'latten', ph: 2, l: 2, min: 120, teile: ['Verkleidung'], t: S('Ein Kleid aus Lärchenlatten', 'Zwei Querhölzer vorn, darauf senkrechte Latten mit einem Fingerbreit Luft. Am Hahn bleibt eine Lücke.', 'Die Latten enden zwei Fingerbreit über dem Boden, dann faulen sie nicht.', 'In den Tank schrauben. Die Latten halten sich an den eigenen Querhölzern.', [AS, 'Kappsäge', 'Abstandsklotz'], ['Lärchenlatten 5,5 × 2,2', 'rund 80 Edelstahlschrauben 4 × 45']) }, // prettier-ignore
            { id: 'fallrohr', ph: 3, l: 2, min: 60, teile: ['Rohrhalter', 'Fallrohr'], t: S('Den Regendieb einsetzen', 'Das Fallrohr auf Höhe des Tanks durchsägen, ein Stück herausnehmen und den Sammler einschieben. Sein Sieb wirft Laub weiter nach unten. Ist der Tank voll, läuft der Regen von selbst im Fallrohr weiter.', 'Er sitzt eine Handbreit unter dem Tankrand, sonst läuft der Tank über.', 'Ihn im Winter offen lassen. Vor dem Frost auf „Winter“ drehen und den Tank leeren.', ['Metallsäge', 'Feile', BAND], [P.regendieb.name]) }, // prettier-ignore
            { id: 'hahn', ph: 3, l: 1, min: 30, zu: true, teile: ['Hahn', 'Gießkanne'], t: S('Hahn und Schild', 'Den Messinghahn mit Dichtband einschrauben, handfest und eine halbe Drehung dazu. Das Schild sagt Besuchern: nicht trinken.', 'Zehn Liter einfüllen: Unter dem Hahn bleibt es trocken.', 'Regenwasser vom Dach trinken. Vogelkot und Dachpappe sind darin.', ['Schraubenschlüssel', DICHT], ['Wasserhahn', 'Schild „Kein Trinkwasser“', 'Gießkanne']) }, // prettier-ignore
          ],
    'vs-warmwasser': o => {
      const a = VSWBAU.warmArt(o),
        platte = { id: 'platte', ph: 1, l: 2, min: 60, teile: ['Platte'], t: S('Eine Steinplatte als Boden', 'Sie trägt das Gewicht und kann weder brennen noch faulen.', 'Sie liegt waagerecht und wackelt an keiner Ecke.', 'Direkt auf Dielen stellen, auch nicht „nur zum Probieren“.', ['Gummihammer', WW], ['Natursteinplatten']) }; // prettier-ignore
      if (a === 'ofen')
        return [
          { id: 'platz', ph: 0, l: 2, min: 30, t: S('Abstand zum Holz', 'Bis zur nächsten Holzwand bleiben 80 Zentimeter, vor der Ofentür ein ganzer Meter. Über dem Rohr ist freier Himmel, kein Ast.', 'Funken fliegen vom Haus weg, nicht darauf zu.', 'In einen Schuppen stellen und das Rohr durch die Bretterwand führen.', [BAND], [], 'Soll der Ofen in ein Gebäude, vorher mit dem Bezirksschornsteinfeger sprechen.') }, // prettier-ignore
          platte,
          { id: 'ofen', ph: 2, l: 2, min: 60, teile: ['Unterofen', ['Kessel', null, 34]], t: S('Feuerraum und Kessel', 'Der schwere Unterofen kommt zuerst, darauf der Kessel. Sein Rauchrohr läuft mitten durch das Wasser, so geht wenig Wärme verloren.', 'Der Kessel sitzt rundum im Falz, mit einem Streifen Ofenkitt.', 'Anheizen, bevor Wasser drin ist. Der leere Kessel glüht aus und ist verdorben.', [WW, 'Schraubenschlüssel', 'Kartuschenpresse'], [P[o.produkt].name, 'Ofenkitt']) }, // prettier-ignore
          { id: 'rauchrohr', ph: 2, l: 2, min: 45, teile: ['Rauchrohr'], t: S('Das Rauchrohr', 'Zwei Stücke ineinanderstecken, obenauf eine Haube gegen Regen. Je länger das Rohr, desto besser zieht es.', 'Ein brennendes Stück Zeitung in der Ofentür: Der Rauch zieht nach innen.', 'Das Rohr nur einen Meter hoch bauen. Dann beißt der Rauch beim Duschen in den Augen.', ['Leiter', 'Schraubendreher'], ['1,5 m Ofenrohr 120 mm', 'Regenhaube']) }, // prettier-ignore
          { id: 'wasser', ph: 3, l: 2, min: 90, teile: ['Armatur', 'Holzkorb'], t: S('Kalt hinein, heiß heraus', 'Unten kommt kaltes Wasser an, oben geht heißes ab. Dazwischen gehört ein Sicherheitsventil, denn Wasser dehnt sich beim Heizen aus. Ein Mischer an der Dusche begrenzt auf 38 Grad.', 'Mit drei Kilo trockenem Holz sind 100 Liter nach etwa einer Dreiviertelstunde heiß.', 'Den Ablauf des Sicherheitsventils verschließen, weil es tropft. Beim Heizen muss es tropfen.', [ZANGE, DICHT], ['Sicherheitsventil 6 bar', 'Mischautomat', 'Kupferrohr'], 'Aus dem Kessel kommt kochend heißes Wasser. Kinder nie allein am Ofen lassen.') }, // prettier-ignore
        ];
      if (a === 'elektro')
        return [
          { id: 'platz', ph: 0, l: 2, min: 20, t: S('Reicht der Strom?', 'Der Boiler zieht 2 000 Watt. Das schafft nur eine große Powerstation, und 15 Liter kosten eine halbe Kilowattstunde.', 'Auf dem Typenschild der Powerstation steht mehr als 2 000 Watt Dauerleistung.', 'Boiler und Kreissäge gleichzeitig laufen lassen.', [BAND, 'Datenblatt der Powerstation']) }, // prettier-ignore
          platte,
          { id: 'boiler', ph: 2, l: 2, min: 90, teile: ['Brett', ['Kessel', null, 11]], t: S('Rückwand und Boiler', 'Bretter an zwei Pfosten, daran zwei kräftige Schrauben in Kopfhöhe. Voll wiegt der Boiler 26 Kilo.', 'Er hängt gerade und lässt sich nicht aushebeln.', 'Mit kurzen Dübeln in Gipskarton hängen.', [AS, WW, 'Bohrer 8 mm'], [P[o.produkt].name, 'Lärchenbretter']) }, // prettier-ignore
          { id: 'wasser', ph: 3, l: 2, min: 60, teile: ['Armatur'], t: S('Rohre, Ventil, Stecker', 'Blau ist kalt, Rot ist warm. Erst füllen, bis am Hahn Wasser kommt, dann erst den Stecker hinein.', 'Unter 60 Grad nur kurz einstellen, sonst fühlen sich Legionellen wohl.', 'Ohne Wasser einschalten. Der Heizstab brennt in einer Minute durch.', [ZANGE, DICHT], ['Sicherheitsventil', 'Kupferrohr 15 mm'], 'Die Steckdose in der Nähe von Wasser setzt eine Elektrofachkraft, mit Fehlerstromschutz.') }, // prettier-ignore
        ];
      return [
        { id: 'platz', ph: 0, l: 2, min: 30, t: S('Höher als der Ofen', 'Steht der Speicher höher als der Ofen, steigt das heiße Wasser von selbst hinauf, ohne Pumpe. Sonst braucht es eine kleine Umwälzpumpe.', 'Beide Rohre steigen stetig an, ohne Buckel.', 'Den Speicher in den kalten Schuppen stellen. Dort verliert er über Nacht die Hälfte.', [BAND, 'Schlauchwaage']) }, // prettier-ignore
        platte,
        { id: 'speicher', ph: 2, l: 2, min: 45, teile: [['Kessel', null, 46]], t: S('Den Speicher aufstellen', 'Innen liegt eine Rohrschlange, durch sie fließt das Ofenwasser. Es vermischt sich nie mit dem Duschwasser.', 'Vor dem runden Flansch bleibt ein halber Meter frei, dort reinigt man ihn.', 'Die Dämmung beim Tragen einreißen. Durch jeden Riss geht Wärme.', [WW, 'Sackkarre'], [P[o.produkt].name]) }, // prettier-ignore
        { id: 'rohre', ph: 3, l: 2, min: 240, teile: ['Armatur'], t: S('Vier Rohre und ein Ausdehnungsgefäß', 'Rechts die beiden vom Ofen, links kalt hinein und warm hinaus. Das rote Gefäß nimmt auf, was das Wasser beim Heizen größer wird. Alle warmen Rohre dämmen.', 'Beim ersten Feuer mit der Hand prüfen: Das obere Rohr wird zuerst heiß.', 'Ein Absperrventil zwischen Ofen und Sicherheitsventil setzen. Es darf nie eins dazwischen sein.', [ZANGE, 'Rohrbiegezange', DICHT], ['6 m Kupferrohr 15 mm', 'Dämmschalen', 'Sicherheitsventil', 'Mischautomat'], 'Ein Ofen mit Wassertasche kann Dampf machen. Anschluss und Sicherheitsventil prüft ein Heizungsbauer.') }, // prettier-ignore
      ];
    },
    'vs-dusche': o => {
      const kab = o.bauart === 'kabine';
      return [
        { id: 'platz', ph: 0, l: 2, min: 60, grab: 0.12, t: S(kab ? 'Nah am warmen Wasser' : 'Der sonnigste Platz', o.bauart === 'sack' ? 'Am besten dort, wo der Sack den ganzen Vormittag in der Sonne liegen kann. Den Boden 15 Zentimeter tief ausheben.' : kab ? 'Je kürzer das warme Rohr, desto schneller kommt es warm. Den Boden 15 Zentimeter tief ausheben.' : 'Die schwarze Säule braucht Sonne von zehn bis fünf. Den Boden 15 Zentimeter tief ausheben.', 'Das Wasser läuft vom Haus weg.', 'Unter den Walnussbaum stellen. Im Schatten bleibt das Wasser kalt, und Wurzeln mögen keine Seife.', [SPATEN, BAND]) }, // prettier-ignore
        { id: 'rost', ph: 1, l: 2, min: 120, zu: true, teile: ['Kiesbett', 'Lagerholz', 'Rostlatte'], t: S('Kies und Rost', 'Kies einfüllen, darauf drei Lagerhölzer und Latten mit einem Zentimeter Abstand. Darunter gehört ein Ablauf zum Schilfbeet (nicht gezeichnet).', 'Barfuß prüfen: kein Splitter, keine Kante.', 'Die Latten längs zur Tür legen. Quer rutscht man weniger.', [AS, WW, 'Schleifpapier'], ['Kies 16/32', 'Lärchenlatten 8 × 2,4']) }, // prettier-ignore
        ...(o.bauart === 'sack'
          ? [
              { id: 'pfosten', ph: 2, l: 2, min: 60, teile: ['Pfosten'], t: S('Ein Pfosten mit Arm', 'Den Pfosten 60 Zentimeter tief einstampfen (nicht gezeichnet), oben ein Arm mit Strebe. Zwanzig Liter hängen daran.', 'Er steht im Lot, auch mit vollem Sack.', 'Den Sack an einen Ast hängen. Der Ast gibt nach, und man duscht im Knien.', [SPATEN, AS, WW], ['Pfosten 9 × 9', 'Arm und Strebe 7 × 7']) }, // prettier-ignore
              { id: 'sack', ph: 3, l: 1, min: 15, teile: ['Duschsack'], t: S('Füllen, wärmen, aufhängen', 'Morgens füllen und mit der schwarzen Seite nach oben in die Sonne legen. Nach drei bis vier Stunden ist das Wasser warm. Erst dann aufhängen.', 'Mit der Hand prüfen: In der Mittagssonne wird es über 45 Grad heiß.', 'Den vollen Sack allein über Kopf heben. Er wiegt 20 Kilo, zu zweit geht es leicht.', ['Trittleiter'], [P.duschsack.name]) }, // prettier-ignore
            ]
          : kab
            ? [
                { id: 'pfosten', ph: 2, l: 3, min: 120, teile: ['Pfosten'], t: S('Vier Pfosten', 'Hinten länger als vorn, so hat das Dach Gefälle. In Pfostenschuhe stellen (nicht gezeichnet).', 'Lotrecht nach beiden Seiten, oben auf einer Linie.', 'Pfosten direkt in den Kies stellen. Sie faulen von unten.', [WW, AS, 'Schnur'], ['4 Pfosten 9 × 9', '4 Pfostenschuhe']) }, // prettier-ignore
                { id: 'wand', ph: 2, l: 2, min: 180, teile: ['Lamelle'], t: S('Wände mit Luft dazwischen', 'Waagerechte Bretter mit zwei Zentimetern Abstand auf drei Seiten. Links bleibt es oben offen, dort schaut man in den Garten.', 'Von außen sieht man nur Holz, von innen den Himmel.', 'Die Wände dicht schließen. Ohne Zug wird es schwarz vor Schimmel.', [AS, 'Abstandsklotz 2 cm', WW], ['Lärchenbretter 11 × 2,4', 'Edelstahlschrauben']) }, // prettier-ignore
                { id: 'dach', ph: 2, l: 2, min: 90, teile: ['Rähm', 'Dach'], t: S('Ein kleines Blechdach', 'Zwei schräge Hölzer von hinten nach vorn, darauf das Blech. Es hält Laub und Regen ab.', 'Vorn steht es 20 Zentimeter über.', 'Das Blech nach hinten fallen lassen. Dann läuft der Regen an die Leitung.', [AS, 'Blechschere', 'Leiter'], ['2 Hölzer 8 × 6', 'Stehfalzblech']) }, // prettier-ignore
                { id: 'armatur', ph: 3, l: 2, min: 120, teile: ['Armatur', 'Kleinkram'], t: S('Kupferrohre und Mischer', 'Links warm, rechts kalt, wie im Bad. Am tiefsten Punkt sitzt je ein kleiner Hahn zum Leeren vor dem Winter. Handtuchhaken nicht vergessen.', 'Der Mischer steht auf 38 Grad, bevor jemand darunter steht.', 'Rohre hinter die Bretter legen. Wo man sie nicht sieht, vergisst man sie im Herbst, und sie platzen.', [ZANGE, 'Rohrabschneider', AS], ['Duscharmatur', '4 m Kupferrohr 15 mm', 'Rohrschellen']) }, // prettier-ignore
              ]
            : [
                { id: 'saeule', ph: 2, l: 2, min: 60, teile: ['Säule'], t: S('Die Säule aufstellen', 'Die Bodenplatte mit vier Schrauben auf den Lagerhölzern befestigen. Voll wiegt die Säule über 50 Kilo.', 'Sie steht im Lot, auch wenn man sich daran festhält.', 'Nur in die Latten schrauben. Sie reißen beim ersten Sturm heraus.', [AS, WW], [P.solardusche.name, '4 Schrauben M10']) }, // prettier-ignore
                { id: 'armatur', ph: 3, l: 1, min: 45, teile: ['Armatur'], t: S('Schlauch dran, Sonne an', 'Den Gartenschlauch unten anstecken und den Hebel öffnen, bis Wasser aus dem Kopf kommt. Nach zwei Stunden Sonne ist es warm.', 'Vorsichtig mischen: Mittags sind 60 Grad möglich.', 'Den Schlauch unter Druck angesteckt lassen, wenn niemand da ist.', ['Schraubendreher'], ['Schlauchkupplung'], 'Zuerst immer Kalt öffnen und mit der Hand prüfen, das Wasser kann verbrühen.') }, // prettier-ignore
              ]),
      ];
    },
    'vs-spuele': o => [
      { id: 'platz', ph: 0, l: 2, min: 30, t: S('Zwischen Beet und Küche', `${m(o.w)} breit, davor ein Meter Platz. Am schönsten dort, wo man beim Spülen in den Garten schaut.`, 'Der Boden ist fest, Gras wird hier zu Matsch.', 'Weit weg von der Küche bauen. Dann spült doch jeder drinnen.', [BAND, SPATEN]) }, // prettier-ignore
      { id: 'gestell', ph: 1, l: 2, min: 180, teile: ['Bein', 'Riegel'], t: S('Das Gestell', 'Vier Beine, die hinteren gehen als Halter der Rückwand nach oben durch. Oben und unten verbinden Riegel sie zu einem steifen Rahmen.', 'Die Platte liegt später auf 90 Zentimetern, Ellenbogenhöhe minus eine Handbreit.', 'Nur oben verbinden. Dann schwankt der Tisch, sobald jemand Teig knetet.', ['Akku-Kreissäge', AS, WW], ['Kanthölzer 7 × 7', 'Riegel 7 × 4']) }, // prettier-ignore
      { id: 'platte', ph: 2, l: 2, min: 150, teile: ['Ablage', 'Arbeitsplatte', 'Rückwand'], t: S('Platte, Ablage, Rückwand', 'Eichenbohlen mit dem Ausschnitt für das Becken, unten Latten für Kisten. Die Platte dreimal ölen, auch die Schnittkanten.', 'Der Ausschnitt ist ringsum einen Zentimeter kleiner als der Rand des Beckens.', 'Die Eiche mit gewöhnlichen Schrauben befestigen. Gerbsäure macht um Eisen schwarze Flecken.', ['Stichsäge', AS, 'Schleifpapier'], ['Eichenbohlen 4 cm', 'Lärchenbretter', 'Edelstahlschrauben', 'Hartöl']) }, // prettier-ignore
      { id: 'becken', ph: 3, l: 2, min: 60, teile: ['Becken', 'Armatur'], t: S('Becken und Armatur einsetzen', 'Silikon unter den Rand, das Becken eindrücken und von unten festklammern. Die Armatur sitzt dahinter auf der Platte.', 'Das Wasser läuft zum Abfluss und bleibt nirgends stehen.', 'Überschüssiges Silikon antrocknen lassen. Gleich mit Spülmittel und Finger abziehen.', ['Kartuschenpresse', 'Standhahnschlüssel'], ['Edelstahlbecken', 'Standarmatur', 'Silikon']) }, // prettier-ignore
      { id: 'abfluss', ph: 3, l: 1, min: 45, teile: ['Abfluss'], t: S('Siphon und Rohre', 'Der Bogen unter dem Becken bleibt voll Wasser und sperrt den Geruch aus dem Schilfbeet ab. Unten geht das Rohr mit zwei Zentimetern Gefälle je Meter weg.', 'Becken füllen und auf einmal ablaufen lassen: Alles bleibt trocken.', 'Fett ins Becken gießen. Es verstopft Rohr und Schilfbeet, mit Papier auswischen.', ['Rohrsäge', 'Eimer'], ['Geruchsverschluss DN 40', 'Kupferrohr 15 mm']) }, // prettier-ignore
      { id: 'geschirr', ph: 3, l: 1, min: 20, teile: ['Geschirr'], t: S('Einziehen', 'Kellen an die Stange, Teller ins Gestell, eine Kiste mit Gemüse darunter.', 'Alles ist mit einem Griff da.', 'Holzbrett und Messer über Nacht nass liegen lassen.', ['Schraubendreher'], ['Hakenstange', 'Holzkiste']) }, // prettier-ignore
    ],
    'vs-toilette': o => {
      const selbst = o.produkt === 'trenneinsatz',
        kasten = { id: 'kasten', ph: 1, l: 1, min: 150, teile: ['Sitzkasten'], t: S('Eine Bank mit Loch', 'Lärchenbretter, 58 Zentimeter breit und 42 hoch, so hoch wie ein Stuhl. Oben bleibt eine Öffnung für den Einsatz. Die Rückwand nur mit zwei Schrauben, dort holt man die Behälter heraus.', 'Probesitzen, bevor alles fest ist.', 'Das Holz roh lassen. Zweimal ölen, dann lässt es sich abwischen.', ['Akku-Kreissäge', 'Stichsäge', AS], ['Lärchenbretter']) }, // prettier-ignore
        einsatz = { id: 'einsatz', ph: 2, l: 1, min: 45, teile: ['Einsatz', 'Streueimer'], t: S('Einsatz, Eimer, Kanister', 'Den weißen Einsatz einlegen, Brille und Deckel darauf. Vorn führt ein Schlauch in einen Kanister mit zehn Litern, hinten steht ein Eimer mit kompostierbarem Beutel. Nach jedem Mal eine Schaufel Sägespäne.', 'Ein Glas Wasser vorn hinein: Es landet im Kanister, der Eimer bleibt trocken.', 'Im Stehen benutzen. Dann mischt sich alles, und es riecht.', [AS, 'Cuttermesser'], [P.trenneinsatz.name, 'Kanister 10 l', 'Eimer mit Deckel', 'Sägespäne']) }; // prettier-ignore
      if (o.huette === 'ohne')
        return [
          { id: 'platz', ph: 0, l: 1, min: 20, t: S('Ein Raum mit Fenster', 'Ein Quadratmeter im Waschhaus oder Schuppen genügt. Wichtig ist Luft: ein Fenster, das offen steht, oder ein Rohr nach draußen.', 'Davor bleiben 60 Zentimeter für die Knie.', 'Die dunkelste Ecke nehmen. Eine Toilette mit Licht bleibt sauber.', [BAND]) }, // prettier-ignore
          ...(selbst
            ? [kasten, einsatz]
            : [
                { id: 'toilette', ph: 1, l: 2, min: 30, teile: ['Toilette'], t: S('Aufstellen und festschrauben', 'Die Toilette mit vier Schrauben am Boden befestigen. Der Anschluss für das Flüssige zeigt zum Kanister.', 'Sie kippelt nicht, auch wenn man sich seitlich abstützt.', 'Nur hinstellen. Beim ersten Kind liegt sie auf der Seite.', [AS, WW], [P.trenntoilette.name]) }, // prettier-ignore
                { id: 'luefter', ph: 2, l: 2, min: 90, teile: ['Lüfter', 'Streueimer'], t: S('Rohr nach draußen', 'Das Lüftungsrohr führt durch die Wand ins Freie, der Lüfter läuft immer. Er braucht so viel Strom wie ein Nachtlicht.', 'Der Rauch eines Streichholzes zieht in die Toilette hinein.', 'Das Rohr unter dem Fenster enden lassen.', ['Lochsäge 80 mm', AS], ['Lüftungsrohr DN 75']) }, // prettier-ignore
              ]),
          { id: 'probe', ph: 2, l: 1, min: 15, t: S('Leeren üben', 'Der Kanister ist zu zweit nach drei bis vier Tagen voll, der Beutel nach einer Woche. Flüssiges mit der achtfachen Menge Wasser verdünnt an Hecken gießen, Festes zwei Jahre kompostieren.', 'Der Weg zum Kompost ist kurz und trocken.', 'Den Kompost ins Gemüsebeet geben. Er gehört unter Bäume und Hecken.', ['Handschuhe']) }, // prettier-ignore
        ];
      return [
        { id: 'platz', ph: 0, l: 2, min: 40, grab: 0.1, t: S('Weit genug weg', `Mindestens zehn Meter vom Brunnen, lieber zwanzig, und nicht vor dem Küchenfenster. Der Platz misst ${m(o.w)} mal ${m(o.d)}.`, 'Der Wind kommt meist aus Westen und trägt nichts zur Terrasse.', 'Eine Grube graben. Die ist verboten und verdirbt den Brunnen.', [BAND, SPATEN]) }, // prettier-ignore
        { id: 'boden', ph: 1, l: 2, min: 150, zu: true, teile: ['Fundament', 'Lagerholz', 'Diele'], t: S('Platten, Balken, Dielen', 'Sechs Gehwegplatten im Kiesbett, darauf drei Balken, darauf die Dielen. Unter dem Boden streicht Luft durch.', 'Über beide Ecken gemessen ist es gleich lang.', 'Die Balken auf die Erde legen.', [WW, AS, 'Akku-Kreissäge'], ['6 Gehwegplatten', '3 Balken 7 × 8', 'Dielen 27 mm']) }, // prettier-ignore
        { id: 'rahmen', ph: 2, l: 3, min: 180, teile: ['Pfosten', 'Rähm'], t: S('Vier Pfosten, zwei Rähme', 'Vorn höher als hinten, so fällt das Dach nach hinten ab. Oben verbinden die Rähme je zwei Pfosten.', 'Alle Pfosten stehen im Lot, eine schräge Latte hält sie vorläufig.', 'Ohne Hilfslatte weiterbauen. Ein Windstoß, und alles liegt.', [WW, AS, 'Schraubzwingen'], ['4 Pfosten 7 × 7', '2 Rähme 7 × 8']) }, // prettier-ignore
        { id: 'schalung', ph: 2, l: 2, min: 240, teile: ['Wandbrett'], t: S('Bretter senkrecht', 'Regen läuft an senkrechten Brettern ab. Oben unter dem Dach bleibt ein Spalt, dort zieht frische Luft herein.', 'Unten bleibt eine Handbreit Abstand zum Boden.', 'Zwei Schrauben nebeneinander in breite Bretter setzen. Sie reißen, wenn sie schwinden.', [AS, 'Stichsäge', WW], ['Lärchenbretter 12 × 2,2']) }, // prettier-ignore
        { id: 'dach', ph: 2, l: 2, min: 180, teile: ['Sparren', 'Dachschalung', 'Deckung', 'Blende'], t: S('Das Dach', 'Drei Sparren, Bretter darauf, dann Schindeln von unten nach oben.', 'Vorn steht das Dach 30 Zentimeter über, die Tür bleibt trocken.', 'Das Loch für das Lüftungsrohr vergessen und später durch die Schindeln bohren. Hier geht es außen vorbei.', ['Hammer', 'Cuttermesser', 'Leiter'], ['3 Sparren 6 × 8', 'Rauspund', 'Bitumenschindeln']) }, // prettier-ignore
        { id: 'tuer', ph: 3, l: 2, min: 120, teile: ['Tür'], t: S('Eine Brettertür mit Herz', 'Fünf Bretter, zwei Querhölzer und eine Strebe, die vom unteren Band schräg nach oben führt. Das Herz mit Lochsäge und Stichsäge ausschneiden, es ist Fenster und Zeichen zugleich.', 'Sie geht nach außen auf und fällt nicht von selbst zu.', 'Die Strebe andersherum setzen. Dann hängt die Tür nach einem Jahr.', ['Stichsäge', AS, 'Lochsäge 60 mm'], ['Bretter', '2 Ladenbänder', 'Riegel']) }, // prettier-ignore
        selbst
        ? Object.assign({}, einsatz, { ph: 3, min: 180, l: 2, teile: ['Sitzkasten', 'Einsatz', 'Lüfter', 'Behälter', 'Kleinkram'], t: Object.assign({}, einsatz.t, { titel: 'Bank, Einsatz, Behälter', was: 'Die Bank aus Lärche mit dem weißen Einsatz. Vorn läuft Flüssiges in den Kanister draußen, hinten fällt Festes in den Eimer. Das schwarze Rohr zieht von selbst, sobald die Sonne darauf scheint.' }) }) // prettier-ignore
        : { id: 'toilette', ph: 3, l: 2, min: 90, teile: ['Toilette', 'Lüfter', 'Behälter', 'Kleinkram'], t: S('Die Toilette anschließen', 'Vorn läuft Flüssiges durch einen Schlauch in den Kanister draußen, hinten fällt Festes in den Eimer. Der Lüfter zieht die Luft durch das Rohr über das Dach.', 'Eine Rauchprobe: Der Qualm eines Streichholzes zieht in die Toilette hinein.', 'Im Stehen benutzen. Dann funktioniert das Trennen nicht, und es riecht.', [AS, 'Lochsäge 80 mm', 'Schlauchschellen'], [P.trenntoilette.name, 'Rohr DN 75', 'Kanister']) }, // prettier-ignore
      ];
    },
    'vs-schilfbeet': o => [
      { id: 'grube', ph: 0, l: 3, min: 90 + o.w * o.d * 90, grab: Math.min(1.6, o.w * o.d * 0.5), t: S('Fragen, dann graben', `Mit der Erlaubnis der Wasserbehörde ${m(o.w)} mal ${m(o.d)} ausheben, einen knappen Meter tief. Der Boden fällt leicht zum Auslauf.`, 'Es liegt tiefer als Dusche und Spüle, dann fließt alles von selbst.', 'Neben den Brunnen legen. Zwanzig Meter Abstand sind gut, mehr ist besser.', ['Minibagger oder Spaten', BAND, 'Schlauchwaage'], [], 'Waschwasser ist Abwasser. Ohne Erlaubnis darf es nicht versickern.') }, // prettier-ignore
      { id: 'rahmen', ph: 1, l: 2, min: 180, teile: ['Eckpfosten', 'Rahmen', 'Folie'], t: S('Folie und Rahmen', 'Vlies, dann Teichfolie aus einem Stück, darüber wieder Vlies. Der Rahmen aus Lärche klemmt den Rand fest.', 'Einen Tag voll Wasser stehen lassen: Der Spiegel fällt nicht.', 'Auf Wurzeln und Steinen verlegen. Ein Loch findet man nie wieder.', ['Schere', AS, WW], ['Teichfolie 1 mm', 'Vlies', 'Lärchenbohlen']) }, // prettier-ignore
      { id: 'sand', ph: 2, l: 3, min: 240, zu: true, teile: ['Filtersand', 'Kies'], t: S('Kies, Sand, Kies', 'Unten 20 Zentimeter Kies mit dem Sammelrohr, darauf 60 Zentimeter gewaschener Sand 0/2, oben eine Handbreit Kies (Unteres nicht gezeichnet).', 'Ein Eimer Wasser versickert in einer Minute.', 'Billigen Füllsand mit Lehm nehmen. Er dichtet zu, und das Beet stinkt.', ['Schubkarre', 'Rechen', 'Schaufel'], ['gewaschener Sand 0/2', 'Kies 8/16']) }, // prettier-ignore
      { id: 'rohre', ph: 3, l: 2, min: 120, teile: ['Schacht', 'Verteilrohr'], t: S('Absetzschacht und Verteilrohr', 'Im ersten Schacht bleiben Haare und Fett. Von dort tröpfelt das Wasser durch kleine Löcher über das ganze Beet. Am anderen Ende sieht man im Prüfschacht, wie klar es ist.', 'Aus jedem Loch kommt gleich viel.', 'Den Absetzschacht nie leeren. Zweimal im Jahr ausschöpfen, das kommt auf den Kompost.', ['Bohrer 8 mm', 'Rohrsäge', WW], ['Verteilrohr DN 50', '2 Schächte mit Deckel']) }, // prettier-ignore
      { id: 'schilf', ph: 3, l: 2, min: 90, teile: ['Schilf'], t: S('Schilf pflanzen', 'Vier Töpfe je Quadratmeter, am besten im Mai. Der erste Sommer gehört den Wurzeln, ab dem zweiten arbeitet das Beet richtig.', 'Der Sand bleibt feucht, auch wenn niemand duscht.', 'Das Schilf im Herbst schneiden. Die trockenen Halme halten das Beet im Winter warm, erst im März abschneiden.', ['Pflanzkelle', 'Handschuhe'], ['Schilfpflanzen im Topf']) }, // prettier-ignore
    ],
    'vs-zapfstelle': o => {
      const a = o.bauart;
      const graben = { id: 'graben', ph: 0, l: 3, min: 120, grab: 0.25, t: S(a === 'frost' ? 'Ein Loch, einen Meter tief' : 'Graben und Loch', a === 'frost' ? 'Das Ventil sitzt 80 Zentimeter tief, dort friert es so gut wie nie. Darunter kommt noch Kies, in dem das Restwasser versickert.' : 'Die Leitung kommt aus dem Graben hoch. Für den Pfosten 60 Zentimeter tief graben.', 'Das Rohr liegt in Sand, darüber ein blaues Warnband.', 'Das Rohr ohne Sand auf Steine legen. Sie drücken sich in ein paar Jahren durch.', [SPATEN, BAND, 'Erdbohrer'], ['PE-Rohr 32 mm', 'Sand', 'Warnband']) }; // prettier-ignore
      if (a === 'frost')
        return [
          graben,
          { id: 'saeule', ph: 2, l: 2, min: 90, teile: [['Säule', null, 7]], t: S('Die Säule einsetzen', 'Unten an das PE-Rohr schrauben, dann aufrichten. Hebel hoch: Wasser kommt. Hebel runter: Das Ventil schließt in der Tiefe, und das Steigrohr läuft leer.', 'Nach dem Schließen hört man es unten gluckern.', 'Den Schlauch im Winter angesteckt lassen. Dann kann die Säule nicht leerlaufen und friert doch.', [ZANGE, WW, DICHT], [P['hahn-frost'].name]) }, // prettier-ignore
          { id: 'kies', ph: 1, l: 2, min: 60, zu: true, teile: ['Kiesbett', 'Randstein'], t: S('Sickerkies und Rand', 'Unten einen Eimer groben Kies um den Auslass, dann Erde lagenweise stampfen, oben Kies für trockene Füße.', 'Die Säule steht im Lot und wackelt nicht.', 'Lehm um den Auslass packen. Das Wasser bleibt stehen und friert von unten hoch.', ['Handstampfer', 'Schaufel'], ['Kies 16/32', 'Feldsteine']) }, // prettier-ignore
          { id: 'probe', ph: 2, l: 1, min: 15, t: S('Probelauf', 'Zehnmal öffnen und schließen, dabei den Durchfluss mit Eimer und Uhr messen: Ein Eimer in einer halben Minute ist gut.', 'Am Kopf tropft nach einer Minute nichts mehr nach.', 'Den Hebel halb öffnen. Dann läuft Wasser ständig unten in den Kies.', ['Eimer', 'Uhr']) }, // prettier-ignore
        ];
      return [
        graben,
        { id: 'kies', ph: 1, l: 2, min: 45, zu: true, teile: ['Kiesbett', 'Randstein'], t: S('Kies für trockene Füße', 'Ein Kreis Kies mit Feldsteinen am Rand. Was tropft, versickert, und niemand steht im Matsch.', 'Der Kies liegt etwas tiefer als der Rasen.', 'Platten ohne Fuge legen. Im Januar ist dort eine Eisbahn.', ['Schaufel', 'Rechen'], ['0,1 t Kies 16/32', 'Feldsteine']) }, // prettier-ignore
        { id: 'pfosten', ph: 2, l: 2, min: 60, teile: ['Pfosten', 'Rohr'], t: S('Pfosten und Rohr', 'Den Pfosten 60 Zentimeter tief einstampfen und das Kupferrohr hinten mit zwei Schellen befestigen. Unten sitzt ein kleiner Hahn zum Leeren.', 'Er steht im Lot, die Blechhaube hält den Regen ab.', 'Das Rohr eingraben und die Entleerung vergessen. Im ersten Winter reißt es auf.', [WW, AS, 'Handstampfer'], ['1 Pfosten 12 × 12', 'Kupferrohr 15 mm', '2 Schellen']) }, // prettier-ignore
        { id: 'hahn', ph: 3, l: 1, min: 40, teile: ['Hahn', 'Gießuhr', 'Fühler', 'Gießkanne'], t: a === 'uhr' ? S('Hahn, Gießuhr, Fühler', 'Die Uhr an den Hahn schrauben und den Fühler zwischen die Wurzeln der Tomaten stecken, eine Handbreit tief. Morgens um halb sieben ist die beste Zeit: Bis Mittag sind die Blätter trocken.', 'Ist die Erde feucht, überspringt die Uhr den Tag.', 'Jeden Tag fünf Minuten einstellen. Besser zweimal in der Woche lange, dann wachsen die Wurzeln in die Tiefe.', ['Batterie 9 V', 'Schraubendreher'], [P.giessuhr.name, P.bodenfeuchte.name]) : S('Hahn und Schild', 'Den Hahn mit Dichtband einschrauben, Auslauf nach unten. Das Schild daneben, denn Brunnenwasser ist kein Trinkwasser.', 'Die Kanne passt darunter und wird in einer Minute voll.', 'Im Oktober nicht ans Leeren denken. Ein Zettel im Kalender hilft.', [ZANGE, DICHT], ['Wasserhahn Messing', 'Schild', 'Gießkanne']) }, // prettier-ignore
      ];
    },
    'vs-regner': o => [
      { id: 'platz', ph: 0, l: 1, min: 15, t: S('Den Kreis abschreiten', `Er wirft ${o.weite} Meter weit. Der Rand reicht bis zum nächsten Regner, aber nicht auf den Weg und nicht an die Hauswand.`, 'Kein Baumstamm steht im Strahl, dahinter bleibt es trocken.', 'Bei Wind sprengen. Die Hälfte landet beim Nachbarn.', [BAND, 'zwei Pflöcke']) }, // prettier-ignore
      { id: 'spiess', ph: 1, l: 1, min: 10, teile: ['Erdspieß'], t: S('Den Spieß eintreten', 'Mit dem Fuß auf den Bügel, bis er fest sitzt.', 'Er steht senkrecht, sonst regnet es auf einer Seite zu viel.', 'Mit dem Hammer auf das Gewinde schlagen.', [WW]) }, // prettier-ignore
      { id: 'schlauch', ph: 2, l: 1, min: 10, teile: ['Schlauch', 'Regnerkopf'], t: S('Kopf und Schlauch', 'Den Regnerkopf aufschrauben und den Schlauch anstecken. Dreiviertelzoll statt Halbzoll: Auf 20 Metern bleibt damit fast der ganze Druck übrig.', 'Die Kupplung rastet hörbar ein.', 'Den Schlauch über den Weg legen, dort stolpert man.', ['Schlauchschere'], ['Gartenschlauch ¾ Zoll']) }, // prettier-ignore
      { id: 'kopf', ph: 2, l: 1, min: 20, t: S('Kreis und Weite einstellen', 'Zwei Drahtbügel begrenzen den Winkel, eine Schraube bricht den Strahl. Drei Gläser auf den Rasen stellen und messen: Zehn Millimeter sind genug für eine Woche.', 'In allen Gläsern steht etwa gleich viel.', 'Mittags sprengen. Ein Drittel verdunstet, bevor es unten ankommt.', ['drei Trinkgläser', 'Lineal'], [P.regner.name]) }, // prettier-ignore
    ],
    'vs-tropf': o => [
      { id: 'beet', ph: 0, l: 1, min: 20, t: S('Das Beet vorbereiten', 'Jäten, glatt rechen und einmal kräftig gießen. Trockene Erde weist Tropfwasser ab, feuchte saugt es zur Seite.', 'Die Fläche ist eben, das Rohr liegt überall auf.', 'Auf Erdklumpen verlegen. Dann läuft das Wasser am Rohr entlang zum tiefsten Punkt.', ['Rechen', 'Gießkanne']) }, // prettier-ignore
      { id: 'verteiler', ph: 1, l: o.d > 2.8 ? 2 : 1, min: 25, teile: ['Verteiler'], t: S('Verteiler mit Druckminderer', 'Erst der Feinfilter, dann der Druckminderer auf 1,5 Bar, dann das Verteilrohr quer am Beetanfang. Die Tropfer haben Löcher so fein wie ein Haar.', 'Der Pfeil auf dem Druckminderer zeigt zum Beet.', 'Den Filter weglassen. Brunnenwasser mit Eisen setzt die Tropfer in einem Sommer zu.', ['Rohrschere'], ['Druckminderer mit Feinfilter', 'Verteilrohr']) }, // prettier-ignore
      { id: 'rohre', ph: 2, l: 2, min: 20 + 10 * Math.round(o.d / 0.4), teile: ['Tropfrohr'], t: S('Tropfrohr auslegen', `Alle 40 Zentimeter eine Reihe von ${m(o.w)}. Das Rohr erst eine halbe Stunde in die Sonne legen, dann rollt es sich nicht mehr ein. Das Ende umknicken und klemmen.`, 'Am offenen Ende kommt klares Wasser, erst dann knicken.', 'Das Rohr straff ziehen. In der Kälte wird es kürzer und rutscht vom Verteiler.', ['Rohrschere', 'warmes Wasser'], [P.tropfrohr.name]) }, // prettier-ignore
      { id: 'haken', ph: 3, l: 1, min: 25, teile: ['Haken', 'Tropfer', 'Fühler'], t: S('Haken, Fühler, Probelauf', 'Alle 90 Zentimeter ein Haken. Den Fühler zwischen zwei Reihen stecken, eine Handbreit tief. Eine Stunde laufen lassen: Jeder Tropfer gibt 1,6 Liter, darunter wird ein Fleck von 30 Zentimetern dunkel.', 'Die Flecken berühren sich fast.', 'Jeden Tag zehn Minuten wässern. Zweimal in der Woche eine Stunde schickt die Wurzeln nach unten. Darüber Mulch, das spart noch einmal ein Drittel.', ['Handschuhe'], ['Rohrhaken', P.bodenfeuchte.name]) }, // prettier-ignore
    ],
  };
  // what the phases of a device are called in „Aufbau zeigen“ (gbau/gb_aufbau.js): number → [id, name, short, text]
  const PH = {
    'vs-brunnen': {
      1: ['brunnen', 'Brunnen', 'Bohren, Rohr, Abdeckung'],
      2: ['pumpe', 'Pumpe', 'Pumpe und Anschluss'],
      3: ['probe', 'Probelauf', 'Klar pumpen'],
    },
    'vs-druck': { 1: ['gestell', 'Gestell', 'Platte und Brett'], 2: ['technik', 'Technik', 'Kessel, Pumpe, Schalter'] },
    'vs-filter': {
      1: ['boden', 'Boden', 'Platten'],
      2: ['wand', 'Wand', 'Pfosten, Bretter, Dach'],
      3: ['filter', 'Filter', 'Stufe für Stufe'],
    },
    'vs-tischfilter': {
      1: ['gestell', 'Gestell', 'Beine und Zarge'],
      2: ['platte', 'Platte', 'Tischplatte'],
      3: ['filter', 'Filter', 'Kerzen und Wasser'],
    },
    'vs-wassertank': {
      1: ['unterlage', 'Unterlage', 'Holzplatte'],
      2: ['tank', 'Tank', 'Aufstellen'],
      3: ['anschluss', 'Anschluss', 'Zulauf, Ablauf, Überlauf'],
    },
    'vs-erdtank': { 2: ['tank', 'Tank', 'Einsetzen und verfüllen'], 3: ['deckel', 'Deckel', 'Deckel, Lüfter, Rasen'] },
    'vs-regentank': o =>
      o.bauart === 'gitter'
        ? {
            1: ['sockel', 'Sockel', 'Sechs Betonsteine'],
            2: ['tank', 'Behälter', 'Aufstellen und verhüllen'],
            3: ['anschluss', 'Anschluss', 'Fallrohr und Hahn'],
          }
        : {
            1: ['podest', 'Podest', 'Steine und Bohlen'],
            2: ['tank', 'Tank', 'Tank und Latten'],
            3: ['anschluss', 'Anschluss', 'Fallrohr und Hahn'],
          },
    'vs-warmwasser': {
      1: ['platte', 'Platte', 'Steinboden'],
      2: ['geraet', 'Gerät', 'Aufstellen'],
      3: ['anschluss', 'Anschluss', 'Kalt, warm, Sicherheit'],
    },
    'vs-dusche': {
      1: ['boden', 'Boden', 'Kies und Rost'],
      2: ['aufbau', 'Aufbau', 'Säule oder Kabine'],
      3: ['armatur', 'Armatur', 'Rohre und Mischer'],
    },
    'vs-spuele': {
      1: ['gestell', 'Gestell', 'Beine und Riegel'],
      2: ['platte', 'Platte', 'Eiche und Rückwand'],
      3: ['becken', 'Becken', 'Becken, Hahn, Abfluss'],
    },
    'vs-kanister': { 1: ['gestell', 'Regal', 'Beine und Bretter'], 2: ['kanister', 'Kanister', 'Spülen und füllen'] },
    'vs-toilette': o =>
      o.huette === 'ohne'
        ? o.produkt === 'trenneinsatz'
          ? { 1: ['kasten', 'Sitzbank', 'Bank aus Lärche'], 2: ['einsatz', 'Einsatz', 'Einsatz und Eimer'] }
          : { 1: ['toilette', 'Toilette', 'Aufstellen'], 2: ['luefter', 'Lüftung', 'Rohr nach draußen'] }
        : {
            1: ['boden', 'Boden', 'Platten und Dielen'],
            2: ['haus', 'Häuschen', 'Pfosten, Bretter, Dach'],
            3: ['toilette', 'Tür und Toilette', 'Tür, Toilette, Lüfter'],
          },
    'vs-schilfbeet': {
      1: ['rahmen', 'Rahmen', 'Folie und Bohlen'],
      2: ['filter', 'Filter', 'Sand und Kies'],
      3: ['schilf', 'Rohre und Schilf', 'Schächte, Rohre, Schilf'],
    },
    'vs-zapfstelle': {
      1: ['kies', 'Kies', 'Sickerbett'],
      2: ['saeule', 'Säule', 'Pfosten oder Säule'],
      3: ['hahn', 'Hahn', 'Hahn und Zubehör'],
    },
    'vs-regner': { 1: ['spiess', 'Spieß', 'Spieß eintreten'], 2: ['kopf', 'Regner', 'Kopf und Schlauch'] },
    'vs-tropf': {
      1: ['verteiler', 'Verteiler', 'Filter, Minderer, Rohr'],
      2: ['rohre', 'Tropfrohr', 'Reihe für Reihe'],
      3: ['haken', 'Haken und Fühler', 'Feststecken und prüfen'],
    },
  };
  // the words of a phase are those of its steps
  function phasen(id, o) {
    const L = PLAN[id](o),
      out = {};
    for (const [n, [k, name, kurz]] of Object.entries(typeof PH[id] === 'function' ? PH[id](o) : PH[id])) {
      // … as many of their sentences as fit on a card
      const S = L.filter(q => q.ph === +n && q.teile)
        .flatMap(
          q => q.t.was.replace(/ \([^)]*nicht gezeichnet[^)]*\)/g, '').match(/[^.!]+(?:\d\.\d|[.!])+(?: |$)/g) || []
        )
        .map(q => q.trim());
      let t = '';
      for (const q of S) {
        if (t.length + q.length > 420) break;
        t += (t ? ' ' : '') + q;
      }
      out[n] = [k, name, kurz, t.length >= 60 ? t : `${t} Danach alles noch einmal ansehen und nachziehen.`.trim()];
    }
    return out;
  }

  // ---------------------------------------------------------------- from the table to the film ----------------------------------------------------------------
  function bau(id) {
    return (W, K) => {
      const { o } = W,
        R = [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2],
        hv = t => K.huelleVon(t.p),
        // where one takes hold: in front of it, not below the ground nor above one's reach
        griffAn = t => {
          const h = hv(t),
            z = Math.max(
              h[4] - 0.3,
              Math.min(h[5] + 0.3, Math.max(0.05, Math.min(1.6, (Math.max(0, h[4]) + h[5]) / 2)))
            ),
            x = (h[0] + h[1]) / 2;
          return [
            [x - Math.min(0.25, (h[1] - h[0]) / 4), h[3], z],
            [x + Math.min(0.25, (h[1] - h[0]) / 4), h[3], z],
          ];
        };
      W.platz = { saege: [K.r3(R[0] - 0.4), K.r3(R[3] + 1.6)], misch: [K.r3(R[1] + 1.2), K.r3(R[3] + 0.5)], aushub: [K.r3(R[0] - 1.5), K.r3((R[2] + R[3]) / 2)] }; // prettier-ignore
      const L = PLAN[id](o)
        .slice()
        .sort((a, b) => a.ph - b.ph || 0);
      L.forEach((s, i) => {
        const X = K.film(),
          T = W.leute(s.l),
          setzt = [];
        if (s.grab) {
          const H = K.haufen(W, W.platz.aushub, s.grab),
            e = [W.platz.aushub[0] + H.p[0].r * 0.8, W.platz.aushub[1], 0.1];
          X.mal(K.griff(T[0], 'messen', [R[0], R[3], 0.02], [-0.4, 1], T[1] != null ? { mit: T[1], an2: [R[1], R[3], 0.02], n2: [0.4, 1] } : {})); // prettier-ignore
          X.mal(
            K.griff(T[0], 'graben', [R[0] + 0.2, R[3] - 0.1, 0], [0, 1], { dauer: 7 }),
            T[2] != null && K.griff(T[2], 'graben', [R[1] - 0.2, R[3] - 0.1, 0], [0, 1], { dauer: 7 }),
            T[1] != null && K.griff(T[1], 'schaufeln', e, [1, 0], { teil: H.id, dauer: 7 })
          );
          setzt.push(H);
        } else if (!s.teile) {
          X.mal(K.griff(T[0], s.ph ? 'schauen' : 'messen', [R[0], R[3], s.ph ? 0.8 : 0.02], [-0.3, 1], T[1] != null ? { mit: T[1], an2: [R[1], R[3], 0.02], n2: [0.3, 1] } : {})); // prettier-ignore
          X.mal(K.griff(T[0], 'schauen', [0, R[3], 0.8], [0, 1], { dauer: 5 }));
        }
        const teile = [];
        for (const e of s.teile || []) {
          const [name, bg, kg] = Array.isArray(e) ? e : [e, null, null],
            Q = W.nimm(name, bg);
          if (!Q.length) continue;
          const holz = !Q.some(p => p.vsw),
            grp = new Map();
          // timber goes piece by piece, at most a dozen pieces a name; a device as one
          const n =
            holz && !/Randstein|Kies|Filtersand|Folie/.test(name) ? Math.max(1, Math.ceil(Q.length / 14)) : Q.length;
          Q.forEach((p, k) => {
            const key = p.bg && bg == null ? p.bg : Math.floor(k / n);
            if (!grp.has(key)) grp.set(key, []);
            grp.get(key).push(p);
          });
          let k = 0;
          for (const p of grp.values()) {
            k++;
            const x = holz && KG[name] == null ? {} : { kg: (kg || KG[name] || 1) / (holz ? grp.size : 1) };
            if (/Kies|Filtersand/.test(name)) Object.assign(x, { mass: null, lager: 'schuett', kg: 24 });
            teile.push(
              W.teil(
                name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss') +
                  (bg || '') +
                  (grp.size > 1 ? '-' + k : ''),
                name + (grp.size > 1 ? ' ' + k : ''),
                p,
                x
              )
            );
          }
        }
        // from the ground up, what carries first
        teile.sort((a, b) => (a.name.split(' ')[0] === b.name.split(' ')[0] ? hv(a)[4] - hv(b)[4] : 0));
        if (teile.length)
          K.serie(X, teile, T, {
            art: 'setzen',
            fest: s.ph === 1 ? null : 'schrauben',
            pruef: 'wasserwaage',
            n: [0, 1],
            n2: [0.3, 1],
            an: griffAn,
            orte: t => griffAn(t).slice(0, 1),
          });
        if (teile.length || s.grab) X.mal(T.slice(0, 2).map((w, k) => K.griff(w, 'schauen', [k ? 0.4 : -0.3, R[3], 0.9], [k ? 0.3 : -0.3, 1], { dauer: 4 }))); // prettier-ignore
        setzt.push(...teile);
        const letzter = i === L.length - 1;
        W.schritt(s.id, s.ph, s.t, {
          setzt,
          film: X,
          minuten: s.min,
          warten: s.warten || 0,
          nimmt: s.zu || letzter ? W.weg('grube') : [],
        });
      });
      if (L.some(s => /nicht gezeichnet/.test(s.t.was)))
        W.annahme('Was unter der Erde liegt, ist nur beschrieben und nicht gezeichnet.');
      W.annahme('Zeiten und Mengen sind Erfahrungswerte für geübte Laien.');
    };
  }
  return { bau, phasen, PLAN, KG };
})();

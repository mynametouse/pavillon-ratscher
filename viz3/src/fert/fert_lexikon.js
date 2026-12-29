// ===================== V52: everything about one machine or knack on one page – what for, how it is put up and used, which makes there are, where to buy it (FLEX, pure) =====================
// Falko, 27.12.2026, 11:00: „Und ansonsten möchte ich, dass du für jeden Arbeitsschritt noch mehr Details beschreibst … sowohl als Text, aber auch als Beispielzeichnung zum Aufbau … am besten
// sogar gleich mit Link. Vielleicht gibt es auch verschiedene Varianten, die man da nochmal auswählen kann. Genau, mit Link zum Einkaufen oder Plan zum selber bauen.“
// The words come from the instructions (fert/fert_anleitung.js) where these have a card, else from here; makes and links from fert/fert_varianten.js, drawings from fert/fert_skizze.js.
//   FLEX.karte(id, J, v)   id of a brick (fert/fert_baukasten.js), J: FABLAUF.rechne, v: the makes chosen { group: make } →
//                          { worum, habt, strom, bilder: [{ svg, unter }], typ, gruppen: [{ id, name, L, wahl }], aufbau, benutzen, achten, plan: { was, std, teile, eur }, kaufen: [{ name, wo, eur, url, satz }] }
import { FANLEIT } from './fert_anleitung.js';
import { FBK } from './fert_baukasten.js';
import { FSKIZZE } from './fert_skizze.js';
import { FSTROM } from './fert_strom.js';
import { FVAR } from './fert_varianten.js';
export const FLEX = (() => {
  const de = (v, n = 1) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
  // what has no card in the instructions: the machines that are there, and what V52 has brought
  const K = {
    saege: {
      worum:
        'Sie schneidet den Block in Scheiben, das Band läuft waagerecht über die Schienen. Der Block steht dazwischen auf dem Boden, so passt er unter ihren Höhenanschlag. Sie bleibt, wo sie steht: Alles andere ordnet sich um sie.',
      aufbau: [
        'Die Schienen auf ebene Steine legen und längs und quer in die Waage bringen.',
        'Links und rechts so viel Platz lassen, dass der Rollwagen neben den Block kommt.',
        'Am Ende der Schienen eine Querstrebe festschrauben: Daran wird der Rest gespannt.',
      ],
      benutzen: [
        'Den Block zu zweit zwischen die Schienen stellen, die Leimfugen stehen senkrecht.',
        'Scheibe für Scheibe von oben, nach jedem Schnitt absenken.',
        'Wird der Rest kurz: herausheben, ein Brett unterlegen, mit Zwingen an die Querstrebe spannen.',
      ],
      achten: ['Bandwechsel nur mit gezogenem Stecker und Handschuhen.', 'Nie vor dem laufenden Band stehen.'],
    },
    trommel: {
      worum:
        'Schleift jede Seite eben, rund ein Zehntelmillimeter je Durchgang. Heute frisst das die meiste Zeit. Drei Kniffe machen sie doppelt so schnell: alle Bretter in einem Zug, ein 40er Band vorn, gerader sägen.',
      aufbau: [
        'Vor und hinter ihr einen Tisch, so hoch wie der Einzug.',
        'Die Absaugung an beide Stutzen, ohne sie brennt das Hirnholz.',
      ],
      benutzen: [
        'Das dickste Brett zuerst, daran die Höhe einstellen.',
        'Mit dem Bleistift eine Schlangenlinie ziehen: Ist sie weg, ist die Seite eben.',
      ],
      achten: [
        'Stirnholz brennt schnell: lieber öfter und weniger.',
        'Staub von Eiche kann Krebs auslösen: absaugen, Maske FFP2.',
      ],
    },
    kreis: {
      worum:
        'Sie besäumt die Seiten und schneidet die Schweizer Kante. Ist der Block vorher gehobelt, braucht ihr sie nur noch für die schräge Kante.',
      aufbau: [
        'Blatt und Anschlag auf einen genauen rechten Winkel prüfen.',
        'Hinter ihr eine Ablage, die das Brett auffängt.',
      ],
      benutzen: [
        'Erst eine lange Seite, dann nach dem Winkel die anderen.',
        'Für die Schweizer Kante das Blatt auf 45 Grad stellen.',
      ],
      achten: ['Spaltkeil und Haube bleiben dran.', 'Nie in der Flucht des Blattes stehen.'],
    },
    kanten: {
      worum:
        'Klein und leicht, eine Hand genügt fast. Sie bricht oder rundet die Kanten, das Kugellager unter dem Fräser läuft am Holz entlang. Mit einer Schablone zieht sie heute auch die Saftrille.',
      habt: 'Ihre Spannzange fasst 6-mm-Schäfte. Für Fase und Rundung ist sie genau die richtige, auch am Fräsplatz. Zum Planen oder für tiefe Rillen ist sie zu schwach.',
      aufbau: [
        'Fräser mindestens 20 mm tief einstecken, dann einen Millimeter zurückziehen und festziehen.',
        'Tiefe an einem Reststück einstellen: 3 mm für die Fase.',
      ],
      benutzen: [
        'Außen herum gegen den Uhrzeigersinn, innen im Uhrzeigersinn.',
        'An den Ecken nicht stehen bleiben, dort brennt das Holz.',
        'Erst das Hirnholz, dann die Längsseiten: Kleine Ausrisse verschwinden so.',
      ],
      achten: ['Stecker ziehen beim Fräserwechsel.', 'Brille und Gehörschutz auf.'],
    },
    exzenter: {
      worum:
        'Für Kanten, Rille und den letzten Schliff. Auf der Fläche nimmt ihm die Trommel die groben Gänge ab, je feiner sie schleift, desto weniger bleibt für ihn.',
      aufbau: [
        'Sauger anschließen, Löcher von Scheibe und Teller übereinander.',
        'Das Brett auf eine Gummimatte legen, dann rutscht es ohne Zwinge nicht.',
      ],
      benutzen: [
        'Aufsetzen, dann einschalten, in langsamen Bahnen führen.',
        'Nach jedem Korn absaugen, sonst kratzt das gröbere weiter.',
      ],
      achten: ['Nicht drücken.', 'Über den Rand nur mit einem Drittel des Tellers, sonst wird die Kante rund.'],
    },
    schraege: {
      worum:
        'Das Brett liegt umgedreht auf einem Klotz, der rundum 2 cm kleiner ist. So hat das Kugellager unter dem Fräser Platz. Drei Runden, jede tiefer, und die Unterseite ist rundum schräg.',
      aufbau: [
        'Einen Klotz aus 25-mm-Multiplex sägen und eine Gummimatte aufkleben.',
        'In eine kleine Oberfräse einen Fasenfräser mit 45 Grad und 44 mm spannen, er bleibt darin.',
        'Drei Tiefen am Revolver einstellen, die letzte nimmt nur noch 2 mm.',
      ],
      benutzen: [
        'Wenn das Brett oben fertig ist: wenden, Klotz darunter.',
        'Gegen den Uhrzeigersinn herum, die Hände immer über dem Brett.',
        'Nach jeder Runde den Revolver eine Stufe weiterdrehen.',
      ],
      achten: [
        'Drehzahl herunter auf 14.000: Der Fräser ist groß.',
        'An den Ecken nach innen drücken, die Fräse steht dort nur zu einem Viertel auf.',
      ],
      kaufen: [
        {
          name: 'Fasenfräser 45 Grad mit Kugellager, 8-mm-Schaft',
          suche: 'fasenfräser 45 grad kugellager 8 mm schaft 44 mm',
        },
      ],
    },
    nebenher: {
      worum:
        '{fraese} Minuten läuft die Fräse je Brett. In der Zeit macht ihr das vorige fertig: schleifen, wässern, ölen, prüfen, packen, zusammen rund {neben} Minuten. Ihr steht dabei neben ihr, hört sie und wendet, wenn sie fertig ist.',
      aufbau: [
        'Die Schleifbank so stellen, dass ihr den Not-Halt mit zwei Schritten erreicht.',
        'Den Rollwagen zwischen Fräse und Bank: links kommen die gefrästen Bretter, rechts gehen die fertigen weg.',
        'Eine Lampe oder ein Ton, wenn das Programm wartet.',
      ],
      benutzen: [
        'Brett einlegen, starten, die ersten zwei Minuten zusehen.',
        'Das vorige Brett schleifen, wässern oder ölen.',
        'Meldet sie sich: wenden, starten, weiter mit der Bank.',
        'Am Ende herausnehmen, das nächste hinein.',
      ],
      achten: [
        'In Hörweite bleiben: Ein stumpfer Fräser klingt anders, ehe er brennt.',
        'Ölen und Schleifen nicht am selben Platz, Staub klebt im Öl.',
      ],
    },
  };
  const MASCH = { saege: 'saege', trommel: 'trommel', kreis: 'kreissaege', kanten: 'kantenfraese', exzenter: 'exzenter', fraesplatz: 'kleinefraese', schraege: 'kleinefraese', bruecke: 'oberfraese', fraese: 'fraese', laser: 'laser', staub: 'absaugung' }; // prettier-ignore
  const HABT = {
    fraesplatz:
      'Die Kantenfräse macht hier alle Kanten. Einen Satz Hohlkehlfräser habt ihr auch, aber mit 6-mm-Schaft: Für die Rille in Eiche nehmt besser einen mit 8 mm.',
    bruecke:
      'Eine Fräsvorrichtung mit zwei Stangen, einen Planfräser mit 38 mm und die große Oberfräse. Schaut nach, ob sie eine Spannzange für 12 mm hat.',
    laser: 'Einen offenen Laser mit 12 Watt und 30 × 30 cm Fläche. Er braucht eine Haube und ein Abluftrohr.',
    block: 'Einen Hobel braucht ihr nur, wenn noch keiner da ist.',
    staub: 'Euer Werkstattsauger genügt für Schleifer und Fräsen, nicht für die Trommel.',
  };
  // which drawing belongs to it, beside those of the makes chosen
  const BILD = { fraesplatz: ['fraesplatz'], bruecke: ['bruecke'], rahmen: ['rahmen'], vnut: ['vnut'], block: ['block'], presse: ['presse'], klotz: ['klotz'], ganz: ['ganz'], schraeg: ['schraeg'] }; // prettier-ignore
  // what one types to find it: new, and second-hand
  const SUCHE = {
    hub: ['hubtisch 150 kg fahrbar', 'hubtisch'],
    walze: ['leimgerät mit walze holzleim'],
    plattenwagen: ['plattenwagen', 'plattenwagen'],
    zugabe: ['sägeband blockbandsäge bimetall'],
    band: ['sägeband blockbandsäge'],
    grob: ['schleifband rolle korn 40 75 mm'],
    gang: ['schleifband rolle korn 120 75 mm'],
    glatt: ['schleifband rolle korn 150 75 mm'],
    presse: ['gewindestange m12 1 m'],
    ganz: ['leimholzplatte eiche 80 x 60 18 mm'],
    block: ['elektrohobel 82 mm', 'elektrohobel'],
    rahmen: ['kopierring satz oberfräse'],
    staub: ['späneabsaugung feinfilter 230 v', 'späneabsaugung'],
    fein: ['schleifscheiben 150 mm korn 240'],
    spitzen: ['lackierspitzen'],
    regal: ['trockenwagen horden', 'trockenwagen'],
    gross: ['dichtungsband selbstklebend epdm'],
    tauch: ['edelstahlwanne tief', 'edelstahlwanne'],
    packen: ['paketband abroller tisch'],
    tisch: ['frästisch oberfräse', 'frästisch'],
    fraese: ['cnc portalfräse 600 x 900', 'cnc fräse holz'],
    format: ['formatkreissäge 1600', 'formatkreissäge'],
    breitband: ['breitbandschleifmaschine', 'breitbandschleifer'],
    rahmenpresse: ['rahmenpresse tischler', 'rahmenpresse'],
    fraesplatz: ['hohlkehlfräser 8 mm schaft', 'oberfräse'],
    bruecke: ['planfräser 50 mm 12 mm schaft wendeplatten', 'oberfräse 12 mm'],
    arm: ['industrieroboter gebraucht 10 kg', 'industrieroboter'],
    schrank: ['rohrlüfter 100 mm ex-geschützt'],
  };
  const neu = t => 'https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=' + encodeURIComponent(t),
    alt = t => 'https://www.kleinanzeigen.de/s-' + encodeURIComponent(t.replace(/ /g, '-')) + '/k0';
  const verweis = k => (k.url ? k : Object.assign({}, k, { wo: k.wo || 'Preise vergleichen', url: neu(k.suche) }));
  function strom(id, wahl) {
    const m = MASCH[id],
      M = m && FSTROM.MASCH[m];
    if (!M) return '';
    if (id === 'fraese' && wahl.some(q => q.klein))
      return 'rund 0,7 kW, mit Sauger 1,9 kW. Läuft an einer Powerstation mit 2 kWh.';
    const q = FSTROM.kleinste(m);
    return `${de(M.w / 1000)} kW${M.mit ? ', dazu die Absaugung' : ''}. ${q ? `Läuft an einer ${q.Q.art === 'station' ? q.Q.name.replace('Powerstation', 'Powerstation mit') : q.Q.name}${q.lv ? ', mit Sanftanlauf' : ''}.` : 'Braucht den Generator.'}`; // prettier-ignore
  }
  function karte(id, J, v) {
    const b = FBK.finde(id);
    if (!b) return null;
    const own = K[id],
      a = own ? null : FANLEIT.karte(b.ding || id, J),
      nach = J.schritte ? J.schritte.filter(q => ['schleifen', 'waessern', 'fein', 'raeuchern', 'oelen', 'gravur', 'kontrolle', 'verpacken'].includes(q.id)).reduce((n, q) => n + q.m, 0) : 24, // prettier-ignore
      wert = { fraese: J.cnc ? Math.round(J.cnc.min) : 23, neben: Math.round(nach) },
      fuelle = t => t.replace(/\{(\w+)\}/g, (_, w) => (w in wert ? wert[w] : '')),
      gruppen = FVAR.gruppen(id).map((g, i) => Object.assign({}, g, { wahl: FVAR.wahl(id, v)[i].id })),
      wahl = FVAR.wahl(id, v),
      eigene = own && own.bild ? own.bild : BILD[id] || [],
      [n, g] = SUCHE[id] || [],
      kaufen = [
        ...wahl.flatMap(q => q.kaufen || []),
        ...((own && own.kaufen) || []),
        ...(n ? [{ name: 'Neu: Preise vergleichen', wo: 'idealo.de', url: neu(n), satz: `Suche nach „${n}“.` }] : []),
        ...(g ? [{ name: 'Gebraucht in eurer Nähe', wo: 'kleinanzeigen.de', url: alt(g) }] : []),
      ].map(verweis),
      T = own || a || {};
    return {
      worum: fuelle(T.worum || b.tut),
      habt: (own && own.habt) || HABT[id] || '',
      strom: strom(id, wahl),
      typ: b.typ || '',
      bilder: eigene.map(k => ({ svg: FSKIZZE.bild(k), unter: FSKIZZE.unter(k) })),
      gruppen: gruppen.map(q => Object.assign({}, q, { L: q.L.map(m => Object.assign({}, m, { svg: m.bild && !eigene.includes(m.bild) ? FSKIZZE.bild(m.bild) : '', unter: m.bild ? FSKIZZE.unter(m.bild) : '' })) })), // prettier-ignore
      aufbau: (T.aufbau || []).map(fuelle),
      benutzen: (T.benutzen || []).map(fuelle),
      achten: (T.achten || []).map(fuelle),
      plan: own ? null : FANLEIT.selbst(b.ding || id),
      kaufen,
    };
  }
  return { karte, neu, alt };
})();
if (typeof window !== 'undefined') window.FLEX = FLEX;

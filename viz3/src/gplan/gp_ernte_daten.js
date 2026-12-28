// ===================== natur-ernte 5: what is harvested how, dried how long, cooked into what (GPEDAT, data) =====================
// Pure data for gplan/gp_ernte.js. Times and amounts of the harvest are not here: they come from the plant data (pflanzen.json, GPBLUETE.erntetage) and
// GPMODEL.kgFull – the same numbers as the ten-year page (gplan/gp_jahre.js). Kitchen rules looked up on 23.12.2026:
//   lko    Landwirtschaftskammer Salzburg, „Kräuter ernten und trocknen“: late in the morning of a dry day, woody herbs above the old wood, five to eight
//          shoots to a bunch, head down in an airy shade, about a week until they rustle, dark in a jar up to a year
//          https://sbg.lko.at/speisekammer-aus-dem-garten-kräuter-ernten-und-trocknen+2400+4069856
//   rewe   „Marmelade selber machen“: two parts of fruit to one of 2:1 gelling sugar, four to five minutes at a rolling boil, the drop on a cold plate, hot and
//          brim-full into boiled jars    https://www.rewe.de/ernaehrung/marmelade-selber-machen/
//   The rest – weights of a piece, minutes over a fire, days a kind takes to dry, how many jars – is kitchen experience, not a source.
// SORTEN: one line per kind of harvest
//   n, e: its name in the plural and of one piece · ding: the model (gp_ernte_form.js) · g: grams a piece · tat: what the hand does (pfluecken, schneiden,
//   ziehen, graben, sammeln, schuetteln) · alle: days until there is something ripe again · ganz: the whole plant is taken · bund: counted in bunches ·
//   sitz: where it hangs: [kind of place, from, to (share of the plant's height), how far out (share of its breadth), most to be seen at once]
//   reif: how one sees that it is ripe · tipp: one sentence that helps
/* prettier-ignore */
export const GPEDAT = {
  SORTEN: {
    tomate: { n: 'Tomaten', e: 'Tomate', ding: 'tomate', zweig: 'tomatenzweig', g: 95, tat: 'pfluecken', alle: 7, sitz: ['stock', 0.22, 0.8, 0.34, 9], gruen: 26, reif: 'rundum rot, gibt leicht nach', tipp: 'Mit dem grünen Stern abknicken, dann halten sie länger. Nie in den Kühlschrank.' },
    bohne: { n: 'Bohnen', e: 'Bohne', ding: 'bohne', g: 45, tat: 'pfluecken', alle: 5, sitz: ['stock', 0.25, 0.85, 0.3, 8], reif: 'fingerlang, die Kerne noch klein', tipp: 'Jung pflücken und nie roh essen: erst gekocht sind sie bekömmlich.' },
    erbse: { n: 'Erbsen', e: 'Schote', ding: 'erbse', g: 40, tat: 'pfluecken', alle: 5, sitz: ['stock', 0.35, 0.9, 0.3, 6], reif: 'die Schoten prall und glänzend', tipp: 'Morgens gepflückt sind sie am süßesten.' },
    zucchini: { n: 'Zucchini', e: 'Zucchini', ding: 'zucchini', g: 260, tat: 'schneiden', alle: 6, sitz: ['boden', 0, 0, 0.2, 2], reif: 'eine gute Hand lang', tipp: 'Klein ernten – dann kommen laufend neue. Schmeckt eine bitter, nicht essen.' },
    kuerbis: { n: 'Kürbisse', e: 'Kürbis', ding: 'kuerbis', g: 1300, tat: 'schneiden', alle: 400, sitz: ['boden', 0, 0, 0.36, 3], reif: 'der Stiel ist hart wie Kork', tipp: 'Ein Stück Stiel dranlassen, dann hält er bis Weihnachten.' },
    kartoffel: { n: 'Kartoffeln', e: 'Kartoffel', ding: 'kartoffel', g: 90, tat: 'graben', ganz: true, alle: 400, sitz: null, reif: 'das Kraut ist welk', tipp: 'Zwei Wochen nach dem Welken ist die Schale fest. Dunkel lagern, sonst werden sie grün.' },
    moehre: { n: 'Möhren', e: 'Möhre', ding: 'moehre', g: 85, tat: 'ziehen', ganz: true, alle: 400, sitz: null, reif: 'die Schultern schauen fingerdick heraus', tipp: 'Nach einem Regen ziehen, dann bricht nichts ab. Das Grün gleich abdrehen.' },
    zwiebel: { n: 'Zwiebeln', e: 'Zwiebel', ding: 'zwiebel', g: 110, tat: 'ziehen', ganz: true, alle: 400, sitz: ['erde', 0, 0, 0.2, 4], reif: 'zwei Drittel des Laubs liegen um', tipp: 'Erst ein paar Tage luftig nachtrocknen, dann ins Netz.' },
    knoblauch: { n: 'Knoblauch', e: 'Knolle', ding: 'knoblauch', g: 45, tat: 'ziehen', ganz: true, alle: 400, sitz: null, reif: 'das Laub wird gelb', tipp: 'Zum Zopf flechten und trocken hängen.' },
    lauch: { n: 'Lauch', e: 'Stange', ding: 'lauch', g: 220, tat: 'ziehen', ganz: true, alle: 400, sitz: null, reif: 'die Stange ist daumendick', tipp: 'Bleibt im Winter im Beet stehen – holen, wenn man ihn braucht.' },
    salat: { n: 'Salat', e: 'Kopf Salat', ding: 'salat', g: 320, tat: 'schneiden', ganz: true, alle: 400, sitz: null, reif: 'der Kopf ist fest', tipp: 'Abends geerntet enthält er weniger Nitrat.' },
    kohl: { n: 'Kohl', e: 'Kohlkopf', ding: 'kohl', g: 1400, tat: 'schneiden', ganz: true, alle: 400, sitz: ['kopf', 0, 0, 0, 1], reif: 'der Kopf ist hart', tipp: 'Kühl gelagert hält er Monate.' },
    mangold: { n: 'Mangold', e: 'Handvoll', ding: 'mangold', g: 170, tat: 'schneiden', alle: 10, sitz: null, reif: 'die Blätter sind handlang', tipp: 'Nur die äußeren Blätter nehmen, das Herz treibt nach.' },
    gruenkohl: { n: 'Grünkohl', e: 'Handvoll', ding: 'gruenkohl', g: 190, tat: 'schneiden', alle: 14, sitz: null, reif: 'nach dem ersten Frost', tipp: 'Kälte macht ihn süßer. Von unten nach oben ernten.' },
    rhabarber: { n: 'Rhabarber', e: 'Bund Stangen', ding: 'rhabarber', g: 520, tat: 'ziehen', alle: 14, sitz: null, reif: 'die Blätter sind glatt', tipp: 'Drehen und ziehen, nicht schneiden. Blätter nicht essen, nach dem 24. Juni in Ruhe lassen.' },
    erdbeere: { n: 'Erdbeeren', e: 'Erdbeere', ding: 'erdbeere', g: 14, tat: 'pfluecken', alle: 3, sitz: ['rand', 0.1, 0.35, 0.44, 8], gruen: 14, reif: 'rot bis unter den Stiel', tipp: 'Sie reifen nicht nach. Erst waschen, dann den Stiel abzupfen.' },
    himbeere: { n: 'Himbeeren', e: 'Himbeere', ding: 'himbeere', g: 4, tat: 'pfluecken', alle: 3, sitz: ['strauch', 0.45, 0.92, 0.42, 22], reif: 'löst sich vom Zapfen', tipp: 'Morgens pflücken und nicht waschen, sonst zerfallen sie.' },
    brombeere: { n: 'Brombeeren', e: 'Brombeere', ding: 'brombeere', g: 6, tat: 'pfluecken', alle: 4, sitz: ['strauch', 0.35, 0.92, 0.44, 24], reif: 'tiefschwarz und matt', tipp: 'Glänzende sind noch sauer. Reife fallen fast von selbst in die Hand.' },
    johannisbeere: { n: 'Johannisbeeren', e: 'Rispe', ding: 'johannisbeere', g: 9, tat: 'pfluecken', alle: 8, sitz: ['strauch', 0.25, 0.85, 0.4, 26], reif: 'die ganze Rispe ist rot', tipp: 'Die ganze Rispe pflücken und mit einer Gabel abstreifen.' },
    'johannisbeere-schwarz': { n: 'Schwarze Johannisbeeren', e: 'Rispe', ding: 'johannisbeere-schwarz', g: 8, tat: 'pfluecken', alle: 8, sitz: ['strauch', 0.25, 0.85, 0.4, 26], reif: 'schwarz und weich', tipp: 'Viel Vitamin C. Am besten gleich zu Gelee kochen.' },
    stachelbeere: { n: 'Stachelbeeren', e: 'Handvoll', ding: 'stachelbeere', g: 20, tat: 'pfluecken', alle: 8, sitz: ['strauch', 0.25, 0.8, 0.4, 18], reif: 'weich und durchscheinend', tipp: 'Für Marmelade etwas früher pflücken, dann geliert sie besser.' },
    heidelbeere: { n: 'Heidelbeeren', e: 'Handvoll', ding: 'heidelbeere', g: 8, tat: 'pfluecken', alle: 6, sitz: ['strauch', 0.35, 0.92, 0.42, 20], reif: 'blau bis zum Stiel', tipp: 'Eine Woche nach dem Blauwerden sind sie süß.' },
    maibeere: { n: 'Maibeeren', e: 'Handvoll', ding: 'maibeere', g: 6, tat: 'pfluecken', alle: 6, sitz: ['strauch', 0.35, 0.92, 0.42, 20], reif: 'innen dunkelrot', tipp: 'Zwei Wochen nach dem Blauwerden pflücken.' },
    aronia: { n: 'Aroniabeeren', e: 'Dolde', ding: 'aronia', g: 8, tat: 'schneiden', alle: 12, sitz: ['strauch', 0.35, 0.92, 0.42, 22], reif: 'schwarz und rund', tipp: 'Roh herb, als Saft und Marmelade wunderbar.' },
    holunder: { n: 'Holunderbeeren', e: 'Dolde', ding: 'holunder', g: 60, tat: 'schneiden', alle: 10, sitz: ['strauch', 0.5, 0.95, 0.42, 14], reif: 'alle Beeren schwarz, die Dolde hängt', tipp: 'Nur gekocht essen, roh machen sie Bauchweh.' },
    kleinbeere: { n: 'Beeren', e: 'Handvoll', ding: 'kleinbeere', g: 7, tat: 'pfluecken', alle: 10, sitz: ['strauch', 0.4, 0.95, 0.42, 20], reif: 'weich und dunkel', tipp: 'Gekocht zu Gelee oder Mus.' },
    goumi: { n: 'Goumi-Beeren', e: 'Handvoll', ding: 'goumi', g: 7, tat: 'pfluecken', alle: 8, sitz: ['strauch', 0.35, 0.92, 0.42, 20], reif: 'tiefrot und weich', tipp: 'Halbreif ziehen sie den Mund zusammen.' },
    kornelkirsche: { n: 'Kornelkirschen', e: 'Handvoll', ding: 'kornelkirsche', g: 8, tat: 'schuetteln', alle: 8, sitz: ['strauch', 0.4, 0.95, 0.42, 22], reif: 'dunkelrot, fallen beim Schütteln', tipp: 'Ein Tuch darunterlegen und schütteln.' },
    hagebutte: { n: 'Hagebutten', e: 'Handvoll', ding: 'hagebutte', g: 9, tat: 'schneiden', alle: 14, sitz: ['strauch', 0.35, 0.92, 0.44, 20], reif: 'rot und noch fest', tipp: 'Halbieren, Kerne heraus, trocknen – gibt Tee.' },
    kiwibeere: { n: 'Kiwibeeren', e: 'Handvoll', ding: 'kiwibeere', g: 28, tat: 'pfluecken', alle: 10, sitz: ['strauch', 0.35, 0.85, 0.36, 14], reif: 'die ersten werden weich', tipp: 'Hart pflücken und drinnen nachreifen lassen. Mit Schale essen.' },
    trauben: { n: 'Trauben', e: 'Traube', ding: 'trauben', g: 260, tat: 'schneiden', alle: 12, sitz: ['strauch', 0.3, 0.8, 0.34, 9], reif: 'süß, die Kerne braun', tipp: 'Sie reifen nach dem Schneiden nicht nach – vorher kosten.' },
    apfel: { n: 'Äpfel', e: 'Apfel', ding: 'apfel', g: 160, tat: 'pfluecken', alle: 7, sitz: ['krone', 0.2, 0.85, 0.94, 46], reif: 'löst sich beim Kippen', tipp: 'Anheben und drehen: Geht der Stiel ab, ist er reif.' },
    birne: { n: 'Birnen', e: 'Birne', ding: 'birne', g: 180, tat: 'pfluecken', alle: 8, sitz: ['krone', 0.2, 0.85, 0.94, 36], reif: 'löst sich beim Kippen, noch hart', tipp: 'Hart pflücken – weich wird sie erst auf dem Küchentisch.' },
    quitte: { n: 'Quitten', e: 'Quitte', ding: 'quitte', g: 260, tat: 'pfluecken', alle: 12, sitz: ['krone', 0.2, 0.85, 0.92, 26], reif: 'zitronengelb, der Flaum geht ab', tipp: 'Den Flaum abreiben, roh ist sie zu hart – ab in den Topf.' },
    kirsche: { n: 'Kirschen', e: 'Paar', ding: 'kirsche', g: 14, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.8, 0.96, 60], reif: 'dunkel und prall', tipp: 'Mit Stiel pflücken, sonst bluten sie aus. Sie reifen nicht nach.' },
    sauerkirsche: { n: 'Sauerkirschen', e: 'Paar', ding: 'sauerkirsche', g: 12, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.8, 0.96, 60], reif: 'dunkelrot', tipp: 'Die besten für Marmelade.' },
    zwetsche: { n: 'Zwetschen', e: 'Zwetsche', ding: 'zwetsche', g: 28, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.85, 0.95, 60], reif: 'blau bereift, am Stiel runzlig', tipp: 'Runzeln am Stiel heißt: jetzt sind sie süß.' },
    mirabelle: { n: 'Mirabellen', e: 'Mirabelle', ding: 'mirabelle', g: 10, tat: 'schuetteln', alle: 5, sitz: ['krone', 0.2, 0.85, 0.95, 60], reif: 'goldgelb mit roten Punkten', tipp: 'Ein Tuch unter den Baum, dann schütteln.' },
    reneklode: { n: 'Renekloden', e: 'Reneklode', ding: 'reneklode', g: 25, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.85, 0.95, 50], reif: 'gelbgrün und weich', tipp: 'Nur ein paar Tage haltbar – gleich essen oder einkochen.' },
    aprikose: { n: 'Aprikosen', e: 'Aprikose', ding: 'aprikose', g: 45, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.85, 0.95, 40], reif: 'orange und weich', tipp: 'Mit leichtem Druck prüfen, nicht am Rot.' },
    pfirsich: { n: 'Pfirsiche', e: 'Pfirsich', ding: 'pfirsich', g: 140, tat: 'pfluecken', alle: 5, sitz: ['krone', 0.2, 0.85, 0.94, 30], reif: 'duftet und gibt nach', tipp: 'Der Duft verrät es: Riecht er, ist er reif.' },
    walnuss: { n: 'Walnüsse', e: 'Walnuss', ding: 'walnuss', g: 12, tat: 'sammeln', alle: 4, sitz: ['fall', 0, 0, 0.8, 22], reif: 'liegt unten, die Schale ist aufgeplatzt', tipp: 'Gleich waschen und luftig trocknen, sonst schimmeln sie.' },
    haselnuss: { n: 'Haselnüsse', e: 'Handvoll', ding: 'haselnuss', g: 9, tat: 'sammeln', alle: 6, sitz: ['fall', 0, 0, 0.8, 18], reif: 'fällt aus der Hülle', tipp: 'Hat sie ein Loch, war der Haselnussbohrer schneller.' },
    ringelblume: { n: 'Ringelblumen', e: 'Bund', ding: 'bund-ringelblume', g: 30, tat: 'schneiden', bund: true, alle: 6, sitz: null, reif: 'frisch geöffnet, der Tau ist weg', tipp: 'Mittags schneiden. Je mehr man schneidet, desto mehr kommt nach.' },
    sonnenblume: { n: 'Sonnenblumen', e: 'Korb', ding: 'sonnenblume', g: 90, tat: 'schneiden', alle: 400, ganz: true, sitz: null, reif: 'der Kopf nickt, hinten gelb', tipp: 'Kopfüber trocknen – ein paar Körbe für die Vögel stehen lassen.' },
    thymian: { n: 'Thymian', e: 'Bund', ding: 'bund-thymian', g: 25, tat: 'schneiden', bund: true, alle: 28, sitz: null, reif: 'kurz vor der Blüte', tipp: 'Nur ins grüne Holz schneiden, dann treibt er wieder aus.' },
    salbei: { n: 'Salbei', e: 'Bund', ding: 'bund-salbei', g: 35, tat: 'schneiden', bund: true, alle: 28, sitz: null, reif: 'vor der Blüte', tipp: 'Bis Ende August schneiden, damit er vor dem Winter ausreift.' },
    rosmarin: { n: 'Rosmarin', e: 'Bund', ding: 'bund-rosmarin', g: 35, tat: 'schneiden', bund: true, alle: 30, sitz: null, reif: 'die Triebspitzen sind fest und duften', tipp: 'Einzelne Triebe schneiden. Im Winter braucht er ein Dach.' },
    minze: { n: 'Pfefferminze', e: 'Bund', ding: 'bund-minze', g: 35, tat: 'schneiden', bund: true, alle: 28, sitz: null, reif: 'kurz vor der Blüte', tipp: 'Handbreit über dem Boden schneiden – im Spätsommer gibt es eine zweite Ernte.' },
    lavendel: { n: 'Lavendel', e: 'Bund', ding: 'bund-lavendel', g: 40, tat: 'schneiden', bund: true, alle: 40, sitz: null, reif: 'die unteren Blüten sind offen', tipp: 'An einem trockenen Mittag schneiden, dann duftet er am stärksten.' },
    liebstoeckel: { n: 'Liebstöckel', e: 'Bund', ding: 'bund-liebstoeckel', g: 60, tat: 'schneiden', bund: true, alle: 21, sitz: null, reif: 'junge Blätter', tipp: 'Ein Blatt reicht für einen Topf Suppe.' },
    petersilie: { n: 'Petersilie', e: 'Bund', ding: 'bund-petersilie', g: 30, tat: 'schneiden', bund: true, alle: 18, sitz: null, reif: 'die Stiele sind handlang', tipp: 'Von außen schneiden. Frisch verwenden, beim Trocknen verliert sie viel.' },
    dill: { n: 'Dill', e: 'Bund', ding: 'bund-dill', g: 25, tat: 'schneiden', bund: true, alle: 18, sitz: null, reif: 'die Spitzen sind fein und grün', tipp: 'Erst zum Schluss ans Essen geben.' },
    schnittlauch: { n: 'Schnittlauch', e: 'Bund', ding: 'bund-schnittlauch', g: 25, tat: 'schneiden', bund: true, alle: 21, sitz: null, reif: 'die Halme sind handlang', tipp: 'Zwei Finger breit stehen lassen, dann wächst er nach.' },
    baerlauch: { n: 'Bärlauch', e: 'Bund', ding: 'bund-baerlauch', g: 25, tat: 'schneiden', bund: true, alle: 30, sitz: null, reif: 'vor der Blüte', tipp: 'Zwischen den Fingern reiben: Nur wenn es nach Knoblauch riecht, ist es keiner der giftigen Doppelgänger.' },
    waldmeister: { n: 'Waldmeister', e: 'Bund', ding: 'bund-waldmeister', g: 15, tat: 'schneiden', bund: true, alle: 30, sitz: null, reif: 'kurz vor der Blüte', tipp: 'Angewelkt duftet er erst richtig. Sparsam verwenden.' },
    kapuzinerkresse: { n: 'Kapuzinerkresse', e: 'Bund', ding: 'bund-kapuzinerkresse', g: 25, tat: 'schneiden', bund: true, alle: 14, sitz: null, reif: 'Blätter und Blüten', tipp: 'Scharf wie Radieschen – alles davon ist essbar.' },
  },
  // cousins: the same hand and the same place, another fruit [like, what differs]
  WIE: {
    walderdbeere: ['erdbeere', { n: 'Walderdbeeren', e: 'Walderdbeere', g: 2, sitz: ['rand', 0.3, 0.9, 0.42, 9], gross: 0.45, tipp: 'Klein, aber der Duft reicht für das ganze Beet.' }],
    schlehe: ['kleinbeere', { n: 'Schlehen', e: 'Handvoll', ding: 'heidelbeere', gross: 1.25, g: 8, reif: 'blau bereift, am besten nach dem ersten Frost', tipp: 'Der Frost nimmt das Herbe. Für Likör, Saft und Gelee.' }],
    weissdorn: ['hagebutte', { n: 'Weißdornbeeren', ding: 'kleinbeere', reif: 'dunkelrot und mehlig', tipp: 'Mit Äpfeln zu Gelee kochen.' }],
    vogelbeere: ['kleinbeere', { n: 'Vogelbeeren', reif: 'leuchtend rot', tipp: 'Roh bitter. Nach dem Frost und gekocht mild – oder den Drosseln lassen.' }],
    sanddorn: ['kleinbeere', { n: 'Sanddornbeeren', ding: 'goumi', gross: 0.8, reif: 'orange und prall', tipp: 'Ganze Zweige schneiden und einfrieren, dann fallen die Beeren ab.' }],
    felsenbirne: ['heidelbeere', { n: 'Felsenbirnen', reif: 'purpurschwarz und weich', tipp: 'Schmecken nach Marzipan. Schnell sein, die Amseln mögen sie auch.' }],
    maulbeere: ['brombeere', { n: 'Maulbeeren', reif: 'weich, fällt beim Berühren', tipp: 'Ein Tuch unterlegen und schütteln.' }],
    nektarine: ['pfirsich', { n: 'Nektarinen', e: 'Nektarine' }],
    jostabeere: ['johannisbeere-schwarz', { n: 'Jostabeeren', gross: 1.2 }],
    goldjohannisbeere: ['johannisbeere-schwarz', { n: 'Goldjohannisbeeren' }],
    // v27-wissen: the new plants of the forest garden
    topinambur: ['kartoffel', { n: 'Topinambur', e: 'Knolle', g: 60, ganz: false, alle: 30, reif: 'das Kraut ist braun', tipp: 'Nur holen, was heute in den Topf kommt: In der Erde bleiben die Knollen frisch, im Keller schrumpeln sie.' }],
    meerrettich: ['kartoffel', { n: 'Meerrettich', e: 'Stück Wurzel', g: 120, ganz: false, alle: 60, reif: 'das Laub ist eingezogen', tipp: 'Nur die Seitenwurzeln nehmen, die Mitte treibt weiter. Beim Reiben das Fenster öffnen.' }],
    pastinake: ['kartoffel', { n: 'Pastinaken', e: 'Pastinake', g: 180, reif: 'das Laub wird gelb', tipp: 'Nach dem ersten Frost sind sie süßer. Was man nicht braucht, bleibt im Beet.' }],
    'dicke-bohne': ['erbse', { n: 'Dicke Bohnen', e: 'Hülse', g: 30, gross: 1.5, reif: 'die Hülsen sind dick und noch grün', tipp: 'Jung schmecken sie am besten. Immer gekocht essen.' }],
    feuerbohne: ['bohne', { n: 'Feuerbohnen', e: 'Handvoll', g: 40, alle: 14, reif: 'die Hülsen sind trocken und rascheln', tipp: 'Roh giftig: die Kerne über Nacht einweichen und weich kochen.' }],
    'ewiger-kohl': ['gruenkohl', { n: 'Ewiger Kohl', alle: 12, reif: 'die Blätter sind handlang', tipp: 'Die Triebspitzen mitnehmen, dann verzweigt er sich.' }],
    'guter-heinrich': ['mangold', { n: 'Guter Heinrich', g: 80, alle: 18, tipp: 'Wie Spinat kochen, mit anderem Gemüse gemischt.' }],
    sauerampfer: ['mangold', { n: 'Sauerampfer', g: 40, alle: 14, reif: 'junge, hellgrüne Blätter', tipp: 'Wenig genügt: Er ist sauer und enthält Oxalsäure.' }],
    winterheckenzwiebel: ['schnittlauch', { n: 'Zwiebelgrün', g: 40, reif: 'die Röhren sind handlang', tipp: 'Außen schneiden, innen wächst es weiter.' }],
    etagenzwiebel: ['schnittlauch', { n: 'Etagenzwiebeln', e: 'Handvoll', g: 40, alle: 30, reif: 'das Grün ist handlang, ab Juli die kleinen Zwiebeln', tipp: 'Ein paar liegen lassen, sie wachsen von selbst an.' }],
    suessdolde: ['dill', { n: 'Süßdolde', g: 30, reif: 'das Laub ist zart und duftet nach Anis', tipp: 'Mit Rhabarber kochen, dann braucht es weniger Zucker.' }],
    knoblauchsrauke: ['petersilie', { n: 'Knoblauchsrauke', g: 20, reif: 'junge Blätter, auch noch in der Blüte', tipp: 'Frisch aufs Brot, gekocht schmeckt sie nach nichts.' }],
    brennnessel: ['minze', { n: 'Brennnesseln', g: 50, alle: 21, reif: 'die oberen vier Blätter', tipp: 'Mit Handschuhen pflücken. Kurz in heißes Wasser, dann brennt nichts mehr.' }],
    giersch: ['petersilie', { n: 'Giersch', g: 40, reif: 'jung, hell und glänzend', tipp: 'Dreikantiger Stiel und Geruch nach Möhre: Nur dann ist es Giersch.' }],
    pimpinelle: ['petersilie', { n: 'Pimpinelle', g: 15, reif: 'junge Blätter', tipp: 'Frisch hacken, beim Kochen verliert sie sich.' }],
    kuemmel: ['dill', { n: 'Kümmel', e: 'Bund Dolden', g: 20, alle: 400, reif: 'die ersten Samen werden braun', tipp: 'Morgens schneiden und kopfüber in eine Tüte hängen, die Samen fallen von selbst.' }],
    maedesuess: ['waldmeister', { n: 'Mädesüß', g: 25, reif: 'gerade aufgeblüht', tipp: 'Die Blüten nur ausschütteln, nicht waschen. Für Sirup einen Tag ziehen lassen.' }],
    gundermann: ['waldmeister', { n: 'Gundermann', g: 5, reif: 'junge Triebe mit Blüten', tipp: 'Drei, vier Blättchen würzen eine Schüssel.' }],
    taubnessel: ['minze', { n: 'Taubnesseln', g: 30, reif: 'junge Triebe', tipp: 'Wie Spinat. Die Blüten schmecken süß.' }],
    taglilie: ['kapuzinerkresse', { n: 'Taglilien', e: 'Handvoll Blüten', g: 30, alle: 4, reif: 'heute aufgegangen', tipp: 'Den Stempel herauszupfen, dann füllen oder in den Salat.' }],
    funkie: ['kapuzinerkresse', { n: 'Funkienblüten', e: 'Handvoll Blüten', g: 20, alle: 5, reif: 'heute aufgegangen', tipp: 'Kurz in der Pfanne braten oder einlegen wie Kapern.' }],
    farnspitzen: ['schnittlauch', { n: 'Farnspitzen', e: 'Handvoll', g: 50, alle: 400, reif: 'noch eingerollt wie eine Schnecke', tipp: 'Fünfzehn Minuten in viel Wasser kochen und das Wasser weggießen. Roh sind sie giftig.' }],
    // the plants of the general planner (grund/klima/arten_neu.js); a fruit the plant's own model already shows (gbau/gb_staude_g.js) needs no place: sitz null
    gurke: ['zucchini', { n: 'Gurken', e: 'Gurke', ding: 'gurke', g: 320, alle: 4, reif: 'fest und rundum grün', tipp: 'Alle paar Tage pflücken: Hängt eine alte, gelbe daran, kommen keine neuen nach.' }],
    paprika: ['tomate', { n: 'Paprika', e: 'Schote', ding: 'paprika', zweig: null, g: 170, tat: 'schneiden', alle: 10, sitz: null, gruen: 0, reif: 'rundum rot und fest', tipp: 'Grün schmeckt sie auch, rot ist sie süßer.' }],
    radieschen: ['zwiebel', { n: 'Radieschen', e: 'Bund', ding: 'radieschen', g: 130, sitz: null, reif: 'die rote Knolle schaut aus der Erde', tipp: 'Nicht zu lange warten, sonst werden sie pelzig. Alle zwei Wochen nachsäen.' }],
    kohlrabi: ['kohl', { n: 'Kohlrabi', e: 'Knolle', ding: 'kohlrabi', g: 320, sitz: null, reif: 'so groß wie ein Tennisball', tipp: 'Jung ernten, große werden holzig. Die kleinen Blätter kann man mitkochen.' }],
    'rote-bete': ['zwiebel', { n: 'Rote Bete', e: 'Knolle', ding: 'rote-bete', g: 180, sitz: null, reif: 'faustgroß', tipp: 'Das Laub abdrehen, nicht schneiden, sonst blutet sie beim Kochen aus.' }],
    spinat: ['mangold', { n: 'Spinat', ding: 'spinat', g: 120, alle: 14, reif: 'die Blätter sind fingerlang', tipp: 'Vor der Blüte schneiden, danach wird er bitter.' }],
    basilikum: ['minze', { n: 'Basilikum', ding: 'bund-basilikum', g: 25, alle: 14, reif: 'die Triebe tragen sechs Blätter', tipp: 'Ganze Spitzen über einem Blattpaar schneiden, dann verzweigt es sich.' }],
    oregano: ['thymian', { n: 'Oregano', ding: 'bund-oregano', g: 25, reif: 'kurz vor der Blüte', tipp: 'Getrocknet schmeckt er kräftiger als frisch.' }],
    feige: ['pfirsich', { n: 'Feigen', e: 'Feige', ding: 'feige', g: 45, alle: 4, sitz: ['strauch', 0.35, 0.9, 0.42, 14], reif: 'weich, der Hals knickt nach unten', tipp: 'Sie reift nicht nach. Der Milchsaft reizt die Haut, also Handschuhe anziehen.' }],
    esskastanie: ['haselnuss', { n: 'Esskastanien', e: 'Handvoll', ding: 'kastanie', g: 40, alle: 4, reif: 'die stachelige Hülle ist aufgeplatzt', tipp: 'Täglich aufsammeln. Vor dem Rösten kreuzweise einschneiden, sonst platzen sie.' }],
    blutpflaume: ['mirabelle', { n: 'Blutpflaumen', e: 'Blutpflaume', ding: 'blutpflaume', g: 12, tat: 'pfluecken', sitz: ['krone', 0.2, 0.85, 0.95, 24], reif: 'dunkelrot und weich', tipp: 'Gut für Gelee. Die Kerne nicht mitkochen, sie sind giftig.' }],
  },
  // the planner's plants → their kind of harvest (an id that begins like the key; the longest key wins)
  VON: {
    apfel: 'apfel', wildapfel: 'apfel', birne: 'birne', quitte: 'quitte', zwetsche: 'zwetsche', mirabelle: 'mirabelle', reneklode: 'reneklode', aprikose: 'aprikose', pfirsich: 'pfirsich', nektarine: 'nektarine',
    suesskirsche: 'kirsche', vogelkirsche: 'kirsche', sauerkirsche: 'sauerkirsche', walnuss: 'walnuss', hasel: 'haselnuss', weissdorn: 'weissdorn', schlehe: 'schlehe', eberesche: 'vogelbeere', maulbeere: 'maulbeere',
    goumi: 'goumi', 'johannisbeere-rot': 'johannisbeere', 'johannisbeere-schwarz': 'johannisbeere-schwarz', 'johannisbeere-gold': 'goldjohannisbeere', jostabeere: 'jostabeere', stachelbeere: 'stachelbeere',
    aronia: 'aronia', maibeere: 'maibeere', kulturheidelbeere: 'heidelbeere', himbeere: 'himbeere', brombeere: 'brombeere', holunder: 'holunder', hundsrose: 'hagebutte', kornelkirsche: 'kornelkirsche',
    felsenbirne: 'felsenbirne', 'sanddorn-weiblich': 'sanddorn', wein: 'trauben', 'kiwibeere-weiki': 'kiwibeere',
    tomate: 'tomate', buschbohne: 'bohne', erbse: 'erbse', zucchini: 'zucchini', kuerbis: 'kuerbis', kartoffel: 'kartoffel', moehre: 'moehre', zwiebel: 'zwiebel', knoblauch: 'knoblauch', lauch: 'lauch',
    pfluecksalat: 'salat', mangold: 'mangold', gruenkohl: 'gruenkohl', rhabarber: 'rhabarber', gartenerdbeere: 'erdbeere', walderdbeere: 'walderdbeere', petersilie: 'petersilie', dill: 'dill', thymian: 'thymian',
    salbei: 'salbei', rosmarin: 'rosmarin', minze: 'minze', liebstoeckel: 'liebstoeckel', lavendel: 'lavendel', ringelblume: 'ringelblume', sonnenblume: 'sonnenblume', kapuzinerkresse: 'kapuzinerkresse',
    baerlauch: 'baerlauch', schnittlauch: 'schnittlauch', waldmeister: 'waldmeister',
    // v27-wissen
    topinambur: 'topinambur', meerrettich: 'meerrettich', pastinake: 'pastinake', 'dicke-bohne': 'dicke-bohne', feuerbohne: 'feuerbohne', 'ewiger-kohl': 'ewiger-kohl', 'guter-heinrich': 'guter-heinrich', sauerampfer: 'sauerampfer', winterheckenzwiebel: 'winterheckenzwiebel',
    etagenzwiebel: 'etagenzwiebel', suessdolde: 'suessdolde', knoblauchsrauke: 'knoblauchsrauke', brennnessel: 'brennnessel', giersch: 'giersch', pimpinelle: 'pimpinelle', kuemmel: 'kuemmel', maedesuess: 'maedesuess', gundermann: 'gundermann',
    taubnessel: 'taubnessel', taglilie: 'taglilie', funkie: 'funkie', straussenfarn: 'farnspitzen',
    gurke: 'gurke', paprika: 'paprika', radieschen: 'radieschen', kohlrabi: 'kohlrabi', 'rote-bete': 'rote-bete', spinat: 'spinat', basilikum: 'basilikum', oregano: 'oregano', feige: 'feige', esskastanie: 'esskastanie', blutpflaume: 'blutpflaume',
  },
  // harvests the plant data do not know: chives and woodruff are only listed as companions there
  ZUSATZ: { schnittlauch: { monate: [4, 10], text: 'Halme laufend' }, waldmeister: { monate: [4, 5], text: 'kurz vor der Blüte' } },
  // the kinds of the planned beds (gbau/gb_bau.js) → a plant of the planner (its times and amounts); cabbage is not among those
  BEET: { salat: 'pfluecksalat', bohne: 'buschbohne', erdbeere: 'gartenerdbeere', kohl: null, gruenkohl: 'gruenkohl', mangold: 'mangold', liebstoeckel: 'liebstoeckel', zwiebel: 'zwiebel', moehre: 'moehre', lauch: 'lauch', kartoffel: 'kartoffel', tomate: 'tomate', kuerbis: 'kuerbis', rhabarber: 'rhabarber', lavendel: 'lavendel' },
  KOHL: { id: 'kohl', name: 'Weißkohl', form: 'einjaehrig', schicht: 'kraut', hoehe_m: [0.3, 0.4], breite_m: [0.5, 0.7], ernte: { monate: [8, 11], kg_jahr: [1.2, 1.6], text: 'Köpfe ab August, Lagerkohl im Oktober' } },
  // ---------------- drying: days in an airy shade until it rustles ----------------
  TROCKNEN: {
    thymian: 9, salbei: 12, rosmarin: 14, minze: 8, lavendel: 14, liebstoeckel: 8, petersilie: 7, dill: 7, ringelblume: 12, baerlauch: 6, schnittlauch: 6, waldmeister: 5, kapuzinerkresse: 7, basilikum: 7, oregano: 9,
    ring: 8,
  },
  // not worth drying: said when it is hung up all the same
  LIEBER_FRISCH: ['petersilie', 'schnittlauch', 'dill', 'baerlauch', 'kapuzinerkresse', 'basilikum'],
  // teas: which dried or fresh herb, colour in the cup, minutes, water
  TEE: {
    minze: { name: 'Pfefferminztee', c: '#b59a35', min: 8, wort: 'Zudecken, sonst verfliegt das Beste.' },
    salbei: { name: 'Salbeitee', c: '#a8943a', min: 6, wort: 'Gut, wenn der Hals kratzt.' },
    thymian: { name: 'Thymiantee', c: '#a0742a', min: 6, wort: 'Der alte Hustentee.' },
    lavendel: { name: 'Lavendeltee', c: '#8f7f6a', min: 7, wort: 'Ein Teelöffel reicht. Abends trinken.' },
    ringelblume: { name: 'Ringelblumentee', c: '#c98a1e', min: 8, wort: 'Sonnengelb und mild.' },
    rosmarin: { name: 'Rosmarintee', c: '#9a8a35', min: 6, wort: 'Macht wach, fast wie Kaffee.' },
    hagebutte: { name: 'Hagebuttentee', c: '#a8301c', min: 12, wort: 'Sauer und rot – voller Vitamin C.' },
  },
  // ---------------- cooking: in the pot over the fire, in the pan, in the embers, on the stick ----------------
  // braucht: { kind: kg (bunches for herbs) }, wahl: one of these besides, min: minutes over the fire (the game shows each as a second and a half),
  // schritte: what one does; art: topf | pfanne | glut | stock | glas (goes into jars); teller: how it comes to the table
  REZEPTE: [
    { id: 'eintopf', name: 'Gemüseeintopf', art: 'topf', min: 30, braucht: { kartoffel: 0.3, moehre: 0.15 }, wahl: { n: 1, aus: ['bohne', 'lauch', 'zwiebel', 'kohl', 'mangold', 'gruenkohl', 'zucchini', 'erbse', 'liebstoeckel', 'kohlrabi', 'spinat', 'paprika'] }, c: '#b58a45', d: '#8d6a30', stuecke: ['#e0a53a', '#d9731e', '#6f9a3c', '#d9cf9a'],
      schritte: ['Kartoffeln und Möhren in Würfel schneiden.', 'Zwiebel oder Lauch in etwas Öl anschwitzen.', 'Wasser dazu, 25 Minuten leise köcheln.'], wort: 'Zum Schluss salzen – und einen Zweig Liebstöckel hinein.', fuer: 3 },
    { id: 'tomatensuppe', name: 'Tomatensuppe', art: 'topf', min: 25, braucht: { tomate: 0.6 }, wahl: { n: 0, aus: ['zwiebel', 'knoblauch', 'thymian', 'rosmarin', 'moehre', 'basilikum'] }, c: '#c23a1c', d: '#9a2412', stuecke: ['#d8502a', '#e0a53a'],
      schritte: ['Tomaten vierteln.', 'Im eigenen Saft 20 Minuten kochen.', 'Mit dem Löffel zerdrücken.'], wort: 'Eine Prise Zucker nimmt die Säure.', fuer: 2 },
    { id: 'pfanne', name: 'Gemüsepfanne', art: 'pfanne', min: 14, braucht: { zucchini: 0.25 }, wahl: { n: 1, aus: ['tomate', 'zwiebel', 'bohne', 'moehre', 'knoblauch', 'rosmarin', 'thymian', 'paprika', 'spinat', 'oregano'] }, inhalt: [['#a8b85a', 14, 0.021], ['#c23a1c', 7, 0.016], ['#e6d3a0', 8, 0.012]],
      schritte: ['Zucchini in Scheiben schneiden.', 'Öl heiß werden lassen, bis es sich bewegt.', 'Unter Wenden braun braten, erst am Ende salzen.'], wort: 'Nicht zu voll machen, sonst kocht es, statt zu braten.', fuer: 2 },
    { id: 'bratkartoffeln', name: 'Bratkartoffeln', art: 'pfanne', min: 20, braucht: { kartoffel: 0.5 }, wahl: { n: 0, aus: ['zwiebel', 'rosmarin', 'thymian', 'schnittlauch', 'petersilie'] }, inhalt: [['#e2bd62', 20, 0.02], ['#d9c08c', 7, 0.011]],
      schritte: ['Kartoffeln in dünne Scheiben schneiden.', 'In heißem Fett nebeneinander legen.', 'Liegen lassen, bis die Unterseite braun ist – dann erst wenden.'], wort: 'Rosmarin erst in den letzten fünf Minuten, sonst wird er bitter.', fuer: 2 },
    { id: 'glutkartoffeln', name: 'Kartoffeln aus der Glut', art: 'glut', min: 40, braucht: { kartoffel: 0.4 }, wahl: { n: 0, aus: ['schnittlauch', 'petersilie', 'dill', 'salbei'] },
      schritte: ['Warten, bis nur noch Glut da ist.', 'Kartoffeln mit Schale hineinlegen und bedecken.', 'Nach 40 Minuten mit dem Messer prüfen.'], wort: 'Aufbrechen, Quark und Schnittlauch darauf. Die schwarze Schale bleibt liegen.', fuer: 2 },
    { id: 'stockbrot', name: 'Stockbrot', art: 'stock', min: 12, braucht: {}, wahl: { n: 0, aus: ['rosmarin', 'thymian', 'schnittlauch'] },
      schritte: ['Hefeteig um den Stock wickeln, dünn und mit Lücken.', 'Eine Handbreit über der Glut langsam drehen.', 'Klingt es hohl, ist es gar.'], wort: 'Geduld: Über der Flamme verbrennt es außen und bleibt innen roh.', fuer: 1 },
    { id: 'kompott', name: 'Kompott', art: 'topf', min: 10, braucht: {}, eins: { kg: 0.4, aus: ['rhabarber', 'zwetsche', 'mirabelle', 'apfel', 'birne', 'reneklode', 'kirsche', 'quitte'] }, c: '#b8604a', d: '#8d3a30', stuecke: ['#d98a5a', '#c25a4a'],
      schritte: ['Obst in Stücke schneiden.', 'Mit wenig Wasser und zwei Löffeln Zucker aufkochen.', 'Zehn Minuten ziehen lassen.'], wort: 'Warm mit einem Löffel Sahne.', fuer: 3 },
    // into jars
    { id: 'sosse', name: 'Tomatensoße', art: 'glas', min: 45, braucht: { tomate: 1 }, wahl: { n: 0, aus: ['zwiebel', 'knoblauch', 'thymian', 'rosmarin', 'liebstoeckel', 'basilikum', 'oregano'] }, c: '#b8301c', d: '#8c1f14', stuecke: ['#cf4a26'], glas: 2, stoff: null, deckel: '#c9a24a',
      schritte: ['Tomaten grob schneiden, 45 Minuten einkochen lassen.', 'Gläser und Deckel mit kochendem Wasser ausspülen.', 'Kochend heiß bis zum Rand füllen, sofort zuschrauben.'], wort: 'Zieht es den Deckel beim Abkühlen nach innen, ist das Glas dicht.', fuer: 0 },
    { id: 'marmelade', name: 'Marmelade', art: 'glas', min: 12, braucht: {}, eins: { kg: 1, aus: ['erdbeere', 'himbeere', 'brombeere', 'johannisbeere', 'johannisbeere-schwarz', 'stachelbeere', 'heidelbeere', 'aronia', 'kirsche', 'sauerkirsche', 'zwetsche', 'mirabelle', 'reneklode', 'aprikose', 'pfirsich', 'rhabarber', 'quitte', 'holunder', 'kornelkirsche', 'goumi', 'hagebutte', 'trauben', 'maibeere', 'schlehe', 'vogelbeere', 'sanddorn', 'felsenbirne', 'maulbeere', 'nektarine', 'jostabeere', 'goldjohannisbeere', 'walderdbeere', 'weissdorn', 'feige', 'blutpflaume'] }, glas: 4, stoff: '#b03a30',
      schritte: ['Ein Kilo Obst mit 500 g Gelierzucker mischen.', 'Aufkochen und vier Minuten sprudeln lassen.', 'Ein Tropfen auf dem kalten Teller muss fest werden, dann heiß in die Gläser.'], wort: 'Randvoll füllen und gleich zudrehen – dann schimmelt nichts.', fuer: 0 },
    { id: 'apfelmus', name: 'Apfelmus', art: 'glas', min: 20, braucht: { apfel: 1.5 }, c: '#d3a94a', d: '#b88a35', glas: 3, stoff: '#4f7f4a',
      schritte: ['Äpfel vierteln und entkernen.', 'Mit etwas Wasser 15 Minuten weich kochen.', 'Stampfen und kochend heiß einfüllen.'], wort: 'Eine Zimtstange mitkochen, vor dem Abfüllen herausnehmen.', fuer: 0 },
  ],
  // the colours of jam by its fruit: what is in the jar, and in the pot
  /* the cloth on the lid follows the fruit */
  MUS: {
    apfel: ['#d3a94a', '#b88a35', 'Apfel'], birne: ['#cdb878', '#a99450', 'Birnen'],
    erdbeere: ['#b3231f', '#7f1414', 'Erdbeer'], himbeere: ['#a8203a', '#741228', 'Himbeer'], brombeere: ['#3a1430', '#250c20', 'Brombeer'], johannisbeere: ['#b01a22', '#7d1018', 'Johannisbeer'], 'johannisbeere-schwarz': ['#33122c', '#200a1c', 'Cassis'],
    stachelbeere: ['#a9a045', '#7d7a2e', 'Stachelbeer'], heidelbeere: ['#2e1a3f', '#1c0f2a', 'Heidelbeer'], aronia: ['#2a0f22', '#190812', 'Aronia'], kirsche: ['#5e0f1c', '#3a0810', 'Kirsch'], sauerkirsche: ['#8a1420', '#5c0c14', 'Sauerkirsch'], zwetsche: ['#5a2234', '#3a1422', 'Zwetschen'],
    mirabelle: ['#d99c26', '#b3761a', 'Mirabellen'], reneklode: ['#a9a03c', '#7f7a2a', 'Renekloden'], aprikose: ['#d9822a', '#b55f18', 'Aprikosen'], pfirsich: ['#d98a45', '#b5622c', 'Pfirsich'], rhabarber: ['#c0605a', '#96423e', 'Rhabarber'], quitte: ['#c9702e', '#a04f1c', 'Quitten'],
    holunder: ['#2c0e26', '#1a0716', 'Holunder'], kornelkirsche: ['#96161c', '#650d12', 'Kornelkirsch'], goumi: ['#b5321f', '#842012', 'Goumi'], hagebutte: ['#b5401c', '#852a10', 'Hagebutten'], trauben: ['#4a1f42', '#2f122a', 'Trauben'], maibeere: ['#3a1838', '#240e24', 'Maibeer'], schlehe: ['#4a1a3a', '#2e0e24', 'Schlehen'], vogelbeere: ['#b8421c', '#8a2c10', 'Vogelbeer'], sanddorn: ['#d9761a', '#b25a10', 'Sanddorn'],
    felsenbirne: ['#4a1630', '#2e0c1e', 'Felsenbirnen'], maulbeere: ['#3a1230', '#240a1e', 'Maulbeer'], nektarine: ['#d9803a', '#b55c24', 'Nektarinen'], jostabeere: ['#38102c', '#22081a', 'Jostabeer'], goldjohannisbeere: ['#4a1a30', '#2e0e1e', 'Goldjohannisbeer'],
    feige: ['#6d3038', '#47202a', 'Feigen'], blutpflaume: ['#8a1a2c', '#5e101c', 'Blutpflaumen'],
    walderdbeere: ['#b3231f', '#7f1414', 'Walderdbeer'], weissdorn: ['#a83a1c', '#7a2610', 'Weißdorn'],
  },
  // people one can tell it to: minutes a game second stands for while something cooks
  ZEITRAFFER: 1.5,
};
for (const [k, [wie, o]] of Object.entries(GPEDAT.WIE)) GPEDAT.SORTEN[k] = Object.assign({}, GPEDAT.SORTEN[wie], o);

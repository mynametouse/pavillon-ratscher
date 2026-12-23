// ===================== natur-hirnholz 6: how the things from one's own trunk are made, step by step (GBHIRNWERK, pure) =====================
// The plans of gb_mehr_hirnholz.js in the format of gb_werk_klein.js, which calls plan(W, K, H): W the workshop of the building (gb_werk.js), K its tools,
// H { platz, schritt, alles } of gb_werk_klein.js. A plan is a list of steps: the first one is the place and the saw, then for every step the
// names of the pieces it sets (gb_hirn.js H.teil, K.teil), its text and how long it takes. What the model does not draw is said in the text.
import { GBWTEXT } from './gb_werk_texte.js';
import { GBHIRNBILD } from './gb_hirn_bild.js';
export const GBHIRNWERK = (() => {
  const { S, de, m, cm, zahl } = GBWTEXT;
  const BAND = 'Maßband',
    WW = 'Wasserwaage',
    AS = 'Akkuschrauber',
    KS = 'Kettensäge',
    SCHUTZ =
      'An der Kettensäge immer Schnittschutzhose, Helm mit Visier und feste Schuhe tragen, und nie allein sägen.';
  const NAME = {
    Auflager: 'Auflager',
    Halbstamm: 'Halber Stamm',
    Klotz: 'Klotz',
    Klotzbein: 'Bein',
    Stamm: 'Stammstück',
  };
  // sp: { id, ph, min, leute, text, setzt: [names], art, fest, warten, griffe: [[art, x, y, z] …] when nothing is set, leicht: weight per piece }
  function plan(W, K, H) {
    const f = PLAN[W.B.typ];
    if (!f) return false;
    const o = W.o,
      R = [-o.w / 2, o.w / 2, -o.d / 2, o.d / 2],
      I = W.B.extra || {},
      A = GBHIRNBILD.ARTEN[o.holzart] || GBHIRNBILD.ARTEN.eiche,
      P = f(o, { W, I, holz: A.name, monate: I.monate || 0, stamm: (I.stamm && I.stamm[0]) || { d: 40, l: 2 } });
    H.platz(W, R, P.platz, { minuten: P.platzMin || 60, saegen: P.saegen });
    // (what this one does not have – no back, no roof – needs no step)
    const ST = P.schritte.filter(sp => sp.griffe || sp.setzt.some(n => W.sieh(n).length));
    for (const [i, sp] of ST.entries()) {
      const da = (sp.setzt || []).flatMap(n => {
        const T = new Map();
        for (const p of W.nimm(n)) {
          const g = p.bg || '';
          T.set(g, [...(T.get(g) || []), p]);
        }
        const L = [...T.values()].sort((a, b) => K.huelleVon(a)[4] - K.huelleVon(b)[4]);
        return L.map((p, j) => ({ n, p, j, viele: L.length > 1 }));
      });
      if (sp.mische)
        da.sort((a, b) => K.huelleVon(a.p)[4] - K.huelleVon(b.p)[4] || K.huelleVon(a.p)[5] - K.huelleVon(b.p)[5]);
      const letzter = i === ST.length - 1;
      H.schritt(
        W,
        sp.id,
        sp.ph,
        sp.text,
        sp.leute || 2,
        (X, T) => {
          const L = da.map(q =>
            W.teil(
              q.n.toLowerCase().replace(/[^a-zäöüß]/g, '') + (q.viele ? '-' + (q.j + 1) : ''),
              (NAME[q.n] || q.n) + (q.viele ? ' ' + (q.j + 1) : ''),
              q.p,
              sp.leicht ? { kg: sp.leicht, mass: K.massVon(q.p), lager: 'klein' } : {}
            )
          );
          if (L.length)
            K.serie(X, L, T, {
              art: sp.art || 'setzen',
              fest: sp.fest === undefined ? 'schrauben' : sp.fest,
              pruef: sp.pruef || null,
              n: [0, 1],
              n2: [0, 1],
            });
          if (sp.griffe)
            X.mal(
              sp.griffe
                .slice(0, T.length)
                .map(([art, x, y, z], k) => K.griff(T[k], art, [x, y, z], [k ? 0.4 : -0.3, 1], { dauer: 7 }))
            );
          return L;
        },
        { minuten: sp.min || 60, warten: sp.warten || 0, nimmt: letzter ? H.alles(W) : [] }
      );
    }
    for (const t of P.annahmen || []) W.annahme(t);
    return true;
  }
  // the first step's text: the log is laid out and cut
  const holen = (I, x) =>
    `Aus einem Stamm ${I.holz}, ${de(I.stamm.d, 0)} cm stark und ${m(I.stamm.l)} lang, wird alles gesägt. ${x}`;
  const TROCKEN = I =>
    I.monate ? `Das Holz liegt vorher ${I.monate} Monate luftig gestapelt.` : 'Hier darf das Holz frisch sein.';
  const PLAN = {
    halbstammbank: (o, I) => ({
      platz: S(
        'Stamm wählen und ablängen',
        holen(
          I,
          `Er liegt fest auf zwei Hölzern und kann nicht rollen. Zuerst ${m(o.w)} für den Sitz abschneiden, dann zwei Stücke von 54 cm für die Auflager.`
        ),
        'Der Stamm ist auf ganzer Länge gerade. Eine gespannte Schnur zeigt jeden Bauch.',
        'Am Boden sägen. Die Kette fährt in die Erde und ist nach einer Sekunde stumpf.',
        SCHUTZ,
        [KS, BAND, 'Schnur', 'Sappie'],
        [`1 Stamm ${I.holz}, ${de(I.stamm.d, 0)} cm`]
      ),
      schritte: [
        {
          id: 'auflager',
          ph: 1,
          min: 75,
          setzt: ['Auflager'],
          fest: 'klopfen',
          pruef: 'wasserwaage',
          text: S(
            'Zwei Auflager, die nicht rollen',
            'Die kurzen Stücke unten 3 cm flach sägen und auf je zwei Gehwegplatten legen, sie sind nicht gezeichnet. Oben eine flache Mulde aussägen und mit dem Stechbeitel nacharbeiten, bis der runde Stamm satt darin liegt.',
            'Die Wasserwaage liegt auf einer Latte über beiden Mulden gerade.',
            'Die Auflager auf den Rasen legen. Nach zwei Jahren sind sie unten schwarz und weich.',
            '',
            [KS, 'Stechbeitel', 'Klüpfel', WW],
            ['4 Gehwegplatten 30 × 30']
          ),
        },
        {
          id: 'auftrennen',
          ph: 2,
          min: 120,
          setzt: ['Halbstamm'],
          leute: 3,
          text: S(
            'Den Stamm der Länge nach teilen',
            'An beiden Enden eine senkrechte Linie durch den Kern ziehen und mit der Schlagschnur verbinden. Den Stamm auf dem Sägewerk oder mit der Kettensäge an einer Führungsschiene halbieren. Eine Hälfte mit der flachen Seite nach oben in die Mulden heben und von unten verschrauben.',
            'Die Sitzfläche fällt einen Zentimeter nach vorn. Ein Glas Wasser läuft ab und bleibt nicht stehen.',
            'Die Rinde an den Kanten stehen lassen, wo man sitzt. Sie bröselt und nimmt die Hose mit.',
            'Zu dritt heben, aus den Knien. Die Hälfte wiegt frisch weit mehr als trocken.',
            ['Blockbandsäge oder Führungsschiene', 'Schlagschnur', AS, 'Hebegurte'],
            ['4 Schrauben 10 × 200']
          ),
        },
        {
          id: 'glatt',
          ph: 2,
          min: 60,
          griffe: [
            ['streichen', -0.3, 0.2, 0.45],
            ['streichen', 0.4, 0.2, 0.45],
          ],
          text: S(
            'Schleifen, Kanten brechen',
            'Die Sitzfläche erst mit Korn 60, dann mit Korn 100 schleifen und alle Kanten rund brechen. Die Hirnenden zweimal mit Leinöl tränken, dort trocknet das Holz am schnellsten.',
            'Mit der flachen Hand darüberfahren, auch gegen die Faser: Nichts pikst.',
            'Lack nehmen. Er platzt nach dem ersten Winter, und darunter wird das Holz grau und fleckig.',
            'Lappen mit Leinöl ausgebreitet trocknen lassen. Zusammengeknüllt können sie sich selbst entzünden.',
            ['Exzenterschleifer', 'Schleifpapier 60 und 100', 'Pinsel'],
            ['0,3 l Leinöl']
          ),
        },
        {
          id: 'lehne',
          ph: 3,
          min: 90,
          setzt: ['Lehnenpfosten', 'Lehne'],
          text: S(
            'Pfosten und Lehne',
            'Zwei geschälte Rundhölzer schräg hinter der Bank in den Boden setzen und an die Rückseite des Stammes schrauben. Die Bohle mit Baumkante von vorn darauflegen und von hinten verschrauben.',
            'Kräftig anlehnen: Die Bank bleibt stehen, die Lehne gibt einen Finger breit nach.',
            'Die Lehne senkrecht stellen. Darauf sitzt niemand länger als fünf Minuten.',
            '',
            [AS, 'Spaten', 'Schmiege'],
            ['8 Schrauben 8 × 160']
          ),
        },
      ],
      annahmen: ['Die Gehwegplatten unter den Auflagern und die Schrauben sind nicht gezeichnet.'],
    }),
    baumtisch: (o, I) => ({
      platzMin: 90,
      platz: S(
        'Die Bohle aussuchen, Hölzer sägen',
        holen(
          I,
          `${TROCKEN(I)} Die Bohle neben dem Kern wird die Platte: ${m(o.w)} lang, bis ${cm(o.d)} breit. Dazu die Kanthölzer für zwei Böcke sägen.`
        ),
        'Ein Holzfeuchtemesser zeigt unter 18 %. Frischer verzieht sich die Platte noch im ersten Sommer.',
        'Die Bohle genau aus der Mitte nehmen. Mit dem Kern darin reißt sie auf ganzer Länge.',
        '',
        [BAND, 'Feuchtemesser', 'Handkreissäge', 'Winkel'],
        [`1 Bohle 7 cm, ${m(o.w)}`, 'Kanthölzer 9 × 9, 12 m']
      ),
      schritte: [
        {
          id: 'gestell',
          ph: 1,
          min: 240,
          setzt: ['Tischbein', 'Querholz', 'Langholz'],
          leute: 3,
          pruef: 'wasserwaage',
          text: S(
            'Zwei Böcke, ein Langholz',
            `Je zwei schräge Beine oben und unten mit einem Querholz überblatten und verschrauben. Das Langholz verbindet beide Böcke, ${cm(29)} über dem Boden, und nimmt das Wackeln heraus.`,
            'Das Gestell steht auf vier Punkten. Ein Blatt Papier lässt sich unter keinem Bein durchziehen.',
            'Die Beine senkrecht stellen. Schräge halten seitlichen Druck aus, wenn sich jemand aufstützt.',
            '',
            [AS, 'Stechbeitel', 'Japansäge', 'Schmiege'],
            ['12 Schrauben 8 × 160']
          ),
        },
        {
          id: 'platte',
          ph: 2,
          min: 300,
          setzt: ['Tischplatte'],
          leute: 3,
          text: S(
            'Entrinden, ebnen, auflegen',
            'Die Rinde mit dem Zieheisen abschälen, ohne in das Holz zu schneiden. Die Bohle auf beiden Seiten mit Fräse und Schlitten eben fräsen, schleifen und auflegen. Von unten in Langlöchern verschrauben.',
            `Eine gerade Latte liegt quer und längs auf, nirgends schaut Licht durch. Die Platte ist ${cm(75)} hoch.`,
            'Fest verschrauben ohne Langlöcher. Die Platte will arbeiten, und dann reißt sie an der Schraube.',
            'Die Bohle wiegt an die 60 kg. Zu dritt tragen und die Finger nicht unter die Kante bringen.',
            ['Zieheisen', 'Oberfräse mit Schlitten', 'Exzenterschleifer', AS],
            ['6 Schrauben mit Scheiben', 'Schleifpapier 60 bis 150']
          ),
        },
        {
          id: 'schwalben',
          ph: 3,
          min: 150,
          setzt: ['Schwalbenschwanz'],
          leicht: 1,
          fest: 'klopfen',
          text: S(
            'Den Riss mit Nussbaum halten',
            'Drei Schwalbenschwänze aus Nussbaum sägen, quer über den Riss legen und mit dem Messer umreißen. Die Taschen 2 cm tief ausfräsen, die Ecken stemmen, Leim hinein und einklopfen. Am nächsten Tag bündig hobeln.',
            'Die Schwänze gehen saugend hinein. Man hört am Ton des Hammers, wann sie unten sind.',
            'Den Riss mit Kunstharz zugießen und auf den Halt vertrauen. Das Holz arbeitet weiter und reißt daneben.',
            '',
            ['Oberfräse', 'Stechbeitel', 'Klüpfel', 'Anreißmesser'],
            ['Nussbaum 2 cm, ein Reststück', 'wasserfester Leim']
          ),
        },
        {
          id: 'oel',
          ph: 3,
          min: 60,
          warten: 24,
          griffe: [
            ['streichen', -0.5, o.d / 2, 0.75],
            ['streichen', 0.5, o.d / 2, 0.75],
          ],
          text: S(
            'Zweimal ölen',
            'Öl satt auftragen, zwanzig Minuten ziehen lassen und den Überstand mit einem Lappen abnehmen. Am nächsten Tag noch einmal, auch von unten und an den Hirnenden.',
            'Ein Wassertropfen steht als Perle auf der Platte.',
            'Nur die Oberseite ölen. Die Unterseite nimmt dann Wasser auf, und die Platte wölbt sich.',
            'Ölige Lappen einzeln draußen trocknen, nie in den Mülleimer werfen.',
            ['Pinsel', 'Baumwolllappen'],
            ['0,5 l Hartwachsöl']
          ),
        },
      ],
      annahmen: ['Überblattungen, Schrauben und Langlöcher sind nicht gezeichnet.'],
    }),
    drechselhocker: (o, I) => ({
      platz: S(
        'Ein Stück ohne Äste ablängen',
        holen(
          I,
          `Ein Stück von ${cm(o.h + 0.05)} abschneiden, möglichst ohne Ast, und mit der Axt ringsum achteckig behauen.`
        ),
        'Der Kern liegt fast in der Mitte. Dann läuft das Stück auf der Drehbank ruhig.',
        'Einen Stamm mit schrägem Riss nehmen. Auf der Bank fliegt er auseinander.',
        SCHUTZ,
        [KS, 'Axt', BAND, 'Zirkel'],
        [`1 Stammstück ${I.holz}, ${cm(o.h + 0.05)}`]
      ),
      schritte: [
        {
          id: 'drehen',
          ph: 1,
          min: 120,
          setzt: ['Hocker'],
          fest: 'klopfen',
          text: S(
            'Nass rund drehen',
            `Zwischen den Spitzen langsam rund schruppen, dann die Form drehen: ${o.profil === 'sanduhr' ? 'in der Mitte schmal, oben und unten breit' : 'bauchig, mit zwei Rillen'}. Zum Schluss die Sitzfläche flach abstechen, eine Spur hohl.`,
            'Die Späne kommen als lange Locken. Staubt es, ist das Eisen stumpf.',
            'Mit hoher Drehzahl anfangen. Das unrunde Stück rüttelt die Bank vom Platz.',
            'Gesichtsschutz tragen, Ärmel eng, keine Handschuhe an der Drehbank.',
            ['Drehbank', 'Schruppröhre', 'Formröhre', 'Abstechstahl'],
            ['Schleifpapier 80 bis 180']
          ),
        },
        {
          id: 'trocknen',
          ph: 2,
          min: 20,
          warten: 168,
          griffe: [['streichen', 0, 0.1, o.h]],
          text: S(
            'Stirnseiten zu, langsam trocknen',
            'Beide Stirnseiten sofort mit Wachs dicht streichen und den Hocker in Zeitungspapier in den kühlen Schuppen stellen. Er bleibt dort ein halbes Jahr. Unten einen Sägeschnitt bis zum Kern setzen, er nimmt den Riss auf.',
            'Einmal im Monat wiegen. Bleibt das Gewicht gleich, ist er trocken.',
            'Ihn zum Trocknen an den Ofen stellen. Am Abend ist er gerissen.',
            '',
            ['Pinsel', 'Küchenwaage', 'Handsäge'],
            ['Wachs', 'Zeitungspapier']
          ),
        },
        {
          id: 'oel',
          ph: 2,
          min: 30,
          griffe: [['streichen', 0, 0.15, o.h * 0.7]],
          text: S(
            'Nachschleifen und ölen',
            'Er ist jetzt leicht oval geworden, das ist gut so. Noch einmal von Hand schleifen und zweimal satt ölen, das Hirnholz oben trinkt am meisten.',
            'Barfuß daraufsteigen, er kippelt nicht.',
            'Filz unterkleben und ihn draußen stehen lassen. Der Filz hält das Wasser am Holz.',
            '',
            ['Schleifpapier 150', 'Lappen'],
            ['0,2 l Hartwachsöl']
          ),
        },
      ],
      annahmen: ['Der Entlastungsschnitt auf der Unterseite ist nicht gezeichnet.'],
    }),
    bocktisch: (o, I) => ({
      platz: S(
        'Bohlen und Kanthölzer zuschneiden',
        holen(
          I,
          `${TROCKEN(I)} Die Bohlen auf ${m(o.w)} ablängen, für die Böcke acht Beine, zwei Holme und vier Bretter sägen.`
        ),
        'Alle acht Beine nebeneinander gelegt sind gleich lang und haben denselben schrägen Schnitt.',
        'Jedes Bein einzeln messen. Mit dem ersten als Muster passen alle.',
        '',
        [BAND, 'Schmiege', 'Handkreissäge'],
        [`${Math.max(2, Math.round(o.d / 0.28))} Bohlen 4,5 cm`, 'Kanthölzer 5 × 7, 7 m']
      ),
      schritte: [
        {
          id: 'boecke',
          ph: 1,
          min: 150,
          setzt: ['Bockbein', 'Bockholm'],
          text: S(
            'Beine an den Holm',
            'Die Beine paarweise schräg gegeneinanderstellen, oben den Holm dazwischenlegen und jedes Bein mit zwei Schrauben von außen befestigen.',
            'Der Bock steht frei und klappt nicht zusammen, wenn man sich daraufsetzt.',
            'Nur eine Schraube je Bein nehmen. Um sie dreht sich alles, und der Bock geht in die Knie.',
            '',
            [AS, 'Winkel', 'Zwingen'],
            ['16 Schrauben 6 × 120']
          ),
        },
        {
          id: 'bretter',
          ph: 1,
          min: 45,
          setzt: ['Bockbrett'],
          text: S(
            'Ein Brett hält die Beine',
            'Auf 30 cm Höhe je ein kurzes Brett quer über ein Beinpaar schrauben. Es verhindert, dass die Füße auseinanderrutschen.',
            'Beide Böcke sind gleich hoch. Eine Bohle darüber liegt in der Waage.',
            'Die Bretter vergessen, weil es auch so steht. Mit zwölf Tellern darauf steht es nicht mehr.',
            '',
            [AS, WW],
            ['8 Schrauben 5 × 60']
          ),
        },
        {
          id: 'bohlen',
          ph: 2,
          min: 60,
          setzt: ['Bohle'],
          art: 'legen',
          text: S(
            'Bohlen auflegen',
            'Die Bohlen mit den Baumkanten nach außen auf die Böcke legen, dazwischen eine Fuge von gut einem Zentimeter. Von unten zwei Leisten quer dagegenschrauben, sie halten alles zusammen und sind nicht gezeichnet.',
            'Man kann sich an einem Ende aufstützen, ohne dass das andere hochkommt.',
            'Die Böcke ganz an die Enden schieben. In der Mitte hängen die Bohlen dann durch.',
            '',
            [AS, 'Zwingen'],
            ['2 Leisten 4 × 6', '12 Schrauben 5 × 80']
          ),
        },
      ],
      annahmen: ['Die zwei Leisten unter den Bohlen sind nicht gezeichnet.'],
    }),
    skulptursitz: (o, I) => ({
      platzMin: 90,
      platz: S(
        'Das Stammstück aufstellen',
        holen(
          I,
          `Unten gerade absägen, damit er steht, und auf drei flache Steine stellen, sie sind nicht gezeichnet. Mit Kreide ringsum die Sitzhöhe von ${cm(43)} und die Umrisse der Lehne anzeichnen.`
        ),
        'Er steht senkrecht und wackelt nicht. Dann erst wird gesägt.',
        'Im Liegen schnitzen. Man verliert das Gefühl dafür, wo später oben ist.',
        SCHUTZ,
        [KS, 'Kreide', WW, 'Sackkarre'],
        [`1 Stammstück ${I.holz}, ${m(o.h)}`]
      ),
      schritte: [
        {
          id: 'sitz',
          ph: 1,
          min: 90,
          setzt: ['Sitz'],
          fest: 'saegen',
          text: S(
            'Den Sitz freilegen',
            'Auf Sitzhöhe waagerecht bis zur Lehne einsägen. Dann von oben entlang der Kreide herunter, bis sich beide Schnitte treffen und das vordere Stück abfällt. Die Sitzfläche mit der Fächerscheibe eine Spur aushöhlen.',
            'Eine Murmel rollt nach vorn herunter. So bleibt kein Wasser stehen.',
            'Zu tief einsägen. Dort sammelt sich Wasser genau am Fuß der Lehne.',
            'Mit der Schienenspitze nicht ins Holz stoßen, die Säge schlägt sonst zurück.',
            [KS, 'Winkelschleifer mit Fächerscheibe'],
            ['Schleifpapier 40 und 80']
          ),
        },
        {
          id: 'lehne',
          ph: 2,
          min: 150,
          setzt: ['Lehne'],
          fest: 'saegen',
          leute: 3,
          text: S(
            'Die Lehne formen',
            'Außen bleibt die Rinde stehen. Innen Schnitt neben Schnitt setzen, die Stege abschlagen und die Mulde glatt schleifen. Oben läuft die Lehne wie ein Blatt aus.',
            'Probesitzen: Der Rücken liegt auf ganzer Breite an.',
            'Die Lehne dünner als 5 cm schneiden. Im ersten trockenen Sommer reißt sie durch.',
            '',
            [KS, 'Stechbeitel', 'Winkelschleifer mit Fächerscheibe'],
            ['Schleifpapier 80 und 120']
          ),
        },
        {
          id: 'fertig',
          ph: 2,
          min: 45,
          griffe: [
            ['streichen', -0.1, 0.2, 0.45],
            ['streichen', 0.15, 0.2, 0.7],
          ],
          text: S(
            'Kanten runden, Hirnholz tränken',
            'Alle Kanten rund brechen. Die Sitzfläche ist Hirnholz und trinkt Öl wie ein Schwamm: dreimal tränken, bis nichts mehr einzieht.',
            'Kinder rutschen barfuß darüber, ohne hängen zu bleiben.',
            'Den Fuß in Beton stellen. Zwischen Holz und Beton steht das Wasser, und er fault von unten.',
            '',
            ['Schleifklotz', 'Pinsel'],
            ['0,5 l Leinöl']
          ),
        },
      ],
      annahmen: ['Die drei Steine unter dem Stamm sind nicht gezeichnet.'],
    }),
    schwellenstufen: (o, I) => {
      const n = Math.max(2, Math.round(o.d / 0.38));
      return {
        platzMin: 90,
        platz: S(
          'Hang abstecken, Schwellen sägen',
          `${zahl(n)[0].toUpperCase() + zahl(n).slice(1)} Stufen, jede 16 cm hoch, der Tritt ${cm(o.d / n)} tief: So geht es sich bequem. ${holen(I, `Daraus ${2 * n - 1} Schwellen von 20 × 16 cm, ${m(o.w)} lang.`)}`,
          'Zweimal die Höhe und einmal der Tritt geben etwa 63 bis 70 cm, einen ruhigen Schritt.',
          'Die Stufen verschieden hoch machen. Genau dort stolpert jeder.',
          SCHUTZ,
          ['Schnur', 'Schlauchwaage', BAND, 'Spaten', KS],
          [`${2 * n - 1} Schwellen ${I.holz}, 20 × 16 cm`]
        ),
        schritte: [
          {
            id: 'schwellen',
            ph: 1,
            min: 60 + n * 45,
            setzt: ['Unterbau', 'Schwelle'],
            mische: true,
            fest: 'klopfen',
            pruef: 'wasserwaage',
            leute: 3,
            text: S(
              'Schwelle für Schwelle nach oben',
              'Unten anfangen. Den Hang waagerecht einschneiden, 12 cm Schotter einstampfen und die erste Schwelle legen. Dahinter die nächste, die auf einer zweiten Schwelle ruht. Jede fällt einen Zentimeter nach vorn.',
              'Zu zweit daraufsteigen und wippen: Nichts gibt nach.',
              'Alte Bahnschwellen nehmen. Sie sind mit Teeröl getränkt und im Garten verboten.',
              'Eine Schwelle wiegt an die 40 kg. Zu zweit tragen, Handschuhe an.',
              ['Spaten', 'Handstampfer', WW, 'Gummihammer'],
              ['Schotter 0/32']
            ),
          },
          {
            id: 'eisen',
            ph: 1,
            min: 20 * n,
            setzt: ['Eisen'],
            fest: 'haemmern',
            leicht: 2,
            text: S(
              'Mit Eisen festnageln',
              'Durch jede Schwelle links und rechts ein Loch von 22 mm bohren und einen Meter Baustahl hindurch in den Boden schlagen, bis er bündig sitzt.',
              'Die Eisen klingen zum Schluss hell: Sie stecken in festem Grund.',
              'Kurze Nägel nehmen. Der Frost hebt sie jeden Winter ein Stück heraus.',
              'Vorher klären, ob unter der Treppe ein Kabel oder Rohr liegt.',
              ['Bohrmaschine mit Schlangenbohrer 22 mm', 'Vorschlaghammer'],
              [`${2 * n} Stück Baustahl 20 mm, 1 m`]
            ),
          },
          {
            id: 'tritte',
            ph: 2,
            min: 30 * n,
            setzt: ['Tritt'],
            fest: 'stampfen',
            leicht: 20,
            text: S(
              'Die Tritte füllen',
              'Hinter jede Schwelle Schotter füllen, stampfen und oben 4 cm Kies auftragen. Er endet einen Finger unter der Holzkante, sonst liegt er bald auf der Stufe darunter.',
              'Der Absatz eines Schuhs hinterlässt kaum eine Spur.',
              'Mit Erde auffüllen. Beim ersten Regen läuft sie als Schlamm die Treppe hinunter.',
              '',
              ['Schaufel', 'Handstampfer', 'Rechen'],
              ['Wegekies 8/16']
            ),
          },
          {
            id: 'wangen',
            ph: 3,
            min: 60,
            setzt: ['Wange'],
            fest: 'klopfen',
            leicht: 20,
            text: S(
              'Die Seiten anböschen',
              'Links und rechts Erde anfüllen, festklopfen und einsäen oder mit Thymian, Storchschnabel und Farn bepflanzen. Bis die Wurzeln halten, liegt Reisig darüber.',
              'Nach einem Guss aus der Kanne bleibt die Erde, wo sie ist.',
              'Die Schwellen seitlich frei stehen lassen. Das Wasser läuft dann daran entlang und spült sie aus.',
              '',
              ['Schaufel', 'Gießkanne'],
              ['Mutterboden', 'Rasensamen oder Stauden']
            ),
          },
        ],
        annahmen: [
          'Der Hang selbst ist nicht gezeichnet. Die Stufen stehen dafür an einem Hügel oder an der Böschung.',
        ],
      };
    },
    hohlstamm: (o, I) => ({
      platz: S(
        'Einen hohlen Stamm finden',
        holen(
          I,
          'Beim Fällen bleiben solche Stücke liegen, weil sie zum Sägen nicht taugen. Hier ist gerade der faule Kern das Gute.'
        ),
        'Mit dem Hammer ringsum klopfen. Innen klingt es hohl, außen hell und fest.',
        'Einen Stamm mit Höhlen nehmen, in denen jemand wohnt. Spechte, Fledermäuse und Käfer haben Vorrang.',
        SCHUTZ,
        [KS, 'Hammer', BAND],
        [`1 hohler Stamm, ${de(I.stamm.d, 0)} cm`]
      ),
      schritte: [
        {
          id: 'aushoehlen',
          ph: 1,
          min: 150,
          setzt: ['Keil', 'Stamm'],
          fest: 'saegen',
          leute: 3,
          text: S(
            o.lage === 'stehend' ? 'Ausräumen und hinstellen' : 'Aufschneiden und ausräumen',
            `${o.lage === 'stehend' ? 'Den Kern von oben herausstechen, bis festes Holz kommt, die Wand bleibt 5 cm stark.' : 'Oben ein Drittel abnehmen und den Kern herausstechen, an beiden Enden bleiben 9 cm Holz stehen. Zwei Paar Keile halten den Trog ruhig.'} Unten drei Löcher von 2 cm bohren.`,
            'Wasser hineinschütten: Es läuft in einer Minute unten heraus.',
            'Folie einlegen. Dann schwitzt das Holz darunter und ist in drei Jahren weg.',
            '',
            [KS, 'Stechbeitel', 'Klüpfel', 'Schlangenbohrer 20 mm'],
            ['1 Handvoll Tonscherben']
          ),
        },
        {
          id: 'erde',
          ph: 2,
          min: 30,
          setzt: ['Erde'],
          fest: 'klopfen',
          leicht: 24,
          text: S(
            'Scherben, dann Erde',
            'Unten eine Handbreit Scherben und Kies, darauf Erde mit einem Drittel Sand. Kräuter mögen es mager. Zwei Finger bis zum Rand bleiben frei.',
            'Eine Handvoll Erde zerfällt, wenn man sie öffnet, und klebt nicht.',
            'Reinen Kompost nehmen. Lavendel wird darin mastig und fällt im Winter um.',
            '',
            ['Schaufel', 'Eimer'],
            ['Pflanzerde', 'Sand']
          ),
        },
        {
          id: 'pflanzen',
          ph: 3,
          min: 45,
          setzt: ['Pflanze'],
          fest: 'klopfen',
          leicht: 0.4,
          text: S(
            'Bepflanzen und angießen',
            'Lavendel und Katzenminze in die Mitte, Erdbeeren und Frauenmantel an den Rand, wo sie überhängen. Die Ballen vorher tauchen, bis keine Blasen mehr steigen.',
            'Nach einer Woche stehen neue Blätter da.',
            'Zu dicht setzen, weil es sofort voll aussehen soll. Im August nehmen sie sich das Licht.',
            '',
            ['Pflanzkelle', 'Gießkanne'],
            ['Kräuter und Stauden im Topf']
          ),
        },
      ],
      annahmen: ['Die Löcher im Boden und die Scherben sind nicht gezeichnet.'],
    }),
    schwebebank: (o, I) => ({
      platzMin: 90,
      platz: S(
        'Rundhölzer schälen, Platz prüfen',
        `Vier Stützen von 2,4 m und einen Balken von ${m(o.w)} schälen, solange das Holz frisch ist. Davor und dahinter bleiben zwei Meter frei, so weit schwingt die Bank.`,
        'Der Balken ist an der dünnsten Stelle 14 cm stark und hat dort keinen Ast.',
        'Die Bank vor eine Wand hängen. Beim ersten kräftigen Schwung schlägt sie an.',
        '',
        ['Zieheisen', BAND, KS],
        ['4 Rundhölzer 12 cm, 2,4 m', `1 Rundholz 15 cm, ${m(o.w)}`]
      ),
      schritte: [
        {
          id: 'boecke',
          ph: 1,
          min: 180,
          setzt: ['Stütze', 'Riegel'],
          leute: 3,
          text: S(
            'Zwei Böcke aufrichten',
            'Je zwei Stützen oben kreuzen lassen, überblatten und mit einem Bolzen M16 verbinden. Der Riegel in Hüfthöhe hält sie auseinander. Die Füße stehen in Bodenhülsen, die 80 cm tief eingedreht sind, sie sind nicht gezeichnet.',
            'Von der Seite gesehen stehen beide Böcke genau hintereinander.',
            'Die Stützen nur auf den Rasen stellen. Bei jedem Schwung wandert das Gestell.',
            'Beim Aufrichten hält einer den Bock mit einem Seil, bis er in der Hülse sitzt.',
            ['Schlangenbohrer 16 mm', 'Japansäge', 'Eindrehstange', WW],
            ['4 Bodenhülsen', '2 Bolzen M16']
          ),
        },
        {
          id: 'balken',
          ph: 1,
          min: 60,
          setzt: ['Balken'],
          leute: 3,
          pruef: 'wasserwaage',
          text: S(
            'Den Balken in die Gabeln legen',
            'Zu dritt den Balken auf zwei Leitern hochreichen und in die Gabeln legen. Von oben je eine lange Schraube durch den Balken in beide Stützen.',
            'Zwei Leute hängen sich gleichzeitig daran. Es knarrt höchstens.',
            'Den Balken nur auflegen. Beim Schaukeln rollt er aus der Gabel.',
            'Niemand steht unter dem Balken, bis er verschraubt ist.',
            ['2 Stehleitern', AS],
            ['4 Schrauben 10 × 240']
          ),
        },
        {
          id: 'seile',
          ph: 1,
          min: 60,
          setzt: ['Seil'],
          fest: 'klopfen',
          leicht: 2,
          text: S(
            'Die Seile anschlagen',
            'Zwei Schlingen um den Balken legen, dazwischen ein Stück Leder gegen das Scheuern. Vorn und hinten hängen gleich lange Enden herab, unten kommt je ein Palstek hinein.',
            'Alle vier Enden hören auf derselben Höhe auf, 44 cm über dem Boden.',
            'Baumwollseil nehmen. Es fault innen, und man sieht es nicht.',
            '',
            ['Stehleiter', 'Messer', 'Feuerzeug'],
            ['12 m Tau 22 mm', '2 Stück Leder']
          ),
        },
        {
          id: 'sitz',
          ph: 2,
          min: 120,
          setzt: ['Sitzbohle', 'Armholz', 'Rückenbohle'],
          text: S(
            'Sitz und Rücken einhängen',
            'Die breite Bohle in die Schlingen legen und verschrauben. Zwei kurze Hölzer nach hinten geneigt daraufsetzen und die Rückenbohle davorschrauben. Vorn die Kante großzügig runden.',
            'Mit vollem Gewicht zu zweit probesitzen, erst ruhig, dann mit Schwung.',
            'Die Seile durch Löcher nahe am Rand führen. Dort reißt das Holz aus.',
            '',
            [AS, 'Raspel', 'Schleifpapier 80'],
            [`2 Bohlen ${I.holz}, 5,5 cm`, '12 Schrauben 8 × 120']
          ),
        },
      ],
      annahmen: ['Bodenhülsen, Bolzen und Leder sind nicht gezeichnet.'],
    }),
    stammlampe: (o, I) => ({
      saegen: false,
      platz: S(
        'Kabel legen, Stamm in Scheiben sägen',
        holen(
          I,
          'Vor dem Sägen eine Kreidelinie von oben nach unten ziehen: Danach findet jede Scheibe ihren Platz wieder. In die Mitte aller Scheiben ein Loch von 20 mm bohren.'
        ),
        'Aufeinandergestellt läuft die Kreidelinie wieder gerade durch.',
        'Netzstrom hinausführen. Zwölf Volt genügen und sind auch im nassen Gras harmlos.',
        SCHUTZ,
        [KS, 'Bohrmaschine', 'Kreide', 'Spaten'],
        ['Erdkabel im Schutzrohr', '1 Netzteil 12 V']
      ),
      schritte: [
        {
          id: 'fuss',
          ph: 1,
          min: 45,
          setzt: ['Fuß'],
          fest: 'klopfen',
          pruef: 'wasserwaage',
          text: S(
            'Den Fuß stellen',
            'Eine Gehwegplatte bündig in den Rasen legen, das Kabel durch die Mitte führen und den Fuß daraufsetzen. Von unten die Gewindestange einschrauben.',
            'Die Stange steht senkrecht, von zwei Seiten gepeilt.',
            'Den Fuß in die Erde graben. Er zieht Wasser, und das Leuchtband steht bald im Nassen.',
            '',
            ['Spaten', WW, 'Schraubenschlüssel'],
            ['1 Gehwegplatte', '1 Gewindestange M12']
          ),
        },
        {
          id: 'scheiben',
          ph: 2,
          min: 90,
          setzt: ['Licht', 'Scheibe'],
          mische: true,
          fest: 'klopfen',
          leicht: 6,
          text: S(
            'Auffädeln: Licht, Scheibe, Licht',
            'Auf jede Fuge kommt ein kleiner Ring aus Leuchtband auf drei Abstandhaltern, darauf die nächste Scheibe, die Kreidelinie über der Kreidelinie. Das Licht sitzt innen: Man sieht den Schein, nicht die Lampe.',
            'Nach jeder Scheibe kurz einschalten. So findet man den Wackelkontakt sofort.',
            'Alles aufstapeln und erst am Schluss probieren. Dann ist es immer die unterste.',
            '',
            ['Seitenschneider', 'Lötkolben', 'Isolierband'],
            ['Leuchtband 12 V, warmweiß', 'Abstandhalter 2 cm']
          ),
        },
        {
          id: 'mutter',
          ph: 2,
          min: 30,
          griffe: [['schrauben', 0, 0.05, o.h]],
          text: S(
            'Die Mutter versenken',
            'Oben die Mutter anziehen, bis nichts mehr wackelt, aber nicht mit Gewalt. Das Loch mit einem runden Stück Holz schließen und die oberste Scheibe ölen.',
            'Am Abend aus zehn Schritten schauen: Es leuchtet gleichmäßig, nichts blendet.',
            'Fest anknallen. Das Holz quillt im Herbst, und die unterste Scheibe platzt.',
            '',
            ['Steckschlüssel', 'Lochsäge', 'Pinsel'],
            ['1 Mutter M12 mit Scheibe', 'Leinöl']
          ),
        },
      ],
      annahmen: ['Kabel, Netzteil und Gewindestange sind nicht gezeichnet.'],
    }),
    wegweiser: (
      o,
      I,
      bretter = q => ((q = q.schilder ? q.schilder.length : 4), q === 1 ? '1 Brett' : q + ' Bretter')
    ) => ({
      platz: S(
        'Schälen, Bretter sägen, Worte brennen',
        holen(
          I,
          `Das Stämmchen schälen und ${m(o.h + 0.7)} lang lassen. Aus einem Ast ${bretter(o)} mit Baumkante sägen, vorn spitz zuschneiden und die Worte mit dem Brennkolben einbrennen.`
        ),
        'Die Buchstaben sind aus fünf Schritten zu lesen.',
        'Die Worte aufmalen. Nach drei Sommern steht dort nichts mehr.',
        'Beim Brennen draußen arbeiten, der Rauch beißt.',
        ['Zieheisen', 'Handsäge', 'Brennkolben', BAND],
        [`${bretter(o)}, 2,6 cm stark`]
      ),
      schritte: [
        {
          id: 'loch',
          ph: 1,
          min: 40,
          griffe: [
            ['graben', 0, 0.3, 0],
            ['messen', 0.2, 0.4, 0],
          ],
          text: S(
            'Ein enges Loch, 70 cm tief',
            'Mit dem Erdbohrer ein Loch von 25 cm Breite bohren und unten eine Handbreit Schotter einfüllen. Dort versickert das Wasser, das am Pfosten herunterläuft.',
            'Der Zollstock steht mit dem unteren Drittel im Loch.',
            'Ein breites Loch schaufeln. In lockerer Erde steht kein Pfosten gerade.',
            'Vorher fragen, ob hier eine Leitung liegt.',
            ['Erdbohrer', 'Zollstock'],
            ['Schotter 0/32']
          ),
        },
        {
          id: 'pfosten',
          ph: 1,
          min: 60,
          setzt: ['Pfosten'],
          fest: 'stampfen',
          pruef: 'wasserwaage',
          text: S(
            'Fuß ankohlen und einstampfen',
            'Den unteren Meter über dem Feuer drehen, bis er ringsum schwarz ist, und abbürsten. Hineinstellen, Schotter in Lagen von 15 cm einfüllen und jede mit einem Holz stampfen.',
            'Am oberen Ende rütteln: Der Pfosten federt, der Boden bleibt still.',
            'Beton um den Pfosten gießen. Er wird zum Topf, in dem das Holz im Wasser steht.',
            'Einen Eimer Wasser neben das Feuer stellen.',
            ['Feuerstelle', 'Drahtbürste', 'Stampfholz', WW],
            ['0,05 m³ Schotter']
          ),
        },
        {
          id: 'schilder',
          ph: 2,
          min: 45,
          setzt: ['Schild'],
          leicht: 2,
          text: S(
            'Die Schilder ausrichten',
            'An den richtigen Stellen den Pfosten flach anstemmen, damit das Brett anliegt. Jedes in die Richtung drehen, in die es zeigt, und mit zwei Schrauben aus Edelstahl befestigen.',
            'Losgehen, wohin ein Schild zeigt. Man kommt dort an.',
            'Nur eine Schraube nehmen. Der Wind stellt die Schilder jeden Herbst um.',
            '',
            [AS, 'Stechbeitel'],
            [`${2 * (o.schilder ? o.schilder.length : 4)} Schrauben 6 × 120, Edelstahl`]
          ),
        },
      ],
      annahmen: ['Der Pfosten reicht 70 cm in den Boden, das ist nicht gezeichnet.'],
    }),
    hackklotz: (o, I) => ({
      platz: S(
        'Die Scheibe absägen',
        holen(
          I,
          `${TROCKEN(I)} Eine Scheibe von 27 cm abschneiden, die Rinde schälen und beide Seiten genau parallel sägen.`
        ),
        'Auf einer ebenen Platte liegt sie überall auf.',
        'Eine frische Scheibe ins Warme holen. Sie reißt bis zur Mitte auf.',
        SCHUTZ,
        [KS, 'Zieheisen', BAND],
        [`1 Scheibe ${I.holz}, ${cm(o.w)}`]
      ),
      schritte: [
        {
          id: 'beine',
          ph: 1,
          min: 90,
          setzt: ['Klotzbein'],
          fest: 'halten',
          text: S(
            'Drei Beine mit Zapfen',
            'Drei Kanthölzer rund hobeln und oben auf 5 cm Zapfen bringen. Drei Beine stehen auf jedem Boden, auch auf der Wiese. Die Beine probeweise in eine Lochlehre stecken und ausrichten.',
            'Alle drei Zapfen gehen stramm in dasselbe Probeloch.',
            'Vier Beine nehmen. Eins davon hängt draußen immer in der Luft.',
            '',
            ['Hobel', 'Ziehmesser', 'Zapfenschneider'],
            ['3 Kanthölzer 8 × 8']
          ),
        },
        {
          id: 'klotz',
          ph: 2,
          min: 90,
          setzt: ['Klotz'],
          fest: 'haemmern',
          text: S(
            'Bohren, leimen, verkeilen',
            'Von unten drei Löcher schräg nach außen bohren, 9 cm tief, Leim hinein und die Beine einschlagen. Ein Keil im Zapfen spreizt ihn auf. Umdrehen und die Beine auf gleiche Länge anreißen und absägen.',
            `Er steht ${cm(o.h)} hoch: Die Hand liegt flach auf, der Ellenbogen bleibt locker.`,
            'Die Löcher durchbohren. Oben sieht man es, und das Wasser läuft hinein.',
            'Der Klotz wiegt mehr als ein Sack Zement. Zu zweit drehen.',
            ['Bohrmaschine 50 mm', 'Klüpfel', 'Schmiege', 'Japansäge'],
            ['wasserfester Leim', '3 Keile aus Eiche']
          ),
        },
        {
          id: 'reifen',
          ph: 3,
          min: 60,
          setzt: ['Stahlband'],
          fest: 'haemmern',
          leicht: 1.5,
          text: S(
            'Den Reifen aufziehen',
            'Das Stahlband zum Ring schweißen, eine Spur zu eng. Im Feuer dunkelrot erhitzen, dann ist es weit genug, aufsetzen und sofort mit Wasser abschrecken.',
            'Beim Klopfen klingt der Reifen und sitzt auch nach dem Sommer noch fest.',
            'Schrauben hindurchsetzen. Genau dort beginnt der nächste Riss.',
            'Lange Zange und Lederhandschuhe. Der Dampf ist heiß.',
            ['Schmiedezange', 'Hammer', 'Eimer Wasser'],
            ['Stahlband 35 × 3 mm']
          ),
        },
        {
          id: 'oel',
          ph: 3,
          min: 30,
          warten: 24,
          griffe: [['streichen', 0, 0.1, o.h]],
          text: S(
            'Hobeln und satt ölen',
            'Das Hirnholz mit scharfem Eisen flach hobeln, immer von außen nach innen. Warmes Leinöl auftragen, bis es nicht mehr einzieht, das kann ein halber Liter sein.',
            'Die Fläche glänzt matt, und jeder Jahresring ist einzeln zu sehen.',
            'Nach dem Fleisch mit viel Wasser schrubben. Salz und eine Bürste tun es besser.',
            '',
            ['Handhobel', 'Pinsel'],
            ['0,5 l Leinöl, für Lebensmittel']
          ),
        },
      ],
      annahmen: ['Zapfen und Keile sind nicht gezeichnet.'],
    }),
    stirntisch: (o, I) => ({
      platzMin: 90,
      platz: S(
        'Leisten hobeln, Beine sägen',
        holen(
          I,
          `${TROCKEN(I)} Leisten von 5,5 × 5,5 cm auf den Zehntelmillimeter gleich hobeln, dazu vier Beine und die Bohlen für den Rahmen.`
        ),
        'Zwei Leisten aneinandergehalten lassen kein Licht durch.',
        'Mit 15 % Feuchte verleimen. Im Sommer öffnet sich dann jede Fuge.',
        '',
        ['Dickenhobel', 'Kappsäge', 'Feuchtemesser'],
        ['30 m Leisten 5,5 × 5,5', '4 Beine 7 × 7']
      ),
      schritte: [
        {
          id: 'gestell',
          ph: 1,
          min: 150,
          setzt: ['Tischbein', 'Zarge'],
          fest: 'klopfen',
          text: S(
            'Beine und Zargen verzapfen',
            'Die Beine an den Innenseiten nach unten schmaler hobeln. Die Zargen mit Zapfen einleimen und mit Zwingen spannen, bis der Leim hält.',
            'Beide Diagonalen sind gleich lang.',
            'Die Zwingen mit Kraft anziehen, bis aller Leim heraus ist. Dann klebt nichts mehr.',
            '',
            ['Stechbeitel', 'Zwingen', 'Winkel', 'Hobel'],
            ['wasserfester Leim']
          ),
        },
        {
          id: 'rahmen',
          ph: 2,
          min: 90,
          setzt: ['Rahmen'],
          fest: 'schrauben',
          text: S(
            'Der Rahmen mit dem Falz',
            'Vier Bohlen an den Ecken überblatten und auf das Gestell legen. Innen einen Falz von 1 cm fräsen, darauf liegt nachher das Feld. Von unten mit Nutklötzen halten.',
            `Oben sind es überall ${cm(75)} bis zum Boden.`,
            'Den Rahmen dicht um das Hirnholz bauen. Es quillt und drückt ihn auseinander.',
            '',
            ['Oberfräse', AS, WW],
            ['8 Nutklötze', '8 Schrauben 5 × 50']
          ),
        },
        {
          id: 'feld',
          ph: 3,
          min: 240,
          warten: 24,
          setzt: ['Hirnholzfeld'],
          fest: 'klopfen',
          text: S(
            'Klotz an Klotz verleimen',
            `Leisten zu Platten leimen, quer in Streifen von 4,5 cm sägen, jeden zweiten Streifen umdrehen und wieder verleimen${o.bild === 'ruhig' ? '' : ', die dunklen Klötze an ihren Platz'}. Das fertige Feld plan fräsen und mit 3 mm Luft ringsum einlegen.`,
            'Die Ringe laufen von Klotz zu Klotz anders. Kein Klotz steht vor, wenn man mit dem Fingernagel darüberfährt.',
            'Hirnholz durch den Dickenhobel schieben. Es splittert hinten aus und kann herausschlagen.',
            'An der Kreissäge mit Schiebestock arbeiten, die Streifen sind schmal.',
            ['Tischkreissäge', 'Zwingen', 'Oberfräse mit Schlitten'],
            ['wasserfester Leim, 0,5 l']
          ),
        },
        {
          id: 'oel',
          ph: 3,
          min: 60,
          warten: 24,
          griffe: [
            ['streichen', -0.2, o.d / 2, 0.75],
            ['streichen', 0.2, o.d / 2, 0.75],
          ],
          text: S(
            'Dreimal ölen',
            'Mit Korn 150 schleifen, dann Öl auftragen, bis das Hirnholz nichts mehr nimmt. Zwischen den Schichten einen Tag warten. Unten genauso ölen wie oben.',
            'Nach der dritten Schicht leuchten die Ringe wie nass.',
            'Den Tisch gleich in den Regen stellen. Eine Haube kostet wenig und spart das Abschleifen.',
            'Ölige Lappen flach draußen trocknen lassen.',
            ['Exzenterschleifer', 'Lappen'],
            ['Hartwachsöl']
          ),
        },
      ],
      annahmen: ['Zapfen, Nutklötze und der Falz sind nicht gezeichnet.'],
    }),
  };
  const kueche = (o, I) => {
    const M = (I.I && I.I.module) || ['arbeit'],
      hz = M.includes('holz'),
      nH = M.filter(a => a !== 'holz').length,
      gas = M.includes('gas'),
      sp = M.includes('spuele'),
      ab = M.includes('arbeit'),
      viele = M.length > 1;
    const st = [];
    if (nH)
      st.push(
        {
          id: 'fuesse',
          ph: 1,
          min: 60 * nH,
          setzt: ['Fußplatte'],
          art: 'legen',
          fest: 'klopfen',
          pruef: 'wasserwaage',
          text: S(
            'Steinfüße in die Waage',
            `Den Platz 15 cm tief ausheben, Schotter stampfen und die kleinen Platten legen, vier unter jeden Schrank. ${viele ? 'Eine Schnur vom ersten zum letzten hält die Flucht.' : 'Sie halten das Holz vom nassen Boden weg.'}`,
            'Eine lange Latte liegt auf allen Platten auf und zeigt keine Steigung.',
            'Das Holz direkt auf den Boden stellen. In fünf Jahren sind die Füße weich.',
            '',
            ['Spaten', 'Handstampfer', WW, 'Gummihammer'],
            [`${nH * 4} kleine Platten 14 × 14`, 'Schotter 0/32']
          ),
        },
        {
          id: 'gestelle',
          ph: 1,
          min: 90 * nH,
          setzt: ['Eckpfosten', 'Riegel'],
          leute: 3,
          text: S(
            viele ? 'Ein Gestell nach dem anderen' : 'Das Gestell',
            'Vier Pfosten 7 × 7 cm, oben und unten Riegel, an jeder Ecke zwei Schrauben. Jedes Gestell für sich zusammenbauen, auf die Platten stellen und dann mit dem Nachbarn verschrauben.',
            `Alle Oberkanten liegen gleich hoch, bei ${cm(84.5)}. Mit der Platte sind es 90.`,
            'Nach Augenmaß aneinanderreihen. Ein Zentimeter am Anfang ist am Ende eine Handbreit.',
            '',
            [AS, 'Winkel', 'Zwingen', WW],
            [`${nH * 4} Kanthölzer 7 × 7`, `${nH * 24} Schrauben 6 × 120`]
          ),
        },
        {
          id: 'bretter',
          ph: 1,
          min: 75 * nH,
          setzt: ['Bodenbrett', 'Rückwand', 'Seitenwand', 'Zwischenboden'],
          leute: 3,
          text: S(
            'Böden, Rücken und Seiten mit Luft',
            'Die Böden aus Leisten legen, Rücken und Seiten waagerecht verschalen, überall mit einem Finger Fuge. So zieht der Wind durch, und nichts schimmelt.',
            gas
              ? 'Unten beim Gaskocher bleiben zwei Handflächen offen. Gas ist schwerer als Luft und muss abfließen können.'
              : 'Nach einem Regen ist innen am nächsten Tag alles trocken.',
            'Die Rückwand dicht schließen. Dahinter wachsen Schimmel und Mäuse.',
            '',
            [AS, 'Abstandsklotz 1 cm', 'Kappsäge'],
            [`${de(nH * 2.1, 1)} m² Lärchenbretter 2,4 cm`]
          ),
        }
      );
    if (hz)
      st.push({
        id: 'herd',
        ph: 1,
        min: 360,
        warten: 72,
        setzt: ['Herdmauer', 'Feuerboden', 'Schutzblech'],
        fest: 'klopfen',
        pruef: 'wasserwaage',
        leute: 3,
        text: S(
          'Den Herd mauern',
          'Ein Fundament bis in 80 cm Tiefe, es ist nicht gezeichnet. Darauf zwei Wangen und die Rückwand aus Klinker, auf halber Höhe der Boden aus Schamotte. Zum Holz daneben kommt auf jeder Seite ein Blech auf Abstandhaltern: Dahinter zieht Luft, und das Holz bleibt kühl.',
          'Jede Schicht liegt in der Waage, und die Fugen sind versetzt.',
          'Mit normalem Mörtel im Feuerraum mauern. Er zerfällt nach dem dritten Feuer zu Sand.',
          'Mörtel ätzt. Handschuhe und Brille tragen.',
          ['Maurerkelle', WW, 'Gummihammer', 'Fugeisen'],
          ['Klinker und Schamotte', 'Schamottemörtel']
        ),
      });
    if (nH || hz)
      st.push({
        id: 'platte',
        ph: 2,
        min: 120 + 60 * M.length,
        setzt: ['Arbeitsplatte', 'Herdplatte'],
        leute: 3,
        text: S(
          nH ? 'Die Bohle auflegen' : 'Die Gussplatte auflegen',
          nH
            ? `${TROCKEN(I)} Die Rinde abschälen, die Baumkante zeigt nach vorn. Zu dritt auflegen, von unten in Langlöchern verschrauben. ${sp || gas ? 'Dann nach Schablone die Öffnungen aussägen: Ecken bohren, Stichsäge dazwischen, Schnittkanten zweimal ölen.' : 'Danach zweimal ölen, auch von unten.'}${hz ? ' Über dem Herd liegt eine Platte aus Guss mit Luft ringsum.' : ''}`
            : 'Die Platte liegt lose auf den Wangen, ringsum mit 5 mm Luft. Guss dehnt sich in der Hitze.',
          nH
            ? 'Ein nasser Lappen hinterlässt Perlen und keinen dunklen Fleck.'
            : 'Sie lässt sich mit zwei Fingern verschieben und klappert nicht.',
          nH
            ? 'Die Schnittkanten im Loch vergessen. Dort läuft das Wasser hin, und dort fängt es an zu faulen.'
            : 'Sie einmauern. Beim ersten Feuer reißt die Mauer.',
          'Die Bohle wiegt mehr als ein Mensch. Zu dritt oder zu viert tragen.',
          ['Zieheisen', 'Stichsäge', AS, 'Exzenterschleifer'],
          [...(nH ? [`Bohle ${I.holz} 5,5 cm`, '1 l Hartwachsöl'] : []), ...(hz ? ['Herdplatte aus Guss'] : [])]
        ),
      });
    if (nH) {
      if (M.some(a => a === 'gas' || a === 'spuele'))
        st.push({
          id: 'tueren',
          ph: 2,
          min: 90,
          setzt: ['Türblatt'],
          text: S(
            'Türen aus stehenden Brettern',
            'Vier Bretter mit einer Querleiste zum Türblatt verbinden und mit Bändern an die Pfosten hängen. Die Leisten sitzen innen und sind nicht gezeichnet.',
            'Beide Flügel schließen mit gleicher Fuge und bleiben offen stehen, wo man sie loslässt.',
            'Die Bretter dicht an dicht setzen. Nach dem ersten Regen klemmt die Tür.',
            '',
            [AS, 'Winkel', 'Zwingen'],
            ['Bänder aus Edelstahl', 'Bretter 2,4 cm']
          ),
        });
      if (o.regal !== 'ohne' && (ab || sp))
        st.push({
          id: 'regal',
          ph: 2,
          min: 90,
          setzt: ['Regalpfosten', 'Regalbrett'],
          text: S(
            'Das Regal dahinter',
            'Zwei Pfosten durch die Platte auf die Riegel stellen und verschrauben, darauf Bretter mit Baumkante auf kleinen Winkeln. Das untere hängt so hoch, dass keiner mit der Stirn daran stößt.',
            'Mit gestrecktem Arm erreicht man das oberste Brett, ohne sich zu recken.',
            'Es nur an der Rückwand anschrauben. Mit zwanzig Gläsern darauf kippt es nach vorn.',
            '',
            [AS, WW, 'Bohrer 8 mm'],
            ['Bretter 3,2 cm mit Baumkante', 'Winkel aus Stahl, zwei je Brett']
          ),
        });
    }
    if (o.dach2 === 'mit')
      st.push({
        id: 'dachpfosten',
        ph: 2,
        min: 300,
        setzt: ['Dachpfosten', 'Kragbalken', 'Dachstrebe', 'Pfette'],
        leute: 4,
        pruef: 'wasserwaage',
        text: S(
          'Zwei Pfosten tragen das Dach',
          'Zwei Fundamente von 40 × 40 × 80 cm mit Pfostenträgern, sie sind nicht gezeichnet. Die Pfosten 14 × 14 cm aufstellen, die Balken schräg nach vorn auflegen und jeden mit zwei Streben abstützen. Darüber die Pfetten.',
          'An der Vorderkante mit ganzem Gewicht ziehen: Sie gibt höchstens einen Zentimeter nach.',
          'Die Streben weglassen, weil sie im Weg sind. Der erste Schnee drückt das Dach nach vorn herunter.',
          'Die Balken mit zwei Leuten auf Leitern und zweien am Boden heben. Vorher abstützen.',
          ['Zimmermannswinkel', 'Stemmeisen', AS, '2 Stehleitern'],
          ['2 Pfosten 14 × 14', '2 Balken 10 × 16', '2 Pfostenträger', '16 Schrauben 8 × 240']
        ),
      });
    if (o.dach2 === 'mit')
      st.push({
        id: 'dach',
        ph: 3,
        min: 240,
        setzt: ['Dachschalung', 'Dachdeckung'],
        leute: 3,
        text: S(
          'Schalung und Blech',
          'Die Schalbretter von hinten nach vorn auf die Pfetten schrauben, darauf eine Trennlage und das Blech. Das Wasser läuft nach hinten ab, vom Koch weg.',
          'Mit der Gießkanne prüfen: Es tropft nur an der hinteren Kante.',
          'Das Blech an beiden Seiten festschrauben. In der Sonne dehnt es sich und knallt.',
          'Blechkanten schneiden wie Messer. Handschuhe tragen.',
          ['Blechschere', AS, 'Schlagschnur'],
          ['Schalung 2,4 cm', 'Stehfalzblech']
        ),
      });
    if (sp)
      st.push({
        id: 'spuele',
        ph: 3,
        min: 120,
        setzt: ['Becken', 'Hahn'],
        leicht: 3,
        text: S(
          'Becken und Hahn',
          'Das Becken in einen Streifen Dichtmasse setzen, den Hahn mit dem Gartenschlauch verbinden. Der Abfluss führt in einen Eimer oder ein Kiesbett. Vor dem Frost alles leer laufen lassen.',
          'Das Becken bis zum Rand füllen und ablassen. Unten bleibt der Schrank trocken.',
          'Spülwasser mit Fett in den Bach leiten. Das ist verboten und schadet allem, was darin lebt.',
          '',
          ['Rohrzange', 'Kartuschenpresse', 'Bohrkrone 35 mm'],
          ['Spülbecken mit Ablauf', 'Hahn', 'Dichtmasse']
        ),
      });
    if (gas)
      st.push({
        id: 'gas',
        ph: 3,
        min: 60,
        setzt: ['Kochfeld', 'Pfanne'],
        leicht: 6,
        text: S(
          'Den Kocher anschließen',
          'Das Kochfeld einlegen, Schlauch und Druckminderer anschrauben. Die Flasche steht aufrecht im Schrank nebenan, der unten offen ist.',
          'Seifenwasser auf jede Verbindung pinseln. Wo es Blasen wirft, ist es undicht.',
          'Mit dem Feuerzeug nach dem Leck suchen. Das hat schon Häuser gekostet.',
          'Nach dem Kochen das Ventil an der Flasche schließen, nicht nur den Knopf.',
          ['Gabelschlüssel', 'Pinsel'],
          ['Gaskochfeld', 'Schlauch und Druckminderer', 'Seifenwasser']
        ),
      });
    if (hz)
      st.push({
        id: 'feuer',
        ph: 3,
        min: 60,
        setzt: ['Rauchrohr', 'Feuer', 'Scheit'],
        fest: 'klopfen',
        leicht: 5,
        text: S(
          'Rohr aufsetzen, klein anfeuern',
          'Das Rauchrohr mit der Haube aufstecken und unten verschrauben. Das erste Feuer bleibt klein und brennt eine Stunde, damit der Mörtel trocknet. Unter dem Feuerraum trocknet das Holz für morgen.',
          'Der Rauch steigt im Rohr auf und kommt nicht vorn heraus.',
          'Gleich kräftig heizen. Das Wasser in den Fugen wird zu Dampf und sprengt sie.',
          'Ein Eimer Wasser steht daneben. Bei Waldbrandgefahr bleibt der Herd aus.',
          [AS, 'Feuerzange'],
          ['Rauchrohr 13 cm mit Haube', 'trockenes Buchenholz']
        ),
      });
    st.push({
      id: 'einraeumen',
      ph: 3,
      min: 45,
      setzt: [
        'Stirnholzbrett',
        'Messerblock',
        'Brot',
        'Messer',
        'Griff',
        'Hakenleiste',
        'Geschirr',
        'Gewürzglas',
        'Kiste',
        'Vorrat',
        'Topf',
      ],
      fest: 'klopfen',
      leicht: 1.5,
      griffe: [
        ['schauen', -0.3, o.d / 2 + 0.1, 0.9],
        ['schauen', 0.4, o.d / 2 + 0.1, 0.9],
      ],
      text: S(
        ab ? 'Stirnholzbrett einlegen, einräumen' : 'Einräumen und probekochen',
        `${ab ? 'Das Stirnholzbrett liegt in einer flachen Tasche und steht einen Finger breit vor, so lässt es sich herausnehmen und die Krümel wischt man daneben weg. ' : ''}Haken für Pfannen und Kellen, was man oft braucht, auf Griffhöhe, Schweres nach unten.`,
        'Einmal eine Zwiebel schneiden, anbraten und abspülen, ohne einen Schritt zu viel.',
        'Holz und Gewürze im Winter draußen lassen. Bretter und Gläser gehen ins Haus, eine Haube kommt darüber.',
        '',
        [AS, 'Lappen'],
        [...(ab ? ['1 Stirnholzbrett'] : []), 'Haken', 'Speiseöl für das Holz']
      ),
    });
    return {
      platzMin: 90,
      platz: S(
        'Platz wählen, Hölzer zuschneiden',
        `Die Küche braucht ${de(o.w)} × ${m(o.d)} und davor zwei Schritte Platz. Sie steht mit dem Rücken zum Wind, das Haus ist nah genug zum Tragen. ${I.stamm.d > 60 ? `Die Platte kommt aus einem Stamm ${I.holz}, ${de(I.stamm.d, 0)} cm stark.` : ''}`,
        'Mit vier Stühlen probestehen: Zwei Leute kommen aneinander vorbei.',
        'Sie unter einen Baum mit Harz oder Früchten stellen. Alles, was fällt, landet im Topf.',
        hz ? 'Der Herd braucht fünf Meter zu Hecke, Schuppen und Wald. Vorher bei der Gemeinde fragen.' : '',
        [BAND, 'Kappsäge', 'zwei Böcke'],
        ['Kanthölzer und Bretter Lärche', ...(nH ? ['1 Bohle mit Baumkante'] : [])]
      ),
      schritte: st,
      annahmen: ['Fundamente, Schläuche, Bänder und Schrauben der Küche sind nicht gezeichnet.'],
    };
  };
  for (const id of ['hirnkueche', 'hirnkueche-ecke', 'hirnkueche-bogen', 'kuechenmodul']) PLAN[id] = kueche;
  return { plan, typen: Object.keys(PLAN) };
})();
if (typeof window !== 'undefined') window.GBHIRNWERK = GBHIRNWERK;

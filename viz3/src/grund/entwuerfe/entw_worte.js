// ===================== planer: what the ready-made gardens say about themselves on any property (ENTWWORTE, pure) =====================
// Their texts were written for one garden: „am Bach steht Holunder“, „unter der alten Kirsche“, „ein Feuer mit drei Sesseln“. Here a garden says what it is – and of its parts
// only those that found room (what is in the finished garden, not what the recipe wished for).
//   ENTWWORTE.karten(G)            the cards of the shelf: name, idea, text of each garden in G are replaced by general ones
//   ENTWWORTE.anfang(id, idee)     how the text of the finished garden begins      idee: { stuecke, items }
import { T } from '../grund_text.js';
export const ENTWWORTE = (() => {
  const BEET = 'wegbeete randbeete';
  // k: what it is; t: [pieces, types or things of which one must be there, what is said then]; d: whole sentences after it (true: always)
  const W = {
    waldgarten: {
      idee: 'Obst, Beeren und Kräuter in Inseln, die einander helfen.',
      kurz: 'Lichtung, essbare Inseln, Beeren',
      k: 'Ein Garten, der nach ein paar Jahren vieles allein macht',
      t: [
        ['waldlichtung', 'in der Mitte eine helle Wiese mit einer Bank'],
        ['insel-sonne insel-schatten lichtungsbaeume waldgarten', 'ringsum Inseln aus Obst, Beeren und Kräutern'],
        [BEET, 'Beete mit Stauden, die jedes Jahr von selbst wiederkommen'],
        ['wildecke igelhaus', 'eine Ecke für Igel und Kröten'],
      ],
    },
    abendgarten: {
      idee: 'Laternen am Weg, und was blüht, blüht weiß: So bleibt der Garten hell, wenn die Sonne weg ist.',
      k: 'Ein Garten für die Stunden nach der Arbeit',
      t: [
        ['feuerrund', 'ein Feuer mit Sesseln und Stammbänken'],
        ['tafelrund', 'ein Tisch unter Lichtern'],
        ['lichterweg', 'Laternen am Weg'],
      ],
      d: [[BEET, 'In den Beeten blüht es weiß über silbernem Laub.']],
    },
    haengematte: {
      idee: 'Hohes Gras und eine Hängematte. Mehr braucht es nicht.',
      k: 'Ein Garten zum Nichtstun',
      t: [
        ['haengematte haengeplatz', 'eine Hängematte, ein Buch und ein Licht'],
        ['wiesen', 'ringsum hohes Gras'],
        [BEET, 'Beete mit Gräsern'],
      ],
      d: [[true, 'Wenig Arbeit, viel Ruhe.']],
    },
    duftgarten: {
      idee: 'Eine Bank, und ringsum in Griffweite alles, was duftet.',
      k: 'Ein Garten für die Nase',
      t: [
        ['duftrund', 'eine Bank in der Mitte, um sie herum runde Beete mit Kräutern und Rosen'],
        [BEET, 'Beete in Blau, Violett und Rosa, an denen man im Vorbeigehen streift'],
      ],
    },
    bachgarten: {
      name: 'Wassergarten',
      idee: 'Wasser, eine Bank am Ufer und Beete mit allem, was nasse Füße mag.',
      kurz: 'Teich, feuchte Beete, Bank am Ufer',
      k: 'Ein Garten am Wasser',
      t: [
        ['teichplatz', 'ein Teich und eine Bank, die übers Wasser schaut'],
        ['zinkwannenteich', 'eine Zinkwanne als kleiner Teich'],
        [BEET, 'Beete mit Iris, Blutweiderich und Taglilien'],
        ['wiesen', 'hohes Gras bis ans Ufer'],
      ],
    },
    waldrandgarten: {
      idee: 'Ein Stück Waldrand schützt eine offene Wiese: Bäume, davor Sträucher, davor Blumen.',
      k: 'Ein Stück Waldrand im eigenen Garten',
      t: [
        ['waldrand', 'hinten Bäume, davor Sträucher mit Beeren, davor ein Saum aus Blumen'],
        ['wiesen', 'davor eine offene Wiese'],
        ['ruhebaum', 'eine Bank unter den Kronen'],
        ['tafelrund', 'ein Tisch unter einer Lichterkette'],
      ],
    },
    rosenbogen: {
      idee: 'Rosen am Weg, Rosen am Platz, und dazwischen Lavendel und Rittersporn.',
      kurz: 'Rosenbeete, Lavendel, Obst',
      k: 'Ein üppiger Garten voller Rosen',
      t: [
        ['bogenweg', 'Rosenbögen über dem Hauptweg'],
        [BEET, 'Beete mit Rosen, Lavendel und Rittersporn'],
        ['obstwiese', 'Obst in der Wiese'],
        ['beeren', 'Beeren zum Naschen'],
      ],
    },
    bienenwiese: {
      idee: 'Blumen statt Rasen, und gemäht wird nur, wo man geht.',
      k: 'Ein Garten für Bienen und Hummeln',
      t: [
        ['wiesen', 'Wiesen aus Margeriten, Mohn, Kornblumen und Gräsern'],
        ['bienenhuegel', 'ein sanfter Hügel mit einer Bank an seinem Fuß'],
        ['bienen insektenhotel insektenhaus', 'ein Haus für Insekten'],
        ['wildhecke', 'eine Hecke aus wilden Sträuchern'],
      ],
    },
    familiengarten: {
      idee: 'Tisch, Bank und Terrasse schauen dorthin, wo gespielt wird.',
      kurz: 'Spielwiese, Sandkasten, Naschbeeren',
      k: 'Ein Garten für Große und Kleine',
      t: [
        ['spielwiese', 'eine Spielwiese in einer weichen Form'],
        ['schaukel', 'eine Schaukel'],
        ['sandkasten', 'ein Sandkasten'],
        ['sz-tipi bohnentipi', 'ein Tipi'],
        ['kinderbeete', 'kleine Beete zum Selbergärtnern'],
        ['beeren', 'Beeren in Griffhöhe'],
        ['tafelrund', 'ein langer Tisch für alle'],
        ['kesselfeuer', 'ein Kessel über dem Feuer'],
      ],
    },
    sternengarten: {
      idee: 'Liegen unter offenem Himmel, ringsum Gräser, und alle Lichter bleiben tief am Boden.',
      kurz: 'Liegen, Gräser, weiter Himmel',
      k: 'Ein ruhiger, moderner Garten für die Nacht',
      t: [
        ['sternplatz', 'ein rundes Holzdeck unter dem weitesten Himmel, zwei Liegen, eine Decke'],
        [`${BEET} gehoelz`, 'Gräser, die sich bei jedem Wind bewegen'],
      ],
      d: [[true, 'Die Lichter bleiben unten, damit die Sterne bleiben.']],
    },
    tafelgarten: {
      idee: 'Alles führt zum Tisch: das Licht darüber, die Blumen für die Vase am Rand.',
      kurz: 'Lange Tafel, Lichterketten, Blumen',
      k: 'Ein Garten für Gäste',
      t: [
        ['tafelrund', 'eine lange Tafel unter Lichterketten'],
        ['pizzaofen', 'ein Lehmofen für Brot und Pizza'],
        ['feuerkorb', 'für später ein Feuerkorb'],
        [BEET, 'Beete mit Dahlien, Stockrosen und Margeriten für die Vase'],
      ],
    },
    bauerngarten: {
      idee: 'Kräuter, Gemüse und Blumen in einem Beet, Obst gleich daneben.',
      k: 'Ein Bauerngarten',
      t: [
        ['wegekreuz', 'ein Wegekreuz mit vier Beeten für Gemüse und Blumen, eingefasst von niedrigen Hecken'],
        [BEET, 'bunte Beete am Weg'],
        ['obstwiese', 'Obst in der Wiese'],
        ['beeren', 'Beeren'],
      ],
    },
    naturgarten: {
      idee: 'Wiese statt Rasen, heimische Sträucher, Wasser: Hier darf wachsen, was hier zu Hause ist.',
      k: 'Ein Naturgarten',
      t: [
        ['wiesen', 'Blumenwiesen statt Rasen'],
        ['teichplatz', 'ein Teich'],
        ['wildhecke', 'eine Hecke aus wildem Obst'],
        ['gehoelz waldgarten', 'heimische Bäume und Sträucher'],
        ['bienen totholz insektenhotel', 'Plätze für Insekten'],
      ],
      d: [[true, 'Wenig Arbeit, viel Leben.']],
    },
    japanisch: {
      idee: 'Wenig, und das mit Bedacht: Holz, Kies, Steine und viel Ruhe.',
      kurz: 'Kies, Steine, Ruhe',
      k: 'Nach japanischem Vorbild, mit Pflanzen, die hier wachsen',
      t: [
        ['kiesgarten', 'eine Kiesfläche mit Steinen'],
        ['teichplatz', 'Wasser'],
        ['laube', 'eine Laube aus dunklem Holz'],
        ['gehoelz', 'wenige ausgesuchte Gehölze'],
        [BEET, 'Beete mit Gräsern und ruhigem Grün'],
      ],
    },
    modern: {
      idee: 'Eine Rasenbucht, ein Band aus Gräsern, klare Kanten.',
      kurz: 'Rasenbucht, Gräser, klare Kanten',
      k: 'Weich und modern',
      t: [
        ['achse', 'ein Rasen in einer großen Bucht'],
        [BEET, 'Bänder aus Gräsern und Stauden'],
        ['wolkenhecke', 'eine Hecke wie eine Wolke'],
        ['gehoelz', 'wenige ausgesuchte Gehölze'],
      ],
    },
    landhaus: {
      idee: 'Staudenbeete, die mit jedem Monat ihre Farbe wechseln, und dazwischen ein Rasen wie ein See.',
      kurz: 'Rasen, Staudenbeete, Hecken',
      k: 'Ein englischer Landhausgarten',
      t: [
        ['rabatten', 'ein Rasen wie ein See mit tiefen Staudenbeeten an seinen Ufern'],
        [BEET, 'Beete mit Rosen und Stauden'],
        ['rosenbogen', 'ein Rosenbogen über dem Weg'],
        ['laube laube-veranda', 'eine weiße Laube'],
        ['pergola', 'eine Pergola'],
        ['sichthecke', 'Hecken'],
      ],
    },
    selbstversorger: {
      k: 'Ein Garten zum Ernten',
      t: [
        ['gewaechshaus', 'ein Gewächshaus'],
        ['hochbeet', 'Hochbeete in der Sonne'],
        ['kuechengarten', 'Gemüsebeete'],
        ['obstwiese', 'Obst mit seinen Befruchtern'],
        ['beeren waldgarten', 'Beeren'],
        ['kompost', 'Kompost'],
        ['wassertank', 'Regenwasser zum Gießen'],
      ],
    },
    mediterran: {
      idee: 'Warmer Kies, graues Laub und ein Tisch im Freien: ein Stück Süden, das den Winter übersteht.',
      kurz: 'Kies, Lavendel, Tisch im Freien',
      k: 'Mediterran mit winterharten Pflanzen',
      t: [
        ['kiesgarten', 'ein Platz aus Kies'],
        ['feuerkorb', 'ein Feuerkorb'],
        [BEET, 'Lavendel, Thymian und Fetthenne'],
        ['pergola', 'eine Pergola über dem Tisch'],
      ],
    },
    wald: {
      idee: 'Eine Lichtung zwischen Bäumen, und an ihrem Rand ein Platz in der Abendsonne.',
      kurz: 'Lichtung, Kiefern, Holz',
      k: 'Ein Garten nach skandinavischem Vorbild',
      t: [
        ['lichtung', 'eine Lichtung zwischen Kiefern und Ebereschen'],
        ['gaestehaus blockhaus pulthaus sauna', 'ein kleines Haus aus Holz'],
        ['totholz', 'altes Holz für Käfer und Wildbienen'],
        [BEET, 'ruhige Beete mit Gräsern'],
      ],
    },
  };
  const liste = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + T(' und ') + L[L.length - 1]);
  // the names of all that is in a finished garden: its pieces, the types of its things, the loose things
  function drin(idee) {
    const S = new Set(idee.stuecke || []);
    for (const it of idee.items || []) {
      S.add(it.typ.replace(/-frei$/, ''));
      S.add(it.st);
      if (it.typ === 'ding') for (const m of (it.o && it.o.moebel) || []) S.add(m.d);
    }
    return S;
  }
  function satz(id, hat) {
    const w = W[id];
    if (!w) return null;
    const da = q => q === true || q.split(' ').some(hat),
      t = w.t.filter(([q]) => da(q)).map(q => T(q[1])),
      d = (w.d || []).filter(([q]) => da(q)).map(q => T(q[1]));
    return [T(w.k) + (t.length ? ': ' + liste(t) : '') + '.', ...d].join(' ');
  }
  function anfang(id, idee) {
    const S = drin(idee);
    return satz(id, n => S.has(n));
  }
  function karten(G) {
    for (const g of G) {
      const w = W[g.id];
      if (!w) continue;
      Object.assign(g, {
        name: T(w.name || g.name),
        idee: T(w.idee || g.idee),
        kurz: T(w.kurz || g.kurz),
        hier: '',
        bild: false, // (the photos show another plot: the card has the plan of this one)
        text: satz(g.id, () => true),
      });
    }
    return G;
  }
  return { karten, anfang, W };
})();

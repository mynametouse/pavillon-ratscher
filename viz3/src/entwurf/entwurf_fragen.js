// ===================== entwurf 8: what one asks before drawing (ENTFRAGEN, pure) =====================
// Falko, 28.12.2026, 0:51: „Außerdem sollte es die Möglichkeit haben, Fragen zu beantworten und Zusatzinfos zu geben, die dem Planer helfen, auf Bedarfe und Anforderungen und Gegebenheiten noch besser
// einzugehen.“ Nothing has to be answered: every question has an answer the plot itself suggests. Each answer changes the programme, and one sees at once what it does.
//   ENTFRAGEN.FRAGEN              [{ id, frage, warum, viele, alt, opt: [{ id, name, wirkt(W, L) }], vorschlag(L) → id | [ids] }]     alt: no longer asked, but what was answered still holds
//   ENTFRAGEN.ZEIGEN              what one can point at on the plan: [{ id, name, satz }] → info of ENTLAGE.lies { kueche, eingang, blick, einblick, laut, nass, frei }
//   ENTFRAGEN.programm(L, K, antworten)   → W, the programme a design is drawn with; W.fest: what somebody asked for himself
//   ENTFRAGEN.naechste(L, antworten)      the question that changes most now, or null
import { ENTWUNSCH } from './entwurf_wuensche.js';
export const ENTFRAGEN = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FRAGEN = [
    {
      id: 'wer',
      frage: 'Für wen ist der Garten?',
      warum: 'Danach richten sich Größe der Terrasse, Rasen und Wege.',
      viele: true,
      opt: [
        { id: 'zwei', name: 'Für uns zwei', wirkt: W => { W.personen = 2; } }, // prettier-ignore
        { id: 'kinder', name: 'Mit kleinen Kindern', wirkt: W => { W.personen = Math.max(W.personen, 4); W.spiel = W.fest.spiel = true; W.wasser = false; W.kinder = true; } }, // prettier-ignore
        { id: 'gaeste', name: 'Oft mit Gästen', wirkt: W => { W.personen = Math.max(W.personen, 8); } }, // prettier-ignore
        { id: 'alt', name: 'Bequem, auch im Alter', wirkt: W => { W.stufenlos = true; W.pflege = 1; W.hochbeet = true; } }, // prettier-ignore
        { id: 'hund', name: 'Mit Hund', wirkt: W => { W.hund = true; W.zaun = true; } }, // prettier-ignore
      ],
      vorschlag: () => [],
    },
    {
      id: 'wuensche',
      frage: 'Was möchtest du hier machen?',
      warum: 'Was du anklickst, bekommt den besten Platz. Der Plan daneben wächst mit.',
      viele: true,
      opt: ENTWUNSCH.LISTE.map(w => ({ id: w.id, name: w.name, wirkt: (W, L) => ENTWUNSCH.wirkt(w.id, W, L) })), // (entwurf_wuensche.js)
      vorschlag: () => [],
    },
    {
      id: 'wofuer',
      alt: true,
      frage: 'Was soll er können?',
      warum: 'Was angekreuzt ist, bekommt den besten Platz. Alles andere kommt nur, wenn es passt.',
      viele: true,
      opt: [
        { id: 'gemuese', name: 'Gemüse ernten', wirkt: (W, L) => { W.gemuese = Math.max(W.gemuese, clamp(L.typ.garten * 0.07, 7, 60)); W.fest.gemuese = true; } }, // prettier-ignore
        { id: 'obst', name: 'Obst und Beeren', wirkt: W => { W.obst = W.fest.obst = true; } }, // prettier-ignore
        { id: 'spiel', name: 'Spielen', wirkt: W => { W.spiel = W.fest.spiel = true; } }, // prettier-ignore
        { id: 'wasser', name: 'Wasser', wirkt: W => { W.wasser = W.fest.wasser = !W.kinder; W.ohneWasser = !!W.kinder; } }, // prettier-ignore
        { id: 'feuer', name: 'Feuer am Abend', wirkt: W => { W.feuer = W.fest.feuer = true; } }, // prettier-ignore
        { id: 'natur', name: 'Tiere und Blüten', wirkt: W => { W.natur = true; } }, // prettier-ignore
      ],
      vorschlag: () => [],
    },
    {
      id: 'haus',
      alt: true,
      frage: 'Soll ein Häuschen dazu?',
      warum: 'Es bekommt einen Platz am Rand, mit dem Rücken zur Grenze und dem Blick in den Garten.',
      opt: [
        { id: 'nein', name: 'Nein', wirkt: W => { W.haus = null; W.fest.haus = false; } }, // prettier-ignore
        { id: 'pavillon', name: 'Laube zum Sitzen', wirkt: W => { W.haus = 'pavillon'; W.fest.haus = true; } }, // prettier-ignore
        { id: 'sauna', name: 'Sauna', wirkt: W => { W.haus = 'sauna'; W.fest.haus = true; } }, // prettier-ignore
        { id: 'gewaechs', name: 'Gewächshaus', wirkt: W => { W.haus = 'gewaechs'; W.fest.haus = true; } }, // prettier-ignore
        { id: 'werkstatt', name: 'Werkstatt', wirkt: W => { W.haus = 'werkstatt'; W.fest.haus = true; } }, // prettier-ignore
      ],
      vorschlag: () => null,
    },
    {
      id: 'pflege',
      frage: 'Wie viel Zeit hast du für den Garten?',
      warum: 'Beete und Rasen machen am meisten Arbeit, Wiese und Sträucher am wenigsten.',
      opt: [
        { id: 'wenig', name: 'Eine Stunde in der Woche', wirkt: W => { W.pflege = 1; } }, // prettier-ignore
        { id: 'mittel', name: 'Zwei bis drei Stunden', wirkt: W => { W.pflege = 2; } }, // prettier-ignore
        { id: 'viel', name: 'So viel es braucht, gern', wirkt: W => { W.pflege = 3; } }, // prettier-ignore
      ],
      vorschlag: () => 'mittel',
    },
    {
      id: 'form',
      frage: 'Welche Linien magst du?',
      warum: 'Ohne Antwort nimmt jeder Garten die Form, die zu deinem Grundstück passt.',
      opt: [
        { id: 'weich', name: 'Geschwungen', wirkt: () => {} }, // (entwurf_vorlagen.js LINIEN) // prettier-ignore
        { id: 'rund', name: 'Runde Räume', wirkt: () => {} }, // prettier-ignore
        { id: 'gerade', name: 'Gerade', wirkt: () => {} }, // prettier-ignore
        { id: 'schraeg', name: 'Über Eck', wirkt: () => {} }, // prettier-ignore
      ],
      vorschlag: () => null,
    },
    {
      id: 'schutz',
      frage: 'Wie offen darf er sein?',
      warum: 'Entscheidet über Hecken und darüber, wo die Sitzplätze liegen.',
      opt: [
        { id: 'geschuetzt', name: 'Niemand soll hereinsehen', wirkt: W => { W.hecke = 1.8; W.schutz = true; } }, // prettier-ignore
        { id: 'halb', name: 'Geschützt, wo wir sitzen', wirkt: W => { W.hecke = 1.6; } }, // prettier-ignore
        { id: 'offen', name: 'Offen zur Landschaft', wirkt: W => { W.hecke = 0.9; } }, // prettier-ignore
      ],
      vorschlag: L => ((L.site.neigh || []).length ? 'halb' : 'offen'),
    },
    {
      id: 'bestand',
      frage: 'Was wird aus dem, was schon da ist?',
      warum: 'Alte Bäume und gute Wege sparen Jahre und Geld.',
      opt: [
        { id: 'bleibt', name: 'Alles bleibt', wirkt: () => {} }, // prettier-ignore
        { id: 'wege', name: 'Wege und Terrasse dürfen neu', wirkt: W => { W.neu = true; } }, // prettier-ignore
      ],
      vorschlag: () => 'bleibt',
    },
    {
      id: 'schuppen',
      frage: 'Brauchst du Platz für Geräte?',
      warum: 'Rasenmäher, Räder und Möbel wollen im Winter ins Trockene.',
      opt: [
        { id: 'ja', name: 'Ja, ein Schuppen', wirkt: W => { W.schuppen = true; } }, // prettier-ignore
        { id: 'nein', name: 'Nein, habe ich schon', wirkt: W => { W.schuppen = false; } }, // prettier-ignore
      ],
      vorschlag: L => ((L.site.buildings || []).some(b => b !== L.haus) ? 'nein' : 'ja'),
    },
  ];
  const ZEIGEN = [
    { id: 'kueche', name: 'Hier ist die Küche', satz: 'Kräuter und Gemüse rücken in ihre Nähe.', eins: true },
    { id: 'eingang', name: 'Hier ist die Haustür', satz: 'Der Weg vom Tor führt dorthin.', eins: true },
    { id: 'blick', name: 'Schöner Blick', satz: 'Dort bleibt es offen, und der Sitzplatz schaut hin.' },
    {
      id: 'einblick',
      name: 'Hier sieht jemand herein',
      satz: 'Die Plätze rücken weg, eine Hecke oder ein Baum steht dazwischen.',
    },
    {
      id: 'nass',
      name: 'Hier ist es oft nass',
      satz: 'Ein guter Platz für den Teich, ein schlechter für Terrasse und Gemüse.',
    },
    { id: 'laut', name: 'Hier ist es laut', satz: 'Sitzplätze halten Abstand.' },
    {
      id: 'frei',
      name: 'Das bleibt frei',
      satz: 'Hier wird nichts gebaut und nichts gepflanzt, was höher ist als eine Hand.',
    },
  ];
  function programm(L, K, antworten = {}) {
    const g = L.typ.garten,
      W = {
        personen: 4,
        pflege: 2,
        spiel: false,
        gemuese: g < 70 ? 0 : clamp(g * 0.045, 6, 32),
        obst: true,
        wasser: false,
        feuer: false,
        haus: null,
        schuppen: undefined,
        hecke: 1.6,
        fest: {},
        ...((K && K.programm) || {}),
      };
    // (its own copy: an answer writes into it)
    W.fest = { ...W.fest };
    if (W.gemueseMal) W.gemuese = clamp(W.gemuese * W.gemueseMal, 12, 110);
    if (g < 170) W.wasser = W.wasser && g > 120;
    for (const f of FRAGEN) {
      const a = antworten[f.id] ?? f.vorschlag(L);
      for (const id of a == null ? [] : Array.isArray(a) ? a : [a]) {
        const o = f.opt.find(x => x.id === id);
        if (o) o.wirkt(W, L);
      }
    }
    // (vegetables ask for more time than all the rest: as many as somebody has the hours for, unless he has asked for them)
    if (!W.fest.gemuese && W.gemuese) W.gemuese *= [0.45, 1, 1.35][clamp(W.pflege || 2, 1, 3) - 1];
    return W;
  }
  const naechste = (L, antworten = {}) => FRAGEN.find(f => !f.alt && antworten[f.id] === undefined) || null;
  return { FRAGEN, ZEIGEN, programm, naechste };
})();

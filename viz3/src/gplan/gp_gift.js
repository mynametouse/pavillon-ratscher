// ===================== where children play and animals live: which plants are poisonous or thorny (GPGIFT, data – pure) =====================
// Whoever puts up a sandpit asks this first. The plants' data knew it for thirty of them, and the garden said it nowhere. (The sixty of grund/klima/arten_neu.js say it themselves.)
//   GPGIFT.von(p)     p: a plant of the plan or its id → { stufe, text } | null      (null: the lists name no danger; that is not a promise that there is none)
//     stufe 'stark'   a severe poisoning is possible     'giftig'   a poisoning is possible     'roh'   only raw: cooked one eats it     'gruen'   only what one does not eat of it
//           'leicht'  a light one, or only much of it    'tiere'    only for animals: the text says for which
//   GPGIFT.wort(p)    the word for its card: „giftig“, „roh giftig“, ''            GPGIFT.satz(p)   the sentence for its panel: „Giftig: Samen und Blätter.“ or ''
//   GPGIFT.gut(p)     harmless, an authority says so: GPGIFT.harmlos(p) is the sentence that names it, or ''   GPGIFT.such(p)   the words to find it by: „giftig“ or „kindersicher“ (never „ungiftig“, that has the other word in it)
//   GPGIFT.fuer(id)   who is about a thing or a kind of building: 'kinder' (a sandpit, a slide …), 'tiere' (a hutch …) or ''
//   GPGIFT.gift(things, plants), GPGIFT.dornen(things, plants) → Map(thing → [{ id, name, d, wo: [[x, y] …] }])   what is poisonous within NAH metres, thorny within DORN metres: each plant once,
//     at the thing it is nearest to; the nearest first      things: [{ wer, von(x, y) → metres to its outline }]      plants: [{ id, name, x, y, r } | { id, name, von(thing) → metres }]
// Sources, the first that knows a plant decides: the list of particularly poisonous garden plants of the Bundesinstitut für Risikobewertung, 19 May 2021 (BAnz AT 02.07.2021 B4), its brochure
// „Risiko Pflanze“ (+++ stark, ++ giftig, + leicht), the lists of Giftzentrale Bonn (gizbonn.de) and Aktion Das Sichere Haus („Achtung giftig“, 2017), a plant's own source. Next to a play thing
// the statutory accident insurance decides, „Pflanzen in Kindertageseinrichtungen und Schulen“, DGUV Information 202-023, February 2026: dark green → gut, light green → no word of it, yellow →
// named. What contains protoanemonin (clematis, Japanese anemone, columbine) is 'leicht' like the wood anemone there. The metres are estimated. docs/features/giftpflanzen.md
import { ARTENNEU } from '../grund/klima/arten_neu.js';
export const GPGIFT = (() => {
  /* prettier-ignore */
  const GIFT = {
    eibe: ['stark', 'Nadeln, Holz und Samen, auch an abgeschnittenen Zweigen. Nur das rote Fruchtfleisch ist es nicht.'],
    pfaffenhuetchen: ['giftig', 'Früchte, Blätter und Rinde.'],
    faulbaum: ['giftig', 'Beeren, frische Rinde und Blätter.'],
    narzisse: ['giftig', 'Blätter und Zwiebeln. Die Zwiebel sieht aus wie eine Küchenzwiebel.'],
    holunder: ['roh', 'Rohe Beeren und Blätter führen zu Erbrechen und Durchfall. Gekocht sind die Beeren essbar.'],
    buschbohne: ['roh', 'Schon wenige rohe Bohnen. Gekocht sind sie essbar.'],
    feuerbohne: ['roh', 'Schon wenige rohe Bohnen. Gekocht sind sie essbar.'],
    tomate: ['gruen', 'Kraut und unreife Früchte.'],
    kartoffel: ['gruen', 'Kraut, Keime und grün gewordene Knollen.'],
    'gemeiner-schneeball': ['leicht', 'Vor allem die rohen Beeren.'],
    liguster: ['leicht', 'Beeren und Blätter.'],
    eberesche: ['leicht', 'Rohe Beeren in größerer Menge. Gekocht sind sie essbar.'],
    akelei: ['leicht', 'Alle frischen Teile.'],
    suesslupine: ['leicht', 'Rohe Samen.'],
    funkie: ['tiere', 'Für Hunde und Katzen giftig.'],
    taglilie: ['tiere', 'Für Katzen giftig.'],
    gundermann: ['tiere', 'Für Pferde und Nagetiere giftig.'],
  };
  const liste = t => new Set(t.split(' '));
  const NAH = 5,
    DORN = 2,
    VOR = { stark: 'Stark giftig: ', giftig: 'Giftig: ', roh: 'Roh giftig: ', gruen: 'Grüne Teile giftig: ', leicht: 'Leicht giftig: ', tiere: '' }, // prettier-ignore
    // the adviser names what is 'stark' or 'giftig' – and these, k: beside a play thing, t: beside animals
    AUCH = { buschbohne: 'k', feuerbohne: 'k', efeu: 't', buchsbaum: 't', funkie: 't', taglilie: 't', gundermann: 't' },
    // nurseries may plant them even for the smallest (dark green; the sweet cherries are cultivars of the wild one, the golden currant is one of the ornamental ones)
    GUT = liste('stieleiche esskastanie hasel felsenbirne kornelkirsche mispel vogelkirsche suesskirsche-regina suesskirsche-namare himbeere-herbst himbeere-sommer johannisbeere-gold roter-hartriegel krokus'), // prettier-ignore
    // … and what two others call „ungiftig“: das = the list in „Achtung giftig!“, Aktion Das Sichere Haus, 2024 (roses too, they prick; its „Kräuter“ are left out but for mint), gbo = Giftzentrale Bonn
    AUCHGUT = { kapuzinerkresse: 'das', ringelblume: 'das', sonnenblume: 'das', lavendel: 'das', minze: 'das', garteneibisch: 'gbo' }, // prettier-ignore
    STACHLIG = liste('weissdorn schlehe hundsrose sanddorn-weiblich sanddorn-maennlich stachelbeere berberitze beetrose kletterrose brennnessel zitronenbaum dattelpalme zwergpalme feigenkaktus agave bougainvillea'), // prettier-ignore
    KINDER = liste('sandkasten schaukel baumhaus wackelbruecke murmelbahn sz-tipi kinderzelt sz-sandspielzeug kindertisch al-trampolin al-rutsche al-spielturm al-kletterkuppel al-wippe al-spielhaus al-planschbecken'), // prettier-ignore
    TIERE = liste('al-kaninchenstall al-hundehuette pf-huehner'),
    neu = ARTENNEU.mehr;
  const nr = p => (p && p.id) || p;
  function von(p) {
    const g = GIFT[nr(p)],
      { giftig, giftig_text: t } = neu[nr(p)] || {};
    return g ? { stufe: g[0], text: g[1] } : giftig && t ? { stufe: giftig, text: /[.!]$/.test(t) ? t : t + '.' } : null; // prettier-ignore
  }
  const stufe = p => (von(p) || {}).stufe || '';
  const wort = p => ({ stark: 'giftig', giftig: 'giftig', roh: 'roh giftig' })[stufe(p)] || '';
  const satz = p => (g => (g ? VOR[g.stufe] + g.text : ''))(von(p));
  const HARMLOS = {
    kita: 'Für Kinder unbedenklich: Auch Kitas dürfen sie pflanzen, selbst bei den Kleinsten.',
    das: 'Ungiftig, sagt die Aktion „Das Sichere Haus“.',
    gbo: 'Ungiftig, sagt die Giftzentrale Bonn.',
  };
  const harmlos = p => (von(p) ? '' : HARMLOS[GUT.has(nr(p)) ? 'kita' : AUCHGUT[nr(p)]] || ''),
    gut = p => !!harmlos(p);
  const such = p => (wort(p) ? 'giftig Giftpflanze' : gut(p) ? 'kindersichere Pflanze' : '');
  const fuer = id => (KINDER.has(id) ? 'kinder' : TIERE.has(id) ? 'tiere' : '');
  // each plant that counts beside a thing (gilt(p, q)), at the one it stands nearest to
  function nah(dinge, pflanzen, weit, gilt) {
    const R = new Map();
    for (const p of pflanzen) {
      let best = null;
      for (const q of dinge) {
        if (!gilt(p, q)) continue;
        const d = p.von ? p.von(q) : Math.max(0, q.von(p.x, p.y) - (p.r || 0));
        if (d <= weit && (!best || d < best.d)) best = { q, d };
      }
      if (!best) continue;
      const L = R.get(best.q) || R.set(best.q, []).get(best.q);
      let da = L.find(e => e.name === p.name);
      if (da) da.d = Math.min(da.d, best.d);
      else L.push((da = { id: p.id, name: p.name, d: best.d, wo: [] }));
      if (!p.von) da.wo.push([p.x, p.y]);
    }
    for (const L of R.values()) L.sort((a, b) => a.d - b.d);
    return R;
  }
  const gift = (dinge, pflanzen) =>
    nah(dinge, pflanzen, NAH, (p, q) =>
      (AUCH[p.id] || (/^(stark|giftig)$/.test(stufe(p)) ? 'kt' : '')).includes(q.wer[0])
    );
  const dornen = (dinge, pflanzen) => nah(dinge, pflanzen, DORN, (p, q) => q.wer === 'kinder' && STACHLIG.has(p.id));
  return {
    von,
    wort,
    satz,
    gut,
    harmlos,
    such,
    fuer,
    gift,
    dornen,
    NAH,
    DORN,
    GIFT,
    GUT,
    AUCHGUT,
    STACHLIG,
    KINDER,
    TIERE,
  };
})();
if (typeof window !== 'undefined') window.GPGIFT = GPGIFT;

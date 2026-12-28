// ===================== entwurf 22: what somebody would like to do in his garden (ENTWUNSCH, pure) =====================
// Falko, 28.12.2026, 17:09: „… ohne fragen zu präferenzen des nutzers oder nutzungszwecken auf dessen basis dann ein perfekte individuelle vorschläge …“, 17:11: „… höchst nutzerfreundlich und
// einfach zu bedienen und inspirierend …“ So nobody fills in a form: he points at pictures of what he would like to do there. Each wish knows what stands for it in a small garden (a room, a hut,
// a ready-made corner) and on a large plot (a part of its own), and whether it is there afterwards.
//   ENTWUNSCH.LISTE                [{ id, name, foto: [kind, id], ab, bis, … }]        ENTWUNSCH.finde(id)
//   ENTWUNSCH.fuer(L)              those that can come true on this plot, what most people like first
//   ENTWUNSCH.wirkt(id, W, L)      writes it into the programme (entwurf_fragen.js): W.fest, W.bereiche, W.eckenWunsch: [{ id, statt }], W.haus …
//   ENTWUNSCH.da(D, id)            where it is in a finished garden: the area (or { id: 'z3' } for a part), true where it has no single place, null where it found no room
//   ENTWUNSCH.neigung(ids, idee)   how much better an idea suits these wishes (0 … 0.3)
//   ENTWUNSCH.ausAlt(antworten)    the answers of before 28.12.2026 (wofuer, haus) as wishes
//   ENTWUNSCH.start(L)             somewhere to begin: [{ id, name, w: [ids] }], as many wishes as the plot has room for
//   ENTWUNSCH.dazu(D, id), .weg(D, id)   what brings a wish into a garden somebody has already changed, or takes it out (for ENTWANDEL); null: only a new drawing does
import { ENTBEREICH } from './entwurf_bereiche.js';
export const ENTWUNSCH = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ab, bis: from and up to so many square metres of garden it is offered     raum: W.fest and D.raum        haus: a hut (one at the house)        ecke: a ready-made corner (entwurf_ecken.js)
  // teil: the part of a large plot that is there for it (entwurf_bereiche.js); nur: only on a plot with parts     neu: what brings it into a garden that is there (ids of ENTWANDEL's offer)
  // foto: a picture of it: ['ecke', id], ['thema', id], or ['wunsch', id] of its own     mag: the ideas that care for it most
  const LISTE = [
    { id: 'feuer', name: 'Am Feuer sitzen', foto: ['ecke', 'feuerplatz'], ab: 130, raum: 'feuer', ecke: 'feuerplatz', teil: 'fest', mag: { abendgarten: 0.16, familiengarten: 0.06, skandinavisch: 0.06, tafelgarten: 0.04 } },
    { id: 'gemuese', name: 'Gemüse ernten', foto: ['thema', 'bauerngarten'], ab: 40, raum: 'kueche', teil: 'nutz', mag: { selbstversorger: 0.18, bauerngarten: 0.12, waldgarten: 0.05 } },
    { id: 'tafel', name: 'Lange Tafel mit Gästen', foto: ['ecke', 'kaffeetafel'], ab: 170, ecke: 'kaffeetafel', teil: 'fest', tu: W => { W.personen = Math.max(W.personen, 8); }, mag: { tafelgarten: 0.18, abendgarten: 0.05, landhaus: 0.04 } },
    { id: 'wasser', name: 'Am Wasser sitzen', foto: ['ecke', 'teich'], ab: 110, raum: 'wasser', teil: 'teich', mag: { wassergarten: 0.18, naturgarten: 0.1, japanisch: 0.1 } },
    { id: 'spiel', name: 'Kinder spielen', foto: ['ecke', 'kinderecke'], ab: 70, raum: 'spiel', teil: 'spiel', mag: { familiengarten: 0.2 } },
    { id: 'blumen', name: 'Blüten von Mai bis Oktober', foto: ['thema', 'landhaus'], ab: 0, teil: 'stauden', tu: W => { W.mitteMal = 0.72; }, mag: { landhaus: 0.14, rosengarten: 0.14, bauerngarten: 0.05 } },
    { id: 'matte', name: 'In der Hängematte liegen', foto: ['ecke', 'haengematte'], ab: 190, ecke: 'haengematte', mag: { haengematte: 0.18, naturgarten: 0.04 } },
    { id: 'obst', name: 'Obst und Beeren naschen', foto: ['ecke', 'insel-apfel'], ab: 60, teil: 'obst', mag: { waldgarten: 0.14, selbstversorger: 0.1, bauerngarten: 0.05 } },
    { id: 'sauna', name: 'In die Sauna gehen', foto: ['thema', 'skandinavisch'], ab: 170, haus: 'sauna', teil: 'ruhe', mag: { skandinavisch: 0.2 } },
    { id: 'grill', name: 'Grillen', foto: ['ecke', 'grillabend'], ab: 170, ecke: 'grillabend', mag: { tafelgarten: 0.1, abendgarten: 0.06, familiengarten: 0.05 } },
    { id: 'tiere', name: 'Bienen und Vögel', foto: ['ecke', 'bienenplatz'], ab: 0, teil: 'wild', tu: (W, L) => { W.natur = true; if (L.typ.garten > 260) W.eckenWunsch.push({ id: 'bienenplatz', statt: 'natur' }); }, mag: { naturgarten: 0.18, waldgarten: 0.06 } },
    { id: 'lesen', name: 'In Ruhe lesen', foto: ['ecke', 'leseecke'], ab: 190, ecke: 'leseecke', mag: { haengematte: 0.06, waldgarten: 0.05, japanisch: 0.05 } },
    { id: 'morgen', name: 'Frühstück in der Sonne', foto: ['ecke', 'fruehstueck'], ab: 60, ecke: 'fruehstueck', mag: { rosengarten: 0.04, mediterran: 0.04 } },
    { id: 'laube', name: 'Bei Regen draußen sein', foto: ['ecke', 'regenplatz'], ab: 140, haus: 'pavillon', mag: { landhaus: 0.06, tafelgarten: 0.06 } },
    { id: 'abend', name: 'Eine Bank in der Abendsonne', foto: ['ecke', 'abendbank'], ab: 110, ecke: 'abendbank', mag: { abendgarten: 0.06, landhaus: 0.04 } },
    { id: 'huehner', name: 'Hühner halten', foto: ['wunsch', 'huehner'], nur: true, teil: 'tiere', mag: { selbstversorger: 0.12, bauerngarten: 0.12 } },
    { id: 'gast', name: 'Gäste übernachten lassen', foto: ['ecke', 'schaeferwagen'], nur: true, teil: 'gast', mag: { skandinavisch: 0.05, haengematte: 0.05 } },
    { id: 'schafe', name: 'Schafe auf der Weide', foto: ['wunsch', 'schafe'], nur: true, teil: 'weide', mag: { bauerngarten: 0.1, landhaus: 0.05 } },
    { id: 'acker', name: 'Kartoffeln und Sträuße', foto: ['wunsch', 'acker'], nur: true, teil: 'feld', mag: { selbstversorger: 0.14, bauerngarten: 0.06 } },
    { id: 'wald', name: 'Ein eigenes Wäldchen', foto: ['ecke', 'insel-nuss'], nur: true, teil: 'wald', mag: { haengematte: 0.08, waldgarten: 0.08, japanisch: 0.05 } },
    { id: 'gewaechs', name: 'Tomaten im Gewächshaus', foto: ['wunsch', 'gewaechs'], ab: 140, haus: 'gewaechs', teil: 'nutz', mag: { selbstversorger: 0.12 } },
    { id: 'werken', name: 'Bauen und werken', foto: ['ecke', 'werkbank'], ab: 90, ecke: 'werkbank', teil: 'werk', mag: { familiengarten: 0.03 } },
    { id: 'boule', eben: true, name: 'Boule spielen', foto: ['ecke', 'boule'], ab: 240, ecke: 'boule', mag: { mediterran: 0.1, tafelgarten: 0.04 } },
    { id: 'kino', eben: true, name: 'Kino unter Sternen', foto: ['ecke', 'kino'], ab: 260, ecke: 'kino', mag: { abendgarten: 0.08, familiengarten: 0.04 } },
    { id: 'wiese', name: 'Blumenwiese statt Rasen', foto: ['ecke', 'picknick'], ab: 90, teil: 'wiese', tu: W => { W.mitteArt = 'wiese'; }, mag: { naturgarten: 0.12, haengematte: 0.06 } },
    { id: 'ball', eben: true, name: 'Ball spielen', foto: ['thema', 'familiengarten'], ab: 150, tu: W => { W.mitteArt = 'rasen'; W.mitteMal = 1.35; }, mag: { familiengarten: 0.12, modern: 0.04 } },
    { id: 'sterne', name: 'Sterne gucken', foto: ['ecke', 'sterne'], ab: 300, ecke: 'sterne', mag: { haengematte: 0.05, naturgarten: 0.03 } },
    { id: 'kraeuter', name: 'Kräuter pflücken', foto: ['ecke', 'kraeuterspirale'], ab: 150, ecke: 'kraeuterspirale', mag: { bauerngarten: 0.05, mediterran: 0.05 } },
    { id: 'sueden', name: 'Urlaub wie im Süden', foto: ['ecke', 'sueden'], ab: 80, ecke: 'sueden', mag: { mediterran: 0.2 } },
    { id: 'kerzen', name: 'Kerzenabend zu zweit', foto: ['ecke', 'kerzentisch'], ab: 70, bis: 700, ecke: 'kerzentisch', mag: { abendgarten: 0.08, rosengarten: 0.05 } },
    { id: 'musik', name: 'Musik machen', foto: ['ecke', 'musikecke'], ab: 170, ecke: 'musikecke', mag: { abendgarten: 0.05 } },
  ]; // prettier-ignore
  const BY = new Map(LISTE.map(w => [w.id, w])),
    finde = id => BY.get(id) || null,
    // does the plot have parts, and room for this one among them?
    land = L => (L.typ.garten > ENTBEREICH.ab ? L.typ.garten - ENTBEREICH.hausgarten(L.typ.garten) : 0),
    teilPasst = (L, w) => !!w.teil && land(L) > 1.7 * ENTBEREICH.finde(w.teil).m2[0];
  const fuer = L =>
    LISTE.filter(
      w =>
      // (nobody rolls a ball on a steep slope)
      (!w.eben || L.typ.hang < 0.2) && (w.nur ? teilPasst(L, w) : L.typ.garten >= (w.ab || 0) && L.typ.garten <= (w.bis || 1e9) && !(w.raum === 'wasser' && (L.site.reserve || []).length && !teilPasst(L, w))) // prettier-ignore
    );

  // the rooms of the programme, by the names they have in the plan
  const FEST = { kueche: 'gemuese', spiel: 'spiel', wasser: 'wasser', feuer: 'feuer' };
  function wirkt(id, W, L) {
    const w = finde(id);
    if (!w) return;
    const weit = teilPasst(L, w);
    W.fest = { ...(W.fest || {}) };
    W.eckenWunsch = [...(W.eckenWunsch || [])];
    if (weit) W.bereiche = { ...(W.bereiche || {}), [w.teil]: true };
    if (w.raum === 'wasser' && W.kinder) return void (W.ohneWasser = true);
    if (w.raum) {
      const k = FEST[w.raum];
      W.fest[k] = true;
      if (k === 'gemuese') W.gemuese = Math.max(W.gemuese || 0, clamp(L.typ.garten * 0.07, 7, 60));
      else W[k] = true;
    }
    if (id === 'obst') W.obst = W.fest.obst = true;
    // (one hut stands at the house; on a large plot the others have a part of their own)
    if (w.haus && !(weit && w.teil) && !W.fest.haus) [W.haus, W.fest.haus] = [w.haus, true];
    else if (w.haus && !weit) W.zuViel = [...(W.zuViel || []), id];
    if (w.ecke) W.eckenWunsch.push({ id: w.ecke, statt: w.raum || (weit && id === 'werken' ? 'werk' : '') });
    if (w.tu) w.tu(W, L);
  }

  const zone = (D, art) => ((D.ausbau && D.ausbau.zonen) || []).find(z => z.art === art) || null;
  function da(D, id) {
    const w = finde(id);
    if (!w) return null;
    const ecke = w.ecke && D.flaechen.find(f => f.ecke === w.ecke);
    if (ecke) return ecke;
    const z = w.teil && zone(D, w.teil);
    // (a part counts when what it is there for stands in it)
    if (z && !(({ teich: z.wasser, nutz: z.garten, feld: z.garten, ruhe: z.garten, werk: z.garten })[z.art] === null)) if (!w.ecke || w.raum || id === 'werken') return { id: 'z' + z.nr, art: 'teil', name: z.name }; // prettier-ignore
    const r = D.raum;
    if (w.raum && r[w.raum]) return r[w.raum];
    if (w.raum === 'wasser' && (D.L.site.reserve || []).length) return true;
    if (w.raum === 'feuer' && r.ziel && r.ziel.feuerschale) return r.ziel;
    if (w.haus) return r.haeuschen && r.haeuschen.haus && r.haeuschen.haus.was === w.haus ? r.haeuschen : null;
    if (id === 'obst') return r.obst || D.flaechen.find(f => f.art === 'obst') || (D.baeume || []).some(b => b.wozu === 'obst') || (D.hecken || []).some(h => h.art === 'beeren') || null; // prettier-ignore
    if (id === 'ball' || id === 'wiese') return r.mitte && r.mitte.art === (id === 'ball' ? 'rasen' : 'wiese') ? r.mitte : D.flaechen.find(f => f.P && f.art === (id === 'ball' ? 'rasen' : 'wiese')) || null; // prettier-ignore
    return w.ecke || w.raum ? null : true;
  }

  const neigung = (ids, idee) => {
    const S = (ids || []).map(id => ((finde(id) || {}).mag || {})[idee] || 0);
    // (somebody who wishes for everything is not at home in every idea)
    return clamp(S.reduce((a, b) => a + b, 0) / Math.sqrt(Math.max(1, S.length / 2)), 0, 0.3);
  };
  // a few wishes that go together, for whoever does not know yet where to begin
  const START = [
    ['familie', 'Familie', ['spiel', 'ball', 'grill', 'obst', 'matte']],
    ['feierabend', 'Feierabend', ['abend', 'feuer', 'kraeuter', 'matte', 'kerzen']],
    ['natur', 'Natur', ['tiere', 'wasser', 'wiese', 'obst', 'lesen']],
    ['ernte', 'Ernte', ['gemuese', 'obst', 'kraeuter', 'gewaechs', 'morgen']],
    ['gaeste', 'Gäste', ['tafel', 'grill', 'musik', 'feuer', 'boule']],
    ['ruhe', 'Ruhe', ['lesen', 'matte', 'sauna', 'wasser', 'morgen']],
  ];
  function start(L) {
    const da = new Set(fuer(L).map(w => w.id)),
      n = L.typ.garten < 110 ? 2 : L.typ.garten < 260 ? 3 : L.typ.garten < 700 ? 4 : 5;
    return START.map(([id, name, w]) => ({ id, name, w: w.filter(i => da.has(i)).slice(0, n) })).filter(
      s => s.w.length > 1
    );
  }
  const HAUS = { pavillon: 'laube', sauna: 'sauna', gewaechs: 'gewaechs' };
  function dazu(D, id) {
    const w = finde(id);
    if (!w) return null;
    if (id === 'wiese' || id === 'ball') return D.raum.mitte ? { tu: 'statt', id: 'mitte', neu: id === 'ball' ? 'rasen' : 'wiese' } : null; // prettier-ignore
    if (w.nur) return { tu: 'dazu', neu: 'teil-' + w.teil };
    if (id === 'wasser') return { tu: 'dazu', neu: ['ecke-teich', 'wasser'] };
    if (id === 'obst') return { tu: 'dazu', neu: 'ecke-insel-apfel' };
    if (id === 'tiere') return D.L.typ.garten > 260 ? { tu: 'dazu', neu: 'ecke-bienenplatz' } : null;
    const neu = [w.ecke && 'ecke-' + w.ecke, w.raum, w.haus && HAUS[w.haus]].filter(Boolean);
    return neu.length ? { tu: 'dazu', neu: neu.length > 1 ? neu : neu[0] } : null;
  }
  function weg(D, id) {
    const p = da(D, id);
    if (!p || p === true || /^(wiese|ball)$/.test(id)) return null;
    return { tu: 'weg', id: p.ecke && p.zone ? `z${p.zone}-ecke-${p.ecke}` : p.id };
  }
  const ALT = { wofuer: { gemuese: 'gemuese', obst: 'obst', spiel: 'spiel', wasser: 'wasser', feuer: 'feuer', natur: 'tiere' }, haus: { pavillon: 'laube', sauna: 'sauna', gewaechs: 'gewaechs', werkstatt: 'werken' } }; // prettier-ignore
  function ausAlt(antworten = {}) {
    const { wofuer, haus, ...A } = antworten,
      neu = [...(A.wuensche || []), ...[].concat(wofuer || []).map(i => ALT.wofuer[i]), haus && ALT.haus[haus]].filter((id, i, S) => id && S.indexOf(id) === i); // prettier-ignore
    return neu.length ? { ...A, wuensche: neu } : A;
  }
  return { LISTE, finde, fuer, wirkt, da, neigung, ausAlt, start, dazu, weg };
})();

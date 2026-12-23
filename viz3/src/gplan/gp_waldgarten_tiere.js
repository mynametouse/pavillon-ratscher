// ===================== v27-netz 5: who lives in this garden, who only comes to eat, what is missing (GPWALDTIERE, pure) =====================
// The animals and what they need come from waldgarten.json (tiere), what a planned thing offers from tiere/garten_tierchen_rein.js (GTREIN.zieht: the same
// rules by which they are seen walking about). Of nahrung and wohnung one entry is enough; a list in the list has to be there together.
//   GPWALDTIERE.rechne(Z, G, bluete)   → [{ id, name, stand: 'wohnt' | 'kommt' | 'fehlt', satz, nuetzt, hat, fehlt: [{ satz, id, o? }] }], who lives here first
//   GPWALDTIERE.merkmale(Z, G)         → { tag: what it is, in words, or false }
import { GTREIN } from '../tiere/garten_tierchen_rein.js';
import { GPMODEL as M } from './gplan_model.js';
import { GPWALDWORT as T } from './gp_waldgarten_worte.js';
export const GPWALDTIERE = (() => {
  // what a missing thing is called, and what one sets for it (id: a plant of pflanzen.json or 'bau:<typ>', o: its options)
  const HILFE = {
    nistkasten: ['ein Nistkasten', 'bau:nistkasten'],
    hoehle: ['eine Höhle oder ein Nistkasten', 'bau:nistkasten'],
    hecke: ['eine dichte Hecke', 'bau:hecke-frei', { hecke: 'wild' }],
    totholz: ['ein Haufen Totholz', 'bau:hecke-frei', { hecke: 'benjes' }],
    laub: ['ein Laubhaufen, der liegen bleibt', 'bau:laubhaufen'],
    stein: ['ein sonniger Steinhaufen', 'bau:steinhaufen'],
    'offene-erde': ['ein Fleck offene, sandige Erde', 'bau:steinhaufen'],
    stengel: ['Nisthöhlen in Holz oder hohlen Stängeln', 'bau:insektenhotel'],
    wiese: ['ein Stück Wiese, das nur zweimal im Jahr gemäht wird', 'bau:wiese-frei'],
    wasser: ['flaches Wasser', 'bau:teich-frei'],
    kompost: ['ein Kompost', 'bau:kompost'],
    igelhaus: ['ein Igelhaus', 'bau:igelhaus'],
    baum: ['ein Baum', null],
    beeren: ['Beeren im Herbst und Winter', 'weissdorn'],
    samen: ['Samenstände, die über den Winter stehen bleiben', 'sonnenblume'],
    nuesse: ['Nüsse', 'hasel'],
    fallobst: ['Fallobst', 'apfel-rewena'],
  };
  const NUESSE = /^(hasel|walnuss|stieleiche|rotbuche|hainbuche|esskastanie|edelkastanie|winterlinde)/,
    HOHL = /^(brombeere|himbeere|holunder|topinambur|sonnenblume|hundsrose)/;
  // (a small thing of the library, by its name)
  const ding = e => (e.typ === 'ding' && ((e.o.moebel || [])[0] || {}).d) || '';
  // each thing: [short, for a list · in a sentence]
  function merkmale(Z, G) {
    const H = {},
      n = {},
      S = Z.S;
    for (const e of Z.X) for (const t of GTREIN.zieht(e.typ, e.o)) n[t] = (n[t] || 0) + 1;
    const K = G.K,
      hat = f => K.some(f),
      namen = f => [...new Set(K.filter(f).map(k => k.e.name.replace(/\s*\(.*?\)/g, '')))],
      busch = K.filter(k => !k.heute && k.w.stockwerk === 'strauch' && k.h > 1),
      wort = L => T.liste(L.slice(0, 2)),
      bach = typeof S.brook === 'function' || (S.bach && S.bach.line);
    // three shrubs close together are a hedge to a bird
    const dicht = busch.some(a => busch.filter(b => Math.hypot(a.x - b.x, a.y - b.y) < 4).length >= 3);
    H.hecke = n.hecke
      ? ['Hecke', 'eine Hecke']
      : dicht
        ? ['Gebüsch', 'dichtes Gebüsch']
        : (S.busch || []).length > 5 || ((Z.ein.heute || {}).hecke || 0) > 5
          ? ['Sträucher am Rand', 'die Sträucher am Rand']
          : false;
    H.baum = hat(k => k.baum && k.h > 4) ? ['Bäume', 'Bäume'] : false;
    H.hoehle = false;
    H.nistkasten = n.nist ? ['Nistkasten', 'ein Nistkasten'] : false;
    H.totholz =
      n.holz || Z.X.some(e => /ufer-wurzel|hohlstamm|holzhausen/.test(e.typ) || e.o.hecke === 'benjes')
        ? ['altes Holz', 'altes Holz']
        : false;
    H.laub = n.laub ? ['Laubhaufen', 'ein Laubhaufen'] : false;
    // (what earthworms live on: the leaves under any tree)
    H.streu =
      hat(k => k.h > 1.5 && (!k.p || k.p.laub !== 'immergruen')) || n.kompost
        ? ['Laub', 'Laub unter Bäumen und Sträuchern']
        : false;
    H.stein = n.stein ? ['warme Steine', 'warme Steine'] : false;
    H['offene-erde'] = n.sand ? ['offene Erde', 'offene Erde'] : false;
    const hohl = namen(k => !k.heute && HOHL.test(k.p.id));
    H.stengel = Z.X.some(e => /insektenhotel|insektenhaus/.test(e.typ + ding(e)))
      ? ['Insektenhotel', 'ein Insektenhotel']
      : hohl.length
        ? ['hohle Stängel', `hohle Stängel (${wort(hohl)})`]
        : false;
    H.wiese = n.wiese ? ['Wiese', 'die Wiese'] : false;
    H.wasser = n.teich
      ? ['Teich', 'der Teich']
      : n.lauf
        ? ['Wasserlauf', 'der Wasserlauf']
        : bach
          ? ['Bach', 'der Bach']
          : Z.X.some(e => /vogeltraenke|wasserschale|vogelbad/.test(e.typ + ding(e)))
            ? ['Wasserschale', 'eine Wasserschale']
            : false;
    H.kompost = n.kompost ? ['Kompost', 'der Kompost'] : false;
    H.igelhaus = n.igelhaus ? ['Igelhaus', 'das Igelhaus'] : false;
    H.gebaeude = (S.buildings || []).length ? ['alte Gebäude', 'die alten Gebäude'] : false;
    const beere = namen(k => k.w.voegel && (k.w.voegel.futter || []).length && (k.heute || k.a >= 3));
    H.beeren = beere.length ? ['Beeren', `Früchte (${wort(beere)})`] : false;
    H.beerenMonate = [
      ...new Set(K.filter(k => k.w.voegel && (k.heute || k.a >= 3)).flatMap(k => k.w.voegel.futter || [])),
    ];
    H.samen =
      hat(k => k.p && /^sonnenblume|^schwarzerle|^hainbuche/.test(k.p.id)) || n.wiese || n.futter
        ? ['Samen', 'Samen']
        : false;
    const nu = namen(k => k.p && NUESSE.test(k.p.id) && (k.heute || k.a >= 5));
    H.nuesse = nu.length ? ['Nüsse', `Nüsse und Baumfrüchte (${wort(nu)})`] : false;
    H.fallobst = hat(k => k.p && k.p.darstellung && k.p.darstellung.typ === 'obstbaum' && (k.heute || k.a >= 5))
      ? ['Fallobst', 'Fallobst']
      : false;
    const gruen = hat(k => k.h > 1.5) || n.wiese || n.beet;
    H.insekten = gruen ? ['Insekten', 'Insekten in Laub und Blüten'] : false;
    H.raupen =
      hat(k => k.h > 1.5 && k.p && k.p.laub !== 'immergruen') || Z.B.length
        ? ['Raupen', 'Raupen in den Bäumen']
        : false;
    H.blattlaeuse = gruen ? ['Blattläuse', 'Blattläuse'] : false;
    H.schnecken = ['Schnecken', 'Schnecken'];
    H.wuermer = ['Regenwürmer', 'Regenwürmer'];
    H.muecken = H.wasser ? ['Mücken', 'Mücken am Wasser'] : false;
    H.kleintiere = gruen ? ['Käfer und Spinnen', 'Käfer und Spinnen'] : false;
    H.zahl = n;
    return H;
  }
  function rechne(Z, G, bl) {
    const A = (Z.D.wald && Z.D.wald.tiere) || {},
      H = merkmale(Z, G),
      da = new Set(G.K.filter(k => k.p).map(k => k.p.id)),
      out = [];
    for (const [id, t] of Object.entries(A)) {
      const b = t.braucht || {},
        monate = (t.monate || []).filter(m => m >= 3 && m <= 10),
        lueck = monate.filter(m => bl.luecken.includes(m));
      // one tag → { ja, was: in words, fehlt: [text, id, o] }
      const ein = q => {
        if (q === 'pollen' || q === 'nektar') {
          const ok = monate.length ? lueck.length <= monate.length * 0.34 : bl.monate.some(m => m.wert >= 1.5);
          return {
            ja: ok,
            was: ['Blüten', `Blüten ${lueck.length ? 'fast ' : ''}das ganze Flugjahr über`],
            fehlt: [`Blüten ${T.im(lueck.length ? lueck : monate)}`, 'bluete:' + (lueck[0] || monate[0] || 3)],
          };
        }
        if (q.startsWith('pflanze:')) {
          const id = q.slice(8),
            S = [...Z.D.wer(id)],
            hier = S.find(i => da.has(i)),
            p = Z.D.db.byId.get(hier || S[0]),
            // (a plant the planner cannot set yet, a nettle: named, without a place to click)
            n = p
              ? p.name
              : (Z.D.W(id) || {}).name || T.gross(id).replace(/ue/g, 'ü').replace(/ae/g, 'ä').replace(/oe/g, 'ö');
          return { ja: !!hier, was: [n.replace(/\s*\(.*?\)/g, ''), T.der(n)], fehlt: [T.der(n), p ? p.id : null] };
        }
        return { ja: !!H[q], was: H[q] || null, fehlt: HILFE[q] || null };
      };
      // of a list one is enough; of a list in the list all
      const eins = L => {
        if (!L || !L.length) return { ja: true, was: [], fehlt: [] };
        let best = null;
        for (const q of L) {
          const E = (Array.isArray(q) ? q : [q]).map(ein),
            f = E.filter(e => !e.ja),
            r = { ja: !f.length, was: E.filter(e => e.ja).map(e => e.was), fehlt: f.map(e => e.fehlt).filter(Boolean) };
          if (r.ja) return { ja: true, was: r.was.filter(Boolean), fehlt: [] };
          if (r.fehlt.length && (!best || r.fehlt.length < best.fehlt.length)) best = r;
        }
        return best || { ja: false, was: [], fehlt: [] };
      };
      const N = eins((b.nahrung || []).map(q => (q === 'laub' ? 'streu' : q))),
        W = eins(b.wohnung),
        nass = !b.wasser || !!H.wasser,
        stand = N.ja && W.ja && nass ? 'wohnt' : N.ja ? 'kommt' : 'fehlt',
        fehlt = [...N.fehlt, ...W.fehlt, ...(nass ? [] : [HILFE.wasser])],
        alle = [...N.was, ...W.was, ...(b.wasser && H.wasser ? [H.wasser] : [])],
        hat = alle.filter((q, i) => q && alle.findIndex(z => z && z[0] === q[0]) === i),
        viele = fehlt.length > 1 || /^(Blüten|Nisthöhlen|Beeren|Samen|Nüsse)/.test((fehlt[0] || [''])[0]);
      out.push({
        id,
        name: t.name,
        stand,
        nuetzt: t.nuetzt || '',
        ...(t.satz ? { wissen: t.satz } : {}),
        hat: hat.map(q => q[0]),
        fehlt: fehlt.map(([was, i, o]) =>
          Object.assign(
            {
              satz: `${T.gross(was)} ${/^Blüten|^Nisthöhlen|^Beeren|^Samen|^Nüsse/.test(was) ? 'fehlen' : 'fehlt'}.`,
              id: i,
            },
            o ? { o } : {}
          )
        ),
        satz:
          stand === 'wohnt'
            ? `Alles da: ${T.liste(hat.slice(0, 3).map(q => q[1]))}.`
            : stand === 'kommt'
              ? `Nur zu Besuch. Zum Bleiben ${viele ? 'fehlen' : 'fehlt'} ${T.liste(fehlt.map(f => f[0]).slice(0, 2)) || 'ein ruhiger Platz'}.`
              : `Noch nicht hier: Es ${viele ? 'fehlen' : 'fehlt'} ${T.liste(fehlt.map(f => f[0]).slice(0, 2)) || 'Futter'}.`,
      });
    }
    const R = { wohnt: 0, kommt: 1, fehlt: 2 };
    return out.sort((a, b) => R[a.stand] - R[b.stand] || a.fehlt.length - b.fehlt.length);
  }
  return { rechne, merkmale, HILFE, M };
})();

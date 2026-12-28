// ===================== v25-menue: what the start page says about the garden someone has begun (MODGREIN, pure) =====================
// Lead, 23.12.2026: „wer schon einen Entwurf hat, soll mit einem Klick darin weitermachen können“. The start page stands before the model does, so it reads
// what is saved: bau – pav-gbau-v1 (gbau/gb_modus.js), pflanzen – pav-gplan-v1 (gplan/gplan.js), foto – the picture taken last (modus/modus_garten.js).
export const MODGREIN = (() => {
  const L = v => (Array.isArray(v) ? v : []),
    n = o => (o && typeof o === 'object' ? Object.keys(o).length : 0),
    // changes to what stands today (gbau/gb_modus.js bestOf): moved or taken away by key, painted and opened by key, trees felled as a list
    alt = b => (b && typeof b === 'object' ? n(b) - ['umbau', 'oeff', 'baeume'].filter(k => k in b).length : 0),
    bestand = b => (b && typeof b === 'object' ? alt(b) + n(b.umbau) + n(b.oeff) + L(b.baeume).length : 0);
  // the draft to go on with: the one shown last if there is anything in it, else the fullest of the others; null when nobody has planned anything yet
  function entwurf(bau, pflanzen) {
    if (!bau || typeof bau !== 'object') bau = {};
    const e = bau.entw && typeof bau.entw === 'object' ? bau.entw : {},
      cur = typeof e.cur === 'string' ? e.cur : 'A',
      namen = e.namen && typeof e.namen === 'object' ? e.namen : {},
      eins = (k, items, best, pfl) => ({
        k,
        name: typeof namen[k] === 'string' ? namen[k].trim() : '',
        // (lines of the supply – a cable, a pipe – belong to the things they join)
        dinge: L(items).filter(it => it && it.typ !== 'leitung').length,
        pflanzen: pfl,
        bestand: bestand(best),
      }),
      voll = d => d.dinge + d.pflanzen + d.bestand,
      hier = eins(
        cur,
        bau.items,
        bau.best,
        L(pflanzen && pflanzen.items).filter(it => it && it.st !== 'gepflanzt' && !it.sch).length
      );
    if (voll(hier)) return hier;
    const R = e.rest && typeof e.rest === 'object' ? e.rest : {};
    return (
      Object.keys(R)
        .filter(k => R[k] && typeof R[k] === 'object')
        .map(k => eins(k, R[k].items, R[k].best, L(R[k].pfl).length))
        .filter(voll)
        .sort((a, b) => voll(b) - voll(a))[0] || null
    );
  }
  const MON = 'Januar Februar März April Mai Juni Juli August September Oktober November Dezember'.split(' ');
  // „heute“, „gestern“, „am 21. Dezember“ – '' when it is not known
  function wann(t, jetzt) {
    if (!(t > 0) || t > jetzt + 6e4) return '';
    const a = new Date(t),
      tag = d => Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5),
      weg = tag(new Date(jetzt)) - tag(a);
    return weg <= 0 ? 'heute' : weg === 1 ? 'gestern' : `am ${a.getDate()}. ${MON[a.getMonth()]}`;
  }
  // one line about it: „18 Dinge und 42 Pflanzen geplant, zuletzt gestern“
  function satz(d, t, jetzt) {
    const T = [];
    if (d.dinge) T.push(d.dinge === 1 ? 'ein Ding' : d.dinge + ' Dinge');
    if (d.pflanzen) T.push(d.pflanzen === 1 ? 'eine Pflanze' : d.pflanzen + ' Pflanzen');
    const w = wann(t, jetzt);
    return (T.length ? T.join(' und ') + ' geplant' : 'Umbau an dem, was heute steht') + (w ? ', zuletzt ' + w : '');
  }
  // where the general garden planner lies: beside this page on the website (from a preview two floors up), at the root of a test server, else on the website itself.
  // ?von=ratscher tells it that whoever comes may go back here (docs/planer/von-falko.md, F1)
  function planer(loc) {
    const m = /^https?:$/.test(loc.protocol) && /^(.*?\/pavillon-ratscher\/)/.exec(loc.pathname),
      hier = /^(localhost|127\.0\.0\.1)$/.test(loc.hostname);
    return (m ? m[1] : hier ? '/' : 'https://mynametouse.github.io/pavillon-ratscher/') + 'planer/?von=ratscher';
  }
  return { entwurf, wann, satz, planer };
})();
if (typeof window !== 'undefined') window.MODGREIN = MODGREIN;

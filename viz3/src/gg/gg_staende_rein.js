// ===================== v25-haerte: earlier states of a draft, the arithmetic (GGSTAENDEREIN, pure – imports nothing) =====================
// A kept state: { t: when (ms), p: the draft as a file has it (gg/gg_datei.js paket: { …, entwuerfe: [{ k, name, items, pflanzen, best, fremd? }] }) }.
//   GGSTAENDEREIN.ok(v)               is this the shape that is stored: { v: 1, L: [state …] } or null
//   GGSTAENDEREIN.bleiben(L, o)       which states stay: the youngest few, of every earlier day the last one, not more text than fits → oldest first
//   GGSTAENDEREIN.schon(L, p)         is this very plan kept already (whatever its name and when it was)
//   GGSTAENDEREIN.leer(p)             nothing planned in it
//   GGSTAENDEREIN.verlust(a, b)       how much of the draft a is not in b: things and plants at their places, changes to the garden of today
//   GGSTAENDEREIN.wann(t, jetzt)      „heute, 21:14“, „gestern, 21:14“, „Montag, 21:14“, „3.12., 21:14“
//   GGSTAENDEREIN.inhalt(p)           „43 Dinge, 12 Pflanzen“
export const GGSTAENDEREIN = (() => {
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v),
    erster = p => (obj(p) && Array.isArray(p.entwuerfe) && obj(p.entwuerfe[0]) ? p.entwuerfe[0] : null),
    liste = v => (Array.isArray(v) ? v : []),
    tag = t => {
      const d = new Date(t);
      return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    };
  const ok = v =>
    v === null ||
    (obj(v) && v.v === 1 && Array.isArray(v.L) && v.L.every(q => obj(q) && Number.isFinite(q.t) && !!erster(q.p)));
  function bleiben(L, { juengste = 5, tage = 10, zeichen = 400000 } = {}) {
    const S = L.slice().sort((a, b) => a.t - b.t),
      je = new Map();
    for (const q of S) je.set(tag(q.t), q);
    const da = new Set([...S.slice(-juengste), ...[...je.values()].slice(-tage)]),
      B = S.filter(q => da.has(q));
    let n = B.reduce((m, q) => m + JSON.stringify(q).length, 0);
    while (B.length > 1 && n > zeichen) n -= JSON.stringify(B.shift()).length;
    return B;
  }
  // what one sees of a draft: the kinds, their places to a centimetre, their choices – not their numbers, which begin anew when a state is taken back
  const kern = p => {
    const e = erster(p) || {},
      cm = v => Math.round(v * 100) / 100,
      dinge = L => liste(L).map(it => [it.typ, cm(it.x), cm(it.y), Math.round(it.az), it.o]);
    return JSON.stringify([
      dinge(e.items),
      liste(e.pflanzen).map(q => [q.id, cm(q.x), cm(q.y), q.jahr]),
      e.best || {},
      e.fremd ? [dinge(e.fremd.items), e.fremd.best || {}] : null,
    ]);
  };
  const schon = (L, p) => {
    const k = kern(p);
    return L.some(q => kern(q.p) === k);
  };
  function fehlt(a, b) {
    const M = new Map(),
      name = q => `${q.typ || q.id}|${Math.round(q.x * 10)}|${Math.round(q.y * 10)}`;
    for (const q of liste(b)) M.set(name(q), (M.get(name(q)) || 0) + 1);
    let n = 0;
    for (const q of liste(a)) {
      const m = M.get(name(q)) || 0;
      if (m) M.set(name(q), m - 1);
      else n++;
    }
    return n;
  }
  const verlust = (a, b) => {
    const best = (obj(b) && b.best) || {};
    return (
      fehlt(a.items, obj(b) && b.items) +
      fehlt(a.pflanzen, obj(b) && b.pflanzen) +
      Object.entries(a.best || {}).filter(([k, v]) => JSON.stringify(best[k]) !== JSON.stringify(v)).length
    );
  };
  function leer(p) {
    const e = erster(p);
    return !e || !(liste(e.items).length || liste(e.pflanzen).length || Object.keys(e.best || {}).length || e.fremd);
  }
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  function wann(t, jetzt) {
    const d = new Date(t),
      vor = Math.round((tag(jetzt) - tag(t)) / 864e5),
      name =
        vor === 0
          ? 'heute'
          : vor === 1
            ? 'gestern'
            : vor > 1 && vor < 7
              ? TAGE[d.getDay()]
              : `${d.getDate()}.${d.getMonth() + 1}.`;
    return `${name}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function inhalt(p) {
    const e = erster(p) || {},
      n = liste(e.items).length + liste(e.fremd && e.fremd.items).length,
      m = liste(e.pflanzen).length,
      b = Object.keys(e.best || {}).length,
      T = [];
    if (n) T.push(n === 1 ? 'ein Ding' : n + ' Dinge');
    if (m) T.push(m === 1 ? 'eine Pflanze' : m + ' Pflanzen');
    if (b && !T.length) T.push('Änderungen am Garten von heute');
    return T.join(', ');
  }
  return { ok, bleiben, schon, leer, verlust, wann, inhalt };
})();

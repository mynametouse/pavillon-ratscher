// ===================== v25-haerte: what a saved plan holds that this version does not know (GBFREMD, pure – imports nothing) =====================
// The preview and the site share one store in the browser. A machine or a robot planned in the preview was unknown to the site: one unknown thing made the
// whole plan „broken“, the garden stood empty, and the next change wrote the empty plan over the full one. Now each version takes what it knows and hands the
// rest on untouched, beside the draft it belongs to:
//   { items: [ … ], best: { … }, fremd: { items: [ … ], best: { … } } }     fremd is there only when something is in it
//   GBFREMD.trenne(d, typ, key)   a draft as it was stored → { items, best, fremd, n }: the things whose type typ() knows, the changes to the garden of today
//                                 whose key key() knows, the rest (null: nothing) and how many things are in it. What waited in fremd and is known now comes
//                                 back into the plan. A cable, a pipe or a lean-to of a waiting thing waits with it: without its end it would be taken away
//   GBFREMD.nid(n, d)             the next free number: above every thing of the draft, also of those that wait
export const GBFREMD = (() => {
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v),
    liste = v => (Array.isArray(v) ? v : []),
    dinge = d => (obj(d) ? [...liste(d.items), ...liste(obj(d.fremd) && d.fremd.items)] : []);
  // a thing whole enough to be kept, whatever its type
  const ding = it =>
    obj(it) &&
    Number.isInteger(it.id) &&
    typeof it.typ === 'string' &&
    [it.x, it.y, it.az].every(Number.isFinite) &&
    obj(it.o);
  // the numbers of the things it hangs on: the two ends of a line, the planned building a lean-to stands at
  const haengtAn = it =>
    [
      ...[it.o.von, it.o.nach].map(q => (Array.isArray(q) ? q[0] : null)),
      typeof it.o.an === 'string' && it.o.an.startsWith('p:') ? +it.o.an.slice(2) : null,
    ].filter(Number.isInteger);
  function trenne(d, typ, key) {
    // one number for one thing: a second one of the same number gets the next free one
    const alle = dinge(d).filter(ding),
      da = new Set();
    let max = alle.reduce((m, it) => Math.max(m, it.id), 0);
    const eigen = alle.map(it => {
        const q = da.has(it.id) ? Object.assign({}, it, { id: ++max }) : it;
        da.add(q.id);
        return q;
      }),
      warten = new Set(eigen.filter(it => !typ(it.typ)).map(it => it.id));
    for (let n = -1; n !== warten.size;) {
      n = warten.size;
      for (const it of eigen) if (haengtAn(it).some(id => warten.has(id))) warten.add(it.id);
    }
    const best = {},
      rest = {},
      F = obj(d) && obj(d.fremd) ? d.fremd : {};
    for (const [k, v] of Object.entries(Object.assign({}, obj(F.best) && F.best, obj(d) && obj(d.best) && d.best)))
      (key(k) ? best : rest)[k] = v;
    const fremd = {};
    if (warten.size) fremd.items = eigen.filter(it => warten.has(it.id));
    if (Object.keys(rest).length) fremd.best = rest;
    return {
      items: eigen.filter(it => !warten.has(it.id)),
      best,
      fremd: Object.keys(fremd).length ? fremd : null,
      n: warten.size,
    };
  }
  const nid = (n, d) =>
    dinge(d)
      .filter(ding)
      .reduce((m, it) => Math.max(m, it.id + 1), Math.max(n | 0, 1));
  return { trenne, nid };
})();

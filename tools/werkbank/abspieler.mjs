// A small player for the events of „Echt bauen“ (docs/plans/auftraege/echt-bauen.md, „Ereignisse“): it takes a building plan and tells the
// events the stage would tell, at the times it would – so that sound and life (gg/gg_schau_ton.js, gg_schau_leben.js) can be built and tested
// without the stage and without figures.
// The order is the stage's (gg/gg_schau.js, gg_schau_kern.js): it stands on the first step before it says that it starts; after the last step
// comes a phase „zu: ''“; `schau:ende` only when the show is closed.
//   ablauf(plan, { tempo, art, ort: [x, y, z], bleibt })  → [{ t, name, data }] sorted by time (seconds), all at once (unit tests)
//   spiele(plan, { emit, tempo, art, ort, ab })   → { halt(), pause(an) } in real time (workbench)
// beats of the movements that hit, as the figures make them (seconds between two strikes)
const TAKT = { haemmern: 0.62, klopfen: 0.75, stampfen: 1.05, graben: 1.9, schaufeln: 1.7 };
export function ablauf(plan, { tempo = 1, art = 'zuschauen', ort = [0, 0, 0], ab = 0, bleibt = 20 } = {}) {
  const E = [];
  const an = p => (p ? [p[0] + ort[0], p[1] + ort[1], (p[2] || 0) + ort[2]] : ort.slice());
  const teil = new Map((plan.teile || []).map(t => [t.id, t]));
  let t = 0,
    ph = null;
  plan.schritte.forEach((s, i) => {
    if (i < ab) return;
    if (ph !== null && s.phase !== ph) E.push({ t, name: 'schau:phase', data: { von: ph, zu: s.phase } });
    ph = s.phase;
    E.push({ t, name: 'schau:schritt', data: { nr: i + 1, n: plan.schritte.length, schritt: s } });
    if (i === ab) {
      E.push({ t, name: 'schau:start', data: { id: 1, name: plan.name, art, plan, typ: plan.typ, an: ort } });
      E.push({ t, name: 'schau:pause', data: { an: false } });
    }
    t += 0.4 / tempo;
    const zeiten = [...new Set((s.griffe || []).map(g => g.zeit || 0))].sort((a, b) => a - b);
    const gesetzt = new Set();
    for (const z of zeiten) {
      let lang = 0;
      for (const g of s.griffe.filter(q => (q.zeit || 0) === z)) {
        const d = (g.dauer || 4) / tempo;
        lang = Math.max(lang, d);
        E.push({ t, name: 'schau:griff', data: { wer: g.wer, art: g.art, an: an(g.an), teil: g.teil || null, takt: tempo } });
        if (TAKT[g.art]) for (let k = 0.45 / tempo; k < d - 0.1; k += TAKT[g.art] / tempo) E.push({ t: t + k, name: 'schau:schlag', data: { art: g.art, an: an(g.an) } });
        if ((g.art === 'setzen' || g.art === 'legen') && g.teil && teil.has(g.teil) && !gesetzt.has(g.teil)) {
          gesetzt.add(g.teil);
          const q = teil.get(g.teil);
          E.push({ t: t + d * 0.8, name: 'schau:teil', data: { id: q.id, name: q.name, kg: q.kg } });
        }
      }
      t += lang;
    }
    for (const id of s.setzt || [])
      if (!gesetzt.has(id) && teil.has(id)) E.push({ t: t - 0.05, name: 'schau:teil', data: { id, name: teil.get(id).name, kg: teil.get(id).kg } });
    t += 0.6 / tempo;
  });
  E.push({ t, name: 'schau:phase', data: { von: ph, zu: '' } });
  E.push({ t: t + bleibt, name: 'schau:ende', data: { fertig: true, art, minuten: Math.round(t / 6) / 10 } });
  return E.map((e, i) => ({ ...e, i })).sort((a, b) => a.t - b.t || a.i - b.i);
}
export function spiele(plan, o = {}) {
  const E = ablauf(plan, o);
  let i = 0,
    t = 0,
    letzt = performance.now(),
    ruht = false,
    lauf = true;
  const id = setInterval(() => {
    const j = performance.now();
    if (!ruht) t += (j - letzt) / 1000;
    letzt = j;
    while (lauf && i < E.length && E[i].t <= t) {
      const e = E[i++];
      o.emit(e.name, e.data);
    }
    if (i >= E.length) halt();
  }, 16);
  function halt() {
    lauf = false;
    clearInterval(id);
  }
  return {
    halt,
    pause(an) {
      ruht = an;
      o.emit('schau:pause', { an });
    },
    spring(s) {
      t = Math.max(t, s);
    },
    stand: () => ({ t, i, n: E.length }),
  };
}

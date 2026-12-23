// ===================== natur-last 7: „Härtetest“ for a building of one's own from the kit (GBLASTFREI, pure) =====================
// The kit works its buildings out itself, as a frame in space (gbau/gb_frei_statik.js: own weight, people, the same snow and the same storm all at
// once). Here its answer is put into the form of gbau/gb_last.js, so that the same film can show it: which timber bears how much, where snow
// lies, which way the storm blows, whether it stands. No bending lines: the kit says how far each timber is used, not how it bends.
//   aus(B, P) → as GBLAST.pruefe, with frei: true and form.schnee [{ o: the middle of the top, u, v, hu, hv, frei(x, y, z) }] · P: GBFREISTATIK.pruefe
import { GBFREI as F } from './gb_frei.js';
import { GBLAST } from './gb_last.js';
export const GBLASTFREI = (() => {
  // the names the show knows (gg/gg_last_rein.js): what carries, what stays on the ground
  const BT = {
    fundament: 'Fundament',
    stein: 'Fundament',
    erde: 'Kiesbett',
    wasser: 'Kiesbett',
    pfosten: 'Pfosten',
    rund: 'Pfosten',
    balken: 'Pfette',
    strebe: 'Kopfband',
    brett: 'Riegel',
  };
  const dachteil = m => (m === 'holz' ? 'Sparren' : m === 'schal' ? 'Dachschalung' : 'Dachhaut');
  const gross = t => t.charAt(0).toUpperCase() + t.slice(1);
  function aus(B, P) {
    const L = B.o.teile || [];
    if (!P || !P.teile || !L.some(t => /pfosten|rund|balken|strebe|dielen|platte|dach/.test(t.k))) return null;
    const by = new Map(L.map(t => [t.i, t])),
      parts = B.parts.map(p => {
        const t = by.get(p.f);
        return t ? Object.assign({}, p, { bt: t.k === 'dach' ? dachteil(p.m) : BT[t.k] || F.ARTEN[t.k].name }) : p;
      }),
      E = new Map();
    // ---- each timber: how far it is used ----
    for (const t of L) {
      const e = P.teile.get(t.i),
        A = F.ARTEN[t.k];
      if (!e || ['erde', 'wasser'].includes(t.k)) continue;
      const w = (e.L || []).find(q => q.stufe === e.stufe) || null,
        K = F.kaesten(t)[0];
      E.set(t.i, {
        id: 'frei',
        i: t.i,
        name: gross(A.name),
        eta: Number.isFinite(e.last) ? e.last : 0,
        stufe: e.stufe,
        w: 0,
        text: w ? w.text : '',
        hilft: w ? w.hilft || '' : '',
        rechnung: (e.rechnung && e.rechnung.length ? e.rechnung : (w && w.rechnung) || []).slice(0, 5),
        wo: [K.c[0], K.c[1], K.c[2] + K.hw],
      });
    }
    const teil = new Map();
    for (const p of parts) if (E.has(p.f)) teil.set(p, [E.get(p.f)]);
    // ---- where snow lies: the tops of areas, as far as nothing roofs them over ----
    const FL = L.filter(t => F.ARTEN[t.k].form === 'flaeche').map(t => F.kaesten(t)[0]),
      flach = k => {
        const auf = k.w[2] < 0 ? -1 : 1;
        return {
          o: k.c.map((v, i) => v + auf * k.w[i] * k.hw),
          u: k.u,
          v: k.v,
          hu: k.hu,
          hv: k.hv,
          w: k.w.map(v => v * auf),
        };
      },
      T = FL.map(flach).filter(k => k.w[2] > 0.7 && k.hu > 0.25 && k.hv > 0.25),
      ueber = (k, x, y, z) => {
        // the top's plane over (x, y), inside its edges
        const h = k.o[2] - (k.w[0] * (x - k.o[0]) + k.w[1] * (y - k.o[1])) / k.w[2];
        if (h < z + 0.3) return false;
        const d = [x - k.o[0], y - k.o[1], h - k.o[2]],
          a = d[0] * k.u[0] + d[1] * k.u[1] + d[2] * k.u[2],
          b = d[0] * k.v[0] + d[1] * k.v[1] + d[2] * k.v[2];
        return Math.abs(a) < k.hu && Math.abs(b) < k.hv;
      },
      frei = (x, y, z) => !T.some(k => ueber(k, x, y, z)),
      schnee = T.filter(k => {
        // (a deck wholly under a roof stays bare)
        let n = 0;
        for (const p of [-0.8, 0, 0.8])
          for (const q of [-0.8, 0, 0.8])
            if (frei(...k.o.map((v, i) => v + k.u[i] * p * k.hu + k.v[i] * q * k.hv))) n++;
        return n > 2;
      }).map(k => ({ ...k, frei }));
    // ---- the loads ----
    const s = GBLAST.mu1(0) * GBLAST.sk(),
      flaeche = schnee.reduce((q, k) => q + 4 * k.hu * k.hv * k.w[2], 0),
      f = B.foot,
      rand = [-f.hx, f.hx, -f.hy, f.hy],
      last = {
        sk: GBLAST.sk(),
        mu: GBLAST.mu1(0),
        s,
        g: 0,
        neig: 0,
        hoch: schnee.length ? s / GBLAST.WICHTE.gesetzt : 0,
        gesamt: s * flaeche,
        flaeche,
        rand,
        qp: GBLAST.ORT.qp,
        boe: GBLAST.boe(GBLAST.ORT.qp),
        sprung: false,
        dach: 0,
        bau: ((P.fakten || {}).kg || 0) * 0.00981,
      };
    // ---- the whole: does it tip, does it sway ----
    const kippt = (P.gesamt || []).find(g => g.k === 'kippt'),
      ganz = [],
      W = P.wackelt || {},
      quer = ((W.y || {}).v || 0) > ((W.x || {}).v || 0),
      d = quer ? [0, 1] : [1, 0];
    for (const [n, id, name] of [
      ['x', 'steif-laengs', 'Zur Seite'],
      ['y', 'steif-quer', 'Von vorn nach hinten'],
    ]) {
      const w = W[n];
      if (!w) continue;
      const g = (P.gesamt || []).find(
          q => q.k === 'wackelt' && (q.n === n || (q.text || '').includes(n === 'x' ? 'seit' : 'vorn'))
        ),
        eta = Number.isFinite(w.v) ? w.v : 0;
      ganz.push({
        id,
        name,
        wind: true,
        frei: true,
        eta,
        stufe: g ? g.stufe : eta > 1 ? 1 : 0,
        womit: '',
        text: g ? g.text : '',
        hilft: g ? g.hilft || '' : '',
        rechnung: [
          `Oben bewegt er sich ${GBLAST.de(w.u * 100, 1)} cm bei Sturm und wenn sich Leute bewegen, zu ${GBLAST.pro(eta)} ausgelastet`,
        ],
        wo: [n === 'x' ? f.hx : 0, n === 'x' ? 0 : f.hy, B.facts.first],
      });
    }
    ganz.push({
      id: 'halt',
      name: 'Halt am Boden',
      wind: true,
      frei: true,
      eta: kippt ? 1.5 : 0, // (the kit says whether it tips, not how nearly)
      stufe: kippt ? 2 : 0,
      wie: 'kippen',
      wege: [],
      d,
      anker: 0,
      kraft: 0,
      sog: 0,
      text: kippt ? kippt.text : '',
      hilft: kippt ? kippt.hilft || '' : '',
      rechnung: [],
      wo: [-d[0] * f.hx, -d[1] * f.hy, 0.4],
    });
    const teile = [...E.values()].sort((a, b) => b.stufe - a.stufe || b.eta - a.eta),
      alle = [...teile, ...ganz].sort((a, b) => b.stufe - a.stufe || b.eta - a.eta),
      stufe = alle.reduce((m, e) => Math.max(m, e.stufe), 0);
    return {
      frei: true,
      stufe,
      eta: alle.reduce((m, e) => Math.max(m, e.eta), 0),
      last,
      teile,
      ganz,
      alle,
      schlimm: alle[0] || null,
      reserve: { schnee: null, schneeHoch: null, boe: null },
      form: { flaechen: [], linien: [], schub: null, wind: { d, kante: d[0] ? f.hx : f.hy }, ax: 'x', teil, schnee },
      B: Object.assign({}, B, { parts }),
    };
  }
  return { aus };
})();
if (typeof window !== 'undefined') window.GBLASTFREI = GBLASTFREI;

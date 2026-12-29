// ===================== V35, V42: the plan of purchases, wired to the sheet of the production (GGFTREPPE) =====================
// Falko, 24.12.2026, 17:17: „… erstmal digital beobachten möchten, wie wir heute herstellen und dann Stück für Stück uns verbessern mit neuen Geräten, Maschinen und so weiter“, and
// 25.12.2026, 0:23: „… die Reihenfolge vorschlagen der Beschaffung“. The list, its picture and its cards: gg/gg_fertigung_kauf.js. Here: every purchase has a switch (the sheet and the
// story then reckon with it), „Zusehen“ (the story, right where one sees it at work) and „Haben wir jetzt“: it becomes part of today, and everything reckons on from there.
//   GGFTREPPE.html(K)         K = GGFKETTE's side of it (its Z, E, wege …)            .klick(d, K)  a button of it → true: draw anew
//   GGFTREPPE.setze(K)        tells the reckoning what they have by now (Z.hat)       .sauber(v)  what is kept, made clean
//   GGFTREPPE.schalte(id, K)  → the ways with this purchase put in, or taken out again      .seh(id, K)  → { wege, ab }: the ways up to it and where the story starts
//   GGFTREPPE.akku(K)         { q, n } the battery they have, or null        .plan(K, monat)  FKAUF.plan for the board of the sheet
import { FABLAUF as A } from '../fert/fert_ablauf.js';
import { FKAUF } from '../fert/fert_kauf.js';
import { FSTATION } from '../fert/fert_station.js';
import { FSTROM } from '../fert/fert_strom.js';
import { GGFKAUF } from './gg_fertigung_kauf.js';
export const GGFTREPPE = (() => {
  const { round, max } = Math;
  // where in „Vom Block zum Brett“ one sees it at work: ids of FBLOCK.ablauf and FHANDW.schritte; what has a scene of its own begins there (fert/fert_station.js), the
  // router is watched where it stands
  const BILD = { serie: 'trommel-o', grob: 'trommel-o', band: 'scheibe-1', rundum: 'hobeln', vnut: 'hobeln', feld: 'k240', glatt: 'fein-o', zugabe: 'scheibe-1', gang: 'g120', block: 'hobeln', rahmen: 'rille', fein: 'k240', schraeg: 'schweizer', spitzen: 'wasser', klotz: 'klotz', ganz: 'platten', presse: 'auflegen', mass: 'scheibe-1', fraese: null }; // prettier-ignore
  const ding = FKAUF.ding;
  const heute = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const tag = am => am.split('-').reverse().map(Number).slice(0, 2).join('.') + '.';
  // [{ id, am: 'JJJJ-MM-TT', q?, n? }] – each once, in the order they came
  function sauber(v) {
    const da = new Set();
    return (Array.isArray(v) ? v : [])
      .slice(0, 40)
      .filter(e => {
        if (!e || typeof e !== 'object' || da.has(e.id) || !/^\d{4}-\d\d-\d\d$/.test(e.am)) return false;
        if (e.id === 'sonne' ? !FSTROM.QUELLEN.some(q => q.wh && q.id === e.q) : !ding(e.id)) return false;
        return da.add(e.id);
      })
      .map(e =>
        e.id === 'sonne' ? { id: e.id, am: e.am, q: e.q, n: max(1, round(+e.n) || 1) } : { id: e.id, am: e.am }
      );
  }
  const ids = K => K.Z.hat.map(e => e.id);
  const akku = K => K.Z.hat.find(e => e.id === 'sonne') || null;
  const setze = K => FKAUF.stand(ids(K));
  // ---- the plan, kept until something it is reckoned with changes
  let alt = { k: '', P: null };
  function plan(K, monat) {
    const e = Object.assign(K.E(), { wege: null }),
      k = JSON.stringify([e, K.Z.hat, monat]);
    if (alt.k !== k) alt = { k, P: FKAUF.plan(e, ids(K), { monat, akku: akku(K) }) };
    return alt.P;
  }
  const kauf = (id, K) => {
    const P = plan(K, GGFKAUF.Z.monat);
    return [...P.L, ...P.ideen, ...P.ab, ...P.nicht].find(s => s.id === id) || null;
  };
  // is it in the ways w (a way can take in another one: board after board, and a coarser belt on top)
  const drin = (t, w) =>
    !!t.wege &&
    Object.keys(t.wege).length > 0 &&
    Object.entries(t.wege).every(([k, v]) => {
      const s = A.SCHRITTE.find(q => q.id === k);
      return w[k] === v || (!!s && (A.weg(s, w[k]).auch || []).includes(v));
    });
  function schalte(id, K) {
    const t = ding(id),
      w = K.wege(),
      h = A.STUFEN[0].wege;
    if (!t || !t.wege) return w;
    // (whole panels: a switch of its own in „Fertigung“, the same here)
    if (id === 'ganz') return A.mitPlatte(w, drin(t, w) ? 'heute' : 'ganz');
    // (an arm without the router it serves is nothing)
    if (!drin(t, w)) return Object.assign({}, w, t.ohne && !drin({ wege: t.ohne }, w) ? t.ohne : null, t.wege);
    return Object.assign(
      {},
      w,
      Object.fromEntries(Object.keys(t.wege).map(k => [k, h[k]])),
      t.tipp && t.ohne && !drin({ wege: t.ohne }, h) ? t.ohne : null
    );
  }
  function film(s) {
    const W = Object.entries(s.wege || {}).filter(([k]) => s.J.S[k]);
    if (W.length && W.every(([k]) => !s.J.S[k].da)) return null; // (this board has no such step)
    if (s.id in BILD) return BILD[s.id];
    for (const [k, v] of W) {
      const F = FSTATION.fuer(k, v) && s.J.S[k].da && FSTATION.folge(k, s.J.B, s.J.wege);
      if (F) return F[0].id;
    }
    return null;
  }
  function seh(id, K) {
    const s = kauf(id, K);
    return s ? { wege: s.alle, ab: film(s) } : { wege: K.wege(), ab: null };
  }
  function habt(K) {
    if (!K.Z.hat.length) return '';
    const { davor, heute: J } = plan(K, GGFKAUF.Z.monat),
      m = davor.length ? davor[0].m - J.m : 0;
    return `<div class="ff-hat"><b>Das habt ihr schon</b>${K.Z.hat
      .map(
        e =>
          `<span>${K.esc(e.id === 'sonne' ? `Powerstation ${FSTROM.quelle(e.q).kurz}` : ding(e.id).name)}<small>seit ${tag(e.am)}</small><button type="button" class="ff-link" data-nicht="${e.id}">doch nicht</button></span>`
      )
      .join('')}${m >= 0.5 ? `<span>${K.de(m)} Minuten weniger je Brett als am Anfang.</span>` : ''}</div>`;
  }
  function html(K) {
    const w = K.wege(),
      cnc = w['planen-o'] === 'cnc';
    return GGFKAUF.html(K, {
      plan: monat => plan(K, monat),
      habt: habt(K),
      drin: s => drin(s, w),
      // (what the router does nobody does by hand any more)
      zu: s => cnc && s.id !== 'fraese' && Object.keys(s.wege).some(k => w[k] === 'cnc'),
      film: s => !!film(s),
      ding: typ => !!typ && !!(window.GBKAT && window.GBKAT.typ(typ)),
      steht: typ => ((window.GBAU && window.GBAU.state.items) || []).some(q => q.typ === typ),
      // (what the steps before it have spared already it cannot spare again)
      zuerst: s => {
        const q = A.allein(K.E());
        return q.ab && q.minuten > 2 * s.minuten ? `Gerechnet ist sie auf alles davor. Käme sie zuerst, wären es ${K.de(q.minuten)} Minuten weniger je Brett, bezahlt nach rund ${K.de(round((q.ab[0] + q.ab[1]) / 20) * 10)} Brettern. Den größten Teil davon holt ihr aber auch mit Kleinteilen.` : ''; // prettier-ignore
      },
    });
  }
  function klick(d, K) {
    if (d.habe) {
      const [id, q, n] = d.habe.split(':');
      if (!K.Z.hat.some(e => e.id === id)) {
        const w = K.wege();
        K.Z.hat = sauber([...K.Z.hat, { id, am: heute(), q, n: +n }]);
        setze(K);
        // (what was switched on besides stays switched on)
        if (ding(id).wege)
          K.setzeWege(K.Z.stufe === 'eigen' ? Object.assign({}, w, ding(id).wege) : K.mit(A.stufeVon(K.Z.stufe).wege));
      }
      K.F.tipp = null;
      K.merke();
      return true;
    }
    if (d.nicht) {
      const w = K.Z.stufe === 'eigen' ? K.wege() : null;
      K.Z.hat = K.Z.hat.filter(e => e.id !== d.nicht);
      setze(K);
      if (w) K.setzeWege(w);
      K.merke();
      return true;
    }
    return false;
  }
  return { BILD, html, klick, sauber, setze, schalte, seh, akku, plan, heute, tag };
})();
window.GGFTREPPE = GGFTREPPE;

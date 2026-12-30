// ===================== natur-ideen 3: „Natürlicher machen“ – a plan of straight pieces gets gentle bends (GGNATUR) =====================
// Falko, 22.12.2026: „… alles ist sehr gerade, eckig, kantig, rechtwinklig. Ich möchte aber auch organische Strukturen“. His drafts come from the
// style gardens: rows of metre-long pieces of path, rectangles of bed and meadow, staked hedges. One button turns the draft that is shown – or the
// one thing that is chosen – into free forms: same place, same size, same planting (gbau/gb_natuerlich.js does the geometry). A slider says how
// far it swings, „ruhig – verspielt“; moved right after, it starts again from the draft as it was. All of it is one step of „Rückgängig“.
//   shelf „Ideen“ (gg/gg_ideen.js asks for kopf(), klick())    a line on top as long as the draft has something straight
//   properties of a path, a bed, a meadow, a hedge …          a section with the same button for this thing alone
// Computed in the drawing's coordinates (the garden upright), as the ideas are; what stands in the garden now is GGIDEEN.umfeld().
import { LAGE } from '../core/gartenrahmen.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBNATUR } from '../gbau/gb_natuerlich.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGIDEEN } from './gg_ideen.js';
export const GGNATUR = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // letzte: what was turned last – { entwurf, nachher: how the plan looked right after, ids: the new things, nur, n }
  const R = { spiel: 50, letzte: null, ms: 0 };
  const items = () => (GBAU.state ? GBAU.state.items : []);
  const gerade = it => GBNATUR.gerade(it);
  const zahl = () => items().filter(gerade).length;
  const bild = () => JSON.stringify(items().map(it => [it.typ, it.x, it.y, it.az, it.o]));
  // into the drawing's coordinates and back
  const hin = it => {
      const [x, y] = LAGE.zurueck(it.x, it.y);
      return { id: it.id, typ: it.typ, x, y, az: GBLAGE.zeig(it.az), o: it.o || {} };
    },
    her = it => {
      const [x, y] = GBLAGE.rund(...LAGE.nach(it.x, it.y), v => Math.round(v * 10) / 10);
      return { typ: it.typ, x, y, az: GBLAGE.lies(it.az), o: it.o };
    };
  function pflanzen() {
    try {
      const db = GPLAN.data && GPLAN.data.db;
      if (!GPLAN.ready || !db) return [];
      return GPLAN.plannedGet().map(p => {
        const [x, y] = LAGE.zurueck(p.x, p.y),
          a = db.byId.get(p.id);
        return { x, y, tree: !!a && GPMODEL.isTree(a) };
      });
    } catch (e) {
      return [];
    }
  }
  // what the button would do: { weg: [ids], dazu: [things in the world's coordinates], n } – nur: the id of one thing, else the whole plan
  function rechne(spiel, nur = 0) {
    const Z = items().map(hin),
      U = GGIDEEN.umfeld(),
      eins = nur ? Z.find(it => it.id === nur) : null;
    if (nur && !eins) return null;
    const r = GBNATUR.entwurf(Z, {
      site: U.site,
      tor: U.tor,
      ziel: U.ziel,
      tueren: U.tueren,
      pflanzen: pflanzen(),
      spiel: spiel / 100,
      k: 1 + ((Z[0] && Z[0].id) || 0),
      nur: eins,
    });
    return { weg: r.weg.map(it => it.id), dazu: r.dazu.map(her), n: r.n };
  }
  function satz(r, nur) {
    if (nur) return 'In sanften Bögen. „Rückgängig“ nimmt es zurück.';
    const n = r.n,
      T = [];
    if (n.wege) T.push(n.wege === 1 ? 'ein Weg' : n.wege + ' Wege');
    if (n.flaechen) T.push(n.flaechen === 1 ? 'eine Fläche' : n.flaechen + ' Beete und Flächen');
    if (n.linien) T.push(n.linien === 1 ? 'eine Hecke' : n.linien + ' Hecken und Zäune');
    const was = T.length < 2 ? T.join('') : T.slice(0, -1).join(', ') + ' und ' + T[T.length - 1];
    return `Aus ${r.weg.length} geraden Teilen: ${was} in sanften Bögen. „Rückgängig“ nimmt es zurück.`;
  }
  // the button. nur: the id of one thing (0: the whole plan) → { ok, weg, dazu, ids, n } or { ok: false }
  function mache(nur = 0, still = false) {
    const t0 = performance.now(),
      r = rechne(R.spiel, nur);
    if (!r || !r.weg.length || !r.dazu.length) {
      if (!still) toast(nur ? 'Hier ist nichts mehr gerade.' : 'In diesem Entwurf ist nichts mehr gerade.', 2600);
      return { ok: false };
    }
    const ids = GBAU.ersetze(r.weg, r.dazu);
    R.ms = Math.round(performance.now() - t0);
    R.letzte = { entwurf: GBAU.state.entw.cur, nachher: bild(), ids, nur, n: r.n };
    if (nur) GBAU.select(ids[0]);
    if (!still) toast(satz(r, nur), 4200);
    return { ok: true, weg: r.weg.length, dazu: r.dazu.length, ids, n: r.n };
  }
  // is what was turned last still as it was made? Then the slider works on it: the same step again, from the plan as it was before
  const frisch = () => !!R.letzte && R.letzte.entwurf === GBAU.state.entw.cur && R.letzte.nachher === bild();
  function zurueck() {
    const GG = window.GG;
    if (GG && GG.on && GG.verlauf) GG.verlauf.zurueck();
    else GBAU.undo();
  }
  function spiel(v) {
    R.spiel = Math.max(0, Math.min(100, Math.round(v)));
    if (!frisch()) return false;
    const { nur } = R.letzte;
    zurueck(); // (undone and done again: it stays one step)
    return mache(nur, true).ok;
  }
  // ---------------- on the shelf „Ideen“ ----------------
  // kurz: on the shelf, where the finished gardens below must stay in sight (test/stil_umbau.py) – button and slider in one row
  const regler = kurz =>
    `<label class="gg-ideen-dichte gg-natur-spiel" title="Wie weit Wege und Beete schwingen: links ruhig, rechts verspielt"><span>${kurz ? 'Bögen' : 'ruhig'}</span><input type="range" min="0" max="100" step="10" value="${R.spiel}" aria-label="Wie weit Wege und Beete schwingen, von ruhig bis verspielt">${kurz ? '' : '<span>verspielt</span>'}</label>`;
  function kopf() {
    const n = zahl(),
      neu = frisch() && !R.letzte.nur;
    if (n < 3 && !neu) return '';
    return (
      '<div class="gg-natur kurz">' +
      (neu
        ? '<button type="button" class="gg-btn sm" data-natur="zurueck" title="Wieder die geraden Wege und Beete">Zurück zu gerade</button>'
        : '<button type="button" class="gg-btn pri sm" data-natur="alles" title="Wege, Beete, Wiesen und Hecken dieses Entwurfs in sanften Bögen – gleicher Platz, gleiche Größe, gleiche Pflanzen">Natürlicher machen</button>') +
      regler(true) +
      '</div>'
    );
  }
  // → true when the click was meant for this line
  function klick(t) {
    const GG = window.GG,
      r = t.closest('.gg-natur-spiel');
    if (r) {
      const v = +r.querySelector('input').value;
      if (v !== R.spiel && spiel(v) && GG) GG.neu();
      return true;
    }
    const b = t.closest('[data-natur]');
    if (!b) return false;
    if (b.dataset.natur === 'alles') mache(0);
    else if (b.dataset.natur === 'zurueck' && frisch()) {
      zurueck();
      R.letzte = null;
    }
    if (GG) GG.neu();
    return true;
  }
  // ---------------- in the properties of a thing ----------------
  const ding = s => (s && s.art === 'bau' ? items().find(q => q.id === s.id) : null) || null;
  const meins = id => frisch() && !!R.letzte.nur && R.letzte.ids.includes(id);
  (window.GGQ = window.GGQ || []).push(GG => {
    const zieh = t => {
      const r = t.closest('.gg-natur-spiel'),
        v = r ? +r.querySelector('input').value : R.spiel;
      if (v !== R.spiel && spiel(v)) GG.neu();
      return !!r;
    };
    GG.eigenschaften.teil({
      id: 'natur',
      order: 13,
      fuer: s => {
        const it = ding(s);
        return !!it && (gerade(it) || meins(it.id));
      },
      html(s) {
        const it = ding(s);
        if (!it) return '';
        const da = meins(it.id),
          was = da
            ? 'Zieh am Regler, bis es dir gefällt.'
            : GBNATUR.istWeg(it)
              ? 'Der ganze Weg in sanften Bögen.'
              : esc(GBKAT.typ(it.typ).name) + ' mit weichem Umriss, gleich groß.';
        return (
          `<div class="gg-natur"><p class="gg-natur-t"><b>Natürlicher machen</b> <span>${was}</span></p>` +
          regler() +
          (da
            ? ''
            : '<div class="gg-row"><button type="button" class="gg-btn sm" data-natur="eins">Natürlicher machen</button></div>') +
          '</div>'
        );
      },
      klick(t, s) {
        if (zieh(t) || !s || !t.closest('[data-natur="eins"]')) return;
        mache(s.id);
        GG.neu();
      },
      eingabe: t => void zieh(t),
    });
  });
  return {
    mache,
    spiel,
    rechne,
    kopf,
    klick,
    zahl,
    get frisch() {
      return frisch();
    },
    get stand() {
      return { spiel: R.spiel, ms: R.ms, letzte: R.letzte ? { n: R.letzte.n, nur: R.letzte.nur } : null };
    },
  };
})();
window.GGNATUR = GGNATUR;

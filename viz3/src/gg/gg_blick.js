// ===================== v25-stimmig 3: „Blick“ in the properties of a bench or a lounger (GGBLICK) =====================
// One sentence says what one looks at from there, and where turning is worth it one button turns the seat to it – one step of „Rückgängig“. For seats that stand
// outside and look one way (a bench, a lounger, an armchair …), not for chairs at a table. gbau/gb_blickrat.js does the looking.
//   GGBLICK.rat(id) → { satz, dreh: the azimuth it would be turned to | null } or null (tests)      GGBLICK.dreh(id)
import { LAGE } from '../core/gartenrahmen.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBLICKRAT } from '../gbau/gb_blickrat.js';
import { GGIDEEN } from './gg_ideen.js';
import { GGDATEN } from './gg_dinge_daten.js';
export const GGBLICK = (() => {
  const SITZ = /bank|liege|sessel|sofa|schaukelstuhl/,
    HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'],
    ZIEL = {
      'teich-frei': 'teich',
      teich: 'teich',
      'teich-rund': 'teich',
      'teich-lang': 'teich',
      teichfrei: 'teich',
      feuerstelle: 'feuer',
      rosenbogen: 'bogen',
      'huegel-frei': 'huegel',
      'beet-frei': 'beet',
      stauden: 'beet',
      'rasen-frei': 'spiel',
      'wiese-frei': 'wiese',
      wiese: 'wiese',
    };
  const items = () => (GBAU.state ? GBAU.state.items : []),
    ding = s => (s && s.art === 'bau' ? items().find(q => q.id === s.id) : null) || null,
    was = it => (it.typ === 'ding' && it.o && it.o.moebel && it.o.moebel[0] ? it.o.moebel[0].d : it.typ);
  // does one sit there looking one way?
  function sitz(it) {
    if (!it) return false;
    if (it.typ === 'gartenbank') return true;
    if (it.typ !== 'ding' || !SITZ.test(was(it))) return false;
    const N = ((GGDATEN.byId.get(was(it)) || {}).nutzen || []).filter(n => n.art === 'sitzen' || n.art === 'liegen');
    return N.length > 0 && N.every(n => !n.yaw);
  }
  // what stands round it, in the drawing's coordinates
  function welt(ich) {
    const S = GGIDEEN.umfeld().site,
      S0 = GGIDEEN.site0(),
      W = {
        neigh: S0.neigh || [],
        bach: (S0.bach && S0.bach.line) || [],
        bauten: S.buildings.map(b => ({ key: b.key, foot: b.foot })),
        baeume: [
          ...(S.trees || []).map(t => ({ x: t[0], y: t[1], r: t[2], art: t[4] })),
          // (the hedge of today, where it is higher than the eye of who sits)
          ...(S0.busch || []).filter(b => b[3] > 1.3).map(b => ({ x: b[0], y: b[1], r: b[2], art: '' })),
        ],
        ziele: [],
        hecken: [],
      };
    for (const it of items()) {
      if (it.id === ich) continue;
      const [x, y] = LAGE.zurueck(it.x, it.y),
        z = { x, y, az: GBLAGE.zeig(it.az) },
        frei = it.o && it.o.f;
      let P = null;
      if (frei) P = GBFORM.welt(z, GBFORM.umriss(it.o.f, { q: 0.6 }));
      const art = /feuer/.test(was(it)) ? 'feuer' : ZIEL[it.typ];
      if (art) W.ziele.push(P ? { art, P } : { art, x, y, r: 1 });
      else if (it.typ === 'hecke-frei' && (it.o.h ?? 1.5) >= 1.2) W.hecken.push(P);
      else if (!frei && it.typ !== 'ding') {
        const B = GBBAU.build(it.typ, it.o);
        if (B && B.facts && B.facts.geschlossen)
          W.bauten.push({
            key: it.typ,
            foot: GBREGELN.corners(z, [-B.foot.hx, B.foot.hx, -B.foot.hy, B.foot.hy + (B.foot.ver || 0)]),
          });
      }
    }
    try {
      const db = GPLAN.data && GPLAN.data.db;
      if (GPLAN.ready && db)
        for (const p of GPLAN.plannedGet()) {
          const a = db.byId.get(p.id);
          if (!a || !(GPMODEL.isTree(a) || a.schicht === 'strauch')) continue;
          const [x, y] = LAGE.zurueck(p.x, p.y);
          W.baeume.push({ x, y, r: GPMODEL.finalSize(a).w / 2, art: '' });
        }
    } catch (e) {}
    return W;
  }
  let letzte = null; // { key, r }: the properties are drawn often, the garden changes seldom
  function rat(id) {
    const it = items().find(q => q.id === id);
    if (!sitz(it)) return null;
    const key = JSON.stringify([id, GBAU.state.items, GBAU.state.best, GPLAN.ready ? GPLAN.plannedGet().length : 0]);
    if (letzte && letzte.key === key) return letzte.r;
    let r = null;
    try {
      const p = LAGE.zurueck(it.x, it.y),
        W = welt(id);
      // (a seat in a room looks at the room)
      if (!W.bauten.some(b => GBREGELN.inP(p, b.foot))) {
        const { hier, besser } = GBBLICKRAT.rat(p, GBLAGE.zeig(it.az) - 90, W),
          nach = a => HIMMEL[Math.round((((GPSUN.wahr(LAGE.az(a)) % 360) + 360) % 360) / 45) % 8];
        r = {
          satz:
            // (a fire or water before the yard is still what one looks at)
            (hier.hof < 0.5
              ? `Von hier schaut man ${GBBLICKRAT.wohin(hier.ziel)}.`
              : hier.ziel && GBBLICKRAT.ART[hier.ziel.art][0] >= 4
                ? `Von hier schaut man ${GBBLICKRAT.wohin(hier.ziel)}, dahinter auf den Nachbarhof.`
                : 'Von hier schaut man auf den Nachbarhof.') +
            (besser
              ? ` Nach ${nach(besser.a)} gedreht läge ${GBBLICKRAT.wer(besser.sieh.ziel)} vor einem.`
              : hier.hof >= 0.5
                ? ' Ein kleiner Baum oder zwei Sträucher an der Grenze nehmen ihn aus dem Bild.'
                : ''),
          dreh: besser ? Math.round(LAGE.az(besser.a) + 90 + 360) % 360 : null,
          hof: hier.hof,
        };
      }
    } catch (e) {
      console.warn('GGBLICK', e);
    }
    letzte = { key, r };
    return r;
  }
  function dreh(id) {
    const r = rat(id);
    return !!r && r.dreh !== null && GBAU.setze(id, { az: r.dreh });
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.eigenschaften.teil({
      id: 'blick',
      order: 12.4,
      fuer: s => sitz(ding(s)) && !!rat(s.id),
      html(s) {
        const r = rat(s.id);
        return r
          ? `<p class="gg-fein gg-blick"><b>Blick</b> ${r.satz}</p>` +
              (r.dreh !== null
                ? '<div class="gg-row"><button type="button" class="gg-btn sm" data-blick="dreh">Dorthin drehen</button></div>'
                : '')
          : '';
      },
      klick(t, s) {
        if (!s || !t.closest('[data-blick]')) return;
        dreh(s.id);
        GG.neu();
      },
    });
  });
  return { rat, dreh, sitz: id => sitz(items().find(q => q.id === id)) };
})();
window.GGBLICK = GGBLICK;

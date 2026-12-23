// ===================== v26-menue: „Ausführung“ – another variant of a thing that stands already (GGTAUSCH) =====================
// Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ The library has one card per kind of thing (gg/gg_familie.js); its variants stand in the
// properties of a planned thing with the same small pictures. A click puts the other one in its place: same spot, same direction, the line or the outline as
// it was drawn, one step of „Rückgängig“; the thing keeps its number, so its year and its pages in the diary stay with it.
//   A fence, a bed, a way …      the row takes the place of the choice by names they had (GGTAUSCH.wahl says which one: gbau/gb_modus.js leaves it out)
//   a straight piece of old      (gg/gg_familie.js ALT) becomes the drawn form of the same kind, through what „Natürlicher machen“ does
//   a thing inside a building    the variants that fit into it (gg/gg_einrichten.js)
import { GG } from './gg_rahmen.js';
import { GGFAM } from './gg_familie.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBNATUR } from '../gbau/gb_natuerlich.js';
import { GBINNEN } from '../gbau/gb_innen.js';
export const GGTAUSCH = (() => {
  const esc = GG.esc;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.error('GGTAUSCH', e);
      return d;
    }
  };
  const item = id => GBAU.state.items.find(q => q.id === id) || null;
  const url = (art, id) => (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '';
  // a key of gg_familie.js → { key, name, bild, T, karte (one card of a drawn form), ding }
  function lies(k) {
    const { art, id } = GGFAM.lies(k),
      [typ, karte] = id.split(':'),
      T = art === 'moebel' ? null : GBKAT.typ(typ);
    if (T) {
      const c = karte ? (T.karten || []).find(q => q.id === karte) : null;
      if (karte && !c) return null;
      return {
        key: k,
        name: c ? c.name : T.name,
        text: (c || T).text || '',
        bild: url('bau', typ + (c ? '-' + c.id : '')) || (c ? '' : safe(() => GBAU.pic(T), '')),
        T,
        karte: c,
      };
    }
    const d = GGDATEN.byId.get(id) || GBINNEN.ding(id);
    return d ? { key: k, name: d.name, text: d.text || '', bild: url('moebel', d.id), ding: d } : null;
  }
  // what can stand in another's place: lines for lines, outlines for outlines, houses for houses, what hangs on a wall for what hangs on a wall
  const klasse = a =>
    a.ding
      ? a.ding.passt.includes('draussen')
        ? a.ding.wand && a.ding.hoch
          ? 'wand'
          : 'stand'
        : 'drinnen'
      : a.T.frei
        ? 'frei:' + a.T.frei
        : a.T.ufer
          ? 'ufer'
          : a.T.kind === 'haus'
            ? 'haus'
            : 'stand';
  // the card a planned thing was taken from: its key, '' when no card says it
  function kennung(it) {
    if (it.typ === 'ding') {
      const m = (it.o && it.o.moebel) || [];
      return m.length === 1 ? GGFAM.key({ art: 'moebel', id: m[0].d }) : '';
    }
    const T = GBKAT.typ(it.typ);
    if (!T || !T.karten || !T.karten.length) return it.typ;
    const o = GBKAT.opts(it.typ, it.o);
    let best = '',
      n0 = -99;
    for (const c of T.karten) {
      const K = Object.entries(c.o || {}).filter(([k]) => k !== 'h');
      if (K.length && String(o[K[0][0]]) !== String(K[0][1])) continue;
      const n = K.reduce((s, [k, v]) => s + (String(o[k]) === String(v) ? 1 : -1), 0);
      if (n > n0) [n0, best] = [n, it.typ + ':' + c.id];
    }
    return best;
  }
  // the family of a planned thing, an old straight piece by what has taken its place
  function familie(it) {
    const alt = GGFAM.alt({ art: 'bau', id: it.typ }),
      T = GBKAT.typ(it.typ),
      k = alt || kennung(it) || (T && T.karten && T.karten[0] ? it.typ + ':' + T.karten[0].id : '');
    return k ? GGFAM.FAMILIEN.find(f => f.karten.includes(k)) || null : null;
  }
  // → { f, jetzt: key, arten: [lies(…)] } or null: nothing to choose from
  const MERK = new Map();
  function stand(it) {
    const s = it.typ + '|' + JSON.stringify(it.typ === 'ding' ? (it.o.moebel || []).map(m => m.d) : it.o),
      m = MERK.get(it.id);
    if (m && m.s === s) return m.r;
    const r = safe(() => rechne(it), null);
    if (MERK.size > 60) MERK.clear();
    MERK.set(it.id, { s, r });
    return r;
  }
  function rechne(it) {
    const f = familie(it);
    if (!f) return null;
    const alt = GGFAM.alt({ art: 'bau', id: it.typ }),
      jetzt = alt ? '' : kennung(it),
      ich = lies(alt || jetzt || f.karten.find(k => k.startsWith(it.typ + ':')) || it.typ);
    if (!ich) return null;
    const c = klasse(ich);
    if (c === 'ufer' || c === 'drinnen') return null;
    const arten = f.karten.map(lies).filter(a => a && klasse(a) === c);
    // what a drawn form can be without having a card of its own (the damp bed)
    const T = GBKAT.typ(ich.T ? ich.T.id : ''),
      w = T && T.frei && T.karten && T.karten.length ? (T.wahl || [])[0] : null;
    if (w)
      for (const q of w.opt)
        if (!T.karten.some(k => (k.o || {})[w.k] === q.id))
          arten.push({ key: T.id + '=' + q.id, name: q.name, text: q.text || '', bild: '', T, o: { [w.k]: q.id } });
    const da = jetzt || (w ? T.id + '=' + GBKAT.opts(it.typ, it.o)[w.k] : '');
    return arten.length > 1 ? { f, jetzt: da, arten, wahl: w && !alt ? w.k : '' } : null;
  }
  // the choice of a type that this row makes (gb_modus.js): its key, or ''
  function wahl(it) {
    const s = stand(it);
    return (s && s.wahl) || '';
  }
  // another variant in its place
  function tausche(id, key) {
    const it = item(id),
      s = it && stand(it),
      a = s && s.arten.find(q => q.key === key);
    if (!a || key === s.jetzt) return false;
    const alt = GGFAM.alt({ art: 'bau', id: it.typ });
    if (alt) return ausAlt(it, a);
    if (a.ding) {
      const o = window.GGEINR.freiO(a.ding.id),
        m = it.typ === 'ding' && (it.o.moebel || [])[0];
      // (on its wall: exactly where the other hung)
      if (m) o.moebel = [Object.assign({}, m, { d: a.ding.id })];
      return GBAU.tausche(id, 'ding', o);
    }
    if (a.T.frei) return GBAU.tausche(id, a.T.id, gezeichnet(it, a));
    // what was chosen on purpose stays where the other one knows it too (only what differs from the usual is kept in a plan)
    const o = {};
    if (it.typ !== 'ding' && !a.T.vs)
      for (const [k, v] of Object.entries(it.o || {}))
        if (k in a.T.def && (klasse(a) === 'haus' || !['w', 'd', 'h'].includes(k))) o[k] = v;
    if (klasse(a) === 'haus' && it.o.moebel) o.moebel = it.o.moebel;
    return GBAU.tausche(id, a.T.id, o);
  }
  // the options of a drawn form as another variant: its line or outline as it is; what only the cards of this kind set goes back to the usual
  function gezeichnet(it, a) {
    const o = Object.assign({}, it.o),
      neu = a.karte ? a.karte.o || {} : a.o || {};
    for (const c of (GBKAT.typ(it.typ) || {}).karten || []) for (const k of Object.keys(c.o || {})) delete o[k];
    if (it.typ !== a.T.id) for (const k of Object.keys(o)) if (!['f', 'w', 'd'].includes(k)) delete o[k];
    return Object.assign(o, neu);
  }
  // a straight piece of the first time → the drawn form (as „Natürlicher machen“ does it, nearly straight), as this variant
  function ausAlt(it, a) {
    const r = GBNATUR.gerade(it) && window.GGNATUR ? safe(() => window.GGNATUR.rechne(12, it.id), null) : null,
      L = r && r.dazu && r.dazu.length ? r.dazu : null;
    if (!L) return schlicht(it, a);
    const neu = a.karte ? a.karte.o || {} : a.o || {};
    for (const e of L) if (e.typ === a.T.id) e.o = Object.assign({}, e.o, neu);
    // one for one: it keeps its number
    if (L.length === 1 && r.weg.length === 1) return GBAU.tausche(it.id, L[0].typ, L[0].o, L[0]);
    const ids = GBAU.ersetze(r.weg, L);
    if (ids.length) GG.waehle('bau', ids[0]);
    return ids.length > 0;
  }
  // … and what that does not know (the old dry wall, the old pond of free shape): a line from end to end, an oval of the same size
  function schlicht(it, a) {
    const { w, d } = GBKAT.opts(it.typ, it.o),
      zu = a.T.frei === 'flaeche',
      P = zu
        ? Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5) * (w / 2), Math.sin((i * Math.PI) / 5) * (d / 2)]) // prettier-ignore
        : [[-w / 2, 0], [w / 2, 0]], // prettier-ignore
      b = a.T.breit ? (a.karte && a.karte.f && a.karte.f.b) || a.T.breit[1] : 1,
      r = a.T.frei ? GBFORM.legen(GBFORM.welt(it, P), { zu, b, az: it.az }) : null;
    if (!r) return false;
    return GBAU.tausche(it.id, a.T.id, Object.assign({}, r.o, a.karte ? a.karte.o || {} : a.o || {}), r);
  }
  // ---------------- the row ----------------
  const LEER =
    '<svg viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill="#8fb86b"/><path d="M6 27c6-14 40-18 48-3 3 7-9 9-24 9S3 33 6 27z" fill="#6d5a41"/><g fill="#d9a7c7"><circle cx="18" cy="23" r="3"/><circle cx="29" cy="19" r="3.400"/><circle cx="41" cy="23" r="3"/></g></svg>';
  const bild = b =>
    b && b.charAt(0) === '<' ? b : b ? `<img src="${esc(b)}" alt="" loading="lazy" decoding="async">` : LEER;
  const reihe = (A, jetzt, daten) =>
    `<h5 class="gg-mono gg-aus">Ausführung</h5><div class="gg-arten${A.length > 6 ? ' viele' : ''}" role="group" aria-label="Ausführung">` +
    A.map(
      a =>
        `<button type="button" class="gg-art${a.key === jetzt ? ' on' : ''}" aria-pressed="${a.key === jetzt}" ${daten(a)} title="${esc(a.text || a.name)}"><span class="gg-bild">${bild(a.bild)}</span><b>${esc(a.name)}</b></button>`
    ).join('') +
    '</div>';
  // inside a building: the variants of this thing that fit there, on the floor or at the wall as it does
  function innen(d, typ) {
    const f = GGFAM.von({ art: 'moebel', id: d.id });
    if (!f) return '';
    const passt = new Set(GBINNEN.passend(typ, null).map(q => q.id)),
      A = f.karten
        .map(lies)
        .filter(a => a && a.ding && (a.ding.id === d.id || (passt.has(a.ding.id) && !!a.ding.wand === !!d.wand && !!a.ding.decke === !!d.decke))); // prettier-ignore
    return A.length > 1 ? reihe(A, GGFAM.key({ art: 'moebel', id: d.id }), a => `data-tausch="${esc(a.ding.id)}"`) : '';
  }
  (window.GGQ = window.GGQ || []).push(G => {
    G.eigenschaften.teil({
      id: 'ausfuehrung',
      order: 10.2,
      fuer: s => s.art === 'bau' && !!item(s.id) && !!stand(item(s.id)),
      html(s) {
        const S = stand(item(s.id));
        return reihe(S.arten, S.jetzt, a => `data-aus="${esc(a.key)}"`);
      },
      klick(t, s) {
        const b = t.closest('[data-aus]');
        if (b && safe(() => tausche(s.id, b.dataset.aus), false)) G.neu();
      },
    });
  });
  return { stand, wahl, tausche, innen, kennung, familie: it => (familie(it) || {}).id || '' };
})();
window.GGTAUSCH = GGTAUSCH;

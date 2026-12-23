// ===================== v26-menue: „Ausführung“ – another variant of a thing that stands already (GGTAUSCH) =====================
// Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ The library has one card per kind of thing (gg/gg_familie.js); its variants stand in the
// properties of a planned thing with the same small pictures. A click puts the other one in its place: same spot, same direction, the line or the outline as
// it was drawn, one step of „Rückgängig“; the thing keeps its number, so its year and its pages in the diary stay with it.
//   A fence, a bed, a way …      the row takes the place of the choice by names they had (GGTAUSCH.wahl says which one: gbau/gb_modus.js leaves it out)
//   a straight piece of old      (gg/gg_familie.js ALT) becomes the drawn form of the same kind, from end to end
//   a thing inside a building    the variants that fit into it (gg/gg_einrichten.js)
import { GG } from './gg_rahmen.js';
import { GGFAM } from './gg_familie.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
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
  // what has taken the place of a straight piece of the first time ('' for all others); a narrow strip of gravel or slabs is a way, no terrace. The steel mats are
  // sold as they are and stay on the shelf, but may become a fence that is drawn
  const STREIFEN = { kies: 'weg-frei:kies', platten: 'weg-frei:platten' };
  const ersatz = it =>
    (STREIFEN[it.typ] && GBNATUR.istWeg(it) ? STREIFEN[it.typ] : '') ||
    GGFAM.alt({ art: 'bau', id: it.typ }) ||
    (it.typ === 'stabmatte' ? 'zaun-frei:zaun' : '');
  // the family of a planned thing
  function familie(it) {
    const alt = ersatz(it),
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
    const alt = ersatz(it),
      jetzt = alt ? '' : kennung(it),
      ich = lies(alt || jetzt || f.karten.find(k => k.startsWith(it.typ + ':')) || it.typ);
    if (!ich) return null;
    const c = klasse(ich);
    if (c === 'ufer' || c === 'drinnen') return null;
    // (the plain bench of the furniture and the one built of real timber have the same name: one of them is enough)
    const arten = f.karten
      .map(lies)
      .filter(a => a && klasse(a) === c)
      .filter((a, i, L) => a.key === jetzt || !L.some((b, k) => b.name === a.name && (b.key === jetzt || k < i)));
    // what a drawn form can be without having a card of its own (the damp bed)
    const T = GBKAT.typ(ich.T ? ich.T.id : ''),
      w = T && T.frei && T.karten && T.karten.length ? (T.wahl || [])[0] : null;
    if (w)
      for (const q of w.opt)
        if (!T.karten.some(k => (k.o || {})[w.k] === q.id))
          arten.push({ key: T.id + '=' + q.id, name: q.name, text: q.text || '', bild: '', T, o: { [w.k]: q.id } });
    if (alt && !GGFAM.alt({ art: 'bau', id: it.typ })) arten.push(lies(it.typ));
    const da = jetzt || (alt ? it.typ : w ? T.id + '=' + GBKAT.opts(it.typ, it.o)[w.k] : '');
    return arten.length > 1 ? { f, jetzt: da, arten, wahl: w && !alt ? w.k : '' } : null;
  }
  // the choice of a type that this row makes (gb_modus.js): its key, or ''
  function wahl(it) {
    const s = stand(it);
    return (s && s.wahl) || '';
  }
  // its year and whether it is an idea, planned or built stay with it
  const zeit = o => Object.fromEntries(['jahr', 'stand'].filter(k => o && o[k]).map(k => [k, o[k]]));
  // another variant in its place
  function tausche(id, key) {
    const it = item(id),
      s = it && stand(it),
      a = s && s.arten.find(q => q.key === key);
    if (!a || key === s.jetzt) return false;
    if (ersatz(it)) return ausAlt(it, a);
    if (a.ding) {
      const o = Object.assign(window.GGEINR.freiO(a.ding.id), zeit(it.o)),
        m = it.typ === 'ding' && (it.o.moebel || [])[0];
      // (on its wall: exactly where the other hung)
      if (m) o.moebel = [Object.assign({}, m, { d: a.ding.id })];
      return GBAU.tausche(id, 'ding', o);
    }
    if (a.T.frei) return GBAU.tausche(id, a.T.id, gezeichnet(it, a));
    // what was chosen on purpose stays where the other one knows it too (only what differs from the usual is kept in a plan) – not what makes the difference: a
    // porch, the roof; a house keeps its size
    const o = zeit(it.o),
      weg = ['veranda', 'dach', 'first', 'neig', ...(klasse(a) === 'haus' ? [] : ['w', 'd', 'h'])];
    if (it.typ !== 'ding' && !a.T.vs)
      for (const [k, v] of Object.entries(it.o || {})) if (k in a.T.def && !weg.includes(k)) o[k] = v;
    if (klasse(a) === 'haus' && it.o.moebel) o.moebel = it.o.moebel;
    return GBAU.tausche(id, a.T.id, o);
  }
  // the options of a drawn form as another variant: its line or outline as it is, what the old card had set goes, what the new one sets comes. What somebody chose
  // against his card – a brick edge on a gravel path, another height – stays, unless it is the very thing the new variant is about (gravel → gravel and stones)
  function gezeichnet(it, a) {
    const o = Object.assign({}, it.o),
      neu = Object.assign({}, a.karte ? a.karte.o : a.o),
      karten = (GBKAT.typ(it.typ) || {}).karten || [];
    if (it.typ !== a.T.id) {
      for (const k of Object.keys(o)) if (!['f', 'w', 'd', 'jahr', 'stand'].includes(k)) delete o[k];
      return Object.assign(o, neu);
    }
    const jetzt = GBKAT.opts(it.typ, it.o),
      vor = ((lies(kennung(it)) || {}).karte || {}).o || {},
      [erst] = Object.keys(neu),
      // (two cards with the same first choice – gravel, gravel and stones –: the second one is its edge)
      zweite = karten.find(c => String((c.o || {})[erst]) === String(neu[erst])) !== a.karte,
      gleich = zweite || String(neu[erst]) === String(jetzt[erst]);
    for (const k of new Set(karten.flatMap(c => Object.keys(c.o || {})))) {
      const selbst = k in o && String(jetzt[k]) !== String(k in vor ? vor[k] : a.T.def[k]);
      if (k !== erst && selbst && !(k in neu && (gleich || !(k in vor || k === 'h')))) delete neu[k];
      else delete o[k];
    }
    return Object.assign(o, neu);
  }
  // a straight piece of the first time as a drawn form: a line from end to end, an area of the same size with soft corners – same place, same direction
  // (a whole row of such pieces becomes one path with „Natürlicher machen“, gg/gg_natuerlich.js)
  function ausAlt(it, a) {
    const { w, d } = GBKAT.opts(it.typ, it.o),
      { T } = a,
      zu = T.frei === 'flaeche',
      b = T.breit ? Math.max(T.breit[0], Math.min(T.breit[2], Math.min(w, d))) : 1,
      n = 2 / (it.typ === 'teich-rund' ? 2 : 3.4),
      rund = (v, r) => Math.sign(v) * Math.abs(v) ** n * (r / 2),
      P = zu
        ? Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).map(t => [rund(Math.cos(t), w), rund(Math.sin(t), d)])
        : d > w
          ? [[0, -d / 2], [0, d / 2]] // prettier-ignore
          : [[-w / 2, 0], [w / 2, 0]], // prettier-ignore
      r = GBFORM.legen(GBFORM.welt(it, P), { zu, b, az: it.az }),
      o = r && Object.assign(zeit(it.o), r.o, a.karte ? a.karte.o : a.o);
    if (!r) return false;
    if (!zu && it.o.h && 'h' in T.def) o.h = it.o.h; // (its height was chosen)
    return GBAU.tausche(it.id, T.id, o, r);
  }
  // ---------------- the row ----------------
  const LEER =
    '<svg viewBox="0 0 60 36" aria-hidden="true"><rect width="60" height="36" fill="#8fb86b"/><path d="M6 27c6-14 40-18 48-3 3 7-9 9-24 9S3 33 6 27z" fill="#6d5a41"/><g fill="#d9a7c7"><circle cx="18" cy="23" r="3"/><circle cx="29" cy="19" r="3.400"/><circle cx="41" cy="23" r="3"/></g></svg>';
  const bild = b =>
    b && b.charAt(0) === '<' ? b : b ? `<img src="${esc(b)}" alt="" loading="lazy" decoding="async">` : LEER;
  // one row of three – the one it has among them –; „13 Arten“ opens the rest (the properties are to fit beside the garden without scrolling)
  let offen = '';
  const reihe = (f, A, jetzt, daten, wort = 'Ausführung') => {
    const alle = A.length <= 3 || offen === f.id,
      n = A.findIndex(a => a.key === jetzt),
      L = alle ? A : n < 3 ? A.slice(0, 3) : [...A.slice(0, 2), A[n]];
    return (
      `<div class="gg-aus"><h5 class="gg-mono">${wort}</h5>` +
      (A.length > 3
        ? `<button type="button" class="gg-aus-n${alle ? ' on' : ''}" data-ausalle="${esc(f.id)}" aria-expanded="${alle}">${GGFAM.arten(A.length, f)}</button>`
        : '') +
      `</div><div class="gg-arten" lang="de" role="group" aria-label="${wort}">` +
      L.map(
        a =>
          `<button type="button" class="gg-art${a.key === jetzt ? ' on' : ''}" aria-pressed="${a.key === jetzt}" ${daten(a)} aria-label="${esc(a.name)}" title="${esc(a.text ? a.name + ' – ' + a.text : a.name)}"><span class="gg-bild">${bild(a.bild)}</span><b>${esc(GGFAM.kurz(a.key, a.name, a.sorte))}</b></button>`
      ).join('') +
      '</div>'
    );
  };
  // a house has so many sections that the row would push the last of them out of the window: „2 Arten“ beside its kind opens it
  const haus = it => (GBKAT.typ(it.typ) || {}).kind === 'haus';
  function pille(it) {
    const S = haus(it) ? stand(it) : null;
    return S
      ? `<button type="button" class="gg-aus-n${offen === S.f.id ? ' on' : ''}" data-ausalle="${esc(S.f.id)}" aria-expanded="${offen === S.f.id}" title="Andere Ausführung">${GGFAM.arten(S.arten.length, S.f)}</button>`
      : '';
  }
  // → true when the click was meant for „13 Arten“
  function auf(t) {
    const b = t.closest('[data-ausalle]');
    if (!b) return false;
    offen = offen === b.dataset.ausalle ? '' : b.dataset.ausalle;
    GG.neu();
    return true;
  }
  // inside a building: the variants of this thing that fit there, on the floor or at the wall as it does
  function innen(d, typ) {
    const f = GGFAM.von({ art: 'moebel', id: d.id });
    if (!f) return '';
    const passt = new Set(GBINNEN.passend(typ, null).map(q => q.id)),
      A = f.karten
        .map(lies)
        .filter(a => a && a.ding && (a.ding.id === d.id || (passt.has(a.ding.id) && !!a.ding.wand === !!d.wand && !!a.ding.decke === !!d.decke))); // prettier-ignore
    return A.length > 1
      ? reihe(f, A, GGFAM.key({ art: 'moebel', id: d.id }), a => `data-tausch="${esc(a.ding.id)}"`)
      : '';
  }
  (window.GGQ = window.GGQ || []).push(G => {
    G.eigenschaften.teil({
      id: 'ausfuehrung',
      order: 10.2,
      fuer(s) {
        const it = s.art === 'bau' ? item(s.id) : null,
          S = it && stand(it);
        return !!S && (!haus(it) || offen === S.f.id);
      },
      html(s) {
        const S = stand(item(s.id));
        return reihe(S.f, S.arten, S.jetzt, a => `data-aus="${esc(a.key)}"`);
      },
      klick(t, s) {
        if (auf(t)) return;
        const b = t.closest('[data-aus]');
        if (b && safe(() => tausche(s.id, b.dataset.aus), false)) G.neu();
      },
    });
    // a fruit tree that is planned: another sort in the same place
    const baum = s => (s.art === 'pflanze' && GPLAN.state && (GPLAN.state.items || [])[s.id]) || null,
      sorten = s => {
        const it = baum(s),
          f = it && (it.st || 'geplant') === 'geplant' && !it.sch ? GGFAM.von({ art: 'pflanze', id: it.id }) : null,
          db = GPLAN.data && GPLAN.data.db,
          A = f && db ? f.karten.map(k => db.byId.get(GGFAM.lies(k).id)).filter(Boolean) : [];
        return A.length > 1 ? { it, f, A } : null;
      };
    G.eigenschaften.teil({
      id: 'sorte',
      order: 10.2,
      fuer: s => !!sorten(s),
      html(s) {
        const { it, f, A } = sorten(s);
        return reihe(
          f,
          A.map(p => ({ key: p.id, name: p.sorte || p.name, sorte: p.sorte, text: '', bild: url('pflanze', p.id) })),
          it.id,
          a => `data-sorte="${esc(a.key)}"`,
          'Sorte'
        );
      },
      klick(t, s) {
        if (auf(t)) return;
        const b = t.closest('[data-sorte]');
        if (b && GPLAN.tausche(s.id, b.dataset.sorte)) G.neu();
      },
    });
  });
  return { stand, wahl, tausche, innen, pille, auf, kennung, familie: it => (familie(it) || {}).id || '' };
})();
window.GGTAUSCH = GGTAUSCH;

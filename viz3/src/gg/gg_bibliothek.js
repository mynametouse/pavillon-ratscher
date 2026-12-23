// ===================== Garten gestalten – the library (GG.bibliothek) =====================
// One catalogue for everything that can be set into the garden: ready-made corners (the templates), buildings, equipment, areas and
// paths, hedges and fences, plants and guilds – and what stands there today (the pavilion, the buildings) to choose it. A search over
// all of it; a card is a picture (gbau/gb_bilder.js when it is there, else the drawing of the old catalogue), a name and one line
// (size · rough price). A click on a card arms it: the next click in the plan – or „Hier setzen“ on foot – sets it. Other modules add
// shelves through GG.bibliothek.regal (the ideas, the furniture).
import { GG } from './gg_rahmen.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';

(() => {
  const { esc, eur, de, ic } = GG;
  const B = { regal: 'bauten', q: '', schicht: 'alle', zu: false, shown: [], el: null };
  // garten-klar: a shelf with more cards than this shows its first group and the headings of the others
  const LANG = 24;
  const bild = (art, id) => {
    try {
      return (window.GBBILD && window.GBBILD.url && window.GBBILD.url(art, id)) || '';
    } catch (e) {
      return '';
    }
  };
  // the rough price of a catalogue type as it comes (built once)
  const PREIS = new Map();
  function preis(typ, o) {
    const k = typ + (o && Object.keys(o).length ? JSON.stringify(o) : '');
    if (!PREIS.has(k)) {
      let v = 0;
      try {
        v = GBLISTE.summe(GBBAU.build(typ, o || {})).alles;
      } catch (e) {}
      PREIS.set(k, v);
    }
    return PREIS.get(k);
  }
  const bauE = (T, gruppe) => ({
    id: T.id,
    art: 'bau',
    name: T.name,
    gruppe,
    bild: bild('bau', T.id) || GBAU.pic(T),
    zeile: `${de(T.def.w)} × ${de(T.def.d)} m · ${eur(preis(T.id))}`,
    text: T.text,
  });
  const typen = (gruppen, mitKopf) => {
    const out = [];
    for (const g of gruppen) for (const T of GBKAT.TYPEN) if (T.gruppe === g) out.push(bauE(T, mitKopf ? g : ''));
    return out;
  };
  // ---------------- plants: a silhouette per layer until real pictures are there ----------------
  const SIL = {
    baum: c =>
      `<rect x="30.4" y="26" width="3.2" height="13" rx="1" fill="#7a5a3c"/><circle cx="32" cy="16" r="12.5" fill="${c}"/><circle cx="24" cy="20" r="7" fill="${c}"/><circle cx="40" cy="20" r="7" fill="${c}"/>`,
    kleinbaum: c =>
      `<rect x="30.8" y="27" width="2.4" height="12" rx="1" fill="#7a5a3c"/><circle cx="32" cy="19" r="9.5" fill="${c}"/><circle cx="26" cy="23" r="5" fill="${c}"/><circle cx="38" cy="23" r="5" fill="${c}"/>`,
    strauch: c =>
      `<circle cx="24" cy="30" r="8" fill="${c}"/><circle cx="40" cy="30" r="8" fill="${c}"/><circle cx="32" cy="25" r="10" fill="${c}"/>`,
    kraut: c =>
      `<path d="M32 39V24M26 39l-3-11M38 39l3-11" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="27.5" cy="31" rx="4" ry="2" fill="${c}" transform="rotate(-30 27.5 31)"/><ellipse cx="36.5" cy="31" rx="4" ry="2" fill="${c}" transform="rotate(30 36.5 31)"/>`,
    boden: c =>
      `<ellipse cx="32" cy="36" rx="22" ry="4.5" fill="${c}"/><circle cx="20" cy="34" r="4" fill="${c}"/><circle cx="30" cy="32.5" r="4.5" fill="${c}"/><circle cx="41" cy="33.5" r="4.2" fill="${c}"/>`,
    wurzel: c =>
      `<path d="M32 39V27M27 39l-2-9M37 39l2-9" stroke="#6f9a45" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="41" rx="6" ry="3" fill="${c}" opacity=".9"/>`,
    kletter: c =>
      `<path d="M24 39V8M40 39V8M24 14h16M24 24h16" stroke="#9b6a3a" stroke-width="1.6" fill="none"/><path d="M26 39c-3-8 14-9 8-17s8-8 4-14" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="34" cy="22" r="3" fill="${c}"/><circle cx="29" cy="31" r="3" fill="${c}"/><circle cx="38" cy="12" r="3" fill="${c}"/>`,
  };
  function sil(p) {
    const col = (GPLAN.LCOL && GPLAN.LCOL[p.schicht]) || '#5f9a45',
      bl = p.bluete && /^#[0-9a-f]{6}$/i.test(p.bluete.farbe || '') ? p.bluete.farbe : '',
      dots = bl
        ? (
            {
              baum: [
                [25, 13],
                [36, 10],
                [40, 19],
                [29, 21],
              ],
              kleinbaum: [
                [27, 17],
                [36, 15],
                [33, 23],
              ],
              strauch: [
                [26, 27],
                [37, 26],
                [32, 21],
              ],
            }[p.schicht] || []
          )
            .map(
              ([x, y]) =>
                `<circle cx="${x}" cy="${y}" r="1.7" fill="${bl}" stroke="rgba(0,0,0,.18)" stroke-width=".4"/>`
            )
            .join('')
        : '',
      top =
        bl && (p.schicht === 'kraut' || p.schicht === 'wurzel')
          ? `<circle cx="32" cy="23" r="3" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/><circle cx="23" cy="27" r="2.4" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/><circle cx="41" cy="27" r="2.4" fill="${bl}" stroke="rgba(0,0,0,.2)" stroke-width=".4"/>`
          : '';
    return `<svg viewBox="0 0 64 44" aria-hidden="true">${(SIL[p.schicht] || SIL.strauch)(col)}${dots}${top}<line x1="2" y1="39.6" x2="62" y2="39.6" stroke="#6f8f55" stroke-width="1.2"/></svg>`;
  }
  const LICHT = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' };
  const SCHICHT = [
    ['alle', 'Alle'],
    ['baum', 'Bäume'],
    ['kleinbaum', 'Kleinbäume'],
    ['strauch', 'Sträucher'],
    ['kraut', 'Stauden'],
    ['boden', 'Bodendecker'],
    ['wurzel', 'Knollen'],
    ['kletter', 'Kletterer'],
    ['gilden', 'Gilden'],
  ];
  function pflanzen() {
    const db = GPLAN.data && GPLAN.data.db;
    if (!GPLAN.ready || !db) return [];
    const M = GPLAN.M,
      out = [],
      s = B.schicht,
      q = !!B.q;
    if (s !== 'gilden' || q)
      for (const layer of M.LAYERS) {
        if (!q && s !== 'alle' && s !== layer) continue;
        for (const p of db.list) {
          if (p.schicht !== layer) continue;
          const F = M.finalSize(p),
            ex = [];
          if ((p.funktionen || []).includes('ertrag')) ex.push('essbar');
          if ((p.funktionen || []).includes('stickstoff')) ex.push('Stickstoff');
          out.push({
            id: p.id,
            art: 'pflanze',
            name: M.fullName(p),
            gruppe: q || s === 'alle' ? M.LAYER[layer] : '',
            bild: bild('pflanze', p.id) || sil(p),
            zeile: `${de(F.h)} m · ${(p.licht || []).map(l => LICHT[l] || l).join('/')}${ex.length ? ' · ' + ex.join(' · ') : ''}`,
            text: [p.art, p.text].filter(Boolean).join(' – '),
            such: [p.art, p.sorte, (p.funktionen || []).join(' '), M.LAYER[layer]].join(' '),
          });
        }
      }
    if (s === 'alle' || s === 'gilden' || q)
      for (const g of db.guilds || []) {
        let n = 0;
        try {
          n = M.guildPlace(g, db, 0, 0).length;
        } catch (e) {}
        out.push({
          id: g.id,
          art: 'gilde',
          name: g.name,
          gruppe: 'Gilden – Pflanzgemeinschaften, fertig zusammengestellt',
          bild:
            bild('gilde', g.id) ||
            `<svg viewBox="0 0 64 44" aria-hidden="true"><circle cx="32" cy="22" r="17" fill="none" stroke="#c9c42b" stroke-width="1.2" stroke-dasharray="2 3"/><circle cx="32" cy="22" r="9" fill="#3f8f2f"/><circle cx="17" cy="24" r="4" fill="#c9c42b"/><circle cx="47" cy="20" r="4" fill="#c9c42b"/><circle cx="26" cy="36" r="2.6" fill="#f0a830"/><circle cx="40" cy="35" r="2.6" fill="#f0a830"/><circle cx="30" cy="7" r="2.6" fill="#ef7b45"/></svg>`,
          zeile: n ? n + ' Pflanzen' : 'Gilde',
          text: g.text || '',
        });
      }
    return out;
  }
  // ---------------- the shelves that come with the workplace ----------------
  GG.bibliothek.regal({
    id: 'ecken',
    name: 'Fertige Ecken',
    kurz: 'Ecken',
    order: 10,
    art: 'bau',
    // natur-szenen: the ready-made corners come first, with their panel (gg/gg_szenen.js)
    kopf: () => (window.GGSZENEN ? window.GGSZENEN.kopf() : ''),
    klick: t => window.GGSZENEN && window.GGSZENEN.klick(t),
    eintraege: () => [
      ...(window.GGSZENEN ? window.GGSZENEN.karten() : []),
      ...GBKAT.VORLAGEN.map(V => ({
        id: 'v:' + V.id,
        art: 'bau',
        gruppe: window.GGSZENEN ? 'Größere Anlagen mit Bauten' : '', // natur-szenen
        name: V.name,
        bild: bild('vorlage', V.id) || GBAU.picVor(V),
        zeile: `${V.items.length} Teile · ${eur(V.items.reduce((s, [typ, , , , o]) => s + preis(typ, o), 0))}`,
        text: V.text,
      })),
    ],
  });
  GG.bibliothek.regal({
    id: 'bauten',
    name: 'Bauten',
    order: 20,
    art: 'bau',
    // garten-anbau (V20x): lean-tos against a wall, right after the houses
    eintraege: () => typen(['Häuser', 'Anbauten', 'Sauna', 'Glashäuser', 'Offene Bauten'], true),
  });
  GG.bibliothek.regal({
    id: 'ausstattung',
    name: 'Ausstattung',
    order: 30,
    art: 'bau',
    eintraege: () => typen(['Garten und Ausstattung']),
  });
  // echt-bauen gelaende: walls, terraces, steps, mounds – the ground itself
  GG.bibliothek.regal({
    id: 'gelaende',
    name: 'Gelände',
    order: 35,
    art: 'bau',
    eintraege: () => typen(['Gelände']),
  });
  GG.bibliothek.regal({
    id: 'flaechen',
    name: 'Flächen & Wege',
    kurz: 'Flächen',
    order: 40,
    art: 'bau',
    eintraege: () => typen(['Flächen und Beete']),
  });
  GG.bibliothek.regal({
    id: 'hecken',
    name: 'Hecken & Zäune',
    kurz: 'Zäune',
    order: 50,
    art: 'bau',
    eintraege: () => typen(['Hecken und Zäune']),
  });
  GG.bibliothek.regal({
    id: 'pflanzen',
    name: 'Pflanzen',
    order: 60,
    art: 'pflanze',
    kopf: () =>
      GPLAN.ready
        ? `<div class="gg-row gg-sch" role="group" aria-label="Schicht">${SCHICHT.map(([k, n]) => `<button type="button" class="gg-chip sm${B.schicht === k ? ' on' : ''}" data-schicht="${k}" aria-pressed="${B.schicht === k}">${n}</button>`).join('')}</div>`
        : '<p class="gg-leise">Die Pflanzen werden geladen …</p>',
    klick: t => {
      const b = t.closest('[data-schicht]');
      if (!b) return;
      B.schicht = b.dataset.schicht;
      const l = B.el && B.el.querySelector('.gg-liste');
      if (l) l.scrollTop = 0;
      GG.neu();
    },
    eintraege: pflanzen,
  });
  GG.bibliothek.regal({
    id: 'bestand',
    name: 'Bestand',
    order: 90,
    kopf: () =>
      // garten-klar: two lines instead of six (what each thing can do stands in its properties)
      '<p class="gg-leise">Was heute im Garten steht. Gewählt lässt es sich im Entwurf verschieben, abreißen oder ersetzen – der Garten von heute bleibt.</p>',
    eintraege: () => {
      const S = GPLAN.site ? GPLAN.site() : null,
        seen = new Set(),
        out = [];
      for (const b of S ? S.buildings : []) {
        if (seen.has(b.key)) continue;
        seen.add(b.key);
        // what stands on the slab: today the old tin garage; the pavilion is an idea of the shelf „Ideen“ (Falko, 23.12.2026) and shows here only
        // while a draft tries it out
        const pav = b.key === 'pavillon',
          heute = pav && !(window.PHASE | 0);
        if (heute && window.GBBEST && GBBEST.aend('garage')) continue; // (moved or taken away in the draft: its own entry below)
        out.push({
          id: b.key,
          sel: [pav ? 'pavillon' : 'bestand', b.key],
          name: heute ? 'Garage' : b.name,
          bild:
            bild('bestand', heute ? 'garage' : b.key) ||
            `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7">${pav ? '<path d="M22 39V13h20v26M19 13h26M25 13V7h14v6M27 39V28h10v11M26 19h4M34 19h4"/>' : '<path d="M14 23 32 9l18 14M18 21v18h28V21M28 39V28h8v11"/>'}<line x1="6" y1="39.6" x2="58" y2="39.6" stroke-width="1.2"/></svg>`,
          zeile: heute
            ? 'steht heute auf der Betonplatte'
            : pav
              ? 'Zukunftsidee, zum Ausprobieren'
              : window.GBBEST && GBBEST.aend(b.key)
                ? 'im Entwurf verändert'
                : 'steht heute im Garten',
          text: heute
            ? 'Die alte Blechgarage, 4 × 4 m.'
            : pav
              ? 'Das Aussichtshaus auf der alten Garagenplatte – nur eine Idee.'
              : b.name + ' – im Entwurf verschieben, drehen, abreißen oder ersetzen.',
          klick: () => {
            GG.waehle(pav ? 'pavillon' : 'bestand', b.key);
            if (GG.ansichtNow() !== 'fuss') GG.ansicht('vogel');
          },
        });
      }
      // garten-bestand: what the draft took away stays on the shelf – chosen, it can be built again
      for (const k of window.GBBEST ? GBBEST.KEYS : [])
        if (GBBEST.weg(k) && !seen.has(k))
          out.push({
            id: k,
            sel: ['bestand', k],
            name: GBBEST.name(k),
            bild: bild('bestand', k),
            zeile: 'im Entwurf abgerissen',
            text: GBBEST.name(k) + ' – in diesem Entwurf abgerissen; gewählt lässt es sich wieder aufbauen.',
            klick: () => GG.waehle('bestand', k),
          });
      // garten-bestand (V20t): the small things of today – chosen, they can be moved, turned or taken away in the draft
      const HEUTE_SVG = {
        moebel: '<path d="M14 24h36M18 24v14M46 24v14M14 24v-9M22 18h20M32 18v20"/>',
        platz: '<path d="M8 32 20 18h36L44 32z"/><path d="M14 25h36M26 18l-6 14M38 18l-6 14"/>',
        holz: '<circle cx="22" cy="32" r="6"/><circle cx="38" cy="32" r="6"/><circle cx="30" cy="21" r="6"/><circle cx="46" cy="21" r="6"/>',
        zaun: '<path d="M10 38V16l3-4 3 4v22M28 38V16l3-4 3 4v22M46 38V16l3-4 3 4v22M6 22h52M6 32h52"/>',
        jung: '<circle cx="32" cy="15" r="8"/><path d="M32 23v15M24 38h16"/><ellipse cx="32" cy="38.5" rx="12" ry="2"/>',
        weg: '<ellipse cx="16" cy="36" rx="6" ry="2.6"/><ellipse cx="30" cy="28" rx="6" ry="2.6"/><ellipse cx="44" cy="20" rx="6" ry="2.6"/>',
        ding: '<path d="M22 38V18h20v20M26 18v-4h12v4"/>',
      };
      for (const d of window.GBBEST && window.GBBEST.dinge ? window.GBBEST.dinge() : []) {
        const id = d.key.slice(2);
        out.push({
          id: d.key,
          sel: ['heute', id],
          name: d.name,
          bild:
            bild('heute', id) ||
            `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7"${d.weg ? ' stroke-dasharray="3 3"' : ''}>${HEUTE_SVG[d.art] || HEUTE_SVG.ding}<line x1="6" y1="39.6" x2="58" y2="39.6" stroke-width="1.2"/></svg>`,
          zeile: d.weg ? 'im Entwurf entfernt' : GBBEST.aend(d.key) ? 'im Entwurf verändert' : 'steht heute im Garten',
          text:
            d.name +
            (d.fest
              ? ' von heute – im Entwurf entfernen.'
              : ' von heute – im Entwurf verschieben, drehen oder entfernen.'),
          gruppe: 'Kleines von heute',
          klick: () => {
            GG.waehle('heute', id);
            if (GG.ansichtNow() !== 'fuss') GG.ansicht('vogel');
          },
        });
      }
      // garten-bestand: the trees of today in the garden – chosen, one can be felled in the draft
      for (const b of window.GGBEST ? GGBEST.baeume() : [])
        out.push({
          id: 'baum' + b.idx,
          sel: ['baum', b.idx],
          name: b.name,
          bild: `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><circle cx="32" cy="17" r="12"${b.weg ? ' stroke-dasharray="3 3"' : ''}/><path d="M32 29v12M26 41h12"/></svg>`,
          zeile: b.weg ? 'im Entwurf gefällt' : 'etwa ' + Math.round(b.h) + ' m hoch',
          text: b.name + ' von heute – im Entwurf fällen.',
          gruppe: 'Bäume von heute',
          klick: () => GG.waehle('baum', b.idx),
        });
      // garten-bestand2: „Hier steht ein Baum“ (the kinds of a tree the model lacks, to set) and what was put right (gg/gg_bestand.js)
      if (window.GGBEST && GGBEST.regal) out.push(...GGBEST.regal());
      return out;
    },
  });
  // ---------------- rendering ----------------
  const an = e =>
    e.an
      ? !!e.an()
      : e.sel
        ? !!(GG.sel && GG.sel.art === e.sel[0] && GG.sel.id === e.sel[1])
        : !!(GG.armiert && GG.armiert.art === e.art && GG.armiert.id === e.id);
  function karte(e, i) {
    const on = an(e),
      b = e.bild || '';
    return (
      `<button type="button" class="gg-card${on ? ' on' : ''}" data-e="${i}" aria-pressed="${on}" title="${esc(e.text || e.name)}">` +
      `<span class="gg-bild">${b.charAt(0) === '<' ? b : b ? `<img src="${esc(b)}" alt="" loading="lazy" decoding="async">` : ''}</span>` +
      `<b>${esc(e.name)}</b><small>${esc(e.zeile || '')}</small></button>`
    );
  }
  const entries = R => {
    try {
      return (R.eintraege() || []).map(e => Object.assign({ art: R.art }, e, { regal: R }));
    } catch (er) {
      console.error('GG.bibliothek', R.id, er);
      return [];
    }
  };
  function body() {
    const q = B.q.trim().toLowerCase(),
      words = q ? q.split(/\s+/) : [];
    B.shown = [];
    let h = '';
    // garten-klar: a group of a shelf folds at a click on its heading (remembered: GG.falt 'bib:<shelf>:<group>'). In a long shelf
    // (more than LANG cards: the furniture, the plants, what stands today) only the first group is open until another is asked
    // for – the headings with their numbers are the shelf's table of contents. Cards of a folded group stay in the page.
    const grid = (L, kopf, R) => {
      let g = null,
        open = false,
        nr = 0;
      const lang = !!R && L.length > LANG,
        zahl = new Map();
      for (const e of L) zahl.set(e.gruppe || '', (zahl.get(e.gruppe || '') || 0) + 1);
      for (const e of L) {
        if (e.gruppe !== g || !open) {
          if (open) h += '</div>';
          g = e.gruppe;
          const falt = !!R && !!g,
            auf = !falt || GG.falt.offen('bib:' + R.id + ':' + g, !lang || nr === 0);
          if (g || kopf)
            h += falt
              ? `<h5 class="gg-mono gg-gr${auf ? '' : ' zu'}" data-gruppe="${esc(g)}" data-n="${zahl.get(g)}" role="button" tabindex="0" aria-expanded="${auf}" title="${auf ? 'Einklappen' : 'Aufklappen'}">${esc(g)}</h5>`
              : `<h5 class="gg-mono">${esc(g || kopf)}</h5>`;
          kopf = '';
          h += `<div class="gg-grid"${auf ? '' : ' hidden'}>`;
          open = true;
          nr++;
        }
        h += karte(e, B.shown.length);
        B.shown.push(e);
      }
      if (open) h += '</div>';
    };
    if (words.length) {
      let n = 0;
      for (const R of GG.regale) {
        const L = entries(R).filter(e => {
          const hay = [e.name, e.zeile, e.text, e.gruppe, e.such, R.name].join(' ').toLowerCase();
          return words.every(w => hay.includes(w));
        });
        if (!L.length) continue;
        n += L.length;
        // found things under their shelf's name (the groups inside a shelf are too fine here)
        grid(
          L.map(e => Object.assign(e, { gruppe: R.name })),
          '',
          null
        );
      }
      if (!n) h = `<p class="gg-leise">Nichts gefunden für „${esc(B.q.trim())}“.</p>`;
      return h;
    }
    const R = GG.regale.find(r => r.id === B.regal) || GG.regale[0];
    if (!R) return '';
    if (R.kopf) {
      let k = '';
      try {
        k = R.kopf() || '';
      } catch (er) {}
      if (k) h += `<div class="gg-kopf" data-regal="${esc(R.id)}">${k}</div>`;
    }
    const L = entries(R);
    if (!L.length && !R.kopf) h += '<p class="gg-leise">Hier ist noch nichts.</p>';
    grid(L, '', R);
    return h;
  }
  function render(el, fill) {
    if (!B.el) return;
    el.classList.toggle('zu', B.zu);
    const cur = (GG.regale.find(r => r.id === B.regal) || GG.regale[0] || {}).id;
    fill(
      el.querySelector('.gg-regale'),
      'bib-r',
      GG.regale
        .map(
          R =>
            // (menues-schlank, 22.12.2026: a short word on the tab – kurz –, so that the eleven shelves stand in three rows)
            `<button type="button" class="gg-chip sm${!B.q && R.id === cur ? ' on' : ''}" role="tab" data-regal="${esc(R.id)}" aria-selected="${!B.q && R.id === cur}"${R.kurz ? ` title="${esc(R.name)}" aria-label="${esc(R.name)}"` : ''}>${esc(R.kurz || R.name)}</button>`
        )
        .join('')
    );
    const leer = !GBAU.state.items.length && !(GPLAN.state.items || []).length && !GG.armiert && !B.q;
    fill(
      el.querySelector('.gg-liste'),
      'bib-l',
      (leer
        ? // garten-klar: one short line while the plan is empty – the rest is the „?“ at the lever, on demand
          '<p class="gg-note gg-start"><span>Karte anklicken, dann in den Garten setzen.</span></p>'
        : '') + body()
    );
  }
  const cur = () => (GG.regale.find(r => r.id === B.regal) || GG.regale[0] || {}).id;
  function bind(el) {
    B.el = el;
    el.addEventListener('keydown', e => {
      const gr = (e.key === 'Enter' || e.key === ' ') && e.target.closest ? e.target.closest('h5[data-gruppe]') : null;
      if (!gr) return;
      e.preventDefault();
      e.stopPropagation();
      gr.click();
    });
    el.innerHTML =
      `<header class="gg-bh"><label class="gg-such">${ic('search')}<input type="search" placeholder="Suchen: Laube, Apfel, Hecke …" aria-label="Bibliothek durchsuchen" autocomplete="off" spellcheck="false"><span class="gg-key" title="B springt in die Suche">B</span></label>` +
      `<button type="button" class="gg-sq sm" data-bib="zu" title="Bibliothek einklappen" aria-label="Bibliothek einklappen">${ic('left', 13)}</button></header>` +
      '<div class="gg-regale" role="tablist" aria-label="Regale"></div><div class="gg-liste"></div>' +
      `<button type="button" class="gg-auf" data-bib="auf" title="Bibliothek zeigen (B)" aria-label="Bibliothek zeigen">${ic('right', 13)}<span>Bibliothek</span></button>`;
    const inp = el.querySelector('input');
    inp.addEventListener('input', () => {
      B.q = inp.value;
      el.querySelector('.gg-liste').scrollTop = 0;
      GG.neu();
    });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter' && B.shown.length) {
        pick(B.shown[0]);
        inp.blur();
      }
    });
    el.addEventListener('click', e => {
      const t = e.target;
      const bb = t.closest('[data-bib]');
      if (bb) {
        B.zu = bb.dataset.bib === 'zu';
        GG.neu();
        // the plan uses the room that became free (or gives it back)
        if (GG.ansichtNow() === 'plan') requestAnimationFrame(() => requestAnimationFrame(GG.planRahmen));
        return;
      }
      const rb = t.closest('.gg-regale [data-regal]');
      if (rb) {
        B.regal = rb.dataset.regal;
        if (B.q) {
          B.q = '';
          inp.value = '';
        }
        el.querySelector('.gg-liste').scrollTop = 0;
        return GG.neu();
      }
      const c = t.closest('[data-e]');
      if (c) return pick(B.shown[+c.dataset.e]);
      // garten-klar: a group's heading folds and unfolds it
      const gr = t.closest('h5[data-gruppe]');
      if (gr) {
        GG.falt.setze('bib:' + cur() + ':' + gr.dataset.gruppe, gr.classList.contains('zu'));
        return GG.neu();
      }
      const k = t.closest('.gg-kopf');
      if (k) {
        const R = GG.regale.find(r => r.id === k.dataset.regal);
        if (R && R.klick) {
          try {
            R.klick(t);
          } catch (er) {
            console.error('GG.bibliothek', R.id, er);
          }
          GG.neu();
        }
      }
    });
  }
  function pick(e) {
    if (!e) return;
    try {
      if (e.klick) e.klick(e);
      else if (an(e)) GG.arm(null);
      else {
        GG.arm(e.art, e.id);
        // from the Vogelblick straight to the plan, where a click sets it (until things can be set in every view: gg/gg_griff.js)
        if (GG.ansichtNow() === 'vogel' && !window.GGGRIFF && ['bau', 'pflanze', 'gilde'].includes(e.art))
          GG.ansicht('plan');
      }
    } catch (er) {
      console.error('GG.bibliothek', er);
    }
    GG.neu();
  }
  Object.assign(GG.bibliothek, {
    render,
    bind,
    // B: the search (the library opens if it was folded away)
    suche() {
      if (!B.el) return;
      B.zu = false;
      B.el.classList.remove('zu');
      const i = B.el.querySelector('input');
      if (i) {
        i.focus();
        i.select();
      }
      GG.neu();
    },
    zeige(id) {
      if (GG.regale.some(r => r.id === id)) B.regal = id;
      B.q = '';
      if (B.el) B.el.querySelector('input').value = '';
      GG.neu();
    },
  });
  // the shelf shown now – a getter on the object itself (Object.assign above would read a getter once and keep that value; found by
  // feat/garten-innen, 9.12.)
  Object.defineProperty(GG.bibliothek, 'regalId', { get: () => B.regal, configurable: true, enumerable: true });
})();

// ===================== planer: the plants of an idea, for this plot (IDPFLANZEN, pure) =====================
// First what the picture or its words name, then what blooms in its colours, then what belongs to its look – and of all that only what copes with the climate and the soil here. A
// plant that would not live here is not left out in silence: its place takes one that looks like it and does.
//   IDPFLANZEN.waehle({ b, bunt, stil, arten, urteil, n }) → [{ id, name, b (width, m), h (height, m), kraut, baum, klettert, warum: 'bild' | 'farbe' | 'stil', statt, grund }]
//        b       { concept: how sure }                bunt    the loud colours of the picture [{ hex, lab, teil }] (IDFARBE.palette, art 'bunt' or 'weiss')
//        arten   the entries of the plant list        urteil  (entry) → { passt: 'ja' | 'knapp' | 'nein', warum } or null (STANDORT.urteil)
//        statt   the name of the plant of the picture this one stands for, grund why
import { IDWORTE } from './id_worte.js';
import { IDFARBE } from './id_farbe.js';
export const IDPFLANZEN = (() => {
  const STIL = {
    modern: 'chinaschilf lampenputzergras buchsbaum steppensalbei storchschnabel',
    laendlich: 'rittersporn pfingstrose phlox margerite frauenmantel sonnenhut',
    mediterran: 'lavendel rosmarin thymian salbei fetthenne katzenminze',
    japanisch: 'faecherahorn fargesia funkie straussenfarn bergkiefer rhododendron',
    naturnah: 'schafgarbe margerite akelei felsenbirne storchschnabel hundsrose',
    rustikal: 'sonnenhut-gelb fetthenne lampenputzergras sonnenhut rispenhortensie',
    romantisch: 'beetrose pfingstrose katzenminze frauenmantel kletterrose',
    boho: 'lampenputzergras lavendel fetthenne chinaschilf',
    tropisch: 'fargesia funkie straussenfarn taglilie',
    formal: 'buchsbaum lavendel beetrose storchschnabel',
    skandinavisch: 'birke lampenputzergras margerite bergkiefer',
    klein: 'storchschnabel katzenminze rispenhortensie frauenmantel',
    '': 'storchschnabel katzenminze frauenmantel sonnenhut lampenputzergras',
  };
  // where the picture shows a place in the shade, or by the water
  const LAGE = {
    schattenbeet: 'funkie straussenfarn astilbe waldmeister herbstanemone',
    steingarten: 'thymian fetthenne steppensalbei bergkiefer',
    graeser: 'chinaschilf lampenputzergras steppensalbei sonnenhut',
    staudenbeet: 'phlox sonnenhut steppensalbei storchschnabel margerite',
    teich: 'taglilie astilbe chinaschilf storchschnabel',
    bachlauf: 'astilbe straussenfarn taglilie frauenmantel',
    kraeuter: 'thymian salbei rosmarin schnittlauch oregano',
    gemuesebeet: 'ringelblume kapuzinerkresse sonnenblume',
  };
  const zahl = v => (Array.isArray(v) ? v[1] : Number.isFinite(v) ? v : 0);
  function karte(p) {
    const s = p.schicht;
    return {
      id: p.id,
      name: p.name,
      b: zahl(p.breite_m) || 0.5,
      h: zahl(p.hoehe_m) || 0.5,
      kraut: ['kraut', 'boden', 'wurzel'].includes(s),
      baum: s === 'baum' || s === 'kleinbaum',
      klettert: s === 'kletter',
    };
  }
  const farbeVon = p => {
    const h = (p.darstellung || {}).bluete || (p.bluete || {}).farbe;
    return h ? IDFARBE.vonHex(h) : null;
  };
  // how unlike two plants look: colour of the blossom, height, layer
  function fern(p, q) {
    const a = farbeVon(p),
      b = farbeVon(q),
      k = karte(p),
      m = karte(q);
    return (
      (a && b ? IDFARBE.fern(a, b) * 2.2 : a || b ? 0.35 : 0) +
      Math.abs(Math.log2(Math.max(0.1, k.h) / Math.max(0.1, m.h))) * 0.35 +
      (k.kraut === m.kraut && k.baum === m.baum && k.klettert === m.klettert ? 0 : 0.8)
    );
  }
  function waehle({ b = {}, bunt = [], stil = '', arten = [], urteil = () => null, n = 8 } = {}) {
    const A = new Map(arten.map(p => [p.id, p])),
      aus = [],
      drin = new Set(),
      gut = p => {
        const u = urteil(p);
        return u ? u.passt : 'ja';
      };
    // (what one plants for its look: no nettle, no ground elder, nothing for one summer's kitchen)
    const ZIER = arten.filter(p => (p.funktionen || []).includes('zier') && !['wurzel'].includes(p.schicht));
    const nimm = (id, warum) => {
      const p = A.get(id);
      if (!p || drin.has(id) || aus.length >= n) return;
      if (gut(p) !== 'nein') {
        drin.add(id);
        aus.push({ ...karte(p), warum });
        return;
      }
      if (warum !== 'bild') return;
      const q = ZIER.filter(e => e.id !== id && !drin.has(e.id) && gut(e) === 'ja')
        .map(e => [fern(p, e), e])
        .sort((x, y) => x[0] - y[0])[0];
      if (!q || q[0] > 0.85) return;
      drin.add(q[1].id);
      aus.push({ ...karte(q[1]), warum, statt: p.name, grund: (urteil(p) || {}).warum || '' });
    };
    // 1. what it names, the surest first; of a concept with several kinds the one in the colours of the picture first
    const naehe = p => {
      const f = farbeVon(p);
      return f && bunt.length ? Math.min(...bunt.map(e => IDFARBE.fern(f, e.lab))) : 1;
    };
    const G = Object.entries(b)
      .map(([id, v]) => [IDWORTE.von(id), v])
      .filter(([e]) => e && e.was && e.was.pflanze)
      .sort((x, y) => y[1] - x[1]);
    for (const [e] of G) {
      const L = e.was.pflanze.filter(id => A.has(id));
      if (e.g !== 'pflanze') L.slice(0, 2).forEach(id => nimm(id, 'bild'));
      else nimm(L.length > 1 ? L.map(id => [naehe(A.get(id)), id]).sort((x, y) => x[0] - y[0])[0][1] : L[0], 'bild'); // prettier-ignore
    }
    // 2. what blooms in its colours: one or two for each loud one
    const satt = bunt.filter(e => IDFARBE.satt(e.lab) > 0.05 || e.lab[0] > 0.9).slice(0, 3);
    const STILID = new Set((STIL[stil] || STIL['']).split(' '));
    for (const e of satt) {
      if (aus.length >= Math.min(n, 5)) break;
      const L = ZIER.filter(
        p => !drin.has(p.id) && farbeVon(p) && ['kraut', 'strauch'].includes(p.schicht) && gut(p) === 'ja'
      ) // prettier-ignore
        .map(p => [IDFARBE.fern(farbeVon(p), e.lab) - (STILID.has(p.id) ? 0.05 : 0), p])
        .filter(q => q[0] < 0.17)
        .sort((x, y) => x[0] - y[0]);
      if (L[0]) nimm(L[0][1].id, 'farbe');
    }
    // 3. what belongs to its look
    const mehr = Object.keys(LAGE)
      .filter(c => b[c])
      .sort((x, y) => b[y] - b[x])
      .flatMap(c => LAGE[c].split(' '));
    for (const id of [...mehr, ...(STIL[stil] || STIL['']).split(' ')]) {
      if (aus.length >= Math.min(n, 6)) break;
      const p = A.get(id);
      if (p && gut(p) === 'ja') nimm(id, 'stil');
    }
    return aus;
  }
  return { waehle, karte, fern };
})();

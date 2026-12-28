// ===================== planer: what the words under a picture say (IDTEXT, pure) =====================
// A pin comes with a line of its own, the name of its board and often a description for people who cannot see it. Those words name what is in the picture more surely than any
// look at it, in German and in English.
//   IDTEXT.finde(text, stark = 1)      → Map concept id → how sure (0 … 1): the longer and the more particular the word, the surer
//   IDTEXT.farben(text)                → the colours it names: ['weiss', 'violett', …] (as the flowers of the plant list name them)
import { IDWORTE } from './id_worte.js';
export const IDTEXT = (() => {
  // umlauts and what stands for them are one, so are ß and ss
  const glatt = s =>
    String(s || '')
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  // short words that would turn up inside others (Bank: Datenbank, Rose: Prosecco) count alone or at the end of a compound of the garden
  const VORSILBEN = /^(garten|sitz|holz|stein|eck|rund|baum|stamm|terrassen|balkon|natur|zier|wild|bau|metall|eisen|outdoor|sommer|kletter|strauch|edel|beet|stock|park)$/; // prettier-ignore
  const EIN = [],
    MEHR = [];
  for (const b of IDWORTE.LISTE)
    for (const w of b.wort) {
      const g = glatt(w).trim();
      if (!g) continue;
      if (/[^a-z0-9]/.test(g)) MEHR.push([b.id, g.replace(/[^a-z0-9]+/g, ' ')]);
      else EIN.push([b.id, g]);
    }
  // words that only say what a place is for: they count where nothing more particular of that kind is named
  const UNGEFAEHR = [
    [/\b(sitz(platz|plaetze|gelegenheit(en)?|bereich|ecke)|seating)\b/, 'lounge', ['sitzen']],
    [/\b(ueberdacht\w*|\w*ueberdachung|covered (patio|porch|deck|terrace))\b/, 'pergola', ['bau']],
  ];
  function finde(text, stark = 1) {
    const s = glatt(text).replace(/[^a-z0-9]+/g, ' ').trim(), // prettier-ignore
      W = s.split(' ').filter(Boolean),
      aus = new Map();
    const setz = (id, v) => aus.set(id, Math.max(aus.get(id) || 0, Math.min(1, v * stark)));
    const voll = ` ${s} `;
    let rest = voll;
    for (const [id, w] of MEHR)
      if (voll.includes(` ${w} `)) {
        setz(id, 0.95);
        rest = rest.replace(` ${w} `, ' '); // („fire pit“ is no pit, „outdoor kitchen“ no kitchen)
      }
    const R = new Set(rest.split(' ').filter(Boolean));
    for (const w of W) {
      if (!R.has(w)) continue;
      for (const [id, q] of EIN) {
        if (w === q) setz(id, q.length > 3 ? 0.9 : 0.7);
        else if (q.length > 4 && w.length > q.length && (w.startsWith(q) || w.endsWith(q))) setz(id, 0.8);
        else if (q.length <= 4 && q.length > 2 && w.endsWith(q) && VORSILBEN.test(w.slice(0, -q.length))) setz(id, 0.8);
      }
    }
    for (const [r, id, G] of UNGEFAEHR)
      if (r.test(s) && ![...aus.keys()].some(k => G.includes(IDWORTE.von(k).g))) setz(id, 0.6);
    return aus;
  }
  const FARBE = {
    weiss: 'weiss|weisse|weisser|weisses|weissen|white|creme|cremeweiss',
    gelb: 'gelb|gelbe|gelben|yellow',
    orange: 'orange|apricot|aprikose|peach|terracotta|terrakotta',
    rot: 'rot|rote|roten|red|bordeaux|dunkelrot',
    rosa: 'rosa|pink|altrosa|rose',
    violett: 'violett|lila|purpur|purple|lilac|flieder',
    blau: 'blau|blaue|blauen|blue|hellblau',
  };
  const FARBWORT = new Map(Object.entries(FARBE).flatMap(([f, s]) => s.split('|').map(w => [w, f])));
  const farben = text => [...new Set(glatt(text).split(/[^a-z0-9]+/).map(w => FARBWORT.get(w)).filter(Boolean))]; // prettier-ignore
  return { finde, farben, glatt };
})();

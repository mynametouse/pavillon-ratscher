// ===================== V35: the shop as it really is – a sheet to take along, and what was timed on it (FMESSEN, pure) =====================
// Falko, 24.12.2026, 17:17: „… erstmal digital beobachten möchten, wie wir heute herstellen“. The minutes of the reckoning are estimates; one block timed step by step makes them
// theirs. One writes down the minutes of a whole block, all hands added up. What is kept is how much longer or shorter than estimated a step takes them (E.tempo of
// FABLAUF.rechne, for the drum sander E.plan): so it holds for every size of board, and for the quicker ways of the same step as well.
//   FMESSEN.zeilen(E)          E as FABLAUF.rechne takes it, with the ways of today → [{ id, name, was: how they do it, min: estimated for a block, eigen: theirs, or null }]
//   FMESSEN.faktor(E, id, v)   v minutes for a block → the factor to keep, null without a number        .blatt(E)   the page as HTML, to be printed
// V38 (Falko, 24.12.2026, 21:02: „Und du denkst, der Verbrauchsmaterialverbrauch ist realistisch inkl. Kosten?“): the same for what is used up – a bucket lasts for so many blocks,
// so many discs a board, so many litres of petrol a block. Typed in for the board on the sheet, kept for the middle one (E.reicht, FABLAUF.REICHT), so it holds for every size.
//   FMESSEN.mengen(E)          → [{ id, name, vor, wert, nk: decimals, eh, eigen, eur: € of it in a board }]        .menge(E, id, v)   → the number to keep, null without one
import { FABLAUF as A } from './fert_ablauf.js';
import { FBRETT } from './fert_brett.js';
export const FMESSEN = (() => {
  const { max, min } = Math,
    PLAN = 'planen-o', // both sides in one line: nobody stops the watch in between
    de = (v, n = 0) => (+v).toLocaleString('de-DE', { maximumFractionDigits: n }),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    std = m => (m >= 90 ? `${de(m / 60, 1)} Std.` : `${de(m)} min`);
  const mitHeute = (E, x) => A.rechne(Object.assign({}, E, { wege: A.STUFEN[0].wege }, x));
  // (with setting up: nobody stops the watch for it – so the lines add up to the minutes of a board, times its number)
  const eins = z => z.m + z.e,
    lang = (J, id) => (eins(J.S[id]) + (id === PLAN ? eins(J.S['planen-u']) : 0)) * J.block.n;
  function zeilen(E) {
    const G = mitHeute(E, { zahlen: {}, tempo: {}, plan: 1 }),
      J = mitHeute(E),
      T = E.tempo || {},
      Z = E.zahlen || {};
    return G.schritte
      .filter(z => z.da && !z.W.cnc && z.m > 0.01 && z.id !== 'planen-u')
      .map(z => {
        const ids = z.id === PLAN ? [PLAN, 'planen-u'] : [z.id],
          sie =
            ids.some(k => Z[A.schluessel(k, J.S[k].weg, 'm')] != null) ||
            (z.id === PLAN ? (E.plan || 1) !== 1 : !!T[z.id]);
        return { id: z.id, name: z.id === PLAN ? 'Planschleifen, beide Seiten' : z.name, was: z.W.n, min: lang(G, z.id), eigen: sie ? lang(J, z.id) : null }; // prettier-ignore
      });
  }
  function faktor(E, id, v) {
    if (!(v > 0)) return null;
    return max(0.05, min(id === PLAN ? 10 : 20, v / lang(mitHeute(E, { zahlen: {}, tempo: {}, plan: 1 }), id)));
  }
  // ---------------------------------------------------------------- what is used up ----------------------------------------------------------------
  // id: [what it is, the words before the number, the words after it, decimals, least and most]
  const MENGE = {
    leim: ['Leim, Eimer mit 5 kg', 'reicht für', 'Blöcke', 1, 0.1, 20],
    oel: ['Öl', 'je Brett', 'ml', 0, 0.02, 4],
    baender: ['Schleifbänder, ein Paar', 'reicht für', 'Blöcke', 1, 0.1, 50],
    scheiben: ['Schleifscheiben', 'je Brett', 'Stück', 1, 0.05, 60],
    saegeband: ['Sägeband', 'reicht für', 'Blöcke', 1, 0.1, 100],
    benzin: ['Benzin', 'je Block', 'Liter', 0, 0.05, 10],
    tuch: ['Schwamm und Tuch im Pflegeset', 'kosten', '€', 2, 0.01, 20],
  };
  // what one has to multiply the number kept for the middle board with, to have it for this one
  function mal(J) {
    const { B, block: P } = J,
      { n, fuge, flaeche } = A.MITTE,
      f = (B.l * B.b) / 150000,
      wieder = (n * flaeche) / (P.n * f); // blocks of this size for one of the middle one, by the wood that is sawn and sanded
    return {
      leim: fuge / (P.fugen * P.fuge),
      oel: 2 * (B.l * B.b + (B.l + B.b) * B.h) * 1e-3,
      baender: wieder,
      scheiben: f / flaeche,
      saegeband: wieder,
      benzin: (J.kraft.liter / J.durst) * P.n,
      tuch: 1,
    };
  }
  function mengen(E) {
    const J = mitHeute(E),
      R = E.reicht || {},
      F = mal(J),
      T = J.kosten.teile,
      eur = {
        leim: T.leim,
        oel: J.S.oelen.vb,
        baender: J.S['planen-o'].vb + J.S['planen-u'].vb,
        scheiben: J.S.schleifen.vb + J.S.fein.vb,
        saegeband: J.S.saegen.vb,
        benzin: J.kosten.strom,
        tuch: J.reicht.tuch,
      };
    return Object.entries(MENGE).map(([id, [name, vor, eh, nk]]) => ({
      id,
      name,
      vor,
      eh,
      nk,
      wert: J.reicht[id] * F[id],
      eigen: R[id] > 0,
      eur: eur[id],
    }));
  }
  function menge(E, id, v) {
    if (!(v > 0) || !MENGE[id]) return null;
    const [, , , , a, b] = MENGE[id];
    return max(a, min(b, v / mal(mitHeute(E))[id]));
  }
  // (of what the sheet kept: only numbers that can be)
  const reicht = v =>
    Object.fromEntries(
      Object.entries(MENGE)
        .filter(([id]) => v && Number.isFinite(+v[id]) && +v[id] > 0)
        .map(([id, [, , , , a, b]]) => [id, max(a, min(b, +v[id]))])
    );
  // ---------------------------------------------------------------- the sheet of paper ----------------------------------------------------------------
  function blatt(E) {
    const L = zeilen(E),
      J = mitHeute(E),
      B = FBRETT.ok(E.B || {}),
      cm = v => de(v / 10, 1);
    return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Messblatt Stirnholzbretter</title><style>
@page{size:A4;margin:11mm 14mm}*{box-sizing:border-box}body{margin:0 auto;max-width:182mm;padding:8mm 0;font:9.8pt/1.35 system-ui,sans-serif;color:#1c1d1a}
h1{font-size:16pt;margin:0 0 1mm}h2{font-size:11pt;margin:4mm 0 0}p{margin:0 0 1.5mm}.k{color:#5b5d55}
table{width:100%;border-collapse:collapse;margin-top:2mm}th,td{text-align:left;line-height:1.2;padding:.9mm 2mm .9mm 0;border-bottom:.3mm solid #c4c6bd;vertical-align:top}th{font-weight:600;font-size:8.6pt;color:#5b5d55}
td small{display:block;color:#5b5d55;font-size:8.4pt}th:nth-child(n+3),td:nth-child(n+3){border-left:.3mm solid #c4c6bd;padding-left:2mm;width:17mm}td:nth-child(2),th:nth-child(2){width:19mm;white-space:nowrap}
tr{break-inside:avoid;height:9mm}thead tr{height:0}tr.sum td{font-weight:700;border-bottom:0}.zeile{border-bottom:.3mm solid #8d8f86;height:7.6mm}.f{display:grid;grid-template-columns:1fr 1fr;gap:2mm 8mm}.f span{border-bottom:.3mm solid #8d8f86;padding-top:4mm}
button{font:600 10.5pt system-ui;padding:2.2mm 5mm;border:0;border-radius:2mm;background:#1c1d1a;color:#fff;cursor:pointer}@media print{.nd{display:none}body{padding:0}}
</style></head><body><p class="nd"><button type="button" data-druck>Drucken</button></p>
<h1>Messblatt: ein Block, ${J.block.n} Bretter ${cm(B.l)} × ${cm(B.b)} × ${cm(B.h)} cm</h1>
<p class="k">Beim Anfangen und Aufhören die Uhrzeit eintragen und wie viele mitmachen. Minuten sind die Dauer mal die Leute. Warten zählt nicht. Danach die letzte Spalte im Blatt „Fertigung“ unter „Eure Zeiten“ eintippen.</p>
<table><thead><tr><th>Schritt</th><th>geschätzt</th><th>von</th><th>bis</th><th>Leute</th><th>Minuten</th></tr></thead><tbody>${L.map(
      z =>
        `<tr><td>${esc(z.name)}<small>${esc(z.was)}</small></td><td>${de(z.min)} min</td><td></td><td></td><td></td><td></td></tr>`
    ).join(
      ''
    )}<tr class="sum"><td>Zusammen</td><td>${std(L.reduce((n, z) => n + z.min, 0))}</td><td></td><td></td><td></td><td></td></tr></tbody></table>
<h2>Und außerdem</h2><div class="f"><span>Gut geworden sind … Bretter:</span><span>So viele trocknen zugleich:</span><span>Leim, Eimer vorher und nachher, kg:</span><span>Öl für die Bretter, ml:</span><span>Schleifscheiben verbraucht:</span><span>Benzin nachgetankt, Liter:</span><span>Schleifbänder gewechselt am:</span><span>Sägeband gewechselt am:</span></div>
<h2>Was hat gehakt?</h2>${'<div class="zeile"></div>'.repeat(3)}</body></html>`;
  }
  return {
    zeilen,
    faktor,
    mengen,
    menge,
    reicht,
    blatt,
    std,
    summe: L => L.reduce((n, z) => n + (z.eigen == null ? z.min : z.eigen), 0),
  };
})();
if (typeof window !== 'undefined') window.FMESSEN = FMESSEN;

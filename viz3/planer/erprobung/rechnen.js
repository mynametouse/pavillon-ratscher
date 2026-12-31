// The sums of the evaluation (docs/planer/erprobung.md), without a page around them (viz3/test/unit/planer_erprobung.test.mjs).
import { AUFGABEN, SCHLUSS, EINLADUNGEN } from './aufgaben.js';
export const mittel = L => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : null);
export const mitte = L => {
  if (!L.length) return null;
  const S = [...L].sort((a, b) => a - b), m = S.length >> 1;
  return S.length % 2 ? S[m] : (S[m - 1] + S[m]) / 2;
};
// UMUX-Lite: two answers from 1 to 7 → 0 … 100 (plain interpolation; Lewis, Utesch, Maher 2013; measuringu.com on why without the regression of then)
export const umux = (a, b) => ((a + b - 2) / 12) * 100;
// how far the mean may be off by chance (95 %, Student's t for small groups): with six answers a mean says little, and the page shows it
const T95 = [0, 12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09];
export function spanne(L) {
  const n = L.length;
  if (n < 3) return null;
  const m = mittel(L), s = Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
  return ((T95[n - 1] || (n < 40 ? 2.05 : 1.99)) * s) / Math.sqrt(n);
}
// browser and device in plain words from what the browser calls itself
export function geraet(ua = '', touch = false) {
  const u = String(ua),
    system = /iPhone|iPod/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && touch) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android-Handy' : 'Android-Tablet') : /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'unbekannt',
    browser = /FBAN|FBAV|Instagram|Line\/|MicroMessenger/.test(u) ? 'in einer App' : /Edg/.test(u) ? 'Edge' : /OPR|Opera/.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'unbekannt';
  return { system, browser, handy: /iPhone|Handy/.test(system) };
}
// → everything the page shows. roh: { leute: [{ id, von, seit, zuletzt, n }], post: [{ id, nr, art, t, daten }] }, daten as text or read already
export function werte(roh) {
  const P = roh.post.map(q => ({ ...q, d: typeof q.daten === 'string' ? sicher(q.daten) : q.daten || {} })),
    je = new Map(roh.leute.map(l => [l.id, { ...l, L: [] }]));
  for (const q of P) if (je.has(q.id)) je.get(q.id).L.push(q);
  const leute = [...je.values()].map(l => {
    l.L.sort((a, b) => a.nr - b.nr);
    const start = l.L.find(q => q.art === 'start'),
      A = {};
    for (const q of l.L) if (q.art === 'aufgabe' && q.d.id) A[q.d.id] = { ...A[q.d.id], ...q.d, t: q.t, nr: q.nr };
    const schritte = new Set(l.L.filter(q => q.art === 'schritt').map(q => q.d.id)),
      schluss = l.L.filter(q => q.art === 'schluss').reduce((a, q) => ({ ...a, ...q.d }), null),
      tempo = l.L.filter(q => q.art === 'tempo'),
      lade = l.L.filter(q => q.art === 'seite' && q.d.seite === 'garten' && q.d.ms > 0).map(q => q.d.ms);
    // the time somebody was really there: gaps of more than five minutes do not count
    let aktiv = 0;
    for (let i = 1; i < l.L.length; i++) aktiv += Math.min(Math.max(0, l.L[i].t - l.L[i - 1].t), 3e5);
    return {
      id: l.id, von: l.von, seit: l.seit, zuletzt: l.zuletzt, n: l.L.length, aktiv, A, schritte, schluss,
      garten: start ? start.d.garten : null,
      ...geraet(start && start.d.ua, start && start.d.touch),
      schirm: start ? start.d.schirm : null, karte: (tempo[0] || { d: {} }).d.karte || null,
      bilder: mitte(tempo.map(q => q.d.fps).filter(z => z > 0)), lade: lade.length ? lade[0] : null,
      fehler: l.L.filter(q => q.art === 'fehler'), meldungen: l.L.filter(q => q.art === 'meldung'),
    };
  });
  // (wie: 'ohne' – somebody would rather not: no failure, but not done either)
  const hat = (l, id) => l.schritte.has(id) || (l.A[id] && !['aus', 'ohne'].includes(l.A[id].wie));
  const aufgaben = AUFGABEN.map(a => {
    const N = leute.map(l => l.A[a.id]).filter(q => q && q.note >= 1).map(q => q.note),
      dauer = leute.map(l => l.A[a.id]).filter(q => q && q.dauer > 0 && q.wie !== 'aus').map(q => q.dauer);
    return { ...a, geschafft: leute.filter(l => hat(l, a.id)).length, ohne: leute.filter(l => l.A[a.id] && l.A[a.id].wie === 'ohne').length, aus: leute.filter(l => l.A[a.id] && l.A[a.id].wie === 'aus').length, noten: N, note: mittel(N), spanne: spanne(N), dauer: mitte(dauer),
      texte: leute.filter(l => l.A[a.id] && l.A[a.id].text).map(l => ({ id: l.id, von: l.von, system: l.system, note: l.A[a.id].note, wie: l.A[a.id].wie, text: l.A[a.id].text, t: l.A[a.id].t, nr: l.A[a.id].nr })) };
  });
  const S = leute.map(l => l.schluss).filter(Boolean),
    U = S.filter(s => s.kann >= 1 && s.leicht >= 1).map(s => umux(s.kann, s.leicht)),
    schluss = SCHLUSS.filter(f => f.art !== 'mail').map(f =>
      f.art === 'skala' ? { ...f, noten: S.map(s => s[f.id]).filter(z => z >= 1), wert: mittel(S.map(s => s[f.id]).filter(z => z >= 1)) }
      : f.art === 'wahl' ? { ...f, zahl: f.wahl.map(([k, t]) => [t, S.filter(s => s[f.id] === k).length]) }
      : { ...f, texte: leute.filter(l => l.schluss && l.schluss[f.id]).map(l => ({ id: l.id, von: l.von, system: l.system, text: l.schluss[f.id] })) });
  // the same mistake of many people is one line
  const F = new Map();
  for (const l of leute) for (const q of l.fehler) {
    const k = String(q.d.text || '').replace(/\d+/g, '#').slice(0, 120), f = F.get(k) || { text: q.d.text, n: 0, wer: new Set(), wo: new Set() };
    f.n += q.d.mal || 1; f.wer.add(l.id); f.wo.add(l.system + ', ' + l.browser); F.set(k, f);
  }
  const zaehl = f => [...leute.reduce((m, l) => m.set(f(l), (m.get(f(l)) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  return {
    leute, aufgaben, schluss, umux: U, note: mittel(U), notenspanne: spanne(U),
    weg: [['Begonnen', leute.length], ...aufgaben.map(a => [a.kurz, a.geschafft]), ['Schlussfragen', S.length]],
    meldungen: leute.flatMap(l => l.meldungen.map(q => ({ id: l.id, nr: q.nr, von: l.von, system: l.system, browser: l.browser, t: q.t, ...q.d }))).sort((a, b) => b.t - a.t),
    fehler: [...F.values()].map(f => ({ ...f, wer: f.wer.size, wo: [...f.wo] })).sort((a, b) => b.wer - a.wer || b.n - a.n),
    systeme: zaehl(l => l.system), browser: zaehl(l => l.browser), einladung: zaehl(l => EINLADUNGEN[l.von] || l.von),
    lade: mitte(leute.map(l => l.lade).filter(Boolean)), ruckelt: leute.filter(l => l.bilder && l.bilder < 20).length, gemessen: leute.filter(l => l.bilder).length,
    mails: leute.filter(l => l.schluss && l.schluss.mail).map(l => l.schluss.mail),
  };
}
// how it goes with a function that is being tried out, for whoever decides about it: the task that tries it (aufgaben.js, funktion) → { satz, texte } | null, no task does
export function probe(w, id) {
  const a = w.aufgaben.find(q => q.funktion === id);
  if (!a) return null;
  const n = a.geschafft + a.ohne + a.aus;
  if (!n) return { satz: 'Im Test hat sie noch niemand ausprobiert.', texte: [] };
  const satz = [
    `Im Test: ${a.geschafft} von ${n} ${n === 1 ? 'Person hat' : a.geschafft === 1 ? 'Leuten hat' : 'Leuten haben'} sie benutzt`,
    a.ohne && `${a.ohne} ${a.ohne === 1 ? 'mochte' : 'mochten'} nicht`,
    a.aus && `bei ${a.aus} hat es nicht geklappt`,
  ].filter(Boolean).join(', ') + '.';
  return { satz: satz + (a.noten.length ? ` Wie leicht: ${zelle(Math.round(a.note * 10) / 10)} von 7 bei ${a.noten.length} ${a.noten.length === 1 ? 'Antwort' : 'Antworten'}, üblich sind 5,5.` : ''), texte: a.texte };
}
function sicher(s) {
  try {
    const d = JSON.parse(s);
    return d && typeof d === 'object' ? d : {};
  } catch (e) {
    return {};
  }
}
// for a table program: one line per person, one per message (separated by semicolons, as Excel in German wants it; a cell that would be a formula is made plain text)
export const zelle = v => {
  let s = v == null ? '' : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?[\d,]+$/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export const csv = Z => '\ufeff' + Z.map(z => z.map(zelle).join(';')).join('\r\n');

// ===================== Gartenplaner 4: Gartenkalender – was in jedem Monat zu tun ist (GPKALENDER) =====================
// Reine Rechnung aus den Pflanzendaten des Plans (kein window/DOM/three; node-geprüft: test/unit/gp_kalender.test.mjs):
// monat(eintraege, m) → { pflanzen, pflegen, ernten, schuetzen }, je Zeile { name, n, text }, gleiche Sorte zusammen, sortiert.
// pflanzen: Ungepflanztes in seiner Pflanzzeit · pflegen: Pflege-Sätze mit Zeitangabe, unverändert zitiert (Zeitwörter zählen am
// Wortanfang – „Maibeere" ist ein Obstname, kein Mai) · ernten: Gepflanztes ab bearingAge im Erntefenster · schuetzen:
// Oktober/November, Mehrjährige mit Frosthärte über −15 °C. Details: docs/features/garten-kalender.md
import { GPMODEL as M } from './gplan_model.js';

export const GPKALENDER = (() => {
  const MONTHS = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [M.monthName(i + 1), [i + 1]]));
  MONTHS.Winter = [12, 1, 2];
  MONTHS.Frühling = [3, 4, 5];
  MONTHS.Frühjahr = [3, 4, 5];
  MONTHS.Sommer = [6, 7, 8];
  MONTHS.Herbst = [9, 10, 11];
  const hat = (t, w) =>
    w === 'Mai' ? /(?<![A-Za-z0-9äöüß])Mai(?!beere)/.test(t) : new RegExp('(?<![A-Za-z0-9äöüß])' + w).test(t);
  const nach = r => (Array.isArray(r) && r.length ? (r[r.length - 1] % 12) + 1 : null); // Monat nach dem Ende einer Zeit
  // die Monate, die ein Satz nennt: die Union all seiner Zeitangaben; ein Satz ohne Zeit nennt keine
  const sMonate = (t, p) => {
    const ms = [];
    for (const w in MONTHS) if (hat(t, w)) for (const m of MONTHS[w]) if (!ms.includes(m)) ms.push(m);
    if (/[Nn]ach der Blüte/.test(t)) {
      const m = nach(p.bluete && p.bluete.monate);
      if (m) ms.push(m);
    }
    if (/[Nn]ach der Ernte/.test(t)) {
      const m = nach(p.ernte && p.ernte.monate);
      if (m) ms.push(m);
    }
    return ms;
  };
  const sätze = t =>
    (t || '')
      .trim()
      .split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ§„(])/)
      .map(s => s.trim())
      .filter(Boolean);
  // eine Zeile je (Sorte, Text); n = wieviele Pflanzen der Sorte sie zählt
  const byName = (by, p, text) => {
    const name = M.fullName(p),
      k = name + '\u0000' + text;
    if (!by.has(k)) by.set(k, { name, n: 0, text });
    by.get(k).n += 1;
  };
  const zeilen = by =>
    [...by.values()].sort((a, b) => a.name.localeCompare(b.name, 'de') || a.text.localeCompare(b.text, 'de'));
  function pflanzen(eintraege, m) {
    const by = new Map();
    for (const e of eintraege || []) {
      const p = e && e.p;
      if (!p || e.planted || !Array.isArray(p.pflanzzeit) || !M.inMonths(m, p.pflanzzeit)) continue;
      byName(by, p, 'Pflanzzeit ' + M.monthRange(p.pflanzzeit));
    }
    return zeilen(by);
  }
  function pflegen(eintraege, m) {
    const by = new Map();
    for (const e of eintraege || []) {
      const p = e && e.p;
      if (!p || typeof p.pflege !== 'string' || !p.pflege.trim()) continue;
      for (const s of sätze(p.pflege)) if (sMonate(s, p).includes(m)) byName(by, p, s);
    }
    return zeilen(by);
  }
  function ernten(eintraege, m) {
    const by = new Map();
    for (const e of eintraege || []) {
      const p = e && e.p;
      if (!p || !p.ernte || !Array.isArray(p.ernte.monate)) continue;
      if (!e.planted || e.age === null || e.age === undefined || e.age < M.bearingAge(p)) continue;
      if (!M.inMonths(m, p.ernte.monate)) continue;
      byName(by, p, p.ernte.text || '');
    }
    return zeilen(by);
  }
  const frost = v => (v < 0 ? '−' : '') + (Number.isInteger(Math.abs(v)) ? String(Math.abs(v)) : M.de(Math.abs(v), 1));
  function schuetzen(eintraege, m) {
    if (m !== 10 && m !== 11) return [];
    const by = new Map(),
      ort = typeof window !== 'undefined' && window.STANDORT && window.STANDORT.klima(),
      winter = ort && ort.tmin < 0 ? ort.tmin : -15; // the coldest night of a usual winter here
    for (const e of eintraege || []) {
      const p = e && e.p;
      if (!p || p.form === 'einjaehrig' || typeof p.frosthaerte_c !== 'number' || p.frosthaerte_c <= winter) continue;
      byName(by, p, 'hält nur ' + frost(p.frosthaerte_c) + ' °C aus');
    }
    return zeilen(by);
  }
  function monat(eintraege, m) {
    m = Math.round(m);
    if (!(m >= 1 && m <= 12)) return { pflanzen: [], pflegen: [], ernten: [], schuetzen: [] };
    return {
      pflanzen: pflanzen(eintraege, m),
      pflegen: pflegen(eintraege, m),
      ernten: ernten(eintraege, m),
      schuetzen: schuetzen(eintraege, m),
    };
  }
  return { monat, pflanzen, pflegen, ernten, schuetzen, sMonate, sätze };
})();

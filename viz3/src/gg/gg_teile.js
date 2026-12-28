// ===================== planer: what is in the plan, as one would tell it – pure (GGTEILE) =====================
// The window „Plan & Listen“ named the parts in the order in which they were laid down: a whole garden began with six „Ebene Fläche mit …“, every second name cut
// off, and its trees were not there at all. Here everything stands under what it is, equal things in one row, and the shaped ground, which one does not come for, last.
//   GGTEILE.gruppen([{ art: 'bau' | 'pflanze', id, typ, ding?, name, mass, gross, eur, da }]) → [{ titel, n, eur, zeilen: [{ name, art, ids, mass, eur }] }]
//     ding: { id, kat } of gg/gg_dinge_daten.js, where the type only says that it is a thing; gross: how large (m²), for the order; mass: as it is written beside a thing that is there once; eur: what it costs, 0 where nobody knows;
//     da: it stands there already – those come last, for themselves
import { GGORD } from './gg_ordnung.js';
export const GGTEILE = (() => {
  // by the type's name where the catalogue's groups are too coarse („Flächen“), else by the shelf it stands on
  const WORT = [
    [/^(boden|stufen)-/, 'Gelände und Stufen'],
    [/^(weg|platz)-frei$|^(kies|platten|trittsteine|mulchweg|hirnplatz|holzdeck)$/, 'Wege und Plätze'],
    [/^(beet|wiese|huegel|rasen)|^(gemuese|stauden|hochbeet|fruehbeet|kompost)$/, 'Beete, Rasen und Wiesen'],
    [/^(teich|bach|ufer-)|^(wasserlauf|quellstein|staustufe|holzsteg)$/, 'Teich und Bach'],
    [/^(hecke|zaun|mauer)-|^wildhecke$/, 'Zaun, Hecke, Mauer'],
  ];
  const DA = 'Steht schon da';
  const FOLGE = ['Bauten', 'Zum Sitzen, Kochen, Spielen', 'Wege und Plätze', 'Beete, Rasen und Wiesen', 'Bäume und Sträucher', 'Teich und Bach', 'Zaun, Hecke, Mauer', 'Licht und Kleines', 'Für Tiere', 'Technik', 'Gelände und Stufen']; // prettier-ignore
  function titel(e) {
    if (e.da) return DA; // planer-pruefer: gbau/gb_vorhanden.js
    if (e.art === 'pflanze') return 'Bäume und Sträucher';
    if (/rasen/i.test(e.name) && /^platz-/.test(e.typ)) return 'Beete, Rasen und Wiesen'; // (a lawn is drawn as a paved place is)
    const w = WORT.find(q => q[0].test(e.typ));
    if (w) return w[1];
    const p = GGORD.platz(e.ding ? { regal: 'einrichtung', id: e.ding.id, art: 'bau', ding: e.ding } : { regal: 'ausstattung', id: e.typ, art: 'bau', typ: { gruppe: e.gruppe } }); // prettier-ignore
    if (p.fach === 'bauten') return 'Bauten';
    if (p.fach === 'technik') return 'Technik';
    if (p.fach === 'wege') return /^Beete/.test(p.gruppe) ? 'Beete, Rasen und Wiesen' : p.gruppe;
    // (the shelf „Dinge“ has a dozen groups: too many for a list of what is there)
    return /^(Feuer|Sitzen|Spiel)/.test(p.gruppe) ? 'Zum Sitzen, Kochen, Spielen' : p.gruppe === 'Für Tiere' ? p.gruppe : 'Licht und Kleines'; // prettier-ignore
  }
  function gruppen(L) {
    const G = new Map();
    for (const e of L) {
      const t = titel(e),
        g = G.get(t) || G.set(t, new Map()).get(t),
        k = e.art + e.name,
        z = g.get(k);
      if (z) (z.ids.push(e.id), (z.gross += e.gross || 0), (z.eur += e.eur || 0));
      else
        g.set(k, { name: e.name, art: e.art, ids: [e.id], mass: e.mass || '', gross: e.gross || 0, eur: e.eur || 0 });
    }
    const rang = t => (t === DA ? 99 : FOLGE.includes(t) ? FOLGE.indexOf(t) : FOLGE.length - 1.5);
    return [...G]
      .sort((a, b) => rang(a[0]) - rang(b[0]))
      .map(([t, g]) => {
        const Z = [...g.values()].sort((a, b) => b.gross - a.gross || a.name.localeCompare(b.name, 'de'));
        return { titel: t, n: Z.reduce((s, z) => s + z.ids.length, 0), eur: Z.reduce((s, z) => s + z.eur, 0), zeilen: Z }; // prettier-ignore
      });
  }
  return { gruppen, titel };
})();
window.GGTEILE = GGTEILE;

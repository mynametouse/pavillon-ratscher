// ===================== planer: haus.aussehen, how a house looks as somebody says who knows it (AUSSEHENFORM, pure) =====================
//   { wand: { stoff, farbe }, sockel: colour, giebel: false (like the wall) | { stoff, farbe }, dach: { stoff, farbe }, rahmen: colour of the window frames,
//     sprossen: 0 none, 1 a cross, 2 many panes, laeden: colour of the shutters | false: none, tuer, tor: colours, fenster: { b, h, bruestung, achse } in metres }
//   Every part may be missing: it is guessed then (bau_look.js). Colours '#rrggbb', as one sees them in a photo; wand.stoff: WAENDE, dach.stoff: DAECHER (docs/planer/paket.md)
//   AUSSEHENFORM.pruef(a) → what of it is sound, null if nothing: a packet, a link may come from anywhere
export const AUSSEHENFORM = (() => {
  const WAENDE = ['putz', 'klinker', 'holz', 'fachwerk', 'stein', 'schiefer', 'blech'],
    DAECHER = ['ziegel', 'schiefer', 'blech', 'bitumen', 'eternit', 'kies'],
    MASSE = { b: [0.3, 6], h: [0.3, 4], bruestung: [0, 2.5], achse: [1, 12] },
    farbe = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined);
  function pruef(a) {
    if (!a || typeof a !== 'object') return null;
    const o = {},
      leg = (k, v) => v !== undefined && (o[k] = v),
      teil = (q, L) => {
        const t = {};
        if (q && typeof q === 'object') {
          if (L.includes(q.stoff)) t.stoff = q.stoff;
          if (farbe(q.farbe)) t.farbe = farbe(q.farbe);
        }
        return Object.keys(t).length ? t : undefined;
      };
    leg('wand', teil(a.wand, WAENDE));
    leg('sockel', farbe(a.sockel));
    leg('giebel', a.giebel === false ? false : teil(a.giebel, ['holz', 'schiefer']));
    leg('dach', teil(a.dach, DAECHER));
    leg('rahmen', farbe(a.rahmen));
    leg('sprossen', [0, 1, 2].includes(a.sprossen) ? a.sprossen : undefined);
    leg('laeden', a.laeden === false ? false : farbe(a.laeden));
    leg('tuer', farbe(a.tuer));
    leg('tor', farbe(a.tor));
    const F = Object.entries(MASSE).filter(([k, [u, v]]) => a.fenster && Number.isFinite(a.fenster[k]) && a.fenster[k] >= u && a.fenster[k] <= v); // prettier-ignore
    if (F.length) o.fenster = Object.fromEntries(F.map(([k]) => [k, a.fenster[k]]));
    return Object.keys(o).length ? o : null;
  }
  return { pruef, WAENDE, DAECHER };
})();

// ===================== natur-menue: windows that keep out of the way – the rules (GGFREIN, pure) =====================
// Falko, 23.12.2026: „Achte auch auf die Menüführung, dass keine Menüs im Weg sind oder im Zweifel ausgeblendet werden können.“
// What is decided here without a page: which window Esc closes, who gives way to whom, whether the library has to fold, on which side the properties
// stand, whether a pointer that is down moves a thing or turns the view. gg/gg_fenster.js and gg/gg_nur.js measure and act. Boxes are [left, top, right, bottom].
export const GGFREIN = (() => {
  // Does the workplace fit into this window? With a mouse or a trackpad a narrow window will do, and so will a phone where the workplace speaks to fingers
  // (finger: GGFINGER.an()); every other phone keeps the old windows (large fingers, little height). Who needs larger type enlarges the page: at 150 per cent a laptop's window
  // of 1280 × 631 is one of 853 × 421, and the workplace still has room in it (31.12.2026).
  const passt = (breite, hoehe, maus, finger) =>
    (breite >= 900 && hoehe >= 500) ||
    (!!maus && breite >= 640 && hoehe >= 380) ||
    (!!finger && breite >= 320 && hoehe >= 320);
  // where a window stands: one window at each of these places; 'menue' is a list that drops from the bar, 'ganz' has the screen for itself
  const PLATZ = ['links', 'rechts', 'unten', 'oben', 'menue', 'ganz'];
  // the ids of what is open, the one opened last at the end (alt: the order so far, offen: what is open now)
  const reihe = (alt, offen) => [...alt.filter(id => offen.includes(id)), ...offen.filter(id => !alt.includes(id))];
  // who closes because `neu` has opened: whatever stood at the same place, and every list that hangs from the bar
  // schmal (V60): a phone held upright has one place for all of them – what is open makes room for the next window, unless it stays by itself (w.fest); a list that drops from the bar only lies
  // over it for a moment
  const fenster = w => w.platz !== 'menue' && w.platz !== 'ganz';
  const weicht = (neu, W, schmal = false) =>
    neu
      ? W.filter(
          w =>
            w.id !== neu.id &&
            (w.platz === neu.platz || w.platz === 'menue' || (schmal && !w.fest && fenster(w) && fenster(neu)))
        ).map(w => w.id)
      : [];
  // planning (plan and Vogelblick) and walking each remember for themselves what is shown
  const welt = ansicht => (ansicht === 'fuss' ? 'fuss' : 'planen');
  const flaeche = a => Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
  const schnitt = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  // how much of a lies under b, 0 … 1
  const deckt = (a, b) => {
    const s = schnitt(a, b);
    return s[2] > s[0] && s[3] > s[1] ? flaeche(s) / Math.max(1, flaeche(a)) : 0;
  };
  // Has the library to fold for now? Yes when a window lies over it, and when what is left of the garden between the windows at both sides is less than
  // `min` of the width. bib: where the library is or would be; fenster: the boxes of what else is open; dazu: the width of what stands beside the library at
  // the left (the properties, when they have changed sides)
  function eng(breite, bib, fenster, dazu = 0, min = 0.42) {
    if (!bib) return false;
    if (fenster.some(f => deckt(bib, f) > 0.04)) return true;
    const mitte = breite / 2;
    let r = breite;
    for (const f of fenster) if (f[0] > bib[2] && (f[0] + f[2]) / 2 > mitte && f[3] - f[1] > 160) r = Math.min(r, f[0]);
    return (r < breite || dazu > 0) && r - bib[2] - dazu < min * breite;
  }
  // The side the properties stand on: they give way to the thing that is worked on, and stay where they are as long as it can be seen.
  // ding: the thing's box or null; rechts, links: where the properties would be
  function seite(jetzt, ding, rechts, links) {
    if (!ding || !flaeche(ding)) return jetzt;
    const da = deckt(ding, jetzt === 'links' ? links : rechts),
      dort = deckt(ding, jetzt === 'links' ? rechts : links);
    return da > 0.3 && dort < da - 0.25 ? (jetzt === 'links' ? 'rechts' : 'links') : jetzt;
  }
  // A pointer that is down and has moved from ab to jetzt ({ x, y, kam: [numbers of the camera] }): 'ding' – the view stood still, so something is being
  // moved; 'blick' – the view went with it; '' – it may still become a click
  function zug(ab, jetzt, ab_px = 8) {
    if (!ab || Math.hypot(jetzt.x - ab.x, jetzt.y - ab.y) < ab_px) return '';
    return ab.kam.every((v, i) => Math.abs(v - jetzt.kam[i]) < 1e-6) ? 'ding' : 'blick';
  }
  // pairs of boxes that lie on each other by more than px in both directions: [[id, id, area] …] (the browser test measures with it)
  function ueberlappt(B, px = 2) {
    const N = Object.keys(B),
      L = [];
    for (let i = 0; i < N.length; i++)
      for (let j = i + 1; j < N.length; j++) {
        const s = schnitt(B[N[i]], B[N[j]]);
        if (s[2] - s[0] > px && s[3] - s[1] > px) L.push([N[i], N[j], Math.round(flaeche(s))]);
      }
    return L;
  }
  // the share of the picture that is covered by boxes (counted on a grid, overlaps once)
  function bedeckt(bild, B, n = 64) {
    let c = 0;
    const L = Object.values(B),
      w = bild[2] - bild[0],
      h = bild[3] - bild[1];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = bild[0] + ((i + 0.5) / n) * w,
          y = bild[1] + ((j + 0.5) / n) * h;
        if (L.some(b => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3])) c++;
      }
    return c / (n * n);
  }
  return { passt, PLATZ, reihe, weicht, welt, deckt, eng, seite, zug, ueberlappt, bedeckt };
})();
if (typeof window !== 'undefined') window.GGFREIN = GGFREIN;

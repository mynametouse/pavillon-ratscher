// ===================== planer: the sheet with „vorher und nachher“ (FOTOBLATT, pure) =====================
// Photo and plan as one picture to send or print: where the two lie, the line under them, whose data the plan shows, the name of the file. foto_bild.js draws it.
//   mass(art, a, b, teil) → { w, h, rand, bilder: [vorher, nachher] each { x, y, w, h }, fuss: { x, y, w, h }, schrift, schnitt? }
//     art 'neben' | 'unter' | 'schnitt' (one picture, cut where the slider stands); a width by height of the photo, b the width of one picture
//   zeilen(text, breit, mess) → lines not wider than breit          quellen(paket.quellen) → '© … (licence) · …'          name(titel, 'YYYY-MM-DD') → file
export const FOTOBLATT = (() => {
  const { round, max } = Math,
    ARTEN = ['neben', 'unter', 'schnitt'];
  function mass(art, a, b, teil = 0.5) {
    const w = round(b),
      h = round(b / a),
      s = max(1, Math.sqrt(w * h)), // (what frame and writing are measured by)
      rand = round(s * 0.035),
      luft = max(1, round(s * 0.014)),
      B = [
        { x: rand, y: rand, w, h },
        { x: rand + (art === 'neben' ? w + luft : 0), y: rand + (art === 'unter' ? h + luft : 0), w, h },
      ],
      W = B[1].x + w + rand,
      unten = B[1].y + h,
      f = max(b < 400 ? 0 : 30, round(s * 0.075));
    const m = { w: W, h: unten + f, rand, bilder: B, fuss: { x: rand, y: unten, w: W - 2 * rand, h: f }, schrift: max(1, round(s * 0.026)) }; // prettier-ignore
    // (pushed to the edge the slider would leave one of them out: then in the middle)
    if (art === 'schnitt') m.schnitt = rand + round((teil < 0.08 || teil > 0.92 ? 0.5 : teil) * w);
    return m;
  }
  function zeilen(text, breit, mess) {
    const Z = [];
    for (const wort of String(text || '')
      .split(/\s+/)
      .filter(Boolean)) {
      const z = Z.length ? Z[Z.length - 1] + ' ' + wort : wort;
      if (Z.length && mess(z) <= breit) Z[Z.length - 1] = z;
      else Z.push(wort);
    }
    return Z;
  }
  const quellen = Q =>
      [
        ...new Set((Q || []).filter(q => q.von && q.lizenz && q.lizenz !== 'frei').map(q => `${q.von} (${q.lizenz})`)),
      ].join(' · '),
    sauber = s =>
      String(s || '')
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40)
        .replace(/-+$/, ''),
    name = (titel, tag) => ['Vorher-nachher', sauber(titel), tag].filter(Boolean).join('-') + '.jpg';
  return { ARTEN, mass, zeilen, quellen, name };
})();

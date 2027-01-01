// ===================== entwurf 10: ready-made corners, where a design has the best place for them (ENTECKEN, pure) =====================
// Falko, 28.12.2026, 0:51: „Im Planer ist auch sinnvoll, wenn neben out of the box sofort Vorschlägen für ganze Gärten auch wieder fertige Ecken vorbereitet eingefügt werden können.“
// The corners themselves are those of gbau/gb_szenen_daten.js (their things, lights, plants). Here stands what a corner wants of a place, and the search for it: in a finished design,
// with the reason, and so that ways and planting close round it (ENTWURF.mitEcke draws the same garden again with the corner in it).
//   ENTECKEN.LISTE            [{ id, name, kurz, gruppe, r: [small, middle] radius in metres, sucht, nah: metres from the house it likes, insel?, baum?: its crowns grow over its edge,
//                             tor?: one walks through it, its own path runs from its front (y < 0) to its back }]
//   ENTECKEN.passend(D, n)    the corners that fit this design best: [{ E, m: [u, v], ort: [x, y], g: 0 | 1, wert, satz }]
//   ENTECKEN.fuer(id, m)      what ENTPLAN wants to hear: an entry of W.ecken
//   ENTECKEN.vonVorlage(K, L, W)   the corners a template brings to this plot: [{ id, haupt }]
import { ENTWORTE } from './entwurf_worte.js';
import { ENTECKBILD } from './entwurf_eckbild.js';
export const ENTECKEN = (() => {
  const L0 = (id, name, kurz, gruppe, r, sucht, nah, q = {}) => ({
    id,
    name,
    kurz: kurz + '.',
    gruppe,
    r,
    sucht,
    nah,
    ...q,
  });
  const LISTE = [
    L0('fruehstueck', 'Frühstücksplatz', 'Runder Tisch in der Morgensonne, frische Kräuter', 'tisch', [2.4, 3.1], 'morgen', 5),
    L0('kaffeetafel', 'Lange Tafel', 'Weißes Tuch, Kuchen, Sträuße, Platz für alle', 'tisch', [4.1, 5], 'halb', 9),
    L0('grillabend', 'Grillabend', 'Großer Tisch, Grill, Lichter darüber', 'tisch', [3.9, 4.6], 'abend', 9, { feuer: true }),
    L0('sueden', 'Südliche Ecke', 'Olive, Zitrone, Kies und eine warme Wand', 'tisch', [2.4, 2.7], 'wand', 2),
    L0('picknick', 'Picknickwiese', 'Karierte Decke, Korb, Margeriten ringsum', 'tisch', [4.5, 5.6], 'offen', 16),
    L0('abendbank', 'Abendbank', 'Eine Bank, Salbeiduft und der Westen', 'ruhe', [3.5, 4.2], 'abend', 14),
    L0('leseecke', 'Leseecke', 'Ein Sessel, ein Buch, Halbschatten', 'ruhe', [4.8, 5.5], 'baum', 14),
    L0('haengematte', 'Hängematten-Hain', 'Eine Hängematte zwischen jungen Bäumen', 'ruhe', [4.7, 5.6], 'ruhig', 16),
    L0('regenplatz', 'Regenplatz', 'Trocken sitzen und dem Regen zuhören', 'ruhe', [2.9, 3.3], 'wand', 1.5),
    L0('feuerplatz', 'Feuerplatz', 'Stämme, Decken und ein Feuer in der Mitte', 'feuer', [3.5, 4.3], 'ruhig', 14, { feuer: true }),
    L0('kerzentisch', 'Kerzentisch für zwei', 'Kleiner Tisch, viele Kerzen, eine Lichterkette', 'feuer', [2.6, 2.8], 'abend', 11),
    L0('sterne', 'Sternguckerplatz', 'Zwei Liegen und ein Fernrohr in der hohen Wiese', 'feuer', [5.3, 5.8], 'offen', 20),
    L0('kino', 'Kinoabend', 'Leinwand, Strohballen, Decken und Lichter', 'feuer', [5, 6.2], 'ruhig', 14),
    L0('kraeuterspirale', 'Kräuterspirale', 'Steine, Kräuter, ein Platz zum Riechen', 'garten', [4.2, 5], 'sonne', 7),
    L0('trockenmauer', 'Sitznische in der Trockenmauer', 'Warme Steine im Halbrund', 'garten', [4, 4.8], 'sonne', 12),
    L0('teich', 'Teich mit Steg', 'Ein kleiner Teich, ein Holzdeck am Wasser', 'garten', [4.3, 5.5], 'sonne', 12, { wasser: true }),
    L0('rosenbogen', 'Rosenbogen', 'Ein Tor aus Rosen, dahinter der Garten', 'garten', [3.8, 5], 'sonne', 9, { tor: true }),
    L0('bienenplatz', 'Bienenplatz', 'Zwei Beuten, eine Tränke, viel Blüte', 'garten', [4.3, 5.4], 'morgen', 22, { weg: true }),
    L0('kompostecke', 'Schöne Kompostecke', 'Flechtzaun, Sonnenblumen, Kürbis', 'garten', [2.4, 2.6], 'schatten', 18),
    L0('kinderecke', 'Kinderecke', 'Sand, ein Zelt und Steine zum Hüpfen', 'spiel', [4.5, 5.1], 'halb', 8),
    L0('musikecke', 'Musikecke', 'Strohsofa, Gitarre, Teppich im Gras', 'spiel', [4.1, 5], 'abend', 12),
    L0('boule', 'Boule unter Lichtern', 'Splittbahn, Bank, Wein und Salbeiduft', 'spiel', [4.8, 6.2], 'halb', 14),
    L0('werkbank', 'Werkbank im Freien', 'Hobelbank, Hackklotz und Späne', 'spiel', [2, 3], 'wand', 2),
    L0('insel-beeren', 'Beeren-Saum', 'Ein langes Beet voller Beeren, ein Weg hindurch', 'insel', [4.8, 6], 'sonne', 10, { insel: true }),
    L0('insel-sonne', 'Sonnenlichtung', 'Ein Beet wie ein Hufeisen, alles in Reichweite', 'insel', [3.7, 4.6], 'sonne', 7, { insel: true }),
    L0('insel-apfel', 'Apfel-Insel', 'Zwei Apfelbäume, darunter Beeren und Kräuter', 'insel', [5.2, 6.3], 'sonne', 16, { insel: true, baum: true }),
    L0('insel-nuss', 'Nuss-Insel', 'Drei Haseln im Halbrund, eine Bank darin', 'insel', [4.5, 6.5], 'offen', 20, { insel: true, baum: true }),
    L0('insel-hummel', 'Hummel-Insel', 'Blüten von Februar bis Oktober, Totholz daneben', 'insel', [4.8, 5.5], 'morgen', 18, { insel: true }),
    L0('insel-schatten', 'Waldboden unter dem Baum', 'Bärlauch, Farn und Walderdbeeren um den Stamm', 'insel', [3.5, 4], 'baum', 14, { insel: true }),
    L0('insel-pilz', 'Pilz-Ecke', 'Beimpfte Stämme zwischen Farn und Laub', 'insel', [3.4, 4.1], 'schatten', 16, { insel: true }),
  ]; // prettier-ignore
  // on a slope only what one sits, stands or plays at has to lie level (metres, measured on the things of gbau/gb_szenen_daten.js): [along the slope, across it, how far before the middle].
  // What grows at its rim stands on the bank. An island (insel) is planting and needs no level ground
  const EBEN = {
    fruehstueck: [3.6, 2.7, 0], kaffeetafel: [5, 3.2, 0], grillabend: [5.4, 3.7, 0], sueden: [3.9, 2.7, 0], picknick: [3.6, 2.8, 0.1],
    abendbank: [3, 2.2, 0.2], leseecke: [3.8, 2.8, 1.3], haengematte: [4.6, 2.6, 0.3], regenplatz: [3.3, 2.4, 0],
    feuerplatz: [4.8, 4, -0.3], kerzentisch: [3.2, 2.7, 0], sterne: [4.4, 2.6, 0], kino: [6, 6.4, 0],
    kraeuterspirale: [4, 3.7, 0], trockenmauer: [4.8, 2.8, 0.3], teich: [4.6, 4.2, 0.4], rosenbogen: [4.6, 2.4, -0.3], bienenplatz: [4.4, 3, -0.4], kompostecke: [3.6, 2.6, 0.2],
    kinderecke: [5.2, 4.2, 0], musikecke: [5, 3.4, -0.2], boule: [7.6, 4.8, 0.7], werkbank: [3.2, 2.6, 0],
  }; // prettier-ignore
  // … and how much further from the border than its smallest radius its middle keeps (m, 0.25 where nothing is said): a wall on the border itself is the neighbour's business as well
  const RAND = { trockenmauer: 0.95 };
  const BY = new Map(LISTE.map(e => [e.id, e])),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const WORT = {
    morgen: 'Hier scheint morgens die Sonne, {m} m von der Terrasse.',
    abend: 'Hier bleibt die Sonne am längsten, {m} m von der Terrasse.',
    sonne: 'Hier ist es am sonnigsten, {m} m von der Terrasse.',
    halb: 'Mal Sonne, mal Schatten, {m} m von der Terrasse.',
    schatten: 'Hier ist es schattig und kühl, {m} m von der Terrasse.',
    baum: 'Unter dem Baum, {m} m von der Terrasse.',
    wand: 'An der warmen Hauswand, {m} m von der Terrasse.',
    ruhig: 'Weit genug vom Haus und kaum einzusehen, {m} m von der Terrasse.',
    offen: 'Freier Himmel, viel Platz, {m} m von der Terrasse.',
  };
  // how much a place (k: its cell, m: its middle) is what a corner looks for: 0 … 1
  function wert(E, L, k, m, dT) {
    const so = L.sonne[k],
      d = dT ? dT[k] : L.dH[k];
    const s = {
      morgen: () => clamp(L.morgen[k] / 3.5, 0, 1),
      abend: () => clamp(L.abend[k] / 3, 0, 1),
      sonne: () => clamp((so - 3) / 9, 0, 1),
      halb: () => glocke(so, 7, 3.5),
      schatten: () => clamp(1 - so / 9, 0, 1),
      baum: () => (L.site.trees || []).reduce((b, t) => Math.max(b, glocke(weit(L.R.lok(t[0], t[1]), m), 1.8, 1.6) * clamp(t[2] / 2.4, 0.3, 1)), 0), // prettier-ignore
      wand: () => glocke(L.dH[k], E.r[0] * 0.6, 1.6),
      ruhig: () => 0.6 * (1 - L.schau[k]) + 0.4 * clamp(L.dG[k] / 6, 0, 1),
      offen: () => clamp(L.dG[k] / 8, 0, 1) * (L.krone[k] ? 0.4 : 1),
    }[E.sucht]();
    if ((E.sucht === 'baum' && s < 0.35) || (E.sucht === 'wand' && s < 0.3)) return 0;
    if (E.feuer && (L.dH[k] < 5 || L.krone[k])) return 0;
    if (E.wasser && L.krone[k]) return 0;
    return 0.62 * s + 0.38 * glocke(d, E.nah, Math.max(4, E.nah * 0.7)) - 0.25 * (L.laut ? L.laut[k] : 0) - (E.insel || E.wasser ? 0 : 0.3 * (L.nass ? L.nass[k] : 0) + (L.steht ? L.steht[k] : 0)) + (E.wasser && L.nass ? 1.2 * L.nass[k] : 0); // prettier-ignore
  }
  function passend(D, n = 8) {
    const { L, art, flaechen } = D,
      R = L.R,
      m = new Uint8Array(R.n),
      da = new Set((D.W.ecken || []).map(e => e.id)),
      aus = [];
    // room is where planting, meadow or orchard lies; of the lawn only what a big one can spare
    for (let k = 0; k < R.n; k++) {
      const a = art[k] ? flaechen[art[k] - 1].art : D.rest[k] ? 'rest' : '';
      m[k] = ['rest', 'wiese', 'obst', 'hain', 'beet'].includes(a) && D.garten[k] && !L.stamm[k] ? 0 : 1;
    }
    // (between a corner and a house there is room for a way, unless it is the wall it looks for: entwurf_plan.js ecke)
    const wand = R.weite(m),
      rand = R.weite(m.map((v, k) => (v || L.dH[k] < 1.5 ? 1 : 0)));
    for (const E of LISTE) {
      if (da.has(E.id)) continue;
      const frei = E.sucht === 'wand' ? wand : rand;
      let best = null;
      for (let j = 1; j < R.nv; j += 2)
        for (let i = 1; i < R.nu; i += 2) {
          const k = j * R.nu + i;
          if (frei[k] < E.r[0] * 0.8 || L.dG[k] < E.r[0] * 0.7) continue;
          const p = R.ort(k),
            g = frei[k] > E.r[1] * 0.95 ? 1 : 0,
            w = wert(E, L, k, p, D.dT) * (0.8 + 0.2 * clamp(frei[k] / E.r[g], 0, 1));
          if (w > 0.42 && (!best || w > best.wert)) best = { E, m: p, g, wert: w, k };
        }
      if (best) aus.push({ ...best, ort: R.welt(...best.m).map(v => Math.round(v * 10) / 10), satz: ENTWORTE.T(WORT[E.sucht], { m: Math.round(D.dT[best.k]) }) }); // prettier-ignore
    }
    return aus.sort((a, b) => b.wert - a.wert).slice(0, n);
  }
  // which of them a template brings (K.ecken: [[id, from how many square metres of garden]]), the first is what the garden is about
  const vonVorlage = (K, L, W) =>
    (K.ecken || [])
      .filter(([id, ab], i) => {
        const E = BY.get(id);
        return E && L.typ.garten >= ab && !(E.wasser && W.kinder) && i < 1 + L.typ.garten / 220;
      })
      .map(([id], i) => ({ id, haupt: !i }));
  // … and on which one sits: then it is the second place of the garden
  const sitzt = E => /^(tisch|ruhe|feuer)$/.test(E.gruppe) || /^(kraeuterspirale|trockenmauer|teich)$/.test(E.id);
  const fuer = (id, m, g) => {
    const E = BY.get(id);
    return E ? { ...E, m: m || null, g, sitz: sitzt(E) } : null;
  };
  // what a corner brings along needs no room of its own beside it
  const BRINGT = { feuerplatz: 'feuer', grillabend: 'feuer', teich: 'wasser', kinderecke: 'spiel' };
  // a ready-made corner whose front is known (f.ort, f.az): the outline of its water on the site, and what stands in it (entwurf_eckbild.js, drawn from the things themselves)
  function bild(f) {
    const E = ENTECKBILD[f.ecke] && ENTECKBILD[f.ecke][f.g || 0];
    if (!E || f.az === undefined) return null;
    const a = (f.az * Math.PI) / 180,
      [c, s] = [Math.sin(a), Math.cos(a)],
      welt = (x, y) => [f.ort[0] + x * c - y * s, f.ort[1] + x * s + y * c],
      w = E.teile.find(t => t[0] === '#7db7d8'),
      wasser = w ? w.slice(1).flatMap((v, i, P) => (i % 2 ? [] : [welt(v, P[i + 1])])) : null;
    return {
      wasser,
      fest: E.teile
        .filter(t => t.length === 6)
        .map(t => {
          const q = (t[5] * Math.PI) / 180;
          return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [(i * t[3]) / 2, (j * t[4]) / 2]).map(([x, y]) => welt(t[1] + x * Math.cos(q) + y * Math.sin(q), t[2] - x * Math.sin(q) + y * Math.cos(q))); // prettier-ignore
        }),
    };
  }
  return { EBEN, RAND, LISTE, BRINGT, bild, finde: id => BY.get(id) || null, passend, fuer, vonVorlage, wert, WORT };
})();

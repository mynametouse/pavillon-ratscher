// ===================== echt-bauen umbau: what an opening in an existing wall takes, and how it is made (GBHWERK, pure) =====================
// Falko, 22.12.2026: „… muss es mir als Laien helfen, realistisch zu planen … Stück für Stück gut dokumentiert“. For the changes of
// gbau/gb_huelle_rein.js at the walls of a building of today:
//   GBHWERK.rat(W, e, grenze)     what a carpenter says about one opening: [{ text, warn? }] – what rests on the wall, the header, what to
//                                 ask before, glass near the floor, the boundary (law only as a hint)
//   GBHWERK.bedarf(L, c, H)       what a building's change takes: { zeilen: [{ teil, bez, menge, einheit, eur }], eur, std, text } – L: its
//                                 walls, H: how it is built { lage: the lining inside, schalung }
//   GBHWERK.was(L, c)             the change in words: „Fenster im Süden neu, Tür im Westen zu“
// Prices as gbau/gb_liste.js (rough guide values of 2026, material only), hours for two people with hand tools – both assumed.
import { GBHREIN } from './gb_huelle_rein.js';
export const GBHWERK = (() => {
  const R = GBHREIN,
    de = (v, n = 2) => (+v).toFixed(n).replace('.', ','),
    r2 = v => Math.round(v * 100) / 100;
  const RICHT = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
  const seite = W => (W.n ? RICHT[Math.round(((Math.atan2(W.n[0], W.n[1]) * 180) / Math.PI + 360) / 45) % 8] : W.id);
  const mass = q => `${q.b} × ${q.h} cm`;
  function rat(W, e, grenze) {
    const out = [],
      st = R.sturz(W, e.b),
      tuer = R.istTuer(e.art);
    if (!e.neu) return out;
    const was = tuer ? 'die Tür' : 'das Fenster';
    if (W.traegt === 'sparren')
      out.push({
        text: `Auf dieser Wand liegen die Sparren: erst innen abstützen, dann öffnen. Über ${was} kommt ein Sturz ${mass(st)}, an jede Seite ein Stiel.`,
      });
    else if (W.traegt === 'first')
      out.push({
        text: `Im Giebel trägt die Mitte den First. Über ${was} kommt ein Sturz ${mass(st)}, an jede Seite ein Stiel.`,
      });
    else
      out.push({
        text: `Diese Wand trägt kein Dach, sie steift nur aus: ein Riegel ${mass(st)} über ${tuer ? 'der Tür' : 'dem Fenster'} und an jeder Seite ein Stiel genügen.`,
      });
    if (W.traegt === 'first' && Number.isFinite(W.first) && Math.abs(e.a - W.first) < e.b / 2 + 0.2)
      out.push({
        warn: true,
        text: 'Genau hier steht im Giebel oft der Pfosten unter dem First. Von innen nachsehen – und vorher einen Zimmermann fragen.',
      });
    else if (W.traegt && (e.b > 1.25 || st.frage))
      out.push({ warn: true, text: 'So breit in einer tragenden Wand: vorher einen Zimmermann oder Statiker fragen.' });
    if (!tuer && e.s - W.zf < 0.5) out.push({ text: 'Glas bis zum Boden: hier Sicherheitsglas nehmen.' });
    if (grenze < 2.5)
      out.push({
        text: `Die Grundstücksgrenze ist hier nur etwa ${de(grenze, 1)} m entfernt: ${tuer ? 'neue Türen' : 'neue Fenster'} dorthin können die Zustimmung des Nachbarn brauchen oder nicht erlaubt sein – vorher bei der Bauaufsicht fragen.`,
      });
    return out;
  }
  // ---- what it takes ----
  const PREIS = { holz_m3: 560, fassade_m2: 26, innen_m2: 15, fenster: 110, fenster_m2: 110, tuer: 260 };
  function bedarf(L, c, H = {}) {
    const Z = [],
      dazu = (teil, bez, menge, einheit, eur) => {
        const q = Z.find(z => z.teil === teil && z.bez === bez && z.einheit === einheit);
        if (q) {
          q.menge = r2(q.menge + menge);
          q.eur += eur;
        } else Z.push({ teil, bez, menge: r2(menge), einheit, eur });
      },
      holz = (bez, q, len, n = 1) =>
        dazu('Holz', `${bez} ${q[0]} × ${q[1]} cm`, len * n, 'm', ((q[0] * q[1]) / 1e4) * len * n * PREIS.holz_m3);
    let std = 0;
    for (const e of (c && c.neu) || []) {
      const W = L.find(q => q.id === e.w);
      if (!W) continue;
      const tuer = R.istTuer(e.art),
        st = R.sturz(W, e.b),
        hoch = R.oben(W, e.a - e.b / 2, e.a + e.b / 2) - W.zb,
        licht = e.h - (tuer ? W.zf : e.s),
        um = 2 * (e.b + licht);
      holz('Stiele', [6, 6], r2(hoch), 2);
      holz('Sturz', [st.b, st.h], r2(e.b + 0.2));
      if (!tuer) holz('Riegel unter dem Fenster', [6, 6], r2(e.b + 0.12));
      if (e.art === 'fenster')
        e.von
          ? dazu('Fenster', 'das alte Fenster wieder einsetzen', 1, 'Stück', 0)
          : dazu(
              'Fenster',
              `Fenster ${de(e.b)} × ${de(licht)} m`,
              1,
              'Stück',
              PREIS.fenster + PREIS.fenster_m2 * e.b * licht
            );
      else if (e.art !== 'durch')
        e.von
          ? dazu('Tür', 'die alte Tür wieder einhängen', 1, 'Stück', 0)
          : dazu('Tür', `Tür ${de(e.b)} × ${de(licht)} m mit Bändern und Schloss`, 1, 'Stück', PREIS.tuer);
      dazu('Bretter', tuer ? 'Futter und Bekleidung' : 'Bekleidung und Fensterbänke', um + 0.4, 'm', 4 * (um + 0.4));
      dazu('Dichtung', 'Kompriband und Tropfblech', um, 'm', 3 * um);
      dazu('Kleinteile', 'Schrauben 5 × 80 und 6 × 120', tuer ? 40 : 30, 'Stück', 8);
      if (e.art === 'tuer') dazu('Steine', 'Trittplatte vor der Tür, Schotter', 1, 'Stück', 45);
      std += tuer ? (e.art === 'durch' ? 8 : 12) : 9;
    }
    for (const id of (c && c.zu) || []) {
      const W = L.find(q => q.ops.some(o => o.id === id)),
        o = W && W.ops.find(q => q.id === id);
      if (!o) continue;
      const b = o.a1 - o.a0,
        ho = o.h - o.s,
        m2 = b * ho;
      holz('Riegel im Gefach', [6, 6], r2(b), Math.max(2, Math.round(ho / 0.6) + 1));
      dazu('Bretter', 'Schalung außen', 1.1 * m2, 'm²', 1.1 * m2 * PREIS.fassade_m2);
      if (H.innen) dazu('Bretter', 'Verkleidung innen', 1.1 * m2, 'm²', 1.1 * m2 * PREIS.innen_m2);
      dazu('Dichtung', 'Windpapier und Dämmung für das Feld', m2, 'm²', 12 * m2);
      std += o.art === 'tuer' ? 6 : 4;
    }
    // an overhang cut back: a new fascia board and drip edge along the new line
    for (const [k, v] of Object.entries((c && c.dach) || {})) {
      const W = L.find(q => q.id === k),
        l = W ? R.laenge(W) + 0.8 : 0;
      if (!l || !(v >= 0)) continue;
      dazu('Bretter', 'Traufbrett, gestrichen', l, 'm', 7 * l);
      dazu('Dichtung', 'Traufblech und Kaltkleber', l, 'm', 9 * l);
      std += Math.round(2 + 1.5 * l);
    }
    const eur = Z.reduce((s, z) => s + z.eur, 0);
    return { zeilen: Z, eur: Math.round(eur / 5) * 5, std };
  }
  // the change in words
  function was(L, c) {
    const out = [],
      w = id => L.find(q => q.id === id),
      vonZu = new Set(((c && c.neu) || []).map(e => e.von).filter(Boolean));
    for (const e of (c && c.neu) || [])
      out.push(
        `${R.name(e)} im ${seite(w(e.w))}en${e.von ? ' versetzt oder geändert' : ' neu'}`.replace(
          'im Norden',
          'im Norden'
        )
      );
    for (const id of (c && c.zu) || []) {
      if (vonZu.has(id)) continue;
      const W = L.find(q => q.ops.some(o => o.id === id));
      out.push(`${W.ops.find(o => o.id === id).art === 'tuer' ? 'Tür' : 'Fenster'} im ${seite(W)}en geschlossen`);
    }
    for (const [k, v] of Object.entries((c && c.dach) || {}))
      if (w(k)) out.push(`Dachüberstand im ${seite(w(k))}en auf ${de(v * 100, 0)} cm gekürzt`);
    return out.join(', ');
  }
  return { rat, bedarf, was, seite };
})();
if (typeof window !== 'undefined') window.GBHWERK = GBHWERK;

// ===================== entwurf 7: how good is a design? (ENTGUETE, pure) =====================
// The checklist of the skill (.claude/skills/gartenentwurf/referenz/pruefung.md) as numbers, so that a design can be compared with another one, and a change with what was there before.
//   ENTGUETE.miss(D)   → { punkte 0 … 100, teile: [{ id, name, wert 0 … 1, gewicht, satz }], maengel: [satz], zahlen: { … } }
//     D: a design, planted or not (ENTPLAN.entwirf, ENTPFLANZ.pflanze)
import { GBFORM } from '../gbau/gb_form.js';
export const ENTGUETE = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    pz = v => Math.round(v * 100),
    glocke = (x, a, b, w) => (x < a ? Math.exp(-(((a - x) / w) ** 2)) : x > b ? Math.exp(-(((x - b) / w) ** 2)) : 1);
  // hours of work a square metre (a hedge: a metre) asks for in a year – estimated, for comparing designs, not for planning a Saturday
  const STUNDEN = { rasen: 0.28, wiese: 0.06, obst: 0.12, hain: 0.05, beet: 0.3, gehoelz: 0.08, kueche: 1.1, wasser: 0.25, weg: 0.04, terrasse: 0.05, platz: 0.05, spiel: 0.08, hof: 0.03, hecke: 0.12 }; // prettier-ignore
  function miss(D) {
    const { L, art, flaechen, raum, W } = D,
      R = L.R,
      q2 = R.q * R.q,
      T = [],
      M = [],
      teil = (id, name, gewicht, wert, satz) => T.push({ id, name, gewicht, wert: clamp(wert, 0, 1), satz }),
      m2 = {},
      maske = f => {
        const m = new Uint8Array(R.n);
        for (let k = 0; k < R.n; k++) m[k] = f(k) ? 1 : 0;
        return m;
      };
    let innen = 0,
      ohne = 0,
      garten = 0;
    for (let k = 0; k < R.n; k++) {
      if (!L.innen[k] || L.bau[k] || L.wasser[k]) continue;
      innen++;
      if (D.garten[k]) garten++;
      const a = art[k] ? flaechen[art[k] - 1].art : D.rest[k] ? 'rest' : '';
      if (!a) ohne++;
      else m2[a] = (m2[a] || 0) + q2;
    }
    garten *= q2;
    innen *= q2;
    // 1 the whole plot is used, nothing left lying
    teil('ganz', 'Das ganze Grundstück', 14, 1 - (ohne * q2) / innen / 0.03, `${pz(1 - (ohne * q2) / innen)} Prozent der Fläche haben eine Aufgabe.`); // prettier-ignore
    if ((ohne * q2) / innen > 0.02) M.push('Es bleibt Fläche ohne Aufgabe liegen.');
    // 2 an open middle in a clear form
    const offen = (m2.rasen || 0) + (raum.mitte && raum.mitte.art === 'wiese' ? raum.mitte.m2 : 0),
      anteil = offen / garten,
      dM = raum.mitte ? R.weite(maske(k => !(art[k] === raum.mitte.nr))) : null,
      rM = dM ? dM.reduce((a, b) => Math.max(a, b), 0) : 0,
      klar = raum.mitte ? clamp((Math.PI * rM * rM) / raum.mitte.m2 / 0.55, 0, 1) : 0,
      klein = garten < 110;
    teil('mitte', 'Offene Mitte', 13, raum.mitte ? 0.55 * glocke(anteil, klein ? 0.12 : 0.17, 0.5, 0.12) + 0.45 * klar : klein ? 0.6 : 0.1, raum.mitte ? `Eine offene Fläche von ${Math.round(raum.mitte.m2)} m², ${pz(anteil)} Prozent des Gartens.` : 'Keine offene Mitte, nur Wege und Beete.'); // prettier-ignore
    if (!raum.mitte && !klein) M.push('Eine offene Mitte fehlt.');
    // 3 mass and void: planting between a quarter and a half
    let rest = 0;
    for (let k = 0; k < R.n; k++) if (D.rest[k] && D.garten[k]) rest++;
    const gruen = ((rest * q2) + (m2.beet || 0)) / garten; // prettier-ignore
    teil('masse', 'Pflanzung und Freiraum', 10, glocke(gruen, 0.22, W.pflege > 2 ? 0.5 : 0.44, 0.14), `${pz(gruen)} Prozent sind bepflanzt, der Rest ist zum Gehen, Sitzen und Schauen.`); // prettier-ignore
    if (gruen > 0.62) M.push(`${pz(gruen)} Prozent Bepflanzung sind viel Arbeit.`);
    // 4 the terrace is big enough, 5 a second place in the evening sun
    const te = D.terrasse,
      tief = Math.min(D.tb.v1 - D.tb.v0, D.tb.u1 - D.tb.u0);
    teil('terrasse', 'Terrasse', 8, 0.6 * clamp(te.m2 / Math.min(18, garten * 0.2), 0, 1) + 0.4 * clamp((tief - 2) / 1.2, 0, 1), `${Math.round(te.m2)} m² an der Tür.`); // prettier-ignore
    if (tief < 2.4) M.push('Die Terrasse ist zu schmal, um hinter einem Stuhl vorbeizugehen.');
    const z = raum.ziel || raum.haeuschen || raum.feuer,
      abend = z ? feldM(L.abend, z.m) : 0,
      fern = z ? feldM(D.dT, z.m) / D.tief : 0;
    function feldM(F, m) {
      const k = R.zelle(m[0], m[1]);
      return k < 0 ? 0 : F[k];
    }
    teil('ziel', 'Ein Ziel im Garten', 11, z ? 0.35 + 0.35 * clamp(abend / 2.2, 0, 1) + 0.3 * clamp(fern / 0.6, 0, 1) : klein ? 0.2 : 0, z ? `Ein zweiter Platz, ${Math.round(feldM(D.dT, z.m))} m von der Terrasse, abends mit ${abend.toFixed(1).replace('.', ',')} Stunden Sonne.` : 'Kein Platz, zu dem man geht.'); // prettier-ignore
    if (!z && !klein) M.push('Es gibt keinen zweiten Sitzplatz.');
    // 6 every room can be reached, and the ways are not longer than they need to be
    const begehbar = maske(k => {
        if (!L.innen[k] || L.bau[k]) return false;
        const a = art[k] && flaechen[art[k] - 1].art;
        return a && a !== 'wasser' && a !== 'beet';
      }),
      // (a hand's breadth between a way and a place is a step, no gap)
      bis = R.weite(begehbar),
      C = R.teile(maske(k => L.innen[k] && !L.bau[k] && !L.wasser[k] && bis[k] < 0.32)),
      bei = m => {
        let b = -1,
          d = 1.4;
        for (let u = -1.4; u <= 1.4; u += R.q) for (let v = -1.4; v <= 1.4; v += R.q) {
          const k = R.zelle(m[0] + u, m[1] + v),
            e = Math.hypot(u, v);
          if (k >= 0 && C.nr[k] >= 0 && e < d) {
            d = e;
            b = C.nr[k];
          }
        } // prettier-ignore
        return b;
      },
      von = bei([(D.tb.u0 + D.tb.u1) / 2, (D.tb.v0 + D.tb.v1) / 2]),
      orte = Object.values(raum).filter(
        f => f && f.m && !['beet', 'wasser'].includes(f.art) && f.id !== 'vornMitte' && f.id !== 'stell'
      ),
      zu = orte.filter(f => bei(f.m) !== von),
      wegM2 = m2.weg || 0;
    teil('wege', 'Wege', 11, 0.7 * (orte.length ? 1 - zu.length / orte.length : 1) + 0.3 * glocke(wegM2 / garten, 0.02, 0.13, 0.06), zu.length ? `Ohne Weg: ${zu.map(f => f.name).join(', ')}.` : 'Alles ist trockenen Fußes zu erreichen.'); // prettier-ignore
    for (const f of zu) if (f.m2 > 8 && !/^fuell/.test(f.id)) M.push(`Zum Platz „${f.name}“ führt kein Weg.`);
    // 7 sun where sun is needed
    const S = [];
    if (raum.kueche) S.push(clamp((feldM(L.sonne, raum.kueche.m) - 3.5) / 4, 0, 1));
    if (raum.ziel) S.push(clamp(abend / 1.8, 0, 1));
    if (raum.hof) S.push(1 - 0.5 * clamp((feldM(L.sonne, raum.hof.m) - 6) / 6, 0, 1));
    teil('sonne', 'Sonne am richtigen Platz', 9, S.length ? S.reduce((a, b) => a + b, 0) / S.length : 0.7, raum.kueche ? `Gemüse mit ${Math.round(feldM(L.sonne, raum.kueche.m))} Stunden Sonne im Mai.` : 'Nichts steht dort, wo es Sonne bräuchte und keine hat.'); // prettier-ignore
    if (raum.kueche && feldM(L.sonne, raum.kueche.m) < 5) M.push('Der Küchengarten hat zu wenig Sonne.');
    // 8 calm: few big pieces, not many small ones
    const stuecke = flaechen.filter(
        f =>
          ['rasen', 'wiese', 'obst', 'hain'].includes(f.art) && f.id !== 'vornMitte' && !f.frei && D.garten[mitteK(f)]
      ),
      kleine = stuecke.filter(f => f.m2 < Math.max(9, garten * 0.018) && f.id !== 'mitte').length,
      soll = 2 + garten / 260;
    function mitteK(f) {
      const p = f.m || (f.P ? R.lok(...GBFORM.mitte(f.P)) : [0, 0]),
        k = R.zelle(p[0], p[1]);
      return k < 0 ? 0 : k;
    }
    teil('ruhe', 'Ruhe', 9, glocke(stuecke.length, 0, soll + 1, 2.5) - 0.12 * kleine, stuecke.length ? `${stuecke.length} ${stuecke.length === 1 ? 'offene Fläche' : 'offene Flächen'}, keine zerstückelt.` : 'Keine Rasenfläche.'); // prettier-ignore
    // 9 the frame: planting or hedge along the border of the garden
    let rand = 0,
      randG = 0;
    for (let k = 0; k < R.n; k++)
      if (L.innen[k] && L.dG[k] <= R.q * 1.1 && !L.bau[k] && D.garten[k]) {
        rand++;
        if (D.rest[k] || (art[k] && ['wiese', 'obst', 'hain', 'beet'].includes(flaechen[art[k] - 1].art))) randG++;
      }
    teil(
      'rahmen',
      'Grüner Rahmen',
      7,
      rand ? randG / rand / 0.85 : 1,
      `${pz(rand ? randG / rand : 1)} Prozent der Grenze sind eingewachsen.`
    );
    // 10 rain can sink in
    const hart = ['terrasse', 'platz', 'weg', 'bestand', 'hof', 'stell'].reduce((s, a) => s + (m2[a] || 0), 0) / innen;
    teil('regen', 'Regen kann versickern', 4, glocke(hart, 0, 0.27, 0.1), `${pz(hart)} Prozent sind befestigt.`);
    // 11 the wish list
    const will = [['gemuese', 'kueche'], ['spiel', 'spiel'], ['wasser', 'wasser'], ['haus', 'haeuschen'], ['feuer', 'feuer']].filter(([w]) => W.fest && W.fest[w]), // prettier-ignore
      fehlt = will.filter(([w, r]) => !raum[r] && !(w === 'wasser' && (L.site.reserve || []).length) && !(w === 'feuer' && raum.ziel && raum.ziel.feuerschale)); // prettier-ignore
    if (will.length) {
      teil('wunsch', 'Deine Wünsche', 14, 1 - fehlt.length / will.length, fehlt.length ? `Nicht untergebracht: ${fehlt.map(([w]) => ({ gemuese: 'Gemüse', spiel: 'Spielplatz', wasser: 'Teich', haus: 'Gartenhaus', feuer: 'Feuerplatz' })[w]).join(', ')}.` : 'Alles dabei, was du dir gewünscht hast.'); // prettier-ignore
      for (const [w] of fehlt) M.push(`${{ gemuese: 'Gemüse', spiel: 'Der Spielplatz', wasser: 'Der Teich', haus: 'Das Gartenhaus', feuer: 'Der Feuerplatz' }[w]} hat hier keinen guten Platz gefunden.`); // prettier-ignore
    }
    // the hours of a year
    let h = 0;
    for (const [a, v] of Object.entries(m2)) if (a !== 'rest' && a !== 'bestand') h += v * (STUNDEN[a] || 0);
    if (D.beete && D.beete.length) {
      for (const b of D.beete) h += b.m2 * STUNDEN[b.art];
      for (const c of D.hecken || [])
        h += laenge(c.dicht || c.L) * STUNDEN.hecke * (c.art === 'schnitt' || c.art === 'buchs' ? 1.4 : 0.5);
    } else h += (m2.rest || 0) * 0.2;
    // 12 no more work than somebody has time for: hours a week in the season (April to October, thirty weeks)
    const woche = h / 30,
      zeit = [1.6, 3.4, 8][clamp(W.pflege || 2, 1, 3) - 1] * clamp(garten / 450, 0.7, 2.6);
    teil('arbeit', 'Arbeit', 8, glocke(woche, 0, zeit, zeit * 0.6), `Geschätzt ${woche < 1.75 ? 'eine Stunde' : Math.round(woche) + ' Stunden'} in der Woche von April bis Oktober.`); // prettier-ignore
    const G = T.reduce((s, t) => s + t.gewicht, 0),
      punkte = Math.round((100 * T.reduce((s, t) => s + t.gewicht * t.wert, 0)) / G) - Math.min(12, M.length * 3);
    return {
      punkte: clamp(punkte, 0, 100),
      teile: T,
      maengel: M,
      zahlen: { garten: Math.round(garten), offen: Math.round(offen), gruen: Math.round(gruen * garten), befestigt: Math.round(hart * innen), stundenJahr: Math.round(h / 5) * 5, stundenWoche: Math.max(0.5, Math.round((h / 30) * 2) / 2), m2 }, // prettier-ignore
    };
  }
  const laenge = L => L.slice(1).reduce((s, p, i) => s + weit(p, L[i]), 0);
  return { miss, STUNDEN };
})();

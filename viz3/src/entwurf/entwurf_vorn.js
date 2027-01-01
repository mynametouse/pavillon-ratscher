// ===================== entwurf 4v: the garden before the front door (ENTVORN, pure) =====================
// A front garden is no small back garden: one crosses it every day, in the dark, in the rain, with shopping, with a bin. So the way comes first and goes up to the door, then the bins and the
// bicycles get their place at the gate, and all that is left is one planting with one small tree. (.claude/skills/gartenentwurf/referenz/teile.md „Vorgarten“)
//   ENTVORN.nur(L)      is the whole plot nothing but that? A few metres between a street and a front door, whether the house belongs to the plot or stands right behind its border
//   ENTVORN.lege(Z, o)  → { platz: the place before the door (area), weiter() }, or null where there is no room or no door known. First what has to be there: place, way, bins, bicycles;
//                         weiter() then lays what grows and stands beside it – after the way round the house, so that nothing stands on that
//     Z: the tools of ENTZEICHNER.an   o: { nur } the place before the door is the terrace of this plot
import { GBFORM } from '../gbau/gb_form.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTVORN = (() => {
  const r2 = v => Math.round(v * 100) / 100,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r1 = v => Math.round(v * 10) / 10,
    T = ENTWORTE.T;
  // what each garden is like before the door. raum: what its larger side becomes where that is wide enough (RAUM below), neben: bins and bicycles on one side of the way. belag: way and place (ton, verband: of pavers and bricks); breit: the way; rand: what stands at the street; sitz: at the door; baum: which; eigen: what it is known by
  const ART = {
    waldgarten: { belag: 'platten', rand: 'beeren', sitz: 'stamm', baum: ['quitte', 'felsenbirne', 'mirabelle'], pflanz: ['essbar', 'falter'], eigen: 'naschen', raum: { art: 'bank', belag: 'splitt', weg: 'mulch', ding: 'stammbank', lage: 'mitte', name: 'Bank unterm Obstbaum', grund: 'Ein halber Stamm unter dem Obstbaum: Im Mai sitzt man in den Blüten, im Herbst fällt einem das Obst vor die Füße.' } }, // prettier-ignore
    naturgarten: { belag: 'platten', rand: 'offen', sitz: 'stamm', baum: ['felsenbirne', 'kornelkirsche', 'mispel'], pflanz: ['falter', 'praerie'], eigen: 'tiere', weich: true, raum: { art: 'bank', belag: 'kies', weg: 'tritt', ding: 'stammbank', lage: 'schwung', name: 'Bank am Insektenhaus', grund: 'Neben dem Insektenhaus steht ein halber Stamm. Wer still sitzt, sieht von März bis Oktober Wildbienen ein und aus fliegen.' } }, // prettier-ignore
    familiengarten: { belag: 'pflaster', ton: 'grau', breit: 1.5, rand: 'zaun', sitz: 'bank', baum: ['felsenbirne', 'mispel'], pflanz: ['bauern', 'falter'], eigen: 'kinder' }, // prettier-ignore
    abendgarten: { belag: 'pflaster', ton: 'anthrazit', rand: 'wolke', sitz: 'bank', baum: ['zierapfel', 'felsenbirne', 'flieder'], pflanz: ['weiss', 'graeser'], eigen: 'licht' }, // prettier-ignore
    selbstversorger: { belag: 'klinker', ton: 'rot', verband: 'reihe', rand: 'beeren', sitz: '', baum: ['mirabelle', 'quitte', 'zwetsche-jojo'], pflanz: ['essbar', 'bauern'], eigen: 'hochbeet', raum: { art: 'beete' } }, // prettier-ignore
    bauerngarten: { belag: 'klinker', ton: 'rot', rand: 'latten', sitz: 'bank', baum: ['quitte', 'zierapfel', 'mirabelle'], pflanz: ['bauern', 'rosen'], eigen: 'buchs', raum: { art: 'kreuz' } }, // prettier-ignore
    rosengarten: { belag: 'pflaster', ton: 'sand', verband: 'fisch', rand: 'offen', sitz: 'bank', baum: ['zierapfel', 'quitte', 'flieder'], pflanz: ['rosen', 'stauden'], eigen: 'rosenbogen', raum: { art: 'bank', belag: 'kies', weg: 'pflaster', ding: 'bogen', name: 'Rosenlaube', grund: 'Die Bank steht unter einem Bogen voller Rosen, am Ende eines schmalen Wegs mit Lavendel: im Juni der schönste Platz im Haus.' } }, // prettier-ignore
    wassergarten: { belag: 'platten', rand: 'offen', sitz: 'bank', baum: ['felsenbirne', 'faecherahorn'], pflanz: ['graeser', 'falter'], eigen: 'quelle', raum: { art: 'bank', belag: 'splitt', weg: 'platten', ding: 'steinbank', lage: 'wand', name: 'Bank am Quellstein', grund: 'Eine Bank aus Stein, zwei Schritte vom Wasser: Man hört es, und die Straße hört man nicht mehr.' } }, // prettier-ignore
    tafelgarten: { belag: 'pflaster', ton: 'sand', rand: 'hecke', sitz: 'bistro', baum: ['felsenbirne', 'mispel'], pflanz: ['bauern', 'kraeuter'], eigen: 'kraeuter', raum: { art: 'kies', belag: 'splitt', tisch: 'tafel', name: 'Tisch unterm Baum', grund: 'Der lange Tisch steht vor dem Haus: Wer vorbeikommt, bleibt stehen, und wer stehen bleibt, bekommt einen Kaffee.' } }, // prettier-ignore
    haengematte: { belag: 'pflaster', ton: 'grau', verband: 'fisch', rand: 'offen', sitz: 'sessel', baum: ['felsenbirne', 'kornelkirsche'], pflanz: ['graeser', 'praerie'], eigen: '', weich: true, raum: { art: 'bank', belag: 'splitt', weg: 'tritt', ding: 'haengesessel', lage: 'nah', name: 'Hängesessel im hohen Gras', grund: 'Für eine Hängematte ist es hier zu eng, für einen Hängesessel nicht: Rundum steht das Gras höher, als man sitzt.' } }, // prettier-ignore
    modern: { belag: 'pflaster', ton: 'anthrazit', breit: 1.5, rand: 'offen', sitz: '', baum: ['felsenbirne', 'faecherahorn'], pflanz: ['graeser', 'graeser'], eigen: 'bloecke', neben: true }, // prettier-ignore
    landhaus: { belag: 'klinker', ton: 'braun', rand: 'latten', sitz: 'bank', baum: ['zierapfel', 'flieder', 'quitte'], pflanz: ['stauden', 'rosen'], eigen: 'hortensie', weich: true, raum: { art: 'bank', belag: 'kies', weg: 'kies', ding: 'sz-gartenbank', lage: 'wand', name: 'Bank hinter den Blumen', grund: 'Vom Weg aus ahnt man die Bank nur: Zwischen ihr und der Straße stehen zwei Meter Rosen und Rittersporn.' } }, // prettier-ignore
    mediterran: { belag: 'pflaster', ton: 'sand', rand: 'lavendel', sitz: 'bistro', baum: ['feige', 'quitte', 'mispel'], pflanz: ['steingarten', 'kraeuter'], eigen: 'toepfe', raum: { art: 'kies', belag: 'kies', tisch: 'bistro', name: 'Kiesplatz unterm Baum', grund: 'Ein kleiner Tisch auf hellem Kies, darüber ein lichter Baum: So sitzt man in jedem Dorf im Süden vor dem Haus.' } }, // prettier-ignore
    japanisch: { belag: 'platten', rand: 'wolke', sitz: '', baum: ['faecherahorn', 'felsenbirne'], pflanz: ['graeser', 'schatten'], eigen: 'stein', raum: { art: 'veranda' } }, // prettier-ignore
    skandinavisch: { belag: 'pflaster', ton: 'grau', rand: 'offen', sitz: 'deck', baum: ['felsenbirne', 'kornelkirsche'], pflanz: ['graeser', 'praerie'], eigen: 'licht' }, // prettier-ignore
    kiesgarten: { belag: 'pflaster', ton: 'sand', verband: 'fisch', rand: 'offen', sitz: 'bank', baum: ['felsenbirne', 'mispel', 'zierapfel'], pflanz: ['praerie', 'steingarten'], eigen: 'steine', raum: { art: 'kies', belag: 'kies', tisch: 'bank', inseln: ['graeser', 'steingarten', 'praerie'], name: 'Kiesgarten', grund: 'Kies statt Rasen: Gräser und Blumen säen sich von selbst darin aus, und gegossen wird hier nach dem ersten Jahr nicht mehr.' } }, // prettier-ignore
    regengarten: { belag: 'pflaster', ton: 'grau', rand: 'offen', sitz: 'bank', baum: ['felsenbirne', 'salweide'], pflanz: ['falter', 'stauden'], eigen: 'regen', weich: true, raum: { art: 'bank', belag: 'splitt', weg: 'splitt', ding: 'sz-gartenbank', lage: 'wand', name: 'Bank an der Mulde', grund: 'Von hier sieht man bei jedem Regen zu, wie die Mulde sich füllt, und am nächsten Tag, wie sie wieder leer ist.' } }, // prettier-ignore
    gartenzimmer: { belag: 'klinker', ton: 'braun', verband: 'hochkant', rand: 'hecke', sitz: '', baum: ['felsenbirne', 'faecherahorn'], pflanz: ['stauden', 'graeser'], eigen: 'nische' }, // prettier-ignore
    hof: { belag: 'pflaster', ton: 'grau', verband: 'fisch', rand: 'offen', sitz: 'bank', baum: ['faecherahorn', 'felsenbirne'], pflanz: ['weiss', 'graeser'], eigen: 'kuebel', raum: { art: 'hof' } }, // prettier-ignore
  };
  // ---------------- is it one? ----------------
  // a house behind the border: the side of the plot it stands at, as [a, b] in the house grid, the one that lies farthest from the gate
  function wandSeite(L) {
    const bd = L.site.boundary,
      N = (L.site.neigh || []).filter(P => P.length > 2),
      R = L.R,
      drin = (P, x, y) => {
        let c = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; // prettier-ignore
        return c;
      };
    let best = null;
    bd.forEach((a, i) => {
      const b = bd[(i + 1) % bd.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 2.5) return;
      const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      let hat = 0;
      for (const t of [0.15, 0.3, 0.5, 0.7, 0.85])
        for (const s of [1, -1])
          if (N.some(P => [0.4, 0.9, 1.4].some(e => drin(P, a[0] + (b[0] - a[0]) * t + s * n[0] * e, a[1] + (b[1] - a[1]) * t + s * n[1] * e)))) hat++; // prettier-ignore
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        fern = L.gate ? Math.hypot(m[0] - L.gate[0], m[1] - L.gate[1]) : 0,
        x = hat * l + fern;
      if (hat > 2 && fern > 1.5 && (!best || x > best.x)) best = { x, a: R.lok(a[0], a[1]), b: R.lok(b[0], b[1]) };
    });
    return best;
  }
  function nur(L) {
    const t = L.typ;
    if (!L.gate || t.garten > 80 || L.vorn || L.terrasse) return false;
    if ((L.site.kleingarten || null) !== null) return false;
    if (L.haus) {
      // (the only way out of the house is the front door, and the gate lies right before it)
      if (!L.tuer || L.tuer.art === 'terrasse' || L.tuer.ohne) return false;
      const g = L.R.lok(...L.gate);
      return g[1] > 1.2 && g[1] < 8.5 && Math.abs(g[0]) < 7;
    }
    const s = wandSeite(L);
    if (!s) return false;
    const g = L.R.lok(...L.gate),
      l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1,
      tief = Math.abs(((g[0] - s.a[0]) * (s.b[1] - s.a[1]) - (g[1] - s.a[1]) * (s.b[0] - s.a[0])) / l);
    return tief > 1.8 && tief < 8 && l < 16;
  }
  // ---------------- the frame: x along the wall of the house, y from the wall to the street ----------------
  function rahmen(Z, o) {
    const { L, R, art, flaechen } = Z,
      bd = L.site.boundary,
      haus = (L.site.buildings || []).map(b => b.foot),
      // (border and walls to the centimetre, the raster only for what lies there today)
      drin = (u, v) => {
        const p = R.welt(u, v);
        return GBFORM.drin(bd, p[0], p[1]) && !haus.some(P => GBFORM.drin(P, p[0], p[1]));
      },
      gut = (u, v) => {
        const k = R.zelle(u, v);
        if (!drin(u, v)) return false;
        // (a cell on the border counts as outside, though most of it may belong to the garden)
        if (k < 0 || !L.innen[k] || L.bau[k]) return true;
        return !L.wasser[k] && !L.hart[k] && !(art[k] && flaechen[art[k] - 1].bestand) && (o.nur || L.gebiet[k] === L.vorn); // prettier-ignore
      };
    let e0, a, geraten;
    if (o.nur && !L.haus) {
      const s = wandSeite(L);
      if (!s) return null;
      const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]),
        u = [(s.b[0] - s.a[0]) / l, (s.b[1] - s.a[1]) / l],
        g = R.lok(...L.gate),
        // (the house next door is the house itself, for whoever plans nothing but the front garden: where its door is known, everything leads there, else straight up from the gate)
        tueren = (L.site.nachbartueren || []).map(q => {
          const p = R.lok(q.x, q.y),
            v = [p[0] - s.a[0], p[1] - s.a[1]];
          return { t: v[0] * u[0] + v[1] * u[1], quer: Math.abs(v[0] * u[1] - v[1] * u[0]) };
        }).filter(q => q.quer < 0.8 && q.t > 0.5 && q.t < l - 0.5), // prettier-ignore
        t0 = (g[0] - s.a[0]) * u[0] + (g[1] - s.a[1]) * u[1],
        tuer = tueren.sort((x, y) => Math.abs(x.t - t0) - Math.abs(y.t - t0))[0],
        t = tuer ? tuer.t : clamp(t0, 1, l - 1);
      e0 = [s.a[0] + u[0] * t, s.a[1] + u[1] * t];
      a = [-u[1], u[0]];
      if (!gut(e0[0] + a[0] * 0.8, e0[1] + a[1] * 0.8)) a = [u[1], -u[0]];
      geraten = !tuer;
    } else {
      const T0 = o.nur ? L.tuer : L.eingang;
      if (!T0) return null;
      e0 = R.lok(T0.x, T0.y);
      const e1 = R.lok(T0.ax ?? T0.x, T0.ay ?? T0.y),
        l = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
      if (l < 0.3) return null;
      a = [(e1[0] - e0[0]) / l, (e1[1] - e0[1]) / l];
      // (a door is a hand out of square on every measured plan: the frame lies in the grid of the house)
      if (Math.max(Math.abs(a[0]), Math.abs(a[1])) > 0.97) a = Math.abs(a[0]) > Math.abs(a[1]) ? [Math.sign(a[0]), 0] : [0, Math.sign(a[1])]; // prettier-ignore
    }
    const q = [a[1], -a[0]],
      lauf = x => {
        let y = 0.15;
        const g = t => gut(e0[0] + q[0] * x + a[0] * t, e0[1] + q[1] * x + a[1] * t);
        while (y < 9.5 && g(y)) y += 0.1;
        // (to the millimetre: two metres to one side and two to the other is all a small tree has before a house)
        for (let s = 0.1, n = 0; n < 7; n++) {
          s /= 2;
          y += g(y) ? s : -s;
        }
        return g(y) ? y : y - 0.002;
      },
      D0 = lauf(0);
    if (D0 < 1.9) return null;
    let [x0, x1, d] = [0, 0, D0];
    for (const s of [-1, 1]) {
      let x = 0;
      const tief = t => {
        const l = lauf(s * t);
        return l < 0.82 * D0 ? 0 : l;
      };
      while (x < 7.5 && tief(x + 0.1)) d = Math.min(d, tief((x += 0.1)));
      // (this way too to the centimetre: beside a way two metres wide a hut for the bins is a matter of a hand)
      for (let t = 0.05; t > 0.005; t /= 2) if (tief(x + t)) x += t;
      if (s < 0) x0 = -x;
      else x1 = x;
    }
    if (x1 - x0 < 3) return null;
    return { F: { o: [e0[0] + q[0] * x0, e0[1] + q[1] * x0], q, a, w: x1 - x0, d }, xd: -x0, geraten };
  }
  // ---------------- what lies where ----------------
  function lege(Z, o = {}) {
    const { L, R, K, W, art, flaechen } = Z,
      r = rahmen(Z, o);
    if (!r) return null;
    const z = ENTZEICHNER.an(Z, r.F),
      { w, d } = z,
      V = ART[K.id] || ART.landhaus,
      m2 = w * d,
      xd = r.xd,
      g0 = L.gate ? z.rein(R.lok(...L.gate)) : [xd, d],
      vorne = Math.abs(g0[1] - d) < 1.3, // the gate lies at the street before the house, not round the corner
      daneben = !o.nur && L.gate && (g0[0] < -0.6 || g0[0] > w + 0.6 || g0[1] < 0.3), // … or beside it, where the drive is: then the way comes from there, and ENTPLAN looks for it
      b = Math.max(W.stufenlos ? 1.4 : 0, m2 < 22 ? 1.2 : V.breit || 1.35),
      xg = clamp(g0[0], b / 2 + 0.05, w - b / 2 - 0.05),
      gerade = !vorne || Math.abs(xg - xd) < 0.45,
      // the place before the door: as deep as two people need who say goodbye
      // (where the door lies well beside the gate the place is the way along the wall as well, and as deep as a way)
      tief = d < 2.7 ? 1.1 : vorne && Math.abs(xg - xd) > 1 ? 1.3 : clamp(d * 0.4, 1.3, 1.6),
      // (a step beside the door on both sides – where bins have to find room, a hand's breadth less)
      neben = [xd, w - xd].map(v => (v > 2.1 || v < 1.7 ? 0.8 : Math.max(0.6, v - 1.12))),
      kante = [Math.max(0, Math.min(xd - neben[0], vorne ? xg - b / 2 : xd)), Math.min(w, Math.max(xd + neben[1], vorne ? xg + b / 2 : xd))], // prettier-ignore
      seite = [kante[0], w - kante[1]],
      // (the larger side is the garden, on the other one there is room for what has to be there)
      s = seite[1] >= seite[0] ? 1 : -1,
      gross = Math.max(...seite),
      schmal = Math.min(...seite);
    // from the edge of the way into the garden side (X) and into the other one (N)
    const xw = vorne ? xg : xd,
      eg = s > 0 ? Math.max(xw + b / 2, vorne ? 0 : kante[1]) : Math.min(xw - b / 2, vorne ? 99 : kante[0]),
      en = s > 0 ? xw - b / 2 : xw + b / 2,
      X = t => eg + s * t,
      N = t => en - s * t,
      breitG = s > 0 ? w - eg : eg,
      breitN = s > 0 ? en : w - en,
      quer = (f, t0, y0, t1, y1) => z.rechteck(Math.min(f(t0), f(t1)), y0, Math.max(f(t0), f(t1)), y1);
    if (daneben) return null;
    // the way round the house (o.gang: where it leaves the front garden) runs along the wall, with a strip of planting between the two, and what this garden is known by lies between it and the street.
    // Otherwise it would cut across the beds and past the bench. gz: that place, gs: on which side of the way to the door (0: it does not get in anything's way)
    const gz = o.gang && vorne ? z.rein(o.gang) : null,
      gs = !gz ? 0 : gz[0] - (kante[1] - 0.02) > 0.7 ? 1 : kante[0] - gz[0] > 0.68 ? -1 : 0,
      bw = o.breit || 1;
    const saum = V.rand === 'hecke' || V.rand === 'wolke' || V.rand === 'lavendel' ? (d < 3.2 ? 0.3 : 0.78) : V.rand === 'zaun' || V.rand === 'latten' ? 0.3 : 0.4; // prettier-ignore
    // ---- 1 the place before the door, with a seat where there is room for one
    // (bins come before the bench: where they have no room on the other side, and before a bench neither, there is none)
    // Where the garden side is wide enough it becomes a room of its own, the seat not at the door but behind the flowers. Bins and bicycles then share the other side of the way:
    // the hut at the street, the bicycles between it and the wall, as long as the door does not lie there
    const raederN = (V.raum || V.neben) && vorne && gs !== -s && breitN >= 1.34 && d >= 3.92 && (en - xd) * s < -0.55,
      // … or behind the hut, below the place before the door, where that lies on their side and the gate in the middle
      anTuer = (en - (s > 0 ? kante[0] : kante[1])) * s,
      raederH = !raederN && !!V.raum && vorne && breitN >= 2.6 && anTuer > 1.9 && d - tief > 2.35,
      genug = V.raum && breitG - (breitN >= 1.05 ? 0 : 1.2) >= (raederH ? 3.4 : 4),
      darf = !!genug && vorne && (raederN || raederH || breitN < 1.05 || V.raum.art === 'bank'),
      steg = darf && gs === s && V.raum.art === 'veranda' && d >= 3.4, // (an engawa is that way itself)
      yw = gs ? (steg ? 0.02 : 0.35) + bw : 0, // (how far its outer edge lies from the wall)
      gangG = gs === s && !steg ? yw - 0.02 : 0, // … on the garden's side: everything there is drawn from that line on
      gangN = gs === -s ? yw : 0,
      mitRaum = darf && d - gangG >= (V.raum.art === 'bank' ? 2.95 : 3.4);
    if (raederN) kante[s > 0 ? 0 : 1] = en;
    const kahl = breitN - (s > 0 ? kante[0] : w - kante[1]) < 0.08, // (the place ends with the way: beside it all is free)
      reicht = t => (breitN >= 1.05 && (kahl || d - 1.86 >= t + 0.1)) || d - 1.86 >= t + 0.2,
      mehr = clamp(tief + 0.25, 1.5, 1.85), // … a table, or a deck, is a little deeper
      // (… and not where everybody has to pass who goes round the house)
      sitzt = V.sitz && !mitRaum && !gangG && gross > 2.5 && d > 2.6 && reicht(tief) ? V.sitz : '',
      lang = { bank: 1.95, stamm: 2.05, deck: 2.1, bistro: 2.2, sessel: 1.5 }[sitzt] || 0,
      tiefe =
        (sitzt === 'bistro' || sitzt === 'deck') && reicht(mehr) ? mehr : Math.max(tief, yw && !steg ? yw + 0.02 : 0),
      aussen = s > 0 ? kante[1] : kante[0],
      platz = z.flaeche({
        id: o.nur ? 'terrasse' : 'vorplatz',
        art: o.nur ? 'terrasse' : 'platz',
        name: sitzt === 'deck' ? 'Holzdeck an der Tür' : 'Platz vor der Haustür',
        kurz: 'Haustür',
        belag: sitzt === 'deck' ? 'holz' : V.belag,
        vorn: true,
        P: z.rechteck(s > 0 ? kante[0] : aussen - lang, 0.02, s > 0 ? aussen + lang : kante[1], tiefe),
        grund: {
          '': T('Trocken ankommen, Taschen abstellen, den Schlüssel suchen: {t} m tief, dafür reicht es.', { t: r1(tiefe) }), // prettier-ignore
          bank: T('Hier stellt man die Taschen ab und bleibt noch einen Moment sitzen. Im Mai scheint rund {h} Stunden die Sonne.', { h: Math.round(z.sonne(aussen + s * 1, 0.8)) }), // prettier-ignore
          stamm: T('Ein halber Stamm als Bank: Hier zieht man die Stiefel aus und schaut den Hummeln zu.'),
          bistro: T('Kaffee vor der Haustür: ein kleiner Tisch und zwei Stühle, wo jeder vorbeikommt.'),
          deck: T(
            'Ein paar Dielen statt Platten, darauf die Bank und eine Laterne. Barfuß geht man hier zum Briefkasten.'
          ),
          sessel: T('Ein Sessel im hohen Gras: Man sieht die Straße, die Straße sieht einen kaum.'),
        }[sitzt],
      }),
      am = aussen + s * (lang / 2 - 0.05);
    if (sitzt === 'bank' || sitzt === 'deck') z.ding('sz-gartenbank', 'Bank', am, 0.42, 0, 1);
    if (sitzt === 'stamm') z.ding('stammbank', 'Bank aus einem Stamm', am, 0.36, 0, 1);
    if (sitzt === 'sessel') z.ding('lehnsessel', 'Sessel', am, 0.62, 0, 1);
    if (sitzt === 'bistro') {
      z.ding('tisch-rund', 'Kleiner Tisch', am, tiefe / 2 + 0.02, 0, 1);
      for (const v of [-1, 1]) z.ding('bauernstuhl', 'Stuhl', am + v * 0.72, tiefe / 2 + 0.02, -v, 0);
    }
    // ---- 2 the way: from the gate up to the place, straight, or in one bow where the garden has bows
    const grundWeg = gerade ? T('Vom Tor geradewegs zur Tür, {b} m breit: Zwei gehen nebeneinander, auch mit Einkauf.', { b: r1(b) }) : T('Vom Tor gerade vor das Haus und dort zur Tür, {b} m breit. Man sieht die Tür, sobald man das Tor öffnet.', { b: r1(b) }), // prettier-ignore
      // (its first stone lies a hand inside the border, not in the street)
      ya = d - 0.03,
      zurTuer = (P, q) => (lauf = z.weg(P, b, 'Weg zur Haustür', { belag: V.belag, vorn: true, zuhaus: true, ...q }));
    let lauf = null;
    if (!vorne)
      zurTuer([[clamp(g0[0], 0.06, w - 0.06), g0[1]], [xd, g0[1]], [xd, tiefe - 0.05]], { grund: grundWeg }); // prettier-ignore
    else if (V.weich && !raederN && !mitRaum && Math.abs(xg - xd) > 0.8 && Math.abs(xg - xd) < 3 && d - tiefe > 1.4) {
      const ym = (d + tiefe) / 2;
      zurTuer([[xg, ya], [xg, d - 0.35], [xg + (xd - xg) * 0.32, ym], [xg + (xd - xg) * 0.62, tiefe + 0.3], [xg + (xd - xg) * 0.72, tiefe - 0.05]], { weich: true, grund: T('Ein weicher Bogen vom Tor zur Tür, {b} m breit. Kürzer geht es nicht, und niemand läuft durchs Beet.', { b: r1(b) }) }); // prettier-ignore
    } else if (d - tiefe > 0.3)
      zurTuer(
        [
          [xg, ya],
          [xg, tiefe - 0.03],
        ],
        { grund: grundWeg }
      );
    let gang = null;
    if (yw) {
      const von = gs > 0 ? kante[1] - 0.06 : kante[0] + 0.06,
        // (half its breadth on, round the corner of the house: there it meets what goes on beside it)
        // (in a small garden that one is drawn already)
        an = flaechen.filter(f => f.art === 'weg' && f.lu).flatMap(f => [f.lu[0], f.lu[f.lu.length - 1]].map(p => ({ p: z.rein(p), f }))).find(({ p }) => Math.abs(p[0] - gz[0]) < 1 && p[1] < 0.8 && p[1] > -0.9), // prettier-ignore
        mx = an ? an.p[0] : gz[0],
        bis = mx + gs * ([0.5, 0.35, 0.2].map(q => q * bw).find(e => [yw - bw, yw].every(y => z.vomRand(mx + gs * e, y) > 0.05)) || 0), // prettier-ignore
        q = { wart: 'neben', vorn: true, ...(an && { belag: an.f.belag, ton: an.f.ton, verband: an.f.verband }), grund: T('Vom Tor in den Garten, ohne durchs Haus zu müssen. Einen Meter breit für die Schubkarre.') }; // prettier-ignore
      gang = z.weg([[von, yw - bw / 2], [bis, yw - bw / 2]], bw, steg ? 'Holzsteg am Haus' : 'Weg ums Haus', steg ? { ...q, belag: 'holz', grund: T('Ein Steg aus Holz am Haus entlang wie eine Engawa: Man geht auf ihm in den Garten und sitzt auf seiner Kante.') + ' ' + T('Davor liegen Kies, ein Stein und der Ahorn.') } : q); // prettier-ignore
      platz.gehbar = true;
    }
    // ---- 3 bins and bicycles: at the gate, their side to the way
    // (a hedge at the street begins beside them: the green roof of the hut is all one sees of it)
    const y1 = d - 0.35,
      unten = t => (t < lang + 0.2 && sitzt ? tiefe + 0.15 : gangG ? gangG + 0.1 : 0.35), // (what is free beside the way, seen from the wall)
      // (… on the other side: right beside the place, or below it where the place ends before)
      untenN = raederN ? 2 : kahl ? Math.max(0.35, gangN + 0.1) : tiefe + 0.05;
    let yT = y1, // how far the garden side is taken along the way
      hb = 1.03, // … and how much of the street by the hut
      tonnen = null;
    const fuerTonnen = (P, drei) => z.flaeche({ id: 'stell', art: 'stell', name: 'Platz für die Tonnen', kurz: 'Tonnen', belag: V.belag, vorn: true, raum: 'stell', P, grund: drei ? T('Drei Tonnen in einer Hütte mit bepflanztem Dach, gleich am Tor und mit der Seite zum Weg: Man rollt sie heraus, ohne ins Beet zu treten.') : T('Zwei Tonnen in einer Hütte mit bepflanztem Dach, gleich am Tor: Man rollt sie heraus, ohne ins Beet zu treten.') }); // prettier-ignore
    const box = (f, breite, garten) => {
      for (const [id, l] of m2 > 24
        ? [
            ['al-tonnenbox-drei', 2.2],
            ['al-tonnenbox', 1.51],
          ]
        : [['al-tonnenbox', 1.51]]) {
        // prettier-ignore
        if (breite < 1.05 || y1 - l < (garten ? unten(0) : untenN) + 0.05) continue;
        tonnen = fuerTonnen(quer(f, 0, y1 - l - 0.06, 1.03, y1 + 0.02), l > 2);
        z.ding(id, 'Hütte für die Tonnen', f(0.53), y1 - l / 2 - 0.02, garten ? -s : s, 0);
        if (garten) yT = y1 - l - 0.2;
        return true;
      }
      // (the way along the wall leaves it no room beside the way to the door: then it lies along the street, and its doors open onto that one)
      if (!(garten ? gangG : gangN) || breite < 1.75 || y1 - 0.95 < yw + 0.04) return false;
      hb = 1.58;
      tonnen = fuerTonnen(quer(f, 0, yw - 0.02, hb, y1 + 0.02));
      z.ding('al-tonnenbox', 'Hütte für die Tonnen', f(hb / 2), y1 - 0.47, 0, -1);
      if (garten) yT = yw;
      return true;
    };
    const boxN = breitN >= 1.05 && box(N, breitN, false),
      boxG = !boxN && box(X, breitG, true);
    let raeder = null;
    if (raederN && boxN) {
      // (their wheels to the street, their backs to the wall: one wheels them straight out)
      raeder = z.flaeche({ id: 'raeder', art: 'stell', name: 'Platz für die Räder', kurz: 'Fahrräder', belag: V.belag, vorn: true, raum: 'raeder', still: true, P: quer(N, 0, 0.08, Math.min(1.36, breitN - 0.02), y1 - 1.55), grund: T('Zwei Räder am Bügel, geschützt zwischen Hauswand und Tonnen. Was man täglich braucht, steht auf einer Seite des Wegs, der Garten auf der anderen.') }); // prettier-ignore
      z.ding('al-fahrraeder', 'Räder am Bügel', N(0.7), 1.06, 0, 1, { klein: true });
    } else if (raederH && boxN) {
      // (one wheels them out over the place before the door)
      raeder = z.flaeche({ id: 'raeder', art: 'stell', name: 'Platz für die Räder', kurz: 'Fahrräder', belag: V.belag, vorn: true, raum: 'raeder', still: true, P: quer(N, 1.13, tiefe - 0.02, 2.5, tiefe + 1.88), grund: T('Zwei Räder am Bügel, zwei Schritte von der Haustür und hinter den Tonnen: Von der Straße sieht man sie kaum.') }); // prettier-ignore
      z.ding('al-fahrraeder', 'Räder am Bügel', N(1.82), tiefe + 0.96, 0, 1, { klein: true });
    } else if (!boxG && breitG > 3.6 && d > 2.9 && !(mitRaum && V.raum.art !== 'bank')) {
      const u = [0, 1.95, y1 - 1.34, y1];
      if (u[2] > unten(0) + 0.1) {
        raeder = z.flaeche({ id: 'raeder', art: 'stell', name: 'Platz für die Räder', kurz: 'Fahrräder', belag: V.belag, vorn: true, raum: boxN ? 'raeder' : 'stell', P: quer(X, u[0], u[2], u[1], u[3]), grund: T('Zwei Räder am Bügel, zwei Schritte vom Tor. Wer sie erst um das Haus schieben muss, lässt sie auf dem Weg stehen.') }); // prettier-ignore
        z.ding('al-fahrraeder', 'Räder am Bügel', X((u[0] + u[1]) / 2), (u[2] + u[3]) / 2, -s, 0);
        yT = u[2] - 0.15;
      }
    }
    if (vorne) z.ding('al-briefkasten', 'Briefkasten', N(0.24), d - 0.2, 0, 1, { klein: true });
    Z.klein.vorn = { F: r.F, pflanz: V.pflanz, xw: xg, b };
    // (all of it in one piece, so that no joint runs across where one walks; on a slope each part lies at its own height)
    if (!L.relief) z.belag([sitzt === 'deck' ? null : platz, lauf, tonnen, raeder], V.belag, { st: o.nur ? 'terrasse' : 'ent-vorplatz', ton: V.ton, verband: V.verband }); // prettier-ignore

    // ---- 4 the bed: all that is left, with what this garden is known by
    const zw = z; // (what belongs to the wall itself)
    const weiter = () => anlegen(gangG ? ENTZEICHNER.an(Z, { ...r.F, o: [0, 1].map(i => r.F.o[i] + r.F.a[i] * gangG), d: d - gangG }) : z, d - gangG, tiefe - gangG, t => unten(t) - gangG, yT - gangG); // prettier-ignore
    // (z, d, tiefe …: from here on measured from where the garden begins, which is the wall or the outer edge of the way along it)
    function anlegen(z, d, tiefe, unten, yT) {
      // the free part of the garden side: beyond bins and bicycles its whole depth, before them what lies between them and the wall
      const quer = (f, t0, y0, t1, y1) => z.rechteck(Math.min(f(t0), f(t1)), y0, Math.max(f(t0), f(t1)), y1),
        radG = raeder && !((raederN || raederH) && boxN),
        t0 = radG ? 2.15 : boxG ? hb + 0.22 : 0.35,
        M = { t0, t1: breitG - 0.45, y0: unten(t0) + 0.1, y1: d - Math.max(saum, 0.45) },
        weit = M.t1 - M.t0,
        hoch = M.y1 - M.y0,
        mx = X((M.t0 + M.t1) / 2),
        my = (M.y0 + M.y1) / 2,
        passt = (bx, by) => weit >= bx && hoch >= by,
        // one tree, small, beside the way and not before the window over the door: two metres from the border and as far from the wall as half its crown. It has hardly a choice, so its
        // place is kept before anything else gets one. (Raised beds need the sun it would take: there the fruit grows flat along the wall)
        ta = gangG ? 0.02 : Math.max(0.02, (aussen - eg) * s), // (where the place before the door ends on this side)
        an = gangG ? 0.01 : 0.12, // (a seat begins right at the way, before a wall a hand from it)
        te = breitG - 0.3,
        tu = boxG ? hb + 0.17 : 0; // … and what stands at the gate on it
      let baum = V.eigen === 'hochbeet' || mitRaum ? null : stammplatz();
      const amStamm = (x, y, bw, bd) =>
          baum &&
          Math.hypot(Math.max(0, Math.abs(x - baum[0]) - bw / 2), Math.max(0, Math.abs(y - baum[1]) - bd / 2)) < 0.55,
        // the place nearest to [x, y] where w × d metres are free, inside the bed
        ort = (x, y, bw, bd, luft = 0.12) => {
          for (const q of [0, 0.3, 0.6, 0.9, 1.2, 1.6, 2])
            for (let i = 0; i < (q ? 12 : 1); i++) {
              const p = [x + q * Math.cos((i * Math.PI) / 6), y + q * Math.sin((i * Math.PI) / 6)],
                t = (p[0] - eg) * s;
              if (
                t < 0.2 + bw / 2 ||
                t > breitG - 0.2 - bw / 2 ||
                p[1] < 0.15 + bd / 2 ||
                p[1] > d - Math.max(0.3, saum) - bd / 2
              )
                continue;
              if (!amStamm(p[0], p[1], bw, bd) && z.frei(p[0], p[1], bw, bd, luft)) return p;
            }
          return null;
        },
        // a raised bed wants sun on both long sides: before a house that looks north or south its long side leads away from the wall, not along it
        ostWest = Math.abs(Math.sin(((L.typ.az + z.kopf(1, 0)) * Math.PI) / 180)) > 0.86,
        hochbeet = (x, y, l, steht, grund) => z.sache('hochbeet', 'Hochbeet', x, y, l, 0.9, steht ? 1 : 0, steht ? 0 : 1, { o: { w: l, d: 0.9, h: 0.75 }, farbe: '#7a5a3a', bild: 'beet', eigen: true, grund }), // prettier-ignore
        stelle = (id, name, x, y, q = {}, dx = 0, dy = 1) => {
          const [bw, bd] = ENTZEICHNER.DINGE[id],
            p = ort(x, y, dx ? bd : bw, dx ? bw : bd);
          return p && z.ding(id, name, p[0], p[1], dx, dy, q);
        };
      function stammplatz(wo = [M.t0 + weit * 0.55, Math.min(d / 2 + 0.2, d - 2)]) {
        let best = null;
        for (const rand of [2.05, 2, 1.55]) {
          // (a garden just four metres deep has one line for it, right in the middle)
          for (
            let y = d / 2 > rand - 0.004 ? Math.max(d / 2, d - rand - 0.002) : d - rand - 0.002;
            y > Math.max(0.5, 1.62 - gangG);
            y -= 0.05
          )
            for (let t = 0.5; t < breitG - 1.2; t += 0.1) {
              const x = Math.abs(t - wo[0]) + 0.8 * Math.abs(y - Math.min(wo[1], d - rand));
              if ((!best || x < best.x) && z.vomRand(X(t), y) > rand - 0.0045 && z.frei(X(t), y, 0.1, 0.1, 0.4))
                best = { x, p: [X(t), y] };
            }
          if (best) break;
        }
        return best && best.p;
      }
      // (what stands beside the door stands on the place, on the side away from the seat)
      const ecke = s > 0 ? kante[0] : kante[1],
        // (where the way round the house begins on that side, on the other one)
        anDerTuer = (id, name, a, y, q) => {
          const [x, v] = gangN ? [aussen, -s] : [ecke, s];
          return Math.abs(x - xd) > 0.5 + 2 * a && zw.ding(id, name, x + v * a, y, 0, 1, q);
        };
      const EIGEN = {
        quelle: () => {
          const p = passt(1.3, 1.3) && ort(X(M.t0 + 0.6), my, 1.05, 1.05); // (near the way: one is to hear it)
          if (p) z.sache('quellstein', 'Quellstein', p[0], p[1], 1, 1, 0, 1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', eigen: true, grund: T('Ein Findling, aus dem Wasser quillt: Man hört ihn, bevor man die Tür aufschließt. Ohne offenes Becken, auch für kleine Kinder sicher.') }); // prettier-ignore
        },
        // a field of gravel round the foot of the tree, in it one thing
        kiesfeld: grund => {
          if (weit < 1.8 || hoch < 1.4) return null;
          for (const [a, c] of [
            [Math.min(weit, 3.2) / 2, Math.min(hoch, 2.2) / 2],
            [Math.min(weit, 2.4) / 2, Math.min(hoch, 1.7) / 2],
            [0.9, 0.7],
          ])
            // prettier-ignore
            for (const dx of [0, 0.3, -0.3, 0.6, -0.6])
              for (const dy of [0, 0.25, -0.25]) {
                const p = [mx + dx, my + dy];
                if (!z.frei(p[0], p[1], 2 * a, 2 * c, 0.05)) continue;
                z.flaeche({ id: 'kies-vorn', art: 'platz', belag: 'kies', name: 'Kiesfeld', still: true, vorn: true, licht: true, P: z.weich(p[0] - a, p[1] - c, p[0] + a, p[1] + c, 0.7), grund }); // prettier-ignore
                return { p, a, c };
              }
          return null;
        },
        stein: () => {
          const k = EIGEN.kiesfeld(T('Geharkter Kies, ein Stein mit Wasser, daneben der Ahorn: Mehr braucht dieser Garten nicht.')); // prettier-ignore
          if (!k) return;
          // (beside the trunk, on the side of the door)
          const ort2 = [[-0.55, 0], [0.55, 0], [-0.45, 0.35], [0.45, 0.35], [-0.45, -0.35], [0.45, -0.35], [0, 0.4], [0, -0.4]].map(q => [k.p[0] + s * q[0] * k.a, k.p[1] + q[1] * k.c]).find(q => !amStamm(q[0], q[1], 0.9, 0.9)); // prettier-ignore
          if (ort2) z.sache('quellstein', 'Quellstein', ort2[0], ort2[1], 1, 1, 0, 1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', eigen: true }); // prettier-ignore
        },
        steine: () => {
          const k = EIGEN.kiesfeld(T('Kies statt Rasen: Gräser und Blumen säen sich von selbst darin aus, und gegossen wird hier nach dem ersten Jahr nicht mehr.')), // prettier-ignore
            q = k && [[-0.76, 0.1], [0.76, 0.1], [-0.6, 0.45], [0.6, 0.45], [-0.6, -0.5], [0.6, -0.5]].map(q => [k.p[0] + s * q[0] * k.a, k.p[1] + q[1] * k.c]).find(q => !amStamm(q[0], q[1], 1.1, 1.1)); // prettier-ignore
          if (q) z.sache('steinhaufen', 'Steine für Eidechsen', q[0], q[1], 1.2, 1, ...z.himmel(180), { o: { w: 1.2, d: 1 }, farbe: '#b9b2a4', bild: 'steine', eigen: true, grund: T('Zwischen den Steinen wird es warm: Dort sonnen sich Eidechsen, und Thymian wächst in jede Fuge.') }); // prettier-ignore
        },
        tiere: () => {
          if (passt(1.2, 1)) stelle('vogeltraenke', 'Vogeltränke', mx, my, { eigen: true, grund: T('Wasser für Vögel und Bienen, aus dem Küchenfenster zu sehen.') }); // prettier-ignore
          if (weit > 2.2) stelle('insektenhaus', 'Insektenhaus', X(M.t1 - 0.6), 0.36);
        },
        hochbeet: () => {
          const y = clamp(tiefe * 0.5 + 0.65, 0.95, Math.max(0.95, M.y1 - 0.5)),
            l = Math.min(ostWest ? 1.34 : 2.4, Math.max(1.2, breitG - t0 - 1)),
            lq = r2(Math.min(2.2, hoch - 0.15)),
            steht = ostWest && lq > 1.36 && breitG - t0 >= 1.6 && ort(X(t0 + 0.95), my, 0.9, lq),
            p = steht || (breitG - t0 >= 2 && ort(X(t0 + 0.45 + l / 2), y, l, 0.9));
          if (!p || z.sonne(p[0], p[1]) < 3.5) return EIGEN.kraeuter();
          hochbeet(p[0], p[1], steht ? lq : l, !!steht, T('Salat und Kräuter vor der Tür: Wer nach Hause kommt, nimmt das Abendessen gleich mit.')); // prettier-ignore
        },
        kraeuter: () => {
          if (passt(1.2, 0.9)) stelle('kraeuterkisten', 'Kräuterkisten', X(M.t0 + 0.7), M.y0 + 0.45, { eigen: true, grund: T('Schnittlauch, Thymian und Salbei, drei Schritte vom Herd.') }); // prettier-ignore
        },
        toepfe: () => {
          anDerTuer('olive', 'Olive im Topf', 0.42, 0.46, { eigen: true, grund: T('Im Topf, damit sie im Winter ins Haus kann.') }); // prettier-ignore
          if (passt(1.4, 1.1)) stelle('terrakotta-gruppe', 'Töpfe', mx, my, { grund: T('Drei Töpfe im Lavendel: Hier ist jeden Sommer Urlaub.') }); // prettier-ignore
        },
        kuebel: () => {
          anDerTuer('lorbeer', 'Lorbeer im Kübel', 0.32, 0.4, { eigen: true });
          EIGEN.hortensie();
        },
        hortensie: () => {
          if (passt(1.2, 1.1)) stelle('fasshortensie', 'Hortensie im Fass', X(M.t0 + 0.7), M.y0 + 0.6, { eigen: true, grund: T('Ein halbes Fass voll Hortensie blüht von Juni bis in den Herbst, auch im Schatten.') }); // prettier-ignore
        },
        licht: () => anDerTuer('laternen-gruppe', 'Laternen', 0.38, 0.32, { eigen: true, grund: T('Laternen neben der Tür: Man kommt an, und es ist schon jemand da.') }), // prettier-ignore
        regen: () => !gangG && stelle('regentonne', 'Regentonne', X(breitG - 0.55), 0.42, { eigen: true, grund: T('Das Fallrohr füllt die Tonne. Was überläuft, trinken die Stauden davor.') }), // prettier-ignore
        naschen: () => {
          if (passt(1, 0.9)) stelle('erdbeerturm', 'Erdbeerturm', X(M.t0 + 0.6), M.y0 + 0.5, { eigen: true, grund: T('Erdbeeren auf Augenhöhe der Kinder, die vorbeikommen.') }); // prettier-ignore
        },
        kinder: () => {
          if (passt(1.5, 1)) stelle('sitzkloetze', 'Klötze zum Balancieren', X(M.t0 + 0.9), M.y0 + 0.6, { eigen: true, grund: T('Drei Klötze zum Sitzen und Springen, bis alle ihre Schuhe anhaben.') }); // prettier-ignore
        },
        rosenbogen: () => {
          const y = [tiefe + 0.2, d - 0.75].find(y => ['al-tonnenbox', 'al-fahrraeder', 'al-briefkasten'].every(id => Z.klein.sachen.every(t => t.ding !== id && t.ding !== id + '-drei' || Math.abs(z.rein(t.m)[1] - y) > (/tonnen/.test(t.ding) ? t.w : t.d) / 2 + 0.24))); // prettier-ignore
          if (vorne && y && y < d - 0.4) z.sache('rosenbogen', 'Rosenbogen', xg, y, clamp(b + 0.45, 1.5, 2.2), 0.55, 0, 1, { o: { w: clamp(b + 0.45, 1.5, 2.2), d: 0.55, h: 2.4 }, farbe: '#d9788f', bild: 'bogen', ueber: true, eigen: true, grund: T('Man geht durch Rosen nach Hause.') }); // prettier-ignore
        },
        bloecke: () => {
          // two cut blocks, one behind the other and each a hand higher, the tree between them
          for (const [y, h, ta] of [
            [d - 0.78, 0.6, M.t0],
            [0.78, 0.85, unten(0.4) < 1 ? 0.45 : lang + 0.4],
          ]) {
            const tb = breitG - 0.45;
            if (tb - ta > 1 && z.frei((X(ta) + X(tb)) / 2, y, tb - ta, 0.7, 0.04)) z.hecke([[X(ta + 0.3), y], [X(tb - 0.3), y]], { b: 0.7, h, vorn: true, block: true }); // prettier-ignore
          }
        },
        nische: () => {
          const l = Math.min(weit, 2.4),
            [xa, xb] = [M.t1 - l, M.t1],
            m = X((xa + xb - 0.4) / 2);
          if (!passt(2.1, 1.7) || !z.frei(m, M.y0 + 0.95, l - 0.4, 1.8, 0.05)) return;
          z.flaeche({ id: 'nische', art: 'platz', belag: 'splitt', name: 'Heckennische', vorn: true, P: quer(X, xa + 0.1, M.y0 + 0.05, xb - 0.5, M.y0 + 1.55), grund: T('Eine Bank in einer Nische aus Hecke: Von der Straße sieht man nur Grün.') }); // prettier-ignore
          z.ding('sz-gartenbank', 'Bank', m, M.y0 + 0.45, 0, 1, { eigen: true });
          z.hecke([[X(xa + 0.1), M.y0 + 1.85], [X(xb - 0.2), M.y0 + 1.85], [X(xb - 0.2), M.y0 + 0.1]], { b: 0.5, h: 1.2, vorn: true }); // prettier-ignore
        },
      };
      // ---- the larger side as a room of its own
      const Q = V.raum || {},
        mit = []; // (what comes with the tree, and only with it)
      const RAUM = {
        // somewhere to sit behind what grows here, each time in another place: at the end of a way along the wall (ende), with the back to the wall and the flowers, the water or the hollow
        // before one's feet (wand), in a clearing under the tree (mitte), at the end of stepping stones right through the flowers (schwung), in the grass beside the way (nah)
        bank: () => {
          const r = 0.98,
            yb = 0.12 + r,
            b1 = Q.weg === 'tritt' ? 0.6 : 0.75,
            bt = ENTZEICHNER.DINGE[Q.ding === 'bogen' ? 'sz-gartenbank' : Q.ding][1],
            leer = !tu && !radG, // (nothing at the gate on this side)
            geht = { wand: te - ta > 2.15, mitte: te - tu > 3.4, schwung: leer ? te > 3.7 : te - tu > 3.6 && te - ta > 3.2 && !radG, nah: (leer && te > 3.3) || (te - tu > 3.6 && !radG) }, // prettier-ignore
            lage = d >= 3.6 && geht[Q.lage] ? Q.lage : 'ende',
            platz = (P, q) => z.flaeche({ id: 'sitz-vorn', art: 'platz', belag: Q.belag, name: Q.name, kurz: Q.ding === 'haengesessel' ? 'Hängesessel' : 'Bank', vorn: true, P, grund: T(Q.grund), ...q }), // prettier-ignore
            // (the way round the house may run there already: then the bench stands at that one)
            schon = P => {
              const Q = GBFORM.kurve(P, false, 0.3).filter((q, i, A) => i < A.length - 2),
                da = ([x, y]) => [0, 0.5, -0.5, 0.9, -0.9].some(v => { const k = R.zelle(...z.p(x, y + v)); return k >= 0 && art[k] && flaechen[art[k] - 1].name === 'Weg ums Haus'; }); // prettier-ignore
              return Q.length > 3 && Q.filter(da).length > 0.5 * Q.length;
            },
            pfad = (P, grund, weich) => !schon(P) && z.weg(P, b1, 'Weg zur Bank', { belag: Q.weg, ...(Q.weg === V.belag && { ton: V.ton, verband: V.verband }), wart: Q.weg === 'tritt' ? 'tritt' : 'neben', vorn: true, weich, grund }), // prettier-ignore
            sitz = (t, y, dx, dy) => z.ding(Q.ding, Q.ding === 'haengesessel' ? 'Hängesessel' : 'Bank', X(t), y, dx, dy, { eigen: true }), // prettier-ignore
            wand = T(
              'An der Hauswand entlang, hinter den Blumen: Zur Straße hin steht alles dazwischen, was hier wächst.'
            );
          if (lage === 'wand') {
            const tc = clamp((ta + te) / 2, ta + 1.05, te - 1.05),
              nass = V.eigen === 'quelle',
              t2 = nass ? 1.45 : 1.35,
              t1 = tc - 1.1 - ta < 0.6 ? ta - 0.02 : tc - 1.1,
              // (the stone lies before one's feet, a little to the side where the trunk stands in the middle)
              q = () => [0, -0.45, 0.45, -0.8].map(v => [X(tc + v), t2 + 0.58]).find(p => z.frei(p[0], p[1], 1.05, 1.05, 0.02) && !amStamm(p[0], p[1], 1.05, 1.05)); // prettier-ignore
            baum = stammplatz([breitG - 1.3, d - 2]);
            platz(quer(X, t1, 0.03, tc + 1.1, t2));
            if (t1 > ta && !gangG)
              pfad(
                [
                  [X(ta - 0.05), 0.95],
                  [X(t1 + 0.05), 0.95],
                ],
                wand
              );
            sitz(tc, 0.1 + bt / 2, 0, 1);
            const stein = nass && q();
            if (stein)
              z.sache('quellstein', 'Quellstein', stein[0], stein[1], 1, 1, 0, 1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', eigen: true, grund: T('Ein Findling, aus dem Wasser quillt: Man hört ihn, bevor man die Tür aufschließt. Ohne offenes Becken, auch für kleine Kinder sicher.') }); // prettier-ignore
            else if (nass) EIGEN.quelle();
            if (V.eigen === 'regen') {
              // (the hollow lies between the bench and the street: everything that falls on roof and paving runs there)
              const links = Math.max(tu, radG ? 2 : 0) + 0.4,
                rechts = baum ? (baum[0] - eg) * s - 0.5 : te - 0.2,
                c = clamp((d - saum - t2 - 0.35) / 2, 0.55, 1),
                a = clamp((rechts - links) / 2, 0.8, 1.7);
              z.flaeche({ id: 'mulde', art: 'beet', mulde: 0.25, pflanzung: 'feucht', name: 'Mulde für den Regen', kurz: 'Regenmulde', vorn: true, P: z.oval(X(links + a), t2 + 0.25 + c, a, c, 12), grund: T('Hierhin läuft der Regen vom Dach und versickert in einem Tag. Iris, Seggen und Blutweiderich mögen beides, nass und trocken.') }).r = c; // prettier-ignore
            }
            return;
          }
          if (lage === 'mitte') {
            // (round the tree: its trunk stands at the edge of the clearing, the bench on the other side)
            // (where the place before the door runs along the wall, the clearing lies below it and the path is two steps long)
            const unterm = gangG || te - ta < 3.3,
              xp = gangG ? te : ta - 0.45;
            baum = stammplatz([unterm ? te - 2.05 : Math.max(ta, tu) + 1.35, d - 2]);
            const t0 = baum ? (baum[0] - eg) * s : te - 2,
              tl = Math.min(t0 + 0.85, te - 1.05),
              yl = clamp(baum ? baum[1] : d / 2, unterm ? tiefe + 1 : 1.3, d - 1.4);
            platz(z.oval(X(tl), yl, 1.2, 1.02), { licht: true });
            pfad(unterm ? [[X(Math.min(xp, tl + 0.2)), (gangG ? 0 : tiefe) - 0.04], [X(Math.min(xp, tl + 0.2)), yl - 0.7]] : [[X(ta - 0.05), 0.9], [X((ta + tl) / 2), 0.92], [X(tl - 0.3), yl - 0.8]], T('Ein Pfad aus Holzhäckseln, weich wie Waldboden. Alle zwei Jahre streut man eine Handbreit nach.'), !unterm); // prettier-ignore
            return sitz(tl + 0.82, yl, -s, 0);
          }
          if (lage === 'nah') {
            baum = stammplatz([breitG - 1.3, d - 2]);
            // (the tree has hardly a choice, so the seat makes room for it)
            const t0 = leer ? 1.6 : tu + 1.4,
              oben = t => (ta > t - 0.9 ? tiefe : 0.1) + 1.1,
              unten2 = d - 1.35,
              [tl, yl] = [[0, 0], [-0.25, 0], [0, -0.7], [-0.25, -0.7], [0, 0.6], [0.3, -1.1], [0, -1.3]].map(q => [t0 + q[0], clamp(d / 2 + 0.2 + q[1], Math.min(oben(t0 + q[0]), unten2), unten2)]).find(q => !baum || Math.hypot(X(q[0]) - baum[0], q[1] - baum[1]) > 1.42) || [t0, clamp(d / 2 + 0.2, Math.min(oben(t0), unten2), unten2)]; // prettier-ignore
            platz(z.oval(X(tl), yl, 0.98, 0.98));
            // (bins at the gate on this side: then the stones begin at the door)
            pfad(leer ? [[X(-0.05), yl], [X(tl - 0.8), yl]] : gangG || ta > tl - 0.4 ? [[X(tl), (gangG ? 0 : tiefe) - 0.04], [X(tl), yl - 0.8]] : [[X(ta - 0.05), 0.8], [X((ta + tl) / 2), 0.85], [X(tl - 0.35), yl - 0.75]], leer ? T('Zwei Trittsteine vom Weg, und man ist mitten im Gras.') : T('Ein paar Trittsteine von der Haustür, und man ist mitten im Gras.'), !leer && !gangG && ta <= tl - 0.4); // prettier-ignore
            return sitz(tl + 0.12, yl, -s, 0);
          }
          if (lage === 'schwung' && !leer) {
            // (… the seat in the far corner at the street, behind the tree)
            const yf = d - Math.max(saum, 0.4) - 0.96;
            baum = stammplatz([tu + 1.1, d - 2]);
            platz(z.weich(Math.min(X(te), X(te - 2 * r)), yf - 0.92, Math.max(X(te), X(te - 2 * r)), yf + 0.92, 0.55));
            pfad(gangG ? [[X(te - 2.1), -0.04], [X(te - 1.5), 0.7], [X(te - 1.2), yf - 0.7]] : [[X(ta - 0.05), 0.85], [X((ta + te - 1.3) / 2), 0.8], [X(te - 1.35), 1.05], [X(te - 1.2), yf - 0.7]], T('Trittsteine mitten durch die Blumen: Hier geht jeder von selbst langsamer.'), true); // prettier-ignore
            return sitz(te - 0.1 - bt / 2, yf, -s, 0);
          }
          if (lage === 'schwung') {
            baum = stammplatz([1.15, d - 2]);
            pfad([[X(-0.05), d - 0.95], [X(1.25), d - 0.95], [X(te - 2.2), (d + yb) / 2 - 0.2], [X(te - 1.5), yb + 0.7]], T('Trittsteine mitten durch die Blumen: Hier geht jeder von selbst langsamer.'), true); // prettier-ignore
          } else baum = stammplatz([te - 2 * r - r - 0.4 + r, d - 2]);
          platz(z.weich(Math.min(X(te), X(te - 2 * r)), an, Math.max(X(te), X(te - 2 * r)), yb + r, 0.55));
          if (lage === 'ende' && !gangG)
            pfad(
              [
                [X(ta - 0.05), 1],
                [X(te - 2 * r + 0.1), 1],
              ],
              wand
            );
          if (Q.ding === 'bogen') {
            z.sache('rosenbogen', 'Rosenbogen', X(te - 0.42), yb, 2.1, 0.7, -s, 0, { o: { w: 2.1, d: 0.7, h: 2.4 }, farbe: '#d9788f', bild: 'bogen', ueber: true, eigen: true }); // prettier-ignore
            z.ding('sz-gartenbank', 'Bank unter Rosen', X(te - 0.42), yb, -s, 0);
            if (te - 2 * r - ta > 1) z.linie('hecke-frei', 'Lavendel am Weg', [[X(ta + 0.15), 1 + b1 / 2 + 0.28], [X(te - 2 * r - 0.05), 1 + b1 / 2 + 0.28]], 0.4, { hecke: 'lavendel', h: 0.4 }, { farbe: '#8f78b8' }); // prettier-ignore
          } else sitz(te - 0.1 - bt / 2, yb, -s, 0);
          if (V.eigen === 'regen') {
            const a = clamp((te - 0.3 - Math.max(tu, radG ? 2 : 0) - 0.5) / 2, 0.9, 1.45),
              c = clamp((d - saum - 1.65) / 2, 0.45, 0.85);
            if (d - saum - 1.65 > 0.85) z.flaeche({ id: 'mulde', art: 'beet', mulde: 0.25, pflanzung: 'feucht', name: 'Mulde für den Regen', kurz: 'Regenmulde', vorn: true, P: z.oval(X(Math.max(tu, radG ? 2 : 0) + 0.45 + a), 1.6 + c, a, c, 12), grund: T('Hierhin läuft der Regen vom Dach und versickert in einem Tag. Iris, Seggen und Blutweiderich mögen beides, nass und trocken.') }).r = c; // prettier-ignore
          }
        },
        // gravel from the door to under the tree, a table on it, and all round it plants
        kies: () => {
          // (bins at the gate on this side, or no room for a tree behind it: the long table goes to the far end, and the tree stands among the flowers before it)
          const nah = Math.min(Math.max(ta, tu + 0.1) + 1.3, te - 1.12),
            fern = Q.tisch === 'tafel' && (tu > 0 ? te - tu > 3.6 : nah + 1.7 > breitG - 1.95),
            tt = fern ? te - 1.25 : nah, // (the middle of a long table)
            t1 = fern ? te + 0.1 : Math.min(te + 0.1, Math.max(clamp(breitG * 0.7, 3.1, 3.9), ta + 2.3)),
            yk = Math.min(d - (Q.inseln ? 0.95 : 1.4), 3), // (islands need the depth; without them the flowers towards the street get it)
            tl = Math.max(tu, ta - 1.7); // (where it begins above the place)
          baum = stammplatz([fern ? Math.max(tu + 0.75, tu > 0 ? 0 : tt - 1.75) : t1 - 0.7, d - 2]);
          z.flaeche({
            id: 'sitz-vorn', art: 'platz', belag: Q.belag, name: Q.name, kurz: Q.tisch === 'tafel' ? 'Tisch' : 'Kiesplatz', vorn: true, licht: true, grund: T(Q.grund),
            P: fern ? [[X(ta), 0.03, 1], [X(te), 0.03, 1], [X(te + 0.05), 1.2], [X(te - 0.2), 2.1], [X(te - 2.3), 2.15], [X(te - 2.75), 1.35], [X(ta + 0.1), 1.15, 1]] : [[X(ta), 0.03, 1], [X(t1), 0.03, 1], [X(t1 + 0.12), 1], [X(t1 - 0.05), yk - 0.7], [X(t1 - 0.9), yk], [X(tl + 1.25), yk - 0.04], [X(tl + 0.55), yk - 0.45], [X(ta > 1 ? tl + 0.75 : Math.max(ta + 0.12, tu ? 0.6 : 0)), tiefe + (ta > 1 ? 0.04 : 0.22)], [X(ta), tiefe - 0.02, 1]],
          }); // prettier-ignore
          if (Q.tisch === 'bistro') {
            z.ding('tisch-rund', 'Kleiner Tisch', X(ta + 1.2), 0.95, 0, 1, { eigen: true });
            for (const v of [-1, 1]) z.ding('bauernstuhl', 'Stuhl', X(ta + 1.2 + v * 0.72), 0.95, -v * s, 0);
          }
          if (Q.tisch === 'tafel')
            z.ding('tafel', 'Langer Tisch', X(tt), 1.05, 0, 1, {
              eigen: true,
            });
          if (Q.tisch === 'bank') z.ding('sz-gartenbank', 'Bank', X(ta + 1.15), 0.42, 0, 1);
          // islands of plants in the gravel, and one round the foot of the tree
          for (const [i, [t, y, r]] of (Q.inseln ? [[tl + 1.15, yk - 0.85, 0.5], [t1 - 0.35, 0.72, 0.46]] : []).entries())
            if (!baum || Math.hypot(X(t) - baum[0], y - baum[1]) > r + 0.5) z.flaeche({ id: 'insel' + (i + 1), art: 'beet', insel: true, drueber: true, still: true, name: 'Insel', pflanzung: Q.inseln[i], P: z.oval(X(t), y, r, r * 0.88, 10), grund: '' }).r = r; // prettier-ignore
        },
        // a wooden edge along the wall to sit on, before it gravel, a stone and the maple
        veranda: () => {
          const l = Math.min(clamp(breitG * 0.52, 2.2, 2.8), te - ta),
            t2 = Math.min(te - 0.15, Math.max(ta, tu) + 3.7),
            t3 = Math.max(Math.min(ta + 0.25, t2 - 3.4), tu + 0.3);
          baum = stammplatz([t2 - 0.95, d - 2]);
          if (!steg) z.flaeche({ id: 'sitz-vorn', art: 'platz', belag: 'holz', name: 'Holzveranda', kurz: 'Veranda', vorn: true, P: quer(X, ta, 0.03, ta + l, 1.02), grund: T('Eine Kante aus Holz vor dem Haus, auf der man sitzt wie auf einer Engawa: Davor liegen Kies, ein Stein und der Ahorn.') }); // prettier-ignore
          z.flaeche({
            id: 'kies-vorn', art: 'platz', belag: 'kies', name: 'Kiesfeld', still: true, vorn: true, licht: true, grund: T('Geharkter Kies, ein Stein mit Wasser, daneben der Ahorn: Mehr braucht dieser Garten nicht.'),
            P: [...(ta > 1 ? [[X(t3 + 0.3), tiefe + 0.05]] : []), [X(ta + 0.12), ta > 1 ? tiefe + 0.03 : 1.05, 1], ...(ta > 1 ? [[X(ta + 0.12), 1.05, 1]] : []), [X(ta + l), 1.05, 1], [X(t2 - 0.1), 1.35], [X(t2 + 0.05), 2], [X(t2 - 0.55), d - 1.25], [X((t2 + t3) / 2), d - 1.36], [X(t3 + 0.45), d - 1.22], [X(t3 - 0.02), 2.05]],
          }); // prettier-ignore
          const q = [t3 + 0.85, t3 + 1.1, t3 + 0.6].map(t => [X(t), 2]).find(q => !amStamm(q[0], q[1], 1, 1));
          if (q) z.sache('quellstein', 'Quellstein', q[0], q[1], 1, 1, 0, 1, { o: { w: 1, d: 1 }, farbe: '#7db7d8', bild: 'quelle', eigen: true }); // prettier-ignore
        },
        // four beds with a clipped edge, a cross of brick between them, and where it crosses the tree
        kreuz: () => {
          // (behind a way along the wall there is one row of beds: three, a hand's width of brick between them, the tree in the middle one)
          if (ta > 1) {
            const g = 0.45,
              t2 = tu + 0.2,
              n = te - t2 > 4.2 ? 3 : 2,
              a = (te - t2 - (n - 1) * g) / n,
              y0 = tiefe + 0.12;
            baum = stammplatz([t2 + (n > 2 ? 1.5 * a + g : a / 2), d - 2]);
            for (let i = 0; i < n; i++) {
              const x = t2 + i * (a + g),
                yu = x > ta ? 0.36 : y0;
              z.flaeche({ id: 'parterre', art: 'beet', kurz: 'Bauerngarten', still: i !== n - 1, vorn: true, name: 'Beete mit Buchskante', pflanzung: ['bauern', 'rosen', 'kraeuter'][i], P: quer(X, x, yu, x + a, d - 0.42), grund: i ? '' : T('Links und rechts dasselbe Maß, innen darf es durcheinander wachsen: Ringelblumen neben Rosen, dahinter Salbei.') }); // prettier-ignore
              if (i) z.weg([[X(x - g / 2), tiefe - 0.03], [X(x - g / 2), d - 0.42]], g - 0.06, 'Weg zwischen den Beeten', { belag: V.belag, ton: V.ton, verband: V.verband, wart: 'neben', vorn: true, grund: '' }); // prettier-ignore
            }
            return;
          }
          const g = 0.5,
            t2 = tu ? tu + 0.15 : 0.2,
            a = clamp((te - t2 - g) / 2, 1.05, 1.85),
            tc = t2 + a + g / 2,
            yc = clamp(d - 2, 1.62, d / 2 + 0.1),
            [h, r, ym, yv] = [g / 2, 0.52, d - 0.42, gangG ? 0.05 : 0.36];
          baum = stammplatz([tc, yc]);
          const K = [[0, yc - h], [tc - r, yc - h], [tc - r, yc - r], [tc - h, yc - r], [tc - h, yv - 0.04], [tc + h, yv - 0.04], [tc + h, yc - r], [tc + r, yc - r], [tc + r, yc - h], [tc + h + a, yc - h], [tc + h + a, yc + h], [tc + r, yc + h], [tc + r, yc + r], [tc + h, yc + r], [tc + h, ym], [tc - h, ym], [tc - h, yc + r], [tc - r, yc + r], [tc - r, yc + h], [0, yc + h]]; // prettier-ignore
          z.flaeche({ id: 'kreuz-vorn', art: 'platz', belag: V.belag, name: 'Wegkreuz', kurz: 'Bauerngarten', vorn: true, licht: true, P: z.eckig(K.map(q => [X(q[0]), q[1]])), grund: T('Vier Beete, ein Kreuz aus Klinker und in der Mitte ein kleiner Baum: der Bauerngarten, so klein er sein kann.') }); // prettier-ignore
          for (const [i, [x, y0, y2]] of [
            [t2, yv, yc - h - 0.06],
            [tc + h + 0.06, yv, yc - h - 0.06],
            [t2, yc + h + 0.06, ym],
            [tc + h + 0.06, yc + h + 0.06, ym],
          ].entries()) {
            const [xa, xb] = [x, x + a - 0.06];
            if (boxG && y2 > yT && xa < hb + 0.27) continue;
            z.flaeche({ id: 'parterre', art: 'beet', still: i > 0, vorn: true, name: 'Beete mit Buchskante', pflanzung: ['bauern', 'rosen', 'kraeuter', 'bauern'][i], P: quer(X, xa, y0, xb, y2), grund: i ? '' : T('Links und rechts dasselbe Maß, innen darf es durcheinander wachsen: Ringelblumen neben Rosen, dahinter Salbei.') }); // prettier-ignore
          }
        },
        // a round of paving with the tree in it and a bench round its trunk
        hof: () => {
          const r = Math.min(1.5, d / 2 - 0.5);
          baum = stammplatz([Math.max(clamp(tu + 0.5 + r, 2.1, te - r), Math.min(ta + 0.6, te - 1.1)), d - 2]);
          if (!baum) return;
          const [x, y] = [baum[0], clamp(baum[1], r + 0.1, d - r - 0.42)],
            t = (x - eg) * s;
          z.flaeche({ id: 'sitz-vorn', art: 'platz', belag: 'splitt', name: 'Hofbaum', kurz: 'Rundbank', vorn: true, licht: true, P: z.oval(x, y, r, r), grund: T('Eine Bank rund um den Stamm: Irgendwo ist immer Schatten. Der Kreis aus Splitt lässt den Regen an die Wurzeln.') }); // prettier-ignore
          const ye = Math.max(1.05, y - r * 0.55);
          if (ta < 1 && t - r > ta - 0.4) z.weg([[X(ta - 0.05), ye], [X(t - Math.sqrt(Math.max(0.1, r * r - (ye - y) ** 2)) + 0.12), ye]], 0.9, 'Weg zum Hofbaum', { belag: V.belag, ton: V.ton, verband: V.verband, wart: 'neben', vorn: true, grund: '' }); // prettier-ignore
          mit.push(z.ding('baumbank', 'Bank um den Baum', baum[0], baum[1], 0, 1, { vielleicht: true, ueber: true, eigen: true })); // prettier-ignore
        },
        // two raised beds with a way before them, the fruit flat along the wall. Where they would lie east to west they stand across the way instead, like the teeth of a comb, with a way between them
        beete: () => {
          const x0 = ta > 1 ? tu + 0.35 : Math.max(ta, tu) + 0.2,
            // (along the wall the way to the door goes on before them)
            y0 = gangG ? 0.16 : ta > 1 ? tiefe + 0.15 : Math.min(d - 1.45, 2.6) - 0.45,
            lq = r2(Math.min(2.2, d - 1 - y0)),
            steht = ostWest && lq > 1.36,
            l = steht ? lq : Math.min(ostWest ? 1.34 : 2, Math.max(1.2, (te - x0 - 0.5) / 2)),
            [b, luft] = steht ? [0.9, 0.65] : [l, 0.5],
            n = steht ? clamp(Math.floor((te - x0 + luft) / (b + luft)), 2, 3) : 2,
            x1 = x0 + n * (b + luft) - luft;
          if (z.sonne(X((x0 + x1) / 2), y0 + 0.45) < 3) return EIGEN.hochbeet();
          const weg = (P, b0, grund) => z.weg(P, b0, 'Weg an den Beeten', { belag: V.belag, ton: V.ton, verband: V.verband, wart: 'neben', vorn: true, grund }); // prettier-ignore
          if (!gangG && (ta <= 1 || te - ta > 0.6)) {
            const y = ta > 1 ? tiefe - 0.47 : y0 - 0.5;
            weg([[X(ta - 0.05), y], [X(ta > 1 ? te : x1), y]], 0.9, T('Neunzig Zentimeter, damit man mit Gießkanne und Korb an die Beete kommt.')); // prettier-ignore
          }
          for (let i = 0; i < n; i++) {
            const x = x0 + b / 2 + i * (b + luft);
            hochbeet(X(x), y0 + (steht ? l : 0.9) / 2, l, steht, i ? '' : T('Salat und Kräuter vor der Tür: Wer nach Hause kommt, nimmt das Abendessen gleich mit.')); // prettier-ignore
            if (steht && i) weg([[X(x - (b + luft) / 2), y0 - 0.1], [X(x - (b + luft) / 2), y0 + l]], luft - 0.05, ''); // prettier-ignore
          }
        },
      };
      if (mitRaum) RAUM[Q.art]();
      if (
        EIGEN[V.eigen] &&
        !(
          mitRaum &&
          (/^(kreuz|veranda|hof|beete)$/.test(Q.art) || Q.inseln || Q.ding === 'bogen' || V.eigen === 'quelle')
        )
      )
        EIGEN[V.eigen]();
      // bands along the way: clipped box, or lavender
      if (vorne && !mitRaum && (V.eigen === 'buchs' || V.eigen === 'rosenbogen'))
        for (const [f, y0, ab] of [[X, tiefe + (sitzt ? 0.2 : 0.1), yT], [N, tiefe + 0.1, boxN ? 0 : d - 0.4]]) // prettier-ignore
          if ((f === X ? breitG : breitN) > 0.9 && ab - y0 > 0.7) z.linie('hecke-frei', V.eigen === 'buchs' ? 'Buchskante' : 'Lavendel am Weg', [[f(0.24), y0], [f(0.24), Math.min(ab, d - 0.5)]], 0.36, { hecke: V.eigen === 'buchs' ? 'buchs' : 'lavendel', h: 0.4 }, { farbe: V.eigen === 'buchs' ? '#3f6b3a' : '#8f78b8' }); // prettier-ignore
      // ---- 5 the edge to the street: low, one looks over it
      if (vorne) {
        const luecke = b / 2 + 0.2,
          seiten = [[0.3, xg - luecke], [xg + luecke, w - 0.3]].filter(q => q[1] - q[0] > 0.7), // prettier-ignore
          // (t metres of each side are taken by what stands at the gate)
          weg = { [s]: radG ? 2.05 : boxG ? hb + 0.17 : 0, [-s]: boxN ? hb + 0.17 : 0 },
          gruen = seiten.map(q => (q[0] > xg ? [Math.max(q[0], xw + b / 2 + weg[1]), q[1]] : [q[0], Math.min(q[1], xw - b / 2 - weg[-1])])).filter(q => q[1] - q[0] > 0.7); // prettier-ignore
        if (V.rand === 'zaun' || V.rand === 'latten')
          for (const q of seiten) z.linie('zaun-frei', 'Zaun', [[q[0] - 0.2 * (q[0] < 0.5), d - 0.14], [q[1] + 0.2 * (q[1] > w - 0.5), d - 0.14]], 0.12, { zaun: V.rand === 'latten' ? 'lattenzaun' : 'kastanie', h: V.rand === 'latten' ? 0.9 : 0.8 }, { farbe: '#8a6a48' }); // prettier-ignore
        else if (d >= 3.2 && /^(hecke|wolke|lavendel)$/.test(V.rand))
          for (const q of gruen) {
            // (half a metre from every border, as the law of most states asks of whatever is planted in a row)
            if (V.rand === 'lavendel') z.linie('hecke-frei', 'Lavendel', [[Math.max(q[0], 0.58), d - 0.58], [Math.min(q[1], w - 0.58), d - 0.58]], 0.5, { hecke: 'lavendel', h: 0.5 }, { farbe: '#8f78b8' }); // prettier-ignore
            else z.hecke([[q[0], d - 0.5], [q[1], d - 0.5]], { art: V.rand === 'wolke' ? 'wolke' : 'schnitt', b: 0.5, h: 0.75, vorn: true }); // prettier-ignore
          }
        else if (V.rand === 'beeren')
          for (let t = radG ? 2.6 : boxG ? hb + 0.67 : 0.8; t < breitG - 0.6; t += 1.35) z.strauch(X(t), d - 0.75, 'beeren', { vorn: true, eng: true }); // prettier-ignore
      }
      // ---- 6 the tree; where the garden is too shallow for one, a fruit tree trained flat along the wall is as much of a tree as there can be
      const spalier = () => {
        if (V.eigen === 'bloecke') return [];
        const wand = t => [-1, 0, 1].every(e => (L.site.buildings || []).some(q => GBFORM.drin(q.foot, ...zw.welt(X(t + e), -0.2)))), // (the front garden can reach past the corner of the house)
          t = [breitG - 1.4, breitG - 1.9, breitG - 2.6, breitG - 3.3, lang + 1.4].find(t => wand(t) && t > (sitzt ? lang : 0) + 1.25 && t < breitG - 1.25 && (gangG || z.frei(X(t), 0.42, 2.35, 0.5, 0.05))); // prettier-ignore
        if (!t) return [];
        if (!gangG && z.sonne(X(t), 0.6) > 3.5) return [z.ding('spalierbirne', 'Birne am Spalier', X(t), 0.42, 0, 1, { vielleicht: true, grund: T('Für einen Baum ist es hier zu schmal. Eine Birne, flach an die Hauswand gezogen, blüht im April und trägt im September.') })]; // prettier-ignore
        return [-0.7, 0.7].map(e => zw.ding('al-rankgitter', 'Spalier an der Hauswand', X(t + e), yw ? 0.16 : 0.3, 0, 1, { vielleicht: true })); // prettier-ignore
      };
      if (baum)
        z.baum(baum[0], baum[1], { arten: V.baum, wozu: 'eingang', vorn: true, streu: mitRaum ? 0.5 : Math.max(0.6, Math.min(2.4, weit / 2 + 0.3)), mit, sonst: spalier(), grund: 'Ein kleiner Baum vor dem Haus sagt, wo der Eingang ist.' }); // prettier-ignore
      else Z.klein.sachen.push(...spalier());
    }
    return { platz, gang, weiter };
  }
  return { nur, lege, ART };
})();

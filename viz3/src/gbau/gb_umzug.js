// ===================== V65: which building of today stands where in a new garden (GBUMZUG, pure) =====================
// „Bestand darf sich ändern“ (Falko, 20.12.2026: „Ich will einstellen können, was bleibt oder vielleicht angebaut und verändert werden kann“; 11:18: „das Holzhaus nicht, die Garage schon
// grundsätzlich, das Betonfundament der Garage aber nicht, der Bungalow nicht und auch nicht der Wohnwagen bzw. Carport.“). Up to V64 an older generator drew these gardens, four templates were
// missing there and the others looked of another kind. Now the question is settled before anything is drawn: this step decides which building goes where, and the design engine
// (viz3/src/entwurf/) draws all its templates on the plot as it is then. A building moves only where the garden gains by it: how far one looks from the terrace, how long the evening sun
// stays there – and both numbers are said.
//   GBUMZUG.plan(s, { darf: { key: Set | array of 'versetzen', 'abreissen' }, plaetze: [{ v, m: [x, y], h }], name(key), abend(site) })
//        darf also says 'anbau' (a covered terrace, a canopy) and 'schuppen' (a shed): one new roof is enough – the pergola on the free slab, or, where the garage stays, one at a house;
//        a shed is built on where somebody has allowed it
//        → { zieht: [{ key, name, v, da, cx, cy, dx, dy, foot }], weg: [key], anbau: [{ typ, key, x, y, az, o, foot, name }], platte, worte: [{ was, key, satz, kurz }] }
//        s: the plot of today in the coordinates of the drawing (gg/gg_ideen.js site0)     plaetze: good places for the garage, the best first (gbau/gb_vor_daten.js), h: where its door looks (0 up, 90 right)
//        abend: hours of evening sun on the terrace of such a plot (without it nothing is said of it)     dazu: { key: [from €, to €, what for] } what a move costs that no thing of the draft has in it
//   GBUMZUG.ort(s, plan)       the plot as it is then: the building at its new place with its door, its slab free (s.platte), the ground before its gate open (s.vorTor: [{ P, m, name }])
//   GBUMZUG.geht(s, key, foot) may it stand there? '' or why not
import { GBANBAUREIN } from './gb_anbau_rein.js';
import { GBFORM } from './gb_form.js';
export const GBUMZUG = (() => {
  const { drin, abstand } = GBFORM,
    r2 = v => Math.round(v * 100) / 100,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    // the slab under the garage: it always stays
    PLATTE = [[0, 0], [4, 0], [4, 4], [0, 4]], // prettier-ignore
    LUFT = { haus: 0.8, grenze: 0.35, stamm: 0.35, bach: 3 },
    WO = {
      neben: 'hinten neben der Werkstatt, das Tor zum Hof',
      gang: 'hinten an der Werkstatt, mit einem Durchgang dazwischen',
      fluegel: 'hinten an der Westseite des Werkhofs, das Tor zur Säge',
    },
    KURZ = { neben: 'steht hinten neben der Werkstatt', gang: 'steht hinten an der Werkstatt', fluegel: 'steht hinten am Werkhof' }; // prettier-ignore
  const kante = P => P.map((p, i) => [p, P[(i + 1) % P.length]]),
    segD = (p, [a, b]) => {
      const [ux, uy] = [b[0] - a[0], b[1] - a[1]],
        t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1)));
      return Math.hypot(a[0] + t * ux - p[0], a[1] + t * uy - p[1]);
    };
  // between two outlines (0: they overlap)
  function luft(P, Q) {
    if (P.some(p => drin(Q, p[0], p[1])) || Q.some(q => drin(P, q[0], q[1]))) return 0;
    return Math.min(...P.flatMap(p => kante(Q).map(k => segD(p, k))), ...Q.flatMap(q => kante(P).map(k => segD(q, k))));
  }
  // what the rules of the planner ask for (gbau/gb_regeln.js), measured here on the ground of today. The garage may stand right at the workshop – there it is one of its rooms (Falko, 25.12.2026:
  // „nach hinten an die Werkstatt als zusätzlicher Raum“) –, but not under its roof
  function geht(s, key, foot) {
    if (foot.some(p => abstand(s.boundary, p[0], p[1]) < LUFT.grenze)) return 'zu nah an der Grenze';
    const nah = s.buildings.find(b => b.key !== key && luft(foot, b.foot) < (key === 'garage' && b.key === 'werkstatt' ? 0.05 : LUFT.haus)); // prettier-ignore
    if (nah) return 'zu nah an: ' + nah.name;
    if ((s.trees || []).some(t => drin(foot, t[0], t[1]) || Math.min(...kante(foot).map(k => segD(t, k))) < LUFT.stamm)) return 'ein Baum steht dort'; // prettier-ignore
    if (((s.bach || {}).line || []).some(p => drin(foot, p[0], p[1]) || Math.min(...kante(foot).map(k => segD(p, k))) < LUFT.bach)) return 'zu nah am Bach'; // prettier-ignore
    return '';
  }
  const mitte = F => {
    const P = F.flat();
    return [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
  };
  // where one sits: before the first door of the house one lives in, and which way it looks
  const TUER = ['bungalowS', 'bungalowN', 'holzhaus'];
  function terrasse(s) {
    const d = TUER.map(k => (s.doors || []).find(q => q.key === k)).find(Boolean) || (s.doors || [])[0];
    if (!d) return null;
    const l = weit([d.x, d.y], [d.ax, d.ay]) || 1,
      v = [(d.ax - d.x) / l, (d.ay - d.y) / l];
    return { p: [d.x + 2.2 * v[0], d.y + 2.2 * v[1]], v };
  }
  // how far one looks from there in this direction: to the next house or the border
  function sicht(s, von, ziel, ohne) {
    const l = weit(von, ziel) || 1,
      v = [(ziel[0] - von[0]) / l, (ziel[1] - von[1]) / l];
    for (let d = 0.25; d < 120; d += 0.25) {
      const p = [von[0] + d * v[0], von[1] + d * v[1]];
      if (!drin(s.boundary, p[0], p[1])) return d;
      if (s.buildings.some(b => b.key !== ohne && drin(b.foot, p[0], p[1]))) return d;
    }
    return 120;
  }
  const gedreht = (P, c, da, d) => {
    const [k, i] = [Math.cos((da * Math.PI) / 180), Math.sin((da * Math.PI) / 180)];
    return P.map(p => [r2(c[0] + (p[0] - c[0]) * k - (p[1] - c[1]) * i + d[0]), r2(c[1] + (p[0] - c[0]) * i + (p[1] - c[1]) * k + d[1])]); // prettier-ignore
  };
  // ---- built on to a house that stays: its back on the wall, free ground before it, three metres from the border, ten from the brook (as gbau/gb_ideen.js anbaue does it)
  const AN = {
    'anbau-veranda': { d: 2.6, w: 4.5, name: 'Überdachte Terrasse' },
    'anbau-vordach': { d: 1.8, w: 3.5, name: 'Vordach' },
    'anbau-raum': { d: 2.2, w: 3, name: 'Schuppen' },
  };
  function baueAn(s, key, art, T) {
    const typ =
        art === 'schuppen' ? 'anbau-raum' : /^(holzhaus|bungalow)$/.test(key) ? 'anbau-veranda' : 'anbau-vordach',
      { d, w: breit, name } = AN[typ],
      H = s.buildings.filter(b => b.key === key),
      hosts = H.map(b => ({ key, name: b.name, P: b.foot }));
    let best = null;
    for (const b of H)
      for (const [p, q] of kante(b.foot)) {
        const l = weit(p, q),
          w = Math.round(10 * Math.min(l - 0.3, breit)) / 10,
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
          c = mitte([b.foot]);
        if (w < 1.8) continue;
        let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
        const r = GBANBAUREIN.wand(w, d, m[0] + n[0] * (d / 2 + 0.05), m[1] + n[1] * (d / 2 + 0.05), hosts);
        if (!r || r.key !== key) continue;
        const e = [-r.n[1], r.n[0]],
          foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [r2(r.x + (e[0] * i * w) / 2 + (r.n[0] * j * d) / 2), r2(r.y + (e[1] * i * w) / 2 + (r.n[1] * j * d) / 2)]); // prettier-ignore
        // (the terrace of the garden comes before the first door: nothing is built there)
        if (T && Math.min(...kante(foot).map(k => segD(T.p, k))) < 3) continue;
        if (foot.some(z => abstand(s.boundary, z[0], z[1]) < 3) || s.buildings.some(z => z.key !== key && luft(foot, z.foot) < 0.4) || luft(foot, PLATTE) < 0.5) continue; // prettier-ignore
        if ((s.trees || []).some(t => drin(foot, t[0], t[1])) || ((s.bach || {}).line || []).some(z => Math.min(...kante(foot).map(k => segD(z, k))) < 10)) continue; // prettier-ignore
        // a seat looks to the evening sun, a shed turns to where nobody sits
        const wert = (typ === 'anbau-raum' ? -1 : 1) * (2 * Math.max(0, -r.n[0]) + Math.max(0, -r.n[1])) + w / 2;
        if (!best || wert > best.wert) best = { wert, typ, key, name, x: r.x, y: r.y, az: r.az, n: r.n, foot, o: { w, d, an: key, traufe: Math.round(10 * Math.max(1.9, (b.h || 2.6) * 0.72)) / 10 } }; // prettier-ignore
      }
    return best;
  }
  // one drives up to a gate with a barrow and a mower: as wide as the gate and a step more, three metres and a half deep
  function vorTor(z, d) {
    const [[x, y], [ax, ay]] = gedreht([[d.x, d.y], [d.ax, d.ay]], [z.cx, z.cy], z.da, [z.dx, z.dy]), // prettier-ignore
      l = weit([x, y], [ax, ay]) || 1,
      v = [(ax - x) / l, (ay - y) / l],
      bei = (q, t) => [r2(x + v[0] * t - v[1] * q), r2(y + v[1] * t + v[0] * q)];
    return { key: z.key, name: z.name, m: bei(0, 1.8), P: [bei(-1.8, 0), bei(1.8, 0), bei(1.8, 3.6), bei(-1.8, 3.6)] };
  }
  function ort(s, plan) {
    const fort = new Set([...plan.weg, ...plan.zieht.map(z => z.key)]),
      dazu = plan.anbau || [];
    if (!fort.size && !dazu.length) return s;
    const alt = s.buildings.filter(b => fort.has(b.key)),
      bei = p => alt.some(b => drin(b.foot, p[0], p[1]) || Math.min(...kante(b.foot).map(k => segD(p, k))) < 1.2),
      neu = [...plan.zieht.flatMap(z => z.foot), ...dazu.map(z => z.foot)],
      nah = p => neu.some(P => drin(P, p[0], p[1]) || Math.min(...kante(P).map(k => segD(p, k))) < 0.5),
      frei = p => !bei(p) && !nah(p);
    return {
      ...s,
      buildings: [...s.buildings.filter(b => !fort.has(b.key)), ...plan.zieht.flatMap(z => s.buildings.filter(b => b.key === z.key).map((b, i) => ({ ...b, foot: z.foot[i] }))), ...dazu.map(z => ({ key: 'an-' + z.key, name: z.name, g: 'f', h: 2.5, foot: z.foot }))], // prettier-ignore
      doors: [
        ...s.doors.filter(d => ![...fort].some(k => d.key.startsWith(k))),
        ...plan.zieht.flatMap(z => s.doors.filter(d => d.key.startsWith(z.key)).map(d => {
          const [[x, y], [ax, ay]] = gedreht([[d.x, d.y], [d.ax, d.ay]], [z.cx, z.cy], z.da, [z.dx, z.dy]);
          return { ...d, x, y, ax, ay };
        })), // prettier-ignore
        // (one steps onto a covered terrace from the garden)
        ...dazu.filter(z => z.typ === 'anbau-veranda').map(z => ({ key: 'an-' + z.key, name: z.name, x: r2(z.x + (z.n[0] * z.o.d) / 2), y: r2(z.y + (z.n[1] * z.o.d) / 2), ax: r2(z.x + z.n[0] * (z.o.d / 2 + 1.2)), ay: r2(z.y + z.n[1] * (z.o.d / 2 + 1.2)) })), // prettier-ignore
      ],
      things: (s.things || []).filter(t => frei([(t[0] + t[1]) / 2, (t[2] + t[3]) / 2])),
      young: (s.young || []).filter(t => !nah(t)),
      busch: (s.busch || []).filter(t => !nah(t)),
      klein: (s.klein || []).filter(k => !k.P.some(nah)),
      ...(plan.platte ? { platte: PLATTE.map(p => p.slice()) } : null),
      ...(plan.zieht.length ? { vorTor: plan.zieht.flatMap(z => s.doors.filter(d => d.key === z.key).map(d => vorTor(z, d))) } : null), // prettier-ignore
      umzug: plan.worte,
      ohne: plan.weg.slice(),
    };
  }
  const zahl = v => String(v).replace('.', ','),
    eur = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.'),
    satz = (z, a, b, mehr) =>
      `${z ? `Sie steht jetzt ${WO[z.v] || 'an einem neuen Platz'}.` : 'Kommt in diesem Garten weg.'} Am alten Platz endete der Blick von der Terrasse nach ${a} m, jetzt reicht er ${b} m weit.` + // prettier-ignore
      (mehr >= 0.5 ? ` Abends scheint die Sonne auf der Terrasse ${mehr === 1 ? 'eine Stunde' : zahl(mehr) + ' Stunden'} länger.` : ''); // prettier-ignore
  function plan(s, o = {}) {
    const darf = (k, a) => [...((o.darf || {})[k] || [])].includes(a),
      name = k => (o.name ? o.name(k) : (s.buildings.find(b => b.key === k) || {}).name) || k,
      T = terrasse(s),
      A = { zieht: [], weg: [], anbau: [], platte: false, worte: [] };
    if (!T) return A;
    const abend0 = o.abend ? o.abend(s) : 0;
    for (const key of ['garage', 'greenhouse', 'washhouse']) {
      const F = s.buildings.filter(b => b.key === key).map(b => b.foot);
      if (!F.length || (!darf(key, 'versetzen') && !darf(key, 'abreissen'))) continue;
      const c = mitte(F),
        l = weit(T.p, c),
        // (what stands beside or behind the terrace is in nobody's way)
        vorn = ((c[0] - T.p[0]) * T.v[0] + (c[1] - T.p[1]) * T.v[1]) / l > 0.35,
        a = sicht(s, T.p, c),
        b = sicht(s, T.p, c, key);
      if (!vorn || b - a < 8) continue;
      // (a garage is of use: it moves rather than goes, to the first of the good places that is free)
      let z = null;
      if (key === 'garage' && darf(key, 'versetzen'))
        for (const q of o.plaetze || []) {
          const da = (360 - (q.h || 0)) % 360,
            d = [q.m[0] - c[0], q.m[1] - c[1]],
            foot = F.map(P => gedreht(P, c, da, d));
          if (foot.some(P => geht(s, key, P))) continue;
          z = { key, name: name(key), v: q.v, da, cx: c[0], cy: c[1], dx: r2(d[0]), dy: r2(d[1]), foot };
          break;
        }
      if (!z && !darf(key, 'abreissen')) continue;
      if (z) A.zieht.push(z);
      else A.weg.push(key);
      if (key === 'garage') A.platte = true;
      const mehr = o.abend ? Math.round(2 * (o.abend(ort(s, A)) - abend0)) / 2 : 0;
      const [m0, m1] = [Math.max(1, Math.round(a)), Math.round(b)];
      A.worte.push({
        was: name(key),
        key,
        satz: satz(z, m0, m1, mehr) + (z && (o.dazu || {})[key] ? (([a0, a1, was]) => ` Nicht im Preis: ${was}, rund ${eur(a0)} bis ${eur(a1)} €.`)(o.dazu[key]) : ''), // prettier-ignore
        kurz: `${name(key)}: ${z ? KURZ[z.v] || 'an einem neuen Platz' : 'kommt weg'}. Von der Terrasse schaut man jetzt ${m1} m weit statt ${m0}.`,
      });
    }
    // one new roof, not three: the slab has its pergola – or a house gets one (the one whose wall has the most of the evening)
    const S1 = ort(s, A),
      an = art => Object.keys(o.darf || {}).filter(k => darf(k, art) && !A.weg.includes(k) && !A.zieht.some(z => z.key === k)).map(k => baueAn(S1, k, art, T)).filter(Boolean).sort((a, b) => b.wert - a.wert)[0]; // prettier-ignore
    for (const z of [A.platte ? null : an('anbau'), an('schuppen')]) {
      if (!z || A.anbau.some(q => luft(q.foot, z.foot) < 0.4)) continue;
      A.anbau.push(z);
      const wo = z.n[0] < -0.7 ? 'nach Westen' : z.n[1] < -0.7 ? 'nach Süden' : z.n[0] > 0.7 ? 'nach Osten' : 'nach Norden', // prettier-ignore
        mass = `${zahl(z.o.w)} × ${zahl(z.o.d)} m`;
      A.worte.push({
        was: `${name(z.key)}: ${z.name}`,
        key: 'an-' + z.key,
        satz: z.typ === 'anbau-raum' ? `Ein angebauter Schuppen, ${mass}: Das Werkzeug steht trocken, und ein eigenes Haus dafür braucht es nicht.` : `Neu angebaut, ${wo} offen, ${mass}: Dort sitzt man auch bei Regen.`, // prettier-ignore
        kurz: `${name(z.key)}: ${z.name} angebaut.`,
      });
    }
    return A;
  }
  return { plan, ort, geht, sicht, terrasse, PLATTE };
})();

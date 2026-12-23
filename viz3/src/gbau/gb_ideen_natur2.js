// ===================== natur-ideen 4: the main pieces of the other styles in free forms (GBIDNATUR2, pure) =====================
// Falko, 22.12.2026: „… oder sich eben so auch in den Vorschlägen ansonsten organisch vorbereitet sein. Das ist eine wichtige Sache“. Every style
// garden swings now, not only the two of gbau/gb_ideen_natur.js. Its recipes for what carries the other six:
//   rabatten     a lawn like a lake, deep borders of perennials along both its shores, a bench at its end
//   achse        soft and modern: a lawn with one large bay, a drift of grasses along its outer shore, a hedge in clouds behind it, water, one tree
//   lichtung     a clearing: a meadow with a wandering edge, trees round it, a round deck in the evening sun
//   kiesgarten   gravel in the form of a kidney, planted shores with boulders at its edges
// and what a recipe still lays in straight pieces (a kitchen garden's beds, a yard) gets its gentle outline at the end: nachziehen().
export const GBIDNATUR2 = X => {
  const { N, F, clamp, r1, n360, de, weit, ort, inP, edgeDist, feld, satz, raumFuer, platz, ziel, kompass } = X,
    { setz, suche, suchePfl, pflanz, rundum, legForm, passtForm, umwelt, beetGrund, wolke, istBaum, endBreite } = X,
    rnd = F.rnd,
    STUECK = {};
  const r2 = p => p.map(v => Math.round(v * 100) / 100);
  // ---------------- shared ----------------
  // where the ray from m in the direction a (radians, from east) leaves the outline U for the last time: metres
  function strahl(U, m, a) {
    const u = [Math.cos(a), Math.sin(a)];
    let t = 0;
    for (let i = 0; i < U.length; i++) {
      const p = U[i],
        q = U[(i + 1) % U.length],
        ex = q[0] - p[0],
        ey = q[1] - p[1],
        n = u[0] * ey - u[1] * ex;
      if (Math.abs(n) < 1e-9) continue;
      const s = ((p[0] - m[0]) * ey - (p[1] - m[1]) * ex) / n,
        v = ((p[0] - m[0]) * u[1] - (p[1] - m[1]) * u[0]) / n;
      if (s > t && v >= -1e-6 && v <= 1 + 1e-6) t = s;
    }
    return t;
  }
  // a stretch of an outline as an open line, seen from m between two directions (counter-clockwise: the outside lies on its right)
  function ufer(U, m, a0, a1) {
    const n = Math.max(6, Math.round(Math.abs(a1 - a0) * 9)),
      L = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n,
        t = strahl(U, m, a);
      L.push([m[0] + Math.cos(a) * t, m[1] + Math.sin(a) * t]);
    }
    return L;
  }
  // the direction (radians from east) of local x and of local y of a thing turned az
  const winkelX = az => Math.PI / 2 - (az * Math.PI) / 180,
    winkelY = az => winkelX(az) + Math.PI / 2;
  // a bed along the shore of an area e, outside it. o: { pflanzung, rand, tief, profil, st, min } → its entry or null
  function uferbeet(W, e, a0, a1, o) {
    W.wege = W.wege || [];
    const m = [e.cx, e.cy],
      L = ufer(e.poly, m, a0, a1),
      i = W.flaechen.indexOf(e);
    // (the area itself is no obstacle for what lies at its edge)
    W.flaechen.splice(i, 1);
    W.E = null;
    const P = N.amWeg(umwelt(W), { L, b: 0 }, 0.1, F.laenge(L) - 0.1, -1, o.tief, {
      klar: beetGrund(W, null, 0.8),
      fuge: 0.12,
      profil: o.profil || null,
      minT: 0.6,
    });
    W.flaechen.splice(i, 0, e);
    W.E = null;
    if (!P) return null;
    const B = N.umriss('beet', P);
    if (
      F.inhalt(B) < (o.min || 3) ||
      !passtForm(W, 'stauden', B, { fuge: 0.05, luft: 0.3, rand: 0.7, pfadOk: true, gangOk: !!o.gangOk, aus: [e] })
    )
      return null;
    return legForm(W, 'beet', P, { pflanzung: o.pflanzung || 'stauden', rand: o.rand || 'weich' }, o.st);
  }
  // an area laid a moment ago is taken away again
  function nimmWeg(W, e) {
    W.flaechen.splice(W.flaechen.indexOf(e), 1);
    for (const it of e.its) W.items.splice(W.items.indexOf(it), 1);
    W.E = null;
  }
  // the place of an area about w × d in a garden room: forme(T) → its few points on the site, T = { x, y, az }
  function stelle(W, typ, w, d, r, forme, wert, q = {}) {
    return suche(
      W,
      'rasen',
      { w: r1(w * 0.82), d: r1(d * 0.8) },
      {
        flaeche: true,
        raum: r ? r.i : null,
        az: q.az || [0, 90, 30, 60, 120, 150],
        schritt: q.schritt || 1,
        nimm: q.nimm || 3,
        max: q.max || 2400,
        rand: q.rand ?? 1.2,
        box: q.box,
        wert,
        dazu: c => passtForm(W, typ, N.umriss(typ === 'platten' ? 'platz' : typ, forme(c)), q),
      }
    );
  }
  // a bench at a point, looking into a direction (compass)
  const bankAn = (W, p, az, st, spiel = 1.2) =>
    setz(
      W,
      'gartenbank',
      {},
      {
        box: [p[0] - spiel, p[0] + spiel, p[1] - spiel, p[1] + spiel],
        schritt: 0.5,
        az: [n360(az)],
        nimm: 1,
        wert: (x, y) => -Math.hypot(x - p[0], y - p[1]),
      },
      st
    );
  // ---------------- a lawn like a lake between deep borders (landhaus) ----------------
  STUECK.rabatten = W => {
    const L = W.L,
      O = W.organ,
      GR =
        W.dichte > 0.6
          ? [
              [13, 7.4],
              [11.5, 6.6],
              [10, 6],
              [8.5, 5.2],
            ]
          : [
              [11, 6.6],
              [9.5, 5.8],
              [8, 5],
            ];
    // (first with a border on both shores, then with one)
    for (const [w, d, zwei] of [...GR.map(g => [...g, true]), ...GR.map(g => [...g, false])])
      for (const r of raumFuer(W, 'rabatten', { sonne: 1.5, haus: 0.8, platz: w * (d + 3) })) {
        const forme = T => N.niere(w, d, W.seed, { bucht: 0.14, wellig: 0.05 }).map(q => r2(ort(T, q[0], q[1]))),
          p = stelle(
            W,
            'rasen',
            w,
            d,
            r,
            forme,
            (x, y) =>
              0.2 * feld(W, 's6', x, y) +
              0.05 * Math.min(8, feld(W, 'krD', x, y)) +
              0.06 * Math.min(5, feld(W, 'dG', x, y)) -
              (L.haus ? 0.05 * Math.abs(weit([x, y], [L.haus.ax, L.haus.ay]) - 13) : 0),
            { rand: 2, luft: 1.2 }
          );
        if (!p) continue;
        const e = legForm(W, 'rasen', forme(p), {}, 'rabatten'),
          m = [e.cx, e.cy],
          B = [];
        for (const s of [1, -1]) {
          const a = winkelY(p.az) + (s > 0 ? 0 : Math.PI),
            b = uferbeet(W, e, a - 1.12, a + 1.12, {
              tief: 2.3 * (O.beetTief ?? 1),
              profil: wolke(4, W.seed + s),
              pflanzung: (O.beet || ['stauden'])[s > 0 ? 0 : (O.beet || [0]).length - 1],
              rand: O.beetRand,
              st: 'rabatten',
            });
          if (b) B.push(b);
        }
        if (B.length < (zwei ? 2 : 1)) {
          for (const q of [...B, e]) nimmWeg(W, q);
          continue;
        }
        let bank = null;
        for (const s of W.R() < 0.5 ? [1, -1] : [-1, 1]) {
          bank = bankAn(W, ort(p, s * (w / 2 + 0.9), 0), p.az + (s > 0 ? 270 : 90) + 0, 'rabatten');
          if (bank) {
            ziel(W, ort(p, -s * (w / 2 + 0.4), 0), 2, 2);
            break;
          }
        }
        if (!bank) ziel(W, ort(p, w / 2 + 0.4, 0), 2, 2);
        r.last += w * (d + 4);
        platz(W, 'rabatten', B[0], r);
        W.ankerE = W.ankerE || e;
        const m2 = B.reduce((s, b) => s + F.inhalt(b.poly), 0);
        satz(
          W,
          9,
          `Ein Rasen liegt wie ein See ${r.name} (${de(F.inhalt(e.poly), 0)} m², ${de(L.at(L.s6, m[0], m[1]), 0)} Stunden Sonne im Juni); an ${B.length === 2 ? 'beiden Ufern' : 'seinem Ufer'} stehen Stauden bis zu zwei Meter tief (${de(m2, 0)} m²)` +
            (bank ? ', am Ende eine Bank mit Blick darüber.' : '.')
        );
        return true;
      }
    return false;
  };
  // ---------------- soft and modern ----------------
  STUECK.achse = W => {
    const L = W.L,
      O = W.organ,
      GR =
        W.dichte > 0.55
          ? [
              [12.5, 7],
              [11, 6.4],
              [9.5, 5.8],
              [8, 5],
            ]
          : [
              [10, 6],
              [8.5, 5.2],
            ];
    // (first with grasses and the hedge behind them, then as it goes)
    for (const [w, d, voll] of [...GR.map(g => [...g, true]), ...GR.map(g => [...g, false])])
      for (const r of raumFuer(W, 'achse', { sonne: 1.3, haus: 0.9, platz: w * (d + 2.5) })) {
        const forme = T => N.niere(w, d, W.seed, { bucht: 0.3, wellig: 0.015 }).map(q => r2(ort(T, q[0], q[1]))),
          p = stelle(
            W,
            'rasen',
            w,
            d,
            r,
            forme,
            (x, y) =>
              0.18 * feld(W, 's6', x, y) +
              0.06 * Math.min(6, feld(W, 'krD', x, y)) +
              0.08 * Math.min(6, feld(W, 'dG', x, y)) -
              (L.haus ? 0.06 * Math.abs(weit([x, y], [L.haus.ax, L.haus.ay]) - 11) : 0),
            { rand: 2.4, luft: 1.2 }
          );
        if (!p) continue;
        const e = legForm(W, 'rasen', forme(p), {}, 'achse'),
          m = [e.cx, e.cy],
          hinten = winkelY(p.az) + Math.PI, // the bay lies at local +y, the outer shore opposite
          // one long drift of grasses along the outer shore
          B = uferbeet(W, e, hinten - 1.25, hinten + 1.25, {
            tief: 2.1 * (O.beetTief ?? 1),
            pflanzung: (O.beet || ['praerie'])[0],
            rand: O.beetRand,
            st: 'achse',
          });
        // behind it a hedge in clouds, following the same bow
        let H = null;
        if (B && N.kann('hecke', { hecke: 'wolke' })) {
          const K = ufer(B.poly, m, hinten - 0.95, hinten + 0.95).map(q => {
              const l = weit(q, m) || 1;
              return [q[0] + ((q[0] - m[0]) / l) * 0.75, q[1] + ((q[1] - m[1]) / l) * 0.75];
            }),
            P = N.wenige(
              N.weich(N.gleich(K, 0.5), () => 9, 0, 0, 5),
              0.08
            ),
            U = N.umriss('hecke', P, 0.9),
            E = umwelt(W);
          if (
            P.every(q => E.innen(q[0], q[1]) > 1.35) &&
            passtForm(W, 'hecke', U, { rand: 0.7, luft: 0.6, fuge: 0.05 })
          )
            H = legForm(W, 'hecke', P, { b: 0.9, h: 1.3, hecke: 'wolke' }, 'wolkenhecke', { typ: 'hecke', fest: true });
        }
        if (voll ? !B || !H || F.inhalt(B.poly) < 9 : !B) {
          for (const q of [H, B, e]) if (q) nimmWeg(W, q);
          continue;
        }
        r.last += w * (d + 3);
        platz(W, 'achse', B, r);
        if (H) W.stuecke.push('wolkenhecke');
        W.ankerE = W.ankerE || e;
        // (a way comes up to the shore of the bay – or passes the lawn, one steps onto it anywhere)
        ziel(W, ort(p, 0, d / 2 + 0.2), 2, 5.5);
        // the single tree at one end of the lawn
        const sol = ((W.pal && W.pal.gehoelz) || []).find(id => W.db && W.db.byId.has(id));
        let baum = null;
        if (sol)
          for (const s of W.R() < 0.5 ? [1, -1] : [-1, 1]) {
            const z = ort(p, s * (w / 2 + 1.4), -d * 0.2),
              q = suchePfl(W, sol, {
                box: [z[0] - 2.5, z[0] + 2.5, z[1] - 2.5, z[1] + 2.5],
                schritt: 0.5,
                wert: (x, y) => -Math.hypot(x - z[0], y - z[1]),
              });
            if (q) {
              baum = pflanz(W, sol, q.x, q.y, 'achse');
              break;
            }
          }
        satz(
          W,
          9,
          `Weiche Linien statt Kanten: ein Rasen mit einer großen Bucht (${de(F.inhalt(e.poly), 0)} m²)` +
            (B ? `, an seinem äußeren Ufer ein Band aus Gräsern und Stauden (${de(F.inhalt(B.poly), 0)} m²)` : '') +
            (H ? ', dahinter eine Hecke wie eine Wolke' : '') +
            (baum ? `; am Ende steht eine ${baum.p.name} für sich.` : '.')
        );
        return true;
      }
    return false;
  };
  // ---------------- a clearing in the wood ----------------
  STUECK.lichtung = W => {
    if (!W.db) return false;
    const O = W.organ,
      pal = W.pal || {},
      GR =
        W.dichte > 0.6
          ? [
              [10.5, 8],
              [9, 7],
              [7.5, 6],
            ]
          : [
              [8.5, 6.8],
              [7, 5.6],
            ];
    for (const [w, d] of GR)
      for (const r of raumFuer(W, 'lichtung', { sonne: 0.8, ruhe: 1.2, platz: w * d * 1.8 })) {
        const forme = T => N.niere(w, d, W.seed, { bucht: 0.16, wellig: 0.12 }).map(q => r2(ort(T, q[0], q[1]))),
          p = stelle(
            W,
            'wiese',
            w,
            d,
            r,
            forme,
            (x, y) =>
              0.6 * feld(W, 'ruhe', x, y) + 0.05 * feld(W, 's6', x, y) + 0.1 * Math.min(6, feld(W, 'dBau', x, y)),
            { rand: 1.6, luft: 0.8, bach: 10.4 }
          );
        if (!p) continue;
        const e = legForm(W, 'wiese', forme(p), { wiese: (O.wiese || ['hoch'])[0] }, 'lichtung'),
          m = [e.cx, e.cy];
        W.ankerE = W.ankerE || e;
        // the deck in the bay: round, a bench on it that looks over the meadow
        const dz = ort(p, 0, d / 2 + 0.7),
          bank = bankAn(W, ort(p, 0, d / 2 + 1.5), p.az + 180, 'lichtung', 1.5);
        let deck = null;
        if (bank)
          for (const [dw, dd] of [
            [4.4, 3.2],
            [3.6, 2.7],
            [3, 2.3],
          ]) {
            const c = ort(bank.it, 0, 0.55),
              P = F.rund(dw, dd, W.seed + 4, { wellig: 0.04 }).map(q =>
                r2(ort({ x: c[0], y: c[1], az: p.az }, q[0], q[1]))
              ),
              U = N.umriss('platz', P);
            if (!passtForm(W, 'platten', U, { ueber: [bank], fuge: 0.05, rand: 1, luft: 0.3 })) continue;
            deck = legForm(W, 'platz', P, { belag: O.sitz || 'holz', rand: 'weich' }, 'lichtung', {
              typ: 'platten',
              hof: true,
            });
            break;
          }
        ziel(W, deck ? [deck.cx, deck.cy] : dz, 2, 2);
        // trees round it, in twos and threes – not one ring
        const ids = (pal.gehoelz || []).filter(id => W.db.byId.has(id)),
          n = clamp(Math.round(4 + W.dichte * 6), 4, 9),
          baeume = [];
        for (let i = 0; i < ids.length * 2 && baeume.length < n; i++) {
          const id = ids[i % ids.length],
            R0 = endBreite(W.db.byId.get(id)) / 2,
            c = suchePfl(W, id, {
              box: [m[0] - 17, m[0] + 17, m[1] - 17, m[1] + 17],
              max: 700,
              wert: (x, y) => {
                if (inP([x, y], e.poly)) return -Infinity;
                let v = -Math.abs(edgeDist(x, y, e.poly) - (0.55 * R0 + 0.8 + 1.6 * rnd(i, W.seed)));
                for (const t of baeume) if (Math.hypot(t.x - x, t.y - y) < 0.8 * (R0 + t.r)) v -= 3;
                return v;
              },
            });
          if (c) baeume.push(pflanz(W, id, c.x, c.y, 'lichtung'));
        }
        const unter = (pal.unter || []).filter(id => W.db.byId.has(id)),
          ug = [];
        for (let i = 0; baeume.length && i < unter.length * 2 && ug.length < 4 + Math.round(W.dichte * 5); i++) {
          const t = baeume[i % baeume.length],
            c = suchePfl(W, unter[i % unter.length], {
              box: [t.x - 5, t.x + 5, t.y - 5, t.y + 5],
              schritt: 0.5,
              max: 200,
              wert: (x, y) => {
                let v = -Math.abs(Math.hypot(x - t.x, y - t.y) - t.r * 0.6);
                for (const u of ug) if (Math.hypot(u.x - x, u.y - y) < 0.9) v -= 3;
                return v;
              },
            });
          if (c) ug.push(pflanz(W, unter[i % unter.length], c.x, c.y, 'lichtung'));
        }
        r.last += w * d * 1.8;
        platz(W, 'lichtung', e.its.length ? e : deck || e, r);
        satz(
          W,
          9,
          `Eine Lichtung (${de(F.inhalt(e.poly), 0)} m²) liegt ruhig ${r.name}` +
            (baeume.length ? `, ringsum ${[...new Set(baeume.map(t => t.p.name))].slice(0, 5).join(', ')}` : '') +
            (ug.length ? `, darunter ${[...new Set(ug.map(t => t.p.name))].slice(0, 3).join(', ')}` : '') +
            (deck
              ? `; ${O.sitz === 'splitt' ? 'ein runder Platz' : 'ein rundes Holzdeck'} mit einer Bank schaut über die Wiese.`
              : '.')
        );
        return true;
      }
    return false;
  };
  // ---------------- gravel in soft forms ----------------
  // (each under 20 m² – larger gravel heats up, the adviser says), planted shores with boulders, by the pond or in the sun
  // (v25-stimmig) O.kies: how many (two, unless it says one). O.kiesMitte: 'feuer' – gravel is a floor, so something stands on it: a basket of fire, two deck
  // chairs with the planted shore in their back; two empty patches of gravel in a lawn looked like something forgotten there
  STUECK.kiesgarten = W => {
    const L = W.L,
      O = W.organ,
      teich = W.flaechen.find(a => a.st === 'teichplatz' && a.typ === 'teich'),
      ref = teich
        ? { x: teich.cx, y: teich.cy }
        : W.plaetze.sitzplatz || (L.haus ? { x: L.haus.ax, y: L.haus.ay } : null),
      GR =
        W.dichte > 0.5
          ? [
              [5.8, 3.8],
              [4.8, 3.4],
              [4, 3],
            ]
          : [
              [5, 3.5],
              [4, 3],
            ],
      fl = [],
      beete = [];
    const mitFeuer = O.kiesMitte === 'feuer' && !W.ohne.has('feuerstelle'),
      AZ = [0, 45, 90, 135, 180, 225, 270, 315];
    let nr = 0,
      her = null, // from where one comes to the fire
      feuer = null;
    for (const [w, d] of mitFeuer
      ? [
          [5.8, 4.2],
          [5.2, 4],
          [4.8, 3.8],
        ]
      : GR) {
      if (fl.length >= (mitFeuer ? 1 : (O.kies ?? 2))) break;
      const nah = fl[0] || null,
        forme = T => N.niere(w, d, W.seed + 7 * nr, { bucht: 0.2, wellig: 0.05 }).map(q => r2(ort(T, q[0], q[1]))),
        R = nah ? 11 : 17,
        z = nah ? { x: nah.cx, y: nah.cy } : ref,
        // (a fire asks for five metres to every house, crown and border: it looks for its place first, the gravel turns round it. It stands half
        // a metre off the middle, towards the way in: a deck chair is 1.3 m long and of cloth, its foot end stays 1.3 m from the flames)
        zumWeg = c => kompass([c.x, c.y], L.haus ? [L.haus.ax, L.haus.ay] : L.tor),
        mitte = c => {
          const q = X.Z3.ring([c.x, c.y], zumWeg(c) + 180, 0.5);
          return { x: q[0], y: q[1] };
        },
        dreh = c =>
          AZ.find(az => passtForm(W, 'kies', N.umriss('kies', forme({ ...mitte(c), az })), { rand: 1.2, luft: 0.6 })),
        f =
          mitFeuer &&
          suche(
            W,
            'feuerstelle',
            { w: 2.4, d: 2.4 },
            {
              az: [0],
              nimm: 3,
              max: 2600,
              wert: (x, y) =>
                0.6 * feld(W, 'ruhe', x, y) +
                0.35 * feld(W, 'ab', x, y) +
                0.1 * feld(W, 's6', x, y) -
                (ref ? 0.08 * Math.abs(weit([x, y], [ref.x, ref.y]) - 9) : 0),
              dazu: c => dreh(c) !== undefined,
            }
          ),
        p = mitFeuer
          ? f && { ...mitte(f), az: dreh(f) }
          : stelle(
              W,
              'kies',
              w,
              d,
              null,
              forme,
              (x, y) =>
                0.12 * feld(W, 's6', x, y) +
                (nah
                  ? -0.4 * Math.abs(weit([x, y], [nah.cx, nah.cy]) - 6.5)
                  : ref
                    ? -0.15 * Math.abs(weit([x, y], [ref.x, ref.y]) - (teich ? 6 : 7.5))
                    : 0),
              { rand: 1.2, luft: 0.6, box: z ? [z.x - R, z.x + R, z.y - R, z.y + R] : undefined }
            );
      nr++;
      if (!p) continue;
      const e = legForm(
        W,
        'platz',
        forme(p),
        { belag: O.platz === 'splitt' ? 'splitt' : 'kies', rand: O.kiesRand || 'stein' },
        'kiesgarten',
        { typ: 'kies', hof: true }
      );
      fl.push(e);
      if (mitFeuer) [her, feuer] = [zumWeg(f), [f.x, f.y]];
      // planted on two of its shores, open where one comes in
      const a0 = winkelY(p.az) + Math.PI,
        hinten = mitFeuer ? ((90 - (her + 180)) * Math.PI) / 180 : 0;
      for (const [a, s] of mitFeuer
        ? [
            [hinten, 1.15],
            [hinten + 1.9, 0.6],
          ]
        : [
            [a0 + 0.35, 1.05],
            [a0 + Math.PI - 0.5, 0.55],
          ]) {
        const b = uferbeet(W, e, a - s, a + s, {
          tief: 1.5 * (O.beetTief ?? 1),
          pflanzung: O.kiesBeet || (O.beet || ['praerie'])[0],
          rand: O.beetRand,
          profil: wolke(2, W.seed + nr),
          st: 'kiesgarten',
          min: 2,
        });
        if (b) beete.push(b);
      }
    }
    if (!fl.length) return false;
    if (mitFeuer) {
      const { ding, ring } = X.Z3,
        m = feuer,
        st = 'kiesgarten',
        e =
          ding(W, ['feuerkorb', 'feuerschale', 'lagerfeuer'], m[0], m[1], 0, { st, spiel: 0.3, klar: 0 }) ||
          X.leg(W, 'feuerstelle', { w: 2.4, d: 2.4 }, m[0], m[1], 0, st);
      e.funken = true;
      e.typ = 'feuerstelle';
      for (const a of [152, 208]) {
        const z = ring(m, her + a, 2.05);
        ding(W, ['liegestuhl', 'gartenstuhl'], z[0], z[1], m, { st, spiel: 0.15 });
      }
      const k = ring(m, her + 100, 1.7),
        l = ring([fl[0].cx, fl[0].cy], her + 32, 2.1);
      ding(W, ['korb', 'holzkiste'], k[0], k[1], m, { st, spiel: 0.6 });
      ding(W, ['laternen-gruppe', 'laterne'], l[0], l[1], W.L.haus ? [W.L.haus.ax, W.L.haus.ay] : W.L.tor, {
        st,
        spiel: 0.7,
      });
      (W.fenster = W.fenster || {}).kiesgarten = n360(her);
    }
    const jap = W.gestalt === 'japanisch',
      pfl = rundum(
        W,
        W.pal && W.pal.kies,
        jap ? 3 : Math.round(4 + W.dichte * 5),
        [...fl, ...beete].map(e => e.poly),
        jap ? 1.6 : 0.5,
        'kiesgarten'
      ),
      r = W.RM.R[W.RM.raum[L.idx(fl[0].cx, fl[0].cy)]] || null;
    if (r) r.last += 32 * fl.length;
    platz(W, 'kiesgarten', fl[0], r);
    W.ankerE = W.ankerE || fl[0];
    ziel(W, [fl[0].cx, fl[0].cy], 2, 2);
    if (fl[1]) ziel(W, [fl[1].cx, fl[1].cy], 1, 2);
    const m2 = fl.reduce((q, e) => q + F.inhalt(e.poly), 0);
    satz(
      W,
      8,
      (fl.length === 1
        ? `Eine Kiesfläche von ${de(m2, 0)} m² liegt${teich ? ' am Teich' : r ? ' ' + r.name : ' frei im Garten'}, mit Steinen gefasst${beete.length ? ' und an den Seiten bepflanzt' : ''}${mitFeuer ? ', darauf ein Feuerkorb und zwei Liegestühle' : ''}`
        : `${fl.length} Kiesflächen liegen in weichen Formen${teich ? ' am Teich' : r ? ' ' + r.name : ''} (zusammen ${de(m2, 0)} m²), mit Steinen gefasst${beete.length ? ' und an den Ufern bepflanzt' : ''}`) +
        (pfl.length
          ? `; ${fl.length > 1 ? 'dazwischen' : 'daneben'} ${[...new Set(pfl.map(t => t.p.name))].join(', ')}.`
          : '.')
    );
    return true;
  };
  // ---------------- what a recipe laid in straight pieces ----------------
  // at the very end: beds, yards, terraces, hedges still straight get their gentle outline in the same place (gb_natuerlich.js, „Natürlicher machen“)
  function nachziehen(W) {
    const alt = W.items.filter(it => !(it.o && it.o.f) && N.gerade(it) && !N.istWeg(it));
    if (!alt.length) return 0;
    const o = {
        site: W.L.site,
        spiel: 0.45,
        k: W.seed + 1,
        pflanzen: W.pflanzen.map(p => ({ x: p.x, y: p.y, tree: istBaum(W.db.byId.get(p.id)) })),
      },
      B = N.linien(W.items, o),
      A = N.flaechen(W.items, Object.assign({}, o, { zeilen: B.dazu, zeilenAus: B.raus }), { kurse: W.wege || [] });
    let n = 0;
    for (const R of [A, B]) {
      if (!R.raus.length || !R.dazu.length) continue;
      const st = it =>
        R.raus.reduce((a, b) => (weit([a.x, a.y], [it.x, it.y]) <= weit([b.x, b.y], [it.x, it.y]) ? a : b)).st;
      const neu = R.dazu.map(it => Object.assign({}, it, { st: st(it) }));
      W.items = W.items.filter(it => !R.raus.includes(it));
      for (const it of neu) W.items.push(it);
      W.flaechen = W.flaechen.filter(e => !R.raus.includes(e.it));
      n += R.raus.length;
    }
    return n;
  }
  return { STUECK, nachziehen, uferbeet, ufer, strahl, stelle, bankAn, winkelX, winkelY };
};

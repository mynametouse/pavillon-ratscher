// ===================== V45: taken down here, put up there – the plans of a move for the stage (GGUMZUG, pure) =====================
// Falko, 25.12.2026, 13:06: „Und die Garage … die können wir umstellen, um sie zu nutzen … was wir schon haben, können wir direkt nutzen“, „Und natürlich wollen wir auch hier wieder zuschauen
// können, wie das Ganze aufgebaut wird … Und nichts soll einfach erscheinen oder plötzlich spawnen. Auch nicht die Personen“. A building that moves is taken apart at its old place onto piles,
// carried over and put up again, piece by piece. What its pieces are is read from the model itself (gg/gg_zerlegt.js); here is the order in which it goes, who does what, where the pieces lie
// meanwhile – as a WERKPLAN of the stage (docs/plans/auftraege/echt-bauen.md) whose parts come from where they stand (part.wo, gg/gg_schau_rein.js).
//   a pose  { q: [x, y, z, w], t: [x, y, z] }: v → q·v + t, z up       a piece  { id, name, kg, lager, roll, mass: { c, A: [long, second, thin], l }, netze: [{ m, geo }] } in the frame of its building
//   GGUMZUG.ort(x, y, grad, z)      the pose of a frame at (x, y), turned counter-clockwise
//   GGUMZUG.haeufen(pieces, rows) → { lage: Map id → pose in the frame of the piles, w, d, leisten: battens under them }
//   GGUMZUG.film({ id, name, teile, von, nach, rahmen, schritte(K), … }) → the plan: every piece goes from von(id) to nach(id)
//   GGUMZUG.GARAGE, GGUMZUG.UNTERSTAND   { regeln, haufen(ids), ab(K), rueber(K), auf(K) }: how these two are done
//   GGUMZUG.SOCKEL { regeln, splitt(z0, z1), bauen(K) }: the base the garage gets at its new place       GGUMZUG.INHALT { regeln, raeumen(K) }: what stands in the garage
import { GGSCHREIN } from './gg_schau_rein.js';
export const GGUMZUG = (() => {
  const { dreheQ, achsenNah, EINS, RAD } = GGSCHREIN;
  const mal = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const gegen = q => [-q[0], -q[1], -q[2], q[3]],
    um = (P, v) => dreheQ(P.q, v, [0, 0, 0]).map((x, k) => x + P.t[k]),
    // first B, then A
    nach = (A, B) => ({ q: mal(A.q, B.q), t: um(A, B.t) }),
    zurueck = P => ({ q: gegen(P.q), t: dreheQ(gegen(P.q), P.t, [0, 0, 0]).map(x => -x) }),
    ort = (x, y, grad = 0, z = 0) => ({ q: [0, 0, Math.sin((grad * RAD) / 2), Math.cos((grad * RAD) / 2)], t: [x, y, z] }); // prettier-ignore
  const ecken = ({ c, A, l }) => {
    const E = [];
    for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) for (const w of [-0.5, 0.5]) E.push([0, 1, 2].map(k => c[k] + A[0][k] * l[0] * u + A[1][k] * l[1] * v + A[2][k] * l[2] * w)); // prettier-ignore
    return E;
  };
  // ---------------------------------------------------------------- the piles ----------------------------------------------------------------
  // reihen: rows (one behind the other along y) of piles { art: 'flach' (one on the other, two battens under them) | 'bund' (bars side by side), ids }; what comes first in a pile lies lowest.
  // The middle of them all is the origin
  function haeufen(teile, reihen) {
    const T = new Map(teile.map(t => [t.id, t])),
      lage = new Map(),
      leisten = [],
      U = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], // prettier-ignore
      GASSE = 0.8;
    const R = reihen
      .map(gruppen => {
        const H = [];
        for (const g of gruppen.flatMap(q =>
          q.je
            ? Array.from({ length: Math.ceil(q.ids.length / q.je) }, (_, i) =>
                Object.assign({}, q, { ids: q.ids.slice(i * q.je, (i + 1) * q.je) })
              )
            : [q]
        )) {
          // prettier-ignore
          const L = g.ids.map(id => T.get(id)).filter(Boolean);
          if (!L.length) continue;
          const h = { g, L, w: Math.max(...L.map(t => t.mass.l[0])), d: g.art === 'bund' ? 0 : Math.max(...L.map(t => t.mass.l[1])) }; // prettier-ignore
          // bars: as many side by side as fit in 90 cm
          if (g.art === 'bund') {
            let v = 0,
              z = 0,
              hoch = 0;
            h.wo = L.map(t => {
              const b = Math.max(0.05, t.mass.l[1]) + 0.03;
              if (v && v + b > 0.9) {
                v = 0;
                z += hoch + 0.004;
                hoch = 0;
              }
              const p = [v + b / 2, z];
              v += b;
              h.d = Math.max(h.d, v);
              hoch = Math.max(hoch, t.mass.l[2]);
              return p;
            });
          }
          H.push(h);
        }
        return { H, w: H.reduce((s, h) => s + h.w, 0) + GASSE * (H.length - 1), d: Math.max(0, ...H.map(h => h.d)) };
      })
      .filter(r => r.H.length);
    const W = Math.max(...R.map(r => r.w)),
      D = R.reduce((s, r) => s + r.d, 0) + GASSE * (R.length - 1);
    let y = -D / 2;
    for (const r of R) {
      let x = -r.w / 2;
      for (const h of r.H) {
        const m = [x + h.w / 2, y + r.d / 2];
        let z = 0.08;
        h.L.forEach((t, i) => {
          const { c, A, l } = t.mass,
            q = achsenNah(A, U, EINS),
            dick = Math.max(l[2], 0.012),
            zi = h.wo ? 0.08 + h.wo[i][1] + l[2] / 2 : z + dick / 2,
            ziel = [m[0], h.wo ? m[1] + h.wo[i][0] - h.d / 2 : m[1], zi],
            v0 = dreheQ(q, c, [0, 0, 0]);
          lage.set(t.id, { q, t: ziel.map((v, k) => v - v0[k]) });
          z += dick + 0.006;
        });
        for (const s of [-0.3, 0.3]) leisten.push([m[0] + h.w * s - 0.035, m[0] + h.w * s + 0.035, m[1] - h.d / 2 - 0.05, m[1] + h.d / 2 + 0.05, 0, 0.078]); // prettier-ignore
        x += h.w + GASSE;
      }
      y += r.d + GASSE;
    }
    return { lage, w: W, d: D, leisten };
  }
  // ---------------------------------------------------------------- a film ----------------------------------------------------------------
  // o: { id, typ, name, teile, von(id), nach(id) → poses on the site, rahmen: the pose of the plan's frame, dreh(geo, pose) → geo, haus: what it comes from stands as one building, leisten: [{ von:
  // pose, a: [box …] }] what lies there already, dazu: parts of the plan's own (gravel), schritte(K), ankunft: where they come from (site) }
  function film(o) {
    const R1 = zurueck(o.rahmen),
      T = new Map(),
      S = [];
    for (const t of o.teile) {
      const V0 = o.von(t.id),
        N0 = o.nach(t.id);
      if (!V0 || !N0) continue;
      const V = nach(R1, V0),
        N = nach(R1, N0),
        q = mal(V.q, gegen(N.q)),
        // (as good as unturned is unturned: no trembling in the last digit)
        qr = Math.abs(q[3]) > 0.9999995 ? [0, 0, 0, 1] : q;
      T.set(t.id, {
        id: t.id,
        name: t.name,
        kg: t.kg,
        lager: t.lager,
        roll: t.roll,
        tuer: t.tuer,
        art: t.art || t.name,
        p: [
          {
            t: 'netz',
            m: 'z:mass',
            e: ecken(t.mass).map(v => um(N, v)),
            A: t.mass.A.map(a => dreheQ(N.q, a, [0, 0, 0])),
          },
          ...(t.netze || []).map(n => ({ t: 'netz', m: n.m, geo: o.dreh ? o.dreh(n.geo, N) : n.geo })),
        ],
        wo: {
          m: um(V, t.mass.c),
          q: qr,
          haus: !!o.haus && !t.lose,
          n: t.n && o.haus ? dreheQ(V.q, [t.n[0], t.n[1], 0], [0, 0, 0]).slice(0, 2) : null,
        },
        n: t.n && o.fertig ? dreheQ(N.q, [t.n[0], t.n[1], 0], [0, 0, 0]).slice(0, 2) : null,
        c: um(N, t.mass.c),
      });
    }
    // (dazu: what the plan brings along itself, in its own frame)
    for (const t of o.dazu || []) T.set(t.id, Object.assign({ c: [0, 1, 2].map(k => (t.p[0].a[2 * k] + t.p[0].a[2 * k + 1]) / 2) }, t)); // prettier-ignore
    (o.leisten || []).forEach((h, j) => {
      const L = nach(R1, h.von);
      h.a.forEach((a, i) => {
        const e = [];
        for (const x of [a[0], a[1]])
          for (const y of [a[2], a[3]]) for (const z of [a[4], a[5]]) e.push(um(L, [x, y, z]));
        // (a batten along the pile's y: as a stick between the middles of its ends)
        const m = [(a[0] + a[1]) / 2, (a[4] + a[5]) / 2];
        T.set(`leiste-${j}-${i}`, {
          id: `leiste-${j}-${i}`,
          name: 'Leiste unter dem Stapel',
          kg: 2,
          lager: 'holz',
          hilf: true,
          da: true,
          p: [{ t: 'stab', m: 'holz', von: um(L, [m[0], a[2], m[1]]), bis: um(L, [m[0], a[3], m[1]]), q: [a[1] - a[0], a[5] - a[4]] }], // prettier-ignore
        });
      });
    });
    const mitteV = L => [0, 1].map(k => L.reduce((s, t) => s + t.wo.m[k], 0) / Math.max(1, L.length)),
      alle = [...T.values()].filter(t => t.wo),
      MV = mitteV(alle);
    let G = [],
      zeit = 0;
    const K = {
      T,
      da: id => T.has(id),
      // every piece whose name begins like this, in their order
      je: (...anfang) => anfang.flatMap(a => [...T.keys()].filter(id => id === a || id.startsWith(a + '-'))),
      von: id => T.get(id).wo.m,
      nach: id => T.get(id).c,
      g(wer, art, an, n, x = {}) {
        G.push(Object.assign({ wer, art, an, n, dauer: 3, zeit }, x));
      },
      dann: () => zeit++,
      // from the middle of the building it stands in outwards – along the wall it belongs to
      aussen(id) {
        if (T.get(id).wo.n) return T.get(id).wo.n;
        const m = T.get(id).wo.m,
          d = [m[0] - MV[0], m[1] - MV[1]];
        return Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]) || 1, 0] : [0, Math.sign(d[1]) || 1];
      },
      // … and at the place it gets, outwards from the middle of those (L) it stands with there
      dort(id, L = alle.map(t => t.id)) {
        if (T.get(id).n) return T.get(id).n;
        const c = T.get(id).c,
          Q = L.map(k => T.get(k).c),
          d = [0, 1].map(k => c[k] - Q.reduce((s, q) => s + q[k], 0) / Q.length);
        return Math.abs(d[0]) > Math.abs(d[1]) ? [Math.sign(d[0]) || 1, 0] : [0, Math.sign(d[1]) || 1];
      },
      // the first of a kind is shown in full: loosened, taken, carried, laid down
      hol(id, wer, mit, { los = 'schrauben', n = null, nZiel = null, fest = null } = {}) {
        if (!T.has(id)) return;
        const t = T.get(id),
          v = t.wo.m,
          a = n || K.aussen(id);
        if (los) {
          K.g(wer, los, [v[0] + a[0] * 0.04, v[1] + a[1] * 0.04, Math.min(v[2] + 0.1, 2.15)], a, {
            teil: id,
            dauer: 4,
          });
          K.dann();
        }
        K.g(wer, 'holen', v, a, { teil: id, mit });
        K.g(wer, 'setzen', t.c, nZiel, { teil: id, mit });
        K.dann();
        if (fest) {
          const b = nZiel || a;
          K.g(wer, fest, [t.c[0] + b[0] * 0.04, t.c[1] + b[1] * 0.04, Math.min(t.c[2] + 0.1, 2.15)], b, {
            teil: id,
            dauer: 4,
          });
          if (mit != null) K.g(mit, 'halten', [t.c[0], t.c[1], Math.min(t.c[2], 1.5)], b, { dauer: 4 });
          K.dann();
        }
      },
      schritt(id, phase, titel, x, fn) {
        G = [];
        zeit = 0;
        if (fn) fn();
        const setzt = (x.setzt || []).filter(k => T.has(k) && !S.some(s => s.setzt.includes(k)));
        // (nothing of that kind here: no step)
        if (x.setzt && !setzt.length) return;
        S.push(Object.assign({ id, nr: S.length + 1, phase, titel, was: '', achten: '', fehler: '', sicher: '', werkzeug: [], material: [], leute: 2, minuten: 30, warten: 0, nimmt: [] }, x, { setzt, griffe: G })); // prettier-ignore
      },
    };
    o.schritte(K);
    // (nothing is forgotten: what no step names comes with the last one)
    const rest = [...T.values()].filter(t => t.wo && !S.some(s => s.setzt.includes(t.id))).map(t => t.id);
    if (rest.length && S.length) S[S.length - 1].setzt.push(...rest);
    return { v: 1, typ: o.typ || o.id, name: o.name, annahmen: o.annahmen || [], teile: [...T.values()], schritte: S, ohneHof: true, ankunft: o.ankunft ? (Array.isArray(o.ankunft[0]) ? o.ankunft.map(p => [...um(R1, [p[0], p[1], 0]).slice(0, 2), p[2] - gradVon(o.rahmen)]) : um(R1, [o.ankunft[0], o.ankunft[1], 0]).slice(0, 2)) : null }; // prettier-ignore
  }
  // ---------------------------------------------------------------- the garage ----------------------------------------------------------------
  // Falko's tin garage in its own frame (its middle the origin, the gate to +y; garden/garage.js draws it from 0 to 4): which nets belong to which sheet or bar
  const STREIFEN = [-1.0, 0, 1.0],
    drin = (x0, x1, y0, y1, z0, z1, e = 0.016) => b => b[0] >= x0 - 2 - e && b[1] <= x1 - 2 + e && b[2] >= y0 - 2 - e && b[3] <= y1 - 2 + e && b[4] >= z0 - e && b[5] <= z1 + e; // prettier-ignore
  const GARAGE = {
    // M: its materials { dach, stahl, weiss }; Z0: its floor, HW: the top of its walls
    regeln(M, Z0, HW) {
      const oben = HW + 0.55,
        // a roof sheet lies along its slope
        schraeg = s => b => {
          const w = Math.atan2(b[5] - b[4] - 0.03, b[1] - b[0]) * (s < 0 ? 1 : -1),
            e = [Math.cos(w), 0, Math.sin(w)];
          return { c: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2], A: [e, [0, 1, 0], [-e[2], 0, e[0]]], l: [Math.hypot(b[1] - b[0], b[5] - b[4] - 0.03), b[3] - b[2], 0.03] }; // prettier-ignore
        };
      return [
        { id: 'dach-w', name: 'Dachblech', art: 'dach', kg: 10, lager: 'blech', n: [-1, 0], passt: (b, m) => m === M.dach && b[1] < 0.1, schnitt: { achse: 'y', bei: [-1.045, 0, 1.045] }, mass: schraeg(-1) }, // prettier-ignore
        { id: 'dach-o', name: 'Dachblech', art: 'dach', kg: 10, lager: 'blech', n: [1, 0], passt: (b, m) => m === M.dach, schnitt: { achse: 'y', bei: [-1.045, 0, 1.045] }, mass: schraeg(1) }, // prettier-ignore
        {
          id: 'giebel-n',
          name: 'Giebelblech',
          art: 'giebel',
          kg: 5,
          lager: 'blech',
          n: [0, 1],
          passt: drin(0, 4, 3.95, 3.97, HW, oben),
        },
        {
          id: 'giebel-s',
          name: 'Giebelblech',
          art: 'giebel',
          kg: 5,
          lager: 'blech',
          n: [0, -1],
          passt: drin(0, 4, 0.03, 0.05, HW, oben),
        },
        { id: 'pfette', name: 'Pfette', kg: 7, lager: 'holz', je: true, n: b => [b[0] + b[1] < 0 ? -1 : 1, 0], passt: (b, m) => m === M.stahl && b[3] - b[2] > 3.5 && b[1] - b[0] < 0.06 && b[4] > HW - 0.1 }, // prettier-ignore
        {
          id: 'binder',
          name: 'Dachbinder',
          kg: 18,
          lager: 'holz',
          n: [-1, 0],
          passt: drin(0, 4, 1.93, 2.07, HW - 0.12, oben),
        },
        { id: 'ecke', name: 'Eckwinkel', kg: 4, lager: 'holz', je: true, n: b => [0, b[2] < 0 ? -1 : 1], passt: (b, m) => m === M.weiss && b[5] - b[4] > 2 && b[1] - b[0] < 0.075 && b[3] - b[2] < 0.075 }, // prettier-ignore
        // (the rail with its brackets, the struts behind the corner posts, the end stops; the guides at the foot of the leaves. tuer: one walks through between them – taken for a wall,
        // like the frame of the gate, it shut in whoever was inside, and he left through the nearest sheet)
        { id: 'schiene', name: 'Laufschiene', kg: 13, lager: 'holz', tuer: true, n: [0, 1], passt: b => b[2] >= 1.93 && b[3] <= 2.13 && ((b[4] > HW - 0.62 && b[5] > HW - 0.13 && (b[4] > HW - 0.09 || b[0] < -2 || b[1] > 2)) || (b[2] > 2.04 && b[5] < Z0 + 0.1 && Math.abs(b[0]) < 1.7)) }, // prettier-ignore
        { id: 'leiter', name: 'Leiter', kg: 9, lager: 'holz', n: [0, -1], passt: b => b[3] < -1.96 && b[2] > -2.1 && b[4] > 1.1 && b[5] < 1.62 && Math.abs(b[0]) < 1.62 }, // prettier-ignore
        { id: 'ziegel', name: 'Dachziegel', art: 'ziegel', kg: 16, lager: 'platten', n: [-1, 0], passt: b => b[1] < -1.98 && b[0] > -2.3 && b[5] < 0.6 && b[5] - b[4] > 0.1, schnitt: { achse: 'y', bei: STREIFEN } }, // prettier-ignore
        { id: 'rahmen', name: 'Torrahmen', kg: 8, lager: 'blech', tuer: true, n: [0, 1], passt: b => drin(0.69, 3.31, 3.87, 4.01, Z0, HW - 0.1)(b) && b[3] - b[2] > 0.1 }, // prettier-ignore
        {
          id: 'sturz',
          name: 'Blech über dem Tor',
          kg: 4,
          lager: 'blech',
          n: [0, 1],
          passt: drin(0.74, 3.26, 3.89, 3.99, HW - 0.13, HW),
        },
        {
          id: 'nord-w',
          name: 'Wandblech',
          art: 'wand',
          kg: 6,
          lager: 'blech',
          n: [0, 1],
          passt: drin(0.09, 0.77, 3.84, 3.99, Z0, HW),
        },
        {
          id: 'nord-o',
          name: 'Wandblech',
          art: 'wand',
          kg: 6,
          lager: 'blech',
          n: [0, 1],
          passt: drin(3.23, 3.91, 3.84, 3.99, Z0, HW),
        },
        { id: 'wand-w', name: 'Wandblech', art: 'wand', kg: 10, lager: 'blech', n: [-1, 0], passt: drin(0, 0.115, 0, 4, Z0, HW + 0.2), schnitt: { achse: 'y', bei: STREIFEN } }, // prettier-ignore
        { id: 'wand-o', name: 'Wandblech', art: 'wand', kg: 10, lager: 'blech', n: [1, 0], passt: drin(3.885, 4, 0, 4, Z0, HW + 0.2), schnitt: { achse: 'y', bei: STREIFEN } }, // prettier-ignore
        { id: 'wand-s', name: 'Wandblech', art: 'wand', kg: 10, lager: 'blech', n: [0, -1], passt: drin(0, 4, 0, 0.115, Z0, HW), schnitt: { achse: 'x', bei: STREIFEN } }, // prettier-ignore
      ];
    },
    // the piles: what comes down first lies lowest
    haufen(ids) {
      const je = (...A) => A.flatMap(a => ids.filter(id => id === a || id.startsWith(a + '-')));
      return [
        [
          { art: 'flach', ids: je('dach-w', 'dach-o') },
          { art: 'flach', ids: je('wand-w', 'wand-s') },
          { art: 'flach', ids: je('giebel', 'sturz', 'nord', 'wand-o') },
        ],
        [
          { art: 'flach', ids: je('tor', 'rahmen', 'ziegel') },
          { art: 'bund', ids: je('pfette', 'binder', 'schiene', 'ecke', 'leiter') },
        ],
      ];
    },
    ab(K) {
      const P = 'Abbauen';
      K.schritt(
        'tor',
        P,
        'Tor aushängen',
        {
          was: 'Beide Flügel aus der Laufschiene heben und neben die Garage legen. Jeder wiegt rund 26 Kilo, zu zweit geht das leicht. Leiter und Dachziegel von den Außenwänden gleich mitnehmen.',
          achten: 'Rollen und Schrauben kommen in eine Dose, auf der „Tor“ steht.',
          fehler: 'Einen Flügel allein aushängen. Er kippt, sobald die erste Rolle frei ist.',
          sicher: 'Handschuhe an, Blechkanten schneiden.',
          werkzeug: ['Maulschlüssel', 'Akkuschrauber', 'Handschuhe'],
          material: ['Dose für die Schrauben', 'Klebeband und Stift'],
          leute: 4,
          minuten: 30,
          setzt: K.je('tor', 'leiter', 'ziegel'),
        },
        () => {
          K.hol('tor-w', 0, 1, { n: [0, 1] });
          K.hol('tor-o', 2, 3, { n: [0, 1] });
        }
      );
      K.schritt(
        'dach',
        P,
        'Dachbleche abnehmen',
        {
          was: 'Die Schrauben auf den Pfetten lösen, dann Blech für Blech zur Traufe herunterziehen und ablegen. Es sind acht, jedes bekommt eine Nummer.',
          achten: 'Nummer und Seite auf jedes Blech schreiben: Dann passt hinten jedes Loch wieder.',
          fehler: 'Auf die Bleche steigen. Sie tragen nur über den Pfetten.',
          sicher: 'Nur bei Windstille. Ein Blech von zwei Quadratmetern ist ein Segel.',
          werkzeug: ['Akkuschrauber', 'zwei Leitern', 'Handschuhe'],
          material: ['Dose für die Schrauben', 'Wachsstift'],
          leute: 4,
          minuten: 120,
          setzt: K.je('dach-w', 'dach-o'),
        },
        () => {
          K.hol('dach-w-1', 0, 1);
          K.hol('dach-o-1', 2, 3);
        }
      );
      K.schritt(
        'gestell',
        P,
        'Giebel, Pfetten und Binder',
        {
          was: 'Erst die beiden Giebelbleche, dann die acht Pfetten, zuletzt den Binder in der Mitte.',
          achten: 'Solange der Binder steht, bleiben die Seitenwände gerade.',
          fehler: 'Den Binder zuerst lösen. Dann neigen sich die Wände nach innen.',
          sicher: 'Einer hält unten die Leiter.',
          werkzeug: ['Maulschlüssel', 'zwei Leitern'],
          material: ['Dose für die Schrauben'],
          leute: 4,
          minuten: 90,
          setzt: K.je('giebel', 'pfette', 'binder'),
        },
        () => {
          K.hol('giebel-n', 0, null);
          K.hol('pfette-1', 1, 2);
          K.hol('binder', 0, 3);
        }
      );
      K.schritt(
        'vorne',
        P,
        'Laufschiene und Torrahmen',
        {
          was: 'Die Schiene von den Haltern schrauben, dann den weißen Rahmen und das Blech über der Öffnung abnehmen.',
          achten: 'Die Schiene liegt gerade und nicht auf ihren Haltern.',
          fehler: 'Die Schiene an einem Ende tragen. Sie ist über fünf Meter lang und verbiegt sich.',
          sicher: '',
          werkzeug: ['Maulschlüssel', 'Akkuschrauber', 'Leiter'],
          material: ['Dose für die Schrauben'],
          leute: 2,
          minuten: 40,
          setzt: K.je('schiene', 'rahmen', 'sturz'),
        },
        () => {
          K.hol('schiene', 0, 1);
          K.hol('rahmen', 2, 3);
        }
      );
      K.schritt(
        'waende',
        P,
        'Wandbleche abnehmen',
        {
          was: 'Reihum von vorn nach hinten: Blech lösen, ablegen, das nächste. Die vier Ecken bleiben bis zuletzt stehen.',
          achten: 'Am Ende liegt alles nach Seiten sortiert auf Leisten, nichts im nassen Gras.',
          fehler: 'Eine Ecke zu früh wegnehmen. Dann steht der Rest frei und kippt.',
          sicher: 'Lose Bleche nie anlehnen, immer hinlegen.',
          werkzeug: ['Akkuschrauber', 'Handschuhe'],
          material: ['Dose für die Schrauben', 'Leisten zum Unterlegen'],
          leute: 4,
          minuten: 120,
          setzt: K.je('nord', 'wand-w', 'wand-o', 'wand-s', 'ecke'),
        },
        () => {
          K.hol('nord-w', 0, null);
          K.hol('wand-w-4', 0, 1);
          K.hol('wand-o-4', 2, 3);
        }
      );
    },
    rueber(K) {
      const P = 'Nach hinten',
        vonOben = L => L.slice().reverse();
      K.schritt(
        'bleche',
        P,
        'Bleche nach hinten tragen',
        {
          was: 'Zu zweit, hochkant und immer zwei Bleche auf einmal. Was unten liegen soll, zuerst.',
          achten: 'Hinten liegen die Stapel so, dass man rundherum gehen kann.',
          fehler: 'Die Bleche über die Wiese ziehen. Der Lack ist danach hin.',
          sicher: 'Handschuhe an. Bei Wind lieber einzeln.',
          werkzeug: ['Handschuhe'],
          material: ['Leisten zum Unterlegen'],
          leute: 4,
          minuten: 60,
          setzt: vonOben(K.je('dach-w', 'dach-o', 'wand-w', 'wand-s', 'giebel', 'sturz', 'nord', 'wand-o')),
        },
        () => {
          K.hol('dach-o-4', 0, 1, { los: null });
          K.hol('wand-s-4', 2, 3, { los: null });
        }
      );
      K.schritt(
        'stangen',
        P,
        'Tor, Rahmen und Stangen hinterher',
        {
          was: 'Die beiden Flügel zu zweit, dann Pfetten, Binder, Schiene und Ecken.',
          achten: 'Vorn bleibt nur die Betonplatte. Sie ist jetzt frei.',
          fehler: 'Kleinteile lose tragen. Die Dosen fahren in der Kiste mit.',
          sicher: 'Um die Obstbäume herum gehen, nicht darunter durch.',
          werkzeug: ['Handschuhe'],
          material: ['Kiste mit den Schraubendosen'],
          leute: 4,
          minuten: 45,
          setzt: vonOben(K.je('tor', 'rahmen', 'pfette', 'binder', 'schiene', 'ecke', 'leiter', 'ziegel')),
        },
        () => {
          K.hol('rahmen', 0, 1, { los: null });
          K.hol('schiene', 2, 3, { los: null });
        }
      );
    },
    auf(K) {
      const P = 'Aufstellen',
        an = id => ({ los: null, nZiel: K.dort(id), fest: 'schrauben' });
      K.schritt(
        'ecken',
        P,
        'Ecken und Torrahmen stellen',
        {
          was: 'Die vier Eckwinkel auf die Platten stellen, den Torrahmen dazwischen, das Blech darüber.',
          achten: 'Beide Diagonalen gleich lang: Dann ist die Garage rechtwinklig und die Bleche passen.',
          fehler: 'Gleich alles festziehen. Erst anheften, dann ausrichten.',
          sicher: '',
          werkzeug: ['Maßband', 'Wasserwaage', 'Akkuschrauber'],
          material: ['die Schrauben aus den Dosen', 'Winkel und Dübel'],
          leute: 4,
          minuten: 60,
          setzt: K.je('ecke', 'rahmen', 'sturz'),
        },
        () => {
          K.hol('ecke-1', 0, null, an('ecke-1'));
          K.hol('rahmen', 2, 3, an('rahmen'));
          K.g(1, 'wasserwaage', [...K.nach('ecke-1').slice(0, 2), 1.4], K.dort('ecke-1'), { dauer: 4 });
        }
      );
      K.schritt(
        'waende',
        P,
        'Wandbleche anschrauben',
        {
          was: 'Nach den Nummern, von den Ecken zur Mitte. Jedes Blech greift eine Welle über das vorige.',
          achten: 'Die Bleche stehen einen Fingerbreit über den Platten: So ziehen sie kein Wasser.',
          fehler: 'Neue Löcher bohren. Die alten passen, wenn die Reihenfolge stimmt.',
          sicher: 'Jedes Blech sofort mit zwei Schrauben sichern.',
          werkzeug: ['Akkuschrauber', 'Handschuhe'],
          material: ['die Schrauben aus den Dosen', 'neue Dichtscheiben'],
          leute: 4,
          minuten: 150,
          setzt: K.je('wand-w', 'wand-s', 'wand-o', 'nord'),
        },
        () => {
          K.hol('wand-w-1', 0, 1, an('wand-w-1'));
          K.hol('wand-o-1', 2, 3, an('wand-o-1'));
        }
      );
      K.schritt(
        'gestell',
        P,
        'Binder und Pfetten auflegen',
        {
          was: 'Der Binder kommt in die Mitte und hält die Seitenwände auseinander, darauf die acht Pfetten, dann die Giebelbleche.',
          achten: 'Die Pfetten liegen in einer Flucht. Eine Schnur vom ersten zum letzten zeigt es.',
          fehler: 'Eine Pfette nur auflegen. Der nächste Wind nimmt sie mit.',
          sicher: 'Einer hält unten die Leiter.',
          werkzeug: ['Maulschlüssel', 'zwei Leitern', 'Schnur'],
          material: ['die Schrauben aus den Dosen'],
          leute: 4,
          minuten: 100,
          setzt: K.je('binder', 'pfette', 'giebel'),
        },
        () => {
          K.hol('binder', 0, 1, { los: null, nZiel: [-1, 0] });
          K.hol('pfette-1', 2, 3, { los: null, nZiel: K.dort('pfette-1') });
        }
      );
      K.schritt(
        'dach',
        P,
        'Dach decken',
        {
          was: 'Von der Wetterseite weg decken, jedes Blech eine Welle über das vorige. Schrauben auf den Wellenbergen, nicht im Tal.',
          achten: 'Unter jeder Schraube liegt eine neue Dichtscheibe.',
          fehler: 'Die alten Löcher offen lassen. Wo keine Schraube mehr sitzt, kommt eine Niete mit Dichtung hinein.',
          sicher: 'Nur bei Windstille.',
          werkzeug: ['Akkuschrauber', 'zwei Leitern', 'Handschuhe'],
          material: ['neue Dichtscheiben', 'die Schrauben aus den Dosen'],
          leute: 4,
          minuten: 150,
          setzt: K.je('dach-w', 'dach-o'),
        },
        () => {
          K.hol('dach-w-1', 0, 1, an('dach-w-1'));
          K.hol('dach-o-1', 2, 3, an('dach-o-1'));
        }
      );
      K.schritt(
        'tor',
        P,
        'Schiene anschrauben, Tor einhängen',
        {
          was: 'Die Laufschiene genau waagrecht anschrauben, die Flügel einhängen und das Schloss wieder dran.',
          achten: 'Die Flügel bleiben stehen, wo man sie loslässt.',
          fehler: 'Die Schiene nach Augenmaß setzen. Dann rollt das Tor von allein auf.',
          sicher: 'Den Flügel erst loslassen, wenn beide Rollen sitzen.',
          werkzeug: ['Wasserwaage', 'Maulschlüssel', 'Leiter'],
          material: ['Schmierfett für die Rollen', 'Vorhängeschloss'],
          leute: 4,
          minuten: 60,
          setzt: K.je('schiene', 'tor', 'leiter', 'ziegel'),
        },
        () => {
          K.hol('schiene', 0, 1, an('schiene'));
          K.hol('tor-w', 0, 1, an('tor-w'));
          K.hol('tor-o', 2, 3, an('tor-o'));
        }
      );
    },
  };
  // ---------------------------------------------------------------- the base at its new place ----------------------------------------------------------------
  // kerb stones round 8 × 8 slabs on gravel, in the garage's frame (garden/garage.js SOCKEL)
  const FELD = 4.12 / 8,
    teiler = (von, schritt, n) => Array.from({ length: n - 1 }, (_, i) => von + schritt * (i + 1));
  const SOCKEL = {
    // M: its materials { platten, rand }
    regeln(M) {
      const rand = (id, f, n, achse) => ({ id, name: 'Randstein', art: 'rand', kg: 42, lager: 'stein', n, passt: (b, m) => m === M.rand && f(b), schnitt: { achse, bei: [-1.03, 0, 1.03] } }); // prettier-ignore
      return [
        rand('rand-w', b => b[1] < -2, [-1, 0], 'y'),
        rand('rand-o', b => b[0] > 2, [1, 0], 'y'),
        rand('rand-s', b => b[3] < -2, [0, -1], 'x'),
        rand('rand-n', b => b[2] > 2, [0, 1], 'x'),
        { id: 'platte', name: 'Gehwegplatte', art: 'platte', kg: 24, lager: 'stein', n: [0, 1], passt: (b, m) => m === M.platten, schnitt: [{ achse: 'x', bei: teiler(-2.06, FELD, 8) }, { achse: 'y', bei: teiler(-2.06, FELD, 8) }] }, // prettier-ignore
      ];
    },
    // four fields of gravel under them, as parts of the plan
    splitt: (z0, z1) => [[-2.06, 0, 0, 2.06], [0, 2.06, 0, 2.06], [-2.06, 0, -2.06, 0], [0, 2.06, -2.06, 0]].map((a, i) => ({ id: 'splitt-' + (i + 1), name: 'Splitt', kg: 300, lager: 'schuett', p: [{ t: 'box', m: 'kies', a: [...a, z0, z1] }] })), // prettier-ignore
    bauen(K) {
      const P = 'Boden';
      K.schritt(
        'rand',
        P,
        'Randsteine setzen',
        {
          was: 'Grasnarbe abheben, dann rundum sechzehn Randsteine in Magerbeton setzen. Sie halten den Splitt zusammen.',
          achten: 'Alle Oberkanten auf eine Höhe: Schnur spannen und mit der Wasserwaage prüfen.',
          fehler: 'Gleich mit den Platten anfangen. Ohne Rand wandern sie nach dem ersten Winter auseinander.',
          sicher: 'Handschuhe und feste Schuhe. Ein Stein wiegt gut vierzig Kilo: zu zweit heben.',
          werkzeug: ['Spaten', 'Gummihammer', 'Wasserwaage', 'Schnur'],
          material: ['16 Randsteine', '4 Säcke Magerbeton'],
          leute: 4,
          minuten: 180,
          setzt: K.je('rand-w', 'rand-s', 'rand-o', 'rand-n'),
        },
        () => {
          K.g(0, 'graben', [...K.nach('rand-w-1').slice(0, 2), 0], [-1, 0], { dauer: 4 });
          K.g(1, 'wasserwaage', [...K.nach('rand-w-1').slice(0, 2), 0.2], [-1, 0], { dauer: 4, zeit: 2 });
          K.g(2, 'klopfen', [...K.nach('rand-s-1').slice(0, 2), 0.2], [0, -1], { dauer: 4, zeit: 2 });
        }
      );
      K.schritt(
        'splitt',
        P,
        'Splitt einfüllen und abziehen',
        {
          was: 'Rund anderthalb Kubikmeter Splitt mit der Schubkarre einfüllen und mit einer geraden Latte abziehen.',
          achten: 'Zum Hof hin zwei Zentimeter Gefälle: Regen läuft hinaus.',
          fehler: 'In den abgezogenen Splitt treten. Jeder Tritt bleibt als Delle in der Platte.',
          sicher: '',
          werkzeug: ['Schubkarre', 'Schaufel', 'Abziehlatte'],
          material: ['1,5 m³ Splitt 2/5'],
          leute: 4,
          minuten: 120,
          setzt: K.je('splitt'),
        },
        () => {
          for (let i = 0; i < 4; i++)
            K.g(i, 'schaufeln', [...K.nach('splitt-' + (i + 1)).slice(0, 2), 0.1], null, { teil: 'splitt-' + (i + 1), dauer: 5, zeit: i >> 1 }); // prettier-ignore
          K.g(0, 'abziehen', [0, 0, 0.12], [0, 1], { dauer: 4, zeit: 3 });
        }
      );
      K.schritt(
        'platten',
        P,
        'Platten legen',
        {
          was: 'Vierundsechzig Gehwegplatten, fünfzig mal fünfzig, eine an die andere. Jede sitzt nach drei Schlägen mit dem Gummihammer.',
          achten: 'Immer von der gelegten Fläche aus weiterarbeiten, nie vom Splitt aus.',
          fehler: 'Ohne Fugen legen. Drei Millimeter braucht jede Platte zum Nachbarn.',
          sicher: 'Aus den Knien heben: Eine Platte wiegt gut zwanzig Kilo.',
          werkzeug: ['Gummihammer', 'Wasserwaage', 'Schnur', 'Handschuhe'],
          material: ['64 Gehwegplatten', 'Fugensand'],
          leute: 4,
          minuten: 240,
          setzt: K.je('platte'),
        },
        () => {
          K.g(1, 'klopfen', K.nach('platte-1'), [0, 1], { dauer: 4, zeit: 1 });
          K.g(3, 'wasserwaage', K.nach('platte-2'), [0, 1], { dauer: 4, zeit: 2 });
        }
      );
    },
  };
  // ---------------------------------------------------------------- what stands in the garage ----------------------------------------------------------------
  const INHALT = {
    regeln() {
      const gross = b => (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]);
      return [
        // the long shelf at the west wall with all that lies in it and hangs over it: four bays
        { id: 'regal', name: 'Regal mit Kisten', kg: 70, lager: 'platten', roll: true, n: [0, 1], passt: b => b[1] < -0.72 && b[2] > -1.9 && b[4] < 2.2, schnitt: { achse: 'y', bei: [-0.9, 0, 0.9] } }, // prettier-ignore
        { id: 'schrank', name: 'Regal mit Werkzeug', kg: 80, lager: 'platten', roll: true, n: [0, 1], passt: b => b[0] > 0.85 && b[2] > -1.25 && b[3] < 0.62 && b[4] < 2.2, schnitt: { achse: 'y', bei: [-0.3] } }, // prettier-ignore
        { id: 'bank', name: 'Werkbank', kg: 60, lager: 'platten', roll: true, n: [0, 1], passt: b => b[0] > -0.8 && b[1] < 0.98 && b[3] < -1.1 && b[5] < 1.25 }, // prettier-ignore
        { id: 'stueck', name: b => (gross(b) > 0.05 ? 'Gartengerät' : 'Kleinkram'), kg: b => Math.round(Math.min(18, Math.max(2, gross(b) * 90))), lager: 'platten', n: [0, 1], passt: () => true, haufen: 0.02, ab: 0.12 }, // prettier-ignore
      ];
    },
    raeumen(K) {
      const P = 'Leer räumen';
      K.schritt(
        'klein',
        P,
        'Werkzeug und Kleinkram heraustragen',
        {
          was: 'Erst alles, was lose steht, hängt und unter dem Dach liegt. Es kommt auf eine Plane neben der Garage.',
          achten: 'Kisten beschriften, bevor sie hinausgehen.',
          fehler: 'Alles auf einen Haufen. Beim Einräumen sucht man dann den ganzen Tag.',
          sicher: 'Benzin und Lacke in den Schatten stellen, nicht neben die Feuerstelle.',
          werkzeug: ['Handschuhe', 'Leiter'],
          material: ['Plane', 'Kisten', 'Stift'],
          leute: 4,
          minuten: 60,
          setzt: K.je('stueck', 'kanister'),
        },
        () => K.hol('stueck-1', 0, null, { los: null })
      );
      K.schritt(
        'gross',
        P,
        'Mäher, Regale und Werkbank hinausrollen',
        {
          was: 'Erst der Rasenmäher, dann ist die Mitte frei. Die Regale in Stücken auf ein Rollbrett kippen und hinausschieben, zuletzt die Werkbank.',
          achten: 'Oben leer räumen, unten darf etwas stehen bleiben: Dann kippt nichts.',
          fehler: 'Ein volles Regal am oberen Brett ziehen.',
          sicher: 'Einer schiebt, einer hält oben dagegen.',
          werkzeug: ['Rollbrett', 'Spanngurt'],
          material: ['zweite Plane zum Abdecken'],
          leute: 4,
          minuten: 60,
          setzt: K.je('maeher', 'schrank', 'regal', 'bank'),
        },
        () => {
          K.hol('maeher', 0, null, { los: null });
          K.hol('schrank-1', 1, null, { los: null });
          K.hol('regal-4', 2, null, { los: null });
        }
      );
    },
  };
  // ---------------------------------------------------------------- today's lean-to ----------------------------------------------------------------
  // in its own frame (garden/workshop.js draws it round MITTE; the open front to +y)
  const MITTE = [-2.2, -39.25];
  const UNTERSTAND = {
    MITTE,
    // M: its materials { well, klar, holz, ply, platten }
    regeln(M) {
      // what lies along the slope of the roof, higher in front
      const schraeg = dick => b => {
          const w = Math.atan2(b[5] - b[4] - dick, b[3] - b[2]),
            e = [0, Math.cos(w), Math.sin(w)];
          return { c: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2], A: [e, [-1, 0, 0], [0, -e[2], e[1]]], l: [Math.hypot(b[3] - b[2], b[5] - b[4] - dick), b[1] - b[0], dick] }; // prettier-ignore
        },
        x = b => b[1] - b[0],
        y = b => b[3] - b[2],
        z = b => b[5] - b[4],
        holz = f => (b, m) => m === M.holz && f(b),
        seite = b => [b[0] + b[1] < 0 ? -1 : 1, 0];
      return [
        { id: 'well', name: 'Wellplatte', art: 'dach', kg: 14, lager: 'platten', n: [0, 1], je: true, passt: (b, m) => m === M.well, mass: schraeg(0.02) }, // prettier-ignore
        { id: 'licht', name: 'Lichtplatte', art: 'dach', kg: 6, lager: 'platten', n: [0, 1], je: true, passt: (b, m) => m === M.klar && y(b) > 2.5, mass: schraeg(0.012) }, // prettier-ignore
        { id: 'latte', name: 'Dachlatte', kg: 4, lager: 'holz', n: [0, 1], je: true, passt: holz(b => x(b) > 5.2) },
        { id: 'sparren', name: 'Sparren', kg: 11, lager: 'holz', n: [0, 1], je: true, passt: holz(b => y(b) > 2.6), mass: schraeg(0.1) }, // prettier-ignore
        { id: 'pfette', name: 'Pfette', kg: b => (x(b) > 4 ? 32 : 12), lager: 'holz', n: b => [0, b[2] < 0 ? -1 : 1], je: true, passt: holz(b => x(b) > 1.7 && b[4] > 1.6) }, // prettier-ignore
        { id: 'buege', name: 'Kopfband', kg: 2, lager: 'holz', n: [0, 1], je: true, passt: holz(b => b[4] > 1.3 && x(b) > 0.3) }, // prettier-ignore
        { id: 'pfosten', name: 'Pfosten', kg: 11, lager: 'holz', n: b => [0, b[2] < 0 ? -1 : 1], je: true, passt: holz(b => z(b) > 1.6 && x(b) > 0.09 && x(b) < 0.3) }, // prettier-ignore
        // (the plate of the annex and its corner post touch at their ends: one net)
        { id: 'vorn', name: (b, k) => (k ? 'Pfette' : 'Pfosten'), art: 'vorn', kg: 12, lager: 'holz', n: [0, 1], passt: holz(b => z(b) > 1.6 && x(b) > 1.5), schnitt: { achse: 'z', bei: [2.08] } }, // prettier-ignore
        { id: 'rueck', name: 'Rückwand', art: 'wand', kg: 16, lager: 'platten', n: [0, -1], passt: (b, m) => m === M.ply && b[3] < -1.2 && x(b) > 4, schnitt: { achse: 'x', bei: [-2.15, -0.9, 0.35] } }, // prettier-ignore
        { id: 'anbau', name: 'Rückwand', art: 'wand', kg: 20, lager: 'platten', n: [0, -1], passt: (b, m) => m === M.ply && b[3] < -1.2 && x(b) > 1.5 }, // prettier-ignore
        { id: 'seite', name: 'Seitenwand', art: 'wand', kg: 22, lager: 'platten', n: [-1, 0], passt: (b, m) => m === M.ply && b[1] < -3.38 && y(b) > 1.2 }, // prettier-ignore
        { id: 'platte', name: 'Gehwegplatte', kg: 21, lager: 'stein', n: [0, 1], passt: (b, m) => m === M.platten, schnitt: [{ achse: 'x', bei: [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3] }, { achse: 'y', bei: [-0.75, -0.2, 0.35, 0.9] }] }, // prettier-ignore
        { id: 'stein', name: 'Stein unter dem Pfosten', kg: 6, lager: 'platten', n: seite, je: true, passt: b => b[5] < 0.07 && z(b) > 0.03 && x(b) > 0.15 && x(b) < 0.4 && y(b) < 0.4 }, // prettier-ignore
        { id: 'hinten', name: 'Holzreste hinter der Wand', kg: 7, lager: 'platten', n: [0, -1], passt: b => b[3] < -1.31 && b[5] < 1.3 && z(b) > 0.02, haufen: 0.12, ab: 0.16 }, // prettier-ignore
        { id: 'kram', name: 'Eimer, Kiste, Kleinkram', kg: 6, lager: 'platten', n: [0, 1], passt: b => b[4] < 0.85 && z(b) > 0.03 && b[2] > -1.23 && b[0] > -3.35 - 9 * (b[1] < -3.6) && Math.min(x(b), y(b)) > 0.005, haufen: 0.07, ab: 0.16 }, // prettier-ignore
      ];
    },
    haufen(ids) {
      const je = (...A) => A.flatMap(a => ids.filter(id => id === a || id.startsWith(a + '-')));
      return [
        [
          { art: 'flach', ids: je('well', 'licht') },
          { art: 'flach', ids: je('rueck', 'anbau', 'seite') },
          { art: 'bund', ids: je('kram', 'hinten', 'stein') },
        ],
        [
          { art: 'bund', ids: je('latte', 'pfette', 'vorn-2', 'sparren') },
          { art: 'bund', ids: je('pfosten', 'vorn-1', 'buege') },
        ],
        [{ art: 'flach', ids: je('platte'), je: 12 }],
      ];
    },
    ab(K) {
      const P = 'Abbauen';
      K.schritt(
        'kram',
        P,
        'Kleinkram wegtragen',
        {
          was: 'Eimer, Kisten und was sonst am Boden steht, kommt zuerst weg. Die Maschinen bleiben stehen und bekommen eine Plane.',
          achten: 'Am Ende ist der Boden so frei, dass die Leitern sicher stehen.',
          fehler: 'Über Kisten hinweg arbeiten.',
          sicher: 'Stecker ziehen, bevor jemand an den Wänden arbeitet.',
          werkzeug: ['Schubkarre'],
          material: ['Plane', 'Kisten'],
          leute: 4,
          minuten: 40,
          setzt: K.je('kram', 'hinten'),
        },
        () => {
          K.hol('kram-1', 0, null, { los: null });
          K.hol('kram-2', 1, null, { los: null });
        }
      );
      K.schritt(
        'dach',
        P,
        'Dach abdecken',
        {
          was: 'Die Schrauben auf den Latten lösen und die Wellplatten nach vorn herunterziehen, vom Rand zur Mitte.',
          achten: 'Die Platten liegen flach und auf Leisten: Sie kommen wieder aufs Dach.',
          fehler: 'Auf die Platten treten. Alte Wellplatten brechen ohne Warnung.',
          sicher:
            'Platten aus der Zeit vor 1993 können Asbest enthalten: nicht sägen, nicht brechen, erst prüfen lassen.',
          werkzeug: ['Akkuschrauber', 'zwei Leitern', 'Handschuhe'],
          material: ['Dose für die Schrauben'],
          leute: 4,
          minuten: 90,
          setzt: K.je('well', 'licht'),
        },
        () => {
          K.hol('well-1', 0, 1);
          K.hol('well-6', 2, 3);
        }
      );
      K.schritt(
        'gebaelk',
        P,
        'Latten, Sparren und Pfetten',
        {
          was: 'Von oben nach unten: fünf Latten, sechs Sparren, die Kopfbänder, zuletzt die vier Pfetten.',
          achten: 'Gerade Hölzer auf einen Stapel, krumme und angefaulte auf einen anderen.',
          fehler: 'Eine Pfette lösen, solange noch ein Sparren darauf liegt.',
          sicher: 'Die langen Pfetten zu zweit halten, bevor die letzte Schraube heraus ist.',
          werkzeug: ['Akkuschrauber', 'Kuhfuß', 'zwei Leitern'],
          material: ['Eimer für die Schrauben'],
          leute: 4,
          minuten: 120,
          setzt: K.je('latte', 'sparren', 'buege', 'pfette', 'vorn-2'),
        },
        () => {
          K.hol('latte-1', 0, 1);
          K.hol('sparren-1', 2, 3);
        }
      );
      K.schritt(
        'waende',
        P,
        'Wände und Pfosten',
        {
          was: 'Die Holzplatten der Rückwand samt Werkzeugtafeln im Ganzen abnehmen, dann die Pfosten von ihren Steinen heben.',
          achten: 'Das Werkzeug bleibt an seiner Tafel. So hängt es hinten gleich wieder richtig.',
          fehler: 'Die Pfosten umwerfen. Unten steckt meist noch eine Schraube.',
          sicher: '',
          werkzeug: ['Akkuschrauber', 'Kuhfuß'],
          material: ['Eimer für die Schrauben'],
          leute: 4,
          minuten: 90,
          setzt: K.je('rueck', 'anbau', 'seite', 'pfosten', 'vorn-1', 'stein'),
        },
        () => {
          K.hol('rueck-1', 0, 1);
          K.hol('pfosten-1', 2, null);
        }
      );
      K.schritt(
        'platten',
        P,
        'Gehwegplatten aufnehmen',
        {
          was: 'Platte für Platte mit dem Spaten anheben und mit der Schubkarre stapeln. Es sind siebzig, jede wiegt rund 20 Kilo.',
          achten: 'Hochkant tragen, nah am Körper.',
          fehler: 'Zu viele auf einmal. Vier Platten sind für eine Schubkarre genug.',
          sicher: 'Handschuhe und feste Schuhe.',
          werkzeug: ['Spaten', 'Schubkarre', 'Handschuhe'],
          material: [],
          leute: 4,
          minuten: 120,
          setzt: K.je('platte'),
        },
        () => {
          K.g(0, 'graben', K.von('platte-1'), [0, 1], { dauer: 4 });
        }
      );
    },
    auf(K) {
      const P = 'Aufstellen',
        an = id => ({ los: null, nZiel: K.dort(id), fest: 'schrauben' });
      K.schritt(
        'platten',
        P,
        'Boden legen',
        {
          was: 'Splitt fünf Zentimeter dick abziehen und die alten Platten mit engen Fugen darauflegen.',
          achten: 'Ein halber Zentimeter Gefälle je Meter zum Hof hin: Regen läuft hinaus, nicht hinein.',
          fehler: 'Auf Gras legen. Nach einem Winter liegt keine Platte mehr gerade.',
          sicher: 'Handschuhe und feste Schuhe.',
          werkzeug: ['Abziehlatte', 'Gummihammer', 'Wasserwaage', 'Schubkarre'],
          material: ['Splitt'],
          leute: 4,
          minuten: 180,
          setzt: K.je('platte'),
        },
        () => {
          K.g(1, 'klopfen', K.nach('platte-1'), [0, 1], { dauer: 4 });
        }
      );
      K.schritt(
        'pfosten',
        P,
        'Pfosten stellen',
        {
          was: 'Jeden Pfosten auf seinen Stein stellen, lotrecht ausrichten und mit einer Latte sichern.',
          achten: 'Die Wasserwaage an zwei Seiten anlegen.',
          fehler: 'Pfosten direkt ins Gras stellen. Sie faulen von unten.',
          sicher: 'Kein Pfosten steht frei: Einer hält, einer schraubt.',
          werkzeug: ['Wasserwaage', 'Akkuschrauber', 'Schnur'],
          material: ['Latten zum Abstützen'],
          leute: 4,
          minuten: 60,
          setzt: K.je('stein', 'pfosten', 'vorn-1'),
        },
        () => {
          K.hol('pfosten-1', 0, null, an('pfosten-1'));
          K.hol('pfosten-2', 2, null, an('pfosten-2'));
          K.g(1, 'wasserwaage', [...K.nach('pfosten-1').slice(0, 2), 1.4], K.dort('pfosten-1'), { dauer: 4 });
        }
      );
      K.schritt(
        'gebaelk',
        P,
        'Pfetten, Sparren und Latten',
        {
          was: 'Erst die Pfetten auf die Pfosten, dann die Sparren im alten Abstand, darauf die Latten. Die Kopfbänder machen das Ganze steif.',
          achten: 'Vorn ist das Dach vierzig Zentimeter höher als hinten.',
          fehler: 'Die Kopfbänder vergessen. Ohne sie wackelt der Unterstand.',
          sicher: 'Die langen Pfetten zu zweit heben.',
          werkzeug: ['Akkuschrauber', 'zwei Leitern'],
          material: ['Schrauben 6 × 120'],
          leute: 4,
          minuten: 150,
          setzt: K.je('pfette', 'vorn-2', 'buege', 'sparren', 'latte'),
        },
        () => {
          K.hol('pfette-1', 0, 1, an('pfette-1'));
          K.hol('sparren-1', 2, 3, { los: null, nZiel: [0, 1] });
        }
      );
      K.schritt(
        'dach',
        P,
        'Dach decken',
        {
          was: 'Die Wellplatten von Westen her auflegen, jede eine Welle über die vorige, und auf den Wellenbergen verschrauben.',
          achten: 'Vorn stehen alle Platten gleich weit über.',
          fehler: 'Die Schrauben zu fest ziehen. Dann reißt die Platte.',
          sicher: 'Nur bei Windstille.',
          werkzeug: ['Akkuschrauber', 'zwei Leitern', 'Handschuhe'],
          material: ['Schrauben mit Dichtscheibe'],
          leute: 4,
          minuten: 90,
          setzt: K.je('well', 'licht'),
        },
        () => {
          K.hol('well-1', 0, 1, { los: null, nZiel: [0, 1], fest: 'schrauben' });
        }
      );
      K.schritt(
        'waende',
        P,
        'Wände und Kleinkram',
        {
          was: 'Die Rückwand samt Werkzeugtafeln wieder anschrauben, dann die Seitenwand. Zum Schluss kommen die Kisten zurück.',
          achten: 'Unten bleiben fünf Zentimeter Luft, damit das Holz trocken bleibt.',
          fehler: 'Die Tafeln erst leer räumen und dann alles neu sortieren.',
          sicher: '',
          werkzeug: ['Akkuschrauber'],
          material: ['Schrauben 5 × 60'],
          leute: 4,
          minuten: 60,
          setzt: K.je('rueck', 'anbau', 'seite', 'hinten', 'kram'),
        },
        () => {
          K.hol('rueck-1', 0, 1, an('rueck-1'));
        }
      );
    },
  };
  // by how much a frame is turned, as a compass sees it (a heading in the site less this one is a heading in the frame)
  const gradVon = P => {
    const e = dreheQ(P.q, [1, 0, 0], [0, 0, 0]);
    return -Math.atan2(e[1], e[0]) / RAD;
  };
  return { mal, gegen, um, nach, zurueck, ort, ecken, haeufen, film, gradVon, GARAGE, UNTERSTAND, SOCKEL, INHALT };
})();
if (typeof window !== 'undefined') window.GGUMZUG = GGUMZUG;

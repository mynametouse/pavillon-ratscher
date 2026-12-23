// ===================== natur-aussen: strings of lights from point to point (GBKETTE, pure) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, … auf den Wiesen … stimmungsvolle Lichter“. A string
// is drawn like a way (gg/gg_zeichnen.js: click by click or in one stroke). Where a point lies at a tree the string is tied round its trunk, at a house it
// hangs on a hook under the eaves, everywhere else a post of its own stands in the grass; between them it sags as a cord with weight does.
//   GBKETTE.ARTEN                 the kinds: { id: { name, text, licht, eur (per metre) … } }
//   GBKETTE.stuetzen(P, U, o)     P: its points in site metres; U: { baeume: [[x, y, r, h] …], waende: [{ a, b, n, z }], posten: [[x, y, z, r] …] (posts
//                                 of other strings), frei(x, y): may a post stand there }; o: { h } → what carries it: [{ art: 'pfosten' | 'baum' | 'wand' | 'mast' (one of those posts), x, y, z, … }]
//   GBKETTE.bogen(a, b, durch, unten)   the cord between two of them: t (0 … 1) → [x, y, z]; not lower than unten
//   GBKETTE.typen, .klein         for gb_mehr_aussen.js
export const GBKETTE = (() => {
  const ARTEN = {
    birnen: {
      name: 'Lichterkette mit Birnen',
      text: 'Warme Birnen an schwarzem Kabel, von Baum zu Baum, vom Haus zum Pfosten – sie hängt durch wie auf einem Sommerfest.',
      licht: true,
      eur: 6.5,
      durch: 0.075,
    },
    punkte: {
      name: 'Feine Lichterkette',
      text: 'Hunderte kleine Lichtpunkte an einem dünnen Draht, für Geländer, Äste und über dem Sitzplatz.',
      licht: true,
      eur: 2.2,
      durch: 0.05,
    },
    lampions: {
      name: 'Lampions',
      text: 'Papierlampions in Creme, Rosé, Mint und Orange, jeder anders groß und anders hoch gehängt.',
      licht: true,
      eur: 9,
      durch: 0.07,
    },
    laternen: {
      name: 'Laternen am Seil',
      text: 'Kleine Glaslaternen mit Kerzen an einem Seil zwischen den Bäumen, verschieden tief.',
      licht: true,
      eur: 16,
      durch: 0.06,
    },
    // (no cord: lanterns in the boughs of every tree the line passes)
    baum: {
      name: 'Laternen im Baum',
      text: 'Glaslaternen mit Kerzen, verschieden hoch in die Äste gehängt. Eine kurze Linie durch die Krone ziehen.',
      licht: true,
      eur: 19,
      stueck: 6,
      durch: 0.06,
    },
    wimpel: {
      name: 'Wimpelkette aus Stoff',
      text: 'Genähte Wimpel aus alten Stoffen, die sich im Wind drehen – für Geburtstag und Gartenfest.',
      licht: false,
      eur: 3.5,
      durch: 0.065,
    },
    laub: {
      name: 'Girlande mit Rosen und Licht',
      text: 'Efeu und Eukalyptus, kleine Rosen dazwischen, darin eine feine Lichterkette.',
      licht: true,
      eur: 14,
      durch: 0.08,
    },
  };
  const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    // the nearest point of the stretch a–b
    fuss = (p, a, b) => {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = Math.max(0.04, Math.min(0.96, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1e-9)));
      return [a[0] + dx * t, a[1] + dy * t];
    };
  const NAH_BAUM = 1.4,
    NAH_WAND = 1.3,
    NAH_POST = 0.65,
    WEIT = 9.4; // a cord longer than this gets a post in between
  const ENG = 2.6; // posts of its own stand no closer than this, however many points a drawn line has
  function stuetzen(P, U = {}, o = {}) {
    const h = o.h || 2.7;
    const halt = p => {
      let best = null;
      for (const t of U.baeume || []) {
        const d = abst(p, t);
        if ((t[3] || 5) > 3 && d < NAH_BAUM && (!best || d < best.d)) best = { d, art: 'baum', t };
      }
      for (const w of U.waende || []) {
        const q = fuss(p, w.a, w.b),
          d = abst(p, q) * 1.05;
        if (d < NAH_WAND && (!best || d < best.d)) best = { d, art: 'wand', w, q };
      }
      // … a post that another string has already put up there
      for (const q of U.posten || []) {
        const d = abst(p, q);
        if (d < NAH_POST && (!best || d < best.d)) best = { d, art: 'mast', q };
      }
      if (best && best.art === 'mast')
        return { art: 'mast', x: best.q[0], y: best.q[1], z: best.q[2], r: best.q[3] || 0.036 };
      if (best && best.art === 'baum') {
        const t = best.t,
          r = Math.max(0.06, Math.min(0.26, (t[3] || 6) * 0.02));
        return { art: 'baum', x: t[0], y: t[1], z: Math.min(2.7, (t[3] || 6) * 0.55), r };
      }
      if (best)
        return {
          art: 'wand',
          x: best.q[0] + best.w.n[0] * 0.05,
          y: best.q[1] + best.w.n[1] * 0.05,
          z: Math.min(2.5, best.w.z - 0.1),
          n: best.w.n,
        };
      return { art: 'pfosten', x: p[0], y: p[1], z: h };
    };
    // what holds it, point by point; the same tree or nearly the same place counts once, a wall or a tree goes before a post
    const Q = [];
    P.forEach((p, i) => {
      const s = halt(p),
        v = Q[Q.length - 1],
        l = v ? Math.hypot(s.x - v.x, s.y - v.y) : 99,
        letzt = i === P.length - 1;
      if (l < 0.4) return;
      if (s.art === 'pfosten' && l < ENG) {
        if (!letzt || (v.art !== 'pfosten' && l < 1)) return;
        // the end of the line stays where it was drawn
        if (v.art === 'pfosten' && Q.length > 1) Q.pop();
      } else if (v && v.art === 'pfosten' && l < 1.6 && Q.length > 1) Q.pop();
      Q.push(s);
    });
    const out = [];
    for (const s of Q) {
      const v = out[out.length - 1];
      if (v) {
        const l = Math.hypot(s.x - v.x, s.y - v.y),
          n = Math.ceil(l / WEIT);
        for (let k = 1; k < n; k++) {
          // … not in the middle of a table: the next free spot along the line
          let t = k / n;
          for (let i = 0; U.frei && i < 17; i++) {
            const q = k / n + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25) / l;
            if (q > 0.12 && q < 0.88 && U.frei(v.x + (s.x - v.x) * q, v.y + (s.y - v.y) * q)) {
              t = q;
              break;
            }
          }
          out.push({ art: 'pfosten', x: v.x + (s.x - v.x) * t, y: v.y + (s.y - v.y) * t, z: h });
        }
      }
      out.push(s);
    }
    return out;
  }
  // a cord with weight: how far it hangs under the straight line grows with the span; the lowest point leans to the lower end. unten: it is drawn as tight
  // as it takes to stay above this height, so that one walks under it
  function bogen(a, b, durch = 0.07, unten = null) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      wo = Math.max(0.3, Math.min(0.7, 0.5 + ((a[2] - b[2]) / Math.max(1, l)) * 0.6)),
      k = Math.log(0.5) / Math.log(wo);
    let tief = 0.1 + l * durch + l * l * 0.004;
    if (unten !== null) {
      let eng = 9;
      for (let i = 2; i <= 18; i++) {
        const s = Math.pow(i / 20, k);
        eng = Math.min(eng, (a[2] + ((b[2] - a[2]) * i) / 20 - unten) / (4 * s * (1 - s)));
      }
      tief = Math.min(tief, Math.max(0.1 + l * 0.022, eng));
    }
    return t => {
      const s = Math.pow(Math.max(0, t), k);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - tief * 4 * s * (1 - s)];
    };
  }
  // ---------------- the type for the catalogue ----------------
  const ID = 'lichterkette-frei';
  const typen = (H, FEST) => [
    {
      id: ID,
      name: 'Lichterkette',
      gruppe: 'Licht am Seil',
      kind: 'klein',
      frei: 'linie',
      regal: 'Licht',
      luft: true, // it hangs over paths, beds and houses: no rule about what stands where concerns it (gb_regeln.js)
      text: 'Von Punkt zu Punkt gespannt: an Bäumen, unter der Traufe oder an eigenen Pfosten.',
      def: Object.assign(
        H({ w: 6, d: 0.6, h: 2.7, dach: 'pergola', neig: 0, ueb: 0, farbe: 'natur', innen: ID, regen: false }),
        {
          kette: 'birnen',
        }
      ),
      gr: [
        ['kurz', 4, 0.4, 2.7],
        ['mittel', 6, 0.6, 2.7],
        ['lang', 12, 1.2, 2.7],
      ],
      lim: { w: [0.5, 80], d: [0.1, 80], h: [1.8, 3.2] },
      breit: [0.2, 0.2, 0.2],
      fest: FEST,
      wahl: [
        {
          k: 'kette',
          name: 'Art',
          def: 'birnen',
          opt: Object.entries(ARTEN).map(([id, a]) => ({ id, name: a.name, text: a.text })),
        },
      ],
      form: r => ({
        p: [
          [-r.w / 2, 0],
          [r.w / 2, 0],
        ],
        b: 0.2,
      }),
      karten: Object.entries(ARTEN).map(([id, a]) => ({
        id,
        name: a.name,
        text: a.text,
        o: { kette: id },
        // (its picture on the card: one short span between two posts, seen from near)
        f: {
          p: [
            [-1.25, 0.08],
            [1.25, -0.08],
          ],
          b: 0.2,
        },
      })),
      zeichen: { fuell: '#ffcf87' },
    },
  ];
  // what the rest of the program reads of it: its name, its list; it stands nowhere in the way
  function baue(K, T0, o, B) {
    const A = ARTEN[o.kette] || ARTEN.birnen,
      p = (o.f && o.f.p) || [
        [-o.w / 2, 0],
        [o.w / 2, 0],
      ];
    let l = 0;
    for (let i = 1; i < p.length; i++) l += abst(p[i - 1], p[i]);
    if (A.stueck) K.fl('Garten', 'Seil und Licht: ' + A.name, A.stueck, 'Stück');
    else {
      K.fl('Garten', 'Seil und Licht: ' + A.name, Math.round(l * 1.08 * 10) / 10, 'm');
      K.fl('Garten', 'Pfosten für die Lichterkette', Math.max(2, Math.ceil(l / 8) + 1), 'Stück');
    }
    B.top = o.h;
    B.bare = false;
    B.name = A.name;
    B.haengt = true;
    return B;
  }
  return { ID, ARTEN, stuetzen, bogen, typen, klein: { [ID]: baue } };
})();
if (typeof window !== 'undefined') window.GBKETTE = GBKETTE;

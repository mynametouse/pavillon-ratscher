// ===================== echt-bauen baukasten 5: free buildings to start from and to change (GBFREIBSP, pure) =====================
// Falko, 22.12.2026: a lookout at a tree, a bridge over the brook, a rope bridge between two platforms – and „alles was sich mit
// fantasieren Garten machen lässt, auch verrücktes originelles“: a room on stilts, a lookout of two decks, a swing, a herb castle of
// stones with a basin; and the empty start. Each is only a list of parts as the kit itself makes them (gbau/gb_frei.js) – every one can be taken, changed, taken away.
// The measures below are plain carpentry: what stands on what follows from the heights, and the calculation (gb_frei_statik.js) finds
// nothing to complain about – a test holds that.
import { GBFREI as F } from './gb_frei.js';
export const GBFREIBSP = (() => {
  const T = -0.8, // footings reach 80 cm down …
    O = 0.06; // … and 6 cm out of the ground, with the post's shoe
  const teil = (k, a, b, o = {}) => Object.assign({ k, a, b }, o),
    fuss = (x, y, q = [40, 40]) => teil('fundament', [x, y, T], [x, y, O], { q }),
    pfosten = (x, y, z, q = [10, 10], von = O) => teil('pfosten', [x, y, von], [x, y, z], { q }),
    // a lying timber along x or y, its underside at the height z
    quer = (x0, x1, y, z, q = [8, 16]) => teil('balken', [x0, y, z + q[1] / 200], [x1, y, z + q[1] / 200], { q }),
    laengs = (x, y0, y1, z, q = [8, 16]) => teil('balken', [x, y0, z + q[1] / 200], [x, y1, z + q[1] / 200], { q }),
    // a brace at 45° between a post's side (the post at x, y with half its width h) and a timber's underside z; dx, dy: which way
    strebe = (x, y, h, z, l, dx, dy, q = [8, 8]) =>
      teil('strebe', [x + dx * h, y + dy * h, z - l], [x + dx * (h + l), y + dy * (h + l), z], { q });
  // ---- 1. the lookout round a tree: 3,2 × 3,2 m, 2,5 m up, an opening for the trunk, a ladder, a railing ----
  function podest({ stamm = 0.45, hoch = 2.5 } = {}) {
    const L = [],
      a = 1.3, // the posts stand 2,6 m apart
      d = 4, // deck boards 4 cm: they span the side of the opening
      zD = hoch - d / 100, // top of the joists
      zJ = zD - 0.16, // underside of the joists 6 × 16
      zB = zJ - 0.2, // underside of the beams 10 × 20
      r = Math.round((stamm / 2 + 0.18) * 20) / 20, // the trunk grows and sways: 18 cm free all round
      e = 1.6;
    for (const x of [-a, a])
      for (const y of [-a, a]) {
        L.push(fuss(x, y), pfosten(x, y, zB, [12, 12]));
        L.push(strebe(x, y, 0.06, zB, 0.7, 0, -Math.sign(y), [8, 10])); // along the beams …
        L.push(strebe(x, y, 0.06, zJ, 0.85, -Math.sign(x), 0, [8, 10])); // … and along the joists over the posts
      }
    for (const x of [-a, a]) L.push(laengs(x, -e, e, zB, [10, 20]));
    const js = [a, r + 0.06, (a + r + 0.06) / 2];
    for (const y of [...js.map(v => -v), ...js].sort((p, q) => p - q)) L.push(quer(-e, e, y, zJ, [6, 16]));
    const z = zD + d / 200,
      deck = (x0, x1, y0, y1) =>
        teil('dielen', [(x0 + x1) / 2, y0, z], [(x0 + x1) / 2, y1, z], { q: [Math.round((x1 - x0) * 100), d] });
    L.push(deck(-e, -r, -e, e), deck(r, e, -e, e), deck(-r, r, r, e), deck(-r, r, -e, -r));
    // the railing on the edge, open 60 cm at the front for the ladder
    const g = e - 0.06,
      gel = (x0, y0, x1, y1) => teil('gelaender', [x0, y0, hoch], [x1, y1, hoch], { q: [8, 100] });
    L.push(gel(-g, -g, g, -g), gel(-g, -g + 0.06, -g, g - 0.06), gel(g, -g + 0.06, g, g - 0.06));
    L.push(gel(-g, g, 0.5, g), gel(1.14, g, g, g));
    L.push(teil('leiter', [0.82, e + 0.06 + hoch * 0.36, 0], [0.82, e + 0.03, hoch], { q: [50, 8] }));
    return L;
  }
  // ---- 2. a footbridge: two beams from bank to bank on footings, boards across, a railing on both sides ----
  function bruecke({ weit = 4, breit = 1.3 } = {}) {
    const L = [],
      h = weit > 4.6 ? [12, 24] : [10, 20],
      a = weit / 2 + 0.25,
      y = breit / 2 - 0.2,
      z0 = 0.1, // underside of the beams: a hand's breadth over the bank
      zB = z0 + h[1] / 100,
      d = 4;
    for (const x of [-a + 0.2, a - 0.2])
      for (const s of [-1, 1]) L.push(teil('fundament', [x, s * y, T], [x, s * y, z0], { q: [40, 40] }));
    for (const s of [-1, 1]) L.push(quer(-a, a, s * y, z0, h));
    // the boards lie across: they run along y
    L.push(
      teil('dielen', [0, -breit / 2, zB + d / 200], [0, breit / 2, zB + d / 200], { q: [Math.round(2 * a * 100), d] })
    );
    for (const s of [-1, 1])
      L.push(
        teil(
          'gelaender',
          [-a + 0.05, s * (breit / 2 - 0.07), zB + d / 100],
          [a - 0.05, s * (breit / 2 - 0.07), zB + d / 100],
          {
            q: [8, 100],
          }
        )
      );
    // a flat stone as a step at both ends
    for (const s of [-1, 1])
      L.push(teil('stein', [s * (a + 0.24), 0, -0.05], [s * (a + 0.24), 0, 0.17], { q: [40, 90] }));
    return L;
  }
  // ---- 3. a rope bridge between two platforms ----
  function seilbruecke({ weit = 5, hoch = 1.26 } = {}) {
    const L = [],
      d = 2.8,
      zD = hoch - d / 100,
      zJ = zD - 0.12, // joists 6 × 12
      zB = zJ - 0.16; // beams 8 × 16
    for (const s of [-1, 1]) {
      // the platform: 1,5 m deep, its inner edge at the rope bridge; t: from that edge outwards
      const X = t => s * (weit / 2 + t),
        von = (t0, t1) => [Math.min(X(t0), X(t1)), Math.max(X(t0), X(t1))],
        B = 0.8,
        p = 0.56,
        [x0, x1] = von(0, 1.44);
      for (const y of [-p, p]) {
        const n = Math.sign(y);
        // two tall posts at the inner edge hold the ropes, the outer ones stand under the beams
        L.push(fuss(X(0.06), y, [50, 50]), pfosten(X(0.06), y, hoch + 1.1, [12, 12]));
        L.push(fuss(X(1.25), y, [60, 60]), pfosten(X(1.25), y, zB, [12, 12]));
        // the beam: over the edge of the outer post, bolted to the side of the inner one
        L.push(quer(x0, x1, y + n * 0.1, zB));
        // a steel rope from the inner post, under the deck, down to the outer footing: it takes the pull of the bridge
        L.push(teil('seil', [X(0.12), y, zJ - 0.03], [X(1.17), y, O + 0.02], { q: [1.2, 1.2], v: 'stahl', s: 0 }));
        L.push(strebe(X(1.25), y, 0.06, zB, 0.45, 0, -n));
      }
      L.push(laengs(X(1.25), -p + 0.06, p - 0.06, zB, [8, 16]));
      for (const t of [0.17, 0.56, 0.98, 1.4]) L.push(laengs(X(t), -B, B, zJ, [6, 12]));
      // boards along the bridge: between the tall posts to the very edge, beside them up to the first joist
      const z = zD + d / 200,
        deck = (t0, t1, a, b) =>
          teil('dielen', [von(t0, t1)[0], (a + b) / 2, z], [von(t0, t1)[1], (a + b) / 2, z], {
            q: [Math.round((b - a) * 100), d],
          });
      L.push(deck(0.13, 1.44, -0.49, 0.49), deck(0.14, 1.44, -B, -0.5), deck(0.14, 1.44, 0.5, B));
      for (const y of [-B + 0.05, B - 0.05])
        L.push(teil('gelaender', [von(0.14, 1.44)[0], y, hoch], [von(0.14, 1.44)[1], y, hoch], { q: [8, 100] }));
      L.push(teil('treppe', [X(1.44 + 1.8), 0, 0], [X(1.44), 0, hoch], { q: [80, 24] }));
    }
    L.push(teil('haengesteg', [-weit / 2 - 0.12, 0, hoch], [weit / 2 + 0.12, 0, hoch], { q: [100, 1.6], s: weit / 9 }));
    return L;
  }
  // ---- 4. a room on stilts: posts from the footing to the roof, floor beams bolted beside them, three walls of sheets that brace it ----
  function stelzenhaus({ hoch = 1.9 } = {}) {
    const L = [],
      a = 1.15, // the posts stand 2,3 m apart
      p = 14,
      h = p / 200,
      d = 2.8,
      zD = hoch - d / 100,
      zJ = zD - 0.16, // joists 8 × 16
      zB = zJ - 0.2, // beams 8 × 20
      yB = a + h + 0.04, // … beside the posts
      r = a - h, // clear between the posts
      vorn = hoch + 2.3,
      hinten = hoch + 2,
      l = 0.95;
    for (const x of [-a, a])
      for (const y of [-a, a]) {
        const sx = Math.sign(x),
          sy = Math.sign(y);
        L.push(fuss(x, y, [70, 70]), pfosten(x, y, y > 0 ? vorn : hinten, [p, p]));
        // braces beside the posts: up to the beam, up to the outer joist
        L.push(teil('strebe', [x, sy * yB, zB - l], [x - sx * l, sy * yB, zB], { q: [8, 10] }));
        L.push(teil('strebe', [x - sx * (h + 0.04), y, zJ - l], [x - sx * (h + 0.04), y - sy * l, zJ], { q: [8, 10] }));
      }
    for (const s of [-1, 1]) L.push(quer(-1.35, 1.35, s * yB, zB, [8, 20]));
    for (const t of [-1, -0.5, 0, 0.5, 1]) L.push(laengs(t * (r - 0.04), -1.4, 1.9, zJ, [8, 16]));
    L.push(teil('dielen', [-r, 0.41, zD + d / 200], [r, 0.41, zD + d / 200], { q: [298, d] }));
    // walls: sheets screwed to the inside of the posts, behind and on both sides
    const w = 1.8 / 200,
      wand = (x, y, b, r0) => teil('platte', [x, y, hoch], [x, y, hoch + 2], { q: [b, 1.8], r: r0 });
    L.push(wand(0, -(r - w), Math.round((a + h) * 200), 0));
    for (const s of [-1, 1]) L.push(wand(s * (r - w), 0.079, 228, 90));
    // the roof falls to the back
    L.push(quer(-1.4, 1.4, a, vorn, [10, 16]), quer(-1.4, 1.4, -a, hinten, [10, 16]));
    const n = Math.atan2(vorn - hinten, 2 * a),
      z = y => hinten + 0.16 + (y + a) * Math.tan(n) + 0.06 / Math.cos(n);
    L.push(teil('dach', [0, -1.45, z(-1.45)], [0, 1.6, z(1.6)], { q: [290, 12], v: 'blech' }));
    // the balcony: a railing, the ladder beside it
    L.push(teil('gelaender', [-1, 1.84, hoch], [0.4, 1.84, hoch], { q: [8, 100] }));
    for (const s of [-1, 1])
      L.push(teil('gelaender', [s * 1.02, a + h + 0.02, hoch], [s * 1.02, 1.78, hoch], { q: [8, 100] }));
    L.push(teil('leiter', [0.7, 1.93 + hoch * 0.36, 0], [0.7, 1.93, hoch], { q: [50, 8] }));
    return L;
  }
  // ---- 5. a lookout of two decks, the upper one 4,2 m up: every storey with braces of its own, heavy footings against the wind ----
  function turm({ unten = 2.2, oben = 4.2 } = {}) {
    const L = [],
      a = 1,
      p = 14,
      h = p / 200,
      l = 0.9,
      yB = a + h + 0.04,
      r = a - h,
      xj = r - 0.04,
      gel = (x0, y0, x1, y1, z) => teil('gelaender', [x0, y0, z], [x1, y1, z], { q: [8, 100] });
    for (const x of [-a, a]) for (const y of [-a, a]) L.push(fuss(x, y, [80, 80]), pfosten(x, y, oben + 1, [p, p]));
    for (const z of [unten, oben]) {
      const o = z === oben,
        d = o ? 4 : 2.8, // the upper boards span the way up beside them
        zD = z - d / 100,
        zJ = zD - 0.14,
        zB = zJ - 0.18,
        m = zD + d / 200;
      for (const x of [-a, a])
        for (const y of [-a, a]) {
          const sx = Math.sign(x),
            sy = Math.sign(y);
          L.push(teil('strebe', [x, sy * yB, zB - l], [x - sx * l, sy * yB, zB], { q: [8, 10] }));
          L.push(
            teil('strebe', [x - sx * (h + 0.04), y, zJ - l], [x - sx * (h + 0.04), y - sy * l, zJ], { q: [8, 10] })
          );
        }
      for (const s of [-1, 1]) L.push(quer(-1.2, 1.2, s * yB, zB, [8, 18]));
      for (const x of o ? [-xj, -0.42, 0.06, xj] : [-xj, -xj / 2, 0, xj / 2, xj])
        L.push(laengs(x, -1.25, 1.25, zJ, [8, 14]));
      if (!o) L.push(teil('dielen', [-r, 0, m], [r, 0, m], { q: [250, d] }));
      // (the way up comes through at the front right)
      else
        L.push(
          teil('dielen', [-r, -0.4, m], [r, -0.4, m], { q: [170, d] }),
          teil('dielen', [-r, 0.85, m], [0.12, 0.85, m], { q: [80, d] })
        );
      const g = r - 0.02;
      L.push(
        gel(-g, -1.2, g, -1.2, z),
        gel(-g, 1.2, o ? 0.08 : g, 1.2, z),
        gel(r - 0.04, -g, r - 0.04, o ? 0.4 : g, z)
      );
      if (o) L.push(gel(-r + 0.04, -g, -r + 0.04, g, z));
      else for (const s of [-1, 1]) L.push(gel(-r + 0.04, s * 0.31, -r + 0.04, s * g, z));
    }
    L.push(teil('leiter', [-r - 0.03 - unten * 0.36, 0, 0], [-r - 0.03, 0, unten], { q: [50, 8] }));
    L.push(teil('leiter', [0.5, 1.18, unten], [0.5, 0.48, oben], { q: [50, 8] }));
    return L;
  }
  // ---- 6. a swing: leaning legs of round timber, tied twice, the beam braced to the upper tie, a board on two ropes ----
  function schaukel({ hoch = 2.5 } = {}) {
    const L = [],
      b = 1.5, // where the legs meet the beam
      e = 0.45, // … and how much wider they stand
      tief = 1.2,
      x = z => b + e * (1 - (z - O) / (hoch - O)),
      riegel = (s, z, y) => teil('balken', [s * (x(z) - 0.11), -y, z], [s * (x(z) - 0.11), y, z], { q: [8, 12] });
    for (const s of [-1, 1]) {
      for (const v of [-1, 1])
        L.push(
          fuss(s * (b + e), v * tief),
          teil('rund', [s * (b + e), v * tief, O], [s * b, v * 0.12, hoch], { q: [14, 14] })
        );
      L.push(riegel(s, 1.05, 0.85), riegel(s, 1.85, 0.55));
    }
    const u = hoch - 0.1; // the beam lies between the heads of the legs
    L.push(teil('balken', [-b - 0.3, 0, u + 0.12], [b + 0.3, 0, u + 0.12], { q: [14, 24] }));
    for (const s of [-1, 1]) {
      const x0 = x(1.85) - 0.15;
      L.push(teil('strebe', [s * x0, 0, 1.83], [s * (x0 - 0.57), 0, u], { q: [8, 10] }));
      L.push(teil('seil', [s * 0.27, 0, u], [s * 0.27, 0, 0.52], { q: [1.6, 1.6], v: 'tau', s: 0 }));
    }
    L.push(teil('brett', [-0.36, 0, 0.5], [0.36, 0, 0.5], { q: [20, 4] }));
    return L;
  }
  // ---- 7. dry stone: a raised bed and a basin beside it, course on course, every joint covered by the next stone ----
  function burg() {
    const L = [],
      t = 0.3, // the wall is 30 cm thick, a course 20 cm high
      h = 0.2,
      stein = (x, y, z, b, d) =>
        L.push(teil('stein', [x, y, z], [x, y, z + h], { q: [Math.round(b * 100), Math.round(d * 100)], v: 'quader' })),
      reihe = (l, vor) => {
        const out = vor ? [[0, vor]] : [];
        for (let p = vor; p < l - 0.001; p += 0.4) out.push([p, Math.min(l, p + 0.4)]);
        return out;
      },
      ring = (x0, x1, y0, y1, lagen) => {
        for (let i = 0; i < lagen; i++) {
          const z = i * h,
            [w, d] = [x1 - x0, y1 - y0];
          // the long sides take the corners in one course, the short sides in the next
          if (i % 2 === 0) {
            for (const [p, q] of reihe(w, 0))
              for (const y of [y0 + t / 2, y1 - t / 2]) stein(x0 + (p + q) / 2, y, z, q - p, t);
            for (const [p, q] of reihe(d - 2 * t, 0))
              for (const x of [x0 + t / 2, x1 - t / 2]) stein(x, y0 + t + (p + q) / 2, z, t, q - p);
          } else {
            for (const [p, q] of reihe(d, 0.2))
              for (const x of [x0 + t / 2, x1 - t / 2]) stein(x, y0 + (p + q) / 2, z, t, q - p);
            for (const [p, q] of reihe(w - 2 * t, 0.1))
              for (const y of [y0 + t / 2, y1 - t / 2]) stein(x0 + t + (p + q) / 2, y, z, q - p, t);
          }
        }
      };
    ring(-1.8, 0.2, -0.8, 0.8, 3);
    ring(0.2, 1.8, -0.8, 0.8, 2);
    L.push(teil('erde', [-0.8, 0, 0], [-0.8, 0, 0.55], { q: [138, 98], v: 'kasten' }));
    L.push(teil('wasser', [1, 0, 0], [1, 0, 0.33], { q: [98, 98] }));
    return L;
  }
  const BEISPIELE = [
    {
      id: 'podest',
      gruppe: 'Hoch hinaus',
      name: 'Aussichtspodest am Baum',
      text: 'Deck in 2,5 m Höhe rund um einen Stamm: vier Pfosten mit Streben, Leiter, Geländer. Der Baum trägt nichts – er wächst und schwankt.',
      baue: podest,
    },
    {
      id: 'stelzenhaus',
      gruppe: 'Hoch hinaus',
      name: 'Haus auf Stelzen',
      text: 'Ein Zimmer in 1,9 m Höhe: Pfosten vom Fundament bis unters Dach, drei Wände aus Platten, die es steif machen, Blechdach, Balkon mit Leiter.',
      baue: stelzenhaus,
    },
    {
      id: 'turm',
      gruppe: 'Hoch hinaus',
      name: 'Ausguck mit zwei Decks',
      text: 'Zwei Decks übereinander, das obere 4,2 m hoch: jede Ebene mit eigenen Streben, schwere Fundamente gegen den Wind.',
      baue: turm,
    },
    {
      id: 'bruecke',
      gruppe: 'Hinüber',
      name: 'Brücke über den Bach',
      text: 'Zwei Balken von Ufer zu Ufer auf vier Fundamenten, Bohlen quer darauf, Geländer auf beiden Seiten.',
      baue: bruecke,
    },
    {
      id: 'seilbruecke',
      gruppe: 'Hinüber',
      name: 'Seilbrücke zwischen zwei Podesten',
      text: 'Hängender Steg an Stahlseilen, der kräftig zieht: Abspannseile leiten den Zug in die hinteren Fundamente.',
      baue: seilbruecke,
    },
    {
      id: 'schaukel',
      gruppe: 'Spielen und Pflanzen',
      name: 'Schaukel',
      text: 'Zwei schräge Böcke aus Rundholz, ein kräftiger Balken, ein Brett an zwei Tauen.',
      baue: schaukel,
    },
    {
      id: 'burg',
      gruppe: 'Spielen und Pflanzen',
      name: 'Kräuterburg mit Wasserbecken',
      text: 'Steine trocken gestapelt, jede Fuge vom nächsten Stein überdeckt: ein Hochbeet und ein Becken, gehalten allein vom Gewicht.',
      baue: burg,
    },
    {
      id: 'leer',
      gruppe: 'Selbst anfangen',
      name: 'Leer anfangen',
      text: 'Vier Fundamente im Rechteck – darauf Pfosten, Balken und was dir einfällt.',
      baue: () => [-1, 1].flatMap(x => [-1, 1].map(y => fuss(x, y))),
    },
  ];
  const baue = (id, o) => {
    const B = BEISPIELE.find(e => e.id === id);
    return B ? F.zentriere(F.norm(B.baue(o))).L : null;
  };
  return { BEISPIELE, baue };
})();
if (typeof window !== 'undefined') window.GBFREIBSP = GBFREIBSP;

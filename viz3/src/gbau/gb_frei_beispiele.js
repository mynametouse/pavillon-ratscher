// ===================== echt-bauen baukasten 5: free buildings to start from and to change (GBFREIBSP, pure) =====================
// Three examples (Falko, 22.12.2026: a lookout at a tree, a bridge over the brook, a rope bridge between two platforms) and the empty
// start. Each is only a list of parts as the kit itself makes them (gbau/gb_frei.js) – every one can be taken, changed, taken away.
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
      L.push(teil('treppe', [X(1.44 + 1.6), 0, 0], [X(1.44), 0, hoch], { q: [80, 24] }));
    }
    L.push(teil('haengesteg', [-weit / 2 - 0.12, 0, hoch], [weit / 2 + 0.12, 0, hoch], { q: [100, 1.6], s: weit / 9 }));
    return L;
  }
  const BEISPIELE = [
    {
      id: 'podest',
      name: 'Aussichtspodest am Baum',
      text: 'Deck in 2,5 m Höhe rund um einen Stamm: vier Pfosten mit Streben, Leiter, Geländer. Der Baum trägt nichts – er wächst und schwankt.',
      baue: podest,
    },
    {
      id: 'bruecke',
      name: 'Brücke über den Bach',
      text: 'Zwei Balken von Ufer zu Ufer auf vier Fundamenten, Bohlen quer darauf, Geländer auf beiden Seiten.',
      baue: bruecke,
    },
    {
      id: 'seilbruecke',
      name: 'Seilbrücke zwischen zwei Podesten',
      text: 'Hängender Steg an Stahlseilen, der kräftig zieht: Abspannseile leiten den Zug in die hinteren Fundamente.',
      baue: seilbruecke,
    },
    {
      id: 'leer',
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

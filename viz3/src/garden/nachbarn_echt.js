// ===================== lage (22.12.2026): the neighbours at their real place – data, pure, imports nothing (NACHBARN) =====================
// Falko, 22.12.2026: „… und auch wie die Nachbargrundstücke angeordnet sind. Das stimmt nicht wirklich.“ Used only with ?lage=echt (core/gartenrahmen.js
// LAGE.an); off, garden/hof_hubert.js and npc/** keep their own numbers. All of it in the WORLD's coordinates (GEOMAN.xf: x east, y north, metres) –
// the neighbours belong to the world, they do not turn with the garden.
// Sources: building outlines of the official map (ALKIS simplified, © GDI-Th, dl-de/by-2-0, ±0.3 m) and the aerial photo DOP 20 cm of 07.04.2024
// (© GDI-Th): roofs, the drive, the band of huts, tiles and pallets beside it, the worn ground. No parcel borders in here.
// „a“ in a comment: from the aerial photo only; „g“: guessed (the photos of 26.10.2026 show the thing, not where it stands).
// A footprint is [back N, front N, front S, back S]; the front is the open side or the one with the doors.
export const NACHBARN = (() => {
  // ================= Hubert =================
  const HUBERT = {
    // ---- the sheds built by garden/hof_hubert.js shed(): the first four in the order the tasks know (0 the long open one at the back of the yard,
    // 1 the one with the door, 2 his workshop, 3 the small workshop behind the car: here the south bay of the same building) ----
    sheds: [
      [
        [-32.92, 42.75],
        [-28.3, 41.12],
        [-32.0, 30.62],
        [-36.62, 32.25],
      ],
      [
        [-25.64, 9.54],
        [-22.11, 7.89],
        [-23.76, 4.36],
        [-27.29, 6.01],
      ], // a
      [
        [-28.41, 3.54],
        [-25.27, 2.06],
        [-28.73, -5.26],
        [-31.87, -3.78],
      ],
      [
        [-31.87, -3.78],
        [-28.73, -5.26],
        [-30.52, -9.05],
        [-33.66, -7.57],
      ],
      [
        [-27.96, 32.82],
        [-22.27, 30.93],
        [-23.92, 25.95],
        [-29.61, 27.84],
      ], // the shed by the yard, east part
      [
        [-34.4, 30.67],
        [-29.19, 28.82],
        [-32.03, 20.78],
        [-37.24, 22.63],
      ], // … west part
      [
        [-40.84, 11.97],
        [-36.2, 10.3],
        [-38.62, 3.57],
        [-43.26, 5.23],
      ], // the canopy by the long building
      [
        [-25.6, 45.43],
        [-20.54, 42.21],
        [-23.57, 37.46],
        [-28.63, 40.68],
      ], // under the light roof beside the red building, open to the yard
    ],
    kinds: {
      2: { ovS: 0 },
      3: { hf: 2.6, hb: 2.05, roof: 'boxRed', ovS: 0 }, // one roof over both bays
      4: { name: 'Huberts Schuppen', open: true, hf: 2.7, hb: 2.2, roof: 'corr', kind: 'lager' },
      5: { name: 'Huberts Schuppen', open: true, hf: 2.8, hb: 2.25, roof: 'fibre', kind: 'lager' },
      6: { name: 'Huberts Schuppen', open: true, hf: 2.6, hb: 2.2, roof: 'corr', kind: 'lager' },
      7: { name: 'Huberts Schuppen', open: true, hf: 2.9, hb: 2.3, roof: 'corr', kind: 'lager' },
    },
    // ---- the closed buildings (doors: how many barn doors along the front; tor: one in the gable end, 1 north or -1 south of it; fund: how deep
    // the footing goes below the meadow, at the brook's bank) ----
    long: [
      {
        p: [
          [-29.07, 53.68],
          [-26.54, 52.79],
          [-30.39, 41.86],
          [-32.92, 42.75],
        ],
        eave: 2.7,
        roof: 'mono',
        mat: 'fibre',
        doors: 2,
      }, // the long building on the plot's west edge, dark grey
      {
        p: [
          [-36.62, 32.25],
          [-34.09, 31.36],
          [-36.75, 23.77],
          [-39.28, 24.66],
        ],
        eave: 2.7,
        roof: 'mono',
        mat: 'fibre',
        doors: 0,
      },
      {
        p: [
          [-39.28, 24.66],
          [-36.75, 23.77],
          [-47.25, -5.96],
          [-49.69, -5.13],
        ],
        eave: 2.5,
        roof: 'mono',
        mat: 'roofRed',
        doors: 5,
      }, // … red-brown
      {
        p: [
          [-29.36, 3.26],
          [-34.13, 5.64],
          [-37.79, -1.72],
          [-33.03, -4.09],
        ],
        eave: 2.7,
        roof: 'mono',
        mat: 'corr',
        doors: 2,
      }, // behind the workshop, its doors to the drive
      {
        p: [
          [-28.02, 5.96],
          [-31.81, 7.84],
          [-33.17, 5.07],
          [-29.36, 3.26],
        ],
        eave: 2.6,
        roof: 'mono',
        mat: 'corr',
        doors: 1,
      },
      {
        p: [
          [-49.31, -5.96],
          [-42.68, -8.42],
          [-45.97, -17.26],
          [-52.59, -14.79],
        ],
        eave: 2.8,
        roof: 'gable',
        mat: 'roofRed',
        doors: 2,
      }, // the barn at the south-west corner
      {
        p: [
          [-26.89, 46.92],
          [-22.61, 52.52],
          [-15.91, 47.45],
          [-19.88, 42.14],
        ],
        eave: 3.0,
        roof: 'gable',
        mat: 'roofRed',
        doors: 0,
        tor: -1,
        fund: 1.3,
      }, // the red building by the track
    ],
    // ---- the yard ----
    culvert: { t: [-0.2, 7.6], pad: [0.45, 0.6] }, // K0: the brook in a pipe under the yard's entrance, t along the track (SITE.path)
    // the gravel: the mouth of the track, over the pipe, the yard, the drive behind the band of huts down to the barn (a)
    gravel: [
      ['to', -6.5, 1.7],
      ['to', 11.5, 1.7],
      ['to', 7.6, 4.4],
      ['cul', 7.6],
      [-10.9, 36.9],
      [-13.2, 36.4],
      [-15.0, 33.6],
      [-17.6, 28.6],
      [-20.9, 21.8],
      [-24.7, 14.8],
      [-26.6, 11.4],
      [-31.2, 12.2],
      [-34.7, 7.6],
      [-38.6, 1.0],
      [-42.0, -4.6],
      [-43.6, -3.8],
      [-39.6, 3.0],
      [-35.7, 9.6],
      [-31.9, 16.6],
      [-28.6, 20.6],
      [-24.0, 25.3],
      [-21.8, 31.2],
      [-28.0, 33.4],
      [-31.0, 31.6],
      [-28.0, 40.4],
      [-23.4, 37.0],
      [-19.6, 42.6],
      [-17.4, 45.4],
      ['cul', -0.2],
      ['to', -0.2, 4.4],
    ],
    // the black farm gate between the entrance and the grass lane east of the huts (g: by the photos' GPS places 5–8 m east of the old one)
    gate: { c: [-11.0, 35.3], dir: [0.94, -0.342], w: 4.6, h: 1.3 },
    fences: [
      [
        [-8.84, 34.51],
        [-6.4, 33.6],
      ], // to the brook's bank
      [
        [-13.16, 36.09],
        [-15.0, 29.7],
      ], // along the tractor's place to the first drying hut
    ],
    // the drying huts: in the band of red-tiled little roofs, tiles and pallets on the drive's east side (a), their fronts to the lane
    huts: {
      start: [-15.4, 28.6],
      dir: [-0.36, -0.933],
      at: [0, 1.7, 3.4, 6.0, 7.7, 9.4],
      fill: [1, 0.95, 1, 1, 0.45, 0.15],
    },
    tiles: [
      [4.7, 0],
      [4.7, 1.4],
      [1.6, 1.3],
      [11.4, 0.1],
      [13.0, -0.2],
      [14.6, 1.0],
    ],
    pallets: [
      [-2.5, -0.9],
      [-4.4, -1.0],
      [0.6, -2.1],
      [2.4, -2.2],
      [6.2, -2.0],
      [7.6, -2.6],
      [11.2, -2.0],
      [12.9, -2.2],
    ],
    north: {
      // stacks of boards along the shed's north wall (a: things in its shadow)
      boards: [
        [-26.75, 33.75, 18.4],
        [-23.4, 32.6, 18.4],
      ],
      whiteBoard: [-21.75, 30.2, 108],
      picnic: [-25.9, 36.4, 57],
      railing: [
        [-20.9, 32.1],
        [-20.2, 34.0],
      ],
      log: [-20.3, 30.4],
      lattice: [-23.0, 24.4, 108],
      redStack: [-2.6, 30.2, 38], // a: a pale stack, 2 × 5 m, between the brook and the lane
    },
    boxBody: { x0: -1.15, x1: 1.15, y0: -3.1, y1: 3.1, c: [-24.75, 13.1], az: 27 }, // a: the white box body in its own frame, set down at c
    // the work yard: worn grass east of the workshop with a white table and chairs (a); the wood yard keeps its place
    table: [-23.4, -3.2],
    car: { x: -26.53, y: -9.73, az: 25.3 }, // g: before the south bay, seen from the garden
    carWay: [[-27.4, -6.1]], // between the car's bonnet and the bay
    yardWay: [-20.6, -5.6], // between the wood yard and the work yard: round the table's east side
    block: [-17.3, 10.3],
    tractor: { x: -12.7, y: 30.6, az: 20 }, // in the lane behind the gate
    // his round: the same twelve points as npc/npc.js DRIVE_ROUTE ([t] = on the track)
    route: [[-11.0, 37.4], [-9.5, 42.2], [8], [21], [36], [50], [36], [21], [8], [-9.7, 42.2], [-11.2, 37.2]],
    home: [-12.0, 27.4], // where he comes from in the morning
    walk: [
      [-12.0, 27.0],
      [-15.0, 12.6],
      [-14.5, 2.2],
      [-20.0, -1.5],
      [-21.5, -9.5],
      [-22.5, -13.5],
      [-14.0, 18.5],
      [-17.5, 2.0],
    ],
    spot: { pos: [-12.4, 6.6], yaw: -118 }, // „Bei Hubert“
  };

  // ================= Ronald =================
  // the frame of his meadow: a across (east-south-east), b along the roofs (north-north-east), origin the middle of the pale yellow roof
  const O = [21.53, -38.52],
    AZ = 24.3,
    eb = [Math.sin((AZ * Math.PI) / 180), Math.cos((AZ * Math.PI) / 180)],
    ea = [eb[1], -eb[0]];
  const W = (a, b) => [O[0] + ea[0] * a + eb[0] * b, O[1] + ea[1] * a + eb[1] * b];
  const AB = (x, y) => {
    const dx = x - O[0],
      dy = y - O[1];
    return [dx * ea[0] + dy * ea[1], dx * eb[0] + dy * eb[1]];
  };
  // the pasture's fence: round the two roofs, its north side closed by the grey shed (g: the aerial shows the meadow, no fence)
  const F = { a0: -13, a1: 11.5, b0: -13.5, b1: 5.5 };
  // the box the tasks reckon with (x0 … y1, npc/npc.js PAD): inside the fence, the goats' shelter – under the yellow roof – in its north-east corner,
  // the gate on its west side; so game/quests.js and tiere/** go on unchanged
  const PAD = { x0: 8.6, x1: 25.26, y0: -47.4, y1: -36.15, gy0: -38.8, gy1: -36.4 };
  const westX = y => {
    const [x0, y0] = W(F.a0, F.b0),
      [x1, y1] = W(F.a0, F.b1);
    return x0 + ((y - y0) * (x1 - x0)) / (y1 - y0);
  };
  const RONALD = {
    O,
    AZ,
    W,
    AB,
    fence: F,
    pad: PAD,
    gate: { c: [westX((PAD.gy0 + PAD.gy1) / 2), (PAD.gy0 + PAD.gy1) / 2], w: 2.4 },
    // the long barn (28 × 6 m), its front to the meadow
    barn: {
      p: [
        [48.48, -25.01],
        [42.98, -22.87],
        [32.25, -48.53],
        [37.69, -50.8],
      ],
      eave: 2.55,
      rise: 1.35, // the ridge at 3.9 m: the canopy height model of the surroundings has a „tree“ of that height exactly on it (43.7 | −28.8)
      grey: 10.5, // metres of its east slope from the north that are covered in grey (a)
    },
    // the pale yellow roof: posts, a slatted wall to the north, half a wall to the east; the goats are under it
    canopy: { a0: -3.53, a1: 3.53, b0: -3.71, b1: 3.71, h: 2.75, rise: 0.75 },
    // the two roofs north of it: the grey one after the official outline, the white one beside it (a)
    grey: { a0: -2.26, a1: 1.82, b0: 3.86, b1: 9.95, eave: 2.35, ridge: 3.0 },
    white: { a0: -5.9, a1: -2.26, b0: 3.86, b1: 10.1, eave: 2.35, ridge: 3.0 },
    sand: { a: 1.2, b: -1.4, ra: 6.0, rb: 6.6 }, // the trodden ring round the yellow roof (a)
    hay: { a0: -0.6, a1: 2.9, b0: 2.75, b1: 3.45 },
    rack: [-1.7, -2.5], // a, b
    post: -1.3, // the middle post of the roof's west side (off the way from the gate to the hay)
    mower: { ab: [-8.3, 10.2], pre: [-8.3, 13.6], az: AZ + 180 }, // his tractor on the meadow beside the white roof
    // mowing: lanes along b between the roofs and the brook; bN(a): where a lane ends, about 4 m before the bank
    lanes: { a0: -14, n: 9, step: 2, b0: 15, bN: a => 27.9 - 0.451 * a },
    home: [38.4, -27.2], // by his barn's north-west corner
    // his way from the barn round the pasture's north and west side, round the south end of Falko's garden to Hubert's yard: one chain
    way: {
      pts: [
        [30.6, -26.6],
        [21.0, -23.6],
        [10.0, -26.4],
        [5.9, -36.8], // before the pasture's gate
        [1.6, -45.6],
        [-6.2, -50.4],
        [-31.9, -36.2],
        [-31.6, -28.0],
        [-23.6, -19.0],
        [-22.4, -9.8], // Hubert's work yard
      ],
      gate: 3,
      n: 3, // the points on Ronald's side north of the gate
      hubert: 8, // from here on Hubert's side
    },
    spot: { pos: [6.0, -36.0], yaw: 99 }, // „Ziegen“
  };
  // K2: the second crossing over the brook, 13 m east of Falko's gate: filled up to the meadow, two wheel tracks, about 4 m wide (t on the track's axis)
  const K2 = { t: [45.0, 49.4], pad: [0.4, 0.5] };
  return { HUBERT, RONALD, K2 };
})();

// ===================== natur-insekten: who hums in the garden, when, and how each kind flies – pure (INSREIN) =====================
// Falko, 22.12.2026: „Vielleicht gibt es auch mal Bienen, vielleicht gibt es Bienengeräusche, Fliegen, vielleicht auch mal Mücken und so
// weiter … wirklich schöne kleine Details“. No three.js, no DOM, nothing imported: the kinds with their year, their hours and the weather
// they fly in, what they are drawn to, and the flight of each – a step of a small state machine with limited acceleration and a drifting
// noise (Ornstein-Uhlenbeck: a gust, a doubt, a turn – never a sine wave), so that a bee casts before a blossom, a hoverfly stands still and
// shoots away, a butterfly tumbles. The app's part (tiere/insekten.js) says where blossoms, water and lamps are and draws what comes out.
//   INSREIN.ARTEN[id]        a kind: name, latin, year, hours by the sun's height, temperature, wind, sun, size (m), speed (m/s), book text
//   INSREIN.aktiv(id, L)     0–1: how much this kind is about now. L: { doy, el (sun's height, °), T (°C), regen (mm/h), wind (m/s),
//                            wolken (0–1) }
//   INSREIN.klima(doy, min)  a usual temperature at Ratscher (450 m) for that day and minute, in fair weather – when no weather is known
//   INSREIN.lockt(art, id)   0–1: how much a kind of plant in bloom draws this insect
//   INSREIN.neu(id, x, y, z, R)      an insect in the air; R: () => 0…1
//   INSREIN.schritt(a, dt, W)        one step. W: { R, boden(x, y), wahl(a, weit) → place | null, beob: [x, y, z], beobV (m/s), wind: [x, y],
//                                    sonne: [x, y, z] towards the sun, weg: [x, y, z] where it goes home }
//   a: { id, x, y, z, vx, vy, vz, f: [forward], u: [up], st, laut (0–1 the buzz), ton (factor on its pitch), fl (wing angle, rad),
//        blur (0–1: wings a blur), weg: true when it has left }
//   a place: { x, y, z, n: [outward normal of what one lands on], r: how far it may crawl (m), frei: how many sit there }
export const INSREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    sst = (a, b, x) => {
      const t = clamp((x - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    },
    TAU = Math.PI * 2;
  // a trapezoid with soft sides: 0 before a, 1 from b to c, 0 after d
  const trapez = (x, a, b, c, d) => Math.min(sst(a, b, x), 1 - sst(c, d, x));

  // ---------------- the kinds ----------------
  // jahr: [first day, in number from, until, last day, share] (days of the year, ~450 m in southern Thuringia); el: the sun's height (°) as a
  // trapezoid; T: [none below, in number from] °C; wind: [untroubled up to, none from] m/s; sonne: 0–1 how much it needs the sun itself;
  // lang: body length, spann: wing span (m); v: usual speed on the way (m/s); hz: the wing beat one hears
  const TAG = [2, 9, 91, 92],
    ARTEN = {
      biene: {
        name: 'Honigbiene',
        latin: 'Apis mellifera',
        jahr: [[60, 92, 268, 306, 1]],
        el: [3, 11, 91, 92],
        T: [9.5, 14],
        wind: [5, 9],
        sonne: 0.35,
        lang: 0.013,
        spann: 0.022,
        v: 3.4,
        hz: 230,
        text: 'Für ein Glas Honig fliegt ein Bienenvolk rund zwei Millionen Blüten an.',
        wo: 'An allem, was blüht: Klee im Rasen, Obstblüte, Lavendel, Katzenminze.',
        wann: 'März bis Oktober, tagsüber ab etwa 10 °C, nicht bei Regen.',
      },
      hummel: {
        name: 'Hummel',
        latin: 'Bombus',
        jahr: [[66, 100, 262, 296, 1]],
        el: [-1, 5, 91, 92],
        T: [5, 9],
        wind: [7, 11],
        sonne: 0.1,
        lang: 0.019,
        spann: 0.034,
        v: 2.8,
        hz: 160,
        text: 'Hummeln fliegen schon bei 5 °C: Sie wärmen sich mit zitternden Flugmuskeln auf.',
        wo: 'An Taubnesseln, Klee, Katzenminze und Beinwell; das Nest liegt oft in einem alten Mauseloch.',
        wann: 'Von den ersten warmen Märztagen bis in den Oktober, auch wenn es Bienen zu kühl ist.',
      },
      schwebfliege: {
        name: 'Schwebfliege',
        latin: 'Episyrphus balteatus',
        jahr: [[88, 130, 262, 312, 1]],
        el: [6, 15, 91, 92],
        T: [11, 16],
        wind: [3.5, 7],
        sonne: 0.6,
        lang: 0.011,
        spann: 0.021,
        v: 5,
        hz: 150,
        text: 'Die Schwebfliege sieht aus wie eine Wespe, kann aber nicht stechen – ihre Larven fressen Blattläuse.',
        wo: 'Sie steht in der Sonne in der Luft, über Beeten und am Waldrand.',
        wann: 'April bis Oktober, an windstillen, sonnigen Tagen.',
      },
      zitronenfalter: {
        name: 'Zitronenfalter',
        latin: 'Gonepteryx rhamni',
        falter: 0,
        jahr: [
          [66, 82, 138, 165, 1],
          [182, 190, 212, 226, 0.8],
          [240, 250, 270, 286, 0.45],
        ],
        el: [14, 24, 91, 92],
        T: [11, 15],
        wind: [4, 8],
        sonne: 0.85,
        lang: 0.021,
        spann: 0.055,
        v: 1.7,
        fs: 9,
        taumel: 0.85,
        zu: 1,
        text: 'Der Zitronenfalter überwintert frei im Gebüsch, mit einem eigenen Frostschutzmittel im Blut.',
        wo: 'An Hecken und Waldrändern; die Raupen leben am Faulbaum.',
        wann: 'Einer der ersten Falter im März, die neuen fliegen ab Juli.',
      },
      pfauenauge: {
        name: 'Tagpfauenauge',
        latin: 'Aglais io',
        falter: 1,
        jahr: [
          [80, 96, 130, 156, 0.6],
          [180, 194, 250, 284, 1],
        ],
        el: [14, 24, 91, 92],
        T: [13, 17],
        wind: [4, 8],
        sonne: 0.85,
        lang: 0.02,
        spann: 0.057,
        v: 2,
        fs: 8.5,
        taumel: 0.7,
        gleitet: 0.45,
        text: 'Klappt das Tagpfauenauge die Flügel auf, starren vier Augen – das erschreckt Vögel.',
        wo: 'An Sommerflieder, Disteln und Sonnenhut; die Raupen leben an Brennnesseln.',
        wann: 'April und Mai, dann wieder von Juli bis September.',
      },
      fuchs_kl: {
        name: 'Kleiner Fuchs',
        latin: 'Aglais urticae',
        falter: 2,
        jahr: [
          [68, 86, 130, 150, 0.6],
          [142, 160, 262, 296, 1],
        ],
        el: [13, 22, 91, 92],
        T: [12, 16],
        wind: [4.5, 9],
        sonne: 0.8,
        lang: 0.018,
        spann: 0.048,
        v: 2,
        fs: 9.5,
        taumel: 0.75,
        gleitet: 0.35,
        text: 'Der Kleine Fuchs legt seine Eier nur an Brennnesseln – ein paar davon am Zaun reichen ihm.',
        wo: 'Auf Blüten und sonnenwarmen Steinen im Garten.',
        wann: 'Von März bis Oktober in zwei bis drei Generationen.',
      },
      weissling: {
        name: 'Kohlweißling',
        latin: 'Pieris rapae',
        falter: 3,
        jahr: [
          [98, 116, 150, 172, 0.7],
          [170, 186, 256, 284, 1],
        ],
        el: [12, 20, 91, 92],
        T: [12, 16],
        wind: [4.5, 9],
        sonne: 0.7,
        lang: 0.019,
        spann: 0.049,
        v: 1.8,
        fs: 10.5,
        taumel: 1,
        text: 'Der Kohlweißling findet Kohl am Geruch und legt dort seine Eier ab.',
        wo: 'Über Gemüsebeeten und Wiesen.',
        wann: 'April bis Oktober in drei Generationen.',
      },
      blaeuling: {
        name: 'Hauhechel-Bläuling',
        latin: 'Polyommatus icarus',
        falter: 4,
        jahr: [
          [132, 144, 176, 194, 1],
          [196, 208, 250, 272, 0.9],
        ],
        el: [15, 25, 91, 92],
        T: [14, 18],
        wind: [3.5, 7],
        sonne: 0.85,
        lang: 0.012,
        spann: 0.031,
        v: 1.4,
        fs: 13,
        taumel: 0.8,
        tief: 0.4,
        text: 'Nur das Männchen ist blau. Die Raupen des Bläulings werden oft von Ameisen bewacht.',
        wo: 'Auf mageren Wiesen mit Hornklee, dicht über dem Gras.',
        wann: 'Mai bis September.',
      },
    };
  // what a butterfly is (they share their flight)
  const istFalter = id => !!ARTEN[id] && ARTEN[id].falter !== undefined;

  // ---------------- the usual temperature, when no weather is known ----------------
  // the months' means at ~450 m in southern Thuringia (°C) and half the day's swing on a fair day; warmest at three in the afternoon,
  // coldest at sunrise
  const MITTEL = [-1, 0, 3.6, 8, 12.8, 16, 17.8, 17.5, 13.3, 8.7, 3.6, 0.3],
    SCHWUNG = [2.5, 3.5, 5, 6.2, 6.6, 6.6, 6.8, 6.8, 6, 4.4, 2.6, 2.2];
  function klima(doy, min) {
    const m = (((doy - 15.5) / 30.4375) % 12) + (doy < 15.5 ? 12 : 0),
      i = Math.floor(m) % 12,
      j = (i + 1) % 12,
      k = m - Math.floor(m),
      h = ((((min / 60) % 24) + 24) % 24) - 15,
      // from five to fifteen it climbs, the rest of the day it falls
      hh = h > 0 ? h : h + 24,
      c = h > -10 && h <= 0 ? -Math.cos(((h + 10) / 10) * Math.PI) : Math.cos((Math.min(hh, 14) / 14) * Math.PI);
    // (fair weather: warmer by day than the mean)
    return MITTEL[i] * (1 - k) + MITTEL[j] * k + (SCHWUNG[i] * (1 - k) + SCHWUNG[j] * k) * c + (c > 0 ? 1.8 * c : 0);
  }

  // ---------------- who is about ----------------
  const jahrK = (A, doy) => {
    let k = 0;
    for (const [a, b, c, d, s] of A.jahr) k = Math.max(k, trapez(doy, a, b, c, d) * (s === undefined ? 1 : s));
    return k;
  };
  function aktiv(id, L) {
    const A = ARTEN[id];
    if (!A || !L) return 0;
    let k = jahrK(A, L.doy);
    if (k <= 0) return 0;
    const el = A.el || TAG;
    k *= trapez(L.el, el[0], el[1], el[2], el[3]);
    if (k <= 0) return 0;
    if (A.T) k *= sst(A.T[0], A.T[1], L.T);
    k *= 1 - sst(0.02, 0.25, L.regen || 0);
    if (A.wind) k *= 1 - sst(A.wind[0], A.wind[1], L.wind || 0);
    if (A.sonne) k *= 1 - A.sonne * sst(0.35, 0.95, L.wolken || 0);
    return k < 0.01 ? 0 : k;
  }

  // ---------------- what draws them ----------------
  // plants in bloom, by the ids of the bed atlas (bewuchs/bw_arten.js beet), the wildflowers (blumen), the shrubs and the planner's plants;
  // [bees and bumblebees, butterflies, hoverflies]. What is not listed draws a little; double or sterile flowers hardly anybody
  const LOCKT = {
    lavendel: [1, 0.9, 0.4],
    katzenminze: [1, 0.7, 0.4],
    thymian: [1, 0.6, 0.7],
    salbei: [1, 0.4, 0.3],
    rosmarin: [0.9, 0.2, 0.3],
    minze: [0.8, 0.8, 0.9],
    schnittlauch: [0.9, 0.5, 0.4],
    beinwell: [1, 0.1, 0.1],
    'beinwell-bocking-14': [1, 0.1, 0.1],
    sonnenhut: [0.8, 1, 0.8],
    sonnenhut_rot: [0.9, 1, 0.6],
    sonnenhut_gelb: [0.6, 0.6, 0.9],
    fetthenne: [1, 1, 0.8],
    aster: [0.9, 1, 1],
    stockrose: [0.8, 0.3, 0.2],
    sonnenblume: [1, 0.5, 0.6],
    phlox: [0.2, 0.8, 0.1],
    ringelblume: [0.5, 0.3, 0.8],
    akelei: [0.7, 0, 0.1],
    frauenmantel: [0.2, 0, 0.6],
    fingerstrauch: [0.5, 0.2, 0.7],
    heide: [0.9, 0.5, 0.5],
    dahlie: [0.4, 0.3, 0.3],
    tagetes: [0.1, 0.4, 0.4],
    chrysantheme: [0.3, 0.5, 0.6],
    bodendeckerrose: [0.5, 0.05, 0.5],
    beetrose: [0.12, 0, 0.2],
    pfingstrose: [0.2, 0, 0.1],
    geranie: [0.02, 0, 0],
    begonie: [0.01, 0, 0],
    tulpe: [0.1, 0, 0.05],
    narzisse: [0.12, 0.05, 0.1],
    vergissmeinnicht: [0.4, 0.5, 0.6],
    stiefmuetterchen: [0.15, 0.05, 0.1],
    immergruen: [0.4, 0.1, 0.05],
    erdbeere: [0.6, 0, 0.6],
    kartoffel: [0.15, 0, 0.1],
    kapuzinerkresse: [0.6, 0.1, 0.2],
    dill: [0.3, 0, 1],
    // the wildflowers of lawn and meadow
    weissklee: [1, 0.35, 0.1],
    rotklee: [0.8, 0.8, 0.05],
    loewenzahn: [1, 0.6, 0.7],
    gaensebluemchen: [0.25, 0.15, 0.6],
    hahnenfuss: [0.35, 0.05, 0.7],
    margerite: [0.35, 0.4, 0.8],
    glockenblume: [0.7, 0.1, 0.1],
    storchschnabel: [0.9, 0.2, 0.4],
    flockenblume: [1, 1, 0.5],
    vogelwicke: [0.9, 0.6, 0],
    wiesenschaumkraut: [0.4, 0.5, 0.4],
    wiesenpippau: [0.7, 0.3, 0.7],
    labkraut: [0.1, 0.1, 0.5],
    schafgarbe: [0.25, 0.4, 1],
    wilde_moehre: [0.25, 0.1, 1],
    wiesenkerbel: [0.25, 0.05, 1],
    baerenklau: [0.35, 0.05, 1],
    johanniskraut: [0.6, 0.1, 0.5],
    rainfarn: [0.5, 0.5, 0.7],
    wegwarte: [0.8, 0.1, 0.8],
    distel: [0.9, 1, 0.5],
    kornblume: [1, 0.6, 0.4],
    klatschmohn: [0.8, 0, 0.4],
    kamille: [0.2, 0.05, 0.8],
    herbstzeitlose: [0.4, 0.05, 0.2],
    weidenroeschen: [1, 0.4, 0.2],
    springkraut: [1, 0.1, 0.1],
    maedesuess: [0.4, 0, 0.9],
    fingerhut: [0.9, 0, 0],
    spitzwegerich: [0.15, 0, 0.4],
    breitwegerich: [0, 0, 0.1],
    brennnessel: [0, 0, 0],
    farn: [0, 0, 0],
    // shrubs
    sommerflieder: [0.6, 1, 0.3],
    brombeere: [1, 0.6, 0.5],
    himbeere: [1, 0.2, 0.3],
    schlehe: [1, 0.4, 0.6],
    weissdorn: [0.9, 0.2, 0.8],
    hundsrose: [0.7, 0.05, 0.6],
    liguster: [0.8, 0.8, 0.5],
    salweide: [1, 0.7, 0.5],
    kornelkirsche: [1, 0.2, 0.4],
    hasel: [0.4, 0, 0],
    holunder: [0.15, 0, 0.6],
    flieder: [0.3, 0.6, 0.1],
    forsythie: [0.02, 0, 0],
    hortensie: [0.02, 0, 0.02],
    linde: [1, 0.1, 0.4],
    winterlinde: [1, 0.1, 0.4],
  };
  // fruit trees in blossom and other plants an insect works although nobody listed them: by the first part of the planner's id
  const OBST =
    /^(apfel|birne|zwetsche|pflaume|kirsche|suesskirsche|sauerkirsche|mirabelle|reneklode|quitte|pfirsich|nektarine|aprikose|mispel|felsenbirne|vogelkirsche|wildapfel|johannisbeere|stachelbeere|jostabeere|aronia|kulturheidelbeere|eberesche|elsbeere|speierling|faulbaum)/;
  function lockt(art, id) {
    const i = istFalter(id) ? 1 : id === 'schwebfliege' ? 2 : 0,
      L = LOCKT[art] || LOCKT[String(art).split('-')[0]];
    if (L) return L[i];
    if (OBST.test(art)) return [1, 0.25, 0.6][i];
    return [0.3, 0.15, 0.3][i];
  }

  // ---------------- small arithmetic ----------------
  // a drifting noise: tau the time it remembers (s), sig how strong; it may drift for minutes and never repeats
  const gauss = R => {
    const u = Math.max(1e-6, R()),
      v = R();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  };
  function drift(n, dt, tau, sig, R) {
    const k = Math.min(1, dt / tau),
      s = sig * Math.sqrt(2 * k);
    for (let i = 0; i < 3; i++) n[i] += -n[i] * k + s * gauss(R);
  }
  const norm = v => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    v[0] /= l;
    v[1] /= l;
    v[2] /= l;
    return v;
  };
  // the body turned towards (f, u): eased, and square to each other again
  function dreh(a, f, u, k) {
    k = clamp(k, 0, 1);
    for (let i = 0; i < 3; i++) {
      a.f[i] += (f[i] - a.f[i]) * k;
      a.u[i] += (u[i] - a.u[i]) * k;
    }
    // (turning right about: the middle would be nothing)
    if (Math.hypot(a.f[0], a.f[1], a.f[2]) < 0.05) a.f[0] += 0.3;
    norm(a.f);
    const d = a.f[0] * a.u[0] + a.f[1] * a.u[1] + a.f[2] * a.u[2];
    for (let i = 0; i < 3; i++) a.u[i] -= a.f[i] * d;
    if (Math.hypot(a.u[0], a.u[1], a.u[2]) < 0.05) {
      a.u[0] = -a.f[0] * a.f[2];
      a.u[1] = -a.f[1] * a.f[2];
      a.u[2] = 1.001 - a.f[2] * a.f[2];
    }
    norm(a.u);
  }
  const _f = [0, 0, 0],
    _u = [0, 0, 0];
  // in the air: heading hd (radians from north, clockwise), pitch (nose up), roll (right wing down)
  function lage(a, hd, pitch, roll, k) {
    const ch = Math.cos(hd),
      sh = Math.sin(hd),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll);
    _f[0] = sh * cp;
    _f[1] = ch * cp;
    _f[2] = sp;
    // up without roll: (−sh·sp, −ch·sp, cp); right: (ch, −sh, 0)
    _u[0] = -sh * sp * cr + ch * sr;
    _u[1] = -ch * sp * cr - sh * sr;
    _u[2] = cp * cr;
    dreh(a, _f, _u, k);
  }
  // sitting on a face with normal n, looking towards d (made to lie in the face)
  function sitzt(a, n, d, k) {
    const q = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    _f[0] = d[0] - n[0] * q;
    _f[1] = d[1] - n[1] * q;
    _f[2] = d[2] - n[2] * q;
    if (Math.hypot(_f[0], _f[1], _f[2]) < 1e-3) _f[0] = 1;
    norm(_f);
    dreh(a, _f, n, k);
  }
  // steer towards a wished velocity: k how quickly, amax the acceleration it can give (m/s²)
  function steuer(a, vx, vy, vz, k, amax, dt) {
    let ax = (vx - a.vx) * k,
      ay = (vy - a.vy) * k,
      az = (vz - a.vz) * k;
    const l = Math.hypot(ax, ay, az);
    if (l > amax) {
      ax *= amax / l;
      ay *= amax / l;
      az *= amax / l;
    }
    // (a long frame never overshoots the wish)
    const kk = Math.min(1, 1 / Math.max(1e-6, k * dt));
    a.vx += ax * dt * kk;
    a.vy += ay * dt * kk;
    a.vz += az * dt * kk;
    a.ax = ax;
    a.ay = ay;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.z += a.vz * dt;
  }
  const winkel = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  function neu(id, x, y, z, R) {
    const hd = R() * TAU;
    return {
      id,
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      ax: 0,
      ay: 0,
      f: [Math.sin(hd), Math.cos(hd), 0],
      u: [0, 0, 1],
      hd,
      st: 'frei',
      t: 0,
      n: [0, 0, 0],
      site: null,
      sx: 0,
      sy: 0,
      sz: 0,
      blueten: 0,
      satt: 7 + Math.floor(R() * 16),
      gr: 0.92 + R() * 0.16,
      muster: R(),
      ph: R() * TAU,
      fl: 0,
      auf: 0,
      blur: 0,
      laut: 0,
      ton: 1,
      weg: false,
      alter: 0,
    };
  }
  function frei(a) {
    if (a.site) {
      a.site.frei = Math.max(0, (a.site.frei || 0) - 1);
      a.site = null;
    }
  }
  function nimm(a, s, R) {
    frei(a);
    a.site = s;
    s.frei = (s.frei || 0) + 1;
    // the very spot on it (a head of flowers has room for more than one)
    const r = s.r || 0.004,
      w = R() * TAU,
      q = Math.sqrt(R()) * r;
    // two directions in the face
    const n = s.n || [0, 0, 1],
      e1 = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : norm([-n[1], n[0], 0]),
      e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    a.sx = s.x + (e1[0] * Math.cos(w) + e2[0] * Math.sin(w)) * q;
    a.sy = s.y + (e1[1] * Math.cos(w) + e2[1] * Math.sin(w)) * q;
    a.sz = s.z + (e1[2] * Math.cos(w) + e2[2] * Math.sin(w)) * q;
  }

  // ---------------- bees and bumblebees ----------------
  // zu: on the way to a blossom, casting from side to side the nearer it comes · pruef: it hangs before it and looks (now and then it does
  // not like it: somebody was here before) · land · sitz: it works the blossom, crawls, turns, pumps its abdomen · start: up and back, the
  // buzz rises · weg: full, home over the hedges
  function immen(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R,
      dick = a.id === 'hummel';
    let s = a.site;
    a.t -= dt;
    let laut = 1,
      ton = 1;
    if (a.st === 'frei') {
      const n = W.wahl(a, a.blueten === 0 || R() < 0.12);
      if (!n) a.st = 'weg';
      else {
        nimm(a, n, R);
        s = n;
        a.st = 'zu';
        a.t = 9;
        a.v = (dick ? 0.55 : 0.7) + R() * 0.5;
      }
    }
    if (a.st === 'zu' || a.st === 'pruef') {
      const n = s.n || [0, 0, 1],
        vor = (dick ? 0.055 : 0.04) + 0.012,
        // the place in front of the blossom: out from it and a little above
        zx = a.sx + n[0] * vor,
        zy = a.sy + n[1] * vor,
        zz = a.sz + Math.max(0.018, n[2] * vor),
        dx = zx - a.x,
        dy = zy - a.y,
        dh = Math.hypot(dx, dy),
        dz = zz + clamp(dh * 0.22, 0, 0.28) - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6;
      // far: straight and fast; near: slower and slower, casting
      const v = Math.min(dh > 2 ? A.v : a.v, 0.06 + d * 2.1);
      drift(a.n, dt, 0.16, 0.16 + 0.35 * Math.min(1, d), R);
      const wob = a.st === 'pruef' ? 0.16 : Math.min(1, 0.25 + d * 1.6);
      steuer(
        a,
        (dx / d) * v + a.n[0] * wob,
        (dy / d) * v + a.n[1] * wob,
        (dz / d) * v + a.n[2] * wob * 0.7,
        dick ? 7 : 9,
        dick ? 9 : 14,
        dt
      );
      const vh = Math.hypot(a.vx, a.vy);
      // it looks at the blossom when it is near, else where it flies
      const hd = dh > 0.5 && vh > 0.3 ? Math.atan2(a.vx, a.vy) : Math.atan2(a.sx - a.x, a.sy - a.y);
      const dreht = winkel(hd, a.hd);
      a.hd += dreht * Math.min(1, dt * 9);
      lage(a, a.hd, clamp(0.5 - vh * 0.16, 0.05, 0.55), clamp(dreht * 0.9, -0.7, 0.7), dt * 14);
      ton = 1 + clamp(Math.hypot(a.ax, a.ay) * 0.006, 0, 0.08) + (a.st === 'pruef' ? 0.03 : 0);
      if (a.st === 'zu' && d < 0.035) {
        a.st = 'pruef';
        a.t = 0.15 + R() * 0.55;
      } else if (a.st === 'pruef' && a.t <= 0) {
        if (R() < 0.17) {
          // somebody was here before: on to the next
          frei(a);
          a.st = 'frei';
          a.blueten++;
        } else {
          a.st = 'land';
          a.t = 0.9;
        }
      } else if (a.st === 'zu' && a.t <= 0) {
        frei(a);
        a.st = 'frei';
      }
    } else if (a.st === 'land') {
      const n = s.n || [0, 0, 1],
        h = A.lang * 0.24 * a.gr,
        dx = a.sx + n[0] * h - a.x,
        dy = a.sy + n[1] * h - a.y,
        dz = a.sz + n[2] * h - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(0.16, 0.02 + d * 6);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 16, 14, dt);
      if (!a.blick) a.blick = [Math.sin(a.hd), Math.cos(a.hd), n[2] > 0.7 ? 0 : 1.4];
      sitzt(a, n, a.blick, dt * 9);
      ton = 1.05;
      if (d < 0.004 || a.t <= 0) {
        a.st = 'sitz';
        a.x = a.sx + n[0] * h;
        a.y = a.sy + n[1] * h;
        a.z = a.sz + n[2] * h;
        a.vx = a.vy = a.vz = 0;
        a.t = (dick ? 1.2 : 1.6) + R() * R() * (dick ? 5 : 8);
        a.t2 = 0.3 + R();
        a.blueten++;
        // (where it crawls to on this head)
        a.kx = a.sx;
        a.ky = a.sy;
        a.kz = a.sz;
      }
    } else if (a.st === 'sitz') {
      const n = s.n || [0, 0, 1],
        h = A.lang * 0.24 * a.gr;
      a.t2 -= dt;
      if (a.t2 <= 0) {
        a.t2 = 0.35 + R() * 1.4;
        // a few steps to the next floret, a new direction
        const b = a.blick || (a.blick = [0, 1, 0]);
        const w = (R() - 0.5) * 2.2,
          c = Math.cos(w),
          si = Math.sin(w),
          k = [b[0], b[1], b[2]],
          // (turned about the face's normal)
          q = n[0] * k[0] + n[1] * k[1] + n[2] * k[2],
          kr = [n[1] * k[2] - n[2] * k[1], n[2] * k[0] - n[0] * k[2], n[0] * k[1] - n[1] * k[0]];
        for (let i = 0; i < 3; i++) b[i] = k[i] * c + kr[i] * si + n[i] * q * (1 - c);
        const g = Math.min(s.r || 0.004, 0.02) * (0.3 + R() * 0.7);
        const nx = a.kx + a.f[0] * g,
          ny = a.ky + a.f[1] * g,
          nz = a.kz + a.f[2] * g;
        if (Math.hypot(nx - s.x, ny - s.y, nz - s.z) <= (s.r || 0.004) * 1.15) {
          a.kx = nx;
          a.ky = ny;
          a.kz = nz;
        }
      }
      const kk = Math.min(1, dt * 4);
      a.x += (a.kx + n[0] * h - a.x) * kk;
      a.y += (a.ky + n[1] * h - a.y) * kk;
      a.z += (a.kz + n[2] * h - a.z) * kk;
      sitzt(a, n, a.blick, dt * 5);
      laut = 0;
      // now and then a short buzz while it shifts (a bumblebee shakes the pollen loose)
      if (a.brumm > 0) {
        a.brumm -= dt;
        laut = 0.55;
        ton = dick ? 1.5 : 1.2;
      } else if (R() < dt * (dick ? 0.25 : 0.06)) a.brumm = 0.12 + R() * 0.3;
      if (a.t <= 0 || W.stoert(a, 0.32)) {
        a.st = 'start';
        a.t = 0.28 + R() * 0.25;
        a.blick = null;
        const w = R() * TAU;
        a.n[0] = Math.cos(w) * 0.2;
        a.n[1] = Math.sin(w) * 0.2;
        a.ab = n.slice();
      }
    } else if (a.st === 'start') {
      // off and up, backwards first
      const n = a.ab || [0, 0, 1];
      steuer(a, n[0] * 0.35 + a.n[0], n[1] * 0.35 + a.n[1], 0.38 + n[2] * 0.2, 9, 12, dt);
      lage(a, a.hd, 0.6, 0, dt * 9);
      ton = 1.14 - clamp(a.t, 0, 0.5) * 0.12;
      if (a.t <= 0) {
        frei(a);
        a.st = a.blueten >= a.satt ? 'weg' : 'frei';
        if (a.st === 'weg') a.t = 12;
      }
    } else if (a.st === 'weg') {
      // home: up over the hedge, straight and quick
      frei(a);
      const w = W.weg || [0, 1, 0],
        g = W.boden(a.x, a.y),
        v = A.v * 1.5;
      drift(a.n, dt, 0.5, 0.5, R);
      steuer(
        a,
        w[0] * v + a.n[0],
        w[1] * v + a.n[1],
        clamp((g + 4.5 - a.z) * 0.8, 0.2, 1.8) + a.n[2] * 0.4,
        2.6,
        6,
        dt
      );
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 7);
      lage(a, a.hd, 0.12, clamp(dr, -0.8, 0.8), dt * 8);
      if (Math.hypot(a.x - W.beob[0], a.y - W.beob[1]) > 16) a.weg = true;
    }
    a.laut = laut;
    a.ton = ton * (1.02 - (a.gr - 1) * 0.8);
    // the wings: a blur in flight, folded over the back on the blossom
    a.blur += ((laut > 0.8 ? 1 : 0) - a.blur) * Math.min(1, dt * 16);
    a.fl = 0;
  }

  // ---------------- hoverflies ----------------
  // steht: still in the air as if hung on a thread · schiesst: gone, and standing again a metre away – often back where it was · sitz: on a
  // blossom, its flat abdomen dipping
  function schweb(a, dt, W) {
    const R = W.R,
      A = ARTEN[a.id];
    a.t -= dt;
    if (a.st === 'frei') {
      // its place in the sun: above a blossom, at the height of a hand or a head
      const s = W.wahl(a, a.blueten === 0);
      if (!s) {
        a.weg = true;
        return;
      }
      a.heim = [s.x + (R() - 0.5) * 0.8, s.y + (R() - 0.5) * 0.8, s.z + 0.25 + R() * R() * 1.1];
      a.zx = a.heim[0];
      a.zy = a.heim[1];
      a.zz = a.heim[2];
      a.st = 'schiesst';
      a.t = 2;
      a.runde = 4 + Math.floor(R() * 9);
      a.blick0 = Math.atan2(-(W.wind ? W.wind[0] : 0) + 0.01, -(W.wind ? W.wind[1] : 0) + 0.01) + (R() - 0.5) * 0.8;
    }
    let laut = 0.75,
      ton = 1;
    if (a.st === 'steht') {
      drift(a.n, dt, 0.25, 0.02, R);
      steuer(a, (a.zx - a.x) * 9 + a.n[0], (a.zy - a.y) * 9 + a.n[1], (a.zz - a.z) * 9 + a.n[2], 18, 26, dt);
      lage(a, a.hd, 0.08, 0, dt * 14);
      if (a.t <= 0 || W.stoert(a, 0.5)) {
        a.runde--;
        if (a.runde <= 0) {
          // down onto a blossom, or a new place
          const s = W.wahl(a, false);
          if (s && R() < 0.75) {
            nimm(a, s, R);
            a.st = 'land';
            a.t = 3;
          } else a.st = 'frei';
        } else {
          const back = R() < 0.35,
            w = R() * TAU,
            d = 0.18 + R() * R() * 1.5,
            g = W.boden(a.x, a.y);
          a.zx = back ? a.heim[0] : a.x + Math.cos(w) * d;
          a.zy = back ? a.heim[1] : a.y + Math.sin(w) * d;
          a.zz = clamp(back ? a.heim[2] : a.z + (R() - 0.5) * 0.7 * d, g + 0.2, g + 2.2);
          a.hd = R() < 0.6 ? a.blick0 + (R() - 0.5) * 0.5 : Math.atan2(a.zx - a.x, a.zy - a.y);
          a.st = 'schiesst';
          a.t = 0.8;
        }
      }
    } else if (a.st === 'schiesst') {
      const dx = a.zx - a.x,
        dy = a.zy - a.y,
        dz = a.zz - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(A.v, d * 13 + 0.05);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 26, 70, dt);
      const q = (a.vx * Math.cos(a.hd) - a.vy * Math.sin(a.hd)) * 0.18;
      lage(a, a.hd, 0.05, clamp(q, -0.9, 0.9), dt * 22);
      ton = 1.12;
      laut = 1;
      if (d < 0.012 || a.t <= 0) {
        a.st = 'steht';
        a.t = 0.5 + R() * R() * 4.5;
      }
    } else if (a.st === 'land') {
      const n = a.site.n || [0, 0, 1],
        h = A.lang * 0.2,
        dx = a.sx + n[0] * h - a.x,
        dy = a.sy + n[1] * h - a.y,
        dz = a.sz + n[2] * h - a.z,
        d = Math.hypot(dx, dy, dz) || 1e-6,
        v = Math.min(1.1, 0.03 + d * 3.2);
      steuer(a, (dx / d) * v, (dy / d) * v, (dz / d) * v, 14, 20, dt);
      if (d > 0.12) lage(a, (a.hd += winkel(Math.atan2(dx, dy), a.hd) * Math.min(1, dt * 8)), 0.1, 0, dt * 12);
      else sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.2], dt * 10);
      if (d < 0.004 || a.t <= 0) {
        a.st = 'sitz';
        a.t = 1.5 + R() * 6;
        a.vx = a.vy = a.vz = 0;
        a.blueten++;
      }
    } else if (a.st === 'sitz') {
      const n = a.site.n || [0, 0, 1];
      sitzt(a, n, [Math.sin(a.hd), Math.cos(a.hd), 0.2], dt * 6);
      if (R() < dt * 0.9) a.hd += (R() - 0.5) * 1.6;
      laut = 0;
      if (a.t <= 0 || W.stoert(a, 0.45)) {
        frei(a);
        if (a.blueten > 5) {
          a.weg = R() < 0.5;
        }
        a.st = 'frei';
      }
    }
    a.laut = laut;
    a.ton = ton;
    a.blur += ((laut > 0 ? 1 : 0) - a.blur) * Math.min(1, dt * 20);
    a.fl = 0.35; // (at rest its wings lie half spread)
  }

  // ---------------- butterflies ----------------
  // flug: every wing beat throws it another way – up, down, aside –, now and then a glide with open wings · sitz: it drinks; the wings
  // stand closed over its back or lie open in the sun, opening and closing slowly
  function falter(a, dt, W) {
    const A = ARTEN[a.id],
      R = W.R;
    a.t -= dt;
    if (a.st === 'frei') {
      const s = W.wahl(a, R() < 0.45);
      if (!s || a.blueten > 6 + a.muster * 6) a.st = 'weg';
      else {
        nimm(a, s, R);
        a.st = 'flug';
        // (first a detour across the garden)
        a.umweg = R() < 0.55 ? 1.5 + R() * 5 : 0;
        a.uw = R() * TAU;
        a.hoch = A.tief ? 0.25 + R() * 0.3 : 0.5 + R() * R() * 1.3;
      }
      a.t = 14;
      a.imp = 0;
      a.jz = a.js = 0;
    }
    if (a.st === 'flug' || a.st === 'weg') {
      const zuW = a.st === 'flug';
      if (a.umweg > 0) a.umweg -= dt;
      let dx, dy, zz;
      const g = W.boden(a.x, a.y);
      if (zuW && a.umweg <= 0) {
        dx = a.sx - a.x;
        dy = a.sy - a.y;
        const dh = Math.hypot(dx, dy);
        zz = dh > 0.9 ? Math.max(g + a.hoch, a.sz + 0.2) : a.sz + 0.05 + dh * 0.35;
      } else {
        // a wide wavering curve
        a.uw += a.n[2] * dt * 1.6;
        dx = Math.sin(a.uw) * 4;
        dy = Math.cos(a.uw) * 4;
        if (!zuW && W.weg) {
          dx = W.weg[0] * 5 + a.n[0] * 4;
          dy = W.weg[1] * 5 + a.n[1] * 4;
        }
        zz = g + a.hoch + (zuW ? 0 : 2.2);
      }
      const d = Math.hypot(dx, dy) || 1e-6;
      // the wing beats: an uneven push each
      a.imp -= dt;
      if (a.imp <= 0) {
        const m = A.taumel * (zuW && a.umweg <= 0 ? clamp(d * 1.4, 0.25, 1) : 1);
        a.imp = 0.1 + R() * 0.24;
        a.jz = (R() * 1.5 - 0.62) * m;
        a.js = (R() * 2 - 1) * 0.95 * m;
        a.jh = (R() - 0.5) * 1.5 * m;
        a.schub = 0.65 + R() * 0.6;
        // (the peacock and the small tortoiseshell glide between)
        a.gl = A.gleitet && d > 0.6 && R() < A.gleitet * 0.5 ? 0.25 + R() * 0.45 : 0;
        if (a.gl) a.imp = a.gl;
      }
      const ab = Math.exp(-dt * 3.4);
      a.jz *= ab;
      a.js *= ab;
      a.jh *= ab;
      drift(a.n, dt, 0.7, 0.45, R);
      const hz = Math.atan2(dx, dy) + a.jh + a.n[0] * (d > 1 ? 0.7 : 0.25),
        v = Math.min(A.v * a.schub * (zuW ? 1 : 1.35), 0.22 + d * 1.5),
        sx = Math.cos(hz),
        sy = -Math.sin(hz);
      steuer(
        a,
        Math.sin(hz) * v + sx * a.js + (W.wind ? W.wind[0] * 0.12 : 0),
        Math.cos(hz) * v + sy * a.js + (W.wind ? W.wind[1] * 0.12 : 0),
        clamp((zz - a.z) * 1.9, -0.9, 0.9) + (a.gl > 0 ? -0.22 : a.jz),
        8,
        13,
        dt
      );
      if (a.z < g + 0.05) {
        a.z = g + 0.05;
        a.vz = Math.abs(a.vz);
      }
      const hd = Math.atan2(a.vx, a.vy),
        dr = winkel(hd, a.hd);
      a.hd += dr * Math.min(1, dt * 11);
      lage(a, a.hd, clamp(0.25 + a.vz * 0.5, -0.5, 0.8), clamp(dr * 0.8, -0.7, 0.7), dt * 12);
      // the wings: up together over the back, down to below the body
      if (a.gl > 0) {
        a.gl -= dt;
        a.fl += (0.28 - a.fl) * Math.min(1, dt * 18);
      } else {
        a.ph += dt * TAU * A.fs * (0.85 + 0.3 * a.schub);
        a.fl = 0.42 + 0.98 * Math.cos(a.ph);
      }
      if (zuW && a.umweg <= 0 && Math.hypot(dx, dy, a.sz - a.z) < 0.05) {
        a.st = 'sitz';
        a.blueten++;
        a.t = 3 + R() * R() * 16;
        a.t2 = 0.4 + R() * 1.2;
        a.vx = a.vy = a.vz = 0;
        a.sonnt = !A.zu && R() < 0.6;
        a.auf = 0;
        // it drinks from the edge of the head; sunning it turns its back to the sun
        a.blick = a.sonnt && W.sonne ? [-W.sonne[0], -W.sonne[1], 0.12] : [Math.sin(a.hd), Math.cos(a.hd), 0.2];
      }
      if (zuW && a.t <= 0) {
        frei(a);
        a.st = 'frei';
      }
      if (!zuW && Math.hypot(a.x - W.beob[0], a.y - W.beob[1]) > 15) a.weg = true;
    } else if (a.st === 'sitz') {
      const n = a.site ? a.site.n || [0, 0, 1] : [0, 0, 1],
        // (it stands on its legs on top of the head, whatever way the blossom looks)
        nn = _nn;
      nn[0] = n[0] * 0.45;
      nn[1] = n[1] * 0.45;
      nn[2] = 0.75 + n[2] * 0.25;
      norm(nn);
      const h = A.lang * 0.2,
        kk = Math.min(1, dt * 12);
      a.x += (a.sx + nn[0] * h - a.x) * kk;
      a.y += (a.sy + nn[1] * h - a.y) * kk;
      a.z += (a.sz + nn[2] * h - a.z) * kk;
      sitzt(a, nn, a.blick, dt * 5);
      a.t2 -= dt;
      if (a.t2 <= 0) {
        // the next time the wings move: closed, half open, wide open in the sun
        a.t2 = 0.7 + R() * 2.6;
        a.ziel = A.zu ? 0 : a.sonnt ? (R() < 0.72 ? 1 : 0.15) : R() < 0.35 ? 0.35 + R() * 0.4 : 0;
        if (R() < 0.3) {
          const w = (R() - 0.5) * 0.9,
            b = a.blick;
          a.blick = [b[0] * Math.cos(w) - b[1] * Math.sin(w), b[0] * Math.sin(w) + b[1] * Math.cos(w), b[2]];
        }
      }
      // (slow and eased: it opens over half a second)
      a.auf += ((a.ziel || 0) - a.auf) * Math.min(1, dt * 3.6);
      a.fl += (1.5 - a.auf * 1.32 - a.fl) * Math.min(1, dt * 14);
      if (a.t <= 0 || W.stoert(a, 0.9)) {
        frei(a);
        a.st = 'frei';
        a.vz = 0.7;
      }
    }
    a.laut = 0;
    a.blur = 0;
  }
  const _nn = [0, 0, 1];

  const FLUG = { biene: immen, hummel: immen, schwebfliege: schweb };
  function schritt(a, dt, W) {
    // long frames in small steps: a flight has corners a coarse step would cut
    let rest = Math.min(dt, 0.12);
    a.alter += rest;
    const f = FLUG[a.id] || falter;
    while (rest > 1e-5 && !a.weg) {
      const h = Math.min(rest, 0.02);
      f(a, h, W);
      rest -= h;
    }
    return a;
  }

  // ---------------- how they sound: the numbers (played by tiere/insekten_ton.js) ----------------
  // the strength of the overtones (the first is the wing beat itself), how loud beside a bee, how much its pitch wavers (share), how often
  // (per second), how much of its sound is mere rushing air
  const WELLEN = {
    biene: {
      o: [1, 0.82, 0.55, 0.42, 0.24, 0.2, 0.12, 0.1, 0.06, 0.05, 0.035, 0.025],
      laut: 1,
      zittern: 0.012,
      takt: 7,
    },
    hummel: {
      o: [1, 0.7, 0.62, 0.34, 0.3, 0.16, 0.13, 0.08, 0.06, 0.04, 0.03, 0.02],
      laut: 1.75,
      zittern: 0.016,
      takt: 5,
    },
    schwebfliege: { o: [0.9, 1, 0.34, 0.3, 0.12, 0.09, 0.05, 0.03], laut: 0.5, zittern: 0.006, takt: 9 },
    fliege: {
      o: [0.75, 1, 0.7, 0.52, 0.4, 0.28, 0.22, 0.14, 0.1, 0.08, 0.05, 0.04],
      laut: 0.8,
      zittern: 0.03,
      takt: 11,
    },
    muecke: { o: [1, 0.42, 0.2, 0.12, 0.05, 0.03], laut: 0.34, zittern: 0.02, takt: 6 },
  };
  // loudness by distance (m) from the ear: a hand's breadth away full, at two metres a tenth, beyond four nothing
  const laut = d => (d > 5 ? 0 : (0.062 / (0.3 + d * d * 0.85)) * (1 - sst(3.2, 5, d)));
  // the pitch of something that comes with v m/s (goes: negative) – a little more than it is, or nobody would hear it
  const doppler = v => 1 + clamp((v / 343) * 2.2, -0.08, 0.08);

  return {
    ARTEN,
    LOCKT,
    istFalter,
    aktiv,
    klima,
    lockt,
    neu,
    schritt,
    frei,
    trapez,
    sst,
    WELLEN,
    laut,
    doppler,
  };
})();
if (typeof window !== 'undefined') window.INSREIN = INSREIN;

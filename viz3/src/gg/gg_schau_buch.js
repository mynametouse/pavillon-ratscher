// ===================== echt-bauen „schau“: the screenplay – who fetches, carries, sets and fixes which part when (GGSCHBUCH, pure) =====================
// Turns every step of a WERKPLAN into a scene in which every person and every moving part has its place at every moment, so that it can be
// played, paused, run at any speed and jumped into, forwards and backwards:
//   drehbuch(P, i, start)   step i on the site P (gg/gg_schau_rein.js plane): parts taken from the stacks, carried round everything that stands –
//                           heavy or long ones by two, stones in the wheelbarrow –, set from the side they fit in from, the plan's handles; what
//                           comes again and again is carried as a bundle and goes faster. In natural seconds, with the map to the film's
//   natur(D, tf)            film seconds → natural seconds; raffer(D, t): how much faster than life it runs there
//   stand(P, D, t, S)       where everybody and everything is at the natural time t (S: neuerStand(), written over – no new objects)
//   blick(P, D, o)          from where one sees it best
//   notplan(B)              a simple plan for a building that has none
import { GGSCHREIN } from './gg_schau_rein.js';
export const GGSCHBUCH = (() => {
  const {
    LEUTE,
    FORT,
    RAD,
    clamp,
    glatt,
    dot,
    norm2,
    azVon,
    dreh,
    achsenQ,
    achsenNah,
    dreheQ,
    mischQ,
    naeheQ,
    WENDE,
    EINS,
    masse,
    kasten,
    fuer,
    mitteVon,
    trageEin,
    feld,
    hoehe,
    hoeheWeich,
    freiBei,
    freieZelle,
    pfad,
    wegAus,
    aufWeg,
    gang,
    stehtVor,
    lage,
    masseJetzt,
    woKasten,
  } = GGSCHREIN;
  const GEH = 1.45, // m/s
    TRAG = 1.2,
    SCHWER = 1.0,
    HOLEN = 1.3, // s to pick up
    SETZEN = 1.7;
  const TRANSPORT = new Set(['holen', 'tragen', 'setzen', 'legen']);
  const GUSS = new Set(['giessen', 'schaufeln', 'graben', 'mischen', 'abziehen', 'stampfen']);
  // ---------------------------------------------------------------- how a part is carried ----------------------------------------------------------------
  function tragart(m, zuZweit) {
    const [a, b, c] = m.l,
      platte = b > 0.32 && c < 0.22 && a * b > 0.22;
    if (m.roll) return 'schieb'; // v45-aufbau: on its dolly
    if (zuZweit) return platte ? 'platte2' : a < 1.5 || klobig(m) ? 'kurz2' : 'zwei';
    // natur-trupp: alone with what two should carry – a big plate upright at one's side, something long and heavy with one end on the
    // ground behind, something bulky pushed along on round timbers
    if (brauchtZwei(m)) {
      if (platte && a > 1.25) return 'seite';
      if (a > 1.45 && m.kg > 25 && !klobig(m)) return 'zieh';
      if ((m.kg > 38 || (klobig(m) && m.kg > 25)) && a > 0.45) return 'schieb';
    }
    if (platte && a > 0.55 && !(a > 1.7 && b < 0.5)) return 'platte';
    return a > 1.35 ? 'schulter' : 'arm';
  }
  // natur-trupp: the slope of a part that is dragged: its front end at the hand, the other on the ground
  const ZIEH = 0.86,
    neigung = m => Math.asin(clamp((ZIEH - m.l[2] / 2 - 0.02) / Math.max(1, m.l[0]), 0.05, 0.7));
  // half of what it measures in the direction f (it is pushed as it will stand)
  const halbIn = (m, fx, fy) => (Math.abs(fx) * (m.box[1] - m.box[0]) + Math.abs(fy) * (m.box[3] - m.box[2])) / 2;
  // natur-trupp: a barrel, a bench: one stands before it, not in it
  const klobig = m => m.l[1] > 0.5 && m.l[2] > 0.25;
  const brauchtZwei = m => m.kg > 25 || m.l[0] > 3 || (m.l[1] > 0.32 && m.l[0] * m.l[1] > 1.35);
  // the person's (or the pair's) frame at a moment → the part: its middle and its axes; X: { x, y, z floor, f: forward [x, y] }
  const halb = (m, art) =>
    art === 'kurz2' ? Math.max(0.52, m.l[0] / 2 + (klobig(m) ? 0.36 : 0.22)) : clamp(m.l[0] / 2 - 0.32, 0.5, 2.2);
  function trageLage(T, X, o) {
    const m = T.m,
      fx = X.f[0],
      fy = X.f[1],
      rx = fy,
      ry = -fx,
      [a, b, c] = m.l,
      s = T.seite;
    let vor = 0,
      quer = 0,
      hoch = 1;
    if (T.art === 'arm') {
      vor = 0.3 + Math.min(0.22, b / 2);
      hoch = X.h * 0.56 + c / 2;
    } else if (T.art === 'schulter') {
      vor = 0.08;
      quer = 0.2;
      hoch = X.h * 0.835 + c / 2;
    } else if (T.art === 'platte') {
      vor = 0.34;
      hoch = Math.max(X.h * 0.6, 0.28 + (a > 1.25 ? a : b) / 2);
    } else if (T.art === 'platte2' || T.art === 'seite') {
      quer = 0.3 * s;
      hoch = X.h * 0.42 + b / 2;
    } else if (T.art === 'zieh') {
      const w = neigung(m);
      vor = 0.22 - (Math.cos(w) * a) / 2;
      quer = 0.27;
      hoch = (ZIEH + m.l[2] / 2) / 2;
    } else if (T.art === 'schieb') {
      vor = 0.46 + halbIn(m, fx, fy);
      hoch = m.c[2] - m.box[4] + 0.07;
    } else if (T.art === 'karre') {
      // in the tray of the wheelbarrow, one on the other
      vor = 1.0;
      quer = T.sp * (b + 0.004);
      hoch = 0.44 + T.zl * (c + 0.003) + c / 2;
    } else if (T.art === 'kurz2') hoch = X.h * 0.5;
    else {
      quer = 0.29 * s;
      hoch = X.h * 0.52;
    }
    // a bundle: pieces side by side and on top of each other
    if (T.i != null && T.art !== 'karre') {
      if (T.art === 'platte' || T.art === 'platte2')
        quer += (T.i - (T.n - 1) / 2) * (c + 0.01) * (T.art === 'platte2' ? 1 : 0);
      else {
        quer += T.sp * (b + 0.004) * (T.art === 'arm' ? 0 : 1);
        vor += T.sp * (b + 0.004) * (T.art === 'arm' ? 1 : 0);
        hoch += T.zl * (c + 0.003);
      }
    }
    o[0] = X.x + fx * vor + rx * quer;
    o[1] = X.y + fy * vor + ry * quer;
    o[2] = X.z + hoch;
    return o;
  }
  // several pieces at once: how they lie side by side and on each other
  function buendel(L) {
    if (L.length < 2) return L;
    const X0 = L[0],
      sp =
        X0.art === 'platte' || X0.art === 'platte2'
          ? 1
          : clamp(Math.floor(0.4 / Math.max(0.03, X0.m.l[1])), 1, L.length > 6 ? 3 : 2);
    L.forEach((X, j) => {
      X.i = j;
      X.n = L.length;
      X.sp = (j % sp) - (Math.min(sp, L.length) - 1) / 2;
      X.zl = Math.floor((L.length - 1 - j) / sp);
    });
    return L;
  }
  // the target axes of a carried part [long, second, thin] for the forward direction f
  function trageAchsen(T, f) {
    // (always right-handed, as a part's own axes are)
    const F = [f[0], f[1], 0],
      R = [f[1], -f[0], 0],
      L = [-f[1], f[0], 0],
      U = [0, 0, 1];
    if (T.art === 'arm') return [R, F, U];
    if (T.art === 'schulter') return [F, L, U];
    if (T.art === 'platte') return T.m.l[0] > 1.25 ? [U, R, F] : [L, U, F];
    if (T.art === 'schieb') return T.m.a;
    if (T.art === 'zieh') {
      const w = neigung(T.m),
        c = Math.cos(w),
        s = Math.sin(w);
      return [[f[0] * c, f[1] * c, s], L, [-f[0] * s, -f[1] * s, c]];
    }
    if (T.art === 'kurz2' || T.art === 'karre') return [F, L, U];
    return [F, U, R];
  }
  // where the hands hold it: offsets along the part's axes [long, second, thin] from its middle, for a carrier at the share w of the length
  function griffe(T, rolle) {
    const [a, b, c] = T.m.l;
    if (T.art === 'arm' || T.art === 'karre') {
      const u = Math.min(a * 0.42, 0.26);
      return [
        [-u, 0, -c / 2],
        [u, 0, -c / 2],
      ];
    }
    if (T.art === 'schulter')
      return [
        [0.42, 0, 0],
        [0.3, 0, 0],
      ];
    if (T.art === 'platte')
      return a > 1.25
        ? [
            [-0.12, -b / 2, 0],
            [-0.12, b / 2, 0],
          ]
        : [
            [-a / 2, -0.05, 0],
            [a / 2, -0.05, 0],
          ];
    if (T.art === 'zieh')
      return [
        [a / 2 - 0.34, 0, 0],
        [a / 2 - 0.08, 0, 0],
      ];
    if (T.art === 'seite')
      return [
        [-0.06, -b / 2, 0],
        [0.24, Math.min(b / 2, -b / 2 + 0.66), 0],
      ];
    const h = rolle ? -1 : 1;
    if (T.art === 'kurz2') {
      const u = h * Math.max(0.05, a / 2 - 0.06),
        v = Math.min(b / 2, 0.24);
      return [
        [u, -v, -c / 4],
        [u, v, -c / 4],
      ];
    }
    const u = h * halb(T.m, T.art);
    if (T.art === 'platte2')
      return [
        [u - 0.1 * h, -b / 2, 0],
        [u + 0.12 * h, Math.min(b / 2, -b / 2 + 0.62), 0],
      ];
    return [
      [u - 0.17, 0, 0],
      [u + 0.17, 0, 0],
    ];
  }
  // ---------------------------------------------------------------- the screenplay of a step ----------------------------------------------------------------
  const DAUER = {
    halten: 3,
    schrauben: 2.8,
    haemmern: 2.8,
    saegen: 3.6,
    bohren: 2.4,
    messen: 2.4,
    wasserwaage: 2.4,
    graben: 4.2,
    schaufeln: 3.6,
    stampfen: 3.4,
    mischen: 4,
    giessen: 3.4,
    streichen: 3.6,
    abziehen: 3.2,
    klopfen: 2,
    schneiden: 2.4,
    schauen: 1.8,
  };
  const VERB = {
    holen: ['holt', 'holen'],
    tragen: ['trägt', 'tragen'],
    setzen: ['setzt', 'setzen'],
    legen: ['legt', 'legen'],
    halten: ['hält', 'halten'],
    schrauben: ['schraubt', 'schrauben'],
    haemmern: ['nagelt', 'nageln'],
    saegen: ['sägt zu', 'sägen zu'],
    bohren: ['bohrt vor', 'bohren vor'],
    messen: ['misst nach', 'messen nach'],
    wasserwaage: ['prüft mit der Wasserwaage', 'prüfen mit der Wasserwaage'],
    graben: ['gräbt', 'graben'],
    schaufeln: ['schaufelt', 'schaufeln'],
    stampfen: ['verdichtet', 'verdichten'],
    mischen: ['mischt an', 'mischen an'],
    giessen: ['gießt', 'gießen'],
    streichen: ['streicht', 'streichen'],
    abziehen: ['zieht glatt ab', 'ziehen glatt ab'],
    klopfen: ['klopft fest', 'klopfen fest'],
    schneiden: ['schneidet zu', 'schneiden zu'],
    schauen: ['prüft', 'prüfen'],
    nehmen: ['nimmt weg', 'nehmen weg'],
    fahren: ['holt mit der Schubkarre', 'holen mit der Schubkarre'],
    ziehen: ['zieht', 'ziehen'],
    schieben: ['schiebt auf Rundhölzern', 'schieben auf Rundhölzern'],
  };
  // how far from the spot one stands for it
  const ABSTAND = {
    graben: 0.62,
    schaufeln: 0.75,
    stampfen: 0.5,
    giessen: 0.7,
    saegen: 0.55,
    mischen: 0.7,
    halten: 0.5,
    messen: 0.5,
    schauen: 0.9,
    abziehen: 0.6,
    streichen: 0.62,
  };
  const namen = L => {
    const N = L.map(w => LEUTE[w].wer || LEUTE[w].name),
      t = N.length < 2 ? N.join('') : N.slice(0, -1).join(', ') + ' und ' + N[N.length - 1];
    return t.charAt(0).toUpperCase() + t.slice(1); // (natur-trupp: „Der Helfer …“)
  };
  const zahl = v => String(Math.round(v * 10) / 10).replace('.', ',');
  function mass(T, m) {
    if (T.mass && T.mass.length) return T.mass.map(v => zahl(v)).join(' × ') + ' cm';
    if (m.lager === 'schuett' || m.lager === 'klein') return '';
    return [m.l[2], m.l[1], m.l[0]].map(v => zahl(Math.max(0.1, v * 100))).join(' × ') + ' cm';
  }
  const satz = (P, wer, art, id) => {
    const v = VERB[art] || VERB.schauen,
      T = id && P.T.get(id);
    return namen(wer) + ' ' + v[wer.length > 1 ? 1 : 0] + (T ? ': ' + T.name : '');
  };
  const gleichartig = (P, a, b) => {
    const x = P.M.get(a),
      y = P.M.get(b),
      s = P.T.get(a),
      t = P.T.get(b);
    return (
      x.lager === y.lager &&
      (s.name === t.name || Math.abs(x.l[0] - y.l[0]) < 0.25) &&
      Math.abs(x.l[1] - y.l[1]) < 0.12 &&
      Math.abs(x.l[2] - y.l[2]) < 0.06
    );
  };
  // The step as a list in the plan's order (GRIFF.zeit):
  //   { art: 'teil', id, hol, setz, vorlage }   a part to be set (vorlage: the plan names no handle for it – it goes like this one)
  //   { art: 'griff', g, nach | vor }           a handle; nach: at a part once it sits, vor: at a part before it is set (at the trestles)
  //   { art: 'gang', g }                        material without a part of its own
  //   { art: 'nimm', id, g }                    a helping part taken away
  // and zeige / tilge: parts nobody carries (strings, holes, heaps, a bed of gravel): they come and go while the step is worked on
  const GRIFFE = new WeakMap();
  function griffeVon(s) {
    let L = GRIFFE.get(s);
    if (!L) GRIFFE.set(s, (L = (s.griffe || []).map(g => (g.liegend ? { ...g, ...g.liegend } : g))));
    return L;
  }
  function posten(P, s) {
    const setzt = (s.setzt || []).filter(id => P.T.has(id)),
      drin = new Set(setzt),
      nimmt = (s.nimmt || []).filter(id => P.T.has(id) && !drin.has(id)),
      weg = new Set(nimmt),
      U = new Map(),
      E = [],
      zeige = [],
      tilge = [],
      G = griffeVon(s)
        .map((g, i) => ({ g, z: g.zeit ?? i, i }))
        .sort((a, b) => a.z - b.z || a.i - b.i),
      getragen = new Set(G.filter(q => q.g.teil && TRANSPORT.has(q.g.art)).map(q => q.g.teil)),
      gesetzt = new Map(),
      amGriff = new Set(); // strips and screws that come with a handle
    for (const { g, z } of G)
      if (g.teil && (g.art === 'setzen' || g.art === 'legen') && !gesetzt.has(g.teil)) gesetzt.set(g.teil, z);
    const unit = (id, z, i) => {
      let u = U.get(id);
      if (!u) {
        u = { art: 'teil', id, zeit: z, i, hol: null, setz: null, vorlage: null };
        U.set(id, u);
        E.push(u);
      }
      return u;
    };
    for (const { g, z, i } of G) {
      const id = g.teil;
      if (id && drin.has(id)) {
        if (TRANSPORT.has(g.art) && !P.ohne.has(id)) {
          const u = unit(id, z, i);
          if (g.art === 'setzen' || g.art === 'legen') {
            if (!u.setz) {
              u.setz = g;
              u.zeit = z;
              u.i = i;
            }
          } else {
            u.hol = u.hol || g;
            if (!u.setz) {
              u.zeit = z;
              u.i = i;
            }
          }
        } else if (P.ohne.has(id) && P.M.get(id).lager !== 'schuett') {
          E.push({
            art: 'griff',
            g: TRANSPORT.has(g.art) ? { ...g, art: 'legen' } : g,
            zeit: z,
            i,
            zeigt: amGriff.has(id) ? null : id,
          });
          amGriff.add(id);
        } else if (gesetzt.has(id) && z < gesetzt.get(id)) E.push({ art: 'griff', g, zeit: z, i, vor: id });
        else {
          const u = getragen.has(id) ? U.get(id) || unit(id, z, i) : unit(id, z, i);
          if (P.M.get(id).lager === 'schuett' && GUSS.has(g.art) && !u.guss) {
            u.guss = g;
            continue;
          }
          E.push({ art: 'griff', g, zeit: z, i: i + 0.5, nach: id });
        }
      } else if (id && weg.has(id)) {
        if (!U.has(id)) {
          const u = { art: 'nimm', id, zeit: z, i, g };
          U.set(id, u);
          E.push(u);
        }
      } else if (g.art === 'holen' || g.art === 'tragen') E.push({ art: 'gang', g, zeit: z, i });
      else E.push({ art: 'griff', g, zeit: z, i });
    }
    // ---- parts without a handle ----
    setzt.forEach((id, k) => {
      if (U.has(id) || amGriff.has(id)) return;
      const m = P.M.get(id);
      // v45-aufbau: a string from peg to peg (part.spann: { von, bis }) comes off the reel behind whoever walks along
      if (P.T.get(id).spann) return void E.push({ art: 'schnur', id, zeit: 0, i: 0.5 + k * 0.001 });
      let v = null;
      for (const u of U.values())
        if (u.art === 'teil' && !u.vorlage && gleichartig(P, u.id, id))
          v = v && Math.abs(setzt.indexOf(v.id) - k) < Math.abs(setzt.indexOf(u.id) - k) ? v : u;
      if (m.lager === 'schuett') {
        if (v && v.guss)
          E.push({
            art: 'teil',
            id,
            zeit: v.zeit,
            i: v.i + 0.001 * (k + 1),
            hol: null,
            setz: null,
            vorlage: v,
            guss: null,
          });
        else zeige.push(id);
        return;
      }
      // strings, strips, screws: nobody is said to bring them
      if (P.ohne.has(id)) return void zeige.push(id);
      // after the part before it in the plan's order
      let vor = null;
      for (let j = k - 1; j >= 0 && !vor; j--) vor = E.find(e => e.art === 'teil' && e.id === setzt[j]) || null;
      const nah = v || vor;
      const u = {
        art: 'teil',
        id,
        zeit: nah ? nah.zeit : -1,
        i: nah ? (vor && vor.zeit === nah.zeit ? Math.max(vor.i, nah.i) : nah.i) + 0.001 * (k + 1) : k * 0.001 - 1,
        hol: null,
        setz: null,
        vorlage: v || { ohne: true },
      };
      E.push(u);
    });
    for (const [k, id] of nimmt.entries()) {
      if (U.has(id)) continue;
      const m = P.M.get(id);
      if (P.ohne.has(id) || P.T.get(id).nach)
        tilge.push(id); // (echt-bauen gelaende: a hole that goes over into the next one)
      // supports hold until everything of the step is in place; the rest is cleared first
      else E.push({ art: 'nimm', id, zeit: m.lager === 'holz' && setzt.length ? 1e6 : -2, i: k * 0.001, g: null });
    }
    E.sort((a, b) => a.zeit - b.zeit || a.i - b.i);
    return { E, zeige, tilge, setzt };
  }
  function drehbuch(P, i, start) {
    // after the last step: everybody stands before the finished building and looks at it
    const s = P.W.schritte[i] || SCHLUSS,
      heim = s === SCHLUSS ? feierabend(P) : P.heim,
      F = feld(P, i),
      N = LEUTE.length,
      D = {
        i,
        s,
        F,
        leute: [],
        teile: new Map(),
        griffe: [],
        texte: [],
        fokus: [],
        karren: [],
        setzt: [],
        T: 0,
        film: null,
        marken: [],
        warten: null,
        geister: 0,
        orte: new Map(),
        ruhig: [],
        hoch: null,
        rast: null, // natur-trupp: a break at the beginning of the step: { a, b }
        hilfen: [], // natur-trupp: what stands about for a moment: { art, a, b, x, y, z, az, h, l }
      };
    const cur = [],
      DA = P.da, // natur-trupp: who is there; the others stay far away and are never free
      da = w => DA.includes(w);
    for (let w = 0; w < N; w++) {
      const h = da(w) && start && start.leute[w] && start.leute[w].x < FORT / 2 ? start.leute[w] : heim[w];
      cur.push({ x: h.x, y: h.y, az: h.az, t: da(w) ? 0 : 1e9 });
      D.leute.push([]);
    }
    const KAR = P.karren.map((h, k) => {
      const q = (start && start.karren && start.karren[k]) || h;
      D.karren.push([{ a: 0, x: q.x, y: q.y, az: q.az }]);
      return { x: q.x, y: q.y, az: q.az, t: 0, k };
    });
    const { E, zeige, tilge, setzt } = posten(P, s),
      wer = w => DA[clamp(w | 0, 0, N - 1) % DA.length], // the plan names four: with fewer people each does the work of several
      // … who does a grip and who helps: two different people, or one alone
      beide = g => {
        const a = wer(g.wer),
          b = g.mit == null ? null : wer(g.mit) !== a ? wer(g.mit) : DA.find(w => w !== a);
        return b == null ? [a] : [a, b];
      },
      M = id => P.M.get(id),
      Mz = id => masseJetzt(P, id, i), // … as it lies or stands now
      fertig = new Set(),
      sitzt = new Map();
    // ---------------- standing places ----------------
    // the body of a wheelbarrow: from the handles to the wheel
    const naheKarre = (q, x, y, r) => {
      const s = Math.sin(q.az * RAD),
        c = Math.cos(q.az * RAD),
        v = clamp((x - q.x) * s + (y - q.y) * c, 0.45, 1.6);
      return Math.hypot(x - q.x - s * v, y - q.y - c * v) < r;
    };
    // natur-trupp: where somebody works, from when to when – and is one of them (or somebody who has nothing further to do yet) nearer than eng to
    // a place in the time from a to b
    const STEHT = [];
    const dort = (x, y, eng, w, ohne, a, b) =>
      STEHT.some(e => e.w !== w && e.b > a && e.a < b && !ohne.includes(e.w) && Math.hypot(e.x - x, e.y - y) < eng) ||
      cur.some((c, v) => v !== w && c.t < b && !ohne.includes(v) && Math.hypot(c.x - x, c.y - y) < eng);
    // the first moment from a on when for d seconds nobody else works at any of the places Z
    function freiAb(Z, a, d, ohne) {
      let t = a;
      for (let n = 0; n < 12; n++) {
        const e = STEHT.find(
          q => !ohne.includes(q.w) && q.b > t && q.a < t + d && Z.some(z => Math.hypot(z.x - q.x, z.y - q.y) < 0.48)
        );
        if (!e || e.b > a + 12) return t;
        t = e.b;
      }
      return t;
    }
    // somebody who only stands at (x, y) goes to where he is in nobody's way before it is needed at t
    function raeume(x, y, t, ohne) {
      for (const v of DA) {
        const c = cur[v];
        if (ohne.includes(v) || haelt(v) || c.t > t - 0.4 || Math.hypot(c.x - x, c.y - y) > 0.65) continue;
        const h = [heim[v], ...DA.map(q => heim[q])].find(
          q =>
            Math.hypot(q.x - x, q.y - y) > 1.1 && !cur.some((e, z) => z !== v && Math.hypot(e.x - q.x, e.y - q.y) < 0.7)
        );
        if (h) geh(v, h, Math.max(0, t - 1.8));
      }
    }
    // near `an`, on the side n, free, not where somebody else is at work (o.a, o.b: the time it is about; else from when w is free)
    function platz(an, n, d, w, o = {}) {
      const ab = o.a ?? cur[w].t,
        bis = o.b ?? ab + 6;
      const nn = n ? norm2(n[0], n[1]) : ausRichtung(an),
        a0 = Math.atan2(nn[0], nn[1]);
      let x0 = an[0],
        y0 = an[1];
      if (o.aussen) {
        // work at the roof from outside: beyond the walls
        const W = P.wand;
        for (let k = 0; k < 60; k++) {
          if (x0 < W[0] - 0.02 || x0 > W[1] + 0.02 || y0 < W[2] - 0.02 || y0 > W[3] + 0.02) break;
          x0 += nn[0] * 0.1;
          y0 += nn[1] * 0.1;
        }
      }
      for (const eng of [0.62, 0.4, 0])
        for (const da of [0, 18, -18, 36, -36, 58, -58, 82, -82, 110, -110, 145, -145, 180])
          for (const k of [1, 1.2, 0.85, 1.45, 1.8]) {
            const a = a0 + da * RAD,
              x = x0 + Math.sin(a) * d * k,
              y = y0 + Math.cos(a) * d * k;
            if (!freiBei(F, x, y)) continue;
            // (natur-trupp: not where the barrel will stand)
            if (o.raus && x > o.raus[0] - 0.22 && x < o.raus[1] + 0.22 && y > o.raus[2] - 0.22 && y < o.raus[3] + 0.22)
              continue;
            if (KAR.some(q => o.karre !== q.k && naheKarre(q, x, y, 0.42))) continue;
            // somebody with a barrow needs the room before him too
            if (
              o.karre != null &&
              [0.75, 1.3].some(
                v =>
                  !freiBei(F, x - Math.sin(a) * v, y - Math.cos(a) * v) ||
                  cur.some((c, z) => z !== w && Math.hypot(c.x - x + Math.sin(a) * v, c.y - y + Math.cos(a) * v) < 0.55)
              )
            )
              continue;
            if (eng && dort(x, y, eng, w, o.ohne || [], ab, bis)) continue;
            // (natur-trupp: two at one part do not stand in the same place)
            if (o.nicht && Math.hypot(o.nicht.x - x, o.nicht.y - y) < Math.max(0.5, eng)) continue;
            return { x, y, az: azVon(an[0] - x, an[1] - y) };
          }
      const k = freieZelle(F, x0 + nn[0] * d, y0 + nn[1] * d, 20),
        q = k >= 0 ? mitteVon(F.G, k) : [x0 + nn[0] * d, y0 + nn[1] * d];
      return { x: q[0], y: q[1], az: azVon(an[0] - q[0], an[1] - q[1]) };
    }
    // away from the building's middle; from its middle: towards the stacks
    function ausRichtung(an) {
      const B = P.bau,
        cx = (B[0] + B[1]) / 2,
        cy = (B[2] + B[3]) / 2,
        dx = (an[0] - cx) / Math.max(0.5, B[1] - B[0]),
        dy = (an[1] - cy) / Math.max(0.5, B[3] - B[2]);
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.12) return norm2(P.heim[DA[0]].x - an[0], P.heim[DA[0]].y - an[1]);
      return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    }
    // the free spot nearest to a given one, looking at an
    function platzBei(p, an) {
      const k = freiBei(F, p[0], p[1]) ? -1 : freieZelle(F, p[0], p[1], 14),
        q = k >= 0 ? mitteVon(F.G, k) : p;
      return { x: q[0], y: q[1], az: azVon(an[0] - q[0], an[1] - q[1]) };
    }
    // is p on or over a roof that is covered already?
    const DECKUNG = P.W.teile.filter(
      T =>
        stehtVor(P, T.id, i) &&
        !T.hilf &&
        M(T.id).box[4] > 1.4 &&
        Math.abs(M(T.id).a[2][2]) > 0.55 &&
        M(T.id).l[1] > 0.45 &&
        M(T.id).l[2] < 0.16
    );
    const aufDach = p => p[2] > 1.7 && DECKUNG.some(T => (z => z > 1.5 && p[2] > z - 0.1)(obenBei(T, p[0], p[1])));
    const nachAussen = (an, n) => {
      const W = P.wand;
      return n && (an[0] - (W[0] + W[1]) / 2) * n[0] + (an[1] - (W[2] + W[3]) / 2) * n[1] > 0.1;
    };
    // the spot of a handle that is out of reach (on a roof, seen from the eaves): along the part towards the person, on its surface
    function erreichbar(an, q) {
      const d = Math.hypot(an[0] - q.x, an[1] - q.y);
      if (d < 0.95) return an;
      const k = 0.62 / d,
        x = q.x + (an[0] - q.x) * k,
        y = q.y + (an[1] - q.y) * k;
      let z = -1;
      for (const T of P.W.teile) {
        if (!(stehtVor(P, T.id, i) || fertig.has(T.id)) || T.hilf) continue;
        const b = Mz(T.id).box;
        if (x < b[0] || x > b[1] || y < b[2] || y > b[3] || b[5] < z) continue;
        z = Math.max(z, obenBei(T, x, y));
      }
      return z > 1.2 ? [x, y, z] : [x, y, Math.min(an[2], 2.1)];
    }
    // ---------------- segments of people, parts, barrows ----------------
    const seg = (w, q) => {
      if (q.g) STEHT.push({ w, x: q.x, y: q.y, a: q.a - 0.4, b: q.b + 0.4 }); // natur-trupp
      D.leute[w].push(q);
      cur[w] = { x: q.x1, y: q.y1, az: q.az1, t: q.b };
      return q;
    };
    // whom one has to go round (natur-trupp: from a to b in time – where they work then, not where they will be later)
    const andere = (L, a = 0, b = 1e9) => [
      ...cur.filter((c, v) => !L.includes(v) && c.t < b),
      ...STEHT.filter(e => !L.includes(e.w) && e.b > a && e.a < b),
      ...KAR.flatMap(q =>
        [0.7, 1.05, 1.45].map(v => ({ x: q.x + Math.sin(q.az * RAD) * v, y: q.y + Math.cos(q.az * RAD) * v }))
      ),
    ];
    // natur-trupp: on this way (W, from a on, for T seconds) – how long would he be in somebody else, or in what one of them carries, or his own
    // beam in them? (tenths of a second that hurt) lang: half of what he carries himself
    const _wo = LEUTE.map(() => neuerPerson()),
      langVon = o =>
        o.trag && o.trag.length && !gelegt(o) && /^(schulter|zwei|platte2|zieh)$/.test(o.trag[0].art)
          ? o.trag[0].m.l[0] / 2
          : 0;
    function reibung(w, W, a, T, lang, ohne) {
      let s = 0;
      for (let t = a; t < a + T + 0.25; t += 0.2) {
        const k = W.L * gang(t - a, T);
        aufWeg(W, k, _p);
        const px = _p[0],
          py = _p[1];
        let ux = 0,
          uy = 0;
        if (lang) {
          aufWeg(W, Math.min(W.L, k + 0.3), _q);
          aufWeg(W, Math.max(0, k - 0.3), _p);
          const l = Math.hypot(_q[0] - _p[0], _q[1] - _p[1]) || 1;
          ux = (_q[0] - _p[0]) / l;
          uy = (_q[1] - _p[1]) / l;
        }
        for (const v of DA) {
          if (v === w || ohne.includes(v)) continue;
          let o = cur[v],
            l = 0;
          if (D.leute[v].length) {
            o = person(D, v, t, _wo[v]);
            l = langVon(o);
          }
          const dx = px - o.x,
            dy = py - o.y,
            d = Math.hypot(dx, dy);
          if (d < 0.46) s++;
          else {
            if (l && d < l + 0.35) {
              const sx = Math.sin(o.az * RAD),
                cy = Math.cos(o.az * RAD),
                u = clamp(dx * sx + dy * cy, -l, l);
              if (Math.hypot(dx - sx * u, dy - cy * u) < 0.34) s++;
            }
            if (lang && d < lang + 0.35) {
              const u = clamp(-dx * ux - dy * uy, -lang, lang);
              if (Math.hypot(dx + ux * u, dy + uy * u) < 0.34) s++;
            }
          }
        }
      }
      return s;
    }
    // … then he lets the other one pass first: how long he waits before he goes
    function gleich(Lt, WW, a, T, lang) {
      let best = 0,
        bw = 1e9;
      for (const v of [0, 0.5, 1, 1.6, 2.3, 3.1]) {
        let s = v * 2.2;
        for (const [k, w] of Lt.entries()) s += reibung(w, WW[k], a + v, T, lang, Lt);
        if (s < bw - 1e-6) {
          bw = s;
          best = v;
        }
        if (s <= v * 2.2) break;
      }
      return best;
    }
    // (no way at all: who, from where, where to – V65, so that one can see what stands there)
    const geist = (w, a, b) => (D.geister++, (D.geisterWo ||= []).push([w, ...a, ...b].map(v => Math.round(v * 100) / 100))); // prettier-ignore
    // w walks to the place q (from ab on), → when it is there
    function geh(w, q, ab = 0, v = GEH, trag = null, x = null) {
      const c = cur[w],
        d = Math.hypot(q.x - c.x, q.y - c.y);
      let a = Math.max(c.t, ab);
      if (d < 0.12) {
        if (Math.abs(dreh(c.az, q.az)) > 8)
          seg(
            w,
            Object.assign(
              { art: 'steh', a, b: a + 0.3, x: c.x, y: c.y, x1: c.x, y1: c.y, az: c.az, az1: q.az, trag },
              x
            )
          );
        return cur[w].t;
      }
      const p = pfad(F, [c.x, c.y], [q.x, q.y], andere([w], a, a + d / v + 1));
      if (p.geist) geist(w, [c.x, c.y], [q.x, q.y]);
      if (p.nah) q = bisDahin(p, q);
      const W = wegAus(p.p),
        T = Math.max(0.5, W.L / v + 0.4);
      if (DA.length > 1) {
        const l = trag && trag.length && !(x && x.karre != null) ? langVon({ trag }) : 0,
          s = gleich([w], [W], a, T, l);
        if (s) warte(w, a + s, trag ? { trag } : null);
        a += s;
      }
      seg(
        w,
        Object.assign({ art: 'geh', a, b: a + T, w: W, s0: 0, s1: W.L, x1: q.x, y1: q.y, az: c.az, az1: q.az, trag }, x)
      );
      return a + T;
    }
    // no way in: he stops where he gets nearest to it and hands things over from there
    const bisDahin = (p, q) => {
      const e = p.p[p.p.length - 1];
      return { x: e[0], y: e[1], az: azVon(q.x - e[0], q.y - e[1]) };
    };
    const warte = (w, bis, x) => {
      const c = cur[w];
      if (bis - c.t > 1e-3)
        seg(
          w,
          Object.assign({ art: 'steh', a: c.t, b: bis, x: c.x, y: c.y, x1: c.x, y1: c.y, az: c.az, az1: c.az }, x)
        );
    };
    function tu(w, g, a, d, x = null) {
      const c = cur[w],
        an = g.an || [c.x + Math.sin(c.az * RAD) * 0.6, c.y + Math.cos(c.az * RAD) * 0.6, 0.9],
        G = {
          art: g.art,
          an,
          n: g.n ? norm2(g.n[0], g.n[1]) : norm2(c.x - an[0], c.y - an[1]),
          teil: g.teil || null,
          a,
          b: a + d,
          wer: w,
          mit: (g.mit || []).filter(v => v !== w), // natur-trupp: who does it with him
          neben: !!g.neben,
          lang: !!g.lang, // he does it as long as others need: the film does not slow down for it
          becher: !!g.becher,
          ab: !!g.ab, // put down here, not yet at its place
        },
        zu = Math.hypot(an[0] - c.x, an[1] - c.y) > 0.15 ? azVon(an[0] - c.x, an[1] - c.y) : c.az;
      warte(w, a, x);
      seg(
        w,
        Object.assign(
          {
            art: 'griff',
            a,
            b: a + d,
            x: c.x,
            y: c.y,
            x1: c.x,
            y1: c.y,
            az: cur[w].az,
            az1: g.gerade ? c.az : zu,
            g: G,
          },
          x
        )
      );
      D.griffe.push(G);
      D.fokus.push({ a, b: a + d, p: an });
      return a + d;
    }
    const teilSeg = (id, q) => {
      if (!D.teile.has(id)) D.teile.set(id, []);
      const L = D.teile.get(id);
      if (L.length && L[L.length - 1].b < q.a) L[L.length - 1].b = q.a;
      L.push(q);
    };
    const text = (a, b, t, sub, leute) => D.texte.push({ a, b, t, sub: sub || '', leute: leute || null });
    const wieSchwer = (T, m) =>
      [mass(T, m), m.kg >= 1 && m.lager !== 'schuett' ? Math.round(m.kg) + ' kg' : ''].filter(Boolean).join(' · ');
    const dauer = g => clamp((g.dauer || DAUER[g.art] || 2.5) * 0.7, 1.4, 4);
    // ---- what must be over first: everything of the plan with a smaller number ----
    // (the same part again and again does not wait for its like: two crews lay stones side by side – only what carries it stands first)
    const enden = [],
      anfang = 0.35,
      tor = (z, reihe) => {
        let t = anfang;
        for (const e of enden) if (e.z < z && e.t > t && !(reihe && e.reihe === reihe)) t = e.t;
        return t;
      },
      merke = (z, t, reihe) => enden.push({ z, t, reihe: reihe || null });
    // ---- who ----
    const genannt = new Map();
    for (const e of E) {
      const g = e.g || e.setz || e.hol || e.guss;
      if (g) for (const w of beide(g)) genannt.set(w, (genannt.get(w) || 0) + 1);
    }
    const haende = new Map(); // crew → { crew, L: what it fetched, Z: the places, k: the next one }
    const helfer = (ohne = []) => {
      let best = -1,
        bw = 1e9;
      for (let w = 0; w < N; w++) {
        const q = cur[w].t + (genannt.get(w) || 0) * 1.5;
        if (!ohne.includes(w) && q < bw - 0.01) {
          bw = q;
          best = w;
        }
      }
      return best < 0 ? DA[0] : best;
    };
    // ---- the crew of a part: as many as the plan says or the weight asks for; those who are free first (the plan's own at par) – so one
    // crew fetches while the other sets
    const HALTER = new Map(); // natur-trupp: who holds a frame that was raised until its props are fixed: person → { a, an, n }
    const haelt = w => HALTER.has(w) || [...haende.values()].some(H => H.crew.includes(w));
    function mannschaft(u) {
      const m = M(u.id),
        g = u.setz || u.hol || (u.vorlage && !u.vorlage.ohne ? u.vorlage.setz || u.vorlage.hol : null),
        plan = g ? beide(g.mit == null && u.hol && u.hol.mit != null ? { wer: g.wer, mit: u.hol.mit } : g) : [],
        karre = m.lager === 'stein' && KAR.length > 0,
        n = m.roll ? 1 : Math.min(DA.length, plan.length > 1 || (brauchtZwei(m) && !karre) ? 2 : 1),
        bald = new Map(), // handles of the plan soon asked of somebody
        z = u.zeit;
      for (const e of E)
        if (e.art === 'griff' && !e.fertig && e.zeit >= z - 1 && e.zeit <= z + 1.5) bald.set(wer(e.g.wer), 1);
      const wert = w =>
          (haelt(w) ? 1e4 : 0) + cur[w].t + (plan.includes(w) ? 0 : 1.2) + (bald.has(w) && !plan.includes(w) ? 4 : 0),
        L = DA.slice().sort((a, b) => wert(a) - wert(b));
      return L.slice(0, n);
    }
    const TEILE = E.filter(e => e.art === 'teil');
    const art = new Map(); // the kinds of parts in this step and how many of each
    for (const u of TEILE) {
      let k = [...art.keys()].find(q => gleichartig(P, q, u.id));
      if (!k) art.set((k = u.id), []);
      art.get(k).push(u);
      u.reihe = art.get(k);
      u.nr = u.reihe.length - 1;
    }
    const mitKarre = m => KAR.length > 0 && m.lager === 'stein' && m.kg >= 5 && m.l[0] <= 0.95;
    // the barrow that is free first
    const freieKarre = () => KAR.reduce((a, b) => (b.t < a.t - 0.01 ? b : a)).k;
    // ---------------- carrying ----------------
    const last = (u, leute) => {
      const m = M(u.id);
      return {
        id: u.id,
        m,
        z: Mz(u.id),
        leute,
        art: tragart(m, leute.length > 1),
        seite: 1,
        i: null,
        n: 1,
        sp: 0,
        zl: 0,
        q0: EINS,
        u,
      };
    };
    // the bundle one goes for: this part and those that come next, as far as one can carry them
    function ladung(u, crew) {
      const L = [u],
        m = M(u.id),
        paar = crew.length > 1,
        a = tragart(m, paar),
        karre = mitKarre(m);
      // (natur-trupp: alone with a beam that goes up one end after the other: one at a time)
      if (DA.length === 1 && m.l[0] >= 2.6 && m.c[2] >= 1.25 && !karre) return L;
      // the first of many alone: it is shown as it is
      if (u.nr === 0 && u.reihe.length >= 4 && !karre) return L;
      const offen = u.reihe.filter(q => !q.geholt).length,
        mal = Math.max(
          1,
          offen / (karre ? 40 : { arm: 30, schulter: 20, zwei: 16, platte: 12, platte2: 8, kurz2: 8 }[a])
        ),
        kgMax = (karre ? 105 : paar ? 56 : 27) * mal,
        nMax = Math.round((karre ? 8 : { arm: 8, schulter: 6, zwei: 5, platte: 3, platte2: 2, kurz2: 2 }[a]) * mal);
      let kg = m.kg;
      for (let j = E.indexOf(u) + 1; j < E.length && L.length < nMax; j++) {
        const f = E[j];
        if (f.art === 'teil') {
          if (f.geholt) continue;
          const q = M(f.id);
          if (
            q.lager !== m.lager ||
            tragart(q, paar) !== a ||
            (!paar && brauchtZwei(q)) ||
            Math.abs(q.l[0] - m.l[0]) > Math.max(0.35, m.l[0] * 0.3) ||
            kg + q.kg > kgMax
          )
            break;
          kg += q.kg;
          L.push(f);
        } else if (f.g && !f.fertig && beide(f.g).some(w => crew.includes(w))) break;
      }
      return L;
    }
    function amStapel(X) {
      const p = P.pose.get(X.id),
        q = p.stapel,
        bei = u => {
          const s = q.stell0(u, q.wo && klobig(X.m) ? 0.44 : 0.4);
          // v45-aufbau: where it stands there may be something beside it
          return q.wo ? platzBei(s, [p.m[0], p.m[1]]) : { x: s[0], y: s[1], az: q.az };
        };
      if (X.leute.length === 1) return [bei(clamp(p.u, -q.w / 2, q.w / 2))];
      const h = halb(X.m, X.art);
      return [bei(p.u + h), bei(p.u - h)];
    }
    // where the crew stands to set the part
    function amZiel(X, ab, bis) {
      const u = X.u,
        m = X.z,
        g =
          u.setz ||
          u.hol ||
          (u.guss ? u.guss : null) ||
          (E.find(e => e.art === 'griff' && e.nach === u.id) || {}).g ||
          null,
        c = m.c,
        w0 = X.leute[0],
        ohne = { ohne: X.leute, a: ab, b: bis, raus: klobig(m) ? m.box : null };
      // the plan says where to stand
      if (g && g.stand)
        return X.leute.map((w, k) =>
          platzBei(k ? g.stand2 || [2 * c[0] - g.stand[0], 2 * c[1] - g.stand[1]] : g.stand, (k ? g.an2 : g.an) || c)
        );
      let n = g && g.n ? norm2(g.n[0], g.n[1]) : null;
      if (!n && u.vorlage && !u.vorlage.ohne) {
        // like the part it goes with, but on its own side of the building
        const v = u.vorlage,
          gv = v.setz || v.hol || (E.find(e => e.art === 'griff' && e.nach === v.id) || {}).g;
        n = ausRichtung(c);
        if (gv && gv.n && !nachAussen(Mz(v.id).c, gv.n)) n = [-n[0], -n[1]];
      }
      if (!n) n = ausRichtung(c);
      // what goes onto a roof that is covered is set from outside, never from under it
      const oben = aufDach(c);
      if (oben && !nachAussen(c, n)) n = ausRichtung(c);
      const dach = oben || (c[2] > 1.7 && /platten|blech|glas|bretter/.test(m.lager) && nachAussen(c, n));
      if (dach) ohne.aussen = true;
      // the end of the part next to the person
      const l = m.a[0],
        lh = Math.hypot(l[0], l[1]),
        e = lh > 0.35 ? [l[0] / lh, l[1] / lh] : null,
        laengs = e ? Math.abs(e[0] * n[0] + e[1] * n[1]) : 0;
      if (X.leute.length === 1) {
        const d = klobig(m)
          ? halbIn(m, n[0], n[1]) + 0.42
          : c[2] < 0.35
            ? 0.55
            : 0.58 + Math.min(0.3, laengs > 0.7 ? (m.l[0] * lh) / 2 : 0);
        return [platz(c, n, d, w0, ohne)];
      }
      if (klobig(m)) {
        // natur-trupp: on two sides of the barrel, before it – the first pair of sides where there is room for both
        const a0 = e ? Math.atan2(e[0], e[1]) : Math.atan2(n[0], n[1]);
        for (const w of [0, 90, 45, 135, 20, 70, 110, 160]) {
          const d = [Math.sin(a0 + w * RAD), Math.cos(a0 + w * RAD)],
            h = halbIn(m, d[0], d[1]) + 0.36,
            Z = [1, -1].map(k => ({
              x: c[0] + d[0] * h * k,
              y: c[1] + d[1] * h * k,
              az: azVon(-d[0] * k, -d[1] * k),
            }));
          if (Z.every(z => freiBei(F, z.x, z.y) && !KAR.some(q => naheKarre(q, z.x, z.y, 0.42)))) return Z;
        }
      }
      if (e && laengs < 0.75) {
        // one at each end, beside it
        let q = [-e[1], e[0]];
        if (q[0] * n[0] + q[1] * n[1] < 0) q = [-q[0], -q[1]];
        const h = halb(m, X.art) * lh,
          an = k => [c[0] + e[0] * h * k, c[1] + e[1] * h * k, c[2]];
        const eins = platz(an(1), q, 0.4, w0, ohne);
        return [eins, platz(an(-1), q, 0.4, X.leute[1], { ...ohne, nicht: eins })];
      }
      if (e && !dach && m.lager === 'holz') {
        // a rafter: one at its foot outside, one at its head
        const h = (m.l[0] * lh) / 2;
        const eins = platz([c[0] + n[0] * h * 0.75, c[1] + n[1] * h * 0.75, c[2]], n, 0.45, w0, ohne);
        return [
          eins,
          platz([c[0] - n[0] * h * 0.6, c[1] - n[1] * h * 0.6, c[2]], [-n[0], -n[1]], 0.2, X.leute[1], {
            ...ohne,
            nicht: eins,
          }),
        ];
      }
      // side by side on the side n
      const t = [n[1], -n[0]],
        h = clamp(m.l[1] / 2 - 0.1, 0.4, 0.62),
        d = dach ? 0.45 : 0.5;
      const eins = platz([c[0] + t[0] * h, c[1] + t[1] * h, c[2]], n, d, w0, ohne);
      return [eins, platz([c[0] - t[0] * h, c[1] - t[1] * h, c[2]], n, d, X.leute[1], { ...ohne, nicht: eins })];
    }
    // from which side it comes to its place: where nothing is in the way
    function anflug(X, von) {
      if (X.m.roll) return [...norm2(von.x - X.z.c[0], von.y - X.z.c[1]).map(v => v * 0.35), 0.07]; // v45-aufbau: it rolls in
      const m = X.z,
        flach = Math.abs(m.a[2][2]) > 0.75,
        d = [von.x - m.c[0], von.y - m.c[1]],
        K = [],
        t = m.a[2],
        th = Math.hypot(t[0], t[1]);
      if (!flach && th > 0.6 && m.l[2] < 0.25 && m.l[1] > m.l[2] * 1.6) {
        const k = t[0] * d[0] + t[1] * d[1] >= 0 ? 0.3 : -0.3;
        K.push([t[0] * k, t[1] * k, 0.04], [-t[0] * k, -t[1] * k, 0.04]);
      }
      K.push([0, 0, 0.22]);
      const e = norm2(d[0], d[1]);
      K.push([e[0] * 0.32, e[1] * 0.32, 0.03]);
      let best = K[0],
        bw = 1e9;
      K.forEach((v, k) => {
        const b = m.box;
        let w = k * 0.02;
        for (const T of P.W.teile) {
          if (T.id === X.id || !(stehtVor(P, T.id, i) || fertig.has(T.id))) continue;
          const q = Mz(T.id).box,
            ox = Math.min(b[1] + v[0], q[1]) - Math.max(b[0] + v[0], q[0]) - 0.012,
            oy = Math.min(b[3] + v[1], q[3]) - Math.max(b[2] + v[1], q[2]) - 0.012,
            oz = Math.min(b[5] + v[2], q[5]) - Math.max(b[4] + v[2], q[4]) - 0.012;
          if (ox > 0 && oy > 0 && oz > 0) w += ox * oy * oz * 1000 + 0.05;
        }
        if (w < bw - 1e-6) {
          bw = w;
          best = v;
        }
      });
      return best;
    }
    const richtung = (a, b) => norm2(b.x - a.x, b.y - a.y);
    // natur-trupp: at a place of the stacks one takes up his part at a time, with room for what he swings round. Who comes later sets out later
    // and arrives when it is free. → when each of Lt leaves for his place of A; r: how far others have to keep off, d: how long it takes
    const DORT = [];
    function nacheinander(Lt, A, ab, d, r) {
      const hin = Lt.map((w, k) => {
        const c = cur[w];
        if (Math.hypot(A[k].x - c.x, A[k].y - c.y) < 0.12) return 0;
        const p = pfad(F, [c.x, c.y], [A[k].x, A[k].y], andere([w]));
        return Math.max(0.5, wegAus(p.p).L / GEH + 0.4);
      });
      let t = Math.max(...Lt.map((w, k) => Math.max(cur[w].t, ab) + hin[k]));
      for (let n = 0; n < 24; n++) {
        const q = DORT.find(
          e =>
            !Lt.includes(e.w) &&
            e.b > t &&
            e.a < t + d + 0.9 &&
            A.some(p => Math.hypot(p.x - e.x, p.y - e.y) < Math.max(r, e.r))
        );
        if (!q) break;
        t = q.b;
      }
      A.forEach((p, k) => DORT.push({ x: p.x, y: p.y, a: t - 0.3, b: t + d + 0.9, w: Lt[k], r }));
      for (const p of A) raeume(p.x, p.y, t, Lt);
      return hin.map(h => t - h);
    }
    // the crew goes to the stacks, takes the bundle of u and carries it to the first place
    function hole(u, ab, soll = 0) {
      const crew = mannschaft(u),
        U = ladung(u, crew),
        L = U.map(q => last(q, crew)),
        X0 = L[0],
        m = X0.m;
      for (const q of U) {
        q.crew = crew;
        q.geholt = true;
      }
      if (mitKarre(m)) return holeMitKarre(L, freieKarre(), ab);
      buendel(L);
      const Z = L.map(x => amZiel(x)),
        nimmt = L.length > 1 ? 1.5 : crew.length > 1 ? HOLEN + 0.6 : HOLEN; // (two: a look, a nod, then up)
      if (soll > 0) {
        const A = amStapel(X0)[0],
          c = cur[crew[0]],
          weg = Math.hypot(A.x - c.x, A.y - c.y) / GEH + Math.hypot(A.x - Z[0][0].x, A.y - Z[0][0].y) / SCHWER;
        ab = Math.max(ab, soll - weg * 1.25 - HOLEN - 2);
      }
      const t0 = Math.max(cur[crew[0]].t, ab),
        b = trage(L, Z[0], ab, nimmt);
      const T = P.T.get(X0.id),
        viele = L.length > 1 ? L.length + ' Stück' : wieSchwer(T, m);
      text(Math.max(ab, t0), X0.t0 + 1.2, satz(P, crew, 'holen', X0.id), viele, crew);
      const wie = { zieh: 'ziehen', schieb: 'schieben' }[X0.art] || 'tragen';
      text(X0.t0 + 1.2, b, satz(P, crew, wie, X0.id), viele, crew);
      haende.set(crew.join(), { crew, L, Z, k: 0, t: b });
    }
    // L from the stack to the places Z; → when the crew stands there
    function trage(L, Z, ab, auf) {
      const T = L[0],
        paar = T.leute.length > 1,
        [a, b] = T.leute,
        A = amStapel(T),
        p0 = P.pose.get(T.id).m,
        // (what is pushed is not lifted: both hands against it, no bending down)
        an = T.art === 'schieb' ? [p0[0], p0[1], Math.min(p0[2] + T.m.c[2] - T.m.box[4], 0.98)] : p0;
      let kg = 0;
      for (const q of L) kg += q.m.kg;
      const v = paar || kg > 18 ? SCHWER : TRAG,
        raum = clamp(T.m.l[0] / 2 + 0.35, 0.8, 1.7); // (natur-trupp: what is taken up swings round)
      let t0, t1;
      if (!paar) {
        const weg = Math.hypot(A[0].x - Z[0].x, A[0].y - Z[0].y) / v + 0.4,
          // (natur-trupp: is the place at the building still taken when he would be there? He waits before he goes for it, not at the stack
          // with the boards on his shoulder, where the next one wants to be)
          ab0 = Math.max(cur[a].t, ab),
          da = ab0 + Math.hypot(cur[a].x - A[0].x, cur[a].y - A[0].y) / GEH + 0.4 + auf + weg;
        t0 = geh(a, A[0], nacheinander([a], A, ab0 + Math.max(0, freiAb(Z, da, 1.8, [a]) - da), auf, raum)[0]);
        tu(a, { art: 'holen', an, teil: T.id, gerade: true }, t0, auf, { trag: L });
        const los = freiAb(Z, t0 + auf + weg, 1.8, [a]) - weg;
        warte(a, los, { trag: L });
        t1 = geh(a, Z[0], 0, v, L);
      } else {
        const m0 = [(A[0].x + A[1].x) / 2, (A[0].y + A[1].y) / 2],
          vorn = Math.hypot(A[0].x - Z[0].x, A[0].y - Z[0].y) + Math.hypot(A[1].x - Z[1].x, A[1].y - Z[1].y),
          kreuzt = Math.hypot(A[0].x - Z[1].x, A[0].y - Z[1].y) + Math.hypot(A[1].x - Z[0].x, A[1].y - Z[0].y);
        if (kreuzt < vorn) A.reverse();
        const f = Math.hypot(Z[0].x - m0[0], Z[0].y - m0[1]) >= Math.hypot(Z[1].x - m0[0], Z[1].y - m0[1]) ? 0 : 1, // the one in front
          Lt = [a, b],
          los = nacheinander(Lt, A, ab, auf, 0.9),
          ta = geh(a, A[0], los[0]),
          tb = geh(b, A[1], los[1]);
        t0 = Math.max(ta, tb);
        for (const [k, w] of Lt.entries())
          tu(w, { art: 'holen', an, teil: T.id, gerade: true, mit: Lt }, t0, auf, { trag: L, rolle: k });
        t1 = gemeinsam(Lt, L, Z, v, f);
      }
      seite(L, Z);
      // turned so that it arrives as it will be set, picked up as it lies
      const fz = paar ? richtung(Z[1], Z[0]) : [Math.sin(Z[0].az * RAD), Math.cos(Z[0].az * RAD)],
        fa = paar ? richtung(A[1], A[0]) : [Math.sin(A[0].az * RAD), Math.cos(A[0].az * RAD)];
      for (const [j, X] of L.entries()) {
        vorzeichen(X, fz);
        X.q0 = wendeNah(X.m.a, P.pose.get(X.id).q, trageQ(X, fa));
        const e = L.length > 1 ? (j / L.length) * auf * 0.35 : 0;
        teilSeg(X.id, { art: 'heben', a: t0 + auf * 0.3 + e, b: t0 + auf * 0.75 + e, X });
        teilSeg(X.id, { art: 'mit', a: t0 + auf * 0.75 + e, b: t1, X });
        X.t0 = t0;
      }
      return t1;
    }
    // the part on the side of the two where it will be set
    function seite(L, Z) {
      if (L[0].leute.length < 2) return;
      const e = richtung(Z[1], Z[0]),
        mm = [(Z[0].x + Z[1].x) / 2, (Z[0].y + Z[1].y) / 2];
      const s = (L[0].z.c[0] - mm[0]) * e[1] - (L[0].z.c[1] - mm[1]) * e[0] >= 0 ? 1 : -1;
      for (const X of L) X.seite = s;
    }
    // natur-trupp: … and stay at its two ends: the middle of the part goes its way round what stands, on the way one walks behind the other, at
    // both ends of it they turn as the part lay and as it will be set – no faster than one can step round. → a way for each of them, both by the
    // length of the middle's (so they keep their distance), or null: they do not get through like that
    function paarWege(Lt, Z, v, f) {
      const A = Lt.map(w => cur[w]),
        hA = Math.hypot(A[0].x - A[1].x, A[0].y - A[1].y) / 2,
        hZ = Math.hypot(Z[0].x - Z[1].x, Z[0].y - Z[1].y) / 2;
      if (hA < 0.3 || hZ < 0.3) return null;
      const m = (P2, k) => (P2[0][k] + P2[1][k]) / 2,
        a = Math.max(A[0].t, A[1].t),
        a0 = [m(A, 'x'), m(A, 'y')],
        z0 = [m(Z, 'x'), m(Z, 'y')],
        p = pfad(F, a0, z0, andere(Lt, a, a + Math.hypot(a0[0] - z0[0], a0[1] - z0[1]) / v + 1.5));
      if (p.geist || p.nah) return null;
      // (if they do not get round a corner the one way, then with the other one in front)
      const M = wegAus(p.p),
        eins = reihe(f),
        zwei = eins.zu > 0.12 ? reihe(1 - f) : null,
        best = zwei && zwei.zu < eins.zu ? zwei : eins;
      return best.zu <= 0.2 ? best : null;
      function reihe(f) {
        const n = Math.max(2, Math.ceil(M.L / 0.1)),
          ds = M.L / n,
          wA = azVon(A[0].x - A[1].x, A[0].y - A[1].y),
          wZ = azVon(Z[0].x - Z[1].x, Z[0].y - Z[1].y),
          // degrees on ten centimetres of the way
          dreht = clamp((5.7 / Math.max(hA, hZ)) * (ds / 0.1), 2, 12),
          U = [wA],
          wo = (s, o) => aufWeg(M, clamp(s, 0, M.L), o);
        for (let i = 1; i <= n; i++) {
          wo(i * ds + 0.45, _p);
          wo(i * ds - 0.45, _q);
          const l = Math.hypot(_p[0] - _q[0], _p[1] - _q[1]),
            w = l > 0.05 ? azVon(_p[0] - _q[0], _p[1] - _q[1]) + (f ? 180 : 0) : U[i - 1];
          U.push(U[i - 1] + clamp(dreh(U[i - 1], w), -dreht, dreht));
        }
        let w = wZ;
        for (let i = n; i >= 0; i--) {
          const d = dreh(w, U[i]);
          w = U[i] = i === n ? wZ : w + clamp(d, -dreht, dreht);
        }
        // (a way too short for all of the turn: it is made evenly)
        const rest = dreh(U[0], wA),
          G2 = [[], []],
          l = [];
        let zu = 0;
        for (let i = 0; i <= n; i++) {
          const k = i / n,
            e = (U[i] + rest * (1 - glatt(k))) * RAD,
            h = hA + (hZ - hA) * k;
          wo(i * ds, _p);
          l.push(i * ds);
          for (const r of [0, 1]) {
            const q = i === 0 ? [A[r].x, A[r].y] : i === n ? [Z[r].x, Z[r].y] : null,
              x = q ? q[0] : _p[0] + Math.sin(e) * h * (r ? -1 : 1),
              y = q ? q[1] : _p[1] + Math.cos(e) * h * (r ? -1 : 1);
            G2[r].push([x, y]);
            if (i * ds > 0.5 && (n - i) * ds > 0.5 && !freiBei(F, x, y)) zu++;
          }
        }
        return {
          zu: zu / n,
          f,
          W: G2.map(Q2 => {
            let weit = 0;
            for (let i = 1; i <= n; i++) weit += Math.hypot(Q2[i][0] - Q2[i - 1][0], Q2[i][1] - Q2[i - 1][1]);
            return { p: Q2, l, L: M.L, weit };
          }),
        };
      }
    }
    // two walk at the same time with something between them
    function gemeinsam(Lt, L, Z, v, f) {
      const zusammen = paarWege(Lt, Z, v, f),
        W =
          (zusammen && zusammen.W) ||
          Lt.map((w, k) => {
            const a = Math.max(cur[Lt[0]].t, cur[Lt[1]].t),
              p = pfad(
                F,
                [cur[w].x, cur[w].y],
                [Z[k].x, Z[k].y],
                andere(Lt, a, a + Math.hypot(cur[w].x - Z[k].x, cur[w].y - Z[k].y) / v + 1.5)
              );
            if (p.geist) geist(w, [cur[w].x, cur[w].y], [Z[k].x, Z[k].y]);
            if (p.nah) Z[k] = bisDahin(p, Z[k]);
            return wegAus(p.p);
          }),
        dt = Math.max(0.5, Math.max(W[0].weit || W[0].L, W[1].weit || W[1].L) / v + 0.4);
      let a = Math.max(cur[Lt[0]].t, cur[Lt[1]].t);
      if (zusammen) f = zusammen.f;
      if (DA.length > 2) a += gleich(Lt, W, a, dt, langVon({ trag: L }));
      Lt.forEach((w, k) => {
        warte(w, a, { trag: L, rolle: k });
        seg(w, {
          art: 'geh',
          a,
          b: a + dt,
          w: W[k],
          s0: 0,
          s1: W[k].L,
          x1: Z[k].x,
          y1: Z[k].y,
          az: cur[w].az,
          az1: Z[k].az,
          trag: L,
          rolle: k,
          paar: Lt[1 - k],
          vorn: k === f,
        });
      });
      return a + dt;
    }
    // ---- stones in the wheelbarrow: loaded at the stack, pushed to the place, taken out one by one ----
    function holeMitKarre(L, kk, ab) {
      const K = KAR[kk],
        w = L[0].leute[0],
        m = L[0].m,
        q = P.pose.get(L[0].id).stapel,
        sp = m.l[1] < 0.3 ? 2 : 1;
      L.forEach((X, j) => {
        X.art = 'karre';
        X.karre = kk;
        X.i = j;
        X.n = L.length;
        X.sp = (j % sp) - (Math.min(sp, L.length) - 1) / 2;
        X.zl = Math.floor((L.length - 1 - j) / sp);
      });
      const zuK = k => ({ x: k.x, y: k.y, az: k.az });
      const t0 = Math.max(cur[w].t, ab);
      let t = geh(w, zuK(K), ab);
      // to the stack, the tray before it
      const s = q.stell0(clamp(P.pose.get(L[0].id).u, -q.w / 2, q.w / 2), 1.6),
        A = platz([s[0], s[1], 0], [Math.sin((q.az + 180) * RAD), Math.cos((q.az + 180) * RAD)], 0.05, w, {
          karre: K.k,
        });
      A.az = azVon(q.stell0(0, 0)[0] - A.x, q.stell0(0, 0)[1] - A.y);
      if (Math.hypot(A.x - K.x, A.y - K.y) > 1.2) t = schiebe(w, K, A, null, GEH);
      // … who loads steps beside the tray, close to the stack
      const u0 = clamp(P.pose.get(L[0].id).u, -q.w / 2, q.w / 2),
        N = [0.72, -0.72, 0.95, -0.95].map(v => q.stell0(u0 + v, 0.42)).find(v => freiBei(F, v[0], v[1])),
        pm = P.pose.get(L[0].id).m;
      if (N) t = geh(w, { x: N[0], y: N[1], az: azVon(pm[0] - N[0], pm[1] - N[1]) }, 0, GEH);
      const tl = tu(w, { art: 'holen', an: pm, teil: L[0].id, gerade: true }, t, 1.5);
      if (N) geh(w, { x: A.x, y: A.y, az: A.az }, 0, GEH);
      for (const [j, X] of L.entries()) {
        vorzeichen(X, [Math.sin(K.az * RAD), Math.cos(K.az * RAD)]);
        X.q0 = P.pose.get(X.id).q;
        const e = ((L.length - 1 - j) / L.length) * 0.9;
        teilSeg(X.id, { art: 'heben', a: t + 0.15 + e, b: t + 0.6 + e, X });
        teilSeg(X.id, { art: 'mit', a: t + 0.6 + e, b: tl, X });
        X.t0 = t;
      }
      // near the middle of its places
      const mx = L.reduce((e, X) => e + X.z.c[0] / L.length, 0),
        my = L.reduce((e, X) => e + X.z.c[1] / L.length, 0),
        g = L[0].u.setz || L[0].u.hol,
        Zp = platz([mx, my, 0], g && g.n ? g.n : null, 2.1, w, { karre: K.k });
      t = schiebe(w, K, Zp, L, TRAG);
      text(
        t0,
        tl,
        satz(P, [w], 'fahren', L[0].id),
        L.length > 1 ? L.length + ' Stück' : wieSchwer(P.T.get(L[0].id), m),
        [w]
      );
      haende.set(L[0].leute.join(), { crew: L[0].leute, L, Z: L.map(x => amZiel(x)), k: 0, t, karre: kk });
    }
    function schiebe(w, K, z, L, v) {
      const a = cur[w].t,
        t = geh(w, z, 0, v, L, { karre: K.k });
      D.karren[K.k].push({ a, b: t, w });
      K.x = z.x;
      K.y = z.y;
      K.az = z.az;
      K.t = t;
      D.karren[K.k].push({ a: t, x: z.x, y: z.y, az: z.az });
      return t;
    }
    // ---- one part to its place ----
    function setze(u) {
      // natur-trupp: fetched so that one arrives when it is its turn – nobody stands for a minute with boards on his shoulder
      if (!u.geholt) hole(u, 0, Math.max(tor(u.zeit, u.reihe), vorher(u.id)));
      const key = u.crew.join(),
        H = haende.get(key),
        k = H.k,
        X = H.L[k];
      let Z = H.Z[k];
      if (!k) stosse(H);
      const rest = H.L.slice(k),
        trag = H.stoss ? null : rest, // what he has with him on the way to the next place
        paar = u.crew.length > 1;
      let t = Math.max(...u.crew.map(w => cur[w].t));
      // natur-trupp: is the place taken when it is time? Another one beside it
      if (k || u.nr) {
        const a = Math.max(t, tor(u.zeit, u.reihe), vorher(u.id));
        if (Z.some((z, r) => dort(z.x, z.y, 0.5, u.crew[r], u.crew, a - 0.2, a + 1.6))) {
          const N = amZiel(X, a - 0.2, a + 1.6);
          if (!N.some((z, r) => dort(z.x, z.y, 0.5, u.crew[r], u.crew, a - 0.2, a + 1.6))) H.Z[k] = Z = N;
        }
        // … or he waits where he is until the other one is through
        if (k) {
          const weg = Math.hypot(cur[u.crew[0]].x - Z[0].x, cur[u.crew[0]].y - Z[0].y) / TRAG + 0.4,
            los = freiAb(Z, Math.max(a, t + weg), 1.6, u.crew) - weg;
          if (los > t + 0.05) for (const [r, w] of u.crew.entries()) warte(w, los, trag && { trag, rolle: r });
          t = Math.max(...u.crew.map(w => cur[w].t));
        }
      }
      if (H.karre != null) t = geh(u.crew[0], Z[0], 0, GEH);
      else if (k) {
        // a step on to the next place, what is left still in the hands
        // (natur-trupp: each to the end he is nearer to – two with a pane between them do not change sides)
        if (paar) {
          const [p, q] = u.crew.map(w => cur[w]),
            weit = (e, z) => Math.hypot(e.x - z.x, e.y - z.y);
          if (weit(p, Z[1]) + weit(q, Z[0]) < weit(p, Z[0]) + weit(q, Z[1]) - 0.05) H.Z[k] = Z = [Z[1], Z[0]];
        }
        if (H.stoss) t = Math.max(...u.crew.map((w, r) => geh(w, Z[r], 0, GEH)));
        else if (paar && u.crew.some((w, r) => Math.hypot(cur[w].x - Z[r].x, cur[w].y - Z[r].y) > 0.12))
          t = gemeinsam(u.crew, rest, Z, TRAG, 0);
        else if (!paar) t = geh(u.crew[0], Z[0], 0, TRAG, rest);
      }
      D.orte.set('setz:' + X.id, { Z, X });
      const viele = u.reihe.length,
        d = u.nr === 0 && viele < 12 ? SETZEN : viele > 14 ? 0.8 : 1.05,
        a = Math.max(t, tor(u.zeit, u.reihe), vorher(u.id));
      const allein = !paar && H.karre == null && einzeln(X);
      if (allein) return setzeInZwei(u, X, H, rest, a, allein);
      const g = u.setz,
        an0 = g && g.an && Math.hypot(g.an[0] - X.z.c[0], g.an[1] - X.z.c[1]) < X.m.l[0] / 2 + 0.3 ? g.an : X.z.c;
      u.crew.forEach((w, r) => {
        tu(
          w,
          {
            art: g && g.art === 'legen' ? 'legen' : 'setzen',
            an: erreichbar(an0, cur[w]),
            n: null,
            teil: X.id,
            mit: u.crew,
          },
          a,
          d,
          { trag: H.karre != null || H.stoss ? [X] : rest, rolle: r, setzt: X }
        );
      });
      X.vor = anflug(
        X,
        paar
          ? { x: (cur[u.crew[0]].x + cur[u.crew[1]].x) / 2, y: (cur[u.crew[0]].y + cur[u.crew[1]].y) / 2 }
          : cur[u.crew[0]]
      );
      teilSeg(X.id, { art: 'setzen', a, b: a + d * 0.92, X });
      if (viele < 10 || u.nr % 5 === 0)
        text(
          a,
          a + d,
          satz(P, u.crew, g && g.art === 'legen' ? 'legen' : 'setzen', X.id),
          wieSchwer(P.T.get(X.id), X.m),
          u.crew
        );
      sitztJetzt(u.id, a + d * 0.92);
      if (u.nr > 0) D.marken.push({ a: Math.max(0, a - (k ? 0.8 : 0)), b: a + d, k: viele > 14 ? 3 : 2 });
      merke(u.zeit, a + d, u.reihe);
      H.k++;
      if (H.k >= H.L.length) haende.delete(key);
      return a + d;
    }
    // natur-trupp: a bundle that belongs low down, piece beside piece, is put down first – over the place of the last one, the next one on top –
    // and every piece is pushed from there to its place: nobody kneels with four boards on his shoulder
    function stosse(H) {
      const L = H.L,
        z = L[L.length - 1].z,
        n = L.length,
        zu = hoehe(F, H.Z[0][0].x, H.Z[0][0].y) + 0.5;
      if (H.karre != null || n < 2) return;
      for (const { z: m } of L) {
        const nah = Math.hypot(m.c[0] - z.c[0], m.c[1] - z.c[1]) < 0.95,
          lang = m.a[0];
        if (!nah || m.box[5] > zu || Math.abs(lang[2]) > 0.1 || Math.abs(dot(lang, z.a[0])) < 0.98) return;
      }
      const h = z.box[5] - z.box[4] + 0.003;
      L.forEach((X, j) => {
        X.stoss = { m: [z.c[0], z.c[1], z.c[2] + (n - 1 - j) * h], q: X.z.q || EINS };
      });
      H.stoss = true;
      const crew = L[0].leute,
        a = Math.max(...crew.map(w => cur[w].t)),
        d = 1.2,
        an = [z.c[0], z.c[1], z.box[4] + n * h];
      crew.forEach((w, r) =>
        tu(w, { art: 'legen', an: erreichbar(an, cur[w]), n: null, teil: L[0].id, mit: crew, ab: true }, a, d, {
          trag: L,
          rolle: r,
          setzt: L[0],
        })
      );
      for (const X of L) teilSeg(X.id, { art: 'ablegen', a: a + 0.05, b: a + d * 0.85, X });
    }
    // natur-trupp: alone with something long that belongs up high: one end goes onto its post, one walks over and lifts the other.
    // → the two places to stand and the ends, or null: it goes in one
    function einzeln(X) {
      const m = X.z,
        l = m.a[0],
        lh = Math.hypot(l[0], l[1]);
      if (DA.length > 1 || m.l[0] < 2.6 || lh < 0.95 || m.c[2] < 1.25 || X.i) return null;
      const e = [l[0] / lh, l[1] / lh],
        h = (m.l[0] * lh) / 2 - 0.25,
        w = X.leute[0];
      let n = X.u.setz && X.u.setz.n ? norm2(X.u.setz.n[0], X.u.setz.n[1]) : ausRichtung(m.c);
      if (Math.abs(e[0] * n[0] + e[1] * n[1]) > 0.7) n = [-e[1], e[0]];
      const zu = k => platz([m.c[0] + e[0] * h * k, m.c[1] + e[1] * h * k, m.c[2]], n, 0.45, w, {}),
        A = zu(1),
        B = zu(-1),
        k = Math.hypot(A.x - cur[w].x, A.y - cur[w].y) <= Math.hypot(B.x - cur[w].x, B.y - cur[w].y) ? 1 : -1;
      return { e: [e[0] * k, e[1] * k], h: (m.l[0] * lh) / 2, Z: k > 0 ? [A, B] : [B, A], n };
    }
    // … down beside the posts first, then this end by the hip and from the platform into its fork; over to the other one, the same there
    function setzeInZwei(u, X, H, rest, ab, q) {
      const w = u.crew[0],
        m = X.z,
        l = m.a[0],
        k3 = l[0] * q.e[0] + l[1] * q.e[1] < 0 ? -1 : 1,
        e3 = [l[0] * k3, l[1] * k3, l[2] * k3],
        h = m.l[0] / 2,
        an = k => [m.c[0] + e3[0] * (h - 0.25) * k, m.c[1] + e3[1] * (h - 0.25) * k, m.c[2] + e3[2] * (h - 0.25) * k],
        dick = [1, 2].reduce((v, i) => v + Math.abs(m.a[i][2]) * m.l[i], 0),
        zg = hoehe(F, m.c[0] + q.n[0] * 0.3, m.c[1] + q.n[1] * 0.3) + dick / 2 + 0.01,
        o1 = m.c[2] + e3[2] * h,
        o2 = m.c[2] - e3[2] * h,
        huefte = Math.min(1, o1 - 0.3),
        d = 1.7;
      X.vor = [0, 0, 0];
      X.schief = { e: e3, eh: q.e, h, n: [q.n[0] * 0.2, q.n[1] * 0.2], zg };
      D.orte.set('setz:' + X.id, { Z: q.Z, X });
      const haelter = gabel(m, q),
        mit = { trag: rest, setzt: X },
        ende = (z1, z2, s1, s2, k) => {
          // where a hand takes hold of it then: a hand's breadth from that end
          anEnden(X, z1, z2, s1, s2, _sr);
          const v = dreheQ(_sr.q, X.m.a[0], [0, 0, 0]);
          return [0, 1, 2].map(i => _sr.m[i] + k3 * v[i] * (h - 0.25) * k);
        };
      // (he comes to stand along the beam's line, so that it need not swing round over his head)
      const her = azVon(q.Z[0].x - cur[w].x, q.Z[0].y - cur[w].y),
        laengs = [0, 180]
          .map(v => azVon(q.e[0], q.e[1]) + v)
          .sort((a, b) => Math.abs(dreh(her, a)) - Math.abs(dreh(her, b)))[0];
      let t = Math.max(ab, geh(w, { ...q.Z[0], az: laengs }, 0, TRAG, rest));
      const t0 = t;
      tu(w, { art: 'legen', an: ende(zg, zg, 1, 1, 0.5), n: null, teil: X.id, gerade: true, ab: true }, t, 1.4, mit);
      teilSeg(X.id, { art: 'ablegen', a: t, b: t + 1.3, X });
      t += 1.4;
      const hebe = (z, von, bis, k, dann) => {
        t = Math.max(t, geh(w, z, 0, GEH));
        const v = ende(...von, k);
        tu(w, { art: 'holen', an: v, n: null, teil: X.id }, t, 1, mit);
        teilSeg(X.id, { art: k > 0 ? 'enden' : 'kippen', a: t + 0.35, b: t + 1, X, von, bis, ende: k });
        t += 1;
        t = Math.max(t, geh(w, k > 0 ? q.Z[0] : q.Z[1], 0, GEH, rest, { setzt: X }));
        tu(w, { art: 'setzen', an: an(k), n: null, teil: X.id }, t, d, mit);
        teilSeg(X.id, { art: 'enden', a: t + 0.2, b: t + d * 0.92, X, von: bis, bis: dann, ende: k });
        t += d;
        // (there it stays)
        teilSeg(X.id, { art: 'enden', a: t - d * 0.08, b: t, X, von: dann, bis: dann, ende: 0 });
      };
      const nahe = (z1, z2, k, Z) => {
        const v = ende(z1, z2, k > 0 ? 1 : 0, 1, k);
        return Math.hypot(v[0] - Z.x, v[1] - Z.y) < 0.62 ? Z : platz([v[0], v[1], 0.4], q.n, 0.45, w, {});
      };
      hebe(nahe(zg, zg, 1, q.Z[0]), [zg, zg, 1, 1], [huefte, zg, 1, 1], 1, [o1, zg, 0, 1]);
      text(
        t0,
        t + 0.6,
        satz(P, u.crew, 'setzen', X.id),
        'erst das eine Ende' + (haelter ? ', zwei Brettchen halten es' : ''),
        u.crew
      );
      const t1 = t;
      hebe(nahe(o1, zg, -1, q.Z[1]), [o1, zg, 0, 1], [o1, huefte, 0, 1], -1, [o1, o2, 0, 0]);
      text(t1 + 0.6, t, satz(P, u.crew, 'setzen', X.id), 'dann das andere', u.crew);
      D.ruhig.push({ a: t0, b: t0 + 0.8 });
      sitztJetzt(u.id, t - d * 0.08);
      merke(u.zeit, t, u.reihe);
      H.k++;
      if (H.k >= H.L.length) haende.delete(u.crew.join());
      return t;
    }
    // two bits of board screwed to the post under the end that is set first: a fork, so that it does not roll off while he walks over
    function gabel(m, q) {
      const u = m.box[4],
        s = [-q.e[1], q.e[0]];
      let best = null;
      for (const T of P.W.teile) {
        if (T.hilf || !(stehtVor(P, T.id, i) || fertig.has(T.id))) continue;
        const k = Mz(T.id);
        if (Math.abs(k.box[5] - u) > 0.06 || k.box[5] - k.box[4] < 0.6) continue;
        const dx = k.c[0] - m.c[0],
          dy = k.c[1] - m.c[1],
          v = dx * q.e[0] + dy * q.e[1];
        if (v > q.h * 0.4 && v < q.h + 0.05 && Math.abs(dx * s[0] + dy * s[1]) < 0.12) best = v;
      }
      if (best == null) return false;
      let halb = 0,
        hoch = 0;
      for (const i of [1, 2]) {
        halb += (Math.abs(m.a[i][0] * s[0] + m.a[i][1] * s[1]) * m.l[i]) / 2;
        hoch += Math.abs(m.a[i][2]) * m.l[i];
      }
      D.hilfen.push({
        art: 'gabel',
        a: 0,
        b: 1e9,
        x: m.c[0] + q.e[0] * best,
        y: m.c[1] + q.e[1] * best,
        z: u,
        az: azVon(q.e[0], q.e[1]),
        l: halb,
        h: hoch,
      });
      return true;
    }
    function sitztJetzt(id, t) {
      fertig.add(id);
      sitzt.set(id, t);
      D.setzt.push({ id, t });
    }
    // not before the part the plan sets before it (what carries stands first)
    const rang = new Map(setzt.map((id, k) => [id, k]));
    function vorher(id) {
      let t = 0;
      const k = rang.get(id);
      if (k === undefined) return 0;
      const b = Mz(id).box;
      for (const [q, v] of sitzt) {
        if (rang.get(q) >= k || v <= t) continue;
        const c = Mz(q).box;
        if (
          b[0] < c[1] + 0.03 &&
          b[1] > c[0] - 0.03 &&
          b[2] < c[3] + 0.03 &&
          b[3] > c[2] - 0.03 &&
          b[4] < c[5] + 0.03 &&
          b[5] > c[4] - 0.03
        )
          t = v;
      }
      return t;
    }
    // who digs or pours next: of those the plan names for it the one who is free first
    function giesser(u) {
      const L = [
        ...new Set([
          ...E.filter(e => e.guss).map(e => wer(e.guss.wer)),
          ...E.filter(e => e.art === 'griff' && GUSS.has(e.g.art)).map(e => wer(e.g.wer)),
        ]),
      ].filter(w => !haelt(w));
      return L.length ? L.reduce((a, b) => (cur[b].t < cur[a].t - 0.01 ? b : a)) : helfer();
    }
    // ---- poured, filled, dug: it grows under the shovel ----
    function giesse(u) {
      const m = M(u.id),
        v = u.guss || (u.vorlage && u.vorlage.guss),
        g = u.guss
          ? { ...u.guss }
          : { ...v, an: v && v.an ? v.an.map((e, k) => e + m.c[k] - M(u.vorlage.id).c[k]) : null, n: ausRichtung(m.c) },
        w = u.guss && !haelt(wer(g.wer)) ? wer(g.wer) : giesser(u),
        an = g.an || [m.c[0], m.c[1], m.box[5]],
        kurz = u.nr > 0,
        heap = P.pose.get(u.id).stapel;
      let t = 0;
      const holt = !kurz && g.art !== 'graben' && !P.T.get(u.id).hilf && heap && KAR.length;
      if (holt) t = fuelle(w, heap, an, g.n, u.id);
      const zp = platz(an, g.n, ABSTAND[g.art] || 0.7, w);
      D.orte.set('guss:' + u.id, { Z: [zp], an, art: g.art || 'giessen' });
      t = geh(w, zp, 0, GEH);
      const a = Math.max(t, tor(u.zeit, u.reihe)),
        d = kurz ? 1.3 : dauer(g);
      tu(w, { art: g.art || 'giessen', an, n: null, teil: u.id }, a, d);
      if (!kurz) text(a, a + d, satz(P, [w], g.art || 'giessen', u.id), '', [w]);
      else D.marken.push({ a: a - 0.8, b: a + d, k: 2.2 });
      teilSeg(u.id, { art: 'wachsen', a: a + d * 0.12, b: a + d * 0.95 });
      sitztJetzt(u.id, a + d * 0.95);
      merke(u.zeit, a + d, u.reihe);
    }
    // v45-aufbau: knotted at the first peg, along the ground to the next one, knotted there: the string grows behind him
    function spanne(e) {
      const { von, bis } = P.T.get(e.id).spann,
        w = helfer(),
        l = Math.hypot(bis[0] - von[0], bis[1] - von[1]) || 1,
        n = [(bis[1] - von[1]) / l, (von[0] - bis[0]) / l],
        t0 = cur[w].t,
        a = Math.max(geh(w, platz(von, n, 0.42, w)), tor(e.zeit)),
        knoten = 1.1;
      tu(w, { art: 'legen', an: von, n }, a, knoten);
      const b = geh(w, platz(bis, n, 0.42, w), 0, 1.15);
      tu(w, { art: 'legen', an: bis, n }, b, knoten);
      text(t0, b, namen([w]) + ' spannt die Schnur', '', [w]);
      teilSeg(e.id, { art: 'wachsen', a: a + knoten, b, gerade: true });
      sitztJetzt(e.id, b);
      merke(e.zeit, b + knoten);
    }
    // one goes for a barrow full
    function fuelle(w, q, an, n, id) {
      const K = KAR[0].t <= KAR[KAR.length - 1].t ? KAR[0] : KAR[KAR.length - 1],
        t0 = cur[w].t;
      geh(w, { x: K.x, y: K.y, az: K.az });
      const s = q.stell0(0, 1.5),
        A = platz([s[0], s[1], 0], [Math.sin((q.az + 180) * RAD), Math.cos((q.az + 180) * RAD)], 0.05, w, {
          karre: K.k,
        });
      A.az = azVon(q.stell0(0, -0.4)[0] - A.x, q.stell0(0, -0.4)[1] - A.y);
      if (Math.hypot(A.x - K.x, A.y - K.y) > 1.2) schiebe(w, K, A, null, GEH);
      const h = q.stell0(0, -0.2),
        b = platz([h[0], h[1], 0.2], [Math.sin((q.az + 180) * RAD), Math.cos((q.az + 180) * RAD)], 0.7, w),
        t = geh(w, b);
      text(t0, t + 1.8, satz(P, [w], 'fahren', id), '', [w]);
      tu(w, { art: 'schaufeln', an: [h[0], h[1], 0.3] }, t, 1.8);
      D.karren[K.k][D.karren[K.k].length - 1].voll = q.haufen;
      geh(w, { x: K.x, y: K.y, az: K.az });
      const S = D.karren[K.k];
      schiebe(w, K, platz(an, n, 1.95, w, { karre: K.k }), null, TRAG);
      S[S.length - 2].voll = q.haufen;
      S[S.length - 1].voll = q.haufen;
      S[S.length - 1].leer = cur[w].t + 1.5;
      return cur[w].t;
    }
    // ---- a handle of the plan ----
    function greife(e) {
      const g = e.g,
        voll = DA.filter(haelt),
        w = voll.includes(wer(g.wer)) ? helfer(voll) : wer(g.wer),
        m = e.nach ? Mz(e.nach) : null;
      e.fertig = true;
      let an = g.an ? g.an.slice() : m ? m.c.slice() : null,
        ab = tor(e.zeit);
      if (e.nach && sitzt.has(e.nach)) ab = Math.max(ab, sitzt.get(e.nach));
      // mixing goes anywhere on free ground: not in the heap that lies there
      if (g.art === 'mischen' && an) an = freierKreis(an, 0.5);
      const crew = [w];
      const mit = beide(g).find(q => q !== w);
      if (g.mit != null && mit != null && !voll.includes(mit)) crew.push(mit);
      const S = P.saege,
        amBock =
          S && (e.vor || !an) && ['saegen', 'schneiden', 'messen', 'bohren', 'streichen', 'schauen'].includes(g.art);
      if (amBock) an = [...S.stell0(0, -S.d / 2).slice(0, 2), 0.78];
      const an2 = an || [cur[w].x, cur[w].y],
        a0 = Math.max(ab, cur[w].t + Math.hypot(an2[0] - cur[w].x, an2[1] - cur[w].y) / GEH);
      const Z = crew.map((q, k) => {
        if (amBock) {
          const x = S.stell0(k ? 0.6 : -0.15, 0.3);
          return { x: x[0], y: x[1], az: S.az };
        }
        if (!an) return { x: cur[q].x, y: cur[q].y, az: cur[q].az };
        if (k ? g.stand2 : g.stand) return platzBei(k ? g.stand2 : g.stand, (k && g.an2) || an);
        let n = k && g.n2 ? norm2(g.n2[0], g.n2[1]) : g.n ? norm2(g.n[0], g.n[1]) : ausRichtung(an);
        const oben = aufDach(an);
        if (oben && !nachAussen(an, n)) n = ausRichtung(an);
        const hoch = oben || (an[2] > 1.9 && nachAussen(an, n));
        // the second one at his own place, else a step beside the first
        const v = k ? g.an2 || [an[0] + n[1] * 0.75, an[1] - n[0] * 0.75, an[2]] : an;
        return platz(v, n, ABSTAND[g.art] || 0.58, q, {
          aussen: hoch,
          ohne: crew,
          a: a0 - 0.5,
          b: a0 + dauer(g) + 0.5,
        });
      });
      let t = 0;
      D.orte.set(g, { Z, an });
      crew.forEach((q, k) => (t = Math.max(t, geh(q, Z[k], Math.max(0, ab - 3)))));
      t = Math.max(t, ab);
      const d = dauer(g) * (e.nach && P.T.get(e.nach) && (TEILE.find(u => u.id === e.nach) || {}).nr > 0 ? 0.55 : 1);
      crew.forEach((q, k) => {
        const z = an ? erreichbar((k && g.an2) || an, cur[q]) : null;
        tu(
          q,
          {
            art: k ? (g.art === 'messen' ? 'messen' : 'halten') : g.art,
            an: k && z && !g.an2 ? [cur[q].x + (z[0] - cur[w].x), cur[q].y + (z[1] - cur[w].y), z[2]] : z,
            teil: g.teil,
            mit: crew,
          },
          t,
          d
        );
      });
      if (e.zeigt) {
        teilSeg(e.zeigt, { art: 'ein', a: t + d * 0.15, b: t + d * 0.15 + 0.5 });
        sitztJetzt(e.zeigt, t + d * 0.15 + 0.5);
      }
      text(t, t + d, satz(P, crew, g.art), g.teil && P.T.has(g.teil) ? P.T.get(g.teil).name : '', crew);
      merke(e.zeit, t + d);
    }
    // the place nearest to p with room of the radius r round it
    function freierKreis(p, r) {
      const gut = (x, y) =>
        freiBei(F, x, y) &&
        [0, 45, 90, 135, 180, 225, 270, 315].every(v =>
          freiBei(F, x + Math.sin(v * RAD) * r, y + Math.cos(v * RAD) * r)
        );
      for (let d = 0; d <= 2.6; d += 0.3)
        for (let v = 0; v < 360; v += d ? 30 : 360) {
          const x = p[0] + Math.sin(v * RAD) * d,
            y = p[1] + Math.cos(v * RAD) * d;
          if (gut(x, y)) return [x, y, p[2]];
        }
      return p;
    }
    // ---- helping parts taken away: one by one, together back to the stacks ----
    function nimm(L) {
      const nr = L[0].zeit,
        T = L.slice(),
        leute = [];
      const n = Math.min(DA.length, L[0].g ? 1 : L.length > 7 ? 2 : 1);
      if (L[0].g) leute.push(wer(L[0].g.wer));
      while (leute.length < n) leute.push(helfer(leute));
      const a0 = Math.max(nr > 1e5 ? tor(1e9) : 0.3, 0);
      let ende = 0;
      for (const [k, e] of T.entries()) {
        const w = leute[k % leute.length],
          m = M(e.id),
          an = e.g && e.g.an ? e.g.an : [m.c[0], m.c[1], clamp(m.c[2], 0.08, 1.7)],
          zp = platz(an, e.g ? e.g.n : null, 0.52, w),
          t = Math.max(geh(w, zp, 0), e.g ? tor(e.zeit) : a0),
          d = k < leute.length ? 1.3 : 0.6;
        tu(w, { art: 'holen', an, teil: e.id }, t, d);
        D.orte.set('nimm:' + e.id, { Z: [zp], an });
        if (!k)
          text(
            t,
            t + 2.4,
            satz(P, leute.slice(0, n), 'nehmen', e.id),
            T.length > 1 ? T.length + ' Teile' : '',
            leute.slice(0, n)
          );
        teilSeg(e.id, { art: 'fort', a: t + d * 0.35, b: t + d, w });
        fertig.delete(e.id);
        ende = Math.max(ende, t + d);
      }
      if (T.length > 2) D.marken.push({ a: a0 + 1.5, b: ende, k: 2.4 });
      for (const [k, w] of leute.entries()) {
        const p = T[k] && P.pose.get(T[k].id),
          m = T[k] && M(T[k].id);
        if (p && m.lager !== 'klein') {
          const x = p.stapel.stell0(leute.length > 1 ? (k - 0.5) * 0.9 : 0, 0.45);
          geh(w, { x: x[0], y: x[1], az: p.stapel.az }, 0, TRAG);
        }
      }
      return ende;
    }
    // ---------------- natur-trupp: a break ----------------
    // Between two parts of the work: all of them at the table, in a half circle, each with his mug; the one or the other says something
    function rast() {
      const q = P.tisch,
        m = q.stell0(0, 0.95),
        r = 0.42 + DA.length * 0.1,
        da = [],
        frei = (x, y) => freiBei(F, x, y) && da.every(e => Math.hypot(e[0] - x, e[1] - y) > 0.55);
      let ende = 0;
      DA.forEach((w, k) => {
        // (alone: beside the table, looking at what one has done)
        const v = (q.az + 180 + (DA.length > 1 ? -105 + (210 * k) / (DA.length - 1) : 40)) * RAD,
          x0 = m[0] + Math.sin(v) * r,
          y0 = m[1] + Math.cos(v) * r;
        // (v25-sinn: where something is stored beside the table – a second rain butt – two were sent to the same free spot: each looks for one of his own)
        let p = [x0, y0];
        for (let j = 1; j < 50 && !frei(p[0], p[1]); j++) {
          const l = 0.3 * Math.sqrt(j);
          p = [x0 + Math.sin(v + j * 2.4) * l, y0 + Math.cos(v + j * 2.4) * l];
        }
        const z = freiBei(F, p[0], p[1]) ? -1 : freieZelle(F, x0, y0, 6);
        if (z >= 0) p = mitteVon(F.G, z);
        da.push(p);
        const an = DA.length > 1 ? [m[0], m[1], 1.45] : [(P.bau[0] + P.bau[1]) / 2, (P.bau[2] + P.bau[3]) / 2, 1.2];
        const a = Math.max(geh(w, { x: p[0], y: p[1], az: azVon(an[0] - p[0], an[1] - p[1]) }), cur[w].t);
        ende = Math.max(ende, a);
      });
      const a = ende + 0.2;
      DA.forEach((w, k) => {
        const an = DA.length > 1 ? cur[DA[(k + 1 + (k % 2)) % DA.length]] : { x: P.bau[0], y: P.bau[2] };
        tu(w, { art: 'trinken', an: [an.x, an.y, 1.5], becher: true, neben: true }, a + ((k * 0.37) % 1.1), 5.2);
      });
      const b = Math.max(...DA.map(w => cur[w].t)) + 0.3;
      D.rast = { a, b };
      D.ruhig.push({ a, b });
      D.fokus.push({ a: 0, b, p: [m[0], m[1], 1.2] });
      text(
        Math.max(0, a - 1),
        b,
        DA.length > 1 ? 'Kurze Pause am Tisch' : 'Kurze Pause',
        'ein Becher Tee, dann geht es weiter',
        DA.slice()
      );
      merke(-9, b);
    }
    // ---------------- the whole step ----------------
    // ---- first of all a frame that lies is raised ----
    // natur-trupp: A frame that was raised does not stand by itself. Two and more: one of them holds it until its props are nailed down (or its
    // first screws are in, where it gets none). Alone: the props are screwed on while it lies, with one screw each at the top; as it goes up
    // their feet slide out over the ground and carry it – and where there are none a clamp holds it at the wall beside it
    const STREBEN = setzt.filter(
      id => P.T.get(id).hilf && /^stuetze/.test(id) && (P.T.get(id).p[0] || {}).t === 'stab'
    );
    let zLos = null; // the handles up to this number make it stand: until then it is held
    function wieLange() {
      const zs = Math.max(-1, ...STREBEN.map(id => (E.find(e => e.art === 'teil' && e.id === id) || {}).zeit ?? -1)),
        fuss = STREBEN.map(id => P.T.get(id).p[0]).map(p => (p.von[2] < p.bis[2] ? p.von : p.bis)),
        fest = E.filter(
          e =>
            e.art === 'griff' &&
            /^(haemmern|schrauben)$/.test(e.g.art) &&
            e.g.an &&
            (STREBEN.length ? fuss.some(f => Math.hypot(e.g.an[0] - f[0], e.g.an[1] - f[1]) < 0.45) : true)
        ).map(e => e.zeit);
      return Math.max(zs, fest.length ? (STREBEN.length ? Math.max(...fest) : Math.min(...fest)) : zs);
    }
    function lassLos() {
      for (const [w, h] of HALTER) {
        HALTER.delete(w);
        const t = Math.max(h.a + 1.2, tor(zLos + 0.5));
        tu(w, { art: 'halten', an: h.an, n: h.n, lang: true }, h.a, t - h.a);
        text(
          h.a + 0.4,
          h.a + 4,
          namen([w]) + ' hält die Wand',
          STREBEN.length ? 'bis die Stützen sitzen' : 'bis die ersten Schrauben sitzen',
          [w]
        );
      }
    }
    // alone: the props onto the lying frame
    function hefte(L, R) {
      const w = DA[0],
        X = STREBEN.map(id =>
          last(
            E.find(e => e.art === 'teil' && e.id === id),
            [w]
          )
        );
      buendel(X);
      const Z = X.map(x => {
        x.St = strebeVon(P, x.id, L);
        const z = strebeLage(x.St, 0);
        x.z = { ...x.z, c: z.m.slice(), q: z.q.slice() };
        x.kopf = z.e.slice();
        x.vor = [0, 0, 0.2];
        return [platz(x.kopf, R.h, 0.42, w)];
      });
      const t0 = cur[w].t;
      let t = trage(X, Z[0], 0, X.length > 1 ? 1.5 : HOLEN);
      X.forEach((x, k) => {
        if (k) t = geh(w, Z[k][0], 0, TRAG, X.slice(k));
        tu(w, { art: 'legen', an: x.kopf, teil: x.id }, t, 1.2, { trag: X.slice(k), setzt: x });
        teilSeg(x.id, { art: 'setzen', a: t, b: t + 1.1, X: x });
        tu(w, { art: 'schrauben', an: x.kopf, n: R.h, teil: x.id }, t + 1.2, 2.6);
        x.u.geholt = true;
        fertig.add(x.id);
      });
      text(
        t0,
        cur[w].t,
        namen([w]) + (X.length > 1 ? ' schraubt die Stützen' : ' schraubt die Stütze') + ' am liegenden Rahmen an',
        'je eine Schraube oben, so tragen sie ihn gleich mit',
        [w]
      );
      return X;
    }
    function richte(L) {
      const R = rahmenVon(P, L),
        allein = DA.length === 1,
        geheftet = allein && STREBEN.length ? hefte(L, R) : [];
      zLos = wieLange();
      const g0 = griffeVon(s).filter(g => g.art === 'halten' && g.an && g.zeit === (griffeVon(s)[0] || {}).zeit),
        leute = [...new Set(g0.flatMap(beide))],
        viele = Math.min(DA.length, 4, Math.max(2, s.leute || 4));
      for (const w of DA) if (leute.length < viele && !leute.includes(w)) leute.push(w);
      // side by side along the edge, in the order in which they will hold it afterwards
      const ort = w => {
          const g = g0.find(q => wer(q.wer) === w || (q.mit != null && wer(q.mit) === w)),
            an = g && (wer(g.wer) === w ? g.an : g.an2 || g.an);
          return an ? (an[0] - R.o[0]) * R.e[0] + (an[1] - R.o[1]) * R.e[1] : 0;
        },
        n = leute.length;
      leute.sort((a, b) => ort(a) - ort(b));
      const Z = leute.map((w, k) => {
        const t = R.t0 + (R.t1 - R.t0) * (n > 1 ? 0.12 + (0.76 * k) / (n - 1) : 0.5);
        return { w, t, von: schiebt(R, t, 0, { an: [0, 0, 0] }), bis: schiebt(R, t, 1, { an: [0, 0, 0] }) };
      });
      D.orte.set('richten', { R, Z, leute });
      let a = 0;
      for (const q of Z) a = Math.max(a, geh(q.w, { x: q.von.x, y: q.von.y, az: q.von.az }));
      const id = L.teile.find(q => /^r(ä|ae)hm/.test(q)) || L.teile[0];
      // (more than one: they look at the one who counts, he looks round, a nod – then up)
      const nimmt = leute.length > 1 ? 1.7 : 0.9;
      for (const q of Z)
        tu(
          q.w,
          { art: 'holen', an: q.von.an, teil: null, gerade: true, mit: q.w === leute[0] ? leute : [leute[0]] },
          a,
          nimmt
        );
      const zwei = n < 3 ? 1 : 0, // (in two goes)
        b = a + nimmt + HOCH * (zwei ? 1.75 : 1);
      if (zwei) {
        // the trestles stand under the edge from the moment it lies on them until it goes on
        const A = a + nimmt,
          L2 = b - A,
          w = R.w * (1 - HALT),
          v = Math.min(R.H - 0.1, 1.25);
        for (const t of [0.2, 0.8])
          D.hilfen.push({
            art: 'bock',
            a: A + L2 * 0.2,
            b: A + L2 * 0.66,
            x: R.o[0] + R.e[0] * (R.t0 + (R.t1 - R.t0) * t) + R.h[0] * v * Math.sin(w),
            y: R.o[1] + R.e[1] * (R.t0 + (R.t1 - R.t0) * t) + R.h[1] * v * Math.sin(w),
            z: 0,
            h: R.o[2] + v * Math.cos(w) - 0.05,
            az: azVon(R.h[0], R.h[1]),
          });
        // … and a batten screwed on along the foot keeps it from sliding
        D.hilfen.push({
          art: 'latte',
          a: 0,
          b: 1e9,
          x: R.o[0] + (R.e[0] * (R.t0 + R.t1)) / 2 - R.h[0] * 0.05,
          y: R.o[1] + (R.e[1] * (R.t0 + R.t1)) / 2 - R.h[1] * 0.05,
          z: R.o[2] - 0.06,
          h: 0.12,
          l: R.t1 - R.t0,
          az: azVon(R.e[0], R.e[1]),
        });
        D.fokus.push({ a: A, b, p: [R.o[0], R.o[1], 1] });
      }
      for (const q of Z)
        seg(q.w, {
          art: 'richten',
          a: a + nimmt,
          b,
          x: q.von.x,
          y: q.von.y,
          x1: q.bis.x,
          y1: q.bis.y,
          az: q.von.az,
          az1: q.bis.az,
          R,
          t: q.t,
          teil: id,
          zwei,
        });
      for (const q of L.teile) if (P.M.has(q)) teilSeg(q, { art: 'richten', a: a + nimmt, b, zwei });
      for (const x of geheftet) {
        teilSeg(x.id, { art: 'strebe', a: a + nimmt, b, zwei, St: x.St });
        sitztJetzt(x.id, b);
      }
      if (!allein) {
        // the one nearest to its middle, who is not named for setting the props
        const setzer = new Set(
            E.filter(e => e.art === 'teil' && STREBEN.includes(e.id) && e.setz).map(e => wer(e.setz.wer))
          ),
          mitte = (R.t0 + R.t1) / 2,
          q = Z.slice().sort(
            (x, y) =>
              (setzer.has(x.w) && setzer.size < DA.length ? 9 : 0) +
              Math.abs(x.t - mitte) -
              (setzer.has(y.w) && setzer.size < DA.length ? 9 : 0) -
              Math.abs(y.t - mitte)
          )[0];
        HALTER.set(q.w, { a: b, an: q.bis.an.slice(0, 2).concat(1.45), n: R.h });
      } else if (!STREBEN.length)
        // a clamp at each end, at the walls that stand there already
        for (const t of [R.t0 + 0.06, R.t1 - 0.06])
          D.hilfen.push({
            art: 'zwinge',
            a: b - 0.1,
            b: 1e9, // (until the screws are in: see below)
            bis: true,
            x: R.o[0] + R.e[0] * t + R.h[0] * 0.05,
            y: R.o[1] + R.e[1] * t + R.h[1] * 0.05,
            z: Math.min(R.H * 0.8, 1.55),
            az: azVon(R.h[0], R.h[1]),
          });
      if (leute.length > 1) text(a, a + nimmt, namen([leute[0]]) + ' zählt an: eins, zwei …', '', leute);
      text(
        leute.length > 1 ? a + nimmt : Math.max(0, a - 1.5),
        b,
        namen(leute) + (leute.length > 1 ? ' drücken den Rahmen hoch' : ' drückt den Rahmen hoch'),
        '',
        leute
      );
      D.ruhig.push({ a: a + 0.3, b });
      D.hoch = { a: a + nimmt, b };
      merke(-3, b);
    }
    if (P.rast && P.rast.has(i)) rast();
    if (s.richtet && s.richtet.teile && s.richtet.teile.some(id => P.lieg.has(id))) richte(s.richtet);
    const zuerst = E.filter(e => e.art === 'nimm' && e.zeit === -2),
      zuletzt = E.filter(e => e.art === 'nimm' && e.zeit > 1e5);
    if (zuerst.length) {
      const t = nimm(zuerst);
      // what is set later waits for the clearing; what the plan does at the same time goes on
      const z0 = Math.min(...E.filter(e => e.zeit > -2 && e.zeit < 1e5).map(e => e.zeit), 0);
      merke(z0, t);
    }
    for (const e of E) {
      // natur-trupp: held as long as it must be; to hold it the plan names the others too – one is enough, the rest get on with it
      if (HALTER.size && e.zeit > zLos) lassLos();
      if (zLos !== null && e.art === 'griff' && e.g.art === 'halten' && e.zeit <= zLos) continue;
      if (e.art === 'teil') {
        if (fertig.has(e.id)) continue;
        if (M(e.id).lager === 'schuett') giesse(e);
        else setze(e);
      } else if (e.art === 'schnur') spanne(e);
      else if (e.art === 'griff') greife(e);
      else if (e.art === 'gang') {
        const w = wer(e.g.wer),
          q = P.stapel.find(x => x.haufen) || P.tisch,
          x = q.stell0(0, 0.4),
          los = nacheinander([w], [{ x: x[0], y: x[1] }], 0, HOLEN, 0.8)[0],
          t = geh(w, { x: x[0], y: x[1], az: q.az }, los);
        text(t - 0.5, t + 1.3, satz(P, [w], 'holen'), '', [w]);
        tu(w, { art: 'holen', an: [q.stell0(0, -0.3)[0], q.stell0(0, -0.3)[1], 0.5] }, t, HOLEN);
        if (e.g.an) geh(w, platz(e.g.an, e.g.n, 0.7, w), 0, TRAG);
      } else if (e.g && e.zeit > -2 && e.zeit < 1e5) merke(e.zeit, nimm([e]));
    }
    if (HALTER.size) lassLos();
    for (const h of D.hilfen) if (h.bis) h.b = tor(zLos + 0.5);
    if (zuletzt.length) merke(1e6, nimm(zuletzt));
    let T = Math.max(tor(1e9), ...D.leute.map(L => (L.length ? L[L.length - 1].b : 0))) + 0.35;
    // ---- what comes and goes without hands: while it is worked at ----
    const grund = D.griffe.filter(g => GUSS.has(g.art)),
      an0 = D.griffe.length ? Math.min(...D.griffe.map(g => g.a)) : 0.5,
      ge0 = grund.length ? Math.min(...grund.map(g => g.a)) : an0,
      ge1 = grund.length ? Math.max(...grund.filter(g => g.a < ge0 + 2.5).map(g => g.b)) : T - 0.6;
    const luecke = zeige.filter(id => M(id).lager !== 'schuett');
    for (const id of zeige) {
      if (M(id).lager === 'schuett') {
        teilSeg(id, { art: 'wachsen', a: ge0 + 0.3, b: Math.max(ge0 + 1, ge1) });
        sitztJetzt(id, Math.max(ge0 + 1, ge1));
        continue;
      }
      // between the parts the plan sets before and after it
      const k = rang.get(id);
      let a = an0,
        b = T - 0.5;
      for (const [q, t] of sitzt) {
        const r = rang.get(q);
        if (r === undefined || luecke.includes(q)) continue;
        if (r < k) a = Math.max(a, t);
        else b = Math.min(b, t);
      }
      const L = luecke.filter(q => Math.abs(rang.get(q) - k) < luecke.length),
        j = L.indexOf(id),
        t = a + (Math.max(0.4, Math.min(b - a, 6)) * (j + 0.6)) / (L.length + 0.6);
      teilSeg(id, { art: 'ein', a: Math.min(t, T - 0.6), b: Math.min(t, T - 0.6) + 0.5 });
      sitztJetzt(id, t + 0.5);
    }
    tilge.forEach((id, k) => {
      const t = an0 + 0.4 + ((Math.max(1, Math.min(ge1, T) - an0) * k) / Math.max(1, tilge.length)) * 0.8;
      teilSeg(id, { art: 'schwinden', a: t, b: t + (M(id).lager === 'schuett' ? 1.4 : 0.4) });
    });
    // concrete hardens, paint dries: a quiet moment
    if (s.warten > 0) {
      const tage =
        s.warten >= 48
          ? Math.round(s.warten / 24) + ' Tage warten'
          : s.warten >= 24
            ? 'Einen Tag warten'
            : s.warten + ' Stunden warten';
      text(T, T + 2.6, tage, 'danach geht es weiter');
      D.warten = { a: T, b: T + 2.6 };
      T += 2.6;
    }
    D.T = Math.max(T, s === SCHLUSS ? 9 : 2.5);
    // ---------------- natur-trupp: work beside it ----------------
    // Whoever is not needed for a while does what is always to be done on a building site: holds the platform for who works up on it, saws and
    // marks what comes next, looks over what stands. One at each place; back in time for his next handle
    if (s !== SCHLUSS && DA.length > 1) nebenher();
    function nebenher() {
      const belegt = DA.flatMap(w => D.leute[w].filter(q => q.g).map(q => ({ x: q.x, y: q.y, a: q.a, b: q.b }))), // (the plan's own handles)
        S = P.saege,
        zuTun = [...P.gesetzt].filter(([id, k]) => k >= i && k <= i + 4 && P.pose.get(id) && P.pose.get(id).stapel),
        holz = zuTun.filter(([id]) => /^(holz|bretter|platten)$/.test(M(id).lager)),
        // who stands about between two tasks of his own, where and how long: nobody goes to work in his place
        steht = [],
        frei = (w, x, y, a, b, r = 0.7) =>
          !belegt.some(q => q.b > a && q.a < b && Math.hypot(q.x - x, q.y - y) < r) &&
          !steht.some(
            q => q.w !== w && Math.min(q.b, b) - Math.max(q.a, a) > 0.8 && Math.hypot(q.x - x, q.y - y) < 0.62
          ) &&
          freiBei(F, x, y);
      const amBock = D.griffe.some(
        g => S && Math.hypot(g.an[0] - S.stell0(0, -S.d / 2)[0], g.an[1] - S.stell0(0, -S.d / 2)[1]) < 0.9
      );
      // who works up on the platform, from when to when
      const oben = [];
      for (const w of DA)
        for (const q of D.leute[w]) {
          if (q.art !== 'griff' || q.g.an[2] < 2.05 || TRANSPORT.has(q.g.art)) continue;
          const v = oben[oben.length - 1];
          if (v && v.w === w && Math.hypot(v.x - q.x, v.y - q.y) < 0.15 && q.a - v.b < 4) v.b = q.b;
          else oben.push({ w, a: q.a, b: q.b, x: q.x, y: q.y, az: q.az1, an: q.g.an });
        }
      const arbeit = (w, a, b, x, y) => {
        // hold the platform
        for (const o of oben) {
          if (o.w === w || o.halt || o.b - Math.max(o.a, a) < 1.6 || o.a > b - 2) continue;
          for (const k of [1, -1]) {
            const s2 = Math.sin((o.az + 90 * k) * RAD),
              c2 = Math.cos((o.az + 90 * k) * RAD),
              z = { x: o.x + s2 * 1.12, y: o.y + c2 * 1.12, az: o.az - 90 * k };
            if (!frei(w, z.x, z.y, a, b)) continue;
            return {
              z,
              ab: o.a,
              bis: o.b + 0.3,
              o,
              G: [{ art: 'halten', an: [o.x + s2 * 0.62, o.y + c2 * 0.62, 0.72], d: 99 }],
            };
          }
        }
        if (S && holz.length && !amBock) {
          const p = S.stell0(-0.15, 0.3),
            an = [...S.stell0(0, -S.d / 2).slice(0, 2), 0.78];
          if (frei(w, p[0], p[1], a, b))
            return {
              z: { x: p[0], y: p[1], az: S.az },
              G: [
                { art: 'messen', an, d: 2.6 },
                { art: 'saegen', an, d: 4.2 },
                { art: 'saegen', an, d: 3.6 },
              ],
            };
        }
        // mark the next boards where they lie
        const Q2 = [...new Set(holz.map(([id]) => P.pose.get(id).stapel))].filter(q => !q.tisch);
        for (const q of Q2)
          for (const u of [0.3, -0.7]) {
            const p = q.stell0(clamp(u, -q.w / 2 + 0.3, q.w / 2 - 0.3), 0.36);
            if (!frei(w, p[0], p[1], a, b)) continue;
            const v = q.stell0(clamp(u, -q.w / 2 + 0.3, q.w / 2 - 0.3), -0.18);
            return {
              z: { x: p[0], y: p[1], az: q.az },
              G: [
                { art: 'messen', an: [v[0], v[1], Math.max(0.2, q.h - 0.02)], d: 3.2 },
                { art: 'schauen', an: [v[0], v[1], Math.max(0.2, q.h - 0.02)], d: 2.4 },
              ],
            };
          }
        return null;
      };
      // the longest gaps first
      const LUE = [];
      for (const w of DA) {
        const L = D.leute[w];
        let t = 0,
          x = heim[w].x,
          y = heim[w].y,
          az = heim[w].az;
        if (start && start.leute[w] && start.leute[w].x < FORT / 2) ({ x, y, az } = start.leute[w]);
        for (let k = 0; k <= L.length; k++) {
          const q = L[k],
            b = q ? q.a : D.T;
          if (b - t > 0.8) steht.push({ w, a: t, b, x, y });
          if (b - t > 7.5) LUE.push({ w, k, a: t, b, x, y, az, ende: !q, steht: steht[steht.length - 1] });
          if (q) {
            t = q.b;
            x = q.x1;
            y = q.y1;
            az = q.az1;
          }
        }
      }
      LUE.sort((p, q) => q.b - q.a - (p.b - p.a));
      const neu = [];
      for (const e of LUE) {
        const J = arbeit(e.w, e.a, e.b, e.x, e.y);
        if (!J) continue;
        const hin = wegAus(pfad(F, [e.x, e.y], [J.z.x, J.z.y], andere([e.w])).p),
          th = Math.hypot(e.x - J.z.x, e.y - J.z.y) < 0.12 ? 0 : Math.max(0.5, hin.L / GEH + 0.4),
          tr = e.ende ? 0 : th; // the same way back
        let a = Math.max(e.a + 0.3, (J.ab || 0) - th - 0.6);
        const bis = Math.min(e.b - tr - 0.2, J.bis || 1e9);
        if (bis - a - th < 2.4) continue;
        const Seg = [];
        if (th)
          Seg.push({
            art: 'geh',
            a,
            b: a + th,
            w: hin,
            s0: 0,
            s1: hin.L,
            x: e.x,
            y: e.y,
            x1: J.z.x,
            y1: J.z.y,
            az: e.az,
            az1: J.z.az,
          });
        a += th;
        const ab = a;
        // (marking out: twice round, then one is done with it and looks up)
        for (let k = 0; bis - a > 1.4 && k < (J.o ? 40 : J.G.length > 2 ? 9 : 4); k++) {
          const g = J.G[k % J.G.length],
            d = Math.min(g.d, bis - a),
            G2 = {
              art: g.art,
              an: g.an,
              n: norm2(J.z.x - g.an[0], J.z.y - g.an[1]),
              teil: null,
              a,
              b: a + d,
              wer: e.w,
              neben: true,
            };
          Seg.push({
            art: 'griff',
            a,
            b: a + d,
            x: J.z.x,
            y: J.z.y,
            x1: J.z.x,
            y1: J.z.y,
            az: J.z.az,
            az1: J.z.az,
            g: G2,
            neben: true,
          });
          D.griffe.push(G2);
          a += d + (J.G.length > 1 ? 0.5 : 0);
        }
        if (J.o) J.o.halt = true;
        belegt.push({ x: J.z.x, y: J.z.y, a: ab, b: e.ende ? 1e9 : Math.max(a, e.b - th) });
        e.steht.b = e.steht.a; // (he is not there meanwhile)
        if (!e.ende) {
          const zur = wegAus(hin.p.slice().reverse());
          if (th)
            Seg.push({
              art: 'geh',
              a: e.b - th - 0.05,
              b: e.b - 0.05,
              w: zur,
              s0: 0,
              s1: zur.L,
              x: J.z.x,
              y: J.z.y,
              x1: e.x,
              y1: e.y,
              az: J.z.az,
              az1: e.az,
            });
        } else cur[e.w] = { ...J.z, t: a };
        neu.push([e.w, Seg]);
      }
      for (const [w, Seg] of neu) D.leute[w] = [...D.leute[w], ...Seg].sort((p, q) => p.a - q.a);
    }
    // ---------------- who has nothing to do: steps out of the way and watches ----------------
    const ruf = (a, b) => {
      let best = null,
        bl = 0;
      for (const f of D.fokus) {
        const l = Math.min(b, f.b) - Math.max(a, f.a);
        if (l > bl) {
          bl = l;
          best = f;
        }
      }
      return best
        ? best.p
        : D.fokus.length
          ? D.fokus[D.fokus.length - 1].p
          : [(P.bau[0] + P.bau[1]) / 2, (P.bau[2] + P.bau[3]) / 2, 1];
    };
    for (let w = 0; w < N; w++) {
      if (!da(w)) {
        const h = heim[w];
        D.leute[w] = [{ art: 'steh', a: 0, b: D.T + 60, x: h.x, y: h.y, x1: h.x, y1: h.y, az: 0, az1: 0 }];
        continue;
      }
      const L = D.leute[w],
        h0 = start && start.leute[w] && start.leute[w].x < FORT / 2 ? start.leute[w] : heim[w],
        voll = [];
      let x = h0.x,
        y = h0.y,
        az = h0.az,
        t = 0;
      const steh = (a, b) => {
        if (b - a < 0.02) return;
        const p = ruf(a, b),
          d = Math.hypot(p[0] - x, p[1] - y),
          zu = d > 0.3 ? azVon(p[0] - x, p[1] - y) : az;
        voll.push({ art: 'steh', a, b, x, y, x1: x, y1: y, az, az1: zu, blick: p });
        az = zu;
      };
      // somebody idle for the whole step who stands where work is done: goes to his spot first
      if (!L.length) {
        const im = imWeg(P, D, F, x, y, w);
        if (im || Math.hypot(heim[w].x - x, heim[w].y - y) > 0.4) {
          const z = im && s !== SCHLUSS ? ausweichen(P, D, F, w) : heim[w],
            p = pfad(F, [x, y], [z.x, z.y], null),
            W = wegAus(p.p),
            dt = Math.max(0.5, W.L / GEH + 0.4),
            a = 0.2 + w * 0.15;
          steh(0, a);
          voll.push({ art: 'geh', a, b: a + dt, w: W, s0: 0, s1: W.L, x1: z.x, y1: z.y, az, az1: z.az });
          x = z.x;
          y = z.y;
          az = z.az;
          t = a + dt;
          D.T = Math.max(D.T, t + 0.3);
        }
      }
      for (const q of L) {
        steh(t, q.a);
        q.az = az;
        voll.push(q);
        x = q.x1;
        y = q.y1;
        az = q.az1;
        t = q.b;
      }
      steh(t, D.T + 60);
      D.leute[w] = voll;
    }
    D.ende = {
      leute: D.leute.map(L => {
        const q = L[L.length - 1];
        return { x: q.x1, y: q.y1, az: q.az1 };
      }),
      karren: KAR.map(q => ({ x: q.x, y: q.y, az: q.az })),
    };
    D.held = heldVon(P, D);
    // how long this step may take in the film: by what there is to see
    const arten = art.size,
      gruppen = new Set(E.filter(e => e.art === 'griff').map(e => e.zeit)).size;
    D.ziel =
      clamp(
        2.2 +
          Math.min(arten, 1) * 4.6 +
          Math.max(0, arten - 1) * 2.5 +
          clamp((TEILE.length - arten) * 0.42, 0, 5.5) +
          Math.min(6.5, gruppen * 2.1) +
          (zuerst.length || zuletzt.length ? 2 : 0),
        6,
        24
      ) *
        // natur-trupp: one or two take longer to watch too – not the same film run through three times as fast
        (DA.length > 2 ? 1 : DA.length === 2 ? 1.18 : 1.45) +
      (D.warten ? 2 : 0) +
      (D.hoch ? 5 : 0) +
      (D.rast ? 7 : 0);
    D.film = filmzeit(D);
    if (s !== SCHLUSS) leben(D, i);
    inDerHand(D);
    D.dauer = D.film.t[D.film.t.length - 1];
    P.geister += D.geister;
    return D;
  }
  // the top of a part above a point of the plan (sloping parts exactly)
  function obenBei(T, x, y) {
    let z = -1;
    for (const p of T.p) {
      if (p.t === 'box') {
        if (x >= p.a[0] && x <= p.a[1] && y >= p.a[2] && y <= p.a[3]) z = Math.max(z, p.a[5]);
      } else if (p.t === 'prism') {
        const a = p.ax === 'x' ? x : y,
          b = p.ax === 'x' ? y : x;
        if (a < p.a0 || a > p.a1) continue;
        for (let i = 0; i < p.poly.length; i++) {
          const u = p.poly[i],
            v = p.poly[(i + 1) % p.poly.length];
          if ((u[0] - b) * (v[0] - b) <= 0 && Math.abs(v[0] - u[0]) > 1e-9)
            z = Math.max(z, u[1] + ((v[1] - u[1]) * (b - u[0])) / (v[0] - u[0]));
        }
      }
    }
    return z;
  }
  const SCHLUSS = { schluss: true, titel: 'Fertig', setzt: [], nimmt: [], griffe: [] };
  // side by side in front of the building
  // v45-aufbau: things are taken more than ten metres from where they go: the camera goes along with one of those who carry them – the first who has set
  // something down → { w, von, nach: the middle of where they come from and go to } | null
  function heldVon(P, D) {
    const L = [...D.teile].filter(([, S]) => S.some(q => q.art === 'heben' || q.art === 'mit')).map(([id]) => id),
      m = f => [0, 1].map(k => L.reduce((s, id) => s + f(id)[k], 0) / Math.max(1, L.length)),
      von = m(id => P.pose.get(id).m),
      nach = m(id => P.M.get(id).c),
      g = D.griffe.find(q => (q.art === 'setzen' || q.art === 'legen') && q.teil);
    return L.length && g && Math.hypot(von[0] - nach[0], von[1] - nach[1]) > 10 ? { w: g.wer, von, nach } : null;
  }
  function feierabend(P) {
    const F = feld(P, P.W.schritte.length),
      B = P.bau,
      mx = (B[0] + B[1]) / 2,
      my = (B[2] + B[3]) / 2,
      O = [];
    P.da.forEach((w, i) => {
      const x0 = mx + (i - (P.da.length - 1) / 2) * 0.85,
        y0 = B[3] + 2.3 + (i % 2) * 0.35,
        k = freieZelle(F, x0, y0, 10),
        q = k >= 0 && !freiBei(F, x0, y0) ? mitteVon(P.G, k) : [x0, y0];
      O[w] = { x: q[0], y: q[1], az: azVon(mx - q[0], my - q[1]) };
    });
    return LEUTE.map((l, w) => O[w] || P.heim[w]);
  }
  const imWeg = (P, D, F, x, y, w) => {
    if (!freiBei(F, x, y)) return true;
    if (D.griffe.some(g => Math.hypot(g.an[0] - x, g.an[1] - y) < 0.9)) return true;
    return D.leute.some((L, v) => v !== w && L.some(q => Math.hypot(q.x1 - x, q.y1 - y) < 0.75));
  };
  function ausweichen(P, D, F, w) {
    const H = [P.heim[w], ...P.da.map(v => P.heim[v])];
    for (const h of H) if (!imWeg(P, D, F, h.x, h.y, w)) return h;
    return P.heim[w];
  }
  // ---- a frame that lies is raised: everybody goes to its upper edge, takes hold and walks it up ----
  // the frame's own directions: o the foot line, e along it (from t0 to t1), h where its top lies, H its height
  function rahmenVon(P, L) {
    const ax = GGSCHREIN.achseVon(L.achse),
      A = ax[0] ? [1, 0] : [0, 1],
      R = { o: [L.um[0], L.um[1], L.um[2]], e: A, h: [0, 0], H: 0.6, t0: 1e9, t1: -1e9, w: Math.abs(L.grad * RAD) },
      s = Math.sin(L.grad * RAD);
    // up (0, 0, 1) turned round x goes to −sin in y, round y to sin in x
    R.h = ax[0] ? [0, -s * Math.sign(ax[0])] : [s * Math.sign(ax[1]), 0];
    const l = Math.hypot(R.h[0], R.h[1]) || 1;
    R.h = [R.h[0] / l, R.h[1] / l];
    for (const id of L.teile) {
      const m = P.M.get(id);
      if (!m) continue;
      const k = A[0] ? 0 : 2;
      R.t0 = Math.min(R.t0, m.box[k] - (A[0] ? L.um[0] : L.um[1]));
      R.t1 = Math.max(R.t1, m.box[k + 1] - (A[0] ? L.um[0] : L.um[1]));
      R.H = Math.max(R.H, m.box[5] - L.um[2]);
    }
    return R;
  }
  // k of the way up: where the hands push at the place t along the frame and where the feet stand
  function schiebt(R, t, k, o) {
    const w = R.w * (1 - k),
      c = Math.cos(w),
      s = Math.sin(w),
      d = Math.min(R.H - 0.06, Math.max(1.3, 1.42 / Math.max(0.05, c)));
    o.an[0] = R.o[0] + R.e[0] * t + R.h[0] * d * s;
    o.an[1] = R.o[1] + R.e[1] * t + R.h[1] * d * s;
    o.an[2] = R.o[2] + d * c + 0.05 * s;
    // under a raised edge one stands a little further in, before a low one behind it
    const v = 0.36 + 0.1 * s;
    o.x = o.an[0] + R.h[0] * v;
    o.y = o.an[1] + R.h[1] * v;
    o.az = azVon(-R.h[0], -R.h[1]);
    return o;
  }
  const HOCH = 5.2; // s to raise a frame
  // natur-trupp: three and more raise it in one go; one or two get it onto a trestle first, take hold anew and push it up from there.
  // k: the share of the time → the share of the way
  const HALT = 0.3; // so far it is up on the trestle
  const hub = (k, zwei) =>
    !zwei
      ? glatt(k)
      : k < 0.36
        ? HALT * glatt(k / 0.36)
        : k < 0.56
          ? HALT
          : HALT + (1 - HALT) * glatt((k - 0.56) / 0.44);
  // ---------------- natur-trupp: what people do who have nothing to do ----------------
  // They do not stand about like posts: one beckons a long part in and shows that it sits, somebody who has just dug or carried wipes his
  // forehead, now and then a drink. Measured in seconds of the film, whatever the time lapse makes of the work round it (G.film)
  const SCHWEISS = new Set(['graben', 'schaufeln', 'stampfen', 'mischen', 'saegen', 'holen', 'setzen']);
  function leben(D, i) {
    const F = D.film,
      film = t => {
        const f = clamp(t / F.dt, 0, F.t.length - 1.001),
          k = f | 0;
        return F.t[k] + (F.t[k + 1] - F.t[k]) * (f - k);
      },
      wann = tf => natur(D, tf),
      setzen = D.griffe.filter(
        g => (g.art === 'setzen' || g.art === 'legen') && g.mit && g.mit.length && g.wer < g.mit[0] && !g.neben
      ),
      gewiesen = new Set();
    let trinkt = false;
    for (let w = 0; w < D.leute.length; w++) {
      const L = D.leute[w];
      if (!L.length || L[0].x > FORT / 2) continue;
      for (let k = 0; k < L.length; k++) {
        const q = L[k];
        if (q.art !== 'steh' || (q.trag && q.trag.length)) continue;
        const a = q.a + (k ? 0.15 : 0.4),
          b = Math.min(q.b, D.T - 0.2),
          fa = film(a),
          l = film(b) - fa;
        if (l < 1.7) continue;
        const neu = [],
          tue = (art, an, f0, f1, x) => {
            const G = {
              art,
              an,
              n: norm2(q.x - an[0], q.y - an[1]),
              teil: null,
              a: wann(f0),
              b: wann(f1),
              wer: w,
              neben: true,
              geste: true,
              film: f1 - f0,
              ...x,
            };
            if (G.b - G.a > 0.3) neu.push(G);
          },
          wuerfel = (i * 7 + w * 5 + k * 3) % 12;
        // a long part is set by two close by: he shows them how far
        const g = setzen.find(e => {
          const d = Math.hypot(e.an[0] - q.x, e.an[1] - q.y);
          return (
            !gewiesen.has(e) &&
            d > 1.2 &&
            d < 7 &&
            Math.min(film(e.b), film(b)) - Math.max(film(e.a) - 1.5, fa) > 1.6 &&
            film(e.b) - film(e.a) > 0.4
          );
        });
        if (g) {
          gewiesen.add(g);
          const an = [g.an[0], g.an[1], clamp(g.an[2], 1, 2.4)],
            f0 = Math.max(fa + 0.1, film(g.a) - 1.5),
            f1 = Math.min(film(b) - 0.1, film(g.a) + (film(g.b) - film(g.a)) * 0.7);
          tue('winken', an, f0, f1);
          const ende = film(b);
          if (ende - f1 > 1.7) tue('daumen', an, f1 + 0.05, Math.min(ende - 0.1, f1 + 1.75));
        } else {
          const v = L[k - 1],
            heiss = v && v.g && SCHWEISS.has(v.g.art) && !v.g.neben,
            p = q.blick || [q.x + Math.sin(q.az1 * RAD), q.y + Math.cos(q.az1 * RAD), 1.2],
            an = [p[0], p[1], clamp(p[2], 0.9, 1.7)];
          if (Math.hypot(an[0] - q.x, an[1] - q.y) < 0.5) continue;
          if (l > 5.2 && !trinkt && wuerfel < 5) {
            trinkt = true;
            tue('trinken', an, fa + 0.2, fa + 5);
          } else if (heiss && l > 2.6 && wuerfel % 2 === 0) tue('stirn', an, fa + 0.1, fa + 2.5);
        }
        if (!neu.length) continue;
        // the time he stood is cut into: standing, the sign, standing
        const O = [];
        let t = q.a,
          az = q.az;
        for (const G of neu) {
          if (G.a - t > 0.02) O.push({ ...q, a: t, b: G.a, az, az1: q.az1 });
          const zu = azVon(G.an[0] - q.x, G.an[1] - q.y);
          O.push({
            art: 'griff',
            a: G.a,
            b: G.b,
            x: q.x,
            y: q.y,
            x1: q.x1,
            y1: q.y1,
            az: O.length ? q.az1 : q.az,
            az1: zu,
            g: G,
            neben: true,
          });
          D.griffe.push(G);
          t = G.b;
          az = zu;
        }
        if (q.b - t > 0.01) O.push({ ...q, a: t, b: q.b, az, az1: q.az1 });
        L.splice(k, 1, ...O);
        k += O.length - 1;
      }
    }
  }
  // natur-trupp: between two places of the same work the tool stays in the hand (gg/gg_hand_dabei.js; long ones are put down) – and low down,
  // the next one within reach of a step, one does not get up for it: on along the ground on one's knees (rutsch: the handle he goes on to)
  const HANDZEUG = new Set(['schrauben', 'bohren', 'haemmern', 'klopfen', 'schneiden', 'streichen', 'saegen']);
  const KNIET = 0.6;
  function inDerHand(D) {
    const tief = q => q.g.an[2] - hoeheWeich(D.F, q.x, q.y) < KNIET,
      legt = q => !!(q.g && q.setzt && q.setzt.stoss);
    // from the handle p on to q with Z in between: a step, straight on, nothing in the way
    const nah = (p, q, Z) => {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      return d < 0.95 && Z.reduce((s, e) => s + (e.art === 'geh' ? e.w.L : 0), 0) < d * 1.12 + 0.05;
    };
    for (const L of D.leute) {
      let vor = -1, // the last handle with a tool of this kind, the last board pushed to its place
        brett = -1;
      for (let k = 0; k < L.length; k++) {
        const q = L[k];
        if (legt(q)) {
          const Z = brett >= 0 ? L.slice(brett + 1, k) : [];
          if (Z.length && nah(L[brett], q, Z)) for (const e of Z) e.rutsch = q;
          brett = k;
        } else if (q.g || (q.trag && q.trag.length)) brett = -1;
        if ((q.trag && q.trag.length) || q.karre != null || q.art === 'richten') vor = -1;
        if (!q.g) continue;
        const p = vor >= 0 ? L[vor] : null;
        if (p && p.g.art === q.g.art && q.a - p.b < 15) {
          const Z = L.slice(vor + 1, k);
          for (const e of Z) e.werk = true;
          if (tief(p) && tief(q) && nah(p, q, Z)) for (const e of Z) e.rutsch = q;
        }
        vor = HANDZEUG.has(q.g.art) ? k : -1;
      }
    }
  }
  // ---- the film's time: walking a little faster, what comes again and again much faster, together as long as D.ziel allows ----
  function filmzeit(D) {
    const dt = 0.1,
      n = Math.max(1, Math.ceil(D.T / dt)),
      k0 = new Float32Array(n),
      hoch = new Float32Array(n);
    k0.fill(1.35);
    hoch.fill(4);
    const streiche = (a, b, f) => {
      for (let i = Math.max(0, Math.floor(a / dt)); i < Math.min(n, Math.ceil(b / dt)); i++) f(i);
    };
    const eigene = D.griffe.filter(g => !g.neben && !g.lang); // (what somebody does beside it does not slow the film)
    for (const g of eigene)
      streiche(g.a, g.b, i => {
        k0[i] = 1;
        hoch[i] = 2.6;
      });
    for (const q of D.marken)
      streiche(q.a, q.b, i => {
        k0[i] = q.k;
        hoch[i] = 14;
      });
    // the same grip again and again: the first three as they are
    const oft = new Map();
    for (const g of eigene) {
      const k = (oft.get(g.art) || 0) + 1;
      oft.set(g.art, k);
      if (k > 3 && !TRANSPORT.has(g.art))
        streiche(g.a, g.b, i => {
          k0[i] = Math.max(k0[i], 1.7);
          hoch[i] = 14;
        });
    }
    for (const q of [...D.ruhig, ...(D.warten ? [D.warten] : [])]) streiche(q.a, q.b, i => (k0[i] = hoch[i] = 1));
    const summe = f => {
      let s = 0;
      for (let i = 0; i < n; i++) s += dt / Math.min(hoch[i], Math.max(1, k0[i] * f));
      return s;
    };
    let f = 1;
    // very much to do in one step (all the boards of a house): faster still, so that it stays a step and not a film of its own
    for (let m = 0; m < 4 && summe(14) > D.ziel * 1.25; m++)
      for (let i = 0; i < n; i++) if (hoch[i] > 1) hoch[i] *= 1.7;
    if (summe(1) > D.ziel) {
      let a = 1,
        b = 40;
      for (let i = 0; i < 24; i++) {
        f = (a + b) / 2;
        if (summe(f) > D.ziel) a = f;
        else b = f;
      }
    }
    // the speed changes softly
    const v = new Float32Array(n),
      g = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = Math.min(hoch[i], Math.max(1, k0[i] * f));
    for (let i = 0; i < n; i++) {
      let s = 0,
        c = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) {
        s += v[j];
        c++;
      }
      g[i] = s / c;
    }
    const t = new Float32Array(n + 1);
    for (let i = 0; i < n; i++) t[i + 1] = t[i] + dt / g[i];
    // a very short step is not rushed
    const z = t[n] < 6 ? Math.min(1.35, 6 / t[n]) : 1;
    if (z > 1) for (let i = 1; i <= n; i++) t[i] *= z;
    return { t, dt, v: g, z };
  }
  // film seconds → natural seconds, and how fast it runs there
  function natur(D, tf) {
    const t = D.film.t,
      n = t.length - 1;
    if (tf <= 0) return 0;
    if (tf >= t[n]) return D.T;
    let a = 0,
      b = n;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (t[m] <= tf) a = m;
      else b = m;
    }
    return Math.min(D.T, (a + (tf - t[a]) / (t[b] - t[a] || 1)) * D.film.dt);
  }
  const raffer = (D, tn) => D.film.v[clamp(Math.floor(tn / D.film.dt), 0, D.film.v.length - 1)] / D.film.z;
  // ---------------------------------------------------------------- where everything is at a moment ----------------------------------------------------------------
  // the rotation of a carried part for the forward direction f (its signs were chosen for the whole way)
  function trageQ(X, f) {
    const T = trageAchsen(X, f),
      v = X.vz || [1, 1, 1];
    return achsenQ(
      X.m.a,
      T.map((e, k) => [e[0] * v[k], e[1] * v[k], e[2] * v[k]])
    );
  }
  function wendeNah(A, q, ziel) {
    let best = q,
      bd = -1;
    const T = A.map(e => dreheQ(q, e, [0, 0, 0]));
    for (const [s, t] of WENDE) {
      const r = achsenQ(A, [
          [T[0][0] * s, T[0][1] * s, T[0][2] * s],
          [T[1][0] * t, T[1][1] * t, T[1][2] * t],
          [T[2][0] * s * t, T[2][1] * s * t, T[2][2] * s * t],
        ]),
        d = naeheQ(r, ziel);
      if (d > bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }
  // the signs of the axes that bring a part to its place without turning it over, for the forward direction f
  function vorzeichen(X, f) {
    const Te = trageAchsen(X, f),
      q = achsenNah(X.m.a, Te, (X.z && X.z.q) || EINS);
    X.vz = [0, 1, 2].map(k => (dot(dreheQ(q, X.m.a[k], [0, 0, 0]), Te[k]) >= 0 ? 1 : -1));
    return X;
  }
  // natur-trupp: he pushes one from the pile to its place: nothing is on his shoulder any more
  const gelegt = o => !!(o.setzt && o.setzt.stoss);
  const neuerPerson = () => ({ x: 0, y: 0, z: 0, az: 0, _i: 0, _d: null });
  function neuerStand() {
    const S = { leute: [], teile: new Map(), karren: [], fokus: [0, 0, 0], griffe: [], text: null };
    for (let k = 0; k < 2; k++)
      S.karren.push({ x: 0, y: 0, z: 0, az: 0, f: [0, 1], h: 1.8, faehrt: false, voll: null, da: false });
    for (let w = 0; w < LEUTE.length; w++)
      S.leute.push({
        x: 0,
        y: 0,
        z: 0,
        az: 0,
        tut: 'steh',
        weg: 0,
        v: 0,
        g: null,
        t: 0,
        trag: null,
        l: [0, 0, 0],
        r: [0, 0, 0],
        einhand: false,
        blick: null,
        h: LEUTE[w].h,
        _i: 0,
        _d: null,
      });
    return S;
  }
  const _p = [0, 0],
    _q = [0, 0],
    _v3 = [0, 0, 0],
    _w3 = [0, 0, 0],
    _q4 = [0, 0, 0, 1];
  const _sch = { an: [0, 0, 0], x: 0, y: 0, az: 0 };
  function person(D, w, t, o) {
    const L = D.leute[w];
    if (o._d !== D) {
      o._d = D;
      o._i = 0;
    }
    let i = o._i;
    while (i > 0 && t < L[i].a) i--;
    while (i < L.length - 1 && t >= L[i].b) i++;
    o._i = i;
    const q = L[i];
    o.tut = q.art;
    o.g = q.g || null;
    o.t = Math.max(0, t - q.a);
    o.trag = q.trag || null;
    o.rolle = q.rolle || 0;
    o.blick = q.blick || null;
    o.setzt = q.setzt || null;
    o.seg = q;
    if (q.art === 'geh') {
      const T = q.b - q.a,
        k = gang(t - q.a, T),
        s = q.s0 + (q.s1 - q.s0) * k;
      aufWeg(q.w, s, _p);
      o.x = _p[0];
      o.y = _p[1];
      o.weg = s;
      o.v = (q.s1 - q.s0) / Math.max(0.3, T - 0.4);
      // the look: along the way, at its ends from and to the way one stands
      aufWeg(q.w, Math.min(q.w.L, s + 0.3), _p);
      aufWeg(q.w, Math.max(0, s - 0.3), _q);
      const d = Math.hypot(_p[0] - _q[0], _p[1] - _q[1]);
      let az = d > 0.02 ? azVon(_p[0] - _q[0], _p[1] - _q[1]) : q.az1;
      if (q.paar != null && q.trag && q.trag[0].art === 'kurz2' && q.vorn) az += 180;
      const e = Math.min(0.45, T * 0.3),
        ka = glatt((t - q.a) / e),
        kb = glatt((q.b - t) / e);
      az = q.az + dreh(q.az, az) * ka;
      o.az = q.az1 + dreh(q.az1, az) * kb;
    } else if (q.art === 'richten') {
      const z = schiebt(q.R, q.t, hub((t - q.a) / (q.b - q.a), q.zwei), _sch);
      o.x = z.x;
      o.y = z.y;
      o.az = z.az;
      o.v = 0.5;
      o.weg = 0;
    } else {
      o.x = q.x;
      o.y = q.y;
      o.v = 0;
      o.weg = 0;
      const k = glatt((t - q.a) / Math.min(0.5, Math.max(0.15, q.b - q.a)));
      o.az = q.az + dreh(q.az, q.az1) * k;
    }
    // natur-trupp: … and a step aside, worked out ahead (entzerrer)
    const V = D.vers && D.vers[w];
    if (V) {
      const f = clamp(t / VDT, 0, V.length / 2 - 1.001),
        i = f | 0,
        k = f - i;
      o.x += V[2 * i] + (V[2 * i + 2] - V[2 * i]) * k;
      o.y += V[2 * i + 1] + (V[2 * i + 3] - V[2 * i + 1]) * k;
    }
    o.z = hoeheWeich(D.F, o.x, o.y);
    return o;
  }
  const _X = { x: 0, y: 0, z: 0, f: [0, 1], h: 1.8 };
  // the wheelbarrow k: pushed by somebody (its frame is his) or standing where it was left
  function karreJetzt(D, S, k, t) {
    const L = D.karren[k],
      o = S.karren[k];
    o.da = !!L;
    if (!L) return;
    let q = L[0];
    for (const e of L) if (t >= e.a) q = e;
    o.faehrt = q.w != null;
    o.voll = q.voll && !(q.leer && t > q.leer) ? q.voll : null;
    o.rest = q.voll && q.leer ? clamp((q.leer - t) / 1.5, 0, 1) : 1;
    const p = o.faehrt ? S.leute[q.w] : q;
    o.x = p.x;
    o.y = p.y;
    o.az = p.az;
    o.z = hoeheWeich(D.F, p.x + Math.sin(p.az * RAD) * 1.1, p.y + Math.cos(p.az * RAD) * 1.1);
    o.f[0] = Math.sin(p.az * RAD);
    o.f[1] = Math.cos(p.az * RAD);
    // echt-bauen hand: rolling it is lifted at its shafts, its legs 8 cm off the ground (radians round the wheel's axle)
    const g = o.faehrt && p.tut === 'geh' ? p.seg : null;
    o.hub = g ? 0.1 * Math.min(glatt((t - g.a) / 0.35), glatt((g.b - t) / 0.35)) : 0;
  }
  // echt-bauen hand: what lies in the tray turns with it: m round the axle, q before the turn q of the part
  function kippe(C, m, q) {
    const s = Math.sin(C.hub),
      c = Math.cos(C.hub),
      u = (m[0] - C.x) * C.f[0] + (m[1] - C.y) * C.f[1] - 1.5,
      v = m[2] - C.z - 0.19,
      d = u * c + v * s - u,
      h = Math.sin(C.hub / 2),
      a = [-C.f[1] * h, C.f[0] * h, 0, Math.cos(C.hub / 2)];
    m[0] += C.f[0] * d;
    m[1] += C.f[1] * d;
    m[2] = C.z + 0.19 + v * c - u * s;
    return [
      a[3] * q[0] + a[0] * q[3] + a[1] * q[2] - a[2] * q[1],
      a[3] * q[1] - a[0] * q[2] + a[1] * q[3] + a[2] * q[0],
      a[3] * q[2] + a[0] * q[1] - a[1] * q[0] + a[2] * q[3],
      a[3] * q[3] - a[0] * q[0] - a[1] * q[1] - a[2] * q[2],
    ];
  }
  // the frame of the crew of X now
  function mannschaftJetzt(S, X) {
    if (X.art === 'karre') return S.karren[X.karre];
    const a = S.leute[X.leute[0]];
    if (X.leute.length === 1) {
      _X.x = a.x;
      _X.y = a.y;
      _X.z = a.z;
      _X.h = a.h;
      _X.f[0] = Math.sin(a.az * RAD);
      _X.f[1] = Math.cos(a.az * RAD);
    } else {
      const b = S.leute[X.leute[1]],
        d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      _X.x = (a.x + b.x) / 2;
      _X.y = (a.y + b.y) / 2;
      _X.z = (a.z + b.z) / 2;
      _X.h = (a.h + b.h) / 2;
      _X.f[0] = (a.x - b.x) / d;
      _X.f[1] = (a.y - b.y) / d;
    }
    return _X;
  }
  // the pose of a part: m its middle, q its rotation against how it will stand, s how far it has risen (poured), da: is it to be seen
  function teilPose(P, D, S, id, L, t, o) {
    const m = P.M.get(id),
      p0 = P.pose.get(id);
    let q = null;
    for (const e of L) if (t >= e.a) q = e;
    o.s = 1;
    o.da = true;
    if (!q) {
      if (L[0].art === 'richten') {
        const z = lage(P, id, D.i, 0);
        setzeAuf(o, z.m, z.q);
        return o;
      }
      if (L[0].art === 'fort' || L[0].art === 'schwinden') {
        setzeAuf(o, m.c, EINS);
        return o;
      }
      if (L[0].art === 'wachsen' || L[0].art === 'ein') {
        o.da = false;
        setzeAuf(o, m.c, EINS);
        return o;
      }
      setzeAuf(o, p0.m, p0.q);
      o.da = !p0.verdeckt;
      return o;
    }
    const k = q.b > q.a ? clamp((t - q.a) / (q.b - q.a), 0, 1) : 1;
    if (q.art === 'richten') {
      const L = lage(P, id, D.i, hub(k, q.zwei));
      setzeAuf(o, L.m, L.q);
      return o;
    }
    if (q.art === 'wachsen') {
      o.s = q.gerade ? k : glatt(k);
      o.da = k > 0.001;
      setzeAuf(o, m.c, EINS);
      // natur-trupp: the water in a tub comes up from its bottom
      if (P.T.get(id).p[0].m === 'wasser') {
        o.s = 1;
        o.m[2] -= Math.max(0, m.box[4] - 0.12) * (1 - glatt(k));
      }
      return o;
    }
    if (q.art === 'schwinden') {
      o.s = 1 - glatt(k);
      o.da = k < 0.999;
      setzeAuf(o, m.c, EINS);
      return o;
    }
    if (q.art === 'ein') {
      setzeAuf(o, m.c, EINS);
      o.m[2] += 0.3 * (1 - glatt(k));
      return o;
    }
    if (q.art === 'fort') {
      // into the hand of whoever takes it away
      const w = S.leute[q.w],
        g = glatt(k);
      o.m[0] = m.c[0] + (w.x - m.c[0]) * g * 0.8;
      o.m[1] = m.c[1] + (w.y - m.c[1]) * g * 0.8;
      o.m[2] = m.c[2] + (1 - m.c[2]) * g;
      o.q[0] = o.q[1] = o.q[2] = 0;
      o.q[3] = 1;
      o.da = k < 0.98;
      return o;
    }
    if (q.art === 'enden' || q.art === 'kippen') {
      const g = glatt(k),
        gs = glatt((k - 0.62) / 0.38),
        z = i => q.von[i] + (q.bis[i] - q.von[i]) * (i > 1 ? gs : g);
      anEnden(q.X, z(0), z(1), z(2), z(3), o);
      o.ende = q.ende;
      return o;
    }
    if (q.art === 'strebe') {
      const z = strebeLage(q.St, hub(k, q.zwei));
      setzeAuf(o, z.m, z.q);
      return o;
    }
    const X = q.X,
      C = mannschaftJetzt(S, X);
    trageLage(X, C, _v3);
    let qt = trageQ(X, C.f);
    if (X.art === 'karre' && C.hub) qt = kippe(C, _v3, qt); // echt-bauen hand
    if (q.art === 'mit' || (q.art === 'heben' && k >= 1)) {
      setzeAuf(o, _v3, qt);
      return o;
    }
    // natur-trupp: down onto the pile beside its place – and from there it goes on
    const stoss = X.stoss;
    if (q.art === 'ablegen') {
      const g = glatt(k),
        z = stoss || anEnden(X, X.schief.zg, X.schief.zg, 1, 1, _sr);
      for (let i = 0; i < 3; i++) o.m[i] = _v3[i] + (z.m[i] - _v3[i]) * g;
      // (a beam has no front and no back: the short way round)
      mischQ(qt, stoss ? z.q : wendeNah(X.m.a, z.q, qt), g, o.q);
      return o;
    }
    if (q.art === 'heben') {
      const g = glatt(k);
      for (let i = 0; i < 3; i++) o.m[i] = p0.m[i] + (_v3[i] - p0.m[i]) * g;
      o.m[2] += Math.sin(Math.PI * g) * 0.12;
      mischQ(X.q0, qt, g, o.q);
      return o;
    }
    // (v45-aufbau: only when it is set – while it was lifted from the stack it used to fly to that pile and back)
    if (stoss) {
      for (let i = 0; i < 3; i++) _v3[i] = stoss.m[i];
      qt = stoss.q;
    }
    // setting: to the spot before its place, then in
    const kn = 0.66,
      zc = X.z.c,
      zq = X.z.q || EINS;
    if (k < kn) {
      const g = glatt(k / kn);
      for (let i = 0; i < 3; i++) o.m[i] = _v3[i] + (zc[i] + X.vor[i] - _v3[i]) * g;
      mischQ(qt, zq, glatt(k / kn / 0.9), o.q);
    } else {
      const g = glatt((k - kn) / (1 - kn));
      for (let i = 0; i < 3; i++) o.m[i] = zc[i] + X.vor[i] * (1 - g);
      for (let i = 0; i < 4; i++) o.q[i] = zq[i];
    }
    return o;
  }
  // natur-trupp: a prop with one screw at the top of a frame that goes up: its head goes with the frame, its foot slides out over the sill and
  // the ground to where the plan wants it
  function strebeVon(P, id, L) {
    const p = P.T.get(id).p[0],
      [fuss, kopf] = p.von[2] < p.bis[2] ? [p.von, p.bis] : [p.bis, p.von],
      e = P.lieg.get(L.teile.find(q => P.lieg.has(q))),
      dx = fuss[0] - kopf[0],
      dy = fuss[1] - kopf[1],
      h = Math.hypot(dx, dy) || 1;
    return {
      c: P.M.get(id).c,
      kopf,
      um: e.um,
      achse: e.achse,
      w: e.w,
      l: Math.hypot(h, fuss[2] - kopf[2]),
      n: [dx / h, dy / h],
      zf: fuss[2],
      g0: Math.atan2(fuss[2] - kopf[2], h), // how steep it stands in the end
      sill: [e.um[0], e.um[1], e.um[2] + 0.09],
    };
  }
  const _st = { m: [0, 0, 0], q: [0, 0, 0, 1], e: [0, 0, 0] };
  function strebeLage(S, k) {
    const s = Math.sin((S.w * (1 - k)) / 2),
      q = [S.achse[0] * s, S.achse[1] * s, S.achse[2] * s, Math.cos((S.w * (1 - k)) / 2)],
      e = dreheQ(q, [S.kopf[0] - S.um[0], S.kopf[1] - S.um[1], S.kopf[2] - S.um[2]], _st.e);
    for (let i = 0; i < 3; i++) e[i] += S.um[i];
    // down to the ground – or over the sill, if that is in the way
    const dh = clamp(e[2] - S.zf, -S.l * 0.99, S.l * 0.99);
    let g = -Math.asin(dh / S.l);
    const vs = (S.sill[0] - e[0]) * S.n[0] + (S.sill[1] - e[1]) * S.n[1] + 0.06;
    if (vs > 0.05) g = Math.max(g, Math.atan2(S.sill[2] - e[2], vs));
    // turned in its upright plane against how it stands in the end: about the level axis across it
    const w = g - S.g0,
      si = Math.sin(w / 2);
    _st.q[0] = S.n[1] * si;
    _st.q[1] = -S.n[0] * si;
    _st.q[2] = 0;
    _st.q[3] = Math.cos(w / 2);
    dreheQ(_st.q, [S.c[0] - S.kopf[0], S.c[1] - S.kopf[1], S.c[2] - S.kopf[2]], _st.m);
    for (let i = 0; i < 3; i++) _st.m[i] += e[i];
    return _st;
  }
  // natur-trupp: a long part by the heights z1, z2 of its two ends (1: the one that goes up first) and how far each is still beside its place
  // (s: 1 … 0, towards n) – the first end keeps its place, the other one slides along the ground as the beam goes up
  const _sr = { m: [0, 0, 0], q: [0, 0, 0, 1] };
  function anEnden(X, z1, z2, s1, s2, o) {
    const { e, eh, h, n } = X.schief,
      c = X.z.c,
      zq = X.z.q || EINS,
      dz = clamp((z1 - z2) / (2 * h), -0.95, 0.95),
      w = Math.sqrt(1 - dz * dz),
      g = (s1 - s2) / (2 * h),
      dx = eh[0] * w + n[0] * g,
      dy = eh[1] * w + n[1] * g,
      l = Math.hypot(dx, dy, dz),
      d = [dx / l, dy / l, dz / l];
    o.m[0] = c[0] + e[0] * h + n[0] * s1 - d[0] * h;
    o.m[1] = c[1] + e[1] * h + n[1] * s1 - d[1] * h;
    o.m[2] = z1 - d[2] * h;
    // the turn that brings its way along e into the way d
    const a = [e[1] * d[2] - e[2] * d[1], e[2] * d[0] - e[0] * d[2], e[0] * d[1] - e[1] * d[0], 1 + dot(e, d)],
      N = Math.hypot(a[0], a[1], a[2], a[3]) || 1;
    for (let i = 0; i < 4; i++) a[i] /= N;
    o.q[0] = a[3] * zq[0] + a[0] * zq[3] + a[1] * zq[2] - a[2] * zq[1];
    o.q[1] = a[3] * zq[1] - a[0] * zq[2] + a[1] * zq[3] + a[2] * zq[0];
    o.q[2] = a[3] * zq[2] + a[0] * zq[1] - a[1] * zq[0] + a[2] * zq[3];
    o.q[3] = a[3] * zq[3] - a[0] * zq[0] - a[1] * zq[1] - a[2] * zq[2];
    return o;
  }
  // both hands flat under the edge of a frame that goes up
  function schieben(o, R, t, k, teil) {
    schiebt(R, t, k, _sch);
    // (his right is −e when he looks towards the foot with the frame's direction e to his left …)
    const rx = Math.cos(o.az * RAD),
      ry = -Math.sin(o.az * RAD);
    for (const [z, s] of [
      [o.l, -0.24],
      [o.r, 0.24],
    ]) {
      z[0] = _sch.an[0] + rx * s;
      z[1] = _sch.an[1] + ry * s;
      z[2] = _sch.an[2];
    }
    o.hand = true;
    o.einhand = false;
    o.ding = SCHUB;
    SCHUB.id = teil;
    o.tut = k > 0.01 && k < 0.99 ? 'geh' : 'steh';
  }
  const SCHUB = { id: '', m: null, schub: true };
  // the hands of the person o on the part X at its pose p
  const KEINE = [];
  function haende(o, X, p) {
    if (X.art === 'schieb') {
      // both palms against it, at the height of the chest or its upper edge
      const fx = Math.sin(o.az * RAD),
        fy = Math.cos(o.az * RAD),
        v = halbIn(X.m, fx, fy),
        z = Math.min(X.m.box[5] - X.m.box[4] - 0.06, 1.02) + p.m[2] - (X.m.c[2] - X.m.box[4]);
      for (const [q, k] of [
        [o.l, -0.2],
        [o.r, 0.2],
      ]) {
        q[0] = p.m[0] - fx * v + fy * k;
        q[1] = p.m[1] - fy * v - fx * k;
        q[2] = z;
      }
      o.hand = true;
      o.einhand = false;
      o.ding = SCHUB;
      SCHUB.id = X.id;
      return;
    }
    // natur-trupp: at the end that goes up
    const E = p.ende ? X.m.l[0] / 2 - 0.16 : 0;
    if (E) {
      dreheQ(p.q, X.m.a[0], _v3);
      const nah = (p.m[0] - o.x) * _v3[0] + (p.m[1] - o.y) * _v3[1] < 0 ? 1 : -1;
      for (let i = 0; i < 3; i++) {
        o.l[i] = p.m[i] + _v3[i] * E * nah;
        o.r[i] = p.m[i] + _v3[i] * (E - 0.34) * nah;
      }
    }
    const G = E ? KEINE : griffe(X, o.rolle);
    for (const [k, z] of E
      ? KEINE
      : [
          [0, o.l],
          [1, o.r],
        ]) {
      const e = G[k],
        vz = X.vz || [1, 1, 1];
      for (let i = 0; i < 3; i++)
        _w3[i] = X.m.a[0][i] * e[0] * vz[0] + X.m.a[1][i] * e[1] * vz[1] + X.m.a[2][i] * e[2] * vz[2];
      dreheQ(p.q, _w3, _v3);
      z[0] = p.m[0] + _v3[0];
      z[1] = p.m[1] + _v3[1];
      z[2] = p.m[2] + _v3[2];
    }
    // left is left
    const rx = Math.cos(o.az * RAD),
      ry = -Math.sin(o.az * RAD);
    if ((o.l[0] - o.r[0]) * rx + (o.l[1] - o.r[1]) * ry > 0.02) {
      for (let i = 0; i < 3; i++) {
        const h = o.l[i];
        o.l[i] = o.r[i];
        o.r[i] = h;
      }
    }
    o.hand = true;
    o.einhand = !E && X.art === 'schulter';
  }
  function setzeAuf(o, m, q) {
    o.m[0] = m[0];
    o.m[1] = m[1];
    o.m[2] = m[2];
    o.q[0] = q[0];
    o.q[1] = q[1];
    o.q[2] = q[2];
    o.q[3] = q[3];
  }
  // where on this way (the segment q) the person a comes too near to b: from when to when, on which side he passes and how far he has to go
  // aside (natur-trupp: known in advance, so that he gives way a moment before and not in the last instant)
  const _va = neuerPerson(),
    _vb = neuerPerson(),
    NAH = 0.54;
  function vorbei(D, a, q, b) {
    const L = q.seite || (q.seite = []);
    if (L[b]) return L[b];
    const E = (L[b] = []);
    _va._d = _vb._d = null;
    let e = null;
    for (let t = q.a; t <= q.b; t += 0.12) {
      person(D, a, t, _va);
      person(D, b, t, _vb);
      const dx = _vb.x - _va.x,
        dy = _vb.y - _va.y,
        d = Math.hypot(dx, dy);
      if (d >= NAH) {
        if (e && t - e.b > 0.8) e = null;
        continue;
      }
      if (!e) E.push((e = { a: t, b: t, m: 0, s: 1, d: 9 }));
      e.b = t;
      // he is to the right of the way: on by the left; both on the same way: one left, one right of it
      const quer = dx * Math.cos(_va.az * RAD) - dy * Math.sin(_va.az * RAD),
        beide = _vb.tut === 'geh';
      e.m = Math.max(e.m, Math.min(0.5, (NAH - Math.abs(quer)) * (beide ? 0.58 : 1)));
      if (d >= e.d) continue;
      e.d = d;
      // (v25-sinn: aside of the way as it goes where they meet – not of the way one looks at the moment: who turns round with a lath jumped to the other side)
      e.rx = Math.cos(_va.az * RAD);
      e.ry = -Math.sin(_va.az * RAD);
      e.s =
        Math.abs(quer) < 0.12 && beide && Math.cos((_va.az - _vb.az) * RAD) > 0.3
          ? a < b
            ? 1
            : -1
          : quer > 0.02
            ? -1
            : 1;
    }
    return E;
  }
  // (natur-trupp: between five others one does not give way five times as far)
  function hoechstens(A, m) {
    const l = Math.hypot(A._x, A._y);
    if (l > m) {
      A._x *= m / l;
      A._y *= m / l;
    }
  }
  // waiting, a sign to the others included; and from when to when he does so (w0, w1; waz: how he stood at first), or is at this place whatever
  // he does there (o0, o1; hier: he has work here)
  const wartet = q => q.art === 'steh' || !!(q.g && q.g.geste);
  function bleibt(L, i) {
    const q = L[i];
    if (q.o1 == null) {
      const bis = (geht, d) => {
        let k = i;
        while (L[k + d] && geht(L[k + d])) k += d;
        return L[k];
      };
      const hier = e => e.art !== 'geh' && e.art !== 'richten';
      q.w0 = bis(wartet, -1).a;
      q.waz = bis(wartet, -1).az1;
      q.w1 = bis(wartet, 1).b;
      q.o0 = bis(hier, -1).a;
      q.o1 = bis(hier, 1).b;
      q.hier = L.some(e => e.a >= q.o0 && e.b <= q.o1 && hier(e) && !wartet(e));
    }
    return q;
  }
  // where the people are at t (S.leute), nobody inside somebody else
  function leuteStand(D, t, S) {
    for (let w = 0; w < S.leute.length; w++) person(D, w, t, S.leute[w]);
    // nobody walks through somebody else: who walks passes on the free side, softly, and is back on his way at its ends
    for (let a = 0; a < S.leute.length; a++) {
      const A = S.leute[a];
      A._x = A._y = 0;
      if (wartet(A.seg)) {
        // who waits where somebody else is at work stands a step aside, and is back when it is his turn: first away from where the other one
        // belongs – that way stays the same all the time –, then from where he stands by now
        const qa = bleibt(D.leute[a], A._i);
        for (let r = 0; r < 3; r++)
          for (let b = 0; b < S.leute.length; b++) {
            const B = S.leute[b];
            if (a === b || B.tut === 'geh' || (A.trag && B.trag && A.trag[0] === B.trag[0])) continue;
            // (both only wait at the moment: he makes room who has nothing to do here)
            const qb = bleibt(D.leute[b], B._i);
            if (wartet(B.seg) && (qa.hier !== qb.hier ? qa.hier : b > a)) continue;
            const fest = !r && B.tut !== 'richten',
              dx = fest ? A.seg.x - B.seg.x : A.x + A._x - B.x - (b < a ? B._x : 0),
              dy = fest ? A.seg.y - B.seg.y : A.y + A._y - B.y - (b < a ? B._y : 0),
              d = Math.hypot(dx, dy);
            if (d >= 0.6) continue;
            const k =
                (0.6 - d) *
                glatt(Math.min(t - qa.w0, qa.w1 - t, t - qb.o0, qb.o1 - t) / 0.8) *
                (fest ? 1 : Math.min(1, d / 0.2)),
              w = d > 0.05 ? Math.atan2(dx, dy) : (qa.waz + 90) * RAD;
            A._x += Math.sin(w) * k;
            A._y += Math.cos(w) * k;
          }
        hoechstens(A, 0.6);
        continue;
      }
      if (A.tut !== 'geh') continue;
      const e = glatt(Math.min(t - A.seg.a, A.seg.b - t) / 0.55);
      for (let b = 0; b < S.leute.length; b++) {
        const B = S.leute[b];
        if (a === b || (A.trag && B.trag && A.trag[0] === B.trag[0])) continue;
        for (const q of vorbei(D, a, A.seg, b)) {
          if (t < q.a - 0.9 || t > q.b + 0.9) continue;
          const k = glatt((t - q.a + 0.9) / 0.9) * glatt((q.b + 0.9 - t) / 0.9) * e * q.m * q.s;
          A._x += q.rx * k;
          A._y += q.ry * k;
        }
      }
      hoechstens(A, 0.5);
    }
    // (who carry something together step aside together)
    for (const A of S.leute) {
      const L = A.trag && A.trag.length && A.trag[0].leute;
      if (!L || L.length < 2 || A !== S.leute[L[0]]) continue;
      const B = S.leute[L[1]];
      if (!B.trag || B.trag[0] !== A.trag[0]) continue;
      A._x += B._x;
      A._y += B._y;
      hoechstens(A, 0.5);
      B._x = A._x;
      B._y = A._y;
    }
    for (const A of S.leute) {
      A.x += A._x;
      A.y += A._y;
    }
  }
  function stand(P, D, t, S) {
    leuteStand(D, t, S);
    for (let k = 0; k < S.karren.length; k++) karreJetzt(D, S, k, t);
    for (const [id, L] of D.teile) {
      let o = S.teile.get(id);
      if (!o) S.teile.set(id, (o = { id, m: [0, 0, 0], q: [0, 0, 0, 1], s: 1, da: true, bei: -1, art: '', ende: 0 }));
      o.ende = 0;
      teilPose(P, D, S, id, L, t, o);
      o.bei = -1;
    }
    // the hands of who carries
    for (const o of S.leute) {
      o.hand = false;
      o.ding = null;
      if (o.seg && o.seg.art === 'richten') {
        schieben(o, o.seg.R, o.seg.t, hub((t - o.seg.a) / (o.seg.b - o.seg.a), o.seg.zwei), o.seg.teil);
        continue;
      }
      if (o.seg && o.seg.karre != null) {
        // both hands at the handles of the wheelbarrow
        const fx = Math.sin(o.az * RAD),
          fy = Math.cos(o.az * RAD);
        for (const [z, r] of [
          [o.l, -0.27],
          [o.r, 0.27],
        ]) {
          // echt-bauen hand: on the shafts as they stand, a hand's breadth from their ends
          const hub = S.karren[o.seg.karre] ? S.karren[o.seg.karre].hub || 0 : 0;
          z[0] = o.x + fx * (0.26 + 0.5 * hub) + fy * r;
          z[1] = o.y + fy * (0.26 + 0.5 * hub) - fx * r;
          z[2] = o.z + 0.64 + 1.21 * hub;
        }
        o.hand = true;
        o.einhand = false;
        o.ding = 'karre';
        continue;
      }
      if (!o.trag || !o.trag.length) continue;
      const X = o.setzt || o.trag[0],
        p = S.teile.get(X.id);
      if (!p || (X.art === 'karre' && (!o.setzt || Math.hypot(p.m[0] - o.x, p.m[1] - o.y) > 1.15))) continue;
      o.ding = X;
      // natur-trupp: what he keeps with him while he sets one of them – it goes down (or up a platform) with his shoulder and his arm
      if (o.setzt && X.leute.length === 1)
        for (const Y of o.trag) {
          const q = Y !== X && S.teile.get(Y.id);
          if (q) ((q.bei = S.leute.indexOf(o)), (q.art = Y.art));
        }
      if (o.tut === 'griff' && o.g.art === 'holen' && o.t < (o.g.b - o.g.a) * 0.3) continue;
      haende(o, X, p);
    }
    // what one looks at, what is said
    S.text = null;
    for (const x of D.texte) if (t >= x.a && t < x.b + 1.2 && (!S.text || x.a >= S.text.a)) S.text = x;
    let f = null;
    for (const x of D.fokus) if (t >= x.a && t < x.b) f = x;
    if (f) for (let i = 0; i < 3; i++) S.fokus[i] = f.p[i];
    return S;
  }
  // ---------------- natur-trupp: a step aside in good time ----------------
  // A beam on somebody's shoulder is longer than he is, and three want to pass at the same corner. The step is walked through once, a tenth of
  // a second after the other: who walks or waits sees half a second ahead, gives way to who works and to what is carried – no faster than one
  // steps aside, on the side he is on – and is back on his way before his next handle. → { weiter(ms): goes on for about so long, true when it
  // is through }; the steps aside: D.vers[w] = [dx, dy, …] every VDT seconds (person() puts them on top)
  const VDT = 0.1,
    WEITEST = 0.9, // m aside at most
    SCHRITT = 0.95, // m/s
    VORAUS = [0, 0.45, 0.9], // s ahead one looks
    ABSTAND_TEIL = 0.29; // from the middle of a body to what is carried
  function entzerrer(P, D) {
    const L = P.da,
      n = Math.ceil(D.T / VDT) + 2;
    if (L.length < 2 || n < 8) return { weiter: () => true };
    const S = neuerStand(),
      V = (D.vers = []),
      Z = L.map(w => {
        V[w] = new Float32Array(2 * n);
        const fest = D.leute[w].filter(q => q.g || q.art === 'richten').map(q => [q.a, q.b]);
        fest.push([D.T, 1e9]);
        return { w, x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, fest, k: 0, fr: false, S: new Map(), q: neuerPerson() };
      }),
      von = new Map(Z.map(z => [z.w, z])),
      crew = o =>
        o.trag && o.trag.length && !gelegt(o) && o.seg.karre == null && o.trag[0].art !== 'karre'
          ? o.trag[0].leute
          : null,
      c3 = [0, 0, 0],
      v3 = [0, 0, 0];
    // away along [nx, ny] by m metres: of all that push to one side the strongest counts
    const schub = (z, nx, ny, m) => {
      const da = z.px * nx + z.py * ny;
      if (da >= m) return;
      z.px += nx * (m - Math.max(0, da));
      z.py += ny * (m - Math.max(0, da));
    };
    const weiche = (A, B, nx, ny, m) => {
      const fa = A.every(w => von.get(w).fr),
        fb = B.every(w => von.get(w).fr);
      if (!(m > 0) || (!fa && !fb)) return;
      const k = fa && fb ? 0.55 : 1;
      if (fa) for (const w of A) schub(von.get(w), nx, ny, m * k);
      if (fb) for (const w of B) schub(von.get(w), -nx, -ny, m * k);
    };
    // the side on which a passes what key stands for: as it was a moment ago, else as it is now
    const seite = (z, key, i, q) => {
      const e = z.S.get(key);
      if (e && i - e.i < 6) {
        e.i = i;
        return e.s;
      }
      const s = q < 0 ? -1 : 1;
      z.S.set(key, { i, s });
      return s;
    };
    function schau(i, voraus) {
      const t = Math.min(D.T, i * VDT + voraus);
      leuteStand(D, t, S);
      // what is carried, against everybody else
      for (const w of L) {
        const o = S.leute[w],
          c = crew(o);
        if (!c || c[0] !== w || (o.g && o.g.art === 'holen' && o.t < (o.g.b - o.g.a) * 0.5)) continue;
        const X = o.trag[0],
          C = mannschaftJetzt(S, X);
        trageLage(X, C, c3);
        dreheQ(trageQ(X, C.f), X.m.a[0], v3);
        const lh = Math.hypot(v3[0], v3[1]),
          l = (X.m.l[0] / 2) * lh;
        if (l < 0.3) continue;
        const ex = v3[0] / lh,
          ey = v3[1] / lh,
          breit = Math.min(0.22, (X.m.l[1] * (X.n > 1 ? 2 : 1)) / 2);
        for (const a of L) {
          if (c.includes(a)) continue;
          const A = S.leute[a],
            dx = A.x - c3[0],
            dy = A.y - c3[1],
            u = dx * ex + dy * ey;
          if (Math.abs(u) > l + 0.2) continue;
          const z = c3[2] + (v3[2] / lh) * u - A.z;
          if (z < 0.3 || z > A.h + 0.05) continue;
          const q = dy * ex - dx * ey,
            s = seite(von.get(a), 100 + w, i, q),
            m = ABSTAND_TEIL + breit - q * s;
          // (it has swung right over him already: he goes the short way)
          if (m > 0.75) von.get(a).S.delete(100 + w);
          else if (m > 0) weiche([a], c, -ey * s, ex * s, m);
        }
      }
    }
    let i = 0;
    function takt() {
      const t = i * VDT;
      for (const z of Z) {
        while (z.k < z.fest.length - 1 && t >= z.fest[z.k][1]) z.k++;
        z.fr = t < z.fest[z.k][0] - 0.05;
        z.px = z.py = 0;
      }
      // (person() finds the steps so far at t, and those of now for the look ahead)
      for (const z of Z)
        for (let j = i; j < Math.min(n, i + 8); j++) {
          V[z.w][2 * j] = z.x;
          V[z.w][2 * j + 1] = z.y;
        }
      for (const v of VORAUS) schau(i, v);
      for (const z of Z) {
        // the crew of a part: one step aside for both
        let ux = 0,
          uy = 0;
        const p = Math.hypot(z.px, z.py);
        if (z.fr && p > 0.01) {
          const v = Math.min(SCHRITT, p / 0.3);
          ux = (z.px / p) * v;
          uy = (z.py / p) * v;
        } else {
          // back to his way, unhurried
          const l = Math.hypot(z.x, z.y);
          if (l > 0.004) {
            const v = Math.min(0.55, l / 0.6);
            ux = (-z.x / l) * v;
            uy = (-z.y / l) * v;
          }
        }
        z.vx += (ux - z.vx) * 0.45;
        z.vy += (uy - z.vy) * 0.45;
      }
      for (const z of Z) {
        const o = S.leute[z.w],
          c = crew(o);
        if (c && c.length > 1 && c[0] === z.w) {
          const y = von.get(c[1]);
          if (y) z.vx = y.vx = (z.vx + y.vx) / 2;
          if (y) z.vy = y.vy = (z.vy + y.vy) / 2;
        }
      }
      for (const z of Z) {
        let x = z.x + z.vx * VDT,
          y = z.y + z.vy * VDT;
        // in time for the next handle, never further than one steps
        const m = Math.min(WEITEST, SCHRITT * Math.max(0, z.fest[z.k][0] - t - VDT * 1.5)),
          l = Math.hypot(x, y);
        if (l > m) {
          x *= m / l;
          y *= m / l;
        }
        // not into what stands
        if (x || y) {
          const al = V[z.w];
          V[z.w] = null;
          const q = person(D, z.w, t + VDT, z.q);
          V[z.w] = al;
          if (freiBei(D.F, q.x, q.y) && !freiBei(D.F, q.x + x, q.y + y)) {
            if (freiBei(D.F, q.x + z.x, q.y + z.y) && Math.hypot(z.x, z.y) <= m) {
              x = z.x;
              y = z.y;
            } else {
              x *= 0.75;
              y *= 0.75;
            }
          }
        }
        z.vx = (x - z.x) / VDT;
        z.vy = (y - z.y) / VDT;
        z.x = x;
        z.y = y;
      }
    }
    const uhr = () => (typeof performance !== 'undefined' ? performance.now() : 0);
    return {
      weiter(ms = 1e9) {
        const bis = uhr() + ms;
        while (i < n) {
          for (let k = 0; k < 6 && i < n; k++, i++) takt();
          if (uhr() > bis && i < n) return false;
        }
        for (const w of L) for (const q of D.leute[w]) q.seite = null;
        return true;
      },
    };
  }
  // where the people will be at t and what is said then: the camera looks a moment ahead
  function vorschau(D, t, S) {
    for (let w = 0; w < S.leute.length; w++) person(D, w, t, S.leute[w]);
    S.text = null;
    for (const x of D.texte) if (t >= x.a && t < x.b + 1.2 && (!S.text || x.a >= S.text.a)) S.text = x;
    return S;
  }
  // ---------------------------------------------------------------- where one looks from ----------------------------------------------------------------
  // is the sight line a → b free of the bodies K: boxes [x0, x1, y0, y1, z0, z1], or crowns – the ellipsoid in such a box (a seventh entry)
  function freieSicht(a, b, K) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (const c of K) {
      if (c[6]) {
        let A = 0,
          B = 0,
          C = -1;
        for (let k = 0; k < 3; k++) {
          const r = (c[2 * k + 1] - c[2 * k]) / 2 || 0.01,
            u = (a[k] - (c[2 * k] + c[2 * k + 1]) / 2) / r,
            v = d[k] / r;
          A += v * v;
          B += u * v;
          C += u * u;
        }
        if (C <= 0) return false;
        const D = B * B - A * C;
        if (D <= 0) continue;
        const t = (-B - Math.sqrt(D)) / A;
        if (t > 0 && t < 0.97) return false;
        continue;
      }
      let t0 = 0,
        t1 = 0.97;
      for (let k = 0; k < 3 && t0 <= t1; k++) {
        const lo = c[2 * k],
          hi = c[2 * k + 1];
        if (Math.abs(d[k]) < 1e-9) {
          if (a[k] < lo || a[k] > hi) t1 = -1;
          continue;
        }
        let ta = (lo - a[k]) / d[k],
          tb = (hi - a[k]) / d[k];
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta);
        t1 = Math.min(t1, tb);
      }
      if (t0 <= t1) return false;
    }
    return true;
  }
  // is the place p inside one of them, or closer than rand to it
  const steckt = (p, K, rand = 0) =>
    K.some(c => {
      if (!c[6]) return [0, 1, 2].every(k => p[k] > c[2 * k] - rand && p[k] < c[2 * k + 1] + rand);
      let s = 0;
      for (let k = 0; k < 3; k++)
        s += ((p[k] - (c[2 * k] + c[2 * k + 1]) / 2) / ((c[2 * k + 1] - c[2 * k]) / 2 + rand)) ** 2;
      return s < 1;
    });
  // Where somebody who builds along begins: on free ground, near what is to be done first (bei), looking at the building – and with room for the
  // camera behind his back: hinten metres behind him at the height hoch nothing stands, the building is to be seen past him → { x, y, az }
  function startplatz(P, F, hind, bei, o = {}) {
    const hinten = o.hinten || 3.7,
      hoch = o.hoch || 2.05,
      B = P.bau,
      m = [(B[0] + B[1]) / 2, (B[2] + B[3]) / 2],
      ziel = [m[0], m[1], Math.min(1.3, P.hoch * 0.6)],
      ecke = Math.hypot(B[1] - B[0], B[3] - B[2]) / 2;
    let best = null;
    for (let r = ecke + 0.9; r < ecke + 6.5; r += 0.45)
      for (let w = 0; w < 360; w += 10) {
        const s = Math.sin(w * RAD),
          c = Math.cos(w * RAD),
          x = m[0] + s * r,
          y = m[1] + c * r;
        if (
          !freiBei(F, x, y) ||
          [0, 90, 180, 270].some(v => !freiBei(F, x + Math.sin(v * RAD) * 0.4, y + Math.cos(v * RAD) * 0.4))
        )
          continue;
        const kopf = [x, y, 1.6];
        // the camera behind him, and half way to it
        let n = 0;
        for (const k of [1, 0.6]) {
          const K = [x + s * hinten * k, y + c * hinten * k, 1.6 + (hoch - 1.6) * k];
          if (steckt(K, hind, 0.45) || !freieSicht(K, kopf, hind)) n += 3;
          else if (!freieSicht(K, ziel, hind)) n += 1.5;
        }
        if (!freieSicht(kopf, ziel, hind)) n += 2;
        // from in front or aslant, not far from the building nor from the first thing to do
        const v =
          n * 10 + Math.hypot(x - bei[0], y - bei[1]) * 0.22 + (r - ecke) * 0.12 + (c < 0.2 ? 1.1 : c < 0.6 ? 0.25 : 0);
        if (!best || v < best.v - 1e-9) best = { v, x, y, az: azVon(m[0] - x, m[1] - y), frei: n === 0 };
      }
    return best || { ...P.heim[P.da[0]], frei: false };
  }
  // v45-aufbau: beside somebody who goes a long way: from where most of the way lies free, across it rather than from behind
  // V65: … and in the hall that is being furnished not through its rafters: o.holz: their boxes, o.r: so far off the camera is. From higher up where it has to be, else as before
  const breiter = (K, r) => K.map(c => [c[0] - r, c[1] + r, c[2] - r, c[3] + r, c[4] - r, c[5] + r]);
  function entlang(H, hind, laub, steht, o) {
    const holz = breiter(o.holz || [], 0.35),
      weit = holz.length ? o.r || 8 : 8;
    const l = Math.hypot(H.nach[0] - H.von[0], H.nach[1] - H.von[1]),
      n = Math.max(3, Math.round(l / 2.5)),
      L = Array.from({ length: n + 1 }, (_, i) => [0, 1].map(k => H.von[k] + ((H.nach[k] - H.von[k]) * i) / n).concat(1)), // prettier-ignore
      weg = azVon(H.nach[0] - H.von[0], H.nach[1] - H.von[1]),
      gross = laub.filter(c => c[5] - c[4] > 4),
      az0 = o.az ?? 28;
    let best = null;
    for (const el of holz.length ? [17, 23, 30, 12, 36, 43, 50] : [17, 23, 30, 12])
      for (let da = 0; da < 360; da += 15) {
        const az = az0 + (da > 180 ? da - 360 : da),
          e = el * RAD;
        let f = 0,
          g = 0,
          drin = 0,
          quer = 0,
          vor = null;
        for (const q of L) {
          const K = [
            q[0] + Math.sin(az * RAD) * Math.cos(e) * weit,
            q[1] + Math.cos(az * RAD) * Math.cos(e) * weit,
            q[2] + Math.sin(e) * weit,
          ];
          if (holz.length && (steckt(K, holz) || (vor && !freieSicht(vor, K, holz)))) quer++;
          vor = K;
          // (nor among the boughs of a big tree: leaves are left out, wood is not)
          if (steckt(K, hind, 0.8) || steckt(K, gross, -0.4)) drin++;
          else if (freieSicht(K, q, hind) && freieSicht(K, q, steht)) f++;
          if (laub.length && !freieSicht(K, q, laub)) g++;
        }
        const w =
          (f - 0.6 * drin - 0.1 * g) / L.length -
          0.22 * Math.cos((az - weg) * RAD) ** 2 -
          // … and from the side they come from: that is where a door is
          0.15 * Math.cos((az - weg) * RAD) -
          Math.abs(dreh(az0, az)) * 0.0008 -
          (el > 26 ? 0.06 : 0) -
          (el > 33 ? (el - 30) * 0.006 : 0) -
          (quer ? 0.35 + (0.4 * quer) / L.length : 0) -
          (el < 14 ? 0.05 : 0);
        if (!best || w > best.w + 1e-9) best = { w, az, el, frei: f / L.length };
      }
    return { az: best.az, el: best.el, frei: best.frei, max: 10 * (o.weit || 1), c: [0, 1].map(k => (H.von[k] + H.nach[k]) / 2).concat(1) }; // prettier-ignore
  }
  // The side one watches a step from: where the work of this step is seen best. o: { az: where the camera is now (compass from what it
  // looks at), fov: the narrower opening angle of the free picture (degrees), hind: boxes of the world around } → { az, el }
  function blick(P, D, o = {}) {
    // (v45-aufbau: one sees through crowns – the film leaves out what hangs before the work –, but a free view is nicer)
    const hind = (o.hind || []).filter(c => !c[6]),
      laub = (o.hind || []).filter(c => c[6]),
      steht = [];
    for (const T of P.W.teile) {
      // v45-aufbau: a wall that still stands where it will be taken from hides what is behind it as well
      if (T.wo && T.wo.haus && P.gesetzt.get(T.id) >= D.i) {
        const b = woKasten(P, T.id),
          w = [b[1] - b[0], b[3] - b[2], b[5] - b[4]].sort((a, c) => c - a);
        if (w[0] > 0.5 && w[1] > 0.13) steht.push(b);
        continue;
      }
      const m = masseJetzt(P, T.id, D.i);
      if (!stehtVor(P, T.id, D.i) || T.hilf || T.fest || m.lager === 'glas') continue; // (echt-bauen umbau: fest – there to lean on, not drawn)
      // only what hides something: walls, roofs, boarding – no single sticks
      const w = [m.box[1] - m.box[0], m.box[3] - m.box[2], m.box[5] - m.box[4]].sort((a, b) => b - a);
      if (w[0] > 0.5 && w[1] > 0.13) steht.push(m.box);
    }
    if (D.held) return entlang(D.held, hind, laub, steht, o);
    const Q = [];
    for (const g of D.griffe) {
      if (g.neben) continue; // natur-trupp
      if (g.art === 'holen' && !(D.teile.get(g.teil) || []).some(q => q.art === 'fort')) continue;
      const s = D.leute[g.wer].find(q => q.g === g),
        z = s ? hoehe(D.F, s.x, s.y) : 0;
      Q.push([g.an[0], g.an[1], g.an[2]]);
      if (s) Q.push([s.x, s.y, z + LEUTE[g.wer].h * 0.95], [s.x, s.y, z + 0.9]);
    }
    for (const id of D.teile.keys()) {
      const m = masseJetzt(P, id, D.i);
      Q.push(m.c);
    }
    if (Q.length < 2) {
      for (const x of [P.bau[0], P.bau[1]])
        for (const y of [P.bau[2], P.bau[3]]) for (const z of [0.1, P.hoch]) Q.push([x, y, z]);
      for (const w of P.da) Q.push([D.ende.leute[w].x, D.ende.leute[w].y, 1.7]);
    }
    // who only stands there does not stand in the picture's foreground
    const zuschauer = D.leute
      .filter(l => !l.some(q => q.art === 'griff' || q.art === 'richten'))
      .map(l => l[l.length - 1])
      .filter(Boolean)
      .map(q => [q.x1 - 0.3, q.x1 + 0.3, q.y1 - 0.3, q.y1 + 0.3, 0, 1.75]);
    // many like ones: every third is enough
    const L = Q.length > 40 ? Q.filter((q, k) => k % Math.ceil(Q.length / 40) === 0) : Q,
      b = kasten(L),
      c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, clamp((b[4] + b[5]) / 2, 0.5, 6)],
      tief = b[5] < 0.75,
      az0 = o.az ?? 28,
      weit = o.weit || 1;
    let best = null;
    for (const el of tief ? [27, 34, 20, 13] : b[4] > 1.7 ? [22, 30, 15, 38, 9] : [17, 24, 31, 10])
      for (let da = 0; da < 360; da += 15) {
        const az = az0 + (da > 180 ? da - 360 : da),
          e = el * RAD;
        // from far away if that is free, else from nearer: in front of the crown, not in it and not behind it
        for (const [r1, max, ab] of [
          [10.5, 13, 0],
          [8, 8.5, 0.05],
          [6, 6.5, 0.13],
        ]) {
          const r = r1 * weit;
          const K = [
              c[0] + Math.sin(az * RAD) * Math.cos(e) * r,
              c[1] + Math.cos(az * RAD) * Math.cos(e) * r,
              c[2] + Math.sin(e) * r,
            ],
            drin = steckt(K, hind, 0.8);
          let f = 0,
            g = 0;
          for (const q of L) {
            const vor = [q[0] + (K[0] - q[0]) * 0.05, q[1] + (K[1] - q[1]) * 0.05, q[2] + (K[2] - q[2]) * 0.05];
            if (freieSicht(K, vor, hind) && freieSicht(K, vor, steht)) f++;
            if (laub.length && !freieSicht(K, vor, laub)) g++;
          }
          f /= L.length;
          const w =
            f -
            ab -
            (g / L.length) * 0.16 -
            (steckt(K, laub, -0.4) ? 0.5 : 0) -
            (zuschauer.length && !freieSicht(K, [c[0], c[1], Math.min(c[2], 1.2)], zuschauer) ? 0.12 : 0) -
            Math.abs(dreh(az0, az)) * 0.0013 -
            (el > 32 ? 0.08 : 0) -
            (el < 12 ? 0.05 : 0) -
            (drin ? 2 : 0);
          if (!best || w > best.w + 1e-9) best = { w, az, el, frei: f, max };
          if (f > 0.97 && !drin && !g) break;
        }
      }
    return { az: best.az, el: best.el, frei: best.frei, max: best.max * weit, c };
  }
  // what the camera looks at in this moment, into o: [x, y, z, distance] – it goes along with those who carry and work and keeps the place they
  // work at in the picture. sin: the sine of half the free picture's opening angle
  function rahmen(P, D, S, sin, c, o, weit = 1) {
    if (D.held) {
      const h = S.leute[D.held.w],
        an = h.tut === 'griff' && h.seg && h.seg.g ? h.seg.g.an : null;
      o[0] = an ? (h.x + an[0]) / 2 : h.x;
      o[1] = an ? (h.y + an[1]) / 2 : h.y;
      o[2] = 1.05;
      o[3] = clamp((2.5 / sin) * 1.02 + 0.6, 6, 10 * weit);
      return o;
    }
    const wer = S.text && S.text.leute;
    let n = 0.9,
      x = c[0] * n,
      y = c[1] * n,
      z = Math.min(c[2], 2) * n;
    const L = S.leute;
    for (const q of L) {
      let w =
        q.tut === 'steh'
          ? q.trag && q.trag.length
            ? 0.8
            : 0
          : q.tut === 'griff'
            ? q.seg && q.seg.neben
              ? 0.12
              : 1.2
            : q.trag && q.trag.length
              ? 1
              : 0.25;
      if (wer && wer.includes(L.indexOf(q))) w = Math.max(w, 1);
      // (v45-aufbau: who comes from the gate with empty hands does not pull the camera away from the work)
      if (!(q.trag && q.trag.length) && q.tut !== 'griff') w *= clamp(1.6 - Math.hypot(q.x - c[0], q.y - c[1]) / 11, 0, 1); // prettier-ignore
      q._w = w;
      n += w;
      x += q.x * w;
      y += q.y * w;
      z += 0.95 * w;
    }
    o[0] = x / n;
    o[1] = y / n;
    o[2] = z / n;
    let ro = Math.hypot(c[0] - o[0], c[1] - o[1]) * 0.8 + 0.8;
    for (const q of L) if (q._w > 0.5) ro = Math.max(ro, Math.hypot(q.x - o[0], q.y - o[1]) + 0.75);
    if (D.s === SCHLUSS) ro = Math.max(ro, Math.hypot(P.bau[1] - P.bau[0], P.bau[3] - P.bau[2]) * 0.62);
    // (a tall narrow picture: the whole building across it, from farther away)
    if (weit > 1.15) ro = Math.max(ro, Math.hypot(P.bau[1] - P.bau[0], P.bau[3] - P.bau[2]) * 0.5);
    o[3] = clamp((ro / sin) * 1.02 + 0.6, 6, 13 * weit);
    return o;
  }
  // ---------------------------------------------------------------- the same step for somebody who builds along ----------------------------------------------------------------
  // What to do in step i, one thing after the other:
  //   { art: 'teil', ids: [what one carries at once], zwei }            fetch it, set each at its place
  //   { art: 'griff', g, an, teil, zeigt, mit: [what the others do] }   go there and do it
  //   { art: 'guss', ids, g }                                           dig, fill, pour: it grows under one's hands
  //   { art: 'nimm', ids }                                              take helping parts away
  // and still: { zeige, tilge } – what comes and goes with the work
  function aufgaben(P, i) {
    const s = P.W.schritte[i],
      { E, zeige, tilge } = posten(P, s),
      O = [],
      M = id => P.M.get(id);
    for (const e of E) {
      const v = O[O.length - 1];
      if (e.art === 'teil' && M(e.id).lager === 'schuett') {
        const g = e.guss || (e.vorlage && e.vorlage.guss) || { art: 'schaufeln' };
        if (v && v.art === 'guss' && v.ids.length < 3 && gleichartig(P, v.ids[0], e.id)) v.ids.push(e.id);
        else O.push({ art: 'guss', ids: [e.id], g });
      } else if (e.art === 'teil') {
        const m = M(e.id),
          a = v && v.art === 'teil' ? M(v.ids[0]) : null,
          zwei = P.da.length > 1 && brauchtZwei(m) && !(m.lager === 'stein' && P.karren.length),
          kg = v && v.art === 'teil' ? v.ids.reduce((q, id) => q + M(id).kg, 0) + m.kg : 0;
        // the first of its kind alone, then as many as one can carry
        if (
          a &&
          v.viele &&
          gleichartig(P, v.ids[0], e.id) &&
          v.zwei === zwei &&
          v.ids.length < 6 &&
          kg < (zwei ? 60 : 30)
        )
          v.ids.push(e.id);
        else
          O.push({
            art: 'teil',
            ids: [e.id],
            zwei,
            viele: O.some(q => q.art === 'teil' && gleichartig(P, q.ids[0], e.id)),
          });
      } else if (e.art === 'griff') {
        if (v && v.art === 'griff' && v.zeit === e.zeit) v.mit.push(e);
        else
          O.push({
            art: 'griff',
            g: e.g,
            zeit: e.zeit,
            teil: e.nach || null,
            zeigt: e.zeigt || null,
            bock: !!e.vor,
            mit: [],
          });
      } else if (e.art === 'nimm') {
        if (v && v.art === 'nimm') v.ids.push(e.id);
        else O.push({ art: 'nimm', ids: [e.id], g: e.g });
      }
    }
    return { O, zeige, tilge };
  }
  // ---------------------------------------------------------------- a plan where there is none ----------------------------------------------------------------
  // A building without a WERKPLAN of its own (GBWERK not there, a type it does not know): its parts by building phase, the like ones in one
  // step – so that everything planned can be watched. B: what GBBAU.build returns
  const PHASEN = ['', 'Fundament', 'Boden', 'Gerüst', 'Dachstuhl', 'Dach', 'Fassade', 'Anbau', 'Einrichtung'];
  const DING = {
    beton: ['Fundament', 'setzen', 'wasserwaage', 'Alle Fundamente liegen auf einer Höhe.'],
    platte: ['Platte', 'legen', 'klopfen', 'Die Platte wackelt nicht.'],
    holz: ['Balken', 'legen', 'schrauben', 'Das Holz sitzt bündig und im Winkel.'],
    boden: ['Diele', 'legen', 'schrauben', 'Die Fugen laufen gleichmäßig.'],
    trim: ['Leiste', 'setzen', 'schrauben', 'Die Kanten schließen bündig.'],
    fassV: ['Brett', 'setzen', 'schrauben', 'Die Bretter stehen senkrecht.'],
    fassH: ['Brett', 'setzen', 'schrauben', 'Die Bretter liegen waagerecht.'],
    schal: ['Schalung', 'setzen', 'haemmern', 'Kein Brett federt.'],
    glas: ['Scheibe', 'setzen', 'schrauben', 'Die Scheibe liegt ohne Spannung im Falz.'],
    zink: ['Blech', 'setzen', 'schrauben', 'Das Blech liegt überall an.'],
    kies: ['Kies', 'setzen', 'schaufeln', 'Der Kies liegt eben.'],
    erde: ['Erde', 'setzen', 'schaufeln', 'Die Erde ist locker und eben.'],
  };
  function notplan(B) {
    const teile = [],
      schritte = [],
      cx = 0,
      phs = [...new Set(B.parts.map(p => p.ph || 1))].sort((a, b) => a - b);
    let n = 0;
    for (const ph of phs) {
      const G = new Map();
      for (const p of B.parts) {
        if ((p.ph || 1) !== ph) continue;
        const T = { id: 't' + ++n, name: '', p: [p], m: p.m },
          m = masse(T),
          k = [
            p.m,
            ...m.l.map((v, i) => Math.round(v * (i ? 25 : 5))),
            m.a[0].map(v => Math.round(Math.abs(v))).join(''),
          ].join('|');
        T.masse = m;
        if (!G.has(k)) G.set(k, []);
        G.get(k).push(T);
      }
      const L = [...G.values()].map(v => ({ v, z: Math.min(...v.map(T => T.masse.box[4])) })).sort((a, b) => a.z - b.z);
      for (const { v } of L)
        for (let i = 0; i < v.length; i += 24) {
          const T = v.slice(i, i + 24).sort((a, b) => a.masse.c[0] - b.masse.c[0] || a.masse.c[1] - b.masse.c[1]),
            D = DING[T[0].m] ||
              DING[T[0].m.replace(/^dach_.*/, 'schal')] || ['Teil', 'setzen', 'schauen', 'Es steht fest.'],
            m = T[0].masse,
            aussen = norm2(m.c[0] - cx || 0.01, m.c[1] || 0.01),
            zwei = brauchtZwei(m);
          for (const t of T) {
            t.name = D[0];
            t.kg = t.masse.kg;
            t.lager = t.masse.lager;
            delete t.masse;
            teile.push(t);
          }
          schritte.push({
            id: 's' + (schritte.length + 1),
            nr: schritte.length + 1,
            phase: PHASEN[ph] || 'Bau',
            titel: D[0] + (T.length > 1 ? ' (' + T.length + ' Stück) ' : ' ') + (D[1] === 'legen' ? 'legen' : 'setzen'),
            was:
              T.length > 1
                ? 'Eines nach dem anderen an seinen Platz bringen und festmachen.'
                : 'An seinen Platz bringen und festmachen.',
            achten: D[3],
            fehler: '',
            sicher: '',
            werkzeug: [],
            material: [],
            leute: zwei ? 3 : 2,
            minuten: 10 + T.length * 3,
            warten: 0,
            setzt: T.map(t => t.id),
            nimmt: [],
            griffe: [
              { wer: 1, art: D[1], an: m.c, n: aussen, teil: T[0].id, mit: zwei ? 3 : null, dauer: 3, zeit: 0 },
              {
                wer: 0,
                art: D[2],
                an: [m.c[0] + (m.a[0][0] * m.l[0]) / 3, m.c[1] + (m.a[0][1] * m.l[0]) / 3, m.box[5]],
                n: aussen,
                teil: T[0].id,
                mit: null,
                dauer: 3,
                zeit: 1,
              },
            ],
          });
        }
    }
    return {
      v: 1,
      typ: (B.facts && B.facts.kind) || '',
      name: (B.facts && B.facts.name) || 'Bau',
      annahmen: [],
      teile,
      schritte,
      not: true,
    };
  }
  return {
    GUSS,
    VERB,
    ABSTAND,
    posten,
    griffeVon,
    aufgaben,
    wendeNah,
    haende,
    schieben,
    schiebt,
    hub,
    HOCH,
    vorzeichen,
    buendel,
    gleichartig,
    DAUER,
    drehbuch,
    entzerrer,
    natur,
    raffer,
    neuerStand,
    stand,
    vorschau,
    person,
    brauchtZwei,
    tragart,
    halb,
    trageLage,
    trageAchsen,
    trageQ,
    griffe,
    mass,
    satz,
    namen,
    freieSicht,
    steckt,
    startplatz,
    blick,
    rahmen,
    notplan,
  };
})();
if (typeof window !== 'undefined') window.GGSCHBUCH = GGSCHBUCH;

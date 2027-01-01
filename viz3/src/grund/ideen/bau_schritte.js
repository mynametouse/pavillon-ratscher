// ===================== planer: in which order a thing out of a picture comes to be, and why (BAUSCHRITTE, pure) =====================
// Falko, 1.1.2027 (F23): „… auch eine möglichkeit beim aufbau zuzuschauen … um zu sehen wie es stück um stück sinnvoll entsteht und warum. Außer natürlich es sind dinge die man so im ganzen kauft
// bzw. geliefert bekommt.“ A building plan (bau_plan.js) says what a thing is made of. Whoever wrote it may say its steps as well (plan.steps, part.step, plan.made) – then those count. Older
// plans, our own patterns and a plan out of somebody's own chat say nothing of it: here it is concluded from the parts, as one really builds: what carries comes before what is carried,
// nothing hangs in the air, and what is tender comes last.
//   BAUSCHRITTE.von(plan) → { made, art, steps: [{ id, name, why, stuecke: [numbers in BAUPLAN.stuecke(plan), the first one first] }] }
//     made: 'built' (out of parts, where it stands) | 'kit' (a box full of parts) | 'bought' (comes whole: its one step is to unpack it and put it down, id 'hin'; then what one fills in)
//     art: 'haus' | 'offen' (posts and a roof) | 'steg' | 'beet' | 'mauer' | 'sitz' | 'tisch' | 'ding'
//     name, why: German, as the garden speaks (grund_text.js T), or whatever language the plan is written in (eigen: true)
//   BAUSCHRITTE.film(plan, H, L) → the same and S: [{ art: what it is made of, in, k: koerper }], piece by piece: all that bau_film.js has to know (lazy/bauen.js works it out beside the page)
//     H: what bau_haus.js has seen of a house one can walk into: the leaf of a door comes with the windows, in one piece with its handle. L: its bodies: a floor that was laid for it there is a piece of its own
//   BAUSCHRITTE.made(plan)            the first of these by itself
//   BAUSCHRITTE.koerper(s, fit) → { b: [x0, y0, z0, x1, y1, z1], c, l: [its three measures, the longest first], d: along the longest, n: along the thinnest, kern: may it be turned about, voll: a solid body, no bent bar, seil: a chain, form: its measures whichever way it is turned, lauf, quer: of a tube: from one end to the other, across the plane it lies in (null: it lies in none) }   one piece
// Heights in metres from the ground, x to the right, z to the front, as the plan has it.
import { BAUPLAN } from './bau_plan.js';
export const BAUSCHRITTE = (() => {
  const { abs, max, min, hypot, floor, round } = Math;
  const nach = (M, [x, y, z]) => [0, 1, 2].map(i => M[i] * x + M[3 + i] * y + M[6 + i] * z + M[9 + i]),
    weg = (M, [x, y, z]) => [0, 1, 2].map(i => M[i] * x + M[3 + i] * y + M[6 + i] * z),
    eins = v => {
      const l = hypot(...v) || 1;
      return v.map(q => q / l);
    },
    kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    ACHSEN = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];

  // a bar along a path: [the way from one end of it to the other, across the plane it lies in – null: it is bent both ways]
  function zug(L) {
    let weit = 0,
      d = [1, 0, 0];
    for (const p of L)
      for (const q of L) {
        const v = q.map((w, i) => w - p[i]);
        if (hypot(...v) > weit) ((weit = hypot(...v)), (d = v));
      }
    d = eins(d);
    const n = [0, 1, 2].map(i => L.reduce((a, p, k) => a + kreuz(p, L[(k + 1) % L.length])[i], 0));
    if (hypot(...n) < 0.01 * weit * weit) return [d, abs(d[1]) > 0.999 ? [1, 0, 0] : eins(kreuz([0, 1, 0], d))];
    const c = eins(n),
      tief = L.map(p => p.reduce((a, v, i) => a + v * c[i], 0));
    return [d, max(...tief) - min(...tief) < 0.12 * weit ? c : null];
  }

  // ---------------- one piece: where it lies, how large it is, which way it runs ----------------
  function koerper({ is, q, M }, fit = null) {
    let P = [], // points that hold all of it, in its own place
      l = null, // its measures along its own axes …
      A = null, // … and these
      Z = null, // a bar along a path: which way it goes …
      weg0 = 0; // … and how long it is, along its bend
    const um = (c, h) => [-1, 1].flatMap(i => [-1, 1].flatMap(j => [-1, 1].map(k => [c[0] + i * h[0], c[1] + j * h[1], c[2] + k * h[2]]))); // prettier-ignore
    if (is === 'box' || is === 'ball') {
      P = um(
        [0, 0, 0],
        q.size.map(v => v / 2)
      );
      [l, A] = [q.size, ACHSEN];
    } else if (is === 'bar') {
      const d = eins(q.to.map((v, i) => v - q.from[i])),
        e = abs(d[1]) > 0.999 ? [1, 0, 0] : eins(kreuz([0, 1, 0], d)),
        f = kreuz(d, e),
        [a, b] = q.thick;
      for (const p of [q.from, q.to]) for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) P.push(p.map((v, k) => v + e[k] * i * a + f[k] * j * b)); // prettier-ignore
      [l, A] = [
        [hypot(...q.to.map((v, i) => v - q.from[i])), a, b],
        [d, e, f],
      ];
    } else if (is === 'tube' || is === 'chain') {
      const r = max(...[q.thick].flat()) / 2;
      P = q.path.flatMap(p => um(p, [r, r, r]));
      if (is === 'tube') ((Z = zug(q.path)), (weg0 = q.path.reduce((a, p, i) => a + (i || q.closed ? hypot(...p.map((v, k) => v - q.path.at(i - 1)[k])) : 0), 2 * r))); // prettier-ignore
    } else if (is === 'lathe') {
      const r = max(...q.profile.map(p => p[0])),
        Y = q.profile.map(p => p[1]);
      P = um([0, (min(...Y) + max(...Y)) / 2, 0], [r, (max(...Y) - min(...Y)) / 2, r]);
      // (a log that lies, a wheel; what stands – a pot, a bowl – stays upright wherever it goes)
      if (abs(weg(M, [0, 1, 0])[1]) < 0.9 * hypot(...weg(M, [0, 1, 0]))) [l, A] = [[2 * r, max(...Y) - min(...Y), 2 * r], ACHSEN]; // prettier-ignore
    } else if (is === 'plate') {
      const [n, e, f] = { front: [2, 0, 1], side: [0, 2, 1], top: [1, 0, 2] }[q.plane],
        U = [0, 1].map(k => q.outline.map(p => p[k])),
        setz = (u, v, t) => {
          const p = [0, 0, 0];
          ((p[e] = u), (p[f] = v), (p[n] = q.at + t));
          return p;
        };
      P = q.outline.flatMap(([u, v]) => [setz(u, v, -q.thick / 2), setz(u, v, q.thick / 2)]);
      [l, A] = [[max(...U[0]) - min(...U[0]), max(...U[1]) - min(...U[1]), q.thick], [ACHSEN[e], ACHSEN[f], ACHSEN[n]]]; // prettier-ignore
    } else if (is === 'panel') {
      const [a, b, c, e = a] = q.corners,
        u = b.map((v, i) => v - a[i]),
        v = (q.corners.length > 3 ? e : c).map((w, i) => w - a[i]),
        n = eins(kreuz(u, v));
      P = q.corners.flatMap(p => [-0.5, 0.5].map(t => p.map((w, i) => w + n[i] * t * q.thick)));
      [l, A] = [
        [hypot(...u), hypot(...v), q.thick],
        [eins(u), eins(kreuz(n, u)), n],
      ];
    } else if (is === 'loft') {
      const [e, f] = { x: [2, 1], y: [0, 2], z: [0, 1] }[q.axis];
      P = q.rings.flatMap(r => {
        const h = [0, 0, 0];
        ((h[e] = r[3] / 2), (h[f] = r[4] / 2));
        return um(r.slice(0, 3), h);
      });
    } else
      P = um(
        [0, q.size[1] / 2, 0],
        q.size.map(v => v / 2)
      );
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const p of P) {
      const w = nach(M, p);
      for (let i = 0; i < 3; i++) {
        const v = w[i] * (fit ? fit[i] : 1);
        b[i] = min(b[i], v);
        b[3 + i] = max(b[3 + i], v);
      }
    }
    const kern = !!A,
      voll = is === 'lathe' || is === 'loft' || is === 'ball';
    if (!A) [l, A] = [[0, 1, 2].map(i => b[3 + i] - b[i]), ACHSEN];
    else {
      l = l.map((v, i) => v * hypot(...weg(M, A[i])));
      A = A.map(a => eins(weg(M, a)));
    }
    const R = [0, 1, 2].sort((i, j) => l[j] - l[i]);
    return {
      b,
      c: [0, 1, 2].map(i => (b[i] + b[3 + i]) / 2),
      l: R.map(i => l[i]),
      d: A[R[0]],
      n: A[R[2]],
      kern,
      voll,
      seil: is === 'chain',
      // (how large it is, whichever way it is turned: what is as large and as high up is the same piece, all round an octagon)
      form: weg0 ? [weg0 * hypot(...weg(M, [1, 0, 0]))] : R.map(i => l[i]),
      ...(Z ? { lauf: eins(weg(M, Z[0])), quer: Z[1] && eins(weg(M, Z[1])) } : {}),
    };
  }

  // ---------------- how one comes by such a thing ----------------
  // (German words stand inside longer ones, English ones by themselves: „tent“ is in every „Gartentisch“)
  const wort = (de, en) => new RegExp(`${de.source}|(?<![a-zäöüß])(?:${en.source})(?:s|es)?(?![a-zäöüß])`, 'i'),
    GEKAUFT = wort(/stuhl|stühle|sessel|hocker|sofa|couch|lounge|liege|strandkorb|sitzsack|bistro|klapptisch|gartentisch|laterne|lampe|leuchte|lichterkette|kerze|windlicht|grill|smoker|feuerschale|feuerkorb|terrassenofen|heizstrahler|topf|töpfe|kübel|vase|amphore|schale|schirm|ampel|vogelbad|vogeltränke|figur|skulptur|statue|buddha|gnom|zwerg|tonne|fass|bienenstock|schlauch|gießkanne|schubkarre|roller|fahrrad|teppich|kissen|wagen|mähroboter|dusche|whirlpool|badezuber|planschbecken|sitzgruppe|essgruppe|feuertisch|futterspender|futtersäule/, /chair|stool|armchair|lounger|sunbed|lantern|lamp|light|barbecue|bbq|pot|flower ?pot|urn|parasol|umbrella|bird ?bath|sculpture|barrel|beehive|watering can|wheelbarrow|cart|trolley|rug|cushion|hot ?tub|bean ?bag/), // prettier-ignore
    BAUSATZ = wort(/trampolin|hollywood|schaukel|rutsche|spielturm|klettergerüst|gewächshaus|hängematte|hängesessel|markise|partyzelt|zelt|pool|geräteschrank|müllbox|mülltonnenbox|schalenbrunnen|springbrunnen|zierbrunnen/, /swing|slide|greenhouse|hammock|hanging chair|tent|awning|climbing frame|fountain/), // prettier-ignore
    GEBAUT = wort(/palette|baumstamm|haus|häuschen|hütte|laube|schuppen|stall|sauna|pergola|pavillon|überdach|dach|carport|terrasse|deck|steg|brücke|treppe|stufen|mauer|wand|zaun|tor\b|hochbeet|beet|kompost|sandkasten|sandkiste|pflanzkasten|holzlager|brennholz|unterstand|brunnen|teich|bachlauf|kamin|ofen|feuerstelle|insektenhotel|nistkasten|podest|bühne|rankgitter|rankgerüst|spalier|rosenbogen|sichtschutz|picknicktisch|tipi/, /gazebo|shed|cabin|cottage|house|hut|bridge|stair|step|wall|fence|gate|raised bed|planter|compost|sandbox|sandpit|wood ?store|log ?store|arbou?r|trellis|arch|decking|jetty|fire ?pit|oven|well|pond|screen/); // prettier-ignore
  // (by its name, then by what it is made of and how large it is)
  function made(plan, K = null, S = null) {
    if (plan.made) return plan.made;
    const n = plan.name + ' ' + (plan.kind || '');
    S = S || BAUPLAN.stuecke(plan);
    K = K || S.map(s => koerper(s, plan.fit));
    const art = s => (s.is === 'plant' ? 'plant' : (plan.mats[s.mat] || {}).kind || 'wood'),
      B = K.reduce((a, k) => a.map((v, i) => (i < 3 ? min(v, k.b[i]) : max(v, k.b[i]))), [9, 9, 9, -9, -9, -9]),
      [w, h, d] = [0, 1, 2].map(i => B[3 + i] - B[i]),
      // (how much of it is such a stuff, by the skin of its pieces)
      haut = k => 2 * (k.l[0] * k.l[1] + k.l[1] * k.l[2] + k.l[0] * k.l[2]),
      g = K.reduce((a, k, i) => a + (art(S[i]) === 'plant' ? 0 : haut(k)), 1e-9),
      teil = L => K.reduce((a, k, i) => a + (L.includes(art(S[i])) ? haut(k) : 0), 0) / g,
      fest = teil(['brick', 'stone', 'concrete']),
      fabrik = teil(['plastic', 'metal', 'rust', 'cloth', 'wicker', 'clay', 'glow']);
    if (BAUSATZ.test(n)) return 'kit';
    // (a name may say both: „Gartenhaus mit Lampe“. What one builds is the larger thing)
    if (GEBAUT.test(n) && !(GEKAUFT.test(n) && max(w, h, d) < 1.6)) return fabrik > 0.72 && !fest ? 'kit' : 'built';
    if (GEKAUFT.test(n)) return max(w, d) > 3.2 && fabrik < 0.5 && !/wagen|cart/i.test(n) ? 'built' : 'bought';
    if (/bank|bench|tisch|table/i.test(n)) return max(w, d) > 2.6 || fest > 0.4 ? 'built' : 'bought';
    if (fest > 0.5) return max(w, h, d) > 1.2 ? 'built' : 'bought';
    if (fabrik > 0.6) return max(w, h, d) > 1.9 ? 'kit' : 'bought';
    return w * d > 1.2 || h > 1.5 ? 'built' : 'bought';
  }

  // … and how what was bought gets to its place: 'karton': it stands there in its box, which is opened round it; 'heben': small and light, taken out of it; 'rollen': on its wheels; 'tragen': too
  // tall for a box, upright and close over the ground
  function weise(K, L) {
    const B = [0, 1, 2].map(e => max(...L.map(i => K[i].b[3 + e])) - min(...L.map(i => K[i].b[e]))),
      g = max(...B);
    if (raeder(K, L).length) return 'rollen';
    if (B[1] > 2.3) return 'tragen';
    return g < 0.6 || (g < 0.75 && B[0] * B[1] * B[2] < 0.05) ? 'heben' : 'karton';
  }
  // what it rolls on: round, upright, on the ground, and large enough to get over a lawn (a grill's two little ones are none) → [{ c: its middle, a: its axle, r, L: what turns with it }]
  function raeder(K, L) {
    const tief = min(...L.map(i => K[i].b[1])),
      R = [];
    for (const i of L) {
      const k = K[i],
        a = k.quer || k.n;
      // (a hoop is three times as long as it is wide, a bent leg is not)
      if (!(k.voll || (k.lauf && k.form[0] > 2.6 * k.l[0])) || k.b[1] - tief > 0.03 || abs(a[1]) > 0.2) continue;
      if (k.l[0] < 0.28 || k.l[0] > 1.12 * k.l[1] || k.l[2] > 0.4 * k.l[1]) continue;
      const da = R.find(q => hypot(...q.c.map((v, e) => v - k.c[e])) < 0.06);
      if (!da) R.push({ c: k.c, a, r: k.l[0] / 2, L: [] });
      else da.r = max(da.r, k.l[0] / 2);
    }
    // (its spokes, its hub: what lies within its rim; and what is round about the same axle)
    for (const q of R) {
      const [e, f] = abs(q.a[0]) > 0.5 ? [2, 0] : [0, 2];
      q.L = L.filter(i => {
        const { b, c } = K[i],
          [m, n] = [max(q.c[e] - b[e], b[3 + e] - q.c[e]), max(q.c[1] - b[1], b[4] - q.c[1])];
        return b[f] > q.c[f] - 0.14 && b[3 + f] < q.c[f] + 0.14 && (hypot(c[e] - q.c[e], c[1] - q.c[1]) < 0.02 ? max(m, n) : hypot(m, n)) < q.r + 0.02; // prettier-ignore
      });
    }
    return R;
  }

  // ---------------- what kind of thing it is ----------------
  const FLACH = k => k.kern && k.l[1] > 2.2 * k.l[2],
    liegt = k => abs(k.n[1]) > 0.93,
    steht = k => abs(k.n[1]) < 0.22,
    LANG = k => k.l[0] > 3 * k.l[1],
    // a board is thin; a beam, a post is not
    brett = k => FLACH(k) && k.l[2] <= 0.045,
    steil = k => abs(k.d[1]),
    // seen from above it runs neither from side to side nor from front to back
    schraeg = k => [k.lauf || k.d, k.quer || k.n].some(v => min(abs(v[0]), abs(v[2])) > 0.17);
  function gestalt(K, A) {
    const fest = K.filter((k, i) => A[i] !== 'plant'),
      B = fest.reduce(
        (a, k) => a.map((v, i) => (i < 3 ? min(v, k.b[i]) : max(v, k.b[i]))),
        [99, 99, 99, -99, -99, -99]
      ),
      [W, H, D] = [0, 1, 2].map(i => B[3 + i] - B[i]),
      N = 14,
      dach = new Uint8Array(N * N),
      wand = new Uint8Array(4 * 16);
    for (const k of fest) {
      const u = k.b.map((v, i) => (v - B[i % 3]) / max(1e-6, [W, H, D][i % 3]));
      if (
        ((FLACH(k) && abs(k.n[1]) > 0.2) || (!k.kern && k.l[0] > 0.5 * W)) &&
        k.b[4] > (H < 1.45 ? 0.58 * H : max(1.45, 0.58 * H)) &&
        k.b[1] > 0.35 * H
      )
        // prettier-ignore
        for (let i = max(0, floor(u[0] * N + 0.3)); i < min(N, u[3] * N - 0.3); i++)
          for (let j = max(0, floor(u[2] * N + 0.3)); j < min(N, u[5] * N - 0.3); j++) dach[j * N + i] = 1;
      // (what stands at one of the four sides and reaches through the middle of its height)
      if (!(FLACH(k) && steht(k)) || u[1] > 0.42 || u[4] < 0.3) continue;
      const quer = abs(k.n[0]) > abs(k.n[2]);
      for (const [s, da, a, b] of [
        [0, !quer && u[2] > 0.72, u[0], u[3]],
        [1, !quer && u[5] < 0.28, u[0], u[3]],
        [2, quer && u[0] > 0.72, u[2], u[5]],
        [3, quer && u[3] < 0.28, u[2], u[5]],
      ])
        if (da) for (let i = max(0, round(a * 16)); i < min(16, round(b * 16)); i++) wand[s * 16 + i] = 1;
    }
    const zu = F => F.reduce((a, v) => a + v, 0) / F.length,
      // (the walls themselves: a roof hangs over them)
      hoch = fest.filter(k => k.l[0] > 0.3 && k.b[4] - k.b[1] > 0.5 * H && ((FLACH(k) && steht(k)) || (LANG(k) && abs(k.d[1]) > 0.9))),
      Q = hoch.length > 3 ? hoch.reduce((a, k) => a.map((v, i) => (i < 3 ? min(v, k.b[i]) : max(v, k.b[i]))), [99, 99, 99, -99, -99, -99]) : B; // prettier-ignore
    return { B, Q, W, H, D, dach: zu(dach), wand: zu(wand) };
  }
  const SITZ = /stuhl|sessel|bank|sofa|couch|lounge|liege|hocker|strandkorb|chair|bench|sofa|lounger|stool|seat/i,
    TISCH = /tisch|table|tresen|bar\b|theke/i,
    STEG = /brücke|steg\b|deck\b|terrasse|podest|plattform|treppe|stufen|bühne|bridge|jetty|dock|decking|stairs|steps|platform|stage/i, // prettier-ignore
    FEUER = /feuer|kamin|ofen|öfen|grill|fire|oven|stove/i,
    ZAUN = /zaun|sichtschutz|spalier|rankgitter|rankgerüst|fence|trellis|\bscreen/i,
    TOR = /(garten|einfahrts?|weide|hof|holz|eisen|metall|schmiede|flügel|schiebe|\b)tor(?![a-zäöüß])|pforte|\bgate/i,
    TEICH = /teich|bachlauf|\bpond/i,
    KORB = /gabione|steinkorb|drahtkorb|gabion/i,
    BRUNNEN = /brunnen|quellstein|wasserspiel|fountain|\bwell\b/i,
    BEET = /beet|pflanzkasten|pflanzkübel|raised bed|planter/i,
    HAENGT = /häng|schaukel|hammock|hanging|\bswing/i,
    BAU = /haus|häuschen|hütte|laube|stall|sauna|\b(house|hut|shed|coop|cabin)/i,
    FASS = /fass-?(sauna|haus)|sauna-?fass|barrel sauna/i,
    TRAMPOLIN = /trampolin/i,
    REGAL = /pflanz(en)?treppe|blumentreppe|regal|etagere|plant stand|\bshelf/i,
    HOLZLAGER = /holz(lager|stapel|unterstand|regal|miete)|brennholz|firewood|log ?store|wood ?(store|pile|shed)/i;
  function artVon(plan, F, K, A) {
    const n = plan.name + ' ' + (plan.kind || ''),
      haut = k => k.l[0] * k.l[1],
      g = K.reduce((a, k) => a + haut(k), 1e-9),
      teil = L => K.reduce((a, k, i) => a + (L.includes(A[i]) ? haut(k) : 0), 0) / g;
    // (a well, an oven, a fireplace: it is stone, whatever stands on it)
    const stein = teil(['stone', 'brick', 'concrete', 'clay']) > 0.45 && !/pergola|pavillon|carport|überdach|terrasse/i.test(n); // prettier-ignore
    if (KORB.test(n)) return 'korb';
    if (REGAL.test(n)) return 'ding';
    if (FASS.test(n)) return 'fass';
    if (TRAMPOLIN.test(n)) return 'trampolin';
    if (TEICH.test(n) && A.includes('water') && F.H < 1.2) return 'teich';
    if (BRUNNEN.test(n) && !BAU.test(n) && teil(['stone', 'brick', 'concrete', 'clay']) > 0.12) return 'mauer';
    if (TOR.test(n) && min(F.W, F.D) < 1) return 'tor';
    if (ZAUN.test(n) || (!stein && min(F.W, F.D) < 0.25 && max(F.W, F.D) > 0.8 && F.H > 0.6 && !HAENGT.test(n))) return 'zaun'; // prettier-ignore
    if (BEET.test(n) && !stein && (A.includes('soil') || A.includes('plant')) && F.dach < 0.3) return 'beet';
    if (stein && F.W * F.D < 3) return 'mauer';
    if ((F.H > 1.45 || BAU.test(n)) && F.dach > 0.45 && F.wand > (BAU.test(n) ? 0.2 : 0.4)) return 'haus';
    if (stein) return 'mauer';
    // (a fire on the ground: its sand, its ring, its stones)
    if (FEUER.test(n) && F.H < 0.8 && A.includes('glow')) return 'feuer';
    // (it hangs on a tree, or in a frame that is no roof)
    if (HAENGT.test(n) && (F.H < 1.6 || SITZ.test(n) || F.dach < 0.22 || !K.some((k, i) => A[i] !== 'plant' && LANG(k) && steil(k) > 0.7 && k.b[1] - F.B[1] < 0.08 && k.l[0] > 0.5 * F.H && k.l[1] > 0.025))) return 'hang'; // prettier-ignore
    if (STEG.test(n) && !REGAL.test(n)) return 'steg';
    if (F.H > 1.6 && (F.dach > 0.22 || K.filter(k => LANG(k) && steil(k) < 0.5 && k.b[1] > 0.78 * F.H).length > 2)) return 'offen'; // prettier-ignore
    if (TISCH.test(n) && !SITZ.test(n)) return 'tisch';
    if (SITZ.test(n) && !/palette|pallet/i.test(n)) return 'sitz';
    // (more than a handful of it: a bird house has seeds in it)
    const fuellt = K.reduce((a, k, i) => a + (A[i] === 'soil' || A[i] === 'gravel' ? (k.b[3] - k.b[0]) * (k.b[5] - k.b[2]) : 0), 0) / max(0.01, F.W * F.D); // prettier-ignore
    if ((fuellt > 0.15 || (A.includes('plant') && K.some((k, i) => A[i] === 'plant' && k.b[1] > 0.1))) && F.H < 3 && teil(['stone', 'brick', 'concrete', 'metal', 'rust']) < 0.5) return 'beet'; // prettier-ignore
    return TISCH.test(n) ? 'tisch' : 'ding';
  }

  // what a piece alone does not say: the posts of a gate, the frame of what hangs, whether that much wire is a fence of its own
  function umfeld(art, name, F, K, A, N, boden) {
    const { B, W, H, D } = F,
      // (what carries a gate: thick, from the ground up, and what sits on top of it)
      P =
        art !== 'tor'
          ? []
          : K.filter(
              (k, i) => A[i] !== 'plant' && boden(i) && steil(k) > 0.9 && k.l[1] > 0.06 && k.b[4] - B[1] > 0.5 * H
            ),
      saeule = k => P.includes(k) || P.some(p => k.c[0] > p.b[0] - 0.12 && k.c[0] < p.b[3] + 0.12 && k.c[2] > p.b[2] - 0.12 && k.c[2] < p.b[5] + 0.12 && k.b[1] > p.b[4] - 0.08), // prettier-ignore
      rahmen = new Set();
    if (art === 'hang') {
      // (from the ground as far as it goes without a rope or a chain)
      const seil = i =>
          K[i].seil || A[i] === 'straw' || A[i] === 'cloth' || A[i] === 'wicker' || (K[i].kern && K[i].l[1] < 0.022),
        L = K.map((_, i) => i).filter(i => boden(i) && !seil(i));
      for (const i of L) rahmen.add(K[i]);
      for (let n = 0; n < L.length; n++)
        for (const j of N[L[n]]) if (!rahmen.has(K[j]) && !seil(j)) (rahmen.add(K[j]), L.push(j));
    }
    return {
      saeule,
      rahmen,
      // (somebody walks on it: then there is a railing)
      boden: K.some(k => (FLACH(k) || (k.voll && k.l[1] > 2.2 * k.l[2])) && liegt(k) && k.l[0] * k.l[1] > 0.4 * W * D && k.c[1] - B[1] < 0.35 * H), // prettier-ignore
      // (a canopy, no cushion)
      tuch: k => FLACH(k) && k.l[2] < 0.03 && (k.b[4] - B[1] > 0.8 * H || k.l[0] > 0.4 * max(W, D)),
      draht:
        /stall|voliere|gehege|käfig|coop|aviary/i.test(name) &&
        K.filter((k, i) => (A[i] === 'metal' || A[i] === 'rust') && k.kern && k.l[1] < 0.012).length > 11,
    };
  }

  // ---------------- what each piece is there for ----------------
  const STUHL = /stuhl|sessel|hocker|chair|stool|^bench|^bank/i,
    TUER = /door|tuer|tür|gate|tor\b|leaf|flügel|fluegel|window|fenster|klappe|hatch|shutter|laden/i,
    STEIN = new Set(['stone', 'concrete', 'brick', 'clay', 'gravel']);
  function rolle(art, k, a, s, F, heiss) {
    const { B, Q, W, H, D } = F,
      y0 = k.b[1] - B[1],
      y1 = k.b[4] - B[1],
      m = (y0 + y1) / 2,
      grund = W * D,
      breit = k.l[0] * k.l[1],
      tuer = (s.in || []).some(g => TUER.test(g.use)),
      klein = k.l[0] < 0.16 || (k.l[0] < 0.34 && k.l[1] < 0.07),
      // (at one of the outer sides, or beyond)
      rand =
        min(k.b[0] - Q[0], Q[3] - k.b[3], k.b[2] - Q[2], Q[5] - k.b[5]) < (Q === B ? max(0.05, 0.14 * min(W, D)) : 0.1),
      // (a round floor, a mat: flat as well, though it is turned on no lathe's side)
      flach = FLACH(k) || (k.voll && k.l[1] > 2.2 * k.l[2]),
      metall = a === 'metal' || a === 'rust';
    if (art === 'haus' && m > 0.72 * H && ['plant', 'leaves', 'soil', 'gravel'].includes(a)) return 'gruendach';
    if (a === 'plant' || a === 'leaves' || (art === 'teich' && a === 'cloth')) return 'pflanze';
    // (pots on a stand: they come with what grows in them)
    if (a === 'clay' && k.voll && k.l[0] < 0.6 && F.topf) return 'pflanze';
    // (a table with its chairs: each of them stands by itself)
    if (art !== 'sitz' && art !== 'hang' && (s.in || []).some(g => STUHL.test(g.use))) return 'dazu';
    // (jets of a fountain are drawn as glass)
    if (a === 'water' || (a === 'glass' && art === 'mauer' && !k.kern)) return 'wasser';
    // (split logs: short, thick, and where there is a fire or a place for them)
    if (a === 'wood' && heiss && k.l[0] < 0.62 && k.l[0] < 8 * k.l[1] && k.l[2] > 0.025 && k.l[0] > 0.12) return 'holz';
    if (a === 'glow') return 'licht';
    if (art === 'feuer' && (a === 'soil' || a === 'gravel')) return 'sandbett';
    if (a === 'soil') return 'erde';
    if (a === 'gravel' && y1 > 0.15 && art !== 'korb') return 'kies';
    if (art === 'feuer') return STEIN.has(a) ? 'steine' : klein ? 'klein' : 'ring';
    if (art === 'korb') return STEIN.has(a) ? 'steine' : metall ? 'korb' : 'klein';
    if (art === 'teich') return STEIN.has(a) ? 'ufer' : 'klein';
    if (art === 'tor') return F.saeule(k) ? 'pfosten' : 'fluegel';
    if (art === 'fass') {
      if (!k.kern && metall && k.l[0] > 0.6 * H) return 'reifen';
      if (a === 'glass' || tuer) return 'fenster';
      if (klein || metall) return 'klein';
      return y0 < 0.04 && steht(k) && y1 < 0.45 * H ? 'auflager' : 'wand';
    }
    if (art === 'trampolin') {
      if (flach && liegt(k) && k.voll && breit > 0.2 * grund) return a === 'cloth' ? 'haengt' : 'rand';
      return klein ? 'klein' : m > 0.38 * H ? 'netz' : 'beine';
    }
    if (art === 'zaun') {
      if (LANG(k) && steil(k) > 0.9 && k.l[2] > 0.033 && y0 < 0.1 && y1 > 0.55 * H) return 'pfosten';
      if (klein) return 'klein';
      return LANG(k) && steil(k) < 0.2 && k.l[2] >= 0.025 ? 'riegel' : 'latten';
    }
    if (art === 'hang') {
      if (a === 'cloth' && F.tuch(k)) return 'stoff';
      if (a === 'cloth' && k.l[0] < 0.9) return 'kissen';
      return F.rahmen.has(k) ? (steil(k) < 0.2 && m > 0.8 * H ? 'gestell' : 'beine') : 'haengt';
    }
    // (wire on its frame: many thin ones)
    if (metall && k.kern && k.l[1] < 0.012 && k.l[0] > 0.25 && F.draht) return 'gitter';
    if (art === 'haus' || art === 'offen') {
      // (what reaches from the ground far up carries, bent or not; a round wall at the bottom too)
      if (!k.kern && !k.voll && y0 < 0.06 && y1 > 0.25 * H) return 'pfosten';
      if (k.voll && y0 < 0.06 && !flach && y1 < 0.45 * H && breit > 0.1 * grund) return 'fundament';
      if (tuer || (a === 'glass' && art === 'haus')) return 'fenster';
      if (a === 'glass' && m > 0.6 * H) return 'dach';
      if (a === 'cloth' || a === 'wicker') return m > 0.72 * H && breit > 0.12 * grund ? 'dach' : 'ausbau';
      if ((STEIN.has(a) && y1 < 0.42 && y0 < 0.06) || y1 < 0.025) return 'fundament';
      if (klein && !(brett(k) && k.l[0] > 0.3)) return 'klein';
      if (flach && !liegt(k) && !steht(k) && m > 0.5 * H) return brett(k) && LANG(k) && k.l[1] < 0.16 && abs(k.d[1]) > 0.2 ? 'dachstuhl' : 'dach'; // prettier-ignore
      if (flach && liegt(k)) {
        if (m < max(0.5, 0.2 * H) && (breit > 0.12 * grund || (brett(k) && rand) || (brett(k) && k.l[0] > 0.45 * min(W, D)))) return 'boden'; // prettier-ignore
        if (m > 0.66 * H) return breit > 0.08 * grund || k.l[0] > 0.45 * min(W, D) ? 'dach' : 'klein';
        return rand && brett(k) && LANG(k) ? 'klein' : 'ausbau';
      }
      // (thin ones, and the rail one lays one's hand on)
      if (art === 'offen' && F.boden && LANG(k) && k.l[1] < (steil(k) < 0.2 && k.l[0] < 0.6 * max(W, D) ? 0.12 : 0.075) && y1 < 0.55 * H && y0 > 0.02) return 'gelaender'; // prettier-ignore
      if (LANG(k) && steil(k) > 0.9 && !brett(k))
        return y1 - y0 > 0.4 * H ? 'pfosten' : rand && art === 'offen' ? 'balken' : 'ausbau';
      if (LANG(k) && steil(k) > 0.12 && steil(k) <= 0.9) return m > 0.5 * H ? 'dachstuhl' : 'balken';
      // (a beam on its edge, up where the roof begins, is no wall)
      if (LANG(k) && steil(k) < 0.2 && m > 0.66 * H && k.l[1] < 0.3 && (art === 'offen' || !brett(k)))
        return 'dachstuhl';
      if (FLACH(k) && steht(k)) {
        if (rand || breit > 0.1 * H * max(W, D)) return brett(k) && LANG(k) && steil(k) < 0.2 && m > 0.8 * H && k.l[1] < 0.2 ? 'klein' : 'wand'; // prettier-ignore
        return 'ausbau';
      }
      if (LANG(k))
        return m < max(0.3, 0.13 * H)
          ? 'boden'
          : m > 0.66 * H
            ? 'dachstuhl'
            : !rand
              ? 'ausbau'
              : art === 'haus' && k.l[0] < 0.55 * min(W, D)
                ? 'klein'
                : 'balken';
      if (!k.kern && m > 0.6 * H && k.l[0] > 0.5 * W) return k.voll ? 'dach' : 'dachstuhl';
      return rand && y1 - y0 > 0.5 * H ? 'wand' : 'ausbau';
    }
    if (art === 'sitz' || art === 'tisch') {
      if (a === 'cloth') return 'kissen';
      if (klein && !(y0 < 0.03 && k.l[0] > 0.1)) return 'klein';
      if (art === 'tisch') return m > 0.82 * H && (FLACH(k) ? liegt(k) : k.l[0] > 0.5 * max(W, D)) ? 'platte' : y0 < 0.04 && steil(k) > 0.3 ? 'beine' : 'gestell'; // prettier-ignore
      // (where one sits: what lies flat between a quarter and two thirds of its height, 0.25 to 0.6 m above the ground)
      const sitzt = FLACH(k) && abs(k.n[1]) > 0.86 && m > 0.2 && m < 0.58 && m < 0.72 * max(H, 0.6);
      if (sitzt) return 'sitz';
      if (y0 < 0.04 && (steil(k) > 0.35 || !LANG(k))) return 'beine';
      if (m > 0.52 && (FLACH(k) && liegt(k) && k.l[0] > 0.25 && abs(k.c[0] - (B[0] + B[3]) / 2) > 0.28 * W)) return 'arme'; // prettier-ignore
      return m > max(0.48, 0.52 * H) ? 'lehne' : 'gestell';
    }
    if (art === 'beet') {
      if (k.kern && LANG(k) && steil(k) > 0.9 && y0 < 0.06 && !brett(k)) return 'pfosten';
      if (klein) return 'klein';
      if (y1 < 0.03 || (STEIN.has(a) && y1 < 0.12)) return 'fundament';
      if (a === 'cloth' || a === 'plastic') return 'klein';
      return FLACH(k) && liegt(k) && m > 0.8 * H ? 'rand' : 'wand';
    }
    if (art === 'mauer') {
      if (!STEIN.has(a)) return klein || y1 - y0 < 0.03 ? 'klein' : 'aufsatz';
      if (klein && m > 0.9 * H) return 'klein';
      if (FLACH(k) && liegt(k) && m > 0.86 * H) return 'abdeckung';
      return m < 0.3 * H || y0 < 0.03 ? 'unten' : m < 0.58 * H ? 'mitte' : 'oben';
    }
    if (art === 'steg') {
      if ((STEIN.has(a) && y0 < 0.05) || y1 < 0.025) return 'fundament';
      if (klein) return 'klein';
      if (LANG(k) && steil(k) > 0.85) return 'pfosten';
      // (what one walks on lies flat and close side by side)
      if (FLACH(k) && liegt(k) && m < 0.66 * max(H, 0.3)) return brett(k) || k.l[1] > 0.2 ? 'bohlen' : 'traeger';
      return y0 > 0.45 && m > 0.5 * H ? 'gelaender' : 'traeger';
    }
    // (the blocks of a pallet are small, and carry)
    if (klein && y0 > 0.02 && !(a === 'wood' && k.l[2] > 0.05)) return 'klein';
    if (a === 'cloth') return F.sitzt ? 'kissen' : 'stoff';
    return y0 < 0.04 || m < 0.33 * H ? 'unten' : m < 0.68 * H ? 'mitte' : 'oben';
  }
  // in which order, what each step is called, and why now. {…}: what is said of this kind of thing only
  const FOLGE = ['fundament', 'sandbett', 'korb', 'ring', 'ufer', 'auflager', 'unten', 'boden', 'beine', 'traeger', 'bohlen', 'pfosten', 'gestell', 'balken', 'riegel', 'latten', 'fluegel', 'wand', 'mitte', 'sitz', 'oben', 'rand', 'abdeckung', 'platte', 'dachstuhl', 'lehne', 'gelaender', 'dach', 'arme', 'reifen', 'gitter', 'haengt', 'netz', 'fenster', 'ausbau', 'stoff', 'steine', 'kies', 'erde', 'wasser', 'aufsatz', 'klein', 'dazu', 'holz', 'kissen', 'gruendach', 'pflanze', 'licht'], // prettier-ignore
    WORTE = {
      fundament: [
        'Fundament',
        'Zuerst kommt, was alles trägt. Liegt es fest und eben, steht später auch der Rest gerade.',
      ],
      boden: [
        'Boden',
        'Der Boden liegt vor den Wänden, denn auf ihm stehen sie, und auf ihm arbeitet es sich leichter.',
      ],
      pfosten: ['Pfosten', 'Die Pfosten tragen alles, was danach oben daraufkommt. Sie müssen genau senkrecht stehen.'],
      balken: ['Querhölzer', 'Die Querhölzer verbinden die Pfosten. Ab jetzt kann nichts mehr kippen.'],
      geruest: ['Gerüst', 'Pfosten und Querhölzer zuerst: Das Gerüst trägt später Wände und Dach.'],
      wand: ['Wände', 'Die Wände kommen vor dem Dach. Sie machen das Ganze steif und halten Wind und Regen ab.'],
      dachstuhl: ['Dachbalken', 'Diese Hölzer geben dem Dach seine Form und tragen gleich die Deckung.'],
      dach: ['Dach', 'Jetzt kommt das Dach darauf. Ab hier bleibt es darunter trocken.'],
      fenster: [
        'Fenster und Türen',
        'Glas und Türen kommen erst, wenn alles andere fest steht. So geht nichts zu Bruch.',
      ],
      ausbau: ['Einrichtung', 'Eingeräumt wird, wenn das Dach dicht ist. Dann wird nichts mehr nass oder staubig.'],
      klein: ['Kleine Teile', 'Leisten, Griffe und Haken zum Schluss, vorher wären sie nur im Weg.'],
      erde: ['Erde', 'Erst wenn die Wände fest sind, kommt die Erde hinein. Nasse Erde drückt kräftig nach außen.'],
      kies: ['Kies', 'Der Kies füllt, was offen bleibt, und lässt das Wasser durch.'],
      wasser: ['Wasser', 'Zuletzt das Wasser. Jetzt zeigt sich, ob alles dicht ist.'],
      pflanze: ['Pflanzen', 'Die Pflanzen kommen ganz am Ende, sonst würden sie beim Bauen zertreten.'],
      licht: ['Licht', 'Alles steht, nun darf es leuchten.'],
      unten: ['Unterteil', 'Was unten steht, kommt zuerst, denn es trägt den Rest.'],
      mitte: ['Mittelteil', 'Darauf kommt die Mitte. Jedes Stück findet Halt auf dem darunter.'],
      oben: ['Oberteil', 'Oben kommt zuletzt, was auf allem anderen ruht.'],
      aufsatz: ['Aufbau', 'Was obenauf steht, kommt auf das fertige Mauerwerk. Vorher fände es keinen Halt.'],
      gruendach: ['Gründach', 'Erst wenn das Dach dicht ist, kommen Erde und Pflanzen darauf.'],
      abdeckung: ['Abdeckung', 'Die Platten obenauf schützen das Mauerwerk vor Regen und Frost.'],
      rand: ['Rand', 'Der Rand obenauf deckt das rohe Holz ab, und man kann sich daraufsetzen oder abstützen.'],
      holz: ['Brennholz', 'Das Holz kommt hinein, wenn alles andere fertig ist.'],
      traeger: ['Tragbalken', 'Die Balken darunter zuerst, denn sie tragen jeden, der später darübergeht.'],
      bohlen: ['Bohlen', 'Brett für Brett über die Balken, mit einer Fuge dazwischen, damit der Regen abläuft.'],
      gelaender: ['Geländer', 'Das Geländer kommt zuletzt, es hält sich am fertigen Boden fest.'],
      stoff: ['Stoff', 'Stoff wird gespannt, wenn das Gestell fest steht, sonst wirft er Falten.'],
      beine: ['Beine', 'Zuerst die Beine, denn auf ihnen ruht alles.'],
      gestell: ['Gestell', 'Die Streben verbinden die Beine, damit nichts wackelt.'],
      sitz: ['Sitzfläche', 'Die Sitzfläche kommt auf das Gestell und hält es zugleich im rechten Winkel.'],
      lehne: ['Lehne', 'Die Lehne kommt nach dem Sitz, denn daran wird sie ausgerichtet.'],
      arme: ['Armlehnen', 'Die Armlehnen verbinden Lehne und Beine. Jetzt ist alles fest.'],
      platte: ['Tischplatte', 'Die Platte kommt auf das fertige Gestell. Vorher kommt man besser an die Schrauben.'],
      kissen: ['Kissen', 'Kissen zuletzt, dann bleiben sie sauber.'],
      dazu: ['Stühle und Bänke', 'Zum Schluss die Sitze. Sie stehen für sich und sind schnell dazugestellt.'],
      hin: ['Hinstellen', 'Kauft man fertig. Kommt mit der Lieferung und wird nur hingestellt.'],
      karton: [
        'Auspacken',
        'Kauft man fertig. Der Karton steht gleich am richtigen Platz, so muss niemand schwer heben.',
      ],
      rollen: ['Hinrollen', 'Kauft man fertig. Auf seinen Rädern rollt es an den Platz, heben muss das niemand.'],
      sandbett: ['Sandbett', 'Ein Bett aus Sand schützt den Boden darunter vor der Hitze.'],
      ring: ['Feuerring', 'Der Ring steht eben auf dem Boden. Er hält Glut und Funken zusammen.'],
      steine: ['Steine', 'Jetzt die Steine, einer neben den anderen, bis nichts mehr wackelt.'],
      korb: ['Drahtkorb', 'Der leere Korb kommt zuerst an seinen Platz. Gefüllt lässt er sich nicht mehr bewegen.'],
      ufer: ['Steine am Ufer', 'Die Steine fassen den Teich ein und halten seinen Rand fest.'],
      riegel: ['Querriegel', 'Die Riegel verbinden die Pfosten. An ihnen halten gleich die Latten.'],
      latten: ['Latten', 'Latte für Latte, immer mit dem gleichen Abstand.'],
      fluegel: ['Torflügel', 'Das Tor kommt zuletzt. Es hängt an den Pfosten, also müssen die erst fest stehen.'],
      gitter: ['Gitter', 'Das Gitter kommt an das fertige Gerüst, dort findet es überall Halt.'],
      haengt: ['Was daran hängt', 'Eingehängt wird erst, wenn das Gestell sicher steht.'],
      auflager: ['Auflager', 'Zuerst die Auflager. Sie halten das runde Fass, damit es nicht wegrollt.'],
      reifen: ['Spannreifen', 'Die Reifen ziehen alle Bretter fest zusammen. Erst jetzt ist das Fass dicht.'],
      netz: ['Netz', 'Das Netz kommt zuletzt. Es hängt an den Stangen und hält alle sicher drinnen.'],
    },
    // (the same step of another kind of thing)
    ANDERS = {
      fass: { wand: ['Wände', 'Brett für Brett rundherum, von unten nach oben. Jedes hält sich am Nachbarn.'] },
      trampolin: { beine: ['Gestell', 'Zuerst das Gestell. Es muss eben stehen, sonst springt man schief.'], haengt: ['Sprungtuch', 'Das Sprungtuch wird rundherum eingehängt und dabei straff gespannt.'], rand: ['Randpolster', 'Das Polster deckt den harten Rand ab, damit sich niemand wehtut.'] }, // prettier-ignore
      // (it hangs on a tree: nothing stands there before)
      baum: { haengt: ['Aufhängen', 'Zuerst hängt es sicher an seinen Seilen. Alles Weiche kommt danach.'] },
      haus: { wand: ['Wände', 'Die Wände kommen vor dem Dach, denn es liegt auf ihnen auf.'] },
      hausgeruest: {
        wand: ['Wände', 'Die Wände kommen ans Gerüst. Sie machen es steif und halten Wind und Regen ab.'],
      },
      offen: { gelaender: ['Geländer', 'Das Geländer kommt zwischen die Pfosten, sobald die fest stehen.'], boden: ['Boden', 'Der Boden zuerst, dann stehen alle sicher und die Pfosten gerade.'], ausbau: ['Was dazugehört', 'Was daran hängt oder darunter steht, kommt zuletzt. Jetzt trägt alles.'], wand: ['Seiten', 'Die Seiten kommen an die Pfosten und machen das Ganze steif.'] }, // prettier-ignore
      beet: { pfosten: ['Eckpfosten', 'Die Pfosten in den Ecken halten gleich die Bretter zusammen.'], wand: ['Seiten', 'Brett für Brett von unten nach oben, dann schließen sie dicht.'] }, // prettier-ignore
      mauer: { unten: ['Unterste Steine', 'Die unterste Reihe entscheidet: Liegt sie gerade, wird auch der Rest gerade.'], mitte: ['Stein auf Stein', 'Reihe für Reihe nach oben, immer über die Fuge darunter. So hält es zusammen.'], oben: ['Oberste Steine', 'Die letzten Reihen kommen, wenn die unteren fest geworden sind.'], licht: ['Feuer', 'Alles steht, nun darf es brennen.'] }, // prettier-ignore
      zaun: {
        pfosten: ['Pfosten', 'Die Pfosten tragen alles andere. Sie müssen gerade stehen und fest im Boden sitzen.'],
      },
      tor: {
        pfosten: ['Pfosten', 'Zuerst die Pfosten rechts und links. Sie tragen später das ganze Gewicht des Tors.'],
      },
      korb: { steine: ['Steine', 'Die Steine werden von Hand eingelegt, die schönsten nach außen.'] },
      feuer: { steine: ['Steine', 'Die Steine speichern die Wärme und halten das Feuer vom Rasen fern.'], licht: ['Feuer', 'Alles steht, nun darf es brennen.'] }, // prettier-ignore
      hang: { beine: ['Gestell', 'Zuerst das Gestell, es trägt später alles Gewicht. Darum muss es fest und gerade stehen.'], gestell: ['Querbalken', 'Der Querbalken verbindet beide Seiten. Daran hängt gleich alles.'] }, // prettier-ignore
      // (the same in metal, in cloth, of one great stone, of poles)
      metall: { balken: ['Querstreben', 'Die Streben verbinden die Pfosten. Ab jetzt kann nichts mehr kippen.'], dachstuhl: ['Dachgestell', 'Das Gestell gibt dem Dach seine Form.'] }, // prettier-ignore
      tuch: { dach: ['Tuch', 'Das Tuch wird erst gespannt, wenn alles darunter fest steht, sonst wirft es Falten.'] },
      bogen: { pfosten: ['Bögen', 'Die Bögen tragen alles andere. Sie müssen fest und gerade stehen.'] },
      bank: { unten: ['Standfüße', 'Zuerst die Füße. Stehen sie gleich hoch, kippelt später nichts.'], abdeckung: ['Sitzplatte', 'Die schwere Platte kommt auf die Füße. Ab jetzt steht alles von selbst fest.'] }, // prettier-ignore
      stangen: { unten: ['Stangen', 'Zuerst die Stangen. Sie tragen gleich das Tuch.'] },
      futter: { erde: ['Vogelfutter', 'Das Futter kommt erst hinein, wenn alles andere fest ist.'], kies: ['Vogelfutter', 'Das Futter kommt erst hinein, wenn alles andere fest ist.'] }, // prettier-ignore
      felder: { latten: ['Felder', 'Die Felder kommen zwischen die Pfosten, eines nach dem anderen.'] },
      // (what came whole)
      hin: { erde: ['Erde', 'Erst steht das leere Gefäß an seinem Platz, dann kommt die Erde hinein. Gefüllt ist es schwer.'], pflanze: ['Pflanzen', 'Zuletzt die Pflanzen. Danach gut angießen.'] }, // prettier-ignore
    };

  // ---------------- who touches whom ----------------
  const LUFT = 0.03;
  function nachbarn(K) {
    const n = K.length,
      N = Array.from({ length: n }, () => []),
      // (many pieces: each only with those in the same part of the room)
      z = max(0.25, max(...K.map(k => max(k.b[3], k.b[5]))) - min(...K.map(k => min(k.b[0], k.b[2])))) / 12,
      F = new Map();
    K.forEach((k, i) => {
      for (let x = floor((k.b[0] - LUFT) / z); x <= floor((k.b[3] + LUFT) / z); x++)
        for (let y = floor((k.b[2] - LUFT) / z); y <= floor((k.b[5] + LUFT) / z); y++) {
          const o = x * 4096 + y;
          if (!F.has(o)) F.set(o, []);
          F.get(o).push(i);
        }
    });
    const da = new Set();
    for (const L of F.values())
      for (let a = 1; a < L.length; a++)
        for (let b = 0; b < a; b++) {
          const [i, j] = [L[a], L[b]],
            [p, q] = [K[i].b, K[j].b];
          if (p[0] - LUFT > q[3] || q[0] - LUFT > p[3] || p[1] - LUFT > q[4] || q[1] - LUFT > p[4] || p[2] - LUFT > q[5] || q[2] - LUFT > p[5]) continue; // prettier-ignore
          const o = i > j ? i * 4096 + j : j * 4096 + i;
          if (da.has(o)) continue;
          da.add(o);
          N[i].push(j);
          N[j].push(i);
        }
    return N;
  }

  // ---------------- the steps ----------------
  // what one carries out together: [{ id, L: [numbers of its pieces] }], in order      N: who touches whom      boden(i): it stands on the ground
  // Nothing hangs in the air: what would is put off until something is there that holds it. Within a step that which holds comes before what is held, from below up
  // (this is for the end, whatever leans on it)
  const SPAET = new Set(['fenster', 'pflanze', 'erde', 'wasser', 'licht', 'stoff', 'kissen', 'holz', 'dazu', 'dach', 'gruendach', 'fluegel', 'haengt', 'netz']); // prettier-ignore
  // (from below up, from the left to the right: as the hand goes. An arch comes after the beam it sits under)
  const hand = K => i => round((K[i].b[1] + (K[i].lauf ? 0.5 : 0)) * 6) * 1e4 + round(K[i].c[2] * 2) * -40 + K[i].c[0];
  function ordne(G, K, N, boden) {
    const da = new Uint8Array(K.length),
      wert = hand(K),
      aus = [];
    let spaeter = [];
    const fuege = (L, alles) => {
      const offen = new Set(L),
        R = [];
      let front = L.filter(i => boden(i) || N[i].some(j => da[j])).sort((a, b) => wert(a) - wert(b));
      while (front.length) {
        for (const i of front) (offen.delete(i), (da[i] = 1), R.push(i));
        front = [...new Set(front.flatMap(i => N[i]))].filter(i => offen.has(i)).sort((a, b) => wert(a) - wert(b));
      }
      if (alles && offen.size) for (const i of [...offen].sort((a, b) => wert(a) - wert(b))) (offen.delete(i), (da[i] = 1), R.push(i)); // prettier-ignore
      return { R, rest: [...offen] };
    };
    for (const [nr, g] of G.entries()) {
      let { R, rest } = fuege(g.L, false);
      // (what it stands on belongs to a later step: then that comes now. What only hangs below something waits for it)
      const nach = new Map(G.slice(nr + 1).filter(e => !SPAET.has(e.id) && !(e.id === 'wand' && /^(pfosten|geruest|balken)$/.test(g.id))).flatMap(e => e.L.map(i => [i, e]))), // prettier-ignore
        traegt = i => N[i].filter(j => nach.has(j) && K[j].c[1] < K[i].c[1] && (boden(j) || N[j].some(h => da[h])));
      // (one that has to wait waits; most of a step in the air, and what is below it comes first)
      const viele = rest.length > 0.4 * g.L.length;
      for (let n = 0; viele && rest.length && n < 12; n++) {
        const Z = [...new Set(rest.flatMap(traegt))];
        if (!Z.length) break;
        for (const j of Z) ((nach.get(j).L = nach.get(j).L.filter(i => i !== j)), nach.delete(j));
        const q = fuege([...Z, ...rest], false);
        R.push(...q.R);
        rest = q.rest;
      }
      if (R.length) aus.push({ ...g, L: R });
      spaeter.push(...rest.map(i => ({ i, id: g.id })));
      // (now that this is there, what waited may hold)
      if (spaeter.length && R.length) {
        const { R: P } = fuege(spaeter.map(q => q.i), false); // prettier-ignore
        if (P.length) {
          aus[aus.length - 1].L.push(...P);
          const weg = new Set(P);
          spaeter = spaeter.filter(q => !weg.has(q.i));
        }
      }
    }
    if (spaeter.length) {
      // (a plan that left a gap: it comes where it was meant to)
      const { R } = fuege(spaeter.map(q => q.i), true), // prettier-ignore
        wer = new Map(spaeter.map(q => [q.i, q.id]));
      for (const i of R) {
        const g = aus.find(e => e.id === wer.get(i)) || aus[aus.length - 1];
        if (g) g.L.push(i);
        else aus.push({ id: wer.get(i), L: [i] });
      }
    }
    return aus;
  }
  const VIELE = 9,
    FUELLT = new Set(['erde', 'kies', 'wasser', 'pflanze', 'holz', 'licht']),
    // (too little for a step of its own: it goes with this one)
    ZU = { klein: ['ausbau', 'fenster', 'gitter', 'gelaender', 'dach', 'lehne', 'platte', 'sitz', 'wand', 'oben', 'mitte'], pfosten: 'wand', balken: 'wand', geruest: 'wand', dachstuhl: 'dach', ausbau: 'klein', aufsatz: 'klein', gestell: 'beine', arme: 'lehne', rand: 'wand', abdeckung: 'oben', stoff: 'klein' }; // prettier-ignore
  function von(plan, H = null) {
    const S = BAUPLAN.stuecke(plan),
      K = S.map(s => koerper(s, plan.fit)),
      A = S.map(s => artDes(plan, s)),
      m = made(plan, K, S);
    if (!S.length) return { made: m, art: 'ding', steps: [] };
    const F = gestalt(K, A),
      art0 = artVon(plan, F, K, A),
      // (walls that are one block: whoever can go in through a door is in a house)
      art = art0 === 'offen' && H && H.T.some(t => !t.tor) ? 'haus' : art0,
      N = nachbarn(K),
      tief = F.B[1],
      // (nothing of wood or metal stands there to carry it: a tree does)
      haengt = art === 'hang' && !K.some((k, i) => ['wood', 'metal', 'paint', 'rust', 'plastic'].includes(A[i]) && k.b[1] - tief < 0.06 && k.l[0] > 0.5), // prettier-ignore
      // (on the ground; or at the very top, where a tree holds it)
      boden = i => K[i].b[1] - tief < 0.04 || (haengt && F.B[4] - K[i].b[4] < 0.05);
    Object.assign(F, umfeld(art, plan.name, F, K, A, N, boden), {
      topf: REGAL.test(plan.name),
      sitzt: SITZ.test(plan.name),
    });
    if (m !== 'bought' && plan.steps && plan.steps.length && S.some(s => s.step)) return { made: m, art, steps: gesagt(plan, S, K, N, boden) }; // prettier-ignore
    const heiss =
        FEUER.test(plan.name) ||
        HOLZLAGER.test(plan.name) ||
        A.some((a, i) => a === 'glow' && plan.mats[S[i].mat].color2),
      R = S.map((s, i) => rolle(art, K[i], A[i], s, F, heiss)),
      je = new Map();
    // the same piece all round – eight arches between eight posts, a handrail on six sides – is one step: what stands askew looks like something else, so those decide that run along the sides
    const GLEICH = new Map();
    R.forEach((r, i) => {
      if (FUELLT.has(r) || K[i].voll) return;
      const n = [...K[i].form, K[i].b[1] - tief, K[i].b[4] - tief].map(v => round(v * 40)).join() + A[i];
      GLEICH.set(n, [...(GLEICH.get(n) || []), i]);
    });
    for (const L of GLEICH.values()) {
      const gerade = L.filter(i => !schraeg(K[i])),
        Z = new Map();
      if (gerade.length === L.length) continue;
      for (const i of gerade.length ? gerade : L) Z.set(R[i], (Z.get(R[i]) || 0) + 1);
      const r = [...Z].sort((a, b) => b[1] - a[1] || FOLGE.indexOf(a[0]) - FOLGE.indexOf(b[0]))[0][0];
      for (const i of L) if (schraeg(K[i])) R[i] = r;
    }
    // the leaf of a door, whatever it looks like: bau_haus.js knows
    if (H && /^(haus|offen|fass)$/.test(art))
      R.forEach((r, i) => !FUELLT.has(r) && H.trenne(S[i], i) && (R[i] = 'fenster'));
    // what comes whole stands there in one go; only what one fills in oneself comes after it
    if (m === 'bought') R.forEach((r, i) => !FUELLT.has(r) && (R[i] = 'hin'));
    R.forEach((r, i) => je.set(r, [...(je.get(r) || []), i]));
    // posts and what joins them are one step where there are few of them, or too many steps
    const zusammen = (a, b, c) => {
      if (!je.has(a) || !je.has(b)) return;
      const L = [...je.get(a), ...je.get(b)];
      (je.delete(a), je.delete(b), je.set(c, L));
    };
    if (art === 'haus' || (je.size > VIELE && art === 'offen')) zusammen('pfosten', 'balken', 'geruest');
    // (a crumb is no step of its own: it comes with the one before it)
    const p = FOLGE.indexOf('pfosten') + 1,
      folge = ['hin', ...FOLGE.slice(0, p), 'geruest', ...FOLGE.slice(p)];
    if (art === 'haus' && je.has('wand') && je.has('pfosten') && je.get('pfosten').length < 4) zusammen('pfosten', 'wand', 'wand'); // prettier-ignore
    let G = folge.filter(id => je.has(id)).map(id => ({ id, L: je.get(id) }));
    const haut = L => L.reduce((a, i) => a + K[i].l[0] * K[i].l[1], 0),
      ganz = haut(S.map((_, i) => i)),
      BLEIBT = new Set([
        ...[
          'pfosten',
          'geruest',
          'beine',
          'riegel',
          'korb',
          'steine',
          'sandbett',
          'fluegel',
          'haengt',
          'gitter',
          'boden',
        ],
        'hin',
        'fundament',
        'erde',
        'kies',
        'wasser',
        'pflanze',
        'licht',
        'kissen',
        'dach',
        'holz',
        'fenster',
        'gruendach',
        'dazu',
      ]);
    for (let i = 0; i < G.length && G.length > 2; i++) {
      const g = G[i];
      if (BLEIBT.has(g.id) || haut(g.L) > 0.02 * ganz || g.L.length > 7) continue;
      const nach = [ZU[g.id]].flat().map(id => G.find(e => e !== g && e.id === id)).find(Boolean) || G[i - 1] || G[i + 1]; // prettier-ignore
      nach.L = [...nach.L, ...g.L];
      G.splice(i--, 1);
    }
    G = ordne(G, K, N, boden);
    while (G.length > VIELE) {
      // (the two smallest neighbours become one)
      let k = 1;
      for (let i = 2; i < G.length; i++)
        if (G[i].L.length + G[i - 1].L.length < G[k].L.length + G[k - 1].L.length) k = i;
      const [a, b] = [G[k - 1], G[k]];
      G.splice(k - 1, 2, { id: haut(a.L) > haut(b.L) ? a.id : b.id, L: [...a.L, ...b.L] });
    }
    const mehr = (id, L) => je.has(id) && je.get(id).reduce((a, i) => a + (L(i) ? 1 : -1) * haut([i]), 0) > 0,
      metall = i => A[i] === 'metal' || A[i] === 'rust';
    const wie = { ...(ANDERS[art] || {}), ...(art === 'haus' && je.has('geruest') ? ANDERS.hausgeruest : {}), ...(je.has('hin') ? ANDERS.hin : {}) }; // prettier-ignore
    const nimm = (was, ...ids) => ids.forEach(id => (wie[id] = ANDERS[was][id]));
    if (mehr('balken', metall)) nimm('metall', 'balken');
    if (mehr('dachstuhl', metall)) nimm('metall', 'dachstuhl');
    if (mehr('dach', i => A[i] === 'cloth')) nimm('tuch', 'dach');
    if (mehr('latten', i => K[i].l[1] > 0.3)) nimm('felder', 'latten');
    if (art === 'offen' && mehr('pfosten', i => !K[i].kern && !K[i].voll)) nimm('bogen', 'pfosten');
    if (art === 'mauer' && SITZ.test(plan.name)) nimm('bank', 'unten', 'abdeckung');
    if (haengt) nimm('baum', 'haengt');
    if (/tipi|zelt|\btent/i.test(plan.name)) nimm('stangen', 'unten');
    if (/vogel|futter|\bbird/i.test(plan.name)) nimm('futter', 'erde', 'kies');
    // (what burns is no lamp, what lies in a sandbox is no earth)
    if (/sand/i.test(plan.name)) wie.erde = ['Sand', 'Erst wenn der Rahmen steht, kommt der Sand hinein. Vorher würde er weglaufen.'];
    else if (heiss && art !== 'beet' && art !== 'haus') wie.erde = ['Sandbett', 'Ein Bett aus Sand schützt den Boden darunter vor der Hitze.']; // prettier-ignore
    if (/insekt|insect|bienenhotel/i.test(plan.name)) wie.klein = ['Füllung', 'Halme und Hölzer zuletzt, dann hält das Dach sie gleich trocken.']; // prettier-ignore
    // (a lamp is lit, a fire burns)
    const brennt = FEUER.test(plan.name) || (art !== 'haus' && (je.has('holz') || A.some((a, i) => a === 'glow' && plan.mats[S[i].mat].color2))); // prettier-ignore
    if (je.has('licht'))
      wie.licht = brennt && !/leuchte|lampe|licht|\b(lamp|light)/i.test(plan.name) ? ANDERS.mauer.licht : WORTE.licht;
    const hin = G.find(g => g.id === 'hin');
    if (hin) ((hin.weise = weise(K, hin.L)), (wie.hin = WORTE[hin.weise] || WORTE.hin));
    return { made: m, art, steps: G.map(g => ({ id: g.id, name: (wie[g.id] || WORTE[g.id])[0], why: (wie[g.id] || WORTE[g.id])[1], stuecke: g.L, ...(g.weise ? { weise: g.weise } : {}) })) }; // prettier-ignore
  }
  // the plan says it itself. What it gives no step to goes with what it touches; else with what is as high
  function gesagt(plan, S, K, N, boden) {
    const wann = S.map(s => min(s.step || 0, plan.steps.length));
    for (let mal = 0; mal < 6; mal++) {
      let neu = 0;
      const vorher = [...wann];
      S.forEach((s, i) => {
        if (vorher[i]) return;
        const Z = new Map();
        for (const j of N[i]) if (vorher[j]) Z.set(vorher[j], (Z.get(vorher[j]) || 0) + (S[j].mat === s.mat ? 2 : 1));
        if (Z.size) ((wann[i] = [...Z].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]), neu++);
      });
      if (!neu) break;
    }
    wann.forEach((w, i) => {
      if (w) return;
      const nah = S.map((s, j) => j).filter(j => wann[j]).sort((a, b) => abs(K[a].c[1] - K[i].c[1]) - abs(K[b].c[1] - K[i].c[1]))[0]; // prettier-ignore
      wann[i] = nah === undefined ? 1 : wann[nah];
    });
    const G = plan.steps.map((s, k) => ({ id: 's' + (k + 1), k, L: wann.flatMap((w, i) => (w === k + 1 ? [i] : [])) })).filter(g => g.L.length); // prettier-ignore
    // (its order is the one that was said; only within a step what holds comes first)
    const da = new Uint8Array(S.length);
    return G.map(g => {
      const offen = new Set(g.L),
        R = [],
        wert = hand(K),
        nimm = L => {
          for (const i of L.sort((a, b) => wert(a) - wert(b))) (offen.delete(i), (da[i] = 1), R.push(i));
        };
      for (let L; offen.size;) {
        L = [...offen].filter(i => boden(i) || N[i].some(j => da[j]));
        nimm(L.length ? L : [...offen]);
      }
      const { name, why } = plan.steps[g.k];
      return { id: g.id, name, why, eigen: true, stuecke: R };
    });
  }
  const artDes = (plan, s) => (s.is === 'plant' ? 'plant' : (plan.mats[s.mat] || {}).kind || 'wood');
  function film(plan, H = null, L = []) {
    const Q = von(plan, H),
      S = BAUPLAN.stuecke(plan).map((s, i) => {
        const tuer = H && H.trenne(s, i),
          in_ = tuer ? [{ use: 'blatt', k: tuer }] : s.in;
        return { art: artDes(plan, s), ...(in_ ? { in: in_ } : {}), k: koerper(s, plan.fit) };
      });
    // (each piece of a wheel knows which one it belongs to, and its axle; the slabs it is going to stand on lie there already)
    for (const g of Q.steps)
      if (g.weise === 'rollen') {
        const tief = min(...g.stuecke.map(i => S[i].k.b[1]));
        raeder(S.map(s => s.k), g.stuecke).forEach((q, nr) => q.L.forEach(i => (S[i].rad = { nr, a: q.a }))); // prettier-ignore
        for (const i of g.stuecke) if (STEIN.has(S[i].art) && S[i].k.b[4] - tief < 0.12) S[i].liegt = true;
      }
    for (const { st, pos } of L.filter(t => t.mat === '·boden' && t.st && t.st.length)) {
      const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
        nr = S.length;
      for (let i = 0; i < st.length; i += 3) {
        for (let v = st[i + 1] * 3; v < (st[i + 1] + st[i + 2]) * 3; v++) ((b[v % 3] = min(b[v % 3], pos[v])), (b[3 + (v % 3)] = max(b[3 + (v % 3)], pos[v]))); // prettier-ignore
        st[i] = nr;
      }
      const [w, t] = [b[3] - b[0], b[5] - b[2]];
      S.push({ art: 'wood', k: { b, c: [0, 1, 2].map(e => (b[e] + b[3 + e]) / 2), l: [max(w, t), min(w, t), 0], d: ACHSEN[w > t ? 0 : 2], n: ACHSEN[1], kern: true, voll: false, seil: false } }); // prettier-ignore
      // (the first thing one walks on)
      const da = Q.steps.find(s => s.id === 'hin' || s.id === 'boden');
      if (da || Q.steps.length >= VIELE || Q.steps[0].eigen) (da || Q.steps[0]).stuecke.unshift(nr);
      else Q.steps.splice(Q.steps[0].id === 'fundament' ? 1 : 0, 0, { id: 'boden', name: WORTE.boden[0], why: WORTE.boden[1], stuecke: [nr] }); // prettier-ignore
    }
    return { ...Q, S };
  }
  return { von, film, made: plan => made(plan), koerper, WORTE, ANDERS };
})();

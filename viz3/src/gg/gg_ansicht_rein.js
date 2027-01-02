// ===================== feat/garten-ansicht 1: Plan · Vogelblick · Zu Fuß – the pure part (GGAR) =====================
// Falko, 3.12.2026: „diese ganze Menüführung zwischen Draufsicht und Begehen, das muss einfach praktisch und gut sein.“ The three views of
// the garden mode are one picture at three heights: a short flight instead of a cut, the point one looked at stays, „hier stehen“, a
// small plan on foot, a Vogelblick from the side with the freest view. Here is everything that needs no browser: the flight between two
// cameras, where each view goes, the choice of the side, the standing spot, the ground under a ray, the small plan's drawing – tested in
// node (viz3/test/unit/garten_ansicht.test.mjs). The browser part is gg/gg_ansicht.js (GGANSICHT).
// Site coordinates: metres, x east, y north, z up. Angles in degrees; headings as on a compass (0 north, 90 east). A camera pose is
//   { p: [x, y, z], h: heading, n: pitch (−90 straight down – the top of the picture then points along h), fov, nah: near plane,
//     d: how far it looks (the plan: down to the ground, the Vogelblick: to its target; on foot there is none – null) }
import { GGIMBILD } from './gg_im_bild.js';
export const GGAR = (() => {
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, s) => a + (b - a) * s;
  const norm = d => ((d % 360) + 360) % 360;
  // the shorter way round from one heading to another: −180 … 180
  const wrap = d => norm(d + 180) - 180;
  const yawTo = (x, y, tx, ty) => norm(Math.atan2(tx - x, ty - y) / RAD);

  // ---------------- cameras without roll ----------------
  // where a camera with heading h and pitch n looks, and its up vector
  const richtung = (h, n) => [
    Math.sin(h * RAD) * Math.cos(n * RAD),
    Math.cos(h * RAD) * Math.cos(n * RAD),
    Math.sin(n * RAD),
  ];
  const oben = (h, n) => [
    -Math.sin(h * RAD) * Math.sin(n * RAD),
    -Math.cos(h * RAD) * Math.sin(n * RAD),
    Math.cos(n * RAD),
  ];
  // heading and pitch from where a camera looks (f) and its up vector (u); straight down the heading is the top of the picture
  function blick(f, u) {
    const L = Math.hypot(f[0], f[1], f[2]) || 1,
      z = clamp(f[2] / L, -1, 1),
      n = Math.asin(z) / RAD;
    if (Math.hypot(f[0], f[1]) / L > 1e-4) return { h: norm(Math.atan2(f[0], f[1]) / RAD), n };
    const s = z < 0 ? 1 : -1;
    return { h: norm(Math.atan2(s * u[0], s * u[1]) / RAD), n };
  }

  // ---------------- the flight ----------------
  // eased progress 0 … 1 of the time 0 … 1: starts and lands softly, never goes back
  const ease = t => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const punkt = (A, d) => {
    const f = richtung(A.h, A.n);
    return [A.p[0] + f[0] * d, A.p[1] + f[1] * d, A.p[2] + f[2] * d];
  };
  // how far a pose on foot looks: to the point of its line of sight nearest to q
  function weit(A, q) {
    const f = richtung(A.h, A.n);
    return clamp((q[0] - A.p[0]) * f[0] + (q[1] - A.p[1]) * f[1] + (q[2] - A.p[2]) * f[2], 2, 40);
  }
  // The camera at the eased progress s between the poses A and B. Not position and direction for themselves: the point looked at moves
  // straight from A's to B's and stays in the middle of the picture; the camera keeps behind it by a distance that changes evenly and
  // above it by a height that changes by the same factor in the same time (so a long way down feels as even as a short one) – lifting
  // off, it rises over the walker like a lift instead of swinging out backwards. No roll: the horizon stays level. The heading turns
  // most where the view is steep (looking straight down, a turn only spins the picture): lifting off, the plan turns north at the end –
  // landing, at the start. boden(x, y) (optional) keeps the camera above the ground on the way. s ≤ 0 is A, s ≥ 1 is B – exactly.
  // steil (v25-erleben, 0: evenly) keeps it up longer, then it comes down more steeply – over the crowns instead of through them.
  function flug(A, B, s, boden, steil = 0) {
    const ende = Q => ({
      p: Q.p.slice(),
      h: norm(Q.h),
      n: Q.n,
      fov: Q.fov,
      nah: Q.nah,
      d: Q.d > 0 ? Q.d : null,
      f: richtung(Q.h, Q.n),
      u: oben(Q.h, Q.n),
    });
    if (!(s > 0)) return ende(A);
    if (s >= 1) return ende(B);
    const fa = A.d > 0,
      fb = B.d > 0;
    let dA = 8,
      dB = 8;
    if (fa && fb) {
      dA = A.d;
      dB = B.d;
    } else if (fb) {
      dB = B.d;
      dA = weit(A, punkt(B, dB));
    } else if (fa) {
      dA = A.d;
      dB = weit(B, punkt(A, dA));
    }
    const LA = punkt(A, dA),
      LB = punkt(B, dB),
      k = 4 * s * (1 - s);
    // from one place on foot to another: a hop over what stands between, looking down a little on the way
    const hop = fa || fb ? 0 : clamp(Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) * 0.3 - 0.6, 0, 12);
    // behind (rho) and above (z) the point looked at; z in a scale that is even near the ground and by factors high up
    const KZ = 2,
      zA = -dA * Math.sin(A.n * RAD),
      zB = -dB * Math.sin(B.n * RAD),
      rho = lerp(dA * Math.cos(A.n * RAD), dB * Math.cos(B.n * RAD), s),
      e = clamp((Math.abs(B.n) - Math.abs(A.n)) / 60, -1, 1),
      w = e >= 0 ? Math.pow(s, 1 + e) : 1 - Math.pow(1 - s, 1 - e),
      h = A.h + wrap(B.h - A.h) * w,
      // (the height goes by its own share of the way: evenly, or late)
      sz = steil ? Math.pow(s, 1 + steil) : s,
      L = [lerp(LA[0], LB[0], s), lerp(LA[1], LB[1], s), lerp(LA[2], LB[2], sz) + 0.6 * hop * k],
      p = [
        L[0] - Math.sin(h * RAD) * rho,
        L[1] - Math.cos(h * RAD) * rho,
        L[2] + KZ * Math.sinh(lerp(Math.asinh(zA / KZ), Math.asinh(zB / KZ), sz)) + 0.4 * hop * k,
      ];
    if (boden) {
      // never under the ground on the way; at both ends the cameras are what they are
      const g = boden(p[0], p[1]);
      if (Number.isFinite(g) && p[2] < g + 0.3) p[2] += (g + 0.3 - p[2]) * Math.min(1, 2 * k);
    }
    const n = -Math.atan2(p[2] - L[2], rho) / RAD;
    return {
      p,
      h: norm(h),
      n,
      fov: lerp(A.fov, B.fov, s),
      nah: A.nah * Math.pow(B.nah / A.nah, s),
      d: Math.hypot(rho, p[2] - L[2]),
      f: richtung(h, n),
      u: oben(h, n),
    };
  }
  // seconds a flight takes: about 0.6 – a small change of view is quicker, a wide swing round a thing (both views flat, the heading far
  // apart) a little slower, no change needs none
  function dauer(A, B) {
    const gap = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]),
      dn = Math.abs(B.n - A.n),
      dh = Math.abs(wrap(B.h - A.h));
    if (gap < 0.05 && dn < 0.5 && dh < 0.5 && Math.abs(B.fov - A.fov) < 0.5) return 0;
    const swing = (dh / 180) * Math.cos(Math.max(Math.abs(A.n), Math.abs(B.n)) * RAD);
    return 0.42 + 0.26 * Math.min(1, Math.max(gap / 40, dn / 90, dh / 180)) + 0.18 * swing;
  }

  // ---------------- where each view goes ----------------
  // the garden's frame from its boundary (lage: L – core/gartenrahmen.js LAGE – measures it along the garden's own axes: x0 … y1, w, h are
  // the drawing's then, cx, cy the middle where it lies; hin(x, y): a point given → in the frame's axes; vek(r, u): a way right, up → ground)
  // site: a garden may say itself what has to be in the picture (site.punkte [[x, y, z] …]) and from where one looks at it (site.seite, a heading)
  function rahmen(grenze, L, site) {
    if (L && L.an) {
      const g = rahmen(
          grenze.map(p => L.zurueck(p[0], p[1])),
          null,
          site
        ),
        c = L.nach(g.cx, g.cy),
        o = L.nach(0, 0);
      return Object.assign(g, {
        cx: c[0],
        cy: c[1],
        achse: L.az(0),
        hin: (x, y) => L.zurueck(x, y),
        her: (x, y) => L.nach(x, y),
        vek: (r, u) => {
          const p = L.nach(r, u);
          return [p[0] - o[0], p[1] - o[1]];
        },
      });
    }
    const xs = grenze.map(p => p[0]),
      ys = grenze.map(p => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const g = { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    return site && site.punkte ? Object.assign(g, { punkte: site.punkte, seite: site.seite }) : g;
  }
  // the plan with the whole garden in a picture of W × H px, of which rand px at each side { l, r, t, b } are covered by panels:
  // its centre and the height of the picture in metres (P.tx, P.ty, P.th)
  function planGanz(g, W, H, rand) {
    const R = Object.assign({ l: 0, r: 0, t: 0, b: 0 }, rand || {}),
      mpp = Math.min(
        Math.max((g.h + 4) / Math.max(160, H - R.t - R.b), (g.w + 4) / Math.max(160, W - R.l - R.r)) * 1.04,
        (g.punkte ? 900 : 168) / Math.max(1, H)
      );
    const s = [((R.r - R.l) / 2) * mpp, ((R.t - R.b) / 2) * mpp],
      v = g.vek ? g.vek(s[0], s[1]) : s; // lage
    return { tx: g.cx + v[0], ty: g.cy + v[1], th: mpp * H };
  }
  // the whole garden in the Vogelblick: from west-south-west, 38° high, 68 m away (as the frame's GG.ansicht('vogel', { ganz }) shows it)
  const R_GANZ = 68,
    EL_GANZ = 38,
    AZ_GANZ = 250;
  // where it stands for that: { r, x, y } – the usual distance over the garden's middle, or as the garden asks for it (g.punkte)
  function vogelGanz(c, az, el) {
    const g = c.garten,
      rmax = Math.max(8, c.orbmax || 70);
    if (!g.punkte) return { r: Math.min(rmax, R_GANZ), x: g.cx, y: g.cy };
    const z = c.boden ? c.boden(g.cx, g.cy) : 0;
    return GGIMBILD.rahme(g.punkte, {
      az,
      el,
      W: c.W,
      H: c.H,
      rand: c.rand,
      z: (Number.isFinite(z) ? z : 0) + 1,
      rmax,
    });
  }
  // What a view is asked to show (c):
  //   von     the view of now: 'top' | 'orbit' | 'walk'
  //   P       { x, y, feet, yaw, pitch, tx, ty, th, tgt: [x, y, z], r, az, el } – the walker, the plan, the Vogelblick as they are
  //   fokus   the thing to look at or null: { x, y, z: ground, gr: its largest side, h, front: where its front looks or null, klein,
  //           flach, r, el0: distance and height of its Vogelblick when not by its size, vor: { x, y } the spot before its door,
  //           fest: { tgt, r, az, el } a fixed Vogelblick (the pavilion) }
  //   ort     { x, y, yaw, r, frei } an explicit place („hier stehen“, a click in the small plan; r: the Vogelblick's distance; frei: from the side it is seen from,
  //           true or [[x, y] …] what of it is to be seen) or null
  //   garten  rahmen(boundary);  W, H, rand  the picture and what covers it;  weit: W by the free width (a chosen thing from farther);
  //   orbmax, topmax  the limits of the game's cameras
  //   boden(x, y) → height of the ground;  eigen: { az, el } the side the user turned the Vogelblick to, or null
  //   kam: { h } the heading of the camera of now;  planAlt: { tx, ty, th } the plan as it was left;
  //   planZurueck: the Vogelblick came from that plan and was not moved since – the plan comes back exactly as it was left
  //   unberuehrt: the view still shows what the last change set;  start: { x, y, yaw, pitch } the garden's usual place to begin;
  //   daheim: the walker stands where one can go back to (in or next to the garden);  ganz: the whole garden is asked for
  // the plan: over the walker, else around what the Vogelblick looked at; the whole garden from a Vogelblick of the whole garden
  function zielPlan(c) {
    const P = c.P,
      G = planGanz(c.garten, c.W, c.H, c.rand),
      lim = th => clamp(th, 16, Math.min(c.topmax || 170, 170)),
      alt = c.planAlt && c.planAlt.th > 0 ? c.planAlt.th : 0;
    if (c.ganz) return { mode: 'top', tx: G.tx, ty: G.ty, th: G.th, ganz: true };
    if (c.ort) return { mode: 'top', tx: c.ort.x, ty: c.ort.y, th: lim(alt ? Math.min(alt, 44) : 44) };
    if (c.von === 'walk') {
      const th = clamp(alt || 56, 30, 64);
      // (a small garden that fits into that picture is shown whole, with oneself in it: on a phone an allotment lay half under the bar above, 2.1.2027)
      if (c.daheim && G.th <= th) return { mode: 'top', tx: G.tx, ty: G.ty, th: G.th, ganz: true };
      return { mode: 'top', tx: P.x, ty: P.y, th };
    }
    if (c.von === 'orbit' && c.planZurueck && alt && !c.fokus)
      return { mode: 'top', tx: c.planAlt.tx, ty: c.planAlt.ty, th: alt, zurueck: true };
    if (c.von === 'orbit') {
      const far = P.r >= 0.85 * vogelGanz(c, P.az, P.el).r,
        mid = Math.hypot(P.tgt[0] - c.garten.cx, P.tgt[1] - c.garten.cy) < (c.garten.punkte ? 0.4 * P.r : 14);
      if (!(far && mid)) return { mode: 'top', tx: P.tgt[0], ty: P.tgt[1], th: lim(P.r / 0.6) };
    }
    return { mode: 'top', tx: G.tx, ty: G.ty, th: G.th, ganz: true };
  }
  // the Vogelblick: a chosen thing from the side with the freest view (wahl(ding, r) → { az, el }), from the walk over the walker and
  // looking the walker's way, from the plan around its centre; at first and from a plan of the whole garden: the whole garden
  // how near one has to go to see what is gr metres large (a phone: hoch points high, and it stands weit metres away): so that it is as large as two fingertips; null when one sees it well
  // enough from here: not smaller than ab points
  function nahGenug({ gr, weit, hoch, fov, ab = 44 }) {
    const je = hoch / (2 * Math.tan((fov * Math.PI) / 360)), // points a metre, a metre away
      r = clamp((gr * je) / 80, 11, 34);
    return (gr * je) / weit < ab && r < 0.8 * weit ? r : null;
  }
  function zielVogel(c, wahl, seite) {
    const P = c.P,
      g = c.garten,
      F = c.fokus,
      z = (x, y) => {
        const v = c.boden ? c.boden(x, y) : 0;
        return Number.isFinite(v) ? v : 0;
      },
      eig = c.eigen || {},
      azG = g.seite ?? AZ_GANZ + (g.achse || 0), // lage: the usual side turns with the garden
      rmax = Math.max(8, c.orbmax || 70);
    const ganz = () => {
      const az = norm(eig.az ?? azG),
        el = eig.el ?? EL_GANZ,
        V = vogelGanz(c, az, el);
      return { mode: 'orbit', tgt: [V.x, V.y, z(g.cx, g.cy) + 1], r: V.r, az, el, ganz: true };
    };
    if (c.ganz) return ganz();
    if (F && F.fest) return Object.assign({ mode: 'orbit' }, F.fest, { tgt: F.fest.tgt.slice() });
    if (F) {
      // farther when panels cover the sides of the picture (weit: the picture's width by its free width, up to 1.7)
      const r = clamp((F.r > 0 ? F.r : Math.max(F.klein ? 5.5 : 9, F.gr * 2.6)) * clamp(c.weit || 1, 1, 1.7), 4, rmax),
        el0 = F.el0 > 0 ? F.el0 : F.flach ? 30 : F.klein ? 22 : 16,
        w = wahl
          ? wahl(Object.assign({ el0 }, F), r)
          : { az: (Number.isFinite(F.front) ? F.front : 197) + 28, el: el0 };
      return {
        mode: 'orbit',
        tgt: [F.x, F.y, F.z + (F.klein || F.flach ? 0.6 : clamp(F.h * 0.45, 0.6, 1.2))],
        r,
        az: norm(w.az),
        el: w.el,
      };
    }
    // (planer, seite: where a house or a crown stands in the way, from another side – freieSeite)
    const frei = Z => (seite ? Object.assign(Z, seite(Z, c.ort && c.ort.frei)) : Z);
    if (c.ort)
      return (c.ort.frei ? frei : Z => Z)({
        mode: 'orbit',
        tgt: [c.ort.x, c.ort.y, z(c.ort.x, c.ort.y) + 1],
        r: clamp(c.ort.r > 0 ? c.ort.r : 22, 4, rmax),
        az: norm(c.ort.az ?? eig.az ?? azG),
        el: c.ort.el ?? eig.el ?? 26,
      });
    // (a picture higher than wide, a phone: from 20 m away it is a piece of lawn eleven metres across, so from farther)
    if (c.von === 'walk')
      return frei({ mode: 'orbit', tgt: [P.x, P.y, P.feet + 1.2], r: Math.min(rmax, 20 * clamp((1.25 * c.H) / Math.max(1, c.W), 1, 2.2) || 20), az: norm(P.yaw + 180), el: 30 }); // prettier-ignore
    if (c.von === 'top' && P.th < 0.8 * planGanz(g, c.W, c.H, c.rand).th)
      return frei({
        mode: 'orbit',
        tgt: [P.tx, P.ty, z(P.tx, P.ty) + 1],
        r: clamp(P.th * 0.6, 8, Math.min(rmax, 70)),
        az: norm(eig.az ?? azG),
        el: eig.el ?? 32,
      });
    return ganz();
  }
  // On foot: at an explicit place („hier stehen“) looking the way the camera looked; before the door of a chosen building; six to
  // nine metres before another thing, looking at it; where the walker stood when the view was not moved; else before what the view
  // shows now, on the camera's side. platz(x, y, zu) → { x, y } the nearest free spot (towards zu when the spot itself is taken).
  function zielFuss(c, platz, gut) {
    const P = c.P,
      F = c.fokus,
      frei = platz || ((x, y) => ({ x, y })),
      schau = gut || ((x, y, yaw) => ({ x, y, yaw, neu: false })),
      vor = (X, Y, gr, hh, a) => {
        const dist = clamp(4.5 + gr * 0.75, 6, 9),
          sx = Math.sin(a * RAD),
          cy = Math.cos(a * RAD),
          q = frei(X + sx * dist, Y + cy * dist, [X + sx * (dist + 8), Y + cy * (dist + 8)]);
        return {
          mode: 'walk',
          x: q.x,
          y: q.y,
          yaw: yawTo(q.x, q.y, X, Y),
          pitch: clamp(Math.atan2(hh * 0.5 - 1.5, Math.hypot(X - q.x, Y - q.y)) / RAD, -8, 10),
        };
      };
    if (c.ort) {
      const q = frei(c.ort.x, c.ort.y, c.von === 'walk' ? [P.x, P.y] : null);
      let yaw = (c.garten && c.garten.achse) || 0;
      if (Number.isFinite(c.ort.yaw)) yaw = c.ort.yaw;
      else if (c.von === 'walk') yaw = P.yaw;
      else if (c.von === 'orbit') yaw = c.kam ? c.kam.h : P.az + 180;
      else {
        // from the plan, which looks straight down: towards what is chosen, else towards the middle of the plan, else north as the plan
        const t =
          F && Math.hypot(F.x - q.x, F.y - q.y) > 2
            ? [F.x, F.y]
            : Math.hypot(P.tx - q.x, P.ty - q.y) > 4
              ? [P.tx, P.ty]
              : null;
        if (t) yaw = yawTo(q.x, q.y, t[0], t[1]);
      }
      return { mode: 'walk', x: q.x, y: q.y, yaw: norm(yaw), pitch: -3 };
    }
    if (F && F.vor) {
      const q = frei(F.vor.x, F.vor.y, [2 * F.vor.x - F.x, 2 * F.vor.y - F.y]),
        same = Math.hypot(q.x - F.vor.x, q.y - F.vor.y) < 0.05;
      return {
        mode: 'walk',
        x: q.x,
        y: q.y,
        yaw: same && Number.isFinite(F.front) ? norm(F.front + 180) : yawTo(q.x, q.y, F.x, F.y),
        pitch: Number.isFinite(F.vor.pitch) ? F.vor.pitch : -2,
      };
    }
    if (F) {
      const a = Number.isFinite(F.front)
        ? F.front
        : c.von === 'orbit'
          ? P.az
          : c.von === 'walk' && Math.hypot(P.x - F.x, P.y - F.y) > 1
            ? yawTo(F.x, F.y, P.x, P.y)
            : 180;
      return vor(F.x, F.y, F.gr, F.h, a);
    }
    if (c.von === 'walk') return { mode: 'walk', x: P.x, y: P.y, yaw: P.yaw, pitch: P.pitch, bleibt: true };
    // (planer) … as long as there is room for him and something to see (guterPlatz)
    if (c.unberuehrt) {
      // (where he walked himself he may look at a wall: only out of the leaves)
      const s = c.daheim ? P : c.start,
        selbst = c.daheim && !(c.start && Math.hypot(P.x - c.start.x, P.y - c.start.y) < 0.5),
        q = s && schau(s.x, s.y, s.yaw, selbst);
      if (q && q.neu) return { mode: 'walk', x: q.x, y: q.y, yaw: q.yaw, pitch: -3 };
      if (c.daheim) return { mode: 'walk', x: P.x, y: P.y, yaw: P.yaw, pitch: P.pitch, bleibt: true };
      if (c.start) return Object.assign({ mode: 'walk' }, c.start);
    }
    const Z =
        c.von === 'top'
          ? vor(P.tx, P.ty, P.th * 0.14, 3, 180 + (c.garten.achse || 0))
          : vor(P.tgt[0], P.tgt[1], P.r * 0.3, 3, P.az),
      q = schau(Z.x, Z.y, Z.yaw);
    return q.neu ? { mode: 'walk', x: q.x, y: q.y, yaw: q.yaw, pitch: -3 } : Z;
  }

  // ---------------- the side with the freest view ----------------
  const inPoly = (x, y, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  const segX = (a, b, c, d) => {
    const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
  };
  // does the sight line a → b pass through a crown { x, y, z: its middle, rh, rv } (an ellipsoid) …
  function durchKrone(a, b, K) {
    const k = K.rh / Math.max(0.05, K.rv),
      o = [a[0] - K.x, a[1] - K.y, (a[2] - K.z) * k],
      d = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * k],
      A = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
      Bq = 2 * (o[0] * d[0] + o[1] * d[1] + o[2] * d[2]),
      C = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - K.rh * K.rh;
    if (C <= 0) return true;
    if (A < 1e-12) return false;
    const D = Bq * Bq - 4 * A * C;
    if (D < 0) return false;
    const t = (-Bq - Math.sqrt(D)) / (2 * A);
    return t >= 0 && t <= 1;
  }
  // … or through a body { poly: [[x, y], …], z0, z1 } (a building as its footprint drawn up to its height)
  function durchKoerper(a, b, K) {
    let t0 = 0,
      t1 = 1;
    const dz = b[2] - a[2];
    if (Math.abs(dz) < 1e-9) {
      if (a[2] < K.z0 || a[2] > K.z1) return false;
    } else {
      const ta = (K.z0 - a[2]) / dz,
        tb = (K.z1 - a[2]) / dz;
      t0 = Math.max(t0, Math.min(ta, tb));
      t1 = Math.min(t1, Math.max(ta, tb));
      if (t0 > t1) return false;
    }
    const p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0],
      q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
    if (inPoly(p[0], p[1], K.poly) || inPoly(q[0], q[1], K.poly)) return true;
    for (let i = 0; i < K.poly.length; i++) if (segX(p, q, K.poly[i], K.poly[(i + 1) % K.poly.length])) return true;
    return false;
  }
  // The side to look at a thing from. ding: { x, y, z: ground, gr: its largest side, h, front: where its front looks (null: none),
  // el0: the usual height of the view }; r: the camera's distance; hind: { kronen: [{ x, y, z, rh, rv }], koerper: [{ poly, z0, z1 }] }
  // – the trees of today and the buildings as simple shapes. Candidates in the order one would choose them: the front a little from
  // the side (± 28°), more from the side (± 70°), the back; each at the usual height first, then higher (up to 35°). The first one with
  // every sight line free wins; else the one with the most free lines – a small plus for the earlier ones.
  // → { az, el, frei: share of free sight lines (0 … 1), liste: [{ az, el, frei }] }
  function besteRichtung(D, r, hind, o = {}) {
    const fr = Number.isFinite(D.front) ? D.front : (o.az0 ?? 225) - 28,
      el0 = clamp(D.el0 ?? 16, 4, 60),
      ELS = [el0, 28, 35].filter((e, i) => i === 0 || e > el0 + 3),
      AZS = [28, -28, 70, -70, 180],
      K = (hind && hind.kronen) || [],
      B = (hind && hind.koerper) || [],
      hh = Math.max(0.3, D.h || 1),
      q = Math.max(0.3, (D.gr || 1) * 0.3),
      tz = D.z + (D.klein || D.flach ? 0.6 : clamp(hh * 0.45, 0.6, 1.2)),
      // what shall be seen of the thing: its middle, its top, four points around it
      pts = [
        [D.x, D.y, D.z + hh * 0.5],
        [D.x, D.y, D.z + hh * 0.95],
        [D.x + q, D.y, D.z + hh * 0.4],
        [D.x - q, D.y, D.z + hh * 0.4],
        [D.x, D.y + q, D.z + hh * 0.4],
        [D.x, D.y - q, D.z + hh * 0.4],
        [D.x, D.y, D.z + 0.15],
      ],
      liste = [];
    let best = null;
    ELS.forEach((el, ie) => {
      AZS.forEach((da, ia) => {
        const az = norm(fr + da),
          c = [
            D.x + Math.sin(az * RAD) * Math.cos(el * RAD) * r,
            D.y + Math.cos(az * RAD) * Math.cos(el * RAD) * r,
            tz + Math.sin(el * RAD) * r,
          ];
        let free = 0;
        for (const p of pts) if (!K.some(k => durchKrone(c, p, k)) && !B.some(b => durchKoerper(c, p, b))) free++;
        const e = { az, el, frei: free / pts.length },
          wert = e.frei - 0.03 * ia - 0.05 * ie;
        liste.push(e);
        if (!best || wert > best.wert + 1e-9) best = { e, wert };
      });
    });
    return { az: best.e.az, el: best.e.el, frei: best.e.frei, liste };
  }
  // (planer, 28.12.2026) The Vogelblick Z { tgt: [x, y, z], r, az, el } of a place, from where one sees that place: whoever had walked beside the neighbour's
  // house saw its roof and nothing else. Counted are the lines to the ground round the middle that pass no crown and no house of H (as above). The side asked for
  // stays when two thirds of them are free; else the best of the sides beside it, each also from higher up (a courtyard). → { az, el }
  // o.punkte [[x, y, z] …]: what is to be seen there (a table, a grill, whoever sits round them) – then those lines count, four of five have to be free, and
  // it may also be from lower down: under the crown of the tree they sit under
  function freieSeite(Z, H, o = {}) {
    const [x, y, z] = Z.tgt,
      k = o.kreis ?? clamp(Z.r * 0.3, 3, 9),
      was = o.punkte && o.punkte.length ? o.punkte : null,
      pts = was || [[x, y, z]];
    if (!was)
      for (let i = 0; i < 8; i++)
        pts.push([x + Math.sin((i * Math.PI) / 4) * k * (i % 2 ? 1 : 0.55), y + Math.cos((i * Math.PI) / 4) * k * (i % 2 ? 1 : 0.55), z - 0.8]); // prettier-ignore
    // (a forest far away is in nobody's way)
    const weit = Math.max(Z.r, ...pts.map(p => Math.hypot(p[0] - x, p[1] - y))),
      kronen = H.kronen.filter(q => Math.hypot(q.x - x, q.y - y) < weit + q.rh);
    const frei = (az, el) => {
      const c = [
        x + Math.sin(az * RAD) * Math.cos(el * RAD) * Z.r,
        y + Math.cos(az * RAD) * Math.cos(el * RAD) * Z.r,
        z + Math.sin(el * RAD) * Z.r,
      ];
      let n = 0;
      for (const p of pts)
        if (!H.koerper.some(b => durchKoerper(c, p, b)) && !kronen.some(q => durchKrone(c, p, q))) n++;
      return n / pts.length;
    };
    if (frei(Z.az, Z.el) >= (o.genug ?? (was ? 0.8 : 0.66))) return { az: Z.az, el: Z.el };
    let best = null;
    for (const el of [Z.el, Z.el + 9, Z.el + 20, Z.el + 34, ...(was ? [Z.el - 9] : [])])
      for (const d of [0, 25, -25, 50, -50, 75, -75, 105, -105, 140, -140, 180]) {
        // (a quarter turn is worth two of the nine lines, twenty degrees higher one)
        const wert = frei(Z.az + d, el) - Math.abs(d) / 400 - Math.abs(el - Z.el) / 180;
        if (!best || wert > best.wert + 1e-9) best = { az: norm(Z.az + d), el, wert };
      }
    return { az: best.az, el: best.el };
  }

  // ---------------- the standing spot ----------------
  // The nearest spot to (x, y) where frei(x, y) holds: itself, else on rings around it (every 0.4 m up to o.weit), on each ring first
  // towards o.zu ([x, y]), then to both sides of it. → { x, y, d: how far it was moved, ok }
  function freierPlatz(x, y, frei, o = {}) {
    if (frei(x, y)) return { x, y, d: 0, ok: true };
    const max = o.weit ?? 16,
      st = o.schritt ?? 0.4,
      a0 = o.zu && Math.hypot(o.zu[0] - x, o.zu[1] - y) > 1e-6 ? Math.atan2(o.zu[0] - x, o.zu[1] - y) : 0;
    for (let r = st; r <= max + 1e-9; r += st) {
      const n = Math.max(8, Math.ceil((2 * Math.PI * r) / 0.5));
      for (let i = 0; i < n; i++) {
        const k = i % 2 ? (i + 1) / 2 : -i / 2,
          a = a0 + (k * 2 * Math.PI) / n,
          px = x + Math.sin(a) * r,
          py = y + Math.cos(a) * r;
        if (frei(px, py)) return { x: px, y: py, d: r, ok: true };
      }
    }
    return { x, y, d: 0, ok: false };
  }
  // distance of a point to a polygon's edge (0 on it)
  function polyAbstand(x, y, poly) {
    let d = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        ux = b[0] - a[0],
        uy = b[1] - a[1],
        l2 = ux * ux + uy * uy,
        t = l2 ? clamp(((x - a[0]) * ux + (y - a[1]) * uy) / l2, 0, 1) : 0;
      d = Math.min(d, Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y));
    }
    return d;
  }
  // may one stand at (x, y)? L: { haeuser: [poly, …] with a margin rand, nass(x, y) the water, fest(x, y) what stands in the way }
  function stehFrei(x, y, L) {
    if (L.nass && L.nass(x, y)) return false;
    const m = L.rand ?? 0.45;
    for (const poly of L.haeuser || []) if (inPoly(x, y, poly) || polyAbstand(x, y, poly) < m) return false;
    return !(L.fest && L.fest(x, y));
  }

  // ---------------- a good place to stand ----------------
  // (planer, 28.12.2026) Whoever goes on foot after a whole garden was laid down stood where there had been lawn: inside a new shrub, nothing but leaves before
  // his eyes. So nobody stands in leaves, and the first look goes to where there is something to see.
  // stands one in the leaves of K { x, y, z: its middle, rh, rv } at (x, y), the ground there at g? From the knee to over the head, an arm's length away from
  // them; what is lower is stepped over, not into
  function imLaub(x, y, g, K) {
    const d = Math.hypot(x - K.x, y - K.y);
    if (d > K.rh + 0.35 || K.z + K.rv < g + 0.05) return false;
    if (K.z + K.rv < g + 0.5) return d < K.rh + 0.05;
    const q = 1 - ((clamp(K.z, g + 0.4, g + 1.9) - K.z) / K.rv) ** 2;
    return q > 0 && d < K.rh * Math.sqrt(q) + 0.35;
  }
  // how far one sees from the eye o = [x, y, z], level, along the heading a: up to the first crown or house of H (as in besteRichtung), at most weit metres
  function sicht(o, a, H, weit = 12) {
    const sx = Math.sin(a * RAD),
      sy = Math.cos(a * RAD);
    let t = weit;
    for (const K of H.kronen) {
      const dx = K.x - o[0],
        dy = K.y - o[1],
        r2 = K.rh * K.rh * (1 - ((o[2] - K.z) / K.rv) ** 2),
        l = dx * sx + dy * sy,
        d2 = dx * dx + dy * dy;
      if (!(r2 > 0)) continue;
      if (d2 < r2) return 0;
      if (l > 0 && d2 - l * l < r2) t = Math.min(t, l - Math.sqrt(r2 - d2 + l * l));
    }
    for (const B of H.koerper) {
      if (o[2] < B.z0 || o[2] > B.z1) continue;
      for (let i = 0; i < B.poly.length; i++) {
        const p = B.poly[i],
          q = B.poly[(i + 1) % B.poly.length],
          ex = q[0] - p[0],
          ey = q[1] - p[1],
          n = sx * ey - sy * ex;
        if (Math.abs(n) < 1e-9) continue;
        const s = ((p[0] - o[0]) * ey - (p[1] - o[1]) * ex) / n,
          v = ((p[0] - o[0]) * sy - (p[1] - o[1]) * sx) / n;
        if (s > 0 && v >= 0 && v <= 1) t = Math.min(t, s);
      }
    }
    return t;
  }
  // the place next to (x, y) from which one sees something, looking about where yaw points: { x, y, yaw, neu: not the one asked for }.
  // o: { frei(x, y), boden(x, y), H, weg(x, y): a path, which is a little better than the lawn, hinter: metres the camera follows behind the figure (0: one's
  //      own eyes), weit: how far away at most (9 m), genug: a view this long is good enough (4.5 m) }
  function guterPlatz(x, y, yaw, o) {
    const hinter = o.hinter || 0,
      // the mean of what one sees in a picture 75° wide. What stands between the camera and the figure leaves nothing to see there
      bild = (px, py, a) => {
        // (a hand below the eyes: a hedge that just reaches them hides the figure)
        const auge = [px - Math.sin(a * RAD) * hinter, py - Math.cos(a * RAD) * hinter, o.boden(px, py) + 1.4];
        let s = 0;
        for (let k = -5; k <= 5; k++) s += Math.max(0, sicht(auge, a + k * 7.5, o.H, 12 + hinter) - hinter);
        return s / 11;
      };
    if (o.frei(x, y) && bild(x, y, yaw) >= (o.genug ?? 4.5)) return { x, y, yaw, neu: false };
    let best = null;
    for (let r = 0; r <= (o.weit ?? 9) + 1e-9; r += 0.9) {
      const n = r ? Math.max(8, Math.ceil(r * 3.5)) : 1;
      for (let i = 0; i < n; i++) {
        const w = (i * 2 * Math.PI) / n,
          px = x + Math.sin(w) * r,
          py = y + Math.cos(w) * r;
        if (!o.frei(px, py)) continue;
        // a step to the side costs a little, a quarter turn two metres of view
        const hier = (o.weg && o.weg(px, py) ? 1 : 0) - r * 0.35;
        for (let d = -180; d < 180; d += 15) {
          const wert = hier - Math.abs(d) / 45;
          if (best && wert + 12 <= best.wert) continue;
          const g = wert + bild(px, py, yaw + d);
          if (!best || g > best.wert) best = { x: px, y: py, yaw: norm(yaw + d), wert: g };
        }
      }
    }
    return best ? { x: best.x, y: best.y, yaw: best.yaw, neu: true } : { x, y, yaw, neu: false };
  }

  // ---------------- the ground under a ray ----------------
  // where the ray from o along the unit vector d meets the ground hoehe(x, y): [x, y, z], or null within max metres
  function strahlBoden(o, d, hoehe, max = 900) {
    const H = t => o[2] + d[2] * t - hoehe(o[0] + d[0] * t, o[1] + d[1] * t);
    let t0 = 0,
      h0 = H(0);
    if (!(h0 > 0)) return null;
    while (t0 < max) {
      const t = t0 + clamp(h0 * 0.5, 0.25, 12),
        h = H(t);
      if (!(h > 0)) {
        let a = t0,
          b = t;
        for (let i = 0; i < 26; i++) {
          const m = (a + b) / 2;
          if (H(m) > 0) a = m;
          else b = m;
        }
        return [o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b];
      }
      t0 = t;
      h0 = h;
    }
    return null;
  }
  // the wheel in the Vogelblick: closer to or away from the ground point G under the pointer, which stays under the pointer
  function zoomZu(tgt, r, G, k, rmin, rmax) {
    const r2 = clamp(r * k, rmin, rmax),
      q = r2 / r;
    if (!G) return { tgt: tgt.slice(), r: r2 };
    return { tgt: [G[0] + (tgt[0] - G[0]) * q, G[1] + (tgt[1] - G[1]) * q, G[2] + (tgt[2] - G[2]) * q], r: r2 };
  }

  // ---------------- the small plan on foot ----------------
  // the garden upright in a picture of W × H px: zu(x, y) → [px, py], von(px, py) → [x, y]
  function miniMass(g, W, H, pad = 8) {
    const sc = Math.min((W - 2 * pad) / g.w, (H - 2 * pad) / g.h),
      ox = pad + (W - 2 * pad - g.w * sc) / 2,
      oy = pad + (H - 2 * pad - g.h * sc) / 2;
    return {
      sc,
      W,
      H,
      achse: g.achse || 0, // lage: the small plan stands along the garden, too
      zu: (x, y) => {
        const q = g.hin ? g.hin(x, y) : [x, y];
        return [ox + (q[0] - g.x0) * sc, oy + (g.y1 - q[1]) * sc];
      },
      von: (px, py) => {
        const q = [g.x0 + (px - ox) / sc, g.y1 - (py - oy) / sc];
        return g.her ? g.her(q[0], q[1]) : q;
      },
    };
  }
  const P2 = (M, L) =>
    L.map(p => M.zu(p[0], p[1]))
      .map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1))
      .join(' ');
  // what stands still in it: L: { grenze, bach: [[x, y], …], wege: [[[x, y], …], …], haeuser: [poly], dinge: [{ poly, art: 'teich' |
  // 'flaeche' | 'bau', an }], pflanzen: [{ x, y, r }] } → SVG
  function miniBild(M, L) {
    let h = `<polygon class="gg-ansicht-m-garten" points="${P2(M, L.grenze)}"/>`;
    for (const w of L.wege || []) if (w.length > 1) h += `<polyline class="gg-ansicht-m-weg" points="${P2(M, w)}"/>`;
    if (L.bach && L.bach.length > 1) h += `<polyline class="gg-ansicht-m-bach" points="${P2(M, L.bach)}"/>`;
    // what lies (areas, a pond) under what stands
    const D = L.dinge || [];
    for (const d of D.filter(q => q.art !== 'bau'))
      h += `<polygon class="gg-ansicht-m-${d.art}${d.an ? ' an' : ''}" points="${P2(M, d.poly)}"/>`;
    for (const p of L.pflanzen || []) {
      const c = M.zu(p.x, p.y);
      h += `<circle class="gg-ansicht-m-pflanze" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${clamp((p.r || 0.5) * M.sc, 1.2, 9).toFixed(1)}"/>`;
    }
    for (const b of L.haeuser || []) h += `<polygon class="gg-ansicht-m-haus" points="${P2(M, b)}"/>`;
    for (const d of D.filter(q => q.art === 'bau'))
      h += `<polygon class="gg-ansicht-m-bau${d.an ? ' an' : ''}" points="${P2(M, d.poly)}"/>`;
    return h;
  }
  // the walker in it: the dot and the cone of view (46 px long, 57° wide, as in the design picture)
  function miniIch(M, x, y, yaw, lang = 46) {
    const c = M.zu(x, y),
      a = (yaw - (M.achse || 0)) * RAD,
      k = [-0.5, 0.5].map(da => [c[0] + Math.sin(a + da) * lang, c[1] - Math.cos(a + da) * lang]);
    return {
      cx: c[0],
      cy: c[1],
      kegel: [c, ...k].map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '),
    };
  }

  // ---------------- two fingers on a trackpad ----------------
  // The browser hands them over as turns of a wheel. A wheel turns in whole large steps, straight up or down; two fingers make many small ones, also sideways, and go on for a while after they are
  // lifted. e: { deltaX, deltaY, deltaMode, shiftKey, timeStamp }, vor: what this function gave back last → { pad, t, achse, weg }: pad: these are fingers; achse 'x' | 'y' | '': which way they have
  // been going since they came down (the larger one of their first eight pixels)
  function pad(e, vor) {
    const t = e.timeStamp,
      dx = Math.abs(e.deltaX || 0),
      dy = Math.abs(e.deltaY || 0),
      frisch = !vor || t - vor.t > 260,
      an = !e.deltaMode && ((dx > 0 && !e.shiftKey) || (dy > 0 && dy < 30) || (!frisch && vor.pad)),
      weg = frisch ? [dx, dy] : [vor.weg[0] + dx, vor.weg[1] + dy],
      achse = !frisch && vor.achse ? vor.achse : weg[0] + weg[1] < 8 ? '' : weg[0] > weg[1] * 1.2 ? 'x' : 'y';
    return { pad: an, t, achse, weg };
  }
  return {
    pad,
    clamp,
    norm,
    wrap,
    yawTo,
    richtung,
    oben,
    blick,
    ease,
    flug,
    dauer,
    rahmen,
    planGanz,
    R_GANZ,
    EL_GANZ,
    AZ_GANZ,
    nahGenug,
    zielPlan,
    zielVogel,
    zielFuss,
    inPoly,
    durchKrone,
    durchKoerper,
    besteRichtung,
    freieSeite,
    freierPlatz,
    polyAbstand,
    stehFrei,
    imLaub,
    sicht,
    guterPlatz,
    strahlBoden,
    zoomZu,
    miniMass,
    miniBild,
    miniIch,
  };
})();

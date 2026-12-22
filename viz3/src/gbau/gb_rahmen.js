// ===================== lage (22.12.2026): saved plans in the garden's two frames – pure, imports nothing (GBRAHMEN) =====================
// The garden stood turned against the world (core/gartenrahmen.js LAGE). Everything Falko planned until then is kept in the coordinates of his
// drawing; with the garden at its real place the same plan has other numbers. Every plan therefore says in which frame it was saved:
//   no mark                                      the drawing (every plan from before)
//   rahmen: 2, lage: { phi, d: [x, y], c: [x, y] }   the real place – with the turn it was saved with (LAGE's own numbers, written down by
//                                                the program: a plan can always be brought back, also where the turn is switched off or was
//                                                measured anew since)
// Read in the other frame it is converted – there and back gives the same numbers (tested: viz3/test/unit/gb_rahmen.test.mjs):
//   a point (things, plants, fences, trees)      through the drawing to its new place
//   a heading (az)                               turned with the garden
//   a pure offset (a building moved, a tree put right: dx, dy)   only turned; its own turn da stays – it is relative
// Lengths, sizes, what lies in a thing's own frame (its options o, an opening in a wall) stay. The garden: within WEIT of the slab – a pot
// that stands at the nursery in Kammbach stays there.
//   L in all of these: LAGE or anything like it – { an, PHI, D, C } (off: the plan is wanted in the drawing's frame)
//   GBRAHMEN.marke(L)            what a plan saved now gets: {} or { rahmen: 2, lage }
//   GBRAHMEN.wandler(v, L)       null when v is already in the frame wanted, else { punkt(x, y), vektor(dx, dy), az(a) }
//   GBRAHMEN.plan(v, L)          pav-gbau-v1 (things, changes to today's garden, all drafts with their plants)
//   GBRAHMEN.pflanzen(v, L)      pav-gplan-v1 (plants, pots standing on the ground)
//   GBRAHMEN.lageplan(v, L)      pav-site (buildings moved, fences, what was put right of today)
//   GBRAHMEN.moebel(v, L, rechts)  pav-layout (furniture set by hand); ganz(v, L, rechts): a whole plan state (plan code, plan.json) – its
//                                plan of the site and its furniture
//   GBRAHMEN.datei(v, L)         a file of drafts (gg/gg_datei.js)
// Each hands back a new object with the mark of the frame it is now in, or the very same object when there is nothing to do. Never throws on
// a broken plan: what is no number stays as it is (the reader's own checks leave it out).
export const GBRAHMEN = (() => {
  const RAD = Math.PI / 180,
    ECHT = 2,
    WEIT = 90;
  const zahl = Number.isFinite;
  const paar = p => Array.isArray(p) && p.length === 2 && p.every(zahl);
  const okLage = t => !!t && typeof t === 'object' && zahl(t.phi) && paar(t.d) && paar(t.c);
  // numbers of a plan have at most four decimals: into the real frame six are kept, so that coming back finds the very same number
  const rund = n => v => {
    const k = Math.pow(10, n),
      r = Math.round(v * k) / k;
    return r === 0 ? 0 : r;
  };
  const n360 = a => ((a % 360) + 360) % 360;
  const marke = L =>
    L && L.an ? { rahmen: ECHT, lage: { phi: L.PHI, d: [L.D[0], L.D[1]], c: [L.C[0], L.C[1]] } } : {};
  // the turn a plan was saved with: null – the drawing; undefined – at the real place, but nobody wrote down where that was
  function turnVon(v, L) {
    if (!v || typeof v !== 'object' || v.rahmen !== ECHT) return null;
    if (okLage(v.lage)) return v.lage;
    return L && L.an ? marke(L).lage : undefined;
  }
  const gleich = (a, b) =>
    a === b ||
    (!!a &&
      !!b &&
      Math.abs(a.phi - b.phi) < 1e-9 &&
      [0, 1].every(i => Math.abs(a.d[i] - b.d[i]) < 1e-9 && Math.abs(a.c[i] - b.c[i]) < 1e-9));
  // from the frame of the turn A (null: the drawing) into that of B
  function zwischen(A, B) {
    const dreh = (x, y, w) => {
        const c = Math.cos(w * RAD),
          s = Math.sin(w * RAD);
        return [x * c - y * s, x * s + y * c];
      },
      phiA = A ? A.phi : 0,
      phiB = B ? B.phi : 0,
      r = rund(B ? 6 : 4),
      // the middle of the turn: where the plan has it, where it shall lie
      mA = A ? A.c : (B || A).d,
      mB = B ? B.c : A.d;
    // two real places (measured anew): both turns are about the same point of the drawing in all practice; if not, through the drawing
    const punkt0 = (x, y) => {
      if (A && B && (A.d[0] !== B.d[0] || A.d[1] !== B.d[1])) {
        const q = dreh(x - A.c[0], y - A.c[1], -phiA),
          p = [A.d[0] + q[0] - B.d[0], A.d[1] + q[1] - B.d[1]],
          z = dreh(p[0], p[1], phiB);
        return [B.c[0] + z[0], B.c[1] + z[1]];
      }
      const q = dreh(x - mA[0], y - mA[1], phiB - phiA);
      return [mB[0] + q[0], mB[1] + q[1]];
    };
    return {
      punkt: (x, y) => punkt0(x, y).map(r),
      vektor: (dx, dy) => dreh(dx, dy, phiB - phiA).map(r),
      az: a => r(n360(a - (phiB - phiA))),
      // near enough to the slab to belong to the garden
      nah: (x, y) => Math.hypot(x - mA[0], y - mA[1]) <= WEIT,
    };
  }
  function wandler(v, L) {
    const A = turnVon(v, L),
      B = L && L.an ? marke(L).lage : null;
    if (A === undefined || gleich(A, B)) return null;
    return zwischen(A, B);
  }
  // the plan with the mark of the frame it is in now
  const mitMarke = (v, L, neu) => {
    const o = Object.assign({}, v, neu);
    delete o.rahmen;
    delete o.lage;
    return Object.assign(o, marke(L));
  };
  // ---------------- the parts of a plan ----------------
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const ort = (W, e) => {
    if (!obj(e) || !zahl(e.x) || !zahl(e.y)) return e;
    const [x, y] = W.punkt(e.x, e.y),
      o = Object.assign({}, e, { x, y });
    if (zahl(e.az)) o.az = W.az(e.az);
    return o;
  };
  const orte = (W, L) => (Array.isArray(L) ? L.map(e => ort(W, e)) : L);
  // { key: { dx, dy, … } }: the offsets turned, everything else as it is
  function versaetze(W, b) {
    if (!obj(b)) return b;
    const out = {};
    for (const [k, c] of Object.entries(b)) {
      if (!obj(c) || (!zahl(c.dx) && !zahl(c.dy))) out[k] = c;
      else {
        const [dx, dy] = W.vektor(zahl(c.dx) ? c.dx : 0, zahl(c.dy) ? c.dy : 0);
        out[k] = Object.assign({}, c, { dx, dy });
      }
    }
    return out;
  }
  // the trees put right ([x0, y0, dx, dy, …]) and those added (['neu', id, x, y, …]) – gbau/gb_bestand_rein.js
  function baeume(W, L) {
    if (!Array.isArray(L)) return L;
    return L.map(e => {
      if (!Array.isArray(e)) return e;
      if (e[0] === 'neu') {
        if (!zahl(e[2]) || !zahl(e[3])) return e;
        const p = W.punkt(e[2], e[3]);
        return [e[0], e[1], p[0], p[1], ...e.slice(4)];
      }
      if (e.length < 4 || !e.slice(0, 4).every(zahl)) return e;
      return [...W.punkt(e[0], e[1]), ...W.vektor(e[2], e[3]), ...e.slice(4)];
    });
  }
  const entwurf = (W, d) => {
    if (!obj(d)) return d;
    const o = Object.assign({}, d);
    if ('items' in d) o.items = orte(W, d.items);
    if ('best' in d) o.best = versaetze(W, d.best);
    if ('pfl' in d) o.pfl = orte(W, d.pfl);
    if ('pflanzen' in d) o.pflanzen = orte(W, d.pflanzen);
    return o;
  };
  // ---------------- whole plans ----------------
  function plan(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W) return v;
    const neu = entwurf(W, v);
    if (obj(v.entw) && obj(v.entw.rest))
      neu.entw = Object.assign({}, v.entw, {
        rest: Object.fromEntries(Object.entries(v.entw.rest).map(([k, d]) => [k, entwurf(W, d)])),
      });
    return mitMarke(v, L, neu);
  }
  function pflanzen(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W) return v;
    const neu = {};
    if ('items' in v) neu.items = orte(W, v.items);
    if (Array.isArray(v.kuebel))
      neu.kuebel = v.kuebel.map(c => (obj(c) && zahl(c.x) && zahl(c.y) && W.nah(c.x, c.y) ? ort(W, c) : c));
    return mitMarke(v, L, neu);
  }
  function lageplan(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W) return v;
    const neu = {};
    if ('bld' in v) neu.bld = versaetze(W, v.bld);
    if (Array.isArray(v.fences))
      neu.fences = v.fences.map(f =>
        obj(f) && Array.isArray(f.pts)
          ? Object.assign({}, f, {
              pts: f.pts.map(p =>
                Array.isArray(p) && zahl(p[0]) && zahl(p[1]) ? [...W.punkt(p[0], p[1]), ...p.slice(2)] : p
              ),
            })
          : f
      );
    if (obj(v.heute)) {
      neu.heute = Object.assign({}, v.heute);
      if ('baum' in v.heute) neu.heute.baum = baeume(W, v.heute.baum);
      if ('ding' in v.heute) neu.heute.ding = versaetze(W, v.heute.ding);
    }
    return mitMarke(v, L, neu);
  }
  // the furniture set by hand (pav-layout: { moved: { key: { x, y, z, rot } }, removed, added: [{ type, x, y, z, rot }] }); a rot of the
  // models counts counter-clockwise, that of the things built by the program clockwise (core/geo.js itemTheta) – rechts(typ) says which
  function moebel(v, L, rechts = () => false) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W) return v;
    const eins = (e, k) => {
      if (!obj(e) || !zahl(e.x) || !zahl(e.y) || !W.nah(e.x, e.y)) return e;
      const [x, y] = W.punkt(e.x, e.y),
        o = Object.assign({}, e, { x, y });
      if (zahl(e.rot)) o.rot = rechts(k) ? W.az(e.rot) : rund(4)(n360(-W.az(-e.rot)));
      return o;
    };
    const neu = {};
    if (obj(v.moved)) neu.moved = Object.fromEntries(Object.entries(v.moved).map(([k, e]) => [k, eins(e, k)]));
    if (Array.isArray(v.added)) neu.added = v.added.map(e => eins(e, e && e.type));
    return mitMarke(v, L, neu);
  }
  // a whole plan state: the plan of the site and the furniture carry their own marks once they were saved with one – else the state's holds
  function ganz(v, L, rechts) {
    if (!obj(v)) return v;
    const art = { rahmen: v.rahmen, lage: v.lage },
      teil = t => (obj(t) && !t.rahmen && v.rahmen ? Object.assign({}, t, art) : t),
      site = lageplan(teil(v.site), L),
      layout = moebel(teil(v.layout), L, rechts);
    if (!wandler(v, L) && site === v.site && layout === v.layout) return v;
    const neu = {};
    if (obj(v.site)) neu.site = site;
    if (obj(v.layout)) neu.layout = layout;
    return mitMarke(v, L, neu);
  }
  function datei(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W || !Array.isArray(v.entwuerfe)) return v;
    return mitMarke(v, L, { entwuerfe: v.entwuerfe.map(e => entwurf(W, e)) });
  }
  return { ECHT, WEIT, marke, turnVon, wandler, zwischen, plan, pflanzen, lageplan, moebel, ganz, datei };
})();
if (typeof window !== 'undefined') window.GBRAHMEN = GBRAHMEN;

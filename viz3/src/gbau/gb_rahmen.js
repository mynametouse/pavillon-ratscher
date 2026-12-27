// ===================== lage (22.12.2026): saved plans in the garden's two frames – pure, imports nothing (GBRAHMEN) =====================
// The garden stood turned against the world (core/gartenrahmen.js LAGE). Everything Falko planned until then is kept in the coordinates of his
// drawing; with the garden at its real place the same plan has other numbers. Every plan therefore says in which frame it was saved:
//   no mark                                      the drawing (every plan from before)
//   rahmen: 2, lage: { phi, d: [x, y], c: [x, y] }   the real place – with the turn it was saved with (LAGE's own numbers, written down by
//                                                the program: a plan can always be brought back, also where the turn is switched off or was
//                                                measured anew since)
//     … and w: [x, y] in it (v51)              how far today's workshop stood from where the drawing has it, along the garden's axes. None: the 12 m towards the gate (WERK0) it stood until
//                                                27.12.2026, when Falko said that it stands at the southern fence
// Read in the other frame it is converted – there and back gives the same numbers (tested: viz3/test/unit/gb_rahmen.test.mjs):
//   a point (things, plants, fences, trees)      through the drawing to its new place
//   a heading (az)                               turned with the garden
//   a pure offset (a building moved, a tree put right: dx, dy)   only turned; its own turn da stays – it is relative
//   the workshop where a draft or the plan of the site has moved it (v51)   stays where it was put, although its place of today is another now: and with it its machines, whose way
//                                                is kept against the building. Where it was left alone it goes to the fence, and what was set up round it for the production goes along
// Lengths, sizes, what lies in a thing's own frame (its options o, an opening in a wall) stay. The garden: within WEIT of the slab – a pot
// that stands at the nursery in Kammbach stays there.
//   L in all of these: LAGE or anything like it – { an, PHI, D, C } (off: the plan is wanted in the drawing's frame)
//   GBRAHMEN.marke(L)            what a plan saved now gets: {} or { rahmen: 2, lage }
//   GBRAHMEN.wandler(v, L)       null when v is already in the frame wanted, else { punkt(x, y), vektor(dx, dy), az(a) }
//   GBRAHMEN.plan(v, L)          pav-gbau-v1 (things, changes to today's garden, all drafts with their plants)
//   GBRAHMEN.pflanzen(v, L)      pav-gplan-v1 (plants, pots standing on the ground)
//   GBRAHMEN.lageplan(v, L)      pav-site (buildings moved, fences, what was put right of today)
//   GBRAHMEN.ganz(v, L)          a whole plan state (plan code, plan.json): its plan of the site – the furniture in it (layout) always keeps
//                                the drawing's coordinates (pavilion/plan.js) and stays as it is
//   GBRAHMEN.datei(v, L)         a file of drafts (gg/gg_datei.js)
//   GBRAHMEN.werkstatt(best, L)  the changes to today's garden of a store that has no mark, from before v51 (gg/gg_werkbereich.js)
// Each hands back a new object with the mark of the frame it is now in, or the very same object when there is nothing to do. Never throws on
// a broken plan: what is no number stays as it is (the reader's own checks leave it out).
export const GBRAHMEN = (() => {
  const RAD = Math.PI / 180,
    ECHT = 2,
    WEIT = 90,
    WERK0 = [0, 12];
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
    L && L.an ? { rahmen: ECHT, lage: { phi: L.PHI, d: [L.D[0], L.D[1]], c: [L.C[0], L.C[1]], w: [0, 0] } } : {};
  // the turn a plan was saved with: null – the drawing; undefined – at the real place, but nobody wrote down where that was
  function turnVon(v, L) {
    if (!v || typeof v !== 'object' || v.rahmen !== ECHT) return null;
    if (okLage(v.lage)) return paar(v.lage.w) ? v.lage : Object.assign({}, v.lage, { w: WERK0 });
    return L && L.an ? marke(L).lage : undefined;
  }
  const gleich = (a, b) =>
    a === b ||
    (!!a &&
      !!b &&
      Math.abs(a.phi - b.phi) < 1e-9 &&
      [0, 1].every(
        i => Math.abs(a.d[i] - b.d[i]) < 1e-9 && Math.abs(a.c[i] - b.c[i]) < 1e-9 && Math.abs(a.w[i] - b.w[i]) < 1e-9
      ));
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
      mB = B ? B.c : A.d,
      // v51: where today's workshop stood then and stands now
      wA = (A && A.w) || [0, 0],
      wB = (B && B.w) || [0, 0],
      werk = dreh(wA[0] - wB[0], wA[1] - wB[1], phiB).map(r);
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
      seite: !A !== !B, // from the drawing to the real place, or back (not from one measuring of it to the next)
      punkt: (x, y) => punkt0(x, y).map(r),
      vektor: (dx, dy) => dreh(dx, dy, phiB - phiA).map(r),
      az: a => r(n360(a - (phiB - phiA))),
      rund: r,
      // near enough to the slab to belong to the garden
      nah: (x, y) => Math.hypot(x - mA[0], y - mA[1]) <= WEIT,
      // v51: what is added to the way of a workshop that was moved, so that it stays there – null: its own place is the same as then
      werk: werk[0] || werk[1] ? werk : null,
      // … and does this place belong to the yard before and beside it, as it stood then? (as drawn: the lean-to is x −5.6 … 1.2, y −40.5 … −38)
      hof(x, y) {
        const D = (A || B).d,
          q = dreh(x - mA[0], y - mA[1], -phiA),
          a = D[0] + q[0] - wA[0],
          b = D[1] + q[1] - wA[1];
        return a > -14 && a < 9 && b > -43.5 && b < -28;
      },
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
    for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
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
      const v = (k === 'werkstatt' && W.werk) || null;
      if (!obj(c) || (!zahl(c.dx) && !zahl(c.dy) && !v)) out[k] = c;
      else {
        const [dx, dy] = W.vektor(zahl(c.dx) ? c.dx : 0, zahl(c.dy) ? c.dy : 0);
        out[k] = Object.assign({}, c, v ? { dx: W.rund(dx + v[0]), dy: W.rund(dy + v[1]) } : { dx, dy });
      }
    }
    return out;
  }
  // the trees put right ([x0, y0, dx, dy, …]) and those added (['neu', id, x, y, …]) – gbau/gb_bestand_rein.js; those round the garden: gbau/gb_fernbaum_rein.js
  function baeume(W, L) {
    if (!Array.isArray(L)) return L;
    return L.map(e => {
      if (!Array.isArray(e)) return e;
      if (e[0] === 'neu') {
        if (!zahl(e[2]) || !zahl(e[3])) return e;
        const p = W.punkt(e[2], e[3]);
        return [e[0], e[1], p[0], p[1], ...e.slice(4)];
      }
      // v27: a shrub of the hedge belongs to the garden and turns with it; a measured tree of the surroundings ('fern') stands where it stands
      if (e[0] === 'strauch' && e.slice(1, 5).every(zahl) && e.length > 4)
        return [e[0], ...W.punkt(e[1], e[2]), ...W.vektor(e[3], e[4]), ...e.slice(5)];
      if (e.length < 4 || !e.slice(0, 4).every(zahl)) return e;
      return [...W.punkt(e[0], e[1]), ...W.vektor(e[2], e[3]), ...e.slice(4)];
    });
  }
  const entwurf = (W, d) => {
    if (!obj(d)) return d;
    const o = Object.assign({}, d);
    if ('items' in d) o.items = orte(W, d.items);
    // v51: what was set up for the production round today's workshop goes back to the fence with it
    if (W.werk && Array.isArray(o.items) && !(obj(d.best) && obj(d.best.werkstatt)))
      o.items = o.items.map((e, i) => {
        const v = d.items[i];
        if (!obj(e) || !/^((ws|fert)-|werkschuppen$)/.test(e.typ) || !zahl(v.x) || !zahl(v.y) || !W.hof(v.x, v.y))
          return e;
        return Object.assign({}, e, { x: W.rund(e.x - W.werk[0]), y: W.rund(e.y - W.werk[1]) });
      });
    if ('best' in d) o.best = versaetze(W, d.best);
    if ('pfl' in d) o.pfl = orte(W, d.pfl);
    if ('pflanzen' in d) o.pflanzen = orte(W, d.pflanzen);
    if ('fremd' in d) o.fremd = entwurf(W, d.fremd); // v25-haerte: what waits beside it (gbau/gb_fremd.js)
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
    if ('fremd' in v) neu.fremd = orte(W, v.fremd); // v25-haerte
    if (Array.isArray(v.kuebel))
      neu.kuebel = v.kuebel.map(c => (obj(c) && zahl(c.x) && zahl(c.y) && W.nah(c.x, c.y) ? ort(W, c) : c));
    return mitMarke(v, L, neu);
  }
  function lageplan(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W) return v;
    const neu = {};
    // the houses of today: where one was put right in the drawing says nothing about its real place (that was measured on the aerial photo), and the
    // other way round – each of the garden's two places keeps its own corrections, the other's wait in bldAnders (V22g; Falko, 22.12.2026: at the
    // real place the houses stood „teilweise nicht auf dem Grundstück“)
    if (W.seite) {
      const da = obj(v.bldAnders) ? v.bldAnders : {},
        weg = obj(v.bld) ? v.bld : {};
      neu.bld = da;
      neu.bldAnders = Object.keys(weg).length ? weg : undefined;
    } else if ('bld' in v) neu.bld = versaetze(W, v.bld);
    // (v51: … from a time when there was no fence in the south: world/siteplan.js)
    if (W.werk && !W.seite && Array.isArray(v.fences)) neu.zaunSued = 1;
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
      if ('ding' in v.heute) {
        neu.heute.ding = versaetze(W, v.heute.ding);
        // v27: the neighbours' buildings and the houses round the garden do not turn with it
        for (const [k, c] of Object.entries(obj(v.heute.ding) ? v.heute.ding : {}))
          if (/^(nb-|haus:)/.test(k)) neu.heute.ding[k] = c;
      }
    }
    return mitMarke(v, L, neu);
  }
  // a whole plan state: the plan of the site carries its own mark once it was saved with one – else the state's holds
  function ganz(v, L) {
    if (!obj(v)) return v;
    const t = v.site,
      site = lageplan(
        obj(t) && !t.rahmen && v.rahmen ? Object.assign({}, t, { rahmen: v.rahmen, lage: v.lage }) : t,
        L
      );
    if (!wandler(v, L) && site === t) return v;
    return mitMarke(v, L, obj(t) ? { site } : {});
  }
  function datei(v, L) {
    const W = obj(v) ? wandler(v, L) : null;
    if (!W || !Array.isArray(v.entwuerfe)) return v;
    return mitMarke(v, L, { entwuerfe: v.entwuerfe.map(e => entwurf(W, e)) });
  }
  function werkstatt(best, L) {
    if (!L || !L.an || !obj(best) || !obj(best.werkstatt)) return best;
    const B = marke(L).lage;
    return versaetze(zwischen(Object.assign({}, B, { w: WERK0 }), B), best);
  }
  return { ECHT, WEIT, WERK0, marke, turnVon, wandler, zwischen, plan, pflanzen, lageplan, ganz, datei, werkstatt };
})();
if (typeof window !== 'undefined') window.GBRAHMEN = GBRAHMEN;

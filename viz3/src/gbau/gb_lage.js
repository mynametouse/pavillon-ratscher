// ===================== lage (22.12.2026): the planner in the garden at its real place (GBLAGE) =====================
// With ?lage=echt the garden lies turned (core/gartenrahmen.js LAGE); the planner works in the coordinates of the world – what stands, what is
// planned, the sun, the brook are where they are – and keeps to the garden's own axes wherever a person sees or means them: the plan stands
// upright, a thing is set along the garden, steps of 10 cm and of 15° run along it, headings in the panels count from the garden's own „up“.
// Here is what the modules of the planner share for that. Off, every function gives back what it was given: nothing changes.
//   GBLAGE.achse               heading of the garden's own „up“ (0 off)
//   GBLAGE.rund(x, y, f)       a point rounded by f along the garden's axes            GBLAGE.azRund(a, n = 1)  a heading in steps of n°
//   GBLAGE.vek(r, u) / .vekZ   a way along the garden's axes (right, up) on the ground, and back
//   GBLAGE.schub(dx, dy, f)    a move rounded by f along the garden's axes
//   GBLAGE.zeig(a) / .lies(a)  a heading as the panels show it (from the garden's „up“) and back
//   GBLAGE.poly / .polyZ       an outline of the drawing → its real place, and back    GBLAGE.rect / .rectZ  the same for { c, az, hx, hy }
//   GBLAGE.garten              the garden's border where it lies (window.SITE.garden is the drawing's)
//   GBLAGE.baum(t)             a tree of window.SITE.trees where it stands ([x, y, crown, height …])
//   GBLAGE.inZeichnung(f)      f computes in the drawing's coordinates (the ideas): the sun and the words for directions follow
//   GBLAGE.bei(f)              f(true | false) is called when that begins and ends – and once now
//   GBLAGE.aus(key, v, conv)   a stored plan in the frame of now (gbau/gb_rahmen.js); the text as it was saved is kept beside it
//   GBLAGE.moebel(L)           furniture set by hand (pav-layout) in the frame of now    GBLAGE.ganz(pl)  a whole plan state (plan code, plan.json)
//   GBLAGE.site()              this browser's plan of the site in the frame of now       GBLAGE.marke()  the mark for what is saved now
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBRAHMEN } from './gb_rahmen.js';
export const GBLAGE = (() => {
  const an = LAGE.an,
    achse = an ? LAGE.az(0) : 0,
    // the model's north lies 2.99° west of the true one (docs/features/lage.md): a true azimuth + NORD is the model's
    NORD = an ? (Number.isFinite(LAGE.NORD) ? LAGE.NORD : 2.99) : 0;
  const n360 = a => ((a % 360) + 360) % 360;
  const r6 = v => Math.round(v * 1e6) / 1e6 || 0;
  function rund(x, y, f) {
    if (!an) return [f(x), f(y)];
    const q = LAGE.zurueck(x, y);
    // (a point that already lies on the raster stays there: the noise of the turn must not push it to the next step)
    return LAGE.nach(f(r6(q[0])), f(r6(q[1]))).map(r6);
  }
  // a way of the drawing (right, up along the garden) on the ground, and back
  const weg = (f, x, y) => {
    const o = f(0, 0),
      p = f(x, y);
    return [r6(p[0] - o[0]), r6(p[1] - o[1])];
  };
  const vek = (x, y) => (an ? weg(LAGE.nach, x, y) : [x, y]),
    vekZ = (x, y) => (an ? weg(LAGE.zurueck, x, y) : [x, y]);
  function schub(dx, dy, f) {
    const q = vekZ(dx, dy);
    return vek(f(q[0]), f(q[1]));
  }
  const azRund = (a, n = 1) =>
    an ? r6(n360(n360(Math.round(r6(a - achse) / n) * n) + achse)) : n360(Math.round(a / n) * n);
  const zeig = a => (an ? Math.round(n360(a - achse) * 100) / 100 : a);
  const lies = a => (an ? r6(LAGE.az(a)) : a);
  const poly = P => (an ? P.map(p => LAGE.nach(p[0], p[1])) : P);
  const polyZ = P => (an ? P.map(p => LAGE.zurueck(p[0], p[1])) : P);
  const rect = r => (an ? Object.assign({}, r, { c: LAGE.nach(r.c[0], r.c[1]), az: LAGE.az(r.az) }) : r);
  const rectZ = r => (an ? Object.assign({}, r, { c: LAGE.zurueck(r.c[0], r.c[1]), az: n360(r.az - achse) }) : r);
  // ---------------- the garden's border and trees ----------------
  let G = null;
  const garten = () => {
    const S = window.SITE || {};
    if (!an) return S.garden;
    if (!G || G.von !== S.garden) G = { von: S.garden, P: poly(S.garden || []) };
    return G.P;
  };
  const baum = t => (an && t ? [...LAGE.nach(t[0], t[1]), ...t.slice(2)] : t);
  // ---------------- computing in the drawing ----------------
  const HOER = [];
  let zeichnung = false;
  function bei(f) {
    HOER.push(f);
    f(zeichnung);
  }
  function inZeichnung(f) {
    if (!an || zeichnung) return f();
    const setze = z => {
      zeichnung = z;
      for (const h of HOER) h(z);
    };
    setze(true);
    try {
      return f();
    } finally {
      setze(false);
    }
  }
  // ---------------- stored plans ----------------
  // before a plan is converted, its text is kept: <key>-rahmen1 (as the drawing had it) or -rahmen2 (at the real place), and the very
  // first one of the drawing under <key>-urfassung – never overwritten
  function sichere(key, v) {
    const txt = SAVE.raw(key);
    if (!txt) return;
    const alt = v.rahmen === GBRAHMEN.ECHT ? 2 : 1;
    if (SAVE.raw(key + '-rahmen' + alt) !== txt) SAVE.setRaw(key + '-rahmen' + alt, txt);
    if (alt === 1 && !SAVE.raw(key + '-urfassung')) SAVE.setRaw(key + '-urfassung', txt);
  }
  function aus(key, v, conv) {
    let n = v;
    try {
      n = conv(v, LAGE);
      if (n !== v) sichere(key, v);
    } catch (e) {
      console.warn('gb_lage', key, e);
    }
    return n;
  }
  function site() {
    let st = null;
    try {
      st = JSON.parse(SAVE.raw('pav-site') || 'null');
    } catch (e) {}
    return aus('pav-site', st, GBRAHMEN.lageplan);
  }
  // what the program built turns clockwise, a model the other way (core/geo.js itemTheta)
  function uhr() {
    const s = new Set(),
      L = (window.GLB_PLACED || []).concat((window.PLANNER && window.PLANNER.ITEMS) || []);
    for (const i of L) if (i && i.kind && i.kind !== 'glb') s.add(i.key).add(i.type);
    return k => s.has(k);
  }
  const moebel = L => GBRAHMEN.moebel(L, LAGE, uhr());
  const ganz = pl => GBRAHMEN.ganz(pl, LAGE, uhr());
  return {
    an,
    achse,
    NORD,
    rund,
    vek,
    vekZ,
    schub,
    azRund,
    zeig,
    lies,
    poly,
    polyZ,
    rect,
    rectZ,
    get garten() {
      return garten();
    },
    baum,
    bei,
    inZeichnung,
    get zeichnung() {
      return zeichnung;
    },
    aus,
    site,
    moebel,
    ganz,
    marke: () => GBRAHMEN.marke(LAGE),
  };
})();
window.GBLAGE = GBLAGE;

// ===================== garden planner 1: the model – growth, seasons, the plan, guilds, lists (GPMODEL) =====================
// Pure logic on plain objects (no three.js, no DOM, no window – tested in node: viz3/test/unit/gplan_model.test.mjs). The plant data
// follow the contract of gplan/gplan_schema.js (pflanzen.json, regeln.json, gilden.json). Sizes in metres, ages in years since planting,
// months 1–12. Everything is deterministic: the same plant, seed and age give the same size.
export const GPMODEL = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isNum = v => typeof v === 'number' && Number.isFinite(v);
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  // months: a range may wrap the year ([10, 4] = October to April)
  const inMonths = (m, r) => !!r && (r[0] <= r[1] ? m >= r[0] && m <= r[1] : m >= r[0] || m <= r[1]);
  const MONTHS = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];
  const monthName = m => MONTHS[(((Math.round(m) - 1) % 12) + 12) % 12];
  const monthRange = r => (r ? (r[0] === r[1] ? monthName(r[0]) : monthName(r[0]) + '–' + monthName(r[1])) : '');
  // a small hash of a number or text → [0, 1) (FNV-1a, then one mulberry32 step)
  function hash01(v) {
    let h = 2166136261;
    const s = String(v);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let t = (h + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const de = (v, d = 1) => (+v).toFixed(d).replace('.', ',');
  // ---------------- the database: plants by id, legal categories, facts, guilds ----------------
  function index(data) {
    const d = data || {};
    const arten = d.pflanzen && Array.isArray(d.pflanzen.arten) ? d.pflanzen.arten : [];
    const byId = new Map(arten.map(p => [p.id, p]));
    const legal = new Map(
      (d.regeln && Array.isArray(d.regeln.grenzabstand) ? d.regeln.grenzabstand : []).map(g => [g.id, g])
    );
    const facts = d.regeln && Array.isArray(d.regeln.fakten) ? d.regeln.fakten : [];
    const guilds = d.gilden && Array.isArray(d.gilden.gilden) ? d.gilden.gilden : [];
    return {
      list: arten,
      byId,
      legal,
      facts,
      guilds,
      messung: (d.regeln && d.regeln.messung) || '',
      stand: (d.pflanzen && d.pflanzen.stand) || '',
    };
  }
  // ---------------- growth ----------------
  const TREE = new Set(['baum', 'kleinbaum']);
  const isTree = p => !!p && TREE.has(p.schicht);
  // stem of the tree forms (m): the crown starts there once the tree is tall enough
  const STEM = { hochstamm: 1.8, halbstamm: 1.2, solitaer: 1.5, spindel: 0.5, busch: 0.6 };
  // final size: the middle of the ranges; a seed (e.g. the plan item) varies it within the middle half of the range
  function finalSize(p, seed) {
    const v = seed === undefined || seed === null ? 0.5 : 0.25 + 0.5 * hash01(seed);
    return {
      h: p.hoehe_m[0] + (p.hoehe_m[1] - p.hoehe_m[0]) * v,
      w: p.breite_m[0] + (p.breite_m[1] - p.breite_m[0]) * v,
    };
  }
  // share of the way from planting size to final size after 'age' years: fast at first, saturating at jahre_bis_endgroesse
  // (1 − (1 − t)²: half of the way after 30 % of the time, 89 % after two thirds)
  function growth(p, age) {
    const T = Math.max(0.5, p.jahre_bis_endgroesse || 1);
    const t = clamp((isNum(age) ? age : 0) / T, 0, 1);
    return 1 - (1 - t) * (1 - t);
  }
  // size at an age: height h, crown width w (m)
  function sizeAt(p, age, seed) {
    const F = finalSize(p, seed),
      h0 = Math.min(p.pflanzhoehe_m, F.h);
    // width at planting: a young tree is a whip with a few side shoots, a pot of a shrub or perennial about as wide as tall
    const w0 = Math.min(F.w, isTree(p) ? Math.max(0.25, h0 * 0.3) : Math.max(0.1, h0 * 0.8));
    const f = growth(p, age);
    return { h: h0 + (F.h - h0) * f, w: w0 + (F.w - w0) * f, f, H: F.h, W: F.w };
  }
  // crown as an ellipsoid over a trunk: base zb, centre zc, half height a, radius r; trunk radius tr (m) – for shade and 3D
  function crown(p, s) {
    const h = s.h,
      r = s.w / 2,
      k = (p.darstellung && p.darstellung.krone) || 'rund';
    let zb;
    if (isTree(p)) {
      const stem = STEM[p.form] !== undefined ? STEM[p.form] : p.schicht === 'baum' ? 1.6 : 0.8;
      zb = Math.min(stem, h * (k === 'schirm' ? 0.6 : 0.42));
      if (k === 'schirm') zb = Math.max(zb, h * 0.5);
      if (k === 'saeule') zb = Math.min(zb, h * 0.2);
    } else if (p.schicht === 'strauch') zb = h * 0.06;
    else zb = 0;
    const a = Math.max(0.02, (h - zb) / 2);
    const tr = isTree(p) ? clamp(0.015 + h * 0.012, 0.02, 0.3) : 0;
    return { zb, zc: zb + a, a, r: Math.max(0.03, r), h, tr };
  }
  // ---------------- season ----------------
  // leaves by month: 'kahl' (bare), 'austrieb' (budding), 'voll' (full), 'herbst' (autumn colour); k = how much foliage (0–1).
  // The valley at Ratscher is late: budding in April, autumn colour in October, bare from November.
  function leaves(p, m) {
    const laub = p.laub;
    if (laub === 'immergruen') return { leaf: 'voll', k: 1 };
    if (laub === 'wintergruen') return { leaf: m === 1 || m === 2 ? 'herbst' : 'voll', k: 1 };
    if (laub === 'einziehend') {
      if (m <= 3 || m >= 12) return { leaf: 'kahl', k: 0 };
      if (m === 4) return { leaf: 'austrieb', k: 0.45 };
      if (m === 11) return { leaf: 'herbst', k: 0.35 };
      if (m === 10) return { leaf: 'herbst', k: 0.75 };
      return { leaf: 'voll', k: 1 };
    }
    if (m <= 3 || m === 12) return { leaf: 'kahl', k: 0 };
    if (m === 4) return { leaf: 'austrieb', k: 0.5 };
    if (m === 10) return { leaf: 'herbst', k: 0.9 };
    if (m === 11) return { leaf: 'kahl', k: 0.15 };
    return { leaf: 'voll', k: 1 };
  }
  function season(p, month) {
    const m = clamp(Math.round(month) || 6, 1, 12);
    const L = leaves(p, m);
    return {
      month: m,
      leaf: L.leaf,
      k: L.k,
      bloom: !!(p.bluete && inMonths(m, p.bluete.monate)),
      fruit: !!(p.ernte && inMonths(m, p.ernte.monate)),
    };
  }
  // colours for drawing (hex): foliage of the month, blossom and fruit when they show (null otherwise)
  const AUTUMN = '#c58a2e';
  function colours(p, month) {
    const s = season(p, month),
      d = p.darstellung || {};
    const leaf = s.leaf === 'herbst' ? d.herbst || AUTUMN : s.leaf === 'kahl' ? '#7a6a55' : d.laub || '#5f8a3a';
    return {
      leaf,
      bloom: s.bloom ? d.bluete || (p.bluete && p.bluete.farbe) || '#f4efe6' : null,
      fruit: s.fruit && d.frucht ? d.frucht : null,
      s,
    };
  }
  // ---------------- the plan (saved as pav-gplan-v1, shape v: 2) ----------------
  // { v: 2, items: [{ id, x, y, jahr, st, sch, pd, w, cut, mu, h, ges }], show, age, month, hour, off, kuebel: [{ k, id, loc, x, y, tag, s }], ernte }
  //   st: 'geplant' | 'gepflanzt'; sch: planting steps done; pd: planting day; w: last watering; cut: year of the last pruning; mu: mulched;
  //   ges: it was moved and keeps its shape (seedOf);
  //   h: year of the last harvest – days are garden days (days since 1.1.1970 on the game calendar plus the garden time-lapse, gardenDay);
  //   off: garden years of the time-lapse; kuebel: containers of bought plants (loc below); ernte: { year: { plant id: kg } }.
  // Version 1 (round 1: only planned plants) is taken over: every item 'geplant'.
  const AGES = [0, 5, 10, 20];
  const ITEMS_MAX = 600;
  const LOCS = ['korb', 'kasse', 'liefer', 'tor', 'auto', 'anh', 'boden', 'hand'];
  const isDay = v => Number.isInteger(v) && v > 0 && v < 200000;
  // a stored plan (any shape) → a clean plan; broken items are dropped one by one (known: a set of plant ids – unknown ids are kept
  // when it is missing, so a plan survives a data file that is still loading)
  function sanitize(st, known, year) {
    const out = {
      v: 2,
      items: [],
      show: true,
      age: 0,
      month: 6,
      hour: 14,
      off: 0,
      kuebel: [],
      ernte: {},
    };
    if (!st || typeof st !== 'object' || Array.isArray(st)) return out;
    if (typeof st.show === 'boolean') out.show = st.show;
    if (AGES.includes(st.age)) out.age = st.age;
    if (Number.isInteger(st.month) && st.month >= 1 && st.month <= 12) out.month = st.month;
    if (isNum(st.hour) && st.hour >= 0 && st.hour <= 24) out.hour = st.hour;
    if (Number.isInteger(st.off) && st.off >= 0 && st.off <= 200) out.off = st.off;
    const y0 = isNum(year) ? year : 2026;
    const okId = id => typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id) && (!known || known.has(id));
    const okXY = (x, y) => isNum(x) && isNum(y) && Math.abs(x) < 30000 && Math.abs(y) < 30000;
    // lage: a plan saved with the garden at its real place keeps the mark of its frame, and its numbers finer (gbau/gb_rahmen.js: turned
    // back they are the round ones again)
    const fein = st.rahmen ? 1e6 : 100;
    if (st.rahmen) {
      out.rahmen = st.rahmen;
      if (st.lage) out.lage = st.lage;
    }
    const r2 = v => Math.round(v * fein) / fein;
    // v25-haerte: a kind this version does not know (the preview had one more) is no broken plan – it waits in `fremd` and comes back where it is known
    const fremd = [],
      wartet = id => !!known && typeof id === 'string' && /^[a-z0-9-]{1,80}$/.test(id) && !known.has(id);
    if (Array.isArray(st.items))
      for (const it of [...st.items, ...(Array.isArray(st.fremd) ? st.fremd : [])].slice(0, ITEMS_MAX)) {
        if (!it || typeof it !== 'object' || !(okId(it.id) || wartet(it.id))) continue;
        if (!isNum(it.x) || !isNum(it.y) || Math.abs(it.x) > 500 || Math.abs(it.y) > 500) continue;
        const jahr = Number.isInteger(it.jahr) && it.jahr >= 1990 && it.jahr <= 2200 ? it.jahr : y0;
        const o = { id: it.id, x: r2(it.x), y: r2(it.y), jahr, st: 'geplant' };
        if (okGes(it.ges)) o.ges = it.ges;
        if (st.v === 2 && it.st === 'gepflanzt' && isDay(it.pd)) {
          o.st = 'gepflanzt';
          o.pd = it.pd;
          if (isDay(it.w)) o.w = it.w;
          if (Number.isInteger(it.cut)) o.cut = it.cut;
          if (Number.isInteger(it.h)) o.h = it.h;
          if (it.mu === true) o.mu = true;
        } else if (st.v === 2 && Number.isInteger(it.sch) && it.sch > 0 && it.sch < 12) o.sch = it.sch;
        (wartet(it.id) ? fremd : out.items).push(o);
      }
    if (fremd.length) out.fremd = fremd;
    if (st.v === 2 && Array.isArray(st.kuebel))
      for (const c of st.kuebel.slice(0, 200)) {
        if (!c || typeof c !== 'object' || !okId(c.id) || !LOCS.includes(c.loc)) continue;
        if (typeof c.k !== 'string' || !/^[a-z0-9-]{1,40}$/.test(c.k)) continue;
        const o = { k: c.k, id: c.id, loc: c.loc };
        if (okXY(c.x, c.y)) {
          o.x = r2(c.x);
          o.y = r2(c.y);
        } else if (c.loc === 'boden') continue;
        if (isDay(c.tag)) o.tag = c.tag;
        if (typeof c.s === 'string' && /^[a-z]{3,10}:\d{1,3}$/.test(c.s)) o.s = c.s;
        out.kuebel.push(o);
      }
    if (st.v === 2 && st.ernte && typeof st.ernte === 'object' && !Array.isArray(st.ernte))
      for (const [y, m] of Object.entries(st.ernte)) {
        if (!/^\d{4}$/.test(y) || !m || typeof m !== 'object' || Array.isArray(m)) continue;
        for (const [id, kg] of Object.entries(m))
          if (okId(id) && isNum(kg) && kg >= 0 && kg < 100000)
            (out.ernte[y] = out.ernte[y] || {})[id] = Math.round(kg * 10) / 10;
      }
    return out;
  }
  // ---------------- garden time: the game calendar plus the time-lapse of the garden (years ahead) ----------------
  const DAY_YEAR = 365;
  const gardenDay = (gameDay, off) => gameDay + (off || 0) * DAY_YEAR;
  const yearOfDay = d => new Date(d * 864e5).getUTCFullYear();
  const monthOfDay = d => new Date(d * 864e5).getUTCMonth() + 1;
  const dayDe = d => {
    const t = new Date(d * 864e5);
    return t.getUTCDate() + '.' + (t.getUTCMonth() + 1) + '.' + t.getUTCFullYear();
  };
  // age (years) of an item: planted – since its planting day at the garden day, plus the preview; planned – the preview from its planned
  // year on (null: not planted in the year shown)
  function itemAge(it, gday, preview, viewYear) {
    if (it.st === 'gepflanzt' && isDay(it.pd)) return Math.max(0, (gday - it.pd) / DAY_YEAR) + (preview || 0);
    return viewYear < it.jahr ? null : viewYear - it.jahr;
  }
  // ---------------- planting: the steps, then care and harvest ----------------
  const STEP = {
    loch: { label: 'Pflanzloch graben', dur: 3.2, anim: 'chop' },
    korb: { label: 'Wühlmauskorb einsetzen', dur: 2.4, anim: 'kneelIdle' },
    pfahl: { label: 'Pfahl setzen', dur: 2.4, anim: 'chop' },
    pflanzen: { label: 'Einpflanzen', dur: 3, anim: 'kneelIdle' },
    binden: { label: 'Anbinden', dur: 2, anim: 'interactLoop' },
    giessen: { label: 'Angießen', dur: 2.4, anim: 'pour' },
  };
  // the steps of one plant: the hole, a vole basket and a stake where its protection asks for them, planting, tying, watering in
  function plantSteps(p) {
    const s = p.schutz || [];
    return [
      'loch',
      ...(s.includes('wuehlmauskorb') ? ['korb'] : []),
      ...(s.includes('pfahl') ? ['pfahl'] : []),
      'pflanzen',
      ...(s.includes('pfahl') ? ['binden'] : []),
      'giessen',
    ];
  }
  // width of the planting hole (m) from the layer and the form (the container or the root ball)
  function holeW(p) {
    if (isTree(p)) return p.form === 'hochstamm' || p.form === 'halbstamm' ? 0.7 : 0.55;
    if (p.schicht === 'strauch' || p.schicht === 'kletter') return 0.45;
    return p.form === 'zwiebel' || p.schicht === 'wurzel' ? 0.15 : 0.25;
  }
  // young plants want water in their first two summers (May–September) when the last watering (or the planting) is a week ago;
  // → days since then, or null (no weather in the game: a rule of thumb)
  function thirst(it, gday) {
    if (it.st !== 'gepflanzt' || !isDay(it.pd) || gday - it.pd > 2 * DAY_YEAR) return null;
    const m = monthOfDay(gday);
    if (m < 5 || m > 9) return null;
    const since = gday - (isDay(it.w) && it.w > it.pd ? it.w : it.pd);
    return since >= 7 ? since : null;
  }
  // from which age a plant bears fruit (years)
  function bearingAge(p) {
    if (isTree(p)) return { spindel: 2, busch: 3, halbstamm: 4, hochstamm: 5, solitaer: 5 }[p.form] || 4;
    if (p.schicht === 'strauch' || p.schicht === 'kletter') return 2;
    return 1;
  }
  // the harvest of one plant at an age (kg, 0.1): the middle of kg_jahr, growing in from the bearing age to the final size, ±15 % by seed
  // kg a grown plant bears in a year: from the data, else a rough value by kind and form (the data leave kg_jahr empty for most plants)
  const KG_FORM = { hochstamm: 50, halbstamm: 35, busch: 18, spindel: 12 };
  // natur-ernte: vegetables and herbs, kg a plant gives over its season in a home garden (one plant of the plan as wide as the data say: a tuft of
  // carrots, a patch of spinach-sized herbs) – the ten-year page (gp_jahre.js) and the harvest by hand (gp_ernte.js) say the same
  const KG_ART = {
    tomate: 3, buschbohne: 0.3, erbse: 0.2, zucchini: 4, kuerbis: 4, kartoffel: 0.9, moehre: 0.35, zwiebel: 0.35, pfluecksalat: 0.5, mangold: 1.2,
    gruenkohl: 1, lauch: 0.6, petersilie: 0.25, dill: 0.12, thymian: 0.15, salbei: 0.3, rosmarin: 0.3, minze: 0.4, liebstoeckel: 0.6, lavendel: 0.15,
    ringelblume: 0.1, sonnenblume: 0.15, knoblauch: 0.05, rhabarber: 3, walderdbeere: 0.1, gartenerdbeere: 0.5, kapuzinerkresse: 0.3, baerlauch: 0.1,
    schnittlauch: 0.2, waldmeister: 0.06, gurke: 4, paprika: 1, radieschen: 0.13, kohlrabi: 0.32, 'rote-bete': 0.3, spinat: 0.25, basilikum: 0.2,
    oregano: 0.15, blutpflaume: 2,
  }; // prettier-ignore
  function kgFull(p) {
    const e = p.ernte || {},
      t = (p.darstellung && p.darstellung.typ) || '';
    if (Array.isArray(e.kg_jahr)) return (e.kg_jahr[0] + e.kg_jahr[1]) / 2;
    if (own(KG_ART, p.id)) return KG_ART[p.id]; // natur-ernte
    if (t === 'obstbaum') return KG_FORM[p.form] || 20;
    if (t === 'laubbaum' || t === 'nadelbaum') return 20;
    if (t === 'kletter') return 6;
    if (t === 'strauch') return isTree(p) ? 6 : 3;
    if (p.schicht === 'kraut') return 1.5;
    return 0.3;
  }
  function harvestKg(p, age, seed) {
    if (!p.ernte) return 0;
    const b = bearingAge(p);
    if (age < b) return 0;
    const kg = kgFull(p);
    const T = Math.max(b + 1, p.jahre_bis_endgroesse || 10),
      ramp = clamp((age - b + 1) / (T - b + 1), 0.2, 1),
      v = 0.85 + 0.3 * hash01(String(seed) + ':kg');
    return Math.max(0.1, Math.round(kg * ramp * v * 10) / 10);
  }
  // what can be done at a planted plant on a garden day (most urgent first): harvest, water, prune (fruit trees in late winter), mulch
  function careOf(it, p, gday) {
    if (it.st !== 'gepflanzt' || !p) return [];
    const out = [],
      m = monthOfDay(gday),
      y = yearOfDay(gday),
      age = (gday - it.pd) / DAY_YEAR;
    if (p.ernte && inMonths(m, p.ernte.monate) && age >= bearingAge(p) && it.h !== y) out.push('ernten');
    if (thirst(it, gday) !== null) out.push('giessen');
    if (p.darstellung && p.darstellung.typ === 'obstbaum' && m >= 1 && m <= 3 && it.cut !== y && age >= 0.3)
      out.push('schneiden');
    if (!it.mu && age < 1) out.push('mulchen');
    return out;
  }
  const CARE = {
    ernten: { label: 'Ernten', dur: 3, anim: 'interactLoop' },
    giessen: { label: 'Gießen', dur: 2.4, anim: 'pour' },
    schneiden: { label: 'Schneiden', dur: 3, anim: 'interactLoop' },
    mulchen: { label: 'Mulchen', dur: 2, anim: 'kneelIdle' },
  };
  // the harvest book: add a harvest, one line per year („Ernte 2027: 14,2 kg Apfel ‚Rebella‘, …“)
  function addHarvest(log, year, id, kg) {
    const y = String(year);
    (log[y] = log[y] || {})[id] = Math.round(((log[y][id] || 0) + kg) * 10) / 10;
    return log;
  }
  function harvestLines(log, db) {
    return Object.keys(log)
      .sort()
      .map(y => {
        const parts = Object.entries(log[y])
          .sort((a, b) => b[1] - a[1])
          .map(([id, kg]) => de(kg) + ' kg ' + (db.byId.get(id) ? fullName(db.byId.get(id)) : id));
        const sum = Object.values(log[y]).reduce((s, v) => s + v, 0);
        return 'Ernte ' + y + ': ' + de(sum) + ' kg – ' + parts.join(', ');
      });
  }
  // containers of bought plants: where they are, in words
  const LOC_TEXT = {
    korb: 'im Korb (noch nicht bezahlt)',
    kasse: 'an der Kasse in Kloster Veßra',
    liefer: 'wird geliefert',
    tor: 'am Gartentor',
    auto: 'im Auto',
    anh: 'auf dem Anhänger',
    boden: 'im Garten abgestellt',
    hand: 'in der Hand',
  };
  // the nursery: the bed a plant stands on (VESSRA.baumschule beete[].art) – fruit trees and nut trees, berries, ornamentals, climbers,
  // ground cover and perennials
  function bedArt(p) {
    const t = (p.darstellung && p.darstellung.typ) || '',
      f = p.funktionen || [];
    if (t === 'kletter' || p.schicht === 'kletter') return 'kletter';
    if (t === 'obstbaum' || (isTree(p) && f.includes('ertrag') && t !== 'strauch')) return 'obst';
    if (t === 'strauch' || p.schicht === 'strauch') return f.includes('ertrag') ? 'beeren' : 'zier';
    if (isTree(p)) return 'zier';
    return 'boden';
  }
  // free places of a bed whose slots all hold the nursery's own pots: the middles between neighbouring pots of a row
  function freePlaces(slots) {
    const L = slots || [],
      d = i => Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
    let dmin = 1e9;
    for (let i = 0; i + 1 < L.length; i++) dmin = Math.min(dmin, d(i));
    const out = [];
    for (let i = 0; i + 1 < L.length; i++)
      if (d(i) < dmin * 1.3) out.push([(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2]);
    return out;
  }
  // the stock (bought, not planted yet) per plant and place: [{ id, loc, n }]
  function stock(kuebel) {
    const m = new Map();
    for (const c of kuebel) {
      if (c.loc === 'korb') continue;
      const k = c.id + '|' + c.loc;
      if (!m.has(k)) m.set(k, { id: c.id, loc: c.loc, n: 0 });
      m.get(k).n++;
    }
    return [...m.values()];
  }
  // age of a plan item in the view year (null: not planted yet)
  const ageOf = (it, viewYear) => (viewYear < it.jahr ? null : viewYear - it.jahr);
  // a stable seed per item (position and plant – moving it a little keeps its look, a new one gets its own)
  // (lage: with the garden at its real place the seed goes by where the drawing has the plant – the same plant as before the turn)
  // (ges: a plant that was moved keeps the shape it had – „30,-2“, the place its seed was made of. Without it a tree that was dragged across the lawn
  // became another one every half metre, 1.1.2027)
  let saat = null;
  const GES = /^-?\d{1,5},-?\d{1,5}$/,
    okGes = v => typeof v === 'string' && GES.test(v);
  const seedOf = it => {
    if (it.ges) return it.id + '@' + it.ges;
    if (!saat) return it.id + '@' + Math.round(it.x * 2) + ',' + Math.round(it.y * 2);
    const q = saat(it.x, it.y).map(v => Math.round(Math.round(v * 1e4) / 5e3));
    return it.id + '@' + q[0] + ',' + q[1];
  };
  // before it is moved: from now on its shape is its own
  function bleibt(it) {
    if (!it.ges) it.ges = seedOf(it).slice(it.id.length + 1);
    return it;
  }
  // a planned plant as a draft keeps it
  const kurz = q => ({ id: q.id, x: q.x, y: q.y, jahr: q.jahr | 0, ...(okGes(q.ges) ? { ges: q.ges } : {}) });
  // ---------------- guilds: the middle tree at (cx, cy), the partners on rings around it ----------------
  // radius = radius_rel × crown radius of the middle tree when grown; seite null: spread all round, else an arc of ±60° on that side
  const SIDE_AZ = { nord: 0, ost: 90, sued: 180, west: 270 };
  function guildPlace(g, db, cx, cy) {
    const mid = db.byId.get(g.mitte);
    if (!mid) return [];
    const R = finalSize(mid).w / 2;
    const out = [{ id: mid.id, x: cx, y: cy, ring: -1 }];
    (g.ringe || []).forEach((ring, j) => {
      const list = [];
      for (const e of ring.pflanzen || []) for (let k = 0; k < (e.anzahl || 1); k++) list.push(e.id);
      const n = list.length,
        r = Math.max(0.3, ring.radius_rel * R);
      list.forEach((id, k) => {
        let az;
        if (ring.seite && own(SIDE_AZ, ring.seite)) {
          const span = n > 1 ? Math.min(120, (n - 1) * 40) : 0;
          az = SIDE_AZ[ring.seite] - span / 2 + (n > 1 ? (span * k) / (n - 1) : 0);
        } else az = (360 * k) / Math.max(1, n) + j * 23 + 15;
        const a = (az * Math.PI) / 180;
        out.push({
          id,
          x: Math.round((cx + Math.sin(a) * r) * 100) / 100,
          y: Math.round((cy + Math.cos(a) * r) * 100) / 100,
          ring: j,
        });
      });
    });
    return out;
  }
  // ---------------- lists: what is planned (Pflanzliste) and what to buy (Einkaufsliste) ----------------
  const LAYER = {
    baum: 'Bäume',
    kleinbaum: 'Kleinbäume',
    strauch: 'Sträucher',
    kraut: 'Kräuter und Stauden',
    boden: 'Bodendecker',
    wurzel: 'Wurzel- und Knollenpflanzen',
    kletter: 'Kletterpflanzen',
  };
  const LAYERS = Object.keys(LAYER);
  const FORM = {
    busch: 'Busch',
    spindel: 'Spindel',
    halbstamm: 'Halbstamm',
    hochstamm: 'Hochstamm',
    solitaer: 'Solitär',
    strauch: 'Strauch',
    staude: 'Staude',
    kletter: 'Kletterpflanze',
    bodendecker: 'Bodendecker',
    zwiebel: 'Zwiebel',
    einjaehrig: 'einjährig',
  };
  const SCHUTZ = {
    wuehlmauskorb: 'Wühlmauskorb (Drahtkorb um den Wurzelballen)',
    verbissschutz: 'Verbissschutz (Ziegen, Rehe, Hasen)',
    pfahl: 'Baumpfahl mit Anbindeband',
    stammschutz: 'Stammschutz (Weißanstrich oder Manschette)',
    frostschutz: 'Frostschutzvlies für späte Fröste',
  };
  const fullName = p => p.name + (p.sorte ? ' ‚' + p.sorte + '‘' : '');
  const dateDe = s =>
    /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : s || '';
  function kammbach(p) {
    const b = p.bezug || {},
      st = b.stand ? ' (Stand ' + dateDe(b.stand) + ')' : '';
    const t =
      b.kammbach === 'kategorie'
        ? 'Art im Sortiment, Sorte und Form anfragen'
        : b.kammbach === 'nein'
          ? 'nicht im Sortiment – anderswo besorgen'
          : 'unbekannt – nachfragen';
    return 'bei Kammbach: ' + t + st + (b.hinweis ? ' – ' + b.hinweis : '');
  }
  // items grouped by plant: [{ p, n, items }] in the order of the layers, then by name
  function groups(items, db) {
    const by = new Map();
    for (const it of items) {
      const p = db.byId.get(it.id);
      if (!p) continue;
      if (!by.has(p.id)) by.set(p.id, { p, n: 0, items: [] });
      const g = by.get(p.id);
      g.n++;
      g.items.push(it);
    }
    return [...by.values()].sort(
      (a, b) =>
        LAYERS.indexOf(a.p.schicht) - LAYERS.indexOf(b.p.schicht) || fullName(a.p).localeCompare(fullName(b.p), 'de')
    );
  }
  // opts: { date: 'TT.MM.JJJJ', where(it) → text about the spot, test: true when the data are test data }
  function plantList(items, db, opts = {}) {
    const G = groups(items, db);
    const L = ['Pflanzplan Garten Ratscher' + (opts.date ? ' – ' + opts.date : '')];
    if (opts.test) L.push('ACHTUNG: Testdaten – keine echten Pflanzenwerte.');
    L.push(opts.achsen || 'Lage in Metern: x nach Osten, y nach Norden (Ursprung: Südwestecke der Bodenplatte).');
    if (!G.length) {
      L.push('', 'Noch nichts geplant.');
      return L.join('\n');
    }
    for (const layer of LAYERS) {
      const gs = G.filter(g => g.p.schicht === layer);
      if (!gs.length) continue;
      L.push('', LAYER[layer] + ' (' + gs.reduce((s, g) => s + g.n, 0) + ')');
      for (const g of gs) {
        const p = g.p,
          F = finalSize(p);
        L.push(
          '- ' +
            g.n +
            ' × ' +
            fullName(p) +
            (p.form ? ', ' + FORM[p.form] : '') +
            (p.unterlage ? ', Unterlage ' + p.unterlage : '') +
            ' – ausgewachsen etwa ' +
            de(F.h) +
            ' m hoch, ' +
            de(F.w) +
            ' m breit'
        );
        for (const it of g.items) {
          const o = opts.ort ? opts.ort(it) : [it.x, it.y];
          L.push(
            '    bei x ' +
              de(o[0]) +
              ' / y ' +
              de(o[1]) +
              ' m' +
              (it.st === 'gepflanzt' && isDay(it.pd) ? ', gepflanzt am ' + dayDe(it.pd) : ', Pflanzjahr ' + it.jahr) +
              (opts.where ? opts.where(it) : '')
          );
        }
      }
    }
    return L.join('\n');
  }
  function shopList(items, db, opts = {}) {
    const G = groups(items, db);
    const L = [
      'Einkaufsliste für die Baumschule Kammbach, Kloster Veßra' + (opts.date ? ' – Stand ' + opts.date : ''),
      'Garten Ratscher (Auenlehm, Tallage mit Spätfrost; Bodenwerte geschätzt)',
    ];
    if (opts.test) L.push('ACHTUNG: Testdaten – keine echten Pflanzenwerte.');
    if (!G.length) {
      L.push('', 'Noch nichts geplant.');
      return L.join('\n');
    }
    for (const layer of LAYERS) {
      const gs = G.filter(g => g.p.schicht === layer);
      if (!gs.length) continue;
      L.push('', LAYER[layer]);
      for (const g of gs) {
        const p = g.p;
        L.push(
          '- ' +
            g.n +
            ' × ' +
            fullName(p) +
            (p.form ? ' – ' + FORM[p.form] : '') +
            (p.unterlage ? ', Unterlage ' + p.unterlage : '') +
            ' – ' +
            kammbach(p) +
            ' – pflanzen ' +
            monthRange(p.pflanzzeit)
        );
      }
    }
    const acc = new Map();
    for (const g of G)
      for (const s of g.p.schutz || []) {
        if (!acc.has(s)) acc.set(s, { n: 0, for: [] });
        const a = acc.get(s);
        a.n += g.n;
        a.for.push(g.p.name);
      }
    if (acc.size) {
      L.push('', 'Zubehör zum Pflanzen');
      for (const [s, a] of acc)
        L.push('- ' + a.n + ' × ' + (SCHUTZ[s] || s) + ' – für ' + [...new Set(a.for)].join(', '));
    }
    return L.join('\n');
  }
  return {
    clamp,
    inMonths,
    monthName,
    monthRange,
    hash01,
    de,
    index,
    isTree,
    finalSize,
    growth,
    sizeAt,
    crown,
    season,
    colours,
    AGES,
    LOCS,
    sanitize,
    ageOf,
    DAY_YEAR,
    gardenDay,
    yearOfDay,
    monthOfDay,
    dayDe,
    itemAge,
    STEP,
    plantSteps,
    holeW,
    thirst,
    bearingAge,
    harvestKg,
    kgFull,
    careOf,
    CARE,
    addHarvest,
    harvestLines,
    LOC_TEXT,
    stock,
    bedArt,
    freePlaces,
    seedOf,
    bleibt,
    kurz,
    // lage: (x, y) → [x, y] in the drawing, or null (gplan/gplan.js)
    set saat(f) {
      saat = typeof f === 'function' ? f : null;
    },
    guildPlace,
    LAYER,
    LAYERS,
    FORM,
    SCHUTZ,
    fullName,
    dateDe,
    kammbach,
    groups,
    plantList,
    shopList,
  };
})();

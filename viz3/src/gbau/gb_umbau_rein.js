// ===================== garten-umbau (V20z): a building of today rebuilt in a draft – the pure part (GBUMBAUREIN) =====================
// Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können …, denn das passiert ja auch im echten Leben, dass man
// Bestehendes verändert“ – angeklickt: „Umbauen“. A draft may give a building of today a new coat of paint and a new roof covering
// (gbau/gb_umbau.js applies it to the model): { [key]: { farbe?, dach? } } – farbe: a finish of the catalogue (GBKAT.FARBEN), dach: a
// roofing (GBKAT.DECKUNG, no glass). It lives in the draft beside the draft's other changes to the garden of today
// (GBAU.state.best.umbau), so undo, the drafts, copies and saving carry it.
//   GBUMBAUREIN.KEYS                 the buildings that can be rebuilt
//   GBUMBAUREIN.DACH                 the roofings offered
//   GBUMBAUREIN.norm(u)              the changes cleaned up: known buildings, known finishes and roofings – or null for none
//   GBUMBAUREIN.dachRat(id, neig)    { ok, min, kg, schwer } – does that roofing suit a roof of that pitch, and what it weighs
//                                    (garten-umbau2: with the roof's faces as third argument every face must suit; achtung(id, M):
//                                    the sentence that says so)
//   GBUMBAUREIN.stil(haus, darf, M)  (V21u) what a style garden paints and covers anew: { umbau, worte, eur }
//   GBUMBAUREIN.kosten(fl, c)        { farbe, dach, summe } – rough cost of material in euro for the areas fl { fassade, dachfl } (m²)
// garten-umbau2 (night of 15./16.12.2026): the rebuild's material for the lists, and its jobs for the project list by year.
//   a change may carry year and state of its two jobs: fj, fs (the paint), dj, ds (the roof) – as o.jahr and o.stand of a planned
//   thing (gbau/gb_projekte.js); missing: the current year, 'geplant'
//   GBUMBAUREIN.NAME                 the buildings' names; HEUTE_DACH: what their roofs wear today (the photos of 26.10.2026)
//   GBUMBAUREIN.dachMasse(tris)      a roof measured from its triangles: the area the rain meets (faces hidden under others do not
//                                    count), mean pitch, metres of eaves, ridge, verges and upper edges
//   GBUMBAUREIN.material(M, c, key)  { zeilen: [{ teil, bez, menge, einheit }], hinweise: [text] } – what the paint and the roofing take
//                                    for the measures M { fassade, dachfl, neig, traufe, first, ortgang, pult, rand }
//   GBUMBAUREIN.arbeit(M, c)         { farbe, dach } hours of work – rules of thumb
//   GBUMBAUREIN.jobs(u, masse, o)    the jobs of a draft's rebuilding [{ key, was, name, zusatz, jahr, stand, eur, std }]
//   GBUMBAUREIN.text(L)              the rebuild's part of the timber and material list, as text
//   GBUMBAUREIN.art(key)             what there is to rebuild on a building { fass, dach, schalung }; farben(key): its finishes;
//                                    OHNE[key]: why a building has nothing to rebuild; was(key, c): a rebuilding in words
import { GBKAT } from './gb_katalog.js';
export const GBUMBAUREIN = (() => {
  const KEYS = ['bungalow', 'holzhaus', 'washhouse', 'werkstatt', 'garage', 'carport'];
  const DACH = ['schindel', 'pappe', 'blech', 'well', 'ziegel', 'gruen'];
  // garten-umbau2: what there is to rebuild on a building – its skin and whether its roof takes a covering of the catalogue.
  //   fass  'bretter' painted boards (the four buildings of V20z)
  //         'blech'   corrugated sheet: the garage – paint only (the gable roof of today's stays as it is, the flat roof of the later one
  //                   carries the solar modules)
  //         'gebaelk' the carport's white timber frame; its roof of sheet lies on the rafters without boarding (schalung false)
  // The greenhouse – glass in aluminium – has nothing to paint and nothing to cover (OHNE: said in its properties).
  const ART = { garage: { fass: 'blech', dach: false }, carport: { fass: 'gebaelk', schalung: false } };
  const art = k => Object.assign({ fass: 'bretter', dach: true, schalung: true }, ART[k]);
  const OHNE = {
    greenhouse:
      'Das Gewächshaus ist aus Glas in einem Rahmen aus Aluminium: da gibt es nichts zu streichen und nichts neu zu decken. Verschieben, Abreißen und Ersetzen stehen oben.',
  };
  // the finishes of a building: the wood tones (bare larch, honey glaze) only on boards; on sheet and timber „Schwarz geflämmt“ is
  // plain black
  const farben = k =>
    GBKAT.FARBEN.filter(f => art(k).fass === 'bretter' || (f.id !== 'natur' && f.id !== 'honig')).map(f =>
      art(k).fass !== 'bretter' && f.id === 'schwarz' ? Object.assign({}, f, { name: 'Schwarz' }) : f
    );
  // what the skin is called, and the paint for it: a litre covers about … m² in one coat; sheet has a fifth more surface (its ribs)
  const HAUT = {
    bretter: { name: 'Fassade', farbe: 'Farbe oder Lasur', m2l: 8, mehr: 1, zeug: 'Pinsel, Abdeckband, Schleifpapier' },
    blech: {
      name: 'Wände',
      farbe: 'Metallschutzlack',
      m2l: 10,
      mehr: 1.2,
      zeug: 'Pinsel, Rolle, Drahtbürste, Abdeckband',
    },
    gebaelk: { name: 'Gebälk', farbe: 'Holzfarbe', m2l: 8, mehr: 1, zeug: 'Pinsel, Abdeckband, Schleifpapier' },
  };
  const NAME = {
    bungalow: 'Bungalow',
    holzhaus: 'Holzhaus',
    washhouse: 'Waschhaus',
    werkstatt: 'Werkstatt',
    garage: 'Garage',
    carport: 'Carport',
    greenhouse: 'Gewächshaus',
  };
  // what the roofs wear today (Falko's photos of 26.10.2026; the models: garden/*.js) – what comes off before a new covering goes on
  const HEUTE_DACH = {
    bungalow: 'schindel',
    holzhaus: 'schindel',
    werkstatt: 'schindel',
    washhouse: 'pappe',
    garage: 'well',
    carport: 'well',
  };
  // garten-umbau (V21u): the colours of today that a finish of the catalogue already matches (no change to paint it so)
  const HEUTE_FARBE = { carport: 'weiss' };
  // two coats of glaze or paint with primer, brushes and masking: euro per m² of wall
  const FARBE_EUR = 6;
  // a covering heavier than this asks for a look at the rafters (kg per m²)
  const SCHWER = 20;
  const STAND = ['idee', 'geplant', 'gebaut'];
  const okFarbe = (id, k) => typeof id === 'string' && farben(k).some(f => f.id === id);
  const okDach = (id, k) => typeof id === 'string' && DACH.includes(id) && art(k).dach;
  const okJahr = v => Number.isInteger(v) && v >= 2000 && v <= 2100;
  function norm(u) {
    if (!u || typeof u !== 'object' || Array.isArray(u)) return null;
    const out = {};
    for (const k of KEYS) {
      const c = u[k];
      if (!c || typeof c !== 'object') continue;
      const o = {};
      if (okFarbe(c.farbe, k)) o.farbe = c.farbe;
      if (okDach(c.dach, k)) o.dach = c.dach;
      // garten-umbau2: year and state of the two jobs, only beside their change and only when they say something
      if (o.farbe && okJahr(c.fj)) o.fj = c.fj;
      if (o.farbe && STAND.includes(c.fs) && c.fs !== 'geplant') o.fs = c.fs;
      if (o.dach && okJahr(c.dj)) o.dj = c.dj;
      if (o.dach && STAND.includes(c.ds) && c.ds !== 'geplant') o.ds = c.ds;
      if (o.farbe || o.dach) out[k] = o;
    }
    return Object.keys(out).length ? out : null;
  }
  // garten-umbau2: flaechen – the roof's faces [{ a (m²), neig (°) }]: a roof of several faces suits a roofing when every face
  // does (the bungalow's main roof has 23°, its annex and lean-to roofs are nearly flat); zuFlach, zuSteil: the m² that do not,
  // alle: none of the roof does. Without faces the mean pitch decides, as before.
  function dachRat(id, neig, flaechen) {
    const d = GBKAT.DECKUNG.find(e => e.id === id);
    if (!d) return null;
    const flach = n => n < d.min - 0.5,
      steil = n => n > d.max + 0.5,
      R = { ok: !flach(neig) && !steil(neig), min: d.min, max: d.max, kg: d.kg, schwer: d.kg > SCHWER };
    if (Array.isArray(flaechen) && flaechen.length) {
      let ges = 0;
      R.zuFlach = 0;
      R.zuSteil = 0;
      for (const f of flaechen) {
        ges += f.a;
        if (flach(f.neig)) R.zuFlach += f.a;
        else if (steil(f.neig)) R.zuSteil += f.a;
      }
      R.ok = R.zuFlach < 0.5 && R.zuSteil < 0.5;
      R.alle = R.zuFlach + R.zuSteil > ges - 0.5;
    }
    return R;
  }
  // garten-umbau2: what to say when a roofing does not suit a roof with the measures M { neig, flaechen? } – '' when it does
  function achtung(id, M) {
    const d = GBKAT.DECKUNG.find(e => e.id === id),
      R = d && M ? dachRat(id, M.neig, M.flaechen) : null;
    if (!R || R.ok) return '';
    const braucht = id === 'schindel' || id === 'ziegel' ? 'brauchen' : 'braucht',
      grad = v => (+v).toFixed(0),
      teil = R.alle === false,
      mittel = Array.isArray(M.flaechen) && M.flaechen.length > 1 ? 'im Mittel ' : '';
    if (teil ? R.zuFlach >= 0.5 : M.neig < d.min)
      return teil
        ? `Achtung: ${d.name} ${braucht} mindestens ${d.min}° – ${grad(R.zuFlach)} m² dieses Dachs sind flacher.`
        : `Achtung: ${d.name} ${braucht} mindestens ${d.min}° – dieses Dach hat ${mittel}${grad(M.neig)}°.`;
    return teil
      ? `Achtung: ${d.name} hält nur bis ${d.max}° – ${grad(R.zuSteil)} m² dieses Dachs sind steiler.`
      : `Achtung: ${d.name} hält nur bis ${d.max}° – dieses Dach hat ${mittel}${grad(M.neig)}°.`;
  }
  // garten-umbau (V21u, Teil 3): the coat and the roofing a style garden gives the buildings of today – haus { farbe, dach: [id …] } of
  // the style (gb_ideen_daten.js GESTALT), darf(k, 'farbe' | 'dach') what the settings allow, M(k) the building's measures (gb_umbau.js
  // fakten) or null when it does not stand. The colour it wears today is no change; a roofing only when every face of the roof takes it
  // and it is another than today's. → { umbau: { [key]: { farbe?, dach? } } | null, worte: [text], eur }
  function stil(haus, darf, M) {
    const umbau = {},
      kann = [],
      neu = [],
      dach = {};
    let summe = 0;
    for (const k of haus ? KEYS : []) {
      const m = M(k);
      if (!m) continue;
      const c = {},
        h = m.heute || {};
      if (m.kannFarbe) {
        // (one that wears the colour already is one of „alle Gebäude“, but no change)
        const schon = haus.farbe === (h.farbe || HEUTE_FARBE[k]);
        if (!schon) kann.push(k);
        if (!schon && darf(k, 'farbe') && okFarbe(haus.farbe, k)) {
          c.farbe = haus.farbe;
          neu.push(k);
        }
      }
      if (m.kannDach && art(k).dach && darf(k, 'dach')) {
        const d = (haus.dach || []).find(id => id !== m.altDach && dachRat(id, m.neig, m.flaechen).ok);
        if (d) {
          c.dach = d;
          (dach[d] = dach[d] || []).push(k);
        }
      }
      if (!c.farbe && !c.dach) continue;
      umbau[k] = c;
      summe += kosten(m, c).summe;
    }
    const liste = L => {
        const N = L.map(k => NAME[k]);
        return N.length < 2 ? N.join('') : N.slice(0, -1).join(', ') + ' und ' + N[N.length - 1];
      },
      worte = [];
    if (neu.length) {
      const f = GBKAT.FARBEN.find(e => e.id === haus.farbe),
        ton = haus.farbe === 'schwarz' ? 'Schwarz' : f.name;
      worte.push(`${neu.length === kann.length && neu.length > 3 ? 'alle Gebäude' : liste(neu)} in ${ton}`);
    }
    for (const [id, L] of Object.entries(dach))
      worte.push(
        `${id === 'gruen' ? 'Gründach' : GBKAT.DECKUNG.find(e => e.id === id).name} auf ${liste(L)}` +
          (dachRat(id, 10).schwer ? ' (vorher die Sparren prüfen)' : '')
      );
    return { umbau: Object.keys(umbau).length ? umbau : null, worte, eur: summe };
  }
  const eur = v => Math.round(v / 10) * 10;
  // (garten-umbau2: a roof without boarding – fl.ohneSchalung, the carport – needs boards under shingles, felt, standing seam and a
  // green roof: rough boards at 15 € per m² with 5 % offcuts)
  const BRAUCHT_SCHALUNG = ['schindel', 'pappe', 'blech', 'gruen'],
    SCHALUNG_EUR = 15;
  function kosten(fl, c) {
    const d = c && c.dach ? GBKAT.DECKUNG.find(e => e.id === c.dach) : null,
      farbe = c && c.farbe && fl ? eur((fl.fassade || 0) * FARBE_EUR) : 0,
      schal =
        d && fl && fl.ohneSchalung && BRAUCHT_SCHALUNG.includes(d.id) ? (fl.dachfl || 0) * SCHALUNG_EUR * 1.05 : 0,
      // 8 % for laps and offcuts
      dach = d && fl ? eur((fl.dachfl || 0) * d.eur * 1.08 + schal) : 0;
    return { farbe, dach, summe: farbe + dach };
  }
  // ---------------- garten-umbau2: a roof measured from its triangles ----------------
  // tris: [[ax, ay, az, bx, by, bz, cx, cy, cz] …] in metres, y up. The roof meshes of the buildings of today are merged boxes and
  // prisms: slabs of covering, and under them sometimes the body of the roof (the bungalow's gable prism) whose faces no rain meets.
  //   - a face looks up when its normal rises by more than 0.3 (steeper than about 72° it is a wall)
  //   - a face is hidden when at least three of four points on it lie under another face (up to 0.6 m below it)
  //   - faces in one plane are one roof face (two slabs side by side); faces under 0.6 m² or narrower than 0.5 m are edges of
  //     slabs or ridge caps and do not count
  // → { flaeche (m², measured on the slope), cos (plan area / roof area), neig (°: the mean pitch, by area),
  //     traufe, first, ortgang, pult, rand (m): eaves, ridge, verges, upper edges of single slopes, edges of flat faces,
  //     flaechen: [{ a, neig, lu, lv }] }
  function dachMasse(tris) {
    const F = [];
    for (const t of tris || []) {
      const ux = t[3] - t[0],
        uy = t[4] - t[1],
        uz = t[5] - t[2],
        vx = t[6] - t[0],
        vy = t[7] - t[1],
        vz = t[8] - t[2];
      let nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) continue;
      nx /= l;
      ny /= l;
      nz /= l;
      if (ny < 0.3) continue;
      F.push({ t, nx, ny, nz, ar: l / 2, d: nx * t[0] + ny * t[1] + nz * t[2] });
    }
    // the height of a face's plane over a point of the plan, and whether the point lies in the face's outline
    const hoehe = (f, x, z) => (f.d - f.nx * x - f.nz * z) / f.ny;
    const drin = (t, x, z) => {
      const s = (ax, az, bx, bz) => (bx - ax) * (z - az) - (bz - az) * (x - ax),
        a = s(t[0], t[2], t[3], t[5]),
        b = s(t[3], t[5], t[6], t[8]),
        c = s(t[6], t[8], t[0], t[2]);
      return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
    };
    const sichtbar = F.filter(f => {
      const t = f.t,
        mx = (t[0] + t[3] + t[6]) / 3,
        mz = (t[2] + t[5] + t[8]) / 3;
      let zu = 0;
      for (const [x, z] of [
        [mx, mz],
        [mx * 0.4 + t[0] * 0.6, mz * 0.4 + t[2] * 0.6],
        [mx * 0.4 + t[3] * 0.6, mz * 0.4 + t[5] * 0.6],
        [mx * 0.4 + t[6] * 0.6, mz * 0.4 + t[8] * 0.6],
      ]) {
        const y = hoehe(f, x, z);
        if (
          F.some(g => {
            if (g === f || !drin(g.t, x, z)) return false;
            const dy = hoehe(g, x, z) - y;
            return dy > 0.002 && dy < 0.6;
          })
        )
          zu++;
      }
      return zu < 3;
    });
    // faces of one plane
    const G = [];
    for (const f of sichtbar) {
      let g = G.find(q => q.nx * f.nx + q.ny * f.ny + q.nz * f.nz > 0.9995 && Math.abs(q.d - f.d) < 0.03);
      if (!g) G.push((g = { nx: f.nx, ny: f.ny, nz: f.nz, d: f.d, a: 0, f: [] }));
      g.a += f.ar;
      g.f.push(f);
    }
    const R = { flaeche: 0, cos: 1, neig: 0, traufe: 0, first: 0, ortgang: 0, pult: 0, rand: 0, flaechen: [] };
    let cs = 0;
    const schraeg = [];
    for (const g of G) {
      if (g.a < 0.6) continue;
      const h = Math.hypot(g.nx, g.nz),
        flach = h < 0.03;
      // along the face level (u) and up the face (v); a flat face: along the longer leg of its largest triangle
      let ux, uy, uz, vx, vy, vz;
      if (flach) {
        const t = g.f.slice().sort((a, b) => b.ar - a.ar)[0].t,
          E = [
            [t[3] - t[0], t[5] - t[2]],
            [t[6] - t[3], t[8] - t[5]],
            [t[0] - t[6], t[2] - t[8]],
          ].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[1],
          l = Math.hypot(E[0], E[1]) || 1;
        [ux, uy, uz] = [E[0] / l, 0, E[1] / l];
        [vx, vy, vz] = [-uz, 0, ux];
      } else {
        [ux, uy, uz] = [-g.nz / h, 0, g.nx / h];
        [vx, vy, vz] = [(-g.nx * g.ny) / h, h, (-g.nz * g.ny) / h];
      }
      let u0 = Infinity,
        u1 = -Infinity,
        v0 = Infinity,
        v1 = -Infinity,
        oben = -Infinity;
      for (const f of g.f)
        for (let i = 0; i < 9; i += 3) {
          const x = f.t[i],
            y = f.t[i + 1],
            z = f.t[i + 2],
            u = x * ux + y * uy + z * uz,
            v = x * vx + y * vy + z * vz;
          u0 = Math.min(u0, u);
          u1 = Math.max(u1, u);
          v0 = Math.min(v0, v);
          v1 = Math.max(v1, v);
          oben = Math.max(oben, y);
        }
      const lu = u1 - u0,
        lv = v1 - v0;
      // a strip narrower than half a metre is a ridge cap or an edge, no roof face of its own
      if (Math.min(lu, lv) < 0.5) continue;
      R.flaeche += g.a;
      cs += g.a * g.ny;
      R.flaechen.push({ a: g.a, neig: (Math.acos(Math.min(1, g.ny)) * 180) / Math.PI, lu, lv });
      if (flach) R.rand += 2 * (lu + lv);
      else {
        R.traufe += lu;
        R.ortgang += 2 * lv;
        schraeg.push({ g, h, lu, oben, paar: false });
      }
    }
    // a ridge: two slopes falling apart whose upper edges meet; a slope alone ends at an upper edge (a wall, a single-pitch ridge)
    for (const a of schraeg) {
      if (a.paar) continue;
      const b = schraeg.find(
        q =>
          q !== a &&
          !q.paar &&
          Math.abs(q.oben - a.oben) < 0.35 &&
          (q.g.nx * a.g.nx + q.g.nz * a.g.nz) / (q.h * a.h) < -0.9
      );
      if (b) {
        a.paar = b.paar = true;
        R.first += Math.min(a.lu, b.lu);
      } else R.pult += a.lu;
    }
    if (R.flaeche > 0) R.cos = cs / R.flaeche;
    R.neig = (Math.acos(Math.max(-1, Math.min(1, R.cos))) * 180) / Math.PI;
    return R;
  }
  // ---------------- garten-umbau2: what the paint and the roofing take ----------------
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const auf = (v, schritt) => Math.ceil(v / schritt - 1e-9) * schritt;
  // paint: a litre covers about 8 m² of planed or painted boards in one coat (the makers' range is 6–10; HAUT above), the primer 10 m²
  const GRUND_M2_L = 10;
  // per covering: [what, per which measure, how much of it per unit of that measure, unit, rounded up to]
  //   A roof area (m²) · T eaves · F ridge · O verges · P upper edges of single slopes · R edges of flat faces (m)
  const DECK_TEILE = {
    schindel: [
      ['Bitumenschindeln (mit 8 % Verschnitt)', 'A', 1.08, 'm²', 1],
      ['Vordeckbahn V13 unter den Schindeln', 'A', 1.1, 'm²', 1],
      ['Dachpappstifte 25 mm', 'A', 0.1, 'kg', 0.5],
      ['Trauf- und Ortgangblech', 'TOR', 1, 'm', 1],
      ['Firstabdeckung aus Schindeln', 'F', 1, 'm', 1],
      ['Wandanschluss- oder Pultblech am oberen Rand', 'P', 1, 'm', 1],
      ['Bitumen-Kaltkleber für Ränder und flache Flächen', 'A', 0.1, 'kg', 1],
    ],
    pappe: [
      ['Bitumenbahn, untere Lage (V13, genagelt)', 'A', 1.1, 'm²', 1],
      ['Bitumenbahn, obere Lage (beschiefert, verklebt)', 'A', 1.1, 'm²', 1],
      ['Dachpappstifte 25 mm', 'A', 0.1, 'kg', 0.5],
      ['Bitumen-Kaltkleber für die obere Lage', 'A', 0.6, 'kg', 1],
      ['Trauf- und Ortgangblech', 'TOR', 1, 'm', 1],
      ['Wandanschluss- oder Pultblech am oberen Rand', 'P', 1, 'm', 1],
    ],
    blech: [
      ['Stehfalzblech in Bahnen (mit 8 % Verschnitt)', 'A', 1.08, 'm²', 1],
      ['Trennlage unter dem Blech', 'A', 1.1, 'm²', 1],
      ['Hafte mit Schrauben (5 je m²)', 'A', 5, 'Stück', 10],
      ['Traufblech und Ortgangblech', 'TOR', 1, 'm', 1],
      ['Firstblech', 'F', 1, 'm', 1],
      ['Wandanschluss- oder Pultblech am oberen Rand', 'P', 1, 'm', 1],
    ],
    well: [
      ['Wellblech in Tafeln (mit Überdeckung)', 'A', 1.12, 'm²', 1],
      ['Dachlatten 40/60 quer als Auflage, alle 60 cm', 'A', 1.7, 'm', 1],
      ['Spenglerschrauben mit Dichtscheibe (8 je m²)', 'A', 8, 'Stück', 50],
      ['Ortgangwinkel', 'OR', 1, 'm', 1],
      ['Firstblech', 'F', 1, 'm', 1],
      ['Wandanschluss- oder Pultblech am oberen Rand', 'P', 1, 'm', 1],
    ],
    ziegel: [
      ['Dachziegel (etwa 10 je m², mit 5 % Bruch)', 'A', 10.5, 'Stück', 10],
      ['Unterspannbahn', 'A', 1.1, 'm²', 1],
      ['Konterlatten 30/50 auf den Sparren', 'A', 1.45, 'm', 1],
      ['Dachlatten 30/50, alle 34 cm', 'A', 3, 'm', 1],
      ['Firstziegel mit Klammern (3 je m)', 'F', 3, 'Stück', 1],
      ['Firstlatte mit Haltern', 'F', 1, 'm', 1],
      ['Ortgangziegel (3 je m)', 'O', 3, 'Stück', 1],
      ['Traufblech mit Lüftungsgitter', 'T', 1, 'm', 1],
      ['Sturmklammern (jeder dritte Ziegel)', 'A', 3.5, 'Stück', 50],
      ['Nägel und Schrauben für die Latten', 'A', 0.05, 'kg', 0.5],
    ],
    gruen: [
      ['Wurzelfeste Dachbahn', 'A', 1.1, 'm²', 1],
      ['Schutz- und Speichervlies', 'A', 1.05, 'm²', 1],
      ['Dränmatte', 'A', 1.05, 'm²', 1],
      ['Filtervlies', 'A', 1.05, 'm²', 1],
      ['Substrat für Sedum, 8 cm hoch', 'A', 0.088, 'm³', 0.1],
      ['Sedum-Sprossen (80 g je m²)', 'A', 0.08, 'kg', 0.5],
      ['Kiesfangleiste an der Traufe', 'T', 1, 'm', 1],
      ['Randstreifen aus Kies, 30 cm breit', 'TOPR', 1, 'm', 1],
    ],
  };
  const entsorgen = (alt, M) => {
    const d = GBKAT.DECKUNG.find(e => e.id === alt);
    if (!d) return 'Die alte Deckung abnehmen und entsorgen – der Wertstoffhof sagt, wohin damit.';
    const kg = Math.round(((M.dachfl || 0) * d.kg) / 10) * 10,
      was = `Die alte Deckung (${d.name}, etwa ${de(M.dachfl, 0)} m², rund ${kg} kg) abnehmen und entsorgen`;
    if (alt === 'schindel' || alt === 'pappe')
      return `${was}: Bitumenbahnen und -schindeln nimmt der Wertstoffhof gegen Gebühr als Dachpappe; sehr alte, teerhaltige Pappe ist gefährlicher Abfall – vorher beim Abfallbetrieb des Landkreises fragen.`;
    if (alt === 'well' || alt === 'blech') return `${was}: Blech geht zum Schrotthändler.`;
    return `${was} – der Wertstoffhof sagt, wohin damit.`;
  };
  // M: { fassade, dachfl, neig, traufe, first, ortgang, pult, rand }; c: { farbe?, dach? }; key: the building (what its roof wears today)
  function material(M, c, key) {
    const Z = [],
      H = [];
    if (!M || !c) return { zeilen: Z, hinweise: H };
    const haut = art(key).fass,
      HT = HAUT[haut];
    if (c.farbe && M.fassade > 0) {
      const f = farben(key).find(e => e.id === c.farbe) || GBKAT.FARBEN.find(e => e.id === c.farbe),
        fl = M.fassade * HT.mehr,
        teil = HT.name;
      Z.push({
        teil,
        art: 'farbe',
        bez: `${HT.farbe} „${f ? f.name : c.farbe}“, zwei Anstriche`,
        menge: auf((fl * 2) / HT.m2l, 0.5),
        einheit: 'l',
      });
      Z.push({
        teil,
        art: 'farbe',
        bez: haut === 'blech' ? 'Haftgrund für verzinktes Blech, ein Anstrich' : 'Grundierung, ein Anstrich',
        menge: auf(fl / GRUND_M2_L, 0.5),
        einheit: 'l',
      });
      Z.push({ teil, art: 'farbe', bez: HT.zeug, menge: 1, einheit: 'Satz' });
      H.push(
        haut === 'blech'
          ? `Wände: ${de(M.fassade)} m² Blech außen, mit den Rippen etwa ein Fünftel mehr; ein Liter reicht für etwa ${HT.m2l} m² je Anstrich. Vorher Rost abbürsten und entfetten.`
          : haut === 'gebaelk'
            ? `Gebälk: ${de(M.fassade)} m² Oberfläche von Pfosten, Pfetten, Sparren und Kopfbändern; ein Liter reicht für etwa ${HT.m2l} m² je Anstrich. Vorher abbürsten, lose Farbe abschleifen.`
            : `Fassade: ${de(M.fassade)} m² Bretter ohne Fenster und Türen; ein Liter reicht für etwa ${HT.m2l} m² je Anstrich. Vorher abbürsten, lose Farbe abschleifen.`
      );
    }
    const d = c.dach ? GBKAT.DECKUNG.find(e => e.id === c.dach) : null;
    if (d && M.dachfl > 0 && DECK_TEILE[d.id]) {
      // a roof without boarding gets it first, where the covering needs one
      const schal = !!M.ohneSchalung && BRAUCHT_SCHALUNG.includes(d.id);
      if (schal)
        Z.push({
          teil: 'Dach',
          art: 'dach',
          bez: 'Dachschalung aus Rauspund 24 mm auf die Sparren',
          menge: auf(M.dachfl * 1.05, 1),
          einheit: 'm²',
        });
      const L = {
        A: M.dachfl,
        T: M.traufe || 0,
        F: M.first || 0,
        O: M.ortgang || 0,
        P: M.pult || 0,
        R: M.rand || 0,
      };
      for (const [bez, mass, je, einheit, schritt] of DECK_TEILE[d.id]) {
        const basis = mass.split('').reduce((n, q) => n + L[q], 0),
          menge = auf(basis * je, schritt);
        if (menge > 0) Z.push({ teil: 'Dach', art: 'dach', bez, menge, einheit });
      }
      const R = dachRat(d.id, M.neig, M.flaechen),
        acht = achtung(d.id, M);
      H.push(
        `Dach: ${de(M.dachfl)} m² auf der Schräge gemessen, im Mittel ${de(M.neig, 0)}°${L.T ? `, Traufe ${de(L.T)} m` : ''}${L.F ? `, First ${de(L.F)} m` : ''}${L.O ? `, Ortgang ${de(L.O)} m` : ''}. ${M.ohneSchalung ? (schal ? 'Das Blech liegt heute ohne Schalung auf den Sparren – diese Deckung braucht eine.' : 'Das Blech liegt heute ohne Schalung auf den Sparren.') : 'Die Schalung bleibt; morsche Bretter beim Abdecken ersetzen.'}`
      );
      if (acht) H.push(acht);
      if (R && R.schwer)
        H.push(`${d.name}: ${R.kg} kg je m² – vorher die Sparren von einem Zimmermann ansehen lassen.`);
      H.push(entsorgen(M.altDach || HEUTE_DACH[key], M));
    }
    return { zeilen: Z, hinweise: H };
  }
  // hours of work to do it oneself – rules of thumb (our estimate): painting with cleaning, sanding and masking 0,4 h per m² for
  // primer and two coats; a roof per m² with taking off the old covering: felt 0,5, corrugated sheet 0,6, shingles 0,8, standing
  // seam 1,2 (folding the seams), a green roof 1,2 (carrying the substrate up), tiles 1,5 (battens first)
  const STD = { farbe: 0.4, schindel: 0.8, pappe: 0.5, blech: 1.2, well: 0.6, ziegel: 1.5, gruen: 1.2 };
  function arbeit(M, c) {
    const f = c && c.farbe && M ? Math.max(2, Math.round((M.fassade || 0) * STD.farbe)) : 0,
      d = c && c.dach && M ? Math.max(3, Math.round((M.dachfl || 0) * (STD[c.dach] || 1))) : 0;
    return { farbe: f, dach: d };
  }
  // the jobs of a draft's rebuilding – one for the paint, one for the roof of every building – for the project list by year.
  // u: the draft's changes; masse(key) → the measures of a building (GBUMBAU.fakten) or null; o: { heute }
  function jobs(u, masse, o = {}) {
    const U = norm(u) || {},
      heute = okJahr(o.heute) ? o.heute : 2026,
      L = [];
    for (const key of KEYS) {
      const c = U[key];
      if (!c) continue;
      const M = masse ? masse(key) : null,
        K = kosten(M, c),
        A = arbeit(M, c),
        n = NAME[key] || key;
      if (c.farbe) {
        const f = farben(key).find(e => e.id === c.farbe);
        L.push({
          key,
          was: 'farbe',
          name: `${n} neu streichen`,
          zusatz: f ? f.name : c.farbe,
          jahr: okJahr(c.fj) ? c.fj : heute,
          stand: STAND.includes(c.fs) ? c.fs : 'geplant',
          eur: K.farbe,
          std: A.farbe,
        });
      }
      if (c.dach) {
        const d = GBKAT.DECKUNG.find(e => e.id === c.dach);
        L.push({
          key,
          was: 'dach',
          name: `${n} neu decken`,
          zusatz: d ? d.name : c.dach,
          jahr: okJahr(c.dj) ? c.dj : heute,
          stand: STAND.includes(c.ds) ? c.ds : 'geplant',
          eur: K.dach,
          std: A.dach,
        });
      }
    }
    return L;
  }
  // a draft's changes with year or state of one job set (was: 'farbe' | 'dach'; w: { jahr?, stand? }) → the new changes
  function mitJob(u, key, was, w = {}) {
    const U = Object.assign({}, norm(u) || {}),
      c = Object.assign({}, U[key] || {}),
      j = was === 'farbe' ? 'fj' : 'dj',
      s = was === 'farbe' ? 'fs' : 'ds';
    if (!c[was]) return U;
    if (w.jahr !== undefined && okJahr(w.jahr)) c[j] = w.jahr;
    if (w.stand !== undefined && STAND.includes(w.stand)) c[s] = w.stand;
    U[key] = c;
    return norm(U) || {};
  }
  // a rebuilding in words: „Fassade Schwedenrot, Dach Dachziegel“ (the garage: „Wände …“, the carport: „Gebälk …“)
  const was = (key, c) =>
    [
      c && c.farbe
        ? HAUT[art(key).fass].name + ' ' + ((farben(key).find(q => q.id === c.farbe) || {}).name || c.farbe)
        : '',
      c && c.dach ? 'Dach ' + ((GBKAT.DECKUNG.find(q => q.id === c.dach) || {}).name || c.dach) : '',
    ]
      .filter(Boolean)
      .join(', ');
  const menge = z =>
    (z.einheit === 'Stück' || z.einheit === 'Satz' ? String(Math.round(z.menge)) : de(z.menge, z.menge % 1 ? 1 : 0)) +
    ' ' +
    z.einheit;
  // the rebuild's part of the timber and material list. L: [{ key, c, M }] (M: the measures, GBUMBAU.fakten)
  function text(L) {
    const T = [];
    let summe = 0;
    for (const e of L || []) {
      const { zeilen, hinweise } = material(e.M, e.c, e.key),
        K = kosten(e.M, e.c),
        A = arbeit(e.M, e.c);
      if (!zeilen.length) continue;
      T.push(`${NAME[e.key] || e.key} – Umbau: ${was(e.key, e.c)}`);
      let teil = '';
      for (const z of zeilen) {
        if (z.teil !== teil) T.push('  ' + (teil = z.teil));
        T.push(`    ${z.bez} – ${menge(z)}`);
      }
      for (const h of hinweise) T.push('  ' + h);
      T.push(
        `  Kosten grob: etwa ${K.summe} € Material${K.farbe && K.dach ? ` (Farbe ${K.farbe} €, Dach ${K.dach} €)` : ''}; Arbeit etwa ${A.farbe + A.dach} Std.`
      );
      T.push('');
      summe += K.summe;
    }
    if (!T.length) return '';
    return [
      'Umbau am Bestand',
      '',
      ...T,
      ...(L.length > 1 ? [`Umbau zusammen: etwa ${summe} € Material.`, ''] : []),
    ].join('\n');
  }
  return {
    KEYS,
    DACH,
    art,
    OHNE,
    farben,
    HAUT,
    was,
    NAME,
    HEUTE_DACH,
    HEUTE_FARBE,
    stil,
    FARBE_EUR,
    STAND,
    STD,
    norm,
    dachRat,
    achtung,
    kosten,
    dachMasse,
    material,
    arbeit,
    jobs,
    mitJob,
    menge,
    text,
  };
})();

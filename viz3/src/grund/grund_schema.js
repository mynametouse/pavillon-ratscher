// ===================== planer: a property as one packet of data (GRUND, pure) =====================
// Everything that is a place comes from one packet: where it lies, its border, the ground, what stands there today, the surroundings, climate and soil, the sources
// (docs/planer/KONZEPT.md, „Der Kern“). Who finds or draws something writes it into the packet, who shows something reads it there – nobody asks a service twice.
//   { v: 1, id, name,
//     ort:      { lat, lon, land: 'DE', bundesland: 'TH', hoehe (m above the sea), zeitzone },
//     grenze:   [[x, y] …]                 metres, x east, y north, origin = ort (grund_geo.js); counter-clockwise, not closed
//     tor:      [x, y]                     may be missing: where one comes in, a place at the border (karte/schreber_tor.js). Else grund_ort.js torVon knows a likely one
//     gelaende: { x0, y0, schritt, nx, ny, z: [cm …], fern?: { the same, coarser } }   z[j * nx + i] at (x0 + i · schritt, y0 + j · schritt), above ort.hoehe
//     bestand:  [ thing … ]                what stands on the property today, each { id, typ, quelle?, sicher? (0 … 1, none: as good as sure), … } – the kinds: ARTEN below
//     umgebung: { radius, haeuser: [haus …], baeume: [[x, y, krone, hoehe, art?] …], wege: [weg …], wasser: [wasser …], flaechen: [flaeche …], linien: [hecke | zaun | mauer …] }
//     klima:    { zone: '7b', tmin (°C), frostfrei: ['04-28', '10-14'], regen: [12 × mm], sonne: [12 × hours a day] },   boden: { art: 'sand' | 'lehm' | 'ton' | 'schluff', ph, quelle },
//     quellen:  [ { was, von, lizenz, stand, link } … ],
//     entwurf:  { … } }                    what the planner keeps
//   GRUND.lies(object | text) → { paket | null, fehler: [German], hinweise: [German] }   checked, cleaned, a copy; a bad thing is left out and said, a bad border or place is a fehler
//   GRUND.leer({ id, name, ort, grenze })  GRUND.hoehe(paket) → (x, y) → metres above the origin
//   GRUND.inhalt(P) (m², counter-clockwise positive)  .umfang(P)  .ARTEN  .DACH  .neueId(paket, typ)  .erfunden(paket): one of the examples, no map and no photo knows it
import { GBFORM } from '../gbau/gb_form.js';
import { AUSSEHENFORM } from './bau/aussehen_form.js';
export const GRUND = (() => {
  const V = 1,
    WEIT = 1000, // a property is no longer than this (m)
    zahl = Number.isFinite,
    paar = p => Array.isArray(p) && p.length >= 2 && zahl(p[0]) && zahl(p[1]),
    punkt = p => paar(p) && Math.hypot(p[0], p[1]) < 5000,
    linie = n => L => Array.isArray(L) && L.length >= n && L.every(punkt),
    mass = (a, b) => v => zahl(v) && v >= a && v <= b,
    r2 = v => Math.round(v * 100) / 100;
  // The tone of stones, 1 as they usually are: red, green, blue (linear). Stone is grey or warm, slate a little blue, old slabs a little green. What is bluer was seen in the shade, where only the sky
  // gives light: yards under trees lay in the garden as blue as ponds (1.1.2027)
  const stein = t => Array.isArray(t) && t.length === 3 && t.every(mass(0, 4)) && Math.max(t[1], t[2]) <= 1.25 * t[0];
  const DACH = ['flach', 'pult', 'sattel', 'walm', 'krueppelwalm', 'zelt', 'mansard', 'rund', 'unbekannt'];
  // the kinds of things: muss: what each has to have, darf: what is checked when it is there (else left out). krone is a DIAMETER; every hoehe counts from the ground there
  const hoch = mass(0.05, 80),
    breit = mass(0.02, 200),
    band = { darf: { breite: breit, hoehe: hoch } };
  const ARTEN = {
    haus: {
      muss: { grundriss: linie(3) },
      // (traufe, first: height of eaves and ridge; az: heading of the ridge, 0 north; flaechen: the roof as it is, [[x, y, z above the ground] …] each)
      darf: {
        traufe: mass(0.5, 200),
        first: mass(0.5, 250),
        dach: d => DACH.includes(d),
        az: mass(0, 360),
        flaechen: F => Array.isArray(F) && F.every(f => linie(3)(f) && f.every(p => zahl(p[2]))),
        // (doors somebody has set: { x, y, art: 'haustuer' | 'terrasse' | 'neben' | 'tor', b, h }, on the wall next to them)
        tueren: T => Array.isArray(T) && T.length <= 20 && T.every(t => t && zahl(t.x) && zahl(t.y)),
        // (what somebody says who knows the house: bau/aussehen_form.js)
        aussehen: a => !!AUSSEHENFORM.pruef(a),
      },
    },
    baum: { muss: { x: zahl, y: zahl, krone: mass(0.2, 45) }, darf: { hoehe: mass(0.3, 70) } },
    strauch: { muss: { x: zahl, y: zahl, krone: mass(0.1, 20) }, darf: { hoehe: mass(0.1, 12) } },
    hecke: { muss: { linie: linie(2) }, ...band },
    zaun: { muss: { linie: linie(2) }, ...band },
    mauer: { muss: { linie: linie(2) }, ...band },
    weg: { eins: { linie: linie(2), umriss: linie(3) }, darf: { ...band.darf, ton: stein } }, // belag: asphalt, pflaster, platten, kies, erde, gras, holz
    wasser: { eins: { linie: linie(2), umriss: linie(3) }, ...band }, // art: bach, graben, fluss, teich, see, becken
    flaeche: { muss: { umriss: linie(3) }, darf: { ton: stein } }, // art: terrasse, beet, rasen, wiese, acker, wald, hof, parkplatz, sand
  };
  const NAME = { haus: 'Haus', baum: 'Baum', strauch: 'Strauch', hecke: 'Hecke', zaun: 'Zaun', mauer: 'Mauer', weg: 'Weg', wasser: 'Gewässer', flaeche: 'Fläche' }; // prettier-ignore
  const inhalt = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  const umfang = P => GBFORM.laenge(P, true);

  // ---------------- one thing: cleaned up, or the reason why not ----------------
  function ding(d) {
    const A = d && typeof d === 'object' && ARTEN[d.typ];
    if (!A) return `Unbekanntes Ding „${String((d && d.typ) || d).slice(0, 30)}“ weggelassen`;
    for (const k in A.muss || {})
      if (!A.muss[k](d[k])) return `${NAME[d.typ]} ohne brauchbare Angabe „${k}“ weggelassen`;
    if (A.eins && !Object.keys(A.eins).some(k => A.eins[k](d[k]))) return `${NAME[d.typ]} ohne Verlauf weggelassen`;
    const o = { ...d };
    for (const k in A.darf) if (o[k] !== undefined && !A.darf[k](o[k])) delete o[k];
    if (o.sicher !== undefined && !mass(0, 1)(o.sicher)) delete o.sicher;
    if (o.traufe > o.first) delete o.first;
    return o;
  }
  function neueId(p, typ) {
    const da = new Set((p.bestand || []).map(b => b.id));
    let i = 1;
    while (da.has(typ + i)) i++;
    return typ + i;
  }
  function gitter(g) {
    return (
      !!g &&
      [g.x0, g.y0].every(zahl) &&
      mass(0.1, 500)(g.schritt) &&
      [g.nx, g.ny].every(n => Number.isInteger(n) && n >= 2 && n <= 2000) &&
      Array.isArray(g.z) &&
      g.z.length === g.nx * g.ny &&
      g.z.every(zahl)
    );
  }

  // ---------------- the whole ----------------
  function lies(roh) {
    const fehler = [],
      hinweise = [];
    let p = roh;
    try {
      p =
        typeof roh === 'string'
          ? JSON.parse(roh)
          : roh && typeof roh === 'object'
            ? JSON.parse(JSON.stringify(roh))
            : null;
    } catch (e) {
      p = null;
    }
    const aus = () => ({ paket: null, fehler, hinweise });
    if (!p || typeof p !== 'object' || Array.isArray(p) || !p.v) {
      fehler.push('Das ist keine Garten-Datei.');
      return aus();
    }
    if (p.v > V) fehler.push('Dieser Garten stammt aus einer neueren Fassung des Planers. Bitte die Seite neu laden.');
    const o = p.ort;
    if (!o || !mass(-85, 85)(o.lat) || !mass(-180, 180)(o.lon)) fehler.push('Der Ort des Grundstücks fehlt.');
    if (!Array.isArray(p.grenze) || p.grenze.length < 3 || !p.grenze.every(paar))
      fehler.push('Die Grenze braucht mindestens drei Punkte.');
    else {
      const K = GBFORM.kasten(p.grenze);
      if (Math.max(K[1] - K[0], K[3] - K[2]) > WEIT) fehler.push('Das Grundstück ist zu groß für den Planer.');
      else if (GBFORM.kreuzt(p.grenze)) fehler.push('Die Grenze kreuzt sich selbst.');
      else if (Math.abs(inhalt(p.grenze)) < 1) fehler.push('Die Grenze umschließt keine Fläche.');
      else if (inhalt(p.grenze) < 0) p.grenze.reverse();
    }
    if (p.gelaende && !(gitter(p.gelaende) && (!p.gelaende.fern || gitter(p.gelaende.fern))))
      fehler.push('Das Gelände ist unvollständig.');
    if (fehler.length) return aus();
    // (somewhere else than at the border it is no gate)
    if ('tor' in p && !(paar(p.tor) && Math.abs(GBFORM.abstand(p.grenze, p.tor[0], p.tor[1])) < 2)) delete p.tor;
    p.id = String(p.id || 'garten').slice(0, 60);
    p.name = String(p.name || 'Mein Garten').slice(0, 80);
    if (!zahl(o.hoehe)) o.hoehe = 0;
    // things: each on its own, with a name of its own
    const L = [];
    for (const d of Array.isArray(p.bestand) ? p.bestand : []) {
      const q = ding(d);
      if (typeof q === 'string') hinweise.push(q);
      else L.push(q);
    }
    const da = new Set();
    p.bestand = L;
    for (const q of L) {
      if (typeof q.id !== 'string' || !q.id || da.has(q.id)) q.id = neueId(p, q.typ);
      da.add(q.id);
    }
    if (p.umgebung) {
      const U = p.umgebung;
      const teil = (k, typ) => {
        if (U[k] === undefined) return;
        const vorher = Array.isArray(U[k]) ? U[k] : [];
        U[k] = vorher.map(d => ding(typ ? { ...d, typ } : d)).filter(d => typeof d !== 'string');
        if (U[k].length < vorher.length) hinweise.push(`Umgebung: ${vorher.length - U[k].length} × ${k} weggelassen`);
      };
      teil('haeuser', 'haus');
      teil('wege', 'weg');
      teil('wasser', 'wasser');
      teil('flaechen', 'flaeche');
      teil('linien');
      if (U.baeume !== undefined)
        U.baeume = (Array.isArray(U.baeume) ? U.baeume : []).filter(
          b => Array.isArray(b) && b.slice(0, 4).length === 4 && b.slice(0, 4).every(zahl)
        );
    }
    if (p.quellen !== undefined)
      p.quellen = (Array.isArray(p.quellen) ? p.quellen : []).filter(q => q && typeof q === 'object');
    return { paket: p, fehler, hinweise };
  }
  const leer = ({ id = 'garten', name = 'Mein Garten', ort, grenze }) => ({
    v: V,
    id,
    name,
    ort,
    grenze,
    bestand: [],
    quellen: [],
  });

  const erfunden = p => ((p && p.quellen) || []).some(q => /erfunden/i.test(`${q && q.von}`));

  // ---------------- the height of the ground ----------------
  function feld(g) {
    return (x, y) => {
      const u = Math.max(0, Math.min(g.nx - 1, (x - g.x0) / g.schritt)),
        v = Math.max(0, Math.min(g.ny - 1, (y - g.y0) / g.schritt)),
        i = Math.min(g.nx - 2, Math.floor(u)),
        j = Math.min(g.ny - 2, Math.floor(v)),
        a = u - i,
        b = v - j,
        k = j * g.nx + i;
      return (
        ((g.z[k] * (1 - a) + g.z[k + 1] * a) * (1 - b) + (g.z[k + g.nx] * (1 - a) + g.z[k + g.nx + 1] * a) * b) / 100
      );
    };
  }
  function hoehe(p) {
    const g = p.gelaende;
    if (!g) return () => 0;
    const nah = feld(g);
    if (!g.fern) return nah;
    // the fine field runs out into the coarse one over a strip along its edge
    const fern = feld(g.fern),
      x1 = g.x0 + (g.nx - 1) * g.schritt,
      y1 = g.y0 + (g.ny - 1) * g.schritt,
      saum = Math.min(12, 0.2 * Math.min(x1 - g.x0, y1 - g.y0));
    return (x, y) => {
      const d = Math.min(x - g.x0, x1 - x, y - g.y0, y1 - y) / saum;
      if (d <= 0) return fern(x, y);
      if (d >= 1) return nah(x, y);
      const w = d * d * (3 - 2 * d);
      return fern(x, y) * (1 - w) + nah(x, y) * w;
    };
  }
  return { V, ARTEN, DACH, lies, leer, ding, neueId, inhalt, umfang, hoehe, r2, erfunden, stein };
})();

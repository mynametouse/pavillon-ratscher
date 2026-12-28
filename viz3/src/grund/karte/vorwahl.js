// ===================== planer, map: which parcels belong to an address? (VORWAHL, pure) =====================
// A garden may lie on several parcels. Which ones is not guessed: only what the land register itself ties together is taken – parcels it names the same address with, or that are
// registered together – and only as far as it hangs together with the house. Neighbours without a number do NOT belong to it as a rule (98 of 100 did not, docs/planer/karte.md).
//   VORWAHL.waehle(parcels of FLUR.lies, { lon, lat, strasse, nr, amtlich }) → { stuecke: [{ f, t } …], wie, nummern }        t: the piece of f; amtlich: the point is an official one
//       wie: 'kataster' the land register names the address with it · 'gebucht' an official point, and several parcels are registered together · 'punkt' an official point lies on it ·
//            'geraten' only the point of the map lies on it · '' nothing to take: beside all parcels, on a road or on what looks like one           nummern: how many numbers of the street lie on one of these parcels (0: not known)
//   VORWAHL.satz({ name: 'Musterweg 7', wie, nummern }, how many were taken) → one or two sentences for the person: where the choice comes from
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { ADRESSE } from './adresse.js';
import { FLUR } from './flurstuecke.js';
import { UMRISS } from './umriss.js';
export const VORWAHL = (() => {
  const NAH = 80, // metres from the point to a parcel the land register names the address with
    VIELE = 6, // more parcels than that in one entry of the register: a town with its squares and streets
    VERKEHR = /verkehr|^weg\b|^platz|gew(ae|ä)sser|hafen/i, // nobody's garden
    LANG = 0.12; // … nor is what is as long and narrow as a road: 4πA/P² (a road in a town 0.08, a plot of 5 × 60 m 0.22, a terraced house 0.46)
  const rund = R => {
    let a = 0,
      u = 0;
    R.forEach(([x, y], i) => {
      const [x2, y2] = R[(i + 1) % R.length];
      a += (x * y2 - x2 * y) / 2;
      u += Math.hypot(x2 - x, y2 - y);
    });
    return (4 * Math.PI * Math.abs(a)) / (u * u || 1);
  };
  const abstand = (p, R) => {
    let d = Infinity;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
      const [ax, ay] = R[j],
        [bx, by] = R[i],
        l = (bx - ax) ** 2 + (by - ay) ** 2 || 1,
        t = Math.max(0, Math.min(1, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / l));
      d = Math.min(d, Math.hypot(ax + t * (bx - ax) - p[0], ay + t * (by - ay) - p[1]));
    }
    return d;
  };
  function waehle(flaechen, { lon, lat, strasse, nr, amtlich = false }) {
    const o = { lon, lat },
      Q = []; // every piece near by, in metres round the point
    for (const f of flaechen)
      for (const t of f.teile) {
        const [x, y] = GRUNDGEO.meter(o, ...t.aussen[0]);
        if (Math.hypot(x, y) > 3000) continue;
        const R = t.aussen.map(p => GRUNDGEO.meter(o, p[0], p[1]));
        Q.push({ f, t, R, d: FLUR.teilBei({ teile: [t] }, lon, lat) ? 0 : abstand([0, 0], R) });
      }
    const nichts = { stuecke: [], wie: '', nummern: 0 },
      hier = Q.filter(q => !q.d).reduce((a, q) => (a && (a.f.flaeche || 1e12) <= (q.f.flaeche || 1e12) ? a : q), null), // (one inside the other: the smaller one)
      genannt = Q.filter(q => ADRESSE.nennt(q.f.lage, strasse, nr)),
      erstes = genannt.reduce((a, q) => (q.d <= NAH && (!a || q.d < a.d) ? q : a), null);
    if (!erstes && (!hier || VERKEHR.test(hier.f.nutzung || '') || rund(hier.R) < LANG)) return nichts;
    const kern = erstes || hier,
      mit = erstes ? genannt : kern.f.buchung ? Q.filter(q => q.f.buchung === kern.f.buchung) : [],
      G = [kern, ...(erstes || mit.length < 60 ? mit.filter(q => q !== kern) : [])],
      v = G.length > 1 && UMRISS.vereinige(G.map(q => q.R), Math.max(...G.map(q => FLUR.toleranz(q.f.land)))), // prettier-ignore
      ganz = v ? G.filter((_, i) => !v.teile[i]) : [kern],
      stuecke = !erstes && ganz.length > VIELE ? [kern] : ganz;
    return {
      stuecke: stuecke.map(({ f, t }) => ({ f, t })),
      wie: erstes ? 'kataster' : !amtlich ? 'geraten' : stuecke.length > 1 ? 'gebucht' : 'punkt',
      nummern: Math.max(...stuecke.map(q => ADRESSE.nummern(q.f.lage, strasse))),
    };
  }
  function satz(a, n) {
    if (!a) return '';
    const w = { adresse: a.name, n },
      s =
        a.wie === 'kataster'
          ? n > 1
            ? T('Laut Kataster gehören {n} Flurstücke zu {adresse}. Alle sind gewählt.', w)
            : T('Laut Kataster ist das {adresse}.', w)
          : a.wie === 'gebucht'
            ? T('Hier liegt der amtliche Adresspunkt von {adresse}. {n} Flurstücke sind zusammen eingetragen, alle sind gewählt.', w) // prettier-ignore
            : a.wie === 'punkt'
              ? T('Hier liegt der amtliche Adresspunkt von {adresse}.', w)
              : T('Laut OpenStreetMap liegt hier {adresse}. Ist es dein Grundstück?', w);
    return s + (a.nummern > 1 ? ' ' + T('Auf dem Flurstück stehen mehrere Hausnummern. Gehört dir nur ein Teil, zieh die Grenze dorthin.') : ''); // prettier-ignore
  }
  return { waehle, satz };
})();

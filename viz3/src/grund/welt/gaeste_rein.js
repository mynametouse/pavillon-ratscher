// ===================== planer: a property as guests come to it (gaesteOrt, pure) =====================
// gg/gg_gaeste_welt.js reads a garden for a party (gbau/gb_gaeste_*.js). What only the map knows of a place is taken out of the packet here: the gate and the streets round about, the front door and the
// one into the garden, terrace, yard and ponds, whose houses stand near, and what is worth a look. How one drives, parks and gets in is worked out from it in gbau/gb_gaeste_ort.js.
//   gaesteOrt(p, S, o) → G      p: the packet with the doors of its houses (haeuser.js mitTueren), S: window.SITE (grund_ort.js ortVon)
//     o: { da(key): the house still stands, jetzt(key, x, y): where a point of a moved house is now, tore: [{ x, y, b }] gates of the draft, hoehe(x, y): metres, where it is not level }
//     G: { rand, tor, breit, wege, weit, links, frei, hoehe    for GBGAORT.ankunft
//          flure: [{ L }], treff: [x, y] | null               for GBGAORT.verbinde: through the house, where one meets
//          haus: { x, y, az, name, im } | null                the kitchen: the door into the garden      klo: the same door, in a house one lives in
//          wegeHier: [{ L, b, name }], plaetze: [{ id, name, P }], zu: [polygon, .art …], teuer: [polygon …], orte: [{ id, name, x, y, steh?, art, r }], daecher: [[x, y] …]
//          achse: how the house lies (compass degrees), nachbarn: [{ name, P }], gebiet: 'wohnen' | 'dorf' | 'gruen', sued: south of the equator, land: its country (ISO 3166),
//          laube: an arbour is all there is }
import { ENTWLAGE } from '../entwuerfe/entw_lage.js';
import { drehsinn, naechste } from '../grund_ort.js';
const RAD = Math.PI / 180;
// where one drives on the left (ISO 3166; worldstandards.eu/cars/list-of-left-driving-countries)
const LINKS = new Set('AG AI AU BB BD BM BN BS BT BW CC CK CX CY DM FJ FK GB GD GG GY HK ID IE IM IN JE JM JP KE KI KN KY LC LK LS MO MS MT MU MV MW MY MZ NA NF NP NR NU NZ PG PK PN SB SC SG SH SR SZ TC TH TK TL TO TT TV TZ UG VC VG VI WS ZA ZM ZW'.split(' ')); // prettier-ignore
const BAUM = {
  apfel: 'Apfelbaum', birne: 'Birnbaum', kirsche: 'Kirschbaum', pflaume: 'Pflaumenbaum', zwetschge: 'Zwetschgenbaum', quitte: 'Quittenbaum', walnuss: 'Walnussbaum', linde: 'Linde', eiche: 'Eiche',
  buche: 'Buche', birke: 'Birke', kiefer: 'Kiefer', weide: 'Weide', ahorn: 'Ahorn', kastanie: 'Kastanie', esche: 'Esche', fichte: 'Fichte',
}; // prettier-ignore
const FLAECHE = { terrasse: 'Terrasse', hof: 'Hof', parkplatz: 'Parkplatz', stellplatz: 'Stellplatz', weg: 'Platz' };
const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mittel = P => [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length];
const drin = (P, x, y) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
      c = !c;
  return c;
};
const kreis = (x, y, r) =>
  Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.7854) * r, y + Math.sin(i * 0.7854) * r]);
const art = (P, was) => Object.assign(P, { art: was });
export const linksverkehr = land => LINKS.has(String(land || '').toUpperCase());
// does the wind mostly blow from the south-west there? Known for the lands north of the Alps; a garden without a place counts as one of them
const westwind = o => !Number.isFinite(o.lat) || (o.lat > 46.5 && o.lat < 56 && o.lon > 2 && o.lon < 22);

export function gaesteOrt(p, S, o = {}) {
  const P = S.garden,
    U = p.umgebung || {},
    da = o.da || (() => true),
    jetzt = o.jetzt || ((key, x, y) => [x, y]),
    aussen = drehsinn(P), // (what lies outside of the side a → b: [b.y − a.y, a.x − b.x] · that)
    haeuser = p.bestand
      .filter(d => d.typ === 'haus' && da(d.id))
      .map(d => {
        const h = S.haeuser.find(q => q.key === d.id) || { name: 'Haus', g: 'n' };
        return {
          key: d.id,
          name: h.name,
          im: (h.g === 'f' ? 'in der ' : 'im ') + h.name,
          rang: ENTWLAGE.rang(d),
          foot: d.grundriss.map(q => jetzt(d.id, q[0], q[1])),
          tueren: (d.tueren || []).map(t => {
            const [x, y] = jetzt(d.id, t.x, t.y),
              v = jetzt(d.id, t.x + Math.sin(t.az * RAD), t.y + Math.cos(t.az * RAD));
            return { x, y, az: ((Math.atan2(v[0] - x, v[1] - y) / RAD) % 360 + 360) % 360, art: t.art || 'tuer' }; // prettier-ignore
          }),
        };
      }),
    vor = (t, d) => [t.x + Math.sin(t.az * RAD) * d, t.y + Math.cos(t.az * RAD) * d],
    imHaus = q => haeuser.some(h => drin(h.foot, q[0], q[1]));
  // ---- the house: the largest one lives in, else the arbour, else a garden house
  const gross = F => Math.abs(F.reduce((s, a, i) => s + a[0] * F[(i + 1) % F.length][1] - F[(i + 1) % F.length][0] * a[1], 0) / 2); // prettier-ignore
  const wohnt = haeuser.filter(h => h.rang < 3).sort((a, b) => a.rang - b.rang || gross(b.foot) - gross(a.foot))[0] || null; // prettier-ignore
  const wege = [
    ...(U.wege || []).filter(w => w.linie && w.linie.length > 1 && w.art !== 'platz').map(w => ({ L: w.linie, b: w.breite || (w.art === 'strasse' ? 5 : w.art === 'fahrweg' ? 3 : 1.6), art: w.art, name: w.name })), // prettier-ignore
  ];
  const fahrbar = wege.filter(w => (w.art ? /^(strasse|fahrweg)$/.test(w.art) : w.b >= 2.8));
  // ---- the gate: one of the draft, else that of today; where nobody knows of one, it is where one walks from the street to the front door
  const amRand = q => naechste(q, P, true),
    zurStrasse = q => Math.min(99, ...(fahrbar.length ? fahrbar : wege).map(w => naechste(q, w.L).d - w.b / 2)),
    T = (o.tore || []).filter(t => amRand([t.x, t.y]).d < 1.5).sort((a, b) => zurStrasse([a.x, a.y]) - zurStrasse([b.x, b.y])), // prettier-ignore
    heute = S.ankunft ? S.ankunft.tor : amRand([0, 0]).q,
    bekannt = S.zaeune.some(z => z.gate != null) || S.wege.some(L => [L[0], L[L.length - 1]].some(q => amRand(q).d < 1.2)); // prettier-ignore
  // (closed along there: then the opening the hedge has for whoever comes is the one)
  const dicht = q => p.bestand.some(d => /^(hecke|zaun|mauer)$/.test(d.typ) && d.linie && naechste(q, d.linie).d < 1.2);
  const haustueren = haeuser
    .filter(h => h.rang < 2)
    .flatMap(h => h.tueren.filter(t => t.art === 'tuer').map(t => ({ ...t, h })));
  let tor = heute,
    breit = 1.2;
  if (T.length) {
    tor = amRand([T[0].x, T[0].y]).q;
    breit = Math.max(1, T[0].b || 1.2);
  } else if (!bekannt || imHaus(innen(heute, 1.4))) {
    // from each front door to the nearest street: where that line leaves the garden
    let best = null;
    for (const t of haustueren) {
      const v = vor(t, 0.8);
      for (const w of fahrbar.length ? fahrbar : wege) {
        const n = naechste(v, w.L);
        if (n.d > 60 || (best && n.d >= best.d)) continue;
        const X = schnitt(v, n.q, P);
        if (X && !dicht(X) && !imHaus(innen(X, 1.2))) best = { d: n.d, q: X };
      }
    }
    if (best) tor = best.q;
  }
  // as wide as the way that begins there
  for (const d of p.bestand)
    if (
      !T.length &&
      d.typ === 'weg' &&
      d.linie &&
      Math.min(abst(d.linie[0], tor), abst(d.linie[d.linie.length - 1], tor)) < 1.6
    )
      // prettier-ignore
      breit = Math.max(breit, d.breite || 1);
  function innen(q, d) {
    // a point d metres inside of a place on the border
    let n = [0, 0],
      bd = 1e9;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = abst(a, b),
        e = naechste(q, [a, b]).d;
      if (l > 0.2 && e < bd - 0.01) {
        bd = e;
        n = [(-(b[1] - a[1]) / l) * aussen, ((b[0] - a[0]) / l) * aussen];
      }
    });
    return [q[0] + n[0] * d, q[1] + n[1] * d];
  }
  // ---- through the house: in at the front door, out into the garden. The door into the garden is the one with the terrace, else the glass door, else the front door
  const flure = [];
  for (const h of haeuser) {
    if (h.rang > 1) continue;
    const e = h.tueren.find(t => t.art === 'tuer');
    for (const t of h.tueren) if (e && t.art === 'terrasse') flure.push({ L: [vor(e, 0.9), [e.x, e.y], [t.x, t.y], vor(t, 0.9)] }); // prettier-ignore
  }
  const belag = ENTWLAGE.belag(p),
    zurTerrasse = t => Math.min(9, ...belag.filter(b => b.art === 'terrasse').map(b => (drin(b.P, ...vor(t, 1.2)) ? 0 : naechste(vor(t, 1.2), b.P, true).d))), // prettier-ignore
    frei = t => {
      let d = 0.6;
      while (d < 25 && drin(P, ...vor(t, d)) && !imHaus(vor(t, d))) d += 0.6;
      return d;
    };
  const gt = wohnt
    ? wohnt.tueren
        .filter(t => t.art !== 'tor' && drin(P, ...vor(t, 0.8)))
        .map(t => ({ t, w: zurTerrasse(t) * 3 + (t.art === 'terrasse' ? 0 : 6) - Math.min(20, frei(t)) * 0.4 }))
        .sort((a, b) => a.w - b.w)
        .map(q => q.t)[0]
    : null;
  const tuer = gt ? { x: gt.x, y: gt.y, az: gt.az } : wohnt ? ohneTuer(wohnt) : null;
  // (a house whose doors nobody knows: the middle of the wall with the most garden before it)
  function ohneTuer(h) {
    const s = drehsinn(h.foot);
    let best = null;
    h.foot.forEach((a, i) => {
      const b = h.foot[(i + 1) % h.foot.length],
        l = abst(a, b);
      if (l < 1.6) return;
      const t = { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, az: ((Math.atan2((b[1] - a[1]) * s, (a[0] - b[0]) * s) / RAD) % 360 + 360) % 360 }, // prettier-ignore
        w = frei(t);
      if (!best || w > best.w) best = { w, t };
    });
    return best && best.w > 1 ? best.t : null;
  }
  // ---- where one meets: on the terrace, else before the door into the garden
  const flaechen = belag.map(b => ({ id: null, art: b.art, name: FLAECHE[b.art] || 'Platz', P: b.P, m: mittel(b.P) })),
    terrassen = flaechen.filter(f => f.art === 'terrasse' && gross(f.P) > 4),
    treff = terrassen.length
      ? terrassen.sort((a, b) => (tuer ? abst(a.m, [tuer.x, tuer.y]) - abst(b.m, [tuer.x, tuer.y]) : 0) || gross(b.P) - gross(a.P))[0].m // prettier-ignore
      : tuer
        ? vor(tuer, 3.4)
        : null;
  // ---- what one does not walk through, or not gladly: water, beds, bushes
  const zu = [],
    teuer = [],
    band = (L, b, was) => {
      for (let i = 1; i < L.length; i++) {
        const [a, c] = [L[i - 1], L[i]],
          l = abst(a, c) || 1e-6,
          u = [((c[1] - a[1]) / l) * (b / 2), (-(c[0] - a[0]) / l) * (b / 2)];
        zu.push(art([[a[0] + u[0], a[1] + u[1]], [c[0] + u[0], c[1] + u[1]], [c[0] - u[0], c[1] - u[1]], [a[0] - u[0], a[1] - u[1]]], was)); // prettier-ignore
      }
    };
  for (const d of [...p.bestand, ...(U.wasser || [])]) {
    if (d.typ === 'wasser')
      d.umriss ? zu.push(art(d.umriss.map(q => q.slice(0, 2)), 'wasser')) : d.linie && band(d.linie, (d.breite || 1) + 0.3, 'wasser'); // prettier-ignore
    else if (d.typ === 'strauch') zu.push(art(kreis(d.x, d.y, d.krone * 0.42), 'beet'));
    else if (d.typ === 'flaeche' && /^(beet|acker|gemuese)$/.test(d.art))
      zu.push(art(d.umriss.map(q => q.slice(0, 2)), 'beet')); // prettier-ignore
    else if (d.typ === 'flaeche' && d.art === 'wiese') teuer.push(d.umriss.map(q => q.slice(0, 2)));
  }
  // ---- the ways of today, as wide as they are
  const wegeHier = p.bestand
    .filter(d => d.typ === 'weg' && d.linie && d.linie.length > 1)
    .map(d => {
      const b = d.breite || 1.2,
        amTor = Math.min(...[d.linie[0], d.linie[d.linie.length - 1]].map(q => abst(q, tor))) < 2.5;
      return { L: d.linie.map(q => q.slice(0, 2)), b, name: d.name || (b >= 2.4 ? 'Zufahrt' : amTor ? 'Weg vom Tor' : 'Gartenweg') }; // prettier-ignore
    });
  // ---- worth a look
  const orte = [];
  for (const h of haeuser)
    if (h !== wohnt && h.rang < 3) {
      const m = mittel(h.foot),
        t = h.tueren[0];
      orte.push({
        id: 'h:' + h.key,
        name: h.name,
        x: m[0],
        y: m[1],
        art: 'haus',
        r: 4.5,
        ...(t && { steh: vor(t, 1.6) }),
      });
    } else if (/gew(ä|ae)chshaus/i.test(h.name)) {
      const m = mittel(h.foot);
      orte.push({ id: 'h:' + h.key, name: h.name, x: m[0], y: m[1], art: 'haus', r: 4.5 });
    }
  for (const d of p.bestand)
    if (d.typ === 'wasser') {
      const m = d.umriss ? mittel(d.umriss) : d.linie[d.linie.length >> 1],
        n = d.umriss ? Math.max(...d.umriss.map(q => abst(q, m))) : (d.breite || 1) / 2;
      orte.push({ id: 'h:' + d.id, name: /^(bach|graben|fluss)$/.test(d.art || '') ? 'Bach' : 'Teich', x: m[0], y: m[1], art: 'teich', r: n + 2.5 }); // prettier-ignore
    }
  // (the tallest trees; of fruit trees one)
  p.bestand
    .filter(d => d.typ === 'baum' && (d.krone || 0) > 3 && (d.name || BAUM[String(d.art || '').toLowerCase()]))
    .sort((a, b) => (b.hoehe || b.krone) - (a.hoehe || a.krone))
    .slice(0, 2)
    .forEach(d => orte.push({ id: 'h:' + d.id, name: d.name || BAUM[String(d.art).toLowerCase()], x: d.x, y: d.y, art: 'baum', r: 3 })); // prettier-ignore
  // ---- the neighbours, and what kind of place it is: fields and few houses – a village; none at all – open country
  const nachbarn = (U.haeuser || [])
      .filter(d => d.grundriss && ENTWLAGE.rang(d) === 0 && (d.first || d.traufe || 9) > 2.6)
      .map(d => ({ name: 'Nachbarhaus', P: d.grundriss })),
    m0 = mittel(P),
    nah = nachbarn.filter(n => naechste(m0, n.P, true).d < 120).length,
    feld = (U.flaechen || []).filter(f => /^(acker|wiese|weide|wald|obst)$/.test(f.art) && f.umriss).reduce((s, f) => s + gross(f.umriss), 0), // prettier-ignore
    hof = haeuser.some(h => /scheune|stall/i.test(h.name));
  return {
    rand: P,
    tor,
    breit,
    wege,
    weit: U.radius || 120,
    links: linksverkehr((p.ort || {}).land),
    // cars keep clear of the garages, one's own and the neighbours'
    frei: [...p.bestand, ...(U.haeuser || [])]
      .filter(d => d.typ === 'haus' && /^(garage|carport)$/.test(String(d.funktion || '')) && d.grundriss && da(d.id))
      .map(d => [...mittel(d.grundriss), 2.4]),
    hoehe: o.hoehe || null,
    flure,
    treff,
    haus: tuer ? { ...tuer, name: wohnt.name, im: wohnt.im } : null,
    klo: tuer && wohnt.rang === 0 ? { ...tuer, name: 'Toilette ' + wohnt.im } : null,
    wegeHier,
    plaetze: flaechen,
    zu,
    teuer,
    orte,
    daecher: [],
    achse: tuer ? tuer.az % 90 : 0,
    nachbarn,
    gebiet: nah === 0 ? 'gruen' : hof || (nah < 6 && feld > 6000) ? 'dorf' : 'wohnen',
    sued: ((p.ort || {}).lat || 50) < 0,
    westwind: westwind(p.ort || {}),
    land: String((p.ort || {}).land || 'DE').toUpperCase(),
    laube: !!wohnt && wohnt.rang > 0,
  };
}
// where the line a → b leaves the outline P: the point nearest to b
function schnitt(a, b, P) {
  let best = null;
  P.forEach((c, i) => {
    const d = P[(i + 1) % P.length],
      r = [b[0] - a[0], b[1] - a[1]],
      s = [d[0] - c[0], d[1] - c[1]],
      k = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(k) < 1e-9) return;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k,
      u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k;
    if (t > 0 && t <= 1 && u >= 0 && u <= 1 && (!best || t > best.t)) best = { t, q: [a[0] + r[0] * t, a[1] + r[1] * t] }; // prettier-ignore
  });
  return best && best.q;
}

// ===================== planer: a property put right afterwards (AENDERN, pure) =====================
// Whoever has planned for an evening and then sees that the border is wrong, a tree is missing or the new house stands at last opens the map once more (neu.html?g=<id>, start.js).
// Everything planned keeps its place: the origin and the metres stay as they are. What was planned about the things of today has to follow them, that is what happens here.
// Two ways lead there, on one page: „Grenze ändern“ (?aendern=<id>, Falko, 30.12.2026: „… die automatische Vorauswahl, aber auch spätere Anpassungen“) and „Haus, Bäume, Wege ändern“.
//   AENDERN.auf(paket)             → the packet as the map gets it: what was put right in 3D (library „Heute“: the border, a tree moved, its size, one that does not stand there) is in
//                                    it, and everything on it counts as confirmed – somebody has lived with it (a finder that looks once more takes nothing away)
//   AENDERN.geplant(paket)         has anything been planned in it, in whatever draft?
//   AENDERN.umgrenzt(paket, P, names) → the packet with another border: what lies outside now belongs to the surroundings, what lies inside now to the property; names stay, and
//                                    what is new does not get one of names (those of things that were taken away: the plan still means these by them)
//   AENDERN.fertig(alt, neu)       → the packet to be kept: neu with the plan of alt, told of the things of today by their new numbers      alt: what auf gave
//   AENDERN.anders(alt, neu)       is anything about the property different: its border, what stands on it, what was taken away?
//   AENDERN.flaeche(alt, neu)      m² of neu that were not part of alt (two borders)
//   AENDERN.gleich(P, Q)           the same border, to a centimetre                AENDERN.traf(P, Q)   do they share anything at all?
//   AENDERN.bodenReicht(paket)     is the ground measured as far as the border goes, and a bit beyond?
//   AENDERN.mitBoden(paket, g)     → the packet on ground fetched anew (g: what daten/gelaende.js hole gives), the same packet when that is no gain
// Numbers: the 3D garden counts the trees of today one after the other (grund_ort.js trees), and a draft names the felled ones by that number (gbau/gb_bestand.js best.baeume). A
// tree set in 3D („Hier steht ein Baum“) counts on from the last one of the packet. Whatever is added, taken away or moved on the map shifts them.
import { GBBESTREIN } from '../../gbau/gb_bestand_rein.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { MISCH } from '../daten/misch.js';
import { GRUND } from '../grund_schema.js';
export const AENDERN = (() => {
  const { drin, abstand, kasten } = GBFORM,
    NAH = 0.35, // m: the same tree
    RAND = 4; // m of ground beyond the border one wants to see
  const r1 = v => Math.round(v * 10) / 10,
    r2 = v => Math.round(v * 100) / 100,
    kopie = v => JSON.parse(JSON.stringify(v));
  const lies = (e, name) => {
    try {
      return JSON.parse((e && e.lager && e.lager[name]) || 'null');
    } catch (x) {
      return null;
    }
  };

  // ---------------- the trees of today, in the order the 3D garden counts them ----------------
  const baeume = p => [
    ...(p.bestand || []).filter(d => d.typ === 'baum').map(d => ({ id: d.id, x: d.x, y: d.y })),
    ...((p.umgebung && p.umgebung.baeume) || []).map(b => ({ id: null, x: b[0], y: b[1] })),
  ];
  // number before → number now, −1: gone
  function nummern(alt, neu) {
    const A = baeume(alt),
      B = baeume(neu),
      N = A.map(a => {
        let j = a.id === null ? -1 : B.findIndex(b => b.id === a.id);
        // (it went over the border, or its neighbours in the list did: it is known by its place)
        if (j < 0) {
          let d = NAH;
          B.forEach((b, i) => {
            const q = Math.hypot(b.x - a.x, b.y - a.y);
            if (q < d) [d, j] = [q, i];
          });
        }
        return j;
      });
    return i => (i < A.length ? N[i] : i - A.length + B.length);
  }
  // the plan, with the new numbers; the same object when nothing in it changes
  function umgeschrieben(alt, neu, e = alt.entwurf) {
    if (!e || !e.lager) return e;
    const lager = { ...e.lager };
    let anders = false;
    const setz = (name, v) => {
      const t = v === null ? undefined : JSON.stringify(v);
      if (t === lager[name]) return;
      anders = true;
      if (t === undefined) delete lager[name];
      else lager[name] = t;
    };
    const plan = lies(e, 'gbau-v1');
    if (plan && typeof plan === 'object') {
      const nr = nummern(alt, neu),
        eins = d => {
          const L = d && d.best && d.best.baeume;
          if (!Array.isArray(L)) return;
          const M = [
            ...new Set(
              L.filter(Number.isInteger)
                .map(nr)
                .filter(i => i >= 0)
            ),
          ].sort((a, b) => a - b);
          if (M.length) d.best.baeume = M;
          else delete d.best.baeume;
        };
      eins(plan);
      for (const d of Object.values((plan.entw && plan.entw.rest) || {})) eins(d);
      setz('gbau-v1', plan);
    }
    // (the fences of today are kept as a whole as soon as one of them was changed in 3D: those of the packet that changed on the map take their place in that list)
    const site = lies(e, 'site');
    if (site && Array.isArray(site.fences)) {
      const vorher = zaeune(alt),
        jetzt = zaeune(neu),
        gleich = (a, b) => JSON.stringify([a.kind, a.pts, a.gate]) === JSON.stringify([b.kind, b.pts, b.gate]),
        L = site.fences.flatMap(f => {
          const a = f && f.id && vorher.find(z => z.id === f.id);
          if (!a) return [f];
          const b = jetzt.find(z => z.id === f.id);
          return !b ? [] : gleich(a, b) ? [f] : [{ ...f, ...b }];
        });
      for (const z of jetzt) if (!vorher.some(a => a.id === z.id)) L.push({ ...z, builtin: true, doorKey: z.id });
      setz('site', { ...site, fences: L });
    }
    return anders ? { ...e, lager, stand: Math.max(Date.now(), (e.stand || 0) + 1) } : e;
  }
  // (as grund_ort.js tells the 3D garden)
  const zaeune = p =>
    (p.bestand || [])
      .filter(d => d.typ === 'zaun')
      .map(d => ({
        id: d.id,
        kind: /latte|holz|bretter|staket|jaeger/i.test(d.art || '') ? 'wood' : 'mesh',
        pts: d.linie.map(q => [r2(q[0]), r2(q[1])]),
        gate: Number.isFinite(d.tor) ? r2(d.tor) : null,
      }));

  // (something set, or something of today that is to go or to stand elsewhere: best)
  const voll = v => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.values(v).some(voll) : !!v),
    dinge = d => !!d && (voll(d.items) || voll(d.best)),
    geplant = p =>
      ['gbau-v1', 'gplan-v1'].some(n => {
        const d = lies(p.entwurf, n);
        return dinge(d) || Object.values((d && d.entw && d.entw.rest) || {}).some(dinge);
      });

  // ---------------- opened once more ----------------
  const heuteVon = p => {
    const s = lies(p.entwurf, 'site');
    return s && s.heute && typeof s.heute === 'object' ? [s, s.heute] : [s, null];
  };
  function auf(paket) {
    const p = mitRand(kopie(paket)),
      [site, H] = heuteVon(p);
    if (H && Array.isArray(H.baum) && H.baum.length) {
      const da = baeume(p),
        Z = GBBESTREIN.baumLies(H.baum, da.map(b => [b.x, b.y])), // prettier-ignore
        eigene = p.bestand.filter(d => d.typ === 'baum'),
        U = (p.umgebung && p.umgebung.baeume) || [],
        weg = new Set();
      for (const i of new Set([...Z.M.keys(), ...Z.G.keys(), ...Z.F])) {
        const [dx, dy] = Z.M.get(i) || [0, 0],
          [h, r] = Z.G.get(i) || [0, 0],
          d = eigene[i],
          b = U[i - eigene.length];
        if (d) {
          if (Z.F.has(i)) (weg.add(d), (p.entfernt = [...(p.entfernt || []), { typ: 'baum', x: d.x, y: d.y }]));
          Object.assign(d, { x: r2(d.x + dx), y: r2(d.y + dy) }, h && { hoehe: h }, r && { krone: r2(2 * r) });
        } else if (b) {
          if (Z.F.has(i)) weg.add(b);
          [b[0], b[1]] = [r1(b[0] + dx), r1(b[1] + dy)];
          if (r) b[2] = r1(2 * r);
          if (h) b[3] = r1(h);
        }
      }
      // (what was set in 3D keeps its number and its kind there: the packet knows fewer kinds)
      const rest = GBBESTREIN.baumListe({ M: new Map(), G: new Map(), F: new Set(), N: Z.N, nr: Z.nr }, []),
        q = { ...p, bestand: p.bestand.filter(d => !weg.has(d)) };
      if (p.umgebung && p.umgebung.baeume) q.umgebung = { ...p.umgebung, baeume: U.filter(b => !weg.has(b)) };
      // the numbers go by the places of before: a tree that was moved is known by its name, one of the neighbours' by its place in the list
      const bleibt = [...eigene, ...U].map(b => !weg.has(b)),
        neu = bleibt.map((ja, i) => (ja ? bleibt.slice(0, i).filter(Boolean).length : -1));
      const heute = { ...H, baum: rest };
      if (!rest.length) delete heute.baum;
      const s = { ...site, heute };
      if (!Object.keys(heute).length) delete s.heute;
      q.entwurf = nachNummern({ ...p.entwurf, lager: { ...p.entwurf.lager, site: JSON.stringify(s) } }, i => (i < neu.length ? neu[i] : i - neu.length + bleibt.filter(Boolean).length)); // prettier-ignore
      Object.assign(p, q);
    }
    p.bestand = p.bestand.map(d => (d.sicher === undefined || d.sicher === 1 ? d : { ...d, sicher: 1 }));
    return p;
  }
  // the border as it was put right in the 3D garden (garden/site_lage.js heute.grenze.echt): from here on it is the packet's
  function mitRand(p) {
    const R = ((heuteVon(p)[1] || {}).grenze || {}).echt;
    if (!Array.isArray(R) || R.length < 3 || !R.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]))) return p; // prettier-ignore
    const q = umgrenzt(
        p,
        R.map(v => [v[0], v[1]])
      ),
      e = umgeschrieben(p, q),
      { heute, ...rest } = lies(e, 'site'),
      { grenze, ...h } = heute,
      site = JSON.stringify({ ...rest, ...(Object.keys(h).length && { heute: h }) });
    return { ...q, entwurf: { ...e, stand: Math.max(Date.now(), (e.stand || 0) + 1), lager: { ...e.lager, site } } };
  }
  function nachNummern(e, nr) {
    const plan = lies(e, 'gbau-v1'),
      stand = Math.max(Date.now(), (e.stand || 0) + 1);
    if (!plan || typeof plan !== 'object') return { ...e, stand };
    for (const d of [plan, ...Object.values((plan.entw && plan.entw.rest) || {})]) {
      const L = d && d.best && d.best.baeume;
      if (Array.isArray(L)) d.best.baeume = L.filter(Number.isInteger).map(nr).filter(i => i >= 0); // prettier-ignore
    }
    return { ...e, stand, lager: { ...e.lager, 'gbau-v1': JSON.stringify(plan) } };
  }

  // ---------------- another border ----------------
  const rechts = P => (GRUND.inhalt(P) < 0 ? P.slice().reverse() : P);
  function gleich(P, Q) {
    if (P.length !== Q.length) return false;
    const [A, B] = [rechts(P), rechts(Q)],
      ab = B.findIndex(q => Math.hypot(q[0] - A[0][0], q[1] - A[0][1]) < 0.02);
    return ab >= 0 && A.every((p, i) => { const q = B[(ab + i) % B.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.02; }); // prettier-ignore
  }
  const gemeinsam = (P, Q) => MISCH.schnitt({ umriss: rechts(P) }, { umriss: rechts(Q) }).reduce((s, q) => s + MISCH.groesse(q), 0); // prettier-ignore
  const flaeche = (alt, neu) => Math.max(0, Math.abs(GRUND.inhalt(neu)) - gemeinsam(alt, neu)),
    traf = (P, Q) => gemeinsam(P, Q) > 1;
  // everything there is, sorted anew into the property and around it, as if it had just been found (daten/misch.js). It gives things new names: the old one goes along as gpId
  function sortiert(p, P, L = p.bestand) {
    const U = p.umgebung || {},
      merk = d => ({ ...d, gpId: d.id }),
      als = typ => d => ({ typ, ...d });
    return MISCH.zusammen(
      { grenze: P, radius: U.radius || 120 },
      {
        haeuser: [...L.filter(d => d.typ === 'haus').map(merk), ...(U.haeuser || [])],
        listen: [
          [
            ...L.filter(d => d.typ !== 'haus').map(merk),
            ...(U.baeume || []).map(([x, y, krone, hoehe, art]) => ({ typ: art === 'strauch' ? 'strauch' : 'baum', x, y, krone, hoehe, ...(art && { art }) })), // prettier-ignore
            ...(U.wege || []).map(als('weg')),
            ...(U.wasser || []).map(als('wasser')),
            ...(U.flaechen || []).map(als('flaeche')),
            ...(U.linien || []),
          ],
        ],
      }
    );
  }
  function umgrenzt(p, grenze, namen = []) {
    if (gleich(p.grenze, grenze)) return p;
    const P = rechts(grenze).map(q => [r2(q[0]), r2(q[1])]),
      U = p.umgebung || {},
      ganze = [...(U.flaechen || []).map(d => ({ typ: 'flaeche', ...d })), ...(U.wasser || []).map(d => ({ typ: 'wasser', ...d }))].filter(g => g.umriss), // prettier-ignore
      // a piece the old border cut out of a larger area: the new one cuts anew
      stueck = d =>
        d.umriss &&
        d.quelle !== 'hand' &&
        ganze.some(g => g.typ === d.typ && g.art === d.art && d.umriss.filter(q => drin(g.umriss, ...q) || Math.abs(abstand(g.umriss, ...q)) < 0.3).length > d.umriss.length / 2), // prettier-ignore
      L = p.bestand.filter(d => !stueck(d)),
      // what stood on the list although it lies outside (the way from the street, drawn by hand) stays there
      innen = new Set(sortiert(p, rechts(p.grenze), L).bestand.map(d => d.gpId)),
      fest = L.filter(d => !innen.has(d.id)),
      { bestand, umgebung } = sortiert(p, P, L.filter(d => innen.has(d.id))); // prettier-ignore
    // the names of before; what is new here gets a free one
    const vergeben = new Set([...p.bestand.map(d => d.id), ...namen]),
      schon = new Set(),
      zahl = {};
    const name = d => {
      if (d.gpId && !schon.has(d.gpId)) return d.gpId;
      do zahl[d.typ] = (zahl[d.typ] || 0) + 1;
      while (vergeben.has(d.typ + zahl[d.typ]));
      return d.typ + zahl[d.typ];
    };
    const B = bestand.map(d => {
      const id = name(d),
        { gpId, ...q } = d;
      schon.add(id);
      return { ...q, id, sicher: 1 };
    });
    // (in the order of before, new ones behind: the list on the map and the numbers in 3D change as little as they can)
    const rang = new Map(p.bestand.map((d, i) => [d.id, i])),
      ohne = K => (K || []).map(({ gpId, ...d }) => d),
      { tor, ...rest } = p;
    return {
      ...rest,
      // (the gate stays where the border still runs)
      ...(tor && Math.abs(abstand(P, tor[0], tor[1])) < 1.5 && { tor }),
      grenze: P,
      bestand: [...B, ...fest].sort((a, b) => (rang.get(a.id) ?? 1e6) - (rang.get(b.id) ?? 1e6)),
      umgebung: { ...U, ...umgebung, haeuser: ohne(umgebung.haeuser), wege: ohne(umgebung.wege), wasser: ohne(umgebung.wasser), flaechen: ohne(umgebung.flaechen), linien: ohne(umgebung.linien) }, // prettier-ignore
    };
  }

  // ---------------- to be kept ----------------
  // Doors that are only guessed (karte/tueren.js: geschaetzt) are guessed anew each time the map looks at a house, by its rough roof. Where nobody has touched the doors of a house they
  // stay as the garden knows them, or a terrace door somebody has laid a path to would jump to another wall
  const gesetzt = d => (d.tueren || []).filter(t => !t.geschaetzt),
    ohneGeratene = ({ tueren, ...d }) => (gesetzt({ tueren }).length ? { ...d, tueren: gesetzt({ tueren }) } : d),
    text = L => JSON.stringify(L.map(ohneGeratene));
  const tuerenWieVorher = (alt, L) =>
    L.map(d => {
      const a = d.tueren && alt.find(q => q.id === d.id);
      if (!a || JSON.stringify([a.grundriss, gesetzt(a)]) !== JSON.stringify([d.grundriss, gesetzt(d)])) return d;
      const { tueren, ...q } = d;
      return a.tueren ? { ...q, tueren: a.tueren } : q;
    });
  function fertig(alt, neu) {
    const p = { ...neu, id: alt.id, bestand: tuerenWieVorher(alt.bestand, neu.bestand) },
      e = umgeschrieben(alt, neu, alt.entwurf);
    if (e) p.entwurf = e;
    else delete p.entwurf;
    return p;
  }
  const anders = (a, b) => !gleich(a.grenze, b.grenze) || text(a.bestand) !== text(b.bestand);
  function bodenReicht({ grenze, gelaende: g }) {
    if (!g) return false;
    const [x0, x1, y0, y1] = kasten(grenze);
    return (
      x0 - RAND >= g.x0 &&
      y0 - RAND >= g.y0 &&
      x1 + RAND <= g.x0 + (g.nx - 1) * g.schritt &&
      y1 + RAND <= g.y0 + (g.ny - 1) * g.schritt
    );
  }
  // (only from a source as good as the one before: 25 m data has woods for hills, and every level place and step planned on the fine ground would stand askew)
  function mitBoden(p, g) {
    const war = (p.quellen || []).find(q => q.was === 'Gelände'),
      neu = g && g.quelle;
    if (!g || !g.gelaende || (war && neu && neu.von !== war.von && !/Mapterhorn/.test(neu.von))) return p;
    const quellen = !neu ? p.quellen : war ? p.quellen.map(q => (q === war ? neu : q)) : [...(p.quellen || []), neu];
    return { ...p, gelaende: g.gelaende, ort: { ...p.ort, hoehe: g.hoehe }, ...(quellen && { quellen }) };
  }
  return { auf, geplant, umgrenzt, fertig, anders, flaeche, gleich, traf, bodenReicht, mitBoden, baeume, nummern };
})();

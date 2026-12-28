// ===================== entwurf 21: what somebody can do to a garden (ENTWANDEL, pure) =====================
// Falko, 28.12.2026, 17:11: „… so dass es freude macht das tool zu benutzen und einläd anpassungen vorzunehmen und zu verfeinern …“
// Every change is one short sentence about one place: over there, larger, smaller, away, something else instead, something new. It is written into the plan of the garden (entwurf_halt.js), and
// the garden is drawn again from that: what nobody has touched stays where it was, ways, beds and trees close round the change. What could not be done as it was meant says so in a sentence.
//   ENTWANDEL.plaetze(D)              → [{ id, art: 'teil' | 'raum' | 'ecke' | 'mitte' | 'fuell' | 'terrasse', was, name, kurz, m, r, m2, P (not for a part: umriss), kann }]   in world coordinates
//       kann: { schieben, groesser, kleiner, weg, statt, anders }
//   ENTWANDEL.bei(D, [x, y])          the place that lies there, the smallest first, or null                ENTWANDEL.umriss(D, id) → { P, loecher }      ENTWANDEL.griffe(D, id): where the sides of a part can be moved
//   ENTWANDEL.schritte(D, was)        generator → { D, satz } or { D: null, satz } (it cannot be done: why)     was: { tu, id, … }
//       schiebe { id, nach: [x, y] }     groesse { id, mal }     weg { id }     statt { id, neu }     anders { id }     dazu { neu, ort }     tausche { id, mit }     rand { id, seite, d }
//   ENTWANDEL.tu(D, was)              the same in one go
//   ENTWANDEL.figur(D, x, ort)        the outline of something new (x: an id of the offer) or of a place that is there, as it would lie at ort
//   ENTWANDEL.darf(D, x, ort)         may it lie there? '' or the sentence that says why not (for the shadow under the pointer)
//   ENTWANDEL.angebot(D)              what can still be put in, the best first: [{ id, name, kurz, gruppe, wert, da, ort, satz }]
//   ENTWANDEL.ideen(D, id, n)         what could stand there instead, the best first: [{ was, name, kurz }]
import { GBFORM } from '../gbau/gb_form.js';
import { ENTBEREICH } from './entwurf_bereiche.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTFORM } from './entwurf_form.js';
import { ENTHALT } from './entwurf_halt.js';
import { ENTPLAN } from './entwurf_plan.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTWURF } from './entwurf.js';
export const ENTWANDEL = (() => {
  const T = ENTWORTE.T,
    HAUS = ENTHALT.HAUS,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2));

  // ---------------- what there is ----------------
  // one wish, one entry; setzt: what stands for it in the garden, the one with more in it first (which of them has room is the engine's business)     teil: the part of a large plot that is there for it
  // the sizes a ready-made corner has, the largest first: middle, small, only what it is about (entwurf_ecken.js KERN)
  const radius = (E, g) => (g < 0 ? E.kern[2] + 0.2 : E.r[g]);
  const masse = E => [...(E.r[1] - E.r[0] > 0.15 ? [1] : []), 0, ...(E.kern ? [-1] : [])];
  const RAEUME = {
    ziel: { name: 'Sitzplatz', kurz: 'Tisch und Stühle, wo abends die Sonne steht' },
    kueche: { name: 'Küchengarten', kurz: 'Gemüse und Kräuter in Beeten', teil: 'nutz' },
    spiel: { name: 'Spielplatz', kurz: 'Sand, und eine Schaukel, wo der Platz reicht', teil: 'spiel' },
    wasser: { name: 'Teich', kurz: 'Eine ruhige Wasserfläche', teil: 'teich' },
    feuer: { name: 'Feuerplatz', kurz: 'Ein Feuer mit Bänken ringsum', teil: 'fest' },
    hof: { name: 'Schuppen und Kompost', kurz: 'Geräte, Holz und Kompost beieinander', teil: 'werk' },
    laube: { haus: 'pavillon', name: 'Gartenlaube', kurz: 'Ein Dach zum Sitzen, auch bei Regen' },
    sauna: { haus: 'sauna', name: 'Sauna', kurz: 'Ein kleines Haus mit Ofen und Bank davor', teil: 'ruhe' },
    gewaechs: { haus: 'gewaechs', name: 'Gewächshaus', kurz: 'Tomaten schon im Mai, Salat bis in den Winter' },
    werkstatt: { haus: 'werkstatt', name: 'Werkstatt', kurz: 'Platz zum Bauen und Reparieren', teil: 'werk' },
  };
  const GRUPPEN = [
    ['sitzen', 'Sitzen und Essen', ['ziel', 'ecke-fruehstueck', 'ecke-kaffeetafel', 'ecke-grillabend', 'ecke-abendbank', 'ecke-leseecke', 'ecke-haengematte', 'ecke-picknick', 'ecke-regenplatz', 'ecke-sueden']],
    ['abend', 'Feuer und Abend', [['ecke-feuerplatz', 'feuer'], 'ecke-kerzentisch', 'ecke-sterne', 'ecke-kino', 'ecke-musikecke', 'ecke-boule']],
    ['ernte', 'Ernten', ['kueche', 'gewaechs', 'ecke-kraeuterspirale', 'ecke-insel-beeren', 'ecke-insel-apfel', 'ecke-insel-nuss', 'ecke-insel-sonne', 'ecke-insel-pilz']],
    ['natur', 'Wasser und Tiere', [['ecke-teich', 'wasser'], 'ecke-bienenplatz', 'ecke-insel-hummel', 'ecke-trockenmauer', 'ecke-rosenbogen', 'ecke-insel-schatten']],
    ['spiel', 'Spielen', ['spiel', 'ecke-kinderecke']],
    ['haus', 'Häuschen und Arbeit', ['laube', 'sauna', 'werkstatt', 'hof', 'ecke-werkbank', 'ecke-kompostecke']],
  ]; // prettier-ignore
  // an id of the offer → what it is
  function finde(id) {
    if (Array.isArray(id)) return finde(id[0]);
    if (/^teil-/.test(id)) {
      const a = ENTBEREICH.finde(id.slice(5));
      return a && { id, art: 'teil', teil: a.id, name: a.name, kurz: a.kurz, a };
    }
    if (/^ecke-/.test(id)) {
      const E = ENTECKEN.finde(id.slice(5));
      return E && { id, art: 'ecke', ecke: E.id, name: E.name, kurz: E.kurz.replace(/\.$/, ''), E };
    }
    const r = RAEUME[id];
    return r ? { id, art: 'raum', raum: r.haus ? 'haeuschen' : id, ...r } : null;
  }

  // ---------------- where everything lies ----------------
  const zonen = D => (D.ausbau && D.ausbau.zonen) || [],
    nrVon = id => (/^z(\d+)$/.exec(id) || [])[1] | 0,
    // (what the ready-made corner is called in the plan, wherever it stands)
    eckeVon = id => (/^(?:z\d+-)?ecke-(.+)$/.exec(id) || [])[1] || '',
    zelle = (D, p) => D.L.R.zelle(...D.L.R.lok(p[0], p[1])),
    // the number of the part that lies there: 0 none, HAUS the house garden
    nrBei = (D, p) => {
      const k = zelle(D, p);
      return k < 0 || !D.bereiche ? 0 : D.bereiche.H[k] ? HAUS : D.bereiche.nr[k];
    },
    flaeche = (D, id) => {
      const e = eckeVon(id);
      return D.flaechen.find(f => (e ? f.ecke === e : f.id === id)) || null;
    },
    mitteVon = (D, f) => (f.m ? D.L.R.welt(f.m[0], f.m[1]) : GBFORM.mitte(f.P));
  const MERK = new WeakMap();
  const merke = (D, k, f) => {
    const M = MERK.get(D) || MERK.set(D, new Map()).get(D);
    if (!M.has(k)) M.set(k, f());
    return M.get(k);
  };

  // how large and how small somebody can make it (square metres): a little less than the engine takes for the least, and half as much again as it takes for the most
  function grenzen(D, f) {
    if (f.ecke) return [0, 1e9];
    const M = D.regel(f.id).masse;
    if (!M) return [0, 1e9];
    const a = M.r ? [Math.PI * M.r[0] ** 2, Math.PI * M.r[1] ** 2] : null,
      b = M.w ? [M.w[0] * M.d[0], M.w[1] * M.d[1]] : a,
      c = M.m2 ? [Math.max(b[0], M.m2[0]), Math.min(b[1], M.m2[1])] : b;
    return [0.75 * c[0], Math.max(1.6 * c[1], 1.2 * c[0])];
  }
  const huette = f => {
    const S = ENTPLAN.HUETTEN[f.haus.was].slice(1),
      i = S.findIndex(s => Math.abs(s[0] - f.haus.w) < 0.05);
    return { S, i: i < 0 ? 0 : i };
  };
  function plaetze(D) {
    return merke(D, 'plaetze', () => {
      const R = D.L.R,
        achse = D.flaechen.some(f => f.id === 'rondell'),
        aus = [];
      for (const f of D.flaechen) {
        if (!f.P) continue;
        const ecke = f.ecke,
          art = ecke ? 'ecke' : f.id === 'terrasse' ? 'terrasse' : f.id === 'mitte' ? 'mitte' : /^fuell/.test(f.id) ? 'fuell' : RAEUME[f.id] || f.id === 'haeuschen' ? 'raum' : ''; // prettier-ignore
        if (!art || (f.zone && !ecke) || (art === 'fuell' && f.still)) continue;
        const fest = achse && /^(mitte|ziel)$/.test(f.id),
          m2 = f.m2,
          kann = { schieben: false, groesser: false, kleiner: false, weg: false, statt: false, anders: false };
        if (art === 'ecke') {
          const E = ENTECKEN.finde(ecke) || { r: [0, 0] }; // (the caravan of the guests is none of the list)
          Object.assign(kann, { schieben: true, weg: true, statt: true, groesser: masse(E).some(g => g > f.g), kleiner: masse(E).some(g => g < f.g) }); // prettier-ignore
        } else if (art === 'raum' && !fest) {
          Object.assign(kann, { schieben: true, weg: true, statt: true });
          if (f.haus) {
            const h = huette(f);
            Object.assign(kann, { groesser: h.i > 0, kleiner: h.i < h.S.length - 1 });
          } else {
            const [a, b] = grenzen(D, f);
            Object.assign(kann, { groesser: m2 * 1.3 < b, kleiner: m2 / 1.3 > a });
          }
        } else if (art === 'mitte' && !fest)
          Object.assign(kann, { groesser: m2 * 1.3 < 0.62 * D.gartenM2, kleiner: m2 > 16, weg: true, statt: true });
        else if (art === 'fuell') Object.assign(kann, { weg: f.art !== 'beet', statt: true });
        else if (art === 'terrasse' && !f.bestand && D.L.haus) {
          const t = (D.o.plan && D.o.plan.terrasse) || 1;
          Object.assign(kann, { groesser: t < 1.8, kleiner: t > 0.7 });
        }
        const X = art === 'ecke' ? finde('ecke-' + ecke) : art === 'raum' ? finde(f.id === 'haeuschen' ? Object.keys(RAEUME).find(k => RAEUME[k].haus === f.haus.was) : f.id) : null; // prettier-ignore
        aus.push({ id: f.id, art, was: X ? X.id : f.art, name: f.name, kurz: X ? X.kurz : '', m: mitteVon(D, f).map(r2), r: f.r || Math.max(f.w || 0, f.d || 0) / 2 || Math.sqrt(m2 / Math.PI), m2, P: f.P, kann, teil: f.zone || 0 }); // prettier-ignore
      }
      const n = zonen(D).length;
      for (const z of zonen(D)) {
        const ich = z.m2 / 1.25 > 0.7 * z.a.m2[0],
          andere = zonen(D).some(y => y !== z && y.m2 - 0.25 * z.m2 > 0.7 * y.a.m2[0]);
        aus.push({ id: 'z' + z.nr, art: 'teil', was: 'teil-' + z.art, name: z.a.name, kurz: z.a.kurz, m: R.welt(...(z.wort || z.mitte)).map(r2), r: Math.sqrt(z.m2 / Math.PI), m2: z.m2, kann: { schieben: n > 1, groesser: n > 1 && andere, kleiner: n > 1 && ich, weg: n > 1, statt: true, anders: true }, teil: 0 }); // prettier-ignore
      }
      return aus;
    });
  }
  const platz = (D, id) => plaetze(D).find(p => p.id === id || (eckeVon(id) && eckeVon(p.id) === eckeVon(id))) || null;
  function bei(D, p) {
    const da = plaetze(D).filter(q => q.P && GBFORM.drin(kurve(D, q), p[0], p[1])).sort((a, b) => a.m2 - b.m2)[0], // prettier-ignore
      nr = nrBei(D, p);
    return da || (nr && nr !== HAUS ? platz(D, 'z' + nr) : null);
  }
  const kurve = (D, q) => merke(D, 'k-' + q.id, () => (q.P.some(p => !p[2]) ? GBFORM.kurve(q.P, true, 0.3) : q.P));
  // the outline of a place, a part included
  function umriss(D, id) {
    const p = platz(D, id);
    if (!p) return null;
    if (p.P) return { P: p.P, loecher: [] };
    return merke(D, 'u-' + id, () => umrissVon(D, D.bereiche.nr, nrVon(id)));
  }
  const gerade = D => /^(gerade|achse|diagonal)$/.test(D.form),
    umrissVon = (D, nr, a) =>
      D.umrisse(
        Uint8Array.from(nr, v => (v === a ? 1 : 0)),
        gerade(D) ? { alleEcken: true, tol: 1.1 * D.L.R.q } : { tol: 1.6 * D.L.R.q, ecke: 400 }
      );

  // ---------------- something new ----------------
  // the least and the usual size of a room, in the shape its garden gives it (house grid, round its middle)
  function gestalt(D, X, g, r0) {
    const rund = /^(kreis|fluss)$/.test(D.form);
    if (X.ecke) {
      const r = r0 || radius(X.E, g ?? 1);
      return { w: 2 * r, d: 2 * r, r, P: ENTFORM.rund([0, 0], r, 14) };
    }
    const kasten = (w, d, dreh) => {
      const c = dreh ? Math.SQRT1_2 : 1,
        P = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; // prettier-ignore
      return P.map(([a, b]) => (dreh ? [(a - b) * c, (a + b) * c, 1] : [a, b, 1]));
    };
    if (X.haus) {
      const S = ENTPLAN.HUETTEN[X.haus].slice(1),
        s = S[Math.min(S.length - 1, g ?? (D.L.typ.garten < 350 ? 1 : 0))],
        quer = X.haus === 'gewaechs' && ENTPLAN.nachSued(D.L) % 2,
        [w, d] = (quer ? [s[1], s[0]] : s).map(v => v + 1.4);
      return { w, d, r: 0, P: kasten(w, d), haus: { was: X.haus, w: s[0], d: s[1], ...(X.haus === 'gewaechs' ? { g: ENTPLAN.nachSued(D.L) * 90 } : null) } }; // prettier-ignore
    }
    const M = D.regel(X.raum).masse || { w: [3, 4], d: [3, 4] };
    if (M.rund && rund && M.r) {
      const r = M.r[0] + 0.6 * (M.r[1] - M.r[0]);
      return { w: 2 * r, d: 2 * r, r, P: ENTFORM.rund([0, 0], r, 12) };
    }
    const m2 = M.m2 ? 0.45 * M.m2[0] + 0.55 * M.m2[1] : 0,
      w = clamp(m2 ? Math.sqrt(1.35 * m2) : M.w[0] + 0.6 * (M.w[1] - M.w[0]), M.w[0], M.w[1]),
      d = clamp(m2 ? m2 / w : M.d[0] + 0.6 * (M.d[1] - M.d[0]), M.d[0], M.d[1]);
    return { w, d, r: 0, P: kasten(w, d, D.form === 'diagonal' && M.quer) };
  }
  // an entry of the plan for something new at ort (without ort the engine looks for the place)
  function eintrag(D, X, ort, g, r) {
    const R = D.L.R,
      G = gestalt(D, X, g, r),
      m = ort ? R.lok(ort[0], ort[1]) : [0, 0],
      e = { name: X.name, art: X.ecke ? (X.E.insel ? 'beet' : 'platz') : { kueche: 'kueche', spiel: 'spiel', wasser: 'wasser', hof: 'hof' }[X.raum] || 'platz', w: r2(G.w), d: r2(G.d), r: r2(G.r), m2: r2(GBFORM.inhalt(G.P)) }; // prettier-ignore
    if (X.ecke) Object.assign(e, { ecke: X.ecke, g: g ?? 1, sucht: X.E.sucht, ...(X.E.baum && { baum: true }) });
    if (G.haus) e.haus = G.haus;
    if (!G.r && D.form === 'diagonal' && !X.haus && (D.regel(X.raum).masse || {}).quer) e.quer = true;
    if (!ort) return e;
    const P = G.P.map(p => [...R.welt(m[0] + p[0], m[1] + p[1]).map(r2), ...(p[2] ? [1] : [])]);
    return Object.assign(e, { m: ort.map(r2), nach: ort.map(r2), P });
  }
  // the outline under the pointer: x is a place of the garden (its id) or an id of the offer
  const alsEintrag = (D, x, ort) => {
    const f = typeof x === 'string' && flaeche(D, x);
    if (f && f.P) return { e: { m: mitteVon(D, f), P: f.P, w: f.w || 0, d: f.d || 0, r: f.r || 0 }, id: f.ecke ? 'ecke-' + f.ecke : f.id }; // prettier-ignore
    const X = finde(x);
    return X && X.art !== 'teil' ? { e: eintrag(D, X, ort), id: X.ecke ? 'ecke-' + X.ecke : X.raum } : null;
  };
  function figur(D, x, ort) {
    const E = alsEintrag(D, x, ort);
    if (!E) return null;
    return E.e.P.map(p => [p[0] - E.e.m[0] + ort[0], p[1] - E.e.m[1] + ort[1], ...(p[2] ? [1] : [])]);
  }
  function darf(D, x, ort) {
    if (typeof x === 'string' && nrVon(x)) return nrBei(D, ort) ? '' : T('Dort endet das Grundstück.');
    const E = alsEintrag(D, x, ort);
    return E ? D.hindernis(E.id, E.e, D.L.R.lok(ort[0], ort[1])) : '';
  }

  // ---------------- the parts of a large plot ----------------
  const RAND = { least: 0.7 }; // no part gets smaller than this share of what it needs
  const flaechen2 = (R, nr) => {
    const F = new Float64Array(256);
    for (let k = 0; k < R.n; k++) F[nr[k]] += R.q * R.q;
    return F;
  };
  const seiten = D =>
    gerade(D)
      ? [0, 1, 2, 3].map(i => {
          const w = (i * Math.PI) / 2 + (D.form === 'diagonal' ? Math.PI / 4 : 0);
          return [Math.round(Math.cos(w) * 1e6) / 1e6, Math.round(Math.sin(w) * 1e6) / 1e6];
        })
      : null;
  // metres from every cell of the other parts back along ri to part a (or, hin: from every cell of a on to the next part, and which one that is)
  function marsch(R, nr, a, ri, dmax, hin) {
    const W = new Float32Array(R.n).fill(1e9),
      wem = new Uint8Array(R.n),
      s = Math.abs(ri[0] * ri[1]) > 0.1 ? R.q * Math.SQRT1_2 : R.q,
      v = hin ? 1 : -1;
    for (let k = 0; k < R.n; k++) {
      if (!nr[k] || (nr[k] === a) !== !!hin) continue;
      const [x, y] = R.ort(k);
      for (let t = s; t <= dmax + s; t += s) {
        const l = R.zelle(x + v * ri[0] * t, y + v * ri[1] * t);
        if (l < 0 || !nr[l]) break;
        if (hin ? nr[l] !== a : nr[l] === a) {
          W[k] = t;
          wem[k] = nr[l];
          break;
        }
      }
    }
    return { W, wem };
  }
  // little pieces that lost touch with their part go to the one they lie against
  function saeubere(R, nr) {
    for (let r = 0; r < 3; r++) {
      let da = false;
      for (const a of new Set(nr)) {
        if (!a) continue;
        const Te = R.teile(nr.map(v => (v === a ? 1 : 0)));
        if (Te.m2.length < 2) continue;
        const g = Te.m2.indexOf(Math.max(...Te.m2)),
          an = Te.m2.map(() => new Map());
        for (let k = 0; k < R.n; k++) {
          const t = Te.nr[k];
          if (t < 0 || t === g) continue;
          for (const l of [k - 1, k + 1, k - R.nu, k + R.nu]) if (nr[l] && nr[l] !== a) an[t].set(nr[l], (an[t].get(nr[l]) || 0) + 1); // prettier-ignore
        }
        for (let k = 0; k < R.n; k++) {
          const t = Te.nr[k];
          if (t < 0 || t === g || !an[t].size || Te.m2[t] > 0.35 * Te.m2[g]) continue;
          nr[k] = [...an[t]].reduce((p, q) => (q[1] > p[1] ? q : p))[0];
          da = true;
        }
      }
      if (!da) break;
    }
    return nr;
  }
  // how good a room a part still is: full, not a strip, not thin (0 … about 1)
  function gestaltwert(D, nr, a) {
    const R = D.L.R,
      w = D.form === 'diagonal' ? Math.PI / 4 : 0,
      [c, s] = [Math.cos(w), Math.sin(w)],
      K = [1e9, -1e9, 1e9, -1e9];
    let n = 0;
    for (let k = 0; k < R.n; k++) {
      if (nr[k] !== a) continue;
      const [u, v] = R.ort(k),
        x = u * c + v * s,
        y = -u * s + v * c;
      n++;
      [K[0], K[1], K[2], K[3]] = [Math.min(K[0], x), Math.max(K[1], x), Math.min(K[2], y), Math.max(K[3], y)];
    }
    if (!n) return 0;
    const [b, h] = [K[1] - K[0] + R.q, K[3] - K[2] + R.q],
      voll = (n * R.q * R.q) / (b * h),
      lang = Math.max(b, h) / Math.min(b, h);
    return voll - 0.12 * Math.max(0, lang - 2) - 0.1 * Math.max(0, 7 - Math.min(b, h));
  }
  const kinder = Z => new Map(Z.map(z => [z.nr, ENTBEREICH.finde(z.art)])),
    // (the calm ones give and take land without asking)
    ruhig = k => !!k && k.dehnt >= 0.7;
  // part a larger (m2 > 0) or smaller by about so many square metres → new numbers, or null
  function dehne(D, nr, Z, a, m2) {
    const R = D.L.R,
      K = kinder(Z),
      F = flaechen2(R, nr),
      q2 = R.q * R.q,
      least = b => RAND.least * K.get(b).m2[0],
      S = seiten(D),
      aus = [];
    // (cells in the order they change hands; b: who gives, an: who gets)
    const nimm = (O, von = () => true) => {
      const X = nr.slice(),
        G = F.slice();
      let n = 0;
      for (const [k, an] of O) {
        const b = nr[k];
        if (n >= Math.abs(m2)) break;
        if (b === HAUS || (an === HAUS && !S) || !von(b) || G[b] - q2 < least(b)) continue;
        X[k] = an;
        G[b] -= q2;
        G[an] += q2;
        n += q2;
      }
      if (n < 0.45 * Math.abs(m2)) return;
      saeubere(R, X);
      const da = [...new Set([...X].filter((v, k) => v !== nr[k]).concat(a))].filter(v => v && v !== HAUS),
        vorher = [...new Set(nr)].filter(v => v && v !== HAUS);
      if (vorher.some(v => !X.includes(v))) return;
      // (beds, a yard or a pond do not get thinner because the meadow beside them gets wider)
      const opfer = vorher.reduce((s, v) => s + (v === a || ruhig(K.get(v)) ? 0.25 : 1.6) * Math.max(0, 1 - G[v] / F[v]), 0); // prettier-ignore
      aus.push({ X, x: vorher.reduce((s, v) => s + gestaltwert(D, X, v) - gestaltwert(D, nr, v), 0) + 1.2 * Math.min(1, n / Math.abs(m2)) - opfer, da }); // prettier-ignore
    };
    const sortiert = (W, an) => {
      const O = [];
      for (let k = 0; k < R.n; k++) if (W[k] < 1e8) O.push([k, an ? an[k] : a, W[k]]);
      return O.sort((p, q) => p[2] - q[2]);
    };
    const tief = Math.min(40, 2.5 * Math.sqrt(Math.abs(m2)) + 6);
    if (S)
      for (const ri of S) {
        const { W, wem } = marsch(R, nr, a, ri, tief, m2 < 0);
        nimm(sortiert(W, m2 < 0 ? wem : null));
        if (m2 > 0) nimm(sortiert(W, null), b => ruhig(K.get(b)));
      }
    else if (m2 > 0) {
      const W = R.weite(nr.map(v => (v === a ? 1 : 0))),
        zu = (von) => W.map((d, k) => (d > 0 && d <= tief && nr[k] && nr[k] !== a && nr[k] !== HAUS && von(nr[k]) ? d : 1e9)); // prettier-ignore
      nimm(sortiert(zu(b => ruhig(K.get(b)))));
      nimm(sortiert(zu(() => true)));
    } else
      for (const b of nachbarn(R, nr, a).keys()) {
        if (b === HAUS) continue;
        const W = R.weite(nr.map(v => (v === b ? 1 : 0))).map((d, k) => (nr[k] === a && d <= tief ? d : 1e9));
        nimm(sortiert(W, new Uint8Array(R.n).fill(b)));
      }
    // (smaller: rather to a calm neighbour than to one that would only get more work)
    const wert = q => q.x + (m2 < 0 ? 0.3 * q.da.filter(b => b !== a && ruhig(K.get(b))).length : 0);
    aus.sort((p, q) => wert(q) - wert(p));
    return aus.length && wert(aus[0]) > 0.2 ? aus[0].X : null;
  }
  // neighbour → how many cell edges they share
  function nachbarn(R, nr, a) {
    const M = new Map();
    for (let k = 0; k < R.n; k++) if (nr[k] === a) for (const l of [k - 1, k + 1, k - R.nu, k + R.nu]) if (nr[l] && nr[l] !== a) M.set(nr[l], (M.get(nr[l]) || 0) + 1); // prettier-ignore
    return new Map([...M].filter(([, n]) => n * R.q > 2.5).sort((p, q) => q[1] - p[1]));
  }
  // where a part can be taken by its side: [{ seite, m (world), ri (world), laenge }]     seite: 0 … 3 in a straight garden, else the number of the neighbour
  function griffe(D, id) {
    const a = nrVon(id);
    if (!a || !D.bereiche) return [];
    return merke(D, 'g-' + id, () => {
      const R = D.L.R,
        nr = nummern(D),
        S = seiten(D),
        aus = [];
      if (S)
        S.forEach((ri, i) => {
          const s = Math.abs(ri[0] * ri[1]) > 0.1 ? R.q * Math.SQRT1_2 : R.q,
            O = [];
          for (let k = 0; k < R.n; k++) {
            if (nr[k] !== a) continue;
            const [u, v] = R.ort(k),
              l = R.zelle(u + ri[0] * s, v + ri[1] * s);
            if (l >= 0 && nr[l] && nr[l] !== a) O.push([u + (ri[0] * s) / 2, v + (ri[1] * s) / 2]);
          }
          if (O.length * R.q > 3) aus.push({ seite: i, ...halb(O, ri), laenge: O.length * R.q });
        });
      else
        for (const [b, n] of nachbarn(R, nr, a)) {
          const O = [];
          let [x, y] = [0, 0];
          for (let k = 0; k < R.n; k++) {
            if (nr[k] !== a) continue;
            const [u, v] = R.ort(k);
            for (const [l, du, dv] of [
              [k - 1, -1, 0],
              [k + 1, 1, 0],
              [k - R.nu, 0, -1],
              [k + R.nu, 0, 1],
            ])
              // prettier-ignore
              if (nr[l] === b) {
                O.push([u + (du * R.q) / 2, v + (dv * R.q) / 2, du, dv]);
                [x, y] = [x + du, y + dv];
              }
          }
          const m = halb(O, [0, 0]).lok,
            // (which way out it is there, not on the whole of a long bow)
            [ru, rv] = O.filter(p => weit(p, m) < 6).reduce((s, p) => [s[0] + p[2], s[1] + p[3]], [0.001 * x, 0.001 * y]), // prettier-ignore
            l = Math.hypot(ru, rv) || 1;
          if (n * R.q > 4) aus.push({ seite: b, ...halb(O, [ru / l, rv / l]), laenge: n * R.q });
        }
      return aus;
      // (the point of the side nearest to its middle)
      function halb(O, ri) {
        const c = O.reduce((s, p) => [s[0] + p[0] / O.length, s[1] + p[1] / O.length], [0, 0]),
          m = O.reduce((p, q) => (weit(q, c) < weit(p, c) ? q : p)).slice(0, 2),
          [p, e] = [R.welt(...m), R.welt(m[0] + ri[0], m[1] + ri[1])];
        return { m: p.map(r2), ri: [e[0] - p[0], e[1] - p[1]], lok: m };
      }
    });
  }
  const nummern = D => {
    const nr = Uint8Array.from(D.bereiche.nr);
    for (let k = 0; k < nr.length; k++) if (D.bereiche.H[k]) nr[k] = HAUS;
    return nr;
  };
  // one side of part a moved by d metres (+: outwards) → new numbers, or null where a neighbour (or it) would get too small
  function rueckeSeite(D, nr, Z, a, seite, d) {
    const R = D.L.R,
      K = kinder(Z),
      S = seiten(D),
      X = nr.slice(),
      t = Math.abs(d) + 0.01;
    if (S ? !S[seite] : !seite || !nr.includes(seite)) return { nr: null, eng: 0 };
    if (S) {
      const { W, wem } = marsch(R, nr, a, S[seite], t, d < 0);
      for (let k = 0; k < R.n; k++) if (W[k] <= t) X[k] = d < 0 ? wem[k] : a;
    } else {
      const [von, an] = d > 0 ? [seite, a] : [a, seite],
        W = R.weite(nr.map(v => (v === an ? 1 : 0)));
      for (let k = 0; k < R.n; k++) if (nr[k] === von && W[k] <= t) X[k] = an;
    }
    saeubere(R, X);
    const [F, G] = [flaechen2(R, X), flaechen2(R, nr)];
    for (const [b, k] of K) if (F[b] < G[b] - 1 && F[b] < RAND.least * k.m2[0]) return { nr: null, eng: b };
    if (F[HAUS] < G[HAUS] - 1 && F[HAUS] < 260) return { nr: null, eng: HAUS };
    return { nr: X, eng: 0 };
  }
  // the outline of a part while its side is being moved, or the sentence why it goes no farther
  function vorschau(D, id, seite, d) {
    const Z = zonen(D).map(z => ({ nr: z.nr, art: z.art })),
      q = rueckeSeite(D, nummern(D), Z, nrVon(id), seite, d);
    if (q.nr) return { ...umrissVon(D, q.nr, nrVon(id)), satz: '' };
    return { P: null, satz: engSatz(Z, q.eng) };
  }
  const engSatz = (Z, b) => (!b ? '' : b === HAUS ? T('Weiter geht es nicht: Der Garten nebenan braucht selbst Platz.') : T('Weiter geht es nicht: „{name}“ braucht mindestens {m2} m².', { name: T(kinder(Z).get(b).name), m2: Math.round((RAND.least * kinder(Z).get(b).m2[0]) / 10) * 10 })); // prettier-ignore

  // how well a kind suits a piece of land: '' and a number, or a sentence that says why not
  const guete = D =>
    merke(D, 'guete', () => {
      const land = Uint8Array.from(D.bereiche.nr, v => (v ? 1 : 0));
      return ENTBEREICH.eignung(D.L, { land, m2: D.bereiche.m2, dT: D.dT, tm: D.L.R.lok(...GBFORM.mitte(D.terrasse.P)), sicht: D.sicht, tief: D.tieferPunkt }); // prettier-ignore
    });
  function passt(D, art, M, m2) {
    const k = ENTBEREICH.finde(art),
      C = guete(D).filter(c => M[D.L.R.zelle(c.m[0], c.m[1])]);
    if (m2 < 0.75 * k.m2[0]) return { satz: T('Dafür ist es hier zu klein: „{name}“ braucht rund {m2} m².', { name: T(k.name), m2: Math.round((0.75 * k.m2[0]) / 10) * 10 }), wert: -1 }; // prettier-ignore
    if (!C.length) return { satz: '', wert: 0 };
    const steil = C.reduce((s, c) => s + c.st, 0) / C.length;
    if (steil > k.hang[1] * 1.15) return { satz: T('Dafür ist es hier zu steil.'), wert: -1 };
    if (art === 'teich' && (D.L.site.reserve || []).length) return { satz: T('Hier liegt schon Wasser.'), wert: -1 };
    const x = C.map(c => c.x[art]).sort((a, b) => b - a),
      oben = x.slice(0, Math.max(1, Math.round(x.length * 0.5)));
    return {
      satz: '',
      wert: oben.reduce((a, b) => a + b, 0) / oben.length - 0.25 * Math.max(0, Math.log(m2 / k.m2[2])),
    };
  }

  // ---------------- the changes ----------------
  const kopie = x => JSON.parse(JSON.stringify(x));
  const WKEY = { kueche: 'gemuese', spiel: 'spiel', wasser: 'wasser', feuer: 'feuer', haeuschen: 'haus' };
  // the programme knows what is in and what is out: nobody is told that something is missing which he has taken away
  function wunsch(D, plan, raum, X) {
    const W = (plan.wunsch ||= {}),
      k = WKEY[raum];
    W.fest = { ...(W.fest || {}) };
    W.muss = { ...(W.muss || {}) };
    if (raum === 'hof' && X) W.schuppen = true;
    if (!k) return;
    W[k] = !X ? { gemuese: 0, haus: null }[k] ?? false : k === 'gemuese' ? Math.max(W.gemuese || 0, clamp(D.L.typ.garten * 0.06, 7, 50)) : k === 'haus' ? X.haus : true; // prettier-ignore
    if (X) W.fest[k] = true;
    else for (const Q of [W.fest, W.muss]) delete Q[k];
    if (k === 'haus') W.zuViel = null;
  }
  // … and for a corner or a part that goes: what was wished for with it is no longer missing
  function vergiss(D, plan, { ecke, teil }) {
    const W = (plan.wunsch ||= {}),
      raum = ecke ? ENTECKEN.BRINGT[ecke] : { nutz: 'kueche', spiel: 'spiel', teich: 'wasser', fest: 'feuer' }[teil];
    if (ecke) W.eckenWunsch = (W.eckenWunsch || []).filter(e => e.id !== ecke);
    if (teil) W.bereiche = { ...(W.bereiche || {}), [teil]: false };
    // (the wish for a fire is another one than the wish for this place at the fire: it goes, too, unless there is one left)
    const f = raum && D.raum[raum];
    if (raum && (!f || f.ecke === ecke)) wunsch(D, plan, raum, null);
    if (teil === 'obst') W.fest = { ...(W.fest || {}), obst: false };
  }
  // takes a ready-made corner out, wherever it stands → { g }
  function loese(plan, ecke) {
    const e = plan.raeume['ecke-' + ecke];
    if (e) {
      delete plan.raeume['ecke-' + ecke];
      return { g: e.g ?? 1, r: e.r };
    }
    for (const z of (plan.teile && plan.teile.zonen) || [])
      if ([...(z.hat || []), ...(z.dazu || [])].includes(ecke)) {
        const o = (z.orte || {})[ecke] || { g: 1 };
        z.hat = (z.hat || []).filter(x => x !== ecke);
        z.dazu = (z.dazu || []).filter(x => x !== ecke);
        delete (z.orte || {})[ecke];
        return { g: o.g ?? 1, r: o.r };
      }
    return null;
  }
  // … and puts it somewhere: into the part that lies there, or into the house garden
  // (r: as large as it was; without it as large as its size says)
  function stelleEcke(D, plan, X, ort, g, r) {
    const nr = ort ? nrBei(D, ort) : 0,
      z = nr && nr !== HAUS && plan.teile && plan.teile.zonen.find(q => q.nr === nr);
    if (!z) return void (plan.raeume['ecke-' + X.ecke] = eintrag(D, X, ort, g, r));
    z.hat ||= [];
    z.dazu = [...(z.dazu || []), X.ecke];
    z.orte = { ...(z.orte || {}), [X.ecke]: { m: ort.map(r2), r: r || radius(X.E, g ?? 1), g: g ?? 1 } };
  }
  function stelle(D, plan, X, ort, g) {
    if (X.ecke) return stelleEcke(D, plan, X, ort, g);
    wunsch(D, plan, X.raum, X);
    plan.raeume[X.raum] = eintrag(D, X, ort, X.haus ? undefined : g);
  }
  // where a ready-made corner has room in the garden as it is drawn, the best place first: [{ ort, g, wert, satz, teil }]
  const passend = D => merke(D, 'passend', () => new Map(ENTECKEN.passend(D, 99).map(p => [p.E.id, p])));
  // (the open ground of the parts: metres to whatever stands, runs or ends there)
  const luft = D =>
    merke(D, 'luft', () => {
      const R = D.L.R,
        nr = D.bereiche.nr,
        m = Uint8Array.from(nr, (v, k) => (!v || D.L.stamm[k] || !D.art[k] || !D.flaechen[D.art[k] - 1].basis ? 1 : 0));
      for (let k = 0; k < R.n; k++) for (const l of [k + 1, k + R.nu]) if (l < R.n && nr[k] && nr[l] && nr[k] !== nr[l]) m[k] = m[l] = 1; // prettier-ignore
      return R.weite(m);
    });
  function ortFuer(D, X) {
    return merke(D, 'ort-' + X.ecke, () => {
      const aus = [],
        p = passend(D).get(X.ecke),
        A = ENTBEREICH.ECKEN[X.ecke] || [];
      if (p) aus.push({ ort: p.ort, g: p.g, wert: p.wert, satz: p.satz, teil: nrBei(D, p.ort) });
      if (!D.bereiche || !A.length) return aus;
      const R = D.L.R,
        W = luft(D),
        [klein, gross] = X.E.r,
        B = new Map();
      for (const z of zonen(D)) {
        const i = A.indexOf(z.art);
        // (the first corner a part gets does it more good than the third)
        if (i >= 0) B.set(z.nr, { z, bonus: 0.5 - 0.08 * i - 0.12 * z.raeume.filter(f => f.ecke).length });
      }
      for (let j = 1; j < R.nv; j += 2)
        for (let i = 1; i < R.nu; i += 2) {
          const k = j * R.nu + i,
            b = B.get(D.bereiche.nr[k]);
          if (!b || W[k] < klein + 0.3) continue;
          const g = W[k] > gross + 0.3 ? 1 : 0,
            w = 0.6 * ENTECKEN.wert(X.E, D.L, k, R.ort(k), D.dT) + b.bonus + 0.06 * Math.min(1, (W[k] - klein) / 3);
          if (!b.best || w > b.best.wert) b.best = { ort: R.welt(...R.ort(k)).map(r2), g, wert: w, satz: T('Im Bereich „{name}“ ist Platz dafür.', { name: T(b.z.a.name) }), teil: b.z.nr }; // prettier-ignore
        }
      for (const b of B.values()) if (b.best && !(p && b.z.nr === aus[0].teil)) aus.push(b.best);
      return aus.sort((a, b) => b.wert - a.wert);
    });
  }
  const TUN = {
    schiebe(D, plan, { id, nach }) {
      const nr = nrVon(id);
      if (nr) {
        const b = nrBei(D, nach);
        return b && b !== nr && b !== HAUS ? TUN.tausche(D, plan, { id, mit: 'z' + b }) : { satz: b === HAUS ? (D.L.haus ? T('Der Garten am Haus bleibt, wo er ist.') : T('Der Garten um den Hauptplatz bleibt, wo er ist.')) : b ? '' : T('Dort endet das Grundstück.') }; // prettier-ignore
      }
      const e = eckeVon(id);
      if (e) {
        const o = loese(plan, e);
        stelleEcke(D, plan, finde('ecke-' + e), nach, o ? o.g : 1, o && o.r);
        // (as large as it was, or in its small size, rather than somewhere else)
        const X = finde('ecke-' + e),
          kleiner = masse(X.E).filter(g => g < (o ? o.g : 1)).map(g => {
            const p = kopie(plan);
            loese(p, e);
            stelleEcke(D, p, X, nach, g);
            return p;
          }); // prettier-ignore
        return { plaene: [plan, ...kleiner], wo: nach, id };
      }
      if (!plan.raeume[id]) return null;
      plan.raeume[id].nach = nach.map(r2);
      return { plaene: [plan], wo: nach, id };
    },
    groesse(D, plan, { id, mal }) {
      const nr = nrVon(id),
        e = eckeVon(id),
        f = flaeche(D, id);
      if (nr) {
        const Z = plan.teile.zonen,
          z = zonen(D).find(q => q.nr === nr),
          X = dehne(D, ENTHALT.karte(D.L, plan.teile), Z, nr, z.m2 * (mal - 1));
        if (!X) return { satz: mal > 1 ? T('Größer geht es hier nicht: Die Nachbarn brauchen ihren Platz selbst.') : T('Kleiner geht es nicht: „{name}“ braucht mindestens {m2} m².', { name: T(z.a.name), m2: Math.round((RAND.least * z.a.m2[0]) / 10) * 10 }) }; // prettier-ignore
        plan.teile = ENTHALT.teile(D.L, X, Z);
        return { plaene: [plan], id };
      }
      if (id === 'terrasse') {
        plan.terrasse = clamp((plan.terrasse || 1) * mal, 0.6, 2.2);
        return { plaene: [plan], id, pruefe: E => (Math.abs(E.terrasse.m2 - D.terrasse.m2) < 0.4 ? T('Größer geht es hier nicht.') : '') }; // prettier-ignore
      }
      if (e) {
        const M = masse(ENTECKEN.finde(e) || { r: [0, 0] }),
          g = mal > 1 ? M.filter(x => x > f.g).pop() : M.find(x => x < f.g),
          m = mitteVon(D, f);
        if (g === undefined) return { satz: mal > 1 ? T('Größer geht es hier nicht.') : T('Kleiner geht es nicht.') };
        loese(plan, e);
        stelleEcke(D, plan, finde('ecke-' + e), m, g);
        return { plaene: [plan], id, wo: m, pruefe: E => ((flaeche(E, id) || {}).g === g ? '' : T('Größer geht es hier nicht: Ringsum fehlt der Platz.')) }; // prettier-ignore
      }
      const r = plan.raeume[id];
      if (!r) return null;
      if (r.haus) {
        const h = huette(f),
          i = clamp(h.i + (mal > 1 ? -1 : 1), 0, h.S.length - 1),
          X = finde(Object.keys(RAEUME).find(k => RAEUME[k].haus === r.haus.was));
        if (i === h.i) return { satz: '' };
        plan.raeume[id] = { ...eintrag(D, X, r.m, i), name: r.name, haus: { ...r.haus, w: h.S[i][0], d: h.S[i][1] } };
        return { plaene: [plan], id, wo: r.m };
      }
      r.mal = mal;
      if (id === 'kueche' && plan.wunsch) plan.wunsch.gemuese = (plan.wunsch.gemuese || r.m2) * mal;
      return { plaene: [plan], id, pruefe: E => (mal > 1 && !((flaeche(E, id) || {}).m2 > 1.04 * f.m2) ? T('Größer geht es hier nicht: Ringsum fehlt der Platz.') : '') }; // prettier-ignore
    },
    weg(D, plan, { id }) {
      const nr = nrVon(id),
        e = eckeVon(id);
      if (nr) {
        const R = D.L.R,
          X = ENTHALT.karte(D.L, plan.teile),
          Z = plan.teile.zonen,
          K = kinder(Z),
          N = [...nachbarn(R, X, nr)].filter(([b]) => b !== HAUS),
          an = N.find(([b]) => ruhig(K.get(b))) || (N[0] && N[0][1] > 0 ? N[0] : null);
        if (Z.length < 2 || !an) return { satz: T('Der letzte Bereich bleibt. Nimm lieber etwas anderes an seine Stelle.') }; // prettier-ignore
        vergiss(D, plan, { teil: Z.find(z => z.nr === nr).art });
        for (let k = 0; k < R.n; k++) if (X[k] === nr) X[k] = an[0];
        plan.teile = ENTHALT.teile(D.L, X, Z.filter(z => z.nr !== nr)); // prettier-ignore
        return { plaene: [plan], id };
      }
      if (e) return (vergiss(D, plan, { ecke: e }), loese(plan, e) && { plaene: [plan], id });
      const f = /^fuell(\d+)$/.exec(id);
      if (f) {
        plan.fuell[f[1]].art = 'beet';
        return { plaene: [plan], id };
      }
      delete plan.raeume[id];
      if (id === 'mitte') for (const k of ['stufe2', 'stufe3']) delete plan.raeume[k];
      wunsch(D, plan, id, null);
      return { plaene: [plan], id };
    },
    statt(D, plan, { id, neu }) {
      const nr = nrVon(id),
        f = flaeche(D, id);
      if (nr) {
        const X = finde(neu),
          z = plan.teile.zonen.find(q => q.nr === nr),
          da = zonen(D).find(q => q.nr === nr),
          p = passt(D, X.teil, da.Z, da.m2);
        if (p.satz) return { satz: p.satz };
        const eigen = z.dazu || [];
        vergiss(D, plan, { teil: z.art });
        plan.wunsch.bereiche[X.teil] = true;
        Object.assign(z, { art: X.teil, saat: 0, orte: Object.fromEntries(Object.entries(z.orte || {}).filter(([k]) => eigen.includes(k))) }); // prettier-ignore
        delete z.hat;
        return { plaene: [plan], id, pruefe: E => fehlt(E, nr) };
      }
      const fu = /^fuell(\d+)$/.exec(id);
      if (fu) {
        plan.fuell[fu[1]].art = neu;
        return { plaene: [plan], id };
      }
      if (id === 'mitte') {
        plan.mitteArt = neu;
        const m = plan.raeume.mitte;
        if (m) Object.assign(m, { art: neu, name: { rasen: 'Rasen', wiese: 'Blumenwiese' }[neu] });
        return { plaene: [plan], id };
      }
      const ort = mitteVon(D, f);
      TUN.weg(D, plan, { id });
      return TUN.dazu(D, plan, { neu, ort });
    },
    // the same place, laid out another way
    anders(D, plan, { id }) {
      const z = plan.teile && plan.teile.zonen.find(q => q.nr === nrVon(id));
      if (!z) return null;
      const eigen = z.dazu || [];
      z.saat = (z.saat || 0) + 1;
      z.orte = Object.fromEntries(Object.entries(z.orte || {}).filter(([k]) => eigen.includes(k)));
      delete z.hat;
      return { plaene: [plan], id };
    },
    tausche(D, plan, { id, mit }) {
      const Z = plan.teile.zonen,
        [a, b] = [id, mit].map(i => Z.find(z => z.nr === nrVon(i)));
      if (!a || !b || a === b) return null;
      const M = i => zonen(D).find(z => z.nr === i);
      for (const [x, y] of [
        [a, b],
        [b, a],
      ]) {
        // prettier-ignore
        const p = passt(D, x.art, M(y.nr).Z, M(y.nr).m2);
        if (p.satz) return { satz: p.satz };
      }
      const nimm = z => ({ art: z.art, saat: z.saat, hat: z.hat, dazu: z.dazu }),
        [A, B] = [nimm(a), nimm(b)];
      Object.assign(a, B, { orte: {} });
      Object.assign(b, A, { orte: {} });
      return { plaene: [plan], id, pruefe: E => fehlt(E, a.nr) || fehlt(E, b.nr) };
    },
    // one side of a part somewhere else
    rand(D, plan, { id, seite, d }) {
      const Z = plan.teile.zonen,
        q = rueckeSeite(D, ENTHALT.karte(D.L, plan.teile), Z, nrVon(id), seite, d);
      if (!q.nr) return { satz: engSatz(Z, q.eng) };
      plan.teile = ENTHALT.teile(D.L, q.nr, Z);
      return { plaene: [plan], id };
    },
    dazu(D, plan, { neu, ort }) {
      const W = [].concat(neu).map(finde).filter(Boolean),
        teil = W.find(X => X.art === 'teil');
      if (teil) return neuerTeil(D, plan, teil.teil, ort);
      const plaene = [];
      for (const X of W) {
        const ids = X.ecke ? 'ecke-' + X.ecke : X.raum;
        // (it goes where there is room for it as the garden lies now; only where there is none the engine has to make some)
        if (X.ecke && !ort)
          for (const o of ortFuer(D, X).slice(0, 3)) {
            const p = kopie(plan);
            loese(p, X.ecke);
            stelleEcke(D, p, X, o.ort, o.g);
            plaene.push([p, ids]);
          }
        for (const g of X.ecke ? masse(X.E) : [1]) {
          const p = kopie(plan);
          // (there is one of each: whoever asks for it once more wants it somewhere else)
          if (X.ecke) loese(p, X.ecke);
          stelle(D, p, X, ort, X.haus ? undefined : g);
          plaene.push([p, ids]);
          if (ort) continue;
          // (no room left for it: the lawn gives some of its own)
          const m = p.raeume.mitte;
          if (m && !p.achse && g === 1)
            for (const mal of [0.8, 0.6]) {
              const k = kopie(p);
              k.raeume.mitte.mal = mal;
              plaene.push([k, ids]);
            }
        }
      }
      return { plaene: plaene.map(q => q[0]), ids: plaene.map(q => q[1]), wo: ort, id: plaene.length ? plaene[0][1] : '', neu: true }; // prettier-ignore
    },
  };
  // what a part is there for has to be in it
  function fehlt(E, nr) {
    const z = zonen(E).find(q => q.nr === nr);
    if (!z) return T('Dafür ist hier kein Platz.');
    const da = { teich: z.wasser, nutz: z.garten, feld: z.garten, ruhe: z.garten, werk: z.garten }[z.art];
    return z.art in { teich: 1, nutz: 1, feld: 1, ruhe: 1, werk: 1 } && !da ? T('Dafür ist hier kein guter Platz: „{name}“ findet nicht genug ebenen, freien Boden.', { name: T(z.a.name) }) : ''; // prettier-ignore
  }
  // a new part is cut out of a calm one, under ort or where it suits it best
  function neuerTeil(D, plan, art, ort) {
    if (!D.bereiche) return { satz: T('Eigene Bereiche gibt es ab rund 1.300 m² Garten.') };
    const R = D.L.R,
      k = ENTBEREICH.finde(art),
      nr = ENTHALT.karte(D.L, plan.teile),
      Z = plan.teile.zonen,
      F = flaechen2(R, nr),
      soll = a => clamp(k.m2[1], k.m2[0], Math.max(k.m2[0], 0.5 * F[a])),
      geht = (a, streng) => {
        const h = ENTBEREICH.finde((Z.find(z => z.nr === a) || {}).art);
        return h && F[a] - soll(a) >= (streng ? 0.9 : RAND.least) * h.m2[0];
      };
    // where it could begin: under the pointer, or in every part that can spare the land the place that suits it best
    const START = [];
    if (ort) {
      const a = nrBei(D, ort);
      if (a === HAUS) return { satz: T('So nah an der Terrasse ist dafür kein Platz. Zieh es weiter hinaus.') };
      if (!a) return { satz: T('Dort endet das Grundstück.') };
      if (!geht(a, false)) return { satz: T('Hier ist es zu klein für beides. Setz „{name}“ an die Stelle von „{alt}“.', { name: T(k.name), alt: T(ENTBEREICH.finde(Z.find(z => z.nr === a).art).name) }) }; // prettier-ignore
      START.push({ a, m: R.lok(ort[0], ort[1]) });
    } else {
      const B = new Map();
      for (const c of guete(D)) {
        const a = nr[R.zelle(c.m[0], c.m[1])];
        if (!a || a === HAUS || !geht(a, false)) continue;
        const h = ENTBEREICH.finde(Z.find(z => z.nr === a).art),
          x = c.x[art] + (ruhig(h) ? 0.5 : 0) + (geht(a, true) ? 0.3 : 0) + 0.15 * Math.min(1, F[a] / 4000);
        if (!B.has(a) || x > B.get(a).x) B.set(a, { x, a, m: c.m });
      }
      START.push(...[...B.values()].sort((p, q) => q.x - p.x).slice(0, 3));
      if (!START.length) return { satz: T('Dafür ist auf dem Grundstück kein Platz mehr. Tausche lieber einen Bereich aus.') }; // prettier-ignore
    }
    const n = Math.max(...Z.map(z => z.nr)) + 1,
      plaene = [];
    let warum = '';
    for (const { a, m } of START) {
      const alt = Z.find(z => z.nr === a),
        Zw = nr.map(v => (v === a ? 1 : 0)),
        s = soll(a),
        p = passt(D, art, Zw, s);
      if (p.satz) {
        warum ||= p.satz;
        continue;
      }
      const Q = ENTBEREICH.teile(D.L, { land: Zw, m2: F[a], dT: D.dT, tm: R.lok(...GBFORM.mitte(D.terrasse.P)), sicht: D.sicht, tief: D.tieferPunkt, form: D.form, zonen: [{ art: alt.art, m2: F[a] - s }, { art, m2: s, ort: m }] }), // prettier-ignore
        neu = Q.zonen.find(z => z.art === art && z.ort);
      if (!neu) continue;
      const X = nr.map((v, i) => (Zw[i] && Q.nr[i] === neu.nr ? n : v)),
        q = kopie(plan);
      saeubere(R, X);
      q.teile = ENTHALT.teile(D.L, X, [...Z, { nr: n, art, saat: 0, orte: {} }]);
      plaene.push(q);
    }
    if (!plaene.length) return { satz: warum || T('Dafür ist hier kein Platz.') };
    return { plaene, id: 'z' + n, pruefe: E => fehlt(E, n) };
  }

  function* schritte(D, was) {
    const plan = kopie(ENTHALT.ist(D)),
      x = TUN[was.tu] && TUN[was.tu](D, plan, was);
    if (!x) return { D: null, satz: '' };
    if (!x.plaene) return { D: null, satz: x.satz || '' };
    let warum = '',
      best = null;
    for (const [i, p] of x.plaene.entries()) {
      const id = (x.ids && x.ids[i]) || x.id,
        E = yield* ENTWURF.schritte(D.L, D.K, D.wunsch.antworten, { ...D.wunsch.o, variante: { ...D.o, plan: p } });
      if (!E) {
        warum ||= T('Das geht hier nicht.');
        continue;
      }
      const f = nrVon(id) ? null : flaeche(E, id),
        soll = x.neu || x.wo;
      let satz = x.pruefe ? x.pruefe(E) : '';
      if (!satz && was.tu === 'groesse' && !f && !nrVon(id)) satz = T('Kleiner geht es hier nicht.');
      if (!satz && soll && !f) satz = (x.wo && darf(D, x.neu ? was.neu : id, x.wo)) || T('Dafür ist kein Platz mehr.');
      // (it landed far from where it was meant to: that is no answer to somebody who has put it somewhere)
      const d = f && x.wo ? weit(mitteVon(E, f), x.wo) : 0;
      if (!satz && f && d > Math.max(3, 1.2 * (f.r || 0))) satz = darf(D, x.neu ? was.neu : id, x.wo) || T('Dort ist kein Platz dafür.'); // prettier-ignore
      if (satz) {
        warum ||= satz;
        continue;
      }
      // (among the ways to get it in, the one that costs the garden least)
      const weg = verloren(D, E, was);
      if (!best || weg.length < best.weg.length) best = { E, weg, d, id, f };
      if (!weg.length) break;
    }
    if (!best) return { D: null, satz: warum || T('Dafür ist kein Platz mehr.') };
    const { E, weg, d, id, f } = best;
    for (const k of ['eignung', 'eignungSatz']) if (D[k] !== undefined) E[k] = D[k];
    const S = [];
    if (d > 0.8) {
      const grund = darf(D, x.neu ? was.neu : id, x.wo);
      S.push((grund ? grund + ' ' : '') + T(grund ? '„{name}“ liegt darum {m} m daneben.' : '„{name}“ liegt {m} m daneben, sonst wäre es zu eng.', { name: T(f.name), m: Math.round(d * 2) / 2 })); // prettier-ignore
    }
    if (weg.length) S.push(T('Dafür fehlt jetzt: {namen}.', { namen: weg.join(', ') }));
    return { D: E, satz: S.join(' '), id: f ? f.id : id, weg };
  }
  // what the garden had and has no longer, besides what was asked for
  function verloren(D, E, was) {
    const da = new Set(E.flaechen.map(f => (f.ecke ? 'ecke-' + f.ecke : f.id))),
      weg = eckeVon(was.id || '') ? 'ecke-' + eckeVon(was.id) : was.id,
      nr = was.tu === 'schiebe' || was.tu === 'groesse' || was.tu === 'rand' ? 0 : nrVon(was.id || '') || -1;
    if (was.tu === 'tausche' || (was.tu === 'schiebe' && nrVon(was.id))) return [];
    return D.flaechen
      .filter(f => (f.ecke || RAEUME[f.id] || f.id === 'haeuschen' || f.id === 'mitte') && f.P)
      .filter(
        f => !da.has(f.ecke ? 'ecke-' + f.ecke : f.id) && (f.ecke ? 'ecke-' + f.ecke : f.id) !== weg && f.zone !== nr
      ) // prettier-ignore
      .map(f => T(f.name));
  }
  const tu = (D, was) => ENTFORM.ende(schritte(D, was));

  // ---------------- ideas ----------------
  const hat = (D, id) => {
    const X = finde(id);
    if (!X) return false;
    if (X.art === 'teil') return zonen(D).some(z => z.art === X.teil);
    if (X.ecke) return D.flaechen.some(f => f.ecke === X.ecke);
    const f = D.flaechen.find(g => g.id === X.raum);
    return !!f && (!X.haus || f.haus.was === X.haus);
  };
  function angebot(D) {
    return merke(D, 'angebot', () => {
      const L = D.L,
        kinder0 = D.W.kinder,
        aus = [];
      if (D.bereiche) {
        const Z = zonen(D),
          alle = Uint8Array.from(D.bereiche.nr, v => (v ? 1 : 0));
        for (const a of ENTBEREICH.ARTEN) {
          const gross = Math.max(...Z.map(z => z.m2)),
            p = passt(D, a.id, alle, gross);
          aus.push({ id: 'teil-' + a.id, name: a.name, kurz: a.kurz, gruppe: 'teil', da: Z.some(z => z.art === a.id), wert: p.satz ? 0 : clamp(0.3 + 0.5 * p.wert, 0.05, 1), satz: p.satz }); // prettier-ignore
        }
      }
      for (const [gruppe, , ids] of GRUPPEN)
        for (const id of ids) {
          const X = finde(id),
            W = [].concat(id).map(finde),
            da = W.some(x => hat(D, x.id)),
            e = W.find(x => x.ecke),
            p = e && ortFuer(D, e)[0],
            wasser = X.id === 'ecke-teich' || X.id === 'wasser';
          let wert = p ? p.wert : e ? 0.15 : 0.5,
            satz = p ? p.satz : '';
          if (X.raum === 'kueche') wert = L.typ.garten > 90 ? 0.62 : 0.2;
          if (X.haus) wert = L.typ.garten > 260 ? 0.5 : L.typ.garten > 140 ? 0.3 : 0.05;
          if (wasser && kinder0) [wert, satz] = [0.05, T('Mit kleinen Kindern lieber später.')];
          if (wasser && (L.site.reserve || []).length) continue;
          aus.push({ id, name: X.name, kurz: X.kurz, gruppe, da, wert, satz, ort: p ? p.ort : null });
        }
      return aus.sort((a, b) => a.da - b.da || b.wert - a.wert);
    });
  }
  function ideen(D, id, n = 6) {
    const p = platz(D, id),
      nr = nrVon(id);
    if (!p) return [];
    if (nr) {
      const z = zonen(D).find(q => q.nr === nr),
        G = ENTBEREICH.neigung(D.K),
        da = new Set(zonen(D).map(q => q.art)),
        an = [...nachbarn(D.L.R, nummern(D), nr).keys()].map(b => zonen(D).find(q => q.nr === b)).filter(Boolean),
        A = ENTBEREICH.ARTEN.filter(a => a.id !== z.art && (!da.has(a.id) || a.id === 'wiese'))
          .map(a => ({ a, p: passt(D, a.id, z.Z, z.m2) }))
          .filter(q => !q.p.satz && !(q.a.id === 'teich' && D.W.kinder))
          .map(q => ({
            ...q,
            x:
              q.p.wert +
              0.35 * G[q.a.id] +
              0.25 * glocke(Math.log(z.m2 / q.a.m2[1]), 0, 0.9) +
              0.12 * an.reduce((s, y) => s + (q.a.mag[y.art] || 0) + (y.a.mag[q.a.id] || 0), 0),
          })) // prettier-ignore
          .sort((q, r) => r.x - q.x);
      return [
        { was: { tu: 'anders', id }, name: z.a.name, kurz: T('Dasselbe, anders eingerichtet'), anders: true },
        ...A.slice(0, n - 1).map(q => ({ was: { tu: 'statt', id, neu: 'teil-' + q.a.id }, name: q.a.name, kurz: q.a.kurz })), // prettier-ignore
      ];
    }
    if (p.art === 'mitte' || p.art === 'fuell') {
      const jetzt = (flaeche(D, id) || {}).art,
        NAMEN = { rasen: ['Rasen', 'Kurz gemäht, zum Spielen und Liegen'], wiese: ['Blumenwiese', 'Hohes Gras voller Blüten, zweimal im Jahr gemäht'], obst: ['Obstwiese', 'Bäume im hohen Gras'], hain: ['Kleiner Hain', 'Lichte Bäume, Schatten im Sommer'], beet: ['Beet', 'Stauden und Sträucher statt Gras'] }; // prettier-ignore
      return (p.art === 'mitte' ? ['rasen', 'wiese'] : ['rasen', 'wiese', 'obst', 'hain', 'beet'])
        .filter(a => a !== jetzt && !(p.m2 < 45 && /obst|hain/.test(a)))
        .map(a => ({ was: { tu: 'statt', id, neu: a }, name: NAMEN[a][0], kurz: NAMEN[a][1] }));
    }
    // (what is not there yet, fits into the room there is, and finds here what it looks for)
    const R = D.L.R,
      m = R.lok(p.m[0], p.m[1]),
      k = R.zelle(m[0], m[1]),
      eigen = flaeche(D, id),
      zu = R.weite(Uint8Array.from(D.art, (a, i) => (!D.L.innen[i] || D.L.bau[i] || (a && a !== eigen.nr && !['rasen', 'wiese', 'obst', 'hain', 'beet'].includes(D.flaechen[a - 1].art)) ? 1 : 0))), // prettier-ignore
      luft = k < 0 ? 0 : zu[k],
      aus = [];
    if (k < 0) return [];
    for (const [, , ids] of GRUPPEN)
      for (const i0 of ids) {
        const W = [].concat(i0).map(finde);
        if (W.some(X => hat(D, X.id)) || W.some(X => X.id === p.was)) continue;
        const X = W.find(x => (x.ecke ? (x.E.kern || [0, 0, x.E.r[0]])[2] : gestalt(D, x).w / 2) < luft + 0.9);
        if (!X || darf(D, X.id, p.m)) continue;
        const e = W.find(x => x.ecke);
        aus.push({ id: i0, X: W[0], x: e ? ENTECKEN.wert(e.E, D.L, k, m, D.dT) : 0.42 });
      }
    return aus.filter(q => q.x > 0.2).sort((a, b) => b.x - a.x).slice(0, n).map(q => ({ was: { tu: 'statt', id, neu: q.id }, name: q.X.name, kurz: q.X.kurz })); // prettier-ignore
  }
  return { plaetze, platz, bei, umriss, griffe, vorschau, schritte, tu, figur, darf, angebot, ideen, finde, GRUPPEN, RAEUME, nrBei, HAUS }; // prettier-ignore
})();

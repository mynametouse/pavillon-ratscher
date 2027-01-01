// ===================== entwurf 4: one design for the whole plot (ENTPLAN, pure) =====================
// The order is the one a landscape architect works in, and it is the point of the whole thing: first the big open figures, then the ways between them, then what is
// built, and everything left over is planted. So no metre of the plot is without a use, and nothing stands about on its own.
//   ENTPLAN.schritte(L, K, W, o)  the same as a generator with a pause after every room, part and way
//   ENTPLAN.entwirf(L, K, W, o)  → plan     L: ENTLAGE.lies()   K: a concept (ENTKONZEPT.KONZEPTE)   W: the programme (ENTFRAGEN.programm)   o: { spiegel, rand, mitte } a variation, hecke: metres from the border the hedge there reaches into the garden (ENTPFLANZ.randhecke)
//     plan { K, L, W, art: Uint8Array (cell → index into flaechen + 1), flaechen: [{ id, art, name, P, m2, grund, … }], wege: [{ art, L, b, belag }], bauten: [{ typ, name, x, y, az, w, d, h, grund }] }
//   kinds of area (ART): terrasse, rasen, platz, kueche, spiel, hof, wasser, wiese, obst, hain, beet, gehoelz, vorgarten, stell, weg, bestand
import { GBFORM } from '../gbau/gb_form.js';
import { ENTAUSBAU } from './entwurf_ausbau.js';
import { ENTBEREICH } from './entwurf_bereiche.js';
import { ENTECKEN } from './entwurf_ecken.js';
import { ENTFORM } from './entwurf_form.js';
import { ENTHANG } from './entwurf_hang.js';
import { ENTKLEIN } from './entwurf_klein.js';
import { ENTPFLANZ } from './entwurf_pflanzung.js';
import { ENTSCHREBER } from './entwurf_schreber.js';
import { ENTTEICH } from './entwurf_teich.js';
import { ENTVORN } from './entwurf_vorn.js';
import { ENTWORTE } from './entwurf_worte.js';
import { ENTZEICHNER } from './entwurf_zeichner.js';
export const ENTPLAN = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    r2 = v => Math.round(v * 100) / 100,
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    k1 = v => Math.round(v * 10) / 10,
    T = ENTWORTE.T,
    kompass = v => ((Math.atan2(v[0], v[1]) * 180) / Math.PI + 360) % 360,
    glocke = (x, m, b) => Math.exp(-(((x - m) / b) ** 2));
  function* schritte(L, K, W, o = {}) {
    const R = L.R,
      t = L.typ,
      art = new Uint16Array(R.n), // what a cell belongs to
      flaechen = [],
      wege = [],
      bauten = [],
      spiegel = o.spiegel ? -1 : 1,
      form = K.sprache,
      // the garden: before the door, and beside the house where there is room for more than a passage
      garten = g => g === 1 || (g > 2 && g !== L.vorn && t.seiten[g - 3] >= 5.5) || (g === 2 && g !== L.vorn && L.m2[2] > 40), // prettier-ignore
      G = L.gebiet.map(g => (g && garten(g) ? 1 : 0)),
      frei = L.frei.slice(), // (a hedge across the garden takes some of it: quer)
      // how deep the planting along the border is: the garden's frame
      rand = clamp((t.breite < 7 ? 0.9 : t.breite < 10 ? 1.3 : t.breite < 16 ? 1.9 : t.breite < 26 ? 2.6 : 3.4) * (o.rand || 1), 0.7, 5), // prettier-ignore
      mod = t.breite < 10 || t.laenge < 9 ? L.modul / 2 : L.modul,
      feld = (F, u, v) => {
        const k = R.zelle(u, v);
        return k < 0 ? 0 : F[k];
      },
      // a field over a figure: the middle and four points around it
      mittel = (F, q) => {
        const w = (q.w || 2 * q.r) * 0.3,
          d = (q.d || 2 * q.r) * 0.3,
          m = q.m;
        return (feld(F, m[0], m[1]) + feld(F, m[0] + w, m[1]) + feld(F, m[0] - w, m[1]) + feld(F, m[0], m[1] + d) + feld(F, m[0], m[1] - d)) / 5; // prettier-ignore
      };
    const mittelwert = A => A.reduce((s, v) => s + v, 0) / A.length;
    // … and over a set of cells
    const mittelVon = (F, m) => {
      let [s, n] = [0, 0];
      for (let k = 0; k < R.n; k++) if (m[k]) [s, n] = [s + F[k], n + 1];
      return n ? s / n : 0;
    };
    let m2G = zaehl(G) * R.q * R.q;
    function zaehl(m) {
      let z = 0;
      for (let k = 0; k < R.n; k++) if (m[k]) z++;
      return z;
    }
    // ---- taking ground: an area gets its cells, and its outline in the world
    function nimm(f, zellen, P) {
      let z = 0;
      flaechen.push(f);
      const nr = flaechen.length;
      for (let k = 0; k < R.n; k++)
        if (zellen[k] && L.innen[k] && !L.bau[k] && (!art[k] || f.drueber)) {
          art[k] = nr;
          z++;
        }
      f.nr = nr;
      f.m2 = r2(z * R.q * R.q);
      if (P) f.P = P;
      return f;
    }
    const inWelt = P => P.map(p => [...R.welt(p[0], p[1]).map(r2), ...(p[2] ? [1] : [])]),
      eckig = P => inWelt(P.map(p => [p[0], p[1], 1])),
      besetzt = abst => {
        // cells nearer than abst to what is taken already
        const m = art.map((a, k) => (a || L.bau[k] ? 1 : 0)),
          d = R.weite(m);
        return d.map(v => (v < abst ? 1 : 0));
      },
      maske = f => {
        const m = new Uint8Array(R.n);
        for (let k = 0; k < R.n; k++) m[k] = f(k) ? 1 : 0;
        return m;
      };

    // a few metres before a front door, a hundred square metres behind a terraced house, a plot in a colony are drawn like a room, to the centimetre (entwurf_vorn.js, entwurf_klein.js,
    // entwurf_schreber.js): what lies there is an area like all others, what stands there is in klein
    const raum = {},
      klein = ENTZEICHNER.leer(),
      Z0 = { L, K, W, o, R, G, frei, art, flaechen, wege, raum, nimm, inWelt, maske, klein },
      nurVorn = ENTVORN.nur(L),
      // (who draws it: the small garden behind a house, or the plot in a colony)
      zeichner = (!nurVorn && [ENTKLEIN, ENTSCHREBER].find(q => q.gilt(L, K, W, o))) || null,
      gezeichnet = !!zeichner;

    // ---------------- 1 what is there and stays: hard ground, the terrace ----------------
    const ter = terrasse();
    function terrasse() {
      const vorDerTuer = nurVorn && ENTVORN.lege(Z0, { nur: true });
      if (vorDerTuer) {
        vorDerTuer.weiter();
        return vorDerTuer.platz;
      }
      if (!L.haus) return hauptplatz();
      if (L.terrasse) {
        const P = L.terrasse.P.map(p => [p[0], p[1], 1]);
        return nimm({ id: 'terrasse', art: 'terrasse', name: 'Terrasse', bestand: true, grund: T('Die Terrasse von heute bleibt.') }, R.maske(P), P); // prettier-ignore
      }
      const eng = zeichner && zeichner.terrasse(Z0),
        platz = t.breite < 7.5 ? [t.breite, 3.4] : W.personen > 7 && t.garten > 260 ? [7.6, 4.6] : W.personen > 5 ? [6.6, 4.2] : t.garten < 150 ? [5, 3.4] : t.garten > 900 ? [7.6, 4.6] : [6, 4], // prettier-ignore
        m = L.modul,
        // (cut into a steep slope it is less deep and a little wider: its wall stays below the shoulder)
        faellt = L.relief ? Math.abs(mittel(L.relief.gv, { w: 5, d: 3, m: [0, 2.2] })) : 0,
        flach = faellt > 0.12 ? clamp(1.35 / faellt, 2.6, platz[1]) : platz[1],
        w = Math.max(2, Math.round(Math.min(t.breite, platz[0] + (platz[1] - flach) * 0.7) / m)) * m,
        d = Math.max(2, Math.round(flach / (m / 2))) * (m / 2);
      // from the corner of the house where the door is near it, else with the door in its middle
      let u0 = -w / 2;
      if (L.haus) {
        const li = -L.h.u0,
          re = L.h.u1;
        if (re - li > 0 ? li < w * 0.75 : re >= w * 0.75 && li < w * 0.75) u0 = L.h.u0;
        else if (re < w * 0.75) u0 = L.h.u1 - w;
        else u0 = L.h.u0 + Math.round((-w / 2 - L.h.u0) / m) * m;
      }
      let best = eng && { P: [[eng.u0, 0], [eng.u1, 0], [eng.u1, eng.d], [eng.u0, eng.d]], w: eng.u1 - eng.u0, d: eng.d }; // prettier-ignore
      for (const dd of eng ? [] : [d, d - 0.5, d - 1, 2.4])
        for (const s of [0, m, -m, 2 * m, -2 * m]) {
          const P = [[u0 + s, 0], [u0 + s + w, 0], [u0 + s + w, dd], [u0 + s, dd]], // prettier-ignore
            M = R.maske(inWelt(P));
          let gut = 0;
          for (let k = 0; k < R.n; k++) if (M[k] && L.frei[k] && !L.bau[k]) gut++;
          const f = (gut * R.q * R.q) / (w * dd),
            x = f * w * dd - (u0 + s > 0.2 || u0 + s + w < -0.2 ? 8 : 0) - Math.abs(s) * 0.4 - (f < 0.93 ? 6 : 0);
          if (!best || x > best.x) best = { x, P, M, w, d: dd };
        }
      const p = best.P,
        ab = Math.min(best.d * 0.5, 1.8),
        s = spiegel > 0;
      const Q = gezeichnet
        ? p.map(q => [...q, 1])
        : form === 'diagonal'
          ? s
            ? [[...p[0], 1], [...p[1], 1], [p[2][0], p[2][1] - ab, 1], [p[2][0] - ab, p[2][1], 1], [...p[3], 1]] // prettier-ignore
            : [[...p[0], 1], [...p[1], 1], [...p[2], 1], [p[3][0] + ab, p[3][1], 1], [p[3][0], p[3][1] - ab, 1]] // prettier-ignore
          : form === 'kreis' || form === 'fluss'
            ? [[...p[0], 1], [...p[1], 1], [p[2][0] + 0.1, p[2][1] * 0.55], [p[2][0] - 1.1, p[2][1] - 0.15], [(p[2][0] + p[3][0]) / 2, p[2][1] + 0.35], [p[3][0] + 1.1, p[3][1] - 0.15], [p[3][0] - 0.1, p[3][1] * 0.55]] // prettier-ignore
            : p.map(q => [...q, 1]);
      const az = t.az,
        so = mittel(L.sonne, { w: best.w, d: best.d, m: [(p[0][0] + p[1][0]) / 2, best.d / 2] });
      return nimm(
        {
          id: 'terrasse',
          art: 'terrasse',
          name: 'Terrasse',
          w: best.w,
          d: best.d,
          // (the second sentence is written when the table stands: entwurf_pflanzung.js)
          saetze: [T('Direkt an der Tür nach {himmel}, {b} × {t} m.', { himmel: T(L.himmel(az)), b: k1(best.w), t: k1(best.d) }), '', T('Im Mai scheint hier rund {h} Stunden die Sonne.', { h: Math.round(so) })], // prettier-ignore
          grund: '',
        },
        R.maske(inWelt(Q)),
        inWelt(Q)
      );
    }
    // no house: the main place lies where sun and calm are best, a good third into the plot
    function hauptplatz() {
      const E = maske(k => G[k] && frei[k] && !L.hart[k] && L.dG[k] >= Math.min(2.2, t.breite * 0.2)),
        g = ENTFORM.kacheln(L, E, 0, 0.5),
        gr = t.garten < 200 ? 3.4 : 4.4,
        q = ENTFORM.rechteck(g, {
          w: [gr - 0.5, gr + 0.6],
          d: [gr - 0.5, gr + 0.6],
          wert: p => 0.3 * (mittel(L.sonne, p) / 13) + 0.25 * (mittel(L.abend, p) / 3.2) + 0.25 * (1 - mittel(L.schau, p)) + 0.35 * glocke(p.m[1] / t.laenge, 0.42, 0.25) + 0.1 * glocke(p.m[0], 0, t.breite * 0.3), // prettier-ignore
        }),
        P = q ? q.P : [[-1.5, 2], [1.5, 2], [1.5, 5], [-1.5, 5]], // prettier-ignore
        R2 = form === 'kreis' || form === 'fluss' ? rundeEcken(P, 1.2) : P.map(p => [...p, 1]);
      return nimm({ id: 'terrasse', art: 'terrasse', name: 'Hauptplatz', w: gr, d: gr, grund: T('Der sonnigste ruhige Platz des Grundstücks: Tisch, Stühle, Schatten von einem Baum.') }, R.maske(inWelt(R2)), inWelt(R2)); // prettier-ignore
    }
    const tb = kasten(ter.P);
    function kasten(P) {
      const A = P.map(p => R.lok(p[0], p[1]));
      return { u0: Math.min(...A.map(p => p[0])), u1: Math.max(...A.map(p => p[0])), v0: Math.min(...A.map(p => p[1])), v1: Math.max(...A.map(p => p[1])) }; // prettier-ignore
    }
    // (cut off by the border or by another house, its middle may lie outside: then the place of it that is nearest)
    const dTer = R.weite(maske(k => art[k] !== ter.nr)),
      aufTerrasse = p => {
        const k0 = R.zelle(p[0], p[1]);
        if (k0 >= 0 && art[k0] === ter.nr) return p;
        let best = null;
        for (const tief of [0.5, 0.3, 0.01]) {
          for (let k = 0; k < R.n; k++) {
            if (art[k] !== ter.nr || dTer[k] < tief) continue;
            const m = R.ort(k),
              d = weit(m, p);
            if (!best || d < best.d) best = { d, m };
          }
          if (best) break;
        }
        return best ? best.m : p;
      };
    const tm = aufTerrasse([(tb.u0 + tb.u1) / 2, (tb.v0 + tb.v1) / 2]),
      // metres from the terrace, and how deep the garden is seen from it
      dT = (() => {
        const m = maske(k => art[k] === ter.nr);
        return R.weite(m);
      })(),
      weiteste = () => {
        let d = 0;
        for (let k = 0; k < R.n; k++) if (G[k] && dT[k] > d) d = dT[k];
        return d;
      };
    let tief = weiteste();
    // what one sees when one sits on the terrace: nothing built stands between
    const sicht = (() => {
      const m = new Uint8Array(R.n),
        von = aufTerrasse([tm[0], tb.v1 - 0.4]),
        s = Math.max(2, Math.round(0.6 / R.q));
      for (let j = 0; j < R.nv; j += s)
        for (let i = 0; i < R.nu; i += s) {
          const c = Math.min(R.nv - 1, j + (s >> 1)) * R.nu + Math.min(R.nu - 1, i + (s >> 1));
          if (!L.innen[c]) continue;
          const z = R.ort(c),
            l = weit(z, von);
          let ok = 1;
          for (let d = 0.5; d < l && ok; d += 0.5) {
            const k = R.zelle(von[0] + ((z[0] - von[0]) * d) / l, von[1] + ((z[1] - von[1]) * d) / l);
            if (k < 0 || !L.innen[k] || L.bau[k]) ok = 0;
          }
          if (ok) for (let y = j; y < Math.min(R.nv, j + s); y++) for (let x = i; x < Math.min(R.nu, i + s); x++) m[y * R.nu + x] = 1; // prettier-ignore
        }
      return m;
    })();
    // how high the land lies (cm), null where nothing is known or it is as good as level
    const hoch = (B => (!B || !B.z || !L.relief ? null : p => B.z[clamp(Math.round((p[1] - B.y0) / B.schritt), 0, B.ny - 1) * B.nx + clamp(Math.round((p[0] - B.x0) / B.schritt), 0, B.nx - 1)]))(L.site.boden); // prettier-ignore
    // on a slope everything lies at its own height, and a wall or a bank between two of them needs its strip
    const MAUER = hoch && (t.hang > 0.035 || L.relief.mittel > 0.06) ? 0.4 : 0;
    // 0 the highest place of the garden … 1 the lowest
    const tieferPunkt = (() => {
      if (!hoch) return null;
      let a = 1e9,
        b = -1e9;
      for (let k = 0; k < R.n; k += 5)
        if (G[k]) {
          const z = hoch(R.welt(...R.ort(k)));
          a = Math.min(a, z);
          b = Math.max(b, z);
        }
      return m => (b - a < 20 ? 0.5 : (b - hoch(R.welt(m[0], m[1]))) / (b - a));
    })();
    // the hard ground of today
    for (const b of [...(L.site.belag || []).filter(b => b !== L.terrasse && b.art !== 'platte').map(b => ({ P: b.P, art: b.art })), ...(L.site.wege || []).map(w => ({ L: w.L, b: w.b, art: 'weg' }))]) // prettier-ignore
      nimm({ id: 'bestand', art: 'bestand', was: b.art, name: b.art === 'parkplatz' ? 'Stellplatz' : b.art === 'hof' ? 'Hof' : 'Weg von heute', bestand: true, ...(b.L ? { linie: b.L, b: b.b || 1.2 } : null) }, b.P ? R.maske(b.P) : R.linie(b.L, b.b || 1.2, true), b.P && b.P.map(p => [p[0], p[1], 1])); // prettier-ignore

    // V65: only the garden is to be new (W.nurGarten): the side to the street and the passages beside the house stay as they are, nothing is drawn there
    if (W.nurGarten && L.vorn) {
      const Z = maske(k => L.innen[k] && !G[k] && !L.bau[k] && !L.wasser[k] && !art[k]);
      if (zaehl(Z)) nimm({ id: 'bleibt', art: 'bleibt', name: 'Bleibt, wie es ist', bestand: true, still: zaehl(Z) * R.q * R.q < 25, teile: R.umriss(Z, { tol: 0.6 * R.q, kanten: [] }).map(q => q.P) }, Z); // prettier-ignore
    }

    // V65: a slab whose hut has moved away (the garage of Falko's garden): a foundation that is there already, it bears a pergola with a long table (entwurf_pflanzung.js)
    const PL = (L.site.belag || []).find(b => b.art === 'platte'),
      platte = PL && nimm({ id: 'platte', art: 'platz', belag: 'platten', name: 'Pergola', platte: true, m: R.lok(...GBFORM.mitte(PL.P)), w: 4, d: 4 }, R.maske(PL.P), PL.P.map(p => [p[0], p[1], 1])); // prettier-ignore
    if (platte) {
      const h = Math.round(2 * mittel(L.abend, platte)) / 2;
      platte.grund = T('Die Betonplatte bleibt liegen und trägt eine Pergola mit einem langen Tisch, ein neues Fundament braucht es nicht.') + (h >= 1.5 ? ' ' + T('Abends scheint hier rund {h} Stunden die Sonne.', { h }) : ''); // prettier-ignore
    }

    // a terrace of today nobody can walk round a table on gets a strip more
    const zuTief = tb.v1 - tb.v0;
    // (not in an allotment, where every square metre of paving counts: two and a half have to do there)
    if (L.haus && L.terrasse && zuTief < (W.schreber ? 2.4 : 2.9) && tb.u1 - tb.u0 > 2.4) {
      const mehr = Math.min(3.4 - zuTief, t.laenge * 0.2),
        P = [[tb.u0, tb.v1 - 0.05], [tb.u1, tb.v1 - 0.05], [tb.u1, tb.v1 + mehr], [tb.u0, tb.v1 + mehr]]; // prettier-ignore
      if (
        mehr > 0.4 &&
        alleFrei(
          maske(k => L.innen[k] && !L.bau[k] && !L.wasser[k] && !L.stamm[k]),
          P
        )
      ) {
        nimm({ id: 'terrasse2', art: 'terrasse', name: 'Terrasse, verbreitert', drueber: true, grund: T('Heute ist sie {t} m tief.', { t: k1(zuTief) }) + ' ' + T('Mit {m} m mehr kommt man hinter den Stühlen vorbei.', { m: k1(mehr) }) }, R.maske(inWelt(P)), eckig(P)); // prettier-ignore
        tb.v1 += mehr;
      }
    }

    // the far bank of a brook (L.drueben): nobody plans what nobody gets to
    if (L.drueben) {
      const Te = R.teile(maske(k => L.drueben[k] && !art[k]));
      Te.m2.forEach((m2, i) => {
        const Y = maske(k => Te.nr[k] === i),
          U = m2 > 6 && umriss(Y, { tol: 1.4 * R.q, ecke: 400 });
        if (U) nimm({ id: 'drueben' + (i || ''), art: 'wiese', name: 'Am anderen Ufer', drueben: true, grund: T('Über den Bach führt kein Weg. Hier bleibt es wild, für Vögel und Libellen.') }, Y, U); // prettier-ignore
      });
      for (let k = 0; k < R.n; k++) if (L.drueben[k]) G[k] = 0;
      m2G = zaehl(G) * R.q * R.q;
    }
    // ---- a narrow garden in rooms one behind the other: hedges reach across, from one side and then from the other, a little more than half the width. So one never sees to its end,
    // and the way goes round them. K.kulissen: at most so many
    const kulissen = [],
      riegel = new Uint8Array(R.n); // where they stand: nothing goes through
    function quer() {
      const lang = t.laenge - tb.v1,
        n = Math.min(K.kulissen || 0, lang > 12.5 ? 2 : lang > 7.5 ? 1 : 0),
        TIEF = 1.5; // the strip of a hedge, with what grows at its foot
      for (let i = 0; i < n; i++) {
        const v = tb.v1 + lang * (n > 1 ? [0.4, 0.73][i] : 0.52) * (o.rand ? 0.94 + 0.06 * o.rand : 1);
        // the garden's width there
        let a = null,
          b = null;
        for (let u = -t.breite; u <= t.breite; u += R.q / 2) {
          const k = R.zelle(u, v);
          if (k < 0 || !G[k] || L.bau[k]) continue;
          if (a === null) a = u;
          b = u;
        }
        if (a === null || b - a < 4) continue;
        const breit = b - a + R.q,
          // (what stays open: a way, and planting on both sides of it)
          l = Math.min(breit * 0.6, breit - 2.1),
          seite = (i % 2 ? -1 : 1) * spiegel,
          [von, bis] = seite > 0 ? [a - R.q / 2, a - R.q / 2 + l] : [b + R.q / 2 - l, b + R.q / 2],
          S = maske(k => {
            const [x, y] = R.ort(k);
            return L.innen[k] && x >= von && x <= bis && Math.abs(y - v) <= TIEF / 2;
          });
        // (not where a tree, a way or a wall of today is)
        let im = 0,
          z = 0;
        for (let k = 0; k < R.n; k++)
          if (S[k]) {
            z++;
            if (!L.frei[k] || art[k] || L.stamm[k]) im++;
          }
        if (!z || im / z > 0.12) continue;
        for (let k = 0; k < R.n; k++) {
          if (!S[k]) continue;
          frei[k] = 0;
          if (Math.abs(R.ort(k)[1] - v) <= 0.35) riegel[k] = 1;
        }
        kulissen.push({ v, von, bis, seite });
      }
    }
    if (K.kulissen && !gezeichnet && !nurVorn) quer();
    // the hedge along the border goes all round: what somebody sits, plays or grows something on keeps off its line (o.hecke: so many metres from the border), or there is a gap and one looks at
    // the neighbours. Not in the front garden, where it is low and has its own line
    const anHecke = o.hecke && !gezeichnet && !nurVorn && !ENTPFLANZ.ohneRing(L, K, kulissen.length) ? maske(k => G[k] && L.gebiet[k] !== L.vorn && L.dG[k] < o.hecke) : null; // prettier-ignore
    let amRand = false;
    const offen = k => G[k] && frei[k] && (amRand || !anHecke || !anHecke[k]);
    // … and what finds no room that way lies close to the border: there a wall or a screen stands in the place of the hedge (entwurf_pflanzung.js schliesse)
    function erstInnen(suche) {
      let f = suche();
      if (!f && anHecke && !amRand) {
        amRand = true;
        f = suche();
        amRand = false;
      }
      return f;
    }

    // what somebody wants to keep free (a drain, a cable, room for a tent): low grass, and nothing comes near
    (L.frei0 || []).forEach((m, i) => {
      const P = inWelt(ENTFORM.rund(m, 2.2, 14)),
        f = nimm({ id: 'frei' + i, art: 'rasen', name: 'Bleibt frei', m, r: 2.2, frei: true, grund: T('Hier wird nichts gebaut und nichts gepflanzt, was höher ist als eine Hand.') }, R.maske(P), P); // prettier-ignore
      if (f.m2 < 1) flaechen.pop();
    });
    // V65: … nor before a gate that has moved (site.vorTor: gbau/gb_umzug.js)
    (L.site.vorTor || []).forEach((v, i) => {
      const f = nimm({ id: 'tor' + i, art: 'rasen', name: 'Vor der Garage', m: R.lok(...v.m), tor: true, frei: true, still: true, grund: T('Hier bleibt es offen: Mit Schubkarre und Rasenmäher kommt man gut hinein.') }, R.maske(v.P), v.P.map(p => [p[0], p[1], 1])); // prettier-ignore
      if (f.m2 < 1) flaechen.pop();
    });

    // ---------------- 1b a large plot has parts (entwurf_bereiche.js): what one tends every day stays with the house, the rest is shared out before the first room is set ----------------
    // (a garden about water has its pond before the terrace: no puddle at the house, and no real one far out where nobody sees it. On a slope water lies where the ground lets it)
    // (both for the gardens of the planner: one that has not asked for it keeps its places where they were)
    const planer = !!(L.site.formen || L.site.ring),
      // (a pond that is there already is the pond of this garden, whatever it is about: entwurf_teich.js)
      alt = planer && !nurVorn && !gezeichnet ? ENTTEICH.finde(L, G) : null,
      ohneTeich = planer ? !alt : !(L.site.reserve || []).length,
      amWasser = planer && (ENTBEREICH.THEMA[K.id] || {}).teich >= 1 && !!W.wasser && !W.kinder && !nurVorn && !gezeichnet && m2G > 380 && ohneTeich && !((L.typ.hang || 0) > 0.05) && !(W.bereiche || {}).teich && !(W.ecken || []).some(e => e.id === 'teich' && e.m); // prettier-ignore
    let weiher = null;
    const VG = L.gebiet.map(g => (g && g === L.vorn ? 1 : 0)), // the front garden
      ganzM2 = m2G + (L.vorn && L.m2[L.vorn] > 500 ? L.m2[L.vorn] - 350 : 0),
      teilung = o.bereiche !== false && ganzM2 > ENTBEREICH.ab ? yield* aufteilen() : null;
    function* aufteilen() {
      const q2 = R.q * R.q,
        // (without a house it is the garden round the main place: smaller, and on all its sides)
        soll = ENTBEREICH.hausgarten(ganzM2) * (L.haus ? 1 : 0.72) + (amWasser ? 110 : 0),
        // a box before the house, as wide as it is deep and a third more. A strip beside it that is too narrow for anything belongs to it
        frei = (() => {
          const m = L.haus ? tb.v0 + Math.sqrt(soll / 1.35) * 0.55 : (tb.v0 + tb.v1) / 2,
            weg = s => {
              let u = (tb.u0 + tb.u1) / 2;
              for (;;) {
                const k = R.zelle(u + s * R.q, m);
                if (k < 0 || !L.innen[k] || L.bau[k]) return u;
                u += s * R.q;
              }
            };
          return [weg(-1), weg(1)];
        })(),
        halb = Math.sqrt(soll * 1.35) / 2,
        u0 = (u => (u - frei[0] < 9 ? frei[0] : u))((tb.u0 + tb.u1) / 2 - halb),
        u1 = (u => (frei[1] - u < 9 ? frei[1] : u))((tb.u0 + tb.u1) / 2 + halb),
        uc = (u0 + u1) / 2,
        breite = u1 - u0,
        // (where the level ground before the house ends at a slope the house garden ends there, too)
        kante = (() => {
          const H = L.relief;
          if (!H || !L.haus) return 1e9;
          const Z = [];
          for (let v = tb.v0 + 0.5; v < tb.v0 + 40; v += 1) {
            let [x, n] = [0, 0];
            for (let u = u0 + 1; u < u1; u += 1.5) {
              const k = R.zelle(u, v);
              if (k >= 0 && G[k]) [x, n] = [x + H.steil[k], n + 1];
            }
            Z.push(n > 2 ? x / n : null);
          }
          const m = (a, b) =>
            (A => A.reduce((p, q) => p + q, 0) / (A.length || 1))(Z.slice(a, b).filter(x => x !== null));
          for (let i = 8; i < Z.length - 5; i++) if (m(i, i + 5) > 0.17 && m(i, i + 5) > 1.9 * m(0, i)) return i;
          return 1e9;
        })(),
        tiefe = Math.min(Math.max(13, soll / breite), Math.max(8, kante)),
        soll1 = Math.min(soll, breite * tiefe),
        s2 = Math.SQRT1_2,
        // how far out a place is, in the language of the idea: the box, a corner turned by 45 degrees, or a round
        fern = k => {
          const [u, v] = R.ort(k),
            du = u - uc,
            dv = L.haus ? Math.max(0, v - tb.v0) : v > tb.v1 ? 1.3 * (v - tb.v1) + 1 : 3.4 * Math.max(0, tb.v0 - v);
          return form === 'diagonal'
            ? Math.max(du * s2 + dv * s2, -du * s2 + dv * s2) / (breite * 0.62)
            : form === 'gerade' || form === 'achse'
              ? Math.abs(du) > breite / 2
                ? 99
                : dv / tiefe
              : Math.hypot(du / (breite * 0.62), dv / (tiefe * 1.12));
        },
        // (beside the house only what lies at its walls)
        E = maske(k => G[k] && !L.wasser[k] && (L.gebiet[k] === 1 || L.dH[k] < 6)),
        nah = (() => {
          const S = [];
          for (let k = 0; k < R.n; k++) if (E[k] && fern(k) < 99) S.push(fern(k));
          S.sort((a, b) => a - b);
          return S.length ? S[Math.min(S.length - 1, Math.round(soll1 / q2))] : 0;
        })(),
        H0 = maske(k => E[k] && fern(k) <= nah),
        Te = R.teile(maske(k => H0[k] || art[k] === ter.nr)),
        // (what hangs together with the terrace)
        zahl = new Map();
      for (let k = 0; k < R.n; k++) if (art[k] === ter.nr && Te.nr[k] >= 0) zahl.set(Te.nr[k], (zahl.get(Te.nr[k]) || 0) + 1); // prettier-ignore
      const t0 = [...zahl].sort((a, b) => b[1] - a[1])[0],
        H = maske(k => H0[k] && t0 && Te.nr[k] === t0[0]);
      if (!t0) return null;
      // the front garden: before the door, and beside the way in
      if (L.vorn && L.m2[L.vorn] > 500) {
        const g = L.gate ? R.lok(...L.gate) : null,
          e = L.eingang ? R.lok(L.eingang.x, L.eingang.y) : null,
          d = L.m2[L.vorn] > 900 ? 9 : 11;
        for (let k = 0; k < R.n; k++) if (VG[k] && L.dH[k] > d && !(g && e && ENTFORM.segD(...R.ort(k), g, e) < 4)) VG[k] = 0; // prettier-ignore
      }
      // (a yard of today stays a yard: nobody shares out paved ground. A way of today is no obstacle, a part lies on both its sides)
      const hofHeute = maske(k => art[k] && flaechen[art[k] - 1].art === 'bestand'),
        gepflastert = hofHeute.some(x => x) ? ENTFORM.weich(L, hofHeute, 2) : hofHeute;
      const land = maske(k => L.innen[k] && !L.bau[k] && !L.wasser[k] && !H[k] && !gepflastert[k] && !(L.drueben && L.drueben[k]) && ((G[k] && L.gebiet[k] !== L.vorn) || (L.gebiet[k] === L.vorn && !VG[k]))); // prettier-ignore
      // (what is left between house garden and border and too narrow for a room of its own goes to the house)
      {
        const W0 = ENTFORM.weich(L, land, 4.2),
          S = R.teile(maske(k => land[k] && !W0[k])),
          an = new Set();
        for (let k = 0; k < R.n; k++) if (S.nr[k] >= 0 && [k - 1, k + 1, k - R.nu, k + R.nu].some(l => H[l])) an.add(S.nr[k]); // prettier-ignore
        for (let k = 0; k < R.n; k++) if (S.nr[k] >= 0 && an.has(S.nr[k])) [land[k], H[k]] = [0, 1];
      }
      const m2 = zaehl(land) * q2;
      if (m2 < 500) return null;
      weiher = amWasser && weiherOrt(H, 5.4);
      // (the pond of today lies in the house garden, or a part of the land is laid out round it)
      if (alt) {
        const d = R.weite(alt.Z),
          um = M => zaehl(maske(k => M[k] && !alt.Z[k] && d[k] < 1.6));
        alt.fern = um(land) > um(H);
      }
      const teich = weiher || (alt && (!alt.fern || alt.becken)) ? false : alt ? true : undefined;
      // (one pond is enough; and open water and a meadow for small children want a fence between them: here only where somebody asked for it)
      const Z = ENTBEREICH.programm(L, K, teich !== undefined ? { ...W, bereiche: { ...(!W.fest.spiel && { spiel: false }), ...W.bereiche, teich } } : W, m2, o.bereiche && o.bereiche.map(z => ({ ...z, ort: z.ort && R.lok(...z.ort), fest: z.fest && R.maske(z.fest) })), land), // prettier-ignore
        // the edges of the house garden go on through the land
        kanten = form === 'gerade' || form === 'achse' ? [{ x: 0, d: u0 }, { x: 0, d: u1 }, { x: 1, d: tb.v0 + nah * tiefe }] : []; // prettier-ignore
      // (the part that is there for the pond of today lies round it, and is wide enough to walk there)
      const um = teich && !o.bereiche && Z.find(z => z.art === 'teich');
      if (um)
        Object.assign(um, {
          ort: alt.m.slice(),
          m2: Math.max(um.m2 || 0, Math.round(Math.PI * (10 * alt.r + 25)), 260),
        });
      // (the part its main corner belongs into)
      const mitHaupt = (ENTBEREICH.ECKEN[((K.ecken || [])[0] || [])[0]] || []).find(a => Z.some(z => z.art === a));
      const T0 = yield* ENTBEREICH.schritte(L, { land, m2, dT, tm, sicht, tief: tieferPunkt, form, zonen: Z, haupt: mitHaupt, kanten, spiegel: o.spiegel, saat: o.saat || 0 }); // prettier-ignore
      // (whichever part has come to lie round the pond of today is the one that is there for it: the two change places)
      if (um) {
        const d = R.weite(alt.Z),
          n = T0.zonen.map(z => zaehl(maske(k => z.Z[k] && d[k] < 1.6))),
          [i, j] = [n.indexOf(Math.max(...n)), T0.zonen.findIndex(z => z.art === 'teich')],
          [a, b] = [T0.zonen[i], T0.zonen[j]],
          nimmt = (z, { nr, Z, m, m2 }) => ({ ...z, nr, Z, m, m2 });
        if (j >= 0 && i !== j) [T0.zonen[i], T0.zonen[j]] = [nimmt(b, a), nimmt(a, b)];
      }
      G.set(H);
      m2G = zaehl(G) * q2;
      tief = weiteste();
      return { ...T0, H, land, m2 };
    }
    if (amWasser && !teilung) weiher = weiherOrt(G, clamp(0.165 * Math.sqrt(m2G), 3, 5.4));
    // where the pond lies that a garden is about: before the terrace and a little to one side, so that the lawn goes past it, in the sun, and nothing drops its leaves into it
    function weiherOrt(H, rMax) {
      const d = R.weite(maske(k => !H[k] || !offen(k) || art[k] || L.krone[k])),
        zurT = R.weite(maske(k => art[k] === ter.nr)),
        uc = (tb.u0 + tb.u1) / 2,
        // (in a smaller garden it lies nearer to everything)
        g = clamp((rMax - 3) / 2.4, 0, 1),
        // (a brook has the first ten metres beside it for itself)
        B = ((L.site.bach || {}).line || []).map(p => R.lok(p[0], p[1])),
        zumBach = m => (B.length > 1 ? Math.min(...B.slice(1).map((c, i) => ENTFORM.segD(m[0], m[1], B[i], c))) - (L.site.bach.w || 1) / 2 - 10 : 99); // prettier-ignore
      let best = null;
      for (let k = 0; k < R.n; k += 3) {
        const m = R.ort(k),
          r = Math.min(
            rMax,
            d[k] - 0.8 - 0.4 * g,
            L.dG[k] - 2 - g,
            L.dH[k] - 2.5 - 2 * g,
            zurT[k] - 1.6 - 0.8 * g,
            zumBach(m)
          );
        if (r < Math.max(2.9, 0.7 * rMax) || !feld(sicht, ...m) || (L.haus && m[1] < tb.v1 + 0.6 * r)) continue;
        const x = (r / rMax) ** 1.5 * glocke(zurT[k] - r, 3.2, 3.5) * (0.5 + 0.5 * glocke(Math.abs(m[0] - uc), r + 1.5, 4)) * (0.6 + 0.4 * glocke(mittel(L.sonne, { m, r }), 8.5, 4)) * (spiegel * (m[0] - uc) < 0 ? 0.85 : 1) * (1 + (L.nass ? 0.6 * mittel(L.nass, { m, r }) : 0)); // prettier-ignore
        if (!best || x > best.x) best = { x, m, r };
      }
      return best;
    }

    // ---------------- 2 the rooms ----------------
    const dNass = R.weite(L.wasser),
      // (whoever has a door of today walks out of it: no pond, no shed and no fire right before it)
      vorTuer = maske(k => L.tueren.some(d => weit(d.m, R.ort(k)) < 1.3)),
      erlaubt = (r, abst, dh = 1, nass = 0.7) => {
        const zu = besetzt(abst);
        return maske(k => offen(k) && !zu[k] && !vorTuer[k] && L.dG[k] >= r && L.dH[k] >= dh && dNass[k] >= nass);
      };
    const achse = q => clamp(1 - Math.abs(q.m[0] - 0) / Math.max(4, t.breite * 0.5), 0, 1),
      seite = q => clamp(0.5 + (spiegel * q.m[0]) / Math.max(6, t.breite), 0, 1); // which side it leans to in this variation
    if (platte) raum.platte = platte;
    // (the roots of the trees that stay reach a metre and a half further than their crowns, DIN 18920: nothing is cut or filled there. How far each cell is from them)
    const wurzel = L.relief ? R.weite(L.krone).map(v => v - 1.5) : null;
    // the open middle: lawn or meadow, joined to the terrace
    function mitte() {
      if (!K.mitte) return null;
      // (lawn is the most work of all: who has little time gets less of it, and more meadow)
      const soll = clamp(
          m2G * (K.mitte.anteil || 0.32) * (o.mitte || 1) * (W.pflege < 2 && K.mitte.art !== 'wiese' ? 0.62 : 1) * (teilung ? 1.25 : 1), // prettier-ignore
          12,
          W.schreber ? Math.max(14, m2G * 0.15) : (K.mitte.max || 280) * (teilung ? 1.4 : 1)
        ),
        ohneT = besetzt(0.05),
        E = maske(k => offen(k) && !ohneT[k] && L.dG[k] >= rand && (L.dH[k] >= 1.2 || art[k])),
        // (where the garden is long, something has to lie behind it: a room one walks to)
        hinten = q =>
          t.tief || t.schmal ? clamp((t.laenge - (q.m[1] + q.d / 2)) / Math.min(5, t.laenge * 0.33), 0.35, 1) : 1,
        an = q => {
          // how it meets the terrace: at its edge best
          const gap = Math.max(0, Math.max(tb.v1 - (q.m[1] + q.d / 2), q.m[1] - q.d / 2 - tb.v1), Math.max(tb.u0 - (q.m[0] + q.w / 2), q.m[0] - q.w / 2 - tb.u1)); // prettier-ignore
          return Math.exp(-gap / 2);
        };
      // (on a slope lawn costs walls and earth: only where the garden is about lawn it lies on steps, else the slope stays a meadow. Where it falls more than a metre in three a step is
      // so narrow and its wall so high that no stair fits before it)
      const steil = amHang(E, soll);
      if (steil && K.hang && ENTHANG.fall(L, E, dT, soll) < 0.35) return hangRasen(E, soll);
      const f = { id: 'mitte', art: steil ? 'wiese' : K.mitte.art || 'rasen', name: steil ? 'Hangwiese' : K.mitte.name || 'Rasen', ...(K.mitte.belag ? { belag: K.mitte.belag } : null) }; // prettier-ignore
      // (the reasons that name square metres are spoken at the end: a way or a bed may still take some of them)
      const warum = f => f.art === 'platz' ? T('Die offene Mitte ohne Rasen, {m2} m²: Hier wird nichts gemäht, und Stühle stehen überall gerade.', { m2: Math.round(f.m2) }) : T('Die offene Mitte, {m2} m² in einer klaren Form.', { m2: Math.round(f.m2) }) + ' ' + T('Sie schließt an die Terrasse an, das Krumme am Rand nimmt die Bepflanzung auf.'); // prettier-ignore
      if (form === 'diagonal' && t.breite < 9.5) {
        const lage = k => {
            const [u, v] = R.ort(k);
            return v + spiegel * u * 0.85;
          },
          a = tb.v1 + 0.3 - Math.abs(tb.u1 - tb.u0) * 0.2,
          S = [];
        for (let k = 0; k < R.n; k++) if (E[k] && R.ort(k)[1] > tb.v1 + 0.2 && lage(k) > a) S.push(lage(k));
        S.sort((x, y) => x - y);
        if (S.length * R.q * R.q < 8) return null;
        const e = Math.min(S[Math.min(S.length - 1, Math.round(soll / (R.q * R.q)))], t.laenge - 3.6),
          Z = groesstes(maske(k => E[k] && R.ort(k)[1] > tb.v1 + 0.2 && lage(k) > a && lage(k) <= e));
        f.grund = f => T('Schräge Linien von Seite zu Seite: {m2} m², die breiter wirken, als sie sind.', { m2: Math.round(f.m2) }); // prettier-ignore
        nimm(f, Z);
        f.P = umriss(Z, { alleEcken: true, tol: 1.5 * R.q });
      } else if (form === 'gerade' || form === 'diagonal') {
        const w = form === 'diagonal' ? 45 : 0,
          g = ENTFORM.kacheln(L, E, w, w ? mod * Math.SQRT1_2 * (mod > 0.8 ? 1 : 2) : mod),
          s = Math.sqrt(soll),
          wert = q => {
            const a = Math.max(q.w, q.d) / Math.min(q.w, q.d);
            return Math.min(1, q.m2 / soll) ** 0.9 * Math.min(1, (t.flach ? 2.1 : 1.65) / a) * an(w ? { m: q.m, w: q.w * 1.2, d: q.d * 1.2 } : q) * (0.75 + 0.25 * achse(q)) * hinten(q); // prettier-ignore
          },
          q = ENTFORM.rechteck(g, {
            w: [2.2, s * 1.9],
            d: [2.2, s * 1.9],
            m2: [Math.min(9, soll * 0.4), soll * 1.12],
            hoch: (w, d, f) =>
              Math.min(1, f / soll) ** 0.9 * Math.min(1, (t.flach ? 2.1 : 1.65) / (Math.max(w, d) / Math.min(w, d))),
            wert,
          });
        if (!q) return null;
        // (paving meets paving: no strip of soil between the terrace and the court)
        const v0 = q.m[1] - q.d / 2,
          luecke = v0 - tb.v1;
        if (K.mitte.art === 'platz' && !w && luecke > 0.01 && luecke < 1.1) {
          const [a, b] = [Math.max(q.m[0] - q.w / 2, tb.u0), Math.min(q.m[0] + q.w / 2, tb.u1)];
          if (
            b - a > 1 &&
            alleFrei(
              maske(k => G[k] && frei[k] && !art[k]),
              [
                [a, tb.v1 + 0.02],
                [b, tb.v1 + 0.02],
                [b, v0],
                [a, v0],
              ]
            )
          ) {
            // prettier-ignore
            q.P = q.P.map(p => (Math.abs(p[1] - v0) < 0.02 ? [p[0], tb.v1, ...p.slice(2)] : p));
            q.d += luecke;
            q.m = [q.m[0], q.m[1] - luecke / 2];
          }
        }
        // a second one, set off against the first: the lawn gets a corner to go round
        let P = q.P;
        const Z = R.maske(inWelt(q.P)),
          q2 =
            q.m2 < soll * 0.8 || form === 'diagonal'
              ? ENTFORM.rechteck(g, {
                  w: [1.8, s * 1.6],
                  d: [1.8, s * 1.6],
                  m2: [q.m2 * 0.35, Math.max(q.m2 * 0.9, soll * 0.7)],
                  wert: p => {
                    const di = Math.min(p.i1, q.i1) - Math.max(p.i0, q.i0),
                      dj = Math.min(p.j1, q.j1) - Math.max(p.j0, q.j0),
                      neu = p.m2 - Math.max(0, di) * Math.max(0, dj) * g.mod * g.mod;
                    return di > 0 && dj > 0 && neu > 0.3 * p.m2 && neu + q.m2 < soll * 1.35 ? neu * (0.6 + 0.4 * seite(p)) : 0; // prettier-ignore
                  },
                })
              : null;
        if (q2) {
          const Z2 = R.maske(inWelt(q2.P));
          for (let k = 0; k < R.n; k++) if (Z2[k]) Z[k] = 1;
          P = null;
        }
        f.grund = warum;
        nimm(f, Z, P && eckig(P));
        if (!P) f.P = umriss(Z, { kanten: [...kantenVon(eckig(q.P)), ...kantenVon(eckig(q2.P))], alleEcken: true });
      } else if (form === 'kreis') {
        const d = R.weite(maske(k => !E[k])),
          rMax = Math.sqrt((soll * 0.72) / Math.PI),
          c = ENTFORM.kreis(L, d, { r: [1.5, rMax], wert: q => (q.r / rMax) ** 1.4 * an({ m: q.m, w: 2 * q.r, d: 2 * q.r }) * (0.7 + 0.3 * achse(q)) * hinten({ m: q.m, d: 2 * q.r }) }); // prettier-ignore
        if (!c) return null;
        const c2 = ENTFORM.kreis(L, d, {
            r: [Math.max(1.4, c.r * 0.5), c.r * 0.86],
            wert: q => {
              const e = weit(q.m, c.m);
              return e > c.r + q.r * 0.25 && e < c.r + q.r * 0.72 ? q.r * (q.m[1] > c.m[1] - 1 ? 1 : 0.6) * (0.65 + 0.35 * seite(q)) : 0; // prettier-ignore
            },
          }),
          C = [c, ...(c2 ? [c2] : [])].map(q => [...R.welt(...q.m), q.r]),
          Z = maske(k => {
            const p = R.ort(k);
            return weit(p, c.m) <= c.r || (c2 && weit(p, c2.m) <= c2.r);
          });
        f.kreise = C;
        const zwei = c2 && zweiKreise(c, c2);
        f.grund = c2 ? f => T('Zwei Kreise, die ineinander greifen, zusammen {m2} m².', { m2: Math.round(f.m2) }) + ' ' + T('Sie lenken den Blick von der Grenze ab.') : warum; // prettier-ignore
        nimm(f, Z);
        f.P = inWelt(zwei || ENTFORM.rund(c.m, c.r, 20));
      } else {
        // flowing: the ground itself without its corners, as far from the terrace as it needs to be, with bays of planting on alternate sides
        const wo = [];
        for (let s = 1; s < 4; s++) wo.push({ v: tb.v1 + (tief * s) / 3.4, u: (s % 2 ? 1 : -1) * spiegel });
        const bucht = (u, v) => {
            let b = 0;
            for (const x of wo) b += Math.max(0, Math.sign(u - tm[0]) * x.u) * glocke(v, x.v, 2.2);
            return b * Math.min(2.4, t.breite * 0.13);
          },
          E2 = maske(k => {
            if (!E[k]) return false;
            const [u, v] = R.ort(k);
            return L.dG[k] >= rand + bucht(u, v);
          }),
          rr = clamp(Math.min(t.breite, t.laenge) * 0.17, 1.2, 4.5);
        let Z = null;
        // (a small one in a wide garden lies so near to the terrace that nothing of it is as broad as the curves one would like there: then they are tighter, or there would be no open middle at all)
        for (let r = rr; r >= 1.2 && (!Z || zaehl(Z) * R.q * R.q < 9); r *= 0.75)
          for (let grenze = tief; grenze > 2; grenze *= 0.88) {
            Z = groesstes(ENTFORM.weich(L, maske(k => E2[k] && dT[k] < grenze), r)); // prettier-ignore
            if (zaehl(Z) * R.q * R.q <= soll * 1.1) break;
          }
        if (!Z || zaehl(Z) * R.q * R.q < 9) return null;
        f.grund = f => T('Eine Fläche ohne Ecken, {m2} m².', { m2: Math.round(f.m2) }) + ' ' + T('Buchten mit hohen Pflanzen schieben sich von den Seiten hinein, darum sieht man nie alles auf einmal.'); // prettier-ignore
        nimm(f, Z);
        f.P = umriss(Z, { tol: 1.6 * R.q, ecke: 400 });
      }
      return (raum.mitte = f);
    }
    // is it so steep there that a lawn needs steps? (a meadow does not: it is mown twice a year, on foot)
    function amHang(E, soll) {
      return !!L.relief && (K.mitte ? K.mitte.art || 'rasen' : '') === 'rasen' && ENTHANG.steil(L, E, dT, soll) > 0.5;
    }
    function hangRasen(E, soll) {
      const eckigF = form !== 'kreis' && form !== 'fluss',
        halt = ENTHANG.halt(L, E, dT, soll),
        // (a terrace that stands on a wall itself: a planted strip lies before it, or the two walls become a single high one)
        front = Math.max(0, R.zelle((tb.u0 + tb.u1) / 2, tb.v1)),
        vor = Math.abs(zTer - L.relief.z[front]) > 0.7 ? 1.7 * halt.luft : halt.luft,
        // (one has to get past between it and the house, and where the way runs nothing is dug away)
        S = ENTHANG.stufen(L, maske(k => E[k] && L.dH[k] >= 1.9 && wurzel[k] > 0), { soll, m: tm, dT, eckig: eckigF, mod, n: K.hang + (m2G > 900 ? 1 : 0), luft: halt.luft, vor }), // prettier-ignore
        prozent = Math.round(100 * ENTHANG.fall(L, E, dT, soll));
      S.forEach((q, i) => {
        const f = { id: i ? 'stufe' + (i + 1) : 'mitte', art: 'rasen', name: i ? (q.z > S[0].z ? 'Obere Rasenterrasse' : 'Untere Rasenterrasse') : 'Rasenterrasse', m: q.m, eben: halt.art, hub: q.hub, hoehe: q.z }; // prettier-ignore
        nimm(f, q.Z, q.P && eckig(q.P));
        if (!q.P) f.P = umriss(q.Z, { tol: 1.4 * R.q, ecke: 400 });
        const mauer = Math.ceil(Math.max(30, q.hub * 50 + 15) / 10) * 10;
        f.grund = i
          ? f => T('Noch eine ebene Stufe, {m2} m², dazwischen bleibt eine bepflanzte Böschung.', { m2: Math.round(f.m2) }) // prettier-ignore
          : f =>
              T('Hier fällt das Land um {p} Prozent. Darum liegt der Rasen eben auf einer Stufe entlang des Hangs, {m2} m² groß.', { p: prozent, m2: Math.round(f.m2) }) + ' ' + // prettier-ignore
              (halt.art === 'mauer' ? T('Trockenmauern halten sie, höchstens {h} cm hoch.', { h: mauer }) : T('Bepflanzte Böschungen halten sie, nur wo es eng ist, steht eine niedrige Trockenmauer.')); // prettier-ignore
        raum[f.id] = f;
      });
      return raum.mitte || null;
    }
    // the outline round two circles that overlap: two arcs and the two corners where they meet
    function zweiKreise(a, b) {
      const d = weit(a.m, b.m),
        x = (d * d + a.r * a.r - b.r * b.r) / (2 * d),
        h2 = a.r * a.r - x * x;
      if (h2 <= 0) return null;
      const w = Math.atan2(b.m[1] - a.m[1], b.m[0] - a.m[0]),
        wa = Math.acos(x / a.r),
        wb = Math.acos((d - x) / b.r),
        bogen = (c, von, bis) => {
          const n = Math.max(6, Math.round(((bis - von) * c.r) / 1.6)),
            P = [];
          for (let i = 0; i <= n; i++) {
            const t = von + ((bis - von) * i) / n;
            P.push([c.m[0] + c.r * Math.cos(t), c.m[1] + c.r * Math.sin(t), ...(i === 0 || i === n ? [1] : [])]);
          }
          return P;
        };
      return [...bogen(a, w + wa, w + 2 * Math.PI - wa), ...bogen(b, w + Math.PI + wb, w + 3 * Math.PI - wb).slice(1, -1)]; // prettier-ignore
    }
    // the biggest connected piece (the one nearest the terrace where two are alike)
    function groesstes(m) {
      const T = R.teile(m);
      let b = -1;
      T.m2.forEach((v, i) => {
        if (b < 0 || v > T.m2[b]) b = i;
      });
      return maske(k => T.nr[k] === b && b >= 0);
    }
    function umriss(Z, q = {}) {
      const U = R.umriss(Z, { ...q, kanten: [...(q.kanten || []), ...L.altKanten] }).sort(
        (a, b) => GBFORM.inhalt(b.P) - GBFORM.inhalt(a.P)
      )[0];
      if (!U) return null;
      if (q.alleEcken) return U.P.map(p => [p[0], p[1], 1]);
      // (a soft outline runs straight where it meets a way of today, it would bulge over it otherwise)
      return drinnen(
        U.P.map(p =>
          p[2] || !L.altKanten.some(k => ENTFORM.segD(p[0], p[1], k[0], k[1]) < 0.05) ? p : [p[0], p[1], 1]
        )
      );
    }
    // (a soft line that swings over the border or into a wall between two points runs straight there)
    function drinnen(P) {
      const bd = L.site.boundary,
        haeuser = (L.site.buildings || []).map(b => b.foot),
        G0 = GBFORM.randVon(bd),
        weitRaus = (x, y) =>
          (!G0.drin(x, y) && G0.nah(x, y, 99) > 0.2) || haeuser.some(h => GBFORM.abstand(h, x, y) > 0.2);
      for (let r = 0; r < 4; r++) {
        const n = P.length,
          raus = new Set();
        for (let i = 0; i < n; i++) {
          if (P[i][2] && P[(i + 1) % n][2]) continue;
          const S = GBFORM.kurve([P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]], false, 0.6);
          if (S.some(p => weitRaus(p[0], p[1]))) raus.add(i).add((i + 1) % n);
        }
        if (!raus.size) break;
        P = P.map((p, i) => (raus.has(i) ? [p[0], p[1], 1] : p));
      }
      return P;
    }
    // … with what lies in the middle of it, and along the border and the walls exactly as those run
    function umrisse(Z, q = {}) {
      const bd = L.site.boundary,
        haeuser = (L.site.buildings || []).map(b => b.foot),
        kant = [bd, ...haeuser].flatMap(kantenVon),
        U = R.umriss(Z, { fang: 1.7 * R.q, ...q, kanten: [...(q.kanten || []), ...L.altKanten, ...kant] }).sort((a, b) => GBFORM.inhalt(b.P) - GBFORM.inhalt(a.P))[0]; // prettier-ignore
      if (!U) return null;
      if (q.alleEcken) return { P: U.P.map(p => [p[0], p[1], 1]), loecher: U.loecher };
      return {
        P: drinnen(
          U.P.map(p => (p[2] || kant.some(k => ENTFORM.segD(p[0], p[1], k[0], k[1]) < 0.06) ? [p[0], p[1], 1] : p))
        ),
        loecher: U.loecher,
      };
    }
    const kantenVon = P => P.map((p, i) => [p, P[(i + 1) % P.length]]);

    // the axis: a straight way from the door to an end one looks at, everything mirrored on it
    function achsenGarten() {
      const E = maske(k => G[k] && frei[k] && !art[k] && L.dG[k] >= Math.min(rand, 1.6) && !(bachL && zumBach(R.ort(k)) < streifen)), // prettier-ignore
        g = ENTFORM.kacheln(L, E, 0, mod / 2),
        u = L.terrasse || L.haus ? clamp(Math.round(tm[0] / (mod / 2)) * (mod / 2), -3, 3) : 0;
      // how wide and how long the mirrored part can be: the biggest box of free ground with the axis in its middle
      const q = ENTFORM.rechteck(g, {
        w: [4, 15],
        d: [4.5, 20],
        wert: p => (Math.abs(p.m[0] - u) < mod * 0.3 && p.m[1] - p.d / 2 < tb.v1 + 1.6 && p.m[1] - p.d / 2 > tb.v1 - 0.6 ? Math.min(p.m2, K.mitte.max || 170) * Math.min(1, 2.2 / (Math.max(p.w, p.d) / Math.min(p.w, p.d))) : 0), // prettier-ignore
      });
      if (!q) return false;
      const m = q.m[0],
        a = q.m[1] - q.d / 2,
        ende = q.d > 8 ? 3 : q.d > 6 ? 2.4 : 0,
        e = q.m[1] + q.d / 2 - ende,
        b = q.w / 2,
        weg = q.w > 7 ? 1.4 : 1.1,
        kreuz = a + (e - a) * 0.58,
        rr = clamp(q.w * 0.17, 1.1, 2.1);
      nimm({ id: 'rondell', art: 'platz', name: 'Rondell', r: rr, m: [m, kreuz], klein: true, grund: T('Wo sich die Wege kreuzen, wird der Garten rund: Platz für eine Schale, eine Sonnenuhr oder einen kleinen Baum.') }, R.maske(inWelt(ENTFORM.rund([m, kreuz], rr))), inWelt(ENTFORM.rund([m, kreuz], rr, 14))); // prettier-ignore
      legWeg('haupt', [[m, tb.v1 - 0.1], [m, e]], breiter(weg), 'Weg in der Achse'); // prettier-ignore
      legWeg('neben', [[m - b, kreuz], [m + b, kreuz]], breiter(1), 'Querweg'); // prettier-ignore
      for (const [x, v0, v1] of [
        [-1, a, kreuz],
        [1, a, kreuz],
        [-1, kreuz, e],
        [1, kreuz, e],
      ]) {
        // prettier-ignore
        const i = weg / 2 + 0.05,
          P = [[m + x * i, v0 + (v0 === a ? 0 : 0.5)], [m + x * b, v0 + (v0 === a ? 0 : 0.5)], [m + x * b, v1 - (v1 === e ? 0 : 0.5)], [m + x * i, v1 - (v1 === e ? 0 : 0.5)]], // prettier-ignore
          f = v0 === a ? { id: 'mitte', art: K.mitte.art || 'rasen', name: 'Rasen' } : { id: 'parterre', art: 'beet', name: 'Beet mit Einfassung', buchs: true }; // prettier-ignore
        f.grund =
          v0 === a
            ? T('Links und rechts der Achse gleich: Ruhe am Haus.')
            : T('Die Beete stehen sich gegenüber und tragen dieselben Pflanzen.');
        nimm(f, R.maske(inWelt(P)), eckig(P));
        if (!raum.mitte && v0 === a) raum.mitte = f;
      }
      // the end of the axis: the seat one sees from the door
      const E2 = maske(k => G[k] && frei[k] && (!art[k] || flaechen[art[k] - 1].art === 'weg') && L.dG[k] >= 0.9 && L.dH[k] > 1),
        dd = [3.6, 3, 2.4, 2].find(d => alleFrei(E2, [[m - d / 2, e], [m + d / 2, e], [m + d / 2, e + d], [m - d / 2, e + d]])); // prettier-ignore
      if (dd) {
        const P = [[m - dd / 2, e], [m + dd / 2, e], [m + dd / 2, e + dd], [m - dd / 2, e + dd]]; // prettier-ignore
        raum.ziel = nimm({ id: 'ziel', art: 'platz', name: 'Sitzplatz am Ende der Achse', m: [m, e + dd / 2], w: dd, d: dd, drueber: true, grund: T('Der Blick aus der Tür läuft bis hierher. Eine Bank vor einer Hecke gibt ihm ein Ziel.') }, R.maske(inWelt(P)), eckig(P)); // prettier-ignore
      }
      return true;
    }
    function alleFrei(E, P) {
      const M = R.maske(inWelt(P));
      let z = 0,
        f = 0;
      for (let k = 0; k < R.n; k++)
        if (M[k]) {
          z++;
          if (E[k]) f++;
        }
      return z > 0 && f / z > 0.97;
    }
    // ---- a room of a size, where its own needs are met best
    // (along running water a strip of five to ten metres belongs to the water: what stands fixed, smells or holds small children goes elsewhere where there is an elsewhere)
    const bachL =
        L.site.bach && L.site.bach.line && L.site.bach.line.length > 1 ? L.site.bach.line.map(p => R.lok(p[0], p[1])) : null, // prettier-ignore
      zumBach = m => (bachL ? Math.min(...bachL.slice(1).map((c, i) => ENTFORM.segD(m[0], m[1], bachL[i], c))) - (L.site.bach.w || 1) / 2 : 99), // prettier-ignore
      // (half of the garden and more lies beyond it: then nothing at all stands in it, and the open middle gives way for what finds no room)
      streifen = bachL && zaehl(maske(k => G[k] && zumBach(R.ort(k)) > 10)) > 0.5 * zaehl(G) ? 10 : 5,
      trocken = q => {
        const d = zumBach(q.m) - Math.hypot(q.w, q.d) / 2;
        return d >= 10 ? 1 : d >= streifen ? 0.15 : 0;
      };
    // (on a slope: is there room for the steps from the terrace down or up to it?)
    const zTer = L.relief ? L.relief.z[Math.max(0, R.zelle((tb.u0 + tb.u1) / 2, tb.v0))] : 0,
      stiege = q => ENTHANG.treppe(L, q, dT, zTer);
    const setze = (id, spec) => erstInnen(() => lege(id, spec));
    function lege(id, spec) {
      if (bachL && /^(hof|kueche|spiel|feuer|haeuschen|ziel)$/.test(id)) spec = { ...spec, mal: trocken };
      // (on a slope: where it is flattest, and nothing round larger than a low wall can hold; still water lies level or not at all)
      if (L.relief) {
        const mal = spec.mal || (() => 1);
        spec = { ...spec, mal: q => (id === 'wasser' && ENTHANG.hub(L, q) > 0.9 ? 0 : ENTHANG.mag(L, q) * stiege(q) * (id !== 'hof' && ENTHANG.hub(L, q) > 0.3 && feld(wurzel, q.m[0], q.m[1]) < Math.min(q.w, q.d) / 2 ? 0.3 : 1)) * mal(q) }; // prettier-ignore
      }
      // (… and where somebody needs a wide firm way, one fits between two of them)
      const mehr = anHecke && W.stufenlos ? 0.45 : 0,
        E = erlaubt(spec.rand ?? 1.2, (spec.abst ?? 0.9) + MAUER + mehr, (spec.haus ?? 1.2) + mehr, spec.nass);
      // (where water stands at times nobody wants to sit, to store or to dig; the pond may lie there, and what is left over is planted)
      if (L.steht && !/^(wasser|mulde)$/.test(id)) for (let k = 0; k < R.n; k++) if (L.steht[k]) E[k] = 0;
      if (spec.wo) for (let k = 0; k < R.n; k++) if (E[k] && !spec.wo(k)) E[k] = 0;
      const rundes = spec.rund && (form === 'kreis' || form === 'fluss');
      let q, Z, P;
      if (rundes) {
        const d = ENTHANG.engt(L, R.weite(maske(k => !E[k])), id === 'wasser' ? 0.85 : 1.7);
        const ganz = c => ({ ...c, w: 2 * c.r, d: 2 * c.r, m2: Math.PI * c.r * c.r });
        q = ENTFORM.kreis(L, d, {
          r: spec.r,
          wert: c => spec.wert(ganz(c)),
          mal: spec.mal && (c => spec.mal(ganz(c))),
        });
        if (!q) return null;
        const n = 12,
          Q = spec.umriss ? spec.umriss(q) : ENTFORM.rund(q.m, q.r, n).map((p, i) => (form === 'fluss' && spec.niere ? [q.m[0] + (p[0] - q.m[0]) * (1 + 0.16 * Math.sin(i * 1.7 + 1)), q.m[1] + (p[1] - q.m[1]) * (1 + 0.14 * Math.cos(i * 1.3))] : p)); // prettier-ignore
        P = inWelt(Q);
        q.w = q.d = 2 * q.r;
      } else {
        const w = form === 'diagonal' && spec.quer ? 45 : 0,
          g = ENTFORM.kacheln(L, E, w, spec.fein ? mod / 2 : w ? mod * Math.SQRT1_2 : mod);
        q = ENTFORM.rechteck(g, spec);
        if (!q) return null;
        P = form === 'fluss' && spec.weich ? inWelt(rundeEcken(q.P, 0.9)) : eckig(q.P);
        q.az = w;
      }
      Z = R.maske(P);
      const f = {
        id,
        art: spec.art,
        name: spec.name,
        m: q.m,
        w: q.w,
        d: q.d,
        r: rundes ? q.r : 0,
        quer: !rundes && !!q.az,
        lage: q,
      };
      nimm(f, Z, P);
      f.grund = typeof spec.grund === 'function' ? spec.grund(f, q) : spec.grund;
      return (raum[id] = f);
    }
    function rundeEcken(P, r) {
      return P.flatMap((p, i) => {
        const a = P[(i + P.length - 1) % P.length],
          b = P[(i + 1) % P.length],
          zu = z => {
            const l = weit(p, z),
              s = Math.min(r, l * 0.35) / l;
            return [p[0] + (z[0] - p[0]) * s, p[1] + (z[1] - p[1]) * s];
          };
        return [zu(a), zu(b)];
      });
    }
    // a deck of wood that reaches over the edge of a pond: where the evening sun is, far enough to be a place to go to, and with room to get there behind it
    // (q: b along the shore and t across it, ab: metres from the terrace, was: what it is called and is, raster: where the garden is straight it lies in the grid of the house – a new pond has its
    // corners there, and the deck cuts one of them off)
    function uferDeck(f, q = {}) {
      const { b: breit = 4.4, t: tiefe = 3, ab: vomHaus = 6, was = {}, raster } = q,
        h = breit / 2,
        w45 = raster && form !== 'diagonal' ? 0 : 45;
      // (the leaves of the hedge hang over its line)
      const amZaun = anHecke ? o.hecke + 0.45 : 1.3,
        nass = maske(k => art[k] === f.nr),
        dW = R.weite(nass),
        zurT = R.weite(maske(k => art[k] === ter.nr)),
        eckigF = form !== 'kreis' && form !== 'fluss',
        U = f.P.map(p => R.lok(p[0], p[1])),
        zumRand = m => {
          const q = U.map((a, i) => GBFORM.fuss(m, a, U[(i + 1) % U.length])).sort((a, b) => a.d - b.d)[0];
          return (Math.atan2(q.p[0] - m[0], q.p[1] - m[1]) * 180) / Math.PI;
        };
      let best = null;
      for (let k = 0; k < R.n; k++) {
        if (dW[k] < 0.5 || dW[k] > 1.3 || !offen(k) || art[k] || zurT[k] < vomHaus) continue;
        const m = R.ort(k),
          g0 = (Math.atan2(f.m[0] - m[0], f.m[1] - m[1]) * 180) / Math.PI,
          // (square to the rim of a pool)
          g = f.becken ? zumRand(m) : eckigF ? Math.round((g0 - w45) / 90) * 90 + w45 : g0,
          [vx, vy] = [Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180)],
          F = (a, b) => [m[0] + a * vy + b * vx, m[1] - a * vx + b * vy];
        if (Math.abs(((g - g0 + 540) % 360) - 180) > 24) continue;
        // (over the edge of a pond, flush with the rim of a pool)
        const vorn = f.becken ? Math.max(0, -GBFORM.abstand(f.P, ...R.welt(...m)) - 0.05) : 0.9,
          land = [[-h, vorn - tiefe], [h, vorn - tiefe], [0, vorn - tiefe], [-h, -1], [h, -1], [-h, 0.2], [h, 0.2], [0, -tiefe - 0.1]].map(p => R.zelle(...F(...p))); // prettier-ignore
        // (the whole of it beside the hedge, and one gets past behind it; and no bench in the strip a brook has for itself)
        if (land.some(z => z < 0 || !(art[z] === f.nr || (offen(z) && !art[z])) || L.dG[z] < amZaun || (bachL && zumBach(R.ort(z)) < 10.4))) continue; // prettier-ignore
        const q = { m, r: 2 },
          x =
            0.42 * clamp(mittel(L.abend, q) / 3.2, 0, 1) +
            0.2 * (1 - mittel(L.schau, q)) +
            0.22 * glocke(zurT[k], 13, 6) +
            0.16 * (feld(sicht, ...m) ? 1 : 0);
        if (!best || x > best.x)
          best = {
            x,
            P: [F(-h, vorn), F(h, vorn), F(h, vorn - tiefe), F(-h, vorn - tiefe)],
            m: F(0, vorn - tiefe / 2),
            g,
          };
      }
      if (!best) return null;
      const P = eckig(best.P);
      const id = was.id || 'ziel';
      return (raum[id] = nimm({ id, art: 'platz', name: 'Deck am Wasser', belag: 'holz', m: best.m, w: breit, d: tiefe, drueber: true, schau: f.m, richt: (best.g + 360) % 360, kurz: 'Deck am Wasser', grund: mittel(L.abend, { m: best.m, r: 2 }) > 0.8 ? T('Abends liegt hier die Sonne, die Füße hängen ins Wasser.') : T('Hier sitzt man am Wasser, mit Blick über den ganzen Teich.'), ...was }, R.maske(P), P)); // prettier-ignore
    }
    // ---- the pond that is there already (entwurf_teich.js) is an area like all others …
    function alterTeich() {
      const q = { m: alt.m, r: alt.r, w: 2 * alt.r, d: 2 * alt.r },
        wo = { m2: Math.round(alt.m2), m: Math.round(Math.max(0, feld(dT, ...alt.m) - alt.r)) };
      return (raum.wasser = nimm({ id: 'wasser', art: 'wasser', name: alt.becken ? 'Pool' : 'Teich', bestand: true, see: true, becken: alt.becken, weiher: !alt.becken && (ENTBEREICH.THEMA[K.id] || {}).teich >= 1, ...q, grund: alt.becken ? T('Er ist schon da und bleibt: {m2} m² Wasser, {m} m von der Terrasse.', wo) : T('Er ist schon da und bleibt: {m2} m² Wasser, {m} m von der Terrasse. Einen zweiten braucht dieser Garten nicht.', wo) }, alt.Z, alt.becken ? alt.P.map(p => [p[0], p[1], 1]) : alt.P)); // prettier-ignore
    }
    // … somebody sits at it, and its shore is planted. What the garden is about lies there where it finds there what it looks for; else a deck does, as large as pond and garden bear it, or a bench
    // for two. Where small children play nobody sits over the water. Round a pool nothing grows that drops into it: its rim is paved there, and loungers stand on the deck
    function amTeich(haupt, F) {
      const f = raum.wasser,
        frei = k => offen(k) && !art[k] && L.dG[k] > 0.35,
        beet = (q, i) =>
          f.becken ? nimm({ id: 'ufer' + i, art: 'platz', name: 'Beckenrand', still: true, zu: true }, q.Z, q.P) : // prettier-ignore
          nimm({ id: 'ufer' + i, art: 'beet', pflanzung: q.vorn ? 'teppich' : 'feucht', name: q.vorn ? 'Niedriger Rand am Wasser' : 'Uferpflanzen', beet: true, ufer: true, zu: !!q.Z, grund: q.vorn ? T('Hier bleibt es niedrig, damit man das Wasser vom Haus aus sieht.') : T('Iris, Seggen und Blutweiderich rahmen das Wasser.') }, q.Z || R.maske(q.P), q.P.map(p => [p[0], p[1]])), // prettier-ignore
        sitzt = haupt && haupt.sitz && !haupt.m && /^(tisch|ruhe|feuer)$/.test(haupt.gruppe),
        Z = W.kinder && ENTTEICH.zaun(L, f, { frei, hin: R.welt(...tm) });
      if (Z) {
        Z.beete.forEach(beet);
        f.zaun = { L: Z.L, tor: Z.tor };
        f.grund += ' ' + ENTTEICH.ZAUN();
        return;
      }
      if (!W.kinder) {
        const dS = R.weite(alt.Z),
          // (between it and the hedge a way has to go through)
          am = (k, m, r) => {
            const w = ENTECKEN.wert(haupt, L, k, m, dT);
            return w < 0.42 || dS[k] - r > 1 || L.dG[k] - r < (o.hecke || 0.6) + 1.3 || !gesehen({ m, r }) ? 0 : w * (0.5 + 0.5 * glocke(dS[k] - r, 0.4, 0.6)); // prettier-ignore
          },
          // (what the others get: the open middle has to stay one, and a hut that belongs to the garden keeps its place)
          bleibt = () => {
            const q = merke(),
              m2 = (mitte(), (raum.mitte || {}).m2 || 0),
              haus = !F.haus || !!SETZE.haeuschen(0, W.haus === 'sauna' && 'nie');
            stand(q);
            return { m2, haus };
          },
          eckeDa = () => {
            const q = merke();
            // (best where lawn and hut have their places already and there is still room for it …)
            mitte();
            if (F.haus) SETZE.haeuschen(0, W.haus === 'sauna' && 'nie');
            const c = ecke({ ...haupt, wert: am });
            stand(q);
            if (c) return eckenDa.push((raum[c.id] = nimm(c, R.maske(c.P), c.P))) > 0;
            // (… else it chooses first)
            const ohne = bleibt(),
              mit = ecke({ ...haupt, wert: am }) && bleibt();
            if (mit && mit.m2 >= 0.8 * ohne.m2 && (mit.haus || !ohne.haus)) return true;
            stand(q);
            return false;
          };
        if (!(sitzt && form !== 'achse' && eckeDa())) {
          const ab = clamp(0.35 * tief, 3.5, 6),
            deck = (b, t) => uferDeck(f, { b, t, ab, raster: true, was: { ...(form === 'achse' ? { id: 'ufersitz' } : null), ...(f.becken ? { name: 'Deck am Pool', kurz: 'Deck am Pool', liegen: b > 4, grund: T('Hier liegt man in der Sonne, einen Schritt vom Wasser.') } : null) } }); // prettier-ignore
          (alt.m2 > 11 && t.garten > 320 && deck(4.4, 3)) ||
            (alt.m2 > 6 && deck(3.2, 2.5)) ||
            uferDeck(f, { b: 2.2, t: 1.8, ab: Math.min(ab, 4), raster: true, was: { id: 'ufersitz', name: 'Bank am Wasser', kurz: 'Bank am Wasser', belag: undefined, bank: true, grund: T('Eine Bank für zwei, mit dem Wasser vor den Füßen.') } }); // prettier-ignore
        }
      }
      if (!f.becken) ENTTEICH.saum(L, f, { frei, offen: [R.welt(...tm)] }).forEach(beet);
    }
    // (the grass comes down to the water where one looks at it from the house: shrubs between the two would hide it, and a high meadow as well. In a garden of gravel low cushions grow there. Round
    // a pool it lies on all sides)
    function bucht() {
      const d = R.weite(alt.Z),
        z = [tm[0] - alt.m[0], tm[1] - alt.m[1]],
        E = maske(k => {
          if (!offen(k) || art[k] || d[k] > (alt.becken ? 1.7 : 5.5) || L.dG[k] < 0.5) return false;
          if (alt.becken) return true;
          const p = R.ort(k),
            v = [p[0] - alt.m[0], p[1] - alt.m[1]];
          return (v[0] * z[0] + v[1] * z[1]) / (Math.hypot(...v) * Math.hypot(...z) || 1) > 0.77;
        }),
        Te = R.teile(ENTFORM.weich(L, E, 0.45)),
        an = Te.m2.map(() => 0);
      for (let k = 0; k < R.n; k++) if (Te.nr[k] >= 0 && d[k] < 0.9) an[Te.nr[k]]++;
      const i = an.indexOf(Math.max(0, ...an));
      if (i < 0 || !an[i] || Te.m2[i] < 2.5) return;
      const Z = maske(k => Te.nr[k] === i),
        kies = !K.mitte || K.mitte.art === 'platz',
        f = { id: 'bucht', art: kies ? 'beet' : 'rasen', name: alt.becken ? 'Rasen am Pool' : 'Offenes Ufer', ufer: true, ...(kies ? { pflanzung: 'kiesbeet', beet: true } : null), grund: alt.becken ? T('Hier wächst nichts, was ins Wasser fällt.') : T('Zum Haus hin bleibt das Ufer offen: Von der Terrasse sieht man das Wasser, und Igel und Vögel kommen heran.') }; // prettier-ignore
      raum.bucht = nimm(f, Z);
      f.P = form === 'fluss' || form === 'kreis' ? umriss(Z, { tol: 1.4 * R.q, ecke: 400 }) : umriss(Z, { tol: 1.1 * R.q, alleEcken: true }); // prettier-ignore
    }
    // (through a flower meadow a mown lane leads to it, wide enough for two: high grass before the terrace hides every pond. It opens towards the water. In a garden of straight lines it runs as the
    // house does. Where a way runs there already, the piece of meadow between it and the water is mown instead)
    function gasse() {
      const M = raum.mitte,
        b = raum.bucht || { nr: -1, art: 'rasen' },
        weich = form === 'fluss' || form === 'kreis',
        gu = clamp(alt.m[0], tb.u0 + 1.3, tb.u1 - 1.3);
      if (!M || M.art !== 'wiese' || b.art !== 'rasen' || alt.becken || (!weich && Math.abs(gu - alt.m[0]) > alt.r)) return; // prettier-ignore
      const ganz = Math.hypot(alt.m[0] - tm[0], alt.m[1] - tm[1]),
        drin = p => (weich ? ENTFORM.segD(p[0], p[1], tm, alt.m) < 1 + 0.9 * clamp(Math.hypot(p[0] - tm[0], p[1] - tm[1]) / ganz, 0, 1) ** 2 : Math.abs(p[0] - gu) < 1.3 && p[1] < alt.m[1]), // prettier-ignore
        zelle = f => zaehl(maske(k => art[k] && drin(R.ort(k)) && f(flaechen[art[k] - 1]))),
        weg = zelle(f => f.art === 'weg') > 0.3 * zelle(f => f === M),
        d = R.weite(alt.Z),
        S = weg ? maske(k => art[k] === M.nr) : ENTFORM.weich(L, maske(k => art[k] === b.nr || ((art[k] === M.nr || (!art[k] && offen(k))) && drin(R.ort(k)))), 0.8), // prettier-ignore
        Te = R.teile(maske(k => S[k] || art[k] === b.nr)),
        St = Te.m2.map((m2, i) => maske(k => Te.nr[k] === i)).map((Z, i) => ({ Z, i, neu: zaehl(maske(k => Z[k] && art[k] === M.nr)) * R.q * R.q, an: Z.some((v, k) => v && d[k] < 1.2), b: Z.some((v, k) => v && art[k] === b.nr) })); // prettier-ignore
      if (!St.some(q => q.an && q.neu > 3)) return;
      for (const q of St) {
        if (q.neu < 3 || (weg && (!q.an || q.neu > M.m2 * 0.45))) continue;
        const f = q.b ? b : { id: 'gasse' + q.i, drueber: true, art: 'rasen', name: weg ? 'Rasen am Wasser' : 'Gemähter Streifen', ufer: true }; // prettier-ignore
        if (!q.b) nimm(f, q.Z);
        for (let k = 0; k < R.n; k++) if (q.Z[k]) art[k] = f.nr;
        Object.assign(f, { gasse: true, in: M.nr, m2: r2(zaehl(maske(k => art[k] === f.nr)) * R.q * R.q) });
        f.P = weich ? umriss(q.Z, { tol: 1.4 * R.q, ecke: 400 }) : umriss(q.Z, { tol: 1.1 * R.q, alleEcken: true }); // prettier-ignore
        f.grund = (weg ? T('Zwischen Weg und Wasser wird gemäht.') : T('Ein gemähter Streifen führt durch die Wiese ans Wasser.')) + ' ' + T('So sieht man es von der Terrasse, und Igel und Vögel kommen heran.'); // prettier-ignore
      }
      M.m2 = r2(zaehl(maske(k => art[k] === M.nr)) * R.q * R.q);
    }
    const stunden = q => Math.round(mittel(L.sonne, q)),
      weg0 = q => {
        const d = feld(dT, q.m[0], q.m[1]);
        return d;
      };
    const SETZE = {
      ziel() {
        const gr = t.garten < 130 ? [2.4, 3] : t.garten > 700 ? [3.4, 4.6] : [2.8, 3.8];
        // no room for a table: a bench for two still gives the garden a place to walk to
        const bank = rand => {
          const f = setze('ziel', {
            art: 'platz',
            name: 'Bank im Grünen',
            rund: true,
            quer: true,
            fein: true,
            r: [0.85, 1.1],
            w: [1.6, 2.1],
            d: [1.6, 2.1],
            rand,
            abst: 0.4,
            wert: q => {
              const d = weg0(q);
              if (d < Math.min(4, tief * 0.42) || q.m[1] < 0.5) return 0;
              return 0.36 * (mittel(L.abend, q) / 3.2) + 0.4 * glocke(d / tief, 0.86, 0.35) + 0.2 * (1 - mittel(L.schau, q)) + 0.04 * seite(q) - (L.laut ? 0.35 * mittel(L.laut, q) : 0) - (L.nass ? 0.4 * mittel(L.nass, q) : 0); // prettier-ignore
            },
            grund: (f, q) => T(W.schreber ? 'Für einen Tisch ist hier kein Platz, für eine Bank schon: {m} m von der Laube, mit Blick zurück in den Garten.' : 'Für einen Tisch ist hier kein Platz, für eine Bank schon: {m} m vom Haus, mit Blick zurück in den Garten.', { m: Math.round(weg0(q)) }), // prettier-ignore
          });
          if (f) f.bank = true;
          return f;
        };
        const platz = setze('ziel', {
          art: 'platz',
          name: 'Sitzplatz in der Abendsonne',
          rund: true,
          quer: true,
          fein: true,
          r: [gr[0] / 2 + 0.1, gr[1] / 2 + 0.1],
          w: gr,
          d: gr,
          rand: Math.min(1.4, rand),
          abst: 0.8,
          wert: q => {
            const ab = mittel(L.abend, q) / 3.2,
              d = weg0(q),
              a = Math.max(q.w, q.d) / Math.min(q.w, q.d);
            if (a > 1.3 || d < Math.min(5, tief * 0.45) || q.m[1] < 0.5) return 0;
            return 0.36 * ab + 0.24 * glocke(d / tief, 0.78, 0.3) + (W.schutz ? 0.34 : 0.12) * (1 - mittel(L.schau, q)) + 0.16 * glocke(feld(L.dG, q.m[0], q.m[1]) - q.w / 2, 1.6, 1.6) + 0.08 * seite(q) + 0.04 * (q.w / gr[1]) - (L.laut ? 0.35 * mittel(L.laut, q) : 0) - (L.nass ? 0.4 * mittel(L.nass, q) : 0); // prettier-ignore
          },
          grund: (f, q) => T(W.schreber ? '{m} m von der Laube, damit man wirklich in den Garten geht.' : '{m} m vom Haus, damit man wirklich in den Garten geht.', { m: Math.round(weg0(q)) }) + ' ' + (mittel(L.abend, q) < 0.25 ? T('Abends liegt er im Schatten, im Rücken stehen Pflanzen.') : T('Abends hat er rund {h} Stunden Sonne, im Rücken stehen Pflanzen.', { h: k1(mittel(L.abend, q)) })), // prettier-ignore
        });
        // (with the hedge behind it, if that is possible)
        return platz || (t.garten > 90 ? bank(1.3) || bank(0.6) : null);
      },
      kueche() {
        const m2 = W.gemuese,
          eng = t.garten < 190,
          // (an allotment is there for its beds: as large as they fit, and longer than a kitchen garden beside a house)
          gross = W.schreber ? 0.75 : 0.2,
          lang = W.schreber ? 3.6 : 2.6;
        if (!m2) return null;
        // (where it is tight, two raised beds do: they need a metre and a half)
        return setze('kueche', {
          art: 'kueche',
          name: eng && m2 < 11 ? 'Hochbeete' : W.schreber ? 'Gemüsegarten' : 'Küchengarten',
          w: [eng ? 1.4 : 2.4, 12],
          d: [eng ? 1.4 : 2.4, 12],
          m2: [eng ? 2.8 : Math.min(m2 * 0.55, 14), m2 * 1.15],
          rand: eng ? 0.4 : 0.9,
          abst: eng ? 0.45 : 0.9,
          weich: true,
          fein: true,
          hoch: (w, d, f) => (Math.max(w, d) / Math.min(w, d) > lang ? -9 : 0.4 + gross * Math.min(1, f / m2)),
          lage: m => 0.24 * Math.exp(-(L.kueche ? weit(L.kueche, m) : weg0({ m })) / 16) + 0.1 * (1 - achse({ m })) + 0.06 * seite({ m: [-m[0], 0] }), // prettier-ignore
          wert: q => {
            const so = mittel(L.sonne, q),
              a = Math.max(q.w, q.d) / Math.min(q.w, q.d);
            if (so < 4.5 || a > lang) return 0;
            // (not beside a corner whose apple grows over its edge)
            const apfel = eckenDa.some(f => f.baum && weit(f.m, q.m) - f.r - Math.max(q.w, q.d) / 2 < 1.4) ? 0.72 : 1;
            return apfel * 0.4 * clamp((so - 4) / 7, 0, 1) - (L.nass ? 0.5 * mittel(L.nass, q) : 0) + 0.24 * Math.exp(-(L.kueche ? weit(L.kueche, q.m) : weg0(q)) / 16) + gross * Math.min(1, q.m2 / m2) + 0.1 * (1 - achse(q)) + 0.06 * seite({ m: [-q.m[0], 0] }); // prettier-ignore
          },
          grund: (f, q) => T('Hier scheint im Mai rund {h} Stunden die Sonne, Gemüse braucht mindestens sechs.', { h: stunden(q) }) + ' ' + T('Bis zur Terrasse sind es {m} m.', { m: Math.round(weg0(q)) }), // prettier-ignore
        });
      },
      spiel() {
        if (!W.spiel) return null;
        // (sand and a swing beside each other where there is room for both, else sand alone)
        const eng = t.garten < 190;
        return (
          (!eng && platz({ r: [2.35, 2.7], w: [2.8, 6.2], d: [2.8, 6.2], m2: [13, 22] }, 4.5)) ||
          (!eng && platz({ r: [1.6, 2.4], w: [3, 6], d: [3, 6], m2: [9, 21] }, 0)) ||
          platz({ r: [1.1, 1.6], w: [1.9, 3.2], d: [1.9, 3.2], m2: [3.6, 9] }, 0)
        );
        function platz(mass, lang) {
          return setze('spiel', {
            ...mass,
            art: 'spiel',
            name: 'Spielplatz',
            rund: true,
            quer: true,
            fein: true,
            rand: t.garten < 190 ? 0.5 : 1.2,
            abst: t.garten < 190 ? 0.45 : 0.8,
            wert: q => {
              // (a swing goes to and fro across the place: 0.9 m of its own, two metres free, and what grows at the border)
              if (lang && (Math.max(q.w, q.d) < lang || feld(L.dG, q.m[0], q.m[1]) < 3.7)) return 0;
              const d = weg0(q);
              // (and not where a small child is at the water in a few steps)
              if (feld(dNass, q.m[0], q.m[1]) - Math.max(q.w, q.d) / 2 < 5) return 0;
              return d > 22 || !feld(sicht, q.m[0], q.m[1]) ? 0 : 0.42 * glocke(d, 7, 7) + 0.2 * glocke(mittel(L.sonne, q), 6, 4) + 0.2 * clamp(1 - Math.abs(q.m[0] - tm[0]) / 16, 0, 1) + 0.1 * (q.m2 / 22) + (Math.max(q.w, q.d) >= 4.5 ? 0.1 : 0) + 0.08 * seite(q); // prettier-ignore
            },
            // (whether a swing has room there is known when it is placed: entwurf_pflanzung.js)
            grund: (f, q) => {
              const h = stunden(q),
                satz = T('{m} m von der Terrasse und von dort zu sehen.', { m: Math.round(weg0(q)) });
              return () => [satz, f.schaukel ? T('Sand und Schaukel liegen auf weichem Boden, davor und dahinter sind zwei Meter frei.') : T('Der Sandkasten liegt auf weichem Boden.'), h >= 9 ? T('Mittags hilft hier ein Sonnensegel.') : ''].filter(Boolean).join(' '); // prettier-ignore
            },
          });
        }
      },
      wasser() {
        if (!W.wasser || !ohneTeich) return null;
        // (W.teich: how much larger than usual where a template is about the water)
        const gr0 = t.garten < 200 ? [1.2, 1.6] : [1.5, t.garten > 800 ? 3.4 : 2.4],
          gr = gr0.map(v => v * (W.teich || 1)),
          dB = R.weite(maske(k => L.krone[k]));
        // (asked for by name it comes smaller rather than not at all: a basin that a step reaches across)
        return teich(gr, 1.8, 1.1, 'Teich') || (W.teich > 1 && teich(gr0, 1.8, 1.1, 'Teich')) || (W.fest && W.fest.wasser ? teich([1, 1.4], 1.1, 0.6, 'Teich') || teich([0.6, 1], 0.7, 0.4, 'Miniteich') : null); // prettier-ignore
        function teich(gr, rand, abst, name) {
          return setze('wasser', {
            art: 'wasser',
            name,
            rund: true,
            quer: false,
            niere: true,
            fein: gr[0] < 1.2,
            r: gr,
            w: [2 * gr[0], 2 * gr[1] * 1.3],
            d: [2 * gr[0], 2 * gr[1] * 1.3],
            rand,
            abst,
            // (running water has a strip of its own: up to ten metres in the water laws of the states)
            wo: k => (dB[k] > 0.5 || !L.site.trees.length) && (!bachL || zumBach(R.ort(k)) > 10),
            wert: q => {
              const so = mittel(L.sonne, q);
              // (never beside or above the house: water belongs where it may run over)
              if (!feld(sicht, q.m[0], q.m[1]) || q.m[1] < tb.v1 * 0.6) return 0;
              return 0.3 * glocke(so, 7.5, 3.5) + 0.3 * glocke(weg0(q), Math.min(9, tief * 0.45), 6) + 0.25 * (q.w / (2 * gr[1])) + 0.15 * seite(q) + (tieferPunkt ? 0.5 * tieferPunkt(q.m) : 0) + (L.nass ? 1.2 * mittel(L.nass, q) : 0); // prettier-ignore
            },
            grund: (f, q) => T('Frei von Baumkronen, damit kein Laub hineinfällt, mit rund {h} Stunden Sonne.', { h: stunden(q) }) + ' ' + ((tieferPunkt && tieferPunkt(q.m) > 0.6) || (L.nass && mittel(L.nass, q) > 0.5) ? T('Hier unten sammelt sich das Wasser von selbst.') : T('Er ist von der Terrasse aus zu sehen.')), // prettier-ignore
          });
        }
      },
      // the pond a large garden is about (weiherOrt), and at the shore that has the evening sun a deck with a seat: one sees it over the water from the terrace, and walks there
      weiher() {
        const w = weiher,
          g = clamp((w.r - 3) / 2.4, 0, 1),
          f = setze('wasser', {
            art: 'wasser',
            name: 'Teich',
            rund: true,
            quer: true,
            r: [0.85 * w.r, w.r],
            w: [1.4 * w.r, 2 * w.r],
            d: [1.4 * w.r, 1.7 * w.r],
            m2: [1.9 * w.r * w.r, 2.5 * w.r * w.r],
            rand: 1.8 + 0.8 * g,
            abst: 0.8 + 0.4 * g,
            haus: 2.3 + 1.7 * g,
            wo: k => !L.krone[k],
            wert: q => (Math.min(q.w, q.d) / (2 * w.r)) ** 0.5 * glocke(weit(q.m, w.m), 0, 2.5),
            // (a bay where the lawn comes in: no plate, and no egg)
            umriss: q => {
              const a0 = Math.atan2(tm[1] + 9 - q.m[1], (tb.u0 + tb.u1) / 2 - q.m[0]);
              return ENTFORM.rund([0, 0], 1, 16).map(([x, y]) => {
                const a = Math.atan2(y, x) - a0,
                  r = q.r * (1.02 + 0.07 * Math.cos(2 * a + 1.2) - 0.24 * Math.exp(-((Math.atan2(Math.sin(a), Math.cos(a)) / 0.5) ** 2))); // prettier-ignore
                return [q.m[0] + r * x, q.m[1] + r * y];
              });
            },
            grund: (f, q) => T('Frei von Baumkronen, damit kein Laub hineinfällt, mit rund {h} Stunden Sonne.', { h: stunden(q) }), // prettier-ignore
          });
        if (f) f.weiher = true;
        if (f && !(W.fest || {}).haus) uferDeck(f);
        return f;
      },
      // a hollow for the rain of the roof: a tenth to a fifth of the roof's area, more on heavy ground, where everybody sees it – three metres from the walls, and from the neighbour, too,
      // where there is room for that (docs/features/entwurf.md, sources in .claude/skills/gartenentwurf/referenz/quellen.md)
      mulde() {
        if (!K.mulde || !L.site.formen) return null;
        const art = ((L.site.ort || {}).boden || {}).art,
          dach = L.haus ? GBFORM.inhalt(L.haus.foot) : 30,
          soll = clamp(dach * (art === 'sand' ? 0.12 : art === 'ton' ? 0.2 : 0.17), 5, Math.max(6, t.garten * 0.1)),
          r = Math.sqrt(soll / Math.PI),
          legen = rand =>
            setze('mulde', {
              art: 'beet',
              name: 'Regenmulde',
              rund: true,
              niere: true,
              weich: true,
              fein: true,
              r: [Math.max(1.05, r * 0.68), r * 1.06],
              w: [1.8, r * 2.6],
              d: [1.8, r * 2.6],
              m2: [Math.max(3.6, soll * 0.5), soll * 1.15],
              rand,
              abst: 0.6,
              haus: 3,
              wert: q => {
                if (q.m[1] < tb.v1 * 0.5 || Math.max(q.w, q.d) / Math.min(q.w, q.d) > 2.4) return 0;
                return 0.46 * glocke(weg0(q), 6, 4) + 0.2 * feld(sicht, q.m[0], q.m[1]) + 0.2 * Math.min(1, q.m2 / soll) + 0.14 * clamp(feld(L.dH, q.m[0], q.m[1]) / 6, 0, 1) + 0.1 * (1 - achse(q)) + 0.06 * seite(q) + (tieferPunkt ? 0.3 * tieferPunkt(q.m) : 0) + (L.nass ? 1.2 * mittel(L.nass, q) : 0) - 0.5 * mittel(L.krone, q); // prettier-ignore
              },
              grund: () => f => T('{m2} m² groß und {cm} cm tief: So viel braucht der Regen von rund {dach} m² Dach. Nach ein, zwei Tagen ist er versickert.', { m2: Math.round(f.m2), cm: 25, dach: Math.round(f.m2 / (soll / dach) / 5) * 5 }) + ' ' + (f.rinne ? T('Vom Fallrohr fließt er durch ein schmales Kiesbett hierher.') : T('Vom Fallrohr führt ihn ein Rohr hierher.')), // prettier-ignore
            }),
          f = legen(3) || legen(2);
        return f && Object.assign(f, { mulde: 0.25, pflanzung: 'feucht' });
      },
      hof() {
        // shed, compost, wood: together, out of the way, where nothing else would like to be
        const da = (L.site.buildings || []).filter(b => /schuppen|garten|garage|carport|stall|scheune/i.test(b.name || '') || (b !== L.haus && GBFORM.inhalt(b.foot) < 40)), // prettier-ignore
          mitHaus = !da.length && W.schuppen !== false,
          w = mitHaus ? (t.garten < 130 ? [2.8, 3.4] : t.garten > 700 ? [4.6, 6] : [3.6, 4.6]) : [2.2, 3.2],
          d = mitHaus ? (t.garten < 130 ? [2, 3] : [2.8, 3.8]) : [1.6, 2.4];
        const hinter = q => clamp(1 - Math.max(0, 1 - Math.abs(q.m[0] - tm[0]) / 5) * glocke(q.m[1], 5, 12), 0, 1);
        const wert = q => {
          const so = mittel(L.sonne, q),
            ecke = q.eckig,
            kDa = da.length ? Math.min(...da.map(b => Math.min(...b.foot.map(p => weit(R.lok(p[0], p[1]), q.m))))) : 0,
            kueche = raum.kueche ? weit(raum.kueche.m, q.m) : 10;
          if (mitHaus && raum.feuer && weit(raum.feuer.m, q.m) - Math.hypot(q.w, q.d) / 2 < 6.4) return 0;
          return 0.28 * (1 - clamp(so / 12, 0, 1)) + 0.26 * hinter(q) + 0.18 * ecke + 0.12 * Math.exp(-kueche / 12) + (da.length ? 0.2 * Math.exp(-kDa / 5) : 0.06 * Math.exp(-weg0(q) / 20)); // prettier-ignore
        };
        const rechts = (W2, D2) => ({
          art: 'hof',
          name: mitHaus ? 'Arbeitshof mit Schuppen' : 'Kompost und Holz',
          w: W2,
          d: D2,
          rand: t.breite < 7.5 || t.garten < 190 ? 0.6 : 1.45,
          abst: 0.7,
          fein: true,
          // (the shed stands at the very edge of its yard: a metre to walls and water, to get round it with a brush)
          haus: mitHaus ? 1.3 : 0.8,
          nass: 1.15,
          wert: q => {
            // near two borders is a corner
            const a = Math.min(feld(L.dG, q.m[0] - q.w / 2, q.m[1]), feld(L.dG, q.m[0] + q.w / 2, q.m[1])),
              b = Math.min(feld(L.dG, q.m[0], q.m[1] - q.d / 2), feld(L.dG, q.m[0], q.m[1] + q.d / 2));
            q.eckig = 0.5 * Math.exp(-a / 1.2) + 0.5 * Math.exp(-b / 1.2);
            return wert(q);
          },
          grund: (f, q) => (mitHaus ? T('Schuppen, Kompost und Holz liegen zusammen in einer Ecke, die sonst niemand braucht, mit {h} Stunden Sonne und außerhalb des Blicks von der Terrasse.', { h: stunden(q) }) : T('Kompost und Holz liegen zusammen in einer Ecke, die sonst niemand braucht, mit {h} Stunden Sonne und außerhalb des Blicks von der Terrasse.', { h: stunden(q) })), // prettier-ignore
        });
        const f = setze('hof', rechts(w, d)) || setze('hof', rechts(d, w));
        if (f) f.schuppen = mitHaus;
        return f;
      },
      feuer() {
        if (!W.feuer || t.garten < 180) return null;
        // (the shed is of wood, too: five metres from the fire to its nearest corner)
        const huetten = [raum.hof && raum.hof.schuppen && raum.hof, raum.haeuschen].filter(Boolean),
          ausWeit = q => huetten.every(h => weit(h.m, q.m) - Math.hypot(h.w, h.d) / 2 > 6.4);
        const platz = (rand, r = [1.7, 2.3], w = [3.4, 4.4]) =>
          setze('feuer', {
            art: 'platz',
            name: 'Feuerplatz',
            rund: true,
            quer: true,
            fein: true,
            r,
            w,
            d: w,
            rand,
            abst: 0.9,
            haus: 6,
            wert: q => {
              const kr = mittel(L.krone, q);
              return kr > 0.3 || !ausWeit(q) ? 0 : 0.4 * glocke(weg0(q) / tief, 0.6, 0.3) + 0.3 * (1 - mittel(L.schau, q)) + 0.3 * clamp(feld(L.dG, q.m[0], q.m[1]) / 6, 0, 1); // prettier-ignore
            },
            grund: () => T('Mit Abstand zu Haus, Kronen und Nachbarn, damit Funken und Rauch niemanden stören.'),
          });
        // three metres from its stones to the border, so that the smoke stays here; in a small garden a little less
        // (on a steep one that is not small, or where the house garden is one part of a large plot, rather none, if nobody asked for it)
        const fest = W.fest && W.fest.feuer;
        return platz(3.3) || (fest || (!teilung && (t.garten < 450 || t.hang < 0.2)) ? platz(2.4) : null) || (fest ? platz(2.4, [1.4, 1.7], [2.8, 3.4]) : null); // prettier-ignore
      },
      // nur: with this distance to the border and no other. nah: may a sauna stand nearer to the house than five metres (sparks)? true, 'nie', or only where there is no other place
      haeuschen(nur, nah) {
        const w = W.haus,
          fern = w === 'sauna' && nah !== true;
        // (asked for by name it comes smaller rather than not at all; only a workshop, where nobody sits or heats, may at last move nearer to the border)
        const will = W.fest && W.fest.haus;
        if (!w || t.garten < (will ? 100 : 200)) return null;
        // (the long side of a greenhouse looks at the noon sun: its width and depth in the garden's grid follow from that)
        const nachSued = Math.round((((L.lat < 0 ? 0 : 180) - t.az + 720) % 360) / 90) % 4,
          quer = nachSued % 2,
          [name, ...M] = { pavillon: ['Gartenlaube', [3.4, 3.4], [3, 3], [2.6, 2.4]], sauna: ['Sauna', [3.4, 3], [2.6, 2.4]], gewaechs: ['Gewächshaus', [3.6, 2.6], [2.6, 2]], werkstatt: ['Werkstatt', [5, 4], [4, 3], [3, 2.4]] }[w] || ['Gartenlaube', [3.4, 3.4]], // prettier-ignore
          // (a glass house may stand nearer, but nobody has to ask the neighbour at three metres; on a slope the level spot counts)
          // three metres to the border is what the building law of most states asks of a house one sits in (from its wall: the place round it is wider, and the hut finds its spot on it)
          rand = w === 'gewaechs' ? 1 : 2.25;
        const dKrone = R.weite(L.krone);
        for (const r of nur
          ? [nur]
          : w === 'gewaechs'
            ? t.hang > 0.05
              ? [rand]
              : [2.5, rand]
            : !will
              ? [rand]
              : w === 'werkstatt'
                ? [rand, 2.1, 1]
                : [rand, 2.1])
          // (… and a sauna for two rather than one for four where that keeps the distances a stove needs)
          for (const [b, tief0] of will || w === 'sauna' ? M : M.slice(0, 1)) {
            const f = stelle(w === 'gewaechs' && quer ? [tief0, b] : [b, tief0], r);
            if (f) {
              f.haus = { was: w, w: b, d: tief0, ...(w === 'gewaechs' ? { g: nachSued * 90 } : null) };
              return f;
            }
          }
        return fern && nah !== 'nie' ? SETZE.haeuschen(nur, true) : null;
        function stelle(D, abRand) {
          return setze('haeuschen', {
            art: 'platz',
            name,
            w: [D[0] + 1.2, D[0] + 2],
            d: [D[1] + 1.2, D[1] + 2],
            rand: abRand,
            abst: 0.8,
            fein: true,
            wert: q => {
              const so = mittel(L.sonne, q);
              if (raum.feuer && weit(raum.feuer.m, q.m) - Math.hypot(q.w, q.d) / 2 < 6.4) return 0;
              // (the trees of today: no glass in their shade, no flue under their branches, and any other hut rather beside them)
              const kr = mittel(L.krone, q);
              if (w === 'gewaechs' && (kr > 0.03 || so < 5)) return 0;
              if (w === 'sauna' && L.site.trees.length && feld(dKrone, q.m[0], q.m[1]) < 2.6) return 0;
              // (a hut with a stove stands three metres from the border, whichever way it is turned on its place)
              if (w === 'sauna' && !will && feld(L.dG, q.m[0], q.m[1]) < 3.05 + Math.min(...D) / 2) return 0;
              // (sparks: a stove keeps five metres to every other house, where the plot has them)
              const f5 = w === 'sauna' ? (feld(L.dH, q.m[0], q.m[1]) - D[0] / 2) / 5.7 : 1,
                funken = f5 >= 1 ? 1 : 0.6 * clamp(f5, 0.3, 1);
              if (fern && f5 < 1) return 0;
              const lage = w === 'gewaechs' ? 0.4 * clamp(so / 11, 0, 1) + 0.45 * (raum.kueche ? Math.exp(-weit(raum.kueche.m, q.m) / 9) : 0.4) : 0.3 * (mittel(L.abend, q) / 3.2) + 0.25 * (1 - mittel(L.schau, q)) + 0.25 * glocke(weg0(q) / tief, 0.85, 0.35); // prettier-ignore
              return (
                (1 - 0.6 * kr) *
                funken *
                (lage + 0.2 * Math.exp(-Math.max(0, feld(L.dG, q.m[0], q.m[1]) - q.w / 2 - 1.5) / 2))
              );
            },
            grund: (g, q) => w === 'gewaechs' ? T('Rund {h} Stunden Sonne, die lange Seite schaut nach {himmel}.', { h: stunden(q), himmel: T(L.lat < 0 ? 'Norden' : 'Süden') }) + (raum.kueche && weit(raum.kueche.m, q.m) < 9 ? ' ' + T('Das Gemüse ist gleich daneben.') : '') : T('Am Rand mit dem Rücken zur Grenze, die offene Seite zum Garten. So steht es im Blick, aber nicht im Weg.'), // prettier-ignore
          });
        }
      },
    };
    // ---- a ready-made corner (entwurf_ecken.js): where somebody put it, or where it finds best what it looks for
    // (vor: it chooses before the open middle does, and knows where that would like to lie: { drin, dran } how deep in it and how far from it each cell is. Rather at its edge, and small)
    const eckenDa = [],
      // what is laid so far, and back to it: to see what a choice costs the others
      merke = () => ({ art: art.slice(), F: flaechen.slice(), raum: { ...raum }, E: eckenDa.slice() }),
      stand = q => {
        art.set(q.art);
        flaechen.splice(0, flaechen.length, ...q.F);
        for (const k of Object.keys(raum)) delete raum[k];
        Object.assign(raum, q.raum);
        eckenDa.splice(0, eckenDa.length, ...q.E);
      };
    // does one see it from a chair on the terrace, without turning round to the wall, and near enough to know who sits there? (asked of the planner's gardens)
    const gesehen = f => !planer || feld(sicht, f.m[0], f.m[1]) > 0 && f.m[1] > tb.v1 + 0.25 * Math.abs(f.m[0] - tm[0]) && weit(f.m, tm) - (f.r || 0) < 25; // prettier-ignore
    // (where somebody puts it, there it lies; and on a slope only the step in its middle is level ground: what grows at its rim and the hedge get along)
    const ecke = (e, vor) => {
      if (!e.m && (!L.relief || e.insel)) return erstInnen(() => legeEcke(e, vor));
      amRand = true;
      const f = legeEcke(e, vor);
      amRand = false;
      return f;
    };
    function legeEcke(e, vor) {
      // (on a large plot nobody lays two tables side by side: the second one has a part of the garden to itself, or it stays away)
      const gruppe = id => (ENTECKEN.finde(id) || {}).gruppe,
        doppelt = c => !!teilung && eckenDa.some(f => gruppe(f.ecke) === 'tisch' && e.gruppe === 'tisch' && weit(c.m, f.m) - f.r - c.r < 5); // prettier-ignore
      // (between it and a house there is room for a way – unless it is the wall it looks for)
      // (on a slope each place lies on a step of its own: between two of them there is room for the wall, and for what stands at the edge)
      const dE = L.relief && R.weite(maske(k => art[k] && ['terrasse', 'kueche', 'hof', 'spiel', 'platz', 'rasen'].includes(flaechen[art[k] - 1].art))), // prettier-ignore
        E = maske(k => offen(k) && !art[k] && L.dG[k] >= 0.5 && (e.sucht === 'wand' || L.dH[k] >= (anHecke && W.stufenlos ? 1.9 : 1.5)) && !(dE && dE[k] < clamp(9 * (L.relief.steil[k] - 0.06), 0, 1))), // prettier-ignore
        // (on a slope what has to lie level there is a step no higher than a low wall on either side – planting needs none. None is dug among the roots of the trees that stay; where they fill the
        // garden and little is dug for it, it may lie at their rim, though not under a crown)
        eben = L.relief && !e.insel ? ENTECKEN.EBEN[e.id] || [4, 3, 0] : null,
        weite = R.weite(maske(k => !E[k])),
        platz = (hoch, rand) => weite.map((w, k) => !L.relief ? w : L.relief.steil[k] * (eben ? eben[1] : 3) > hoch || (eben && L.relief.steil[k] * eben[1] > 0.3 && wurzel[k] + rand < eben[1] / 2) ? 0 : w), // prettier-ignore
        // (crowns that grow over its edge: not over the vegetables)
        luft = c => e.baum && raum.kueche && raum.kueche.P ? 0.5 + 0.5 * clamp((-GBFORM.abstand(raum.kueche.P, ...R.welt(...c.m)) - c.r) / 1.6, 0, 1) : 1, // prettier-ignore
        suche = d =>
          ENTFORM.kreis(L, d, {
            // (as small as this what stands at its rim reaches over it, and on a slope the next place lies a step higher there)
            r: [
              e.r[0] * (0.74 + (dE ? 0.22 * clamp((L.typ.hang - 0.03) / 0.03, 0, 1) : 0)),
              e.r[vor && !vor.gross ? 0 : (e.g ?? 1)],
            ],
            wert: c =>
            // (two of them side by side are one crowd: each has its own part of the garden)
            e.m ? Math.exp(-weit(c.m, e.m) / 1.5) : L.dG[c.k] < e.r[0] + (ENTECKEN.RAND[e.id] || 0.25) ? 0 : stiege(c) * luft(c) * (bachL && !/^bach/.test(e.id) ? trocken({ m: c.m, w: 1.42 * c.r, d: 1.42 * c.r }) : 1) * (e.wert ? e.wert(c.k, c.m, c.r) : 0.5) * (e.haupt && !gesehen(c) ? (vor ? 0.25 : 0.55) : 1) * (doppelt(c) ? 0 : 1) * (vor && vor.gross && c.r < 0.9 * e.r[1] ? 0.3 : 1) * (0.7 + 0.3 * (c.r / e.r[1])) * (vor ? 1 - 0.85 * clamp((c.r + vor.drin[c.k] - vor.dran[c.k]) / (2 * c.r), 0, 1) : 1) * (0.45 + 0.55 * clamp((Math.min(99, ...eckenDa.map(f => weit(c.m, f.m) - f.r)) - c.r) / 9, 0, 1)), // prettier-ignore
          }),
        q = suche(platz(1.85, 0)) || (eben && suche(platz(0.75, 1.5)));
      if (!q) return null;
      const g = q.r > e.r[1] * 0.9 && (e.m || feld(L.dG, q.m[0], q.m[1]) >= e.r[1] + 0.25) ? 1 : 0,
        f = { id: 'ecke-' + e.id, ecke: e.id, baum: e.baum, sucht: e.sucht, art: e.insel ? 'beet' : 'platz', name: e.name, m: q.m, r: q.r, w: 2 * q.r, d: 2 * q.r, g, ort: R.welt(...q.m).map(r2), grund: T(e.kurz) }, // prettier-ignore
        S = ENTHANG.stufe(L, q, eben),
        P = !S ? inWelt(ENTFORM.rund(q.m, q.r, 14)) : form === 'kreis' || form === 'fluss' ? inWelt(rundeEcken(S.P, 0.6)) : eckig(S.P); // prettier-ignore
      if (S) {
        const [a, b] = [R.welt(...q.m), R.welt(q.m[0] + S.vor[0], q.m[1] + S.vor[1])];
        Object.assign(f, { eben: S.art, hub: S.hub, hoehe: S.z, g: 0, az: Math.round((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 450) % 360 }); // prettier-ignore
      }
      nimm(f, R.maske(P), P);
      eckenDa.push(f);
      return (raum[f.id] = f);
    }

    // ---- a middle of gravel is a garden and no yard: islands of plants lie in it, a good metre of gravel all round each, and before the terrace it stays open. One goes round them, and
    // never sees the whole of it at once. K.inseln: what grows in them, one after the other
    function inseln() {
      const f = raum.mitte;
      if (!K.inseln || !f || f.art !== 'platz') return;
      const n = clamp(Math.round(f.m2 / 26), 1, 4),
        ganz = f.m2;
      f.loecher = [];
      for (let i = 0, zus = 0; i < n && zus < ganz * 0.36; i++) {
        const d = R.weite(maske(k => art[k] !== f.nr)),
          c = ENTFORM.kreis(L, d, {
            r: [1.65, 2.75], // (its own radius and the way round it)
            wert: q => (feld(dT, q.m[0], q.m[1]) < q.r + 0.9 ? 0 : (q.r / 2.75) * (0.55 + 0.45 * seite({ m: [(i % 2 ? -1 : 1) * q.m[0], 0] })) * (0.7 + 0.3 * (1 - achse(q)))), // prettier-ignore
          });
        if (!c) break;
        const r = c.r - 1,
          P = inWelt(
            form === 'diagonal' || form === 'gerade'
              ? ENTFORM.rund(c.m, r, 12)
              : ENTFORM.rund(c.m, r, 11).map((p, j) => [c.m[0] + (p[0] - c.m[0]) * (1 + 0.2 * Math.sin(j * 1.9 + i)), c.m[1] + (p[1] - c.m[1]) * (1 + 0.16 * Math.cos(j * 1.4 + 2 * i))]) // prettier-ignore
          ),
          g = nimm({ id: 'insel' + i, art: 'beet', name: 'Pflanzinsel', insel: true, pflanzung: K.inseln[i % K.inseln.length], m: c.m, r, drueber: true, grund: T('Inseln im Kies: Man geht um sie herum und sieht nie alles auf einmal. Auch zwischen den Pflanzen liegt Kies, er hält das Unkraut klein.') }, R.maske(P), P); // prettier-ignore
        f.loecher.push(P);
        zus += g.m2;
      }
      f.m2 = r2(zaehl(maske(k => art[k] === f.nr)) * R.q * R.q);
    }

    // ---- a wide slope stays a meadow, and a meadow alone is no picture: bands of what the template is about lie across it (K.baender: what grows in them, from the house downwards), each
    // at one height. Their roots hold the ground, and one sees them from the front, from the terrace as from below. They reach in from one side and then from the other: one walks through between them
    function baender() {
      const H = L.relief;
      if (!H || !K.baender) return;
      const hart = form === 'gerade' || form === 'achse' || form === 'diagonal',
        zu = (...A) => R.weite(maske(k => (art[k] ? A.includes(flaechen[art[k] - 1].art) : 0))),
        dW = zu('weg', 'bestand'),
        dP = zu('platz', 'terrasse', 'kueche', 'hof', 'spiel', 'wasser', 'stell'),
        S = 0.3; // (metres from one point of a line to the next)
      let nr = 0;
      for (const f of flaechen.filter(
        x => x.art === 'wiese' && x.m2 > 50 && !x.drueben && !x.basis && !x.zone && x.id !== 'vornMitte'
      )) {
        const M = maske(k => art[k] === f.nr);
        if (mittelVon(H.steil, M) < 0.14) continue;
        // down the slope (s) and along it (t), and how far the meadow reaches both ways
        let [x, y] = [0, 0];
        for (let k = 0; k < R.n; k++) if (M[k]) [x, y] = [x + H.gu[k], y + H.gv[k]];
        const l = Math.hypot(x, y) || 1,
          ab = [-x / l, -y / l],
          quer = [-ab[1], ab[0]],
          ort = (t, s) => [quer[0] * t + ab[0] * s, quer[1] * t + ab[1] * s],
          z = (t, s) => feld(H.z, ...ort(t, s));
        let [oben, unten, links, rechts] = [1e9, -1e9, 1e9, -1e9];
        for (let k = 0; k < R.n; k++) {
          if (!M[k]) continue;
          const p = R.ort(k),
            [s, t] = [ab, quer].map(a => p[0] * a[0] + p[1] * a[1]);
          [oben, unten, links, rechts] = [Math.min(oben, s), Math.max(unten, s), Math.min(links, t), Math.max(rechts, t)]; // prettier-ignore
        }
        const tief = unten - oben,
          m = (links + rechts) / 2,
          // (few and long ones, one behind the other like the lines of the hill itself; with straight lines closer and narrower)
          n = clamp(Math.floor(tief / (hart ? 4.6 : 5.6)), 1, 4) - (W.pflege < 2 ? 1 : 0),
          b = hart ? 1.5 : clamp(tief * 0.16, 1.6, 2.5);
        f.loecher = f.loecher || [];
        for (let i = 0; i < n; i++) {
          // the line at one height: from the middle of the meadow to both sides, never more than a step up or down at a time
          const anfang = oben + (tief * (i + 0.8)) / (n + 0.35),
            hoch = [-1, 0, 1].reduce((a, j) => a + z(m, anfang + j * 0.4), 0) / 3,
            Z = new Map([[0, anfang]]);
          for (const r of [1, -1])
            for (let j = r, s = anfang; m + j * S > links - S && m + j * S < rechts + S; j += r) {
              let [best, d] = [s, 1e9];
              for (let q = s - 0.3; q < s + 0.31; q += 0.1) {
                const e = Math.abs(z(m + j * S, q) - hoch) + 0.02 * Math.abs(q - s);
                if (e < d) [best, d] = [q, e];
              }
              Z.set(j, (s = best));
            }
          const J = [...Z.keys()].sort((a, c) => a - c),
            glatt = J.map((_, a) => mittelwert(J.slice(Math.max(0, a - 5), a + 6).map(j => Z.get(j)))),
            // (as wide as it gets it has to fit: off the ways, not under an old tree, and off what one sits on by as much as its wall needs)
            geht = J.map((j, a) =>
              [-1, 0, 1].every(c => {
                const k = R.zelle(...ort(m + j * S, glatt[a] + (c * b) / 2));
                return k >= 0 && M[k] && !L.krone[k] && dW[k] > 0.3 && dP[k] > 0.8;
              })
            );
          let [von, lang] = [0, 0];
          for (let a = 0, c = 0; a <= J.length; a++) {
            if (a < J.length && geht[a]) continue;
            if (a - c > lang) [von, lang] = [c, a - c];
            c = a + 1;
          }
          const ganz = lang * S,
            wie = Math.min(ganz > 5.2 ? ganz - 1.5 : ganz * 0.72, hart ? 20 : 14); // (the way through)
          if (wie < 3.4) continue;
          // from one side, then from the other
          const rechtsher = (i + (spiegel < 0 ? 1 : 0)) % 2 === 0,
            I = Array.from({ length: Math.min(lang, Math.round(wie / S) + 1) }, (_, a) =>
              rechtsher ? von + lang - 1 - a : von + a
            ),
            Q = [I[0], ...I.slice(1, -1).filter((_, a) => a % 3 === 2), I[I.length - 1]].map((a, c) => [m + J[a] * S, glatt[a] + (hart ? 0 : 0.4 * Math.sin(c * 0.95 + i * 2))]), // prettier-ignore
            // (where planting begins behind the meadow the two grow together)
            weiter = Q[0][0] + (rechtsher ? 0.7 : -0.7),
            k = R.zelle(...ort(weiter, Q[0][1]));
          if (k >= 0 && !art[k] && L.innen[k]) Q[0][0] = weiter;
          // (a short one that grows out of nothing would be a patch in the grass)
          else if (wie < 5 && !(k >= 0 && dW[k] < 0.8)) continue;
          // (a soft one swells and ends round, a straight one is as wide at its end as at its beginning)
          const halb = Q.map((_, c) => {
              const q = c / (Q.length - 1);
              return (b / 2) * (hart ? 1 : (q > 0.62 ? Math.sqrt(Math.max(0.09, 1 - ((q - 0.62) / 0.4) ** 2)) : 1) * (1 + 0.14 * Math.sin(c * 1.7 + i))); // prettier-ignore
            }),
            rund = v => Q.map((p, c) => ort(p[0], p[1] + v * halb[c])),
            [A, E] = [rund(-1), rund(1)],
            P = hart ? eckig([A[0], A[A.length - 1], E[E.length - 1], E[0]]) : inWelt([[...A[0], 1], ...A.slice(1), ...E.slice(1).reverse(), [...E[0], 1]]), // prettier-ignore
            drin = R.maske(P);
          const pflanzung = K.baender[nr % K.baender.length],
            [name, grund] = pflanzung === 'wolke' ? ['Grüne Welle', T('Immergrüne Sträucher, zu einer Welle quer zum Hang geschnitten, wie in den Hanggärten Japans. Darunter liegt Rinde.')] : ['Pflanzband', T('Ein Pflanzband quer zum Hang: Seine Wurzeln halten die Erde, und vom Haus wie von unten sieht man es von vorn.')]; // prettier-ignore
          nimm({ id: 'band' + nr, art: 'beet', name, band: true, still: true, in: f.nr, pflanzung, m: ort(...Q[Q.length >> 1]), linie: inWelt(Q.map(p => ort(...p))), b: r2(b), drueber: true, grund }, maske(k => drin[k] && M[k]), P); // prettier-ignore
          f.loecher.push(P);
          nr++;
        }
        f.m2 = r2(zaehl(maske(k => art[k] === f.nr)) * R.q * R.q);
      }
    }

    // ---- what is still wide open: meadow, orchard, grove – the wilder the farther from the house. Whole pieces with calm edges, never patches: what is too small stays planting
    function fuelle() {
      if (K.fuell && !K.fuell.length) return; // (no meadow: what is left is planted)
      const klein = Math.max(11, m2G * 0.016),
        E = erlaubt(clamp(rand * 0.55, 0.9, 1.7), 0.95, 1.1),
        w = form === 'diagonal' ? 45 : 0;
      let Z;
      if (form === 'fluss' || form === 'kreis') {
        const d = R.weite(maske(k => !E[k])),
          gross = d.reduce((x, y) => Math.max(x, y), 0);
        if (gross < 1.1) return;
        Z = ENTFORM.weich(L, E, clamp(gross * 0.4, 1, 2.6));
      } else {
        // all squares of some two metres that fit, together
        const g = ENTFORM.kacheln(L, E, w, (w ? mod * Math.SQRT1_2 : mod) * (mod > 0.8 ? 0.5 : 1)),
          n = Math.max(2, Math.ceil(2.1 / g.mod)),
          da = new Uint8Array(g.M * g.N);
        for (let j = 0; j + n <= g.N; j++)
          for (let i = 0; i + n <= g.M; i++)
            if (g.summe(i, i + n, j, j + n) === n * n) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) da[(j + y) * g.M + i + x] = 1; // prettier-ignore
        Z = maske(k => {
          if (!E[k]) return false;
          const [u, v] = R.ort(k),
            [x, y] = g.fach(u, v);
          return x >= 0 && y >= 0 && x < g.M && y < g.N && da[y * g.M + x];
        });
      }
      const Te = R.teile(Z),
        // (on a large plot the meadow has a part of its own: at the house what is left is lawn, or it is planted)
        St = Te.m2.map((m2, i) => ({ m2, i })).filter(q => q.m2 >= (teilung ? 45 : klein)).sort((a, b) => b.m2 - a.m2).slice(0, 7), // prettier-ignore
        arten = (
          W.schreber || (W.fest && W.fest.obst)
            ? ['obst', ...(K.fuell || ['wiese']).filter(a => a !== 'obst')]
            : K.fuell || ['wiese', 'obst']
        ).filter(a => !teilung || !teilung.zonen.some(z => z.art === { obst: 'obst', hain: 'wald' }[a]));
      let nr = 0;
      for (const q of St) {
        const X = maske(k => Te.nr[k] === q.i);
        let u = 0,
          v = 0,
          n = 0;
        for (let k = 0; k < R.n; k++)
          if (X[k]) {
            const p = R.ort(k);
            u += p[0];
            v += p[1];
            n++;
          }
        // (an orchard and a grove want room, everything smaller is one and the same meadow)
        // (on an allotment one small tree makes an orchard, where the border and the hut leave it room)
        const baum = W.schreber && X.some((v, k) => v && Math.min(L.dG[k], L.dH[k]) > 2.1),
          pass = arten.filter(a => (a === 'obst' ? (W.schreber ? baum : q.m2 > (W.fest && W.fest.obst ? 24 : 50)) && W.obst !== false : a === 'hain' ? q.m2 > 60 : a !== 'rasen' || q.m2 > 40)),
          was = W.schreber && pass.includes('obst') ? 'obst' : teilung && !pass.includes('hain') && !pass.includes('obst') ? 'rasen' : pass[0] === 'obst' && W.fest && W.fest.obst && !nr ? 'obst' : q.m2 > 50 ? pass[(nr + (arten[0] === 'wiese' ? 1 : 0)) % pass.length] || 'wiese' : 'wiese', // prettier-ignore
          f = { id: 'fuell' + nr, art: was, m: naechstesIn(X, [u / n, v / n]), name: { wiese: 'Blumenwiese', obst: 'Obstwiese', hain: 'Kleiner Hain', rasen: 'Zweiter Rasen' }[was] }; // prettier-ignore
        // (nobody pushes a mower up a bank)
        if (was === 'rasen' && L.relief && mittelVon(L.relief.steil, X) > 0.24) Object.assign(f, { art: 'wiese', name: 'Hangwiese', steil: true }); // prettier-ignore
        if (teilung && was === 'rasen') f.still = true;
        nimm(f, X);
        f.P =
          form === 'fluss' || form === 'kreis'
            ? umriss(X, { tol: 1.6 * R.q, ecke: 400 })
            : umriss(X, { tol: 1.1 * R.q, alleEcken: true });
        f.grund = f.steil ? T('Zu steil für den Mäher: hohes Gras voller Blüten, zweimal im Jahr geschnitten.') : { wiese: () => T('Zweimal im Jahr gemäht statt jede Woche. Hier darf es wilder werden als am Haus.'), obst: () => T('Obstbäume im Gras: Ernte ohne Beete, Schatten im Sommer.'), hain: () => T('Ein paar leichte Bäume über Farn und Waldmeister geben Tiefe und Kühle.'), rasen: () => T('Ein zweiter offener Raum, abgeschirmt vom ersten.') }[was](); // prettier-ignore
        raum[f.id] = f;
        nr++;
      }
    }
    // the cell of a piece nearest to a point (the middle of a bent piece can lie outside it)
    function naechstesIn(X, p) {
      let b = null,
        d = 1e9;
      const D = R.weite(X.map(v => 1 - v));
      for (let k = 0; k < R.n; k += 2) {
        if (!X[k]) continue;
        const o = R.ort(k),
          e = weit(o, p) - 2.5 * D[k];
        if (e < d) {
          d = e;
          b = o;
        }
      }
      return b || p;
    }

    // ---------------- 3 the ways ----------------
    // (without steps and with room for a wheelchair or a walking frame)
    function breiter(b, artW) {
      return W.stufenlos && artW !== 'tritt' ? Math.max(b, 1.3) : b;
    }
    function legWeg(artW, Lu, b, name, q = {}) {
      const weichW = form === 'fluss' || form === 'kreis',
        fassung = (P, eckig) => {
          const LW = inWelt(P.map(p => (eckig ? [p[0], p[1], 1] : [p[0], p[1]]))),
            dicht = weichW ? GBFORM.kurve(LW, false, 0.3) : LW;
          return { P, LW, dicht };
        };
      let g = fassung(Lu, !weichW);
      // (a curve through few points can swing over the border, into a wall or over the edge of a room it only passes: then more points, and at last corners)
      if (weichW && q.roh) {
        const eng = x => (passtHin(x.dicht, b) ? 0 : 100) + schaden(x.dicht.map(p => R.lok(p[0], p[1])), b, q.eigen); // prettier-ignore
        let s = eng(g);
        for (const [tol, eckig] of [
          [0.14, 0],
          [0.06, 0],
          [0.2, 1],
        ]) {
          if (!s) break;
          const h = fassung(ENTFORM_ecken(q.roh, tol), eckig),
            t = eng(h);
          if (t < s) [g, s] = [h, t];
        }
        // (a hand's breadth over the border: the two points beside that place move in as much)
        for (let i = 0; s && i < 4; i++) {
          const h = vomRand(g, b);
          if (!h) break;
          g = h;
          s = eng(g);
        }
      }
      g = bisKante(g, q.eigen, weichW);
      if (!g) return { fertig: true };
      if (weichW) g = geradeDurch(g, q, b);
      g = bisKante(g, q.eigen, weichW);
      if (!g) return { fertig: true };
      const { LW, dicht } = g;
      Lu = g.P;
      const Z = R.linie(dicht, b),
        f = { id: 'weg', art: 'weg', wart: artW, name, linie: LW, lu: Lu, dicht, b, drueber: true, eckig: form === 'gerade' || form === 'achse' || form === 'diagonal', grund: q.grund || '' }; // prettier-ignore
      // (a way lies on lawn, meadow and planting, never on a terrace, in a bed of vegetables or in water)
      for (let k = 0; k < R.n; k++) {
        const g = art[k] && flaechen[art[k] - 1];
        if (Z[k] && g && (umgeht(g) || !['rasen', 'wiese', 'obst', 'hain', 'beet', 'vorgarten'].includes(g.art))) Z[k] = 0; // prettier-ignore
        if (Z[k] && (zu(k) || L.wasser[k])) Z[k] = 0;
      }
      nimm(f, Z);
      // (an opening is as wide as the way in it: whoever branches off does so before or behind it)
      for (let k = 0; k < R.n; k++) if (tor[k] && !(art[k] && flaechen[art[k] - 1].art === 'weg')) tor[k] = 0;
      wege.push({ art: artW, L: LW, b, name, nr: f.nr });
      return f;
    }
    // a way begins and ends at the edge of its rooms, however coarse the raster is there → null: they touch, there is nothing between them to walk on
    function bisKante(g, eigen, weichW) {
      let { P, LW } = g,
        neu = false;
      for (const [nr, hinten] of [
        [(eigen || [])[1], true],
        [(eigen || [])[0], false],
      ]) {
        const f = nr && flaechen[nr - 1];
        if (!f || !f.P || !['kueche', 'hof', 'spiel', 'platz'].includes(f.art)) continue;
        const G = GBFORM.kurve(f.P, true, 0.3),
          A = hinten ? LW.map((p, i) => [p, P[i]]).reverse() : LW.map((p, i) => [p, P[i]]),
          rein = p => GBFORM.abstand(G, p[0], p[1]);
        if (rein(A[0][0]) < 0.06) continue;
        const i = A.findIndex(a => rein(a[0]) <= 0);
        if (i < 0) return null;
        const [innen, aussen] = [A[i - 1][0], A[i][0]];
        let [a, b] = [0, 1];
        for (let n = 0; n < 9; n++) {
          const t = (a + b) / 2;
          if (rein([innen[0] + (aussen[0] - innen[0]) * t, innen[1] + (aussen[1] - innen[1]) * t]) > 0) a = t;
          else b = t;
        }
        const k = [innen[0] + (aussen[0] - innen[0]) * b, innen[1] + (aussen[1] - innen[1]) * b],
          B = [
            [
              [...k, ...innen.slice(2)],
              [...R.lok(k[0], k[1]), ...A[i - 1][1].slice(2)],
            ],
            ...A.slice(i),
          ];
        if (B.length < 3 && weit(k, B[B.length - 1][0]) < 0.25) return null;
        if (hinten) B.reverse();
        LW = B.map(q => q[0]);
        P = B.map(q => q[1]);
        neu = true;
      }
      return neu ? { P, LW, dicht: weichW ? GBFORM.kurve(LW, false, 0.3) : LW } : g;
    }
    // (a bow drawn through few points meets a wall of today askew: a point before it and one behind, and it goes straight across, where the way was found to go through)
    function geradeDurch(g, q, b) {
      const RAUS = 0.9;
      for (const { p, u, sinus } of schnitte(q.roh ? inWelt(q.roh) : g.dicht)) {
        const da = schnitte(g.dicht).find(o => weit(o.p, p) < 2.5);
        if (!da || da.sinus > 0.8) continue;
        const v = (da.v[0] * -u[1] + da.v[1] * u[0] < 0 ? -1 : 1) * RAUS,
          [a, c] = [-1, 1].map(k => [r2(p[0] - u[1] * v * k), r2(p[1] + u[0] * v * k)]),
          // (its own points stay but those beside the opening, in front of it and behind each on its side)
          seite = o => (o[0] - p[0]) * -u[1] * v + (o[1] - p[1]) * u[0] * v,
          j = g.LW.findIndex(o => seite(o) > 0),
          N = [...g.LW.slice(0, j).filter((o, i) => !i || seite(o) < -1.6 * RAUS * RAUS), a, c, ...g.LW.slice(j).filter((o, i, L) => i === L.length - 1 || seite(o) > 1.6 * RAUS * RAUS)]; // prettier-ignore
        if (j < 1) continue;
        const h = { P: N.map(o => [...R.lok(o[0], o[1]), ...o.slice(2)]), LW: N, dicht: GBFORM.kurve(N, false, 0.3) },
          neu = schnitte(h.dicht).find(o => weit(o.p, p) < 1),
          eng = x => (passtHin(x.dicht, b) ? 0 : 100) + schaden(x.dicht.map(o => R.lok(o[0], o[1])), b, q.eigen); // prettier-ignore
        if (neu && neu.sinus > da.sinus && eng(h) <= eng(g)) g = h;
      }
      return g;
    }
    // where a line [[x, y] …] crosses a wall, a hedge, a fence of today: [{ d, p, u: along the wall, v: along the line, sinus: of the angle between them, s: along the wall }]
    function schnitte(W) {
      const aus = [];
      for (const d of L.site.linien || [])
        for (let i = 1, s = 0; i < d.L.length; s += weit(d.L[i - 1], d.L[i]), i++)
          for (let j = 1; j < W.length; j++) {
            const [a, c] = [d.L[i - 1], W[j - 1]],
              u = [d.L[i][0] - a[0], d.L[i][1] - a[1]],
              v = [W[j][0] - c[0], W[j][1] - c[1]],
              [lu, lv] = [Math.hypot(...u), Math.hypot(...v)],
              n = u[0] * v[1] - u[1] * v[0],
              t = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / (n || 1e-9),
              r = ((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) / (n || 1e-9);
            if (!n || t < 0 || t >= 1 || r < 0 || r >= 1) continue;
            aus.push({ d, p: [a[0] + u[0] * t, a[1] + u[1] * t], u: [u[0] / lu, u[1] / lu], v: [v[0] / lv, v[1] / lv], sinus: Math.abs(n) / lu / lv, s: s + lu * t }); // prettier-ignore
          }
      return aus;
    }
    // does a way of this width lie on the plot, beside the houses and past the trunks?
    function passtHin(dicht, b) {
      return dicht.every(p => {
        const l = R.lok(p[0], p[1]),
          k = R.zelle(l[0], l[1]);
        if (L.gate && weit(p, L.gate) < 1.2) return true;
        // (near the border the raster is too coarse: there it is measured)
        return (
          k >= 0 &&
          L.innen[k] &&
          (L.dG[k] > b / 2 + 0.3 || zumRand(p) >= b / 2 + 0.02) &&
          L.dH[k] >= b / 2 - 0.12 &&
          !zu(k) &&
          // (a trunk may stand in a cell beside the line: it is asked itself)
          !(L.site.trees || []).some(t => Math.abs(t[0] - p[0]) < 2 && weit(t, p) < b / 2 + 0.1)
        );
      });
    }
    function vomRand({ P, LW, dicht }, b) {
      let [m, q, n] = [0, null, null];
      for (const p of dicht) {
        if (L.gate && weit(p, L.gate) < 1.2) continue;
        const d = b / 2 + 0.02 - zumRand(p);
        if (d > m) [m, q] = [d, p];
      }
      if (!q || m > 0.15 || LW.length < 4) return null;
      // away from the border: where the distance grows
      const [gx, gy] = [zumRand([q[0] + 0.01, q[1]]) - zumRand([q[0] - 0.01, q[1]]), zumRand([q[0], q[1] + 0.01]) - zumRand([q[0], q[1] - 0.01])], // prettier-ignore
        l = Math.hypot(gx, gy);
      if (l < 1e-6) return null;
      n = [gx / l, gy / l];
      let j = 1;
      LW.forEach((_, i) => {
        if (i && ENTFORM.segD(q[0], q[1], LW[i - 1], LW[i]) < ENTFORM.segD(q[0], q[1], LW[j - 1], LW[j])) j = i;
      });
      const N = LW.map((p, i) => (i && i < LW.length - 1 && (i === j || i === j - 1) ? [p[0] + n[0] * (m + 0.02), p[1] + n[1] * (m + 0.02), ...p.slice(2)] : p)); // prettier-ignore
      return {
        P: N.map((p, i) => (N[i] === LW[i] ? P[i] : [...R.lok(p[0], p[1]), ...P[i].slice(2)])),
        LW: N,
        dicht: GBFORM.kurve(N, false, 0.3),
      };
    }
    function zumRand(p) {
      const G = L.site.boundary;
      return Math.min(...G.map((q, i) => ENTFORM.segD(p[0], p[1], G[(i || G.length) - 1], q)));
    }
    // a wall, a hedge, a fence of today stands where it is: a way goes round its end. Where that takes too long it goes through, straight across, and all the others after it use the
    // same opening (DURCH: worth so many metres of way for each metre of its thickness)
    const DURCH = 30,
      tor = new Uint8Array(R.n),
      zu = k => riegel[k] || (L.stamm[k] && !tor[k]);
    function oeffne(P, b) {
      const Q = P.filter(p => {
        const k = R.zelle(p[0], p[1]);
        return k >= 0 && L.linie[k] && !L.hart[k] && !tor[k];
      });
      if (Q.length)
        for (let k = 0; k < R.n; k++) if (L.linie[k] && Q.some(q => weit(q, R.ort(k)) < b / 2 + 0.45)) tor[k] = 1;
    }
    // rooms with things in them: a way that leads somewhere else passes beside them, with its whole width (and beside a lawn on a step of the slope: it would climb onto it and down again)
    const VOLL = ['kueche', 'hof', 'spiel', 'platz', 'stell', 'wasser', 'bach'];
    const fremd = (k, ...eigen) =>
      art[k] && !eigen.includes(art[k]) && !flaechen[art[k] - 1].gehbar && (flaechen[art[k] - 1].eben || VOLL.includes(flaechen[art[k] - 1].art) || umgeht(flaechen[art[k] - 1])) ? 1 : 0, // prettier-ignore
      // (nobody walks through a hollow full of iris, or over an island in the gravel)
      // (zu: behind a fence)
      umgeht = f => !!f.mulde || !!f.insel || !!f.zu;
    // b: how wide the way becomes, nr: the room it leads to
    function kosten(b = 1.2, nr = 0) {
      const Kf = new Float32Array(R.n).fill(1e9),
        halb = Math.max(0.6, b / 2),
        dM = raum.mitte ? R.weite(maske(k => art[k] === raum.mitte.nr)) : null,
        dMi = raum.mitte ? R.weite(maske(k => art[k] !== raum.mitte.nr)) : null,
        dW = R.weite(maske(k => art[k] && ['weg', 'bestand'].includes(flaechen[art[k] - 1].art))),
        dS = R.weite(maske(zu)),
        dF = R.weite(maske(k => fremd(k, nr))),
        nass = R.weite(L.wasser),
        // (a way does not pass where a swing goes to and fro: it comes to the end of the place, not to its long side)
        sp = raum.spiel && !raum.spiel.r && Math.max(raum.spiel.w, raum.spiel.d) >= 4.5 ? raum.spiel : null,
        spa = sp && (((sp.w >= sp.d ? 90 : 0) - (sp.quer ? 45 : 0)) * Math.PI) / 180,
        schwung = k => {
          const p = R.ort(k),
            x = p[0] - sp.m[0],
            y = p[1] - sp.m[1],
            l = Math.abs(x * Math.sin(spa) + y * Math.cos(spa)),
            q = Math.abs(x * Math.cos(spa) - y * Math.sin(spa));
          return l < Math.max(sp.w, sp.d) / 2 && q < 3.4;
        },
        // (the hedge along the border goes on beside it: a way crosses its line, but does not run in it)
        // (where there is room for both of them between the border and the house)
        inHecke = k => !!anHecke && L.gebiet[k] !== L.vorn && L.dG[k] < o.hecke + halb + 0.1 && L.dG[k] + L.dH[k] > o.hecke + 2 * halb + 0.3, // prettier-ignore
        // (a narrow garden has one way, and the others branch off it)
        eng = t.breite < 10 && wege.length ? 2.6 : 1;
      for (let k = 0; k < R.n; k++) {
        const quer = zu(k) && !L.hart[k];
        if (!L.innen[k] || L.bau[k] || (quer && !L.linie[k]) || L.wasser[k]) continue;
        const f = art[k] ? flaechen[art[k] - 1] : null;
        let c = 1.05;
        if (f)
          c = { terrasse: 0.05, bestand: 0.3, weg: 0.25, rasen: f.eben ? 6 : 1.35, wiese: 1.2, obst: 1.2, hain: 1.2, platz: f.gehbar ? 0.3 : f.ecke ? (f.nr === nr ? 1.2 : 7) : f.m2 < 6 ? 5 : 1.6, beet: umgeht(f) ? 14 : 3, kueche: 9, wasser: 1e9, bach: 1e9, spiel: 6, hof: f.voll && f.voll(R.ort(k)) ? 40 : 4 }[f.art] ?? 1.2; // prettier-ignore
        else {
          // (beside the house a fence runs along the border: it is not to stand on the way)
          c += L.dG[k] < (o.wand && L.dH[k] < 2.6 ? halb + 0.2 : 0.7) ? 2.2 : L.dG[k] < 1.2 ? 0.6 : 0;
          // (on a slope it matters more that it climbs gently: there the hedge becomes narrower beside it)
          c += inHecke(k) ? (anHecke[k] ? 3 : 1.8) * (L.relief ? 0.4 : 1) : 0;
          c += dS[k] < halb + 0.2 ? 5 : 0;
          c += L.dH[k] < halb - 0.15 ? 9 : L.dH[k] < halb + 0.02 ? 3 : L.dH[k] < halb + 0.3 ? 0.5 : 0;
          // (past a pond of today with dry feet: smoothing cuts a bend by a hand or two)
          c += nass[k] < halb + 0.2 ? 5 : nass[k] < halb + 0.6 ? 1.2 : 0;
        }
        // along the edge of the lawn it runs best: one line for two things
        // (but not squeezed in between the lawn and a wall)
        if (dM && !raum.mitte.eben && dM[k] > 0 && dM[k] < 0.95 && !f && L.dH[k] >= 0.7 && !inHecke(k)) c = 0.62;
        if (dMi && !raum.mitte.eben && f === raum.mitte && dMi[k] < 0.95) c = 0.85;
        // (through an opening with its whole width)
        if (tor[k] && dS[k] < b / 2) c += 8;
        // never two ways side by side: whoever is that near goes over
        if (dW[k] > 0 && dW[k] < 1.5 && (!f || f.art === 'rasen' || f.art === 'wiese')) c += 1.6;
        if (dF[k] > 0 && !(f && ['bestand', 'terrasse'].includes(f.art)))
          c += (dF[k] < b / 2 ? 4 : 0) + 6 * Math.max(0, b / 2 + 0.3 + MAUER - dF[k]);
        if (sp && f !== sp && !(f && ['weg', 'bestand', 'terrasse'].includes(f.art)) && schwung(k)) c += 3;
        Kf[k] = (f && ['weg', 'bestand', 'terrasse'].includes(f.art) ? c : c * eng) + (quer ? DURCH : 0);
      }
      return Kf;
    }
    // every cell of the raster in metres, as the ground will be: what has to stand level lies as high as the land in its middle, the terrace as high as at the house (grund/entwuerfe/
    // entw_hang.js digs it so). Asked for when the rooms are there, for the ways between them
    let hoehen = null;
    function hoehenfeld() {
      if (!hoch || hoehen) return hoehen;
      hoehen = new Float32Array(R.n);
      for (let k = 0; k < R.n; k++) hoehen[k] = hoch(R.welt(...R.ort(k))) / 100;
      flaechen.forEach((f, i) => {
        if (!f.eben && !['terrasse', 'platz', 'hof', 'spiel', 'kueche'].includes(f.art)) return;
        let [z, n] = [0, 0];
        if (f === ter && L.haus) [z, n] = [hoch(R.welt((tb.u0 + tb.u1) / 2, tb.v0)) / 100, 1];
        else for (let k = 0; k < R.n; k++) if (art[k] === i + 1) [z, n] = [z + hoehen[k], n + 1];
        if (n) for (let k = 0; k < R.n; k++) if (art[k] === i + 1) hoehen[k] = z / n;
      });
      return hoehen;
    }
    // … and on the ways that come down from the terrace, or climb from it, one is no farther yet than their steps have led
    function treppab() {
      const H0 = hoehenfeld();
      if (!H0) return null;
      const H = H0.slice(),
        z = H0[Math.max(0, R.zelle(tm[0], (tb.v0 + tb.v1) / 2))];
      for (let k = 0; k < R.n; k++) {
        if (!art[k] || flaechen[art[k] - 1].art !== 'weg') continue;
        const [u, v] = R.ort(k),
          d = 0.5 * Math.hypot(Math.max(tb.u0 - u, 0, u - tb.u1), Math.max(tb.v0 - v, 0, v - tb.v1));
        H[k] = clamp(H[k], z - d, z + d);
      }
      return H;
    }
    // q: { von: where it begins, vor: a point before that (the gate), grund }
    function fuehre(ziel, artW, b, name, q = {}) {
      const soll = breiter(b, artW);
      const Kf = kosten(soll, ziel.nr),
        nr = ziel.nr,
        nach = ziel.m || ziel;
      if (nr) for (let k = 0; k < R.n; k++) if (art[k] === nr && !(raum.hof && nr === raum.hof.nr && raum.hof.voll(R.ort(k)))) Kf[k] = 0.6; // prettier-ignore
      const w = ENTFORM.weg(L, Kf, q.von || aufTerrasse([clamp(nach[0], tb.u0 + 0.5, tb.u1 - 0.5), tm[1]]), nach, {
        gerade: form === 'gerade' || form === 'achse',
        knick: form === 'gerade' || form === 'achse' ? 2.2 : 1,
        frei: maske(k => art[k] && ['bestand', 'terrasse'].includes(flaechen[art[k] - 1].art)),
        hoehe: q.jaeh ? treppab() : hoehenfeld(),
        jaeh: q.jaeh,
        da: steilHier ? maske(k => art[k] && flaechen[art[k] - 1].art === 'weg') : null,
      });
      if (!w) return null;
      // cut off what lies on the terrace, on a way that is there, or in the room it leads to
      const dicht = [];
      for (let i = 1; i < w.length; i++) {
        const l = weit(w[i - 1], w[i]);
        for (let s = 0; s < l; s += 0.15) dicht.push([w[i - 1][0] + ((w[i][0] - w[i - 1][0]) * s) / l, w[i - 1][1] + ((w[i][1] - w[i - 1][1]) * s) / l]); // prettier-ignore
      }
      dicht.push(w[w.length - 1]);
      oeffne(dicht, soll);
      const da = p => {
          const k = R.zelle(p[0], p[1]);
          return k < 0 ? 0 : art[k];
        },
        // (a ready-made corner is grass: a way that has to cross one is laid there, too)
        fest = a =>
          a &&
          !(flaechen[a - 1].ecke && a !== nr) &&
          ['terrasse', 'bestand', 'weg', 'platz', 'hof', 'spiel', 'kueche', 'stell'].includes(flaechen[a - 1].art);
      let i1 = dicht.length - 1;
      while (i1 > 0 && da(dicht[i1]) === nr && nr) i1--;
      // pieces on open ground; between them one walks on what lies there already (a short gap, a way one crosses, does not part them)
      const auf = dicht.slice(0, i1 + 1).map(p => (fest(da(p)) ? 1 : 0)),
        glaette = (wert, laenge) => {
          for (let i = 0; i < auf.length;) {
            let j = i;
            while (j < auf.length && auf[j] === auf[i]) j++;
            if (auf[i] === wert && j - i < laenge && i > 0 && j < auf.length) auf.fill(1 - wert, i, j);
            i = j;
          }
        };
      const roh = auf.slice();
      glaette(0, 4);
      glaette(1, 5);
      // (it crosses another way right behind its beginning, and one gets there over what lies there already: then it begins on that one, and no two run side by side with a strip between them)
      for (let i = 1; i < auf.length; i++) {
        if (auf[i] || !auf[i - 1]) continue;
        for (let m = Math.min(i + 12, auf.length - 1); m > i && !auf[i]; m--) {
          const a = da(dicht[m]);
          if (roh[m] && a !== da(dicht[i - 1]) && a !== nr && flaechen[a - 1].art === 'weg' && !auf.slice(i, m).some(Boolean) && drueber(da(dicht[i - 1]), a, dicht[i - 1], dicht[m]) < 1.4 * (m - i) * 0.15 + 1) auf.fill(1, i, m); // prettier-ignore
        }
      }
      // (on a slope: a stub to a place has to be twice as long as the two lie apart, or its steps are none. Too short, it is looked for once more, and now every jump counts)
      const HF = q.jaeh || auf.filter(v => !v).length * 0.15 > 4 ? null : treppab();
      if (HF) {
        const z = i => HF[Math.max(0, R.zelle(...dicht[clamp(i, 0, dicht.length - 1)]))];
        for (let i = 0; i < auf.length; i++) {
          if (auf[i]) continue;
          let j = i;
          while (j < auf.length && !auf[j]) j++;
          const dz = Math.abs(z(i - 2) - z(j + 2));
          if (dz > 0.24 && dz > 0.5 * ((j - i) * 0.15 + 0.3)) return fuehre(ziel, artW, b, name, { ...q, jaeh: true });
          i = j;
        }
      }
      // (a meadow is no place one has to reach: right below a terrace that stands on a wall no ladder leads into it)
      if (artW === 'tritt' && nr && /^fuell/.test(flaechen[nr - 1].id)) {
        const H = hoehenfeld(),
          z = p => H[Math.max(0, R.zelle(p[0], p[1]))];
        if (H && Math.abs(z(dicht[0]) - z(dicht[i1])) > 0.5 * 0.15 * auf.filter(v => !v).length) return null;
      }
      let f = null;
      for (let i = 0; i < auf.length;) {
        let j = i;
        while (j < auf.length && auf[j] === auf[i]) j++;
        // (the last hand's breadth to the room one wants to reach is laid, too; a door with a way right before it needs no stub of its own)
        // (no short cut beside what lies there already: from a terrace to a way that meets it one walks over the two)
        const eins = !auf[i] && i > 0 && j < auf.length && drueber(da(dicht[i - 1]), da(dicht[j]), dicht[i - 1], dicht[j]) < 1.4 * (j - i) * 0.15 + 1; // prettier-ignore
        if (!auf[i] && !eins && ((j - i) * 0.15 >= 0.35 || (j === auf.length && (nr || !i)))) {
          const S = dicht.slice(Math.max(0, i - (j - i < 4 ? 4 : 2)), Math.min(dicht.length, j + (j - i < 4 ? 4 : 2))),
            i0 = i,
            // few corners, joined to what the piece comes from and goes to
            fassung = (tol, schieben) => {
              const e = ENTFORM_ecken(S, tol);
              anschliessen(e, i0 > 0 ? da(dicht[i0 - 1]) : 0, schieben);
              if (!i0 && q.vor) e.unshift(q.vor);
              if (j < auf.length) {
                e.reverse();
                anschliessen(e, da(dicht[j]), schieben);
                e.reverse();
              }
              return e;
            },
            t0 = form === 'gerade' || form === 'achse' ? 0.05 : 0.32;
          // (where that would lead through the corner of a wall, a trunk or water, it keeps closer to the line that was found)
          // (between a wall and the border it is as wide as there is room: nine tenths of a metre let a walking frame through)
          const eigen = [i0 > 0 ? da(dicht[i0 - 1]) : 0, j < auf.length ? da(dicht[j]) : nr];
          let e = null,
            s = 1e9,
            breit = soll;
          for (const c0 of soll > 0.95 ? [soll, 1.1, 0.9] : [soll]) {
            if (c0 > breit) continue;
            for (const [tol, schieben] of [
              [t0, true],
              [t0, false],
              [0.12, false],
              [0.04, false],
            ]) {
              const c = fassung(tol, schieben),
                x = schaden(c, c0, eigen);
              if (x < s) {
                e = c;
                s = x;
                breit = c0;
              }
              if (!s) break;
            }
            if (!s) break;
          }
          // (a strip of a room it only passes: the piece of way beside it moves over)
          // (with room for the wall between them, where there is any)
          let g = schaden(e, breit, eigen, true);
          for (const luft of g ? [MAUER, 0] : []) {
            const h = abruecken(e, breit + 2 * luft, eigen, !i0 && !!q.vor),
              x = h ? schaden(h, breit, eigen) : s,
              y = h ? schaden(h, breit, eigen, true) : g;
            if (x < s || (x === s && y < g)) [e, s, g] = [h, x, y];
          }
          f = legWeg(artW, e, breit, name, { ...q, eigen, roh: !i && q.vor ? [q.vor, ...S] : S });
        }
        i = j;
      }
      // (a way that only brushes the edge of the place with a corner of its own: a last step makes it an entrance)
      if (!f && nr && kontakt(nr) < 3 && i1 > 0)
        f = legWeg(artW, [dicht[Math.max(0, i1 - 5)], dicht[Math.min(dicht.length - 1, i1 + 4)]], soll, name, { ...q, eigen: [da(dicht[Math.max(0, i1 - 5)]), nr], roh: dicht.slice(Math.max(0, i1 - 5), i1 + 5) }); // prettier-ignore
      return f || { fertig: true };
    }
    // how many cells of an area lie side by side with something one walks on
    function kontakt(nr) {
      let n = 0;
      for (let k = 0; k < R.n; k++)
        if (art[k] === nr)
          for (const l of [k - 1, k + 1, k - R.nu, k + R.nu])
            if (l >= 0 && l < R.n && art[l] && art[l] !== nr && /^(terrasse|bestand|weg|platz|hof|stell|rasen)$/.test(flaechen[art[l] - 1].art)) n++; // prettier-ignore
      return n;
    }
    // from p on one area to q on another that lies against it: how far is that without leaving them?
    function drueber(a, b, p, q) {
      if (a === b) return weit(p, q);
      let kurz = 1e9;
      for (let k = 0; k < R.n; k++) {
        if (art[k] !== a) continue;
        const o = R.ort(k),
          w = weit(p, o) + weit(o, q);
        if (w < kurz && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => da2(o[0] + x * R.q, o[1] + y * R.q) === b)) kurz = w; // prettier-ignore
      }
      return kurz;
    }
    function da2(u, v) {
      const k = R.zelle(u, v);
      return k < 0 ? 0 : art[k];
    }
    // the same line with every straight piece moved sideways that takes a strip of a room beside it; anfang: its first point stays (the gate)
    function abruecken(e, b, eigen, anfang) {
      const G = flaechen
        .filter(g => g.P && g.P.length < 9 && VOLL.includes(g.art) && !eigen.includes(g.nr))
        .map(g => g.P);
      let da = false;
      const Z = kantig(eigen[1]),
        S = e.slice(1).map((c, i) => {
          const a = e[i],
            // (beside the room it leads to, too, until it turns in)
            H = Z && i < e.length - 2 ? [...G, Z] : G,
            l = weit(a, c) || 1e-9,
            n = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l],
            tief = (P, s, v = 0) => {
              const p = R.welt(a[0] + ((c[0] - a[0]) * s) / l + n[0] * v, a[1] + ((c[1] - a[1]) * s) / l + n[1] * v);
              return GBFORM.abstand(P, p[0], p[1]);
            };
          let m = 0;
          for (let s = 0; s <= l; s += 0.15)
            for (const P of H) {
              const d = tief(P, s) + b / 2 - 0.02;
              if (d > Math.abs(m) + 0.02 && d < 0.8) m = tief(P, s, 0.05) > tief(P, s, -0.05) ? -d : d;
            }
          if (m) da = true;
          return { a: [a[0] + n[0] * m, a[1] + n[1] * m], c: [c[0] + n[0] * m, c[1] + n[1] * m] };
        });
      if (!da) return null;
      return e.map((p, i) => {
        if (!i) return anfang ? p : S[0].a;
        if (i === e.length - 1) return S[i - 1].c;
        // (a corner lies where the two moved pieces meet)
        const [A, B] = [S[i - 1], S[i]],
          [ux, uy, vx, vy] = [A.c[0] - A.a[0], A.c[1] - A.a[1], B.c[0] - B.a[0], B.c[1] - B.a[1]],
          x = ux * vy - uy * vx;
        // (… or where they run on almost straight, or one of them has no length at all)
        if (Math.abs(x) <= 0.2 * Math.hypot(ux, uy) * Math.hypot(vx, vy))
          return [(A.c[0] + B.a[0]) / 2, (A.c[1] + B.a[1]) / 2];
        const t = ((B.a[0] - A.a[0]) * vy - (B.a[1] - A.a[1]) * vx) / x;
        return [A.a[0] + ux * t, A.a[1] + uy * t];
      });
    }
    // the outline of a room with straight edges one does not walk over
    function kantig(nr) {
      const f = nr && flaechen[nr - 1];
      return f && f.P && f.P.length < 9 && VOLL.includes(f.art) ? f.P : null;
    }
    // how many hand's breadths of a line run through something (its ends may touch a door, a gate, a wall)
    // eigen: the rooms it comes from and goes to; beside all others it keeps its width
    function schaden(e, b, eigen = [], streng = false) {
      let n = 0;
      const lang = GBFORM.laenge(e),
        ziel = streng && kantig(eigen[1]),
        haus = L.site.buildings.map(q => q.foot);
      for (let i = 1, s0 = 0; i < e.length; i++) {
        const l = weit(e[i - 1], e[i]);
        for (let s = 0.08; s < l; s += 0.15) {
          const m = [e[i - 1][0] + ((e[i][0] - e[i - 1][0]) * s) / l, e[i - 1][1] + ((e[i][1] - e[i - 1][1]) * s) / l], // prettier-ignore
            p = R.welt(m[0], m[1]);
          if ((L.site.trees || []).some(t => Math.hypot(t[0] - p[0], t[1] - p[1]) < b / 2 + 0.2)) n++;
          const [qx, qy] = [(-(e[i][1] - e[i - 1][1]) * b) / 2 / l, ((e[i][0] - e[i - 1][0]) * b) / 2 / l];
          for (const v of [-0.95, 0, 0.95]) {
            const z = R.zelle(m[0] + qx * v, m[1] + qy * v);
            if (z >= 0 && fremd(z, ...eigen)) n++;
          }
          // (to the centimetre, where a room with straight edges lies beside it)
          const nah = Math.max(-9, ...flaechen.map(g => (g.P && g.P.length < 9 && VOLL.includes(g.art) && !eigen.includes(g.nr) ? GBFORM.abstand(g.P, p[0], p[1]) : -9))) + b / 2; // prettier-ignore
          n += nah > 0.04 ? 1 : nah > 0.04 - MAUER ? 0.2 : 0;
          // (streng: it comes straight into the room it leads to, not along its edge)
          if (ziel && lang - s0 - s > 1 && GBFORM.abstand(ziel, p[0], p[1]) + b / 2 > 0.1 - MAUER / 2) n += 0.5;
          if (s0 + s < 0.9 || lang - s0 - s < 0.9) continue;
          const k = R.zelle(m[0], m[1]);
          if (
            k < 0 ||
            !L.innen[k] ||
            L.wasser[k] ||
            (zu(k) && !L.hart[k]) ||
            haus.some(P => GBFORM.abstand(P, p[0], p[1]) > 0.02 - b / 2)
          )
            n++; // prettier-ignore
          else if (o.wand && L.dH[k] < 2.6 && zumRand(p) < b / 2 + 0.17) n += 0.3;
        }
        s0 += l;
      }
      return n;
    }
    function anschliessen(e, a, schieben = true) {
      const f = a && flaechen[a - 1],
        M = f && (f.lu || (f.linie && f.linie.map(p => R.lok(p[0], p[1]))));
      if (!M || e.length < 2) return;
      let best = null;
      for (let i = 1; i < M.length; i++) {
        const p = M[i - 1],
          q = M[i],
          l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 || 1,
          s = clamp(((e[0][0] - p[0]) * (q[0] - p[0]) + (e[0][1] - p[1]) * (q[1] - p[1])) / l2, 0, 1),
          z = [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])],
          d = weit(z, e[0]);
        if (!best || d < best.d) best = { d, z, u: [(q[0] - p[0]) / Math.sqrt(l2), (q[1] - p[1]) / Math.sqrt(l2)] };
      }
      if (best.d > 1.6) return;
      const v = [e[1][0] - e[0][0], e[1][1] - e[0][1]],
        l = Math.hypot(...v) || 1,
        gleich = Math.abs((v[0] * best.u[0] + v[1] * best.u[1]) / l) > 0.97;
      if (gleich && schieben && e.length > 2) {
        // it runs on in the same direction: on the same line then
        const n = [-best.u[1], best.u[0]],
          h = (e[0][0] - best.z[0]) * n[0] + (e[0][1] - best.z[1]) * n[1];
        e[0] = [e[0][0] - h * n[0], e[0][1] - h * n[1]];
        e[1] = [e[1][0] - h * n[0], e[1][1] - h * n[1]];
      } else if (gleich) e[0] = best.z;
      // (it begins there already: no point twice)
      else if (best.d > 0.01) e.unshift(best.z);
    }
    // (a line in the world with as few points as it needs)
    function duenn(P, tol) {
      return ENTFORM_ecken(P, tol).map(p => [r2(p[0]), r2(p[1]), ...(p[2] ? [1] : [])]);
    }
    function ENTFORM_ecken(P, tol) {
      // Douglas–Peucker on an open line
      const aus = [P[0]],
        teil = (i, j) => {
          let w = -1,
            d = tol;
          for (let l = i + 1; l < j; l++) {
            const e = ENTFORM.segD(P[l][0], P[l][1], P[i], P[j]);
            if (e > d) {
              d = e;
              w = l;
            }
          }
          if (w >= 0) {
            teil(i, w);
            teil(w, j);
          } else aus.push(P[j]);
        };
      teil(0, P.length - 1);
      return aus;
    }

    // the way of the rain: from the corner of the house where the downpipe is, in a shallow bed of gravel between field stones, to the hollow. It gives way to everything; under paving and
    // under a way it runs through a pipe. No corner from which it finds a short way: a pipe all along
    function rinne(ziel) {
      const b = 0.55,
        Kf = new Float32Array(R.n).fill(1e9),
        // (in the open it lies on grass and planting; what it may pass beneath costs more)
        OFFEN = ['rasen', 'wiese', 'obst', 'hain'],
        UNTER = { weg: 2.6, terrasse: 3, platz: 3, stell: 3, bestand: 3 };
      for (let k = 0; k < R.n; k++) {
        if (!L.innen[k] || L.bau[k] || L.wasser[k] || L.stamm[k] || L.dG[k] < 0.8) continue;
        const f = art[k] && flaechen[art[k] - 1];
        if (f && f !== ziel && ((!OFFEN.includes(f.art) && !UNTER[f.art]) || umgeht(f))) continue;
        // (never between the terrace and the garden)
        const [u, v] = R.ort(k);
        if (u > tb.u0 - 0.4 && u < tb.u1 + 0.4 && v > tb.v0 && v < tb.v1 + 3.2) continue;
        Kf[k] = !f || f === ziel ? 1 : f.ecke ? 6 : UNTER[f.art] || (f.art === 'rasen' ? 1.7 : 1.2);
      }
      let best = null;
      const F = L.haus.foot,
        sinn = Math.sign(F.reduce((s, a, i) => s + a[0] * F[(i + 1) % F.length][1] - F[(i + 1) % F.length][0] * a[1], 0)) || 1; // prettier-ignore
      F.forEach((c, i) => {
        // (half a metre out of the corner, away from both of its walls)
        const [a, z] = [F[(i + F.length - 1) % F.length], F[(i + 1) % F.length]],
          n = [a, z].map((p, j) => {
            const l = (weit(p, c) || 1) * (j ? 1 : -1) * sinn;
            return [(p[1] - c[1]) / l, -(p[0] - c[0]) / l];
          }),
          s = R.lok(c[0] + (n[0][0] + n[1][0]) * 0.42, c[1] + (n[0][1] + n[1][1]) * 0.42),
          k = R.zelle(s[0], s[1]);
        if (k < 0 || Kf[k] > 1e8) return;
        const w = ENTFORM.weg(L, Kf, s, ziel.m, { knick: 0.5, hoehe: hoehenfeld() });
        if (!w || w.length < 2) return;
        const l = GBFORM.laenge(w);
        if (l < 15 && (!best || l < best.l)) best = { w: [s, ...w.slice(1)], l };
      });
      if (!best) return null;
      // (a hand's breadth into the hollow, and in pieces where a way lies across)
      const D = [];
      for (let i = 1; i < best.w.length; i++) {
        const [p, q] = [best.w[i - 1], best.w[i]],
          l = weit(p, q);
        for (let s = 0; s < l; s += 0.15) D.push([p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l]);
      }
      const ende = D.findIndex(p => GBFORM.abstand(ziel.P, ...R.welt(p[0], p[1])) > 0.3),
        S = ende < 0 ? D : D.slice(0, ende + 1),
        St = [[]];
      for (const p of S) {
        const k = R.zelle(p[0], p[1]);
        if (k >= 0 && art[k] && UNTER[flaechen[art[k] - 1].art]) St.push([]);
        else St[St.length - 1].push(p);
      }
      const da = St.filter(T => T.length > 6);
      // (more of it under the paving than in the open: then it is a pipe)
      if (da.reduce((n, T) => n + T.length, 0) < 0.55 * S.length) return null;
      const teile = da.flatMap(T => {
        let LW, dicht;
        // (a curve through few points may swing out: then more points)
        for (const tol of [0.22, 0.1, 0.04]) {
          LW = inWelt(ENTFORM_ecken(T, tol));
          dicht = GBFORM.kurve(LW, false, 0.25);
          if (dicht.every(p => zumRand(p) > b / 2 + 0.06 && L.site.buildings.every(h => GBFORM.abstand(h.foot, p[0], p[1]) < -b / 2 - 0.04))) break; // prettier-ignore
          LW = null;
        }
        if (!LW) return [];
        const f = {
          id: 'rinne',
          art: 'rinne',
          name: 'Kiesbett für den Regen',
          linie: LW,
          dicht,
          b,
          drueber: true,
          grund: '',
        };
        const Z = R.linie(dicht, b);
        for (let k = 0; k < R.n; k++) if (Z[k] && art[k] && !OFFEN.includes(flaechen[art[k] - 1].art)) Z[k] = 0;
        return [nimm(f, Z)];
      });
      return teile.length ? teile : null;
    }

    // ---- what is about water has it on a slope from above: it comes up between stones, runs from basin to basin and falls into the pond (gbau/gb_hangbach.js). From the terrace one sees it
    // come, and hears it. It gives way to everything; where no free strip of some metres lies above the pond there is none
    function bach() {
      const See = raum['ecke-teich'] || (raum.wasser && raum.wasser.P ? raum.wasser : null);
      if (!See || !hoch || !planer || W.kinder || !((ENTBEREICH.THEMA[K.id] || {}).teich >= 1)) return null;
      const B = See.ecke ? ENTECKEN.bild(See) : { wasser: See.P.map(p => [p[0], p[1]]), fest: [] };
      if (!B || !B.wasser) return null;
      const b = 1.2,
        OFFEN = ['rasen', 'wiese', 'obst', 'hain'],
        // (beside the hedge, not under it: its leaves would cover the water)
        HE = o.hecken === false ? null : ENTPFLANZ.randhecke(L, K, W, o, { duenn: !!o.duenn }),
        rand = b / 2 + (HE ? HE.m + HE.b / 2 + 0.3 : 0.6) + 0.5 * R.q,
        // how much green stays between it and the next thing; in the pond's own corner it only keeps off what stands there
        fremdes = R.weite(maske(k => L.bau[k] || (L.wasser[k] && art[k] !== See.nr) || L.stamm[k] || (art[k] && art[k] !== See.nr && !OFFEN.includes(flaechen[art[k] - 1].art)))), // prettier-ignore
        festes = B.fest.map(Q => R.maske(Q)),
        vomDeck = R.weite(maske(k => festes.some(F => F[k]))),
        gut = maske(k => L.innen[k] && (!L.vorn || L.gebiet[k] !== L.vorn) && L.dG[k] > rand && L.dH[k] > b / 2 + 0.9 && fremdes[k] > b / 2 + 0.15 && vomDeck[k] > 0.45), // prettier-ignore
        zelle = p => {
          const k = R.zelle(...R.lok(p[0], p[1]));
          return k >= 0 && gut[k] ? k : -1;
        },
        U = GBFORM.kurve(B.wasser, true, 0.7),
        n = U.length,
        m = [U.reduce((s, p) => s + p[0] / n, 0), U.reduce((s, p) => s + p[1] / n, 0)],
        vorn = aufTerrasse([tm[0], tb.v1]),
        vornW = R.welt(...vorn),
        // how high the ground lies once the pond stands on its level step, in metres: a bank of one in one and a half round it (src/grund/entwuerfe/entw_hang.js). On the step itself nothing falls
        luft = See.ecke ? 0.3 : 0.5,
        [zSee, nSee] = R.maske(See.P).reduce(([z, j], drin, k) => (drin ? [z + hoch(R.welt(...R.ort(k))) / 100, j + 1] : [z, j]), [0, 0]), // prettier-ignore
        eben = zSee / (nSee || 1),
        hoehe = p => {
          const d = Math.max(0, -GBFORM.abstand(See.P, p[0], p[1]) - luft) / 1.5;
          return clamp(hoch(p) / 100, eben - d, eben + d);
        },
        // from a point uphill, step by step, as far as it is free and never runs down again: each(way, its height)
        hinauf = (von, r, bis, h, je) => {
          for (let d = 0.35; d <= bis + 1e-6; d += 0.35) {
            const p = [von[0] + r[0] * d, von[1] + r[1] * d],
              k = zelle(p);
            if (k < 0) return null;
            const z = hoehe(p);
            if (z < h.hoch - 0.06 || z > h.z + 0.3) return null; // (nor over a wall)
            h.z = z;
            h.hoch = Math.max(h.hoch, z);
            h.n++;
            if (z < eben + 0.05) h.flach += 0.35;
            if (sicht[k]) h.seh++;
            if (herz) h.herz += herz[k] / herzM;
            if (je) je(d, z, h);
          }
          return h;
        },
        RI = Array.from({ length: 24 }, (_, g) => [Math.cos((g * Math.PI) / 12), Math.sin((g * Math.PI) / 12)]),
        // how deep in the open middle a place lies, 0 … 1: a lawn is one piece, and water runs along its edge, not through its heart
        herz = raum.mitte ? R.weite(maske(k => art[k] !== raum.mitte.nr)) : null,
        herzM = herz ? herz.reduce((a, b) => Math.max(a, b), 0.1) : 1,
        // where one walks to from the terrace: the brook lies across as few of these as can be
        gaenge = Object.values(raum).filter(f => f && f.m && /^(platz|kueche|hof|spiel)$/.test(f.art)).map(f => [f, R.welt(...f.m)]), // prettier-ignore
        quert = (p, q, [f, z]) => {
          const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          return s(vornW, z, p) * s(vornW, z, q) < 0 && s(p, q, vornW) * s(p, q, z) < 0 ? (f === See ? 2 : 1) : 0;
        };
      let best = null;
      for (const q of U) {
        // (two hands over the water, out over the shore, and there it may bend once)
        const l0 = weit(q, m) || 1,
          u = [q[0] + ((m[0] - q[0]) * 0.2) / l0, q[1] + ((m[1] - q[1]) * 0.2) / l0];
        for (let g = 0; g < 24; g++) {
          if ((q[0] - m[0]) * RI[g][0] + (q[1] - m[1]) * RI[g][1] < 0.3 * l0) continue;
          for (const l of [1.05, 2.1, 3.15]) {
            const h = hinauf(u, RI[g], l, { z: eben, hoch: eben, n: 0, seh: 0, flach: 0, herz: 0 });
            if (!h) break;
            const knie = [u[0] + RI[g][0] * l, u[1] + RI[g][1] * l];
            for (let w = -6; w <= 6; w++) {
              const r = RI[(g + w + 24) % 24];
              hinauf(knie, r, 11, { ...h }, (d, z, q) => {
                const p = [knie[0] + r[0] * d, knie[1] + r[1] * d],
                  lang = l + d,
                  frei = lang - q.flach,
                  fall = z - eben;
                if (frei < 3.6 || fall < Math.max(0.55, 0.07 * frei)) return;
                const mitte = R.lok(knie[0] + (r[0] * d) / 2, knie[1] + (r[1] * d) / 2),
                  wert = 0.3 * Math.min(1, frei / 7) + 0.25 * (q.seh / q.n) + 0.2 * glocke(weit(mitte, vorn), 5, 7) + 0.25 * Math.min(1, fall / 1.6) - 0.35 * (q.herz / q.n) - 0.03 * q.flach - 0.02 * Math.abs(w) - 0.12 * gaenge.reduce((s, z) => s + Math.max(quert(u, knie, z), quert(knie, p, z)), 0); // prettier-ignore
                if (!best || wert > best.wert) best = { wert, u, knie, r, d };
              });
            }
          }
        }
      }
      if (!best) return null;
      // it winds as far as there is room; never a straight ditch where it need not be one
      const quer = [-best.r[1], best.r[0]],
        bei = (t, a) => [0, 1].map(i => r2(best.knie[i] + best.r[i] * best.d * (1 - t) + quer[i] * a)),
        // a bend every three and a half metres, now to one side, now to the other, the wider ones further up
        nB = best.d > 2.5 ? Math.max(2, Math.round(best.d / 3.5)) : 0,
        BG = Array.from({ length: nB }, (_, i) => [(i + 1.08 - 0.16 * (i % 2)) / (nB + 1), (i % 2 ? -0.75 : 1) * (1 - 0.1 * i)]), // prettier-ignore
        unten = weit(best.knie, best.u) + 0.1;
      for (const a of nB ? [0.7, -0.7, 0.5, -0.5, 0.3, -0.3, 0.15, -0.15, 0] : [0]) {
        const LW = [bei(0, 0), ...BG.map(([t, v]) => bei(t, v * a)), best.knie.map(r2), best.u.map(r2)],
          dicht = GBFORM.kurve(LW, false, 0.25);
        let tief = Infinity; // (so far down it has come: from there it may not climb by more than a hand)
        // (only what winds: the last piece, over the shore, is the straight one that was found free)
        if (a && !dicht.every(p => weit(p, best.u) < unten || (zelle(p) >= 0 && hoehe(p) < tief + 0.08 && (tief = Math.min(tief, hoehe(p))) < 1e9))) continue; // prettier-ignore
        const f = {
            id: 'bach',
            art: 'bach',
            name: T('Bachlauf'),
            linie: LW,
            dicht,
            b,
            drueber: true,
            stein: K.id === 'japanisch' ? 'grau' : 'kalk', // (that of the garden's other rocks)
            grund: T('Oben kommt das Wasser zwischen Steinen heraus und fällt von Becken zu Becken in den Teich.'),
          },
          // (half a metre of grass stays on both sides: a bed beside it would hide it from whoever sits)
          Z = R.linie(dicht, b + 1 + R.q);
        for (let k = 0; k < R.n; k++) if (Z[k] && (!L.innen[k] || L.bau[k])) Z[k] = 0;
        for (let k = 0; k < R.n; k++) if (Z[k] && art[k] && !OFFEN.includes(flaechen[art[k] - 1].art)) Z[k] = 0;
        return (raum.bach = nimm(f, Z));
      }
      return null;
    }

    // ---------------- 4 the side to the street ----------------
    function vorgarten() {
      const g = L.gate ? R.lok(...L.gate) : null,
        // (a small one: the way up to the door, bins and bicycles at the gate, one planting with one tree)
        // (from the gate round the house: where that way leaves the front garden has to be known before the beds are laid)
        klar = L.vorn && L.m2[L.vorn] <= 80 && ENTVORN.lege(Z0, { gang: g && o.wand ? hinaus(g) : null, breit: breiter(1, 'neben') }), // prettier-ignore
        // (a step before the door – half of one where the border is that near)
        e0 = L.eingang ? R.lok(L.eingang.x, L.eingang.y) : null,
        e1 = L.eingang ? R.lok(L.eingang.ax ?? L.eingang.x, L.eingang.ay ?? L.eingang.y) : null,
        e = e1 && feld(L.dG, e1[0], e1[1]) < 0.75 ? [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2] : e1,
        direkt = g && e && weit(g, e) < 2.4;
      if (klar);
      else if (direkt) {
        const f = legWeg('haupt', [rein(g).vor || g, e], breiter(1.2), 'Weg zur Haustür', {
          grund: T('Vom Tor geradewegs zur Tür.'),
        });
        if (f && f.m2) f.vorn = true;
      } else if (g && e) {
        const f = fuehre(Object.assign([e[0], e[1]], { m: e }), 'haupt', L.vorn && L.m2[L.vorn] < 30 ? 1.2 : 1.4, 'Weg zur Haustür', { ...rein(g), grund: T('Breit genug, dass zwei nebeneinander gehen, auch mit Einkauf.') }); // prettier-ignore
        if (f && f.m2) f.vorn = true;
      }
      // from the gate round the house into the garden, for the wheelbarrow
      if (g) {
        const f = fuehre({ m: tm, nr: ter.nr }, 'neben', 1, 'Weg ums Haus', { ...rein(g), grund: T('Vom Tor in den Garten, ohne durchs Haus zu müssen. Einen Meter breit für die Schubkarre.') }); // prettier-ignore
        if (f && f.m2) f.vorn = true;
        if (klar && klar.gang && f && f.nr === flaechen.length) weiterAb(klar.gang, f);
      }
      if (klar) return klar.weiter();
      if (!L.vorn || L.m2[L.vorn] < 14) return;
      // bins and bicycles by the way in, not under a window
      // (the raster is coarse: half a cell more than the way is wide, so that nothing of it lies in the place)
      const wegeZ = flaechen.filter(f => f.art === 'weg').map(f => R.linie(f.dicht, f.b + R.q)),
        E = maske(k => L.gebiet[k] === L.vorn && frei[k] && !art[k] && !wegeZ.some(Z => Z[k]) && L.dG[k] >= (L.m2[L.vorn] > 40 ? 1.35 : 0.4) && L.dH[k] >= 0.5), // prettier-ignore
        g2 = ENTFORM.kacheln(L, E, 0, L.modul / 2),
        tor = g || [0, 0],
        q = ENTFORM.rechteck(g2, { w: [1.8, 3], d: [0.9, 2], m2: [1.8, 4.5], wert: p => 0.6 * Math.exp(-weit(p.m, tor) / 5) + 0.4 * (p.m2 / 4.5) }) || ENTFORM.rechteck(g2, { w: [0.9, 2], d: [1.8, 3], m2: [1.8, 4.5], wert: p => 0.6 * Math.exp(-weit(p.m, tor) / 5) + 0.4 * (p.m2 / 4.5) }); // prettier-ignore
      if (q) {
        const P = eckig(q.P);
        raum.stell = nimm({ id: 'stell', art: 'stell', name: 'Räder und Tonnen', m: q.m, w: q.w, d: q.d, grund: T('Nah am Tor, eingewachsen, damit sie nicht das Erste sind, was man sieht.') }, R.maske(P), P); // prettier-ignore
      }
      // a deep front garden gets an open middle of its own
      if (L.m2[L.vorn] > 60) {
        const b0 = besetzt(0.9),
          E2 = maske(k => VG[k] && frei[k] && !b0[k] && L.dG[k] >= 1.3 && L.dH[k] >= 1.3), // (on a large plot only what lies before the door)
          Z = groesstes(ENTFORM.weich(L, E2, 1.2));
        if (zaehl(Z) * R.q * R.q > 14) {
          raum.vornMitte = nimm({ id: 'vornMitte', art: 'wiese', name: 'Blumenrasen', grund: T('Vor dem Haus offen und freundlich, mit wenig Arbeit.') }, Z); // prettier-ignore
          raum.vornMitte.P = umriss(Z, form === 'fluss' || form === 'kreis' ? { tol: 1.6 * R.q, ecke: 400 } : { alleEcken: true, tol: 1.6 * R.q }); // prettier-ignore
        }
      }
    }
    // the straight piece g along the wall ends where f, the way round the house, leaves it; both of one paving become one way
    function weiterAb(g, f) {
      const weichW = form === 'fluss' || form === 'kreis',
        [a, e] = [g.lu[0], g.lu[g.lu.length - 1]],
        l = weit(a, e),
        u = [(e[0] - a[0]) / l, (e[1] - a[1]) / l],
        t = p => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1],
        quer = p => (p[1] - a[1]) * u[0] - (p[0] - a[0]) * u[1], // (metres beside its line)
        vor = s => [a[0] + u[0] * s, a[1] + u[1] * s];
      let P = f.lu.map(p => p.slice());
      if (Math.abs(quer(P[0])) > 0.6) P.reverse();
      const t0 = Math.min(l, t(P[0])),
        q0 = quer(P[0]);
      if (Math.abs(q0) > 0.6 || t0 < 1) return;
      // (what goes on along the wall first moves onto its line)
      if (Math.abs(quer(P[1])) < 0.45 && Math.abs(t(P[1]) - t(P[0])) > 2 * Math.abs(quer(P[1]) - q0)) [P[1][0], P[1][1]] = vor(t(P[1])); // prettier-ignore
      const eins = !g.belag && g.b === f.b,
        Lu = eins ? [a, ...(weichW ? [vor(Math.max(0.5, t0 - 0.9))] : []), vor(t0), ...P.slice(1)] : [a, vor(t0)],
        LW = inWelt(Lu.map((p, i) => (weichW && eins && i > 1 ? [p[0], p[1]] : [p[0], p[1], 1]))),
        dicht = weichW && eins ? GBFORM.kurve(LW, false, 0.3) : LW,
        Z = R.linie(dicht, g.b, !eins);
      for (let k = 0; k < R.n; k++) {
        const da = art[k] === g.nr || (eins && art[k] === f.nr);
        if (da && !Z[k]) art[k] = 0;
        else if (da || (Z[k] && !art[k] && L.innen[k] && !L.bau[k])) art[k] = g.nr;
      }
      Object.assign(g, { lu: Lu, linie: LW, dicht, eckig: f.eckig });
      const wg = wege.find(w => w.nr === g.nr);
      if (wg) wg.L = LW;
      if (!eins) return;
      flaechen.pop();
      wege.splice(
        wege.findIndex(w => w.nr === f.nr),
        1
      );
    }
    // the last point of the way from the gate to the terrace that still lies in the front garden, or null
    function hinaus(g) {
      const w = ENTFORM.weg(L, kosten(1, ter.nr), rein(g).von || g, tm, { gerade: form === 'gerade' || form === 'achse', knick: 1, frei: maske(k => art[k] === ter.nr) }); // prettier-ignore
      let p = null;
      for (let i = 1; w && i < w.length; i++) {
        const l = weit(w[i - 1], w[i]);
        for (let s = 0; s <= l; s += 0.1) {
          const q = [0, 1].map(j => w[i - 1][j] + ((w[i][j] - w[i - 1][j]) * s) / (l || 1)),
            k = R.zelle(q[0], q[1]);
          if (k >= 0 && L.gebiet[k] === L.vorn) p = q;
        }
      }
      return p;
    }
    // the gate lies on the border: the way begins there square to it, and is free to turn a metre inside
    function rein(g) {
      const bd = L.site.boundary.map(p => R.lok(p[0], p[1]));
      let b = null;
      bd.forEach((a, i) => {
        const c = bd[(i + 1) % bd.length],
          d = ENTFORM.segD(g[0], g[1], a, c),
          l = weit(a, c);
        if (l > 0.3 && (!b || d < b.d)) b = { d, a, u: [(c[0] - a[0]) / l, (c[1] - a[1]) / l] };
      });
      const t = (g[0] - b.a[0]) * b.u[0] + (g[1] - b.a[1]) * b.u[1],
        f = [b.a[0] + t * b.u[0], b.a[1] + t * b.u[1]], // the foot of the gate on the border
        gut = p => {
          const k = R.zelle(p[0], p[1]);
          return k >= 0 && L.innen[k] && !L.bau[k] && !L.stamm[k] && !L.wasser[k];
        };
      for (const s of [1, -1])
        for (const e of [1.1, 0.8, 0.6]) {
          const n = [-b.u[1] * s, b.u[0] * s],
            p = [f[0] + n[0] * e, f[1] + n[1] * e];
          if (gut(p)) return { von: p, vor: [f[0] + n[0] * 0.45, f[1] + n[1] * 0.45] }; // (its end is round: that reaches the gate)
        }
      return { von: g };
    }

    // where the ways go through something of today that has no opening there: [{ typ, id, p, b }]
    function durchgaenge() {
      const aus = [];
      for (const w of wege)
        for (const { d, p, s } of schnitte(GBFORM.kurve(w.L, false, 0.2))) {
          const k = R.zelle(...R.lok(...p));
          if (k < 0 || !L.innen[k] || L.hart[k] || (d.tor !== undefined && Math.abs(s - d.tor) < 0.6)) continue;
          const da = aus.find(q => q.id === d.id && weit(q.p, p) < 1.6);
          if (da) da.b = Math.max(da.b, w.b);
          else aus.push({ typ: d.typ, id: d.id, p, b: w.b });
        }
      return aus;
    }

    let steilHier = false; // (does a middle have to be dug out of a slope here? Asked once the house is on its ground)
    // ---------------- a small garden is drawn, not looked for ----------------
    // (a plot in a colony has no front garden: from the gate past the hut onto the terrace, laid before the beds beside it)
    const zumTor = () => {
      const g = L.gate && R.lok(...L.gate);
      return g ? fuehre({ m: tm, nr: ter.nr }, 'neben', 1, 'Weg zum Tor', { ...rein(g), grund: T('Vom Tor zur Laube, einen Meter breit für die Schubkarre.') }) : null; // prettier-ignore
    };
    if (nurVorn ? klein.vorn : zeichner && zeichner.lege(Object.assign(Z0, { tb, ter, zumTor }))) {
      yield;
      if (!nurVorn && !W.nurGarten && !klein.tor) vorgarten();
      // (the garden's own way leads on to the shed that stands at its end today, and is paved alike all the way)
      const ende = !nurVorn && klein.ende;
      for (const d of L.tueren) {
        const weiter = ende && ende.tor === d,
          // (up to the door, not only to where one stands before it)
          m = d.an ? [0, 1].map(i => d.an[i] + (weiter ? 0.3 : 0.38) * (d.m[i] - d.an[i])) : d.m,
          von = weiter ? ende.p : nurVorn || d.haupt ? null : ENTKLEIN.abzweig(Z0, m),
          f = von && !weiter ? legWeg('neben', [von, m], 0.9, `Weg: ${d.name}`, { eigen: [art[R.zelle(...von)], 0] }) : fuehre({ m }, d.haupt ? 'haupt' : 'neben', weiter ? 0.9 : d.b || 1, `Weg: ${d.name}`, von ? { von } : {}); // prettier-ignore
        if (weiter && f && f.nr) f.belag = ende.belag;
      }
      yield;
      for (const f of flaechen) if (f.art === 'weg' && f.linie && !f.eigen) for (const hinten of [false, true]) einmuenden(f, hinten); // prettier-ignore
      if (!nurVorn)
        for (const f of flaechen)
          if (f.art === 'weg' && !f.eigen && !f.bestand)
            f.belag =
              ende && ende.tor && f.name === `Weg: ${ende.tor.name}` ? ende.belag : klein.wegbelag || ENTKLEIN.belag(K);
      hinein();
      return fertig(null, klein.statt || {});
    }

    // ---------------- all together ----------------
    // (an axis that has no room on this plot is no idea for it)
    // (water follows the ground: where somebody says it stands, the pond comes before the lawn)
    // (where the garden is about a pond with a jetty that one goes there, entwurf_ecken.js wert: two waters in one house garden are two puddles)
    if (weiher) SETZE.weiher();
    else if (alt && !alt.fern) alterTeich();
    else if (
      W.wasser &&
      L.nass &&
      !(teilung && teilung.zonen.some(z => z.art === 'teich')) &&
      !(W.ecken || []).some(e => e.haupt && ENTECKEN.BRINGT[e.id] === 'wasser')
    )
      SETZE.wasser();
    // (what the garden is about is seen from the terrace: the hollow chooses its place, the lawn lies round it)
    if (K.mulde && !SETZE.mulde()) return null;
    // the corners of the theme: on a large plot those that want to be farther out go into the part they belong to (entwurf_ausbau.js), at most three stay at the house
    const ecken = [],
      eckenWeit = [];
    // (a part may be large and nowhere wide: what the garden is about goes there only if it finds its round place in it, with a way beside it, and a fire far enough from the border)
    const breitGenug = (e, nr) => R.weite(maske(k => teilung.nr[k] !== nr)).some((d, k) => d >= e.r[0] + 1.5 && (!e.feuer || L.dG[k] > 6.6)); // prettier-ignore
    for (const e of W.ecken || []) {
      // (the large pond is what the one with the jetty stands for)
      if (ENTECKEN.BRINGT[e.id] === 'wasser' && !e.m && ((weiher && raum.wasser) || alt)) continue;
      // (on a steep slope no part has a level place so wide: what the garden is about stays at the house, where the ground is laid in steps)
      const passt = teilung && !e.m && !(e.haupt && L.relief && L.typ.hang > 0.12) && (ENTBEREICH.ECKEN[e.id] || []).some(a => teilung.zonen.some((z, i) => z.art === a && ENTBEREICH.fasst(z.m2, e.r[0], e.haupt) && (!e.haupt || breitGenug(e, i + 1)))); // prettier-ignore
      (passt && (e.nah > 12 || ecken.length > 1) ? eckenWeit : ecken).push(e);
    }
    const haupt = ecken.find(e => e.haupt);
    // (W.fest: what somebody asked for; W.muss: what the template cannot do without)
    const F = { ...W.muss, ...W.fest };
    steilHier = !!L.relief && ENTHANG.steil(L, maske(k => G[k] && L.frei[k] && !art[k]), dT, clamp(m2G * 0.3, 12, 200)) > 0.5; // prettier-ignore
    if (raum.wasser && raum.wasser.see) amTeich(haupt, F);
    if (
      form === 'achse' &&
      !(
        K.mitte &&
        amHang(
          maske(k => G[k] && L.frei[k] && !art[k]),
          clamp(m2G * 0.3, 12, 200)
        )
      )
    ) {
      if (!achsenGarten()) return null;
    } else {
      // (an allotment is there for its beds: they choose first, and the lawn gets what they leave)
      const vorher = (W.schreber && SETZE.kueche(), merke());
      // (on a slope level ground is what is dear: the piece the garden is about takes the first step, the middle lies round it)
      if (haupt && !haupt.m && !raum['ecke-' + haupt.id] && steilHier && !Object.values(W.fest || {}).some(Boolean)) ecke(haupt); // prettier-ignore
      mitte();
      // (a hut somebody asks for, and the lawn leaves no room for it: then the hut chooses first. A sauna that has a part of its own on a large plot stands there, with its tub and its deck; any
      // other one rather chooses before the lawn than stand nearer to the house than five metres)
      const sauna = W.haus === 'sauna',
        eigen = sauna && !!teilung && teilung.zonen.some(z => z.art === 'ruhe');
      if (F.haus && !eigen && !SETZE.haeuschen(0, sauna && 'nie')) {
        const nachher = merke();
        let da = false;
        for (const [nur, nah, dahinter] of sauna
          ? [
              [0, 'nie'],
              [0, true, true],
              [0, true],
              [2.1, true],
            ]
          : [[0], [2.1]]) {
          // prettier-ignore
          stand(dahinter ? nachher : vorher);
          if ((da = SETZE.haeuschen(nur, nah) && (dahinter || mitte()))) break;
        }
        if (!da) stand(nachher);
      }
      // (the same for what the template is about: a hammock garden has a hammock. Where the middle leaves no room for it, it chooses first, and the middle lies beside it –
      // as long as that is still a middle)
      else if (
        haupt &&
        !haupt.m &&
        !raum['ecke-' + haupt.id] &&
        raum.mitte &&
        !Object.values(W.fest || {}).some(Boolean)
      ) {
        // prettier-ignore
        const nachher = merke(),
          f0 = ecke(haupt);
        // (on a large plot it is as large as it may be: a pond one sees as a pond, a table for everybody)
        if (f0 && gesehen(f0) && !(teilung && f0.r < 0.9 * haupt.r[1])) stand(nachher);
        else {
          // (it found room only beside the house or behind it: nobody would see from the terrace what this garden is about. Then it chooses first as well: on a large plot in its full size, if
          // so much of the middle is left that it is one)
          const { m2, nr } = raum.mitte,
            wo = { drin: R.weite(maske(k => art[k] !== nr)), dran: R.weite(maske(k => art[k] === nr)) },
            geht = gross => {
              stand(vorher);
              const f = ecke(haupt, { ...wo, gross });
              return f && (!f0 || gesehen(f)) && mitte() && raum.mitte.m2 >= Math.min(0.6 * m2, gross ? 120 : 1e9);
            };
          if (!(teilung && geht(true)) && ((f0 && gesehen(f0)) || !geht(false))) stand(nachher);
        }
      }
    }
    // (what has a part of its own on a large plot needs no room at the house)
    const teil = new Set(teilung ? teilung.zonen.map(z => z.art) : []);
    // (a sandpit and a tree house nobody asked for, they came with the form of the garden, stay away where a part of it is a pond: a fence belongs between small children and open water)
    if (W.spiel && teil.has('teich') && !W.fest.spiel && !W.kinder) W.spiel = false;
    // (a part to play in far out is for those who build dens: the small ones have their sand where somebody on the terrace sees them)
    const spielNah = !!teilung && teilung.zonen.some(z => z.art === 'spiel' && weit(z.mitte || z.m, [(tb.u0 + tb.u1) / 2, tb.v1]) < 22); // prettier-ignore
    const schonDa = id => (({ kueche: 'nutz', hof: 'werk', spiel: spielNah ? 'spiel' : '', wasser: 'teich', feuer: 'fest' })[id] || (id === 'haeuschen' && ({ sauna: 'ruhe', gewaechs: 'nutz', werkstatt: 'werk' })[W.haus])); // prettier-ignore
    // what somebody asked for chooses its place first, the big things before the small ones; an arbour is a seat already, and takes the place of one
    const zuerst = [F.haus && 'haeuschen', F.haus && W.haus === 'pavillon' ? null : 'ziel', F.gemuese && 'kueche', F.wasser && 'wasser', F.spiel && 'spiel', F.feuer && 'feuer'].filter(Boolean), // prettier-ignore
      folge = [
        ...(zuerst.length > 1 ? zuerst : []),
        ...(W.schreber ? ['kueche'] : []),
        ...(K.raeume || ['ziel', 'kueche', 'hof', 'spiel', 'wasser', 'feuer', 'haeuschen']),
      ];
    yield;
    // (what a corner brings along needs no room of its own beside it, and what a part of a large plot is there for none in the house garden)
    const BRINGT = ENTECKEN.BRINGT,
      eckeDazu = e => {
        const f = raum['ecke-' + e.id] || ecke(e),
          was = f && BRINGT[e.id];
        if (was && !raum[was]) raum[was] = f;
        return f;
      },
      setzeRaeume = function* (L0) {
        for (const id of L0)
          if (
            !raum[id] &&
            SETZE[id] &&
            !teil.has(schonDa(id)) &&
            !(id === 'ziel' && raum.haeuschen && W.haus === 'pavillon' && t.garten < 420)
          ) {
            // prettier-ignore
            SETZE[id]();
            yield;
          }
      };
    // (where somebody has put a corner it stands, and all else goes round it)
    for (const e of ecken) if (e.m && !e.haupt) eckeDazu(e);
    // what the template is about comes right after what somebody asked for; where one sits there, it is the second place of the garden
    if (haupt) {
      yield* setzeRaeume(zuerst.length > 1 ? zuerst.filter(id => id !== 'ziel' && id !== BRINGT[haupt.id]) : []);
      const f = eckeDazu(haupt);
      // (no room for it: then what it is about comes as small as the plot has it – a fire of its own, or a bowl)
      if (!f && BRINGT[haupt.id]) W[BRINGT[haupt.id]] = true;
      if (f && haupt.sitz && !raum.ziel && (t.garten < 700 || haupt.nah >= 7)) raum.ziel = f;
    }
    yield* setzeRaeume(folge.filter(id => !ecken.some(e => BRINGT[e.id] === id && !raum[id] && e !== haupt)));
    for (const e of ecken) if (!raum['ecke-' + e.id]) eckeDazu(e);
    yield* setzeRaeume(folge);
    // (the house garden of a large plot has room for two small places more: coffee in the morning sun, herbs near the kitchen)
    if (teilung)
      for (const id of ['fruehstueck', 'kraeuterspirale']) {
        const E = ENTECKEN.finde(id);
        if ((W.ecken || []).some(e => e.id === id) || eckenDa.length > 2) continue;
        const f = ecke({ ...E, wert: (k, m) => (feld(dT, ...m) < 3 ? 0 : ENTECKEN.wert(E, L, k, m, dT)) });
        if (f) f.az = Math.round((100 + 90) % 360);
      }
    // no room for a fire of its own: a bowl stands by the seat
    if (
      W.feuer &&
      !raum.feuer &&
      raum.ziel &&
      !raum.ziel.bank &&
      !raum.ziel.ecke &&
      feld(L.dH, raum.ziel.m[0], raum.ziel.m[1]) > 3.5
    ) {
      raum.ziel.feuerschale = true;
      raum.ziel.grund += ' ' + T('Für einen eigenen Feuerplatz ist es zu eng, eine Feuerschale steht hier.');
    }
    // (a new pond although there is one: said, and why)
    const neuesWasser = planer && !alt && [raum.wasser, raum['ecke-teich']].find(f => f && !f.bestand),
      winzig = neuesWasser && ENTTEICH.finde(L, G, true);
    if (winzig) neuesWasser.grund += ' ' + T('Der Teich von heute bleibt. Mit {m2} m² ist er zu klein, um daran zu sitzen.', { m2: Math.max(1, Math.round(winzig.m2)) }); // prettier-ignore
    inseln();
    if (alt && !(alt.becken && alt.fern) && !(raum.wasser || {}).zaun) bucht();
    fuelle();
    yield;
    // (water runs where the slope wants it, and a way can go round: so the brook comes first)
    bach();
    // ways: first the one people walk every day, then the others; they branch off what is there
    const schmaler = t.garten < 160;
    if (raum.hof) hofVorn(raum.hof);
    if (raum.ziel) fuehre(raum.ziel, 'haupt', schmaler ? 0.9 : 1.2, 'Gartenweg', { grund: T('Von der Terrasse zum Sitzplatz, am Rand der offenen Mitte entlang.') }); // prettier-ignore
    yield;
    if (!W.nurGarten) vorgarten();
    yield;
    for (const [id, b, name] of [
      ['hof', schmaler ? 0.8 : 1, 'Weg zum Arbeitshof'],
      ['kueche', schmaler ? 0.8 : 1, 'Weg zum Küchengarten'],
      ['haeuschen', 1, 'Weg zum Gartenhaus'],
      ['platte', 1, 'Weg zur Pergola'],
      ['feuer', 0.9, 'Weg zum Feuerplatz'],
      ['spiel', 0.8, 'Weg zum Spielplatz'],
    ])
      // prettier-ignore
      if (raum[id] && !raum[id].ecke) fuehre(id === 'hof' ? { nr: raum.hof.nr, m: raum.hof.vor } : raum[id], 'neben', b, name);
    // whoever has a door of today gets a way to it
    for (const d of L.tueren) fuehre({ m: d.m }, d.haupt ? 'haupt' : 'neben', d.b || 1, `Weg: ${d.name}`, d.haupt ? { grund: T('Von der Terrassentür um die Ecke zum großen Platz.') } : {}); // prettier-ignore
    for (const f of flaechen.filter(x => x.ecke && x.art === 'platz' && x !== raum.ziel))
      fuehre(f, 'neben', 0.9, `Weg: ${f.name}`);
    // (berries want to be picked, and a lawn on a step of the slope has a bank all round it: each needs a way of its own where none and no terrace touches it)
    // (… and so does the ground before a gate, unless a lawn or a meadow comes up to it, and the open middle where it lies apart from the terrace)
    for (const f of flaechen.filter(
      x => (x.ecke && x.art === 'beet') || x.eben || x.tor || x === raum.mitte || x === raum.ufersitz
    )) {
      const d = R.weite(maske(k => art[k] === f.nr)),
        an = f.eben || f === raum.mitte ? /^(weg|terrasse|platz|hof|bestand)$/ : f === raum.ufersitz ? /^(rasen|weg|terrasse|hof|bestand)$/ : f.tor ? /^(rasen|wiese|obst|weg|platz|hof|bestand)$/ : /^(rasen|weg|terrasse|platz|hof|spiel|bestand)$/; // prettier-ignore
      let nah = false;
      for (let k = 0; k < R.n && !nah; k++)
        nah = d[k] < 0.7 && art[k] && art[k] !== f.nr && an.test(flaechen[art[k] - 1].art);
      if (nah) continue;
      if (f.m)
        fuehre(f, f.eben || f.tor ? 'neben' : 'tritt', f.eben || f.tor ? 1 : 0.8, f.tor ? 'Weg zur Garage' : `Weg: ${f.name}`); // prettier-ignore
      else {
        // (an open middle with a free outline knows no centre: the way leads to where it is widest)
        const T = R.weite(maske(k => art[k] !== f.nr));
        fuehre({ nr: f.nr, m: R.ort(T.reduce((b, t, k) => (t > T[b] ? k : b), 0)) }, 'neben', 1, `Weg: ${f.name}`);
      }
    }
    for (const f of flaechen.filter(x => /^fuell/.test(x.id))) if (f.m2 > 30) fuehre(f, 'tritt', 0.7, 'Pfad');
    if (alt) gasse();
    // (across what the ways have left of a slope)
    baender();
    // the parts of a large plot get what they are there for (entwurf_ausbau.js)
    yield;
    // (what the garden is about and found no room at the house looks for it out there as well)
    const thema = [...(haupt && !flaechen.some(f => f.ecke === haupt.id) ? [haupt] : []), ...eckenWeit].map(e => e.id);
    const ausbau = teilung && (yield* ENTAUSBAU.schritte({ L, K, W, o, thema, see: alt && alt.fern && !alt.becken ? alt : null, form, mod, art, flaechen, wege, raum, teilung, tm, tb, dT, sicht, nimm, maske, inWelt, eckig, umriss, umrisse, feld, mittel, kosten, legWeg, ecken: ENTFORM_ecken, duenn, anschliessen })); // prettier-ignore
    yield;
    for (const f of flaechen) if (f.art === 'weg' && f.linie) for (const hinten of [false, true]) einmuenden(f, hinten);
    if (raum.mulde && L.haus) raum.mulde.rinne = rinne(raum.mulde);
    // on a slope a stair that finds no room between two places stands on the lower one, before the wall of the upper (grund/formen/formen_rein.js davor):
    // so many metres the way then goes on into that room, at its beginning and at its end
    hinein();
    function hinein() {
      const hoch3 = hoehenfeld();
      for (const f of hoch3 ? flaechen : []) {
        if (f.art !== 'weg' || !f.linie || f.linie.length < 2) continue;
        const Q = GBFORM.kurve(f.linie, false, 0.15).map(p => R.lok(p[0], p[1])),
          lang = GBFORM.laenge(Q),
          z = p => {
            const k = R.zelle(p[0], p[1]);
            return k < 0 ? null : hoch3[k];
          };
        const an = P => P[0].map((c, i) => c + ((c - P[1][i]) * 0.3) / (weit(P[0], P[1]) || 1)), // a foot behind its end
          enden = [Q, Q.slice().reverse()].map(an);
        f.hinein = enden.map((p, i) => {
          const g = flaechen[da2(p[0], p[1]) - 1],
            [hier, dort] = [z(p), z(enden[1 - i])],
            h =
              !g || !['terrasse', 'kueche', 'hof', 'spiel', 'platz'].includes(g.art) || hier === null || dort === null
                ? 0
                : dort - hier;
          return h > 0.12 && h > 0.5 * lang ? Math.ceil(h / 0.17) * 0.32 + 0.6 : 0;
        });
      }
    }
    // the yard has its back to the nearest border, there stand shed and compost: hinten (g: where its front looks, r: the way back), vor: the middle of the free strip in front of them,
    // voll(p): does a point lie where things stand?
    function hofVorn(f) {
      const h = [[0, [0, -1]], [90, [-1, 0]], [180, [0, 1]], [270, [1, 0]]].map(([g, r]) => ({ g, r, d: feld(L.dG, f.m[0] + (r[0] * f.w) / 2, f.m[1] + (r[1] * f.d) / 2) })).sort((a, b) => a.d - b.d)[0], // prettier-ignore
        tief = (h.r[0] === 0 ? f.d : f.w) / 2;
      f.hinten = h;
      f.vor = [f.m[0] - h.r[0] * (tief - 0.45), f.m[1] - h.r[1] * (tief - 0.45)];
      f.voll = p => tief + (p[0] - f.m[0]) * h.r[0] + (p[1] - f.m[1]) * h.r[1] > 0.9;
    }
    // a way ends at the edge of the room it leads to, not somewhere among the beds and chairs in it; a soft one swings in square to that edge, so that no wedge stays open beside it
    function einmuenden(f, hinten) {
      const vorher = f.linie.slice(),
        S = hinten ? vorher.slice().reverse() : vorher,
        Q = GBFORM.kurve(S, false, 0.1),
        umriss = g => (g.ring ||= GBFORM.kurve(g.P, true, 0.25)),
        raum = flaechen.find(g => g.P && ['terrasse', 'kueche', 'hof', 'spiel', 'platz'].includes(g.art) && GBFORM.abstand(umriss(g), Q[0][0], Q[0][1]) > 0.05); // prettier-ignore
      if (!raum) return;
      const U = umriss(raum),
        tief = Q.map(p => GBFORM.abstand(U, p[0], p[1])),
        j = tief.findIndex(v => v <= 0);
      if (j < 1 || j > Q.length - 3) return;
      const t = tief[j - 1] / (tief[j - 1] - tief[j] || 1),
        c = [0, 1].map(i => Q[j - 1][i] + (Q[j][i] - Q[j - 1][i]) * t),
        // the edge it comes to, and the way straight in
        k = U.reduce((b, p, i) => {
          const d = ENTFORM.segD(c[0], c[1], p, U[(i + 1) % U.length]);
          return d < b.d ? { d, i } : b;
        }, { d: 1e9, i: 0 }).i, // prettier-ignore
        [a, b] = [U[k], U[(k + 1) % U.length]],
        l = weit(a, b) || 1,
        n0 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
        vz = GBFORM.drin(U, c[0] + n0[0] * 0.05, c[1] + n0[1] * 0.05) ? 1 : -1,
        n = [n0[0] * vz, n0[1] * vz],
        m = Math.min(Q.length - 1, j + 3),
        w = weit(Q[m], c) || 1,
        schief = 1 - ((c[0] - Q[m][0]) * n[0] + (c[1] - Q[m][1]) * n[1]) / w,
        // the points that make the line, those behind the edge
        von = S.findIndex(p => {
          let [i, d] = [0, 1e9];
          Q.forEach((q, e) => {
            const g = weit(q, p);
            if (g < d) [i, d] = [e, g];
          });
          return i > j + 3;
        }),
        R0 = von < 0 ? [S[S.length - 1]] : S.slice(von),
        eck = S[0][2] ? [1] : [],
        // (a long bow keeps its shape: a point of the old line, a good step behind the edge)
        halt = Q[Math.min(Q.length - 1, j + 13)],
        R1 = eck.length || weit(R0[0], c) < 2.6 ? R0 : [halt.slice(0, 2).map(r2), ...R0],
        punkt = d => [r2(c[0] + n[0] * d), r2(c[1] + n[1] * d), ...eck];
      // (where the line stays what it was it needs no second look: a trunk it passes half way is not the business of its end)
      const gilt = p => passtHin([p], f.b) || Q.some((q, i) => i && ENTFORM.segD(p[0], p[1], Q[i - 1], q) < 0.12);
      for (const neu of [
        ...(schief > 0.03 && weit(R1[0], c) > 0.9 ? [[punkt(0.03), punkt(-0.45), ...R1]] : []),
        [punkt(0.03), ...R1],
      ]) {
        const dicht = GBFORM.kurve(neu, false, 0.3);
        if (GBFORM.laenge(neu) < 0.2 || !dicht.slice(1).every(gilt)) continue; // prettier-ignore
        f.linie.splice(0, f.linie.length, ...(hinten ? neu.slice().reverse() : neu));
        f.lu = f.linie.map(p => R.lok(p[0], p[1]));
        f.dicht = f.dicht === vorher ? f.linie : GBFORM.kurve(f.linie, false, 0.3);
        return;
      }
    }
    // (rooms of the house garden that have a part of their own on a large plot: what stands for them)
    const statt = {};
    for (const z of ausbau ? ausbau.zonen : []) {
      const r = { nutz: 'kueche', werk: 'hof', spiel: 'spiel', teich: 'wasser', fest: 'feuer', ruhe: 'haeuschen' }[z.art],
        f = { teich: z.wasser, nutz: z.garten, werk: z.garten, ruhe: z.garten }[z.art] || (z.art === 'fest' ? z.raeume.find(q => q.ecke === 'feuerplatz') : z.raeume[0]); // prettier-ignore
      if (r && f && !raum[r] && !(r === 'haeuschen' && W.haus !== 'sauna')) statt[r] = f;
      if (f && !raum.haeuschen && ((W.haus === 'gewaechs' && z.art === 'nutz') || (W.haus === 'werkstatt' && z.art === 'werk'))) statt.haeuschen = f; // prettier-ignore
    }
    return fertig(ausbau, statt);
    // the rest is planted
    function fertig(ausbau, statt) {
      const rest = maske(k => L.innen[k] && !L.bau[k] && !L.wasser[k] && !art[k] && !(teilung && teilung.land[k]));
      return { K, L, W, o, art, flaechen, wege, kulissen, durch: durchgaenge(), bauten, raum, rest, rand, garten: G, gartenM2: m2G, dT, sicht, tief, tb, bereiche: teilung, ausbau, statt, terrasse: ter, umriss, inWelt, eckig, form: klein.linie || form, mod, klein, nurVorn: nurVorn && !!klein.vorn, gezeichnet: !!klein.gelegt }; // prettier-ignore
    }
  }
  const entwirf = (L, K, W, o) => ENTFORM.ende(schritte(L, K, W, o));
  return { entwirf, schritte };
})();

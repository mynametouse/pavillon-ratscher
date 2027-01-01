// ===================== entwurf 2: reading a plot before anything is drawn (ENTLAGE, pure) =====================
// What a landscape architect notes on the first walk round: how big, how wide, which way it faces, where one comes in, where one steps out into the garden, where the sun
// is at noon and in the evening, who looks in, what falls away, what stays. Works for every plot and every latitude; needs nothing but the plain object the idea
// generator reads too (grund/grund_ideen.js ideenOrt, gg/gg_ideen.js site0): boundary, buildings [{ key, name, foot, h }], doors [{ key, x, y, ax, ay }] (the first one
// leads into the garden), gate, lane, trees [[x, y, r, h, kind]], neigh, belag, wege, reserve, bach, things, linien (walls, hedges, fences of today), boden, ort { lat }.
//   ENTLAGE.lies(site, info)   → L   site.nass: where water stands after a cloudburst (docs/planer/karte.md)   info: what somebody added by hand (ENTFRAGEN: { kueche, eingang, blick: [[x, y]], einblick: [[x, y]], laut: [[x, y]], nass: [[x, y]] })
//     L.R the grid, masks L.innen .bau .hart .wasser .stamm (trunks, walls, hedges, fences) .linie (of these all but the trunks) .frei, fields L.dG (to the border) .dH (to a house) .sonne (hours in May) .abend .morgen (hours) .schau (0 … 1 seen by neighbours)
//     L.gebiet 1 before the garden door, 2 behind the house, 3 left, 4 right of it     L.vorn the one with the gate (0: the gate lies in the garden itself)
//     L.klein the small things of today: [{ name, P, G (in the grid), K its box there, tisch }]
//     L.relief how high and how steep every cell lies (entwurf_relief.js), null on level ground
//     L.erde { art: 'sand' | 'lehm' | 'schluff' | 'ton' | 'moor', ph, nass, stein, kalk } the soil, {} where nobody knows it     L.schutz the protected areas the plot lies in [{ art, name, anteil }]
//     L.typ { form, schmal, winkel, hang, ... }   L.modul the grid of the house (metres)   L.befund [{ id, satz, folge }]
//     L.hof { m2, zuviel } how much of the garden proper is yard today (site.belag, art 'hof')
//   ENTLAGE.ohneWege(L), ohneHof(L)   the same plot when terrace and ways of today may go, when its yard may get smaller; N.rueckbau { terrasse, wege, hof, von }: what goes
import { GBFORM } from '../gbau/gb_form.js';
import { ENTRASTER } from './entwurf_raster.js';
import { ENTRELIEF } from './entwurf_relief.js';
import { ENTSCHNITT } from './entwurf_schnitt.js';
import { ENTWORTE } from './entwurf_worte.js';
export const ENTLAGE = (() => {
  const RAD = Math.PI / 180,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    richt = az => [Math.sin(az * RAD), Math.cos(az * RAD)],
    kompass = v => (Math.atan2(v[0], v[1]) / RAD + 360) % 360,
    WORT = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'],
    himmel = az => WORT[Math.round(az / 45) % 8];
  // the sun at a local solar hour: { hoch, az } in degrees (dek: its declination that day)
  function sonnenstand(lat, dek, stunde) {
    const la = lat * RAD,
      d = dek * RAD,
      H = (stunde - 12) * 15 * RAD,
      hoch = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H)),
      az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(d) * Math.cos(la)) / RAD + 180;
    return { hoch: hoch / RAD, az: (az + 360) % 360 };
  }
  // hours of sun: what stands around as heights on a grid of a metre, and from every place a look towards the sun, hour by hour
  function sonnenfeld(site, R, innen, lat) {
    const bd = site.boundary,
      X = bd.map(p => p[0]),
      Y = bd.map(p => p[1]),
      rand = 34,
      x0 = Math.floor(Math.min(...X)) - rand,
      y0 = Math.floor(Math.min(...Y)) - rand,
      nx = Math.ceil(Math.max(...X)) + rand - x0,
      ny = Math.ceil(Math.max(...Y)) + rand - y0,
      fest = new Float32Array(nx * ny),
      laub = new Float32Array(nx * ny);
    const lege = (P, h) => {
      const K = GBFORM.kasten(P);
      for (let j = Math.max(0, Math.floor(K[2] - y0)); j <= Math.min(ny - 1, Math.ceil(K[3] - y0)); j++)
        for (let i = Math.max(0, Math.floor(K[0] - x0)); i <= Math.min(nx - 1, Math.ceil(K[1] - x0)); i++)
          if (GBFORM.drin(P, x0 + i + 0.5, y0 + j + 0.5)) fest[j * nx + i] = Math.max(fest[j * nx + i], h);
    };
    for (const b of site.buildings || []) lege(b.foot, b.h || 5);
    (site.neigh || []).forEach((P, i) => lege(P, (site.neighH || [])[i] || 7.5));
    for (const t of site.trees || [])
      for (let j = Math.max(0, Math.floor(t[1] - t[2] - y0)); j <= Math.min(ny - 1, Math.ceil(t[1] + t[2] - y0)); j++)
        for (let i = Math.max(0, Math.floor(t[0] - t[2] - x0)); i <= Math.min(nx - 1, Math.ceil(t[0] + t[2] - x0)); i++)
          if (Math.hypot(x0 + i + 0.5 - t[0], y0 + j + 0.5 - t[1]) <= t[2])
            laub[j * nx + i] = Math.max(laub[j * nx + i], t[3] || 6);
    const dek = lat < 0 ? -20 : 20,
      S = [];
    for (let h = 4.5; h <= 19.6; h++) {
      const s = sonnenstand(lat, dek, h);
      if (s.hoch > 5) S.push({ h, u: richt(s.az), t: Math.tan(s.hoch * RAD) });
    }
    const letzte = S.length ? S[S.length - 1].h : 18,
      schritt = Math.max(1, Math.round(1 / R.q)),
      aus = { sonne: new Float32Array(R.n), abend: new Float32Array(R.n), morgen: new Float32Array(R.n) };
    for (let j = 0; j < R.nv; j += schritt)
      for (let i = 0; i < R.nu; i += schritt) {
        const k = Math.min(R.nv - 1, j + (schritt >> 1)) * R.nu + Math.min(R.nu - 1, i + (schritt >> 1)),
          p = R.welt(...R.ort(k));
        let a = 0,
          ab = 0,
          mo = 0;
        for (const s of S) {
          let l = 1;
          for (let d = 1; d < 34; d++) {
            const z = d * s.t;
            if (z > 16) break;
            const x = Math.floor(p[0] + s.u[0] * d - x0),
              y = Math.floor(p[1] + s.u[1] * d - y0);
            if (x < 0 || y < 0 || x >= nx || y >= ny) break;
            const c = y * nx + x;
            if (fest[c] > z) {
              l = 0;
              break;
            }
            if (laub[c] > z) l = Math.min(l, 0.4);
          }
          a += l;
          if (s.h > letzte - 3.2) ab += l;
          if (s.h < S[0].h + 4) mo += l;
        }
        for (let jj = j; jj < Math.min(R.nv, j + schritt); jj++)
          for (let ii = i; ii < Math.min(R.nu, i + schritt); ii++) {
            const c = jj * R.nu + ii;
            aus.sonne[c] = a;
            aus.abend[c] = ab;
            aus.morgen[c] = mo;
          }
      }
    return aus;
  }
  // how much the neighbours see: a house within 30 m counts the more the nearer it is, unless the own house stands between
  function einblick(site, R, innen, info) {
    const F = new Float32Array(R.n),
      von = [
        ...(site.neigh || []).map(P => ({ p: GBFORM.mitte(P), w: 1, r: 32 })),
        ...((info && info.einblick) || []).map(p => ({ p, w: 1.6, r: 40 })),
      ],
      eigen = (site.buildings || []).filter(b => (b.h || 5) > 3).map(b => b.foot),
      schritt = Math.max(1, Math.round(1.5 / R.q));
    if (!von.length) return F;
    for (let j = 0; j < R.nv; j += schritt)
      for (let i = 0; i < R.nu; i += schritt) {
        const p = R.welt(...R.ort(Math.min(R.nv - 1, j) * R.nu + Math.min(R.nu - 1, i)));
        let s = 0;
        for (const v of von) {
          const d = weit(p, v.p);
          if (d > v.r) continue;
          let zu = false;
          for (let t = 0.15; t < 0.9 && !zu; t += 0.12)
            zu = eigen.some(P => GBFORM.drin(P, p[0] + (v.p[0] - p[0]) * t, p[1] + (v.p[1] - p[1]) * t));
          if (!zu) s += v.w * (1 - d / v.r);
        }
        for (let jj = j; jj < Math.min(R.nv, j + schritt); jj++)
          for (let ii = i; ii < Math.min(R.nu, i + schritt); ii++) F[jj * R.nu + ii] = Math.min(1, s / 1.2);
      }
    return F;
  }
  const huelle = P => {
    const L = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      kreuz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
      halb = M => {
        const H = [];
        for (const p of M) {
          while (H.length > 1 && kreuz(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop();
          H.push(p);
        }
        return H.slice(0, -1);
      };
    return [...halb(L), ...halb(L.reverse())];
  };
  // no house on it: the garden begins at the gate, or in the middle of the longest side
  function ohneHaus(site) {
    const bd = site.boundary,
      s = Math.sign(ENTRASTER.gerichtet(bd)) || 1;
    let best = null;
    bd.forEach((a, i) => {
      const b = bd[(i + 1) % bd.length],
        l = weit(a, b);
      if (l < 1) return;
      const n = [(-(b[1] - a[1]) / l) * s, ((b[0] - a[0]) / l) * s],
        d = site.gate ? ENTRASTER.segD(site.gate[0], site.gate[1], a, b) : 0,
        w = site.gate ? -d * 100 + l : l;
      if (!best || w > best.w)
        best = { w, n, m: site.gate && d < 3 ? site.gate : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
    });
    return { x: best.m[0], y: best.m[1], ax: best.m[0] + best.n[0], ay: best.m[1] + best.n[1], key: null };
  }
  // Which way the garden lies. The door somebody uses today is a strong hint, but a house can have its terrace door on the side while the garden lies behind it: the four sides
  // of the house are weighed by the ground before them, by doors, by the street and a little by the sun.
  function richtung(site, T, haus, lat) {
    const bd = site.boundary,
      P = haus.foot,
      s = Math.sign(ENTRASTER.gerichtet(P)) || 1,
      kanten = P.map((a, i) => ({ a, b: P[(i + 1) % P.length] })).map(k => ({ ...k, l: weit(k.a, k.b) })),
      lang = kanten.slice().sort((a, b) => b.l - a.l)[0],
      d0 = [(lang.b[0] - lang.a[0]) / lang.l, (lang.b[1] - lang.a[1]) / lang.l],
      K = GBFORM.kasten(bd),
      schritt = clamp(Math.sqrt(GBFORM.inhalt(bd)) / 40, 0.4, 1.5),
      eigen = T.filter(d => d.key === haus.key),
      andere = (site.buildings || []).filter(b => b !== haus).map(b => b.foot),
      punkte = [];
    for (let x = K[0]; x < K[1]; x += schritt)
      for (let y = K[2]; y < K[3]; y += schritt)
        if (GBFORM.drin(bd, x, y) && !andere.some(Q => GBFORM.drin(Q, x, y))) punkte.push([x, y]);
    let best = null;
    for (const V of [[-d0[1], d0[0]], [d0[1], -d0[0]], d0, [-d0[0], -d0[1]]]) {
      // prettier-ignore
      const wand = Math.max(...P.map(p => p[0] * V[0] + p[1] * V[1])),
        m2 = punkte.filter(p => p[0] * V[0] + p[1] * V[1] > wand + 0.3).length * schritt * schritt,
        t = eigen.filter(d => {
          const l = Math.hypot(d.ax - d.x, d.ay - d.y) || 1;
          return ((d.ax - d.x) * V[0] + (d.ay - d.y) * V[1]) / l > 0.8 && wand - (d.x * V[0] + d.y * V[1]) < 2.5;
        }),
        tor = site.gate && site.gate[0] * V[0] + site.gate[1] * V[1] > wand + 0.5,
        sued = Math.cos((kompass(V) - (lat < 0 ? 0 : 180)) * RAD),
        w = m2 * (t.length ? 1.5 : 1) * (t.includes(eigen[0]) ? 1.25 : 1) * (tor ? 0.6 : 1) * (1 + 0.1 * sued);
      if (!best || w > best.w) best = { w, V, t: t[0] || null, wand, m2 };
    }
    // the door there, or the middle of the wall: the one the most ground lies before
    if (best.t) {
      const d = best.t,
        z = best.wand - (d.x * best.V[0] + d.y * best.V[1]);
      return { ...d, V: best.V, x: d.x + z * best.V[0], y: d.y + z * best.V[1], ax: d.x + (z + 1.3) * best.V[0], ay: d.y + (z + 1.3) * best.V[1] }; // prettier-ignore
    }
    const W =
        kanten
          .filter(
            k => Math.abs(((k.a[0] + k.b[0]) / 2) * best.V[0] + ((k.a[1] + k.b[1]) / 2) * best.V[1] - best.wand) < 2
          ) // prettier-ignore
          .map(k => ({ ...k, n: [((k.b[1] - k.a[1]) / k.l) * s, (-(k.b[0] - k.a[0]) / k.l) * s] }))
          .filter(k => k.n[0] * best.V[0] + k.n[1] * best.V[1] > 0.8)
          .sort((a, b) => b.l - a.l)[0] || lang,
      m = [(W.a[0] + W.b[0]) / 2, (W.a[1] + W.b[1]) / 2],
      z = best.wand - (m[0] * best.V[0] + m[1] * best.V[1]);
    return { key: haus.key, V: best.V, x: m[0] + z * best.V[0], y: m[1] + z * best.V[1], ax: m[0] + (z + 1.3) * best.V[0], ay: m[1] + (z + 1.3) * best.V[1], ohne: true }; // prettier-ignore
  }
  function lies(site, info = {}) {
    const bd = site.boundary,
      flaeche = GBFORM.inhalt(bd),
      B = site.buildings || [],
      T = (site.doors || []).filter(d => Number.isFinite(d.ax)),
      lat = (site.ort && site.ort.lat) ?? 51,
      // a house one lives in, or at least sits in; a garage or a barn alone does not make a terrace
      wohnt = b => !/garage|carport|schuppen|stall|scheune|lager|trafo|gewächs/i.test(`${b.name || ''} ${b.funktion || ''}`) && GBFORM.inhalt(b.foot) > 8, // prettier-ignore
      haus = B.find(b => T[0] && b.key === T[0].key && wohnt(b)) || B.filter(wohnt).sort((a, b) => GBFORM.inhalt(b.foot) - GBFORM.inhalt(a.foot))[0] || null, // prettier-ignore
      tuer = haus ? richtung(site, T, haus, lat) : ohneHaus(site),
      V = tuer.V || [tuer.ax - tuer.x, tuer.ay - tuer.y],
      O = [tuer.x, tuer.y],
      q = clamp(Math.sqrt(flaeche) / 150, 0.2, 0.5),
      R = ENTRASTER.baue(bd, O, V, q),
      leer = () => new Uint8Array(R.n),
      mische = (...M) => {
        const m = leer();
        for (const x of M) for (let k = 0; k < R.n; k++) if (x[k]) m[k] = 1;
        return m;
      },
      innen = R.maske(bd),
      bau = mische(leer(), ...B.map(b => R.maske(b.foot))),
      hart = mische(leer(), ...(site.belag || []).map(b => R.maske(b.P)), ...(site.wege || []).map(w => R.linie(w.L, w.b || 1.2, true))), // prettier-ignore
      wasser = mische(
        leer(),
        ...(site.reserve || []).map(r => R.maske(r.foot)),
        ...(site.bach && site.bach.line && site.bach.line.length > 1 ? [R.linie(site.bach.line, (site.bach.w || 1) + 1.2)] : []) // prettier-ignore
      ),
      stamm = leer(),
      linie = leer(); // walls, hedges and fences of today: a way can go through them, where they are opened for it
    for (const t of site.trees || []) {
      const m = R.linie([[t[0], t[1]], [t[0] + 0.01, t[1]]], 1.4); // prettier-ignore
      for (let k = 0; k < R.n; k++) if (m[k]) stamm[k] = 1;
    }
    const baumda = stamm.slice();
    for (const t of site.things || []) {
      const m = R.maske([[t[0], t[2]], [t[1], t[2]], [t[1], t[3]], [t[0], t[3]]]), // prettier-ignore
        auf = /^(mauer|hecke|zaun)$/.test(t[4]);
      for (let k = 0; k < R.n; k++) if (m[k]) ((stamm[k] = 1), (linie[k] = auf && !baumda[k] ? 1 : 0));
    }
    const aussen = innen.map(v => 1 - v),
      dG = R.weite(aussen),
      dH = R.weite(bau),
      S = sonnenfeld(site, R, innen, lat),
      schau = einblick(site, R, innen, info);
    // what somebody pointed at: 1 at the place itself, fading out
    const punkte = (P, r) => {
      if (!P || !P.length) return null;
      const F2 = new Float32Array(R.n),
        A = P.map(p => R.lok(p[0], p[1]));
      for (let k = 0; k < R.n; k++) {
        const o = R.ort(k);
        for (const a of A) F2[k] = Math.max(F2[k], Math.exp(-(((o[0] - a[0]) ** 2 + (o[1] - a[1]) ** 2) / (r * r))));
      }
      return F2;
    };
    // where water stands after a cloudburst, and how deep (site.nass, a map the general planner has of the plot: outlines, the deeper ones inside the shallower)
    const tiefe = () => {
      const F = (site.nass && site.nass.flaechen) || [];
      if (!F.length) return null;
      const N = new Float32Array(R.n);
      for (const f of F) {
        const m = R.maske(f.umriss),
          loch = mische(leer(), ...(f.loecher || []).map(l => R.maske(l)));
        for (let k = 0; k < R.n; k++) if (m[k] && !loch[k]) N[k] = Math.max(N[k], f.ab);
      }
      return N;
    };
    // a puddle is no place for a hut or a seat, knee-deep water none for anything that minds wet feet. Beside the map counts what somebody points at
    const regen = N => {
      const hand = punkte(info.nass, 3.5);
      if (!N) return hand;
      return N.map((t, k) => Math.max(hand ? hand[k] : 0, t >= 0.5 ? 1 : t >= 0.3 ? 0.7 : t > 0 ? 0.35 : 0));
    };
    const krone = leer();
    for (const t of site.trees || []) {
      const m = R.linie([[t[0], t[1]], [t[0] + 0.01, t[1]]], 2 * (t[2] || 2)); // prettier-ignore
      for (let k = 0; k < R.n; k++) if (m[k]) krone[k] = 1;
    }
    // ---- the house in the grid, and what lies on which side of it
    const F = haus ? haus.foot.map(p => R.lok(p[0], p[1])) : [[-0.01, -0.01], [0.01, 0]], // prettier-ignore
      h = {
        u0: Math.min(...F.map(p => p[0])),
        u1: Math.max(...F.map(p => p[0])),
        v0: Math.min(...F.map(p => p[1])),
        v1: Math.max(...F.map(p => p[1])),
      },
      gebiet = leer(),
      frei = leer(),
      m2 = [0, 0, 0, 0, 0];
    for (let k = 0; k < R.n; k++) {
      if (!innen[k] || bau[k]) continue;
      const [u, v] = R.ort(k);
      gebiet[k] = !haus || v > 0 ? 1 : v < h.v0 ? 2 : u < h.u0 ? 3 : u > h.u1 ? 4 : 1;
      frei[k] = wasser[k] || stamm[k] ? 0 : 1;
      m2[gebiet[k]] += q * q;
    }
    // how wide the strips beside the house are, on average
    const breit = g => {
      const len = Math.max(0.5, h.v1 - h.v0);
      return m2[g] / len;
    };
    const kGate = site.gate ? naechsteZelle(R, innen, site.gate) : -1,
      vorn = !haus ? 0 : kGate >= 0 && gebiet[kGate] ? (gebiet[kGate] === 1 ? 0 : gebiet[kGate]) : m2[2] > 4 ? 2 : 0,
      gate = site.gate || torSuche(site, R, gebiet, vorn, O);
    // ---- the garden proper: how wide and how long from the door outwards
    const spalten = [];
    for (let j = 0; j < R.nv; j++) {
      let z = 0;
      for (let i = 0; i < R.nu; i++) if (gebiet[j * R.nu + i] === 1) z++;
      if (z * q > 0.8 && R.v0 + (j + 0.5) * q > 0) spalten.push(z * q);
    }
    const breite = spalten.length ? spalten.slice().sort((a, b) => a - b)[spalten.length >> 1] : 0,
      laenge = spalten.length * q,
      az = kompass(V),
      konvex = flaeche / GBFORM.inhalt(huelle(bd)),
      hang = gefaelle(site, R, gebiet),
      hausbreite = h.u1 - h.u0,
      seiten = [breit(3), breit(4)],
      typ = {
        m2: Math.round(flaeche),
        garten: Math.round(m2[1]),
        breite,
        laenge,
        seiten,
        schmal: breite < 8.5 && laenge > 1.7 * breite,
        reihe: !!haus && seiten[0] < 1 && seiten[1] < 1,
        winkel: konvex < 0.88,
        klein: m2[1] + m2[3] + m2[4] < 160,
        gross: flaeche > 1500,
        tief: laenge > 2.2 * breite,
        flach: laenge < 0.75 * breite,
        hang: hang.g,
        bergab: hang.az,
        az,
      };
    // the grid of the house: a module near one metre that goes into its width without a rest (John Brookes drew his gardens on the grid of the house)
    const modul = haus && hausbreite > 2 ? hausbreite / Math.max(2, Math.round(hausbreite)) : 1,
      terrasse = (site.belag || []).find(b => b.art === 'terrasse' && Math.min(...b.P.map((p, i) => ENTRASTER.segD(tuer.ax, tuer.ay, p, b.P[(i + 1) % b.P.length]))) < 1.6 || GBFORM.drin(b.P, tuer.ax, tuer.ay)) || null, // prettier-ignore
      eingang = eingangTuer(T, tuer, gate, haus, info),
      hof = hofVon(site, R, gebiet, haus, m2[1]);
    const L = { site, info, R, q, innen, bau, hart, wasser, stamm, linie, krone, frei, dG, dH, ...S, schau, gebiet, m2, vorn, gate, tuer, haus, h, typ, modul, terrasse, hof, eingang, lat, himmel, O, V, nass: null, laut: punkte(info.laut, 11), blick: (info.blick || []).map(p => R.lok(p[0], p[1])), kueche: info.kueche ? R.lok(...(Array.isArray(info.kueche[0]) ? info.kueche[0] : info.kueche)) : null, freiHalten: punkte(info.frei, 3), frei0: (info.frei || []).map(p => R.lok(p[0], p[1])) }; // prettier-ignore
    // the land itself: how it lies, what it is made of, what protects it
    L.relief = ENTRELIEF.lies(site, R, innen, lat);
    L.erde = site.erde || (site.ort && site.ort.boden) || {};
    L.schutz = (site.schutz && site.schutz.gebiete) || [];
    // where water stands at times: beside a brook, and where somebody says so
    const bachD =
        site.bach && site.bach.line && site.bach.line.length > 1 ? site.bach.line.map(p => R.lok(p[0], p[1])) : null,
      bachN = bachD ? (site.bach.w || 1) / 2 + (site.bach.wet ?? 6) : 0;
    // what lies on the other side of running water, where nobody gets to without a bridge: it stays as it is, and nothing is planned there (on a plot in the middle of a valley the larger side is the garden)
    L.drueben = null;
    if (bachD) {
      const land = leer().map((_, k) => (innen[k] && !bau[k] ? 1 : 0)),
        mit = R.teile(land),
        ohne = R.teile(land.map((x, k) => (x && !wasser[k] ? 1 : 0))),
        zahl = new Map();
      for (let k = 0; k < R.n; k++) if (ohne.nr[k] >= 0) zahl.set(ohne.nr[k], (zahl.get(ohne.nr[k]) || 0) + (gebiet[k] === 1 && dH[k] < 14 ? 6 : 1)); // prettier-ignore
      const haupt = [...zahl].sort((a, b) => b[1] - a[1])[0],
        k0 = haupt ? ohne.nr.indexOf(haupt[0]) : -1,
        D = leer();
      let n = 0;
      for (let k = 0; k < R.n; k++) if (k0 >= 0 && ohne.nr[k] >= 0 && ohne.nr[k] !== haupt[0] && mit.nr[k] === mit.nr[k0]) n += D[k] = 1; // prettier-ignore
      if (n * q * q > 4) L.drueben = D;
      if (L.drueben) for (let k = 0; k < R.n; k++) if (D[k]) frei[k] = 0;
    }
    // … and after a cloudburst: so deep, or said by somebody, that no room is laid there (L.steht) – unless half the garden is like that: then there is nothing to dodge.
    // L.regen, for the findings: how much of the garden the map shows under water, and how deep
    const N = tiefe();
    L.nass = regen(N);
    L.steht = L.regen = null;
    if (L.nass) {
      const S = leer();
      let alle = 0,
        da = 0,
        n = 0,
        tief = 0;
      for (let k = 0; k < R.n; k++) {
        if (!frei[k]) continue;
        alle++;
        if (L.nass[k] > 0.6) da += S[k] = 1;
        if (N && N[k] >= 0.3) (n++, (tief = Math.max(tief, N[k])));
      }
      if (da && da < 0.5 * alle) L.steht = S;
      if (n * q * q >= 3) L.regen = { m2: n * q * q, tief, alles: n >= 0.5 * alle };
    }
    L.feucht = null;
    if (bachD || L.nass) {
      L.feucht = leer();
      for (let k = 0; k < R.n; k++) {
        if (!innen[k]) continue;
        const o = R.ort(k);
        if ((L.nass && L.nass[k] > 0.4) || (bachD && bachD.slice(1).some((c, i) => ENTRASTER.segD(o[0], o[1], bachD[i], c) < bachN))) L.feucht[k] = 1; // prettier-ignore
      }
    }
    // the edges of the hard ground of today: what is drawn beside it ends there
    L.altKanten = [
      ...(site.belag || []).flatMap(b => b.P.map((p, i) => [p, b.P[(i + 1) % b.P.length]])),
      ...(site.wege || []).flatMap(w =>
        w.L.slice(1).flatMap((c, i) => {
          const a = w.L[i],
            l = weit(a, c),
            n = [(-(c[1] - a[1]) / l) * (w.b || 1.2) * 0.5, ((c[0] - a[0]) / l) * (w.b || 1.2) * 0.5];
          return l > 1 ? [1, -1].map(s => [[a[0] + s * n[0], a[1] + s * n[1]], [c[0] + s * n[0], c[1] + s * n[1]]]) : []; // prettier-ignore
        })
      ),
    ];
    // the doors of the other houses on the plot (m: where one stands before it, an: the door itself)
    L.tueren = T.filter(d => (!haus || d.key !== haus.key) && d.art !== 'tor').map(d => ({ key: d.key, m: R.lok(d.ax, d.ay), an: R.lok(d.x, d.y), name: (B.find(b => b.key === d.key) || {}).name || d.name || 'Tür' })).filter((d, i, A) => A.findIndex(e => e.key === d.key) === i); // prettier-ignore
    // … and the garden door of the house itself, where it is on another side than the garden
    const seit = T.find(d => haus && d.key === haus.key && (d.art === 'terrasse' || d === T[0]) && d.art !== 'tor' && weit([d.ax, d.ay], [tuer.ax, tuer.ay]) > 2.5 && !(eingang && weit([d.x, d.y], [eingang.x, eingang.y]) < 0.5)); // prettier-ignore
    if (seit && tuer.ohne) L.tueren.unshift({ m: R.lok(seit.ax, seit.ay), name: 'Terrassentür', haupt: true, b: 1.4, himmel: himmel(kompass([seit.ax - seit.x, seit.ay - seit.y])) }); // prettier-ignore
    // the small things of today – a table, a fire pit, a bench (site.klein: [{ key, name, P }]): lawn and paving may lie under one, nothing is put on it
    L.klein = (site.klein || [])
      .filter(q => q.P && q.P.length > 2)
      .map(q => {
        const G = q.P.map(p => R.lok(p[0], p[1]));
        return { ...q, G, K: GBFORM.kasten(G), tisch: /^(Tisch|Gartentisch)\b/.test(q.name || '') };
      });
    L.befund = befund(L);
    return L;
  }
  function naechsteZelle(R, m, p) {
    let best = -1,
      d = 1e9;
    const a = R.lok(p[0], p[1]);
    for (let k = 0; k < R.n; k++) {
      if (!m[k]) continue;
      const o = R.ort(k),
        e = Math.hypot(o[0] - a[0], o[1] - a[1]);
      if (e < d) {
        d = e;
        best = k;
      }
    }
    return d < 6 ? best : -1;
  }
  // where one comes in, when nobody said: the point of the border nearest to the street, else the one behind the house
  function torSuche(site, R, gebiet, vorn, O) {
    const bd = site.boundary,
      L = site.lane && site.lane.length > 1 ? site.lane : null;
    let best = null;
    bd.forEach((a, i) => {
      const b = bd[(i + 1) % bd.length],
        l = weit(a, b);
      for (let s = 0.5; s < l; s += 1) {
        const p = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l],
          d = L
            ? Math.min(...L.slice(1).map((c, j) => ENTRASTER.segD(p[0], p[1], L[j], c))) * 3 + 0.05 * weit(p, O)
            : -weit(p, O);
        if (!best || d < best.d) best = { d, p };
      }
    });
    return best ? best.p.map(v => Math.round(v * 100) / 100) : null;
  }
  function eingangTuer(T, tuer, gate, haus, info) {
    if (info && info.eingang) {
      const p = Array.isArray(info.eingang[0]) ? info.eingang[0] : info.eingang;
      return { x: p[0], y: p[1] };
    }
    const E = T.filter(d => weit([d.x, d.y], [tuer.x, tuer.y]) > 1.5 && d.key === tuer.key && d.art !== 'tor');
    if (gate && E.length) {
      const e = E.sort((a, b) => weit([a.x, a.y], gate) - weit([b.x, b.y], gate))[0];
      return { x: e.x, y: e.y, ax: e.ax, ay: e.ay };
    }
    // (its doors are known, and there is but this one: the way round the house leads to it)
    if (!haus || !gate || T.some(d => d.key === haus.key && d.art !== 'tor')) return null;
    // (nobody knows the door: the middle of the wall that looks at the gate)
    const P = haus.foot,
      s = Math.sign(ENTRASTER.gerichtet(P)) || 1;
    let best = null;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = weit(a, b);
      if (l < 1.5) return;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        n = [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s],
        r = [gate[0] - m[0], gate[1] - m[1]],
        w = (r[0] * n[0] + r[1] * n[1]) / (Math.hypot(...r) || 1) - 0.02 * weit(m, gate);
      if (weit(m, [tuer.x, tuer.y]) > 1 && (!best || w > best.w)) best = { w, x: m[0], y: m[1], ax: m[0] + 1.3 * n[0], ay: m[1] + 1.3 * n[1], geraten: true }; // prettier-ignore
    });
    return best && best.w > 0.1 ? best : null;
  }
  // metres of fall per metre in the garden, and which way it falls
  function gefaelle(site, R, gebiet) {
    const G = site.boden;
    if (!G || !G.z) return { g: 0, az: 0 };
    const hoch = (x, y) => {
      const i = clamp(Math.round((x - G.x0) / G.schritt), 0, G.nx - 1),
        j = clamp(Math.round((y - G.y0) / G.schritt), 0, G.ny - 1);
      return G.z[j * G.nx + i] / 100;
    };
    let a = 0,
      b = 0,
      n = 0;
    for (let k = 0; k < R.n; k += 7) {
      if (!gebiet[k]) continue;
      const p = R.welt(...R.ort(k));
      a += (hoch(p[0] + 2, p[1]) - hoch(p[0] - 2, p[1])) / 4;
      b += (hoch(p[0], p[1] + 2) - hoch(p[0], p[1] - 2)) / 4;
      n++;
    }
    if (!n) return { g: 0, az: 0 };
    return { g: Math.hypot(a / n, b / n), az: kompass([-a, -b]) };
  }
  // what one would say after the first walk round: what is so, and what follows from it for the design
  function befund(L) {
    const t = L.typ,
      z = Math.round,
      k = v => Math.round(v * 10) / 10,
      T = ENTWORTE.T,
      A = [];
    const sag = (id, satz, folge, werte) => A.push({ id, satz: T(satz, werte), folge: T(folge) });
    if (!L.haus)
      sag(
        'ohne',
        'Ein Haus steht hier nicht.',
        'Der Garten beginnt am Tor. Der Hauptplatz kommt dorthin, wo Sonne und Ruhe am besten sind.'
      );
    if (L.haus) sag('lage', 'Vom Haus geht es nach {himmel} in den Garten: rund {b} m breit, {t} m tief.', t.az > 110 && t.az < 250 ? 'Sonne auf der Terrasse, also Schatten für den Mittag einplanen.' : t.az > 300 || t.az < 60 ? 'Am Haus liegt lange Schatten: ein zweiter Platz dort, wo abends die Sonne hinkommt.' : 'Morgen oder Abend liegt am Haus im Schatten: zwei Plätze zur Wahl.', { himmel: T(himmel(t.az)), b: z(t.breite), t: z(t.laenge) }); // prettier-ignore
    if (L.tueren[0] && L.tueren[0].haupt) sag('tuer', 'Die Terrassentür liegt nach {himmel}, der Garten auf einer anderen Seite.', 'Ein breiter Weg führt um die Ecke zum großen Platz. Eine Tür zum Garten hin wäre noch besser.', { himmel: T(L.tueren[0].himmel) }); // prettier-ignore
    if (t.schmal)
      sag(
        'schmal',
        'Der Garten ist schmal und lang.',
        'Quer gliedern, den Weg an eine Seite legen, nicht bis zum Ende durchblicken lassen.'
      );
    if (t.flach)
      sag(
        'flach',
        'Der Garten ist breiter als tief.',
        'Räume nebeneinander legen, Tiefe durch gestaffelte Pflanzen gewinnen.'
      );
    if (t.winkel)
      sag(
        'winkel',
        'Das Grundstück geht um die Ecke.',
        'Der hintere Teil wird ein eigener Raum, den man erst unterwegs entdeckt.'
      );
    if (t.klein)
      sag('klein', 'Viel Platz ist es nicht.', 'Wenige große Flächen statt vieler kleiner, in die Höhe pflanzen.');
    if (t.gross) sag('gross', 'Es ist viel Platz.', 'Am Haus gepflegt, nach außen immer wilder: Wiese, Obst, Hain.');
    if (t.hang > 0.06) sag('hang', 'Das Gelände fällt nach {himmel}, rund {cm} cm auf jeden Meter.', t.hang > 0.14 ? 'Ebene Stufen mit Mauern oder Böschung, Wege quer zum Hang, Treppen.' : 'Plätze eben legen, Wege quer zum Hang führen.', { himmel: T(himmel(t.bergab)), cm: z(t.hang * 100) }); // prettier-ignore
    if (L.regen && L.regen.alles)
      sag(
        'regen',
        'Bei Starkregen steht mehr als der halbe Garten unter Wasser.',
        'Plätze und Hütten ein Stück höher setzen, und dem Wasser einen Weg hinaus lassen.'
      );
    else if (L.regen)
      sag(
        'regen',
        'Bei Starkregen steht auf {m2} m² Wasser, mehr als {cm} cm hoch.',
        'Dort kommt kein Sitzplatz hin, keine Hütte und kein Gemüse. Ein Teich oder ein Regengarten passt.',
        { m2: z(L.regen.m2), cm: z(L.regen.tief * 100) }
      );
    // the soil, as far as somebody knows it: what grows in it by itself, and what it asks of whoever builds
    const E = L.erde || {},
      ERDE = {
        sand: ['Der Boden ist sandig.', 'Er ist leicht und schnell trocken: Lavendel, Gräser und Steppenpflanzen wachsen von allein, Gemüse braucht Kompost und Wasser.'], // prettier-ignore
        lehm: ['Der Boden ist lehmig.', 'Damit wächst fast alles, auch mit wenig Dünger.'],
        schluff: [
          'Der Boden ist lehmig und fein.',
          'Damit wächst fast alles. Nicht betreten, wenn er nass ist, sonst wird er hart.',
        ],
        ton: ['Der Boden ist schwer und tonig.', 'Er hält Wasser und Nährstoffe fest und trocknet im Frühjahr spät: kräftige Stauden und Obst statt Lavendel und Steingarten.'], // prettier-ignore
        moor: ['Der Boden ist moorig, sauer und weich.', 'Birken, Weiden, Heidelbeeren und Rhododendren fühlen sich hier wohl. Für Mauern und Hütten vorher den Untergrund prüfen lassen.'], // prettier-ignore
      }[E.art];
    if (ERDE) sag('boden', ...ERDE);
    if (E.stein) sag('stein', 'Der Boden ist steinig.', 'Kräuter und Steingartenpflanzen passen gut, Bäume brauchen ein großes Pflanzloch. Aus den Steinen lässt sich eine Trockenmauer setzen.'); // prettier-ignore
    if (E.nass)
      sag(
        'grundwasser',
        E.nass === 'stau' ? 'Nach Regen steht das Wasser hier lange im Boden.' : 'Das Grundwasser steht hier hoch.',
        'Obst und Kräuter kommen auf die höheren Stellen oder in Hochbeete. Erlen, Weiden und Uferstauden mögen es so.'
      );
    // where nature or drinking water is protected somebody else has a say
    const G = (L.site.schutz || {}).gebiete || [],
      streng = G.find(g => ['nsg', 'np', 'br', 'nd', 'glb'].includes(g.art)),
      weich = G.find(g => ['lsg', 'ffh', 'spa'].includes(g.art)),
      trink = G.find(g => ['wsg', 'hqs'].includes(g.art));
    if (streng) sag('schutz', 'Hier ist Natur streng geschützt.', 'Fast jede Veränderung braucht eine Erlaubnis. Frag zuerst bei der Naturschutzbehörde.'); // prettier-ignore
    else if (weich) sag('schutz', 'Hier ist die Landschaft geschützt.', 'Hütten, Mauern, Teiche und Erdarbeiten brauchen oft eine Erlaubnis der Naturschutzbehörde.'); // prettier-ignore
    if (trink) sag('trinkwasser', 'Hier wird Trinkwasser geschützt.', 'Sparsam düngen, nichts spritzen, und vor einem Brunnen oder tiefen Erdarbeiten bei der Wasserbehörde fragen.'); // prettier-ignore
    const fluss = G.find(g => g.art === 'usg');
    if (fluss)
      sag(
        'fluss',
        fluss.anteil < 0.95 ? 'Ein Teil liegt im Überschwemmungsgebiet eines Flusses.' : 'Das Grundstück liegt im Überschwemmungsgebiet eines Flusses.', // prettier-ignore
        'Bauten, Mauern und dichte Hecken erlaubt dort nur die Wasserbehörde.'
      );
    if (L.vorn)
      sag(
        'vorn',
        'Vor dem Haus liegen {m2} m² zur Straße.',
        'Weg zur Haustür, Platz für Räder und Tonnen, der Rest bepflanzt.',
        { m2: z(L.m2[L.vorn]) }
      );
    const w = [3, 4].filter(g => g !== L.vorn && L.m2[g] > 3);
    if (w.length) sag('seite', w.length > 1 ? 'Neben dem Haus sind Streifen von {a} und {b} m.' : 'Neben dem Haus ist ein Streifen von {a} m.', 'Durchgang mit festem Weg, dazu Holz, Regentonne oder Schattenpflanzen.', { a: k(t.seiten[w[0] - 3]), b: w[1] ? k(t.seiten[w[1] - 3]) : 0 }); // prettier-ignore
    if (L.hof && L.hof.zuviel)
      sag(
        'hof',
        'Vom Garten sind rund {m2} m² gepflastert.',
        'Vor der Tür bleibt eine Terrasse, der Rest darf wieder Garten werden.',
        { m2: z(L.hof.m2) }
      );
    const n = (L.site.trees || []).length;
    if (n === 1)
      sag(
        'baeume',
        'Ein Baum steht schon da.',
        'Er bleibt und gibt dem Garten vom ersten Tag an Höhe. Unter der Krone nicht graben.'
      );
    if (n > 1) sag('baeume', '{n} Bäume stehen schon da.', 'Sie bleiben und geben dem Garten vom ersten Tag an Höhe. Unter der Krone nicht graben.', { n }); // prettier-ignore
    return A;
  }
  // A yard the aerial photo shows (grund/baeume/boden_fund.js), or somebody has drawn: how much of the garden proper it is. More than a third of it, and every proposal is a grey yard with a bed at
  // its end, whatever it is called; then the plot itself suggests that it gets smaller (entwurf_fragen.js). Where a garage or a carport stands behind the house the cars need it
  function hofVon(site, R, gebiet, haus, garten) {
    const H = (site.belag || []).filter(b => b.art === 'hof');
    if (!H.length || !haus) return null;
    const P = H.map(b => R.maske(b.P)),
      M = gebiet.map((g, k) => (g === 1 && P.some(m => m[k]) ? 1 : 0)),
      m2 = M.reduce((s, v) => s + v, 0) * R.q * R.q,
      autos = (site.buildings || []).some(b => b !== haus && /garage|carport/i.test(`${b.name || ''} ${b.funktion || ''}`) && R.lok(...GBFORM.mitte(b.foot))[1] > 0); // prettier-ignore
    return m2 < 1 ? null : { m2: Math.round(m2), zuviel: !autos && m2 > 25 && m2 > 0.35 * garten, M };
  }
  // … and how much of it is none any more on the plot N
  const hofWeg = (L, N) => ({ hof: Math.round(L.hof.M.reduce((s, v, k) => s + (v && !N.hart[k] ? 1 : 0), 0) * L.q * L.q), von: L.hof.m2 }); // prettier-ignore
  // the same plot when terrace and ways may go (what cars stand on stays, a farmyard too, unless it is too much of one)
  function ohneWege(L) {
    if (L.ohneWege) return L.ohneWege;
    const B = L.site.belag || [],
      zuviel = L.hof && L.hof.zuviel;
    if (!L.terrasse && !(L.site.wege || []).length && !zuviel) return (L.ohneWege = L);
    const bleibt = B.filter(b => b.art !== 'terrasse'),
      N = lies({ ...L.site, belag: zuviel ? vorn(L, bleibt) : bleibt, wege: [] }, L.info);
    N.rueckbau = { terrasse: B.filter(b => b.art === 'terrasse').length, wege: (L.site.wege || []).length, ...(zuviel ? hofWeg(L, N) : null) }; // prettier-ignore
    N.ohneWege = N;
    return (L.ohneWege = N);
  }
  // of a yard only what lies before the house and beside it
  function vorn(L, B) {
    const { R } = L,
      u1 = R.u0 + R.nu * R.q + 9,
      P = [[R.u0 - 9, R.v0 - 9], [u1, R.v0 - 9], [u1, 0], [R.u0 - 9, 0]].map(p => R.welt(...p)); // prettier-ignore
    return B.flatMap(b => b.art !== 'hof' ? [b] : ENTSCHNITT.innen(b.P, P).filter(Q => Math.abs(GBFORM.inhalt(Q)) > 1).map((Q, i) => ({ ...b, id: b.id + (i ? '-' + i : ''), P: Q }))); // prettier-ignore
  }
  // the same plot when its yard behind the house gets smaller: before the door a terrace of it stays, as large as one needs it for a table. The rest is garden
  function ohneHof(L) {
    if (L.ohneHof) return L.ohneHof;
    if (!L.hof || !L.hof.zuviel) return (L.ohneHof = L);
    const { h, R, typ } = L,
      B = L.site.belag,
      b = Math.min(h.u1 - h.u0, 7),
      u = clamp(-b / 2, h.u0, h.u1 - b),
      v = Math.min(3.8, 0.4 * typ.laenge),
      P = [[u, 0], [u + b, 0], [u + b, v], [u, v]].map(p => R.welt(...p)), // prettier-ignore
      // (a yard that reaches the door counts as the terrace: L.terrasse)
      T =
        L.terrasse && L.terrasse.art === 'terrasse'
          ? []
          : B.filter(q => q.art === 'hof')
              .flatMap(q => ENTSCHNITT.innen(q.P, P))
              .filter(Q => Math.abs(GBFORM.inhalt(Q)) > 7)
              .slice(0, 1)
              .map(Q => ({ id: 'hof-terrasse', art: 'terrasse', P: Q })),
      N = lies({ ...L.site, belag: [...vorn(L, B), ...T] }, L.info);
    N.rueckbau = hofWeg(L, N);
    N.ohneHof = N;
    return (L.ohneHof = N);
  }
  return { lies, ohneWege, ohneHof, sonnenstand, himmel, kompass, naechsteZelle };
})();

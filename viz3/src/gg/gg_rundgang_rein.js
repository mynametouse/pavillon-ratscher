// ===================== natur-erleben 1: a day in the garden in a good minute – the pure part (GGRUNDREIN) =====================
// Falko, 23.12.2026: „… für ein absolut großartiges Erlebnis aus allen erdenklichen Perspektiven“. A finished garden shows itself: one comes in at the gate in the
// morning, bends down to what blooms, sees the piece that carries it, the whole from above, the low sun, the lights coming on, the night. Here is
// everything that needs no page: what of the garden belongs together, where one stands to see it, how the camera moves there, at which hour.
//   GGRUNDREIN.art(q)                     what a type of the catalogue is for the film (a key of WERT, 'weg', 'blick', '')
//   GGRUNDREIN.gruppen(dinge, abend)      what stands together: [{ x, y, r, w, name, art, dinge }], the finest first
//   GGRUNDREIN.stand(Z, W, o)             where one sees such a place best → { p: [x, y], yaw, w, frei } or null
//      vorher: the garden of today, without the draft; steht: the camera stands where it stood, only what one sees changes
//   GGRUNDREIN.film(W, o)                 (schritte: the same as a generator, one shot at a time) the shots in order: [{ art, name, t (s), min (minute of the day), kam(u) → { p, b, fov } }]
//   GGRUNDREIN.stunden(auf, unter)        minutes of the day for every kind of shot
//   GGRUNDREIN.schoenste(L, kam)          the finest light among L: [{ m: minute, el, az: the sun }], seen from the side kam (compass) → minute or null
//   GGRUNDREIN.jahr(W, lauf)              one place through eight days of a year: the shots again, with tag: [month, day] and wetter; lauf(m, d) → { auf, unter }
// W: { rand: outline of the garden, tor: [x, y], weg: the way in from the gate [[x, y] …] or null, koerper: [{ poly, z0, z1, id }] what one cannot look through,
//      gruen: [{ poly, z0, z1, id }] beds and meadows, half in the way, kronen: [{ x, y, z, rh, rv }], staemme: [[x, y, r]], dinge: [{ id, x, y, r, h, art, name, front, heute }], pflanzen: [{ x, y, h, w, bunt }],
//      pfosten: [[x, y]] what stands up thin and tall, nass(x, y), boden(x, y), steht(x, y): may one stand there (null: not known), sonne: { morgen, mittag, nachmittag, abend } compass directions of the sun }
// Metres, x east, y north, z up; headings as on a compass.
import { GGAR } from './gg_ansicht_rein.js';
export const GGRUNDREIN = (() => {
  const { sin, cos, hypot, atan2, PI, min, max, abs, exp } = Math,
    RAD = PI / 180;
  const clamp = (v, a, b) => max(a, min(b, v)),
    misch = (a, b, k) => a + (b - a) * k,
    weit = (a, b) => hypot(a[0] - b[0], a[1] - b[1]),
    kompass = (a, b) => (atan2(b[0] - a[0], b[1] - a[1]) / RAD + 360) % 360,
    winkel = (a, b) => abs(((a - b + 540) % 360) - 180),
    sanft = t => {
      const k = clamp(t, 0, 1);
      return k * k * (3 - 2 * k);
    };
  // what a thing is worth in the picture, by day and in the evening
  const WERT = {
    haus: [4, 2.6],
    stube: [4, 14], // (light in its windows: the evening belongs to it)
    dach: [3, 2.6],
    feuer: [2.4, 6],
    liege: [2.6, 1],
    sitz: [1.9, 1.5],
    tisch: [1.6, 1.4],
    licht: [0.5, 2.6],
    wasser: [3, 1.4],
    beet: [1.2, 0.4], // (what blooms has a picture of its own)
    bogen: [2.6, 1.6],
    spiel: [1.6, 0.6],
    tier: [1.3, 0.3],
    wiese: [0.8, 0.2],
    alt: [1.1, 1],
    sonst: [0.6, 0.4],
  };
  const HOCH = 3.6; // from this height on (m) something is looked up at from further away
  const wert = (d, abend) => (WERT[d.art] || WERT.sonst)[abend ? 1 : 0];
  // what kind of thing a type of the catalogue is for the film. q: { typ, gruppe, zu: closed walls, d: the loose thing (gg/gg_dinge_daten.js), nutzen: [arts of use] }
  // → a key of WERT, 'weg', 'blick' (hedge, fence: only in the way) or '' (ground one walks on)
  function art(q) {
    const t = q.typ,
      N = q.nutzen || [];
    if (/^(weg-frei|mulchweg|trittsteine|holzsteg)$|^weg/.test(t)) return 'weg';
    if (/bogen/.test(t) || /bogen/.test(q.d || '')) return 'bogen';
    if (/feuer/.test(t) || /feuer|smoker/.test(q.d || '')) return 'feuer';
    if (/teich|wasserlauf|quell|brunnen|badezuber|zuber|bach|furt|staustufe/.test(t)) return 'wasser';
    if (/beet|stauden|gemuese|steingarten|kraeuter/.test(t) || /kraeuterspirale/.test(q.d || '')) return 'beet';
    if (/^wiese/.test(t)) return 'wiese';
    if (/^(rasen|kies|platten|platz|holzdeck|huegel|mulde|terrasse)/.test(t)) return '';
    if (q.gruppe === 'Hecken und Zäune') return 'blick';
    if (/bank|sessel|stuhl|sitzplatz/.test(t)) return 'sitz';
    if (/haengematte|liege/.test(t)) return 'liege';
    if (/nistkasten|igelhaus|futterhaus|bienen|insekten|vogel/.test(t + (q.d || ''))) return 'tier';
    if (t === 'ding') {
      if (N.includes('liegen')) return 'liege';
      if (N.includes('sitzen')) return 'sitz';
      if (N.includes('licht')) return 'licht';
      if (/tisch|tafel|theke/.test(q.d || '')) return 'tisch';
      return 'sonst';
    }
    if (/lichterkette|laterne|leuchte/.test(t)) return 'licht';
    if (q.gruppe === 'Verrücktes' || /sandkasten|schaukel|spiel|rutsche/.test(t)) return 'spiel';
    if (q.zu || ['Häuser', 'Sauna', 'Glashäuser'].includes(q.gruppe)) return 'haus';
    if (q.gruppe === 'Offene Bauten' || q.gruppe === 'Anbauten') return 'dach';
    return 'sonst';
  }
  // ---------------- what stands together ----------------
  function gruppen(dinge, abend = false, n = 4) {
    let L = dinge.filter(d => wert(d, abend) > 0);
    const G = [];
    while (L.length && G.length < n) {
      let best = null;
      for (const c of L) {
        let s = 0;
        for (const d of L) s += wert(d, abend) * exp(-Math.pow(weit([c.x, c.y], [d.x, d.y]) / 3.4, 2));
        if (!best || s > best.s) best = { s, c };
      }
      if (best.s < 1) break;
      const M = L.filter(d => weit([d.x, d.y], [best.c.x, best.c.y]) < 4.8),
        ww = M.reduce((s, d) => s + wert(d, abend), 0),
        x = M.reduce((s, d) => s + d.x * wert(d, abend), 0) / ww,
        y = M.reduce((s, d) => s + d.y * wert(d, abend), 0) / ww,
        kopf = M.slice().sort((a, b) => wert(b, abend) - wert(a, abend) || b.r - a.r)[0];
      G.push({
        x,
        y,
        w: best.s,
        r: umfang(M, x, y, abend),
        h: max(0.5, kopf.h || 1),
        name: kopf.name,
        art: kopf.art,
        front: Number.isFinite(kopf.front) ? kopf.front : null,
        dinge: M,
      });
      const weg = new Set(M);
      L = L.filter(d => !weg.has(d));
    }
    return G;
  }
  // how far a place reaches: four fifths of what counts lie within (one bed at its edge does not push the camera away)
  function umfang(M, x, y, abend) {
    const L = M.map(d => [weit([d.x, d.y], [x, y]) + min(1.6, d.r || 0.4) * 0.6, wert(d, abend)]).sort(
        (a, b) => a[0] - b[0]
      ),
      ganz = L.reduce((s, q) => s + q[1], 0);
    let s = 0;
    for (const [e, w] of L) if ((s += w) >= ganz * 0.8) return max(1, e);
    return max(1, L[L.length - 1][0]);
  }
  // what stands under the picture: where one is, in plain words (a house and what has a name of its own by its name)
  const ORT = {
    feuer: 'Am Feuer',
    wasser: 'Am Wasser',
    beet: 'Im Beet',
    wiese: 'In der Wiese',
    bogen: 'Unter dem Bogen',
    licht: 'Bei den Lichtern',
  };
  function ortName(G) {
    if (G.art === 'liege') return /hängem/i.test(G.name) ? 'An der Hängematte' : 'Auf der Liege';
    if (G.art === 'sitz' || G.art === 'tisch')
      return /tafel/i.test(G.name)
        ? 'An der Tafel'
        : G.dinge.some(d => d.art === 'tisch' || /tisch/i.test(d.name || ''))
          ? 'Am Tisch'
          : 'Auf der Bank';
    return ORT[G.art] || G.name || '';
  }
  // ---------------- where a camera may be ----------------
  function frei(x, y, z, W, o = {}) {
    const pad = o.pad ?? 0.55,
      g = W.boden(x, y);
    if (o.innen !== false && W.rand && (!GGAR.inPoly(x, y, W.rand) || GGAR.polyAbstand(x, y, W.rand) < 0.7))
      return false;
    if (z < 2.2 && W.nass && W.nass(x, y)) return false;
    if (z < 2.4 && W.steht && !W.steht(x, y)) return false;
    for (const b of W.koerper)
      if (g + z < b.z1 + 0.4 && (GGAR.inPoly(x, y, b.poly) || GGAR.polyAbstand(x, y, b.poly) < pad)) return false;
    for (const k of W.kronen) {
      const h = hypot((x - k.x) / (k.rh + 0.5), (y - k.y) / (k.rh + 0.5), (g + z - k.z) / (k.rv + 0.5));
      if (h < 1) return false;
    }
    for (const s of W.staemme || []) if (z < 4 && hypot(x - s[0], y - s[1]) < (s[2] || 0.2) + 0.7) return false;
    if (z < 2.4)
      for (const d of W.dinge)
        if (!['beet', 'wiese', 'weg'].includes(d.art) && hypot(x - d.x, y - d.y) < min(1.6, d.r || 0.4) + pad)
          return false;
    return true;
  }
  // how much of a place one sees from p: the share of free lines to it (its own body does not hide it)
  function sicht(p, Z, W) {
    const g = W.boden(Z.x, Z.y),
      a = [p[0], p[1], p[2]],
      n = [cos(kompass(p, [Z.x, Z.y]) * RAD), -sin(kompass(p, [Z.x, Z.y]) * RAD)],
      q = min(2.2, (Z.r || 1) * 0.6),
      ziele = [
        [0, 0.45],
        [0, min(2.2, (Z.h || 1) * 0.8)],
        [q, 0.6],
        [-q, 0.6],
        [q * 0.6, 1.1],
        [-q * 0.6, 1.1],
      ],
      eigen = new Set((Z.dinge || []).map(d => d.id).filter(i => i != null));
    let da = 0;
    for (const [s, z] of ziele) {
      const b = [Z.x + n[0] * s, Z.y + n[1] * s, g + z];
      if (W.koerper.some(k => !eigen.has(k.id) && GGAR.durchKoerper(a, b, k))) continue;
      if (W.kronen.some(k => GGAR.durchKrone(a, b, k))) continue;
      // (through the perennials of a bed one sees a little)
      da += W.gruen && W.gruen.some(k => !eigen.has(k.id) && GGAR.durchKoerper(a, b, k)) ? 0.3 : 1;
    }
    return da / ziele.length;
  }
  // How much of the picture's width something fills that stands far nearer than what one looks at, r metres away: a trunk, a bush, a wall beside the line of
  // sight hides nothing and still takes a third of the picture. 0 … 1; from p (the eye at height z, as the crowns' and walls' heights) along yaw, 42 degrees to
  // both sides (fov 50, twice as wide as high).
  const FACH = 21,
    HALB = 42;
  // (eigen: the ids of what one looks at – its own walls are the picture, not in the way)
  function voll(p, z, yaw, r, W, eigen) {
    const F = new Array(FACH).fill(0),
      dazu = (von, bis, e) => {
        // (as near as two fifths of the way: all of it; from three quarters on it belongs to the picture)
        const w = clamp((0.75 * r - e) / (0.35 * r), 0, 1);
        if (!w) return;
        const i0 = max(0, Math.ceil(((von + HALB) / (2 * HALB)) * (FACH - 1))),
          i1 = min(FACH - 1, Math.floor(((bis + HALB) / (2 * HALB)) * (FACH - 1)));
        for (let i = i0; i <= i1; i++) F[i] = max(F[i], w);
      },
      seite = q => ((((kompass(p, q) - yaw) % 360) + 540) % 360) - 180,
      rund = (x, y, rh) => {
        const d = max(rh + 0.05, weit(p, [x, y])),
          a = seite([x, y]),
          h = Math.asin(rh / d) / RAD;
        dazu(a - h, a + h, d - rh);
      };
    for (const s of W.staemme || []) rund(s[0], s[1], s[2] || 0.2);
    for (const k of W.kronen) {
      // (a crown over one's head or at one's feet is not in it)
      const d = weit(p, [k.x, k.y]);
      if (k.z - k.rv < z + 0.4 * d && k.z + k.rv > z - 0.2 * d) rund(k.x, k.y, k.rh);
    }
    for (const k of W.koerper) {
      if (k.z1 < z - 0.4 || (eigen && eigen.has(k.id))) continue;
      const A = k.poly.map(seite),
        a = min(...A),
        b = max(...A);
      if (b - a < 180) dazu(a, b, GGAR.polyAbstand(p[0], p[1], k.poly));
    }
    return F.reduce((s, w) => s + w, 0) / FACH;
  }
  // the garden round a place only: what may be in the way within r metres (two hundred places to stand ask for every wall and every crown)
  function umher(W, Z, r) {
    return Object.assign({}, W, {
      koerper: W.koerper.filter(k => GGAR.inPoly(Z.x, Z.y, k.poly) || GGAR.polyAbstand(Z.x, Z.y, k.poly) < r),
      kronen: W.kronen.filter(k => hypot(k.x - Z.x, k.y - Z.y) < r + k.rh + 0.6),
      staemme: (W.staemme || []).filter(s => hypot(s[0] - Z.x, s[1] - Z.y) < r + 1),
      gruen: (W.gruen || []).filter(k => GGAR.inPoly(Z.x, Z.y, k.poly) || GGAR.polyAbstand(Z.x, Z.y, k.poly) < r),
    });
  }
  // The place to stand: rings round it, every seven degrees. o: { r: [distances], z: eye height, abend, sonne: the sun's direction or null, tief: the sun is low,
  // ausser: [[x, y] …] not from there again, pad: how near things on the way may stand }
  function stand(Z, W0, o = {}) {
    // (round something large, a house, the rings are wider; V48: something tall, a tree house, too – one stood under its stairs and saw posts)
    const breit = max(0, (Z.r || 1) - 2.4, ((Z.h || 1) - HOCH) * 1.2),
      RR = o.r || [4.6, 5.4, 6.3, 7.4, 8.6].map(q => q + breit * 1.3),
      z = o.z ?? 1.6,
      r0 = o.r0 || clamp(Z.r * 1.5 + 3, RR[0], RR[RR.length - 1]),
      W = umher(W0, Z, RR[RR.length - 1] + 0.8),
      eigen = new Set((Z.dinge || []).map(d => d.id).filter(i => i != null));
    const C = [];
    for (const r of RR)
      for (let a = 0; a < 360; a += 7.5) {
        const p = [Z.x + sin(a * RAD) * r, Z.y + cos(a * RAD) * r];
        if (!frei(p[0], p[1], z, W, o)) continue;
        const v = sicht([p[0], p[1], W.boden(p[0], p[1]) + z], Z, W);
        if (v < 0.5) continue;
        const yaw = kompass(p, [Z.x, Z.y]);
        let w = 5 * v - 0.16 * abs(r - r0);
        for (const d of W.dinge) {
          const e = weit(p, [d.x, d.y]);
          if (e > 1.5 && e < 19 && winkel(kompass(p, [d.x, d.y]), yaw) < 31)
            w += wert(d, o.abend) * (1 - 0.04 * e) * (d.heute ? 0.25 : 0.5);
        }
        let bunt = 0;
        for (const t of W.pflanzen || []) {
          const e = weit(p, [t.x, t.y]);
          if (e > 1 && e < 14 && winkel(kompass(p, [t.x, t.y]), yaw) < 31)
            bunt += (t.bunt ? 0.5 : 0.22) * (1 - 0.05 * e);
        }
        w += min(4, bunt);
        // right before one's nose nothing tall
        for (const t of W.pflanzen || []) if (t.h > 0.9 && weit(p, [t.x, t.y]) < 0.7 + (t.w || 1) / 2) w -= 3;
        if (Number.isFinite(Z.front) && winkel(Z.front, kompass([Z.x, Z.y], p)) < 75)
          w += Z.art === 'haus' || Z.art === 'stube' ? 2.8 : 1.6;
        // not out of the middle of a bed
        for (const d of W.dinge) if (d.art === 'beet' && weit(p, [d.x, d.y]) < (d.r || 1) * 0.85) w -= 1.5;
        if (o.sonne != null) {
          const s = winkel(yaw, o.sonne);
          // a low sun: beside the picture it gilds, right in it it blinds, behind one it flattens; a high one better not ahead
          if (o.tief) w += s < 16 ? -3 : s < 75 ? 1.8 : s < 120 ? 0.9 : -0.4;
          // (a house shows its shaded side then: twice as bad)
          else w += (s < 40 ? -2 : s < 75 ? -0.9 : 0) * (['haus', 'dach', 'stube'].includes(Z.art) ? 2 : 1);
        }
        for (const q of o.ausser || []) if (weit(q, p) < 5) w -= 3.5;
        w -= 10 * max(0, voll(p, W.boden(p[0], p[1]) + z, yaw, r, W, eigen) - 0.08);
        C.push({ w, p, yaw, frei: v, r });
      }
    // a post, a lamp, the back of a chair right before the lens: asked only of the best ones
    let best = null;
    for (const c of C.sort((a, b) => b.w - a.w).slice(0, 24)) {
      let n = 0;
      if (W.steht)
        for (const s of [0.9, 1.6, 2.4, 3.2]) {
          if (s > c.r - (Z.r || 1) * 0.9) break;
          for (const a of [-20, -10, 0, 10, 20]) {
            const g = (c.yaw + a) * RAD;
            if (!W.steht(c.p[0] + sin(g) * s, c.p[1] + cos(g) * s)) n += (1.5 - s * 0.3) * (1 - abs(a) * 0.02);
          }
        }
      for (const q of W.pfosten || []) {
        const d = weit(c.p, q),
          a = d < c.r + 0.5 ? winkel(kompass(c.p, q), c.yaw) : 99;
        if (a < 27) n += (d < 2.6 ? 2.4 : 1.3) * (1 - a / 34);
      }
      c.w -= min(6, n);
      if (!best || c.w > best.w) best = c;
    }
    return best;
  }
  // ---------------- how the camera moves ----------------
  // round the place on an arc: as wide as there is room, else a few steps towards it. → kam(u)
  function bogen(S, Z, W0, o = {}) {
    const W = umher(W0, Z, S.r + 0.8),
      z0 = o.z ?? 1.6,
      z1 = o.z1 ?? z0 + 0.12,
      bz = o.blick ?? min(1.1, 0.45 + (Z.h || 1) * 0.18) + max(0, (Z.h || 1) - HOCH) * 0.7,
      gz = W.boden(Z.x, Z.y),
      a0 = kompass([Z.x, Z.y], S.p),
      ort = (d, r) => [Z.x + sin((a0 + d) * RAD) * r, Z.y + cos((a0 + d) * RAD) * r],
      gut = (d, r) => {
        const q = ort(d, r);
        return frei(q[0], q[1], z0, W, o) && sicht([q[0], q[1], W.boden(q[0], q[1]) + z0], Z, W) >= 0.5;
      };
    // (metres walked, not degrees: a wide ring needs fewer)
    const ganz = (o.lang ?? 2.4) / S.r / RAD / 2;
    let von = 0,
      bis = 0;
    for (let k = 1; k <= 6 && gut((ganz * k) / 6, S.r); k++) bis = (ganz * k) / 6;
    for (let k = 1; k <= 6 && gut((-ganz * k) / 6, S.r); k++) von = (-ganz * k) / 6;
    // towards it only as far as one may stand
    let nah = o.nah ?? 0.94;
    while (nah < 1 && ![von, 0, bis].every(d => gut(d, S.r * nah))) nah = min(1, nah + 0.03);
    const dreh = o.dreh === -1 ? -1 : 1;
    return u => {
      const k = clamp(u, 0, 1),
        d = dreh > 0 ? misch(von, bis, k) : misch(bis, von, k),
        q = ort(d, S.r * misch(1, nah, k));
      return { p: [q[0], q[1], W.boden(q[0], q[1]) + misch(z0, z1, k)], b: [Z.x, Z.y, gz + bz], fov: o.fov || 50 };
    };
  }
  // a line of points walked at an even pace: s metres along it, softened over w metres on both sides
  function linie(L) {
    const S = [0];
    for (let i = 1; i < L.length; i++) S.push(S[i - 1] + weit(L[i - 1], L[i]));
    const lang = S[S.length - 1],
      bei = s => {
        const t = clamp(s, 0, lang);
        let i = 1;
        while (i < S.length - 1 && S[i] < t) i++;
        const k = (t - S[i - 1]) / (S[i] - S[i - 1] || 1);
        return [misch(L[i - 1][0], L[i][0], k), misch(L[i - 1][1], L[i][1], k)];
      };
    const weich = (s, w) => {
      const h = max(0, min(w, s, lang - s));
      let x = 0,
        y = 0;
      for (let i = -4; i <= 4; i++) {
        const q = bei(s + (i / 4) * h);
        x += q[0] / 9;
        y += q[1] / 9;
      }
      return [x, y];
    };
    return { lang, bei, weich };
  }
  const mitte = P => P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
  // the first shot: in through the gate and along the way one would take, at a stroll
  function ankommen(W, o = {}) {
    let L = W.weg && W.weg.length > 1 ? W.weg : null;
    if (!L || linie(L).lang < 6) L = [W.tor, mitte(W.rand)];
    const G = linie(L),
      weg = max(1, min(o.weg ?? 11, G.lang - 2.5));
    return {
      lang: weg,
      kam: u => {
        const s = weg * clamp(u, 0, 1),
          p = G.weich(s, 1.6),
          b = G.weich(min(G.lang, s + 7), 3),
          g = W.boden(p[0], p[1]);
        return { p: [p[0], p[1], g + 1.62], b: [b[0], b[1], misch(g, W.boden(b[0], b[1]), 0.6) + 1.35], fov: 58 };
      },
    };
  }
  // from above: which side shows the garden with the fewest crowns before it
  function oben(W, C, o = {}) {
    const r = o.r ?? 24,
      h = o.h ?? 12.5,
      T = [
        [0, 0],
        [7, 0],
        [-7, 0],
        [0, 8],
        [0, -8],
      ];
    let best = null;
    for (let a = 0; a < 360; a += 15) {
      const p = [C[0] + sin(a * RAD) * r, C[1] + cos(a * RAD) * r];
      if (!frei(p[0], p[1], h, W, { innen: false })) continue;
      const A = [p[0], p[1], W.boden(p[0], p[1]) + h];
      let n = 0;
      for (const [x, y] of T) {
        const b = [C[0] + x, C[1] + y, W.boden(C[0] + x, C[1] + y) + 0.6];
        if (!W.kronen.some(k => GGAR.durchKrone(A, b, k))) n++;
      }
      let w = n;
      if (o.sonne != null && winkel(kompass(p, C), o.sonne) < 50) w -= 1.6;
      if (o.lieber != null) w += 1.2 * cos((a - o.lieber) * RAD);
      if (!best || w > best.w) best = { w, a, frei: n / T.length };
    }
    const a0 = best ? best.a : 225,
      dreh = o.dreh ?? 13;
    return u => {
      const k = clamp(u, 0, 1),
        a = (a0 + misch(-dreh / 2, dreh / 2, k)) * RAD,
        q = misch(r, r * (o.weiter ?? 1), k),
        g = W.boden(C[0], C[1]);
      return {
        p: [C[0] + sin(a) * q, C[1] + cos(a) * q, g + misch(h, o.h1 ?? h + 3, k)],
        b: [C[0], C[1], g + 0.6],
        fov: 46,
      };
    };
  }
  // ---------------- the hours ----------------
  function stunden(auf, unter) {
    const A = Number.isFinite(auf) ? auf : 7 * 60,
      U = Number.isFinite(unter) ? unter : 17 * 60,
      tag = U - A,
      r = v => Math.round(v);
    return {
      tor: r(A + 52),
      blume: r(A + tag * 0.3),
      platz: r(A + tag * 0.46),
      oben: r(A + tag * 0.68),
      gold: r(U - min(66, tag * 0.13)),
      licht: r(U + 33),
      nacht: r(U + 58),
    };
  }
  // the light to plan by: the sun half high, so that things throw a shadow of about their own length, and beside the one who looks – right behind him it
  // flattens everything, before him all he sees lies in the shade
  function schoenste(L, kam) {
    let best = null;
    for (const q of L) {
      const s = winkel(q.az, kam),
        w = -Math.pow((q.el - 42) / 15, 2) - Math.pow((s - 38) / 36, 2);
      if (!best || w > best.w) best = { w, m: q.m };
    }
    return best ? best.m : null;
  }
  // ---------------- the film ----------------
  const NOCHMAL = { platz: 'Mittag', gold: 'Feierabend', licht: 'Die Lichter gehen an' };
  function film(W, o) {
    let n;
    const G = schritte(W, o);
    do n = G.next();
    while (!n.done);
    return n.value;
  }
  // … worked out picture by picture (it takes a few tenths of a second in all: the page does one a frame)
  function* schritte(W, o = {}) {
    const H = stunden(o.auf, o.unter),
      geplant = W.dinge.filter(d => !d.heute),
      // a draft carries the film; without one the garden of today does
      viel = geplant.reduce((s, d) => s + wert(d, false), 0) >= 5,
      L = viel ? geplant : W.dinge,
      TAG = gruppen(L, false, 5),
      ABEND = gruppen(L, true, 4),
      S = [],
      war = [],
      M = W.sonne || {};
    // (each name once: the second time the hour says where one is)
    const nimm = (art, name, t, kam, mehr) =>
      S.push(
        Object.assign(
          { art, name: name && S.some(q => q.name === name) ? NOCHMAL[art] || '' : name, t, min: H[art], kam },
          mehr
        )
      );
    // --- the gate
    const A = ankommen(W);
    nimm('tor', 'Am Tor', max(6, A.lang / 1.2), A.kam, { weg: A.lang });
    yield;
    // --- what blooms: down to it, along it. A bed beside the way rather than one far off under the trees
    const G0 = W.weg && W.weg.length > 1 ? linie(W.weg) : null,
      amWeg = b => {
        if (!G0) return 0;
        let d = 1e9;
        for (let q = 0; q <= G0.lang; q += 1) d = min(d, weit(G0.bei(q), [b.x, b.y]));
        return d;
      },
      flor = b =>
        (b.art === 'beet' ? 4 : 1) +
        min(
          4,
          (W.pflanzen || []).reduce(
            (n, t) => n + (t.bunt && weit([t.x, t.y], [b.x, b.y]) < (b.r || 1) + 0.6 ? 0.5 : 0),
            0
          )
        ) -
        0.12 * amWeg(b) -
        (W.kronen.some(k => hypot(k.x - b.x, k.y - b.y) < k.rh) ? 2 : 0);
    for (const b of L.filter(d => d.art === 'beet' || d.art === 'wiese')
      .map(b => [flor(b), b])
      .sort((p, q) => q[0] - p[0])
      .slice(0, 6)
      .map(e => e[1])) {
      const Z = { x: b.x, y: b.y, r: min(1.4, b.r || 1), h: 0.7, dinge: [b] },
        d0 = min(3.4, (b.r || 1) + 1.1),
        P = stand(Z, W, { r: [d0, d0 + 0.6, d0 + 1.2], z: 0.95, pad: 0.3, sonne: M.morgen });
      yield;
      if (!P) continue;
      nimm(
        'blume',
        ORT[b.art],
        7,
        bogen(P, Z, W, { z: 0.92, z1: 1.02, blick: 0.35, lang: 1.7, nah: 0.97, pad: 0.3, fov: 44 }),
        { fuer: { art: b.art, name: b.name, dinge: [b] } } // (natur-film: what is said there)
      );
      break;
    }
    // --- at noon the finest piece that is not the evening's (a fire is saved for the dark)
    // (where nothing shines in the draft: the caravan of today with light in its windows)
    const hell = g => !!g && g.dinge.some(d => ['feuer', 'licht', 'stube'].includes(d.art)),
      glut =
        ABEND.find(hell) ||
        gruppen(
          W.dinge.filter(d => d.art === 'stube'),
          true,
          1
        )[0] ||
        ABEND[0],
      fern = (a, b) => !a || !b || weit([a.x, a.y], [b.x, b.y]) > 5,
      haupt = TAG.find(g => fern(g, glut) && g.w > 1.8) || TAG[0];
    if (haupt) {
      const P = stand(haupt, W, { sonne: M.mittag });
      if (P) {
        war.push(P.p);
        nimm('platz', ortName(haupt), 8, bogen(P, haupt, W, { lang: 2.8 }), { gruppe: haupt });
      }
      yield;
    }
    // --- the whole from above
    const alle = L.filter(d => d.art !== 'weg'),
      sw = alle.reduce((s, d) => s + wert(d), 0) || 1,
      C = alle.length
        ? [alle.reduce((s, d) => s + d.x * wert(d), 0) / sw, alle.reduce((s, d) => s + d.y * wert(d), 0) / sw]
        : mitte(W.rand);
    // (with a draft: first as it is today, then what is planned comes up in the same picture)
    const flug = oben(W, C, { r: 25, h: 11, h1: 15, lieber: 235, sonne: M.nachmittag });
    if (viel) {
      nimm('heute', 'Heute', 3.4, u => flug(u * 0.32), { min: H.oben - 1, vorher: true });
      nimm('oben', 'Dein Garten', 7, u => flug(0.32 + u * 0.68), { steht: true });
    } else nimm('oben', 'Der ganze Garten', 8, flug);
    yield;
    // --- the low sun: another place where there is one
    // (not under a tree, where the last sun does not come; not the fire that is saved for the dark)
    const licht = g => !W.kronen.some(k => hypot(k.x - g.x, k.y - g.y) < k.rh * 0.9),
      zweit =
        TAG.find(g => fern(g, haupt) && fern(g, glut) && g.w > 1.6 && licht(g)) ||
        TAG.find(g => fern(g, haupt) && g.w > 1.6 && licht(g)) ||
        haupt;
    if (zweit) {
      const P = stand(zweit, W, { sonne: M.abend, tief: true, ausser: war });
      if (P) {
        war.push(P.p);
        nimm('gold', ortName(zweit), 8, bogen(P, zweit, W, { lang: 2, nah: 0.9, dreh: -1 }), {
          gruppe: zweit,
        });
      }
    }
    yield;
    // --- the lights come on
    if (glut) {
      const P = stand(glut, W, { abend: true, sonne: M.abend, ausser: war });
      if (P)
        nimm(
          'licht',
          glut.art === 'feuer' ? 'Am Feuer' : hell(glut) ? 'Die Lichter gehen an' : 'Blaue Stunde',
          10,
          bogen(P, glut, W, { lang: 2.2, nah: 0.86, z: 1.45, z1: 1.5 }),
          { gruppe: glut }
        );
    }
    yield;
    // --- the night over it, slowly up and away
    const N = glut ? [misch(C[0], glut.x, 0.6), misch(C[1], glut.y, 0.6)] : C;
    nimm('nacht', '', 9, oben(W, N, { r: 19, h: 9, h1: 14.5, weiter: 1.35, lieber: 235, dreh: 9 }), { ende: true });
    return S;
  }
  // ---------------- a year at one place ----------------
  // what stays and what changes: the finest place on eight days, the camera going on slowly all the while as if it were one afternoon
  // [name, month, day, hour as a share of the day from sunrise to sunset, weather (wetter/wx_data.js PRESETS), seconds (3.7)]
  const JAHR = [
    ['April', 4, 24, 0.24, 'sonnig'],
    ['Mai', 5, 20, 0.7, 'sonnig'],
    ['Juni', 6, 21, 0.4, 'sonnig'],
    ['August', 8, 8, 0.88, 'still'],
    ['September', 9, 12, 0.075, 'still'],
    ['Oktober', 10, 18, 0.74, 'herbst'],
    ['Dezember', 12, 6, 0.16, 'reif'],
    // (the year ends as the day does: a little after sunset, the fire and the lanterns come on in the snow)
    ['Januar', 1, 18, 1.045, 'verschneit', 7],
  ];
  function jahr(W0, lauf) {
    // (the grasses in the beds are as tall as a man from August to the snow: no line of sight goes over a bed here)
    const W = Object.assign({}, W0, {
        gruen: (W0.gruen || []).map(k => (k.z1 - k.z0 > 1.8 ? Object.assign({}, k, { z1: k.z0 + 2.9 }) : k)),
      }),
      geplant = W.dinge.filter(d => !d.heute),
      L = geplant.reduce((s, d) => s + wert(d, false), 0) >= 5 ? geplant : W.dinge,
      // (the year ends in the dark: the fire, if there is one – else the finest place by day)
      F = gruppen(L, true, 1)[0],
      Z = F && F.art === 'feuer' ? F : gruppen(L, false, 1)[0],
      P = Z && stand(Z, W, { sonne: (W.sonne || {}).nachmittag });
    if (!P) return [];
    const weg = bogen(P, Z, W, { lang: 3.6, nah: 0.86, fov: 54 }),
      n = JAHR.length;
    return JAHR.map(([name, m, d, k, wetter, t = 3.7], i) => {
      const q = (lauf && lauf(m, d)) || {},
        A = Number.isFinite(q.auf) ? q.auf : 7 * 60,
        U = Number.isFinite(q.unter) ? q.unter : 17 * 60;
      return {
        art: 'jahr',
        name,
        t,
        min: Math.round(A + (U - A) * k),
        tag: [m, d],
        wetter,
        kam: u => weg((i + clamp(u, 0, 1)) / n),
        gruppe: Z,
        ende: i === n - 1,
      };
    });
  }
  return {
    WERT,
    JAHR,
    jahr,
    art,
    ortName,
    gruppen,
    frei,
    sicht,
    voll,
    stand,
    bogen,
    linie,
    ankommen,
    oben,
    stunden,
    schoenste,
    film,
    schritte,
    sanft,
    kompass,
    winkel,
  };
})();
if (typeof window !== 'undefined') window.GGRUNDREIN = GGRUNDREIN;

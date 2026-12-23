// ===================== natur-hand: doing it with one's own hands – the rules (GGSREIN, pure) =====================
// Falko, 23.12.2026: „Selbst Hand anlegen: beim Bauen mitmachen, anzeichnen, sägen, bohren, schrauben, ins Wasser stellen.“ He wants to build
// with his family for real later: whoever does it here shall know afterwards how it goes. So the numbers here are those of a workshop: millimetres,
// degrees, the speed of a hand, the thread of a screw. No page, no three.js (viz3/test/unit/natur_hand.test.mjs).
//   GGSREIN.aufgaben(W, i)      what of step i one can do oneself → [{ art, teil, mass, b, h, … }] in the order of the work
//   GGSREIN.saege(o)            a cut: { zug(s, x, dt), S, flaeche(y, z), ergebnis() }
//   GGSREIN.blase(o)            the bubble of a spirit level: { takt(dt, mmProM), x, ruhig }
//   GGSREIN.nagel(o) · bohrer(o) · schraube(o)
//   GGSREIN.urteil(art, e)      how it came out → { stufe, titel, text, wissen, reparatur }
// Frame of a cut: x along the timber (the part one keeps lies at −x, the offcut at +x), y ahead of the worker (0 … b), z up (0 … h), metres.
export const GGSREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    glatt = s => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s)),
    misch = (a, b, k) => a + (b - a) * k,
    GRAD = 180 / Math.PI;
  const de = (v, n = 1) => {
    const s = (+v).toFixed(n);
    return (n ? s.replace(/0+$/, '').replace(/\.$/, '') : s).replace('.', ',');
  };
  // repeatable chance
  function zufall(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // ---------------------------------------------------------------- what one can do of a step ----------------------------------------------------------------
  const HOLZ = new Set(['holz', 'bretter']);
  // the piece of wood of the step that is cut to length: the first one that is long and thick enough to lie on two trestles
  function holzVon(W, s) {
    let best = null;
    for (const id of s.setzt || []) {
      const T = W.teile.find(t => t.id === id);
      if (!T || T.hilf || !HOLZ.has(T.lager)) continue;
      const m = massVon(T);
      if (!m || m[2] < 18 || m[0] < 1.4 || m[1] < 1.4 || m[1] > 32) continue;
      const w = (m[2] >= 40 && m[2] <= 420 ? 2 : 0) + (m[0] >= 3.5 ? 1 : 0) + (T.name ? 0.1 : 0);
      if (!best || w > best.w) best = { T, m, w };
    }
    return best;
  }
  // [thin side, broad side, length] in cm of a part: as the plan tells it, else from its one box
  function massVon(T) {
    let q = Array.isArray(T.mass) && T.mass.length === 3 && T.mass.every(v => v > 0) ? T.mass.slice() : null;
    if (!q && T.p && T.p.length === 1) {
      const p = T.p[0];
      if (p.t === 'box') q = [p.a[1] - p.a[0], p.a[3] - p.a[2], p.a[5] - p.a[4]].map(v => v * 100);
      else if (p.t === 'stab') q = [p.q[0] * 100, p.q[1] * 100, Math.hypot(...p.von.map((v, k) => p.bis[k] - v)) * 100];
    }
    if (!q) return null;
    q.sort((a, b) => a - b);
    return q.map(v => Math.round(v * 10) / 10);
  }
  const nameVon = (W, id) => ((id && W.teile.find(t => t.id === id)) || {}).name || '';
  function aufgaben(W, i) {
    const s = W && W.schritte && W.schritte[i],
      L = [];
    if (!s) return L;
    const G = s.griffe || [],
      hat = art => G.find(g => g.art === art && Array.isArray(g.an) && !g.liegend),
      h = holzVon(W, s);
    if (h) {
      const q = { teil: h.T.id, name: h.T.name || 'Holz', l: h.m[2], h: h.m[0], b: h.m[1] };
      L.push({ art: 'anzeichnen', ...q }, { art: 'saegen', ...q });
    }
    const dazu = (art, g) => g && L.push({ art, g, teil: g.teil || null, name: nameVon(W, g.teil) });
    const c = hat('schrauben');
    dazu('waage', hat('wasserwaage'));
    dazu('bohren', hat('bohren') || c);
    if (c) dazu('schrauben', c);
    else dazu('nageln', hat('haemmern'));
    return L;
  }
  // ---------------------------------------------------------------- marking ----------------------------------------------------------------
  // where the pencil line is against the measure in the plan: + too long, − too short, in mm. strichCm: where one put the tick on the rule,
  // nullMm: how far the rule's zero stands out over the timber's end (+: everything becomes shorter)
  const strich = (sollCm, strichCm, nullMm = 0) => Math.round(((strichCm - sollCm) * 10 - nullMm) * 10) / 10;
  // ---------------------------------------------------------------- sawing ----------------------------------------------------------------
  // European hand saw: it cuts on the push. The blade slopes down ahead by NEIG, so the far edge is cut first; its line of teeth runs through the
  // timber at the depth d (measured along the normal of that line). The blade can only turn in its own kerf, it cannot jump sideways: whoever
  // steers late gets a curve. Calm strokes cut well, hurried ones let the blade wobble and tear.
  const NEIG = 0.7; // rad, about 40°
  const RUHE = 0.95; // m/s: up to here a hand stays calm
  const FUGE = 0.0021; // m: the width of the kerf
  function saege(o = {}) {
    const b = o.b || 0.08,
      h = o.h || 0.08,
      sn = Math.sin(NEIG),
      cs = Math.cos(NEIG),
      D = b * sn + h * cs, // from the far top edge to the near bottom edge, along the normal
      N = clamp(Math.round(4 + D * 72), 5, 15), // strokes of a calm hand
      R = zufall(o.seed || 7),
      zieh = (R() - 0.5) * 0.9, // every saw pulls a little to one side (degrees)
      M = 64,
      spur = new Float32Array(M + 1), // the place of the blade over the depth
      rauh = new Float32Array(M + 1);
    const S = {
      d: 0, // 0 … 1 how far through
      x: o.x0 || 0, // the blade against the line, metres (+ into the offcut)
      w: 0, // its heading, degrees
      s: 0, // where in the stroke, metres (+ pushed)
      v: 0,
      hast: 0, // 0 … 1 how hurried the last strokes were
      hastMax: 0,
      klemmt: 0,
      riss: 0, // the splinter at the end, 0 … 1
      zuege: 0,
      hin: 0,
      da: false,
      ab: false,
      spaene: 0, // metres of cutting since it was last asked (the sawdust)
      angesetzt: false,
    };
    let j = 0;
    spur[0] = S.x;
    // the saw at s (metres along its stroke), the hand tends to x (metres against the line), in the time dt
    function zug(s, x, dt) {
      if (S.ab || !(dt > 0)) return S;
      if (!S.da) {
        S.da = true; // (taken up: where it is now is no stroke)
        S.s = s;
        return S;
      }
      const ds = s - S.s,
        v = ds / dt,
        l = Math.abs(ds);
      S.s = s;
      S.v += (v - S.v) * Math.min(1, dt * 18);
      if (l < 1e-6) {
        S.hast = Math.max(0, S.hast - dt * 0.8);
        return S;
      }
      // a stroke is counted when it turns
      if (ds > 0 && S.hin <= 0) S.zuege++;
      S.hin = ds > 0 ? 1 : -1;
      const eil = Math.max(0, Math.abs(v) - RUHE) / 0.9;
      S.hast = clamp(S.hast + (Math.min(1.4, eil) - S.hast) * Math.min(1, l * 5), 0, 1);
      S.hastMax = Math.max(S.hastMax, S.hast);
      // the heading follows the hand while the saw moves; hurried it is thrown about
      const will = clamp((x - S.x) * 900, -7, 7);
      S.w += (will + zieh * (1 - S.d) - S.w) * Math.min(1, l * 5.5);
      S.w += (R() - 0.5) * 420 * S.hast * Math.min(0.06, l);
      S.w = clamp(S.w, -8, 8);
      S.klemmt = clamp((Math.abs(S.w) - 4.2) / 2.5, 0, 1);
      if (ds < 0) return S;
      // cutting: a jamming blade brings little, a hurried one jumps; the first strokes only make the notch
      const gut = (1 - 0.45 * S.hast) * (1 - 0.75 * S.klemmt) * (S.angesetzt ? 1 : 0.45),
        d0 = S.d;
      if (S.zuege > 2) S.angesetzt = true;
      S.d = Math.min(1, S.d + (ds / 0.3 / N) * gut);
      S.x += Math.tan(S.w / GRAD) * (S.d - d0) * D;
      S.spaene += (S.d - d0) * D;
      if (S.d > 0.86 && v > 0.62) S.riss = clamp(S.riss + (S.d - d0) * 9 * (v - 0.5), 0, 1);
      while (j < M && S.d * M >= j + 1) {
        j++;
        spur[j] = S.x;
        rauh[j] = S.hast;
      }
      if (S.d >= 1) {
        while (j < M) {
          j++;
          spur[j] = S.x;
          rauh[j] = S.hast;
        }
        S.ab = true;
      }
      return S;
    }
    // how deep the blade has to be to reach the point (y, z) of the section: 0 at the far top edge, 1 at the near bottom edge
    const tiefeBei = (y, z) => clamp(((b - y) * sn + (h - z) * cs) / D, 0, 1);
    const an = (A, d) => {
      const q = clamp(d, 0, 1) * M,
        k = Math.min(M - 1, Math.floor(q));
      return A[k] + (A[k + 1] - A[k]) * (q - k);
    };
    // where the cut lies at the point (y, z), metres against the line; what is not cut yet: where the blade stands
    const flaeche = (y, z) => {
      const d = tiefeBei(y, z);
      return d <= S.d ? an(spur, Math.min(d, j / M)) : S.x;
    };
    const rauBei = (y, z) => an(rauh, tiefeBei(y, z));
    // the height of the kerf's bottom at y (metres over the underside), h: not cut there yet
    const grund = y => clamp(h - (S.d * D - (b - y) * sn) / cs, 0, h);
    // the plane through the cut: mean offset (mm), out of square over the breadth and out of plumb over the height (degrees)
    function ergebnis() {
      let n = 0,
        m = 0,
        my = 0,
        mz = 0,
        yy = 0,
        zz = 0;
      const P = [];
      for (let a = 0; a <= 8; a++)
        for (let c = 0; c <= 8; c++) {
          const y = (a / 8 - 0.5) * b,
            z = (c / 8 - 0.5) * h,
            x = flaeche(y + b / 2, z + h / 2) * 1000;
          P.push([y, z, x]);
          n++;
          m += x;
          my += x * y;
          mz += x * z;
          yy += y * y;
          zz += z * z;
        }
      m /= n;
      const ky = my / yy, // mm per metre
        kz = mz / zz;
      let r = 0,
        lo = 1e9,
        hi = -1e9,
        ra = 0;
      for (const [y, z, x] of P) {
        const e = x - m - ky * y - kz * z;
        r += e * e;
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
      for (let k = 0; k <= M; k++) ra += rauh[k];
      return {
        ab: Math.round(m * 10) / 10,
        winkel: Math.round(Math.atan(ky / 1000) * GRAD * 10) / 10,
        lot: Math.round(Math.atan(kz / 1000) * GRAD * 10) / 10,
        spanne: Math.round((hi - lo) * 10) / 10, // mm between the lowest and the highest place of the cut
        welle: Math.round(Math.sqrt(r / n) * 10) / 10,
        rau: Math.round((ra / (M + 1)) * 100) / 100,
        riss: Math.round(S.riss * 100) / 100,
        zuege: S.zuege,
      };
    }
    const setze = x => {
      S.x = spur[0] = x;
    };
    return { S, zug, setze, flaeche, rauBei, tiefeBei, grund, ergebnis, b, h, D, N, NEIG };
  }
  // ---------------------------------------------------------------- the spirit level ----------------------------------------------------------------
  // The vial is a bent tube: the bubble stands where it is highest, WEITE mm to the side for each mm per metre, and it is slow – it needs about
  // two seconds until one may believe it. At the ends of the glass it stops.
  const WEITE = 1.9, // mm of the bubble for 1 mm/m
    ENDE = 17, // mm: the end of the glass
    STRICH = 6.8; // mm: the two lines from the middle; the bubble is 12 mm long
  function blase(o = {}) {
    const B = { x: o.x != null ? o.x : ENDE, v: 0, ruhig: 0, mitte: false };
    // neigung: mm per metre, + the right end is higher (the bubble goes to the right)
    B.takt = (dt, neigung) => {
      const ziel = clamp(neigung * WEITE, -ENDE, ENDE);
      for (let r = Math.min(dt, 0.25); r > 1e-6;) {
        const d = Math.min(r, 1 / 90);
        r -= d;
        B.v += ((ziel - B.x) * 22 - B.v * 7.2) * d;
        B.x += B.v * d;
        if (B.x > ENDE || B.x < -ENDE) {
          B.x = clamp(B.x, -ENDE, ENDE);
          B.v = 0;
        }
      }
      const still = Math.abs(B.v) < 1.2 && Math.abs(ziel - B.x) < 0.5;
      B.ruhig = still ? B.ruhig + dt : 0;
      B.mitte = Math.abs(B.x) <= 0.9;
      return B;
    };
    return B;
  }
  // how the reading is judged: mm per metre
  const waageStufe = n => (Math.abs(n) <= 0.35 ? 3 : Math.abs(n) <= 1 ? 2 : Math.abs(n) <= 2.5 ? 1 : 0);
  // ---------------------------------------------------------------- the nail ----------------------------------------------------------------
  // l: the nail's length in mm. A blow: kraft 0 … 1, daneben: mm from the middle of the head, schraeg: how slanted the hammer comes, degrees
  function nagel(o = {}) {
    const N = { l: o.l || 80, tief: 0, krumm: 0, schlaege: 0, delle: 0, fertig: false, letzter: '' };
    N.schlag = (kraft, daneben, schraeg = 0) => {
      if (N.fertig || N.krumm >= 28) return N;
      N.schlaege++;
      const off = Math.abs(daneben),
        k = clamp(kraft, 0, 1);
      if (off > 11) {
        // the hammer hits the wood: the half moon every carpenter knows
        N.delle = Math.min(1, N.delle + 0.35 + 0.4 * k);
        N.letzter = 'holz';
        return N;
      }
      // while the nail stands free it bends easily, sunk in it does not any more
      const frei = 1 - N.tief,
        q = Math.max(0, off - 3.4) * 4.4 + Math.max(0, Math.abs(schraeg) - 4) * 1.1;
      N.krumm = Math.min(45, N.krumm + q * (0.35 + k) * frei * frei);
      const zu = N.schlaege === 1 && N.tief < 0.05 ? 0.06 + 0.1 * k : 0.05 + 0.37 * k * k;
      N.tief = Math.min(1, N.tief + zu * (1 - 0.6 * clamp(N.krumm / 30, 0, 1)) * (off > 6 ? 0.5 : 1));
      N.letzter = q > 3 ? 'schief' : 'gut';
      if (N.tief > 0.985) {
        N.tief = 1;
        if (k > 0.93) N.delle = Math.min(1, N.delle + 0.3);
        N.fertig = true;
      }
      return N;
    };
    N.zieh = () => Object.assign(N, { tief: 0, krumm: 0, schlaege: 0, fertig: false, letzter: '' });
    return N;
  }
  // ---------------------------------------------------------------- drilling and screwing ----------------------------------------------------------------
  // drilling: gas 0 … 1, kx, ky degrees off square (sideways, ahead) → how deep, how slanted the hole becomes
  function bohrer(o = {}) {
    const B = { tief: 0, kx: 0, ky: 0, weg: 0, fertig: false, dreh: 0 },
      T = o.sek || 2.6;
    B.takt = (dt, gas, kx, ky) => {
      if (B.fertig) return B;
      B.dreh += (clamp(gas, 0, 1) - B.dreh) * Math.min(1, dt * 7);
      const schief = Math.hypot(kx, ky),
        dd = ((B.dreh * dt) / T) * (schief > 9 ? 0.5 : 1);
      if (dd > 0) {
        // the beginning decides: later the hole guides the bit
        const g = dd * (1.8 - 1.5 * B.tief);
        B.kx += kx * g;
        B.ky += ky * g;
        B.weg += g;
      }
      B.tief = Math.min(1, B.tief + dd);
      if (B.tief >= 1 - 1e-9) B.fertig = true;
      return B;
    };
    B.winkel = () => (B.weg ? Math.round((Math.hypot(B.kx, B.ky) / B.weg) * 10) / 10 : 0);
    return B;
  }
  // a wood screw that draws two parts together: spalt – mm between them; gebohrt – with a pilot hole
  function schraube(o = {}) {
    const gebohrt = o.gebohrt !== false;
    const S = {
      tief: 0, // 0 … 1: the head touches at 1
      spalt: o.spalt != null ? o.spalt : 3,
      senk: 0, // mm the head is sunk
      moment: 0, // 0 … 1.4: what the hand feels
      dreh: 0,
      um: 0, // turns
      platzt: 0, // the wood splits: 0 … 1
      ueber: false,
      fertig: false,
      kx: 0,
      weg: 0,
    };
    const s0 = S.spalt;
    S.takt = (dt, gas, kipp = 0) => {
      if (S.fertig) return S;
      S.dreh += (clamp(gas, 0, 1) - S.dreh) * Math.min(1, dt * (gas > S.dreh ? 6 : 14));
      const w = S.dreh;
      S.um += w * dt * 7.5;
      if (S.tief < 1) {
        S.tief = Math.min(1, S.tief + w * dt * 0.42 * (gebohrt ? 1 : 0.62));
        S.moment = (gebohrt ? 0.22 : 0.45) + (gebohrt ? 0.3 : 0.5) * S.tief;
        S.kx += Math.abs(kipp) * w * dt;
        S.weg += w * dt;
        if (!gebohrt && S.tief > 0.45) S.platzt = Math.min(1, S.platzt + w * dt * 0.55);
      } else if (S.spalt > 0.02) {
        // the head pulls the board up to the wood
        S.spalt = Math.max(0, S.spalt - w * dt * 5.5);
        S.moment = 0.55 + 0.3 * (1 - S.spalt / Math.max(0.1, s0));
      } else {
        S.senk += w * dt * 5.2;
        S.moment = 0.9 + S.senk * 0.12;
        if (S.senk > 4.2) {
          S.ueber = true;
          S.moment = 0.12; // it turns through: the fibres are torn
          S.fertig = true;
        }
      }
      return S;
    };
    S.winkel = () => (S.weg ? Math.round((S.kx / S.weg) * 10) / 10 : 0);
    // the trigger let go: is it tight?
    S.sitzt = () => S.tief >= 1 && S.spalt <= 0.02;
    return S;
  }
  // ---------------------------------------------------------------- how it came out ----------------------------------------------------------------
  // stufe: 3 wie vom Zimmermann · 2 sauber · 1 geht · 0 nacharbeiten. All words friendly: what happened, what it means, what one does about it
  const STUFE = ['Das bessern wir aus', 'Das geht', 'Sauber', 'Wie vom Zimmermann'];
  const WISSEN = {
    einpassen: [
      'Einer sagt an, und zwar immer derselbe: Eins, zwei, hoch. So hebt keiner allein.',
      'Aus den Knien heben, mit geradem Rücken, und den Balken nah am Körper halten.',
      'Nie die Finger zwischen Balken und Auflager. Erst auf eine Leiste absetzen, die Leiste zum Schluss herausziehen.',
      'Die krumme Seite kommt nach oben: Die Last drückt den Balken mit der Zeit gerade.',
      'Zwischen Stein und Holz gehört ein Streifen Dachpappe. Dann zieht das Holz kein Wasser.',
    ],
    anzeichnen: [
      'Zweimal messen, einmal sägen: Das zweite Mal vom anderen Ende her, dann fällt jeder Ablesefehler auf.',
      'Das Kreuz kommt auf das Abfallstück. Gesägt wird immer auf der Seite mit dem Kreuz.',
      'Ein harter, spitzer Bleistift: Ein stumpfer Strich ist schon einen Millimeter breit.',
      'Mehrere gleiche Teile zeichnet man nach dem ersten Stück an, nicht nach dem Zollstock. Dann sind alle gleich.',
      'Der Anschlag des Winkels liegt immer an derselben Kante. Bauholz ist nie ganz rechtwinklig.',
    ],
    saegen: [
      'Der Strich bleibt stehen: Die Fuge der Säge ist zwei Millimeter breit und gehört ins Abfallstück.',
      'Erst zwei-, dreimal zurückziehen, dann schieben. Der Daumen führt das Blatt, bis es seine Spur hat.',
      'Das Abfallstück muss frei fallen können. Wer zwischen den Böcken sägt, klemmt sich das Blatt ein.',
      'Lange Züge mit wenig Druck: Die Säge schneidet durch ihr Gewicht, nicht durch Kraft.',
      'Auf den letzten zwei Zentimetern das Stück stützen und sachte sägen, sonst reißt unten ein Span aus.',
      'Sobald das Blatt seine Spur hat, bleibt die haltende Hand eine Handbreit daneben.',
    ],
    waage: [
      'Umschlagprobe: Wasserwaage umdrehen. Zeigt sie dasselbe, stimmt sie. Wenn nicht, liegt es an ihr.',
      'Die Blase braucht einen Augenblick. Erst loslassen, dann ablesen.',
      'Die Blase läuft immer zum höheren Ende.',
      'Ein Keil hebt fein: Einen Zentimeter weiter hinein sind es ein bis zwei Millimeter in der Höhe.',
      'Je länger die Waage, desto genauer. Unter eine kurze legt man eine gerade Latte.',
    ],
    pfosten: [
      'Ein Pfosten steht erst, wenn zwei Streben ihn in zwei Richtungen halten.',
      'Zwei benachbarte Seiten prüfen, nie zwei gegenüberliegende.',
      'Erst die eine Richtung stellen und die Strebe festschrauben, dann die andere.',
    ],
    wand: [
      'Eine Wand steht erst, wenn die Streben sie halten. Vorher lässt keiner los.',
      'An beiden Enden prüfen: Eine Wand kann in sich verdreht stehen.',
      'Zum Aufrichten steht niemand auf der Seite, auf die sie fallen könnte.',
    ],
    bohren: [
      'Vorgebohrt wird mit dem Kern der Schraube: für eine 5er Schraube ein 3-mm-Bohrer.',
      'Näher als zehn Schraubendicken am Ende spaltet das Holz leicht. Dort immer vorbohren.',
      'Ein Winkel neben dem Bohrer zeigt sofort, ob er senkrecht steht.',
      'Zwischendurch herausziehen: Dann fallen die Späne aus dem Loch und der Bohrer bleibt kühl.',
      'Schutzbrille auf, auch für ein einziges Loch. Handschuhe aus: Der Bohrer kann sie erfassen und aufwickeln.',
    ],
    schrauben: [
      'Das Loch im oberen Brett etwas weiter bohren: Dann zieht der Kopf das Brett heran, statt es auf Abstand zu halten.',
      'Der Kopf sitzt bündig. Tiefer hinein zerreißt er die Fasern, und Wasser steht in der Mulde.',
      'Draußen Edelstahl: Verzinkte Schrauben machen in Eiche und Lärche schwarze Flecken.',
      'Dreht die Schraube durch, hilft die nächste Größe oder ein Loch daneben.',
    ],
    nageln: [
      'Ein leichter Schlag zum Ansetzen, dann die Finger weg und drei kräftige.',
      'Der Hammer fällt aus dem Handgelenk, der Griff wird ganz hinten gehalten.',
      'Zwei schräg eingeschlagene Nägel halten besser als zwei gerade.',
      'Die Spitze leicht stumpf klopfen: Dann drückt sie die Fasern weg, statt das Holz zu spalten.',
    ],
  };
  const wissen = (art, nr = 0) => {
    const L = WISSEN[art] || WISSEN.anzeichnen;
    return L[((nr % L.length) + L.length) % L.length];
  };
  const mm = v => `${de(Math.abs(v), Math.abs(v) < 10 ? 1 : 0)} mm`;
  const NEU = { id: 'neu', text: 'Neu anzeichnen' };
  // upright: a post and a wall have their own sentences
  const woher = (art, e) =>
    !e || !e.pfosten ? art : !e.was || e.was === 'Der Pfosten' ? 'pfosten' : e.was === 'Die Wand' ? 'wand' : art;
  function urteil(art, e, nr = 0) {
    const U = { stufe: 2, titel: '', text: '', wissen: wissen(woher(art, e), nr), reparatur: null };
    const setz = (stufe, text, reparatur) => {
      U.stufe = stufe;
      U.titel = STUFE[stufe];
      U.text = text;
      U.reparatur = reparatur || null;
      return U;
    };
    if (art === 'anzeichnen') {
      const a = Math.abs(e.ab),
        wie = e.ab > 0 ? 'lang' : 'kurz';
      if (a <= 0.6) return setz(3, 'Der Strich sitzt genau auf dem Maß.');
      if (a <= 1.6) return setz(2, `${mm(e.ab)} zu ${wie}. Das verschwindet in der Fuge.`);
      if (a <= 4) return setz(1, `Der Strich liegt ${mm(e.ab)} zu ${wie}. Man sieht es später an der Fuge.`, NEU);
      return setz(
        0,
        `Der Strich liegt ${mm(e.ab)} daneben, und genau dort würde auch gesägt. Lieber wegradieren und noch einmal messen.`,
        NEU
      );
    }
    if (art === 'saegen') {
      // gesamt: how much the part is off in the end (line and cut together), + too long
      const g = e.gesamt != null ? e.gesamt : e.ab,
        a = Math.abs(g),
        schief = Math.max(Math.abs(e.winkel), Math.abs(e.lot)),
        T = [];
      T.push(a <= 1 ? 'Die Länge stimmt.' : `Das Stück ist ${mm(g)} zu ${g > 0 ? 'lang' : 'kurz'}.`);
      if (schief > 1.2)
        T.push(
          Math.abs(e.winkel) >= Math.abs(e.lot)
            ? `Der Schnitt läuft ${de(schief)}° aus dem Winkel.`
            : `Der Schnitt hängt ${de(schief)}° aus dem Lot.`
        );
      else if (schief <= 0.6 && a <= 1) T.push('Rechtwinklig, das Stirnholz ist glatt.');
      if (e.rau > 0.28) T.push('Die Fläche ist rau: Da war Eile im Spiel.');
      if (e.riss > 0.25) T.push('Unten ist ein Span ausgerissen.');
      const st =
        a > 6 || schief > 5
          ? 0
          : a > 2.6 || schief > 2.2 || e.riss > 0.55
            ? 1
            : a > 1 || schief > 1 || e.rau > 0.3
              ? 2
              : 3;
      if (st >= 2) return setz(st, T.join(' '));
      return setz(
        st,
        T.join(' '),
        g < -4
          ? {
              id: 'holz',
              text: 'Neues Holz nehmen',
              satz: 'Zu kurz lässt sich nicht nachsägen. Das Stück wird ein kürzeres Teil.',
            }
          : { id: 'nach', text: 'Nachschneiden', satz: 'Ein dünner Streifen herunter, und es passt.' }
      );
    }
    if (art === 'waage') {
      const n = Math.abs(e.n),
        st = waageStufe(e.n),
        was = e.pfosten ? 'im Lot' : 'in Waage',
        auf2 = de(n * 2, 1);
      if (st === 3) return setz(3, `Die Blase steht genau in der Mitte: ${was}.`);
      if (st === 2) return setz(2, `Gut ${was}. Auf zwei Meter sind es ${auf2} mm.`);
      const hin = e.pfosten
        ? `${e.was || 'Der Pfosten'} steht auf zwei Meter ${auf2} mm schief.`
        : `Ein Ende liegt auf zwei Meter ${auf2} mm höher.`;
      return setz(st, `${hin} ${st ? 'Eine Tür würde das schon merken.' : 'Das zieht sich durch den ganzen Bau.'}`, {
        id: 'neu',
        text: 'Nachstellen',
      });
    }
    if (art === 'einpassen') {
      // x: along the beam beside its mark, y: across it
      const a = Math.max(Math.abs(e.x), Math.abs(e.y)),
        wo = 'neben dem Riss';
      if (a <= 1.6) return setz(3, 'Der Balken liegt genau auf dem Riss.');
      if (a <= 4) return setz(2, `${mm(a)} ${wo}. Das sieht hinterher niemand.`);
      if (a <= 12)
        return setz(1, `${mm(a)} ${wo}. Das nächste Holz muss sich danach richten.`, {
          id: 'neu',
          text: 'Noch einmal anheben',
        });
      return setz(0, `${mm(a)} ${wo}. So passt das nächste Teil nicht mehr.`, {
        id: 'neu',
        text: 'Noch einmal anheben',
      });
    }
    if (art === 'bohren') {
      const w = e.winkel;
      if (w <= 1.6) return setz(3, 'Das Loch steht senkrecht.');
      if (w <= 3.6) return setz(2, `${de(w)}° schräg. Das merkt die Schraube nicht.`);
      if (w <= 7) return setz(1, `Das Loch läuft ${de(w)}° schräg. Es hält, der Kopf liegt nur auf einer Seite auf.`);
      return setz(0, `Das Loch läuft ${de(w)}° schräg. Die Schraube käme an der Seite heraus.`, {
        id: 'neu',
        text: 'Daneben neu bohren',
      });
    }
    if (art === 'schrauben') {
      if (e.ueber)
        return setz(0, 'Überdreht: Die Schraube greift nicht mehr, die Fasern sind gerissen.', {
          id: 'dick',
          text: 'Dickere Schraube nehmen',
          satz: 'Eine Nummer dicker greift wieder in frisches Holz.',
        });
      if (e.platzt > 0.55)
        return setz(1, 'Ohne Loch hat die Schraube das Holz gespalten. Sie hält, aber der Riss bleibt.', {
          id: 'neu',
          text: 'Daneben vorbohren',
        });
      if (e.spalt > 0.4)
        return setz(1, `Zwischen den Hölzern sind noch ${mm(e.spalt)} Luft.`, {
          id: 'weiter',
          text: 'Weiter anziehen',
        });
      if (e.senk > 2.2) return setz(1, `Der Kopf sitzt ${mm(e.senk)} zu tief. Das hält, aber da steht später Wasser.`);
      if (e.senk > 1.1) return setz(2, 'Fest, der Kopf sitzt einen Hauch tief.');
      return setz(3, 'Der Kopf sitzt bündig, das Brett liegt dicht an.');
    }
    if (art === 'nageln') {
      if (e.krumm >= 28)
        return setz(0, 'Der Nagel ist krumm. Mit der Klaue herausziehen, einen Finger breit daneben neu ansetzen.', {
          id: 'neu',
          text: 'Nagel ziehen',
        });
      if (e.delle > 0.5)
        return setz(
          1,
          'Der Nagel sitzt, aber der Hammer hat auch das Holz getroffen. Ein nasser Lappen und ein warmes Bügeleisen heben die Delle.'
        );
      if (e.schlaege <= 4 && e.krumm < 5) return setz(3, `${e.schlaege} Schläge, der Kopf liegt bündig.`);
      return setz(2, `${e.schlaege} Schläge${e.krumm > 8 ? ', ein bisschen krumm' : ''}. Sitzt fest.`);
    }
    return setz(2, '');
  }
  return {
    aufgaben,
    holzVon,
    massVon,
    strich,
    saege,
    blase,
    waageStufe,
    nagel,
    bohrer,
    schraube,
    urteil,
    wissen,
    WISSEN,
    STUFE,
    zufall,
    clamp,
    glatt,
    misch,
    de,
    NEIG,
    RUHE,
    FUGE,
    WEITE,
    ENDE,
    STRICH,
  };
})();
if (typeof window !== 'undefined') window.GGSREIN = GGSREIN;

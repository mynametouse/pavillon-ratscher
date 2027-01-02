// planer: one's own plot is recognised (SCHAUBILD): a light runs round the border, the square metres are counted, the house and the trees light up – over the aerial photo, or over the plan where
// there is none. Drawn beside the page (schau_arbeiter.js). It is the scene „erkannt“ of the product film (tools/film/produkt/karte.py), made for any plot and any window
//   const B = SCHAUBILD.neu(canvas, M, { b, h, dpr, ruhig, ecke: [x, y, right?], worte: { m2(n), was, haus, gruen }, sprache, klein, bis })      M: SCHAUREIN.platz(…); worte without functions:
//                             see `m2`; klein: the numbers of a phone, one line above the plot, as far to the right as bis
//   B.sprich(worte, sprache)  another language     B.foto(bitmap, [x0, y0, metres a pixel])  the photo of the ground, first row north; it comes softly         B.male(t, jetzt, zahlen) → does it go on?   t: ms since the light began; zahlen: how much of the numbers is seen, 1 … 0
import { SCHAUREIN } from './schau_rein.js';
export const SCHAUBILD = (() => {
  const { weich, spur } = SCHAUREIN,
    { min, max, exp, cos, PI, round } = Math;
  const DAUER = 6200; // ms: then everything stands there
  // over a photo light on dark, over the plan dark on light
  const DUNKEL = { linie: '#ffd65f', glut: '255,204,64', kern: 1.6, aussen: '14,18,10', wie: 0.46, haus: '255,240,206', baum: '#c3f59a', laub: '140,222,110', text: '#fff', halo: 'rgba(10,14,8,.78)' }, // prettier-ignore
    HELL = { linie: '#3f7a2e', glut: '96,170,64', kern: 0.9, aussen: '227,230,216', wie: 0.55, haus: '255,252,240', baum: '#2f6b2a', laub: '96,176,72', text: '#23241f', halo: 'rgba(227,230,216,.95)' }; // prettier-ignore
  function neu(cv, M, { b, h, dpr, ruhig, ecke, worte, sprache, klein = b < 720, bis = b - ecke[0] }) {
    cv.width = round(b * dpr);
    cv.height = round(h * dpr);
    const x = cv.getContext('2d'),
      schrift = (dick, px) => `${dick} ${px}px Schau,system-ui,"Segoe UI",sans-serif`;
    let F = null, // the photo
      zahl,
      meter;
    function sprich(w, l) {
      worte = w;
      zahl = new Intl.NumberFormat(l);
      meter = new Intl.NumberFormat(l, { maximumFractionDigits: 1 });
    }
    sprich(worte, sprache);
    function foto(bild, [x0, y0, m]) {
      F = { bild, l: M.cx + (x0 - M.mx) * M.s, o: M.cy - (y0 - M.my) * M.s, w: bild.width * m * M.s, t: bild.height * m * M.s, da: 0 }; // prettier-ignore
      F.ganz = F.l <= 0 && F.o <= 0 && F.l + F.w >= b && F.o + F.t >= h;
    }
    // where along the border its corners and the middles of its sides are: 0 … 1
    let weg = 0;
    const P = M.rand,
      n = P.length,
      S = P.map((a, i) => {
        const c = P[(i + 1) % n],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]),
          q = { a, l, ab: weg / M.lang, mitte: (weg + l / 2) / M.lang, x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, m: M.meter[i] }; // prettier-ignore
        weg += l;
        return q;
      }),
      // the lengths of the longer sides, none on top of another
      SCHILD = [];
    for (const q of [...S].sort((c, d) => d.l - c.l).slice(0, 14))
      if (q.l > 54 && !SCHILD.some(r => Math.abs(r.x - q.x) < 58 && Math.abs(r.y - q.y) < 24)) SCHILD.push(q);
    const zug = (L, zu) => {
        L.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
        if (zu) x.closePath();
      },
      strich = (L, zu, farbe, w) => {
        x.beginPath();
        zug(L, zu);
        x.strokeStyle = farbe;
        x.lineWidth = w;
        x.stroke();
      };

    function male(t, jetzt, zahlen = 1) {
      if (ruhig) t = DAUER;
      const s = t / 1000,
        z = F && !ruhig ? 1 + 0.12 * weich(s / 6.2) : 1;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, b, h);
      x.lineJoin = x.lineCap = 'round';
      x.translate(M.cx, M.cy);
      x.scale(z, z);
      x.translate(-M.cx, -M.cy);
      let da = 0;
      if (F) {
        F.da = F.da || jetzt;
        da = ruhig ? 1 : weich((jetzt - F.da) / 480);
        x.globalAlpha = da;
        x.imageSmoothingQuality = 'medium';
        x.drawImage(F.bild, F.l, F.o, F.w, F.t);
        x.globalAlpha = 1;
        // (a very large plot: the photo ends within the window, softly)
        if (!F.ganz) {
          x.globalCompositeOperation = 'destination-out';
          for (const [X, Y, U, V] of [
            [F.l, 0, F.l + 70, 0],
            [F.l + F.w, 0, F.l + F.w - 70, 0],
            [0, F.o, 0, F.o + 70],
            [0, F.o + F.t, 0, F.o + F.t - 70],
          ]) {
            // prettier-ignore
            const g = x.createLinearGradient(X, Y, U, V);
            g.addColorStop(0, 'rgba(0,0,0,1)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            x.fillStyle = g;
            x.fillRect(-b, -h, 3 * b, 3 * h);
          }
          x.globalCompositeOperation = 'source-over';
        }
      }
      const A = F ? DUNKEL : HELL;
      if (t <= 0) return true;
      // round the plot it gets quiet
      const d = weich((s - 1.25) / 0.6);
      if (d) {
        x.beginPath();
        x.rect(-b, -h, 3 * b, 3 * h);
        zug(P, true);
        x.fillStyle = `rgba(${A.aussen},${A.wie * d})`;
        x.fill('evenodd');
      }
      // the light on the border
      const k = weich((s - 0.3) / 1.25),
        zu = k >= 1,
        Q = zu ? P : spur(M, k),
        hell = 0.9 * (1 - weich((s - 1.95) / 0.8)) + 0.16;
      if (k > 0) {
        for (const [w, a] of [[24, 0.1], [15, 0.17], [8, 0.3]]) strich(Q, zu, `rgba(${A.glut},${min(1, a * hell * A.kern)})`, w); // prettier-ignore
        strich(Q, zu, 'rgba(24,28,18,.38)', 5);
        strich(Q, zu, A.linie, 2.8);
      }
      if (n <= 40)
        for (const q of S) {
          const a = min(1, max(0, (k - q.ab) * 14));
          if (k <= 0 || a <= 0) continue;
          x.beginPath();
          x.arc(q.a[0], q.a[1], 3.5 * a, 0, 2 * PI);
          x.fillStyle = '#fff';
          x.fill();
          x.strokeStyle = 'rgba(24,28,18,.75)';
          x.lineWidth = 1;
          x.stroke();
        }
      if (k > 0 && k < 1) {
        const [u, v] = Q[Q.length - 1],
          g = x.createRadialGradient(u, v, 0, u, v, 26);
        g.addColorStop(0, 'rgba(255,255,240,1)');
        g.addColorStop(0.25, `rgba(${A.glut},.75)`);
        g.addColorStop(1, `rgba(${A.glut},0)`);
        x.fillStyle = g;
        x.fillRect(u - 26, v - 26, 52, 52);
      }
      // the houses flash, then have a white edge
      const ha = weich((s - 1.8) / 0.35);
      if (ha) {
        const blitz = exp(-(((s - 2.05) / 0.28) ** 2));
        x.beginPath();
        for (const H of M.haeuser) zug(H, true);
        x.fillStyle = `rgba(${A.haus},${(0.08 + 0.72 * blitz) * ha})`;
        x.fill();
        x.strokeStyle = `rgba(24,28,18,${0.35 * ha})`;
        x.lineWidth = 4.6;
        x.stroke();
        x.strokeStyle = `rgba(255,255,255,${ha})`;
        x.lineWidth = 2.6;
        x.stroke();
      }
      // the trees one after the other
      const takt = min(0.12, 1.1 / max(1, M.baeume.length));
      M.baeume.forEach(([u, v, r], j) => {
        const e = (s - 2.5 - takt * j) / 0.42;
        if (e <= 0) return;
        const a = min(1, e * 1.6);
        x.beginPath();
        x.arc(u, v, max(2.5, r * (1 + 0.35 * exp(-5 * e) * cos(9 * e))), 0, 2 * PI);
        x.fillStyle = `rgba(${A.laub},${(0.16 + 0.5 * exp(-4 * e)) * a})`;
        x.fill();
        x.globalAlpha = a;
        x.strokeStyle = A.baum;
        x.lineWidth = 2.2;
        x.stroke();
        x.globalAlpha = 1;
      });
      // how long the sides are
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = schrift(600, 12);
      for (const q of SCHILD) {
        const a = min(1, max(0, (k - q.mitte) * 12));
        if (!a || !k) continue;
        const T = meter.format(q.m) + ' m',
          w = x.measureText(T).width + 12;
        x.globalAlpha = a * 0.94;
        x.fillStyle = '#f5f6f0';
        x.beginPath();
        x.roundRect ? x.roundRect(q.x - w / 2, q.y - 10, w, 20, 5) : x.rect(q.x - w / 2, q.y - 10, w, 20);
        x.fill();
        x.fillStyle = '#23241f';
        x.fillText(T, q.x, q.y + 0.5);
        x.globalAlpha = 1;
      }
      // how large it is, and what stands on it: in a corner, always the same size
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (worte && zahlen > 0) {
        const [X, Y, rechts] = ecke,
          gross = klein ? 31 : 42,
          mass = klein ? 15 : 18;
        x.textBaseline = 'alphabetic';
        const sag = (T, a, px, y, r = rechts, X_ = X) => {
          if (!T || a <= 0) return;
          x.textAlign = r ? 'right' : 'left';
          x.font = schrift(600, px);
          x.globalAlpha = a * zahlen;
          x.shadowColor = A.halo;
          x.shadowBlur = 9 * dpr;
          x.fillStyle = A.text;
          x.fillText(T, X_, Y + y);
          if (!F) x.fillText(T, X_, Y + y);
          x.shadowBlur = 0;
          x.globalAlpha = 1;
        };
        sag(zahl.format(round(M.m2 * weich((s - 0.75) / 1.3))) + ' m²', weich((s - 0.75) / 0.3), gross, gross * 0.8);
        if (klein) {
          // (a phone has no corner to spare: one line above the plot, what it is says the card at the top)
          sag(worte.haus, weich((s - 1.9) / 0.3), mass, worte.gruen ? 9 : gross * 0.8, true, bis);
          sag(worte.gruen, weich((s - 2.6) / 0.3), mass, worte.haus ? 28 : gross * 0.8, true, bis);
        } else {
          sag(worte.was, weich((s - 0.95) / 0.3), mass, gross * 0.8 + mass * 1.5);
          sag(worte.haus, weich((s - 1.9) / 0.3), mass, gross * 0.8 + mass * 2.9);
          sag(worte.gruen, weich((s - 2.6) / 0.3), mass, gross * 0.8 + mass * (worte.haus ? 4.3 : 2.9));
        }
      }
      return !ruhig && (t < DAUER || (F && da < 1));
    }
    return { foto, male, sprich, mitFoto: () => !!F, worte: () => worte && [worte.was, worte.haus, worte.gruen] };
  }
  // the room the numbers take in a corner of a wide window: [width, height]
  const block = worte => {
    const gross = 42,
      mass = 18,
      lang = Math.max(worte.was.length, worte.haus.length, worte.gruen.length);
    return [Math.max(gross * 4.4, lang * mass * 0.56), gross * 0.8 + mass * (worte.haus && worte.gruen ? 4.5 : 3.1)];
  };
  return { neu, block, DAUER };
})();

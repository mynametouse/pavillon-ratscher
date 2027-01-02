// ===================== how finely the picture is drawn while the view moves, judged by what it brings (FEINREIN) – pure, imports nothing =====================
// An iPhone 12 mini, 2 January 2027: as soon as one moved, the garden fell apart into squares of 7 × 7 points. The moving picture gives up resolution until fifty pictures a second
// come (render/render.js MOTION), and it did so whether that helped or not: where the processor is what takes long, or where the browser itself calls only thirty times a second (an iPhone
// that saves its battery, or is warm), every step was for nothing, and it stayed at the last one. So now:
//   · a step down is a trial. What one picture took before and after is compared; less than GEWINN better, and the number of points is not what takes long: back to the sharper step, no new
//     trial for half a minute, then a minute, then two … (or as soon as it gets much worse than it was: then it is another view)
//   · a screen that shows whole beats only (33 ms, 33 ms, 33 ms, 17 ms) hides what one step brought. So a trial may take a second step before it is judged
//   · who turns round sees something else a second later, and that takes longer or not so long by itself. So on a phone (gegen) a step that seemed to help is taken back once more for a second:
//     only if that is slower again was it the step. And what was given up is asked for again, after three quarters of a minute, then later and later: nothing is gone for good
//   · the browser's own beat is measured while nothing is drawn (takt): what it does not call for cannot come. Nobody fights against thirty a second
// A card that is the bottleneck is treated as before, number for number (test/unit/feinheit_rein.test.mjs keeps the old rule beside it).
//   regler({ letzte, erste, geduld, gegen })   .bild(now, step, film, fest) → the step for the next picture (fest: chosen by hand, only measured)
//                               .takt(ms) from one call of the browser to the next with no picture between them, 0: there was one   .arbeit(ms) the page's own work for a moving one   .neu() after a change by hand   .stand() what it knows, and why it stays (warum)   .S
//   dichte(w, h, dpr, hoechstens)  points drawn per point of the page on a phone or a tablet → { still, bewegt: [step 0, 1, …] }
//   zeilen(b) → two German lines for the report (boot/report.js, render/perf.js): how finely it is drawn, how quickly the moving pictures come and why it stays as it is
//                               b: { still: [width, height, points per point], bewegt: [the same], stufe, stufen, …stand() }
export const FEINREIN = (() => {
  const N = 30, // pictures for one judgement
    OBEN = 20.5, // ms from one moving picture to the next: slower than that is too slow …
    UNTEN = 17.6, // … quicker than that leaves room for a finer one
    FILM = 42, // V39b: a film is looked at, not walked through: thirty a second are enough, but it stays sharp …
    FILM_STUFE = 3, // … down to this step at most
    GEWINN = 0.12, // what a step has to bring …
    KNAPP = 0.05, // … or that much, where it was all that was missing to fifty a second
    SPERRE = 30000, // ms without a new trial after one that brought nothing, twice as long each time …
    SPERRE_MAX = 480000,
    SCHLIMMER = 1.5, // … unless a picture takes so many times as long by now
    SICHER = 60000, // ms in which a phone believes at once that a step helped, after it has been checked against the sharper one
    NOCHMAL = 45000, // ms until it asks for the finer step again, twice as long each time it was right to give it up
    SCHLAG = 1000 / 60; // ms, as long as nobody knows the browser's beat
  const median = L => [...L].sort((a, b) => a - b)[L.length >> 1],
    // the mean without the quickest and the slowest tenth: of pictures that come after one beat or after two the median says 17 or 33, whichever there is one more of
    mitte = L => {
      const b = [...L].sort((p, q) => p - q),
        k = Math.floor(b.length / 10),
        m = b.slice(k, b.length - k);
      return m.reduce((s, v) => s + v, 0) / (m.length || 1);
    };

  function regler({ letzte, erste = 0, geduld = 1, gegen = false } = {}) {
    const S = {
      erste, // the finest and the coarsest step it takes by itself
      letzte,
      geduld, // so many judgements in a row have to say „too slow“ before the first trial: a change of view brings a second of slow pictures, and what follows it is another matter
      langsam: 0,
      t: 0, // when the last moving picture was drawn
      L: [], // ms between them, since the last judgement
      A: [], // the page's own work for each of them
      R: [], // ms between two calls of the browser without a picture, as many as came in a row
      RR: [], // … what the last rows said
      schlag: 0, // the browser's beat (0: not known yet)
      med: 0, // the last judgement: median and middle of the distances, median of the work, the beat it went by
      mit: 0,
      rechnen: 0,
      takt: 0,
      probe: null, // a step on trial: { von, mit, soll, zwei }, art: 'runter', 'gegen' (back once more), 'hoch' (a finer one)
      vorher: 0, // the last trial's numbers
      nachher: 0,
      sperre: SPERRE,
      bis: -1e9, // no trial before …
      umsonst: 0, // … what a picture took when the last one brought nothing
      zurueck: 0, // trials that brought nothing
      nochmal: 0, // when a finer step is asked for again, and how long that waits
      warteNoch: NOCHMAL,
      sicher: 0, // until when a step that helps is believed at once: checked against the sharper one not long ago
      runterAm: -1e9,
      hochAm: -1e9,
      warteHoch: 5000,
      warum: 'neu',
    };
    // thirty a second, evenly, with little to work out, and nobody has stood still yet: that is the browser
    const gleichmaessig = L => S.rechnen < 12 && L.filter(v => Math.abs(v - 2 * SCHLAG) < 2.5).length >= 0.8 * L.length;
    function urteil(now, stufe, film, L) {
      const schlag = S.schlag || (gleichmaessig(L) ? 2 * SCHLAG : SCHLAG),
        oben = film ? FILM : Math.max(OBEN, schlag * 1.2),
        unten = Math.max(UNTEN, schlag * 1.03),
        tief = film ? Math.min(FILM_STUFE, S.letzte) : S.letzte;
      S.takt = schlag;
      if (film && stufe > tief) return ((S.probe = null), tief);
      const P = S.probe && S.probe.soll === stufe ? S.probe : (S.probe = null), // (somebody else has changed it meanwhile)
        // did the coarser picture, that took so long, bring anything against the sharper one?
        brachte = (grob, scharf, langsam) => grob <= scharf * (1 - (langsam ? GEWINN : KNAPP));
      if (P) {
        let half;
        if (P.art === 'runter') {
          half = brachte(S.mit, P.mit, S.med > oben);
          if (!half && !P.zwei && stufe < tief && S.med > oben) {
            P.zwei = true;
            return (P.soll = stufe + 1);
          }
          if (half && gegen && now > S.sicher) {
            Object.assign(P, { art: 'gegen', nach: S.mit, zu: stufe, soll: P.von });
            return P.von;
          }
          Object.assign(S, { vorher: P.mit, nachher: S.mit });
        } else {
          // a finer step again: after a coarser one that seemed to help, or because it was given up long ago
          half = S.med > oben && brachte(P.nach, S.mit, true);
          Object.assign(S, { vorher: S.mit, nachher: P.nach });
        }
        S.probe = null;
        S.nochmal = now + S.warteNoch;
        if (half) {
          Object.assign(S, { sperre: SPERRE, bis: -1e9, warum: 'geholfen' });
          if (P.art !== 'runter') S.sicher = now + SICHER;
          if (P.art === 'hoch') S.nochmal = now + (S.warteNoch = Math.min(SPERRE_MAX, S.warteNoch * 2));
          if (P.art !== 'runter') return P.zu;
        } else if (S.med > oben || P.art === 'runter') {
          Object.assign(S, {
            umsonst: S.vorher,
            bis: now + S.sperre,
            sperre: Math.min(SPERRE_MAX, S.sperre * 2),
            warum: 'umsonst',
          });
          S.zurueck++;
          return P.art === 'runter' ? P.von : stufe;
        }
      }
      const langsam = S.med > oben;
      S.langsam = langsam ? S.langsam + 1 : 0;
      if (langsam && stufe < tief && (P || S.langsam >= S.geduld) && (now >= S.bis || S.mit >= S.umsonst * SCHLIMMER)) {
        // V17g: a step up that has to be taken back within 4 s doubles the wait before the next try (up to a minute) – the level swung between two
        // steps every few seconds, each change a new render target (a stutter) and a jump in sharpness
        if (now - S.hochAm < 4000) S.warteHoch = Math.min(60000, S.warteHoch * 2);
        S.runterAm = now;
        S.warum = 'probe';
        S.probe = { art: 'runter', von: stufe, mit: S.mit, soll: stufe + 1, zwei: false };
        return stufe + 1;
      }
      if (gegen && langsam && stufe > S.erste && now > S.nochmal) {
        S.probe = { art: 'hoch', zu: stufe, nach: S.mit, soll: stufe - 1 };
        return stufe - 1;
      }
      if (S.med < unten && stufe > S.erste && now - S.runterAm > S.warteHoch && now - S.hochAm > 2500) {
        S.hochAm = now;
        return stufe - 1;
      }
      if (langsam) S.warum = stufe < tief ? S.warum : 'unten';
      else if (schlag > 1.5 * SCHLAG) S.warum = 'takt';
      else if (stufe <= S.erste) S.warum = 'gut';
      return stufe;
    }
    return {
      S,
      bild(now, stufe, film = false, fest = false) {
        const dt = now - S.t;
        S.t = now;
        if (dt > 0 && dt < 250) S.L.push(dt);
        if (S.L.length < N) return stufe;
        const L = S.L;
        S.med = median(L);
        S.mit = mitte(L);
        S.rechnen = S.A.length ? median(S.A) : 0;
        S.L = [];
        S.A = [];
        if (!fest) return urteil(now, stufe, film, L);
        S.probe = null;
        S.warum = 'hand';
        return stufe;
      },
      arbeit(ms) {
        if (ms > 0 && ms < 1000 && S.A.length < N) S.A.push(ms);
      },
      // (one call comes late, and the next the earlier for it: only the middle of a dozen in a row says it; and whatever else the page does makes them later, never earlier)
      takt(ms) {
        if (!(ms > 3 && ms < 250)) return void (S.R = []);
        if (S.R.push(ms) < 12) return;
        S.RR.push(mitte(S.R));
        S.R = [];
        if (S.RR.length > 3) S.RR.shift();
        S.schlag = Math.min(...S.RR);
      },
      neu() {
        Object.assign(S, { L: [], A: [], probe: null });
      },
      stand: () => {
        const { med, mit, rechnen, schlag, takt, warum, vorher, nachher, zurueck } = S;
        return { med, mit, rechnen, takt: schlag || takt, warum, vorher, nachher, zurueck };
      },
    };
  }

  // ---- phones and tablets: how many points are drawn for one point of the page. Until 2 January 2027 it was one for the still picture and 0.8 to 0.42 for the moving one, on screens
  // that show nine for one. A phone has few points in all (an iPhone 12 mini 236,000, upright with the browser's bars), a tablet three to five times as many: it is held further away, and
  // the number of points drawn is what costs memory and time. So both have a limit: still, moving. ----
  const STILL = 2,
    BEWEGT = 1.5,
    PUNKTE = { handy: [1.25e6, 0.95e6], tafel: [2e6, 1.25e6] },
    BODEN = 0.8; // the coarsest step, and only where it helps
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v)),
    rund = v => Math.round(v * 100) / 100;
  // (hoechstens: 1 in the simple view, which comes after Safari has closed the page for want of memory (boot/ohne_3d.js); 1.5 with the soft shade in the corners, whose pictures take as much again)
  function dichte(w, h, dpr, hoechstens = STILL) {
    const n = Math.max(1, w * h),
      [ps, pb] = PUNKTE[Math.min(w, h) < 600 ? 'handy' : 'tafel'],
      oben = Math.min(dpr, hoechstens),
      still = rund(Math.min(oben, klemm(Math.sqrt(ps / n), 1, STILL))),
      a = rund(Math.min(still, klemm(Math.sqrt(pb / n), 1, BEWEGT))),
      bewegt = [still, a];
    // from there in even steps to one for one, and the floor
    if (a > 1.35) bewegt.push(rund((a + 1) / 2));
    if (a > 1.05) bewegt.push(1);
    bewegt.push(Math.min(a, BODEN));
    return { still, bewegt };
  }

  const ms = v => String(Math.round(v || 0)),
    fein = v => String(Math.round(v * 100) / 100).replace('.', ','),
    WARUM = {
      hand: () => 'von Hand gewählt',
      gut: () => 'es läuft flüssig',
      takt: b => `öfter als ${ms(1000 / b.takt)}-mal in der Sekunde zeigt der Browser kein Bild`,
      umsonst: b => `weniger Bildpunkte halfen nicht (vorher ${ms(b.vorher)} ms, danach ${ms(b.nachher)} ms)`,
      geholfen: b => `weniger Bildpunkte halfen (vorher ${ms(b.vorher)} ms, danach ${ms(b.nachher)} ms)`,
      probe: () => 'es probiert gerade weniger Bildpunkte',
      unten: () => 'gröber wird es nicht',
    };
  const zeilen = b => [
    `Bildpunkte: stehend ${b.still[0]} × ${b.still[1]} (${fein(b.still[2])} je Punkt der Seite), bewegt ${b.bewegt[0]} × ${b.bewegt[1]} (${fein(b.bewegt[2])}), Stufe ${b.stufe} von ${b.stufen}`,
    WARUM[b.warum]
      ? `Bewegung: ein Bild alle ${ms(b.med)} ms, Rechnen ${ms(b.rechnen)} ms je Bild, der Browser kann alle ${ms(b.takt)} ms – ${WARUM[b.warum](b)}`
      : 'Bewegung: noch nicht gemessen',
  ];
  return { N, OBEN, UNTEN, GEWINN, SPERRE, median, mitte, regler, dichte, zeilen };
})();

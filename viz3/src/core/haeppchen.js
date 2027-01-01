// ===================== v26-fluss: work between the pictures, in bites (HAEPPCHEN) =====================
// What follows a click on a garden – its things, its ground, what grows round it – is made between the pictures, a few milliseconds at a time, so that the picture
// goes on. Where a picture takes a second (no graphics card, or a very weak one) bites of six milliseconds would take minutes: there a bite may last a fifth of a
// picture, but never more than 90 ms.
//   HAEPPCHEN.ms(klein)   how long a bite may last now; klein: where the pictures come quickly
// And the other way round: while something long is worked out and nobody moves, a picture that takes long leaves the time to the work. A garden on a real plot of 2,500 m² took two
// minutes without a graphics card, seven seconds of them work; the rest was the same still picture, drawn again for every leaf that moved (1 January 2027).
//   HAEPPCHEN.arbeit(promise, vorn)   this is being worked out: until it is settled a view that stands still is drawn for a third of the time at most → the same promise
//                   vorn: somebody waits for a window in front of the garden (what a picture shows, grund/ideen/id_auge.js): what only moves in the garden is not drawn at all
//   HAEPPCHEN.an    is anything?      HAEPPCHEN.ruht(echt)   ms a still view waits from one picture to the next meanwhile (0: as always); echt: something has changed in it
//   HAEPPCHEN.gemalt()   one was drawn (game/game.js)
// Once a held picture is to dissolve (render/blende.js) every picture counts again: what lies under it has to be there.
import { KERN } from './kern.js';
export const HAEPPCHEN = (() => {
  const L = [0, 0, 0], // ms between the last pictures; the shortest of them counts – one long gap is a rest of the page
    Z = [0, 0, 0], // ms from a picture that was drawn to the next turn of the loop: what it costs, the graphics card's part of it as well
    LANG = 40, // (below that there is nothing to win)
    NACH = 300; // ms: one question of a window follows the other, and a picture in between would hold each of them up
  let t = 0,
    i = 0,
    j = 0,
    neu = false,
    dran = 0,
    vorne = 0,
    bis = 0;
  KERN.tick(() => {
    const n = performance.now();
    if (t) L[i++ % 3] = n - t;
    if (t && neu) Z[j++ % 3] = n - t;
    neu = false;
    t = n;
  }, 'core/haeppchen');
  const weg = () => void dran--,
    vor = () => vorne > 0 || performance.now() < bis;
  return {
    ms: klein => Math.max(klein, Math.min(90, Math.min(...L) / 5)),
    arbeit(p, vorn) {
      dran++;
      if (vorn) vorne++;
      const q = Promise.resolve(p).then(weg, weg);
      if (vorn) q.then(() => --vorne || (bis = performance.now() + NACH));
      return p;
    },
    get an() {
      return dran > 0 || vor();
    },
    gemalt: () => void (neu = true),
    ruht(echt = true) {
      const z = Math.min(...Z);
      if (z <= LANG || (window.BLENDE && window.BLENDE.kommt)) return 0;
      return vor() && !echt ? Infinity : dran || vor() ? 3 * z : 0;
    },
  };
})();
// ===================== planer/tempo-gross: how far is it, how long will it still take? (FORTSCHRITT) =====================
// What a click starts can take some seconds – a garden on a large plot, a slow machine. It has parts, each with the seconds it takes about; how quick this machine
// is shows on the way, and what a part took counts the next time.
//   F = FORTSCHRITT.neu(name, { part: seconds }, (p, done) => …, clock)   p: { anteil: 0 … 1, never backwards, rest: seconds, satz: „noch etwa 8 Sekunden“ }, a few times a second
//   F.ist(part, 0 … 1)      so far that part is; those before it are done        F.dauert(part, seconds)   known better by now
//   F.ende(true | false)    it is there | it will not come                       F.p  the last one         F.schau()  looks at the clock (it does so by itself)
export const FORTSCHRITT = (() => {
  const GELERNT = new Map(), // name and part → it took so many times as long as thought
    klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const satz = s =>
    s < 2
      ? 'gleich fertig'
      : s < 90
        ? `noch etwa ${s < 9.5 ? Math.round(s) : Math.round(s / 5) * 5} Sekunden`
        : `noch etwa ${Math.round(s / 60)} Minuten`;
  function neu(name, teile, sagt, uhr = () => performance.now()) {
    const jetzt = () => uhr() / 1000,
      T = Object.entries(teile).map(([id, s]) => ({ id, s, k: GELERNT.get(name + ' ' + id) || 1, f: 0, t: 0, da: false })), // prettier-ignore
      t0 = jetzt();
    let ich = 0, // the part it is at …
      seit = t0, // … since when
      tat = t0, // when it said something last
      gesagt = t0,
      p = null,
      takt = setInterval(schau, 250);
    function schau() {
      if (!takt) return;
      const n = jetzt(),
        summe = f => T.reduce((s, q) => s + q.s * q.k * f(q), 0),
        offen = summe(q => 1 - q.f),
        // how much slower than thought it went so far (the first second says little)
        c = klemm((tat - t0 + 1) / (summe(q => q.f) + 1), 0.2, 8),
        r = Math.max(c * offen - (n - tat), 0.3 * c * offen);
      // (what is said counts down evenly: where it goes quicker than thought it gets there in a second or so, where it takes a little longer it stands still)
      let rest = r;
      if (p && r < p.rest * 1.25 + 1.5) {
        const dt = n - gesagt,
          war = p.rest - dt;
        rest = r < war ? war - (war - r) * (1 - Math.exp(-dt)) : Math.min(r, p.rest);
      }
      rest = Math.max(0.2, rest);
      gesagt = n;
      p = {
        anteil: Math.max(p ? p.anteil : 0, Math.min(0.99, (n - t0) / (n - t0 + rest))),
        rest,
        satz: satz(rest),
      };
      sagt(p, false);
    }
    function ist(id, f) {
      const i = T.findIndex(q => q.id === id),
        n = jetzt();
      if (!takt || i < ich) return;
      for (; ich < i; ich++) {
        T[ich].f = 1;
        T[ich].t += n - seit;
        seit = n;
      }
      T[i].da = true;
      T[i].f = Math.max(T[i].f, klemm(f, 0, 1));
      tat = n;
      if (n - gesagt > 0.1) schau();
    }
    function ende(gut) {
      if (!takt) return;
      takt = clearInterval(takt) || 0;
      T[ich].t += jetzt() - seit;
      for (const q of T) {
        const key = name + ' ' + q.id,
          k = klemm(q.t / q.s, 0.1, 20);
        if (gut && q.da && q.s) GELERNT.set(key, GELERNT.has(key) ? (GELERNT.get(key) + k) / 2 : k);
      }
      p = { anteil: gut ? 1 : p.anteil, rest: 0, satz: '' };
      sagt(p, true);
    }
    schau();
    return {
      ist,
      ende,
      schau,
      dauert(id, s) {
        T.find(q => q.id === id).s = s;
        schau();
      },
      get p() {
        return p;
      },
    };
  }
  return { neu, satz };
})();

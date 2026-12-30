// ===================== natur-szenen: the pictures of the ready-made corners (GGSZBILD, pure) =====================
// Every corner by day and in the evening, taken from the model itself (viz3/test/natur_szenen.py :karten on Actions → viz3/extra/natur-szenen/dist/gbau/szenen/
// <id>-tag.jpg, <id>-abend.jpg, 480 × 288). DA lists what is there; a corner without pictures is drawn from above, from its own layout.
//   GGSZBILD.url(id, 'tag' | 'abend') → address | ''        GGSZBILD.skizze(layout, abend) → SVG
import { GBFORM } from '../gbau/gb_form.js';
export const GGSZBILD = (() => {
  const DA = new Set(
    (
      'feuerplatz laternenweg kerzentisch winter sterne leseecke haengematte abendbank bachbank regenplatz fruehstueck kaffeetafel ' +
      'picknick grillabend sueden kraeuterspirale rosenbogen trockenmauer teich bienenplatz kompostecke kinderecke musikecke werkbank ' +
      'boule schaeferwagen kino bachspiel ' +
      'insel-apfel insel-nuss insel-beeren insel-sonne insel-schatten insel-hummel insel-pilz'
    ) // (v27-zusammen; insel-bach: still drawn, its photo showed a trunk)
      .split(' ')
  );
  const url = (id, wann) =>
    DA.has(id) ? ((typeof window !== 'undefined' && window.ASSET_BASE) || '') + `gbau/szenen/${id}-${wann}.jpg` : '';
  const TON = {
    kies: '#cfc7b4',
    splitt: '#bdb6a8',
    mulch: '#8a674a',
    platten: '#b9b1a2',
    pflaster: '#b3b0a9',
    klinker: '#a9654a',
    rasengitter: '#a3b08a',
    tritt: '#b9b1a2',
    gras: '#a9cc78',
    bohlen: '#b98d5e',
  };
  const zahl = v => (Math.round(v * 10) / 10).toString();
  function skizze(L, abend) {
    if (!L) return '';
    const W = 100,
      H = 60,
      r = Math.min(L.r + 0.4, 6.2),
      k = H / 2 / (r * 0.86),
      X = x => zahl(W / 2 + x * k),
      Y = y => zahl(H / 2 - y * k),
      weg = P => 'M' + P.map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z',
      ecken = t => {
        const c = Math.cos((t.w * Math.PI) / 180),
          s = Math.sin((t.w * Math.PI) / 180);
        return [
          [-t.hx, -t.hy],
          [t.hx, -t.hy],
          [t.hx, t.hy],
          [-t.hx, t.hy],
        ].map(([a, b]) => [t.x + a * c + b * s, t.y - a * s + b * c]);
      };
    let h = `<rect width="${W}" height="${H}" fill="${abend ? '#26331f' : '#b7cf93'}"/>`;
    const G = [];
    for (const t of L.teile) {
      if (!t.fl) continue;
      const P = t.frei ? GBFORM.umriss(t.o.f).map(p => [p[0] + t.x, p[1] + t.y]) : ecken(t),
        c =
          t.typ === 'beet-frei'
            ? '#8d9d55'
            : t.typ === 'wiese-frei'
              ? '#9dc06c'
              : /^teich/.test(t.typ)
                ? '#6fa3ad'
                : TON[t.o.belag] || '#cfc7b4';
      h += `<path d="${weg(P)}" fill="${c}" opacity="${abend ? 0.55 : 0.95}"/>`;
    }
    for (const p of L.pflanzen)
      h += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${zahl(0.28 * k)}" fill="#5c8a3c" opacity=".8"/>`;
    for (const t of L.teile) {
      if (t.fl) continue;
      if (t.linie && t.frei) {
        h += `<path d="M${GBFORM.kurve(t.o.f.p, false, 0.4)
          .map(p => X(p[0] + t.x) + ' ' + Y(p[1] + t.y))
          .join('L')}" fill="none" stroke="#7b6045" stroke-width="1.4"/>`;
        continue;
      }
      const licht = t.typ === 'ding' && /latern|licht|leucht|kerze|fackel|feuer|kette/.test(t.d);
      if (licht) G.push(t);
      h += `<path d="${weg(ecken(t))}" fill="${licht ? '#f4c542' : '#a97c50'}" stroke="rgba(40,30,20,.45)" stroke-width=".5"/>`;
    }
    if (abend)
      for (const t of G)
        h += `<circle cx="${X(t.x)}" cy="${Y(t.y)}" r="${zahl(1.1 * k)}" fill="#ffc45e" opacity=".28"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${h}</svg>`;
  }
  return { DA, url, skizze };
})();

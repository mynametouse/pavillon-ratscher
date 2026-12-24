// ===================== V29a: how hard the joints are pressed, as a picture (GGFDRUCK) =====================
// Falko, 24.12.2026, 11:30: „… auf der Fläche gut verteilt zusammengepresst“. The panel from above, coloured by what arrives in its outermost joint (fert/fert_presse.js):
// bare where nothing does, green where it is as the glue wants it. In the story it fills clamp by clamp or nut by nut, and one can change from one to the other; in the sheet
// the ways stand side by side.
//   GGFDRUCK.karte(el, { P, kraft, art } | null)   the small card over the strip: the panel, its ten clamps ('zwingen') or nuts ('rahmen'), N/mm² on an average; null hides it
//   GGFDRUCK.bild(w, t, art)                       the same picture on its own, for the sheet: an <img>; art: 'heute' | 'laengs' | 'rahmen' (fert/fert_presse.js)
import { FPRESSE } from '../fert/fert_presse.js';
export const GGFDRUCK = (() => {
  const { min, max, round, floor } = Math,
    { M, N } = FPRESSE;
  const de = (v, n = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
  // N/mm² → colour
  const FARBE = [
    [0, 243, 238, 226],
    [0.2, 214, 220, 190],
    [0.3, 143, 186, 134],
    [0.43, 72, 143, 94],
    [0.55, 38, 98, 68],
    [0.9, 18, 44, 40],
  ];
  function farbe(v) {
    let i = 1;
    while (i < FARBE.length - 1 && v > FARBE[i][0]) i++;
    const a = FARBE[i - 1],
      b = FARBE[i],
      k = max(0, min(1, (v - a[0]) / (b[0] - a[0])));
    return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * k);
  }
  const css = v => `rgb(${farbe(v).map(round).join()})`;
  function male(c, K) {
    c.width = c.height = N;
    const x = c.getContext('2d'),
      I = x.createImageData(N, N);
    // (as the one who stands before the table sees it: +x on the left, the back above)
    for (let i = 0; i < N * N; i++) {
      const f = farbe(K[i]),
        o = (floor(i / N) * N + (N - 1 - (i % N))) * 4;
      I.data[o] = f[0];
      I.data[o + 1] = f[1];
      I.data[o + 2] = f[2];
      I.data[o + 3] = 255;
    }
    x.putImageData(I, 0, 0);
    return c;
  }
  const S = 0.25; // px per mm
  const SKALA = `<span class="ggd-skala" style="background:linear-gradient(90deg,${[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map(v => css(v)).join()})"></span>`;
  function bau(el, P, art) {
    const zw = art === 'zwingen',
      w = P.w * S,
      l = P.l * S,
      W = 820 * S,
      H = 660 * S,
      q = FPRESSE.spanne(P.w, P.t, 'rahmen', P.l),
      y = zw ? P.w / 2000 - 0.02 : M.y,
      punkt = (x, v) => `<i style="left:${W / 2 - x * 1000 * S}px;top:${H / 2 + v * y * 1000 * S}px"></i>`,
      text = zw
        ? 'Die kleinen Balken biegen sich: Am Rand drückt es, in der Mitte und zwischen ihnen kommt wenig an. Der Leim braucht überall 0,3 bis 0,5.'
        : `${P.presse.nm} Newtonmeter je Mutter, so viele, wie die Platte Zentimeter breit ist. Dann drückt es überall mit ${de(q.min, 1)} bis ${de(q.max, 1)}. Der Leim braucht 0,3 bis 0,5.`,
      knopf = (k, n) =>
        `<button type="button" data-presse="${k}" class="${k === art ? 'an' : ''}" aria-pressed="${k === art}">${n}</button>`;
    el.innerHTML = `<b>Druck in der äußersten Fuge</b><div class="ggd-feld" style="width:${W}px;height:${H}px"><canvas aria-hidden="true" style="left:${(W - l) / 2}px;top:${(H - w) / 2}px;width:${l}px;height:${w}px"></canvas>${(zw ? FPRESSE.ZX : M.x).map(x => punkt(x, 1) + punkt(x, -1)).join('')}</div><p><strong></strong> N/mm² im Schnitt</p>${SKALA}<div class="ggd-zahl"><span>0</span><span>0,3</span><span>0,5</span></div><small>${text}</small><div class="ggf-wahl">${knopf('zwingen', 'Zwingen')}${knopf('rahmen', 'Pressrahmen')}</div>`;
    el.dataset.w = P.w + '/' + P.t + art;
    el.dataset.k = '';
  }
  function karte(el, o) {
    if (!el) return;
    if (!o || !o.kraft) {
      if (!el.hidden) el.hidden = true;
      return;
    }
    const { P, kraft, art = 'rahmen' } = o,
      zw = art === 'zwingen';
    if (el.dataset.w !== P.w + '/' + P.t + art) bau(el, P, art);
    if (el.hidden) el.hidden = false;
    const k = kraft.map(v => round(v * 50)).join();
    if (el.dataset.k === k) return;
    el.dataset.k = k;
    male(el.querySelector('canvas'), FPRESSE.karte(P.w, P.t, kraft, zw ? 'heute' : 'rahmen', P.l));
    el.querySelector('strong').textContent = de(((zw ? FPRESSE.mitZwingen(P.w, P.l) : P.presse.druck) * kraft.reduce((a, b) => a + b, 0)) / 5, 2); // prettier-ignore
    for (const [i, e] of el.querySelectorAll('.ggd-feld i').entries()) e.classList.toggle('fest', kraft[i >> 1] > (i % 2 ? 0.98 : 0.49)); // prettier-ignore
  }
  const MERK = new Map();
  function bild(w, t, art, l = 800) {
    const k = [w, t, art, l].join();
    if (!MERK.has(k))
      MERK.set(k, male(document.createElement('canvas'), FPRESSE.karte(w, t, undefined, art, l)).toDataURL());
    return `<img alt="" src="${MERK.get(k)}" style="width:${l * 0.14}px;height:${w * 0.14}px">`;
  }
  return { karte, bild, farbe, SKALA };
})();
window.GGFDRUCK = GGFDRUCK;

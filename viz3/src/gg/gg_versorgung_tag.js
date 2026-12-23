// ===================== natur versorgung: „Was passiert an einem dunklen Januartag?“ – a day of the supply, hour by hour (GGVSTAG) =====================
// The 24 hours come from the same sum as the year (VSKERN.tag): what the modules bring, what is used, how full the battery is, how cold it is, what
// the stove burns. A hand runs through the day in half a minute; one sentence says what happens. Other days can be chosen beside it.
//   GGVSTAG.auf(el, N, nutzung) .neu(N, nutzung) .zu() .stelle(h) (tests: the hand at an hour)
import { VSKERN } from '../vs/vs_kern.js';
import { VSWETTER } from '../vs/vs_wetter.js';
export const GGVSTAG = (() => {
  const S = { el: null, N: null, nu: null, wahl: 0, T: null, h: 0, lauf: false, raf: 0, t0: 0 };
  const TAGE = [
    { m: 0, art: 'trueb', name: 'Trüber Januartag' },
    { m: 0, art: 'sonne', name: 'Klarer Januartag' },
    { m: 3, art: 'misch', name: 'April' },
    { m: 6, art: 'sonne', name: 'Julitag' },
  ];
  const de = (v, n = 1) => (+v.toFixed(n)).toString().replace('.', ','),
    W = 340,
    HO = 92, // the upper picture: sun and use
    HU = 46; // the lower: battery
  const x = h => 6 + ((W - 12) * h) / 24;
  function rechne() {
    const t = TAGE[S.wahl];
    S.T = VSKERN.tag(S.N, S.nu, t.m, t.art);
  }
  // one plain sentence for an hour
  function satz(h) {
    const L = S.T.stunden,
      e = L[h],
      v = L[Math.max(0, h - 1)],
      T = Math.round(e.W.T),
      teile = [];
    const grad = `${h} Uhr, ${String(T).replace('-', '−')} Grad.`;
    if (!e.da) {
      if (e.strom.moeglich > 0.02) return `${grad} Niemand da. Die Module laden den Akku.`;
      return `${grad} Niemand da, der Garten schläft.`;
    }
    if (h < 6) teile.push(e.waerme.kwh > 0.3 ? 'Alle schlafen. Die Glut hält den Raum warm.' : 'Alle schlafen.');
    else if (h === 6 || h === 7)
      teile.push(e.waerme.kwh > 0.3 ? 'Ofen anheizen, Wasser für den Kaffee.' : 'Aufstehen, Wasser für den Kaffee.');
    else if (e.wasser.bedarf > v.wasser.bedarf * 1.6 && e.wasser.warm > 1) teile.push('Jemand duscht.');
    const g = e.strom,
      leer = g.bedarf > 0.005 && g.gedeckt < g.bedarf * 0.9;
    // (several stores that are not connected: one may be empty while the curve below still shows some)
    const orte = [
        ...new Set(
          (g.fehlt || [])
            .flatMap(f => f.orte)
            .map(id => S.N.knoten.get(id))
            .filter(Boolean)
            .map(k => (k.haus ? k : S.N.knoten.get(k.im) || k).name)
        ),
      ],
      wo = orte.length > 2 ? `${orte.slice(0, 2).join(', ')} und anderswo` : orte.join(' und ');
    if (leer && g.voll > 0.08 && wo)
      teile.push(`Hier fehlt Strom: ${wo}. Vom Akku, der noch Strom hat, führt kein Kabel dorthin.`);
    else if (leer)
      teile.push(
        g.moeglich > 0.01
          ? `Die Module liefern nur ${de(g.moeglich, 2)} kWh und der Akku ist leer: Nicht alles läuft.`
          : 'Der Akku ist leer: Licht und Kühlschrank gehen aus.'
      );
    else if (g.moeglich > g.bedarf + 0.01)
      teile.push(
        `Die Module liefern mehr als gebraucht wird (${de(g.moeglich, 2)} kWh in dieser Stunde), der Rest geht in den Akku.`
      );
    else if (g.moeglich > 0.01) teile.push(`Die Module liefern nur ${de(g.moeglich, 2)} kWh, den Rest gibt der Akku.`);
    else if (g.bedarf > 0.005)
      teile.push(h >= 16 || h < 8 ? 'Es ist dunkel, der Strom kommt aus dem Akku.' : 'Der Strom kommt aus dem Akku.');
    if (e.wasser.bedarf > 0.5 && e.wasser.gedeckt < 0.05 * e.wasser.bedarf)
      teile.push('Aus dem Hahn kommt nichts, die Pumpe steht.');
    if (e.waerme.kwh > 0.4 && h >= 8)
      teile.push(
        e.waerme.gedeckt > 0.95 * e.waerme.kwh
          ? `Der Ofen gibt ${de(e.waerme.kwh)} kW.`
          : 'Der Ofen kommt nicht nach, es wird kühl.'
      );
    return grad + ' ' + teile.slice(0, 3).join(' ');
  }
  function bild() {
    const L = S.T.stunden,
      mx = Math.max(0.15, ...L.map(e => Math.max(e.strom.moeglich, e.strom.bedarf))),
      y = v => HO - 4 - (v / mx) * (HO - 14);
    let sonne = `M${x(0)},${HO - 4}`,
      bed = '',
      akku = '';
    L.forEach((e, h) => {
      sonne += `L${x(h + 0.5).toFixed(1)},${y(e.strom.moeglich).toFixed(1)}`;
      const b = e.strom.bedarf,
        g = Math.min(b, e.strom.gedeckt);
      if (b > 0.002) {
        const bx = x(h) + 2,
          bw = (W - 12) / 24 - 4;
        bed += `<rect class="ge" x="${bx.toFixed(1)}" y="${y(g).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, HO - 4 - y(g)).toFixed(1)}" rx="1.5"/>`;
        if (b - g > 0.003)
          bed += `<rect class="fe" x="${bx.toFixed(1)}" y="${y(b).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(g) - y(b)).toFixed(1)}" rx="1.5"/>`;
      }
      akku += `${h ? 'L' : 'M'}${x(h + 0.5).toFixed(1)},${(HU - 6 - e.strom.voll * (HU - 14)).toFixed(1)}`;
    });
    sonne += `L${x(24)},${HO - 4}Z`;
    const voll = S.N && [...S.N.knoten.values()].some(k => k.gewerk === 'strom' && k.w && k.w.kwh);
    return (
      `<svg viewBox="0 0 ${W} ${HO + HU + 14}" role="img" aria-label="Sonne, Verbrauch und Akku über 24 Stunden"><path class="so" d="${sonne}"/>${bed}<line class="ax" x1="6" x2="${W - 6}" y1="${HO - 4}" y2="${HO - 4}"/>` +
      [0, 6, 12, 18, 24]
        .map(
          h =>
            `<text x="${x(h).toFixed(0)}" y="${HO + 9}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${h}</text>`
        )
        .join('') +
      `<g transform="translate(0 ${HO + 12})">${voll ? `<path class="ak" d="${akku}"/><path class="af" d="${akku}L${x(23.5).toFixed(1)},${HU - 6}L${x(0.5).toFixed(1)},${HU - 6}Z"/>` : ''}<line class="ax" x1="6" x2="${W - 6}" y1="${HU - 6}" y2="${HU - 6}"/><text x="6" y="9">${voll ? 'Akku' : 'kein Akku'}</text></g>` +
      `<g class="zg"><line y1="2" y2="${HO + HU + 6}"/><circle r="4" cy="4"/></g></svg>`
    );
  }
  function zeichne() {
    if (!S.el) return;
    S.el.innerHTML =
      `<div class="gg-row">${TAGE.map((t, i) => `<button type="button" class="gg-chip sm${i === S.wahl ? ' on' : ''}" data-tagw="${i}">${t.name}</button>`).join('')}</div>${bild()}` +
      `<p class="gg-vs-lg"><i class="so"></i>Sonne vom Modul <i class="ge"></i>gebraucht <i class="fe"></i>fehlt</p><p class="gg-vs-satz" aria-live="polite"></p>` +
      `<div class="gg-row"><button type="button" class="gg-btn sm" data-taglauf>${S.lauf ? 'Anhalten' : 'Abspielen'}</button><input type="range" min="0" max="23.9" step="0.1" value="${S.h}" aria-label="Uhrzeit"></div>`;
    hand();
  }
  let sH = -1;
  function hand() {
    if (!S.el || !S.T) return;
    const g = S.el.querySelector('.zg');
    if (g) g.setAttribute('transform', `translate(${x(S.h).toFixed(1)} 0)`);
    const r = S.el.querySelector('input');
    if (r && document.activeElement !== r) r.value = S.h;
    const h = Math.floor(S.h),
      p = S.el.querySelector('.gg-vs-satz');
    if (p && (h !== sH || !p.textContent)) {
      sH = h;
      p.textContent = satz(h);
    }
  }
  function lauf(t) {
    if (!S.lauf || !S.el) return;
    if (!S.t0) S.t0 = t - (S.h / 24) * 36000;
    S.h = ((t - S.t0) / 36000) * 24;
    if (S.h >= 24) {
      S.h = 23.9;
      S.lauf = false;
      S.t0 = 0;
      zeichne();
      return;
    }
    hand();
    S.raf = requestAnimationFrame(lauf);
  }
  function spiel(v) {
    S.lauf = v;
    S.t0 = 0;
    cancelAnimationFrame(S.raf);
    if (v) {
      if (S.h >= 23.8) S.h = 0;
      S.raf = requestAnimationFrame(lauf);
    }
    const b = S.el && S.el.querySelector('[data-taglauf]');
    if (b) b.textContent = v ? 'Anhalten' : 'Abspielen';
  }
  function klick(e) {
    const w = e.target.closest('[data-tagw]');
    if (w) {
      S.wahl = +w.dataset.tagw;
      rechne();
      S.h = 0;
      sH = -1;
      zeichne();
      spiel(true);
      e.stopPropagation();
    } else if (e.target.closest('[data-taglauf]')) {
      spiel(!S.lauf);
      e.stopPropagation();
    }
  }
  function zug(e) {
    if (e.target.type !== 'range') return;
    if (S.lauf) spiel(false);
    S.h = +e.target.value;
    hand();
  }
  function auf(el, N, nu) {
    if (!el) return;
    zu();
    Object.assign(S, { el, N, nu, h: 0 });
    sH = -1;
    if (!el.__tag) {
      el.__tag = true;
      el.addEventListener('click', klick);
      el.addEventListener('input', zug);
    }
    rechne();
    zeichne();
    spiel(!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  }
  function neu(N, nu) {
    if (!S.el) return;
    Object.assign(S, { N, nu });
    rechne();
    sH = -1;
    const l = S.lauf;
    zeichne();
    if (l) spiel(true);
  }
  function zu() {
    S.lauf = false;
    cancelAnimationFrame(S.raf);
    if (S.el) S.el.textContent = '';
    S.el = null;
  }
  return {
    auf,
    neu,
    zu,
    satz,
    stelle(h) {
      spiel(false);
      S.h = h;
      hand();
      return S.T && satz(Math.floor(h));
    },
    TAGE: TAGE.map(t => ({ ...t, monat: VSWETTER.NAME[t.m] })),
  };
})();
window.GGVSTAG = GGVSTAG;

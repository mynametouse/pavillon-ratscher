// planer: the pegs of a garden on the phone, to tick off outside (…/planer/abstecken.html#<letters>). The letters hold the whole list (src/gg/gg_papier_absteck_liste.js): nothing is asked of a
// server, and what was opened once is kept in this browser with its ticks, under gp-absteck:<sum of the letters>. Without letters the page shows the lists it has kept.
// Above: the peg one is at, its two lengths as large as they go, where it stands, one button. Below: all of them in the order of the work. Whoever ticks one is led to the next.
// What the pegs are good for is said the first time, above all of it (abstecken_film.js).
import { GGABSTECKLISTE as L } from '../src/gg/gg_papier_absteck_liste.js';
import { WOZU } from './abstecken_film.js';

const E = (tag, a = {}, ...K) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...K.flat(Infinity).filter(k => k || k === 0));
  return e;
};
const VORN = 'gp-absteck:',
  merke = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* a full or closed store: the list works without */
    }
  },
  hole = k => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch {
      return null;
    }
  },
  // FNV-1a: a short name for a long word
  summe = w => {
    let h = 0x811c9dc5;
    for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36);
  },
  datum = s => s.split('-').reverse().map(Number).join('.'),
  m = v => L.de(v);

// ---------------- which list ----------------
const wort = location.hash.slice(1),
  B = wort ? L.bytes(wort) : null,
  T = B ? L.lies(B) : null;
if (T) liste();
else leer();
// (another code read into a page that is open)
addEventListener('hashchange', () => location.reload());

function leer() {
  const da = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(VORN)) da.push(hole(k));
  }
  const Q = da.filter(q => q && q.w && q.name).sort((a, b) => b.t - a.t);
  document.body.append(
    E(
      'main',
      { class: 'leer' },
      E('h1', {}, wort ? 'Diese Liste ist nicht vollständig' : 'Abstecken'),
      E(
        'p',
        {},
        wort
          ? 'Von der Adresse fehlt ein Stück. Scanne den Code auf dem Blatt „Abstecken“ noch einmal, ohne sie abzutippen.'
          : 'Auf dem Blatt „Abstecken“ in deinem Gartenplan steht ein Code. Halt die Kamera darauf, dann liegt hier jeder Pflock mit seinen zwei Längen.'
      ),
      Q.length &&
        E(
          'ul',
          {},
          Q.slice(0, 12).map(q =>
            E(
              'li',
              {},
              E(
                'a',
                { href: '#' + q.w },
                q.name,
                E('small', {}, `${q.titel ? q.titel + ', ' : ''}${(q.hakt || []).length} von ${q.n} Pflöcken`)
              )
            )
          )
        )
    )
  );
}

function liste() {
  const K = VORN + summe([...B].join()),
    S = Object.assign({ hakt: [], mass: {}, wach: true }, hole(K), {
      w: L.wort(B),
      name: T.garten,
      titel: T.entwurf,
      t: Date.now(),
    }),
    H = new Set(S.hakt);
  // the helping pegs first: the others are measured from them
  const P = [];
  for (const e of T.ecken) if (e.hilf) P.push({ e, id: e.b, z: null });
  for (const t of T.teile) for (const z of t.Z) for (const e of z.L) if (!e.wie) P.push({ e, id: e.id, z, t });
  S.n = P.length;
  const sichere = () => ((S.hakt = [...H]), merke(K, JSON.stringify(S)));
  sichere();
  document.title = `Abstecken · ${T.garten}`;
  const breit = matchMedia('(min-width: 860px)'),
    ruhig = matchMedia('(prefers-reduced-motion: reduce)'),
    haken = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>';
  let jetzt = Math.max(0, P.findIndex(p => !H.has(p.id))); // prettier-ignore

  // ---------------- a peg in words ----------------
  const wandText = w =>
    w.vor
      ? `${m(w.l)} m ab ${w.b} an der Wand entlang, dort ${m(w.vor)} m davor`
      : `an der Wand, ${m(w.l)} m ab ${w.b}`;
  const kurz = p =>
    p.e.wand
      ? E('span', { class: 'lang' }, wandText(p.e.wand))
      : p.e.von
        ? p.e.von.map(([b, l]) => E('span', {}, E('em', {}, b), m(l)))
        : E('span', { class: 'lang' }, 'nach der Zeichnung');
  const ecke = b => T.ecken.find(e => e.b === b),
    scheibe = b => E('i', { class: 'eck' + ((ecke(b) || {}).hilf ? ' hilf' : ''), style: 'font-style:normal' }, b);

  // ---------------- above: where one is ----------------
  const bild = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    balken = E('i'),
    was = E('div', { class: 'was' }),
    laengen = E('div', { class: 'laengen', 'aria-live': 'polite' }),
    steht = E('button', { class: 'steht', type: 'button', onclick: () => hake(jetzt, true) }),
    oben = E('div', { class: 'jetzt' }, E('div', { class: 'weit' }, balken), bild, was, laengen, steht);
  bild.setAttribute('role', 'img');
  bild.setAttribute('aria-label', 'Wo der Pflock steht');

  // ---------------- what it is good for: above the peg, at the table above the list ----------------
  const wozuHin = el => (breit.matches ? main.prepend(el) : oben.before(el)),
    wozu = WOZU(E, { neu: !H.size, wohin: el => wozuHin(el) });

  // ---------------- below: all of them ----------------
  const Z = [], // the rows, as P
    KOPF = new Map(); // step → how far
  const reihe = i => {
    const p = P[i],
      li = E(
        'li',
        { class: 'pflock' },
        E('button', { class: 'wahl', type: 'button', onclick: () => gehe(i, false) }, E('b', {}, p.id), kurz(p)),
        E('button', { class: 'haken', type: 'button', 'aria-label': `Pflock ${p.id} steht`, onclick: () => hake(i, !H.has(p.id)), html: `<i>${haken}</i>` }) // prettier-ignore
      );
    Z[i] = li;
    return li;
  };
  const nummer = new Map(P.map((p, i) => [p.e, i]));
  const ding = z => {
    const w = L.worte(z);
    return [
      E('h3', { html: `<i class="nr">${z.nr}</i><span></span>` }),
      E('ul', {}, z.L.map(e => (e.wie ? E('li', { class: 'pflock da' }, E('b', {}, e.id), 'steht schon') : reihe(nummer.get(e))))), // prettier-ignore
      w.rest && E('p', { class: 'rest', html: w.rest }),
    ].map((e, i) => (i === 0 && (e.lastChild.append(z.name), w.art && e.lastChild.append(' ', E('small', { html: w.art }))), e)); // prettier-ignore
  };
  const kopf = (name, id) => {
    const zahl = E('small');
    KOPF.set(id, zahl);
    return E('h2', {}, name, zahl);
  };
  const paare = T.paare.filter(q => !T.ecken[q.i].hilf && !T.ecken[q.j].hilf),
    sagt = E('p', { class: 'sagt', role: 'status' }),
    PLAN = new Map(paare.map(q => [q, q.d]));
  const main = E(
    'main',
    {},
    E(
      'section',
      {},
      kopf('Zuerst die Ecken', 'ecken'),
      E('ul', { class: 'ecken' }, T.ecken.filter(e => !e.hilf).map(e => E('li', {}, scheibe(e.b), `${e.was}, ${e.wo}ecke`))), // prettier-ignore
      E('h3', {}, 'Zur Probe nachmessen'),
      E(
        'p',
        { class: 'leise' },
        'Trag ein, was dein Maßband sagt. Ist das Haus etwas länger oder kürzer als im Plan, rechnet die Liste alle Längen um.'
      ),
      paare.map((q, i) => {
        const name = `${T.ecken[q.i].b}–${T.ecken[q.j].b}`,
          id = 'm' + i;
        return E('div', { class: 'probe' }, E('label', { for: id }, `${T.ecken[q.i].b} bis ${T.ecken[q.j].b}`), E('span', { class: 'leise' }, `Plan ${m(q.d)} m`), E('input', { id, inputmode: 'decimal', autocomplete: 'off', placeholder: m(q.d), 'data-paar': name, value: S.mass[name] ? m(S.mass[name]) : null, onchange: e => messe(q, name, e.target) })); // prettier-ignore
      }),
      sagt,
      P.some(p => !p.z) && [
        E('h3', {}, 'Hilfspflöcke'),
        E('p', { class: 'leise' }, 'Sie bleiben stehen, bis alles fertig ist: Von ihnen misst du weiter, wo es vom Haus zu weit wäre.'), // prettier-ignore
        E('ul', {}, P.map((p, i) => (p.z ? null : reihe(i))).filter(Boolean)),
      ]
    ),
    T.teile.map(t => E('section', {}, kopf(t.name, t.id), t.Z.map(ding))),
    E(
      'div',
      { class: 'fuss' },
      E('label', {}, E('input', { type: 'checkbox', checked: S.wach, onchange: e => ((S.wach = e.target.checked), sichere(), S.wach ? wach() : schlaf()) }), 'Bildschirm anlassen'), // prettier-ignore
      E('button', { type: 'button', onclick: weiter }, 'Liste weitergeben'),
      wozu.knopf
    )
  );

  // ---------------- the code to take it outside ----------------
  const hier = location.href.split('#')[0],
    code = L.code(hier, L.wort(B, true)),
    muster =
      code &&
      E(
        'dialog',
        { class: 'muster', 'aria-label': 'Code für die Kamera', onclick: e => e.target === muster && muster.close() },
        E('div', { html: L.bild(code) }).firstChild,
        E('p', {}, 'Halt die Kamera deines Handys auf das Muster und tippe auf den Link.'),
        E('button', { type: 'button', onclick: () => muster.close() }, 'Fertig')
      );
  document.body.append(
    E(
      'div',
      { class: 'links' },
      E('header', { class: 'kopf' }, E('h1', { translate: 'no' }, T.garten), E('p', {}, `${T.entwurf ? T.entwurf + ', ' : ''}Stand ${datum(T.tag)}`)), // prettier-ignore
      breit.matches && oben,
      code &&
        E(
          'div',
          { class: 'aufs' },
          E(
            'p',
            {},
            'Auf dem Handy liegt die Liste mit draußen und braucht kein Netz mehr, solange die Seite offen bleibt.'
          ),
          E('button', { type: 'button', onclick: () => muster.showModal() }, 'Aufs Handy holen')
        )
    ),
    ...(breit.matches ? [] : [oben]),
    main,
    muster || ''
  );
  // (the window made wide or narrow: the peg one is at changes its place)
  breit.addEventListener('change', () => {
    breit.matches ? document.querySelector('.kopf').after(oben) : main.before(oben);
    const w = document.querySelector('.wozu');
    if (w) wozuHin(w);
    male(true);
  });
  if (wozu.el) wozuHin(wozu.el);

  // ---------------- what a click does ----------------
  function hake(i, an) {
    const p = P[i];
    if (an && H.has(p.id)) an = false;
    H[an ? 'add' : 'delete'](p.id);
    sichere();
    if (S.wach) wach();
    if (an && navigator.vibrate) navigator.vibrate(12);
    if (an && i === jetzt) {
      // the next one that is still missing, from here on, else from the beginning
      let k = P.findIndex((q, j) => j > i && !H.has(q.id));
      if (k < 0) k = P.findIndex(q => !H.has(q.id));
      if (k >= 0) return gehe(k, true);
    }
    zeige();
  }
  function gehe(i, roll) {
    jetzt = i;
    zeige();
    if (roll) Z[i].scrollIntoView({ block: breit.matches ? 'center' : 'start', behavior: ruhig.matches ? 'auto' : 'smooth' }); // prettier-ignore
  }
  function zeige() {
    const p = P[jetzt],
      alle = P.every(q => H.has(q.id)),
      v = p.e.von;
    balken.style.width = (100 * H.size) / P.length + '%';
    was.replaceChildren(E('b', {}, p.id), E('span', {}, p.z ? p.z.name : 'Hilfspflock'), E('span', { style: 'flex:none' }, `${H.size} von ${P.length}`)); // prettier-ignore
    laengen.replaceChildren(
      ...(p.e.wand
        ? [E('p', {}, wandText(p.e.wand))]
        : v
          ? v.map(([b, l]) => E('div', {}, scheibe(b), E('strong', {}, m(l))))
          : [E('p', {}, 'Miss ihn von seinen Nachbarn aus der Zeichnung ab.')])
    );
    steht.textContent = alle ? 'Alle Pflöcke stehen' : H.has(p.id) ? 'Steht doch nicht' : 'Steht, weiter';
    steht.classList.toggle('auf', H.has(p.id));
    Z.forEach((li, i) => {
      const da = H.has(P[i].id);
      li.classList.toggle('fertig', da);
      li.classList.toggle('hier', i === jetzt);
      li.lastChild.setAttribute('aria-pressed', da);
      li.firstChild[i === jetzt ? 'setAttribute' : 'removeAttribute']('aria-current', 'true');
    });
    for (const [id, el] of KOPF) {
      const Q = P.filter(q => (q.t ? q.t.id : 'ecken') === id);
      el.textContent = Q.length ? `${Q.filter(q => H.has(q.id)).length} von ${Q.length}` : '';
    }
    male();
  }

  // ---------------- the house as it really is ----------------
  function rechne() {
    const M = L.gemessen(T, S.mass);
    L.masse(T, M);
    Z.forEach((li, i) => {
      const b = li.firstChild;
      b.replaceChildren(b.firstChild, ...[kurz(P[i])].flat());
    });
    return M;
  }
  function messe(q, name, feld) {
    const t = feld.value.trim().replace(/\s*m$/, '').replace(',', '.'),
      v = +t,
      soll = PLAN.get(q),
      gut = !t || (Number.isFinite(v) && v > 0 && Math.abs(v - soll) <= Math.max(0.6, soll * 0.15));
    feld.setAttribute('aria-invalid', !gut);
    if (!gut) {
      sagt.textContent = `Das ist weit weg vom Plan (${m(soll)} m). Sind es die richtigen Ecken?`;
      return;
    }
    if (t && Math.abs(v - soll) > 0.02) S.mass[name] = v;
    else delete S.mass[name];
    sichere();
    const M = rechne(),
      weg = E('button', { type: 'button', onclick: () => { S.mass = {}; sichere(); for (const f of main.querySelectorAll('[data-paar]')) { f.value = ''; f.removeAttribute('aria-invalid'); } rechne(); sagt.textContent = ''; zeige(); } }, 'Wieder wie im Plan'); // prettier-ignore
    sagt.replaceChildren(...(M ? ['Alle Längen sind auf dein Haus umgerechnet. ', weg] : [t ? 'Passt.' : '']));
    zeige();
  }

  // ---------------- the little map ----------------
  let blick = null,
    lauf = 0;
  const svg = (t, a) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`; // prettier-ignore
  function rahmen() {
    const p = P[jetzt],
      W = bild.clientWidth || 375,
      Hh = bild.clientHeight || 200,
      Q = [[p.e.x, p.e.y], ...(p.e.von || []).map(([b]) => ort(b)).filter(Boolean), ...(p.e.wand ? [ort(p.e.wand.b)] : []), ...(p.z ? p.z.L.map(e => [e.x, e.y]) : [])], // prettier-ignore
      x = Q.map(q => q[0]),
      y = Q.map(q => q[1]),
      [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)],
      // (room for a finger's breadth all round, and never closer than six metres)
      k = Math.max((x1 - x0) / (W - 76), (y1 - y0) / (Hh - 60), 6 / Math.min(W, Hh * 1.6));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k, W, H: Hh };
  }
  const ort = b => ((e) => (e ? [e.x, e.y] : ((q) => q && [q.e.x, q.e.y])(P.find(q => q.id === b))))(ecke(b)); // prettier-ignore
  function male(sofort) {
    const ziel = rahmen();
    cancelAnimationFrame(lauf);
    if (!blick || sofort || ruhig.matches || blick.W !== ziel.W) return ((blick = ziel), karte());
    const her = blick,
      t0 = performance.now();
    const schritt = t => {
      const u = Math.min(1, (t - t0) / 320),
        f = u * u * (3 - 2 * u),
        z = (a, b) => a + (b - a) * f;
      blick = { ...ziel, x: z(her.x, ziel.x), y: z(her.y, ziel.y), k: her.k * (ziel.k / her.k) ** f };
      karte();
      if (u < 1) lauf = requestAnimationFrame(schritt);
    };
    lauf = requestAnimationFrame(schritt);
  }
  // a hose through the pegs: round where the plan is round, a corner where it has one
  function zug(Q, zu) {
    const n = Q.length,
      g = i => (zu ? Q[(i + n) % n] : Q[Math.max(0, Math.min(n - 1, i))]),
      X = q => ((q.x - blick.x) / blick.k + blick.W / 2).toFixed(1),
      Y = q => ((blick.y - q.y) / blick.k + blick.H / 2).toFixed(1);
    let d = `M${X(Q[0])} ${Y(Q[0])}`;
    for (let i = 0; i < n - (zu ? 0 : 1); i++) {
      const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)],
        u = b.ecke ? b : { x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6 },
        v = c.ecke ? c : { x: c.x - (e.x - b.x) / 6, y: c.y - (e.y - b.y) / 6 };
      d += `C${X(u)} ${Y(u)} ${X(v)} ${Y(v)} ${X(c)} ${Y(c)}`;
    }
    return d + (zu ? 'Z' : '');
  }
  const zuege = z =>
    z.form === 'umriss'
      ? z.zuege.length
        ? z.zuege.map(([a, b]) => zug(z.L.slice(a, b + 1), false))
        : z.L.length > 2
          ? [zug(z.L, true)]
          : []
      : z.form === 'kasten'
        ? z.L.length > 1 ? [zug(z.L, z.L.length > 2)] : []
        : z.form === 'linie' && z.L.length > 1
          ? [zug(z.L, false)]
          : []; // prettier-ignore
  function karte() {
    const p = P[jetzt],
      X = x => (x - blick.x) / blick.k + blick.W / 2,
      Y = y => (blick.y - y) / blick.k + blick.H / 2,
      R = v => v.toFixed(1),
      F = Q => Q.map((q, i) => `${i ? 'L' : 'M'}${R(X(q[0]))} ${R(Y(q[1]))}`).join('') + 'Z',
      drin = (x, y) => x > -30 && y > -30 && x < blick.W + 30 && y < blick.H + 30;
    let h = '<defs><pattern id="h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#dfe1da"/><path d="M0 0V6" stroke="#b9bdb2" stroke-width="1.4"/></pattern></defs>'; // prettier-ignore
    if (T.grenze.length > 2) h += svg('path', { d: F(T.grenze), fill: '#fff', stroke: '#8a8e83', 'stroke-width': 1.2, 'stroke-dasharray': '9 3 2 3' }); // prettier-ignore
    for (const q of T.haus) h += svg('path', { d: F(q.P), fill: 'url(#h)', stroke: '#23241f', 'stroke-width': 1.8 });
    // the lines of the step one is at, those of the thing itself stronger
    for (const t of T.teile)
      for (const z of t.Z) {
        const hier = z === p.z,
          a = { fill: 'none', stroke: hier ? '#23241f' : t === p.t ? '#8a8e83' : '#cfd3c8', 'stroke-width': hier ? 2.6 : 1.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }; // prettier-ignore
        if (z.form === 'kreis' && z.L[0])
          h += svg('circle', { cx: R(X(z.L[0].x)), cy: R(Y(z.L[0].y)), r: R(z.r / blick.k), ...a }); // prettier-ignore
        else for (const d of zuege(z)) h += svg('path', { d, ...a });
      }
    P.forEach((q, i) => {
      const [x, y] = [X(q.e.x), Y(q.e.y)];
      if (i === jetzt || !drin(x, y)) return;
      h += svg('circle', { cx: R(x), cy: R(y), r: q.z === p.z ? 4.4 : 2.6, fill: H.has(q.id) ? '#3f6b2a' : q.z === p.z ? '#23241f' : '#a9ada0', stroke: '#fff', 'stroke-width': 1 }); // prettier-ignore
    });
    // the two tapes
    const [px, py] = [X(p.e.x), Y(p.e.y)],
      von = p.e.von || (p.e.wand ? [[p.e.wand.b]] : []);
    for (const [b] of von) {
      const q = ort(b);
      if (q) h += svg('path', { d: `M${R(X(q[0]))} ${R(Y(q[1]))}L${R(px)} ${R(py)}`, stroke: '#955c0c', 'stroke-width': 2.6, 'stroke-linecap': 'round' }); // prettier-ignore
    }
    for (const [b] of von) {
      const q = ort(b),
        e = ecke(b);
      if (!q) continue;
      const [x, y] = [X(q[0]), Y(q[1])],
        w = Math.atan2(y - py, x - px),
        [cx, cy] = [Math.max(15, Math.min(blick.W - 15, x + Math.cos(w) * 15)), Math.max(15, Math.min(blick.H - 15, y + Math.sin(w) * 15))]; // prettier-ignore
      h += svg('circle', { cx: R(cx), cy: R(cy), r: 12.5, fill: e && !e.hilf ? '#23241f' : '#fff', stroke: '#23241f', 'stroke-width': 2 }) + `<text x="${R(cx)}" y="${R(cy)}" dy=".36em" text-anchor="middle" font-size="${b.length > 1 ? 11 : 15}" font-weight="700" fill="${e && !e.hilf ? '#fff' : '#23241f'}">${b}</text>`; // prettier-ignore
    }
    h += svg('circle', { cx: R(px), cy: R(py), r: 8.5, fill: '#fff', stroke: '#955c0c', 'stroke-width': 3 }) + svg('circle', { cx: R(px), cy: R(py), r: 3.6, fill: H.has(p.id) ? '#3f6b2a' : '#23241f' }); // prettier-ignore
    bild.setAttribute('viewBox', `0 0 ${blick.W} ${blick.H}`);
    bild.innerHTML = h;
  }
  new ResizeObserver(() => male(true)).observe(bild);

  // ---------------- the screen stays on ----------------
  let schloss = null;
  async function wach() {
    if (schloss || !navigator.wakeLock || document.hidden) return;
    try {
      schloss = await navigator.wakeLock.request('screen');
      schloss.addEventListener('release', () => (schloss = null));
    } catch {
      schloss = null; // (a battery that is nearly empty)
    }
  }
  const schlaf = () => schloss && schloss.release();
  document.addEventListener('visibilitychange', () => !document.hidden && S.wach && H.size && wach());

  async function weiter(ev) {
    const url = hier + '#' + S.w,
      b = ev.currentTarget;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        b.textContent = 'Der Link ist kopiert';
        setTimeout(() => (b.textContent = 'Liste weitergeben'), 2600);
      }
    } catch {
      /* (thought better of it) */
    }
  }
  if (Object.keys(S.mass).length && rechne()) sagt.textContent = 'Alle Längen sind auf dein Haus umgerechnet.';
  zeige();
  if (H.size && H.size < P.length) requestAnimationFrame(() => gehe(jetzt, true));
}

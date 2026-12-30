// ===================== natur-ernte 2: the bloom calendar in the garden mode (GGBLUETE) =====================
// Falko, 23.12.2026, ticked: „Blühkalender – was wann blüht, wo Lücken sind, welche Pflanze sie füllt“. A tool of the frame's row („Blühkalender“, beside
// the sun map): a wide sheet at the bottom of the picture, the garden stays above it. Twelve months; every kind of the draft – planted singly, in planned
// beds and meadows, the garden's own old trees – as a stripe in the colour of its blossom with the drawn blossom strewn along it, scent, bees, harvest.
// Going over a month with the mouse, the garden above blooms in that month (the game's date is set to its best day, as the season's menu does – and
// put back); a click keeps it. A month from March to October in which nothing blooms is a gap: two or three plants that suit this ground fill it, one click
// sets them at a good place (GPBLUETE.platz: sun, soil, border, ways, neighbours).
//   GGBLUETE.zeige(bool) · .monat(m | 0) show a month in the garden · .waehle(m) keep it · .setze(id) · .zustand() (tests)
// All the reckoning is pure (gplan/gp_bluete.js). Nothing runs while it is closed; open, the 3D picture changes only when the month does.
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { BWARTEN } from '../bewuchs/bw_arten.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GPBLUETE as B } from '../gplan/gp_bluete.js';
import { GBARTEN } from '../gbau/gb_gruen_arten.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBAU } from '../gbau/gb_modus.js';
export const GGBLUETE = (() => {
  const U = {
    an: false,
    el: null,
    fest: 0, // the month kept by a click
    zeigt: 0, // the month the garden shows (0: its own day)
    wunsch: 0,
    wartet: 0,
    echt: null, // the garden's own date and clock before the first look ahead
    e0: 0,
    alter0: null,
    vorher: '',
    Z: [],
    Mo: [],
    vor: [],
    neuT: 0,
    N: 196, // the width of the names' column (px), and of the twelve months
    W: 0,
    frisch: '',
    n: { gesetzt: 0, monate: 0 },
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const jetzt = () => performance.now();
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_bluete', e);
      return d;
    }
  };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const ZH = 25, // the height of a stripe
    hochkant = () => window.innerWidth < 620; // a phone held upright: all twelve months fit beside shorter names, a letter each
  // ---------------- signs ----------------
  const BIENE =
      '<svg class="gg-bl-i" viewBox="0 0 16 16" aria-hidden="true"><path d="M7.4 6.2C5.4 2.6 2.6 3 2.4 4.8c-.2 1.7 2.2 2.6 5 1.9M9 6.1c.6-4 3.6-4.6 4.4-2.8.7 1.6-1.4 3.4-4.2 3.5" fill="none" stroke="currentColor" stroke-width="1"/><ellipse cx="8.4" cy="9.4" rx="4.6" ry="3" fill="#e2a82a" stroke="currentColor" stroke-width=".9"/><path d="M6.6 6.8v5.2M9 6.5v5.8M11.2 7.2v4.4" stroke="currentColor" stroke-width="1.2"/></svg>',
    DUFT =
      '<svg class="gg-bl-i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><path d="M4 13.5c-1.6-2 1.6-3.4 0-5.6S5 4.2 4 2.5M8 13.5c-1.6-2 1.6-3.4 0-5.6s1-3.7 0-5.4M12 13.5c-1.6-2 1.6-3.4 0-5.6s1-3.7 0-5.4"/></svg>',
    KORB =
      '<svg class="gg-bl-i" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.4C4 1.6 12 1.6 12 7.4"/><path d="M2 7.5h12l-1.4 6H3.4z"/><path d="M2.6 9.6h10.8M3 11.6h10M6 7.6l.5 5.8M10 7.6l-.5 5.8"/></svg>';
  // ---------------- what grows here: the plants of the draft, its beds and meadows, the old trees ----------------
  // phases in bloom of a kind the planner's beds hold: from the year of the drawn models (GBARTEN zeit.bl) or of the drawn cards (BWARTEN.beet jahr)
  function ausArt(art) {
    const g = GBARTEN[art],
      b = BWARTEN.beet && BWARTEN.beet[art];
    if (g)
      return {
        tage: (g.zeit.bl || []).map(([a, b, s]) => [a, Math.min(366, b), s ?? 1]),
        // (natur-stauden: kinds with a model of their own name no colour – the calendar's own list has it, gp_bluete_daten.js)
        farben: g.farben || (g.fb ? [g.fb] : b && b.farbe && !(B.DATEN.BEETE[art] || [])[6] ? [b.farbe] : []),
      };
    if (b)
      return {
        tage: (b.jahr || []).filter(q => q[0] === 'bluete').map(q => [q[1], Math.min(366, q[2]), q[3] ?? 1]),
        farben: b.farbe ? [b.farbe] : [],
      };
    return null;
  }
  // the kinds of one planned thing: { art: how many } – from the very parts it is built of
  const TEILE = new WeakMap();
  function arten(G) {
    let z = TEILE.get(G);
    if (z) return z;
    z = {};
    for (const p of G.parts || []) {
      if (p.t === 'pflanze' && p.art) z[p.art] = (z[p.art] || 0) + 1;
      // (natur-flaechen: a pond's plants and a meadow are 'bausatz' and 'halme')
      else if (p.t === 'gruen' || p.t === 'bausatz' || p.t === 'halme')
        for (const q of p.liste || []) z[q.art] = (z[q.art] || 0) + 1;
    }
    TEILE.set(G, z);
    return z;
  }
  function sammle() {
    const db = GPLAN.ready ? GPLAN.data.db : null,
      pflanzen = db ? GPLAN.entries().map(e => ({ p: e.p, x: e.x, y: e.y })) : [],
      beete = [],
      baeume = [];
    for (const it of (GBAU.state && GBAU.state.items) || []) {
      const G = safe(() => GBAU.built(it), null);
      if (!G) continue;
      for (const [art, n] of Object.entries(arten(G))) {
        const q = ausArt(art);
        if (q && q.tage.length)
          beete.push({ name: G.facts.name, art, n, tage: q.tage, farben: q.farben, wo: [it.x, it.y] });
      }
      // a wild hedge's shrubs are the planner's own kinds
      if (db)
        for (const s of (G.foot && G.foot.straeucher) || []) {
          const p = db.byId.get(s.sp);
          if (p) pflanzen.push({ p, x: it.x, y: it.y });
        }
      if (it.typ === 'wiese')
        for (const art of ['w_margerite', 'w_rotklee', 'w_schafgarbe', 'w_glockenblume']) {
          const q = ausArt(art);
          beete.push({ name: G.facts.name, art, n: 1, tage: q.tage, farben: q.farben, wo: [it.x, it.y] });
        }
    }
    const S = safe(() => GPLAN.site(), null);
    for (const t of (S && S.trees) || []) if (t[4] && B.DATEN.HEUTE[t[4]]) baeume.push({ art: t[4], x: t[0], y: t[1] });
    return { pflanzen, beete, baeume, S, db };
  }
  function rechne() {
    const q = sammle();
    U.Z = B.zeilen(q);
    U.Mo = B.monate(U.Z);
    U.S = q.S;
    U.db = q.db;
    U.pfl = q.pflanzen;
    U.vor = [];
    const m = ziel();
    if (q.db && m) U.vor = B.vorschlaege(q.db, U.Z, m, 3, window.STANDORT && window.STANDORT.urteil);
  }
  // the month the sheet speaks about: the one kept, else the first gap from now on, else a month with little
  const eigenerMonat = () => {
    const e = U.echt ? U.echt.tag : tagHeute();
    return new Date(e * 864e5).getUTCMonth() + 1;
  };
  function ziel() {
    if (U.fest) return U.fest;
    const jetztM = eigenerMonat(),
      ab = (a, b) => ((a - jetztM + 12) % 12) - ((b - jetztM + 12) % 12),
      L = U.Mo.filter(q => q.stand === 'luecke')
        .map(q => q.m)
        .sort(ab),
      W = U.Mo.filter(q => q.stand === 'wenig')
        .map(q => q.m)
        .sort(ab);
    return L[0] || W[0] || jetztM;
  }
  // ---------------- the garden in another month ----------------
  const tagNr = () => Math.floor(CLOCK.t / 1440);
  const tagHeute = () => DN.e0 + tagNr();
  function garten(m) {
    // somebody else set the date meanwhile (the season's menu, the clock): that one counts from now on
    if (U.echt && DN.e0 !== U.e0) {
      U.echt = null;
      U.zeigt = 0;
      if (!m) return;
    }
    if (m === U.zeigt) return;
    if (m) {
      if (!U.echt) U.echt = { e0: DN.e0, t: CLOCK.t, tag: tagHeute(), uhr: false };
      const y = new Date(U.echt.tag * 864e5).getUTCFullYear();
      // by day: a dark afternoon in December shows nothing – then the clock goes to one o'clock with it
      const dunkel = safe(() => DN.active && DN.sky(DN.jdOf(CLOCK.t)).sunEl < 12, false);
      if (dunkel) {
        CLOCK.t = tagNr() * 1440 + 13 * 60;
        U.echt.uhr = true;
      }
      // the day of that month on which most of it blooms
      U.e0 = Date.UTC(y, 0, 1) / 864e5 + B.tag(U.Z, m) - 1 - tagNr();
      DN.e0 = U.e0;
      U.n.monate++;
    } else if (U.echt) {
      DN.e0 = U.echt.e0;
      if (U.echt.uhr) CLOCK.t = U.echt.t;
      U.echt = null;
    }
    U.zeigt = m;
    if (CLOCK.ui) CLOCK.ui();
    safe(() => GPLAN.view3d());
    markDirty(true);
  }
  // the mouse goes over the months: the garden follows once it rests a moment on one
  function wunsch(m) {
    if (m === U.wunsch) return;
    U.wunsch = m;
    U.wartet = jetzt() + (m ? 130 : 260);
    spalte();
    kopfsatz();
  }
  function waehle(m) {
    U.fest = m === U.fest ? 0 : m;
    U.wunsch = U.fest;
    U.wartet = 0;
    garten(U.fest);
    neu(true);
    return U.fest;
  }
  // ---------------- the sheet ----------------
  function mache() {
    if (U.el) return U.el;
    const el = document.createElement('section');
    el.id = 'ggbluete';
    el.className = 'gg-pan gg-bl';
    el.hidden = true;
    el.setAttribute('aria-label', 'Gartenjahr: Blüte');
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', klick);
    const wo = e => {
      const t = U.el.querySelector('.gg-bl-tafel');
      if (!t || !e.target.closest || !e.target.closest('.gg-bl-tafel')) return 0;
      const r = t.getBoundingClientRect(),
        x = e.clientX - r.left - U.N;
      return x < 0 || x > U.W ? 0 : Math.max(1, Math.min(12, Math.floor((x / U.W) * 12) + 1));
    };
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      wunsch(wo(e) || U.fest);
    });
    el.addEventListener('pointerleave', () => wunsch(U.fest));
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    el.addEventListener('click', ev => {
      const b = ev.detail > 0 && ev.target.closest ? ev.target.closest('button') : null;
      if (b && document.activeElement === b) b.blur();
    });
    return (U.el = el);
  }
  const sinn = z =>
    (z.duft === 2 ? `<span title="duftet stark">${DUFT}</span>` : '') +
    (z.biene === 2 ? `<span title="viel Nektar oder Pollen für Bienen">${BIENE}</span>` : '');
  // one kind: its name and its stripe
  function zeile(z, i) {
    const W = U.W,
      H = ZH,
      q = B.band(z, W, H),
      id = 'gpbl' + i,
      hellAufHell = z.farben.map(f => B.misch(f, '#4a3a3a', 0.22));
    let s = `<svg class="gg-bl-spur" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>`;
    z.farben.forEach((f, j) => (s += `<g id="${id}-${j}">${B.bluete(z.form, f, z.mitte)}</g>`));
    s += '</defs>';
    for (const p of q.pfade)
      s += `<path d="${p}" fill="${z.farben[0]}" fill-opacity="${z.schau ? 0.62 : 0.3}" stroke="${hellAufHell[0]}" stroke-opacity=".75" stroke-width=".8"/>`;
    // the harvest under it: a line in the colour of the fruit
    if (z.ernte) {
      const L =
        z.ernte[0] <= z.ernte[1]
          ? [z.ernte]
          : [
              [z.ernte[0], 366],
              [1, z.ernte[1]],
            ];
      for (const [a, b] of L) {
        const x0 = B.X(a, W),
          x1 = B.X(b + 1, W);
        s += `<path d="M${x0.toFixed(1)} ${H - 2.4}H${x1.toFixed(1)}" stroke="${z.frucht}" stroke-width="2.6" stroke-linecap="round"/>`;
        for (let x = x0 + 5; x < x1 - 3; x += 26)
          s += `<circle cx="${x.toFixed(1)}" cy="${H - 3.2}" r="2.7" fill="${z.frucht}" stroke="${B.misch(z.frucht, '#2a1c14', 0.35)}" stroke-width=".5"/>`;
      }
    }
    const k = (H * 0.92) / 20;
    for (const b of q.blueten)
      s += `<use href="#${id}-${b.f}" transform="translate(${b.x.toFixed(1)} ${(b.y - (z.ernte ? 1 : 0)).toFixed(1)}) rotate(${b.w}) scale(${(b.s * k * (z.schau ? 1 : 0.7)).toFixed(3)})"/>`;
    s += '</svg>';
    const tip =
      z.name +
      (z.tage.length
        ? ': blüht ' + z.tage.map(t => spanne(t[0], t[1])).join(' und ')
        : ': wird vor der Blüte geerntet') +
      (z.ernte ? ' · Ernte ' + spanne(z.ernte[0], z.ernte[1]) : '') +
      (z.quelle === 'heute' ? ' · steht schon im Garten' : z.im ? ' · im ' + z.im : '');
    return `<div class="gg-bl-z${z.key === U.frisch ? ' neu' : ''}${z.quelle === 'heute' ? ' alt' : ''}" data-z="${i}" title="${esc(tip)}"><button type="button" class="gg-bl-n" data-zeig="${i}"><b>${esc(z.name)}</b>${z.n > 1 ? `<small>×${z.n}</small>` : ''}${sinn(z)}</button>${s}</div>`;
  }
  // days in words: „Mitte Mai bis Ende Juni“
  function spanne(a, b) {
    const w = d => {
      let m = 0;
      while (m < 11 && d >= B.TAG1[m + 1]) m++;
      const t = d - B.TAG1[m] + 1;
      return [(t <= 10 ? 'Anfang ' : t <= 20 ? 'Mitte ' : 'Ende ') + M.monthName(m + 1), m];
    };
    const [x] = w(a),
      [y] = w(Math.min(366, b));
    return x === y ? x : x + ' bis ' + y;
  }
  // a month's head: its name and the blossoms of that month as dabs of colour
  function monatHtml(q) {
    const heute = eigenerMonat() === q.m,
      tupf = q.farben
        .slice(0, 14)
        .map(([f, s], i) => {
          const x = 5 + (i % 7) * 7 + (B.DATEN ? ((i * 37) % 5) * 0.4 : 0),
            y = 4.5 + Math.floor(i / 7) * 6;
          return `<circle cx="${x.toFixed(1)}" cy="${y}" r="${s > 1 ? 2.9 : 2.1}" fill="${f}" stroke="${B.misch(f, '#3a2a30', 0.35)}" stroke-width=".6"/>`;
        })
        .join('');
    return `<button type="button" class="gg-bl-m ${q.stand}${q.m === U.fest ? ' fest' : ''}${heute ? ' heute' : ''}" data-m="${q.m}" aria-pressed="${q.m === U.fest}" title="${esc(B.satz(U.Mo, q.m))}${heute ? ' (jetzt im Garten)' : ''}"><b>${hochkant() ? B.KURZ[q.m - 1][0] : B.KURZ[q.m - 1]}</b>${q.stand === 'luecke' ? '<em>Lücke</em>' : `<svg viewBox="0 0 56 14" aria-hidden="true">${tupf}</svg>`}</button>`;
  }
  function render() {
    const el = U.el;
    if (!el || !U.an) return;
    rechne();
    const vor = el.querySelector('.gg-bl-roll'),
      roll = vor ? vor.scrollTop : 0;
    el.hidden = false;
    U.N = hochkant() ? 124 : 196;
    U.W = hochkant() ? el.clientWidth - 26 - U.N : Math.max(420, el.clientWidth - 26 - U.N - 10);
    const L = B.luecken(U.Mo),
      m = ziel(),
      q = U.Mo[m - 1];
    // v26-praxis: the head of all windows, with the tabs of „Gartenjahr“
    let h = window.GGORD.kopf(
      'bluete',
      'data-bl="zu"',
      `<span class="gg-bl-satz"></span><span class="gg-bl-leg"><span>${BIENE}Bienen</span><span>${DUFT}Duft</span><span class="k">${KORB}Ernte</span></span>`
    );
    h += `<div class="gg-bl-tafel" style="--n:${U.N}px;--w:${U.W}px"><div class="gg-bl-mon"><span class="gg-mono">${U.Z.length ? U.Z.filter(z => z.tage.length).length + ' Arten' : ''}</span>${U.Mo.map(monatHtml).join('')}</div>`;
    h += `<div class="gg-bl-roll"><div class="gg-bl-grund">${U.Mo.map(e => `<i class="${e.stand}"></i>`).join('')}</div>`;
    h += U.Z.length ? U.Z.map(zeile).join('') : '<p class="gg-bl-leer">Noch keine Pflanzen im Entwurf.</p>';
    h += '</div><div class="gg-bl-spalte" hidden></div><div class="gg-bl-heute"></div></div>';
    // below: the gap (or the month kept) and what fills it
    h += '<footer class="gg-bl-fuss"><div class="gg-bl-wort">';
    h +=
      q.stand === 'luecke'
        ? `<b class="luecke">Lücke im ${M.monthName(m)}</b><span>${window.STANDORT ? 'Da blüht nichts. Das passt hierher:' : 'Da blüht nichts. Das passt auf deinen Lehmboden:'}</span>`
        : q.stand === 'wenig'
          ? `<b class="wenig">Wenig im ${M.monthName(m)}</b><span>${q.arten ? 'Nur ' + esc(q.namen[0]) + ' blüht.' : ''} Das kommt dazu:</span>`
          : q.stand === 'ruhe'
            ? `<b>${M.monthName(m)}</b><span>${U.vor.length ? 'Die ersten Blüten des Jahres:' : 'Der Garten ruht – nichts zu füllen.'}</span>`
            : `<b class="gut">${U.fest ? M.monthName(m) : 'Von März bis Oktober blüht etwas'}</b><span>${U.fest ? 'Schön voll. Das passt noch dazu:' : 'Keine Lücke. Für noch mehr im ' + M.monthName(m) + ':'}</span>`;
    const rest = L.filter(k => k !== m);
    if (rest.length)
      h += `<span class="gg-bl-weiter">Noch leer: ${rest.map(k => `<button type="button" class="gg-chip sm" data-m="${k}">${B.KURZ[k - 1]}</button>`).join('')}</span>`;
    h += '</div>';
    for (const v of U.vor)
      h += `<article class="gg-bl-v"><svg viewBox="-11 -11 22 22" aria-hidden="true">${B.bluete(v.merkmal.form, v.farbe, v.merkmal.mitte)}</svg><div><b>${esc(v.name)}</b><small>${esc(v.text)}${v.acht ? `<br><i>${esc(v.acht)}</i>` : ''}</small></div><button type="button" class="gg-btn acc sm" data-setz="${esc(v.p.id)}" title="An einen guten Platz im Garten setzen">Setzen</button></article>`;
    if (!U.db) h += '<p class="gg-leise">Pflanzendaten laden …</p>';
    h += '</footer>';
    el.innerHTML = h;
    const r = el.querySelector('.gg-bl-roll');
    r.scrollTop = roll;
    // the line of today
    const e = U.echt ? U.echt.tag : tagHeute(),
      d = new Date(e * 864e5),
      doy = (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1;
    el.querySelector('.gg-bl-heute').style.left = (U.N + B.X(doy, U.W)).toFixed(1) + 'px';
    if (U.frisch) {
      const z = el.querySelector('.gg-bl-z.neu');
      if (z) r.scrollTop = Math.max(0, z.offsetTop - r.clientHeight / 2);
      U.frisch = '';
    }
    document.body.style.setProperty('--gg-bl-h', el.offsetHeight + 'px');
    spalte();
    kopfsatz();
  }
  function spalte() {
    const s = U.el && U.el.querySelector('.gg-bl-spalte');
    if (!s) return;
    const m = U.wunsch || U.fest;
    s.hidden = !m;
    if (m) {
      s.style.left = (U.N + ((m - 1) / 12) * U.W).toFixed(1) + 'px';
      s.style.width = (U.W / 12).toFixed(1) + 'px';
    }
  }
  function kopfsatz() {
    const s = U.el && U.el.querySelector('.gg-bl-satz');
    if (!s || !U.Mo.length) return;
    const m = U.wunsch || U.fest || eigenerMonat();
    s.textContent = B.satz(U.Mo, m);
  }
  let neuT = 0;
  function neu(gleich) {
    if (!U.an) return;
    if (gleich) return render();
    clearTimeout(neuT);
    neuT = setTimeout(render, 160);
  }
  // ---------------- one click: at a good place ----------------
  function sperren() {
    const zu = [],
      wege = [],
      leer = [];
    for (const it of (GBAU.state && GBAU.state.items) || []) {
      const G = safe(() => GBAU.built(it), null);
      if (!G) continue;
      const f = G.foot.form ? GBFORM.welt(it, G.foot.form) : GBREGELN.corners(it, GBREGELN.wallRect(G));
      if (it.typ === 'beet-frei' && it.o && it.o.pflanzung === 'leer') leer.push(f);
      else zu.push(f);
      if (/^weg/.test(it.typ) && it.o && it.o.f && !it.o.f.zu) wege.push(GBFORM.welt(it, GBFORM.kurve(it.o.f.p)));
    }
    return { zu, wege, leer };
  }
  // the best free place for a plant – or for a bed as wide as one (gg/gg_ernte.js) → { x, y, punkte } or null
  // v27-fenster dazu: what is different on the plot for this one (wet: how far it has to stay away from the brook)
  function platzFuer(p, dazu) {
    const db = GPLAN.ready ? GPLAN.data.db : null,
      S = safe(() => GPLAN.site(), null);
    if (!p || !S || !db) return null;
    const q = sperren(),
      mo = p.bluete ? p.bluete.monate[0] : 6,
      tag = { y: GPLAN.year(), m: Math.max(4, Math.min(9, mo)), d: 21 },
      H = safe(
        () =>
          GPSONNE.hindernisse({
            site: S,
            phase: window.PHASE | 0,
            items: GBAU.state.items,
            bau: it => GBAU.built(it),
            pflanzen: GPLAN.entries().map(e => ({
              x: e.x,
              y: e.y,
              p: e.p,
              age: Math.max(5, e.age || 0),
              seed: e.seed,
            })),
            monat: 6,
          }),
        null
      ),
      lauf = GPSONNE.lauf(Object.assign({}, tag, { m: 6 }));
    return B.platz(p, Object.assign({}, S, { paths: S.paths.concat(q.wege) }, dazu), {
      pflanzen: GPLAN.entries().map(e => ({ x: e.x, y: e.y, p: e.p })),
      sperren: q.zu,
      leer: q.leer,
      legal: db.legal,
      sonne: H
        ? (x, y) => safe(() => GPSONNE.punkt(x, y, Object.assign({}, tag, { m: 6 }), H, { lauf }).h, undefined)
        : null,
    });
  }
  function setze(id) {
    const db = GPLAN.ready ? GPLAN.data.db : null,
      p = db && db.byId.get(id);
    if (!p) return null;
    const W = platzFuer(p);
    if (!W) {
      toast('Kein freier Platz für ' + M.fullName(p) + ' – im Garten steht schon viel.', 3400);
      return null;
    }
    // one step of „Rückgängig“ for the whole group
    const G = rahmen(),
      tu = () => {
        W.punkte.forEach(([x, y], i) => GPLAN.add(id, x, y, i ? { quiet: true } : {}));
        if (W.punkte.length > 1) GPLAN.changed();
      };
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(M.fullName(p), tu);
    else tu();
    GPLAN.select(-1);
    if (G) G.waehle(null);
    U.n.gesetzt += W.punkte.length;
    U.gesetzt = true;
    U.frisch = 'p:' + id;
    // see it there, in its month
    const m = U.fest || ziel(),
      blueht = p.bluete && M.inMonths(m, p.bluete.monate) ? m : p.bluete ? p.bluete.monate[0] : 0;
    U.fest = blueht;
    U.wunsch = blueht;
    garten(blueht);
    blick(W.x, W.y, M.isTree(p) ? 17 : p.schicht === 'strauch' ? 11 : 6.5);
    const n = W.punkte.length;
    toast(`${n > 1 ? n + ' × ' : ''}${M.fullName(p)} – ${W.grund}.`, 4200);
    render();
    KERN.emit('ggbluete:gesetzt', { id, n, x: W.x, y: W.y });
    return W;
  }
  // the Vogelblick at a place – in the free part of the picture above the sheet
  function blick(x, y, r, el = 30) {
    const G = rahmen();
    if (P.mode === 'walk') return;
    if (P.mode !== 'orbit' && G) G.ansicht('vogel', { x, y });
    const H = Math.max(1, stage.clientHeight),
      f = Math.min(0.32, ((U.el ? U.el.offsetHeight : 0) / 2 - 20) / H),
      s = (f * 2 * r * 0.414) / Math.sin((el * Math.PI) / 180),
      a = (P.az * Math.PI) / 180,
      setz = () => {
        if (G && G.schau) G.schau(x + Math.sin(a) * s, y + Math.cos(a) * s, 0.4, r, el);
      };
    setz();
    // (the change of view flies there: once more when it has arrived)
    setTimeout(() => U.an && P.mode === 'orbit' && setz(), 700);
  }
  function klick(e) {
    const b = e.target.closest('button');
    if (!b) {
      // a click into a month's column keeps it
      if (e.target.closest('.gg-bl-tafel') && U.wunsch) waehle(U.wunsch);
      return;
    }
    if (b.dataset.m) return void waehle(+b.dataset.m);
    if (b.dataset.setz) return void setze(b.dataset.setz);
    if (b.dataset.bl === 'zu') return void zeige(false);
    if (b.dataset.zeig) {
      const z = U.Z[+b.dataset.zeig];
      if (z && z.wo && z.wo[0])
        blick(z.wo[0][0], z.wo[0][1], z.quelle === 'heute' ? 20 : z.p && M.isTree(z.p) ? 16 : 8);
    }
  }
  // ---------------- on and off ----------------
  function zeige(v) {
    v = v === undefined ? !U.an : !!v;
    if (v === U.an) return U.an;
    const G = rahmen();
    if (v) {
      U.an = true;
      mache();
      document.body.dataset.ggbluete = '1';
      U.fest = U.wunsch = 0;
      // the garden as it will stand in a few years: a planting one can judge – freshly planted it is all bare earth
      if (GPLAN.state && !document.body.dataset.ggJahr && GPLAN.state.age < 5) {
        U.alter0 = GPLAN.state.age;
        GPLAN.state.age = 5;
        safe(() => GPLAN.view3d());
      }
      if (!GPLAN.ready) GPLAN.loadData().then(() => neu(true));
      if (G) {
        if (G.waehle) G.waehle(null);
        if (G.fenster) G.zeigeFenster(null);
        U.vorher = G.ansichtNow();
      }
      render();
      // the plan shows no blossom: the garden from above, over the sheet
      if (G && U.vorher === 'plan') G.ansicht('vogel', { ganz: true });
      if (G && U.vorher !== 'fuss') setTimeout(() => U.an && ueberblick(), U.vorher === 'plan' ? 900 : 60);
    } else {
      clearTimeout(neuT);
      U.fest = U.wunsch = 0;
      garten(0);
      U.an = false;
      if (U.alter0 !== null && GPLAN.state) {
        GPLAN.state.age = U.alter0;
        U.alter0 = null;
        // something set while it was open: saved again with the age of before
        safe(() => (U.gesetzt ? GPLAN.changed() : GPLAN.view3d()));
        U.gesetzt = false;
      }
      if (U.el) U.el.hidden = true;
      document.body.dataset.ggbluete = '';
      document.body.style.removeProperty('--gg-bl-h');
      if (G && U.vorher === 'plan' && P.mode === 'orbit') G.ansicht('plan');
    }
    if (G && G.neu) G.neu();
    markDirty(true);
    return U.an;
  }
  function ueberblick() {
    const G = rahmen();
    if (!G || P.mode !== 'orbit') return;
    const S = safe(() => GPLAN.site(), null);
    if (!S) return;
    const L = S.boundary,
      c = L.reduce((s, q) => [s[0] + q[0] / L.length, s[1] + q[1] / L.length], [0, 0]);
    blick(c[0], c[1], 58, 40);
  }
  KERN.tick(() => {
    if (!U.an) return;
    // the frame ended without us
    if (!GBAU.on && !rahmen()) return void zeige(false);
    if (U.wartet && jetzt() >= U.wartet) {
      U.wartet = 0;
      garten(U.wunsch);
    }
  }, 'gg/gg_bluete');
  KERN.on('gbau:geaendert', () => neu());
  KERN.on('gplan:geaendert', () => neu());
  KERN.on('gplan:daten', () => neu());
  KERN.on('gbau:entwurf', () => neu());
  KERN.on('phase', () => neu());
  KERN.on('gbau:modus', d => {
    if (d && !d.on) zeige(false);
  });
  window.addEventListener('resize', () => neu(), { passive: true });
  // a page left while another month or age is shown must not keep it
  window.addEventListener('pagehide', () => {
    if (U.an) zeige(false);
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug) GG.werkzeug({ id: 'bluete', name: 'Blüte', order: 22, an: () => U.an, schalte: v => zeige(v) });
    if (GG.taste)
      GG.taste('escape', () => (U.fest ? waehle(U.fest) : zeige(false), true), {
        wenn: () => U.an,
        fenster: 'ggbluete',
      });
    if (GG.hilfe && GG.hilfe.zeile)
      GG.hilfe.zeile({
        id: 'bluete',
        order: 88,
        was: 'Gartenjahr: Blüte',
        wie: 'Über einen Monat fahren: der Garten blüht wie dann. Ein Klick hält den Monat fest.',
        finger: 'Einen Monat antippen: Der Garten blüht wie dann.',
      });
  });
  return {
    zeige,
    monat: m => {
      U.wunsch = m;
      garten(m);
      spalte();
      kopfsatz();
      return U.zeigt;
    },
    waehle,
    setze,
    platzFuer,
    arten, // v27-fenster
    sammle,
    blick,
    get an() {
      return U.an;
    },
    zustand: () => ({
      an: U.an,
      zeigt: U.zeigt,
      fest: U.fest,
      ziel: U.Mo.length ? ziel() : 0,
      zeilen: U.Z.map(z => ({
        key: z.key,
        name: z.name,
        n: z.n,
        quelle: z.quelle,
        tage: z.tage,
        monate: z.monate.map(d => (d >= 7 ? 1 : 0)).join(''),
      })),
      monate: U.Mo.map(q => q.stand),
      vorschlaege: U.vor.map(v => v.p.id),
      tag: tagHeute(),
      n: U.n,
    }),
  };
})();
window.GGBLUETE = GGBLUETE;

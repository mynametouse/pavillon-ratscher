// ===================== echt-bauen „schau“: what one reads and presses while watching (GGSCHUI) =====================
// The bar at the bottom (step back, play, step on, speed, the time line by phases), the card of the step (what, how one sees that it is right,
// the usual mistake, safety, tools, material), the line that says who does what, names over the heads. Knows only the stage B
// (gg/gg_schau_kern.js) and what is handed in, so it stands on the workbench page as well as in the app:
//   baue(host, B, { name, ende(), selbst(), punkt([x, y, z], o) → o[0], o[1] in px of the host, o[2]: before the camera }) → { takt(dt), weg(), karte(on) }
import { GGSCHREIN as R } from './gg_schau_rein.js';
import { GGSCHBUCH as Q } from './gg_schau_buch.js';
export const GGSCHUI = (() => {
  const esc = t =>
    String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const IC = {
    zurueck: '<path d="M11 3 5.5 8 11 13M4 3v10"/>',
    vor: '<path d="M5 3l5.5 5L5 13M12 3v10"/>',
    spiel: '<path d="M4.5 2.8v10.4L13 8z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" stroke="none"/>',
    leute:
      '<circle cx="6" cy="5" r="2.2"/><path d="M2 13c0-2.6 1.7-4.2 4-4.2S10 10.4 10 13"/><path d="M10.2 3.1a2.1 2.1 0 0 1 0 3.9M11.5 9.1c1.6.5 2.5 1.9 2.5 3.9"/>',
    uhr: '<circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/>',
    warten:
      '<path d="M4.5 2.5h7M4.5 13.5h7M5.5 2.5c0 3 5 3.5 5 5.5s-5 2.5-5 5.5M10.5 2.5c0 3-5 3.5-5 5.5s5 2.5 5 5.5"/>',
    ok: '<path d="M3 8.5 6.5 12 13 4.5"/>',
    fehler: '<path d="M4 4l8 8M12 4l-8 8"/>',
    schutz: '<path d="M8 2l5 2v4c0 3.2-2.1 5.3-5 6-2.9-.7-5-2.8-5-6V4z"/>',
    zu: '<path d="M6 3l5 5-5 5"/>',
    auf: '<path d="M10 3 5 8l5 5"/>',
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    kamera: '<path d="M2 5h2.5L6 3.5h4L11.5 5H14v7.5H2z"/><circle cx="8" cy="8.5" r="2.3"/>',
    mond: '<path d="M12.8 9.6A5.4 5.4 0 0 1 6.4 3.2a5.4 5.4 0 1 0 6.4 6.4z"/>', // V53
    raffer: '<path d="M2.5 3.5v9L8 8zM8 3.5v9L13.5 8z" fill="currentColor" stroke="none"/>',
  };
  const ic = (n, s = 15) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
  // ---------------- natur-trupp: the row of small heads – as many as build along ----------------
  // drawn plainly after the figures: hair and clothes, no faces
  const HAUT = '#dcae8b',
    KURZ =
      'M7 9.300C6.500 5.600 8.900 3.900 12 3.900s5.500 1.700 5 5.400c-.8-1.900-2.300-2.800-5-2.800s-4.200.9-5 2.800z';
  const KOPF = [
    { hemd: '#33363c', haar: '#5b4433' },
    { hemd: '#a63c33', haar: '#33363c', muetze: true, bart: '#4b372a' },
    { hemd: '#5d4034', haar: '#7d4c33', lang: true },
    { hemd: '#54432f', haar: '#2f2a27' },
    { hemd: '#4175ad', haar: '#d3b072' },
    { hemd: '#2f3d37', haar: '#3b2b23', zopf: true },
  ];
  function kopfBild(w) {
    const k = KOPF[w] || KOPF[0];
    return (
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      (k.lang
        ? `<path fill="${k.haar}" d="M6.200 9.500C5.800 5.300 8.500 3.400 12 3.400s6.200 1.900 5.800 6.100c-.1 3 .6 5.600 1.300 7.600H4.900c.7-2 1.400-4.600 1.300-7.600z"/>`
        : '') +
      (k.zopf
        ? `<path fill="${k.haar}" d="M15.800 6.200c3.900.2 4.500 4.800 2.700 9.300-.8-2.200-1.400-4.600-3.500-6z"/>`
        : '') +
      `<path fill="${k.hemd}" d="M3.300 24.500c0-5.200 3.900-7.900 8.700-7.900s8.700 2.700 8.700 7.900z"/>` +
      `<path fill="${HAUT}" d="M10.200 13.500h3.600v3.300c0 1-.8 1.700-1.800 1.700s-1.800-.7-1.800-1.700z"/><circle cx="12" cy="9.700" r="4.800" fill="${HAUT}"/>` +
      (k.bart
        ? `<path fill="${k.bart}" d="M7.300 10.500c.2 3.700 2.100 5.300 4.700 5.300s4.500-1.600 4.700-5.300c-1.100 1.400-2.700 1.700-4.700 1.700s-3.600-.3-4.700-1.700z"/>`
        : '') +
      (k.muetze
        ? `<path fill="${k.haar}" d="M6.700 8.700C6.500 5 8.900 3 12 3s5.500 2 5.300 5.700z"/>`
        : `<path fill="${k.haar}" d="${KURZ}"/>`) +
      '</svg>'
    );
  }
  const ZU = ['', 'Allein', 'Zu zweit', 'Zu dritt', 'Zu viert', 'Zu fünft', 'Zu sechst'];
  // n of the six, in the order L in which they come; a click on the k-th: k people. V: what each number means, [{ lang: '12 Tage' }] – told in the
  // line under the row while one points at that head
  const koepfe = (n, L = [0, 1, 2, 3, 4, 5], V = null) =>
    `<div class="gg-koepfe" role="radiogroup" aria-label="Wie viele bauen mit?">` +
    L.map((w, k) => {
      const v = V && V[k];
      return `<button type="button" role="radio" data-trupp="${k + 1}" aria-checked="${k + 1 === n}" class="${k < n ? 'da' : ''}${k + 1 === n ? ' bis' : ''}" title="${ZU[k + 1]}: ${Q.namen(L.slice(0, k + 1))}${v ? ' – etwa ' + v.lang : ''}" aria-label="${ZU[k + 1]}${v ? ', etwa ' + v.lang : ''}">${kopfBild(w)}${v ? `<i>${ZU[k + 1]} etwa ${v.lang}</i>` : ''}</button>`;
    }).join('') +
    '</div>';
  const dauer = m =>
    m >= 90 ? 'etwa ' + String(Math.round(m / 30) / 2).replace('.', ',') + ' Std.' : 'etwa ' + m + ' Min.';
  const warten = h => (h >= 48 ? Math.round(h / 24) + ' Tage' : h >= 24 ? 'einen Tag' : h + ' Stunden') + ' warten';
  // a phone, upright or lying
  const klein = () => typeof matchMedia === 'function' && matchMedia('(max-width:700px),(max-height:500px)').matches;
  // the phases of a plan: [{ name, a, b }] steps a … b − 1
  function phasen(W) {
    const L = [];
    W.schritte.forEach((s, i) => {
      const v = L[L.length - 1];
      if (v && v.name === s.phase) v.b = i + 1;
      else L.push({ name: s.phase || 'Bau', a: i, b: i + 1 });
    });
    return L;
  }
  // t (natur-trupp): { min: minutes with this crew, wann: 'Do 10:45', rat: { art, text } | null }
  function karteHtml(s, i, n, t) {
    const F = [
        t
          ? `<span>${ic('uhr', 14)}${t.wann}</span>`
          : s.leute
            ? `<span>${ic('leute', 14)}${s.leute === 1 ? 'allein' : 'zu ' + ['', '', 'zweit', 'dritt', 'viert'][Math.min(4, s.leute)]}</span>`
            : '',
        s.minuten
          ? `<span title="angenommen">${t ? '' : ic('uhr', 14)}${dauer(t ? Math.max(5, Math.round(t.min / 5) * 5) : s.minuten)}</span>`
          : '',
        s.warten ? `<span>${ic('warten', 14)}dann ${warten(s.warten)}</span>` : '',
      ].join(''),
      note = (art, icon, kopf, text) =>
        text ? `<div class="gg-schau-note ${art}">${ic(icon, 15)}<div><b>${kopf}</b>${esc(text)}</div></div>` : '',
      liste = (kopf, L) => (L && L.length ? `<dt>${kopf}</dt><dd>${L.map(esc).join('<i> · </i>')}</dd>` : '');
    return (
      `<p class="gg-schau-was">${esc(s.was)}</p>` +
      (F ? `<div class="gg-schau-fakten">${F}</div>` : '') +
      (t && t.rat ? note('trupp', 'leute', t.kopf || 'So geht es', t.rat.text) : '') +
      note('ok', 'ok', 'Stimmt, wenn', s.achten) +
      note('fehler', 'fehler', 'Häufiger Fehler', s.fehler) +
      note('schutz', 'schutz', 'Sicherheit', s.sicher) +
      ((s.werkzeug && s.werkzeug.length) || (s.material && s.material.length)
        ? `<dl class="gg-schau-listen">${liste('Werkzeug', s.werkzeug)}${liste('Material', s.material)}</dl>`
        : '')
    );
  }
  function schlussHtml(W, satz) {
    // (planer „Ideen“: nobody built, so there are no hours and nothing to build along: grund/ideen/bau_schau.js)
    if (W.allein)
      return (
        `<p class="gg-schau-was">${W.schritte.length === 1 ? 'Ein Schritt' : W.schritte.length + ' Schritte'}, ${W.teile.length} ${W.teile.length === 1 ? 'Teil' : 'Teile'}. So steht es jetzt da.</p>` +
        '<div class="gg-schau-knoepfe"><button type="button" class="gg-btn" data-s="neu">Noch einmal</button><button type="button" class="gg-btn acc" data-s="ende">Zurück zum Garten</button></div>'
      );
    const min = W.schritte.reduce((a, s) => a + (s.minuten || 0) * (s.leute || 1), 0),
      tage = W.schritte.reduce((a, s) => a + (s.warten || 0), 0) / 24;
    return (
      `<p class="gg-schau-was">${satz ? `<b>${esc(satz)}</b><br>` : ''}${W.schritte.length} Schritte, ${W.teile.filter(T => !T.hilf).length} Teile${min && !satz ? `, rund ${Math.round(min / 60)} Arbeitsstunden zusammen` : ''}${tage >= 1 ? ` und ${Math.round(tage)} ${Math.round(tage) === 1 ? 'Tag' : 'Tage'} Wartezeit` : ''} (angenommen).</p>` +
      '<div class="gg-schau-knoepfe"><button type="button" class="gg-btn" data-s="neu">Noch einmal</button><button type="button" class="gg-btn acc" data-s="selbst">Selbst bauen</button><button type="button" class="gg-btn" data-s="ende">Zurück zum Plan</button></div>'
    );
  }
  function baue(host, B, o) {
    const W = B.W,
      N = B.N,
      PH = phasen(W),
      el = document.createElement('div');
    el.id = 'ggschau';
    el.innerHTML =
      '<div class="gg-schau-namen" aria-hidden="true"></div>' +
      '<div class="gg-schau-zeile" hidden role="status"></div>' +
      '<section class="gg-schau-karte" aria-label="Der Schritt"><header><div><span class="gg-mono" data-k="phase"></span><h3 data-k="titel"></h3></div>' +
      `<button type="button" class="gg-sq sm" data-s="karte" title="Karte einklappen" aria-label="Karte einklappen">${ic('zu', 13)}</button></header><div class="gg-schau-trupp"></div><div class="gg-schau-inhalt"></div></section>` +
      '<nav class="gg-schau-leiste" aria-label="Zuschauen"><div class="gg-schau-phasen" role="group" aria-label="Phasen">' +
      PH.map(
        (p, k) =>
          `<button type="button" data-ph="${k}" style="flex-grow:${p.b - p.a}" title="${esc(p.name)}: Schritt ${p.a + 1}${p.b - p.a > 1 ? ' bis ' + p.b : ''}"><i><b></b></i><span>${esc(p.name)}</span></button>`
      ).join('') +
      '</div><div class="gg-schau-tasten">' +
      `<button type="button" class="gg-sq" data-s="zurueck" title="Schritt zurück (←)" aria-label="Schritt zurück">${ic('zurueck')}</button>` +
      `<button type="button" class="gg-sq gross" data-s="spiel" title="Abspielen, Pause (Leertaste)" aria-label="Abspielen">${ic('spiel', 17)}</button>` +
      `<button type="button" class="gg-sq" data-s="vor" title="Schritt weiter (→)" aria-label="Schritt weiter">${ic('vor')}</button>` +
      (o.kette && o.kette.weiter
        ? '<button type="button" class="gg-chip" data-s="etappe">Nächste Etappe</button>'
        : '') + // v45-aufbau
      `<span class="gg-schau-nr"></span><span class="gg-schau-uhr" title="So weit wäre man dann (angenommen)" hidden></span>` +
      `<span class="gg-schau-tempo" role="group" aria-label="Tempo">${[1, 2, 4].map(k => `<button type="button" data-t="${k}" aria-pressed="${k === 1}">${k}×</button>`).join('')}</span>` +
      (o.abend
        ? `<button type="button" class="gg-chip" data-s="abend" aria-pressed="false" aria-label="Abend" title="Abend: nach Sonnenuntergang weiterbauen, die Baustrahler brennen">${ic('mond', 14)}<span>Abend</span></button>`
        : '') + // V53
      '<span class="gg-schau-luecke"></span>' +
      `<button type="button" class="gg-chip" data-s="kamera" aria-pressed="true" title="Die Kamera geht mit. Ziehen oder das Mausrad gibt dir den Blick, ein Klick hier gibt ihn zurück.">${ic('kamera', 14)}<span>Kamera folgt</span></button>` +
      (o.selbst
        ? '<button type="button" class="gg-btn acc" data-s="selbst" title="Zu Fuß selbst mitbauen, ab diesem Schritt">Selbst bauen</button>'
        : '') +
      '<button type="button" class="gg-btn" data-s="ende" title="Zurück zum Plan (Esc)">Beenden</button></div></nav>';
    host.appendChild(el);
    const q = s => el.querySelector(s),
      karte = q('.gg-schau-karte'),
      inhalt = q('.gg-schau-inhalt'),
      zeile = q('.gg-schau-zeile'),
      nr = q('.gg-schau-nr'),
      uhr = q('.gg-schau-uhr'),
      truppZ = q('.gg-schau-trupp'),
      ph = [...el.querySelectorAll('[data-ph]')],
      spielK = q('[data-s="spiel"]'),
      kamK = q('[data-s="kamera"]');
    const NAMEN = (o.punkt ? R.LEUTE : []).map((l, w) => {
      const e = document.createElement('span');
      e.className = 'w' + w;
      e.textContent = l.name;
      e.style.opacity = 0;
      q('.gg-schau-namen').appendChild(e);
      return { e, x: -1, y: -1, o: 0 };
    });
    // a phone: the card starts folded and lies across the top, the picture is free below it
    const KLEIN = klein(),
      HOCH = () => host.clientWidth <= 700;
    let offen = true;
    function karteAuf(an) {
      offen = an === undefined ? !offen : !!an;
      el.classList.toggle('schmal', !offen);
      const b = q('[data-s="karte"]');
      b.innerHTML = ic(offen ? 'zu' : 'auf', 13);
      b.title = offen ? 'Karte einklappen' : 'Karte zeigen';
      b.setAttribute('aria-label', b.title);
      if (B.folgt) B.kam = null;
    }
    // natur-trupp: who builds along, and what that means for this step. o.trupp: { zeile(), plan(), schritt(i), klick(t) } | nothing
    const TR = o.trupp || null;
    function trupp() {
      truppZ.innerHTML = TR ? TR.zeile() : '';
      uhrAlt = '';
      uhrStand();
    }
    let uhrAlt = '';
    function uhrStand() {
      const E = TR && !o.kette && TR.plan(); // (one film of many has no days of its own)
      if (!E) return;
      const z = E.uhr(B.i, B.D && !B.fertig ? B.tf / B.D.dauer : 0),
        t = `<b>Tag ${z.tag}</b> ${z.text}`;
      if (t === uhrAlt) return;
      uhrAlt = t;
      uhr.hidden = false;
      uhr.innerHTML = t;
    }
    // what changes with a step
    function schritt() {
      const s = W.schritte[B.i];
      q('[data-k="phase"]').textContent =
        (o.kette ? o.kette.kopf + ' · ' : '') + (s ? s.ober || s.phase : o.name || W.name || '');
      q('[data-k="titel"]').textContent = s ? s.titel : 'Fertig';
      inhalt.innerHTML = s ? karteHtml(s, B.i, N, TR && TR.schritt(B.i)) : schlussHtml(W, TR && TR.plan().satz);
      inhalt.scrollTop = 0;
      nr.innerHTML = s ? `<i>Schritt </i><b>${B.i + 1}</b> von ${N}` : '<b>Fertig</b>';
      // at the end the card has the numbers and what one can do next
      if (KLEIN && !s && !offen) karteAuf(true);
      q('[data-s="zurueck"]').disabled = B.i === 0 && B.tf < 0.01;
      q('[data-s="vor"]').disabled = B.i >= N;
      ph.forEach((e, k) => {
        e.classList.toggle('on', B.i >= PH[k].a && B.i < PH[k].b);
        e.classList.toggle('da', B.i >= PH[k].b);
      });
      balken();
      uhrStand();
    }
    function knoepfe() {
      spielK.innerHTML = ic(B.laeuft ? 'pause' : 'spiel', 17);
      spielK.setAttribute('aria-label', B.laeuft ? 'Pause' : 'Abspielen');
      kamK.setAttribute('aria-pressed', B.folgt ? 'true' : 'false');
      for (const b of el.querySelectorAll('[data-t]'))
        b.setAttribute('aria-pressed', +b.dataset.t === B.tempoK ? 'true' : 'false');
      if (o.abend) q('[data-s="abend"]').setAttribute('aria-pressed', o.abend.an() ? 'true' : 'false'); // V53
    }
    let balkenAlt = '';
    function balken() {
      const k = PH.findIndex(p => B.i >= p.a && B.i < p.b),
        v = k < 0 ? 100 : ((B.i - PH[k].a + (B.D ? B.tf / B.D.dauer : 0)) / (PH[k].b - PH[k].a)) * 100,
        t = k + ':' + v.toFixed(1);
      if (t === balkenAlt) return;
      balkenAlt = t;
      ph.forEach(
        (e, j) => (e.querySelector('b').style.width = (k < 0 || j < k ? 100 : j === k ? v : 0).toFixed(1) + '%')
      );
    }
    let zAlt = null,
      zRaff = -1;
    function text() {
      const x = B.S.text,
        r = B.D && B.laeuft && !B.D.warten ? Q.raffer(B.D, B.tn) * B.tempoK : 1,
        k = r > 2.4 ? Math.round(r) : 0;
      if (x === zAlt && k === zRaff) return;
      zAlt = x;
      zRaff = k;
      zeile.hidden = !x;
      if (x)
        zeile.innerHTML =
          (k ? `<em title="Zeitraffer">${ic('raffer', 13)}${k}×</em>` : '') +
          `<span>${esc(x.t)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}`;
    }
    // the names over the heads, quiet: only while there is something to see of the people
    const _k = [0, 0, 0],
      _p = [0, 0, 0];
    // natur-trupp: two heads close together in the picture – the name of the one behind goes up a line instead of lying on the nearer one's
    const ORD = [];
    function stapeln() {
      ORD.sort((a, b) => a.q - b.q);
      for (let i = 0; i < ORD.length; i++) {
        const n = ORD[i];
        let y = n.y0;
        for (let k = 0; k < i; k++)
          for (let j = 0; j < i; j++) {
            const m = ORD[j];
            if (Math.abs(n.x - m.x) < (n.b + m.b) / 2 + 3 && Math.abs(y - m.ys) < 21) y = m.ys - 21;
          }
        n.ys = y;
        n.hub += (n.y0 - y - n.hub) * 0.35;
      }
    }
    function namen() {
      if (!o.punkt) return;
      const w = host.clientWidth,
        h = host.clientHeight;
      ORD.length = 0;
      NAMEN.forEach((n, i) => {
        o.punkt(B.kopf(i, _k), _p);
        const da =
            _p[2] > 0 &&
            _p[2] < 26 &&
            _p[0] > 10 &&
            _p[0] < w - 10 &&
            _p[1] > 10 &&
            _p[1] < h - 90 &&
            !!B.LEUTE[i] &&
            B.LEUTE[i].sichtbar,
          s = da ? (_p[2] > 18 ? 0.55 : 0.9) : 0;
        if (n.o !== s) n.e.style.opacity = n.o = s;
        n.da = da;
        if (!da) return;
        n.x = Math.round(_p[0]);
        n.y0 = Math.round(_p[1]);
        n.q = _p[2];
        n.b ||= n.e.offsetWidth;
        n.hub ||= 0;
        ORD.push(n);
      });
      stapeln();
      for (const n of ORD) {
        const y = Math.round(n.y0 - n.hub);
        if (n.x1 === n.x && n.y1 === y) continue;
        n.x1 = n.x;
        n.y1 = y;
        n.e.style.transform = `translate(${n.x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (TR && TR.klick(b)) return void b.blur();
      const s = b.dataset.s;
      if (b.dataset.ph !== undefined) {
        // the place on the bar is the step
        const p = PH[+b.dataset.ph],
          r = b.getBoundingClientRect(),
          k = e.detail > 0 ? Math.floor(((e.clientX - r.left) / Math.max(1, r.width)) * (p.b - p.a)) : 0;
        B.zu(Math.min(p.b - 1, p.a + Math.max(0, k)));
      } else if (b.dataset.t) B.tempo(+b.dataset.t);
      else if (s === 'spiel') B.spiel();
      else if (s === 'vor') B.vor();
      else if (s === 'etappe') o.kette.weiter();
      else if (s === 'zurueck') B.zurueck();
      else if (s === 'neu') {
        B.zu(0);
        B.spiel(true);
      } else if (s === 'karte') karteAuf();
      else if (s === 'kamera') B.folge();
      else if (s === 'abend') {
        o.abend.um();
        knoepfe();
      } else if (s === 'selbst') o.selbst && o.selbst();
      else if (s === 'ende') o.ende && o.ende();
      if (e.detail > 0 && document.activeElement === b) b.blur();
    });
    // what happens here does not turn or zoom the picture behind
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      for (const t of [karte, q('.gg-schau-leiste')])
        t.addEventListener(k, e => e.stopPropagation(), { passive: true });
    B.bei(was => {
      if (was === 'leute') trupp();
      if (was === 'schritt' || was === 'leute') schritt();
      knoepfe();
    });
    if (KLEIN) {
      // (planer „Ideen“: its card is two lines, and why this comes now is what one wants to know)
      if (!W.allein) karteAuf(false);
      // the whole head of the card folds it: a finger needs more than the small button
      q('.gg-schau-karte header').addEventListener('click', e => {
        if (!e.target.closest('button')) karteAuf();
      });
    }
    trupp();
    schritt();
    knoepfe();
    let t = 0;
    return {
      el,
      karte: karteAuf,
      takt(dt) {
        namen();
        t += dt;
        if (t < 0.1) return;
        t = 0;
        text();
        balken();
        uhrStand();
      },
      trupp() {
        trupp();
        schritt();
      },
      // what the panels cover of the picture (px), for the camera
      rand() {
        const l = q('.gg-schau-leiste').offsetHeight;
        if (HOCH()) return { l: 0, r: 0, t: karte.offsetHeight + 16, b: l + 52 };
        return { l: 0, r: offen ? karte.offsetWidth + 24 : 0, t: 0, b: l + 60 };
      },
      weg() {
        el.remove();
      },
    };
  }
  return { baue, karteHtml, schlussHtml, phasen, ic, esc, klein, koepfe, ZU };
})();
if (typeof window !== 'undefined') window.GGSCHUI = GGSCHUI;

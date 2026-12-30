// ===================== natur-last 6: „Härtetest“ – the chosen building under snow and in the storm (GGLAST) =====================
// Falko, 22.12.2026: „Schnee und Sturm – Deine Bauten im Härtetest: wo es sich biegt und was es verstärkt“. A button in the properties of a planned
// building; then a film of half a minute: the sky closes, snow grows on the roof to the height the place asks for, one looks into the timber (it
// bends, larger than life, from calm to critical), the snow blows off, three gusts, each harder. It ends with a verdict: what it still has in
// reserve – or where it is weak, and what cures that for how much: one click, and it is tested again, before and after in one line. The building
// is never left broken: what lets go in the gust stands again when the wind drops.
// The numbers: gbau/gb_last.js, the remedies: gbau/gb_last_hilf.js, the picture: gg/gg_last_3d.js. Nothing runs before the button is pressed; at the
// end the weather, the view and what was chosen are as they were. GGLAST.start(id) · .ende() · .zu(seconds) · .stand() (tests)
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { toast, audio } from '../audio/audio.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { MOTION } from '../render/render.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GPLAN } from '../gplan/gplan.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBLAST } from '../gbau/gb_last.js';
import { GBLASTHILF as H } from '../gbau/gb_last_hilf.js';
import { GBLASTFREI } from '../gbau/gb_last_frei.js';
import { GGLASTREIN as R0 } from './gg_last_rein.js';
import { GGLAST3D } from './gg_last_3d.js';
export const GGLAST = (() => {
  const esc = t =>
    String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = GBLAST.de,
    klemm = R0.klemm;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };
  const S = {
    an: false,
    id: 0,
    L: null,
    R: null,
    B: null, // the stand-ins (gg_last_3d.js)
    t: 0,
    art: 'ganz',
    ph: '',
    pause: false,
    los: 0,
    ton: { ph: '', n: 0, los: false },
    wx: undefined, // the weather that was tried out before (null: none)
    sonne: false, // the sun's map was on
    vor: null, // the view before
    kam: null,
    hand: false, // the picture was turned by hand
    vorher: null, // what the building was before a strengthening: { R, name }
    neu: [], // the timbers it did not have then
    eigen: false, // the plan changes by our own click
    ui: null,
    off: null,
    aus: [],
    n: 0,
  };
  const live = id => GB3D.LIVE.get(id) || null;
  const pruefe = id => {
    const L = live(id);
    if (!L) return null;
    return L.it.typ === 'frei' ? eigen(L) : safe(() => GBLAST.von(L.B), null);
  };
  // a building of one's own from the kit: the kit's own answer (gg/gg_frei.js has it a moment after it was first asked), read for the film
  const EIGEN = new WeakMap();
  function eigen(L) {
    const E = window.GGFREI ? safe(() => window.GGFREI.ergebnis(L.it.id), null) : null;
    if (!E) return null;
    if (!EIGEN.has(E)) EIGEN.set(E, { B: L.B, R: safe(() => GBLASTFREI.aus(L.B, E), null) });
    const M = EIGEN.get(E);
    return M.B === L.B ? M.R : null;
  }
  // ---------------------------------------------------------------- weather ----------------------------------------------------------------
  // a winter storm of its own (a weather to try, wetter/wx_data.js, while the film runs): snow driven flat, the way the test blows
  function schneesturm() {
    const T = safe(() => window.WETTER.data.PRESETS, null);
    if (!T || !S.B) return 'sturm';
    const d = S.R.form.wind ? S.R.form.wind.d : [1, 0],
      a = S.B.wo([0, 0, 0]),
      b = S.B.wo([d[0], d[1], 0]),
      von = (Math.atan2(a[0] - b[0], a[1] - b[1]) * 180) / Math.PI;
    T.haertetest = {
      WC: 73,
      C: 100,
      P: 0.8,
      SN: 1.3,
      V: 3200,
      W: 62,
      G: 98,
      D: (Math.round(von) + 360) % 360,
      T: -2,
      SD: 0.08,
    };
    return 'haertetest';
  }
  // the ground whitens with the roof, and the flakes and the trees feel the same gusts (both eased by the weather: too slowly for a film)
  function boden(weiss, v) {
    const W = window.WETTER;
    if (!W || !W.S) return;
    if (weiss > 0) W.S.snowC = Math.max(W.S.snowC || 0, 0.97 * weiss);
    if (v > 0 && W.fall && W.fall.S) W.fall.S.gustK = W.fall.S.gustTo = klemm((v - 0.55) / 0.45, 0, 1);
  }
  function wetter(name) {
    const W = window.WETTER;
    if (!W || !W.preset) return;
    safe(() => {
      if (S.wx === undefined) S.wx = W.state().preset || null;
      W.preset(name === undefined ? S.wx : name);
    });
    if (name === undefined) S.wx = undefined;
  }
  // ---------------------------------------------------------------- the panel ----------------------------------------------------------------
  const IC = {
    x: '<path d="M4 4l8 8M12 4l-8 8"/>',
    spiel: '<path d="M4.5 2.8v10.4L13 8z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" stroke="none"/>',
    neu: '<path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v2.8h-2.8"/>',
  };
  const ic = (n, s = 14) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
  const PH = [
    ['schnee', 'Schnee'],
    ['holz', 'Im Holz'],
    ['sturm', 'Sturm'],
    ['ergebnis', 'Ergebnis'],
  ];
  function panel() {
    const el = document.createElement('div');
    el.id = 'gglast';
    el.innerHTML =
      '<div class="gg-last-marken" aria-hidden="true"></div>' +
      '<section class="gg-last-karte" aria-label="Härtetest"><header><div><span class="gg-mono">Härtetest</span><h3></h3></div>' +
      `<button type="button" class="gg-sq sm" data-l="pause" title="Anhalten (Leertaste)" aria-label="Anhalten">${ic('pause', 13)}</button>` +
      `<button type="button" class="gg-sq sm" data-l="zu" title="Beenden (Esc)" aria-label="Beenden">${ic('x', 13)}</button></header>` +
      `<nav class="gg-last-weg" aria-label="Abschnitte">${PH.map(([k, n]) => `<button type="button" data-l="ph" data-ph="${k}"><i><b></b></i><span>${n}</span></button>`).join('')}</nav>` +
      '<div class="gg-last-inhalt" role="status"></div></section>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-l]');
      if (b) klick(b);
    });
    for (const k of ['pointerdown', 'wheel', 'dblclick'])
      el.querySelector('.gg-last-karte').addEventListener(k, e => e.stopPropagation(), { passive: true });
    return {
      el,
      karte: el.querySelector('.gg-last-karte'),
      inhalt: el.querySelector('.gg-last-inhalt'),
      marken: el.querySelector('.gg-last-marken'),
      wege: [...el.querySelectorAll('[data-ph]')],
      stand: '',
      M: [],
    };
  }
  function klick(b) {
    const k = b.dataset.l;
    if (k === 'zu') return void ende();
    if (k === 'pause') return void pause();
    if (k === 'ph') {
      S.pause = false;
      return void zu(R0.beginn(b.dataset.ph, S.art) + 0.01);
    }
    if (k === 'neu') {
      S.vorher = null;
      S.art = 'ganz';
      S.pause = false;
      return void zu(0);
    }
    if (k === 'nimm' || k === 'oder' || k === 'alles') {
      const PL = S.PL;
      if (!PL) return;
      if (k === 'alles') nimm(PL.patch, H.reihe(PL.L), PL.eur);
      else {
        const e = PL.L[+b.dataset.i];
        if (e) k === 'nimm' ? nimm(e.patch, e.name, e.eur) : nimm(e.oder.patch, e.oder.name, e.oder.eur);
      }
    }
  }
  function pause() {
    S.pause = !S.pause;
    if (S.ui) {
      const b = S.ui.el.querySelector('[data-l="pause"]');
      b.innerHTML = ic(S.pause ? 'spiel' : 'pause', 13);
      b.title = S.pause ? 'Weiter (Leertaste)' : 'Anhalten (Leertaste)';
      b.setAttribute('aria-label', S.pause ? 'Weiter' : 'Anhalten');
    }
  }
  // a strengthening taken over: into the plan (one step of „Rückgängig“ each), then the test again
  function nimm(patch, name, eur) {
    const it = GBAU.state.items.find(q => q.id === S.id || q.id === patch.id);
    if (!it) return false;
    if (S.an) S.vorher = { R: S.R, name, eur };
    S.eigen = true;
    const id = it.id;
    try {
      for (const [k, v] of Object.entries(patch))
        if (k === 'stark') GBAU.setOpt(id, 'stark', Object.assign({}, it.o.stark || {}, v));
        else if (k !== 'id') GBAU.setOpt(id, k, v);
    } finally {
      S.eigen = false;
    }
    if (S.an) {
      const L = live(id);
      if (!L) return void ende();
      abbau();
      S.art = 'kurz';
      S.pause = false;
      if (!aufbau(L)) return void ende();
      zu(0);
    }
    KERN.emit('gbau:verstaerkt', { id, name, eur });
    return true;
  }
  // ---------------------------------------------------------------- what is said ----------------------------------------------------------------
  const zeile = (gross, klein, text) =>
    `<p class="gg-last-zahl"><b>${gross}</b><span>${klein}</span></p>${text ? `<p class="gg-last-text">${text}</p>` : ''}`;
  const SKALA =
    '<div class="gg-last-skala" aria-hidden="true"><i></i><span>ruhig</span><span>am Limit</span><span>zu viel</span></div>';
  const kg = kN => Math.round((kN * 1000) / 9.81);
  const rund = v => (v >= 1000 ? de(v / 1000, 1) + ' t' : Math.round(v / 10) * 10 + ' kg');
  function sage(st, s, v) {
    const R = S.R,
      U = S.ui,
      L = R.last;
    let h = '',
      key = st.ph;
    if (st.ph === 'schnee') {
      const c = Math.round(L.hoch * s * 100);
      key += c;
      h = zeile(
        c + ' cm',
        `gesetzter Schnee auf ${R.frei ? 'dem Bau' : L.offen ? 'den Balken' : 'dem Dach'}`,
        S.vorher
          ? `Neu eingebaut: ${esc(S.vorher.name)}.`
          : `Das sind ${Math.round(kg(L.s * s))} kg auf jeden m², ${L.offen || R.frei ? 'zusammen' : 'auf dem ganzen Dach'} ${rund(kg(L.gesamt * s))}${s > 0.97 ? ', ' + H.vergleich(L.gesamt) : ''}.`
      );
    } else if (st.ph === 'holz') {
      const f = S.B.U,
        m = R.frei ? R.teile[0] : null,
        e = R.teile.filter(q => !q.menschen && q.w > 0.0004).sort((a, b) => b.w - a.w)[0],
        sch = R.ganz.find(q => q.id === 'schub');
      h = m
        ? zeile(
            GBLAST.pro(m.eta),
            m.stufe > 1 ? 'das ist zu viel' : 'hat das Holz höchstens zu tragen',
            `Am meisten: ${esc(m.name)}. ${m.stufe > 1 ? esc(m.text) : 'Gerechnet mit Menschen, Schnee und Sturm zugleich.'}`
          )
        : (sch && sch.stufe) || (e && e.w >= 0.0012) || f.zuviel
          ? zeile(
              f.zuviel ? 'gibt nach' : f.f > 1 ? de(f.f, 0) + '-fach' : 'in echt',
              f.zuviel
                ? 'so weit käme es nicht, vorher bricht etwas'
                : f.f > 1
                  ? 'überhöht: so biegt sich das Holz'
                  : 'so weit biegt sich das Holz',
              sch && sch.stufe
                ? `Die ${sch.offen ? 'Balken auf den Pfosten' : 'Wände'} weichen ${Math.round(sch.w * 1000)} mm aus, der First sackt nach.`
                : `Am meisten: ${esc(e.name)}, in Wirklichkeit ${Math.round(e.w * 1000)} mm auf ${de(e.l, 1)} m.`
            )
          : zeile(
              'kaum',
              'etwas biegt sich',
              `Selbst ${de(f.f, 0)}-fach überhöht sieht man fast nichts: Das Holz trägt den Schnee leicht.`
            );
      h += SKALA;
    } else if (st.ph === 'sturm') {
      const k = Math.round((L.boe * v) / 2) * 2,
        ha = R.ganz.find(q => q.id === 'halt'),
        qu = R.ganz.filter(q => q.id.startsWith('steif') && q.stufe > 1).sort((a, b) => b.eta - a.eta)[0],
        los = S.los > 0.12;
      key += k + (los ? 'l' : '');
      h = zeile(
        k + ' km/h',
        v > 0.93 ? 'die stärkste Böe' : 'Wind',
        los
          ? `<b class="gg-last-rot">${{ kippen: 'Er kippt!', abheben: 'Er hebt ab!', rutschen: 'Er rutscht von den Steinen!' }[ha.wie]}</b> Nichts hält ihn am Boden.`
          : qu && v > 0.7
            ? `<b class="gg-last-rot">Er wackelt.</b> ${esc(qu.text || H.warum(qu, R) + '.')}`
            : ha && ha.anker
              ? `${ha.anker} Anker ziehen am Boden, der Bau zerrt und bleibt.`
              : ha && ha.kraft
                ? `Er drückt mit ${rund(kg(ha.kraft * v * v))} gegen den Bau und zieht mit ${rund(kg(ha.sog * v * v))} am Dach.`
                : R.stufe > 1
                  ? 'Er zerrt am Bau.'
                  : 'Er zerrt am Bau, und der steht.'
      );
    } else {
      key += (S.PL ? S.PL.eur : '') + '|' + S.n + (S.vorher ? 'v' : '');
      if (U.stand !== key) h = ergebnis();
    }
    if (U.stand === key) return;
    U.stand = key;
    U.inhalt.innerHTML = h;
    U.karte.classList.toggle('voll', st.ph === 'ergebnis');
  }
  const eur = v =>
    v >= 1 ? '+' + String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '\u202f') + '\u00a0€' : 'kostet nichts';
  // two bars, snow and storm: how much it holds; the line in the middle is what the place asks for, the thin bar what it held before
  function messlatten(R, vor) {
    const zeile = (name, r, soll, ein, alt) => {
      if (!(r > 0)) return '';
      const w = v => Math.round(klemm(v / 2, 0.02, 1) * 1000) / 10,
        k = r >= 1.11 ? 'gut' : r >= 1 ? 'knapp' : 'nein';
      return (
        `<div class="${k}"><span>${name}</span><i><b style="width:${w(r)}%"></b>${alt > 0 ? `<s style="width:${w(alt)}%"></s>` : ''}<em></em></i>` +
        `<strong>${r > 2 ? 'über ' + de(2 * soll, 0) : 'bis ' + (ein === 'cm' ? de(r * soll, 0) : H.kmh(r * soll))} ${ein}</strong></div>`
      );
    };
    const a = R.reserve,
      b = vor ? vor.reserve : {},
      cm = R.last.hoch * 100,
      T =
        zeile('Schnee', a.schnee, cm, 'cm', b.schnee) +
        zeile('Sturm', a.boe ? a.boe / R.last.boe : 0, R.last.boe, 'km/h', b.boe ? b.boe / R.last.boe : 0);
    return T
      ? `<div class="gg-last-latten">${T}<p><em></em>so viel verlangt der Ort: ${de(cm, 0)} cm, ${H.kmh(R.last.boe)} km/h</p></div>`
      : '';
  }
  // a building from the kit: its own findings with what helps, and where the kit mends them by itself
  function urteilEigen(R) {
    const L = R.alle.filter(e => e.stufe > 1),
      m = R.teile[0],
      cm = Math.round(R.last.hoch * 100);
    return L.length
      ? {
          gut: false,
          t: L.length > 1 ? `Hält nicht: ${L.length} schwache Stellen.` : 'Hält nicht: eine schwache Stelle.',
          s:
            [
              ...new Set(
                L.slice(0, 3)
                  .map(e => e.text)
                  .filter(Boolean)
              ),
            ].join(' ') + ' Im Baukasten setzt „Reparieren“ ein, was fehlt.',
        }
      : {
          gut: true,
          t: R.stufe ? 'Hält, aber knapp.' : 'Hält.',
          s: `${cm ? cm + ' cm Schnee und ' : ''}Böen von ${H.kmh(R.last.boe)} km/h steckt der Bau weg, auch mit Leuten darauf. Am meisten zu tragen hat: ${m.name}, zu ${GBLAST.pro(m.eta)} ausgelastet.`,
        };
  }
  function ergebnis() {
    const R = S.R,
      u = R.frei ? urteilEigen(R) : H.urteil(R),
      PL = S.PL || null;
    let h = `<p class="gg-last-urteil ${u.gut ? (R.stufe ? 'knapp' : 'gut') : 'nein'}">${esc(u.t)}</p><p class="gg-last-text">${esc(u.s)}</p>${messlatten(R, S.vorher && S.vorher.R)}`;
    if (S.vorher) {
      const t = r =>
        [H.schneeBis(r) && H.schneeBis(r) + ' Schnee', r.reserve.boe && H.kmh(r.reserve.boe) + ' km/h']
          .filter(Boolean)
          .join(' und ');
      h += `<p class="gg-last-vn"><b>Vorher</b> ${t(S.vorher.R)}. <b>Jetzt</b> ${t(R)}. <span>${esc(S.vorher.name)}, ${eur(S.vorher.eur)}</span></p>`;
    }
    // the one click first: it must be seen without scrolling
    const alle = PL && PL.L.length > 1;
    if (alle)
      h += `<div class="gg-last-knoepfe"><button type="button" class="gg-btn acc" data-l="alles">Alles verstärken ${eur(PL.eur)}</button><span>oder einzeln:</span></div>`;
    if (PL && PL.L.length) {
      h += '<ul class="gg-last-hilf">';
      PL.L.forEach((e, i) => {
        h +=
          `<li class="${e.stufe > 1 ? 'nein' : 'knapp'}"><p>${esc(e.warum)}.</p><div><button type="button" class="gg-btn sm${alle ? '' : ' acc'}" data-l="nimm" data-i="${i}" title="${esc(e.aufwand)}"><b>${esc(e.name)}</b><span>${eur(e.eur)}</span></button>` +
          (e.oder
            ? `<button type="button" class="gg-last-oder" data-l="oder" data-i="${i}" title="${esc(e.oder.aufwand)}">oder ${esc(e.oder.name)}, ${eur(e.oder.eur)}</button>`
            : '') +
          `</div><small>${esc(e.aufwand)}</small></li>`;
      });
      h += '</ul>';
    }
    // what nothing here cures is said, not left out
    if (PL && PL.rest.length)
      h += `<p class="gg-last-text">${PL.L.length ? 'Danach bleibt' : 'Es bleibt'}: ${esc(PL.rest.map(e => e.name).join(', '))}. Dagegen hilft nur, kleiner zu bauen oder dickere Hölzer vom Zimmermann bemessen zu lassen.</p>`;
    h += `<div class="gg-last-knoepfe"><button type="button" class="gg-btn" data-l="neu">${ic('neu')}Noch einmal</button><button type="button" class="gg-btn" data-l="zu">Fertig</button></div>`;
    h += rechnung(R);
    for (const t of safe(() => H.hinweise(R.B, R, umfeld()), [])) h += `<p class="gg-last-neben">${esc(t)}</p>`;
    h +=
      '<p class="gg-last-klein">Eine Vorbemessung mit den Lasten für Ratscher, kein Standsicherheitsnachweis. Bevor ihr baut, schaut ein Zimmermann oder Statiker darüber.</p>';
    return h;
  }
  // the sums behind it, folded away: the loads, then timber by timber what it bears – for the carpenter who looks it over
  function rechnung(R) {
    const L = R.last,
      O = GBLAST.ORT;
    return (
      '<details class="gg-last-rech"><summary>So ist gerechnet</summary>' +
      (R.frei
        ? `<p>Der Baukasten rechnet den ganzen Bau als Rahmen im Raum, mit Eigengewicht, Menschen, Schnee (${de(L.s, 2)} kN/m²) und Böen (${de(L.qp, 2)} kN/m²) zugleich. Nadelholz C24.</p>`
        : `<p>Schneelastzone ${O.zone}, gerechnet für ${O.A} m Höhe (der Garten liegt auf ${O.hoehe} m): ${de(L.sk, 2)} kN/m² am Boden, ${de(L.s, 2)} auf dem Dach${L.sprung ? ', mit dem Schnee, der vom Haus herüberweht' : ''}. Windzone ${O.wind}, Böe ${de(L.qp, 2)} kN/m². Dach ${de(L.g, 2)} kN/m². Nadelholz C24, Sicherheiten 1,35 und 1,5.</p>`) +
      R.alle
        // (of a building from the kit: the worst of each kind)
        .filter((e, i, A) => e.rechnung && e.rechnung.length && (!R.frei || A.findIndex(q => q.name === e.name) === i))
        .map(
          e =>
            `<h4 class="${['gut', 'knapp', 'nein'][e.stufe]}"><span>${esc(e.name)}</span><b>${GBLAST.pro(e.eta)}</b></h4><ul>${e.rechnung.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`
        )
        .join('') +
      '</details>'
    );
  }
  // the tall trees round the building that could reach it: [{ name, h, d }], the most dangerous first (a tree of the site: [x, y, crown, height, kind])
  const BAUM = { willow: 'Die Weide', cherry: 'Der Kirschbaum', apple: 'Der Apfelbaum', alder: 'Die Erle' };
  function umfeld() {
    const it = S.L.it,
      out = [];
    for (const t of safe(() => GPLAN.site().trees, []) || []) {
      const h = Number.isFinite(t[3]) ? t[3] : 0,
        d = Math.hypot(t[0] - it.x, t[1] - it.y) - Math.max(S.L.B.o.w, S.L.B.o.d) / 2;
      if (h > 7 && d < h) out.push({ h, d: Math.max(1, d), name: BAUM[t[4]] || 'Der Baum' });
    }
    return out.sort((a, b) => b.h - b.d - (a.h - a.d));
  }
  // ---------------------------------------------------------------- the marks at the timbers ----------------------------------------------------------------
  const _v = new THREE.Vector3(),
    NEU = {
      Firstpfette: 'Firstbalken',
      Windanker: 'Windanker',
      'Kopfband quer': 'Kopfbänder',
      Diagonalbrett: 'Bretter von Ecke zu Ecke',
      Sparren: 'Stärkere Sparren',
      Pfette: 'Stärkerer Balken',
      Pfosten: 'Pfosten',
      Sturz: 'Sturz',
      Bodenbalken: 'Bodenbalken',
      Lagerholz: 'Lagerhölzer',
    };
  // in the timber: what is weak and what bends visibly; when nothing does, the one that has most to bear
  const gebogen = R => {
    const L = R.alle.filter(e => !e.wind && !e.menschen && e.id !== 'pfosten'),
      E = L.filter(e => e.stufe || e.w >= 0.002 || (R.frei && e === R.teile[0]));
    return (E.length ? E : L).slice(0, E.length ? 3 : 1);
  };
  // in the storm: what gives way; when nothing does, how it stands on the ground
  const stuermisch = R => {
    const L = R.alle.filter(e => e.wind),
      E = L.filter(e => e.stufe);
    return (E.length ? E : L.filter(e => e.id === 'halt')).slice(0, 2);
  };
  function marken(st) {
    const U = S.ui,
      R = S.R,
      wind = st.ph === 'sturm',
      frisch =
        st.ph === 'schnee'
          ? S.neu.filter(e => NEU[e.bt]).map(e => ({ id: 'neu-' + e.bt, name: NEU[e.bt], wo: e.wo, neu: true }))
          : null,
      E = frisch
        ? frisch.slice(0, 4)
        : st.ph === 'holz'
          ? gebogen(R)
          : wind
            ? stuermisch(R)
            : st.ph === 'ergebnis'
              ? R.alle.filter(e => e.stufe > 1).slice(0, 3)
              : [],
      key = st.ph + E.map(e => e.id).join();
    if (U.mk !== key) {
      U.mk = key;
      U.marken.innerHTML = E.map(e =>
        e.neu
          ? `<span class="neu"><b>${esc(e.name)}</b>neu</span>`
          : `<span class="${['gut', 'knapp', 'nein'][e.stufe]}"><b>${esc(e.name)}</b>${st.ph === 'holz' ? esc(H.kurz(e)) : e.stufe > 1 ? esc(H.kurz(e)) : 'hält'}</span>`
      ).join('');
      U.M = [...U.marken.children];
    }
    const W = stage.clientWidth,
      Hh = stage.clientHeight,
      T = [];
    E.forEach((e, i) => {
      const q = S.B.wo(e.wo);
      _v.set(q[0], q[2], -q[1]).project(cam);
      T.push({ i, x: ((_v.x + 1) / 2) * W, y: ((1 - _v.y) / 2) * Hh, da: _v.z < 1 });
    });
    // one above the other where they would lie on each other
    T.sort((a, b) => a.y - b.y);
    for (let k = 1; k < T.length; k++)
      for (let j = 0; j < k; j++) if (Math.abs(T[k].x - T[j].x) < 190 && T[k].y < T[j].y + 34) T[k].y = T[j].y + 34;
    for (const q of T) {
      const m = U.M[q.i];
      if (!m) continue;
      m.style.transform = `translate(${Math.round(q.x)}px,${Math.round(q.y)}px)`;
      m.style.opacity = q.da && st.t > 0.35 ? 1 : 0;
    }
  }
  // ---------------------------------------------------------------- what one hears ----------------------------------------------------------------
  // the gusts, louder and higher the harder they blow; timber that gives way creaks; a thud when the building lets go and when it stands again
  const WIND = 'haertetest';
  function ton(st, v, los) {
    const it = S.L.it,
      T = S.ton;
    if (st.ph !== T.ph) Object.assign(T, { ph: st.ph, n: 0 });
    if (!audio.ready()) return;
    if (st.ph === 'sturm') {
      if (!audio.hasLoop(WIND)) audio.loopAt(WIND, 'amb_wind', it.x, it.y, { vol: 0, ref: 30 });
      audio.loopVol(WIND, 1.6 * v * v);
      audio.loopRate(WIND, 0.72 + 0.6 * v);
      audio.moveLoop(WIND, it.x, it.y);
      if (los > 0.2 !== T.los) {
        T.los = los > 0.2;
        audio.at('wedge_hit', it.x, it.y, { vol: T.los ? 0.55 : 0.35, rate: 0.5, ref: 14 });
      }
    } else if (audio.hasLoop(WIND)) audio.stopLoop(WIND, 1.2);
    if (st.ph === 'holz' && S.R.alle.some(e => e.stufe > 1 && !e.wind))
      for (const [k, t] of [1.1, 3.4].entries())
        if (T.n === k && st.t > t) {
          T.n++;
          audio.at('tree_crack', it.x, it.y, { vol: 0.3, rate: 0.62 + 0.1 * k, ref: 16 });
        }
  }
  // ---------------------------------------------------------------- start, end ----------------------------------------------------------------
  function aufbau(L) {
    const R = pruefe(L.it.id);
    if (!R) return false;
    S.L = L;
    S.R = R;
    S.PL = null;
    const alt = S.vorher && S.art === 'kurz' ? S.vorher.R.B : null;
    S.B = GGLAST3D.buehne(L, R, alt);
    S.neu = alt ? safe(() => R0.neues(R.B, alt), []) : [];
    S.n++;
    S.los = 0;
    if (S.ui) {
      S.ui.stand = S.ui.mk = '';
      S.ui.el.querySelector('h3').textContent = L.B.facts.name;
    }
    // the remedies are tried out while the snow falls, a little per picture, not when the button is pressed
    const n = S.n,
      it = GBAU.state.items.find(q => q.id === S.id);
    if (it)
      H.nebenher(it.typ, it.o, PL => {
        if (S.an && S.n === n) S.PL = PL;
      });
    return true;
  }
  function abbau() {
    if (S.B) safe(() => S.B.weg());
    S.B = null;
  }
  const blick = () => ({
    mode: P.mode,
    tgt: P.tgt.slice(),
    r: P.r,
    az: P.az,
    el: P.el,
    x: P.x,
    y: P.y,
    feet: P.feet,
    yaw: P.yaw,
    pitch: P.pitch,
  });
  function start(id, o = {}) {
    if (S.an) ende({ still: true });
    const L = live(id);
    if (!L || !pruefe(id)) {
      toast('Für dieses Teil gibt es keinen Härtetest.', 2600);
      return false;
    }
    if (window.GGFREI && window.GGFREI.id) safe(() => window.GGFREI.schliesse());
    if (window.GGAUFBAU) safe(() => window.GGAUFBAU.ende());
    if (window.GGSCHAU && window.GGSCHAU.ende) safe(() => window.GGSCHAU.ende());
    S.an = true;
    S.id = id;
    S.t = 0;
    S.art = o.kurz ? 'kurz' : 'ganz';
    S.ph = '';
    S.pause = false;
    S.vorher = null;
    S.hand = false;
    S.kam = null;
    S.vor = blick();
    const G = window.GG;
    if (P.mode !== 'orbit') {
      if (window.GGANSICHT) window.GGANSICHT.geh('vogel', { fokus: { art: 'bau', id } });
      else GBAU.view('3d');
    } else if (window.GGANSICHT) window.GGANSICHT.geh('vogel', { fokus: { art: 'bau', id } });
    safe(() => (G && G.on ? (G.arm(null), G.waehle(null)) : GBAU.select(0)));
    if (window.GGMASSE && window.GGMASSE.misst) safe(() => window.GGMASSE.messen(false));
    // (the sun's map on the ground rests: snow lies there now)
    S.sonne = safe(() => !!window.GGSONNE.zustand().an, false);
    if (S.sonne) safe(() => window.GGSONNE.zeige(false));
    document.body.dataset.gglast = '1';
    S.ui = panel();
    if (!aufbau(L)) return ende();
    S.off = KERN.tick(takt, 'gg/gg_last');
    S.aus = [
      KERN.on('gbau:geaendert', () => {
        // the plan changed under it by another hand (undo, another draft): over
        if (S.an && !S.eigen && live(S.id) !== S.L) ende();
      }),
      KERN.on('gbau:modus', d => d && !d.on && ende()),
      KERN.on('gg:modus', d => d && !d.on && ende()),
    ];
    KERN.emit('last:start', { id });
    markDirty(true);
    return true;
  }
  function ende(o = {}) {
    if (!S.an) return false;
    S.an = false;
    if (S.off) S.off();
    S.off = null;
    if (audio.hasLoop(WIND)) audio.stopLoop(WIND, 0.6);
    S.ton = { ph: '', n: 0, los: false };
    S.neu = [];
    for (const f of S.aus.splice(0)) f();
    abbau();
    if (S.ui) S.ui.el.remove();
    S.ui = null;
    wetter(undefined);
    // (back in the plan at once, not after half a minute of thaw)
    if (safe(() => window.WETTER.S.snowC > 0.02, false)) safe(() => window.WETTER.snap());
    safe(() => delete window.WETTER.data.PRESETS.haertetest);
    delete document.body.dataset.gglast;
    const G = window.GG,
      v = S.vor,
      id = S.id;
    if (!o.still) {
      if (v && v.mode === 'orbit' && P.mode === 'orbit') Object.assign(P, { tgt: v.tgt, r: v.r, az: v.az, el: v.el });
      else if (v && G && G.on && v.mode !== P.mode) {
        const w = { top: 'plan', orbit: 'vogel', walk: 'fuss' }[v.mode];
        if (w) safe(() => G.ansicht(w));
        if (v.mode === 'walk' && P.mode === 'walk')
          Object.assign(P, { x: v.x, y: v.y, feet: v.feet, yaw: v.yaw, body: v.yaw, pitch: v.pitch });
      }
      if (live(id)) safe(() => (G && G.on ? G.waehle('bau', id) : GBAU.select(id)));
    }
    if (S.sonne) safe(() => window.GGSONNE.zeige(true));
    S.sonne = false;
    S.vor = null;
    S.L = S.R = S.PL = null;
    if (G && G.on) safe(() => G.neu());
    KERN.emit('last:ende', { id });
    markDirty(true);
    return true;
  }
  // ---------------------------------------------------------------- per frame ----------------------------------------------------------------
  // who wants little motion gets a camera that stands still
  const ruhig = () => safe(() => matchMedia('(prefers-reduced-motion: reduce)').matches, false);
  // the camera goes round slowly, lower when one looks into the timber; taken by hand it is the user's
  function kamera(dt, ph) {
    if (P.mode !== 'orbit' || S.hand || document.body.dataset.ggFlug) {
      if (!document.body.dataset.ggFlug && S.kam === null && P.mode === 'orbit' && !S.hand)
        S.kam = { az: P.az, el: P.el, r: P.r };
      return;
    }
    const k = S.kam;
    if (k && (Math.abs(P.az - k.az) > 0.3 || Math.abs(P.el - k.el) > 0.3 || Math.abs(P.r - k.r) > 0.05)) {
      S.hand = true;
      return;
    }
    const B = S.L.B,
      gr = Math.max(B.o.w, B.o.d + (B.foot.ver || 0), 1.2 * (B.facts.first || 0)), // (a tower wants room upwards)
      zielR = Math.max(6.4, 3.4 + gr * 1.75) * (ph === 'holz' ? 0.86 : 1),
      zielEl = { schnee: 17, holz: 9, sturm: 11, ergebnis: 14 }[ph] || 14,
      f = 1 - Math.exp(-dt * 0.9),
      g = S.L.gz,
      h = (B.facts.first || 2.5) * 0.52,
      a = (P.az * Math.PI) / 180;
    P.r += (zielR - P.r) * f;
    P.el += (zielEl - P.el) * f;
    if (!ruhig()) P.az += dt * (ph === 'ergebnis' ? 0.6 : 1.7);
    // the card covers the right edge (342 px): the building in the middle of what is left (45° upright, applyCam)
    const s = stage.clientWidth > 900 ? (Math.tan(Math.PI / 8) * P.r * 342) / Math.max(400, stage.clientHeight) : 0,
      zx = S.L.it.x - Math.cos(a) * s,
      zy = S.L.it.y + Math.sin(a) * s;
    P.tgt = [P.tgt[0] + (zx - P.tgt[0]) * f, P.tgt[1] + (zy - P.tgt[1]) * f, P.tgt[2] + (g + h - P.tgt[2]) * f];
    S.kam = { az: P.az, el: P.el, r: P.r };
  }
  function zu(t) {
    if (!S.an) return;
    S.t = Math.max(0, t);
    S.los = 0;
    S.ph = '';
    if (S.ui) S.ui.stand = S.ui.mk = '';
    bild(0);
  }
  function bild(dt) {
    const st = R0.stelle(S.t, S.art),
      R = S.R,
      ha = R.ganz.find(e => e.id === 'halt'),
      F = R0.FILM[S.art];
    const schwach = R.alle.some(e => e.stufe > 1 && !e.wind);
    if (st.ph !== S.ph) {
      S.ph = st.ph;
      // at the end: what is weak stands in the snow once more, what holds in the weather that was
      wetter(st.ph === 'sturm' ? schneesturm() : st.ph !== 'ergebnis' || schwach ? 'schnee' : undefined);
      markDirty(true);
      KERN.emit('last:phase', { id: S.id, ph: st.ph });
      S.ui.wege.forEach(b => b.setAttribute('aria-current', b.dataset.ph === st.ph ? 'step' : 'false'));
    }
    let s = 0,
      v = 0,
      holz = false,
      los = 0;
    if (st.ph === 'schnee') s = R0.schneit(st.t, F[0][1]);
    else if (st.ph === 'holz') {
      s = 1;
      holz = true;
    } else if (st.ph === 'sturm') {
      s = R0.verweht(st.t);
      v = R0.boe(st.t);
      los = ha ? R0.halt(ha.eta, v).los : 0;
    } else {
      // the end: where the snow was too much one sees it once more, else it stands there as it is
      s = schwach ? 1 : 0;
      holz = schwach;
    }
    S.los += (los - S.los) * Math.min(1, dt * (los > S.los ? 5 : 2.6));
    if (S.los < 0.004) S.los = 0;
    // after a strengthening one looks into the timber from the start: what is new glows while the first snow falls
    const neu = S.neu.length && st.ph === 'schnee' ? 1 - R0.weich((st.t - F[0][1] + 0.9) / 0.8) : 0;
    if (S.neu.length && st.ph === 'schnee') holz = true;
    // the colours come as the snow grows heavy, and go when nothing is weak
    const farbe =
      st.ph === 'schnee' && !S.neu.length
        ? R0.weich((s - 0.45) / 0.5)
        : st.ph === 'ergebnis' && R.stufe < 2
          ? 1 - R0.weich((st.t - 0.6) / 1.6)
          : 1;
    S.B.stelle({ schnee: s, holz, boe: v, los: S.los, t: S.t, ts: st.t, sturm: st.ph === 'sturm', neu, farbe });
    boden(st.ph === 'schnee' ? s : st.ph !== 'ergebnis' || schwach ? 1 : 0, st.ph === 'sturm' ? v : 0);
    ton(st, v, S.los);
    sage(st, s, v);
    marken(st);
    S.ui.wege.forEach((b, i) => {
      const n = i < st.i ? 1 : i === st.i ? (i === 3 ? 1 : st.n) : 0;
      b.querySelector('b').style.width = Math.round(n * 100) + '%';
    });
    S.jetzt = { ph: st.ph, s, v, holz, los: S.los, neu };
    return st;
  }
  function takt(dt) {
    if (!S.an || !S.B) return;
    try {
      if (live(S.id) !== S.L) return void ende();
      const d = S.pause ? 0 : Math.min(dt, 0.1);
      S.t += d;
      const st = bild(d);
      kamera(d, st.ph);
      if (P.mode === 'orbit') {
        applyCam();
        cam.updateMatrixWorld();
      }
      if (st.ph !== 'ergebnis' || st.t < 3) MOTION.lastMove = performance.now();
      markDirty();
    } catch (e) {
      console.warn('gg_last', e);
      if (window.LOADLOG) window.LOADLOG.err('Härtetest: ' + ((e && (e.stack || e.message)) || e));
      ende();
      toast('Der Härtetest musste abbrechen.', 3000);
    }
  }
  // ---------------------------------------------------------------- the section in the properties ----------------------------------------------------------------
  // the remedies' price is worked out in the background, once per building and options
  const PREIS = new Map();
  let wartet = '';
  function preis(it) {
    const k = it.typ + '|' + JSON.stringify(it.o);
    if (PREIS.has(k)) return PREIS.get(k);
    if (wartet !== k) {
      wartet = k;
      setTimeout(() => {
        if (wartet !== k) return; // (another building or another size is chosen by now)
        H.nebenher(it.typ, it.o, PL => {
          if (PREIS.size > 40) PREIS.clear();
          PREIS.set(k, PL);
          if (wartet === k) wartet = '';
          if (window.GG && window.GG.on) safe(() => window.GG.neu());
        });
      }, 350);
    }
    return null;
  }
  // the line of the folded section: the result in two or three words
  function wort(id) {
    const R = pruefe(id);
    if (!R) return '';
    const n = R.alle.filter(e => e.stufe > 1).length;
    if (n) return n === 1 ? '1 schwache Stelle' : n + ' schwache Stellen';
    return R.stufe ? 'hält, aber knapp' : 'hält';
  }
  function html(id) {
    const L = live(id),
      R = pruefe(id),
      it = GBAU.state.items.find(q => q.id === id);
    if (!L || !R || !it) return '';
    const n = R.alle.filter(e => e.stufe > 1).length,
      PL = R.stufe ? preis(it) : null,
      was = H.befund(R); // (what the adviser says of it – in the workplace it stands here and not a second time above)
    return (
      `<div class="gg-last-ein">${was ? `<p>${esc(was.charAt(0).toUpperCase() + was.slice(1))}.</p>` : ''}` +
      `<div class="gg-akt"><button type="button" class="gg-btn${n ? ' acc' : ''}" data-last="start" title="${Math.round(R.last.hoch * 100)} cm Schnee und Böen von ${H.kmh(R.last.boe)} km/h: zusehen, wo es sich biegt">Härtetest</button>` +
      (PL && PL.L.length
        ? `<button type="button" class="gg-btn" data-last="stark" title="${esc(H.reihe(PL.L))}">Verstärken ${eur(PL.eur)}</button>`
        : '') +
      '</div></div>'
    );
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    // where something is weak: high up, before the sizes, and red; else below, with „Echt bauen“. One line until it is clicked, like the others (a house's
    // properties fit the window without scrolling: natur-ordnung)
    const teil = (id, order, schwach) => ({
      id,
      order,
      falt: { name: 'Schnee und Sturm', wert: sel => wort(sel.id) },
      fuer(sel) {
        const R = sel && sel.art === 'bau' ? pruefe(sel.id) : null;
        return !!R && R.stufe > 1 === schwach;
      },
      html: sel => html(sel.id),
      klick(t, sel) {
        const b = t.closest('[data-last]');
        if (!b) return;
        if (b.dataset.last === 'start') start(sel.id);
        else {
          const it = GBAU.state.items.find(q => q.id === sel.id),
            PL = it && preis(it);
          if (PL) {
            S.id = sel.id;
            nimm(PL.patch, H.reihe(PL.L), PL.eur);
            toast(`Verstärkt: ${H.reihe(PL.L)}. „Rückgängig“ nimmt es zurück.`, 4200);
          }
        }
      },
    });
    GG.eigenschaften.teil(teil('last', 11.6, true));
    GG.eigenschaften.teil(teil('last-gut', 29, false));
    const nur = f => e => {
      if (!S.an) return false;
      if (f && !(e && e.repeat)) f(e);
      return true;
    };
    GG.taste(
      'escape',
      nur(() => ende())
    );
    GG.taste(
      ' ',
      nur(() => pause())
    );
    for (const k of ['tab', 'delete', 'backspace', 'r', 'b', 'v', 'h', '?', 'm', 'f1', 'enter', 'q'])
      GG.taste(k, nur(null));
    for (const k of ['z', 'y', 'd']) GG.taste(k, nur(null), { strg: true });
  });
  const stand = () =>
    S.an
      ? Object.assign(
          { id: S.id, t: S.t, art: S.art, stufe: S.R.stufe, plan: S.PL ? S.PL.L.map(e => e.name) : null },
          S.jetzt
        )
      : null;
  return { S, start, ende, zu, pause, nimm, stand, html, pruefe };
})();
window.GGLAST = GGLAST;

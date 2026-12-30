// ===================== planer: what the stage of the diary gets in addition (FOTOBUEHNE) =====================
// gg/gg_tagebuch_blick.js lays a photo over the garden and finds the camera from pairs of spots. Here the program proposes the spots itself: three rings on corners one knows
// (foto_griffe.js); each is dragged to where it is in the photo, and the garden follows at once. One's own pairs by clicks go on working beside them. Nothing of the stage is
// rewritten: its options are completed (where to begin, the light), the rings are elements over its picture, and a ring taken hold of becomes one of its pairs.
//   FOTOBUEHNE.weiss = options → { genau, blick, fern, knopf } | null      what is known about the photo that comes (fotos.js); genau: how far off its place may be (m)
//   FOTOBUEHNE.kopf = options → void                                      asked when the comparison has been opened (fotos.js: the button for the picture)
//   FOTOBUEHNE.ringe → [{ was, x, y }]                                     where they are on the page (tests)
import { KERN } from '../../core/kern.js';
import { P } from '../../game/walkable.js';
import { DN } from '../../time/daynight.js';
import { GGTBKAM } from '../../gg/gg_tagebuch_kamera.js';
import { GGTBBLICK } from '../../gg/gg_tagebuch_blick.js';
import { T } from '../grund_text.js';
import { FOTOGRIFFE } from './foto_griffe.js';
import { FOTOLAGE } from './foto_lage.js';
import './foto_stil.js';
export const FOTOBUEHNE = (() => {
  const S = GGTBBLICK.S,
    roh = { finden: GGTBBLICK.finden, vergleich: GGTBBLICK.vergleich },
    { hypot, max, min } = Math,
    GREIF = 24, // px round a ring
    RUHE = 180; // ms the view has to stand before other spots are looked for
  const B = {
    an: false,
    el: null,
    w: {},
    genau: 0,
    G: null,
    ringe: [],
    ohne: new Set(),
    griff: null,
    sig: '',
    ruhe: 0,
    alt: false,
    q: {},
  };
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const NAME = {
    Dachspitze: () => T('Dachspitze'),
    Dachecke: () => T('Dachecke'),
    Hausecke: () => T('Hausecke'),
    'Fuß des Baums': () => T('Fuß des Baums'),
    Terrassenecke: () => T('Terrassenecke'),
    Mauerende: () => T('Mauerende'),
    Mauerecke: () => T('Mauerecke'),
    Zaunende: () => T('Zaunende'),
    Zaunecke: () => T('Zaunecke'),
    Heckenende: () => T('Heckenende'),
    Heckenecke: () => T('Heckenecke'),
  };
  const el = (art, klasse, text) => {
    const e = document.createElement(art);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    return e;
  };

  // ---------------- where to begin, and in which light ----------------
  // on foot: where one stands; else where the visitor of this garden stands first
  function beginn(fov) {
    const s = window.SITE.start,
      [x, y, yaw] = P.mode === 'walk' ? [P.x, P.y, GGTBKAM.norm(P.yaw)] : [...s.pos, s.yaw];
    return { x, y, z: boden(x, y) + FOTOLAGE.AUGE, yaw, pitch: -2, roll: 0, fov };
  }
  // the light of the photo's own day and hour; at night that of one o'clock: a dark garden behind a photo shows nothing
  function hell(tag, zeit) {
    const [y, m, d] = String(tag).split('-').map(Number),
      [h, min_] = (zeit || '13:00').split(':').map(Number),
      jd = Date.UTC(y, m - 1, d, h - (m > 3 && m < 11 ? 2 : 1), min_) / 864e5 + 2440587.5;
    return DN.sky(jd).sunEl > 5 ? zeit : '13:00';
  }
  // the doubt about the place and the slope one stood on: whoever works out the camera asks here (gg/gg_tagebuch_blick.js loese)
  GGTBKAM.loese = (paare, k0, o) => FOTOLAGE.loese(paare, k0, { ...o, genau: B.an ? B.genau : 0, hoehe: boden });

  // ---------------- find where it was taken ----------------
  GGTBBLICK.finden = o => {
    const w = (api.weiss && api.weiss(o)) || {},
      r = roh.finden({ ...o, zeit: hell(o.tag, o.zeit), start: o.start || beginn(o.fov || 53), ...(w.fertig && { fertig: w.fertig }), ...(w.ab && { ab: w.ab }) }); // prettier-ignore
    auf(w);
    return r;
  };
  function auf(w) {
    B.G = B.G || FOTOGRIFFE.neu(window.GRUNDSTUECK, boden);
    Object.assign(B, { an: true, el: S.el, w, genau: (S.platz && w.genau) || 0, ringe: [], ohne: new Set(), griff: null, sig: '', ruhe: 0, alt: true }); // prettier-ignore
    const s = S.q.seite,
      p = s.querySelector('.gg-tbk-p');
    S.el.classList.add('gp-fo');
    // what to do next stands in the head, off the photo
    B.q = {
      p,
      tu: S.q.kopf.querySelector('.gg-tbk-leise'),
      wo: s.querySelector('section p'),
      l: el('ul', 'gg-tbk-l gp-fo-l'),
    };
    B.q.tu.className = 'gp-fo-tu';
    p.querySelector('h4').lastChild.textContent = T('Drei Ringe ins Foto ziehen');
    p.append(B.q.l);
    B.q.l.addEventListener('click', e => {
      const b = e.target.closest('[data-gp-andere]');
      if (b) andere(+b.dataset.gpAndere);
    });
    B.q.l.addEventListener('pointerover', () => klasse('gp-fo-zeig', true));
    B.q.l.addEventListener('pointerleave', () => klasse('gp-fo-zeig', false));
    const wahl = s.querySelector('[data-tbk-wahl]');
    if (wahl && wahl.options.length < 2) S.el.classList.add('gp-fo-erstes'); // (no earlier place to choose from)
    if (w.knopf) s.querySelector('[data-tbk="fertig"]').textContent = w.knopf;
    ortWort();
    const m = s.querySelector('.gg-tbk-mini');
    if (m)
      m.addEventListener('pointerdown', () => {
        B.alt = true;
        B.genau = 0; // (shown by hand: what the phone said does not count any more)
        B.w = { ...B.w, fern: 0, genau: 0 };
        ortWort();
      });
    const f = S.q.feld;
    f.addEventListener('pointerdown', nimm, true);
    f.addEventListener('pointermove', bewegt, true);
    f.addEventListener('pointerup', los, true);
    f.addEventListener('pointercancel', los, true);
    f.addEventListener('pointerleave', () => klasse('gp-fo-zeig', false));
    sage();
  }
  function ortWort() {
    const { fern, blick } = B.w,
      n = B.genau,
      m = S.q.seite.querySelector('.gg-tbk-mini');
    B.q.wo.textContent = fern
      ? T('Das Foto sagt, es ist {weit} von hier. Klick im Plan auf deine Stelle und zieh dorthin, wohin du geschaut hast.', { weit: fern < 1000 ? Math.round(fern) + ' m' : Math.round(fern / 100) / 10 + ' km' }) // prettier-ignore
      : n && blick
        ? T('Das weiß das Foto selbst, auf etwa {n} m. Stimmt es nicht, klick auf die richtige Stelle.', {
            n: Math.round(n),
          })
        : n
          ? T('Die Stelle weiß das Foto, auf etwa {n} m. Zieh im Plan dorthin, wohin du geschaut hast.', {
              n: Math.round(n),
            })
          : T('Hinklicken und dorthin ziehen, wohin du geschaut hast.');
    const alt = m && m.querySelector('.gp-fo-genau');
    if (alt) alt.remove();
    if (!m || !n || !S.mini) return;
    const c = S.mini.zu(S.k.x, S.k.y),
      e = S.mini.zu(S.k.x + n, S.k.y),
      k = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [a, v] of Object.entries({ class: 'gp-fo-genau', cx: c[0], cy: c[1], r: hypot(e[0] - c[0], e[1] - c[1]) })) k.setAttribute(a, v); // prettier-ignore
    m.insertBefore(k, m.querySelector('.gg-ansicht-m-kegel'));
  }

  // ---------------- the rings ----------------
  const lage = q => {
      const b = GGTBKAM.bild(S.k, S.a, q.p),
        [x, y] = GGTBBLICK.seite(b[0], b[1]);
      return { x, y, da: b[2] > 0.3 && b[0] > 0 && b[0] < 1 && b[1] > 0 && b[1] < 1 };
    },
    spot = e => {
      const b = S.el.getBoundingClientRect(),
        k = v => max(0, min(1, v));
      return [k((e.clientX - b.left - S.r.x) / S.r.w), k((e.clientY - b.top - S.r.y) / S.r.h)];
    };
  function lege() {
    for (const r of B.griff ? [...B.ringe, B.griff.r] : B.ringe) {
      const l = lage(r.q);
      Object.assign(r, l);
      r.el.hidden = !l.da;
      r.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`;
    }
  }
  // as many as are still wanted: those that are there and to be seen stay, others come
  function waehle() {
    const da = S.paare.map(q => q.p),
      E = S.erg,
      soll = !S.platz || S.halb ? 0 : da.length < 3 ? 3 - da.length : E && /schlecht|fast/.test(E.guete) && da.length < 6 ? 1 : 0, // prettier-ignore
      bleibt = B.ringe.filter(r => !B.ohne.has(r.q.id) && lage(r.q).da && B.G.frei(S.k, r.q.p) && !da.some(p => p.join() === r.q.p.join())).slice(0, soll), // prettier-ignore
      neu = soll > bleibt.length ? B.G.waehle(S.k, S.a, { n: soll - bleibt.length, halt: [...da, ...bleibt.map(r => r.q.p)], ohne: B.ohne }) : []; // prettier-ignore
    for (const r of B.ringe) if (!bleibt.includes(r)) r.el.remove();
    B.ringe = [
      ...bleibt,
      ...neu.map(q => {
        const e = el('div', 'gp-fo-ring');
        e.append(el('i'), el('b', '', NAME[q.was]()));
        S.el.insertBefore(e, S.q.kopf);
        return { q, el: e };
      }),
    ];
    lege();
    liste();
    sage();
  }
  function liste() {
    const h = B.ringe.map((r, i) => {
      const z = el('li'),
        b = el('button', 'gp-fo-andere', T('fehlt im Foto'));
      b.type = 'button';
      b.dataset.gpAndere = i;
      b.title = T('Diese Stelle ist im Foto nicht zu sehen: eine andere nehmen');
      z.append(el('i', 'gp-fo-r'), el('span', '', NAME[r.q.was]()), b);
      return z;
    });
    B.q.l.replaceChildren(...h);
  }
  // the stage numbers its pairs; those that were rings have a name
  function nenne() {
    const ul = B.q.p.querySelector('[data-tbk-paare] ul');
    if (!ul || ul === B.ul) return;
    B.ul = ul;
    S.paare.forEach((q, i) => {
      const s = q.was && ul.children[i] && ul.children[i].querySelector('span');
      if (s) s.textContent = NAME[q.was]() + (ul.children[i].className === 'ok' ? '' : ': ' + s.textContent);
    });
  }
  function andere(i) {
    const r = B.ringe[i];
    if (!r) return;
    B.ohne.add(r.q.id);
    waehle();
  }
  // the next step, one short sentence
  function sage() {
    const n = S.paare.length,
      m = B.ringe.length,
      E = S.erg;
    S.el.classList.toggle('gp-fo-ringe', m > 0 && !S.halb);
    B.q.tu.textContent = S.halb
      ? ''
      : !S.platz
        ? S.schmal
          ? T('Zeig unten im Plan, wo du gestanden hast')
          : T('Zeig links im Plan, wo du gestanden hast')
        : m && n < 3
          ? n
            ? T('Gut. Noch {n}', { n: 3 - n })
            : T('Zieh jeden Ring dorthin, wo er im Foto hingehört')
          : m
            ? T('Noch nicht genau: Ein Ring mehr macht es besser')
            : n > 2 && E && E.guete === 'gut'
              ? T('Das passt')
              : T('Mehr Festes ist hier nicht zu sehen. Klick selbst eine Stelle im Foto an');
  }

  // ---------------- the hand: a ring taken hold of is a pair of the stage from now on (its own listeners do the rest) ----------------
  const nahe = e => {
    const b = S.el.getBoundingClientRect(),
      weit = (x, y) => hypot(e.clientX - b.left - x, e.clientY - b.top - y);
    let m = null;
    for (const r of B.ringe) {
      const d = weit(r.x, r.y);
      if (r.da && d < GREIF && (!m || d < m.d)) m = { r, d };
    }
    // (a spot that is set already and lies nearer is the one that is meant)
    return m && !S.paare.some(q => weit(...GGTBBLICK.seite(q.u, q.v)) < min(13, m.d)) ? m.r : null;
  };
  const klasse = (k, an) => S.el && S.el.classList.toggle(k, !!an);
  function nimm(e) {
    const r = e.button > 0 || S.halb ? null : nahe(e);
    if (!r) return;
    const [u, v] = spot(e);
    S.flug = null;
    if (!S.basis) S.basis = { ...S.k, roll: 0 };
    S.paare.push({ u, v, p: r.q.p.slice(), was: r.q.was });
    B.griff = { r, x: e.clientX, y: e.clientY, n: B.ringe.indexOf(r), los: false };
    B.ringe.splice(B.griff.n, 1);
    liste();
    klasse('gp-fo-zeig', false);
    klasse('gp-fo-hand', true);
  }
  // over a ring the photo steps back: one sees in the model which spot is meant
  function bewegt(e) {
    const g = B.griff;
    if (!g) return klasse('gp-fo-zeig', !S.zug && !S.halb && nahe(e));
    if (hypot(e.clientX - g.x, e.clientY - g.y) > 5) g.los = true;
  }
  function los() {
    const g = B.griff;
    if (!g) return;
    B.griff = null;
    B.alt = true;
    klasse('gp-fo-hand', false);
    if (g.los) return g.r.el.remove();
    // only touched: it is a ring again
    S.paare.pop();
    if (!S.paare.length) S.basis = null;
    B.ringe.splice(g.n, 0, g.r);
    liste();
  }

  // ---------------- with the picture: the rings follow the view, and when it stands others come for those that went out of it ----------------
  function takt() {
    if (!B.an) return;
    if (!GGTBBLICK.an || S.art !== 'finden' || S.el !== B.el) return void Object.assign(B, { an: false, ringe: [], el: null, q: {} }); // prettier-ignore
    nenne();
    const k = S.k,
      sig = [
        k.x,
        k.y,
        k.z,
        k.yaw,
        k.pitch,
        k.roll,
        k.fov,
        S.r.x,
        S.r.y,
        S.r.h,
        S.paare.length,
        !!S.halb,
        S.platz,
      ].join(),
      t = performance.now();
    if (sig !== B.sig) {
      B.sig = sig;
      B.ruhe = t;
      B.alt = true;
      lege();
    } else if (B.alt && !S.zug && !S.flug && t - B.ruhe > RUHE) {
      B.alt = false;
      waehle();
    }
  }
  KERN.tick(takt, 'grund/fotos/foto_buehne');

  // ---------------- compare ----------------
  GGTBBLICK.vergleich = o => {
    const r = roh.vergleich({ ...o, fotos: o.fotos.map(f => ({ ...f, zeit: hell(f.tag, f.zeit) })) });
    if (api.kopf) api.kopf(S.o);
    return r;
  };
  const api = {
    weiss: null,
    kopf: null,
    hell,
    boden,
    get ringe() {
      const b = B.an && S.el.getBoundingClientRect();
      return B.ringe
        .filter(r => r.da)
        .map(r => ({ id: r.q.id, was: r.q.was, p: r.q.p, x: r.x + b.left, y: r.y + b.top }));
    },
    get B() {
      return B;
    },
  };
  return api;
})();
window.FOTOBUEHNE = FOTOBUEHNE;

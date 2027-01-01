// ===================== planer: gathered pictures, the thing out of each of them (IDSAMMLUNG) =====================
// The person, 1.1.2027: „es muss auch sichergestellt sein dass man gesammelte fotos von insta oder pinterest sehr einfach analysieren und in den garten holen kann in 3d“.
// A screenshot of a whole board, or several photos at once, lie as tiles on one page (ideen.js, 'brett'). In each the planner finds the thing by itself – the surest of what was recognised
// that one can put somewhere –, cuts it out and makes its body (id_raum.js), one after the other; nobody has to tap anything. A tile begins as the photo, the thing stays where it is while
// the photo round it goes, then it stands there and turns. One click puts it into the garden, one puts all of them there, one „Rückgängig“ takes them back. Whoever wants something else
// out of a picture taps the tile: then it opens as every picture does (id_ding.js).
//   IDSAMMLUNG.geht(B)               is this board one whose pictures can be read? (B of ideen.js: { pins: [{ bild, b, text … }], laeuft })
//   IDSAMMLUNG.los(B)                begins, or goes on when more came
//   IDSAMMLUNG.feld(B, { el, knopf, zahl })   its part of the window: elements that stay the same ones and follow by themselves (a click must not fall between two drawings)
//   IDSAMMLUNG.frisch()              what stands in the garden may have changed
//   IDSAMMLUNG.klick(what, tile)     → true when the click was one of its own
//   IDSAMMLUNG.uebernimm(B, I)       somebody made another thing of this picture by hand: the tile shows that one
//   IDSAMMLUNG.reihen(L)             (pure) [{ w, h, d }] → [{ x, y }]: side by side, the tall ones behind, seen from y → ∞; x to the right, metres
//   a pin's d: { stand: 'wartet' | 'sucht' | 'gefunden' | 'rechnet' | 'da' | 'nichts', was, name, hoehe, M (as IDFORM.schneide), R (the record of id_eigen.js), film }
// The program beside the page knows one picture at a time (id_auge.js): while somebody has a thing of their own open, everything here waits, and goes on afterwards.
import { GBAU } from '../../gbau/gb_modus.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { GGSZENEN } from '../../gg/gg_szenen.js';
import { KERN } from '../../core/kern.js';
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDWORTE } from './id_worte.js';
import { IDBILD } from './id_bild.js';
import { IDAUGE } from './id_auge.js';
import { IDFORM } from './id_form.js';
import { IDECKE } from './id_ecke.js';
import { IDEIGEN } from './id_eigen.js';
import { IDRAUM } from './id_raum.js';
import { IDDING } from './id_ding.js';
import { RAUMART } from './raum_art.js';
export const IDSAMMLUNG = (() => {
  const S = { B: null, sucht: false, baut: false, fragt: false, darf: false, zu: false, teil: 0, ms: [], nr: 0 },
    OHNE = new Set(['stil', 'zeit', 'stoff', 'sonst']),
    // the angles a tile knows, from its left side to its right one; it rests at the third part, as its picture in the list shows it
    WINKEL = Array.from({ length: 16 }, (_, i) => -1.2 + i * 0.15),
    RUHT = 5;
  const pause = ms => new Promise(gut => setTimeout(gut, ms));
  const geht = B => !!B && !B.nurWorte && B.pins.some(p => p.bild && p.bild.lesbar);

  // ---------------- the thing in a picture ----------------
  const stellbar = id => !!IDWORTE.von(id) && !OHNE.has(IDWORTE.von(id).g) && RAUMART.zuerst(id, IDWORTE.von(id).g);
  // how well what was cut out lies where the model sees such a thing (K: 28 × 28 bytes): so much of it is there, so much of the place it fills, so much of the picture
  function deckung(M, K) {
    const n = Math.round(Math.sqrt(K.length));
    let drin = 0,
      ich = 0,
      alle = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = ((x + 0.5) / n - M.x0) / (M.x1 - M.x0),
          v = ((y + 0.5) / n - M.y0) / (M.y1 - M.y0),
          a = u >= 0 && v >= 0 && u < 1 && v < 1 ? M.a[((v * M.h) | 0) * M.b + ((u * M.b) | 0)] / 255 : 0,
          k = K[y * n + x] / 255;
        drin += a * k;
        ich += a;
        alle += k;
      }
    return { genau: drin / (ich || 1), ganz: drin / (alle || 1), teil: ich / (n * n) };
  }
  const raender = M => [M.x0 < 0.012, M.x1 > 0.988, M.y0 < 0.012, M.y1 > 0.988].filter(Boolean).length;
  async function schnitt(c, [x, y], was, K, jemand) {
    const maske = await IDAUGE.tipp(c, x, y),
      M = maske && IDFORM.schneide(maske, [[x, y]], c.width, c.height, 360);
    if (!M) return null;
    const D = deckung(M, K || new Uint8Array(784).fill(255));
    // (somebody is in the way: people never come along as a thing)
    if (jemand && deckung(M, jemand).genau > Math.max(0.5, D.genau)) return null;
    return { was, punkte: [[x, y]], maske, M, ...D, wert: (D.genau * Math.min(1, D.ganz * 1.6)) / (1 + 0.5 * Math.max(0, raender(M) - 1)) }; // prettier-ignore
  }
  async function finde(p) {
    const c = p.bild.c,
      b = p.b || {},
      L = Object.keys(b).filter(id => stellbar(id) && b[id] >= 0.3).sort((q, r) => b[r] - b[q]).slice(0, 3), // prettier-ignore
      q = L.length ? await IDAUGE.wo(c, b.mensch >= 0.3 ? [...L, 'mensch'] : L) : null,
      V = [];
    for (const id of q ? L : []) {
      const v = await schnitt(c, q.orte[id], id, q.karten[id], q.karten.mensch);
      if (v && v.teil > 0.012 && v.teil < 0.9) V.push({ ...v, wert: v.wert * (0.5 + 0.5 * b[id]) });
      if (v && v.wert > 0.72) break;
    }
    if (V.length) return V.sort((v, w) => w.wert - v.wert)[0];
    // nothing it knows: what stands in the middle, where one puts what one takes a picture of
    const v = b.mensch >= 0.5 ? null : await schnitt(c, [0.5, 0.58], '', null, null);
    return v && v.teil > 0.03 && v.teil < 0.8 && raender(v.M) < 3 ? v : null;
  }

  // ---------------- one after the other ----------------
  // (whoever taps a thing themselves comes first, and the program beside the page holds their picture as long as they look at it)
  async function dran(B, baut) {
    while (S.B === B && (IDDING.S.I || S.zu || (baut && S.fragt))) await pause(250);
    return S.B === B;
  }
  async function suche(B) {
    if (S.sucht) return;
    S.sucht = true;
    try {
      for (;;) {
        if (!(await dran(B))) break;
        const p = B.pins.find(q => q.d.stand === 'wartet' && (q.b || !B.laeuft));
        if (!p) {
          if (!B.laeuft) break;
          await pause(120);
          continue;
        }
        if (!p.bild || !p.bild.lesbar) {
          stand(p, 'nichts');
          continue;
        }
        stand(p, 'sucht');
        const v = await finde(p).catch(e => (console.warn('ideen/sammlung', e), null));
        if (v) {
          const e = IDWORTE.von(v.was);
          Object.assign(p.d, { was: v.was, name: e ? T(e.name) : '', hoehe: IDFORM.hoehe(v.was), punkte: v.punkte, maske: v.maske, M: v.M, wert: v.wert }); // prettier-ignore
        }
        stand(p, v ? 'gefunden' : 'nichts');
        baue(B);
      }
    } finally {
      S.sucht = false;
    }
    if (S.B && S.B !== B) los(S.B);
  }
  async function baue(B) {
    if (S.baut) return;
    S.baut = true;
    try {
      for (let p; (await dran(B, true)) && (p = B.pins.find(q => q.d.stand === 'gefunden'));) await koerper(p);
    } finally {
      S.baut = false;
    }
    if (S.B && S.B !== B) los(S.B);
    frisch();
  }
  async function koerper(p) {
    const d = p.d,
      c = p.bild.c,
      t = performance.now(),
      v = IDDING.S.v,
      bild = 's' + ++S.nr,
      gestoert = () => IDDING.S.v !== v || !!IDDING.S.I;
    stand(p, 'rechnet');
    const K = await IDRAUM.mache({ c, bild, punkte: d.punkte, maske: d.maske, was: d.was, hoehe: d.hoehe }, M => {
      d.M = M;
      stand(p, 'rechnet');
    }).catch(e => (console.warn('ideen/sammlung', e), null));
    const Q = K && (await IDRAUM.stueck(K, { was: d.was, name: d.name, hoehe: d.hoehe, farbe: farbe(c, K.M), url: p.url || S.B.url || '' })), // prettier-ignore
      film = Q && Q.bild && (await drehe(bild));
    // (its picture was taken away by somebody's own tap: once more, later)
    if (!film) return void stand(p, gestoert() ? 'gefunden' : 'nichts');
    d.M = K.M;
    d.film = film;
    d.R = await IDEIGEN.dazu(Q);
    S.ms.push(performance.now() - t);
    stand(p, 'da');
  }
  // the colour of it all together: what a garden that is shared shows of it
  function farbe(c, M) {
    const g = IDBILD.flaeche(M.b, M.h).getContext('2d', { willReadFrequently: true });
    g.drawImage(c, M.x0 * c.width, M.y0 * c.height, (M.x1 - M.x0) * c.width, (M.y1 - M.y0) * c.height, 0, 0, M.b, M.h);
    return IDFORM.farbe(M, g.getImageData(0, 0, M.b, M.h).data);
  }
  // all its views side by side on one strip: the tile turns at once, long after the program beside the page has gone on to the next picture
  async function drehe(bild) {
    let F = null;
    for (const [i, w] of WINKEL.entries()) {
      const B = await IDAUGE.ansicht(bild, w, 190);
      if (!B) return null;
      if (!F) F = { c: IDBILD.flaeche(B.b * WINKEL.length, B.h), b: B.b, h: B.h };
      F.c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(B.px, B.b, B.h), i * F.b, 0);
    }
    return F;
  }
  function los(B) {
    if (S.B !== B) S.teil = 0;
    S.B = B;
    for (const p of B.pins) p.d = p.d || { stand: 'wartet' };
    if (!S.sucht)
      IDRAUM.gleich().then(ja => {
        if (S.B !== B) return;
        S.fragt = !ja && !S.darf;
        frisch();
        suche(B);
        baue(B);
      });
    frisch();
  }
  IDAUGE.hoer((t, was) => {
    if (was !== 'tiefe' || !S.baut) return;
    S.teil = t;
    frisch();
  });

  // ---------------- into the garden ----------------
  // side by side like a small show: the tall ones stand behind, in front what one would not see there; between two of them one can walk
  function reihen(L) {
    const LUFT = 0.75,
      I = L.map((e, i) => i).sort((p, q) => L[q].h * L[q].w - L[p].h * L[p].w || p - q),
      flaeche = L.reduce((s, e) => s + (e.w + LUFT) * (Math.max(e.d, 0.5) + LUFT), 0),
      breit = Math.max(Math.sqrt(flaeche * 2.1), ...L.map(e => e.w + LUFT)),
      R = [];
    for (const i of I) {
      let r = R[R.length - 1];
      if (!r || r.w + L[i].w + LUFT > breit * 1.12) R.push((r = { w: 0, d: 0, L: [] }));
      r.L.push(i);
      r.w += L[i].w + LUFT;
      r.d = Math.max(r.d, L[i].d);
    }
    const P = [];
    let y = 0;
    for (const r of R) {
      // (the largest of a row in its middle, the others to both sides)
      const M = [];
      r.L.forEach((i, n) => (n % 2 ? M.push(i) : M.unshift(i)));
      let x = -(r.w - LUFT) / 2;
      for (const i of M) {
        P[i] = { x: x + L[i].w / 2, y: y + r.d / 2 };
        x += L[i].w + LUFT;
      }
      y += r.d + LUFT + 0.25;
    }
    const mitte = (y - LUFT - 0.25) / 2;
    return P.map(p => ({ x: Math.round(p.x * 100) / 100, y: Math.round((p.y - mitte) * 100) / 100 }));
  }
  const name = R => R.name || T('Ding aus einem Bild');
  const steht = d => !!d.R && IDEIGEN.steht(d.R.nr);
  const rezept = L =>
    L.length === 1
      ? IDECKE.einzeln({ id: `idee-ding-${L[0].nr}-${++S.nr}`, name: name(L[0]), ding: IDEIGEN.id(L[0]) })
      : {
          ...IDECKE.einzeln({ id: `idee-sammlung-${++S.nr}`, name: T('Deine Sammlung') }),
          allein: false,
          baue(K) {
            const P = reihen(L.map(R => ({ w: R.mass[0], h: R.mass[1], d: R.mass[2] })));
            L.forEach((R, i) => K.stell([IDEIGEN.id(R)], P[i].x, P[i].y));
          },
        };
  // into the hand, to its best place and down, in one; false: no place for it
  function stelle(L) {
    if (GGSZENEN.faengt()) GGSZENEN.ende();
    GGSZENEN.waehle(GBSZENEN.dazu(rezept(L)).id);
    GGSZENEN.dorthin();
    const E = GGSZENEN.S.ziel && GGSZENEN.S.erg;
    return !!E && E.lv < 2 && GGSZENEN.setze() > 0;
  }
  function einer(p) {
    if (!p.d.R || steht(p.d)) return;
    if (!stelle([p.d.R]))
      toast(T('Dafür ist gerade kein Platz frei. Klick im Garten auf die Stelle, wo es hin soll.'), 4600);
    frisch();
  }
  // all that are finished and not there yet: together where there is room for that, else in smaller groups; one step back takes all of them
  function alle(B) {
    const L = offen(B).map(p => p.d.R),
      G = window.GG;
    let da = 0;
    const tue = A => {
      if (!A.length) return;
      if (stelle(A)) {
        da += A.filter(R => IDEIGEN.steht(R.nr)).length;
        // (what had a tree in its way finds a place of its own)
        const fehlt = A.length > 1 ? A.filter(R => !IDEIGEN.steht(R.nr)) : [];
        fehlt.forEach(R => tue([R]));
      } else if (A.length > 1) {
        const m = Math.ceil(A.length / 2);
        tue(A.slice(0, m));
        tue(A.slice(m));
      } else if (GGSZENEN.faengt()) GGSZENEN.ende();
    };
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe(T('Deine Sammlung'), () => tue(L));
    else tue(L);
    toast(da < L.length ? T('{n} von {m} stehen, für mehr ist kein Platz frei. „Rückgängig“ nimmt alle zurück.', { n: da, m: L.length }) : T('Alle {n} stehen im Garten. Ziehen verschiebt, „Rückgängig“ nimmt alle zurück.', { n: da }), 5600); // prettier-ignore
    frisch();
  }
  const offen = B => B.pins.filter(p => p.d && p.d.stand === 'da' && !p.aus && !steht(p.d));
  function hingehen(R) {
    const it = GBAU.state.items.find(i => i.typ === 'ding' && (i.o.moebel || []).some(m => String(m.d).endsWith('-' + R.nr))), // prettier-ignore
      G = window.GG;
    if (!it || !G || !G.schau) return;
    G.schau(it.x, it.y, (KERN.ground ? KERN.ground(it.x, it.y) : 0) + 0.5, 3.4 + 2 * Math.max(...R.mass), 20, (GBSZENEN.blickVon(it.az) + 334) % 360); // prettier-ignore
  }
  // somebody took something else out of this picture, or made it taller: that is the tile's thing now
  async function uebernimm(B, I) {
    const p = B && B.pins.find(q => q.I === I),
      D = IDDING.S;
    if (!p || !p.d || D.I !== I || D.wahl !== 'form' || D.art !== 'raum' || !D.K) return;
    const q = { was: D.was, name: D.name, hoehe: D.hoehe, M: D.M, R: D.R3 },
      K = D.K,
      c = p.bild.c;
    S.zu = true; // (the program beside the page still holds its picture: the queue waits)
    try {
      if (!q.R)
        q.R = await IDEIGEN.dazu(await IDRAUM.stueck(K, { ...q, farbe: farbe(c, q.M), url: p.url || B.url || '' }));
      const film = K.bild && (await drehe(K.bild));
      if (q.R && film) {
        Object.assign(p.d, q, { film, neu: true });
        stand(p, 'da');
      }
    } finally {
      S.zu = false;
    }
  }

  // ---------------- its part of the window ----------------
  let H = null; // { el, knopf } of ideen.js
  const KACHELN = new WeakMap();
  // (as object-fit: cover shows it; with M only the thing, at the same place)
  function foto(c, M) {
    const k = IDBILD.flaeche(328, 264),
      g = k.getContext('2d'),
      f = Math.max(k.width / c.width, k.height / c.height),
      x = (k.width - c.width * f) / 2,
      y = (k.height - c.height * f) / 2;
    g.imageSmoothingQuality = 'high';
    if (M) {
      const m = IDBILD.flaeche(M.b, M.h),
        q = m.getContext('2d'),
        d = q.createImageData(M.b, M.h);
      for (let i = 0; i < M.a.length; i++) d.data[i * 4 + 3] = M.a[i];
      q.putImageData(d, 0, 0);
      g.drawImage(m, x + M.x0 * c.width * f, y + M.y0 * c.height * f, (M.x1 - M.x0) * c.width * f, (M.y1 - M.y0) * c.height * f); // prettier-ignore
      g.globalCompositeOperation = 'source-in';
    }
    g.drawImage(c, x, y, c.width * f, c.height * f);
    return k;
  }
  function kachel(p, i) {
    const { el, knopf } = H,
      E = { stand: '', M: null, film: null };
    E.bild = knopf('pin', { class: 'b', 'data-w': String(i) });
    E.text = el('b', {});
    E.hin = knopf('shin', { class: 'gg-btn', 'data-w': String(i) });
    E.li = el('li', {}, E.bild, E.text, E.hin);
    // the pointer goes from one edge of the tile to the other, the thing turns with it
    E.bild.addEventListener('pointermove', e => {
      if (!E.zeig) return;
      const r = E.bild.getBoundingClientRect();
      clearTimeout(E.uhr);
      E.schwingt = false;
      E.zeig(Math.round(((e.clientX - r.left) / r.width) * (WINKEL.length - 1)));
    });
    E.bild.addEventListener('pointerleave', () => E.zeig && E.zurueck());
    return E;
  }
  function buehne(E, { c, b, h }) {
    const k = IDBILD.flaeche(b, h),
      g = k.getContext('2d');
    let da = -1;
    k.className = 'd';
    E.zeig = i => {
      i = Math.max(0, Math.min(WINKEL.length - 1, i));
      if (i === da) return;
      g.clearRect(0, 0, b, h);
      g.drawImage(c, i * b, 0, b, h, 0, 0, b, h);
      da = i;
    };
    // back to where it rests, step by step
    E.zurueck = () => {
      clearTimeout(E.uhr);
      if (da === RUHT) return;
      E.zeig(da + Math.sign(RUHT - da));
      E.uhr = setTimeout(E.zurueck, 34);
    };
    E.zeig(RUHT);
    return k;
  }
  // it has just been finished: once to one side and the other, so that one sees it is a body
  function schwinge(E) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const t0 = performance.now(),
      n = WINKEL.length - 1;
    E.schwingt = true;
    requestAnimationFrame(function s(t) {
      const q = Math.min(1, (t - t0) / 2100);
      if (!E.schwingt) return;
      E.zeig(Math.round(RUHT + Math.sin(q * 2 * Math.PI) * (1 - q * 0.35) * (q < 0.5 ? n - RUHT : RUHT)));
      if (q < 1) requestAnimationFrame(s);
      else E.schwingt = false;
    });
  }
  const SAGT = { wartet: '', sucht: 'Sucht das Ding …', gefunden: 'Ausgeschnitten', rechnet: 'Macht es räumlich …' };
  function zeige(p, i) {
    const d = p.d;
    if (!KACHELN.has(p)) KACHELN.set(p, kachel(p, i));
    const E = KACHELN.get(p),
      da = d.stand === 'da',
      hier = da && steht(d),
      lesbar = !!p.bild && p.bild.lesbar,
      was = d.name || T('Ding aus einem Bild');
    if (!E.f || E.lesbar !== lesbar) {
      if (E.f) E.f.remove();
      E.lesbar = lesbar;
      E.f = lesbar ? foto(p.bild.c) : H.el('img', { src: p.klein || '', alt: '', referrerpolicy: 'no-referrer' });
      E.f.classList.add('f');
      E.bild.prepend(E.f);
    }
    if (d.M && E.M !== d.M && !da && d.stand !== 'nichts') {
      if (E.s) E.s.remove();
      E.s = foto(p.bild.c, (E.M = d.M));
      E.s.className = 's';
      E.bild.append(E.s);
    }
    if (da && E.film !== d.film) {
      if (E.d) E.d.remove();
      E.d = buehne(E, (E.film = d.film));
      E.bild.append(E.d);
      schwinge(E);
    }
    if (E.li.className !== (hier ? 'da steht' : d.stand)) E.li.className = hier ? 'da steht' : d.stand;
    const text = da ? was : d.stand === 'nichts' ? T('Hier hebt sich nichts gut ab, tippe selbst.') : T(SAGT[d.stand]);
    if (E.text.textContent !== text) E.text.textContent = text;
    const sagt = da ? T('{n}: etwas anderes aus diesem Bild nehmen', { n: was }) : T('Diese Idee ansehen');
    if (E.bild.title !== sagt) ((E.bild.title = sagt), E.bild.setAttribute('aria-label', sagt));
    const tut = hier ? T('Steht, hingehen') : T('In den Garten');
    E.hin.hidden = !da;
    if (E.hin.textContent !== tut) ((E.hin.textContent = tut), E.hin.setAttribute('aria-label', `${was}: ${tut}`));
    return E.li;
  }
  function stand(p, s) {
    p.d.stand = s;
    frisch();
  }
  function zahlen(B) {
    const n = B.pins.length,
      da = B.pins.filter(p => p.d && p.d.stand === 'da').length,
      leer = B.pins.filter(p => p.d && p.d.stand === 'nichts').length;
    return { n, da, leer, fertig: da + leer === n };
  }
  // what stays the same elements for as long as the board is open
  function feld(B, h) {
    H = h;
    const { el, knopf } = h;
    if (!B.feld) {
      const F = (B.feld = {});
      F.sagt = el('p', { class: 'wie', role: 'status' });
      F.balken = el('div', { class: 'gp-id-balken', 'aria-hidden': 'true' }, el('i'));
      F.darf = knopf('sdarf', { class: 'gg-btn pri' }, T('Alle in 3D machen, lädt einmal 20 MB'));
      F.ul = el('ul', { class: 'gp-id-samm' });
      F.alle = knopf('salle', { class: 'gg-btn pri' });
      F.fuss = el('div', { class: 'gp-id-tu' }, F.alle);
    }
    frisch(B);
    return B.feld;
  }
  function frisch(B = S.B) {
    const F = B && B.feld;
    if (!F || !H) return;
    const { n, da, leer, fertig } = zahlen(B),
      L = offen(B),
      fragt = S.fragt && !S.darf;
    F.sagt.textContent = fragt
      ? T('{n} Bilder sind da. Der Planer holt aus jedem das Ding heraus.', { n })
      : S.teil > 0 && S.teil < 1
        ? T('Lernt einmal räumlich sehen … {p} %', { p: Math.round(S.teil * 100) })
        : fertig
          ? leer
            ? T('{a} von {n} sind in 3D fertig', { a: da, n })
            : T('Alle {n} sind in 3D fertig', { n })
          : T('{a} von {n} sind in 3D fertig …', { a: da, n });
    F.balken.firstChild.style.width = `${(100 * (da + leer)) / (n || 1)}%`;
    F.balken.hidden = fertig || fragt;
    F.darf.hidden = !fragt;
    const LI = B.pins.map(zeige);
    if (LI.length !== F.ul.children.length || LI.some((e, i) => F.ul.children[i] !== e)) F.ul.replaceChildren(...LI);
    F.fuss.hidden = fragt;
    F.alle.disabled = !L.length;
    const text = !L.length && da ? T('Alle stehen im Garten') : L.length === 1 ? T('In den Garten') : L.length ? T('Alle {n} in den Garten', { n: L.length }) : T('Alle in den Garten'); // prettier-ignore
    if (F.alle.textContent !== text) F.alle.textContent = text;
  }
  function klick(w, v) {
    const B = S.B,
      p = B && v !== undefined && B.pins[+v];
    if (w === 'shin') p && (steht(p.d) ? hingehen(p.d.R) : einer(p));
    else if (w === 'salle') B && alle(B);
    else if (w === 'sdarf') ((S.darf = true), (S.fragt = false), frisch());
    else return false;
    return true;
  }
  return { S, geht, los, feld, frisch, klick, uebernimm, reihen, finde, deckung };
})();

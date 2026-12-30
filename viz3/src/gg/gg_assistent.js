// ===================== echt-bauen assistent: „Was soll es werden?“ – the assistant in the workplace (GGASSI) =====================
// Falko, 22.12.2026: „Wenn keine Bilder vorhanden, dann muss die Software Vorschläge machen oder fragen.“ A panel in the library's place
// asks at most five questions, one at a time, everything by tapping, each with „Weiß ich nicht, schlag vor“; the walls that come into
// question carry numbers in the garden and can be tapped there. Then three buildings that differ in thought: each a real one that fits
// the house as measured – tapped, it stands translucent in its place, „Hinstellen“ sets it (one step of „Rückgängig“). What decides it
// and is only assumed is asked for afterwards: „Stimmen diese Maße?“ (gg/gg_assistent_mass.js).
// All thinking is in gbau/gb_assistent.js (GBASSI, pure); here: the place read from the running model, the panel, the marks over the
// picture, the camera. Nothing runs before somebody opens it, everything is gone when it closes.
//   GGASSI.start({ haus, wand, wofuer, text })   opens it (haus: only the walls of this house; wand: this wall, 'bungalow:0')
//   GGASSI.antworte(frage, wert)                 as a tap on an answer (null: „schlag vor“) · GGASSI.zurueck(frage)
//   GGASSI.zeige(i) / .hinstellen()              a proposal shown in the garden / set
//   GGASSI.ende()                                closes it · GGASSI.stand: what it shows (tests)
import { cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GPSONNE } from '../gplan/gp_sonnenkarte.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBPASSUNG } from '../gbau/gb_passung.js';
import { GBASSI } from '../gbau/gb_assistent.js';
import { GBASSIBILD as BILD } from '../gbau/gb_assistent_bild.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGANSICHT } from './gg_ansicht.js';
export const GGASSI = (() => {
  const U = {
    an: false,
    schritt: '', // the question shown (its id) | 'suche' | 'drei' | 'steht'
    A: {}, // the answers
    W: null, // the walls as cards (GBASSI.waende)
    nr: new Map(), // wall id → its number in the garden
    ort: null,
    alt: true, // the plan changed since the place was read
    pool: null,
    schon: [],
    drei: [],
    wahl: -1,
    neu: false,
    fort: null, // { n, von, passt } while something is being worked out
    zeile: '', // what was understood of a wish, what just happened
    text: '',
    alle: false, // all walls, not only the best
    ueber: '', // the wall under the pointer
    steht: 0, // the thing just set
    lauf: 0,
    el: null,
    html: '',
    html2: '',
    fehler: '',
    ms: { waende: 0, suche: 0 },
    auf: '', // the measure whose sketch is open
    blick: null, // where the camera was last sent to (tests)
  };
  let G = null,
    off = null;
  const esc = t => G.esc(t),
    ic = (n, s) => G.ic(n, s),
    jetzt = () => performance.now(),
    pause = () => new Promise(r => setTimeout(r, 0));
  // ---------------- the place: what the pure module needs of the running model ----------------
  function pflanzen() {
    const out = [];
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const g = GPMODEL.sizeAt(e.p, 999, e.seed);
          out.push({ x: e.x, y: e.y, r: g.w / 2, tree: GPMODEL.isTree(e.p), name: e.p.name });
        }
    } catch (e) {}
    return out;
  }
  function dinge() {
    try {
      return GBBEST.dinge()
        .filter(d => d && !d.weg && !d.fehlt && d.r)
        .map(d => ({
          key: d.key,
          name: d.name,
          P: GBREGELN.corners({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]),
        }));
    } catch (e) {
      return [];
    }
  }
  function lies() {
    const L = GBAU.state.items,
      site = GPLAN.site(),
      pfl = (() => {
        try {
          return GPLAN.ready ? GPLAN.entries().map(e => ({ x: e.x, y: e.y, p: e.p, age: e.age, seed: e.seed })) : [];
        } catch (e) {
          return [];
        }
      })(),
      sonne = monat =>
        GPSONNE.hindernisse({ site, phase: window.PHASE | 0, items: L, bau: GBAU.built, pflanzen: pfl, monat });
    return {
      haeuser: GBPASSUNG.haeuser(L, 0, GBAU.built),
      tabu: GBPASSUNG.tabu(L, { id: 0 }, GBAU.built),
      site,
      items: L.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B: GBAU.built(it) })),
      plants: pflanzen(),
      dinge: dinge(),
      sonne: { sommer: sonne(6), winter: sonne(12) },
      jahr: new Date().getFullYear(),
      werk: B => (window.GBWERK && window.GBWERK.planVon ? window.GBWERK.planVon(B) : null),
    };
  }
  // a generator run in slices of a few milliseconds: the picture stays alive; a newer run of the same kind stops it → its value | null
  async function laufe(g, jedes) {
    const nr = ++U.lauf;
    let r = g.next(),
      t = jetzt();
    while (!r.done) {
      if (jetzt() - t > 12) {
        if (jedes) jedes(r.value);
        await pause();
        if (nr !== U.lauf || !U.an) return null;
        t = jetzt();
      }
      r = g.next();
    }
    return r.value;
  }
  async function liesWaende() {
    const t0 = jetzt();
    U.W = null;
    U.alt = false;
    U.pool = null;
    U.ort = lies();
    const L = await laufe(GBASSI.waendeNach(U.ort, { haus: U.A.haus || undefined }), f => {
      U.fort = f;
      if (U.schritt === 'wo' || U.schritt === 'suche') zeichne();
    });
    if (!L) return;
    U.fort = null;
    U.W = L;
    U.ms.waende = Math.round(jetzt() - t0);
    nummern();
    // a wish may name a wall: now one knows them
    if (U.text && !U.A.wo) wunschOrt();
    if (U.schritt === 'suche') suche();
    else zeichne();
  }
  function wunschOrt() {
    const w = GBASSI.wunsch(U.text, U.W);
    if (w.wo && U.A.wo === undefined) U.A.wo = w.wo;
    else if (w.haus && !U.A.haus) U.A.haus = w.haus;
  }
  // the walls in the order of their use for the purpose: the numbers in the garden
  function sortiert() {
    return (U.W || [])
      .filter(w => w.geht)
      .sort((a, b) => GBASSI.eignung(b, U.A.wofuer) - GBASSI.eignung(a, U.A.wofuer));
  }
  function nummern() {
    U.nr = new Map(sortiert().map((w, i) => [w.id, i + 1]));
  }
  const wandVon = id => (U.W || []).find(w => w.id === id) || null;
  // ---------------- the way through the questions ----------------
  const offen = () => {
    const f = GBASSI.offen(U.A);
    return f ? f.id : 'suche';
  };
  function weiter() {
    const s = offen();
    U.schritt = s;
    if (s === 'suche') suche();
    if (s === 'wo') {
      nummern();
      if (P.mode !== 'orbit') G.ansicht('vogel', { ganz: true });
    }
    zeichne();
    oben();
  }
  function antworte(frage, wert) {
    if (!U.an) return;
    if (frage === 'da') wert = Array.isArray(wert) ? wert : wert === null ? null : [wert];
    if (U.A[frage] !== wert) U.pool = null;
    U.A[frage] = wert;
    U.schon = [];
    if (frage === 'wo' && wert) blickWand(wandVon(wert));
    if (frage === 'wofuer') nummern();
    weiter();
  }
  // back to a question: its answer is open again, the others stay
  function zurueck(frage) {
    if (!U.an) return;
    geistWeg();
    const F = GBASSI.fragen(U.A).map(f => f.id),
      jetzt_ = F.includes(U.schritt) ? F.indexOf(U.schritt) : F.length,
      ziel = frage || F[Math.max(0, jetzt_ - 1)];
    U.pool = null;
    U.schon = [];
    U.lauf++;
    U.schritt = ziel;
    U.zeile = '';
    if (ziel === 'wo') G.ansicht('vogel', { ganz: true });
    if (!U.W) liesWaende();
    zeichne();
    oben();
  }
  // ---------------- the wish in words ----------------
  const kiDa = () => !!(window.KI && typeof window.KI.frage === 'function' && window.KI.ready);
  async function verstehe(text) {
    U.text = String(text || '')
      .trim()
      .slice(0, 300);
    if (!U.text) return;
    const w = GBASSI.wunsch(U.text, U.W || []);
    let ki = null;
    if (kiDa()) {
      U.zeile = 'Ich lese den Wunsch …';
      zeichne();
      try {
        const r = await window.KI.frage(GBASSI.kiFrage(U.text));
        ki = r && r.ok ? GBASSI.pruefeAntwort(r.text) : null;
      } catch (e) {}
      if (!U.an) return;
    }
    for (const k of ['wofuer', 'da', 'gross', 'mittel']) {
      const v = (ki && ki[k]) || w[k];
      if (v !== undefined) U.A[k] = v;
    }
    if (w.wo) U.A.wo = w.wo;
    if (w.haus) U.A.haus = w.haus;
    if (w.typ) U.A.typ = w.typ;
    U.pool = null;
    U.zeile =
      ki && ki.satz
        ? ki.satz
        : w.erkannt.length
          ? 'Verstanden: ' + w.erkannt.join(' · ') + '.'
          : 'Daraus werde ich nicht schlau. Tippe einfach an, was passt.';
    weiter();
  }
  // ---------------- three proposals ----------------
  async function suche() {
    if (U.alt || !U.ort) await liesWaende();
    if (!U.W || !U.an) return;
    U.schritt = 'suche';
    if (!U.pool) {
      const t0 = jetzt();
      U.fort = { n: 0, von: 0, passt: 0 };
      zeichne();
      let L = null;
      try {
        L = await laufe(GBASSI.suche(U.A, U.ort, U.W), f => {
          U.fort = f;
          zeichne();
        });
      } catch (e) {
        console.error('GGASSI', e);
        U.fehler = String((e && e.stack) || e);
        L = [];
      }
      if (!L) return;
      U.fort = null;
      U.pool = L;
      U.ms.suche = Math.round(jetzt() - t0);
    }
    andere();
  }
  // the next three; when this wall has no more: what goes at the other walls
  async function andere() {
    const D = GBASSI.drei(U.pool, U.A, U.schon);
    if (D.neu && U.A.wo && !U.pool.weit) {
      U.schritt = 'suche';
      U.fort = { n: 0, von: 0, passt: 0 };
      zeichne();
      const A = Object.assign({}, U.A, { wo: null, haus: undefined }),
        L = await laufe(GBASSI.suche(A, U.ort, U.W), f => {
          U.fort = f;
          zeichne();
        });
      if (!L) return;
      const alt = U.pool;
      U.fort = null;
      U.pool = alt.concat(L.filter(p => p.wand !== U.A.wo));
      U.pool.weit = true;
      U.zeile = `Mehr passt an dieser Wand nicht. Das hier geht nebenan.`;
      return andere();
    }
    U.drei = D.L.map(p => GBASSI.solide(p)); // natur-budget: as they will stand
    U.neu = D.neu;
    if (D.neu) {
      U.schon = [];
      U.zeile = 'Das waren alle, die passen. Hier noch einmal die besten.';
    }
    U.schon = U.schon.concat(D.L.map(p => p.id));
    U.schritt = 'drei';
    U.wahl = -1;
    zeichne();
    oben();
    if (U.drei.length) zeige(0);
  }
  function zeige(i) {
    const p = U.drei[i];
    if (!p) return;
    GBASSI.genau(p, U.ort && U.ort.werk);
    U.wahl = i;
    if (P.mode === 'top') G.ansicht('vogel');
    const ok = GGGEIST.zeige('bau', p.typ, {
      x: p.x,
      y: p.y,
      az: p.az,
      o: p.voll,
      lv: 0,
      text: 'passt hier',
      schild: false,
    });
    if (!ok) console.warn('GGASSI: keine Vorschau', p.id);
    blickAuf(p);
    zeichne();
  }
  function blickAuf(p, fest) {
    const a = (p.az * Math.PI) / 180;
    blick(
      {
        x: p.x,
        y: p.y,
        n: [-Math.cos(a), Math.sin(a)],
        w: p.B.o.w,
        d: p.B.o.d,
        h: Math.max(1, p.B.facts.first || 1),
      },
      p.form === 'garten' ? '' : p.wand.replace(/:\d+$/, ''),
      fest
    );
  }
  function geistWeg() {
    if (U.wahl >= 0) GGGEIST.weg();
    U.wahl = -1;
  }
  function hinstellen() {
    const p = U.drei[U.wahl];
    if (!p) return 0;
    geistWeg();
    const id = GBAU.add(p.typ, p.x, p.y, { az: p.az, o: Object.assign({}, p.o), genau: true, stufe: true });
    U.steht = id;
    U.schritt = 'steht';
    U.zeile = '';
    U.name = p.name;
    U.hinweise = p;
    KERN.emit('ggassi:hingestellt', { id, idee: p.idee, wand: p.wand });
    toast(`„${p.name}“ steht im Entwurf. „Rückgängig“ nimmt es wieder weg.`, 3600);
    zeichne();
    oben();
    // (its properties stand on the right now: seen from the same side, into the free part between the two panels)
    setTimeout(() => U.an && U.steht === id && blickAuf(p, U.blick), 80);
    return id;
  }
  // ---------------- the camera ----------------
  // looks at a thing (or a wall) from where its front looks to, near, with nothing standing before it, in the free part of the picture
  // beside the panel (GBASSIBILD.sicht chooses the side)
  function blick(D, haus, fest) {
    const W = stage.clientWidth || 1,
      H = stage.clientHeight || 1,
      l = U.el ? U.el.offsetWidth + 24 : 0,
      r = G.el.eig && !G.el.eig.hidden ? G.el.eig.offsetWidth + 24 : 0,
      // (the house it leans on is behind it, never before it)
      hind = GGANSICHT.hindernisse(
        !haus ? null : haus.startsWith('p:') ? { art: 'bau', id: +haus.slice(2) } : { art: 'bestand', id: haus }
      ),
      R = GGANSICHT.rein,
      B = BILD.sicht(Object.assign({ z: GGANSICHT.boden(D.x, D.y) }, D), {
        // (the Vogelblick’s own field of view: what the camera has now may still be that of the plan)
        fov: P.mode === 'orbit' ? cam.fov : 45,
        breit: Math.max(0.35, (W - l - r) / H),
        seit: (l - r) / 2 / H,
        boden: GGANSICHT.boden,
        fest,
        zu: (a, b) => hind.koerper.some(k => R.durchKoerper(a, b, k)) || hind.kronen.some(k => R.durchKrone(a, b, k)),
      });
    if (!B) return;
    U.blick = B;
    GGANSICHT.S.eigen = { az: B.az, el: B.el };
    // (fokus null: else the view would go to what is chosen, seen its own way)
    G.ansicht('vogel', { x: B.x, y: B.y, r: B.r, fokus: null });
  }
  function blickWand(w) {
    if (w)
      blick(
        {
          x: w.m[0] + w.n[0] * 0.2,
          y: w.m[1] + w.n[1] * 0.2,
          n: w.n,
          w: Math.min(3.6, w.L),
          d: 0.4,
          h: Math.max(2.4, w.hoch || 0),
        },
        w.key
      );
  }
  // ---------------- the marks over the picture: a number at every wall that comes into question ----------------
  let OV = null;
  function marken() {
    const zeigen = U.an && U.schritt === 'wo' && U.W && P.mode === 'orbit';
    if (!zeigen) {
      if (OV && !OV.root.hidden) OV.root.hidden = true;
      return;
    }
    if (!OV) {
      const root = document.createElement('div');
      root.id = 'ggassi-ov';
      root.innerHTML = '<svg aria-hidden="true"><path/><path class="an"/></svg><div></div>';
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-wand]');
        if (b) antworte('wo', b.dataset.wand);
      });
      root.addEventListener('pointerover', e => ueber(e.target.closest('[data-wand]')));
      root.addEventListener('pointerout', () => ueber(null));
      for (const k of ['pointerdown', 'pointerup', 'dblclick', 'contextmenu'])
        root.addEventListener(k, e => e.target.closest('[data-wand]') && e.stopPropagation());
      stage.appendChild(root);
      OV = {
        root,
        bahn: root.querySelector('path'),
        an: root.querySelector('.an'),
        box: root.querySelector('div'),
        k: '',
        p: '',
      };
    }
    if (OV.root.hidden) OV.root.hidden = false;
    const L = sortiert(),
      k = L.map(w => w.id).join() + '|' + U.ueber;
    if (OV.k !== k) {
      OV.k = k;
      OV.p = '';
      OV.box.innerHTML = L.map(
        (w, i) =>
          `<button type="button" data-wand="${esc(w.id)}" class="${i < 4 ? 'gut' : ''}${w.id === U.ueber ? ' an' : ''}" title="${esc(w.haus + ', ' + w.name)}">${i + 1}</button>`
      ).join('');
    }
    // (moved only when the camera has moved)
    const V = cam.matrixWorldInverse.elements,
      M = cam.projectionMatrix.elements,
      W = stage.clientWidth || 1,
      H = stage.clientHeight || 1,
      p = V.join() + M[0] + W + H;
    if (p === OV.p) return;
    OV.p = p;
    const boden = (x, y) => {
      const z = KERN.ground ? KERN.ground(x, y) : 0;
      return Number.isFinite(z) ? z : 0;
    };
    let d = '',
      da = '';
    L.forEach((w, i) => {
      const b = OV.box.children[i],
        z = boden(w.m[0] + w.n[0] * 0.8, w.m[1] + w.n[1] * 0.8),
        q = RN.punkt(RN.szene(w.m[0] + w.n[0] * 0.5, w.m[1] + w.n[1] * 0.5, z + 1.2), V, M, W, H),
        da0 = !!q && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H;
      b.hidden = !da0;
      if (da0) b.style.transform = `translate(${q[0].toFixed(0)}px,${q[1].toFixed(0)}px) translate(-50%,-50%)`;
      // the strip of ground before the wall
      const h = Math.min(w.L, 5) / 2,
        s0 = Math.max(0, Math.min(w.L - 2 * h, w.s - h)),
        E = (s, t) => [w.W.a[0] + w.e[0] * s + w.n[0] * t, w.W.a[1] + w.e[1] * s + w.n[1] * t],
        F = [E(s0, 0.1), E(s0 + 2 * h, 0.1), E(s0 + 2 * h, 1.1), E(s0, 1.1)].map(c =>
          RN.szene(c[0], c[1], boden(c[0], c[1]) + 0.05)
        ),
        P2 = RN.insBild(F, V, M, W, H);
      if (P2.length > 2) {
        if (w.id === U.ueber) da += RN.pfad(P2);
        else if (i < 4) d += RN.pfad(P2);
      }
    });
    OV.bahn.setAttribute('d', d);
    OV.an.setAttribute('d', da);
  }
  function ueber(el) {
    const id = (el && el.dataset.wand) || '';
    if (id === U.ueber) return;
    U.ueber = id;
    if (U.el)
      for (const b of U.el.querySelectorAll('.gg-assi-w')) b.classList.toggle('an', !!id && b.dataset.wand === id);
    markDirty();
  }
  // ---------------- the panel ----------------
  const zahl = v => String(v).replace('.', ',');
  const kachel = (f, w, an) =>
    `<button type="button" class="gg-assi-k${an ? ' an' : ''}" data-antwort="${f}:${w.id}" aria-pressed="${!!an}">${BILD.ic(f === 'mittel' ? 'mittel-' + w.id : w.id, 26)}<span><b>${esc(w.name)}</b><small>${esc(w.text)}</small></span></button>`;
  function wandkarte(w) {
    const nr = U.nr.get(w.id),
      gut = GBASSI.eignung(w, U.A.wofuer) > 0.6;
    return (
      `<button type="button" class="gg-assi-w${U.ueber === w.id ? ' an' : ''}" data-wand="${esc(w.id)}"><span class="gg-assi-wb">${BILD.wand(w)}<i>${nr}</i></span>` +
      `<span class="gg-assi-wt"><b>${esc(w.name.charAt(0).toUpperCase() + w.name.slice(1))}</b> <em>${esc(w.haus)}</em>` +
      `<small>${BILD.ic('sonne', 13)}Juni ${zahl(w.sommer)} h, Dezember ${zahl(w.winter)} h</small>` +
      `<small>${BILD.ic('tiefe', 13)}${w.tiefe >= 8 ? 'über 8' : zahl(w.tiefe)} m frei${w.bis && w.tiefe < 8 ? ' bis ' + (w.bis === 'Grenze' ? 'zur Grenze' : w.bis === 'Bach' ? 'zum Bach' : w.bis === 'Baum' ? 'zum Baum' : esc(w.bis)) : ''}</small>` +
      `<small>${BILD.ic('hoehe', 13)}${w.hoch ? `Dachrand ${zahl(w.hoch.toFixed(2))} m${w.first ? ', am First ' + zahl(w.first.toFixed(2)) + ' m' : ''} hoch` : 'kein Dachüberstand'}</small>` +
      `<u class="${gut ? 'ok' : ''}">${esc(GBASSI.wort(w, U.A.wofuer))}${w.nur ? ' · nur frei davor' : ''}</u></span></button>`
    );
  }
  function htmlWo() {
    if (!U.W) return warte(`Ich messe die Wände aus${U.fort ? ` – ${U.fort.n} von ${U.fort.von}` : ''} …`, U.fort);
    const L = sortiert(),
      nur = U.A.haus,
      zu = U.W.filter(w => !w.geht && w.L >= 1.6);
    if (!L.length)
      return `<p class="gg-note warn"><span>Hier ist an keiner Wand Platz: ${esc(zu.map(w => w.name + ' – ' + w.grund).join('; ') || 'die Wände sind zu schmal')}.</span></p>`;
    let h = '';
    if (nur || U.alle) {
      // house by house
      for (const k of [...new Set(L.map(w => w.key))]) {
        const M = L.filter(w => w.key === k);
        if (!nur) h += `<h5 class="gg-mono">${esc(M[0].haus)}</h5>`;
        h += M.map(wandkarte).join('');
      }
    } else h += L.slice(0, 4).map(wandkarte).join('');
    if (!nur)
      h += `<button type="button" class="gg-btn sm gg-assi-alle" data-as="alle">${U.alle ? 'Nur die besten Plätze' : `Alle ${L.length} Wände zeigen`}</button>`;
    if ((nur || U.alle) && zu.length)
      h += `<h5 class="gg-mono">Hier geht es nicht</h5><ul class="gg-assi-zu">${zu.map(w => `<li><b>${esc((nur ? '' : w.haus + ', ') + w.name)}</b> ${esc(w.grund)}</li>`).join('')}</ul>`;
    return h;
  }
  const warte = (t, f) =>
    `<div class="gg-assi-warte"><p>${esc(t)}</p><i style="--v:${f && f.von ? Math.round((100 * f.n) / f.von) : 4}%"></i></div>`;
  // the three side by side as pictures (all of them always in sight), below them the one chosen with its reasons
  const reiter = (p, i) =>
    `<button type="button" role="tab" class="gg-assi-t${i === U.wahl ? ' an' : ''}" data-vorschlag="${i}" aria-selected="${i === U.wahl}" title="${esc(p.gedanke)}"><span>${BILD.bau(p, wandVon(p.wand))}</span><b>${esc(p.name)}</b></button>`;
  function htmlDrei() {
    const D = U.drei,
      p = D[U.wahl] || D[0],
      A = GBASSI._;
    if (!p)
      return `<p class="gg-note warn"><span>Mit diesen Antworten passt hier nichts, ohne eine Regel zu verletzen. Ändere oben eine Antwort: eine andere Wand, eine kleinere Größe oder ein größeres Vorhaben.</span></p>`;
    const T = p.arbeit,
      B = p.B;
    return (
      `<div class="gg-assi-3" role="tablist" aria-label="Vorschläge">${D.map(reiter).join('')}</div><div class="gg-assi-l gg-assi-vd">` +
      `<p class="gg-assi-vn"><b>${esc(p.gedanke)}</b> · ${esc(p.ort)} · ${zahl(B.o.w)} × ${zahl(B.o.d)} m</p>` +
      `<dl class="gg-assi-vz"><div><dt>${A.eur(p.preis.v)}</dt><dd>${p.preis.holz ? 'mit eigenem Holz' : 'Material, gekauft'}</dd></div>` +
      `<div><dt>${esc(GBASSI.tageZeile(T).replace(' zu viert', ''))}</dt><dd>zu viert</dd></div>` +
      `<div class="s${p.schwer.stufe}"><dt>${esc(p.schwer.name)}</dt><dd>${esc(p.schwer.gruende[0] || 'wenige Teile')}</dd></div></dl>` +
      `<p>${esc(p.warum)}</p><p class="ab"><b>Ehrlich gesagt:</b> ${esc(p.aber)}</p>` +
      (p.fachmann ? '<p class="gg-fein">Vor dem Bauen einen Zimmermann oder Statiker fragen.</p>' : '') +
      `<p class="gg-fein">${U.pool.geprueft ? `${U.pool.geprueft} Bauten durchgerechnet, ${U.pool.length} passen. ` : ''}Preise grob nach 2026. Arbeitstage ${T.quelle === 'werkplan' ? `aus dem Bauplan mit ${T.schritte} Schritten` : 'nach Faustwerten'}, angenommen${T.warten ? `; dazu ${T.warten} ${T.warten === 1 ? 'Tag' : 'Tage'}, in denen Beton und Farbe trocknen` : ''}.</p></div>`
    );
  }
  function htmlSteht() {
    const M = window.GGASSIMASS,
      l = M ? M.html(U.steht) : '';
    return (
      `<h3>${M ? esc(M.titel()) : 'Es steht!'}</h3>` +
      // (what a measure changed stays in sight while the list below it is moved)
      ((M && M.satz()) ||
        (M && M.U.auf
          ? ''
          : `<p class="gg-note ok">${ic('check', 14)}<span>„${esc(U.name || '')}“ steht im Entwurf. Rechts lässt sich alles verändern.</span></p>`)) +
      `<div class="gg-assi-l">${l}</div>`
    );
  }
  // the answers given so far: a tap takes one back
  function antworten() {
    const F = GBASSI.fragen(U.A),
      h = F.filter(f => U.A[f.id] !== undefined && f.id !== U.schritt)
        .map(f => {
          const v = U.A[f.id],
            w = f.id === 'wo' ? wandVon(v) : null,
            t =
              v === null
                ? f.kurz + ' egal'
                : f.id === 'wo'
                  ? w
                    ? w.haus + ', ' + w.name
                    : 'Wand'
                  : f.id === 'da'
                    ? v
                        .map(k =>
                          f.wahl
                            .find(q => q.id === k)
                            .name.split(' ')[0]
                            .replace('Neues', 'Glas')
                            .replace('Alte', 'Alte Fenster')
                        )
                        .join(', ')
                    : (f.id === 'mittel' ? 'Aufwand ' : '') +
                      f.wahl.find(q => q.id === v).name.replace(/^./, c => (f.id === 'mittel' ? c.toLowerCase() : c));
          return `<button type="button" class="gg-chip sm" data-zurueck="${f.id}" title="${esc(f.kurz)} ändern">${esc(t)}</button>`;
        })
        .join('');
    return h ? `<div class="gg-row gg-assi-ant">${h}</div>` : '';
  }
  function zeichne(jetzt) {
    if (!U.an || !U.el) return;
    const F = GBASSI.fragen(U.A),
      f = F.find(q => q.id === U.schritt),
      i = f ? F.indexOf(f) : F.length;
    let h =
        `<header class="gg-assi-h"><button type="button" class="gg-sq sm" data-as="zurueck" title="Eine Frage zurück" aria-label="Zurück"${U.schritt === 'wofuer' ? ' disabled' : ''}>${ic('left', 13)}</button>` +
        `<span class="gg-assi-f" role="img" aria-label="${f ? `Frage ${i + 1} von ${F.length}` : 'Vorschläge'}">${F.map((q, k) => `<i class="${k < i ? 'fertig' : k === i ? 'jetzt' : ''}"></i>`).join('')}</span>` +
        `<button type="button" class="gg-sq sm" data-as="zu" title="Assistent schließen (Esc)" aria-label="Schließen">${ic('x', 13)}</button></header>` +
        antworten(),
      fuss = '';
    if (U.zeile) h += `<p class="gg-note"><span>${esc(U.zeile)}</span></p>`;
    if (f) {
      h += `<h3>${esc(f.titel)}</h3><p class="gg-leise">${esc(f.id === 'wo' && !U.W ? 'Einen Augenblick.' : f.hilfe)}</p>`;
      if (f.id === 'wo') h += `<div class="gg-assi-l">${htmlWo()}</div>`;
      else
        h += `<div class="gg-assi-g${f.wahl.length < 4 ? ' eins' : ''}">${f.wahl.map(w => kachel(f.id, w, f.mehrere && (U.da || []).includes(w.id))).join('')}</div>`;
      if (f.id === 'wofuer')
        h += `<form class="gg-assi-wunsch"><input type="text" maxlength="300" placeholder="oder sag es in deinen Worten …" aria-label="Wunsch in Worten" autocomplete="off" enterkeyhint="go"><button type="submit" class="gg-sq" title="Los" aria-label="Los">${ic('right', 13)}</button></form>`;
      if (f.mehrere)
        fuss += `<button type="button" class="gg-btn pri" data-as="da"${(U.da || []).length ? '' : ' disabled'}>Weiter</button>`;
      fuss += `<button type="button" class="gg-btn gg-assi-egal" data-as="egal">${BILD.ic('egal', 16)}Weiß ich nicht, schlag vor</button>`;
    } else if (U.schritt === 'suche') {
      h += '<h3>Ich rechne nach, was passt</h3>';
      h += warte(
        U.fort && U.fort.von
          ? `${U.fort.n} von ${U.fort.von} Bauten geprüft, ${U.fort.passt} passen.`
          : 'Ich sehe mir den Platz an …',
        U.fort
      );
    } else if (U.schritt === 'drei') {
      h += `<h3>${U.drei.length === 3 ? 'Drei Bauten, die hier passen' : U.drei.length ? 'Das passt hier' : 'Hier passt nichts'}</h3>${htmlDrei()}`;
      fuss = U.drei.length
        ? `<button type="button" class="gg-btn acc" data-as="hin">Hinstellen</button><button type="button" class="gg-btn" data-as="andere">Drei andere</button>`
        : `<button type="button" class="gg-btn" data-as="neu">Von vorn</button>`;
    } else if (U.schritt === 'steht') {
      h += htmlSteht();
      fuss = `<button type="button" class="gg-btn pri" data-as="zu">Fertig</button><button type="button" class="gg-btn" data-as="neu">Noch etwas bauen</button>`;
    }
    // (while somebody types nothing is drawn anew under the fingers)
    const inp = document.activeElement,
      tippt = !!inp && inp.tagName === 'INPUT' && U.el.contains(inp) && !(jetzt && inp.closest('.gg-assi-m'));
    if (h !== U.html && !tippt) {
      const l = U.el.querySelector('.gg-assi-l'),
        top = l ? l.scrollTop : 0;
      U.html = h;
      U.el.querySelector('.gg-assi-b').innerHTML = h;
      const l2 = U.el.querySelector('.gg-assi-l'),
        auf = l2 && l2.querySelector('.gg-assi-m.auf');
      if (l2) l2.scrollTop = top;
      // the measure one is at stands at the top of the list
      if (auf && U.auf !== auf.firstChild.dataset.mass)
        l2.scrollTop += auf.getBoundingClientRect().top - l2.getBoundingClientRect().top - 2;
      U.auf = auf ? auf.firstChild.dataset.mass : '';
    }
    if (fuss !== U.html2) {
      U.html2 = fuss;
      const el = U.el.querySelector('footer');
      el.innerHTML = fuss;
      el.hidden = !fuss;
    }
    U.el.dataset.schritt = U.schritt;
    markDirty();
  }
  const oben = () => {
    const l = U.el && U.el.querySelector('.gg-assi-l');
    if (l) l.scrollTop = 0;
  };
  function klick(e) {
    const t = e.target,
      a = t.closest('[data-antwort]'),
      w = t.closest('[data-wand]'),
      z = t.closest('[data-zurueck]'),
      v = t.closest('[data-vorschlag]'),
      b = t.closest('[data-as]');
    if (a) {
      const [f, id] = a.dataset.antwort.split(':');
      if (f === 'da') {
        U.da = (U.da || []).includes(id) ? U.da.filter(q => q !== id) : (U.da || []).concat(id);
        return zeichne();
      }
      U.zeile = '';
      return antworte(f, id);
    }
    if (w) return antworte('wo', w.dataset.wand);
    if (z) return zurueck(z.dataset.zurueck);
    if (v) return zeige(+v.dataset.vorschlag);
    if (window.GGASSIMASS && window.GGASSIMASS.klick(t, U.steht)) return zeichne(true);
    if (!b) return;
    const k = b.dataset.as;
    if (k === 'zu') ende();
    else if (k === 'zurueck') zurueck();
    else if (k === 'egal') {
      U.zeile = '';
      antworte(U.schritt, null);
    } else if (k === 'da') antworte('da', U.da.slice());
    else if (k === 'alle') {
      U.alle = !U.alle;
      zeichne();
      oben();
    } else if (k === 'hin') hinstellen();
    else if (k === 'andere') {
      U.zeile = '';
      geistWeg();
      if (U.alt || !U.pool) suche();
      else andere();
    } else if (k === 'neu') start({ haus: U.A.haus });
  }
  function panel() {
    if (U.el) return;
    const el = document.createElement('aside');
    el.id = 'ggassi';
    el.setAttribute('aria-label', 'Assistent: Was soll es werden?');
    el.innerHTML = '<div class="gg-assi-b"></div><footer hidden></footer>';
    G.el.bib.after(el);
    U.el = el;
    el.addEventListener('click', klick);
    el.addEventListener('submit', e => {
      e.preventDefault();
      const i = el.querySelector('.gg-assi-wunsch input'),
        t = i.value;
      i.blur();
      verstehe(t);
    });
    el.addEventListener('pointerover', e => ueber(e.target.closest('[data-wand]')));
    el.addEventListener('pointerleave', () => ueber(null));
    // what happens in the panel stays there
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    // typing: the keys stay in the field; Esc leaves it
    el.addEventListener('keydown', e => {
      if (e.target.tagName !== 'INPUT') return;
      if (e.key === 'Escape' || (e.key === 'Enter' && e.target.closest('.gg-assi-m'))) e.target.blur();
      e.stopPropagation();
    });
    // a measure put in (Enter or leaving its field); while a button is being pressed the panel is drawn anew only after the click
    let druck = false,
      spaet = false;
    el.addEventListener('pointerdown', () => (druck = true), true);
    addEventListener(
      'pointerup',
      () => {
        if (druck)
          setTimeout(() => {
            druck = false;
            if (spaet) zeichne(true);
            spaet = false;
          }, 30);
      },
      true
    );
    el.addEventListener('change', e => {
      if (!e.target.matches('.gg-assi-m input') || !window.GGASSIMASS) return;
      if (!window.GGASSIMASS.eingabe(e.target, U.steht)) return;
      if (druck) spaet = true;
      else zeichne(true);
    });
    // a button clicked with the mouse does not keep the keys (as in the frame)
    el.addEventListener('click', e => {
      const b = e.detail > 0 && e.target.closest('button');
      if (b && document.activeElement === b) b.blur();
    });
  }
  // ---------------- on and off ----------------
  function start(o = {}) {
    if (!G) return false;
    if (!G.on) G.start();
    if (!G.on) return false;
    geistWeg();
    panel();
    G.arm(null);
    G.waehle(null);
    U.an = true;
    U.A = {};
    if (o.haus) U.A.haus = o.haus;
    if (o.wand) U.A.wo = o.wand;
    if (o.wofuer) U.A.wofuer = o.wofuer;
    U.da = [];
    U.schon = [];
    U.drei = [];
    U.pool = null;
    U.zeile = '';
    U.text = '';
    U.alle = false;
    U.steht = 0;
    U.html = U.html2 = '';
    U.schritt = offen();
    U.el.hidden = false;
    document.body.dataset.ggassi = '1';
    if (!off) off = KERN.tick(marken, 'gg/gg_assistent');
    if (P.mode !== 'orbit') G.ansicht('vogel', { ganz: true });
    zeichne();
    liesWaende();
    if (o.text) verstehe(o.text);
    KERN.emit('ggassi:an', { haus: o.haus || null });
    return true;
  }
  function ende() {
    if (!U.an) return;
    geistWeg();
    U.an = false;
    U.lauf++;
    U.W = U.ort = U.pool = null;
    U.drei = [];
    U.ueber = '';
    document.body.dataset.ggassi = '';
    if (U.el) U.el.hidden = true;
    if (OV) OV.root.hidden = true;
    if (off) off();
    off = null;
    G.neu();
    markDirty();
  }
  // the assistant for the thing chosen: its measures (gg/gg_assistent_mass.js)
  function masse(id) {
    if (!start()) return false;
    U.steht = id;
    U.schritt = 'steht';
    U.lauf++;
    const it = GBAU.state.items.find(q => q.id === id);
    U.name = it ? GBAU.built(it).facts.name : '';
    zeichne();
    GBAU.select(id);
    return true;
  }
  // ---------------- the entries: on top of the library, in the properties of a house ----------------
  const hausSel = s => {
    if (!s) return null;
    if (s.art === 'bestand' || s.art === 'pavillon') {
      const k = s.art === 'pavillon' ? 'pavillon' : s.id;
      return GBPASSUNG.haeuser([], 0, GBAU.built).some(h => h.key === k && h.W.length) ? k : null;
    }
    if (s.art !== 'bau') return null;
    const it = GBAU.state.items.find(q => q.id === s.id),
      B = it && GBAU.built(it);
    return B && B.facts.geschlossen && !B.facts.anbau ? 'p:' + it.id : null;
  };
  function eingang() {
    const bib = G.el.bib;
    if (!bib || bib.querySelector('.gg-assi-start')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gg-assi-start';
    b.title = 'Fünf kurze Fragen, dann drei Vorschläge, die wirklich passen';
    b.innerHTML = `${BILD.ic('assistent', 20)}<span><b>Was soll es werden?</b><small>fünf Fragen</small></span>${ic('right', 13)}`;
    b.addEventListener('click', () => start());
    const kopf = bib.querySelector('.gg-bh');
    if (kopf) kopf.after(b);
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    G = GG;
    KERN.on('gg:modus', d => {
      if (d && d.on) eingang();
      else ende();
    });
    if (GG.on) eingang();
    GG.eigenschaften.teil({
      id: 'assi',
      order: 11,
      fuer: s => !U.an && !!hausSel(s),
      html: () =>
        `<button type="button" class="gg-btn gg-assi-anbau" data-assi="anbau" title="Fünf kurze Fragen, dann drei Vorschläge, die an dieses Haus passen">${BILD.ic('assistent', 18)}<span>Etwas anbauen …</span>${ic('right', 11)}</button>`,
      klick: (t, s) => {
        if (t.closest('[data-assi="anbau"]')) start({ haus: hausSel(s) });
      },
    });
    GG.taste(
      'escape',
      () => {
        ende();
        return true;
      },
      { wenn: () => U.an, fenster: 'ggassi' }
    );
    // (natur-ordnung: „Was soll es werden?“ stands on the shelf „Bauten“ and explains itself – the window of the „?“ keeps to the gestures)
    // the plan changed under it: the place is read anew before the next look
    for (const k of ['gbau:geaendert', 'gbau:entwurf', 'phase'])
      KERN.on(k, () => {
        U.alt = true;
        if (U.an && U.schritt === 'steht') zeichne();
      });
  });
  return {
    start,
    ende,
    antworte,
    zurueck,
    verstehe,
    zeige,
    hinstellen,
    masse,
    zeichne,
    get an() {
      return U.an;
    },
    get U() {
      return U;
    },
    get stand() {
      return {
        an: U.an,
        schritt: U.schritt,
        A: Object.assign({}, U.A),
        waende: U.W ? U.W.length : null,
        drei: U.drei.map(p => ({
          id: p.id,
          name: p.name,
          typ: p.typ,
          form: p.form,
          wand: p.wand,
          eur: p.preis.v,
          tage: p.arbeit.tage,
          gr: p.gr,
        })),
        wahl: U.wahl,
        steht: U.steht,
        zeile: U.zeile,
        fehler: U.fehler,
        ms: Object.assign({}, U.ms),
      };
    },
  };
})();
window.GGASSI = GGASSI;

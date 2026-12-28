// ===================== luftbild (22.12.2026): the official aerial photo over the plan, today put right against it (GGLUFT) =====================
// Falko, 22.12.2026, 20:39: „Bzgl. Karten und Gebäudeanordnung Vergleich mit Karten und Satelliten Daten bzw. ermögliche leichtes korrigieren
// später im Planer“.
//   · a tool of the plan's row, „Luftbild“ (registered through window.GGQ): the photo lies on the ground under the plan's outlines and names, a
//     slider goes from the model to the photo. Picture: extra/luftbild (128 × 128 m in world coordinates, 07.04.2024, © GDI-Th, dl-de/by-2-0),
//     loaded when it is first asked for. It is an image element over the picture of the plan, laid on the ground with the projection the
//     plan's overlay hands to its hooks (as gg/gg_sonne.js does) – no texture, no shader.
//   · what the model has today in lines over it: the houses, the small things, the crowns, the neighbours' buildings, brook and track.
//   · while the photo is on, a house, a small thing or a tree that is dragged (or pushed with the arrow keys, turned with R by 1°) is put
//     right: it says where it really stands, for every draft and the game (gg/gg_bestand.js asks GGLUFT.richtig).
//   · the garden as drawn is turned against the photo; a button shows it like that (?lage=alt, core/gartenrahmen.js) and at its real
//     place again.
//   · V22g (Falko, 22.12.2026, 21:24: „Ich brauche eine Möglichkeit Gebäude zu verschieben und auch Zäune. Die Grundstücksgrenze selbst allerdings
//     auch, um sie genau zu korrigieren“): what a drag takes is chosen in the bar – „Häuser und Dinge“, „Zäune“, „Grenze“. Fences and border show
//     their corners as handles: a corner is dragged (or pushed with the arrow keys), a drag at a side sets a new one, Entf takes the chosen one
//     out; the lengths of the sides, area and girth are written beside. Everything is one step of „Rückgängig“ and is kept with the plan of the
//     site (world/siteplan.js: fences, heute.grenze). Lawn and hedges along the border follow when the page is loaded anew.
// ?luftbild (with ?modus=garten): the garden mode opens in the plan with the photo on.
//   · v27-menue (Falko, 23.12.2026, 17:33: „bestehende Bäume, wenn ich sie sehe, umsetzen … Auch auf den Nachbargrundstücken … Bäume aller Couleur möchte ich
//     setzen können, um erstmal den heutigen Stand hinzubekommen“): „Bäume“ – every crown in the picture can be taken hold of and dragged, the neighbours' too,
//     nothing else is in the way; the library lies open at the kinds of a tree that stands already, a click sets one. The shelf „Heute“ leads here.
//   GGLUFT.zeige(bool) · .mix(0 … 100) · .was('dinge' | 'baum' | 'zaun' | 'grenze') · .oeffne('baum', { x, y }) · .richtig · .nurBaeume · .zustand() (tests)
import { $, BASE, COARSE, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BUILD, bldRects, rectCorners } from '../core/geo.js';
import { LAGE } from '../core/gartenrahmen.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { STREAM } from '../garden/stream_geo.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBBESTREIN } from '../gbau/gb_bestand_rein.js';
import { GGBEST } from './gg_bestand.js';
import { GGECKEN } from './gg_ecken.js';
import { SITELAGE } from '../garden/site_lage.js';
import { FENCE_KINDS } from '../garden/fences.js';
import { toast } from '../audio/audio.js';
import { GGORD } from './gg_ordnung.js';
import { GGFINGER } from './gg_finger.js';
export const GGLUFT = (() => {
  // where the photo lies: its edges in world coordinates
  const X0 = -64,
    X1 = 64,
    Y0 = -60,
    Y1 = 68;
  const U = {
    an: false,
    mix: 65,
    bild: null,
    da: false,
    pan: null,
    panKey: '',
    auto: QS.has('luftbild'),
    war: false,
    linien: null, // brook and track, worked out once
    t: 0,
    was: 'dinge',
    wahl: null, // the corner chosen: { l: number of the line, i: its corner } (i −1: the line alone)
    zug: null, // a drag under way: { l, i, P } – the line with the corner where the pointer is
    masse: '',
    schritt: null, // the last step of „Rückgängig“ (pushes that follow at once are the same one)
    n: 0, // changes of the border in this session (the lawn follows when the page is loaded anew)
    wort: 0, // when the word about the garage was last said
    vor: false, // „Vorher“ was switched on for the photo
    ueber: null, // v27-menue: the tree under the pointer while only trees are taken
    neu: null, // … and the one that a click would set
  };
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const modusAn = () => !!(GBAU.on || rahmen());
  const plan = () => P.mode === 'top';
  // corners are dragged (fences, border) – with houses, things and trees the plan's own hooks take what is under the pointer (gg/gg_bestand.js)
  const ecken = () => U.was === 'zaun' || U.was === 'grenze';
  // ---------------- the picture ----------------
  function bild() {
    if (U.bild) return U.bild;
    const el = new Image();
    el.className = 'gg-luft-bild';
    el.alt = '';
    el.setAttribute('aria-hidden', 'true');
    el.draggable = false;
    el.style.display = 'none';
    el.onload = () => {
      U.da = true;
      neuZeichnen();
    };
    el.src = BASE + 'luftbild/garten.jpg';
    const svg = $('topsvg');
    if (svg && svg.parentNode) svg.parentNode.insertBefore(el, svg);
    else stage.appendChild(el);
    U.bild = el;
    return el;
  }
  function neuZeichnen() {
    if (plan() && SITEPLAN.S && SITEPLAN.S.on) {
      applyCam();
      SITEPLAN.drawOverlay();
    }
  }
  // ---------------- the model of today in lines ----------------
  function linien() {
    if (U.linien) return U.linien;
    const bach = [[], []],
      weg = [[], []];
    for (let t = -70; t <= 86; t += 2) {
      const c = STREAM.cOff(t),
        p = STREAM.pathOff(t);
      bach[0].push(STREAM.wpt(t, c - STREAM.WT));
      bach[1].push(STREAM.wpt(t, c + STREAM.WT));
      weg[0].push(STREAM.wpt(t, p - 1.9));
      weg[1].push(STREAM.wpt(t, p + 1.9));
    }
    return (U.linien = { bach, weg });
  }
  const punkte = (L, pr) =>
    L.map(p => {
      const q = pr(p[0], p[1], 0.05);
      return q[0].toFixed(1) + ',' + q[1].toFixed(1);
    }).join(' ');
  function umrisse(pr) {
    let h = '';
    const poly = (L, cls) => (h += `<polygon class="${cls}" points="${punkte(L, pr)}"/>`),
      zug = (L, cls) => (h += `<polyline class="${cls}" points="${punkte(L, pr)}"/>`),
      Z = linien();
    for (const l of Z.weg) zug(l, 'gg-luft-weg');
    for (const l of Z.bach) zug(l, 'gg-luft-bach');
    // (v27-menue: a neighbour's building that is a thing of its own has its outline where it stands now, no second one where it stood)
    const NB = nebenan(),
      neu = ersetzt(NB);
    (window.SITE.neigh || []).forEach((p, i) => neu.has(i) || poly(p, 'gg-luft-nb'));
    for (const d of [...GBBEST.dinge().filter(d => !istNb(d)), ...NB])
      if (!d.weg && !d.fest) poly(rectCorners(d.r), istNb(d) ? 'gg-luft-nb eigen' : 'gg-luft-ding');
    // the slab with the garage of today; the garage by the workshop comes with the pavilion only
    const spaeter = (window.PHASE | 0) > 0 || (window.GARAGE && window.GARAGE.stand === 'neu');
    poly(rectCorners(LAGE.kasten([0, 4, 0, 4])), 'gg-luft-haus');
    for (const k of GBBEST.KEYS) {
      if (!BUILD[k] || BUILD[k].weg || GBBEST.fehlt(k) || (k === 'garage' && !spaeter)) continue;
      for (const r of bldRects(BUILD[k])) poly(rectCorners(r), 'gg-luft-haus');
    }
    // (only trees: they stand on top, the rest steps back)
    return U.was === 'baum' ? `<g class="gg-luft-blass">${h}</g>${kronen(pr)}` : kronen(pr) + h;
  }
  // the neighbours' buildings that can be moved: no things of the garden, dinge({ nachbar: true }) gives them (gbau/gb_bestand.js)
  const istNb = d => !!d.nachbar || /^h:nb-/.test(d.key),
    nebenan = () => GBBEST.dinge({ nachbar: true }).filter(istNb);
  // the outlines of SITE.neigh that such a building stands for: their numbers, worked out once from where it stood at first
  let NACHB = null;
  function ersetzt(D) {
    if (NACHB && NACHB.n === D.length) return NACHB.S;
    const S = new Set(),
      in_ = (x, y, Q) => {
        let i = false;
        for (let a = 0, b = Q.length - 1; a < Q.length; b = a++)
          if (Q[a][1] > y !== Q[b][1] > y && x < ((Q[b][0] - Q[a][0]) * (y - Q[a][1])) / (Q[b][1] - Q[a][1]) + Q[a][0])
            i = !i;
        return i;
      };
    (window.SITE.neigh || []).forEach((p, i) => {
      const mx = p.reduce((s, q) => s + q[0], 0) / p.length,
        my = p.reduce((s, q) => s + q[1], 0) / p.length;
      if (
        D.some(d => {
          const H = window.HEUTE && window.HEUTE.get(d.key.slice(2)),
            r = (H && H.r0) || d.r;
          return in_(r.c[0], r.c[1], p) || in_(mx, my, rectCorners(r));
        })
      )
        S.add(i);
    });
    NACHB = { n: D.length, S };
    return S;
  }
  // the crowns as dotted circles, all in the picture (the neighbours' and those round it too: gg/gg_bestand.js baeume({ kasten })); while only trees are taken
  // each has a dot for its trunk, and the one that would be taken is drawn full
  function kasten() {
    const r = stage.getBoundingClientRect(),
      Q = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]
        .map(([u, v]) => SITEPLAN.ground({ clientX: r.left + u * r.width, clientY: r.top + v * r.height }))
        .filter(Boolean);
    if (Q.length < 4) return null;
    const X = Q.map(q => q[0]),
      Y = Q.map(q => q[1]);
    // (at most the picture: beyond it the wood has thousands)
    return [
      Math.max(X0, Math.min(...X)),
      Math.min(X1, Math.max(...X)),
      Math.max(Y0, Math.min(...Y)),
      Math.min(Y1, Math.max(...Y)),
    ];
  }
  function kronen(pr) {
    const nur = U.was === 'baum',
      K = nur ? kasten() : null; // (with houses, fences and border only the garden's own, as ever)
    let h = '',
      an = false;
    const kreis = (x, y, r, cls) => {
      const c = pr(x, y, 0.05),
        e = pr(x + r, y, 0.05),
        xy = `cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}"`;
      h += `<circle class="gg-luft-baum${cls}" ${xy} r="${Math.hypot(e[0] - c[0], e[1] - c[1]).toFixed(1)}"/>`;
      return xy;
    };
    const baum = b => {
      const hier = nur && U.ueber === b.idx,
        xy = kreis(b.x, b.y, b.r, (nur ? ' nur' : '') + (hier ? ' an' : ''));
      if (hier) an = true;
      if (nur) h += `<circle class="gg-luft-stamm" ${xy} r="2.2"/>`;
    };
    for (const b of GGBEST.baeume(K ? { kasten: K } : undefined)) if (!b.weg && !b.fehlt) baum(b);
    // (beyond the edge of the photo only the one under the pointer)
    const q = nur && U.ueber != null && !an ? GBBEST.baum(U.ueber) : null;
    if (q) baum(q);
    if (nur && U.neu && GGBEST.hand.art() === U.neu.art) {
      const m = GGBEST.inDerHand ? GGBEST.inDerHand() : null; // (as large as it will stand: the wheel chooses, v27-arten)
      kreis(U.neu.x, U.neu.y, (m && m.r) || GBBESTREIN.ARTEN[U.neu.art].r || 3, ' nur neu');
    }
    return h;
  }
  // the plan's overlay calls its hooks at every redraw (it looks straight down: three corners give place, size and turn of the picture)
  function draw(pr) {
    const el = U.bild;
    if (!U.an || !modusAn() || !plan()) {
      if (el) el.style.display = 'none';
      return '';
    }
    if (U.da) {
      const w = el.naturalWidth || 1024,
        h = el.naturalHeight || 1024,
        a = pr(X0, Y1, 0.05),
        b = pr(X1, Y1, 0.05),
        d = pr(X0, Y0, 0.05),
        m = [(b[0] - a[0]) / w, (b[1] - a[1]) / w, (d[0] - a[0]) / h, (d[1] - a[1]) / h, a[0], a[1]];
      // (on the flight into the plan the camera still looks at an angle: no picture until it looks straight down)
      const gu = Math.hypot(m[0], m[1]),
        gv = Math.hypot(m[2], m[3]);
      if (
        !m.every(Number.isFinite) ||
        Math.abs(gu - gv) > gu * 0.02 ||
        Math.abs(m[0] * m[2] + m[1] * m[3]) > gu * gv * 0.02
      )
        el.style.display = 'none';
      else {
        el.style.transform = 'matrix(' + m.map(v => v.toFixed(5)).join(',') + ')';
        el.style.opacity = (U.mix / 100).toFixed(2);
        el.style.display = U.mix > 0 ? 'block' : 'none';
      }
    }
    return umrisse(pr) + griffe(pr);
  }
  SITEPLAN.hooks.push({ draw });
  // ---------------- corners: the border and the fences of today ----------------
  const de = (v, n = 1) => v.toFixed(n).replace('.', ','),
    tausend = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.');
  // the lines whose corners can be taken now: [{ P, zu, name }] in world coordinates
  let vorlage = null; // the site's border with only the corners it needs { key, P }
  function grenzeJetzt() {
    if (SITELAGE.fix[SITELAGE.art]) return GBLAGE.garten.map(p => [p[0], p[1]]);
    const key = GBLAGE.grenzeKey + '|' + GBLAGE.garten.length;
    if (!vorlage || vorlage.key !== key) vorlage = { key, P: GGECKEN.vereinfacht(GBLAGE.garten, 0.3) };
    return vorlage.P.map(p => [p[0], p[1]]);
  }
  function zuege() {
    if (U.was === 'grenze') return [{ P: grenzeJetzt(), zu: true }];
    if (U.was === 'zaun') return SITEPLAN.zaeune().map(f => ({ P: f.pts, zu: false, f }));
    return [];
  }
  const griffM = () => (COARSE ? 22 : 12) * SITEPLAN.wpp(); // how near a corner must be, in metres of this zoom
  function treffer(gp) {
    let best = null;
    zuege().forEach((z, l) => {
      const t = GGECKEN.nah(z.P, z.zu, gp, griffM());
      if (
        t &&
        (!best || (t.ecke != null && best.ecke == null) || (t.ecke == null && best.ecke == null && t.d < best.d))
      )
        best = { ...t, l };
    });
    return best;
  }
  const rund = p => {
    const q = GBLAGE.an ? p : [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
    return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000];
  };
  // one change of the plan of the site, kept in this browser, one step of „Rückgängig“; gleich: pushes with this mark that follow at once are
  // the same step
  function schritt(name, tu, gleich = '') {
    const vor0 = SITEPLAN.siteState(),
      war = JSON.stringify(vor0),
      t = performance.now();
    tu();
    const nach = SITEPLAN.siteState();
    if (JSON.stringify(nach) === war) return false;
    SITEPLAN.sichere();
    const L = U.schritt,
      G = rahmen();
    if (L && gleich && L.gleich === gleich && t - L.t < 1500 && L.war === war) L.s.nach = nach;
    else {
      const s = {
        name,
        vor0,
        nach,
        zurueck() {
          SITEPLAN.applySite(this.vor0);
          geaendert();
        },
        vor() {
          SITEPLAN.applySite(this.nach);
          geaendert();
        },
      };
      if (G && G.verlauf) G.verlauf.schritt(s);
      U.schritt = { s, gleich };
    }
    U.schritt.t = t;
    U.schritt.war = JSON.stringify(nach);
    geaendert();
    return true;
  }
  function geaendert() {
    const W = U.wahl,
      Z = zuege();
    if (W && (!Z[W.l] || W.i >= Z[W.l].P.length)) U.wahl = null;
    KERN.emit('gbau:geaendert', { grund: 'grundstueck' });
    const G = rahmen();
    if (G && G.neu) G.neu();
    U.panKey = '';
    panel();
    neuZeichnen();
    markDirty(true);
  }
  // a line with its corners as they now are
  function setzeLinie(l, P, name, gleich) {
    const z = zuege()[l];
    if (!z) return false;
    if (z.zu && GGECKEN.kreuzt(P, true)) {
      toast('So kreuzt sich die Grenze selbst – der Punkt bleibt, wo er war.', 2600);
      return false;
    }
    if (z.zu) {
      U.n++;
      return schritt(name || 'Grundstücksgrenze', () => GBLAGE.grenze(P), gleich);
    }
    return schritt(
      name || 'Zaun verschoben',
      () => zaeuneSetze(L => L.map((f, i) => (i === l ? { ...f, pts: P, gate: GGECKEN.tor(f.pts, f.gate, P) } : f))),
      gleich
    );
  }
  function zaeuneSetze(f) {
    const L = f(SITEPLAN.zaeune());
    SITEPLAN.applySite({ ...SITEPLAN.siteState(), fences: L });
  }
  // ---------------- the plan's pointer: first of its hooks while fences or border are taken ----------------
  // the old garage on its slab is what the whole garden is measured from: it does not move here, and says so
  function garagenWort(gp) {
    const G = window.GARAGE,
      q = gp && LAGE.zurueck(gp[0], gp[1]),
      t = performance.now();
    if (
      !q ||
      (window.PHASE | 0) > 0 ||
      (G && G.stand) ||
      Math.max(Math.abs(q[0] - LAGE.D[0]), Math.abs(q[1] - LAGE.D[1])) > 2.1
    )
      return;
    if (GGBEST.dingBei(gp[0], gp[1])) return;
    if (U.wort && t - U.wort < 20000) return;
    U.wort = t;
    toast(
      'Die Garage bleibt stehen: Nach ihr ist der ganze Garten eingemessen. Alles andere lässt sich verschieben.',
      4200
    );
  }
  const ECKEN = {
    down(e, gp) {
      if (U.an && U.was === 'dinge' && modusAn() && plan() && !(e.button > 0)) garagenWort(gp);
      if (!U.an || !ecken() || !modusAn() || !plan() || e.button > 0) return false;
      const t = treffer(gp);
      if (!t) return 'keep'; // (nothing else is taken; a drag moves the plan)
      const z = zuege()[t.l];
      if (t.ecke != null) {
        U.wahl = { l: t.l, i: t.ecke };
        U.zug = { l: t.l, i: t.ecke, P: z.P, los: false };
      } else U.zug = { l: t.l, i: t.kante + 1, P: GGECKEN.mit(z.P, t.kante, t.p), los: false, neu: true };
      neuZeichnen();
      return 'take';
    },
    move(e, gp) {
      const Z = U.zug;
      if (!Z || !gp) return;
      Z.los = true;
      Z.P = Z.P.map((p, i) => (i === Z.i ? rund(gp) : p));
      U.wahl = { l: Z.l, i: Z.i };
      neuZeichnen();
      markDirty();
    },
    up(e, gp, tipp) {
      const Z = U.zug;
      U.zug = null;
      if (!Z) return;
      // a tap at a side of the border or a fence: the line is chosen; a new corner comes with a drag
      if (!Z.los) U.wahl = { l: Z.l, i: Z.neu ? -1 : Z.i };
      else if (gp || tipp !== false) {
        U.wahl = { l: Z.l, i: Z.i };
        setzeLinie(Z.l, Z.P);
      }
      U.panKey = '';
      panel();
      neuZeichnen();
    },
    tap() {
      if (!U.an || !ecken() || !modusAn()) return false;
      U.wahl = null;
      U.panKey = '';
      panel();
      neuZeichnen();
      return true;
    },
  };
  SITEPLAN.hooks.unshift(ECKEN);
  // ---------------- v27-menue: only trees ----------------
  const nurBaum = () => U.an && U.was === 'baum' && plan() && modusAn();
  // the tree in whose crown a point lies, the one it lies deepest in (a small one under a large crown is reached at its own trunk)
  function krone(x, y) {
    let best = null,
      m = 1.0001;
    for (const b of GGBEST.baeume({ kasten: [x - 12, x + 12, y - 12, y + 12] })) {
      if (b.weg || b.fehlt) continue;
      const q = Math.hypot(b.x - x, b.y - y) / Math.max(b.r, 0.8);
      if (q < m) {
        m = q;
        best = b.idx;
      }
    }
    return best;
  }
  // a drag takes the tree along at once, without choosing it first; a click chooses it – with a kind in the hand it sets one there. The kind stays in the
  // hand while trees are put right in between. Beside every crown a drag moves the picture, and a click lets go: no house is in the way.
  const KRONEN = {
    K: null,
    down(e, gp) {
      if (!nurBaum() || e.button > 0) return false;
      const idx = krone(gp[0], gp[1]);
      KRONEN.K = idx == null ? null : { idx, gp, los: false };
      return idx == null ? 'keep' : 'take';
    },
    move(e, gp) {
      const K = KRONEN.K;
      if (!K || !gp) return;
      if (!K.los) {
        K.los = true;
        if (!GGBEST.hand.art()) rahmen().waehle('baum', K.idx);
        GGBEST.hand.nimm('b:' + K.idx, K.gp);
      }
      GGBEST.hand.lauf(gp);
    },
    up(e, gp, tipp) {
      const K = KRONEN.K;
      KRONEN.K = null;
      if (!K) return;
      if (K.los) GGBEST.hand.ende(false);
      else if (tipp && GGBEST.hand.art()) GGBEST.setzeBaum(gp || K.gp);
      else if (tipp) rahmen().waehle('baum', K.idx);
    },
    tap(e, gp) {
      if (!nurBaum()) return false;
      if (GGBEST.hand.art()) GGBEST.setzeBaum(gp);
      else rahmen().waehle(null);
      return true;
    },
  };
  SITEPLAN.hooks.unshift(KRONEN);
  function schiebe(dx, dy) {
    const W = U.wahl,
      z = W && zuege()[W.l];
    if (!z) return false;
    const v = GBLAGE.vek(dx, dy),
      P = z.P.map((p, i) => (W.i < 0 || i === W.i ? rund([p[0] + v[0], p[1] + v[1]]) : p)); // (a whole fence when no corner is chosen)
    if (W.i < 0 && z.zu) return false;
    return setzeLinie(W.l, P, null, U.was + W.l + '|' + W.i);
  }
  function entfernen() {
    const W = U.wahl,
      z = W && zuege()[W.l];
    if (!z) return false;
    if (W.i < 0) return U.was === 'zaun' ? zaunWeg() : false;
    const P = GGECKEN.ohne(z.P, W.i, z.zu);
    if (!P) {
      if (U.was === 'zaun') return zaunWeg();
      toast('Drei Ecken braucht die Grenze mindestens.', 2200);
      return true;
    }
    U.wahl = null;
    setzeLinie(W.l, P, U.was === 'zaun' ? 'Zaunpunkt entfernt' : 'Eckpunkt entfernt');
    return true;
  }
  // ---------------- fences: one more, one less, wood or wire, a gate ----------------
  function neuerZaun() {
    const a = SITEPLAN.ground(mitte()) || [P.tx, P.ty],
      v = GBLAGE.vek(2.5, 0),
      L = [rund([a[0] - v[0], a[1] - v[1]]), rund([a[0] + v[0], a[1] + v[1]])];
    schritt('Neuer Zaun', () => zaeuneSetze(F => [...F, { kind: 'mesh', pts: L, gate: null }]));
    U.wahl = { l: SITEPLAN.zaeune().length - 1, i: 1 };
    geaendert();
  }
  // the middle of the picture between library and properties, on the page
  function mitte() {
    const r = stage.getBoundingClientRect(),
      b = document.getElementById('ggbib'),
      li = b && !b.hidden && !b.classList.contains('zu') ? 324 : 0;
    return { clientX: r.left + (li + r.width) / 2, clientY: r.top + r.height / 2 };
  }
  function zaunWeg() {
    const l = U.wahl ? U.wahl.l : -1;
    if (l < 0) return false;
    U.wahl = null;
    return schritt('Zaun entfernt', () => zaeuneSetze(F => F.filter((_, i) => i !== l)));
  }
  function zaunArt() {
    const l = U.wahl ? U.wahl.l : -1;
    return schritt('Zaunart', () =>
      zaeuneSetze(F => F.map((f, i) => (i === l ? { ...f, kind: f.kind === 'wood' ? 'mesh' : 'wood' } : f)))
    );
  }
  function zaunTor() {
    const W = U.wahl;
    if (!W) return false;
    return schritt('Gartentür', () =>
      zaeuneSetze(F =>
        F.map((f, i) => {
          if (i !== W.l) return f;
          if (f.gate != null) return { ...f, gate: null };
          const weg = GGECKEN.umfang(f.pts.slice(0, Math.max(0, W.i) + 1), false);
          return { ...f, gate: GGECKEN.tor(f.pts, W.i < 0 ? GGECKEN.umfang(f.pts, false) / 2 : weg, f.pts) };
        })
      )
    );
  }
  function was(w) {
    if (!['dinge', 'baum', 'zaun', 'grenze'].includes(w) || w === U.was) return U.was;
    const G = rahmen(),
      s = G && G.sel;
    U.was = w;
    U.wahl = null;
    U.zug = null;
    ueberWeg();
    U.panKey = '';
    // (a chosen tree stays chosen when it is the trees' turn; a kind of tree in the hand belongs to them alone)
    if (G && G.waehle && s && (ecken() || (w === 'baum' && s.art !== 'baum' && s.art !== 'fehlt'))) G.waehle(null);
    if (G && w !== 'baum' && G.armiert && G.armiert.art === 'heutebaum') G.arm(null);
    if (w === 'baum') arten();
    panel();
    neuZeichnen();
    if (G && G.neu) G.neu();
    return U.was;
  }
  // v27-menue: the kinds of a tree that stands already lie open in the library
  function arten() {
    const B = rahmen() && rahmen().bibliothek;
    if (B && B.zeige) B.zeige('bestand', 'Bäume von heute', 'bestandsbaum');
  }
  // from anywhere: into the plan, the photo on, what is to be put right chosen – and there, if a place is given
  function oeffne(w = 'baum', o = {}) {
    const G = rahmen();
    if (!G) return false;
    const ort = Number.isFinite(o.x) && Number.isFinite(o.y),
      los = () => {
        zeige(true);
        if (U.was !== w) was(w);
        else if (w === 'baum') arten();
      };
    const fliegt = () => !!(window.GGANSICHT && window.GGANSICHT.fliegt);
    if (plan() && !fliegt()) {
      if (ort) G.ansicht('plan', o);
      los();
      return true;
    }
    G.ansicht('plan', ort ? o : { ganz: true });
    // (when the flight is over – on a slow computer that takes a while; who goes elsewhere meanwhile is not called back)
    let n = 0;
    const t = setInterval(() => {
      if (!rahmen() || ++n > 750 || (n > 25 && !plan())) return clearInterval(t);
      if (!plan() || fliegt()) return;
      clearInterval(t);
      los();
    }, 80);
    return true;
  }
  // the tree whose crown is under the pointer is drawn full: this one a drag takes. With a kind in the hand its crown goes along, as large as it will stand.
  let tU = 0;
  function ueberWeg() {
    U.ueber = U.neu = null;
    delete document.body.dataset.ggKrone;
  }
  window.addEventListener(
    'pointermove',
    e => {
      if (e.buttons || e.pointerType === 'touch') return;
      if (!nurBaum()) return void ((U.ueber != null || U.neu) && ueberWeg());
      const t = performance.now();
      if (t - tU < 40) return;
      tU = t;
      const da = e.target && e.target.closest && e.target.closest('#stage canvas, #topsvg'),
        gp = da ? SITEPLAN.ground(e) : null,
        art = gp && GGBEST.hand.art(),
        i = gp && !art ? krone(gp[0], gp[1]) : null;
      if (!art && !U.neu && i === U.ueber) return;
      U.neu = art ? { art, x: gp[0], y: gp[1] } : null;
      U.ueber = i;
      if (i == null) delete document.body.dataset.ggKrone;
      else document.body.dataset.ggKrone = '1';
      neuZeichnen();
    },
    { passive: true }
  );
  // the handles, the sides' lengths; the picture's own dashed border stays below
  function griffe(pr) {
    if (!ecken()) return '';
    let h = '';
    const Z = zuege();
    Z.forEach((z, l) => {
      const L = U.zug && U.zug.l === l && U.zug.los ? U.zug.P : z.P,
        q = L.map(p => pr(p[0], p[1], 0.05)),
        n = z.zu ? L.length : L.length - 1,
        an = !!U.wahl && U.wahl.l === l,
        pts = q.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      h += z.zu
        ? `<polygon class="gg-luft-gr" points="${pts}"/>`
        : `<polyline class="gg-luft-gr${an ? ' an' : ''}" points="${pts}"/>`;
      for (let k = 0; k < n; k++) {
        const a = q[k],
          b = q[(k + 1) % q.length],
          px = Math.hypot(b[0] - a[0], b[1] - a[1]),
          m = Math.hypot(L[(k + 1) % L.length][0] - L[k][0], L[(k + 1) % L.length][1] - L[k][1]),
          nahe = an && (k === U.wahl.i || (k + 1) % L.length === U.wahl.i);
        if (px < (nahe ? 34 : 58)) continue;
        // beside the side, on its left (the border runs round: outside or inside, always the same)
        const nx = (b[1] - a[1]) / px,
          ny = -(b[0] - a[0]) / px;
        h += `<text class="gg-luft-l${nahe ? ' an' : ''}" x="${((a[0] + b[0]) / 2 + nx * 13).toFixed(1)}" y="${((a[1] + b[1]) / 2 + ny * 13).toFixed(1)}">${de(m)} m</text>`;
      }
      q.forEach((p, i) => {
        const w = an && U.wahl.i === i;
        h += `<circle class="gg-luft-e${w ? ' an' : ''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${w ? 7.5 : 5.5}"/>`;
      });
    });
    const M = Z[0] && Z[0].zu ? (U.zug && U.zug.los ? U.zug.P : Z[0].P) : null,
      t = M ? `Fläche ${tausend(GGECKEN.flaeche(M))} m² · Umfang ${tausend(GGECKEN.umfang(M))} m` : '';
    if (t !== U.masse) {
      U.masse = t;
      const el = U.pan && U.pan.querySelector('[data-luft-mass]');
      if (el) el.textContent = t;
    }
    return h;
  }
  // ---------------- the panel ----------------
  function panel() {
    const zeig = U.an && modusAn() && plan();
    if (!zeig) {
      if (U.pan) U.pan.hidden = true;
      return;
    }
    if (!U.pan) {
      const el = document.createElement('div');
      el.id = 'ggluft';
      el.className = 'gg-luft-pan';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', 'Vergleichen: Luftbild');
      el.addEventListener('input', e => {
        if (e.target.matches('[data-luft-mix]')) mix(+e.target.value);
      });
      el.addEventListener('click', e => {
        const w = e.target.closest('[data-luft-was]');
        if (w) return void was(w.dataset.luftWas);
        const b = e.target.closest('[data-luft]'),
          a = b && b.dataset.luft;
        if (!a) return;
        if (a === 'lage') lage();
        else if (a === 'zu') zeige(false);
        else if (a === 'zneu') neuerZaun();
        else if (a === 'zart') zaunArt();
        else if (a === 'ztor') zaunTor();
        else if (a === 'zweg') zaunWeg();
        else if (a === 'eweg') entfernen();
        else if (a === 'gzur') schritt('Grenze wie vorgegeben', () => GBLAGE.grenze(null));
        else if (a === 'neu') neuLaden(LAGE.an);
      });
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.pan = el;
    }
    U.pan.hidden = false;
    const W = U.wahl,
      f = U.was === 'zaun' && W ? SITEPLAN.zaeune()[W.l] : null,
      fix = !!SITELAGE.fix[SITELAGE.art],
      // (v27-menue: with a tree chosen the sentence says what else can be done with it)
      G = rahmen(),
      baum = U.was === 'baum' && !!G && !G.armiert && !!G.sel && G.sel.art === 'baum',
      key = [LAGE.an, U.was, f ? f.kind + (f.gate != null) : '', fix, U.n > 0, !!W && W.i >= 0, baum].join('|');
    if (U.panKey === key) return;
    U.panKey = key;
    const knopf = (d, text, title = '') =>
        `<button type="button" class="gg-btn sm" data-luft="${d}"${title ? ` title="${title}"` : ''}>${text}</button>`,
      wahl = (w, text) =>
        `<button type="button" class="gg-chip sm${U.was === w ? ' on' : ''}" data-luft-was="${w}" aria-pressed="${U.was === w}">${text}</button>`;
    let t = '',
      k = '';
    const ecke = !!W && W.i >= 0;
    if (U.was === 'dinge')
      t = GGFINGER.an()
        ? 'Haus, Bank oder Baum an den echten Platz ziehen. Dein Entwurf ist solange ausgeblendet.'
        : 'Haus, Bank oder Baum an den echten Platz ziehen, <span class="gg-key">R</span> dreht um 1°, Pfeiltasten schieben 10 cm. Dein Entwurf ist solange ausgeblendet.';
    else if (baum)
      t = GGFINGER.an()
        ? 'Ziehen versetzt ihn. Höhe, Krone und Art stellst du unten ein, auch dass er nicht mehr steht.'
        : 'Ziehen versetzt ihn, Pfeiltasten schieben 10 cm. Steht dort keiner mehr: <span class="gg-key">Entf</span>. Höhe, Krone und Art stellst du rechts ein.';
    else if (U.was === 'baum') t = 'Stimmt ein Baum nicht, zieh ihn. Fehlt einer, wähl links die Art und klick.';
    else if (U.was === 'zaun') {
      t = 'Punkte ziehen, an der Linie ziehen setzt einen neuen.';
      k = knopf('zneu', 'Neuer Zaun');
      if (ecke) k += knopf('eweg', 'Punkt weg', 'Den gewählten Punkt löschen (Entf)');
      if (f)
        k +=
          knopf(
            'zart',
            f.kind === 'wood' ? FENCE_KINDS.mesh.label : FENCE_KINDS.wood.label,
            'Den gewählten Zaun daraus bauen'
          ) +
          knopf('ztor', f.gate != null ? 'Tür weg' : 'Tür hier') +
          knopf('zweg', 'Zaun weg');
    } else {
      t = 'Ecken ziehen, an der Linie ziehen setzt eine neue.';
      k = `<b data-luft-mass>${U.masse}</b>`;
      if (ecke) k += knopf('eweg', 'Ecke weg', 'Die gewählte Ecke löschen (Entf)');
      if (fix) k += knopf('gzur', 'Zur Vorlage', 'Die Grenze, wie sie nach Luftbild und Zeichnung vorgegeben ist');
      if (U.n)
        k += knopf(
          'neu',
          'Rasen anpassen',
          'Lädt den Garten neu, dann folgen Rasen und Hecken – deine Grenze ist gespeichert'
        );
    }
    // v26-praxis: the head of all windows, with the tabs of „Vergleichen“
    U.pan.innerHTML =
      GGORD.kopf('luftbild', 'data-luft="zu"') +
      `<div class="gg-luft-z"><label class="gg-luft-regler" title="Amtliches Luftbild vom 7. April 2024 © GDI-Th, dl-de/by-2-0"><span>Modell</span><input type="range" min="0" max="100" step="5" value="${U.mix}" data-luft-mix aria-label="Wie stark das Luftbild zu sehen ist"><span>Foto <small>April 2024</small></span></label>` +
      `<div class="gg-luft-was" role="group" aria-label="Was richtiggestellt wird">${wahl('dinge', 'Häuser und Dinge')}${wahl('baum', 'Bäume')}${wahl('zaun', 'Zäune')}${wahl('grenze', 'Grenze')}</div>` +
      (LAGE.an
        ? `<button type="button" class="gg-luft-l" data-luft="lage" title="Der Garten wieder so, wie er in deiner Zeichnung lag">Alte Lage</button>`
        : `<button type="button" class="gg-btn sm acc" data-luft="lage" title="Dein Garten liegt hier noch wie in der Zeichnung, um 23° verdreht">Am echten Platz zeigen</button>`) +
      '</div>' +
      `<div class="gg-luft-k"><p>${t}</p>${k}</div>`;
  }
  // the garden at its real place, or as drawn (and after the border was put right): the whole model is built anew, straight back into the plan
  // with the photo
  function neuLaden(echt) {
    const u = new URL(window.location.href);
    if (!echt) u.searchParams.set('lage', 'alt');
    else if (LAGE.normal) u.searchParams.delete('lage');
    else u.searchParams.set('lage', 'echt'); // the test server, where nothing given is the drawing
    u.searchParams.set('modus', 'garten');
    u.searchParams.set('luftbild', '1');
    if (SITEPLAN.sichere) SITEPLAN.sichere();
    window.location.assign(u.pathname + u.search + u.hash);
  }
  const lage = () => neuLaden(!LAGE.an);
  function mix(v) {
    U.mix = Math.max(0, Math.min(100, Math.round(+v) || 0));
    const r = U.pan && U.pan.querySelector('[data-luft-mix]');
    if (r && +r.value !== U.mix) r.value = U.mix;
    if (U.bild) {
      U.bild.style.opacity = (U.mix / 100).toFixed(2);
      if (U.da && plan() && U.an) U.bild.style.display = U.mix > 0 ? 'block' : 'none';
    }
    return U.mix;
  }
  // ---------------- on, off, the mode's beat ----------------
  // against the photo only the garden of today is shown („Vorher“): what the draft moves, builds or takes away would stand in the way, and a
  // house the draft has moved would be put right by the wrong length
  function nurHeute(on) {
    const A = window.GGANSICHT;
    if (!A || !A.an) return;
    if (on && !A.vorherAn) U.vor = !!A.vorher(true, true);
    else if (!on && U.vor) {
      U.vor = false;
      if (A.vorherAn) A.vorher(false);
    }
  }
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    const G = rahmen(),
      // the whole garden is in the picture: it stays so, between the bar and the lever
      Z = plan() && G && G.planRahmen && G.planRahmen.zuletzt,
      ganz = !!Z && Math.abs(P.th - Z.th) + Math.abs(P.tx - Z.tx) + Math.abs(P.ty - Z.ty) < 1e-6;
    U.an = v;
    if (v) bild();
    else if (U.bild) U.bild.style.display = 'none';
    // (something planned was chosen: it is not to be seen now)
    if (v && G && G.sel && !['bestand', 'heute', 'baum', 'fehlt'].includes(G.sel.art) && G.waehle) G.waehle(null);
    nurHeute(v && plan());
    if (v && U.was === 'baum') arten(); // v27-menue
    ueberWeg();
    panel();
    neuZeichnen();
    if (G && G.neu) G.neu();
    if (ganz) requestAnimationFrame(() => requestAnimationFrame(() => plan() && G.planRahmen()));
    return U.an;
  }
  function weg() {
    U.an = false;
    for (const k of ['bild', 'pan'])
      if (U[k]) {
        U[k].remove();
        U[k] = null;
      }
    U.da = U.vor = false;
    U.panKey = '';
  }
  // something from the library is to be set: that is planning again
  KERN.on('gg:arm', a => {
    if (U.an && plan() && a && a.art && a.art !== 'heutebaum') zeige(false);
    // v27-menue: a tree that stands already is taken from the library: from now on it is about the trees
    if (U.an && a && a.art === 'heutebaum' && U.was !== 'baum')
      setTimeout(() => U.an && GGBEST.hand.art() && was('baum'), 0);
  });
  // v27-menue: the sentence follows what is chosen; a building or a bench chosen in the library is taken, too: „Häuser und Dinge“ …
  KERN.on('gg:arm', () => U.an && U.was === 'baum' && panel());
  KERN.on('gg:auswahl', a => {
    if (!nurBaum()) return;
    if (a && (a.art === 'bestand' || a.art === 'heute')) was('dinge');
    else panel();
  });
  // a building as it looks from above, for its card: the piece of the photo it stands in and its outline as the model has it – whether they fit shows at a
  // glance. In metres; '' outside the photo
  // (id: which one of the things of today it is – the planner knows its real outline then)
  function ausschnitt(r, id) {
    const [x, y] = r.c,
      w = Math.max(18, 2.5 * Math.max(r.hx, r.hy) + 7),
      h = w * 0.6;
    if (x - w / 2 < X0 || x + w / 2 > X1 || y - h / 2 < Y0 || y + h / 2 > Y1) return '';
    const f = v => v.toFixed(2);
    return `<svg viewBox="${f(x - X0 - w / 2)} ${f(Y1 - y - h / 2)} ${f(w)} ${f(h)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${BASE}luftbild/garten.jpg" width="${X1 - X0}" height="${Y1 - Y0}" preserveAspectRatio="none"/><polygon points="${rectCorners(
      r
    )
      .map(p => f(p[0] - X0) + ',' + f(Y1 - p[1]))
      .join(' ')}" fill="none" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`;
  }
  // v27b (Falko, 23.12.2026: „Wie kann ich denn die Grenzen verschieben? Das habe ich noch nicht rausgefunden“): the middle of the garden on the photo with its
  // border, or the first fence of today with all of them – for the cards of the shelf „Heute“ (gg/gg_bibliothek.js). '' without the photo
  function linienBild(w) {
    const zaun = w === 'zaun',
      L = zaun ? SITEPLAN.zaeune().map(f => f.pts) : [grenzeJetzt()],
      P = L[0];
    if (!P || P.length < 2) return '';
    const mitte = k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2,
      w0 = zaun ? 30 : Math.min(X1 - X0, 1.25 * (Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0])))),
      h = w0 * 0.62,
      x = Math.min(Math.max(mitte(0), X0 + w0 / 2), X1 - w0 / 2),
      y = Math.min(Math.max(mitte(1), Y0 + h / 2), Y1 - h / 2),
      f = v => v.toFixed(2),
      art = zaun ? 'polyline' : 'polygon';
    return `<svg viewBox="${f(x - X0 - w0 / 2)} ${f(Y1 - y - h / 2)} ${f(w0)} ${f(h)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${BASE}luftbild/garten.jpg" width="${X1 - X0}" height="${Y1 - Y0}" preserveAspectRatio="none"/>${L.map(
      q =>
        `<${art} points="${q.map(p => f(p[0] - X0) + ',' + f(Y1 - p[1])).join(' ')}" fill="none" stroke="${zaun ? '#fff' : '#ffe9a0'}" stroke-width="2"${zaun ? '' : ' stroke-dasharray="6 4"'} vector-effect="non-scaling-stroke"/>`
    ).join('')}</svg>`;
  }
  // … and from a tree of today, wherever it was chosen, a way leads to the photo: there one sees where it really stands
  (window.GGQ = window.GGQ || []).push(GG => {
    const ort = s => {
        const b = s && s.art === 'baum' ? GBBEST.baum(+s.id) : null,
          d = s && s.art === 'heute' && /^nb-/.test(s.id) ? nebenan().find(q => q.key === 'h:' + s.id) : null,
          p = b ? [b.x, b.y] : d ? d.r.c : null;
        return p && p[0] > X0 && p[0] < X1 && p[1] > Y0 && p[1] < Y1 ? p : null;
      },
      fuer = s => !(U.an && plan()) && !!ort(s);
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'baum-luft',
        order: 12,
        fuer,
        html: () => '<button type="button" class="gg-btn" data-luft-hin>Im Luftbild ansehen</button>',
        klick: (t, s) => {
          const p = ort(s || GG.sel);
          if (!p || !t.closest('[data-luft-hin]')) return;
          oeffne((s || GG.sel).art === 'baum' ? 'baum' : 'dinge', { x: p[0], y: p[1], r: 16 });
        },
      });
  });
  let sicht = '';
  function takt() {
    if (!modusAn()) {
      if (U.war) weg();
      U.war = false;
      return;
    }
    U.war = true;
    // asked for in the address: into the plan, the photo on (once the mode stands and its first flight is over)
    if (U.auto && rahmen() && !(window.GGANSICHT && window.GGANSICHT.fliegt)) {
      U.auto = false;
      zeige(true);
      rahmen().ansicht('plan', { ganz: true });
    }
    // the flight into the plan is over: the picture onto the ground (the overlay was last drawn on the way)
    const t = performance.now();
    if (U.an && plan() && U.da && U.mix > 0 && U.bild.style.display === 'none' && t - U.t > 200) {
      U.t = t;
      neuZeichnen();
    }
    if (P.mode !== sicht) {
      sicht = P.mode;
      if (U.an) {
        nurHeute(plan());
        panel();
        if (U.bild && !plan()) U.bild.style.display = 'none';
      }
    }
  }
  KERN.tick(() => {
    try {
      takt();
    } catch (e) {
      console.warn('luftbild', e);
    }
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'luftbild',
        name: 'Luftbild',
        order: 10,
        an: () => U.an,
        schalte: v => zeige(v),
        ansichten: ['plan'],
      });
    if (GG && GG.taste) {
      const wenn = () => U.an && ecken() && plan() && !!U.wahl;
      for (const [t, x, y] of [
        ['arrowup', 0, 1],
        ['arrowdown', 0, -1],
        ['arrowright', 1, 0],
        ['arrowleft', -1, 0],
      ])
        GG.taste(t, e => (schiebe(x * (e.shiftKey ? 1 : 0.1), y * (e.shiftKey ? 1 : 0.1)), true), { wenn });
      for (const t of ['delete', 'backspace']) GG.taste(t, () => (entfernen(), true), { wenn });
      // v27-menue: Esc puts away what is in the hand, then lets go of what is chosen – only then the photo goes (it is a window of its own: gg/gg_fenster.js)
      GG.taste('escape', () => (GG.arm(null), true), { wenn: () => U.an && plan() && !!GG.armiert });
      GG.taste('escape', () => (GG.waehle(null), true), { wenn: () => nurBaum() && !!GG.sel });
      GG.taste('escape', () => ((U.zug = null), (U.wahl = null), (U.panKey = ''), panel(), neuZeichnen(), true), {
        wenn,
      });
    }
  });
  const zustand = () => ({
    an: U.an,
    da: U.da,
    mix: U.mix,
    zeigt: !!U.bild && U.bild.style.display !== 'none',
    transform: U.bild ? U.bild.style.transform : '',
    panel: !!U.pan && !U.pan.hidden,
    was: U.was,
    wahl: U.wahl,
    masse: U.masse,
    ecken: zuege().map(z => z.P.length),
  });
  return {
    zeige,
    oeffne, // v27-menue
    ausschnitt, // v27-menue: a building's piece of the photo with its outline (svg), for a card
    linienBild, // … the garden's with its border or its fences
    mix,
    lage,
    was,
    zuege,
    zustand,
    get an() {
      return U.an;
    },
    // what the bar takes of the plan's height (px): gg/gg_rahmen.js and gg/gg_ansicht.js frame the garden below it
    get hoehe() {
      if (!U.an || !modusAn()) return 0;
      return ((U.pan && !U.pan.hidden && U.pan.offsetHeight) || 86) + 8;
    },
    // moving something of today now means: it really stands there
    get richtig() {
      return U.an && !ecken() && plan() && modusAn();
    },
    // v27-menue: only trees are taken, each at its whole crown (gg/gg_bestand.js asks)
    get nurBaeume() {
      return U.an && U.was === 'baum' && plan() && modusAn();
    },
  };
})();
window.GGLUFT = GGLUFT;

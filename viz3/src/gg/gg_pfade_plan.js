// ===================== natur-pfade 3: the planner listens to the feet (GGPFADEPLAN, and GGPFADE.wege) =====================
// Falko, 22.12.2026: „Der Planer schlägt genau dort einen Weg vor.“ In „Garten planen“:
//   · where one walks often, a small quiet mark lies on the trodden line in the plan: „Hier läufst du oft: Weg anlegen?“ – a click opens the panel on it
//   · the tool „Laufwege“ in the row of the views: the lines that were trodden – or „So würde man laufen“: the ways people would take between gate, doors,
//     seats, beds, brook and woodpile as the draft stands now, worn into one network (gg_pfade_rein.js laeufe, netz)
//   · for a line: its covering, „Weg anlegen“ lays a free way (weg-frei) exactly on it, „Lieber woanders“ sets a shrub and lavender into it
//   · „Ein Sommer Laufen“ shows in the garden what that would do to the meadow; „Wiese neu beginnen“ lets it grow over
//   GGPFADE.wege(site?, items?)     [{ von, nach, P: [[x, y] …] site metres, mal: times a week, lang, umweg: how much longer than straight, komfort: 0 … 1 }]
//                                   site as GPLAN.site() (with ziele: [{ id, name, art, x, y }] its own aims), items as GBAU's – the default is the draft of now
//   GGPFADEPLAN.zeige(bool) .art('gegangen' | 'wuerde') .waehle(i) .anlegen(i, belag) → id .woanders(i) .sommer(bool) .zustand()      (tests)
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { LAGE } from '../core/gartenrahmen.js';
import { BUILD } from '../core/geo.js';
import { NOPATH, PATHS } from '../garden/env.js';
import { STREAM } from '../garden/stream_geo.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { SITEPLAN } from '../world/siteplan.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGPFREIN as RN } from './gg_pfade_rein.js';
import { GGPFADE } from './gg_pfade.js';
export const GGPFADEPLAN = (() => {
  const U = {
    an: false,
    art: 'gegangen',
    sel: -1,
    belag: 'kies',
    sommer: false,
    L: [], // the lines shown: { P, lang, w, breit, name, mal? }
    oft: null, // the line the quiet mark lies on
    oftT: 0,
    sig: '',
    pan: null,
    panKey: '',
    neu: 0,
    ms: 0,
    n: 0,
  };
  const BEL = [
    ['kies', 'Kies'],
    ['mulch', 'Rindenmulch'],
    ['tritt', 'Trittsteine'],
    ['platten', 'Naturstein'],
    ['gras', 'Gemähter Pfad'],
  ];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null),
    modusAn = () => !!(GBAU.on || rahmen());
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_pfade_plan', e);
      return d;
    }
  };
  // ---------------- the garden as somebody on foot sees it ----------------
  const mitte = F => [F.reduce((s, q) => s + q[0], 0) / F.length, F.reduce((s, q) => s + q[1], 0) / F.length];
  // the doors of today (garden/env.js: the ends of the garden's ways)
  const TUER = { carport: 1, bungalow: 2, washhouse: 3, greenhouse: 4, holzhaus: 5 };
  function garten(site, items) {
    const S = site || GPLAN.site(),
      it = (items || GBAU.state.items).map(q => ({
        q,
        T: GBKAT.typ(q.typ),
        B: safe(() => q.B || GBAU.built(q), null),
      })),
      fest = [],
      klein = [],
      beete = [],
      wege = [],
      baeume = (S.trees || []).map(t => t.slice(0, 4)),
      ziele = [],
      hinzu = (id, name, art, x, y, g) => ziele.push({ id, name, art, x, y, g });
    for (const b of S.buildings || []) fest.push(b.foot);
    if (!site) {
      if (!NOPATH.value) wege.push(...PATHS); // (the gravel ways of the finished garden; today there are none)
      const [tx, ty] = PATHS[0][0];
      hinzu('tor', 'Tor', 'tor', tx, ty);
      for (const [k, i] of Object.entries(TUER)) {
        const b = S.buildings.find(q => q.key === k),
          e = PATHS[i] && PATHS[i][PATHS[i].length - 1];
        if (!b || !e) continue;
        // (moved in the draft: from the side that looks at the garden's middle)
        let p = e;
        const m = Math.min(...S.buildings.filter(q => q.key === k).map(q => RN.abst(q.foot, e[0], e[1])));
        if (m > 2.2) {
          const c = mitte(b.foot),
            z = LAGE.nach(2, 2),
            d = Math.hypot(z[0] - c[0], z[1] - c[1]) || 1;
          p = [c[0] + ((z[0] - c[0]) / d) * 3, c[1] + ((z[1] - c[1]) / d) * 3];
        }
        hinzu(
          k,
          b.name,
          k === 'greenhouse' ? 'beet' : k === 'carport' ? 'holz' : 'haus',
          p[0],
          p[1],
          k === 'bungalow' ? 1.6 : 1
        );
      }
      hinzu(
        'pavillon',
        window.PHASE | 0 ? 'Pavillon' : 'Garage',
        window.PHASE | 0 ? 'haus' : 'werk',
        ...LAGE.nach(7.6, 3),
        1.2
      );
      if (BUILD.werkstatt && !BUILD.werkstatt.weg)
        hinzu('werkstatt', 'Werkstatt', 'werk', ...LAGE.nach(-4.3, LAGE.an ? -23.4 : -35.4));
      for (const d of safe(() => GBBEST.dinge(), [])) {
        if (!d || d.weg || d.fehlt || !d.r) continue;
        const F = GBREGELN.corners({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]);
        if (d.art === 'platz') hinzu(d.key, d.name, 'platz', d.r.c[0], d.r.c[1], 0.7);
        else if (d.art === 'weg') wege.push([mitte([F[0], F[3]]), mitte([F[1], F[2]])]);
        else if (d.art !== 'zaun') (d.art === 'holz' ? fest : klein).push(F);
        if (d.key === 'h:tisch') hinzu(d.key, 'Tisch', 'platz', d.r.c[0], d.r.c[1]);
      }
    } else for (const z of S.ziele || []) ziele.push(z);
    for (const { q, T, B } of it) {
      if (!T || !B || !B.foot) continue;
      const id = q.typ,
        F = B.foot.form ? GBFORM.welt(q, B.foot.form) : GBREGELN.corners(q, GBREGELN.wallRect(B)),
        name = (B.facts && B.facts.name) || T.name;
      if (/^weg-frei|^(trittsteine|mulchweg|holzsteg)$/.test(id)) {
        if (q.o && q.o.f) wege.push(GBFORM.kurve(GBFORM.welt(q, q.o.f.p), false, 0.5));
        else wege.push([mitte([F[0], F[3]]), mitte([F[1], F[2]])]);
        continue;
      }
      if (/^(rasen|wiese|kies|platten|platz|holzdeck|huegel)/.test(id)) {
        if (/^(platten|kies|platz|holzdeck)/.test(id)) hinzu(q.id, name, 'platz', ...mitte(F));
        continue;
      }
      if (T.gruppe === 'Hecken und Zäune' && /tor$/.test(id)) continue; // a gate is a way through
      if (/^(gemuese|stauden|beet)/.test(id)) {
        beete.push(F);
        const r = randpunkt(F);
        hinzu(q.id, name, 'beet', r[0], r[1]);
        continue;
      }
      if (B.foot.form && q.o && q.o.f && !q.o.f.zu) fest.push(F);
      else if (id !== 'rosenbogen') fest.push(F);
      if (B.foot.door) {
        const y = B.foot.hy + B.foot.ver + 0.6,
          m = mitte(GBREGELN.corners(q, [B.foot.door[0], B.foot.door[1], y, y + 0.2]));
        hinzu(q.id, name, 'haus', m[0], m[1]);
      } else if (/^(holzlager)$/.test(id))
        hinzu(q.id, name, 'holz', ...mitte(GBREGELN.corners(q, [-0.2, 0.2, B.foot.hy + 0.5, B.foot.hy + 0.7])));
      else if (/^(pergola|sitzpavillon|sitzplatz|feuerstelle|badezuber|gartenbank)$/.test(id))
        hinzu(q.id, name, 'platz', ...mitte(F));
      else if (/^(hochbeet|kompost|fruehbeet)$/.test(id)) hinzu(q.id, name, 'beet', ...mitte(F), 0.7);
      else if (/^(teich|quellstein)/.test(id)) hinzu(q.id, name, 'bach', ...randpunkt(F), 0.8);
    }
    // plants one does not walk through
    if (!site)
      for (const e of safe(() => GPLAN.entries(), []) || [])
        if (e && e.p && /baum|strauch|hecke/i.test(String(e.p.typ || e.p.art || e.p.form || '')))
          baeume.push([e.x, e.y, 0.9, 1.5]);
    return {
      grenze: S.boundary,
      fest,
      klein,
      beete,
      wege,
      baeume,
      ziele,
      bach: (x, y) => STREAM.inDitch(x, y, 0.1) && !STREAM.onBridge(x, y),
      // (the trails of today: garden/boden_echt.js)
      tritt: (x, y) => (window.BODENECHT && BODENECHT.an && (BODENECHT.an(x, y) || [])[1]) || 0,
      nass: (x, y) => Math.max(0, 1 - Math.abs(STREAM.across(x, y)) / 3.5),
    };
  }
  // the edge of a bed nearest to the garden's middle
  function randpunkt(F) {
    const z = LAGE.nach(2, 2);
    let b = F[0],
      bd = Infinity;
    F.forEach((p, i) => {
      const q = F[(i + 1) % F.length],
        m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        d = Math.hypot(m[0] - z[0], m[1] - z[1]);
      if (d < bd) ((bd = d), (b = m));
    });
    const c = mitte(F),
      l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1;
    return [b[0] + ((b[0] - c[0]) / l) * 0.5, b[1] + ((b[1] - c[1]) / l) * 0.5];
  }
  let merk = null;
  function rechneWege(site, items) {
    if (site) return RN.laeufe(garten(site, items));
    const g = GPLAN.site(),
      k = signatur();
    if (merk && merk.k === k && merk.g === g) return merk.L;
    const t0 = performance.now(),
      S = garten(),
      L = RN.laeufe(S);
    U.ms = +(performance.now() - t0).toFixed(1);
    merk = { k, g, L, ziele: S.ziele };
    return L;
  }
  const signatur = () =>
    GBAU.state.items
      .map(q => [q.id, q.x, q.y, q.az, q.o ? JSON.stringify(q.o.f || [q.o.w, q.o.d]) : ''].join())
      .join('|') +
    '#' +
    ((GPLAN.state && GPLAN.state.items) || []).length +
    '#' +
    (window.PHASE | 0) +
    '#' +
    GBAU.state.entw.cur;
  GGPFADE.wege = rechneWege;

  // ---------------- the lines ----------------
  const wegDa = L => {
    // a way lies there already: most of the line within half a metre of it
    const W = GBAU.state.items
      .filter(q => q.typ === 'weg-frei' && q.o && q.o.f)
      .map(q => GBFORM.kurve(GBFORM.welt(q, q.o.f.p), false, 0.5));
    if (!W.length) return false;
    let n = 0;
    for (const p of L) if (W.some(w => RN.abst(w, p[0], p[1], false) < 0.7)) n++;
    return n > L.length * 0.6;
  };
  function benenne(l, ziele) {
    const nah = (p, r) => {
      let b = null,
        bd = r;
      for (const z of ziele) {
        const d = Math.hypot(z.x - p[0], z.y - p[1]);
        if (d < bd) ((bd = d), (b = z.name));
      }
      return b;
    };
    const a = nah(l.P[0], 3) || nah(l.P[0], 7),
      b = nah(l.P[l.P.length - 1], 3) || nah(l.P[l.P.length - 1], 7);
    return a && b && a !== b ? a + ' – ' + b : a || b ? 'bei: ' + (a || b) : 'quer durch den Garten';
  }
  function linienJetzt() {
    const ziele = () => (merk && merk.ziele) || (rechneWege(), merk.ziele);
    let L;
    if (U.art === 'wuerde') {
      const box = [
          GGPFADE.G.x0,
          GGPFADE.G.x0 + GGPFADE.G.nx * GGPFADE.G.c,
          GGPFADE.G.y0,
          GGPFADE.G.y0 + GGPFADE.G.ny * GGPFADE.G.c,
        ],
        W = rechneWege();
      L = RN.netz(
        W.map(r => ({ P: r.P.map(q => LAGE.zurueck(q[0], q[1])), mal: r.mal })),
        box
      ).map(l => Object.assign(l, { P: l.P.map(q => LAGE.nach(q[0], q[1])), mal: l.w / 4 }));
    } else L = GGPFADE.linien({ ab: 14, lang: 2.5 });
    const alle = L.length;
    L = L.filter(l => !wegDa(l.P) && l.lang > 3).slice(0, 5);
    U.belegt = alle > L.length;
    for (const l of L) l.name = benenne(l, ziele());
    return L;
  }
  function rechne() {
    U.neu = 0;
    const alt = U.sel >= 0 && U.L[U.sel] ? U.L[U.sel].name : null;
    U.L = safe(linienJetzt, []);
    U.sel = alt ? U.L.findIndex(l => l.name === alt) : -1;
    if (U.sel < 0 && U.L.length) U.sel = 0;
    U.n++;
    if (U.sommer) sommer(true, true);
    U.panKey = '';
    zeichne();
    panel();
  }
  function zeichne() {
    if (P.mode === 'top' && SITEPLAN.S && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty();
  }
  // where the quiet mark lies: the line most used, if it is worth a way
  function sucheOft() {
    const L = GGPFADE.leer() ? [] : safe(() => GGPFADE.linien({ ab: 22, lang: 4 }), []).filter(l => !wegDa(l.P));
    U.oft = L[0] || null;
    zeichne();
  }

  // ---------------- drawn over the plan ----------------
  let PR = null;
  const FUSS =
    '<path d="M-3.4-5.6c1.9 0 2.6 1.9 2.4 4.2-.1 1.2-.6 2-.6 3h-3c-.1-1-1.1-2.2-1.1-3.8 0-2 .9-3.4 2.3-3.4zM-4.5 2.6h2.9c0 1.7-.4 2.6-1.4 2.6s-1.5-1-1.5-2.6zM3.4-3.6c1.4 0 2.3 1.4 2.3 3.4 0 1.6-1 2.8-1.1 3.8h-3c0-1-.5-1.8-.6-3-.2-2.3.5-4.2 2.4-4.2zM1.6 4.6h2.9c0 1.7-.5 2.6-1.5 2.6s-1.4-.9-1.4-2.6z"/>';
  const pfad = (L, pr) =>
    'M' +
    L.map(q =>
      pr(q[0], q[1], 0.05)
        .map(v => v.toFixed(1))
        .join(' ')
    ).join('L');
  function draw(pr) {
    PR = pr;
    if (!modusAn() || P.mode !== 'top') return '';
    let h = '';
    if (U.an) {
      const m = Math.abs(pr(1, 0, 0)[0] - pr(0, 0, 0)[0]) + Math.abs(pr(1, 0, 0)[1] - pr(0, 0, 0)[1]);
      U.L.forEach((l, i) => {
        const b = Math.max(2.5, Math.min(10, m * l.breit * (0.35 + 0.65 * RN.tret(l.w))));
        h += `<path class="gg-pfade-l${i === U.sel ? ' on' : ''}" d="${pfad(l.P, pr)}" style="stroke-width:${b.toFixed(1)}px"/>`;
      });
      U.L.forEach((l, i) => {
        const q = pr(...l.P[Math.floor(l.P.length / 2)], 0.05);
        h += `<g class="gg-pfade-n${i === U.sel ? ' on' : ''}" transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><circle r="9.5"/><text y="4">${i + 1}</text></g>`;
      });
    } else if (U.oft) {
      const q = pr(...U.oft.P[Math.floor(U.oft.P.length / 2)], 0.05);
      h += `<path class="gg-pfade-leise" d="${pfad(U.oft.P, pr)}"/><g class="gg-pfade-m" transform="translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})"><circle r="11"/>${FUSS}<text x="17" y="4">Hier läufst du oft: Weg anlegen?</text></g>`;
    }
    return h;
  }
  const treffer = e => {
    if (!PR || !modusAn() || P.mode !== 'top' || GBAU.ui.arm) return null;
    const r = stage.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    if (!U.an) {
      if (!U.oft) return null;
      const q = PR(...U.oft.P[Math.floor(U.oft.P.length / 2)], 0.05);
      return x > q[0] - 14 && x < q[0] + 225 && Math.abs(y - q[1]) < 14 ? { oft: true } : null;
    }
    let b = -1,
      bd = 13;
    U.L.forEach((l, i) => {
      const d = RN.abst(
        l.P.map(p => PR(p[0], p[1], 0.05)),
        x,
        y,
        false
      );
      if (d < bd) ((bd = d), (b = i));
    });
    return b < 0 ? null : { i: b };
  };
  SITEPLAN.hooks.unshift({
    draw,
    tap: e => {
      const t = treffer(e);
      if (!t) return false;
      if (t.oft) {
        U.art = 'gegangen';
        zeige(true);
      } else waehle(t.i);
      return true;
    },
  });

  // ---------------- the panel ----------------
  function panel() {
    const zeig = U.an && modusAn() && P.mode !== 'walk';
    if (!zeig) {
      if (U.pan) U.pan.hidden = true;
      return;
    }
    if (!U.pan) {
      const el = document.createElement('div');
      el.id = 'ggpfade';
      el.className = 'gg-pfade-pan';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', 'Laufwege');
      el.addEventListener('click', klick);
      for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.pan = el;
    }
    U.pan.hidden = false;
    const w = U.art === 'wuerde',
      key = [U.art, U.sel, U.belag, U.sommer, U.n, U.L.length, alt].join('|');
    if (key === U.panKey) return;
    U.panKey = key;
    const chip = (a, v, on, t, tip) =>
      `<button type="button" class="gg-chip sm${on ? ' on' : ''}" data-pf-${a}="${v}" aria-pressed="${on}"${tip ? ` title="${esc(tip)}"` : ''}>${esc(t)}</button>`;
    let h =
      '<button type="button" class="gg-sq sm gg-fx" data-weg title="Schließen (Esc)" aria-label="Schließen">×</button><div class="gg-pfade-kopf"><b>Laufwege</b></div><div class="gg-pfade-reihe" role="group" aria-label="Welche Wege">' +
      chip('art', 'gegangen', !w, 'Gegangen', 'wo die Wiese vom Laufen dünner geworden ist') +
      chip(
        'art',
        'wuerde',
        w,
        'So würde man laufen',
        'die bequemsten Wege zwischen Tor, Türen, Plätzen und Beeten in diesem Entwurf'
      ) +
      '</div>';
    if (!U.L.length)
      h += `<p class="gg-pfade-satz">${w ? 'Hier führen schon überall Wege hin.' : U.belegt ? 'Wo du oft läufst, liegt schon ein Weg.' : 'Noch kein Pfad. Geh zu Fuß durch den Garten: Wo du oft läufst, wird das Gras dünner – und hier steht dann der Vorschlag.'}</p>`;
    else {
      h += '<ol class="gg-pfade-liste">';
      U.L.forEach((l, i) => {
        h += `<li><button type="button" class="${i === U.sel ? 'on' : ''}" data-pf-l="${i}"><i>${i + 1}</i><span>${esc(l.name)}</span><small>${de(l.lang)} m · ${w ? 'etwa ' + Math.max(1, Math.round(l.mal)) + '-mal die Woche' : Math.round(l.w) + '-mal gegangen'}</small></button></li>`;
      });
      h += '</ol>';
      if (U.sel >= 0) {
        h += '<div class="gg-pfade-reihe" role="group" aria-label="Belag">';
        for (const [k, t] of BEL) h += chip('belag', k, k === U.belag, t);
        h += `</div><div class="gg-pfade-reihe"><button type="button" class="gg-btn sm pri" data-pf-anlegen title="legt den Weg genau auf diese Linie">Weg anlegen</button><button type="button" class="gg-btn sm" data-pf-woanders title="ein Strauch und Lavendel mitten auf der Linie – man geht dann von selbst außen herum">Lieber woanders</button></div>`;
      }
    }
    h += '<div class="gg-pfade-reihe gg-pfade-fuss">';
    if (w)
      h += chip(
        'sommer',
        U.sommer ? 0 : 1,
        U.sommer,
        'Einen Sommer laufen',
        'zeigt im Garten, wie die Wiese danach aussieht'
      );
    else if (!GGPFADE.leer())
      h +=
        '<button type="button" class="gg-btn sm" data-pf-neu title="lässt alle Pfade zuwachsen">Wiese neu beginnen</button>';
    else if (alt) h += '<button type="button" class="gg-btn sm" data-pf-zurueck>Pfade zurückholen</button>';
    h += '</div>';
    U.pan.innerHTML = h.replace('<div class="gg-pfade-reihe gg-pfade-fuss"></div>', '');
  }
  let alt = false;
  function klick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('weg' in d) return void zeige(false); // v25-menue: every window has its ×
    if (d.pfArt) art(d.pfArt);
    else if (d.pfL) waehle(+d.pfL);
    else if (d.pfBelag) {
      U.belag = d.pfBelag;
      panel();
    } else if ('pfAnlegen' in d) anlegen(U.sel, U.belag);
    else if ('pfWoanders' in d) woanders(U.sel);
    else if (d.pfSommer) sommer(d.pfSommer === '1');
    else if ('pfNeu' in d) {
      alt = GGPFADE.neu();
      U.oft = null;
      rechne();
    } else if ('pfZurueck' in d) {
      GGPFADE.zurueck();
      alt = false;
      rechne();
    }
    if (e.detail > 0 && document.activeElement === b) b.blur();
  }
  function waehle(i) {
    U.sel = U.L[i] ? i : -1;
    zeichne();
    panel();
    return U.sel;
  }
  function art(a) {
    U.art = a === 'wuerde' ? 'wuerde' : 'gegangen';
    if (U.art !== 'wuerde' && U.sommer) sommer(false, true);
    U.sel = -1;
    rechne();
    return U.L.length;
  }
  function zeige(v) {
    v = !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (v) {
      // nothing trodden yet: what the draft asks for is the more useful picture
      if (U.art === 'gegangen' && !U.oft && !GGPFADE.linien({ ab: 14, lang: 2.5 }).length) U.art = 'wuerde';
      rechne();
      if (P.mode === 'top') applyCam();
    } else {
      if (U.sommer) sommer(false, true);
      sucheOft();
      panel();
    }
    zeichne();
    const G = rahmen();
    if (G && G.neu) G.neu();
    return U.an;
  }

  // ---------------- a way on the line, a shrub into it, a summer of walking ----------------
  // the hand-drawn way's own rule for how few points carry a line; its ends as they were trodden
  function punkte(l) {
    const roh = l.P.filter((_, i) => i % 2 === 0 || i === l.P.length - 1);
    return GBFORM.strich(roh, 0.12);
  }
  function anlegen(i = U.sel, belag = U.belag) {
    const l = U.L[i];
    if (!l || !GBKAT.typ('weg-frei') || !window.GGZEICHNEN) return 0;
    const b =
      belag === 'tritt'
        ? 0.5
        : belag === 'platten'
          ? 0.8
          : Math.max(0.9, Math.min(1.4, Math.round((l.breit + 0.4) * 10) / 10));
    const id = window.GGZEICHNEN.neu('weg-frei', punkte(l), { belag, rand: 'weich' }, { b });
    if (!id) return 0;
    toast('Der Weg liegt dort, wo gegangen wird.', 2600);
    if (U.an) rechne();
    U.oft = null;
    const G = rahmen();
    if (G && G.waehle) G.waehle('bau', id);
    return id;
  }
  function woanders(i = U.sel) {
    const l = U.L[i];
    if (!l || !GPLAN.add) return false;
    const n = l.P.length,
      k = Math.floor(n * 0.45),
      p = l.P[k],
      a = l.P[Math.max(0, k - 3)],
      b = l.P[Math.min(n - 1, k + 3)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d],
      tu = () => {
        GPLAN.add('aronia', p[0], p[1]);
        // lavender round it, not in a row
        GPLAN.add('lavendel', p[0] + u[0] * 0.9 - u[1] * 0.25, p[1] + u[1] * 0.9 + u[0] * 0.25);
        GPLAN.add('lavendel', p[0] - u[0] * 0.8 - u[1] * 0.4, p[1] - u[1] * 0.8 + u[0] * 0.4);
      },
      G = rahmen();
    if (G && G.verlauf && G.verlauf.gruppe) G.verlauf.gruppe('Lieber woanders', tu);
    else tu();
    toast('Ein Apfelbeerstrauch und Lavendel stehen jetzt im Weg – man geht außen herum, das Gras wächst nach.', 4200);
    merk = null;
    if (U.an) rechne();
    return true;
  }
  function sommer(v, still) {
    U.sommer = !!v;
    if (!v) GGPFADE.schau(null);
    else {
      const G = GGPFADE.G,
        S = RN.gitter([G.x0, G.x0 + G.nx * G.c, G.y0, G.y0 + G.ny * G.c]);
      S.w.set(G.w);
      RN.einlaufen(
        S,
        rechneWege().map(r => ({ P: r.P.map(q => LAGE.zurueck(q[0], q[1])), mal: r.mal })),
        5
      );
      GGPFADE.schau(S);
    }
    if (!still) {
      panel();
      zeichne();
    }
    return U.sommer;
  }

  // ---------------- with the mode ----------------
  let war = false,
    modeWar = '',
    schr = 0;
  KERN.tick(() => {
    const on = modusAn();
    if (!on) {
      if (war) {
        if (U.an || U.sommer) safe(() => zeige(false));
        if (U.pan) {
          U.pan.remove();
          U.pan = null;
          U.panKey = '';
        }
        U.oft = null;
      }
      war = false;
      return;
    }
    const t = performance.now();
    if (!war) {
      war = true;
      schr = -1;
      U.oftT = t + 900;
    }
    if (U.neu && t > U.neu) rechne();
    if (P.mode !== modeWar) {
      modeWar = P.mode;
      panel();
      // back from walking: what was trodden meanwhile
      if (P.mode === 'top' && GGPFADE.S.schritte !== schr) U.oftT = t + 300;
    }
    if (U.oftT && t > U.oftT) {
      U.oftT = 0;
      schr = GGPFADE.S.schritte;
      if (U.an) rechne();
      else sucheOft();
    }
  }, 'gg/gg_pfade_plan');
  const bald = () => {
    if (!modusAn()) return;
    if (U.an) U.neu = performance.now() + 700;
    else if (U.oft) U.oftT = performance.now() + 500;
  };
  for (const e of ['gbau:geaendert', 'gplan:geaendert', 'phase']) KERN.on(e, bald);
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'pfade',
        name: 'Laufwege',
        order: 25,
        an: () => U.an,
        schalte: v => zeige(v),
        ansichten: ['plan', 'vogel'],
      });
  });
  return {
    U,
    zeige,
    art,
    waehle,
    anlegen,
    woanders,
    sommer,
    garten,
    rechne,
    sucheOft,
    zustand: () => ({
      an: U.an,
      art: U.art,
      sel: U.sel,
      sommer: U.sommer,
      ms: U.ms,
      oft: U.oft ? { lang: U.oft.lang, w: Math.round(U.oft.w) } : null,
      L: U.L.map(l => ({ name: l.name, lang: +l.lang.toFixed(1), w: Math.round(l.w), breit: l.breit })),
    }),
  };
})();
window.GGPFADEPLAN = GGPFADEPLAN;

// ===================== feat/gartenbau 6: the mode „Garten & Bau planen“ – bar, catalogue, properties, plan view, the saved plan (GBAU) =====================
// Falko, 2.12.2026: a separate mode specialised in planning garden and buildings, „um zu inspirieren und auszuprobieren … nützlich und
// einfach nutzbar und realistisch“. Menü → Gestalten → „Garten & Bau planen“ (?szenario=gartenbau). The mode's bar switches the
// catalogue (Bauten here, Pflanzen = the garden planner gplan/gplan.js in the same place) and the view (Plan, 3D, Begehen). A building
// is chosen in the catalogue and set by a tap in the plan (or „Hier setzen“ on site); dragging moves it, the round handle turns it;
// its options (size, roof, cladding, colour, door, windows, porch, foundation, furnishing) change it at once in plan and 3D garden.
// The adviser (gbau/gb_regeln.js: building law and practice) and the timber and material list with a rough cost (gbau/gb_liste.js)
// follow every change. Saved: pav-gbau-v1 { v: 1, nid, items: [{ id, typ, x, y, az, o }] } – the planned buildings stand in the garden
// also outside the mode.
import { SAVE } from '../core/save.js';
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { go } from '../game/player.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBKAT } from './gb_katalog.js';
import { GBBAU } from './gb_bau.js';
import { GB3D } from './gb_3d.js';
import { GBREGELN } from './gb_regeln.js';
import { GBLISTE } from './gb_liste.js';
export const GBAU = (() => {
  const okItem = it =>
    !!it &&
    typeof it === 'object' &&
    Number.isInteger(it.id) &&
    !!GBKAT.typ(it.typ) &&
    [it.x, it.y, it.az].every(Number.isFinite) &&
    !!it.o &&
    typeof it.o === 'object';
  const KS = SAVE.key('pav-gbau-v1', {
    owner: 'gbau',
    kind: 'json',
    def: null,
    check: v =>
      v === null || (!!v && typeof v === 'object' && v.v === 1 && Array.isArray(v.items) && v.items.every(okItem)),
  });
  const ST = { v: 1, nid: 1, items: [] };
  const U = {
    on: false,
    kat: 'bauten',
    tab: 'katalog',
    arm: null,
    sel: 0,
    drag: null,
    el: null,
    bar: null,
    warns: [],
    undo: [],
    view: 'plan',
    tgt0: null,
    built: new Map(),
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const r1 = v => Math.round(v * 10) / 10;
  function load() {
    const v = SAVE.get(KS);
    if (!v) return;
    ST.items = v.items.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, o: Object.assign({}, it.o) }));
    ST.nid = Math.max(v.nid | 0, 1, ...ST.items.map(it => it.id + 1));
  }
  const save = () => SAVE.set(KS, { v: 1, nid: ST.nid, items: ST.items });
  const item = id => ST.items.find(it => it.id === id) || null;
  const sel = () => item(U.sel);
  // the construction of an item (cached by its options – the plan view asks for it at every redraw)
  function built(it) {
    const k = it.typ + '|' + JSON.stringify(it.o);
    let e = U.built.get(it.id);
    if (!e || e.k !== k) U.built.set(it.id, (e = { k, B: GBBAU.build(it.typ, it.o) }));
    return e.B;
  }
  // ---------------- changes ----------------
  function snap() {
    U.undo.push(JSON.stringify({ items: ST.items, nid: ST.nid }));
    if (U.undo.length > 40) U.undo.shift();
  }
  function undo() {
    const s = U.undo.pop();
    if (!s) return false;
    const v = JSON.parse(s);
    ST.items = v.items;
    ST.nid = v.nid;
    if (!item(U.sel)) U.sel = 0;
    changed();
    return true;
  }
  let checkT = 0;
  function recheck() {
    const site = GPLAN.site ? GPLAN.site() : null,
      plants = [];
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const g = GPMODEL.sizeAt(e.p, 999, e.seed);
          plants.push({ x: e.x, y: e.y, r: g.w / 2, tree: GPMODEL.isTree(e.p), name: e.p.name });
        }
    } catch (e) {}
    U.warns = GBREGELN.check(
      ST.items.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B: built(it) })),
      site,
      { plants }
    );
  }
  function changed(o = {}) {
    for (const id of [...U.built.keys()]) if (!item(id)) U.built.delete(id);
    GB3D.sync(ST.items);
    save();
    clearTimeout(checkT);
    if (o.now) recheck();
    else
      checkT = setTimeout(() => {
        recheck();
        render();
        redraw();
      }, 120);
    render();
    redraw();
    KERN.emit('gbau:geaendert', { n: ST.items.length });
  }
  const redraw = () => {
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty();
  };
  function add(typ, x, y, o = {}) {
    const T = GBKAT.typ(typ);
    if (!T) return 0;
    snap();
    const it = {
      id: ST.nid++,
      typ,
      x: r1(x),
      y: r1(y),
      az: Number.isFinite(o.az) ? o.az : T.def.veranda > 0 ? 0 : 270,
      o: Object.assign({}, o.o || {}),
    };
    ST.items.push(it);
    U.sel = it.id;
    U.tab = 'bau';
    changed();
    return it.id;
  }
  function remove(id) {
    const i = ST.items.findIndex(it => it.id === id);
    if (i < 0) return false;
    snap();
    ST.items.splice(i, 1);
    if (U.sel === id) U.sel = 0;
    changed();
    return true;
  }
  function setOpt(id, k, v) {
    const it = item(id);
    if (!it) return false;
    snap();
    if (k === 'az') it.az = ((Math.round(v) % 360) + 360) % 360;
    else if (k === 'x' || k === 'y') it[k] = r1(v);
    else {
      it.o[k] = v;
      if (k === 'dach') delete it.o.neig; // another roof: its usual pitch
      // keep only what the catalogue accepts (limits, combinations)
      const full = GBKAT.opts(it.typ, it.o),
        def = GBKAT.typ(it.typ).def;
      it.o = {};
      for (const q of Object.keys(full)) if (full[q] !== def[q]) it.o[q] = full[q];
    }
    changed();
    return true;
  }
  function duplicate(id) {
    const it = item(id);
    if (!it) return 0;
    const B = built(it);
    return add(it.typ, it.x + B.o.w + 1, it.y, { az: it.az, o: it.o });
  }
  function select(id) {
    U.sel = item(id) ? id : 0;
    if (U.sel) U.tab = 'bau';
    else if (U.tab === 'bau') U.tab = 'katalog';
    render();
    redraw();
  }
  // ---------------- the plan view (hooks of world/siteplan.js) ----------------
  const active = () => U.on && P.mode === 'top';
  const C = (it, B) => GBREGELN.corners(it, GBREGELN.wallRect(B));
  const handle = (it, B) => GB3D.toSite(GB3D.rotOf(it), 0, B.foot.hy + B.foot.ver + Math.max(1.2, wpp() * 34));
  const wpp = () => P.th / Math.max(1, stage.clientHeight);
  function draw(pr) {
    if (!ST.items.length || P.mode !== 'top') return '';
    const pts = L =>
      L.map(p => pr(p[0], p[1], 0.06))
        .map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1))
        .join(' ');
    let h = '';
    const flag = new Map();
    for (const w of U.warns) if (w.id && w.lvl !== 'gut' && flag.get(w.id) !== 'warn') flag.set(w.id, w.lvl);
    for (const it of ST.items) {
      const B = built(it);
      if (!B) continue;
      const on = it.id === U.sel,
        r = GB3D.rotOf(it),
        f = B.foot,
        cls =
          'gb-f' +
          (B.facts.geschlossen ? '' : ' open') +
          (on ? ' on' : '') +
          (flag.get(it.id) ? ' ' + flag.get(it.id) : '');
      h += `<polygon class="gb-roof${on ? ' on' : ''}" points="${pts(GBREGELN.corners(it, f.roof))}"/>`;
      h += `<polygon class="${cls}" points="${pts(GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]))}"/>`;
      if (f.ver > 0)
        h += `<polygon class="gb-ver" points="${pts(GBREGELN.corners(it, [-f.hx, f.hx, f.hy, f.hy + f.ver]))}"/>`;
      if (f.door) {
        // the door: its leaf open at a right angle and the swing
        const a = GB3D.toSite(r, f.door[0], f.hy),
          b = GB3D.toSite(r, f.door[1], f.hy),
          w = f.door[1] - f.door[0],
          o = GB3D.toSite(r, f.door[0], f.hy + Math.min(w, 0.9)),
          pa = pr(a[0], a[1], 0.06),
          pb = pr(b[0], b[1], 0.06),
          po = pr(o[0], o[1], 0.06),
          R = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) * Math.min(1, 0.9 / w);
        h += `<path class="gb-door" d="M${pa[0].toFixed(1)},${pa[1].toFixed(1)} L${po[0].toFixed(1)},${po[1].toFixed(1)} A${R.toFixed(1)},${R.toFixed(1)} 0 0 1 ${pb[0].toFixed(1)},${pb[1].toFixed(1)}"/>`;
      }
      const c = pr(it.x, it.y, 0.06);
      h += `<text class="gb-lb${on ? ' on' : ''}" x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}">${esc(B.facts.name)}</text>`;
      if (on) {
        // sizes along two sides, the handle that turns it
        const m1 = GB3D.toSite(r, 0, -f.hy - Math.max(0.5, wpp() * 16)),
          m2 = GB3D.toSite(r, -f.hx - Math.max(0.6, wpp() * 20), f.ver / 2),
          p1 = pr(m1[0], m1[1], 0.06),
          p2 = pr(m2[0], m2[1], 0.06),
          hp = handle(it, B),
          ph = pr(hp[0], hp[1], 0.06),
          fr = GB3D.toSite(r, 0, f.hy + f.ver),
          pf = pr(fr[0], fr[1], 0.06);
        h += `<text class="gb-dim" x="${p1[0].toFixed(1)}" y="${p1[1].toFixed(1)}">${de(B.o.w)} m</text>`;
        h += `<text class="gb-dim" x="${p2[0].toFixed(1)}" y="${p2[1].toFixed(1)}">${de(B.o.d + f.ver)} m</text>`;
        h += `<line class="gb-hl" x1="${pf[0].toFixed(1)}" y1="${pf[1].toFixed(1)}" x2="${ph[0].toFixed(1)}" y2="${ph[1].toFixed(1)}"/>`;
        h += `<circle class="gb-h" cx="${ph[0].toFixed(1)}" cy="${ph[1].toFixed(1)}" r="9"/><text class="gb-ht" x="${ph[0].toFixed(1)}" y="${(ph[1] + 4).toFixed(1)}">↻</text>`;
      }
    }
    if (U.arm && U.hover) {
      const B = GBBAU.build(U.arm, {}),
        ghost = { x: U.hover[0], y: U.hover[1], az: GBKAT.typ(U.arm).def.veranda > 0 ? 0 : 270 };
      h += `<polygon class="gb-f ghost" points="${pts(C(ghost, B))}"/>`;
    }
    return h;
  }
  function hit(gp) {
    for (let i = ST.items.length - 1; i >= 0; i--) {
      const it = ST.items[i],
        B = built(it);
      if (B && GBREGELN.inP(gp, C(it, B))) return it;
    }
    return null;
  }
  const HOOK = {
    draw,
    down(e, gp) {
      if (!active()) return false;
      if (U.arm) return 'keep';
      const s = sel();
      if (s) {
        const hp = handle(s, built(s));
        if (Math.hypot(gp[0] - hp[0], gp[1] - hp[1]) < Math.max(0.6, wpp() * 16)) {
          U.drag = { id: s.id, rot: true, moved: false };
          return 'take';
        }
      }
      const it = hit(gp);
      if (!it) return false;
      if (U.sel !== it.id) select(it.id);
      U.drag = { id: it.id, dx: it.x - gp[0], dy: it.y - gp[1], moved: false };
      return 'take';
    },
    move(e, gp) {
      const g = U.drag,
        it = g && item(g.id);
      if (!it) return;
      if (!g.moved) snap();
      g.moved = true;
      if (g.rot) {
        // the front looks at the pointer; steps of 5°, of 15° near them
        let deg = (Math.atan2(gp[0] - it.x, gp[1] - it.y) * 180) / Math.PI + 90;
        deg = Math.round(deg / 5) * 5;
        if (Math.abs(deg / 15 - Math.round(deg / 15)) < 0.34) deg = Math.round(deg / 15) * 15;
        it.az = ((deg % 360) + 360) % 360;
      } else {
        it.x = r1(gp[0] + g.dx);
        it.y = r1(gp[1] + g.dy);
      }
      GB3D.move(it.id, it.x, it.y, it.az);
      renderSel(true);
      redraw();
    },
    up() {
      const g = U.drag;
      U.drag = null;
      if (g && g.moved) changed();
    },
    tap(e, gp) {
      if (!active()) return false;
      if (U.arm) {
        const typ = U.arm;
        arm(null);
        add(typ, gp[0], gp[1]);
        toast(GBKAT.typ(typ).name + ' gesetzt – ziehen verschiebt, der runde Griff dreht.', 3200);
        return true;
      }
      const it = hit(gp);
      if (it) {
        select(it.id);
        return true;
      }
      if (U.sel) select(0);
      return false;
    },
  };
  SITEPLAN.hooks.push(HOOK);
  function arm(typ) {
    U.arm = typ && GBKAT.typ(typ) ? typ : null;
    U.hover = null;
    document.body.dataset.gbarm = U.arm ? '1' : '';
    if (U.arm && GPLAN.arm) GPLAN.arm(null);
    render();
    redraw();
  }
  // ---------------- the mode's bar ----------------
  function makeBar() {
    if (U.bar) return;
    const b = document.createElement('nav');
    b.id = 'gbbar';
    b.hidden = true;
    b.setAttribute('aria-label', 'Garten & Bau planen');
    b.innerHTML =
      '<b class="gb-t">Garten &amp; Bau</b>' +
      '<span class="gb-g" role="group" aria-label="Katalog"><button type="button" data-kat="bauten">Bauten</button><button type="button" data-kat="pflanzen">Pflanzen</button></span>' +
      '<span class="gb-g" role="group" aria-label="Ansicht"><button type="button" data-view="plan" title="Draufsicht: setzen, schieben, drehen">Plan</button><button type="button" data-view="3d" title="Von außen ansehen: ziehen dreht, Rad zoomt">3D</button><button type="button" data-view="walk" title="Durch den Garten gehen und hineinschauen">Begehen</button></span>' +
      '<button type="button" data-gb="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig">↶</button>' +
      '<button type="button" class="gb-x" data-gb="exit" title="Planung beenden – das Geplante bleibt im Garten stehen">Beenden</button>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(b);
    b.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.kat) setKat(t.dataset.kat);
      else if (t.dataset.view) view(t.dataset.view);
      else if (t.dataset.gb === 'undo') {
        if (U.kat === 'pflanzen' && GPLAN.undo) GPLAN.undo();
        else if (!undo()) toast('Nichts zum Zurücknehmen.', 1800);
      } else if (t.dataset.gb === 'exit') exit();
    });
    U.bar = b;
  }
  function renderBar() {
    if (!U.bar) return;
    U.bar
      .querySelectorAll('[data-kat]')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.kat === U.kat ? 'true' : 'false'));
    U.bar
      .querySelectorAll('[data-view]')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.view === U.view ? 'true' : 'false'));
  }
  function setKat(k) {
    U.kat = k === 'pflanzen' ? 'pflanzen' : 'bauten';
    document.body.dataset.gbkat = U.on ? U.kat : '';
    if (U.kat === 'pflanzen') {
      arm(null);
      if (U.view !== 'plan') view('plan');
      if (!GPLAN.ui.open) GPLAN.open();
    }
    render();
    renderBar();
  }
  // ---------------- views ----------------
  function view(v) {
    const s = sel(),
      B = s && built(s);
    U.view = v;
    if (v === 'plan') {
      if (P.mode !== 'top') go('draufsicht');
      if (!GPLAN.ui.open) GPLAN.open();
      else requestAnimationFrame(() => GPLAN.frameGarden());
    } else if (v === '3d') {
      if (!U.tgt0) U.tgt0 = { tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el };
      go('modell');
      P.tgt = s ? [s.x, s.y, 1.2] : [2, -3, 1];
      P.r = s ? Math.max(9, Math.max(B.o.w, B.o.d) * 2.6) : 46;
      P.el = s ? 16 : 28;
      if (s) P.az = GBREGELN.frontDeg(s) + 28;
    } else {
      go('garten');
      if (s) {
        // a few steps before the door, looking at it
        const r = GB3D.rotOf(s),
          p = GB3D.toSite(r, B.foot.door ? (B.foot.door[0] + B.foot.door[1]) / 2 : 0, B.foot.hy + B.foot.ver + 3.2);
        P.x = p[0];
        P.y = p[1];
        P.feet = KERN.ground ? KERN.ground(p[0], p[1]) : 0;
        P.yaw = (GBREGELN.frontDeg(s) + 180) % 360;
        P.pitch = -2;
        P.body = P.yaw;
      }
    }
    document.body.dataset.gbview = U.on ? v : '';
    renderBar();
    render();
    markDirty(true);
  }
  // ---------------- the panel ----------------
  function makePanel() {
    if (U.el) return U.el;
    makeBar();
    const el = document.createElement('aside');
    el.id = 'gbau';
    el.hidden = true;
    el.setAttribute('aria-label', 'Bauten planen');
    el.innerHTML =
      '<header><h3>Bauten</h3><button type="button" class="gb-fold" data-gb="fold" aria-label="Einklappen" aria-expanded="true">▾</button></header>' +
      '<nav class="gb-tabs" role="tablist"><button type="button" role="tab" data-tab="katalog">Katalog</button><button type="button" role="tab" data-tab="bau">Eigenschaften</button><button type="button" role="tab" data-tab="hinweise">Hinweise<b></b></button><button type="button" role="tab" data-tab="listen">Holz &amp; Kosten</button></nav>' +
      '<div class="gb-body"></div>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('keydown', e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) e.stopPropagation();
    });
    U.el = el;
    return el;
  }
  const q$ = s => U.el && U.el.querySelector(s);
  // a small front view of a type as a picture for the catalogue
  function pic(T) {
    const o = T.def,
      W = 64,
      H = 44,
      k = Math.min(46 / o.w, 20 / o.h),
      w = o.w * k,
      h = o.h * k,
      x0 = (W - w) / 2,
      y1 = H - 5,
      y0 = y1 - h,
      F = GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0],
      col = '#' + F.hex.toString(16).padStart(6, '0'),
      glass = o.wand === 'glas';
    let s = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    const rise =
      o.dach === 'sattel'
        ? o.first === 'giebel'
          ? (o.w / 2) * Math.tan((o.neig * Math.PI) / 180) * k
          : 5
        : o.dach === 'pult'
          ? 4
          : o.dach === 'flach'
            ? 1.5
            : 0;
    if (T.kind === 'haus') {
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${glass ? '#cfe6ee' : col}" stroke="#3a332c" stroke-width=".8"/>`;
      if (glass)
        for (let i = 1; i < 5; i++)
          s += `<line x1="${x0 + (w * i) / 5}" y1="${y0}" x2="${x0 + (w * i) / 5}" y2="${y1}" stroke="${col}" stroke-width="1"/>`;
      s += `<rect x="${x0 + w * 0.42}" y="${y1 - 13}" width="${o.tuer.startsWith('doppel') ? 11 : 6.5}" height="13" fill="${glass || o.tuer.includes('glas') ? '#e9f4f7' : '#5b4032'}" stroke="#3a332c" stroke-width=".6"/>`;
      if (!glass && o.fenster !== 'keine')
        s += `<rect x="${x0 + w * 0.12}" y="${y1 - 12}" width="7" height="6" fill="#e9f4f7" stroke="#3a332c" stroke-width=".6"/>`;
    } else {
      for (const x of [x0 + 1, x0 + w - 3])
        s += `<rect x="${x}" y="${y0}" width="2" height="${h}" fill="${col}" stroke="#3a332c" stroke-width=".5"/>`;
      if (o.innen === 'holz')
        s += `<rect x="${x0 + 4}" y="${y1 - h * 0.7}" width="${w - 8}" height="${h * 0.7}" fill="#b98f5e" stroke="#3a332c" stroke-width=".5"/>`;
    }
    const rc =
      {
        schindel: '#4f6a52',
        pappe: '#2b2927',
        blech: '#5d5f62',
        well: '#9a9c9e',
        ziegel: '#8e4b3b',
        gruen: '#6f7d46',
        glas: '#bfdbe6',
      }[o.deck] || '#6b5a48';
    if (o.dach === 'sattel' && o.first === 'giebel')
      s += `<polygon points="${x0 - 3},${y0} ${W / 2},${y0 - rise} ${x0 + w + 3},${y0}" fill="${glass ? '#cfe6ee' : col}" stroke="${rc}" stroke-width="2.2" stroke-linejoin="round"/>`;
    else if (o.dach === 'pergola')
      for (let i = 0; i < 7; i++)
        s += `<rect x="${x0 - 2 + ((w + 2) * i) / 6}" y="${y0 - 3}" width="1.6" height="3" fill="${col}"/>`;
    else
      s += `<polygon points="${x0 - 3},${y0} ${x0 - 3},${y0 - Math.max(2, rise * 0.4)} ${x0 + w + 3},${y0 - Math.max(2.5, rise)} ${x0 + w + 3},${y0}" fill="${rc}" stroke="#3a332c" stroke-width=".6"/>`;
    return s + `<line x1="2" y1="${y1}" x2="${W - 2}" y2="${y1}" stroke="#6f8f55" stroke-width="1.4"/></svg>`;
  }
  const chips = (k, L, cur, o = {}) =>
    `<div class="gb-row"><label>${o.label}</label><div class="gb-chips">` +
    L.map(
      e =>
        `<button type="button" data-set="${k}" data-v="${esc(e.id)}" aria-pressed="${String(e.id) === String(cur)}"${e.hex != null ? ` class="sw" style="--c:#${e.hex.toString(16).padStart(6, '0')}" title="${esc(e.name)}"` : ''}>${e.hex != null ? '' : esc(e.short || e.name)}</button>`
    ).join('') +
    '</div></div>';
  function renderSel(light) {
    const box = q$('.gb-body');
    if (!box || U.tab !== 'bau') return;
    const it = sel();
    if (!it) {
      box.innerHTML =
        '<p class="gb-hint">Nichts ausgewählt. Einen Bau im Plan antippen – oder im Katalog einen neuen wählen.</p>';
      return;
    }
    const T = GBKAT.typ(it.typ),
      B = built(it),
      o = B.o,
      f = B.facts,
      fest = new Set(T.fest || []),
      site = GPLAN.site ? GPLAN.site() : null,
      dB = site ? GBREGELN.polyDist(C(it, B), site.boundary) : null;
    if (light) {
      const p = box.querySelector('.gb-pos');
      if (p) p.textContent = pos(it, dB);
      return;
    }
    let h = `<div class="gb-selh"><b>${esc(f.name)}</b><button type="button" data-gb="dup" title="Noch einmal daneben setzen">Duplizieren</button><button type="button" data-gb="del" title="Entfernen (Entf)">Löschen</button><button type="button" class="x" data-gb="desel" aria-label="Auswahl aufheben">×</button></div>`;
    h += `<p class="gb-facts">${de(f.grund)} m² Grundfläche${f.innen ? ' · ' + de(f.innen) + ' m² innen' : ''} · First ${de(f.first, 2)} m${f.raum ? ' · ' + de(f.raum, 0) + ' m³ umbauter Raum' : ''}</p>`;
    h += `<p class="gb-pos">${pos(it, dB)}</p>`;
    h += `<div class="gb-row"><label>Größe</label><div class="gb-chips">${T.gr.map(([n, w, d]) => `<button type="button" data-gr="${w},${d}" aria-pressed="${o.w === w && o.d === d}">${esc(n)}</button>`).join('')}</div></div>`;
    h += `<div class="gb-row gb-num"><label>Maße</label><span><input type="number" data-num="w" min="${T.lim.w[0]}" max="${T.lim.w[1]}" step="0.1" value="${o.w}" aria-label="Breite in Metern"> × <input type="number" data-num="d" min="${T.lim.d[0]}" max="${T.lim.d[1]}" step="0.1" value="${o.d}" aria-label="Tiefe in Metern"> m, Wand <input type="number" data-num="h" min="${T.lim.h[0]}" max="${T.lim.h[1]}" step="0.05" value="${o.h}" aria-label="Wandhöhe in Metern"> m</span></div>`;
    h += `<div class="gb-row"><label>Drehen</label><div class="gb-chips"><button type="button" data-rot="-15" title="15° nach links">↺</button><button type="button" data-rot="15" title="15° nach rechts (R)">↻</button><button type="button" data-rot="90">90°</button><span class="gb-az">${T.kind === 'haus' ? 'Tür' : 'Front'} nach ${GBREGELN.dirName(GBREGELN.frontDeg(it))}</span></div></div>`;
    if (!fest.has('dach')) h += chips('dach', GBKAT.DACH, o.dach, { label: 'Dach' });
    if (o.dach === 'sattel' && !fest.has('first') && !(o.veranda > 0))
      h += chips(
        'first',
        [
          { id: 'giebel', name: 'Giebel vorn' },
          { id: 'traufe', name: 'Traufe vorn' },
        ],
        o.first,
        { label: 'First' }
      );
    if (o.dach === 'sattel' || o.dach === 'pult')
      h += `<div class="gb-row gb-num"><label>Neigung</label><span><input type="range" data-num="neig" min="${o.dach === 'pult' ? 5 : 15}" max="${o.dach === 'pult' ? 25 : 45}" step="1" value="${o.neig}" aria-label="Dachneigung in Grad"> <output>${o.neig}°</output></span></div>`;
    if (!fest.has('deck') && o.dach !== 'pergola')
      h += chips(
        'deck',
        GBKAT.DECKUNG.filter(e => e.id !== 'glas' || o.wand === 'glas'),
        o.deck,
        { label: 'Deckung' }
      );
    if (!fest.has('wand'))
      h += chips(
        'wand',
        GBKAT.WAENDE.filter(e => e.id !== 'glas').map(e => ({ id: e.id, name: e.name, short: e.name.split(' (')[0] })),
        o.wand,
        { label: 'Fassade' }
      );
    h += chips('farbe', GBKAT.FARBEN, o.farbe, { label: o.wand === 'glas' ? 'Rahmen' : 'Farbe' });
    if (!fest.has('tuer')) h += chips('tuer', GBKAT.TUEREN, o.tuer, { label: 'Tür' });
    if (!fest.has('tuerpos'))
      h += chips(
        'tuerpos',
        [
          { id: 'links', name: 'links' },
          { id: 'mitte', name: 'mittig' },
          { id: 'rechts', name: 'rechts' },
        ],
        o.tuerpos,
        { label: 'Türlage' }
      );
    if (!fest.has('fenster')) h += chips('fenster', GBKAT.FENSTER, o.fenster, { label: 'Fenster' });
    if (!fest.has('veranda'))
      h += chips(
        'veranda',
        [
          { id: 0, name: 'keine' },
          { id: 1.2, name: '1,2 m' },
          { id: 1.8, name: '1,8 m' },
          { id: 2.4, name: '2,4 m' },
        ],
        o.veranda,
        { label: 'Veranda' }
      );
    if (T.kind === 'haus')
      h += chips(
        'fund',
        GBKAT.FUNDAMENTE.map(e => ({ id: e.id, name: e.name, short: e.name.split(' (')[0] })),
        o.fund,
        { label: 'Fundament' }
      );
    h += `<div class="gb-row"><label>Dazu</label><div class="gb-chips">${fest.has('regen') ? '' : `<button type="button" data-tog="regen" aria-pressed="${!!o.regen}">Rinne + Regentonne</button>`}<button type="button" data-tog="innen" aria-pressed="${o.innen !== 'leer'}">eingerichtet</button></div></div>`;
    const S = GBLISTE.summe(B);
    h += `<p class="gb-cost">Holz ${de(S.m3, 2)} m³ · etwa ${S.alles} € gekauft, ${S.eigen} € mit eigenem Holz</p>`;
    const ws = U.warns.filter(w => w.id === it.id);
    if (ws.length) h += '<ul class="gb-warns">' + ws.map(warnLi).join('') + '</ul>';
    h += `<div class="gb-row"><div class="gb-chips"><button type="button" class="acc" data-view="3d">Von außen ansehen</button><button type="button" class="acc" data-view="walk">Hingehen</button></div></div>`;
    box.innerHTML = h;
  }
  const pos = (it, dB) => `Lage ${de(it.x)} / ${de(it.y)} m${dB != null ? ' · ' + de(dB) + ' m zur Grenze' : ''}`;
  const warnLi = w =>
    `<li class="${w.lvl}"><details><summary><b>${w.lvl === 'warn' ? 'Warnung' : w.lvl === 'gut' ? 'Gut' : 'Hinweis'}</b>${esc(w.text)}</summary><small>${esc(w.grund)}</small></details></li>`;
  function render() {
    if (!U.el) return;
    const show = U.on && U.kat === 'bauten';
    U.el.hidden = !show;
    if (!show) return;
    if (U.tab === 'bau' && !sel()) U.tab = 'katalog';
    U.el.querySelectorAll('[data-tab]').forEach(b => {
      b.setAttribute('aria-selected', b.dataset.tab === U.tab ? 'true' : 'false');
      if (b.dataset.tab === 'bau') b.disabled = !sel();
    });
    const nb = q$('[data-tab="hinweise"] b'),
      nw = U.warns.filter(w => w.lvl === 'warn').length,
      nh = U.warns.filter(w => w.lvl === 'hint').length;
    nb.textContent = nw + nh ? String(nw + nh) : '';
    nb.className = nw ? 'bad' : '';
    const body = q$('.gb-body');
    let h = '';
    if (U.tab === 'bau') return renderSel();
    if (U.tab === 'katalog') {
      h += `<p class="gb-hint">${U.arm ? '<b>' + esc(GBKAT.typ(U.arm).name) + '</b> gewählt – ' + (U.view === 'plan' ? 'jetzt in den Plan tippen.' : 'unten „Hier setzen“ oder zurück in den Plan.') : 'Einen Bau wählen, dann in den Plan tippen. Ziehen verschiebt, der runde Griff dreht; alles Weitere stellst du danach ein.'}</p>`;
      if (U.arm && U.view === 'walk')
        h +=
          '<div class="gb-row"><div class="gb-chips"><button type="button" class="acc" data-gb="here">Hier setzen</button></div></div>';
      let grp = '';
      for (const T of GBKAT.TYPEN) {
        if (T.gruppe !== grp) h += `<h4>${esc((grp = T.gruppe))}</h4>`;
        h += `<button type="button" class="gb-card" data-arm="${T.id}" aria-pressed="${U.arm === T.id}">${pic(T)}<span><b>${esc(T.name)}</b><small>${esc(T.text)}</small><i>${de(T.def.w)} × ${de(T.def.d)} m</i></span></button>`;
      }
      h +=
        '<p class="gb-hint">Flächen und Beete, mehr Pflanzen, Ausstattung und Vorlagen folgen in den nächsten Versionen.</p>';
    } else if (U.tab === 'hinweise') {
      if (!ST.items.length)
        h +=
          '<p class="gb-hint">Noch nichts geplant. Der Berater prüft Grenzabstand, Bach, Nachbarbauten, Dach, Sonne, Feuerstätte und die Bauordnung.</p>';
      else if (!U.warns.length) h += '<p class="gb-hint">Keine Hinweise.</p>';
      else {
        const ord = { warn: 0, hint: 1, gut: 2 };
        h +=
          '<ul class="gb-warns">' +
          U.warns
            .slice()
            .sort((a, b) => ord[a.lvl] - ord[b.lvl])
            .map(w => warnLi(w).replace('<li ', `<li data-pick="${w.id || 0}" `))
            .join('') +
          '</ul>';
        h +=
          '<p class="gb-hint">Hinweise mit Quelle, Stand 2.12.2026 – unverbindlich, keine Rechtsberatung. Verbindlich antwortet das Bauamt des Landkreises Hildburghausen.</p>';
      }
    } else {
      if (!ST.items.length)
        h +=
          '<p class="gb-hint">Noch nichts geplant – die Holz- und Materialliste entsteht aus dem, was im Plan steht.</p>';
      else {
        h +=
          '<div class="gb-row"><div class="gb-chips"><button type="button" data-gb="copy">Kopieren</button><button type="button" data-gb="download">Herunterladen</button><button type="button" data-gb="print">Drucken</button></div></div><p class="gb-msg" hidden></p>';
        h += `<pre class="gb-list">${esc(listText())}</pre>`;
      }
    }
    body.innerHTML = h;
  }
  const today = () => new Date().toLocaleDateString('de-DE');
  const listText = () =>
    GBLISTE.text(
      ST.items.map(it => ({ B: built(it) })),
      { datum: today() }
    );
  function msg(t) {
    const m = q$('.gb-msg');
    if (!m) return;
    m.hidden = false;
    m.textContent = t;
  }
  function onClick(e) {
    const t = e.target.closest('button');
    if (!t) {
      const li = e.target.closest('li[data-pick]');
      if (li && +li.dataset.pick) select(+li.dataset.pick);
      return;
    }
    const it = sel(),
      d = t.dataset;
    if (d.tab) {
      U.tab = d.tab;
      render();
    } else if (d.arm) arm(U.arm === d.arm ? null : d.arm);
    else if (d.view) view(d.view);
    else if (d.set && it) setOpt(it.id, d.set, d.set === 'veranda' ? +d.v : d.v);
    else if (d.gr && it) {
      const [w, dd] = d.gr.split(',').map(Number);
      snap();
      it.o.w = w;
      setOptQuiet(it, 'd', dd);
      changed();
    } else if (d.rot && it) setOpt(it.id, 'az', it.az + +d.rot);
    else if (d.tog && it) {
      if (d.tog === 'regen') setOpt(it.id, 'regen', !built(it).o.regen);
      else setOpt(it.id, 'innen', built(it).o.innen === 'leer' ? GBKAT.typ(it.typ).def.innen : 'leer');
    } else if (d.gb === 'del' && it) remove(it.id);
    else if (d.gb === 'dup' && it) duplicate(it.id);
    else if (d.gb === 'desel') select(0);
    else if (d.gb === 'fold') {
      const f = U.el.classList.toggle('folded');
      t.setAttribute('aria-expanded', f ? 'false' : 'true');
      t.textContent = f ? '▴' : '▾';
    } else if (d.gb === 'here') placeHere();
    else if (d.gb === 'copy') {
      const txt = listText();
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
        () => msg('Liste kopiert.'),
        () => msg('Kopieren ging nicht – bitte herunterladen.')
      );
    } else if (d.gb === 'download') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([listText()], { type: 'text/plain;charset=utf-8' }));
      a.download = 'garten-bau-holzliste.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      msg('Liste gespeichert.');
    } else if (d.gb === 'print') {
      const w = window.open('', '_blank');
      if (!w) return msg('Das Druckfenster wurde blockiert.');
      w.document.write(
        '<title>Holz- und Materialliste</title><pre style="font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap">' +
          esc(listText()) +
          '</pre>'
      );
      w.document.close();
      w.print();
    }
  }
  function setOptQuiet(it, k, v) {
    it.o[k] = v;
    const full = GBKAT.opts(it.typ, it.o),
      def = GBKAT.typ(it.typ).def;
    it.o = {};
    for (const q of Object.keys(full)) if (full[q] !== def[q]) it.o[q] = full[q];
  }
  function onChange(e) {
    const t = e.target,
      it = sel();
    if (!it || !t.dataset || !t.dataset.num) return;
    const v = parseFloat(String(t.value).replace(',', '.'));
    if (Number.isFinite(v)) setOpt(it.id, t.dataset.num, v);
  }
  // on site: the chosen type a few steps in front of the walker, its front towards them
  function placeHere() {
    if (!U.arm) return 0;
    const a = (P.yaw * Math.PI) / 180,
      T = GBKAT.typ(U.arm),
      d = T.def.d / 2 + (T.def.veranda || 0) + 3,
      typ = U.arm;
    arm(null);
    return add(typ, P.x + Math.sin(a) * d, P.y + Math.cos(a) * d, { az: (((P.yaw + 180 + 90) % 360) + 360) % 360 });
  }
  // ---------------- start and end of the mode ----------------
  function enter() {
    makePanel();
    if (U.on) return;
    U.on = true;
    U.bar.hidden = false;
    document.body.dataset.gbmodus = '1';
    setKat(U.kat);
    view('plan');
    recheck();
    render();
    const b = $('gbaubtn');
    if (b) b.setAttribute('aria-pressed', 'true');
    KERN.emit('gbau:modus', { on: true });
  }
  function exit() {
    if (!U.on) return;
    U.on = false;
    arm(null);
    U.drag = null;
    U.bar.hidden = true;
    U.el.hidden = true;
    document.body.dataset.gbmodus = '';
    document.body.dataset.gbkat = '';
    document.body.dataset.gbview = '';
    if (GPLAN.ui.open) GPLAN.close();
    if (U.tgt0) {
      P.tgt = U.tgt0.tgt;
      U.tgt0 = null;
    }
    if (P.mode !== 'walk') go('garten');
    const b = $('gbaubtn');
    if (b) b.setAttribute('aria-pressed', 'false');
    redraw();
    KERN.emit('gbau:modus', { on: false });
  }
  KERN.scenario('gartenbau', { label: 'Garten & Bau planen', order: 13, run: () => enter() });
  whenLoaded(() => {
    const b = $('gbaubtn');
    if (b)
      b.addEventListener('click', () => {
        if (window.HUD && HUD.setMenu) HUD.setMenu(false);
        U.on ? exit() : enter();
      });
    load();
    if (ST.items.length) {
      GB3D.sync(ST.items);
      recheck();
    }
  });
  window.addEventListener(
    'keydown',
    e => {
      if (!U.on || e.repeat) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const it = sel();
      if (e.key === 'Escape' && U.arm) {
        arm(null);
        e.stopPropagation();
      } else if (U.kat !== 'bauten') return;
      else if ((e.key === 'Delete' || e.key === 'Backspace') && it && P.mode === 'top') {
        e.preventDefault();
        e.stopImmediatePropagation();
        remove(it.id);
      } else if ((e.key === 'r' || e.key === 'R') && it && P.mode !== 'walk')
        setOpt(it.id, 'az', it.az + (e.shiftKey ? -15 : 15));
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && P.mode === 'top') {
        e.preventDefault();
        e.stopImmediatePropagation();
        undo();
      }
    },
    true
  );
  // the ghost of the chosen type follows the pointer over the plan
  stage.addEventListener('pointermove', e => {
    if (!U.arm || !active() || !SITEPLAN.ground) return;
    const gp = SITEPLAN.ground(e);
    if (!gp) return;
    U.hover = [r1(gp[0]), r1(gp[1])];
    SITEPLAN.drawOverlay();
  });
  // the view changed from outside (menu, Esc): the bar follows; back in the plan the plants' planner opens again
  let lastMode = P.mode;
  KERN.tick(() => {
    if (!U.on || P.mode === lastMode) {
      lastMode = P.mode;
      return;
    }
    lastMode = P.mode;
    const v = P.mode === 'top' ? 'plan' : P.mode === 'orbit' ? '3d' : 'walk';
    if (v !== U.view) {
      U.view = v;
      document.body.dataset.gbview = v;
      if (v !== 'plan' && U.kat === 'pflanzen') U.kat = 'bauten';
      document.body.dataset.gbkat = U.kat;
      renderBar();
      render();
    }
  }, 'gbau/gb_modus');
  return {
    enter,
    exit,
    add,
    remove,
    setOpt,
    select,
    duplicate,
    undo,
    arm,
    view,
    setKat,
    placeHere,
    listText,
    built,
    recheck,
    get on() {
      return U.on;
    },
    get state() {
      return ST;
    },
    get ui() {
      return U;
    },
    get warnings() {
      return U.warns;
    },
  };
})();
window.GBAU = GBAU;
Object.assign(window, { GBKAT, GBBAU, GBREGELN, GBLISTE }); // for tests and the console

// ===================== natur-gaeste 7: among one's guests – what they say, what one can do with them (GGGASPIEL) =====================
// On foot in the garden one is the host: guests greet him, answer when spoken to, he turns the sausages, puts wood on the fire, throws a stick at Wikingerschach, calls them to
// a toast, leads the conga or shows them round. What somebody says stands in a small bubble over his head, never more than three at a time, only near. The picture of
// them all is really taken – from where the camera stands – and can be kept.
//   GGGASPIEL.an(F, o)      o: { figs: () => figures, boden(x, y), P0, datum: text for the picture }     GGGASPIEL.takt(dt)     GGGASPIEL.horch(e)
//   GGGASPIEL.sag(i, text)  GGGASPIEL.TASTEN: what the number keys start     GGGASPIEL.weg()
import * as THREE from 'three';
import { $, cam, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { toast } from '../audio/audio.js';
import { GBGAWORTE as WORTE } from '../gbau/gb_gaeste_worte.js';
import { GGGATON as TON } from './gg_gaeste_ton.js';
import { GGGASTIM as STIM } from './gg_gaeste_stimmung.js';
export const GGGASPIEL = (() => {
  const S = { blasen: 0, gesagt: 0, bild: '', letzte: '', geredet: 0, geruehrt: 0 };
  let F = null,
    O = null,
    war = new Set(),
    t = 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const denk = (s, ms = 3400) => (PLAY.think ? PLAY.think(s, ms) : toast(s, ms));
  // ---------------------------------------------------------------- bubbles ----------------------------------------------------------------
  let box = null,
    letzt = -9;
  const BL = []; // { el, i, bis, w }
  const WICHTIG = new Set(['prost', 'flasche', 'foto', 'fotoWarte', 'wurst', 'polonaise', 'singt', 'gewonnen', 'schatz', 'wespe', 'rede', 'danke', 'zettel', 'heiss', 'topf', 'regen', 'mussMal', 'nacht', 'antwort']); // prettier-ignore
  function sag(i, text, w = 1) {
    if (!F || !text) return;
    if (!box) {
      box = document.createElement('div');
      box.id = 'gggaestesp';
      box.setAttribute('aria-hidden', 'true');
      ($('stage') || document.body).appendChild(box);
    }
    let b = BL.find(q => q.i === i);
    if (!b && BL.length >= 3) {
      // the least important, oldest one makes room
      const alt = BL.slice().sort((p, q) => p.w - q.w || p.bis - q.bis)[0];
      if (alt.w > w) return;
      fort(alt);
    }
    if (!b) {
      b = { el: document.createElement('div'), i };
      b.el.className = 'gg-gaeste-sp';
      box.appendChild(b.el);
      BL.push(b);
    }
    b.w = w;
    b.bis = t + 1.7 + text.length * 0.048;
    const f = O.figs()[i];
    if (f) f.spricht = F.s + Math.min(3.4, 0.4 + text.length * 0.05); // (the mouth goes with it)
    b.el.textContent = text;
    S.gesagt++;
    S.letzte = text;
    letzt = t;
    lage(b);
  }
  function fort(b) {
    b.el.remove();
    BL.splice(BL.indexOf(b), 1);
  }
  const _v = new THREE.Vector3();
  function lage(b) {
    const a = F.G[b.i],
      f = O.figs()[b.i];
    if (!a || a.drin || !f || !f.g.visible || P.mode === 'top') return void (b.el.style.visibility = 'hidden');
    const kopf = (f.mode === 'sit' ? 1.32 : 1.04 * a.h + 0.14) + (a.zust === 'faehrt' ? 0.4 : 0);
    _v.copy(V(a.x, a.y, O.boden(a.x, a.y) + kopf));
    const d = _v.distanceTo(cam.position);
    _v.project(cam);
    const cv = box.getBoundingClientRect(),
      weit = P.mode === 'walk' ? 17 : 40,
      da = _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 && d < weit;
    b.el.style.visibility = da ? 'visible' : 'hidden';
    if (!da) return;
    b.el.style.transform = `translate(${((_v.x * 0.5 + 0.5) * cv.width).toFixed(1)}px,${((0.5 - _v.y * 0.5) * cv.height).toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(0.78, Math.min(1, 9 / Math.max(5, d))).toFixed(2)})`; // prettier-ignore
    b.el.style.opacity = Math.min(1, (b.bis - t) * 3).toFixed(2);
  }
  // what the party says: words over heads, and for the ear
  function horch(e) {
    if (e.art === 'wort') {
      const a = F.G[e.wer],
        w = WICHTIG.has(e.anlass) ? 2 : 1;
      if (!a || a.drin) return;
      if (w < 2 && (t - letzt < 1.3 || BL.length > 1)) return;
      const star = F.G.find(q => q.star),
        s = WORTE.satz(e.anlass, Object.assign({ a, g: star && star.g, winter: F.D.winter, spaet: F.min > F.dunkel, wie: F.wie && F.wie[a.gruppe], strasse: !!(F.N.W.strasse || {}).naechste, sued: F.N.W.sued }, e), Math.random, war); // prettier-ignore
      if (s) sag(a.i, s, w);
    } else if (e.art === 'blitz') bild(e);
    else if (e.art === 'moment' && e.grund && !e.still) toast(e.grund, 4200);
  }
  // ---------------------------------------------------------------- the picture of them all ----------------------------------------------------------------
  let karte = null;
  function bild(e) {
    // a short flash for whoever stands near
    if (P.mode !== 'top' && box && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const f = document.createElement('i');
      f.className = 'gg-gaeste-blitz';
      box.appendChild(f);
      setTimeout(() => f.remove(), 420);
    }
    if (e.nr) return; // (the second one, with arms up, is only for fun)
    const G = window.GAME,
      M = F.M;
    if (!G || !G.shot || !G.R || P.mode === 'top') return;
    // from where the photographer stands, at the height of his eyes, all of them in the picture
    const dx = e.auf[0] - e.x,
      dy = e.auf[1] - e.y,
      l = Math.hypot(dx, dy) || 1,
      x = e.x + (dx / l) * 0.32,
      y = e.y + (dy / l) * 0.32,
      z = O.boden(x, y) + 1.52,
      C3 = window.CAM3 || {},
      alt = { mode: P.mode, cam: P.cam, yaw: P.yaw, pitch: P.pitch, fov: window.FOVX, want: C3.want };
    let breit = 0.3;
    const L = O.figs(),
      knipst = M && M.knipst !== undefined ? L[M.knipst] : null;
    cam.position.copy(V(x, y, z)); // (how near one is decides how much a figure moves)
    for (const a of F.G) {
      const f = L[a.i],
        ax = a.x - x,
        ay = a.y - y,
        r = Math.hypot(ax, ay) || 1;
      if (a.tun && a.tun.M === M && f !== knipst) {
        breit = Math.max(breit, Math.abs(Math.asin(Math.max(-1, Math.min(1, (ax * dy - ay * dx) / (l * r))))) + 0.34 / r); // prettier-ignore
        if (a.zust === 'moment') {
          a.az = (Math.atan2(-ax, -ay) * 180) / Math.PI;
          a.schau = [x, y];
        }
      }
      if (f && f !== knipst && !a.drin && r < 16) for (let i = 0; i < 7; i++) f.zeige(a, O.boden(a.x, a.y), 0.2, F);
    }
    const war = knipst && knipst.g.visible;
    try {
      if (knipst) knipst.g.visible = false;
      P.mode = 'walk';
      P.cam = { x, y, z };
      P.yaw = (Math.atan2(dx, dy) * 180) / Math.PI;
      P.pitch = (Math.atan2(O.boden(...e.auf) + 1 - z, l - 0.32) * 180) / Math.PI;
      C3.want = false; // (through his eyes, not from behind him)
      window.FOVX = Math.max(30, Math.min(64, (2 * Math.atan(Math.tan(breit + 0.05) / 1.5) * 180) / Math.PI));
      if (box) box.hidden = true;
      G.shot();
      const q = G.R.domElement,
        c = document.createElement('canvas'),
        w = Math.min(q.width, (q.height * 3) / 2),
        h = (w * 2) / 3;
      c.width = 1200;
      c.height = 800;
      c.getContext('2d').drawImage(q, (q.width - w) / 2, (q.height - h) / 2, w, h, 0, 0, 1200, 800);
      S.bild = c.toDataURL('image/jpeg', 0.88);
    } catch (x) {
      console.warn('gg_gaeste_spiel', x);
      S.bild = '';
    } finally {
      if (box) box.hidden = false;
      if (knipst) knipst.g.visible = war;
      P.mode = alt.mode;
      P.cam = alt.cam;
      P.yaw = alt.yaw;
      P.pitch = alt.pitch;
      window.FOVX = alt.fov;
      C3.want = alt.want;
      markDirty(true);
    }
    if (S.bild.length > 4000) zeigBild();
  }
  function zeigBild() {
    if (karte) karte.remove();
    karte = document.createElement('figure');
    karte.id = 'gggaestebild';
    karte.innerHTML = `<img src="${S.bild}" alt="Gruppenfoto der Gäste"><figcaption>${esc(O.datum || '')}</figcaption><div class="gg-akt"><a class="gg-btn sm" download="Gartenfest.jpg" href="${S.bild}">Speichern</a><button type="button" class="gg-btn sm">Schließen</button></div>`; // prettier-ignore
    ($('stage') || document.body).appendChild(karte);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'touchstart']) karte.addEventListener(k, e => e.stopPropagation(), { passive: true }); // prettier-ignore
    karte.querySelector('button').addEventListener('click', () => {
      karte.remove();
      karte = null;
    });
  }
  // ---------------------------------------------------------------- the host among them ----------------------------------------------------------------
  const da = a => !a.drin && a.zust !== 'draussen' && a.zust !== 'weg' && a.zust !== 'faehrt';
  function naechster(r = 2) {
    let best = null,
      bd = r;
    for (const a of F.G) {
      if (!da(a)) continue;
      const d = Math.hypot(a.x - P.x, a.y - P.y);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }
  const lauft = () => !!F && P.mode === 'walk';
  const hoch = (x, y, z) => [x, y, O.boden(x, y) + z];
  function reden() {
    const a = naechster(2.2);
    if (!a) return;
    S.geredet++;
    if (a.pose === 'doest' && a.tun) a.tun.dauer = a.t + 2.5;
    sag(a.i, WORTE.anWirt(a, F, Math.random, war), 3);
    a.zuWirt = t + 4;
    TON.spiele(a.kind ? 'k' : a.g, a.x, a.y, 1);
    KERN.emit('gaeste:reden', { wer: a.name });
  }
  // a stick at the blocks: where one looks – the block nearest to that line
  function werfen() {
    const M = F.M;
    if (!M || M.id !== 'spiel' || M.phase !== 'los' || M.wurf) return;
    const seite =
      Math.hypot(P.x - M.welt(-M.ort.w / 2, 0)[0], P.y - M.welt(-M.ort.w / 2, 0)[1]) <
      Math.hypot(P.x - M.welt(M.ort.w / 2, 0)[0], P.y - M.welt(M.ort.w / 2, 0)[1])
        ? 1
        : 0; // the row farther off
    const Z = M.klotz.filter(k => k.s === seite && !k.um);
    if (!Z.length) Z.push(M.koenig);
    const r = (P.yaw * Math.PI) / 180;
    let best = null,
      bw = 1e9;
    for (const k of Z) {
      const w = Math.atan2(k.p[0] - P.x, k.p[1] - P.y) - r,
        d = Math.abs(Math.atan2(Math.sin(w), Math.cos(w)));
      if (d < bw) {
        bw = d;
        best = k;
      }
    }
    const l = Math.hypot(best.p[0] - P.x, best.p[1] - P.y),
      ab = Math.tan(Math.min(1, bw)) * l, // metres beside it
      trifft = ab < 0.24 && Math.random() < 0.85,
      nach = trifft ? best.p.slice() : [P.x + Math.sin(r) * l * (0.94 + Math.random() * 0.12), P.y + Math.cos(r) * l * (0.94 + Math.random() * 0.12)]; // prettier-ignore
    M.wurf = { t: M.u - 0.98, von: [P.x, P.y], nach, z: best, trifft, wer: -1 };
    M.dran = 1 - seite;
    if (trifft) setTimeout(() => F && denk('Getroffen!'), 900);
  }
  const TASTEN = [
    ['1', 'anstossen', 'Anstoßen'],
    ['2', 'staendchen', 'Ständchen'],
    ['3', 'tanz', 'Tanzen'],
    ['4', 'polonaise', 'Polonaise'],
    ['5', 'foto', 'Gruppenfoto'],
    ['6', 'fuehrung', 'Garten zeigen'],
  ];
  // starts a moment now; on foot the host leads the conga himself
  function los(id) {
    if (!F || F.ende) return false;
    if (F.wirt) F.wirt.fuehrt = id === 'polonaise';
    if (F.M && !F.M.aus && F.M.id === id && (id === 'fuehrung' || id === 'polonaise')) {
      F.M.schluss();
      return true;
    }
    const M = F.mach(id);
    if (!M.grund && id === 'fuehrung')
      denk('Geh voraus – sie kommen mit und bleiben stehen, wo du stehen bleibst.', 5200);
    if (!M.grund && id === 'polonaise' && F.wirt) denk('Du führst sie an. Geh los!', 4200);
    return !M.grund;
  }
  KERN.act({
    id: 'gaeste-reden',
    label: () => {
      if (!lauft()) return null;
      const a = naechster(2);
      return !a || (F.M && F.M.id === 'polonaise')
        ? null
        : a.pose === 'doest'
          ? `${a.name} wecken`
          : `Mit ${a.name} reden`;
    },
    pos: () => {
      const a = F && naechster(2);
      return a ? hoch(a.x, a.y, a.zust === 'sitzt' ? 1.1 : 1.35) : [0, 0, -100];
    },
    obj: () => {
      const a = F && naechster(2.2),
        f = a && O.figs()[a.i];
      return f ? f.g : null;
    },
    r: 2,
    run: reden,
  });
  KERN.act({
    id: 'gaeste-grill',
    label: () => {
      if (!lauft() || !F.grill) return null;
      if (F.D.kessel) return F.fertig > 0 ? (S.satt ? null : 'Eine Schüssel Gulasch nehmen') : F.kohle.zust === 'an' ? 'Umrühren' : null; // prettier-ignore
      if (F.rost.length && !F.rost[0].dreh) return 'Würstchen wenden';
      return F.fertig > 0 && !S.satt ? 'Eine Rostbratwurst nehmen' : null;
    },
    pos: () => (F && F.grill ? hoch(F.grill.q.x, F.grill.q.y, 0.9) : [0, 0, -100]),
    r: 1.7,
    run: () => {
      const g0 = F.grillt === null ? null : F.G[F.grillt];
      if (F.D.kessel && !(F.fertig > 0)) {
        F.E.push({ art: 'klirren', x: F.grill.q.x, y: F.grill.q.y });
        if (g0)
          sag(
            g0.i,
            ['Schön langsam, sonst spritzt es.', 'Immer am Boden entlang!', 'Und? Noch Paprika?'][S.geruehrt++ % 3],
            3
          );
        else denk('Riecht schon gut.');
        KERN.emit('gaeste:ruehren', {});
      } else if (F.rost.length && !F.rost[0].dreh) {
        for (const q of F.rost) q.dreh = F.s;
        F.E.push({ art: 'zischen', x: F.grill.q.x, y: F.grill.q.y });
        const g = F.grillt === null ? null : F.G[F.grillt];
        if (g) sag(g.i, g.g === 'f' ? 'Du kannst ja grillen!' : 'He, das ist meine Zange!', 3);
        KERN.emit('gaeste:wenden', {});
      } else if (F.fertig > 0) {
        F.fertig--;
        S.satt = true;
        denk(F.D.kessel ? 'Mmh. Zwei Stunden, die sich gelohnt haben.' : 'Mmh. Außen knusprig, genau richtig.');
      }
    },
  });
  KERN.act({
    id: 'gaeste-feuer',
    label: () => {
      const f = lauft() && O.P0.feuer;
      if (!f || f.da) return null;
      return F.feuerAn
        ? t - (S.holz || -99) > 14
          ? 'Holz nachlegen'
          : null
        : F.min > F.D.feuer - 45
          ? 'Feuer anzünden'
          : null;
    },
    pos: () => (F && O.P0.feuer ? hoch(O.P0.feuer.x, O.P0.feuer.y, 0.6) : [0, 0, -100]),
    r: 2.3,
    run: () => {
      const f = O.P0.feuer;
      if (!F.feuerAn) {
        F.feuerAn = true;
        F.E.push({ art: 'feuer', x: f.x, y: f.y });
        return denk('Es brennt. Jetzt fehlt nur noch die Gitarre.');
      }
      S.holz = t;
      F.E.push({ art: 'feuer', x: f.x, y: f.y });
      for (let i = 0; i < 5; i++) STIM.puff(f.x + (Math.random() - 0.5) * 0.3, f.y + (Math.random() - 0.5) * 0.3, O.boden(f.x, f.y) + 0.9, { gross: 1.3, dicht: 0.26, s: 5 }); // prettier-ignore
      STIM.funken(6);
    },
  });
  KERN.act({
    id: 'gaeste-tisch',
    label: () => (lauft() && F.tisch && !F.M && F.G.filter(da).length > 1 ? 'Alle zum Anstoßen rufen' : null),
    pos: () => (F && F.tisch ? hoch(F.tisch.q.x, F.tisch.q.y, 0.9) : [0, 0, -100]),
    r: 1.7,
    run: () => los('anstossen'),
  });
  KERN.act({
    id: 'gaeste-stock',
    label: () =>
      lauft() && F.M && F.M.id === 'spiel' && F.M.phase === 'los' && !F.M.wurf ? 'Einen Stock werfen' : null,
    pos: () => {
      const M = F && F.M;
      if (!M || !M.welt) return [0, 0, -100];
      const a = M.welt(-M.ort.w / 2 - 0.6, 0),
        b = M.welt(M.ort.w / 2 + 0.6, 0),
        q = Math.hypot(a[0] - P.x, a[1] - P.y) < Math.hypot(b[0] - P.x, b[1] - P.y) ? a : b;
      return hoch(q[0], q[1], 1);
    },
    r: 2.6,
    prio: 2,
    run: werfen,
  });
  // ---------------------------------------------------------------- a frame ----------------------------------------------------------------
  let vx = 0,
    vy = 0;
  function takt(dt) {
    if (!F) return;
    t += dt;
    for (const b of BL.slice()) {
      if (t > b.bis) fort(b);
      else lage(b);
    }
    S.blasen = BL.length;
    // where the host is: guests come to him, go round him, follow him
    const W = F.N.W;
    if (P.mode === 'walk' && F.N.offen(P.x, P.y) | (Math.hypot(P.x - W.zugang[0][0], P.y - W.zugang[0][1]) < 60)) {
      const w = F.wirt || (F.wirt = { x: P.x, y: P.y, v: 0, vx: 0, vy: 0, fuehrt: false });
      if (dt > 0) {
        vx += ((P.x - w.x) / dt - vx) * Math.min(1, dt * 6);
        vy += ((P.y - w.y) / dt - vy) * Math.min(1, dt * 6);
      }
      w.x = P.x;
      w.y = P.y;
      w.vx = vx;
      w.vy = vy;
      w.v = Math.hypot(vx, vy);
    } else F.wirt = null;
    // whoever is spoken to looks at him
    for (const a of F.G) if (a.zuWirt && t > a.zuWirt) a.zuWirt = 0;
  }
  function an(F1, o) {
    weg();
    F = F1;
    O = o;
    war = new Set();
    t = 0;
    letzt = -9;
    S.satt = false;
    S.holz = -99;
    S.bild = '';
  }
  function weg() {
    for (const b of BL.slice()) fort(b);
    if (box) box.remove();
    box = null;
    if (karte) karte.remove();
    karte = null;
    F = O = null;
  }
  return { S, TASTEN, an, takt, horch, sag, los, reden, werfen, weg, BL };
})();
window.GGGASPIEL = GGGASPIEL;

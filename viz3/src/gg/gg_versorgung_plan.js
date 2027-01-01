// ===================== natur versorgung: cables and pipes over the picture (GGVSPLAN) =====================
// What lies in the ground cannot be seen – so plan and Vogelblick show it as thin coloured lines over the picture while the tool „Versorgung“ is open (in the plan
// they stay, pale, when it is closed). A slow pulse runs from the source to the use; a click on a line says what flows there. One SVG over the stage, moved only
// when the camera or the plan has changed; the pulse is the browser's own animation, no picture of the garden is drawn for it.
//   GGVSPLAN.zeig({ N, linie } | null)     GGVSPLAN.fluss(N, J, e) → { von, nach, text, lage } the plain words about a line
import { cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { VSKERN } from '../vs/vs_kern.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
export const GGVSPLAN = (() => {
  const S = { auf: null, svg: null, k: '', p: '', L: [], off: null };
  const NS = 'http://www.w3.org/2000/svg';
  const de = (v, n = 1) => (+v.toFixed(Math.abs(v) >= 100 ? 0 : n)).toString().replace('.', ',');
  function mache() {
    if (S.svg) return;
    const s = document.createElementNS(NS, 'svg');
    s.id = 'ggvs-ov';
    s.setAttribute('aria-hidden', 'true');
    s.addEventListener('click', e => {
      const g = e.target.closest('[data-l]');
      if (!g) return;
      e.stopPropagation();
      const id = +g.dataset.l;
      if (window.GGVS) {
        if (!window.GGVS.an) window.GGVS.auf();
        window.GGVS.linie(id);
      }
    });
    for (const k of ['pointerdown', 'pointerup', 'dblclick'])
      s.addEventListener(k, e => e.target.closest('[data-l]') && e.stopPropagation());
    // under the panels: right after the picture
    const c = stage.querySelector('canvas');
    if (c) c.after(s);
    else stage.prepend(s);
    S.svg = s;
  }
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // the lines of the draft shown now, as points of the scene
  function sammle() {
    return GBAU.state.items
      .filter(it => it.typ === 'leitung')
      .map(it => {
        const o = GBKAT.opts('leitung', it.o),
          L = GBFORM.welt(it, o.f.p),
          Q = [];
        for (let i = 0; i < L.length - 1; i++) {
          const n = Math.max(1, Math.ceil(Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]) / 1.5));
          for (let j = i ? 1 : 0; j <= n; j++) {
            const x = L[i][0] + ((L[i + 1][0] - L[i][0]) * j) / n,
              y = L[i][1] + ((L[i + 1][1] - L[i][1]) * j) / n;
            Q.push(RN.szene(x, y, boden(x, y) + 0.05));
          }
        }
        return { id: it.id, netz: o.netz, weg: o.weg, Q };
      });
  }
  function takt() {
    const da = GBAU.on && (P.mode === 'top' || (P.mode === 'orbit' && S.auf)) && !document.body.dataset.ggschau;
    if (!da || !S.L.length) {
      if (S.svg && S.svg.style.display !== 'none') S.svg.style.display = 'none';
      S.p = '';
      return;
    }
    mache();
    if (S.svg.style.display === 'none') S.svg.style.display = '';
    cam.updateMatrixWorld();
    const V = cam.matrixWorldInverse.elements,
      M = cam.projectionMatrix.elements,
      W = stage.clientWidth || 1,
      H = stage.clientHeight || 1,
      p = V.join() + M.join() + W + H + S.k;
    if (p === S.p) return;
    S.p = p;
    S.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let h = '';
    const wahl = S.auf ? S.auf.linie : 0;
    // parallel lines in one trench lie side by side: 3 px from each other
    S.L.forEach((l, i) => {
      const Z = RN.insBild(l.Q, V, M, W, H, { zu: false });
      if (Z.length < 2) return;
      const v = ((i % 3) - 1) * 3,
        d = 'M' + Z.map(q => (q[0] + v).toFixed(1) + ',' + (q[1] + v * 0.6).toFixed(1)).join('L'),
        e = Z[Z.length - 1],
        a = Z[0],
        f = VSKERN.NETZ[l.netz].farbe,
        an = wahl === l.id;
      h +=
        `<g data-l="${l.id}" class="${an ? 'an' : ''}${wahl && !an ? ' matt' : ''}${S.auf ? '' : ' leise'}${l.weg === 'erde' ? '' : ' frei'}" style="--c:${f}"><path class="r" d="${d}"/><path class="b" d="${d}"/><path class="l" d="${d}"/><path class="p" d="${d}"/>` +
        `<circle cx="${(a[0] + v).toFixed(1)}" cy="${(a[1] + v * 0.6).toFixed(1)}" r="3.6"/><circle class="z" cx="${(e[0] + v).toFixed(1)}" cy="${(e[1] + v * 0.6).toFixed(1)}" r="4.6"/></g>`;
    });
    S.svg.innerHTML = h;
  }
  function lies() {
    S.L = sammle();
    S.k =
      S.L.map(l => l.id + ':' + l.netz + l.Q.length + ':' + l.Q[0].join() + l.Q[l.Q.length - 1].join()).join('|') +
      '/' +
      (S.auf ? S.auf.linie : 'x');
    if (S.L.length && !S.off) S.off = KERN.tick(takt, 'gg/gg_versorgung_plan');
    if (!S.L.length && S.off) {
      takt();
      S.off();
      S.off = null;
    }
  }
  function zeig(a) {
    S.auf = a;
    lies();
  }
  for (const k of ['gbau:geaendert', 'gbau:entwurf', 'gg:modus', 'gbau:modus']) KERN.on(k, () => GBAU.on && lies());

  // ---------------- what flows in a line ----------------
  function fluss(N, J, e) {
    const a = N.knoten.get(e.von[0]),
      b = N.knoten.get(e.nach[0]),
      lage =
        e.weg === 'erde'
          ? `${de(e.laenge)} m lang, ${de(e.tief * 100, 0)} cm tief im Boden, in Sand gebettet, darüber ein Warnband.`
          : e.weg === 'wand'
            ? `${de(e.laenge)} m lang, an der Wand oder am Gestell befestigt.`
            : `${de(e.laenge)} m lang, frei gespannt.`;
    // everything beyond the line, seen from its source
    const hinter = start => {
      const da = new Set([start]),
        S_ = [start];
      while (S_.length) {
        const k = S_.pop();
        for (const q of N.kanten) {
          if (q.id === e.id || q.netz !== e.netz) continue;
          const z = q.von[0] === k ? q.nach[0] : q.nach[0] === k ? q.von[0] : null;
          if (z != null && !da.has(z)) {
            da.add(z);
            S_.push(z);
          }
        }
      }
      for (const k of N.knoten.values()) if (k.im && da.has(k.im)) da.add(k.id);
      return [...da].map(id => N.knoten.get(id));
    };
    let text = '';
    if (e.netz === 'pv') {
      const wp = hinter(a.id).reduce((s, k) => s + ((k.w && k.w.wp) || 0), 0),
        alle = [...N.knoten.values()].reduce((s, k) => s + ((k.w && k.w.wp) || 0), 0) || 1,
        t = m => (J.monat[m].strom.moeglich * wp) / alle / 30;
      text = `Gleichstrom vom Modul, ${de(wp, 0)} Watt bei voller Sonne. Im Juni sind das etwa ${de(t(5))} kWh am Tag, im Dezember ${de(t(11), 2)}.`;
    } else if (['ac230', 'dc12', 'dc48'].includes(e.netz)) {
      const L = hinter(b.id)
          .flatMap(k => N.bedarf(k))
          .filter(q => q.wh),
        W = Math.max(0, ...L.map(q => q.W || 0)),
        drei = L.some(q => q.drei && q.W === W), // planer: three-phase
        wh = L.reduce((s, q) => s + q.wh, 0),
        U_ = { ac230: 230, dc12: 12, dc48: 48 }[e.netz];
      text = L.length
        ? `Versorgt ${[...new Set(L.map(q => q.name))].slice(0, 3).join(', ')}. Bis zu ${de(W, 0)} Watt auf einmal, das sind ${de(W / U_ / (drei ? 3 : 1))} Ampere${drei ? ' auf jedem der drei Leiter' : ''}, und etwa ${de(wh / 1000)} kWh an einem Tag im Garten.`
        : 'Hier hängt noch kein Gerät dran.';
    } else if (['kalt', 'trink', 'warm'].includes(e.netz)) {
      const m = J.monat[6],
        l = e.netz === 'trink' ? m.wasser.trink : e.netz === 'warm' ? m.wasser.warm : m.wasser.bedarf;
      text = `Im Juli etwa ${de(l / 31, 0)} Liter am Tag${e.netz === 'kalt' ? ', für alles zusammen' : ''}. ${e.weg === 'erde' && e.tief >= 0.8 ? 'Tief genug, damit nichts einfriert.' : 'Vor dem ersten Frost leer laufen lassen.'}`;
    } else if (e.netz === 'ab') text = 'Waschwasser läuft mit Gefälle von selbst: 2 cm auf jeden Meter.';
    else if (e.netz === 'regen') text = 'Regen vom Dach läuft von selbst in den Speicher.';
    else if (e.netz === 'heiz') text = 'Warmes Wasser hin, abgekühltes zurück.';
    else if (e.netz === 'rauch') text = 'Der Rauch steigt, weil er warm ist. Darum geht das Rohr immer nach oben.';
    else text = 'Messwerte, kaum Strom.';
    return { von: a.name, nach: b.name, text, lage };
  }
  return { zeig, fluss, lies, S };
})();
window.GGVSPLAN = GGVSPLAN;

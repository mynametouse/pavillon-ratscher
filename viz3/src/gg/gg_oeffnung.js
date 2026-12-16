// ===================== garten-oeffnung: „Fenster und Türen“ in the properties of a planned house (GGOEFF) =====================
// Falko, 10.12.2026: „bestehende Gebäude verändern“ – windows and doors where one wants them. A small plan of the house's four walls,
// seen from above with the front at the bottom (as one stands before the door; the letters say where each wall looks): a tap on a
// wall offers what can be set there (sizes for one click), a tap on an opening chooses it – other width, 10 cm to either side, away –
// and it is dragged along its wall with the pointer. Everything goes through gbau/gb_oeffnung.js: one step of „Rückgängig“ each, the
// house built anew at once. Collapsed until asked for – the panel stays short.
import { GBAU } from '../gbau/gb_modus.js';
import { GBOEFFREIN } from '../gbau/gb_oeffnung_rein.js';
import { GBOEFF } from '../gbau/gb_oeffnung.js';
export const GGOEFF = (() => {
  const R = GBOEFFREIN,
    de = (v, n = 2) => (+v).toFixed(n).replace('.', ','),
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    f1 = v => (+v).toFixed(1);
  // S: the house looked at, the opening chosen in its list (−1: none), the place tapped on a wall { w, a }, the section open
  // zieht: the drag going on; gezogen: when the last drag that moved something ended (the click that follows it is not a tap)
  const S = { id: 0, i: -1, neu: null, offen: false, zieht: null, gezogen: 0 };
  let GGr = null;
  // (the margin takes a door's leaf standing open: 0,9 m at the largest scale)
  const VB = 288,
    RANDPX = 46;
  // the small plan's frame: pixels per metre, the middle; a true view from above turned so that the front (+y) is at the bottom –
  // the building's x axis runs to the left
  function mass(o) {
    const k = Math.min(46, (VB - 2 * RANDPX) / o.w, 170 / o.d),
      H = Math.round(o.d * k + 2 * RANDPX);
    return { k, cx: VB / 2, cy: H / 2, H, hw: o.w / 2, hd: o.d / 2 };
  }
  // a stretch a0..a1 of wall w as a rectangle on the page, t pixels thick, pushed out by `aus` pixels: [x, y, w, h]
  function wandRe(M, w, a0, a1, t, aus = 0) {
    const { k, cx, cy, hw, hd } = M;
    if (w === 'v') return [cx - a1 * k, cy + hd * k - t / 2 + aus, (a1 - a0) * k, t];
    if (w === 'h') return [cx - a1 * k, cy - hd * k - t / 2 - aus, (a1 - a0) * k, t];
    if (w === 'r') return [cx - hw * k - t / 2 - aus, cy + a0 * k, t, (a1 - a0) * k];
    return [cx + hw * k - t / 2 + aus, cy + a0 * k, t, (a1 - a0) * k];
  }
  // a point of wall w at a, `aus` pixels outside it
  function wandPt(M, w, a, aus = 0) {
    const { k, cx, cy, hw, hd } = M;
    if (w === 'v') return [cx - a * k, cy + hd * k + aus];
    if (w === 'h') return [cx - a * k, cy - hd * k - aus];
    if (w === 'r') return [cx - hw * k - aus, cy + a * k];
    return [cx + hw * k + aus, cy + a * k];
  }
  // where a wall looks: N, NO, O … (az: the compass direction of the building's x axis; the front looks to az − 90°)
  const RICHT = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const blick = (az, w) => {
    const g = az + { v: -90, h: 90, r: 0, l: 180 }[w];
    return RICHT[Math.round((((g % 360) + 360) % 360) / 45) % 8];
  };
  const WAND = { v: 'vorn', h: 'hinten', r: 'Seite', l: 'Seite' };
  const name = e => R.ARTEN[e.art].name;
  // one opening on the page: the wall wiped out, then glass, or a leaf with its swing, or the open passage
  function zeichen(M, e, i, on) {
    const t = Math.max(5, 0.09 * M.k),
      a0 = e.a - e.b / 2,
      a1 = e.a + e.b / 2,
      re = wandRe(M, e.w, a0, a1, t + 2),
      rect = (r, cls) =>
        `<rect class="${cls}" x="${f1(r[0])}" y="${f1(r[1])}" width="${f1(r[2])}" height="${f1(r[3])}"/>`;
    let h = rect(re, 'gg-oe-luecke');
    if (R.istTuer(e.art) || e.art === 'dtuer') {
      // every leaf open at a right angle, and its swing
      const leaves =
        e.art === 'doppel'
          ? [
              [a0, e.b / 2, 1],
              [a1, e.b / 2, -1],
            ]
          : [[a0, e.b, 1]];
      for (const [ah, lw, dir] of leaves) {
        const p = wandPt(M, e.w, ah),
          q = wandPt(M, e.w, ah, lw * M.k),
          z = wandPt(M, e.w, ah + dir * lw),
          r = lw * M.k,
          // (the page mirrors nothing: the sweep's side follows from the three points)
          sw = (q[0] - p[0]) * (z[1] - p[1]) - (q[1] - p[1]) * (z[0] - p[0]) > 0 ? 1 : 0;
        h += `<path class="gg-oe-blatt" d="M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])}"/><path class="gg-oe-bogen" d="M${f1(q[0])},${f1(q[1])} A${f1(r)},${f1(r)} 0 0 ${sw} ${f1(z[0])},${f1(z[1])}"/>`;
      }
    } else if (e.art === 'durch') h += rect(wandRe(M, e.w, a0, a1, t - 1), 'gg-oe-durch');
    else h += rect(wandRe(M, e.w, a0, a1, Math.max(3, t - 2)), 'gg-oe-glas' + (e.art === 'tief' ? ' tief' : ''));
    // the handle to tap and drag: wider than the wall is thick
    const g = wandRe(M, e.w, a0, a1, 22);
    return `<g class="gg-oe-o${on ? ' on' : ''}" data-oe-i="${i}">${h}${rect(g, 'gg-oe-griff')}<title>${esc(name(e))} ${de(e.b)} m</title></g>`;
  }
  function plan(v) {
    const o = v.o,
      M = mass(o),
      { k, cx, cy, hw, hd } = M,
      t = Math.max(5, 0.09 * k),
      raum = v.T.anbau === 'raum';
    let h = `<svg class="gg-oe-plan" viewBox="0 0 ${VB} ${M.H}" data-oe-k="${f1(k)}" data-oe-cx="${cx}" data-oe-cy="${cy}" role="group" aria-label="Die vier Wände von oben, vorn ist unten">`;
    h += `<rect class="gg-oe-boden" x="${f1(cx - hw * k)}" y="${f1(cy - hd * k)}" width="${f1(o.w * k)}" height="${f1(o.d * k)}"/>`;
    h += `<rect class="gg-oe-wand" x="${f1(cx - hw * k)}" y="${f1(cy - hd * k)}" width="${f1(o.w * k)}" height="${f1(o.d * k)}" stroke-width="${f1(t)}"/>`;
    // the walls to tap (not the back of a room that stands at a house)
    for (const w of R.WAENDE) {
      const L = R.lang(o, w),
        zu = raum && w === 'h',
        r = wandRe(M, w, -L / 2, L / 2, 24),
        // (the letters stand inside the room: outside the doors swing)
        p = wandPt(M, w, 0, w === 'v' || w === 'h' ? -13 : -16);
      if (!zu)
        h += `<rect class="gg-oe-hit" data-oe-wand="${w}" x="${f1(r[0])}" y="${f1(r[1])}" width="${f1(r[2])}" height="${f1(r[3])}"><title>Hier einsetzen</title></rect>`;
      h += `<text class="gg-oe-txt" x="${f1(p[0])}" y="${f1(p[1] + 3.5)}">${zu ? 'am Haus' : w === 'v' ? 'vorn · ' + blick(v.it.az, w) : blick(v.it.az, w)}</text>`;
    }
    v.list.forEach((e, i) => {
      h += zeichen(M, e, i, i === S.i);
    });
    // the passage of a room into its house, as its house has it
    if (raum && o.durch)
      h += `<g class="gg-oe-o fest">${zeichen(M, { art: 'durch', w: 'h', a: o.durch.a, b: o.durch.b }, -1, false).replace(/^<g[^>]*>|<\/g>$/g, '')}</g>`;
    if (S.neu) {
      const p = wandPt(M, S.neu.w, S.neu.a);
      h += `<g class="gg-oe-neu"><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="8"/><path d="M${f1(p[0] - 4)},${f1(p[1])} h8 M${f1(p[0])},${f1(p[1] - 4)} v8"/></g>`;
    }
    return h + '</svg>';
  }
  const chip = (attr, text, on, zu, title) =>
    `<button type="button" ${attr}${on ? ' aria-pressed="true"' : ''}${zu ? ' disabled' : ''}${title ? ` title="${esc(title)}"` : ''}>${esc(text)}</button>`;
  // what can be set at the place tapped: every kind with its widths; a width that has no room there is greyed
  function reiheNeu(v) {
    const n = S.neu,
      glas = v.o.wand === 'glas',
      fest = new Set(v.T.fest || []),
      arten = (glas || fest.has('fenster') ? [] : ['fenster', 'tief']).concat(['tuer', 'doppel']);
    let h = `<p class="gg-oe-wo">Hier einsetzen (${WAND[n.w]}, ${blick(v.it.az, n.w)}):</p>`;
    for (const art of arten) {
      const A = R.ARTEN[art];
      h += `<div class="gb-row"><label>${esc(art === 'tief' ? 'Bodentief' : art === 'doppel' ? 'Doppeltür' : A.name)}</label><div class="gb-chips">`;
      for (const b of A.b) {
        const p = R.platz(v.list, v.o, n.w, b, n.a);
        h += chip(
          `data-oe-neu="${art}" data-b="${b}"`,
          de(b) + ' m',
          false,
          p === null,
          p === null ? 'Dafür ist an dieser Wand kein Platz' : ''
        );
      }
      h += '</div></div>';
    }
    return h;
  }
  // the opening chosen: its widths, 10 cm to either side, away
  function reiheWahl(v) {
    const e = v.list[S.i],
      A = R.ARTEN[e.art],
      ohne = v.list.filter((q, j) => j !== S.i),
      // (a door: single or double; a window: its own widths)
      wahl = (
        R.istTuer(e.art)
          ? [
              ['tuer', 0.9],
              ['doppel', 1.6],
            ]
          : A.b.map(b => [e.art, b])
      ).filter(([art]) => !(art === 'doppel' && S.i === 0 && v.o.w < 2.2));
    let h = `<p class="gg-oe-wo"><b>${esc(name(e))}</b> ${de(e.b)} m · ${WAND[e.w]}, ${blick(v.it.az, e.w)}</p><div class="gb-row"><label>Breite</label><div class="gb-chips">`;
    for (const [art, b] of wahl) {
      const p = R.platz(ohne, v.o, e.w, b, e.a),
        on = art === e.art && Math.abs(b - e.b) < 0.005;
      h += chip(
        `data-oe-b="${b}" data-art="${art}"`,
        (art === 'doppel' ? 'doppelt ' : '') + de(b) + ' m',
        on,
        p === null,
        p === null ? 'Dafür ist an dieser Wand kein Platz' : ''
      );
    }
    h += '</div></div><div class="gg-akt">';
    // (on the page the building's x axis runs to the left: „nach links“ is +a on the front and back walls)
    const li = e.w === 'v' || e.w === 'h' ? 0.1 : -0.1,
      kann = d => {
        const p = R.platz(ohne, v.o, e.w, e.b, e.a + d);
        return p !== null && Math.abs(p - e.a) > 0.004;
      },
      seite = e.w === 'l' || e.w === 'r';
    h += `<button type="button" class="gg-btn sm" data-oe-d="${li}"${kann(li) ? '' : ' disabled'} title="10 cm ${seite ? 'nach hinten' : 'nach links'}">${seite ? '▲' : '◀'} 10 cm</button>`;
    h += `<button type="button" class="gg-btn sm" data-oe-d="${-li}"${kann(-li) ? '' : ' disabled'} title="10 cm ${seite ? 'nach vorn' : 'nach rechts'}">10 cm ${seite ? '▼' : '▶'}</button>`;
    if (S.i > 0)
      h += `<button type="button" class="gg-btn sm" data-oe-weg="1" title="Diese Öffnung schließen – die Wand wird dort wieder verschalt">${GGr ? GGr.ic('trash', 14) : ''}Entfernen</button>`;
    h += '</div>';
    h +=
      S.i === 0
        ? '<p class="gg-oe-hin">Die Haustür bleibt in der Vorderwand – das Haus lässt sich drehen. Pfeiltasten schieben sie.</p>'
        : '<p class="gg-oe-hin">Pfeiltasten schieben, Entf entfernt, Esc lässt los.</p>';
    return h;
  }
  function html(s) {
    const v = GBOEFF.von(s.id);
    if (!v) return '';
    if (S.id !== s.id) Object.assign(S, { id: s.id, i: -1, neu: null });
    if (S.i >= v.list.length) S.i = -1;
    let h = `<details class="gg-oe-box"${S.offen ? ' open' : ''}><summary>Fenster und Türen<small>${esc(R.text(v.list) + (v.o.durch ? ' · Durchgang' : ''))}</small></summary>`;
    if (S.offen) {
      h += plan(v);
      h += S.neu
        ? reiheNeu(v)
        : S.i >= 0
          ? reiheWahl(v)
          : '<p class="gg-oe-hin">Wand antippen: Fenster oder Tür einsetzen. Öffnung antippen: ändern – oder an der Wand entlang ziehen.</p>';
      // a passage or a door into a room with no room standing there (the room was moved or taken away)
      const nD = v.list.filter(e => R.istDurch(e.art)).length,
        nR = GBAU.state.items.filter(q => q.o && q.o.an === 'p:' + s.id && q.o.durch).length;
      if (nD > nR)
        h +=
          '<p class="gg-oe-hin warn">Ein Durchgang führt ins Freie: dort steht kein Raum. Einen Raum davorstellen – oder den Durchgang antippen und entfernen.</p>';
      if (v.it.o.oeff)
        h += `<p class="gg-oe-hin">Eigene Anordnung. <button type="button" class="gg-oe-link" data-oe-vor="1" title="Tür und Fenster wieder wie in den Reihen „Türlage“ und „Fenster“ unter „Mehr einstellen“">Wieder wie vorgegeben</button></p>`;
    }
    return h + '</details>';
  }
  // the place along wall w under the pointer, in 5 cm steps
  function ort(svg, w, ev) {
    const r = svg.getBoundingClientRect(),
      sk = VB / (r.width || VB),
      px = (ev.clientX - r.left) * sk,
      py = (ev.clientY - r.top) * sk,
      k = +svg.dataset.oeK,
      a = w === 'v' || w === 'h' ? -(px - +svg.dataset.oeCx) / k : (py - +svg.dataset.oeCy) / k;
    return Math.round(a * 20) / 20;
  }
  function klick(t, s, ev) {
    const v = GBOEFF.von(s.id);
    if (!v) return;
    const b = t.closest('button'),
      svg = t.closest('svg.gg-oe-plan');
    if (b) {
      const d = b.dataset;
      if (d.oeNeu && S.neu) {
        const i = GBOEFF.dazu(s.id, d.oeNeu, S.neu.w, S.neu.a, +d.b);
        if (i >= 0) Object.assign(S, { neu: null, i });
      } else if (d.oeB && S.i >= 0) GBOEFF.aendere(s.id, S.i, d.art, +d.oeB);
      else if (d.oeD && S.i >= 0) GBOEFF.schiebe(s.id, S.i, v.list[S.i].a + +d.oeD);
      else if (d.oeWeg && S.i > 0) {
        if (GBOEFF.weg(s.id, S.i)) S.i = -1;
      } else if (d.oeVor) {
        if (GBOEFF.vorgabe(s.id)) Object.assign(S, { i: -1, neu: null });
      } else return;
    } else if (svg) {
      if (performance.now() - S.gezogen < 400) return;
      const o = t.closest('[data-oe-i]'),
        w = t.closest('[data-oe-wand]');
      if (o) Object.assign(S, { i: +o.dataset.oeI, neu: null });
      else if (w && ev) Object.assign(S, { neu: { w: w.dataset.oeWand, a: ort(svg, w.dataset.oeWand, ev) }, i: -1 });
      else Object.assign(S, { i: -1, neu: null });
    } else return;
    if (GGr) GGr.neu();
  }
  // ---- dragging an opening along its wall: the sign follows the pointer to the nearest free place; let go, the house is rebuilt ----
  function zieh(ev) {
    const Z = S.zieht;
    if (!Z) return;
    const a = ort(Z.svg, Z.e.w, ev) - Z.da,
      p = R.platz(Z.ohne, Z.v.o, Z.e.w, Z.e.b, a);
    if (p === null) return;
    Z.a = p;
    const d = (p - Z.e.a) * Z.k;
    Z.g.setAttribute('transform', Z.e.w === 'v' || Z.e.w === 'h' ? `translate(${f1(-d)},0)` : `translate(0,${f1(d)})`);
    ev.preventDefault();
  }
  function los(ev) {
    const Z = S.zieht;
    if (!Z) return;
    S.zieht = null;
    try {
      Z.g.releasePointerCapture(ev.pointerId);
    } catch (e) {}
    Z.g.classList.remove('zieht');
    if (ev.type === 'pointerup' && Math.abs(Z.a - Z.e.a) > 0.02) {
      S.i = Z.i;
      S.neu = null;
      S.gezogen = performance.now();
      if (!GBOEFF.schiebe(S.id, Z.i, Z.a)) Z.g.removeAttribute('transform');
      if (GGr) GGr.neu();
    } else Z.g.removeAttribute('transform');
  }
  function greif(ev) {
    const g = ev.target && ev.target.closest ? ev.target.closest('.gg-oe-plan [data-oe-i]') : null;
    if (!g || ev.button > 0 || S.zieht) return;
    const v = GBOEFF.von(S.id),
      i = +g.dataset.oeI,
      e = v && v.list[i],
      svg = g.closest('svg');
    if (!e || i < 0) return;
    S.zieht = {
      g,
      svg,
      v,
      i,
      e,
      a: e.a,
      k: +svg.dataset.oeK,
      // (the pointer keeps the spot of the opening it took hold of)
      da: ort(svg, e.w, ev) - e.a,
      ohne: v.list.filter((q, j) => j !== i),
    };
    g.classList.add('zieht');
    try {
      g.setPointerCapture(ev.pointerId);
    } catch (er) {}
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'oeffnung', order: 13, fuer: s => s.art === 'bau' && !!GBOEFF.von(s.id), html, klick });
    // (in the capture phase: the frame keeps the pointer events of its panels to itself)
    document.addEventListener('pointerdown', greif, true);
    document.addEventListener('pointermove', zieh, true);
    document.addEventListener('pointerup', los, true);
    document.addEventListener('pointercancel', los, true);
    // keys while an opening is chosen in the open section: Entf takes it out (not the house), the arrows push it along its wall as
    // the small plan shows it (10 cm, with Shift 50 cm), Esc lets go of it first
    const aktiv = () =>
        S.offen &&
        !!GG.sel &&
        GG.sel.art === 'bau' &&
        GG.sel.id === S.id &&
        GG.ansichtNow() !== 'fuss' &&
        !!GBOEFF.von(S.id),
      gewaehlt = () => aktiv() && S.i >= 0,
      weg = () => {
        if (S.i > 0) {
          if (GBOEFF.weg(S.id, S.i)) S.i = -1;
        } else if (GG.hinweis)
          GG.hinweis('Die Haustür bleibt in der Vorderwand – sie lässt sich verschieben, nicht entfernen.');
        GG.neu();
        return true;
      },
      schub = (ev, taste) => {
        const v = GBOEFF.von(S.id),
          e = v && v.list[S.i];
        if (!e) return true;
        const quer = e.w === 'l' || e.w === 'r',
          d = { arrowleft: quer ? 0 : 1, arrowright: quer ? 0 : -1, arrowup: quer ? -1 : 0, arrowdown: quer ? 1 : 0 }[
            taste
          ];
        if (d) GBOEFF.schiebe(S.id, S.i, e.a + d * (ev.shiftKey ? 0.5 : 0.1));
        return true;
      };
    for (const k of ['delete', 'backspace']) GG.taste(k, weg, { wenn: gewaehlt });
    for (const k of ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'])
      GG.taste(k, ev => schub(ev, k), { wenn: gewaehlt });
    GG.taste(
      'escape',
      () => {
        Object.assign(S, { i: -1, neu: null });
        GG.neu();
        return true;
      },
      { wenn: () => aktiv() && (S.i >= 0 || !!S.neu) }
    );
    // the section stays open or closed from house to house
    document.addEventListener(
      'toggle',
      ev => {
        const d = ev.target;
        if (!d || !d.classList || !d.classList.contains('gg-oe-box') || d.open === S.offen) return;
        S.offen = d.open;
        GG.neu();
      },
      true
    );
  });
  return {
    get zustand() {
      return { id: S.id, i: S.i, neu: S.neu, offen: S.offen };
    },
    // for tests and other modules: open the section, choose an opening
    zeige(v = true) {
      S.offen = !!v;
      if (GGr) GGr.neu();
    },
    waehle(i) {
      S.i = i;
      S.neu = null;
      if (GGr) GGr.neu();
    },
  };
})();
window.GGOEFF = GGOEFF;

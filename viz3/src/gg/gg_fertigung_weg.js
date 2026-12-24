// ===================== natur-fertigung 18: following the wood through the hall (GGFWEG) =====================
// A stage stands in the garden; „Dem Holz folgen“ walks along it at eye level, from the saw to the parcel: before every machine one stops, reads what is done
// there and how long it takes, and sees in a small picture what the piece looks like now. Machines and standpoints: fert/fert_weg.js; the numbers are those of
// the sheet, one's own included. It goes on by itself; Space holds it, the arrow keys and the row of stops go where one wants, Esc leaves.
//   GGFWEG.zeig(i)   starts at stop i (0) → false when no stage stands there      .zu()      .geh(i)      .S  (tests)
import { $, cam, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { CAMSET } from '../game/camera.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FWEG } from '../fert/fert_weg.js';
import { MODLAUF } from '../werk/mod_lauf.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGFPLATZ } from './gg_fertigung_platz.js';
import { FBLENDE, GGFRAESE } from './gg_fertigung_fraese.js';
export const GGFWEG = (() => {
  const { min, max, round, hypot } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = (v, n = 0) => (+v).toLocaleString('de-DE', { maximumFractionDigits: n }),
    glatt = t => t * t * (3 - 2 * t),
    JETZT = ['Platten', 'Rohling', 'Gefräst', 'Geölt', 'Mit Zeichen', 'Im Karton'];
  const S = {
    an: false,
    i: 0,
    lauf: false,
    t: 0,
    L: [],
    O: [],
    bahn: null,
    dauer: 1,
    halt: 6,
    J: null,
    y0: 0,
    am: 0, // the machine that runs
    ende: false,
  };
  let EL = null,
    ALT = null,
    ZURUECK = -1; // the stop from which one went to watch the router: closed, one goes on from there
  // a time in two short words: [3, 'Stunden']
  const zeit = w => {
    const [t, eins, viele] =
        w >= 1440 ? [1440, 'Tag', 'Tage'] : w >= 60 ? [60, 'Stunde', 'Stunden'] : [1, 'Minute', 'Minuten'],
      v = de(w / t, t > 1 && w % t > t * 0.07 ? 1 : 0);
    return [v, v === '1' ? eins : viele];
  };
  // ---------------------------------------------------------------- the piece as it is now ----------------------------------------------------------------
  let BILD = null;
  // (smoked it is only after the sanding: up to the router the oak is light)
  function maserung(hell) {
    const B = hell && K.Z.B.holz === 'raeucher' ? Object.assign({}, K.Z.B, { holz: 'eiche' }) : K.Z.B,
      key = JSON.stringify(B);
    if (BILD && BILD.key === key) return BILD.c;
    const Q = FBRETT.bild(B, 0.62),
      c = document.createElement('canvas');
    c.width = Q.W;
    c.height = Q.H;
    const x = c.getContext('2d'),
      I = x.createImageData(Q.W, Q.H);
    for (let j = 0; j < Q.H; j++) Q.zeile(j, I.data, j * Q.W * 4);
    for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255;
    x.putImageData(I, 0, 0);
    BILD = { key, c };
    return c;
  }
  function stueck(e, stand) {
    const x = e.getContext('2d'),
      W = e.width,
      H = e.height,
      Q = maserung(stand < 3),
      B = K.Z.B,
      k = min((W - 28) / B.l, (H - 28) / B.b),
      w = B.l * k,
      h = B.b * k,
      l = (W - w) / 2,
      o = (H - h) / 2,
      rund = (d, r) => {
        x.beginPath();
        x.roundRect(l + d, o + d, w - 2 * d, h - 2 * d, max(1, r));
      };
    x.clearRect(0, 0, W, H);
    x.save();
    x.shadowColor = 'rgba(40,25,10,.35)';
    x.shadowBlur = 9;
    x.shadowOffsetY = 4;
    if (stand === 0) {
      // the panels of the block seen from their ends, upon one another, not yet one piece
      const G = FBRETT.lagen(B),
        n = G.L.length;
      for (let i = 0; i < n; i++) {
        const v = (((i * 37) % 11) - 5) * 0.9 + 3;
        if (G.quer)
          x.drawImage(Q, (Q.width * i) / n, 0, Q.width / n, Q.height, l + (i * w) / n, o + v, w / n - 1.8, h - 6);
        else x.drawImage(Q, 0, (Q.height * i) / n, Q.width, Q.height / n, l + v, o + (i * h) / n, w - 6, h / n - 1.8);
      }
      x.restore();
      return;
    }
    if (stand === 5) {
      x.fillStyle = '#c69c67';
      rund(-3, 4);
      x.fill();
      x.shadowColor = 'transparent';
      x.fillStyle = 'rgba(120,80,40,.35)';
      x.fillRect(l - 3, o + h / 2 - 0.7, w + 6, 1.4);
      x.fillStyle = 'rgba(236,214,170,.75)';
      x.fillRect(l - 3, o + h / 2 - 9, w + 6, 18);
      x.fillStyle = '#f7f4ec';
      x.fillRect(l + w - 74, o + 14, 58, 36);
      x.fillStyle = 'rgba(40,40,40,.55)';
      for (let i = 0; i < 4; i++) x.fillRect(l + w - 68, o + 21 + i * 7, [40, 46, 30, 22][i], 2.2);
      x.restore();
      return;
    }
    const r = stand < 2 ? 1 : B.ecke * k + 2;
    x.fillStyle = '#b48a56';
    rund(0, r);
    x.fill();
    x.shadowColor = 'transparent';
    x.clip();
    x.drawImage(Q, l, o, w, h);
    if (stand < 2) {
      // rough: the marks of the band across it
      x.fillStyle = 'rgba(222,200,160,.34)';
      x.fillRect(l, o, w, h);
      x.fillStyle = 'rgba(90,62,34,.16)';
      for (let i = 4; i < w; i += 7) x.fillRect(l + i, o, 1.4, h);
    } else {
      if (stand >= 3) {
        x.globalCompositeOperation = 'multiply';
        x.fillStyle = 'rgba(206,146,78,.62)';
        x.fillRect(l, o, w, h);
        x.globalCompositeOperation = 'source-over';
      }
      if (B.rille) {
        const d = B.ra * k;
        x.lineWidth = 2 * B.rr * k;
        x.strokeStyle = 'rgba(70,40,12,.34)';
        rund(d, max(2, r - d + 6));
        x.stroke();
        x.lineWidth = 1.2;
        x.strokeStyle = 'rgba(255,240,210,.5)';
        rund(d + B.rr * k, max(2, r - d + 4));
        x.stroke();
      }
      x.lineWidth = 5;
      x.strokeStyle = 'rgba(255,244,220,.34)';
      rund(1.5, r);
      x.stroke();
      if (stand >= 4) {
        // one's mark, burnt in: a leaf on its stalk
        const a = l + w - B.ra * k - 40,
          b = o + h - B.ra * k - 30;
        x.strokeStyle = x.fillStyle = 'rgba(62,32,12,.85)';
        x.lineWidth = 1.8;
        x.beginPath();
        x.moveTo(a - 10, b + 13);
        x.quadraticCurveTo(a, b + 4, a + 11, b - 12);
        x.stroke();
        x.beginPath();
        x.moveTo(a + 13, b - 14);
        x.quadraticCurveTo(a - 9, b - 13, a - 5, b + 7);
        x.quadraticCurveTo(a + 13, b + 5, a + 13, b - 14);
        x.fill();
      }
    }
    x.restore();
  }
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  const X =
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    ICH = {
      an: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.4" y="3" width="3.2" height="10" rx="1"/><rect x="9.4" y="3" width="3.2" height="10" rx="1"/></svg>',
      aus: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.6 2.9v10.2a.7.7 0 0 0 1.1.6l7.6-5.1a.7.7 0 0 0 0-1.2L5.7 2.3a.7.7 0 0 0-1.1.6z"/></svg>',
    };
  function mache() {
    if (EL) return;
    const e = (EL = document.createElement('section'));
    e.id = 'ggfweg';
    e.className = 'gg-pan';
    e.hidden = true;
    e.setAttribute('aria-label', 'Dem Holz folgen');
    e.innerHTML = `<div class="ggf-buehne" aria-hidden="true"></div>
      <figure class="ggw-jetzt"><canvas width="312" height="200"></canvas><figcaption></figcaption></figure>
      <div class="ggf-schluss" aria-live="polite"></div>
      <div class="ggf-leiste"><button type="button" class="gg-sq" data-w="lauf" title="Anhalten oder weiter (Leertaste)" aria-label="Anhalten oder weiter"></button>
      <div class="ggf-was"><b></b><small></small></div><div class="ggw-halte" role="group" aria-label="Stationen"></div><span class="ggf-uhr"></span>
      <button type="button" class="ggw-fraese" data-w="fraese" hidden>Der Fräse zusehen</button>
      <button type="button" class="gg-sq sm" data-w="zu" title="Schließen (Esc)" aria-label="Schließen">${X}</button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.h) geh(+b.dataset.h);
      else if (b.dataset.w === 'lauf') knopf();
      else if (b.dataset.w === 'zu') zu();
      else if (b.dataset.w === 'fraese') {
        ZURUECK = S.i;
        zu(false);
        if (!window.GGFERTIGUNG.fraese()) ZURUECK = -1;
      }
      b.blur();
    });
    // drag the picture: one looks around where one stands (and it waits)
    const F = e.querySelector('.ggf-buehne');
    F.addEventListener('pointerdown', ev => {
      F.setPointerCapture(ev.pointerId);
      const [a, b] = C.um,
        zieh = q => {
          if (S.lauf) knopf();
          C.um = [a + (q.clientX - ev.clientX) * 0.0035, max(-0.8, min(0.8, b + (q.clientY - ev.clientY) * 0.003))];
          markDirty();
        };
      F.addEventListener('pointermove', zieh);
      F.addEventListener('pointerup', () => F.removeEventListener('pointermove', zieh), { once: true });
    });
  }
  const knopf = () => {
    if (S.ende) return geh(0);
    S.lauf = !S.lauf;
    leiste();
    markDirty();
  };
  function karte(h) {
    const T = [],
      q = (z, a, b) => T.push(`<div><b>${z}</b><span>${a}<br>${b}</span></div>`);
    if (S.ende) {
      q(de(S.J.m), 'Minuten', 'Arbeit je Brett');
      q(de(S.J.tage), 'Tage bis', 'zum Paket');
      q(S.J.proTag < 3 ? de(S.J.proTag, 1) : de(Math.floor(S.J.proTag + 1e-9)), 'Bretter', 'am Tag');
      return T.join('');
    }
    if (h.m >= 0.05) q(de(h.m, h.m < 3 ? 1 : 0), h.m >= 0.95 && h.m < 1.05 ? 'Minute' : 'Minuten', 'Arbeit');
    if (h.cnc || (h.allein && h.a >= 0.5)) q(de(h.a, h.a < 3 ? 1 : 0), 'Minuten Maschine,', 'nebenher');
    if (h.w) q(...zeit(h.w), 'warten');
    // (at the router all of them: sawn to size before, laid into the corner)
    const dazu = (h.cnc ? h.wie : h.wie.slice(1)).map(t => t.split(',')[0]);
    if (h.f || dazu.length)
      T.push(
        `<p>${dazu.length ? `Dazu: ${esc(dazu.join(', '))}. ` : ''}${h.f ? esc(h.f.charAt(0).toUpperCase() + h.f.slice(1)) + '.' : ''}</p>`
      );
    return T.join('');
  }
  function leiste() {
    if (!EL || !S.an) return;
    const h = S.L[S.i],
      wie = h.wie.length ? h.wie[0] : 'Portalfräse';
    EL.querySelector('[data-w="lauf"]').innerHTML = S.lauf ? ICH.an : ICH.aus;
    EL.querySelector('.ggf-was b').textContent = S.ende ? 'Fertig zum Versand' : `${S.i + 1}. ${h.name}`;
    EL.querySelector('.ggf-was small').textContent = S.ende
      ? 'Zeiten angenommen, Fräse gerechnet'
      : (h.neu ? h.neu + ': ' : '') + (h.cnc ? 'beide Seiten, die Werkzeuge wechselt sie selbst' : wie);
    EL.querySelector('.ggw-halte').innerHTML = S.L.map(
      (q, i) =>
        `<button type="button" data-h="${i}" class="${i === S.i ? 'an' : i < S.i ? 'war' : ''}" title="${esc(q.name)}" aria-label="${esc(q.name)}"${i === S.i ? ' aria-current="step"' : ''}></button>`
    ).join('');
    const w = zeit(h.bisW);
    EL.querySelector('.ggf-uhr').textContent =
      `Bis hier ${de(h.bisM)} min Arbeit${h.bisW ? `, ${w[0]} ${w[1]} gewartet` : ''}`;
    EL.querySelector('.ggf-schluss').innerHTML = karte(h);
    EL.querySelector('[data-w="fraese"]').hidden = !h.cnc;
    stueck(EL.querySelector('canvas'), h.stand);
    EL.querySelector('figcaption').textContent = JETZT[h.stand];
  }
  // ---------------------------------------------------------------- walking ----------------------------------------------------------------
  const C = { p: [0, 0, 1.6], z: [0, 0, 1], um: [0, 0], fov: 50 }; // um: looked aside by dragging (to the left, up)
  function ort(i) {
    if (S.O[i]) return S.O[i];
    // (two shelves: one for the blanks, the other for what is oiled)
    const typ = S.L[i].typ,
      J = [...S.M.keys()].filter(j => S.M[j].typ === typ),
      nr = S.L.slice(0, i).filter(h => h.typ === typ).length;
    return (S.O[i] = FWEG.stand(S.M, J[nr % J.length], S.H));
  }
  // the machine one stands at runs while one is there, where its kind can (werk/mod_lauf.js)
  function laeuft(an) {
    if (S.am) MODLAUF.schalte(S.am, false);
    S.am = 0;
    const q = an && S.M.find(e => e.typ === S.L[S.i].typ);
    if (q && MODLAUF.ART[q.typ] && MODLAUF.schalte(q.id, true)) S.am = q.id;
  }
  function geh(i, sofort) {
    if (!S.an) return;
    laeuft(false);
    i = max(0, min(S.L.length - 1, i));
    const o = ort(i),
      weit = hypot(o.p[0] - C.p[0], o.p[1] - C.p[1]);
    S.ende = false;
    S.i = i;
    S.t = 0;
    S.von = { p: C.p.slice(), z: C.z.slice() };
    S.bahn = FWEG.bahn(C.p, o.p, S.H, S.M);
    S.dauer = sofort ? 0 : 1.1 + weit * 0.3;
    S.halt = 5 + (S.L[i].f ? 1.2 : 0) + (S.L[i].w ? 0.6 : 0);
    if (sofort) {
      C.p = o.p.slice();
      C.z = o.z.slice();
      laeuft(true);
    }
    leiste();
    markDirty(true);
  }
  function schritt(dt) {
    const o = ort(S.i);
    if (S.t < S.dauer) {
      S.t += dt;
      const k = glatt(min(1, S.t / S.dauer)),
        // the eyes go ahead of the feet
        b = glatt(min(1, (S.t / S.dauer) * 1.25));
      C.p = S.bahn(k);
      C.z = o.z.map((v, i) => S.von.z[i] + (v - S.von.z[i]) * b);
      C.um = C.um.map(v => v * max(0, 1 - dt * 4));
      markDirty();
      if (S.t >= S.dauer) laeuft(true);
      return;
    }
    if (!S.lauf) return;
    S.t += dt;
    // a slow step nearer while one reads
    const n = min(1, (S.t - S.dauer) / S.halt);
    C.p = o.p.map((v, i) => v + (o.z[i] - v) * (i < 2 ? 0.075 : 0.03) * glatt(n));
    markDirty();
    if (n < 1) return;
    if (S.i + 1 < S.L.length) geh(S.i + 1);
    else {
      S.lauf = false;
      S.ende = true;
      leiste();
    }
  }
  function kamera() {
    if (!S.an) return false;
    cam.position.copy(V(C.p[0], C.p[1], S.y0 + C.p[2]));
    cam.up.set(0, 1, 0);
    const [l, h] = C.um,
      dx = C.z[0] - C.p[0],
      dy = C.z[1] - C.p[1],
      c = Math.cos(l),
      s = Math.sin(l);
    cam.lookAt(V(C.p[0] + dx * c - dy * s, C.p[1] + dx * s + dy * c, S.y0 + C.z[2] + Math.tan(h) * hypot(dx, dy)));
    if (cam.fov !== C.fov || cam.near !== 0.06) {
      cam.fov = C.fov;
      cam.near = 0.06;
      cam.updateProjectionMatrix();
    }
    return true;
  }
  function zeig(i = 0) {
    const s = GGFPLATZ.steht();
    if (!s) return false;
    if (S.an) schliesse(false);
    const st = FABLAUF.STUFEN.find(q => q.id === s.stufe) || FABLAUF.STUFEN.find(q => q.id === 'halb'),
      D = s.keys.map(k => GBAU.state.items.find(q => 'g:' + q.id === k)).filter(Boolean),
      halle = D.find(q => q.typ === 'werkschuppen'),
      o = halle && GBKAT.opts(halle.typ, halle.o),
      Z = K.Z;
    S.M = D.filter(q => (GBKAT.typ(q.typ) || {}).masch).map(q => {
      const m = GBKAT.typ(q.typ).masch.masse(GBKAT.opts(q.typ, q.o));
      return { id: q.id, typ: q.typ, x: q.x, y: q.y, az: q.az, w: m.w, d: m.d, h: m.h };
    });
    if (S.M.length < 2) return false;
    S.H = halle ? { x: halle.x, y: halle.y, az: halle.az, w: o.w, d: o.d } : null;
    S.J = FABLAUF.rechne({
      B: Z.B,
      wege: st.wege,
      stunden: Z.stunden,
      satz: Z.satz,
      liter: Z.liter,
      laden: Z.laden,
      zahlen: Z.zahlen,
      plan: Z.plan || 1,
    });
    S.L = FWEG.halte(
      S.J,
      S.M.map(q => q.typ)
    );
    S.O = [];
    const L = GB3D.LIVE.get(halle ? halle.id : D[0].id);
    S.y0 = L ? L.group.position.y : 0;
    mache();
    S.an = true;
    S.lauf = true;
    ALT = { fn: CAMSET.fn, schatten: CAMSET.schatten, fov: cam.fov, near: cam.near };
    CAMSET.fn = kamera;
    CAMSET.schatten = GGFRAESE.schattenUm(D[0].x, D[0].y);
    EL.hidden = false;
    document.body.dataset.ggfweg = '1';
    GGFPLATZ.linie(true);
    geh(i, true);
    KERN.emit('fertigung:weg', { an: true });
    return true;
  }
  // back: the sheet it was started from
  const zu = (blatt = true) => S.an && FBLENDE(() => schliesse(blatt));
  function schliesse(blatt) {
    if (!S.an) return;
    laeuft(false);
    S.an = S.lauf = false;
    CAMSET.fn = ALT.fn;
    CAMSET.schatten = ALT.schatten;
    cam.fov = ALT.fov;
    cam.near = ALT.near;
    cam.updateProjectionMatrix();
    EL.hidden = true;
    delete document.body.dataset.ggfweg;
    GGFPLATZ.linie(false);
    KERN.emit('fertigung:weg', { an: false });
    if (blatt && window.GGFERTIGUNG && window.GG && window.GG.on) window.GGFERTIGUNG.zeige(true);
    markDirty(true);
  }
  KERN.tick(dt => {
    if (S.an) schritt(min(dt, 0.1));
  }, 'gg/gg_fertigung_weg');
  KERN.on('gbau:modus', () => zu(false));
  KERN.on('fertigung:fraese', e => {
    if (e.an || ZURUECK < 0) return;
    const i = ZURUECK;
    ZURUECK = -1;
    setTimeout(() => GBAU.on && !GGFRAESE.S.an && zeig(i), 0);
  });
  // two lamps of the store go along: one stands before the machine and sees it
  KERN.lights.borrow({
    id: 'fert-weg',
    n: 2,
    prio: 5,
    want: () => S.an,
    on: () => markDirty(true),
    tick: ls => {
      const d = [C.z[0] - C.p[0], C.z[1] - C.p[1]],
        n = hypot(d[0], d[1]) || 1,
        q = [d[0] / n, d[1] / n];
      ls.forEach((l, i) => {
        const s = i ? -0.95 : 0.8,
          v = i ? 0.35 : 0.72;
        l.position.copy(V(C.p[0] + d[0] * v + q[1] * s, C.p[1] + d[1] * v - q[0] * s, S.y0 + (i ? 1.95 : 2.15)));
        l.distance = 5;
        l.decay = 1.6;
        l.color.setHex(i ? 0xffe6c4 : 0xfff3e0);
        l.intensity = i ? 1.3 : 1.9;
      });
    },
    off: () => markDirty(true),
  });
  window.addEventListener('keydown', ev => {
    if (!S.an || ev.defaultPrevented) return;
    if (ev.key === ' ') knopf();
    else if (ev.key === 'ArrowRight') geh(S.i + 1);
    else if (ev.key === 'ArrowLeft') geh(S.i - 1);
    else return;
    ev.preventDefault();
    ev.stopPropagation();
  });
  return { S, C, zeig, zu, geh, knopf };
})();
window.GGFWEG = GGFWEG;

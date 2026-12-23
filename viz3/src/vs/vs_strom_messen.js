// ===================== natur-strom 15: a meter in the hand (VSMESSEN) =====================
// Falko, 22.12.2026: „… dass man wirklich auch versteht, wie es funktioniert“. On foot one steps up to a device, opens the cupboard and holds two tips to a
// point: the meter shows what is there now – the hour, the season, the weather, the charge –, one sentence says what it means. Looking somewhere else is
// enough to measure there: the point next to the middle of the view is taken. The sum is vs/vs_strom_jetzt.js (pure), the points VSTROM.punkte.
// The meter is drawn over the picture (one element, only while somebody measures). The displays of switchboard and power station say the same in small:
// charge, watts in, watts out – a picture on the device, made when one comes near on foot, renewed when a number changes.
//   VSMESSEN.an(id, pid) / .aus()      hold it to a device (tests; the action button does the same)
//   VSMESSEN.S                         { id, sel, wert } while it measures
import * as THREE from 'three';
import { cam, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { PLAY } from '../game/play.js';
import { CAM3, setView3 } from '../game/player.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { VSTROM } from './vs_strom.js';
import { VSJETZT } from './vs_strom_jetzt.js';
import { VSELEK } from './vs_strom_rein.js';
import { VSLEBEN } from './vs_strom_leben.js';
import { VSFLUSS } from './vs_strom_fluss.js';
export const VSMESSEN = (() => {
  const S = { id: 0, sel: -1, wert: null, sicht3: false, fluss: null, neu: 0, gezeigt: false },
    de = VSELEK.de,
    ACTS = new Map(); // id → its typ, its entry stands in KERN.acts()
  let U = null,
    PK = [],
    D = null,
    t = 0,
    td = 0;
  // ---------------------------------------------------------------- the moment ----------------------------------------------------------------
  function zeit() {
    const d = new Date(((DN.e0 || 0) + Math.floor(CLOCK.t / 1440)) * 864e5),
      m = d.getUTCMonth(),
      // solar time: 10.77° east lies 17 minutes behind the middle of the zone; summer time from the end of March to the end of October
      sommer = m > 2 && m < 9 ? 1 : 0;
    return { m, h: (((CLOCK.t / 60) % 24) - sommer - 0.28 + 48) % 24 };
  }
  function himmel() {
    const w = window.WETTER && window.WETTER.state ? window.WETTER.state() : null,
      c = (w && w.cur && w.cur.cover) || 0;
    return c > 0.8 ? 'trueb' : c > 0.35 ? 'misch' : 'sonne';
  }
  let sig = '',
    stamm = 0;
  function tag() {
    const z = zeit(),
      a = himmel(),
      nu = window.GGVS && window.GGVS.stand.nutz,
      s = [z.m, a, stamm, nu ? nu.wie + nu.leute : ''].join('|');
    if (!D || s !== sig) {
      const N = window.GGVS.graph();
      D = VSJETZT.tag(N, window.GGVS.stand.nutz, z.m, a);
      sig = s;
    }
    return z.h;
  }
  // ---------------------------------------------------------------- where one stands to measure ----------------------------------------------------------------
  // { von: [x, y] in the device's frame, eye: over its ground, ziel: what one looks at first, r: how near one must come }
  function stelle(L) {
    const o = GBKAT.opts(L.it.typ, L.it.o),
      p = VSTROM.punkte(L.it.typ, o);
    if (!p.length) return null;
    const m = p.reduce(
      (s, q) => [s[0] + q.p[0] / p.length, s[1] + q.p[1] / p.length, s[2] + q.p[2] / p.length],
      [0, 0, 0]
    );
    switch (L.it.typ) {
      case 'vs-zentrale':
        return { p, von: [0, o.schrank ? 1.12 : 1.06], eye: 1.42, ziel: [0, m[1], 1.22], r: 1.75 };
      case 'vs-station':
        return { p, von: [0.05, o.d / 2 + 0.62], eye: 0.92, ziel: [m[0], m[1], m[2]], r: 1.4 };
      case 'vs-modul':
        return { p, von: [p[0].p[0] + 0.1, p[0].p[1] - 0.85], eye: 1.15, ziel: p[0].p, r: 1.5 };
      case 'vs-falt':
        return { p, von: [1.5, -1.25], eye: 1.05, ziel: p[0].p, r: 1.4 };
      default:
        return {
          p,
          von: [m[0] + 0.12, m[1] + (m[1] < 0 ? -0.72 : 0.72)],
          eye: Math.min(1.3, m[2] + 0.65),
          ziel: m,
          r: 1.3,
        };
    }
  }
  const welt = (L, p) => {
    const w = GB3D.toSite(L.r, p[0], p[1]);
    return [w[0], w[1], L.gz + (p[2] || 0)];
  };
  // ---------------------------------------------------------------- the meter as it looks ----------------------------------------------------------------
  const WAHL = { aus: -62, 'V=': -20, 'V~': 22, A: 64 };
  function bau() {
    const e = document.createElement('div');
    e.id = 'vsmess';
    e.hidden = true;
    const strich = Object.values(WAHL)
      .map(a => `<path d="M90 121v-7" transform="rotate(${a} 90 168)"/>`)
      .join('');
    e.innerHTML =
      `<svg class="vsm-l" aria-hidden="true"><g class="ringe"></g><g class="stifte"><path class="k s"/><path class="k r"/><path class="k z"/>` +
      `<g class="st s"><path class="g"/><path class="m"/></g><g class="st r"><path class="g"/><path class="m"/></g><g class="za"><path class="gr" d="M14 13L62 52"/><path d="M-3 -21A21 21 0 1 0 3 -21"/><path class="i" d="M-3 -21A21 21 0 1 0 3 -21"/></g></g></svg>` +
      `<div class="vsm-karte" role="status"><b></b><p></p><dl><div><dt class="so">Sonne</dt><dd></dd></div><div><dt>Akku</dt><dd></dd></div><div><dt class="ha">Verbrauch</dt><dd></dd></div></dl></div>` +
      `<svg class="vsm-g" viewBox="0 0 180 300" role="img" aria-label="Messgerät">` +
      `<rect class="h" x="4" y="4" width="172" height="292" rx="24"/><rect class="b" x="14" y="13" width="152" height="274" rx="16"/>` +
      `<rect class="d" x="24" y="24" width="132" height="66" rx="7"/><text class="zahl" x="128" y="74">0,0</text><text class="ein" x="142" y="74">V</text><text class="mod" x="33" y="41"></text>` +
      `<g class="kreis">${strich}</g><circle class="kn" cx="90" cy="168" r="34"/><g class="zeiger"><path d="M90 168V139"/></g>` +
      `<text class="w" x="34" y="126">aus</text><text class="w" x="66" y="109">V =</text><text class="w" x="107" y="109">V ~</text><text class="w" x="146" y="126">A</text>` +
      `<circle class="bu s" cx="62" cy="258" r="10"/><circle class="bu r" cx="118" cy="258" r="10"/><path class="mi" d="M56 238h12M112 238h12M118 232v12"/></svg>`;
    stage.appendChild(e);
    const q = s => e.querySelector(s);
    U = {
      e,
      ringe: q('.ringe'),
      kS: q('.k.s'),
      kR: q('.k.r'),
      kZ: q('.k.z'),
      sS: [q('.st.s .g'), q('.st.s .m')],
      sR: [q('.st.r .g'), q('.st.r .m')],
      st: [q('.st.s'), q('.st.r')],
      za: q('.za'),
      titel: q('.vsm-karte b'),
      satz: q('.vsm-karte p'),
      drei: q('.vsm-karte dl'),
      dd: [...e.querySelectorAll('.vsm-karte dd')],
      geraet: q('.vsm-g'),
      zahl: q('.zahl'),
      ein: q('.ein'),
      mod: q('.mod'),
      zeiger: q('.zeiger'),
      R: [],
    };
    U.ringe.addEventListener('click', ev => {
      const i = U.R.indexOf(ev.target);
      if (i >= 0) blicke(i);
    });
  }
  const setz = (el, k, v) => {
    if (el['_' + k] !== v) {
      el['_' + k] = v;
      el.setAttribute(k, v);
    }
  };
  const sag = (el, v) => {
    if (el.textContent !== v) el.textContent = v;
  };
  // a click on a point turns the head there
  function blicke(i) {
    const w = welt(S.L, PK[i].p),
      e = [P.cam ? P.cam.x : P.x, P.cam ? P.cam.y : P.y, P.cam ? P.cam.z : P.feet + P.eyeH],
      d = [w[0] - e[0], w[1] - e[1], w[2] - e[2]];
    S.blick = {
      yaw: (Math.atan2(d[0], d[1]) * 180) / Math.PI,
      pitch: (Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180) / Math.PI,
    };
  }
  // ---------------------------------------------------------------- on, off ----------------------------------------------------------------
  function an(id, pid) {
    const L = GB3D.LIVE.get(id),
      st = L && stelle(L);
    if (!st || P.mode !== 'walk') return false;
    if (S.id === id) {
      const i = PK.findIndex(q => q.id === pid);
      if (i >= 0) blicke(i);
      return true;
    }
    if (S.id) aus();
    const v = welt(L, [st.von[0], st.von[1], st.eye]),
      z = welt(L, pid && st.p.find(q => q.id === pid) ? st.p.find(q => q.id === pid).p : st.ziel),
      d = [z[0] - v[0], z[1] - v[1], z[2] - v[2]];
    if (L.it.typ === 'vs-zentrale') VSLEBEN.tuer(id, true);
    const ok = PLAY.sit({
      x: v[0],
      y: v[1],
      eye: v[2],
      yaw: (Math.atan2(d[0], d[1]) * 180) / Math.PI,
      pitch: (Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180) / Math.PI,
      kind: 'messen',
      leaveLabel: 'Messgerät weglegen',
      onLeave: aus,
    });
    if (!ok) return false;
    S.sicht3 = CAM3.want;
    if (CAM3.want) setView3(false, true);
    if (!U) bau();
    PK = st.p;
    S.L = L;
    S.id = id;
    S.sel = -1;
    S.wert = null;
    U.ringe.replaceChildren(
      ...PK.map(q => {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('r', '8');
        c.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'title')).textContent = q.name;
        return c;
      })
    );
    U.R = [...U.ringe.children];
    S.fluss = null;
    S.neu = S.gezeigt ? 0 : 12;
    U.e.toggleAttribute('data-fluss', VSFLUSS.an(L)); // (at a switchboard: the current one can see, its two colours named in the card)
    D = null;
    t = td = 0;
    U.e.hidden = false;
    document.body.dataset.vsmess = '1';
    KERN.emit('vs:messen', { id, an: true });
    markDirty();
    return true;
  }
  function aus() {
    if (!S.id) return;
    if (S.neu <= 0) S.gezeigt = true;
    const id = S.id;
    S.id = 0;
    S.blick = null;
    VSFLUSS.aus();
    if (U) U.e.hidden = true;
    delete document.body.dataset.vsmess;
    if (S.sicht3) setView3(true, true);
    if (PLAY.seat && PLAY.seat.kind === 'messen') PLAY.stand(true);
    KERN.emit('vs:messen', { id, an: false });
    markDirty();
  }
  // ---------------------------------------------------------------- every frame while one measures ----------------------------------------------------------------
  const W = new THREE.Vector3();
  function bild(p, B) {
    const w = welt(S.L, p);
    W.copy(V(w[0], w[1], w[2])).project(cam);
    return W.z > 1 ? null : [((W.x + 1) / 2) * B.w, ((1 - W.y) / 2) * B.h];
  }
  // a tip on the point, its handle leaning to the lower right by a°, the lead in a bow to its socket
  function stift(G, kabel, p, a, so) {
    const c = Math.cos((a * Math.PI) / 180),
      s = Math.sin((a * Math.PI) / 180),
      q = d => `${(p[0] + c * d).toFixed(1)} ${(p[1] + s * d).toFixed(1)}`;
    setz(G[1], 'd', `M${q(0)}L${q(17)}`);
    setz(G[0], 'd', `M${q(20)}L${q(86)}`);
    const e = [p[0] + c * 92, p[1] + s * 92],
      z = Math.max(50, Math.hypot(so[0] - e[0], so[1] - e[1]) * 0.45);
    setz(
      kabel,
      'd',
      `M${e[0].toFixed(1)} ${e[1].toFixed(1)}C${(e[0] + c * z).toFixed(1)} ${(e[1] + s * z).toFixed(1)} ${so[0].toFixed(1)} ${(so[1] + z * 0.9).toFixed(1)} ${so[0].toFixed(1)} ${so[1].toFixed(1)}`
    );
  }
  function schritt(dt) {
    if (P.mode !== 'walk' || !PLAY.seat || GB3D.LIVE.get(S.id) !== S.L) return aus();
    t += dt;
    VSFLUSS.takt(dt, S.fluss);
    if (S.blick) {
      // (the head turns there)
      const b = S.blick,
        k = Math.min(1, dt * 7),
        d = ((b.yaw - P.yaw + 540) % 360) - 180;
      P.yaw += d * k;
      P.pitch += (b.pitch - P.pitch) * k;
      if (Math.abs(d) < 0.3 && Math.abs(b.pitch - P.pitch) < 0.3) S.blick = null;
      markDirty();
    }
    const B = { w: stage.clientWidth, h: stage.clientHeight };
    if (B.w !== U.w || B.h !== U.h) {
      const r = U.geraet.getBoundingClientRect(),
        s = stage.getBoundingClientRect();
      Object.assign(U, B, { g: [r.left - s.left, r.top - s.top, r.width / 180] });
    }
    // the point next to the middle of the view
    cam.updateMatrixWorld();
    const O = PK.map(q => bild(q.p, B));
    let best = -1,
      nah = 0.3 * B.h;
    O.forEach((o, i) => {
      if (!o) return;
      const d = Math.hypot(o[0] - B.w / 2, o[1] - B.h / 2) * (i === S.sel ? 0.8 : 1);
      if (d < nah) [best, nah] = [i, d];
    });
    O.forEach((o, i) => {
      const c = U.R[i];
      setz(c, 'cx', o ? o[0].toFixed(1) : '-99');
      setz(c, 'cy', o ? o[1].toFixed(1) : '-99');
      setz(c, 'class', i === best ? 'an' : '');
    });
    if (S.neu > 0) S.neu -= dt;
    if (best !== S.sel) {
      if (S.sel >= 0 && S.neu < 9) S.neu = 0; // (the first moments the head still turns there by itself)
      S.sel = best;
      td = 0;
      const a = best < 0 ? 'aus' : PK[best].art;
      U.zeiger.style.transform = `rotate(${WAHL[a]}deg)`;
      U.e.dataset.art = a;
    }
    // the tips
    const so = x => [U.g[0] + x * U.g[2], U.g[1] + 258 * U.g[2]],
      q = PK[S.sel];
    if (q && q.art === 'A') {
      const o = O[S.sel];
      setz(U.za, 'transform', `translate(${o[0].toFixed(1)} ${o[1].toFixed(1)}) scale(1 .7)`);
      const s = so(118);
      setz(
        U.kZ,
        'd',
        `M${(o[0] + 62).toFixed(1)} ${(o[1] + 36).toFixed(1)}C${(o[0] + 150).toFixed(1)} ${(o[1] + 90).toFixed(1)} ${s[0].toFixed(1)} ${(s[1] + 110).toFixed(1)} ${s[0].toFixed(1)} ${s[1].toFixed(1)}`
      );
    } else if (q) {
      const r = O[S.sel],
        s = bild(q.q, B) || r;
      stift(U.sR, U.kR, r, 38, so(118));
      stift(U.sS, U.kS, s, 66, so(62));
    }
    // the numbers
    if (t > td) {
      td = t + 0.5;
      const h = tag(),
        k = D.N.knoten.get(S.id);
      S.fluss = VSFLUSS.stand() ? VSJETZT.fluss(D, S.id, h) : null;
      if (!q || !k) {
        S.wert = null;
        sag(U.zahl, '– –');
        sag(U.ein, '');
        sag(U.titel, 'Messgerät');
        sag(U.satz, 'Schau auf einen der hellen Punkte.');
        U.drei.hidden = true;
      } else {
        const w = (S.wert = VSJETZT.punkt(D, k, q.id, h)),
          v =
            w.zahl +
            (w.zahl
              ? (Math.random() - 0.5) * (Math.abs(w.zahl) > 100 ? 0.3 : 0.12) * (w.einheit === 'A' ? 0.6 : 1)
              : 0),
          J = VSJETZT.jetzt(D, S.id, h);
        sag(U.zahl, (w.einheit === 'A' && v > 0.05 ? '+' : '') + de(v, 1).replace('-', '−'));
        sag(U.ein, w.einheit);
        sag(U.mod, w.art === 'V~' ? 'Wechselstrom' : w.art === 'A' ? 'Stromzange' : 'Gleichstrom');
        // the first time one opens it: what the beads on the wires are, until one looks somewhere else
        const erst = S.neu > 0 && S.fluss && S.fluss.pvs + S.fluss.wr > 3;
        sag(U.titel, erst ? 'So läuft der Strom' : q.name + (w.neben ? `: ${w.neben}` : ''));
        sag(
          U.satz,
          erst
            ? 'Gelb kommt er von der Sonne, blau geht er ins Haus, auf dem schwarzen Kabel zurück: immer im Kreis. Je schneller, desto mehr.'
            : w.satz
        );
        U.drei.hidden = !J;
        if (J) {
          sag(U.dd[0], de(J.nimmt) + ' W');
          sag(U.dd[1], J.kwh ? de(J.voll * 100) + ' %' : 'keiner');
          sag(U.dd[2], de(J.gibt) + ' W');
        }
      }
    }
  }
  // ---------------------------------------------------------------- the displays on the devices ----------------------------------------------------------------
  const ANZ = new Map(), // id → { L, m, q, tx, war }
    NAH = 7;
  let ta = 0;
  function zeige(A, J) {
    const war = J ? [Math.round(J.voll * 100), Math.round(J.nimmt), Math.round(J.gibt), J.kalt].join() : '';
    if (A.war === war) return;
    A.war = war;
    const { q } = A,
      [w, h] = [q.canvas.width, q.canvas.height];
    q.fillStyle = '#0d1417';
    q.fillRect(0, 0, w, h);
    if (J) {
      const v = J.voll,
        f = v > 0.5 ? '#6fdc8c' : v > 0.2 ? '#f0c04a' : '#ff6b5e';
      // a battery that fills
      q.strokeStyle = '#7f959d';
      q.lineWidth = 4;
      q.strokeRect(14, 16, 84, 40);
      q.fillStyle = '#7f959d';
      q.fillRect(100, 28, 6, 16);
      q.fillStyle = f;
      q.fillRect(19, 21, Math.max(3, 74 * v), 30);
      q.font = '700 46px "IBM Plex Mono", ui-monospace, monospace';
      q.textAlign = 'right';
      q.textBaseline = 'alphabetic';
      q.fillText(Math.round(v * 100) + ' %', w - 14, 54);
      q.font = '600 27px "IBM Plex Mono", ui-monospace, monospace';
      for (const [i, t, wert, c] of [
        [0, 'hinein', J.nimmt, '#ffd76a'],
        [1, 'heraus', J.gibt, '#a9def0'],
      ]) {
        const y = 92 + i * 30;
        q.fillStyle = '#93a6ad';
        q.textAlign = 'left';
        q.fillText(t, 14, y);
        q.fillStyle = c;
        q.textAlign = 'right';
        q.fillText(de(wert) + ' W', w - 14, y);
      }
    }
    A.tx.needsUpdate = true;
    markDirty();
  }
  function anzeigen(dt) {
    ta += dt;
    if (ta < 1) return;
    ta = 0;
    const zuFuss = P.mode === 'walk';
    let h = null;
    for (const [id, typ] of ACTS) {
      if (typ !== 'vs-zentrale' && typ !== 'vs-station') continue;
      const L = GB3D.LIVE.get(id);
      let A = ANZ.get(id);
      if (A && A.L !== L) A = weg(id);
      const da =
        zuFuss &&
        L &&
        L.group.visible &&
        Math.hypot(P.x - L.it.x, P.y - L.it.y) < NAH &&
        (typ !== 'vs-zentrale' || !L.B.o.schrank || VSLEBEN.offen(id));
      if (!da) {
        if (A) A.m.visible = false;
        continue;
      }
      if (!A) {
        const a = VSTROM.anzeige(typ, L.B.o),
          c = document.createElement('canvas');
        c.width = 256;
        c.height = 136;
        const tx = new THREE.CanvasTexture(c);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4;
        const g = new THREE.PlaneGeometry(a.b, a.h),
          m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: true }));
        m.rotation.y = Math.PI; // (its face to +y of the device)
        m.position.copy(V(a.p[0], a.p[1], a.p[2]));
        m.userData.noMerge = true;
        m.raycast = () => {};
        L.group.add(m);
        ANZ.set(id, (A = { L, m, q: c.getContext('2d'), tx, war: null }));
      }
      if (h === null) h = tag();
      A.m.visible = true;
      zeige(A, VSJETZT.jetzt(D, id, h));
    }
    for (const id of ANZ.keys()) if (!ACTS.has(id)) weg(id);
  }
  function weg(id) {
    const A = ANZ.get(id);
    if (!A) return null;
    if (A.m.parent) A.m.parent.remove(A.m);
    A.m.geometry.dispose();
    A.m.material.dispose();
    A.tx.dispose();
    ANZ.delete(id);
    return null;
  }
  // ---------------------------------------------------------------- the action button ----------------------------------------------------------------
  const vorGriff = () =>
    window.GGGRIFF && window.GGGRIFF.an && !(window.GGGRIFF.armiert && window.GGGRIFF.armiert()) ? 3 : 0;
  function anmelden() {
    for (const [id, typ] of ACTS) {
      const L = GB3D.LIVE.get(id);
      if (L && L.it.typ === typ) continue;
      KERN.unact('vsm:' + id);
      ACTS.delete(id);
    }
    for (const [id, L] of GB3D.LIVE) {
      if (ACTS.has(id) || !/^vs-(zentrale|station|modul|falt|dose|licht|wind)$/.test(L.it.typ)) continue;
      ACTS.set(id, L.it.typ);
      const st = () => {
        const l = GB3D.LIVE.get(id);
        return l && stelle(l);
      };
      KERN.act({
        id: 'vsm:' + id,
        r: () => (st() || { r: 0 }).r,
        get prio() {
          return 0.03 + vorGriff();
        },
        label: () => {
          const l = GB3D.LIVE.get(id);
          if (!l || PLAY.seat || (window.GGSCHAU && window.GGSCHAU.an) || !st()) return null; // (while it is being built its place is a stage)
          if (l.it.typ === 'vs-zentrale' && l.B.o.schrank && !VSLEBEN.offen(id)) return 'Schrank öffnen';
          return 'Messen · ' + GBKAT.typ(l.it.typ).name;
        },
        pos: () => {
          const l = GB3D.LIVE.get(id),
            s = l && stelle(l);
          return s ? welt(l, [s.ziel[0], s.ziel[1], Math.min(1.3, s.ziel[2])]) : null;
        },
        run: () => {
          const l = GB3D.LIVE.get(id);
          if (l && l.it.typ === 'vs-zentrale' && l.B.o.schrank && !VSLEBEN.offen(id))
            return void VSLEBEN.tuer(id, true);
          an(id);
        },
      });
    }
  }
  KERN.on('gbau:geaendert', () => {
    stamm++;
    if (ACTS.size || [...GB3D.LIVE.values()].some(L => /^vs-/.test(L.it.typ))) anmelden();
  });
  KERN.tick(dt => {
    if (S.id) schritt(dt);
    if (ACTS.size) anzeigen(dt);
  }, 'vs/vs_strom_messen');
  return { S, an, aus, anmelden, zeit, himmel, tag: () => (tag(), D), ACTS, ANZ };
})();
window.VSMESSEN = VSMESSEN;

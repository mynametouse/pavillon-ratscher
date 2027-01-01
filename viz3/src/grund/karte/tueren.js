// ===================== planer: the doors of the house on the photo (TUEREN) =====================
// Every garden begins at the door one steps out of, and nobody sees it from above. The signs stand where the 3D house has its doors: a guess is dashed and has its „?“, what somebody
// has set is yellow. They are pulled along the walls and round the corners; a click on a wall or on a sign opens a small choice beside it. Whatever is done is tried on the 3D house
// first (a millisecond), so that a sign never stands where the garden will have no door. The rules: tueren_rein.js (pure), docs/planer/karte.md „Türen“. Used by baeume/funde.js,
// which owns the mouse, the keys and the panel.
//   const t = TUEREN.baue(karte, { paket() → the packet as it stands, haeuser() → the houses whose doors are shown, the first is asked for in the panel, fragbar(house) → its walls take
//                                  doors, setze(id, doors), neu() → draw and write again, schild: the words in a dark box of funde.js })
//     .male(g, L)            after everything else (L: lage() of funde.js)       .plane()   something has changed: look again what the 3D house makes of it
//     .bei([px, py], tol) → a sign | null      .wand([x, y], tol) → a place on a wall | null      .schwebe(sign | place | null) → true: draw again
//     .fasse(sign) .zieh([x, y], L) .los(vergiss)         a drag; vergiss: as it was before
//     .frage(sign | place)  .offen  .zu()  .taste(event) → true: used up         the small choice
//     .tafel() → an element for the panel while nobody has said where one goes into the garden, else null          .hat(id) → does this house have doors?
//     .gemerkt(packet) → the packet with the guessed doors, too, for houses that will have their true roof in the garden: by that one the guess would often fall on another wall
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { BAUHAUS } from '../bau/bau_haus.js';
import { BAULOOK } from '../bau/bau_look.js';
import { VORAB } from '../daten/frisch_vorab.js';
import { TUERENREIN as R } from './tueren_rein.js';
export const TUEREN = (() => {
  const GELB = '#ffd24a',
    DUNKEL = '#1d1d1b',
    HALO = 'rgba(16,18,12,.6)',
    RUND = 13, // px: how large a sign is
    WEG = 23, // px from the wall to its middle
    NAME = { terrasse: 'Terrassentür', haustuer: 'Haustür', neben: 'Tür', tor: 'Tor' },
    SCHMAL = 0.9, // metres: a door that narrow is looked for a place on a wall, the 3D house says how wide it gets
    WOHNEN = /^(wohnhaus|mehrfamilienhaus|oeffentlich)$/,
    BILD = {
      terrasse: 'M5 21V4h14v17M12 4v17M2 21h20M9 12v2M15 12v2',
      haustuer: 'M3 11l9-7 9 7M6 9v12h12V9M10 21v-7h4v7',
      neben: 'M7 21V4h10v17M4 21h16M14 12v2',
      tor: 'M3 21V5h18v16M3 10h18M3 15h18M1 21h22',
    },
    STIL = `
.gp-tw{position:absolute;left:0;top:0;z-index:4;box-sizing:border-box;width:max-content;max-width:calc(100% - 16px);padding:10px;border-radius:12px;background:var(--paper,#eceee8);color:var(--ink,#23241f);
  box-shadow:0 1px 2px rgba(0,0,0,.25),0 8px 24px rgba(0,0,0,.28);font:400 13px/1.35 var(--f-body,"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif)}
.gp-tw p{display:flex;justify-content:space-between;align-items:baseline;gap:14px;margin:0 2px 8px}
.gp-tw b{font-weight:600}
.gp-tw small{color:var(--muted,#5d6158);font-size:12px}
.gp-tw div{display:flex;gap:6px}
.gp-tw div+div{margin-top:8px}
.gp-tw button{font:500 13px/1.2 inherit;font-family:inherit;color:inherit;cursor:pointer;border:1px solid var(--line,#cfd3c8);background:transparent}
.gp-tw button:hover{border-color:var(--muted,#5d6158)}
.gp-tw button:disabled{opacity:.4;cursor:default;border-color:var(--line,#cfd3c8)}
.gp-tw button:focus-visible,.gp-tuer button:focus-visible{outline:2px solid #2f6fb3;outline-offset:2px}
.gp-tw [data-tuer]{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:84px;padding:7px 8px 6px;border-radius:10px}
.gp-tw [aria-pressed=true]{border-color:var(--ink,#23241f);box-shadow:inset 0 0 0 1px var(--ink,#23241f)}
.gp-tw [data-tu]{flex:1;min-height:32px;padding:6px 12px;border-radius:999px}
.gp-tw [data-tu=ja]{border-color:#3f6b3a;background:#3f6b3a;color:#fff}
.gp-tw svg,.gp-tuer svg{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gp-tuer{display:grid;grid-template-columns:22px 1fr;gap:2px 10px;padding:10px 12px;border-radius:12px;background:var(--t,#e2e5dd)}
.gp-tuer svg{grid-row:1/3;margin-top:1px}
.gp-tuer b{font-weight:600}
.gp-tuer p{margin:0;font-size:12.5px;line-height:1.4}
.gp-tuer button{padding:0;border:0;background:none;text-decoration:underline;text-decoration-color:var(--line,#cfd3c8);text-underline-offset:3px;font-size:12.5px}
.gp-tuer button:hover{text-decoration-color:currentColor}`;
  const svg = art => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
      p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', BILD[art]);
    s.append(p);
    return s;
  };
  function el(tag, a, ...kinder) {
    const e = document.createElement(tag);
    for (const k in a) k === 'onclick' ? e.addEventListener('click', a[k]) : e.setAttribute(k, a[k]);
    e.append(...kinder.filter(Boolean));
    return e;
  }

  function baue(karte, o) {
    if (!document.getElementById('gp-tw-stil')) document.head.append(el('style', { id: 'gp-tw-stil' }, STIL));
    const pfade = Object.fromEntries(Object.entries(BILD).map(([k, d]) => [k, new Path2D(d)]));
    let S = new Map(), // id of a house → { d, W: its walls, L: its signs }
      wie = [], // what the signs were reckoned from
      uhr = 0,
      umfeld = null, // … and what the 3D house wants to know besides the house
      zug = null, // the sign in the hand: { id, i, v: where it has got to (versuch) }
      wahl = null, // what the choice is about: { id, i } a sign, { id, ort } a place on a wall
      blase = null, // … and its element
      ueber = null,
      aus = false;

    // ---------------- what the 3D house has ----------------
    // (its doors hang on the house, its neighbours, the ways that lead to it and the terrace; everything in the packet is replaced, never changed)
    function plane() {
      const p = o.paket(),
        U = p.umgebung || {},
        L = o.haeuser(),
        neu = [...L, U.haeuser, U.wege, ...p.bestand.filter(d => /^(haus|weg|flaeche)$/.test(d.typ))];
      if (aus || (neu.length === wie.length && neu.every((d, i) => d === wie[i]))) return;
      wie = neu;
      clearTimeout(uhr);
      umfeld = umfeldVon(p);
      const A = S,
        anders = L.filter(d => (A.get(d.id) || {}).d !== d);
      // the house in the hand at once, so that its doors go along with it; the others one after the other, a castle takes a while
      S = new Map(L.map(d => [d.id, (anders.length === 1 && d === anders[0] ? haus(d) : A.get(d.id)) || { d, W: [], L: [] }])); // prettier-ignore
      const N = new Map(),
        rest = L.filter(d => anders.length !== 1 || d !== anders[0]);
      const weiter = () => {
        const d = rest.shift();
        if (d) {
          N.set(d.id, haus(d));
          uhr = setTimeout(weiter, 0);
          return;
        }
        S = new Map([...S].map(([id, h]) => [id, N.get(id) || h]));
        if (wahl && !stelle(wahl)) zu();
        o.neu();
      };
      if (rest.length) uhr = setTimeout(weiter, 0);
    }
    function gemerkt(p) {
      umfeld = umfeldVon(p);
      const bestand = p.bestand.map(d => {
        const L = d.typ === 'haus' && VORAB.offen(d) ? R.gemerkt(d, haus(d).L) : [];
        return L.length ? { ...d, tueren: L } : d;
      });
      return { ...p, bestand };
    }
    const umfeldVon = p => ({ hoehe: GRUND.hoehe(p), land: BAULOOK.land(p.ort), paket: p, fein: false }),
      baut = d => BAUHAUS.netz(d, umfeld).daten.tueren,
      versuch = (h, i, neu) => R.versuch(h.d, h.W, h.L, i, neu, baut, umfeld.hoehe);
    function haus(d) {
      try {
        const W = R.waende(d, BAUHAUS.angebaut(d, umfeld));
        return { d, W, L: R.zeichen(d, W, baut(d), umfeld.hoehe) };
      } catch (e) {
        console.info('planer: no doors for this house:', String((e && e.message) || e));
        return { d, W: [], L: [] };
      }
    }
    // where a sign or a place is, as it is now
    const stelle = q => (q.ort ? S.has(q.id) && q.ort : ((S.get(q.id) || {}).L || [])[q.i]);

    // ---------------- drawing ----------------
    // a sign stands outside its wall, its tip on the door: { p: the door, c: its middle } in pixels
    function lege(L, s) {
      const p = L.auf(s.x, s.y),
        q = L.auf(s.x + s.n[0], s.y + s.n[1]),
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      return { p, u, c: [p[0] + u[0] * WEG, p[1] + u[1] * WEG] };
    }
    let liegt = []; // the signs as drawn: { id, i, s, p, u, c }
    function ordne(L) {
      liegt = [];
      for (const [id, { L: Z }] of S)
        Z.forEach((s, i) => {
          const da = zug && zug.v && zug.id === id && zug.i === i ? zug.v.s : s;
          liegt.push({ id, i, s: da, ...lege(L, da) });
        });
      // two doors side by side: their signs make room for each other
      for (const a of liegt)
        for (const b of liegt) {
          if (a === b) break;
          const d = [a.c[0] - b.c[0], a.c[1] - b.c[1]],
            l = Math.hypot(...d),
            z = (2 * RUND + 3 - l) / 2;
          if (z <= 0) continue;
          const r = l > 0.5 ? d.map(v => v / l) : [a.u[1], -a.u[0]];
          a.c = [a.c[0] + r[0] * z, a.c[1] + r[1] * z];
          b.c = [b.c[0] - r[0] * z, b.c[1] - r[1] * z];
        }
    }
    function oeffnung(g, L, s, farbe) {
      const h = s.breite / 2,
        r = [-s.n[1] * h, s.n[0] * h];
      g.beginPath();
      g.moveTo(...L.auf(s.x - r[0], s.y - r[1]));
      g.lineTo(...L.auf(s.x + r[0], s.y + r[1]));
      g.lineCap = 'butt';
      g.setLineDash([]);
      for (const [f, b] of [[HALO, 7], [farbe, 4]]) ((g.strokeStyle = f), (g.lineWidth = b), g.stroke()); // prettier-ignore
    }
    function koerper(g, { p, c }, farbe, hebt, gesetzt = true) {
      const a = Math.atan2(p[1] - c[1], p[0] - c[0]);
      g.beginPath();
      g.arc(c[0], c[1], RUND + (hebt ? 1.5 : 0), a + 0.5, a - 0.5 + 2 * Math.PI);
      g.lineTo(...p);
      g.closePath();
      g.fillStyle = farbe;
      g.shadowColor = 'rgba(0,0,0,.5)';
      g.shadowBlur = hebt ? 10 : 5;
      g.shadowOffsetY = 1;
      g.fill();
      g.shadowColor = 'transparent';
      g.shadowBlur = g.shadowOffsetY = 0;
      g.strokeStyle = DUNKEL;
      g.lineWidth = hebt ? 2 : 1.4;
      if (!gesetzt) {
        // (a guess is dashed, as everything uncertain is in this step)
        g.beginPath();
        g.arc(c[0], c[1], RUND - (hebt ? 1 : 2), 0, 7);
        g.setLineDash([3.4, 2.7]);
      }
      g.stroke();
      g.setLineDash([]);
    }
    function zeichne(g, L, q) {
      const { s, c } = q,
        gesetzt = s.nr >= 0,
        da = [ueber, wahl, zug].some(w => w && w.id === q.id && w.i === q.i);
      oeffnung(g, L, s, gesetzt ? GELB : '#fff');
      koerper(g, q, gesetzt ? GELB : '#fff', da, gesetzt);
      const m = gesetzt ? 16 : 14.4;
      g.save();
      g.translate(c[0] - m / 2, c[1] - m / 2);
      g.scale(m / 24, m / 24);
      g.lineWidth = 2.2;
      g.lineCap = g.lineJoin = 'round';
      g.stroke(pfade[s.art]);
      g.restore();
      if (gesetzt) return;
      // not sure: the same „?“ as on a tree
      const [x, y] = [c[0] + RUND * 0.85, c[1] - RUND * 0.85];
      g.beginPath();
      g.arc(x, y, 6.5, 0, 7);
      g.fillStyle = DUNKEL;
      g.fill();
      g.font = '700 10px "IBM Plex Sans", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.fillText('?', x, y + 0.6);
    }
    // a place on a wall where a click would set one, or where the choice asks for one
    function plus(g, L, ort) {
      const { p, u, c } = lege(L, ort);
      // (it keeps clear of the signs, they stay where they are)
      for (const q of liegt) {
        const z = 2 * RUND + 3 - Math.hypot(c[0] - q.c[0], c[1] - q.c[1]),
          s = (c[0] - q.c[0]) * u[1] - (c[1] - q.c[1]) * u[0] < 0 ? -1 : 1;
        if (z > 0) ((c[0] += s * u[1] * z), (c[1] -= s * u[0] * z));
      }
      oeffnung(g, L, { ...ort, breite: 1 }, GELB);
      koerper(g, { p, c }, '#fff', false);
      g.beginPath();
      g.moveTo(c[0] - 5, c[1]);
      g.lineTo(c[0] + 5, c[1]);
      g.moveTo(c[0], c[1] - 5);
      g.lineTo(c[0], c[1] + 5);
      g.lineWidth = 2;
      g.stroke();
      return { c, u };
    }
    function male(g, L) {
      ordne(L);
      g.globalAlpha = 0.8;
      const setzt = !wahl && !zug && ueber && ueber.ort && plus(g, L, ueber.ort);
      g.globalAlpha = 1;
      for (const q of liegt) zeichne(g, L, q);
      if (wahl && wahl.ort) plus(g, L, wahl.ort);
      const n = zug || (!wahl && ueber && ueber.i !== undefined && ueber),
        q = n && liegt.find(k => k.id === n.id && k.i === n.i);
      const name = ({ c, u }, text) => o.schild(g, c[0], c[1] + (u[1] > 0.5 ? 27 : -27), text, true);
      if (setzt) name(setzt, T('Tür setzen'));
      if (q) name(q, titel(q.s));
      if (blase) rueckeBlase(L);
    }
    const titel = s => (s.nr >= 0 ? T(NAME[s.art]) : T('{was}, geschätzt', { was: T(NAME[s.art]) }));

    // ---------------- where the pointer is ----------------
    function bei(px, tol = 3) {
      let n = null,
        m = RUND + tol;
      for (const q of liegt) {
        const d = Math.min(Math.hypot(px[0] - q.c[0], px[1] - q.c[1]), Math.hypot(px[0] - q.p[0], px[1] - q.p[1]) + 5);
        if (d <= m) ((m = d), (n = { id: q.id, i: q.i }));
      }
      return n;
    }
    function wand(p, tol) {
      let n = null;
      for (const [id, { d, W }] of S) {
        if (!o.fragbar(d)) continue;
        const s = R.stelle(W, p, SCHMAL);
        if (s && s.fern <= tol && (!n || s.fern < n.ort.fern)) n = { id, ort: s };
      }
      return n;
    }
    const gleich = (a, b) => a === b || (a && b && a.id === b.id && a.i === b.i && (!a.ort || !b.ort || (a.ort.x === b.ort.x && a.ort.y === b.ort.y))); // prettier-ignore
    function schwebe(q) {
      if (gleich(ueber, q)) return false;
      ueber = q;
      return true;
    }

    // ---------------- a drag ----------------
    function fasse(q) {
      zu();
      zug = { ...q, v: null };
    }
    // (where the 3D house has no room for it, it stays at the last place that had)
    function zieh(p) {
      const h = zug && S.get(zug.id),
        ort = h && h.L[zug.i] && R.stelle(h.W, p, SCHMAL),
        v = ort && versuch(h, zug.i, { x: ort.x, y: ort.y });
      if (v) zug.v = v;
    }
    function los(vergiss) {
      const { id, v } = zug || {};
      zug = null;
      if (v && !vergiss) setze(id, v.tueren);
    }
    function setze(id, tueren) {
      zu();
      ueber = null;
      o.setze(id, tueren);
    }

    // ---------------- the small choice ----------------
    function zu() {
      if (!blase) return false;
      blase.remove();
      blase = wahl = null;
      return true;
    }
    // what can be done with it: { arten: { kind: what comes of it, null: no room }, ja, weg: the lists after „Stimmt“ and „Entfernen“, null: not offered }
    function moeglich(q) {
      const h = S.get(q.id),
        s = stelle(q),
        gross = o.fragbar(h.d),
        i = q.ort ? -1 : q.i;
      return {
        arten: gross ? Object.fromEntries(R.arten(h.d).map(art => [art, art === s.art ? {} : versuch(h, i, { x: s.x, y: s.y, art })])) : {}, // prettier-ignore
        ja: i >= 0 && s.nr < 0 ? R.dort(h.d, h.L, i) : null,
        // (a shed without a door is none)
        weg: i >= 0 && (gross || h.L.length > 1) ? R.ohne(h.d, h.L, i) : null,
      };
    }
    function frage(q) {
      zu();
      const s = stelle(q);
      if (!s) return;
      wahl = { ...q, kann: moeglich(q) };
      ueber = null;
      const { arten, ja, weg } = wahl.kann,
        neu = !!q.ort,
        platz = Object.values(arten).some(Boolean);
      if (!neu && !platz && !ja && !weg) return ((wahl = null), o.neu()); // (the door of a shed, set already: it can only be pulled)
      const
        kopf = neu ? T(platz ? 'Welche Tür ist hier?' : 'Hier ist kein Platz für eine Tür.') : T(NAME[s.art]),
        // (a kind that has no room there cannot be chosen; the one it is, is pressed)
        knopf = ([art, v]) =>
          el('button', { type: 'button', 'data-tuer': art, 'aria-pressed': String(s.art === art), ...(v ? {} : { disabled: '' }), onclick: () => (s.art === art ? (zu(), o.neu()) : setze(q.id, v.tueren)) }, svg(art), T(art === 'neben' ? 'Weitere Tür' : NAME[art])), // prettier-ignore
        tu = (was, wort, L) => L && el('button', { type: 'button', 'data-tu': was, onclick: () => setze(q.id, L) }, T(wort)); // prettier-ignore
      blase = el(
        'div',
        { class: 'gp-tw', role: 'group', 'aria-label': kopf },
        el('p', {}, el('b', {}, kopf), ja && el('small', {}, T('geschätzt'))),
        platz && el('div', {}, ...Object.entries(arten).map(knopf)),
        (ja || weg) && el('div', {}, tu('ja', 'Stimmt', ja), tu('weg', 'Entfernen', weg))
      );
      karte.el.append(blase);
      o.neu();
    }
    // beside its sign: away from the house if there is room, else to one side of it, at last wherever the map ends
    function rueckeBlase(L) {
      const s = stelle(wahl);
      if (!s) return;
      const { u, c } = lege(L, s),
        [w, h] = [blase.offsetWidth, blase.offsetHeight],
        [B, H] = [karte.el.clientWidth, karte.el.clientHeight],
        rein = (v, max) => Math.round(Math.max(8, Math.min(max, v))),
        an = r => {
          const l = RUND + 9 + Math.abs(r[0]) * (w / 2) + Math.abs(r[1]) * (h / 2),
            [x, y] = [c[0] + r[0] * l - w / 2, c[1] + r[1] * l - h / 2],
            o = [rein(x, B - w - 8), rein(y, H - h - 8)];
          return {
            o,
            da:
              Math.hypot(Math.max(0, o[0] - c[0], c[0] - o[0] - w), Math.max(0, o[1] - c[1], c[1] - o[1] - h)) >=
              RUND + 4,
          }; // (the sign stays in sight)
        },
        [x, y] = ([u, [1, 0], [-1, 0], [-u[0], -u[1]]].map(an).find(q => q.da) || an(u)).o;
      blase.style.transform = `translate(${x}px,${y}px)`;
    }
    function taste(e) {
      if (!wahl) return false;
      const { id, kann } = wahl;
      if (e.key === 'Escape') (zu(), o.neu());
      else if (e.key === 'Enter' && kann.ja) setze(id, kann.ja);
      else if (/^(Delete|Backspace)$/.test(e.key) && kann.weg) setze(id, kann.weg);
      else return /^(Enter|Delete|Backspace)$/.test(e.key);
      return true;
    }

    // ---------------- the panel ----------------
    // who has not said yet where one goes into the garden is asked for it, for the largest house
    function tafel() {
      const h = S.values().next().value;
      if (!h || !o.fragbar(h.d) || !WOHNEN.test(BAULOOK.art(h.d)) || (h.d.tueren || []).some(t => t.art === 'terrasse')) return null; // prettier-ignore
      const i = h.L.findIndex(s => s.art === 'terrasse'),
        rat = i < 0 ? 'Klick im Bild auf die Wand mit der Terrassentür.' : 'Zieh die Terrassentür an die richtige Stelle.',
        ja = i >= 0 && el('button', { type: 'button', 'data-tu': 'tuerja', onclick: () => setze(h.d.id, R.dort(h.d, h.L, i)) }, T('Sie stimmt schon.')); // prettier-ignore
      return el('section', { class: 'gp-tuer' }, svg('terrasse'), el('b', {}, T('Wo gehst du in den Garten?')), el('p', {}, T(rat), ja && ' ', ja)); // prettier-ignore
    }
    return {
      male,
      plane,
      bei,
      wand,
      schwebe,
      fasse,
      zieh,
      los,
      frage,
      zu,
      taste,
      tafel,
      hat: id => !!(S.get(id) || { L: [] }).L.length,
      gemerkt,
      get offen() {
        return !!wahl;
      },
      zustand: () => ({ zeichen: liegt.map(q => ({ id: q.id, art: q.s.art, nr: q.s.nr, x: q.s.x, y: q.s.y, px: q.c, wand: q.p })), wahl: wahl && { id: wahl.id, i: wahl.i, ort: wahl.ort }, zug: zug && zug.id }), // prettier-ignore
      weg() {
        aus = true;
        clearTimeout(uhr);
        zu();
      },
    };
  }
  return { baue, NAME };
})();

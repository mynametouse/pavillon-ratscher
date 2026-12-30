// ===================== v25-werkstatt (23.12.2026): the workshop set up in the garden mode (GGWERK) =====================
// Falko, 23.12.2026: „Bisher ist sie sehr unflexibel, ich kann hier nichts weiter einstellen. Auch die Blockbandsäge hat immer die gleiche Größe … die würde
// ich gern individuell einstellen können, so wie alle anderen Geräte.“
// The workshop of today chosen („Einrichten“) lists what stands in it; a tap on a machine – in the list, in the plan, in the Vogelblick – chooses it: it is
// dragged, turned and put away like the table and the benches of today (gg/gg_bestand.js). Here is what is particular to it:
//   its size        the rails of the band mill (with the longest log they take, „Kürzer“ goes to 4 m), what it stands on
//   the floor       while something of the workshop is chosen, the room a person needs before it and the room of the wood lie on the floor, red where
//                   something stands in it – with one plain sentence; the way of the wood as a thin line
//   the roof        its sheets are off while the workshop or something in it is chosen in the plan or the Vogelblick, so that one sees in
//   GGWERK.key(sel)    the key of WPLATZ of what is chosen, or null        GGWERK.dach   the sheets are off now        GGWERK.boden   the group on the floor
//   GGWERK.oeffne(k)   the garden mode with the workshop chosen, or with one of its machines ('saege', 'kreissaege', 'schleifer' …)
import * as THREE from 'three';
import { scene, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { HEUTE } from '../garden/heute_reg.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
import { WPREIN } from '../werk/platz_rein.js';
import { WSTUECK } from '../werk/platz_stueck.js';
import { WPLATZ } from '../werk/platz.js';
export const GGWERK = (() => {
  let GGr = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    de = v => String(WPREIN.r2(v)).replace('.', ',');
  const VON_OBEN = () => P.mode === 'top' || P.mode === 'orbit';
  // ---------------- what is chosen ----------------
  const stueck = s => (s && s.art === 'heute' && /^ws-/.test(s.id) && WSTUECK.da() ? 'h:' + s.id : null);
  function geplant(s) {
    const it = s && s.art === 'bau' && GBAU.state.items.find(q => q.id === s.id),
      T = it && GBKAT.typ(it.typ);
    return T && T.masch ? 'g:' + it.id : null;
  }
  const key = s => stueck(s) || geplant(s);
  const imBau = s => !!s && s.art === 'bestand' && s.id === 'werkstatt' && WSTUECK.da();
  // … or a workshop planned in the draft
  const neuBau = s => {
    const it = s && s.art === 'bau' && GBAU.state.items.find(q => q.id === s.id);
    return !!it && WPLATZ.istBau(it);
  };
  // ---------------- the size of a machine of today ----------------
  const WORT = { kloetze: 'Klötze', fuesse: 'Stahlfüße', fahrgestell: 'Fahrgestell' };
  const kn = (attr, icon, text, title) =>
    `<button type="button" class="gg-btn sm" ${attr} title="${esc(title)}">${icon ? GGr.ic(icon, 14) : ''}${esc(text)}</button>`;
  const warnung = k => {
    const w = WPLATZ.pruefe(k)[0];
    return w ? `<p class="gg-note warn">${GGr.ic('warn', 14)}<span>${esc(w.text)}</span></p>` : '';
  };
  function html(s) {
    const k = key(s);
    if (!k || !GGr) return '';
    const warn = warnung(k);
    if (k.startsWith('g:')) return warn;
    const H = HEUTE.get(s.id),
      c = GBBEST.aend(k),
      o = H.S.o,
      W = H.wahl || {};
    if (GBBEST.weg(k)) return '';
    let h = '';
    for (const [name, w] of Object.entries(W)) {
      if (w.einheit) {
        const i = w.werte.indexOf(o[name]);
        h += `<div class="gb-row gg-best-gr"><label>${esc(w.name)}</label><div class="gb-chips"><button type="button" data-gw="${name}-" aria-label="kürzer" title="Kürzer"${i <= 0 ? ' disabled' : ''}>−</button><span class="gb-az"><b>${de(o[name])} ${w.einheit}</b></span><button type="button" data-gw="${name}+" aria-label="länger" title="Länger"${i >= w.werte.length - 1 ? ' disabled' : ''}>+</button></div></div>`;
        if (o.bau === 'klein' && name === 'l')
          h += `<p class="gg-fein">Für Blöcke und Stämme bis ${de(o.durch)} cm. Für den Block reicht ein Stück Schiene.</p>`;
        else if (H.typ === 'ws-blockbandsaege' && name === 'l')
          h += `<p class="gg-fein">Nimmt Stämme bis ${de(WPREIN.SAEGE.stamm(o.l))} m.${o.l > 4 ? ' <button type="button" class="gg-btn sm" data-gw="kurz" title="Schienen von 4 m – für Stämme bis 2,8 m">Kürzer: 4 m</button>' : ''}</p>`;
      } else
        h += `<div class="gb-row"><label>${esc(w.name)}</label><div class="gb-chips">${w.werte
          .map(
            v =>
              `<button type="button" data-gw-o="${name}:${v}" aria-pressed="${o[name] === v ? 'true' : 'false'}">${esc(WORT[v] || (w.namen && w.namen[v]) || String(v))}</button>`
          )
          .join('')}</div></div>`;
    }
    if (h) h = '<h4>Größe</h4>' + h;
    // (v29: here one can watch it at work – gg/gg_fertigung_block.js plays at this very machine)
    if (o.bau === 'klein' && window.GGFERTIGUNG)
      h =
        `<div class="gg-akt">${kn('data-gw="block"', '', 'Vom Block zum Brett', 'Zusehen, wie hier der verleimte Block zu Rohlingen wird')}</div>` +
        h;
    if (c && c.o)
      h += `<div class="gg-akt">${kn('data-gw="gross0"', 'undo', 'Größe wie heute', 'So, wie sie heute dasteht')}</div>`;
    h += tauschHtml(k, s.id);
    return h + warn;
  }
  // „Andere Ausführung“: what the library has for the same step of the work, set in its place – with its own sizes to choose
  const STATT = {
    'ws-kreissaege': ['ws-tischkreissaege', 'ws-formatsaege', 'ws-bandsaege', 'ws-kappsaege'],
    'ws-schleifer': ['ws-trommelschleifer', 'ws-breitband', 'ws-kantenschleifer'],
    'ws-bank-hinten': ['ws-leimtisch', 'ws-hobelbank', 'ws-presse', 'ws-packtisch'],
    'ws-bank-west': ['ws-hobelbank', 'ws-bohrmaschine', 'ws-packtisch'],
    'ws-bank-weiss': ['ws-hobelbank', 'ws-leimtisch', 'ws-packtisch'],
    'ws-bank-anbau': ['ws-hobelbank', 'ws-packtisch', 'ws-trockenregal'],
    'ws-tisch': ['ws-hobelbank', 'ws-packtisch'],
    'ws-schubladen': ['ws-trockenregal', 'ws-kompressor', 'ws-absaugung'],
    'ws-holz': ['ws-kragarm', 'ws-plattenwagen', 'ws-trockenregal'],
  };
  let TAUSCH = null; // the piece whose list is open
  function tauschHtml(k, id) {
    const L = (STATT[id] || []).filter(t => GBKAT.typ(t) && WPLATZ.masch(t));
    if (!L.length) return '';
    const auf = TAUSCH === k;
    return (
      `<div class="gg-akt"><button type="button" class="gg-btn sm${auf ? ' on' : ''}" data-gw="tausch" aria-pressed="${auf ? 'true' : 'false'}" title="Eine Maschine aus der Bibliothek an ihre Stelle – mit eigenen Größen">${GGr.ic('copy', 14)}Andere Ausführung …</button></div>` +
      (auf
        ? `<div class="gb-chips gg-werk-liste">${L.map(t => `<button type="button" data-gw-typ="${t}">${esc(GBKAT.typ(t).name)}</button>`).join('')}</div>`
        : '')
    );
  }
  function groesse(k, o) {
    const H = HEUTE.get(k.slice(2)),
      c = GBBEST.aend(k),
      // (another kind of band mill comes with its own measures)
      neu = Object.assign(
        {},
        o.bau && o.bau !== H.S.o.bau ? Object.assign({}, WPREIN.SAEGE[o.bau === 'klein' ? 'KLEIN' : 'HEUTE']) : H.S.o,
        o
      );
    // the end where the head is parked stays where it is, a bench keeps its back at the wall
    const n =
      'l' in neu
        ? WSTUECK.kopfFest(k, neu, c)
        : 'd' in neu
          ? WSTUECK.rueckenFest(k, neu, c)
          : Object.assign({ dx: 0, dy: 0, da: 0, weg: false }, c, { o: neu });
    return GBAU.bestand(k, n);
  }
  function klick(t, s) {
    const k = stueck(s),
      b = t.closest('[data-gw],[data-gw-o],[data-gw-typ]');
    if (!k || !b) return;
    if (b.dataset.gwTyp) {
      TAUSCH = null;
      const alt = GBBEST.name(k),
        neu = WPLATZ.tausche(k, b.dataset.gwTyp);
      if (!neu) return;
      waehle(neu);
      const name = GBKAT.typ(b.dataset.gwTyp).name;
      toast(
        `${name === alt ? 'Hier steht jetzt eine Maschine aus der Bibliothek' : `Hier steht jetzt: ${name}`}. Größe und Ausstattung sind rechts zu wählen.`,
        3600
      );
      return;
    }
    if (b.dataset.gw === 'block') return void window.GGFERTIGUNG.block();
    if (b.dataset.gw === 'tausch') {
      TAUSCH = TAUSCH === k ? null : k;
      return void GGr.neu();
    }
    const H = HEUTE.get(s.id),
      o = H.S.o,
      a = b.dataset.gw;
    if (b.dataset.gwO) {
      const [n, v] = b.dataset.gwO.split(':');
      groesse(k, { [n]: v });
    } else if (a === 'kurz')
      groesse(k, { l: 4 }) && toast('Schienen jetzt 4 m – Stämme bis 2,8 m passen darauf.', 2600);
    else if (a === 'gross0') groesse(k, H.o0);
    else if (/^\w+[+-]$/.test(a)) {
      const n = a.slice(0, -1),
        W = H.wahl[n].werte,
        i = W.indexOf(o[n]) + (a.endsWith('+') ? 1 : -1);
      if (W[i] !== undefined) groesse(k, { [n]: W[i] });
    }
    GGr.neu();
  }
  // ---------------- the workshop chosen: what stands in it, its building made anew ----------------
  function bauHtml(s) {
    const neu = neuBau(s);
    if (!GGr || !(neu || imBau(s))) return '';
    const L = WPLATZ.liste();
    if (!L.length) return '';
    const best = GBAU.state.best || {},
      weg = !!(best.werkstatt && best.werkstatt.weg),
      anders = weg || Object.keys(best).some(k => k.startsWith('h:ws-')),
      W = WPLATZ.pruefe().slice(0, 1);
    let h =
      '<h4>Einrichten</h4><p class="gg-note">' +
      GGr.ic('werk', 14) +
      (window.GGFINGER && window.GGFINGER.an()
        ? '<span>Ein Stück wählen, dann ziehen.</span>'
        : '<span>Ein Stück wählen, dann ziehen; R dreht, Pfeiltasten schieben 10 cm.</span>') +
      '</p><div class="gb-chips gg-werk-liste">' +
      L.map(
        E =>
          `<button type="button" data-gw-st="${esc(E.key)}"${E.weg ? ' class="weg" title="weggestellt – wählen, um es zurückzuholen"' : ''}>${esc(E.name)}</button>`
      ).join('') +
      '</div>' +
      (W.length ? `<p class="gg-note warn">${GGr.ic('warn', 14)}<span>${esc(W[0].text)}</span></p>` : '') +
      stromHtml() +
      '<div class="gg-akt">' +
      kn(
        'data-gw="gut"',
        'check',
        'Gute Aufstellung',
        'Bänke an die Wände, Maschinen in der Reihenfolge der Arbeit: Lager, Zuschnitt, Leimen, Hobeln, Schleifen, Ölen'
      );
    if (anders)
      h += kn(
        'data-gw="heute"',
        'undo',
        'Alles wie heute',
        'Unterstand, Maschinen und Bänke stehen wieder, wie sie heute stehen'
      );
    h += '</div>';
    if (!neu && !weg)
      h +=
        '<h4>Umbauen</h4><p class="gg-fein">Länge, Tiefe, Höhe, Dach und jede Wand frei wählen. Die Maschinen bleiben stehen.</p><div class="gg-akt">' +
        kn(
          'data-gw="umbau"',
          'haus',
          'Unterstand umbauen',
          'Der Unterstand wird ein Bauwerk des Entwurfs, in den Maßen von heute – dann an den Seiten ziehen oder Maße wählen'
        ) +
        kn(
          'data-gw="halle"',
          'haus',
          'Neue Halle',
          'Eine geschlossene Werkstatt, 8 × 5 m, mit Schiebetor und Fenstern an seiner Stelle – jedes Maß lässt sich danach ändern'
        ) +
        '</div>';
    return h;
  }
  // what the generator carries, what needs three phases, whether the extraction draws enough – one line folded together
  function stromHtml() {
    const S = WPLATZ.strom().saetze;
    return S.length ? `<p class="gg-fein">${S.map(esc).join(' ')}</p>` : '';
  }
  function bauKlick(t) {
    const b = t.closest('[data-gw-st],[data-gw]');
    if (!b) return;
    if (b.dataset.gwSt) return void waehle(b.dataset.gwSt);
    const a = b.dataset.gw;
    if (a === 'heute') wieHeute();
    else if (a === 'gut')
      WPLATZ.gute().then(L => {
        if (!L) return; // v26-haerte: stopped
        toast(
          L.length
            ? `${L.length === 1 ? 'Ein Stück steht' : L.length + ' Stücke stehen'} jetzt anders – in der Reihenfolge der Arbeit. „Rückgängig“ stellt alles zurück.`
            : 'Besser geht es hier nicht: Alles steht schon gut.',
          3600
        );
        GGr.neu();
      });
    else if (a === 'umbau') umbauen(false);
    else if (a === 'halle') umbauen(true);
    GGr.neu();
  }
  // today's lean-to becomes a building of the draft: its two bays in their measures, or a closed hall in their place – one step of „Rückgängig“
  function umbauen(halle) {
    const H = WPLATZ.heuteBau();
    if (!H) return 0;
    let ids = [];
    const tu = () => {
      GBAU.bestand('werkstatt', Object.assign({ dx: 0, dy: 0, da: 0 }, GBBEST.aend('werkstatt'), { weg: true }));
      ids = GBAU.mehrere(add => {
        const setz = (u, v, o) => {
          const p = WPREIN.welt(H, u, v);
          add({
            typ: 'werkschuppen',
            x: Math.round(p[0] * 1e4) / 1e4,
            y: Math.round(p[1] * 1e4) / 1e4,
            az: H.az,
            o: GBBUDGET.solide('werkschuppen', o), // (as from the library: braces, rafters that carry the snow)
          });
        };
        // (its back wall stays where it is, the hall reaches further to the front)
        if (halle) setz(0, -H.d / 2 + 2.5, { w: 8, d: 5, h: 2.4, zu: 'rund', licht: 'halb', boden: 'beton' });
        else {
          setz(-0.9, 0, { w: 5, d: 2.6, h: 2, ueb: 0.3 });
          setz(2.5, 0, {
            w: 1.8,
            d: 2.6,
            h: 1.9,
            neig: 8,
            ueb: 0.3,
            licht: 'ganz',
            zu: 'einzeln',
            sh: 'platten',
            sl: 'offen',
          });
        }
      });
    };
    if (GGr && GGr.on && GGr.verlauf) GGr.verlauf.gruppe(halle ? 'Neue Werkstatthalle' : 'Unterstand umbauen', tu);
    else tu();
    if (ids[0] && GGr) GGr.waehle('bau', ids[0]);
    if (ids[0])
      toast(
        halle
          ? 'Halle gesetzt. Säge und Aggregat stehen noch wie heute: „Gute Aufstellung“ ordnet alles um das neue Gebäude.'
          : 'Der Unterstand ist jetzt ein Bauwerk des Entwurfs: an den Seiten ziehen oder rechts Maße, Dach und Wände wählen.',
        5200
      );
    return ids[0] || 0;
  }
  const waehle = k => GGr && (k.startsWith('h:') ? GGr.waehle('heute', k.slice(2)) : GGr.waehle('bau', +k.slice(2)));
  // from the workshop itself (werk/werkui.js: its book, the window of a machine): the garden mode with the workshop chosen, or one of its machines
  function oeffne(k) {
    if (!WSTUECK.da()) return false;
    if (!GBAU.on) KERN.scenario('gartenbau').run();
    if (!GGr || !GGr.on) return false;
    const S = k ? WSTUECK.von('h:ws-' + k) : null,
      G = WPLATZ.gebaeude(),
      // (a machine the draft has replaced: the one that stands there now)
      neu = S && S.weg && S.ersId;
    if (neu) waehle('g:' + neu);
    else if (S && !S.weg) waehle('h:ws-' + k);
    else if (G && G.key.startsWith('g:')) waehle(G.key);
    else GGr.waehle('bestand', 'werkstatt');
    GGr.ansicht('vogel');
    return true;
  }
  function wieHeute() {
    const L = {};
    for (const k of Object.keys(GBAU.state.best || {})) if (k.startsWith('h:ws-') || k === 'werkstatt') L[k] = null;
    const neu = GBAU.state.items.filter(WPLATZ.istBau).map(it => it.id),
      tu = () => {
        for (const id of neu) GBAU.remove(id);
        if (Object.keys(L).length) GBAU.bestand(L);
        // a machine of the library that stood in the place of one of today's goes too
        for (const w of WPREIN.eng(WPLATZ.liste()))
          if (w.was === 'koerper' && w.key.startsWith('g:') && w.mit.startsWith('h:')) GBAU.remove(+w.key.slice(2));
      };
    if (!neu.length && !Object.keys(L).length) return false;
    if (GGr && GGr.on && GGr.verlauf) GGr.verlauf.gruppe('Werkstatt wie heute', tu);
    else tu();
    return true;
  }
  // ---------------- the floor: room that has to stay free, the way of the wood ----------------
  const F = { g: new THREE.Group(), sig: '', mats: null };
  F.g.name = 'werk:boden';
  F.g.visible = false;
  scene.add(F.g);
  const mats = () =>
    F.mats ||
    (F.mats = Object.fromEntries(
      Object.entries({
        person: [0x4b9a68, 0.3],
        ein: [0xd8a23a, 0.24],
        aus: [0xd8a23a, 0.24],
        tuer: [0x4b9a68, 0.2],
        eng: [0xc9342a, 0.42],
        weg: [0x8a4f16, 0.85],
      }).map(([k, [c, a]]) => [
        k,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: a,
          depthWrite: false,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -8,
        }),
      ])
    ));
  const hoehe = (x, y) => (KERN.ground ? KERN.ground(x, y) || 0 : 0);
  // flat outlines of one kind in one net
  function netz(L, m, dz) {
    const p = [];
    for (const A of L)
      for (let i = 1; i < A.length - 1; i++)
        for (const q of [A[0], A[i], A[i + 1]]) {
          const v = V(q[0], q[1], hoehe(q[0], q[1]) + dz);
          p.push(v.x, v.y, v.z);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const me = new THREE.Mesh(g, m);
    me.renderOrder = 4;
    me.raycast = () => {}; // (nobody clicks on it)
    return me;
  }
  // a line of its own width on the ground, an arrow head at its end
  function strich(W, b = 0.025) {
    const out = [];
    for (let i = 1; i < W.length; i++) {
      const [a, c] = [W[i - 1], W[i]],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l < 0.02) continue;
      const n = [(-(c[1] - a[1]) / l) * b, ((c[0] - a[0]) / l) * b];
      out.push([
        [a[0] + n[0], a[1] + n[1]],
        [c[0] + n[0], c[1] + n[1]],
        [c[0] - n[0], c[1] - n[1]],
        [a[0] - n[0], a[1] - n[1]],
      ]);
      if (i === W.length - 1) {
        const d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
        out.push([
          [c[0] + d[0] * 0.16, c[1] + d[1] * 0.16],
          [c[0] + n[0] * 4, c[1] + n[1] * 4],
          [c[0] - n[0] * 4, c[1] - n[1] * 4],
        ]);
      }
    }
    return out;
  }
  function zeichne() {
    const s = GGr && GGr.on && VON_OBEN() ? GGr.sel : null,
      k = key(s),
      ganz = imBau(s) || neuBau(s);
    if (!k && !ganz) {
      if (F.g.visible) {
        F.g.visible = false;
        F.sig = '';
        markDirty();
      }
      return;
    }
    const L = WPLATZ.liste(),
      sig =
        (k || '*') +
        L.map(E => [E.key, E.x.toFixed(2), E.y.toFixed(2), E.az.toFixed(1), E.w, E.d, +E.weg].join(' ')).join('|');
    if (F.g.visible && F.sig === sig) return;
    F.sig = sig;
    for (const me of F.g.children.slice()) {
      F.g.remove(me);
      me.geometry.dispose();
    }
    const eng = WPLATZ.pruefe(null, L),
      M = mats(),
      T = { person: [], ein: [], aus: [], tuer: [], eng: [], weg: [] };
    for (const E of L) {
      if (E.weg || (k && E.key !== k)) continue;
      const zu = new Set(eng.filter(w => w.key === E.key).map(w => w.was));
      E.frei.forEach((A, i) => {
        const art = E.freiR[i].art;
        // (the whole workshop chosen: only what is too narrow, and the ways of the wood)
        if (ganz && !(zu.has(art) && art === 'person')) return;
        T[zu.has(art) ? 'eng' : art].push(A);
      });
      if (zu.has('koerper')) T.eng.push(WPREIN.koerper(E));
      if (E.holz && E.rang !== 'neben') T.weg.push(...strich(E.holz));
    }
    for (const [art, A] of Object.entries(T)) if (A.length) F.g.add(netz(A, M[art], art === 'weg' ? 0.034 : 0.028));
    F.g.visible = true;
    markDirty();
  }
  // … and of a planned workshop: everything of its roof above the beams. Whoever looks in says so (wer → the ids of the buildings to open: here while one
  // furnishes, gg/gg_fertigung_platz.js while its sheet is open); a building is closed when nobody wants it open
  // (v44-werk: waende – its boards and windows as well, posts and rails stay: so one sees who works in it, from every side)
  const AUF = new Map(),
    OHNE = new Map();
  let NEUD = '',
    ALT = false; // while today's lean-to is furnished from above
  // (V49: 'alt' among the ids: today's lean-to as well. The small workshop has no hall: from above one saw its roof)
  const altDach = () => WSTUECK.dach(ALT || [...AUF.values()].some(ids => ids.includes('alt')));
  function oeffneDach(wer, ids, waende = false) {
    const L = window.GB3D && window.GB3D.LIVE;
    AUF.set(wer, ids);
    OHNE.set(wer, waende ? ids : []);
    altDach();
    if (!L) return;
    const alle = new Set([...AUF.values()].flat()),
      wand = new Set([...OHNE.values()].flat()),
      sig = [...alle].map(id => id + ':' + (L.get(id) ? L.get(id).group.id : '') + (wand.has(id) ? 'w' : '')).join();
    if (sig === NEUD) return;
    NEUD = sig;
    for (const e of L.values())
      if (e.it.typ === 'werkschuppen')
        for (const me of e.group.children)
          if (me.isMesh && (me.userData.dachhaut || me.userData.wandhaut)) {
            // (not drawn – gbau/gb_buendel.js looks at `visible` –, and no ray meets it: one clicks the machine under it)
            me.visible = !(me.userData.dachhaut ? alle : wand).has(e.it.id);
            me.layers.mask = me.visible ? 1 : 0;
          }
    markDirty(true);
  }
  const neuDach = ab => oeffneDach('einrichten', ab ? GBAU.state.items.filter(WPLATZ.istBau).map(it => it.id) : []);
  function nach() {
    const s = GGr && GGr.on ? GGr.sel : null;
    // (one looks in from above: no sheets, no boards, no tarpaulins)
    const offen = VON_OBEN() && (imBau(s) || neuBau(s) || !!key(s));
    ALT = offen;
    altDach();
    neuDach(offen);
    zeichne();
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GGr = GG;
    GG.eigenschaften.teil({ id: 'werk-groesse', order: 10.5, fuer: s => !!key(s), html, klick });
    GG.eigenschaften.teil({ id: 'werk-einrichten', order: 10.5, fuer: imBau, html: bauHtml, klick: bauKlick });
    // (a planned workshop: under its own measures)
    GG.eigenschaften.teil({ id: 'werk-einrichten-neu', order: 12.5, fuer: neuBau, html: bauHtml, klick: bauKlick });
  });
  for (const e of ['gg:auswahl', 'gg:modus', 'gbau:modus', 'gbau:ansicht', 'gg:flug', 'werk:platz', 'phase'])
    KERN.on(e, () => setTimeout(nach, 0));
  // a drag on its way moves the marks along
  KERN.tick(() => {
    if (GGr && GGr.on && F.g.visible && window.GGBEST && GGBEST.zieht) zeichne();
  });
  return {
    key,
    stueck,
    waehle,
    wieHeute,
    umbauen,
    groesse,
    oeffne,
    oeffneDach,
    nach,
    boden: F.g,
    get dach() {
      return WSTUECK.dachAb();
    },
  };
})();
window.GGWERK = GGWERK;

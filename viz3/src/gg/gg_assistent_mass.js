// ===================== echt-bauen assistent: „Stimmen diese Maße?“ in the workplace (GGASSIMASS) =====================
// The list of what is only assumed at the house and decides a planned building (gbau/gb_assistent_mass.js, pure): shown by the assistant
// after setting it down (gg/gg_assistent.js) and from the properties of everything built on to a house of today. A number put in holds at
// once for everything at that wall: the wall is bent to it (a hook in gbau/gb_passung.js), the buildings fit themselves anew, and one or
// two sentences say what changed. One step of „Rückgängig“. Kept in this browser: pav-gassi-v1. The open ones as a sheet to print.
//   GGASSIMASS.liste(id)             the measures of the planned thing id · .setze(id, mass, { k: metres | null })
//   GGASSIMASS.html(id) / .klick(t, id) / .titel(id)   the panel's part · .zettel() the sheet of all open measures · .vergiss() all forgotten
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBPASSUNG } from '../gbau/gb_passung.js';
import { GBASSI } from '../gbau/gb_assistent.js';
import { GBASSIBILD as BILD } from '../gbau/gb_assistent_bild.js';
import { GBASSIMASS as M } from '../gbau/gb_assistent_mass.js';
export const GGASSIMASS = (() => {
  const KS = SAVE.key('pav-gassi-v1', {
    owner: 'Assistent: am Haus gemessene Maße',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && typeof v === 'object' && v.v === 1 && !!v.w && typeof v.w === 'object'),
  });
  // (before the plan is read: what is built on to a house takes its place on the measured walls from the start)
  try {
    M.lade(SAVE.get(KS));
  } catch (e) {
    M.lade(null);
  }
  const U = { id: 0, auf: '', satz: '', ton: 'ok' };
  let G = null;
  const ding = id => GBAU.state.items.find(q => q.id === id) || null;
  // the wall a thing stands at: { id: 'bungalow:0', W: the wall as the model has it, s: the thing's middle along it, name, haus } | null
  function wandVon(id) {
    const it = ding(id),
      B = it && GBAU.built(it),
      an = B && B.facts.anbau && B.facts.anbau.an;
    if (!an || String(an).startsWith('p:')) return null;
    const h = GBPASSUNG.haeuser(GBAU.state.items, id, GBAU.built).find(q => q.key === an);
    if (!h || !h.W.length) return null;
    // the wall whose outward direction is the thing's front and on whose line its back stands
    const a = (it.az * Math.PI) / 180,
      v = [-Math.cos(a), Math.sin(a)],
      f = (B.facts.anbau.fuge || 0) + B.o.d / 2;
    let best = null;
    h.W.forEach((W, i) => {
      if (W.n[0] * v[0] + W.n[1] * v[1] < 0.98) return;
      const x = it.x - W.a[0],
        y = it.y - W.a[1],
        L = Math.hypot(W.b[0] - W.a[0], W.b[1] - W.a[1]),
        s = (x * (W.b[0] - W.a[0]) + y * (W.b[1] - W.a[1])) / L,
        t = Math.abs(x * W.n[0] + y * W.n[1] - f) + Math.max(0, -s, s - L);
      if (!best || t < best.t) best = { t, i, W, s, L };
    });
    if (!best || best.t > 1.2) return null;
    const w = (GBPASSUNG.modellwand && GBPASSUNG.modellwand(an, best.i)) || best.W,
      r = GBASSI.wandname(w);
    return { id: an + ':' + best.i, key: an, W: w, s: best.s, haus: h.name, name: r };
  }
  function liste(id) {
    const it = ding(id);
    if (!it) return [];
    const w = wandVon(id),
      B = GBAU.built(it);
    return M.liste(B, w && w.W, w ? w.id : '', w ? w.s : 0);
  }
  const sichern = () => SAVE.set(KS, JSON.parse(JSON.stringify(M.stand)));
  // everything built on to that wall, as it is now
  const kerne = wand => {
    const out = new Map();
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (!B || !B.facts.anbau || !B.facts.anbau.an) continue;
      const w = wandVon(it.id);
      if (w && w.id === wand) out.set(it.id, { k: M.kern(B), name: B.facts.name });
    }
    return out;
  };
  // measures of one entry put in: { k: metres | null }; → the sentence about what changed
  function setze(id, mass, werte) {
    const w = wandVon(id),
      alt = JSON.stringify(M.stand),
      vor = w ? kerne(w.id) : new Map(),
      it = ding(id);
    let satz = '';
    if (w) {
      M.setze(w.id, werte);
      sichern();
      GBAU.anpassen();
      const nach = kerne(w.id),
        S = [];
      for (const [k, v] of vor) {
        const B = ding(k) && GBAU.built(ding(k)),
          n = nach.has(k) ? nach.get(k).k : B ? M.kern(B) : null,
          t = M.geaendert(v.k, n, v.name);
        if (k === id) S.unshift(t);
        else if (!/unverändert/.test(t)) S.push(t);
      }
      satz = S.slice(0, 2).join(' ');
      const e = Object.entries(werte).find(q => q[1] !== null),
        u = e && it ? M.urteil(mass, e[1], GBAU.built(ding(id) || it)) : '';
      if (u) satz = u;
      // one step back: the measure and what it did
      const neu = JSON.stringify(M.stand),
        geh = s => {
          M.lade(JSON.parse(s));
          sichern();
          GBAU.anpassen();
        };
      if (G && G.verlauf) G.verlauf.schritt({ name: 'Maß', zurueck: () => geh(alt), vor: () => geh(neu) });
    }
    KERN.emit('ggassi:mass', { id, mass, wand: w ? w.id : null });
    return satz;
  }
  // ---------------- the panel's part ----------------
  const titel = () => 'Stimmen diese Maße?';
  const esc = t => G.esc(t);
  // (what is assumed is shown in whole centimetres: more would only look exact)
  const rund = f => String(Math.round(f.modell * (f.je || 1) * 100)),
    wert = f => (f.wert === null || Math.abs(f.wert - f.modell) < 1e-4 ? rund(f) : M.zeig(f.wert, f));
  function anzeige(q) {
    const T = q.felder.map(wert);
    return T.join(' · ') + (T.length > 1 ? '' : ' cm');
  }
  function eintrag(q) {
    const auf = U.auf === q.id;
    let h =
      `<li class="gg-assi-m${auf ? ' auf' : ''}${q.fertig ? ' ok' : ''}"><button type="button" class="gg-assi-mk" data-mass="${q.id}" aria-expanded="${auf}">` +
      `<i aria-hidden="true">${q.fertig ? BILD.ic('haken', 14) : ''}</i><b>${esc(q.titel)}</b><span>${esc(anzeige(q))} <em>${q.fertig ? 'gemessen' : 'angenommen'}</em></span></button>`;
    if (auf)
      h +=
        `<div class="gg-assi-md">${M.skizze(
          q.id,
          q.felder.length > 1 ? [] : q.felder.map(f => (f.wert === null ? '' : wert(f)))
        )}<p>${esc(q.wie)}</p><div class="gg-assi-mf">` +
        q.felder
          .map(
            f =>
              `<label>${esc(f.name)}<span><input type="text" inputmode="decimal" autocomplete="off" data-feld="${f.k}" value="${f.wert === null ? '' : esc(wert(f))}" placeholder="${f.modell ? rund(f) : ''}"><u>${esc(f.einheit)}</u></span></label>`
          )
          .join('') +
        `</div><div class="gg-assi-mb"><button type="button" class="gg-btn sm" data-am="stimmt" title="Nachgemessen, das Maß im Plan ist richtig">Stimmt so</button><button type="button" class="gg-btn sm" data-am="offen">${q.fertig ? 'Maß wieder löschen' : 'Weiß ich noch nicht'}</button></div></div>`;
    return h + '</li>';
  }
  function html(id) {
    if (U.id !== id) {
      U.id = id;
      U.auf = U.satz = '';
    }
    const L = liste(id);
    if (!L.length)
      return '<p>Dieser Bau steht für sich. Vor dem Bauen den Platz im Garten abstecken und einmal drum herumgehen.</p>';
    const n = L.filter(q => q.fertig).length,
      teil = (T, name) =>
        T.length ? `<h5 class="gg-mono">${name}</h5><ul class="gg-assi-ml">${T.map(eintrag).join('')}</ul>` : '';
    return (
      `<p>${n === L.length ? 'Alles nachgemessen. So kann es losgehen.' : 'Der Plan rechnet mit Maßen aus Karte und Modell. Miss am Haus nach und trag sie hier ein, der Bau passt sich an.'}</p>` +
      teil(
        L.filter(q => q.wichtig),
        'Entscheidet, ob es passt'
      ) +
      teil(
        L.filter(q => !q.wichtig),
        'Gut zu wissen'
      ) +
      (n < L.length
        ? `<button type="button" class="gg-btn sm gg-assi-zettel" data-am="zettel">${BILD.ic('druck', 16)}Messzettel drucken</button>`
        : '')
    );
  }
  // what the last measure changed
  const satz = () => (U.satz ? `<p class="gg-note ${U.ton}" role="status"><span>${esc(U.satz)}</span></p>` : '');
  // the next open one, so that one can go on
  function weiter(id, nach) {
    const L = liste(id),
      i = L.findIndex(q => q.id === nach),
      n = L.slice(i + 1).find(q => !q.fertig);
    U.auf = n ? n.id : '';
  }
  // a click in the panel: true when it was for this part
  function klick(t, id) {
    const m = t.closest('[data-mass]'),
      b = t.closest('[data-am]');
    if (m) {
      U.auf = U.auf === m.dataset.mass ? '' : m.dataset.mass;
      U.satz = '';
      return true;
    }
    if (!b) return false;
    const a = b.dataset.am;
    if (a === 'zettel') {
      zettel();
      return true;
    }
    // (the entry the button belongs to: a number typed just before may have opened the next one already)
    const e = t.closest('.gg-assi-m').querySelector('[data-mass]').dataset.mass,
      q = liste(id).find(p => p.id === e);
    if (!q) return true;
    if (a === 'stimmt') {
      if (q.fertig) {
        weiter(id, q.id);
        return true;
      }
      const w = {};
      for (const f of q.felder) w[f.k] = f.wert === null ? f.modell : f.wert;
      const s = setze(id, q.id, w);
      U.satz = /unverändert/.test(s) ? `${q.titel}: nachgemessen, stimmt.` : s;
      U.ton = 'ok';
      weiter(id, q.id);
    } else if (a === 'offen') {
      if (q.fertig) {
        const w = {};
        for (const f of q.felder) w[f.k] = null;
        U.satz = setze(id, q.id, w);
        U.ton = 'ok';
      } else U.satz = '';
      weiter(id, q.id);
    }
    return true;
  }
  // a number put in (Enter or leaving the field)
  function eingabe(inp, id) {
    const q = liste(id).find(e => e.id === U.auf),
      f = q && q.felder.find(e => e.k === inp.dataset.feld);
    if (!f) return false;
    const alt = f.wert === null ? '' : wert(f);
    if (inp.value.trim() === alt) return false;
    if (!inp.value.trim()) {
      U.satz = setze(id, q.id, { [f.k]: null });
      U.ton = 'ok';
      return true;
    }
    const v = M.lies(inp.value, f),
      p = M.stimmt(f, v);
    if (!p.ok) {
      U.satz = p.text;
      U.ton = 'warn';
      return true;
    }
    const s = setze(id, q.id, { [f.k]: v });
    U.satz = (p.text ? p.text + ' ' : '') + s;
    U.ton = p.text || /nicht mehr|keinen Platz/.test(s) ? 'warn' : 'ok';
    // all of it there: on to the next one
    const jetzt = liste(id).find(e => e.id === q.id);
    if (jetzt && jetzt.fertig && !p.text) weiter(id, q.id);
    return true;
  }
  // ---------------- the sheet to take along: every open measure of the plan, wall by wall ----------------
  function offene() {
    const L = new Map();
    for (const it of GBAU.state.items) {
      const w = wandVon(it.id);
      if (!w) continue;
      const O = liste(it.id).filter(q => !q.fertig);
      if (!O.length) continue;
      if (!L.has(w.id)) L.set(w.id, { ort: w.haus + ', ' + w.name, fuer: [], masse: [] });
      const e = L.get(w.id);
      e.fuer.push(GBAU.built(it).facts.name);
      for (const q of O) if (!e.masse.some(p => p.id === q.id)) e.masse.push(q);
    }
    return [...L.values()];
  }
  function zettel() {
    const L = offene();
    if (!L.length) return void toast('Es ist nichts mehr offen.', 2200);
    const w = window.open('', '_blank');
    if (!w) return void toast('Das Fenster wurde vom Browser blockiert.', 2600);
    w.document.write(M.zettel(L, { datum: new Date().toLocaleDateString('de-DE') }));
    w.document.close();
  }
  function vergiss() {
    M.lade(null);
    sichern();
    GBAU.anpassen();
  }
  // ---------------- in the properties of what is built on to a house of today ----------------
  (window.GGQ = window.GGQ || []).push(GG => {
    G = GG;
    // (the colours of the sketches are the same in the panel and on the printed sheet)
    const st = document.createElement('style');
    st.textContent = M.FARBEN;
    document.head.append(st);
    GG.eigenschaften.teil({
      id: 'assi-mass',
      order: 13,
      fuer: s => s.art === 'bau' && !(window.GGASSI && window.GGASSI.an) && !!wandVon(s.id),
      html: s => {
        const L = liste(s.id),
          n = L.filter(q => q.fertig).length;
        return `<div class="gg-assi-ein"><span>${n ? `${n} von ${L.length} Maßen am Haus gemessen` : 'Maße am Haus: noch angenommen'}</span><button type="button" class="gg-btn sm" data-assi="masse" title="Nachmessen, was diesen Bau entscheidet">${BILD.ic('zoll', 15)}Maße prüfen</button></div>`;
      },
      klick: (t, s) => {
        if (t.closest('[data-assi="masse"]')) window.GGASSI.masse(s.id);
      },
    });
  });
  return { liste, setze, html, satz, klick, eingabe, titel, offene, zettel, vergiss, wandVon, U };
})();
window.GGASSIMASS = GGASSIMASS;

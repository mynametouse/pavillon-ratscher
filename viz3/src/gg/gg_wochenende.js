// ===================== v25-praxis: „Dieses Wochenende“ – the draft, the diary, the season and the weather of the next days on one sheet (GGWOCHE) =====================
// Falko, 23.12.2026: „… an Dinge, an die ich noch nicht gedacht habe“. On Friday evening one question counts: who comes, how will the weather be, what do we get done, what has to
// be in the car? The planner knew all the pieces (steps, hours, lists, weather, diary), nobody laid them side by side. A window at the left of the garden: which weekend, how many
// hands, what is built and how far it is – and the two days follow. One page of paper, a short message for the helpers, and on Sunday evening one click writes it into the diary:
// the next weekend begins where this one ended.
//   GGWOCHE.oeffne({ was?: [id], heute?: 'JJJJ-MM-TT' }) · .zu() · .an · .D (what is shown, tests) · .drucke() · .text()
// Worked out by gg/gg_wochenende_rein.js, drawn by gg/gg_wochenende_blatt.js. The weather comes through WETTER (one request when the window opens, none in test browsers).
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPKALENDER } from '../gplan/gp_kalender.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBHEFT } from '../gbau/gb_heft.js';
import { GBKAUF } from '../gbau/gb_kauf.js';
import { GGORD } from './gg_ordnung.js';
import { GGHEFT } from './gg_heft.js';
import { GGTAGEBUCH } from './gg_tagebuch.js';
import { GGSCHREIN } from './gg_schau_rein.js';
import { GGSCHUI } from './gg_schau_ui.js';
import { GGTRUPP } from './gg_schau_trupp.js';
import { GGWOREIN as R } from './gg_wochenende_rein.js';
import { GGWOBLATT as BL } from './gg_wochenende_blatt.js';
export const GGWOCHE = (() => {
  const KEY = 'pav-gg-woche-v1';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Dieses Wochenende: was gebaut wird, wie weit es ist',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && typeof v === 'object' && v.v === 1),
    });
  // is there timber from one's own saw at all? (SITE.eigenHolz === false: a garden without – every beam stands on the shopping list then)
  const SAEGE = !(window.SITE && window.SITE.eigenHolz === false);
  const U = {
    auf: false,
    el: null,
    i: 0, // which weekend, 0: this one
    heute: '', // tests: another day than today
    was: [], // the keys of what is built, the most important first
    ab: {}, // key → { i (index of the step), rest, vorab, bereit }
    bis: 0, // the last day that stands in the diary (days since 1970): what comes begins after it
    eigen: SAEGE, // timber from one's own saw
    falt: { klaeren: true, kaufen: false },
    H: null, // the hours of the forecast
    wx: '', // '' | 'laedt' | 'da' | 'aus' | 'fern'
    wxAt: 0,
    html: '',
    D: null,
    n: 0,
    ms: 0,
  };
  const { esc } = BL;
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_wochenende', e);
      return d;
    }
  };
  const heute = () => {
    if (U.heute) return U.heute;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  // ---------------- what is planned and not built yet ----------------
  function dinge() {
    const E = GBAU.state.entw.cur,
      J = +heute().slice(0, 4),
      L = [];
    for (const it of GBAU.state.items) {
      const B = safe(() => GBAU.built(it), null),
        st = GBPROJ.standOf(it);
      // (a chair, a lantern, a cushion is set down, not built)
      if (!B || !B.facts || st === 'gebaut' || it.typ === 'ding') continue;
      const T = safe(() => GGTAGEBUCH.fuerBau({ art: 'bau', id: it.id }), null);
      L.push({
        key: E + ':' + it.id,
        id: it.id,
        typ: it.typ,
        name: B.facts.name,
        B,
        jahr: GBPROJ.jahrOf(it, J),
        idee: st === 'idee',
        // (only to sort them: the hours of fifty things would be fifty work plans)
        gross: (B.facts.geschlossen ? 100 : B.facts.kind === 'offen' ? 50 : 0) + (B.facts.grund || B.o.w * B.o.d || 0),
        war: (T && T.S && T.S.stunden) || 0, // hours in the diary
      });
    }
    // two of a kind get a number
    for (const q of L) {
      const G = L.filter(p => p.B.facts.name === q.B.facts.name);
      if (G.length > 1) q.name = `${q.B.facts.name} ${G.indexOf(q) + 1}`;
    }
    // what was begun first, then what stands next in the years; of these what can be done in this month (nobody sows a meadow in January, and in no garden is it the first thing), the larger ones before the small
    const m = +heute().slice(5, 7),
      spaeter = q => (R.jetzt(q.typ, m) ? 0 : 2) + (R.amEnde(q.typ) ? 1 : 0);
    return L.sort((a, b) => (b.war > 0) - (a.war > 0) || a.idee - b.idee || a.jahr - b.jahr || spaeter(a) - spaeter(b) || b.gross - a.gross); // prettier-ignore
  }
  // steps and shopping list of a thing: its work plan, or a few honest steps where it has none (kept as long as the thing stays as it is)
  const PL = new WeakMap();
  function planung(q) {
    let p = PL.get(q.B);
    if (p) return p;
    const W = safe(() => GGHEFT.planVon(q.B), null);
    if (W) {
      const P = GBHEFT.positionen(W);
      p = { W, E: safe(() => GBHEFT.einkauf(q.B, W, P, GBHEFT.saege(P)), null) };
    } else {
      const A = R.ohnePlan(q.typ, q.name, GBPROJ.arbeit(q.B), q.B),
        L = safe(() => GBLISTE.rows(q.B), null),
        z = (r, holz) => ({
          was: r.bez.replace(/ \(.*?\)$/, ''),
          menge: holz ? `${R.de(r.lfm, 0)} m` : `${R.de(r.m2)} ${r.einheit}`,
          eur: GBLISTE.preis(r, q.B.o)[0],
          kg: holz ? 0 : GBKAUF.gewicht({ was: r.bez, menge: r.m2, einheit: r.einheit }),
          lose: /^m³|^t$/.test(r.einheit || ''),
          schritte: [1],
        });
      p = {
        W: A,
        E: L && {
          gruppen: [
            { id: 'holz', zeilen: L.holz.map(r => z(r, true)) },
            { id: 'rest', zeilen: L.fl.map(r => z(r, false)) },
          ],
        },
      };
    }
    PL.set(q.B, p);
    return p;
  }
  const stand = (q, W) => U.ab[q.key] || { i: q.war > 0 ? R.abNach(W, q.war) : 0 };
  // ---------------- kept in this browser ----------------
  let geladen = false;
  function lies() {
    if (geladen) return;
    geladen = true;
    const v = SAVE.get(KEY);
    if (!v) return;
    U.was = Array.isArray(v.was) ? v.was.filter(k => typeof k === 'string').slice(0, 5) : [];
    U.eigen = SAEGE && v.eigen !== false;
    U.bis = Number.isInteger(v.bis) ? v.bis : 0;
    for (const [k, a] of Object.entries(v.ab || {})) if (a && Number.isInteger(a.i) && a.i >= 0) U.ab[k] = a;
  }
  function merke() {
    const da = new Set(GBAU.state.items.map(it => GBAU.state.entw.cur + ':' + it.id)),
      ab = {};
    // (steps of things that are gone are forgotten, those of other drafts stay)
    for (const [k, a] of Object.entries(U.ab)) if (da.has(k) || !k.startsWith(GBAU.state.entw.cur + ':')) ab[k] = a;
    U.ab = ab;
    SAVE.set(KEY, { v: 1, was: U.was, eigen: U.eigen, bis: U.bis, ab });
  }
  // ---------------- the weather of these days ----------------
  function lade() {
    const we = R.wochenenden(heute(), U.i + 1, U.bis)[U.i],
      h = R.zahl(heute()),
      a = we.tage[0].n - 1,
      b = we.tage[we.tage.length - 1].n + 1;
    if (a > h + 14) return void (U.wx = 'fern');
    const W = window.WETTER;
    if (!W || !W.tage) return void (U.wx = 'aus');
    U.wx = U.H ? U.wx : 'laedt';
    W.tage(R.tagVon(Math.max(a, h - 7)).iso, R.tagVon(Math.min(b, h + 15)).iso).then(
      H => {
        U.H = H;
        U.wx = 'da';
        U.wxAt = Date.now();
        neu();
      },
      () => {
        U.wx = U.H ? 'da' : 'aus';
        neu();
      }
    );
  }
  function wxText(D) {
    if (D.vorhersage) {
      const d = new Date(U.wxAt || Date.now());
      return `Vorhersage: Open-Meteo, ${d.getDate()}. ${R.MO[d.getMonth()]}, ${d.getHours()} Uhr.`;
    }
    return U.wx === 'laedt'
      ? 'Die Vorhersage wird geholt …'
      : U.wx === 'fern'
        ? 'So weit reicht keine Vorhersage: gerechnet mit dem üblichen Wetter dieser Wochen.'
        : 'Keine Vorhersage erreichbar: gerechnet mit dem üblichen Wetter dieser Wochen.';
  }
  // ---------------- worked out ----------------
  const JAHR = 54; // weekends one looks ahead for „fertig am“
  function rechne() {
    const t0 = performance.now(),
      alle = dinge();
    U.alle = alle;
    U.was = U.was.filter(k => alle.some(q => q.key === k) || !k.startsWith(GBAU.state.entw.cur + ':'));
    let L = U.was.map(k => alle.find(q => q.key === k)).filter(Boolean);
    if (!L.length && alle.length) {
      L = [alle[0]];
      U.was = [alle[0].key];
    }
    const c = GGTRUPP.wahl(),
      WE = R.wochenenden(heute(), U.i + JAHR, U.bis),
      we = WE[U.i],
      kalender = GPLAN.ready ? safe(() => GPKALENDER.monat(GPLAN.entries(), we.tage[0].m), null) : null,
      vor = L.map(q => {
        const p = planung(q),
          a = stand(q, p.W);
        return { W: p.W, E: p.E, B: q.B, name: q.name, q, ab: a.i, rest: a.rest, vorab: a.vorab, bereit: a.bereit };
      }),
      o = { n: c.n, tempo: c.tempo, werkzeug: c.werkzeug, H: U.H },
      K = vor.length ? R.kette({ ...o, vor }, WE) : [],
      F = vor.length ? R.fertigAm(K) : null,
      k = K[U.i],
      D = R.blatt({ ...o, we, eigen: U.eigen, kalender, heute: R.zahl(heute()), vor: k ? k.vor : [] });
    D.vor0 = vor;
    D.vor = k ? k.vor : [];
    D.o = o;
    D.dinge = k ? k.vor.map(v => v.q) : [];
    D.fertigSchon = !!vor.length && !k;
    D.fertig = '';
    if (F && k && F.we.id !== we.id) {
      const a = F.we.tage[0];
      D.fertig = `Nur an Wochenenden gebaut, ist „${vor[0].name}“ am Wochenende ab ${a.d}. ${R.MO[a.m - 1]}${a.y !== we.tage[0].y ? ' ' + a.y : ''} fertig${F.ruht > 1 && F.grund ? `. Dazwischen ruht es an ${F.ruht} Wochenenden: ${F.grund}` : ', wenn es trocken bleibt.'}`;
    } else if (!F && k) D.fertig = `Nur an Wochenenden gebaut, dauert „${vor[0].name}“ länger als ein Jahr.`;
    U.ms = performance.now() - t0;
    return (U.D = D);
  }
  // ---------------- drawn ----------------
  const X =
      '<svg class="gg-ic" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    PFEIL = d =>
      `<svg class="gg-ic" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d < 0 ? 'M9.8 3 4.8 8l5 5' : 'M6.2 3l5 5-5 5'}"/></svg>`;
  function wasHtml(D) {
    const viele = D.vor0.length > 1,
      rest = U.alle
        .filter(q => !D.vor0.some(v => v.q.key === q.key))
        .sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
    return (
      D.vor0
        .map((v, k) => {
          const a = v.ab,
            S = v.W.schritte;
          return (
            `<div class="gg-wo-was">${viele ? `<i>${k + 1}</i>` : ''}<b title="${esc(v.name)}">${esc(v.name)}</b>` +
            `<select data-wo-ab="${esc(v.q.key)}" aria-label="${esc(v.name)}: wie weit seid ihr?" title="Wie weit seid ihr?">${S.map(
              (s, i) =>
                `<option value="${i}"${i === a ? ' selected' : ''}>${i === 0 ? 'Noch nicht angefangen' : `weiter mit ${s.nr}. ${esc(s.titel)}`}</option>`
            ).join('')}<option value="${S.length}"${a >= S.length ? ' selected' : ''}>fertig</option></select>` +
            (viele
              ? `<button type="button" data-wo-weg="${esc(v.q.key)}" aria-label="${esc(v.name)} weglassen" title="Weglassen">${X}</button>`
              : '') +
            '</div>'
          );
        })
        .join('') +
      (rest.length && D.vor0.length < 5
        ? `<select class="gg-wo-dazu" data-wo-dazu aria-label="Etwas dazunehmen"><option value="">+ Etwas dazunehmen</option>${rest
            .map(q => `<option value="${esc(q.key)}">${esc(q.name)}${q.idee ? ' (Idee)' : ''}</option>`)
            .join('')}</select>`
        : '')
    );
  }
  function html(D) {
    const we = D.we,
      falt = k =>
        `<details class="gg-wo-falt" data-wo-falt="${k.id}"${U.falt[k.id] ? ' open' : ''}><summary><span>${esc(k.titel)}</span>${k.wert ? `<i>${esc(k.wert)}</i>` : ''}</summary>${BL.kasten(k)}</details>`;
    let h =
      `<div class="gg-wo-wann"><button type="button" class="gg-sq sm" data-wo="frueher" aria-label="Ein Wochenende früher" title="Ein Wochenende früher"${U.i ? '' : ' disabled'}>${PFEIL(-1)}</button>` +
      // (v26-praxis: the head says „Bauen“, so which weekend it is stands here)
      `<div><b>${esc(we.text)}</b><small>${esc([U.i < 2 ? we.name : '', we.fest].filter(Boolean).join(' · '))}</small></div>` +
      `<button type="button" class="gg-sq sm" data-wo="spaeter" aria-label="Ein Wochenende später" title="Ein Wochenende später"${U.i < 40 ? '' : ' disabled'}>${PFEIL(1)}</button></div>`;
    if (!D.vor0.length)
      return (
        h +
        `<p class="gg-wo-ziel">Noch nichts geplant.<small>Was aus der Bibliothek in den Garten gesetzt wird, steht hier: Schritt für Schritt auf die zwei Tage verteilt.</small></p>` +
        BL.tage(D) +
        BL.kaesten(D).map(falt).join('') +
        `<p class="gg-fein">${esc(wxText(D))}</p>`
      );
    h += `<div class="gg-wo-wer">${GGSCHUI.koepfe(D.n, GGSCHREIN.trupp(6, 0))}${SAEGE ? `<button type="button" class="gg-chip sm" data-wo="eigen" aria-pressed="${U.eigen}" title="Balken und Bretter kommen von der eigenen Säge und stehen nicht auf der Einkaufsliste">Eigenes Holz</button>` : ''}</div>`;
    h += wasHtml(D);
    if (D.fertigSchon)
      h += `<p class="gg-wo-ziel">Alles fertig.<small>Bis zu diesem Wochenende ist getan, was ausgewählt ist.</small></p>`;
    else
      h += `<p class="gg-wo-ziel">${esc(BL.teile(D.saetze[0])[0])}<small>${esc([BL.teile(D.saetze[0])[1], ...D.saetze.slice(1), D.fertig].filter(Boolean).join(' '))}</small></p>`;
    if (D.eilig.length) h += `<p class="gg-note warn gg-wo-eilt">${D.eilig.map(esc).join('<br>')}</p>`;
    h += BL.tage(D) + BL.kaesten(D).map(falt).join('');
    h += `<p class="gg-fein">Zeiten, Mengen und Preise sind geschätzt. ${esc(wxText(D))}</p>`;
    return h;
  }
  const KOPIE = D => (D && D.n > 1 ? 'Nachricht an Helfer' : 'Als Text kopieren');
  const fuss = D =>
    D.P
      ? '<button type="button" class="gg-btn pri" data-wo="druck" title="Eine Seite A4, zum Drucken oder als PDF">Drucken</button>' +
        `<button type="button" class="gg-btn" data-wo="text" title="${D.n > 1 ? 'Eine kurze Nachricht in die Zwischenablage: wann, was, was mitbringen' : 'Das ganze Blatt als Text in die Zwischenablage'}">${KOPIE(D)}</button>` +
        // (nothing is done before it has begun)
        (D.tage[0].n <= R.zahl(heute())
          ? '<button type="button" class="gg-btn" data-wo="buch" title="Schreibt Schritte und Stunden auf eine Seite im Tagebuch. Das nächste Wochenende fängt dann dort an, wo dieses aufhört.">Geschafft</button>'
          : `<button type="button" class="gg-btn" data-wo="buch" disabled title="Ab ${D.tage[0].name}: Schritte und Stunden kommen ins Tagebuch, das nächste Wochenende fängt dort an, wo dieses aufhört.">Geschafft</button>`)
      : '<button type="button" class="gg-btn pri" data-wo="druck" title="Eine Seite A4, zum Drucken oder als PDF">Drucken</button>';
  function render() {
    if (!U.auf || !U.el) return;
    const D = safe(rechne, null);
    if (!D) return;
    const h = html(D),
      f = fuss(D);
    if (h + f === U.html) return;
    U.html = h + f;
    const I = U.el.querySelector('.gg-inhalt'),
      y = I.scrollTop;
    I.innerHTML = h;
    I.scrollTop = y;
    U.el.querySelector('footer').innerHTML = f;
    U.n++;
  }
  let neuT = 0;
  function neu() {
    if (!U.auf || neuT) return;
    neuT = requestAnimationFrame(() => {
      neuT = 0;
      render();
    });
  }
  function make() {
    if (U.el) return true;
    const G = window.GG,
      wo = (G && G.el && G.el.bib && G.el.bib.parentNode) || document.getElementById('p-3d');
    if (!wo) return false;
    const el = document.createElement('div');
    el.id = 'ggwochenende';
    el.className = 'gg-fenster';
    el.dataset.platz = 'links';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Bauen: Dieses Wochenende');
    el.innerHTML = `${GGORD.kopf('wochenende', 'data-wo="zu"')}<div class="gg-inhalt"></div><footer></footer>`;
    wo.appendChild(el);
    el.addEventListener('click', klick);
    el.addEventListener('change', waehle);
    el.addEventListener(
      'toggle',
      e => {
        const d = e.target.closest && e.target.closest('[data-wo-falt]');
        if (d) U.falt[d.dataset.woFalt] = d.open;
      },
      true
    );
    // what happens in the window stays there
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    U.el = el;
    return true;
  }
  function waehle(e) {
    const t = e.target;
    if (t.dataset.woAb) U.ab[t.dataset.woAb] = { i: +t.value };
    else if ('woDazu' in t.dataset && t.value) U.was.push(t.value);
    else return;
    merke();
    render();
  }
  function klick(e) {
    const t = e.target;
    if (GGTRUPP.klick(t)) return; // (the heads: one choice for all buildings; 'trupp:neu' draws anew)
    const w = t.closest('[data-wo-weg]');
    if (w) {
      U.was = U.was.filter(k => k !== w.dataset.woWeg);
      merke();
      return render();
    }
    const b = t.closest('[data-wo]');
    if (!b || b.disabled) return;
    const k = b.dataset.wo;
    if (k === 'zu') zu();
    else if (k === 'frueher' || k === 'spaeter') {
      U.i = Math.max(0, U.i + (k === 'spaeter' ? 1 : -1));
      U.el.querySelector('.gg-inhalt').scrollTop = 0;
      lade();
      render();
    } else if (k === 'eigen') {
      U.eigen = !U.eigen;
      merke();
      render();
    } else if (k === 'druck') drucke();
    else if (k === 'text') kopiere(b);
    else if (k === 'buch') insBuch();
  }
  // ---------------- paper, text, diary ----------------
  const seite = () =>
    BL.seite(U.D, {
      namen: U.D.dinge.filter((q, i) => U.D.P && U.D.P.vor[i].nrn.length).map(q => q.name),
      fertig: U.D.fertig,
      stand: wxText(U.D),
    });
  function drucke() {
    if (!U.D) return false;
    const w = window.open('', '_blank');
    if (!w) {
      toast('Das Fenster wurde vom Browser blockiert.', 2600);
      return false;
    }
    w.document.write(seite());
    w.document.close();
    BL.passe(w);
    w.document.addEventListener('click', e => {
      if (e.target && e.target.closest && e.target.closest('[data-wo="druck"]')) w.print();
    });
    return true;
  }
  // for those who come along a short message; alone: the whole sheet as text
  const text = () => (U.D ? (U.D.n > 1 && R.helfer(U.D)) || R.text(U.D) : '');
  function kopiere(b) {
    const gut = () => {
        b.textContent = 'Kopiert';
        setTimeout(() => b.isConnected && (b.textContent = KOPIE(U.D)), 1800);
      },
      schlecht = () => {
        const w = window.open('', '_blank');
        if (!w) return void toast('Kopieren geht in diesem Browser nicht.', 2600);
        w.document.write(
          `<title>Dieses Wochenende</title><pre style="font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap;max-width:100ch;margin:24px auto;padding:0 16px">${esc(text())}</pre>`
        );
        w.document.close();
      };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text()).then(gut, schlecht);
    else schlecht();
  }
  // the day's weather as the diary keeps it (only what the forecast said, not what is usual)
  function wetterFuers(D, iso) {
    const t = D.tage.find(q => q.iso === iso);
    if (!t || !t.wetter || t.wetter.ueblich) return {};
    const w = R.wort(t.wetter.nm);
    return {
      wetter:
        { sonnig: 'sonne', wolkig: 'heiter', bedeckt: 'bedeckt', Gewitter: 'gewitter' }[w] ||
        (/Schnee/.test(w) ? 'schnee' : 'regen'),
      grad: Math.round(t.wetter.tmax),
    };
  }
  // in the evening: a page of the diary per building with its steps and hours; what comes next begins after them. On Saturday evening only Saturday is done
  async function insBuch() {
    const D = U.D;
    if (!D || !D.P) return;
    const h = R.zahl(heute()),
      T = D.tage.filter(t => t.n <= h);
    if (!T.length) return;
    const V = T.length < D.tage.length ? R.bisTag(D.P, D.vor, T[T.length - 1].n) : D.P.vor,
      tag = T[T.length - 1].iso,
      L = V.map((v, i) => ({ v, q: D.dinge[i] })).filter(e => e.v.nrn.length);
    U.bis = T[T.length - 1].n;
    U.i = 0;
    for (const { v, q } of L)
      U.ab[q.key] = {
        i: v.bis,
        ...(v.rest ? { rest: Math.round(v.rest) } : {}),
        ...(v.vorab.length ? { vorab: v.vorab } : {}),
        ...(v.bereit ? { bereit: v.bereit } : {}),
      };
    merke();
    for (const { v, q } of L.reverse()) {
      const S = v.W.schritte.filter(s => v.nrn.includes(s.nr)),
        B = GGTAGEBUCH.fuerBau({ art: 'bau', id: q.id }),
        id = await GGTAGEBUCH.neu({ bau: B && B.bau });
      await GGTAGEBUCH.aendere(
        id,
        {
          tag,
          titel: `${q.name}: ${v.fertig ? 'fertig' : 'Schritt ' + R.reihe(S.map(s => s.nr))}`,
          text: S.map(s => `${s.nr}. ${s.titel}`).join('\n'),
          stunden: Math.max(0.5, Math.round(v.std * D.P.n * 2) / 2),
          ...wetterFuers(D, tag),
        },
        true
      );
      await GGTAGEBUCH.oeffne({ seite: 'blatt', id });
    }
    neu();
  }
  // ---------------- open and close ----------------
  function oeffne(o = {}) {
    lies();
    if (!make()) return false;
    if (o.heute !== undefined) U.heute = o.heute;
    if (o.was) U.was = o.was.map(id => GBAU.state.entw.cur + ':' + id);
    const pz = document.querySelector('#ggpop:not([hidden]) [data-akt="zu"]');
    if (pz) pz.click();
    U.auf = true;
    U.i = o.i || 0;
    U.el.hidden = false;
    U.html = '';
    lade();
    render();
    if (window.GG && window.GG.on && window.GG.neu) window.GG.neu();
    return true;
  }
  function zu() {
    if (!U.auf) return false;
    U.auf = false;
    U.el.hidden = true;
    if (window.GG && window.GG.on && window.GG.neu) window.GG.neu();
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.leiste.knopf({
      id: 'wochenende',
      order: 26,
      html: () => '<span>Dieses Wochenende</span>',
      klick: () => (U.auf ? zu() : oeffne()),
      an: () => U.auf,
    });
    // (natur-menue: the frame closes the window with Esc and gives it its place; without that frame a key of its own)
    if (GG.melde)
      GG.melde({
        id: 'ggwochenende',
        name: 'Dieses Wochenende',
        platz: 'links',
        el: () => U.el,
        offen: () => U.auf,
        zu,
      });
    else if (GG.taste) GG.taste('escape', () => zu(), { wenn: () => U.auf });
  });
  for (const k of ['gbau:geaendert', 'gbau:entwurf', 'trupp:neu']) KERN.on(k, neu);
  KERN.on('gg:modus', d => {
    if (!d || !d.on) zu();
  });
  return {
    U,
    oeffne,
    zu,
    drucke,
    text,
    seite,
    insBuch,
    get an() {
      return U.auf;
    },
    get D() {
      return U.D;
    },
  };
})();
window.GGWOCHE = GGWOCHE;

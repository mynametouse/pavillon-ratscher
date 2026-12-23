// ===================== natur versorgung: the tool „Versorgung“ – power, water, heat at one glance, extended step by step (GGVS) =====================
// Falko, 22.12.2026: „… gut übersichtlich integrieren … so dass es wirklich Stufe für Stufe ausgebaut werden kann … Hier möchte ich verstehen, wie das
// funktioniert … und schauen, worauf es ankommt“. One button in the bar, one panel in the library's place, no window in a window:
//   two questions (how often, how many) · three lines with a plain answer and twelve months · a day hour by hour · the ladder of steps · what stands today.
// The sums are vs/vs_kern.js and vs/vs_stufen.js, the lines over the picture gg/gg_versorgung_plan.js, the places gg/gg_versorgung_ort.js. Nothing is computed
// before the panel opens; afterwards anew when the plan changes, a moment after the last change.
//   GGVS.auf() .zu() .an .stand → { N, J, S } · .einbauen(id) → ids · .linie(id) shows what flows there
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBAU } from '../gbau/gb_modus.js';
import { VSKERN } from '../vs/vs_kern.js';
import { VSWETTER } from '../vs/vs_wetter.js';
import { VSNUTZ } from '../vs/vs_nutzung.js';
import { VSSTUFEN } from '../vs/vs_stufen.js';
import { VSPROD } from '../vs/vs_produkte.js';
import { GGVSORT } from './gg_versorgung_ort.js';
import { GGVSTAG } from './gg_versorgung_tag.js';
import { GGVSPLAN } from './gg_versorgung_plan.js';
export const GGVS = (() => {
  const KS = SAVE.key('pav-vs-v1', {
    owner: 'gg/gg_versorgung',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && typeof v === 'object'),
  });
  const U = {
    an: false,
    el: null,
    offen: '',
    stufe: '',
    monat: -1,
    linie: 0,
    N: null,
    J: null,
    S: null,
    t: 0,
    html: '',
    nutz: null,
    heute: null,
    tag: false,
    ort: null,
  };
  let G = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = (v, n = 1) => {
    const r = Math.abs(v) >= 100 ? 0 : n;
    return (+v.toFixed(r)).toString().replace('.', ',');
  };
  const eur = v =>
    Math.round(v / 10) * 10 >= 1000
      ? (Math.round(v / 10) * 10).toLocaleString('de-DE') + ' €'
      : Math.round(v / 10) * 10 + ' €';
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_versorgung', e);
      return d;
    }
  };
  const GEW = [
      ['strom', 'Strom'],
      ['wasser', 'Wasser'],
      ['waerme', 'Wärme'],
    ],
    ICON = {
      strom: '<path d="M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z"/>',
      wasser: '<path d="M8 1.6c2.6 3.3 4.4 5.6 4.4 8a4.4 4.4 0 0 1-8.8 0c0-2.4 1.8-4.7 4.4-8z"/>',
      waerme:
        '<path d="M8.4 1.5c.4 2.6 3.9 4 3.9 7.8a4.3 4.3 0 0 1-8.6 0c0-1.8.9-2.9 1.8-3.8.1 1.3.6 2 1.3 2.3C6.5 5.6 7 3.3 8.4 1.500z"/>',
      stecker: '<path d="M5.5 1.500v3.500M10.5 1.500v3.500M3.5 5h9v2.500a4.5 4.5 0 0 1-9 0zM8 12v2.5"/>',
    },
    ic = (k, g = 16) =>
      `<svg class="gg-ic" width="${g}" height="${g}" viewBox="0 0 16 16" fill="${k === 'stecker' ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;

  // ---------------- what is computed ----------------
  function lies() {
    if (U.nutz) return;
    const v = safe(() => SAVE.get(KS), null) || {};
    U.nutz = VSNUTZ.ok(v.nutz);
    U.heute = VSKERN.heuteOk(v.heute);
  }
  const merke = () => SAVE.set(KS, { v: 1, nutz: U.nutz, heute: U.heute });
  const graph = () =>
    VSKERN.netz(GBAU.state.items, GPLAN.site(), {
      heute: U.heute,
      wahr: GPSUN.wahr,
      ohnePavillon: (window.PHASE | 0) < 1,
    });
  function rechne() {
    lies();
    const t0 = performance.now();
    U.N = graph();
    U.J = U.N.J = VSKERN.jahr(U.N, U.nutz);
    U.P = VSKERN.pruefe(U.N);
    U.S = null;
    U.ms = performance.now() - t0;
    zeichne();
    if (U.wunsch) {
      // (opened with the day: gg/gg_neu.js)
      U.wunsch = false;
      U.tag = true;
      zeichne();
      const el = U.el.querySelector('.gg-vs-tag');
      GGVSTAG.auf(el, U.N, U.nutz);
      el.scrollIntoView({ block: 'center' });
    } else if (U.tag) GGVSTAG.neu(U.N, U.nutz);
    // the ladder a moment later: its sizes take several years to work out
    clearTimeout(U.t2);
    U.t2 = setTimeout(() => {
      const N = U.N;
      U.S = safe(() => VSSTUFEN.lage(N, U.nutz), null);
      if (U.S) for (const s of U.S) if (!s.steht) s.plan = safe(() => VSSTUFEN.plan(N, s.id, U.nutz), null);
      U.ms2 = performance.now() - t0;
      zeichne();
    }, 30);
  }
  const spaeter = (ms = 180) => {
    clearTimeout(U.t);
    U.t = setTimeout(() => U.an && safe(rechne), ms);
  };

  // ---------------- the panel ----------------
  function monate(g) {
    const M = U.J.monat;
    let h = '';
    for (let m = 0; m < 12; m++) {
      const d = M[m][g].deckung,
        knapp = d < 0.97;
      h += `<button type="button" class="gg-vs-m${knapp ? ' knapp' : ''}${U.monat === m ? ' an' : ''}" data-monat="${m}" title="${VSWETTER.NAME[m]}: ${Math.round(d * 100)} % gedeckt" aria-label="${VSWETTER.NAME[m]}: ${Math.round(d * 100)} Prozent gedeckt"><span><i style="height:${Math.max(4, Math.round(d * 100))}%"></i></span><em>${VSWETTER.KURZ[m][0]}</em></button>`;
    }
    return `<div class="gg-vs-ms">${h}</div>`;
  }
  const WORT = { gut: 'ok', teil: 'warn', fehlt: 'bad' };
  function monatsZeile() {
    const m = U.monat;
    if (m < 0) return '';
    const e = U.J.monat[m],
      t = VSNUTZ.tage(U.nutz, m).tage,
      W = VSWETTER.M[m],
      L = e.wasser;
    const teile = [
      `<b>${VSWETTER.NAME[m]}</b>, ${t} ${t === 1 ? 'Tag' : 'Tage'} im Garten, ${de(W.Tmin, 0)} bis ${de(W.Tmax, 0)} Grad, ${de(W.sonne, 0)} Stunden Sonne.`,
      `Strom: gebraucht ${de(e.strom.bedarf)} kWh, die Module könnten ${de(e.strom.moeglich)} kWh liefern${e.strom.deckung < 0.97 ? `, gedeckt sind ${Math.round(e.strom.deckung * 100)} %` : ''}.`,
      `Wasser: ${de(L.bedarf, 0)} Liter, davon ${de(L.trink, 0)} zum Trinken und Kochen${L.warm > 0 ? ` und ${de(L.warm, 0)} warm` : ''}${L.deckung < 0.97 ? `, gedeckt sind ${Math.round(L.deckung * 100)} %` : ''}.`,
      e.waerme.kWh > 1
        ? `Wärme: ${de(e.waerme.kWh, 0)} kWh, das sind ${de(e.waerme.holzRm)} Raummeter Holz.`
        : 'Heizen: nicht nötig.',
    ];
    return `<div class="gg-vs-mz">${teile.map(x => `<p>${x}</p>`).join('')}</div>`;
  }
  function linien() {
    return GEW.map(([g, name]) => {
      const A = U.J.antwort[g],
        auf = U.offen === g,
        P = U.P.filter(p => (p.gewerk || gewerkVon(p.wo)) === g);
      return (
        `<section class="gg-vs-l g-${g}${auf ? ' auf' : ''}">` +
        `<button type="button" class="gg-vs-k" data-gew="${g}" aria-expanded="${auf}"><span class="gg-vs-i">${ic(g, 17)}</span><b>${name}</b><span class="gg-chip sm ${WORT[A.lv]}">${esc(A.wort)}</span></button>` +
        `<p class="gg-vs-s">${esc(VSSTUFEN.satz(U.J, g, U.N))}</p>` +
        monate(g) +
        teilHtml(g) + // natur-wasser
        (auf
          ? `<div class="gg-vs-d">${P.length ? P.map(hinweis).join('') : '<p class="gg-note ok"><span>Alles passt zusammen.</span></p>'}${erklaer(g)}</div>`
          : P.some(p => p.lv === 2)
            ? hinweis(P.find(p => p.lv === 2))
            : '') +
        '</section>'
      );
    }).join('');
  }
  const gewerkVon = id => {
    const e = U.N.kanten.find(q => q.id === id),
      k = U.N.knoten.get(id);
    if (k && k.gewerk) return k.gewerk;
    if (!e) return 'strom';
    return ['pv', 'dc12', 'dc48', 'ac230', 'daten'].includes(e.netz)
      ? 'strom'
      : ['heiz', 'rauch'].includes(e.netz)
        ? 'waerme'
        : 'wasser';
  };
  const hinweis = p =>
    `<details class="gg-vs-h lv${p.lv}"${p.wo != null ? ` data-wo="${esc(p.wo)}"` : ''}><summary>${esc(p.text)}</summary><p>${esc(p.warum)}</p></details>`;
  const ERKLAER = {
    strom: [
      [
        'Watt oder Wattstunden?',
        'Watt sagt, wie stark ein Gerät gerade zieht. Wattstunden sagen, wie viel es über die Zeit verbraucht: 60 Watt für 5 Stunden sind 300 Wattstunden. Die Station muss beides können.',
      ],
      [
        'Warum so viel Dach für so wenig Winter?',
        'Ein Modul mit 440 Watt liefert hier im Juni knapp 2 Kilowattstunden am Tag, im Dezember im Schnitt nur etwa 0,2.',
      ],
    ],
    wasser: [
      [
        'Wie viel Wasser ist das?',
        'Hier sind es 25 bis 60 Liter am Tag und Kopf, zu Hause rund 120. Zum Trinken und Kochen braucht man davon nur vier.',
      ],
      [
        'Darf ich das?',
        'Einen Brunnen meldet man vor dem Bohren der unteren Wasserbehörde. Trinkt mehr als die eigene Familie davon, ist auch das Gesundheitsamt dabei.',
      ],
    ],
    waerme: [
      [
        'Warum Holz und nicht Strom?',
        'Ein Raummeter trockenes Holz hat etwa 1500 Kilowattstunden. So viel liefern vier Module in einem ganzen Jahr, und im Winter fast nichts davon.',
      ],
      [
        'Trocken heizen',
        'Frisches Holz ist zur Hälfte Wasser. Zwei Sommer gestapelt gibt es doppelt so viel Wärme und kaum Ruß.',
      ],
    ],
  };
  const erklaer = g =>
    (ERKLAER[g] || [])
      .map(([t, x]) => `<details class="gg-vs-h"><summary>${t}</summary><p>${x}</p></details>`)
      .join('');
  function stufen() {
    if (!U.S) return '<p class="gg-leise gg-vs-w">Ich rechne aus, wie groß alles sein muss …</p>';
    const leiter = U.S.filter(s => !s.dazu),
      N = leiter.length,
      fertig = leiter.filter(s => s.steht).length,
      naechste = (leiter.find(s => !s.steht && s.frei && s.fuer) || leiter.find(s => !s.steht && s.frei) || {}).id;
    const zeile = s => {
      const auf = U.stufe ? U.stufe === s.id : s.id === naechste,
        P = s.plan,
        was = P
          ? P.dinge
              .map(d => (d.n > 1 ? d.n + ' × ' : '') + d.name)
              .concat(P.linien.length ? [P.linien.length > 1 ? 'Leitungen' : 'eine Leitung'] : [])
          : [];
      return (
        `<li class="${s.steht ? 'steht' : s.frei ? 'frei' : 'spaeter'}${s.fuer ? '' : ' kaum'}${auf ? ' auf' : ''}">` +
        `<button type="button" class="gg-vs-sk" data-stufe="${s.id}" aria-expanded="${auf}"><span class="nr">${s.steht ? '✓' : s.nr}</span><b>${esc(s.name)}</b><small>${s.steht ? 'steht' : P ? eur(P.eur) : ''}</small></button>` +
        (auf
          ? `<div class="gg-vs-sd"><p>${esc(s.dann)}</p>` +
            (s.steht ? '' : was.length ? `<p class="gg-leise">${esc(was.join(' · '))}</p>` : '') +
            (!s.steht && !s.frei ? `<p class="gg-leise">Davor kommt Stufe ${s.fehltVorher.join(' und ')}.</p>` : '') +
            (!s.steht && !s.fuer ? '<p class="gg-leise">Für Tagesbesuche brauchst du das nicht.</p>' : '') +
            `<div class="gg-row">${s.steht ? '' : `<button type="button" class="gg-btn sm ${s.frei ? 'acc' : ''}" data-ein="${s.id}">Einbauen</button>`}${schaubar(s) ? `<button type="button" class="gg-btn sm" data-schau="${s.id}">Zuschauen</button>` : ''}${s.steht && schaubar(s) ? `<button type="button" class="gg-btn sm" data-zeig="${s.id}">Zeigen</button>` : ''}</div>` +
            `<details class="gg-vs-h"><summary>Warum?</summary><p>${esc(s.warum)}</p></details></div>`
          : '') +
        '</li>'
      );
    };
    return (
      `<div class="gg-vs-kopf"><h5 class="gg-mono">Ausbauen, Stufe für Stufe</h5><span class="gg-leise">${fertig} von ${N} stehen</span></div>` +
      `<ol class="gg-vs-st">${leiter.map(zeile).join('')}</ol>` +
      `<div class="gg-vs-kopf"><h5 class="gg-mono">Und wenn du magst</h5></div>` +
      `<ul class="gg-vs-st gg-vs-dazu">${U.S.filter(s => s.dazu)
        .map(zeile)
        .join('')}</ul>`
    );
  }
  // the planned devices of a step that stand in the draft
  const STUFENART = {
    licht: ['modul', 'station'],
    ofen: ['ofen', 'melder'],
    trinken: ['filter', 'tank', 'pumpe'],
    sommer: ['speicher', 'modul'],
    dusche: ['dusche', 'boiler'],
    klo: ['toilette', 'klaer'],
    werkstatt: ['speicher'],
    frost: ['pumpe'],
    daemmen: ['daemmung'],
    winter: ['modul', 'speicher'],
    giessen: ['regen', 'sprenger'],
    maeher: ['maehroboter'],
    sauna: ['sauna'],
  };
  const geraete = s => {
    const L = STUFENART[s.id] || [];
    return [...U.N.knoten.values()]
      .filter(k => typeof k.id === 'number' && L.includes(k.haus ? k.typ : k.art))
      .sort((a, b) => L.indexOf(a.art) - L.indexOf(b.art));
  };
  const schaubar = s => !!window.GGSCHAU && geraete(s).length > 0;
  function heuteHtml() {
    const h = U.heute,
      reihe = (k, L) =>
        `<div class="gg-row">${L.map(([v, t]) => `<button type="button" class="gg-chip sm${h[k] === v ? ' on' : ''}" data-heute="${k}:${v}" aria-pressed="${h[k] === v}">${t}</button>`).join('')}</div>`;
    return (
      `<details class="gg-vs-heute"${U.heuteAuf ? ' open' : ''}><summary>Was heute schon da ist</summary><p class="gg-leise">Die Größen sind eine Annahme. Stimmt etwas nicht, tippe das Richtige an.</p>` +
      `<label>Solarmodule</label>${reihe('module', [
        [0, 'keine'],
        [1, '1'],
        [2, '2'],
        [4, '4'],
      ])}` +
      `<label>Watt je Modul</label>${reihe('wp', [
        [100, '100'],
        [200, '200'],
        [300, '300'],
        [430, '430'],
      ])}` +
      `<label>Powerstation</label>${reihe('akku', [
        [0, 'keine'],
        [0.5, '0,5 kWh'],
        [1, '1 kWh'],
        [2, '2 kWh'],
      ])}` +
      `<label>Pumpe am Brunnen</label>${reihe('pumpe', [
        ['strom', 'elektrisch'],
        ['hand', 'von Hand'],
        ['keine', 'keine'],
      ])}` +
      `<label>Tischfilter</label>${reihe('filter', [
        [true, 'ja'],
        [false, 'nein'],
      ])}` +
      `<label>Ofen im Bungalow</label>${reihe('ofen', [
        [true, 'ja'],
        [false, 'nein'],
      ])}</details>`
    );
  }
  function linieHtml() {
    if (!U.linie) return '';
    const e = U.N && U.N.kanten.find(q => q.id === U.linie);
    if (!e) return '';
    const F = GGVSPLAN.fluss(U.N, U.J, e),
      T = VSKERN.NETZ[e.netz];
    return (
      `<section class="gg-vs-leit" style="--c:${T.farbe}"><header><i></i><b>${esc(T.name)}</b><button type="button" class="gg-sq sm" data-leit="zu" title="Schließen" aria-label="Schließen">×</button></header>` +
      `<p>${esc(F.von)} → ${esc(F.nach)}</p><p>${esc(F.text)}</p><p class="gg-leise">${esc(F.lage)}</p>` +
      `<div class="gg-row">${T.q.map(q => `<button type="button" class="gg-chip sm${q === e.q ? ' on' : ''}" data-q="${q}">${String(q).replace('.', ',')}${T.einheit === 'DN' ? ' mm' : ' mm²'}</button>`).join('')}</div>` +
      (window.VSSUI ? window.VSSUI.messwerte(U.N, e.id) : '') + // natur-strom: what a meter shows there, what happens when the wire is too thin
      `<div class="gg-row">${e.weg === 'erde' && window.GGSCHAU ? '<button type="button" class="gg-btn sm acc" data-leit="schau">Zuschauen</button>' : ''}<button type="button" class="gg-btn sm" data-leit="neu">Weg neu suchen</button><button type="button" class="gg-btn sm" data-leit="weg">Entfernen</button></div></section>`
    );
  }
  function zeichne() {
    if (!U.an || !U.el || !U.J) return;
    const n = U.nutz,
      b = U.el.querySelector('.gg-vs-b');
    const h =
      `<div class="gg-vs-fr"><label class="gg-mono">Wie oft bist du da?</label><div class="gg-row">${VSNUTZ.WIE.map(w => `<button type="button" class="gg-chip sm${w.id === n.wie ? ' on' : ''}" data-wie="${w.id}" aria-pressed="${w.id === n.wie}" title="${esc(w.text)}">${w.name}</button>`).join('')}</div>` +
      `<label class="gg-mono">Wie viele?</label><div class="gg-row">${[1, 2, 3, 4, 5, 6].map(i => `<button type="button" class="gg-chip sm gg-vs-z${i === n.leute ? ' on' : ''}" data-leute="${i}" aria-pressed="${i === n.leute}">${i}</button>`).join('')}</div></div>` +
      linieHtml() +
      linien() +
      monatsZeile() +
      `<button type="button" class="gg-btn gg-vs-tagk" data-tag>${U.tag ? 'Tag schließen' : 'Was passiert an einem dunklen Januartag?'}</button><div class="gg-vs-tag"${U.tag ? '' : ' hidden'}></div>` +
      stufen() +
      heuteHtml() +
      `<p class="gg-fein">Wetter: ${esc(VSWETTER.QUELLE)}. Verbrauch, Preise und Größen von heute sind Annahmen, Stand Dezember 2026.</p>`;
    if (h === U.html) return;
    U.html = h;
    const y = b.scrollTop,
      tag = b.querySelector('.gg-vs-tag');
    b.innerHTML = h;
    // (the running day keeps its picture)
    if (U.tag && tag && tag.childNodes.length) b.querySelector('.gg-vs-tag').replaceWith(tag);
    b.scrollTop = y;
    GGVSPLAN.zeig({ N: U.N, linie: U.linie });
  }

  // ---------------- what a trade adds to its line (natur-wasser) ----------------
  // GGVS.teil('wasser', { html(N, nutz, J), klick(button, N, nutz), eingabe(input, N, nutz) }) – its buttons and inputs carry data-vst="wasser"
  const TEILE = {};
  const teilHtml = g => (TEILE[g] ? safe(() => TEILE[g].html(U.N, U.nutz, U.J), '') || '' : '');
  // devices and lines put together elsewhere, in one step of „Rückgängig“: P { dinge, linien, weg: [ids that make room] }
  function setze(P, name) {
    if (!P || (!P.dinge.length && !P.linien.length)) return [];
    lies();
    const ids = GBAU.mehrere(add => {
      for (const id of P.weg || []) {
        const L = GBAU.state.items,
          i = L.findIndex(q => q.id === id);
        if (i >= 0) L.splice(i, 1);
        // its lines go with it
        for (let k = L.length - 1; k >= 0; k--)
          if (L[k].typ === 'leitung' && L[k].o && [L[k].o.von, L[k].o.nach].some(e => e && e[0] === id)) L.splice(k, 1);
      }
      setzeStufe(add, P);
    });
    toast(`„${name}“ steht im Entwurf. Rückgängig mit Strg+Z.`, 3200);
    if (U.an) rechne();
    const erst = ids.map(i => GBAU.state.items.find(q => q.id === i)).filter(q => q && q.typ !== 'leitung');
    if (erst.length) blick(erst);
    KERN.emit('ggvs:eingebaut', { stufe: name, ids });
    return ids;
  }

  // ---------------- installing a step ----------------
  function setzeStufe(add, P) {
    const F = GGVSORT.neu(graph()),
      neu = new Map(); // art → ids, in the order they were set
    const wer = new Map(); // a device of the step → its ids in the draft
    for (const d of P.dinge) {
      let I;
      if (d.aendern) {
        const it = GBAU.state.items.find(q => q.id === d.aendern);
        if (it) it.o = Object.assign({}, it.o, d.o);
        I = [d.aendern];
      } else {
        const L = d.art === 'modul' ? F.reihe(d) : Array.from({ length: d.n }, () => F.setze(d));
        I = L.filter(Boolean).map(q => add({ typ: q.typ, x: q.x, y: q.y, az: q.az, o: q.o || {} }));
      }
      wer.set(d, I);
      neu.set(d.art, (neu.get(d.art) || []).concat(I));
    }
    // the lines: every one sees the trenches of those before it
    const legen = (netz, von, nach) => {
      const M = graph(),
        // „strom“: the kind the device itself asks for
        n =
          netz === 'strom'
            ? (
                ((M.knoten.get(nach) || {}).anschl || []).find(a => ['ac230', 'dc12', 'dc48'].includes(a.netz)) || {
                  netz: 'ac230',
                }
              ).netz
            : netz,
        a = anschluss(M, von, n, false),
        b = anschluss(M, nach, n, true);
      if (!a || !b || von === nach) return;
      const l = safe(() => VSKERN.leitung(M, n, a, b), null);
      if (l) add(l);
    };
    // one end: a device of this step, an id, 'haus', 'werkstatt', or kinds in order of preference ('filter|tank|haus')
    const ende = e => {
      if (typeof e === 'number') return e;
      if (typeof e === 'object') return (wer.get(e) || [])[0];
      const M = graph();
      for (const art of e.split('|')) {
        if (art === 'haus') return M.wohnen && M.wohnen.id;
        if (art === 'werkstatt') return 'b:werkstatt';
        if (art.startsWith('b:')) return M.knoten.has(art) ? art : null;
        const da = [...M.knoten.values()]
            .filter(q => q.art === art && typeof q.id === 'number' && !(q.w && q.w.tisch))
            .sort((a, b) => (b.w.kwh || 0) - (a.w.kwh || 0))[0],
          k = (neu.get(art) || [])[0] || (da && da.id);
        if (k) return k;
      }
      return null;
    };
    for (const l of P.linien) {
      const a = ende(l.von),
        b = ende(l.nach);
      if (a != null && b != null) legen(l.netz, a, b);
    }
    // natur-strom: a new store that does not stand in or at the house gets its line to it
    for (const id of neu.get('speicher') || []) {
      const M = graph(),
        k = M.knoten.get(id),
        h = M.wohnen;
      if (k && h && k.im !== h.id && !M.kanten.some(e => e.netz === 'ac230' && [e.von[0], e.nach[0]].includes(h.id)))
        legen('ac230', id, h.id);
    }
  }
  function einbauen(id) {
    lies();
    const N = graph(),
      P = VSSTUFEN.plan(N, id, U.nutz);
    if (!P || (!P.dinge.length && !P.linien.length)) return [];
    const name = (VSSTUFEN.LISTE.find(s => s.id === id) || {}).name;
    const ids = GBAU.mehrere(add => {
      let Q = P;
      // (power: the shade at the real places may take more than the sum on paper allowed for – then another field joins, all in one step)
      for (let v = 0; v < 4 && Q && (Q.dinge.length || Q.linien.length); v++) {
        setzeStufe(add, Q);
        if (id !== 'winter') break;
        const M = graph();
        M.J = VSKERN.jahr(M, U.nutz);
        if (Math.min(...M.J.monat.map(e => e.strom.deckung)) >= 0.9) break;
        Q = VSSTUFEN.plan(M, id, U.nutz);
      }
    });
    U.stufe = id; // it stays open: „Zuschauen“ and „Zeigen“ stand there now
    toast(`„${name}“ steht im Entwurf. Rückgängig mit Strg+Z.`, 3200);
    if (U.an) rechne();
    const erst = ids.map(i => GBAU.state.items.find(q => q.id === i)).filter(q => q && q.typ !== 'leitung');
    if (erst.length) blick(erst);
    KERN.emit('ggvs:eingebaut', { stufe: id, ids });
    return ids;
  }
  // the free connection of a device for a kind of line; a building takes any
  function anschluss(N, id, netz, ein) {
    const k = N.knoten.get(id);
    if (!k) return null;
    if (k.haus) return [id, netz];
    const L = k.anschl.filter(a => a.netz === netz),
      E = L.filter(q => q.ein === ein),
      // natur-strom: of two inputs for modules the one with less on it
      last = a =>
        N.kanten
          .filter(e => e.netz === 'pv' && e.nach && e.nach[0] === id && e.nach[1] === a.id)
          .reduce((s, e) => s + (((N.knoten.get(e.von[0]) || {}).w || {}).wp || 1), 0),
      a = (netz === 'pv' && E.length > 1 ? E.slice().sort((p, q) => last(p) - last(q))[0] : E[0]) || L[0];
    return a ? [id, a.id] : null;
  }
  // the camera goes where something was set, seen from its freest side – what stands in a building: the building
  function blick(L, sofort) {
    if (!G || !G.on || !window.GGANSICHT || (G.ansichtNow() === 'plan' && !sofort)) return;
    const N = U.N || graph(),
      im = new Set(
        L.map(
          q =>
            (N.knoten.get(q.id) || {}).im ||
            (N.haus.find(h => h.id !== q.id && h.teile.some(f => GBFORM.drin(f, q.x, q.y))) || {}).id ||
            ''
        )
      ),
      // a module on a roof lies over its building: that one is looked at, never the camera under the roof
      dach = L.map(q => N.haus.find(h => h.teile.some(f => GBFORM.drin(f, q.x, q.y)))).find(Boolean),
      eins = im.size === 1 ? [...im][0] : dach ? dach.id : '',
      fokus = String(eins).startsWith('b:')
        ? { art: 'bestand', id: eins.slice(2) }
        : { art: 'bau', id: eins || L[Math.floor(L.length / 2)].id };
    safe(() => G.ansicht('vogel', { fokus }));
  }
  // connecting by hand: from a device to the nearest thing its line fits
  function partner(k, a) {
    const N = U.N || graph(),
      out = [];
    for (const q of N.knoten.values()) {
      if (q.id === k.id || q.heute) continue;
      const da = N.kanten.some(
        e => (e.von[0] === k.id && e.nach[0] === q.id) || (e.nach[0] === k.id && e.von[0] === q.id)
      );
      if (da) continue;
      const ok = q.haus
        ? !['pv', 'dc48', 'rauch'].includes(a.netz) && q.id !== k.im && q.key !== 'greenhouse'
        : q.anschl.some(b => b.netz === a.netz && (b.ein !== a.ein || a.netz === 'pv'));
      if (ok) out.push({ k: q, d: Math.hypot(q.p[0] - k.p[0], q.p[1] - k.p[1]) + (q.haus ? 6 : 0) });
    }
    return out.sort((x, y) => x.d - y.d).slice(0, 3);
  }
  function verbinde(id, an, ziel) {
    lies();
    const N = graph(),
      k = N.knoten.get(id),
      a = k && k.anschl.find(q => q.id === an);
    if (!a) return 0;
    const z = anschluss(N, ziel, a.netz, !a.ein);
    if (!z) return 0;
    const l = a.ein ? VSKERN.leitung(N, a.netz, z, [id, an]) : VSKERN.leitung(N, a.netz, [id, an], z);
    if (!l) return 0;
    const r = GBAU.mehrere(add => add(l))[0];
    GBAU.select(id);
    return r;
  }

  // ---------------- clicks ----------------
  function klick(ev) {
    const t = ev.target,
      hat = k => t.closest(`[data-${k}]`);
    let b;
    // natur-wasser: what a trade has added
    if ((b = hat('vst')) && TEILE[b.dataset.vst]) {
      if (b.tagName !== 'INPUT') safe(() => TEILE[b.dataset.vst].klick(b, U.N, U.nutz));
      return b.tagName === 'INPUT' ? undefined : zeichne();
    }
    if ((b = hat('vs')) && b.dataset.vs === 'zu') return zu();
    if ((b = hat('wie'))) {
      U.nutz = VSNUTZ.ok({ wie: b.dataset.wie, leute: U.nutz.leute });
      merke();
      return rechne();
    }
    if ((b = hat('leute'))) {
      U.nutz = VSNUTZ.ok({ wie: U.nutz.wie, leute: +b.dataset.leute });
      merke();
      return rechne();
    }
    if ((b = hat('monat'))) {
      U.monat = U.monat === +b.dataset.monat ? -1 : +b.dataset.monat;
      return zeichne();
    }
    if ((b = hat('gew'))) {
      U.offen = U.offen === b.dataset.gew ? '' : b.dataset.gew;
      return zeichne();
    }
    if ((b = hat('ein'))) return void einbauen(b.dataset.ein);
    if ((b = hat('schau'))) {
      const s = U.S.find(q => q.id === b.dataset.schau),
        k = geraete(s).pop();
      if (k) {
        zu();
        window.GGSCHAU.starte(k.id, { art: 'zuschauen' });
      }
      return;
    }
    if ((b = hat('zeig'))) {
      const L = geraete(U.S.find(q => q.id === b.dataset.zeig)).map(k => k.it);
      if (L.length) blick(L, true);
      return;
    }
    if ((b = hat('stufe'))) {
      U.stufe = U.stufe === b.dataset.stufe ? '-' : b.dataset.stufe;
      return zeichne();
    }
    if ((b = hat('heute'))) {
      const [k, v] = b.dataset.heute.split(':');
      U.heute = VSKERN.heuteOk(
        Object.assign({}, U.heute, {
          [k]: v === 'true' ? true : v === 'false' ? false : Number.isFinite(+v) && v !== '' ? +v : v,
        })
      );
      U.heuteAuf = true;
      merke();
      return rechne();
    }
    if (hat('tag')) {
      U.tag = !U.tag;
      zeichne();
      if (U.tag) GGVSTAG.auf(U.el.querySelector('.gg-vs-tag'), U.N, U.nutz);
      else GGVSTAG.zu();
      return;
    }
    if ((b = hat('q')) && U.linie) return void GBAU.setOpt(U.linie, 'q', +b.dataset.q);
    if ((b = hat('leit'))) {
      const id = U.linie,
        e = U.N.kanten.find(q => q.id === id);
      if (b.dataset.leit === 'schau') {
        zu();
        return void window.GGSCHAU.starte(id, { art: 'zuschauen' });
      }
      if (b.dataset.leit !== 'neu') U.linie = 0;
      if (b.dataset.leit === 'weg') GBAU.remove(id);
      if (b.dataset.leit === 'neu' && e) {
        const l = VSKERN.leitung(graph(), e.netz, e.von, e.nach);
        if (l) GBAU.setze(id, { x: l.x, y: l.y, az: l.az, f: l.o.f, weg: l.o.weg, tief: l.o.tief, hand: false });
      }
      return zeichne();
    }
    if ((b = hat('wo')) && t.closest('summary')) {
      const id = +b.dataset.wo;
      if (U.N.kanten.some(e => e.id === id)) linie(id);
      else if (GBAU.state.items.some(q => q.id === id)) GBAU.select(id);
    }
  }
  function linie(id) {
    U.linie = U.linie === id ? 0 : id;
    if (U.an) {
      zeichne();
      GGVSPLAN.zeig({ N: U.N, linie: U.linie });
      const c = U.el.querySelector('.gg-vs-leit');
      if (c) c.scrollIntoView({ block: 'nearest' });
    }
    return U.linie;
  }
  function panel() {
    if (U.el) return;
    const el = document.createElement('aside');
    el.id = 'ggvs';
    el.setAttribute('aria-label', 'Versorgung: Strom, Wasser, Wärme');
    el.innerHTML = `<header class="gg-vs-t">${ic('stecker', 18)}<b>Versorgung</b><button type="button" class="gg-sq sm" data-vs="zu" title="Schließen (Esc)" aria-label="Schließen">×</button></header><div class="gg-vs-b"></div>`;
    (G && G.el && G.el.bib ? G.el.bib : stage.lastChild).after(el);
    U.el = el;
    el.addEventListener('click', klick);
    // natur-wasser: a slider or a number of a trade's own part; let go: the panel as a whole
    for (const k of ['input', 'change'])
      el.addEventListener(k, e => {
        const T = TEILE[e.target.dataset && e.target.dataset.vst];
        if (!T || !T.eingabe) return;
        safe(() => T.eingabe(e.target, U.N, U.nutz, k));
        if (k === 'change') zeichne();
      });
    el.addEventListener(
      'toggle',
      e => e.target.classList && e.target.classList.contains('gg-vs-heute') && (U.heuteAuf = e.target.open),
      true
    );
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => {
      const b = e.detail > 0 && e.target.closest('button,summary');
      if (b && document.activeElement === b) b.blur();
    });
  }
  // was: 'tag' – at once with the day hour by hour
  function auf(was) {
    if (was === 'tag' && !U.tag) {
      U.wunsch = true;
      if (U.an) spaeter(0);
    }
    if (U.an) return true;
    if (window.GGASSI && window.GGASSI.ende) safe(() => window.GGASSI.ende());
    lies();
    panel();
    U.an = true;
    U.html = '';
    U.el.hidden = false;
    document.body.dataset.ggvs = '1';
    if (G) {
      G.arm(null);
      G.waehle(null);
      G.neu();
    }
    U.el.querySelector('.gg-vs-b').innerHTML = '<p class="gg-leise gg-vs-w">Ich rechne ein Jahr durch …</p>';
    requestAnimationFrame(() => setTimeout(() => U.an && safe(rechne), 0));
    return true;
  }
  function zu() {
    if (!U.an) return false;
    U.an = false;
    U.tag = U.wunsch = false;
    U.linie = 0;
    GGVSTAG.zu();
    clearTimeout(U.t);
    clearTimeout(U.t2);
    U.el.hidden = true;
    document.body.dataset.ggvs = '';
    GGVSPLAN.zeig(null);
    if (G) G.neu();
    return true;
  }
  // ---------------- a device in the properties: which product, what it hangs on ----------------
  const ding = s => (s && s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) || null : null);
  function eigHtml(it) {
    const T = GBKAT.typ(it.typ),
      o = GBKAT.opts(it.typ, it.o),
      N = graph(),
      k = N.knoten.get(it.id);
    if (!k) return '';
    U.N = U.N && U.an ? U.N : N;
    let h = '<h5 class="gg-mono">Versorgung</h5>';
    if (T.vs.produkte && T.vs.produkte.length > 1)
      h += `<div class="gg-vs-pr">${VSPROD.liste(T.vs.produkte, T.vs.gewerk)
        .map(
          p =>
            `<button type="button" class="${p.key === o.produkt ? 'on' : ''}" data-vsp="${esc(p.key)}" aria-pressed="${p.key === o.produkt}"><b>${esc(p.name)}</b><small>${VSPROD.KL[p.kl] || ''} · ${eur(p.eur)}</small></button>`
        )
        .join('')}</div>`;
    const E = N.kanten.filter(e => e.von[0] === it.id || e.nach[0] === it.id);
    if (E.length)
      h += `<p class="gg-leise">Angeschlossen: ${esc(E.map(e => N.knoten.get(e.von[0] === it.id ? e.nach[0] : e.von[0]).name).join(', '))}</p>`;
    const frei = [];
    for (const a of k.anschl) {
      if (E.some(e => (e.von[0] === it.id && e.von[1] === a.id) || (e.nach[0] === it.id && e.nach[1] === a.id)))
        continue;
      const P = partner(k, a)[0];
      if (P)
        frei.push(
          `<button type="button" class="gg-btn sm" data-vsv="${esc(a.id)}|${esc(P.k.id)}" style="--c:${VSKERN.NETZ[a.netz].farbe}"><i class="gg-vs-pkt"></i>${esc(VSKERN.NETZ[a.netz].name)} zu ${esc(P.k.name)}</button>`
        );
    }
    if (frei.length) h += `<div class="gg-row gg-vs-frei">${frei.slice(0, 4).join('')}</div>`;
    h += `<button type="button" class="gg-btn sm" data-vsauf>${ic('stecker', 13)}Versorgung zeigen</button>`;
    return h;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    G = GG;
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'versorgung',
        order: 28,
        html: () => ic('stecker', 15) + '<span>Versorgung</span>',
        klick: () => (U.an ? zu() : auf()),
        an: () => U.an,
      });
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'versorgung',
        order: 12,
        fuer: s => {
          const it = ding(s),
            T = it && GBKAT.typ(it.typ);
          return !!(T && T.vs);
        },
        html: s => eigHtml(ding(s)),
        klick: (t, s) => {
          const p = t.closest('[data-vsp]'),
            v = t.closest('[data-vsv]');
          if (p) GBAU.setOpt(s.id, 'produkt', p.dataset.vsp);
          else if (v) {
            const [a, z] = v.dataset.vsv.split('|');
            verbinde(s.id, a, /^\d+$/.test(z) ? +z : z);
          } else if (t.closest('[data-vsauf]')) auf();
        },
      });
    if (GG.taste)
      GG.taste('escape', () => (U.linie ? (linie(U.linie), true) : zu()), { wenn: () => U.an, fenster: 'ggvs' });
    if (GG.hilfe)
      GG.hilfe.zeile({
        id: 'versorgung',
        order: 7,
        was: 'Versorgung',
        wie: 'Oben „Werkzeuge“, darin „Versorgung“: Strom, Wasser und Wärme für den Garten, Stufe für Stufe. Eine Leitung anklicken zeigt, was darin fließt.',
      });
    KERN.on('gg:modus', d => {
      if (d && !d.on) zu();
    });
    for (const k of ['gbau:geaendert', 'gbau:entwurf', 'phase']) KERN.on(k, () => U.an && spaeter());
  });
  return {
    auf,
    zu,
    einbauen,
    setze, // natur-wasser
    teil: (g, T) => (TEILE[g] = T), // natur-wasser
    verbinde,
    linie,
    rechne,
    graph: () => (lies(), graph()),
    get an() {
      return U.an;
    },
    get stand() {
      return { N: U.N, J: U.J, S: U.S, P: U.P, ms: U.ms, ms2: U.ms2, nutz: U.nutz, heute: U.heute, linie: U.linie };
    },
    nutzung(n) {
      lies();
      U.nutz = VSNUTZ.ok(n);
      merke();
      if (U.an) rechne();
    },
  };
})();
window.GGVS = GGVS;

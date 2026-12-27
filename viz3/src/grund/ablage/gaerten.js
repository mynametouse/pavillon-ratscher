// ===================== planer: „Meine Gärten“, the page one starts from (GAERTEN) =====================
// Every garden of this browser as a small site plan with its name; rename, copy, share, go back to an earlier state, throw away and take back; the three examples to try.
// What is kept and how: ablage.js. Every word that may come from somebody else goes in as text, never as HTML.
//   const g = GAERTEN.baue(el, { oeffne(paket), neu(), beispiele: 'beispiele/' })
//     oeffne   gets a checked packet with a name of its own on the shelf; whoever plans in it calls ABLAGE.schreib(paket) after every change (an example is kept from then on)
//     neu      „Neuer Garten“: the way to a new property begins
//   g.zeichne() shows what is there now (it also follows the shelf by itself)       g.melde(text, knopf?, fn?) a line at the bottom       g.weg()
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { GGSTAENDEREIN } from '../../gg/gg_staende_rein.js'; // „gestern, 21:14“
import { ABLAGE } from './ablage.js';
import { RISS } from './ablage_riss.js';
import { TEILEN } from './teilen.js';
import { GAERTENSTIL } from './gaerten_stil.js';
export const GAERTEN = (() => {
  const wann = t => GGSTAENDEREIN.wann(t, Date.now());
  // the examples (viz3/planer/beispiele/<b>.json) and what one finds there
  const BEISPIELE = () => [
    ['eben', T('Eben und sandig, mit Obstbäumen und Hecke')],
    ['hang', T('Am Hang, mit Mauer und Bach')],
    ['l-form', T('Um die Ecke, mit großem Walnussbaum')],
  ];
  // an element: E('p', { class: 'x', onclick: fn }, 'text', other elements …)
  function E(was, o = {}, ...kinder) {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o))
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    e.append(...kinder.filter(k => k != null && k !== false));
    return e;
  }
  const zeichen = (pfad, g = 16) => {
    const h = document.createElement('span');
    h.style.display = 'contents';
    h.innerHTML = `<svg width="${g}" height="${g}" viewBox="0 0 16 16" aria-hidden="true">${pfad}</svg>`; // (only the two signs below)
    return h.firstChild;
  };
  const MEHR = '<circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/>',
    ZU = '<path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
  // a plot nobody has measured yet, drawn like the plans beside it
  const LEER =
    '<svg viewBox="0 0 320 214" aria-hidden="true"><path class="gp-luft" d="M92 44L214 36L236 152L104 176Z" fill="#cddab2" fill-opacity=".55" stroke="#23241f" stroke-width="1.4"/>' +
    '<g fill="#fff" stroke="#23241f"><circle cx="92" cy="44" r="3"/><circle cx="214" cy="36" r="3"/><circle cx="236" cy="152" r="3"/><circle cx="104" cy="176" r="3"/></g>' +
    '<path d="M162 84v42m-21-21h42" stroke="#23241f" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const plan = svg => E('span', { class: 'gp-plan' }, E('img', { src: RISS.bild(svg), alt: '', draggable: 'false' }));

  function baue(el, { oeffne, neu, beispiele = 'beispiele/' } = {}) {
    if (!document.getElementById('gp-gaerten-stil'))
      document.head.append(E('style', { id: 'gp-gaerten-stil' }, GAERTENSTIL));
    const wurzel = E('section', { class: 'gp-gaerten', 'data-zieh': T('Garten-Datei hier loslassen') }),
      ab = new AbortController(),
      Z = { nenne: '', bsp: [], lauf: 0 };
    el.append(wurzel);

    // ---------------- a line at the bottom ----------------
    let meld = null,
      meldT = 0;
    const meldWeg = () => {
      clearTimeout(meldT);
      if (meld) meld.remove();
      meld = null;
    };
    function melde(text, knopf, fn) {
      meldWeg();
      meld = E('div', { class: 'gp-meldung', role: 'status' }, E('span', {}, text));
      if (knopf) meld.append(E('button', { type: 'button', onclick: () => (meldWeg(), fn()) }, knopf));
      const an = () => (meldT = setTimeout(meldWeg, knopf ? 12000 : 7000));
      // (it waits as long as the mouse is on it)
      meld.addEventListener('mouseenter', () => clearTimeout(meldT));
      meld.addEventListener('mouseleave', an);
      (wurzel.querySelector('dialog[open]') || wurzel).append(meld);
      an();
    }

    // ---------------- windows ----------------
    function fenster(titel, ...inhalt) {
      const d = E(
        'dialog',
        { 'aria-label': titel },
        E('h3', {}, titel),
        E(
          'button',
          { type: 'button', class: 'gp-zu', 'aria-label': T('Schließen'), onclick: () => d.close() },
          zeichen(ZU)
        ),
        ...inhalt
      );
      d.addEventListener('close', () => {
        if (meld && d.contains(meld)) wurzel.append(meld);
        d.remove();
      });
      // (a click beside it closes it)
      d.addEventListener('click', e => e.target === d && d.close());
      wurzel.append(d);
      d.showModal();
      return d;
    }
    const zeile = (svg, name, unten, knopf) =>
      E(
        'div',
        { class: 'gp-zeile' },
        plan(svg),
        E('div', {}, E('div', { class: 'gp-name' }, name), E('div', { class: 'gp-daten' }, E('span', {}, unten))),
        knopf
      );
    function teile(k) {
      const d = fenster(
        T('„{name}“ teilen', { name: k.name }),
        E(
          'div',
          { class: 'gp-weg' },
          E('b', {}, T('Als Datei')),
          E('p', {}, T('Zum Verschicken oder Aufheben. Geöffnet wird sie hier mit „Garten-Datei öffnen“.')),
          E(
            'button',
            { type: 'button', class: 'gp-knopf', 'data-tu': 'datei', onclick: () => sichere([k.id], d) },
            T('Datei sichern')
          )
        ),
        E('p', { class: 'gp-klein' }, T('Wer den Garten bekommt, sieht auch, wo das Grundstück liegt.'))
      );
    }
    async function fruehere(k) {
      const S = await ABLAGE.staende(k.id);
      const d = fenster(
        T('Frühere Stände von „{name}“', { name: k.name }),
        ...S.map(s =>
          zeile(
            s.bild,
            wann(s.t),
            s.name === k.name ? T('{f} m²', { f: s.flaeche }) : s.name,
            E('button', { type: 'button', class: 'gp-knopf', 'data-stand': s.t, onclick: () => zurueck(k, s.t, d) }, T('Zurückholen')) // prettier-ignore
          )
        ),
        E(
          'p',
          { class: 'gp-klein' },
          T('Dein jetziger Stand geht dabei nicht verloren, er steht danach in dieser Liste.')
        )
      );
    }
    async function zurueck(k, t, d) {
      const r = await ABLAGE.stand(k.id, t);
      d.close();
      melde(r.ok ? T('Der Stand von {wann} ist zurück.', { wann: wann(t) }) : T('Dieser Stand ließ sich nicht zurückholen.')); // prettier-ignore
    }
    async function korb() {
      const K = await ABLAGE.geloescht(),
        d = fenster(
          T('Gelöschte Gärten'),
          ...K.map(k =>
            zeile(
              k.bild,
              k.name,
              T('gelöscht {wann}', { wann: wann(k.weg) }),
              E('button', { type: 'button', class: 'gp-knopf', 'data-hole': k.id, onclick: () => (d.close(), ABLAGE.hole(k.id)) }, T('Zurückholen')) // prettier-ignore
            )
          ),
          E('p', { class: 'gp-klein' }, T('Nach 30 Tagen sind sie endgültig weg.'))
        );
    }

    // ---------------- files ----------------
    async function sichere(ids, d) {
      const L = (await Promise.all(ids.map(id => ABLAGE.lies(id)))).filter(Boolean);
      if (!L.length) return melde(T('Dieser Garten ließ sich nicht öffnen.'));
      const name = TEILEN.lade(TEILEN.alsDatei(L.length === 1 ? L[0] : L));
      if (d) d.close();
      melde(T('Gesichert als {name}, im Ordner für Downloads.', { name }));
    }
    const wahl = E('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => (nimm([...wahl.files]), (wahl.value = '')) }); // prettier-ignore
    // files that came in: each garden beside the others, none in the place of another
    async function nimm(F) {
      const neue = [],
        sag = [];
      let da = null;
      for (const f of F.slice(0, 20)) {
        const r = await TEILEN.ausDatei(f);
        sag.push(...r.fehler, ...r.hinweise.slice(0, 2));
        for (const p of r.pakete) {
          const id = await ABLAGE.habe(p);
          if (id) da = p.name;
          else if ((await ABLAGE.schreib(p)).id) neue.push(p.name);
        }
      }
      if (neue.length === 1) sag.unshift(T('„{name}“ liegt jetzt bei deinen Gärten.', { name: neue[0] }));
      else if (neue.length) sag.unshift(T('{n} Gärten sind dazugekommen.', { n: neue.length }));
      else if (da) sag.unshift(T('„{name}“ hast du schon.', { name: da }));
      if (sag.length) melde(sag.join(' '));
    }

    // ---------------- one garden ----------------
    let menueZu = null;
    function menue(k, knopf) {
      if (menueZu) return menueZu();
      const tun = {
        nenne: [T('Umbenennen'), () => benenne(k)],
        kopiere: [T('Kopieren'), () => ABLAGE.kopiere(k.id)],
        teile: [T('Teilen'), () => teile(k)],
        ...(k.staende ? { staende: [T('Frühere Stände'), () => fruehere(k)] } : {}),
        weg: [T('Löschen'), () => loesche(k)],
      };
      const M = E('div', { class: 'gp-menue', role: 'menu' }),
        zu = zurueck => {
          M.remove();
          menueZu = null;
          knopf.setAttribute('aria-expanded', 'false');
          document.removeEventListener('pointerdown', raus, true);
          if (zurueck) knopf.focus();
        },
        raus = e => !M.contains(e.target) && !knopf.contains(e.target) && zu();
      for (const [tu, [text, fn]] of Object.entries(tun))
        M.append(E('button', { type: 'button', role: 'menuitem', 'data-tu': tu, class: tu === 'weg' && 'gp-schlimm', onclick: () => (zu(), fn()) }, text)); // prettier-ignore
      M.addEventListener('keydown', e => {
        const B = [...M.children],
          i = B.indexOf(document.activeElement),
          j = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: B.length - 1 }[e.key];
        if (e.key === 'Escape' || e.key === 'Tab') zu(true);
        else if (j === undefined) return;
        else B[(j + B.length) % B.length].focus();
        e.preventDefault();
        e.stopPropagation();
      });
      knopf.after(M);
      knopf.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', raus, true);
      menueZu = zu;
      // (at the lower edge of the window it opens upwards)
      if (M.getBoundingClientRect().bottom > innerHeight - 6) Object.assign(M.style, { top: 'auto', bottom: '46px' });
      M.firstChild.focus();
    }
    async function loesche(k) {
      await ABLAGE.weg(k.id);
      melde(T('„{name}“ ist gelöscht.', { name: k.name }), T('Rückgängig'), () => ABLAGE.hole(k.id));
    }
    async function zeige(k) {
      const p = await ABLAGE.lies(k.id);
      if (p) oeffne(p);
      else melde(T('Dieser Garten ließ sich nicht öffnen. Lade die Seite neu und versuche es noch einmal.'));
    }
    // the caption becomes a field for the name; Enter or a click elsewhere keeps it, Escape does not
    function benenne(k) {
      const alt = wurzel.querySelector(`.gp-blatt[data-id="${CSS.escape(k.id)}"] .gp-unter`);
      if (!alt) return;
      Z.nenne = k.id;
      const fertig = ja => {
        if (Z.nenne !== k.id) return;
        Z.nenne = '';
        const name = feld.value.trim(),
          neu = ja && name && name !== k.name;
        // (at once, not when the shelf has answered)
        if (neu) alt.querySelector('.gp-name').textContent = name;
        feld.parentNode.replaceWith(alt);
        if (neu) ABLAGE.nenne(k.id, name);
        else zeichne();
      };
      const feld = E('input', {
        class: 'gp-namefeld',
        type: 'text',
        maxlength: 80,
        'aria-label': T('Name des Gartens'),
        onblur: () => fertig(true),
        onkeydown: e => {
          if (e.key === 'Enter') fertig(true);
          if (e.key === 'Escape') fertig(false);
        },
      });
      feld.value = k.name;
      alt.replaceWith(E('div', { class: 'gp-unter' }, feld));
      feld.select();
    }
    function blatt(k) {
      const mehr = E(
        'button',
        { type: 'button', class: 'gp-mehr', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': T('Mehr zu {name}', { name: k.name }), onclick: () => menue(k, mehr) }, // prettier-ignore
        zeichen(MEHR)
      );
      return E(
        'article',
        { class: 'gp-blatt', 'data-id': k.id },
        E(
          'button',
          {
            type: 'button',
            class: 'gp-auf',
            'aria-label': T('{name} öffnen', { name: k.name }),
            onclick: () => zeige(k),
          },
          plan(k.bild)
        ),
        E(
          'div',
          { class: 'gp-unter' },
          E('div', { class: 'gp-name', title: k.name }, k.name),
          E(
            'div',
            { class: 'gp-daten' },
            E('span', {}, T('{f} m²', { f: k.flaeche })),
            E('span', {}, wann(k.geaendert))
          ),
          mehr
        )
      );
    }

    // ---------------- the examples ----------------
    const holeBeispiele = () =>
      Promise.all(
        BEISPIELE().map(async ([b, text]) => {
          try {
            const p = GRUND.lies(await (await fetch(`${beispiele}${b}.json`)).text()).paket;
            return p && { b, text, p, bild: RISS.svg(p) };
          } catch (e) {
            return null;
          }
        })
      );
    const beispiel = (q, gross) =>
      E(
        'article',
        { class: 'gp-beispiel', 'data-b': q.b },
        E(
          'button',
          { type: 'button', class: 'gp-auf', onclick: () => oeffne({ ...JSON.parse(JSON.stringify(q.p)), id: ABLAGE.neueId() }) }, // prettier-ignore
          plan(q.bild),
          E(
            gross ? 'div' : 'span',
            { class: gross ? 'gp-unter' : 'gp-neben' },
            E('div', { class: 'gp-name' }, q.p.name),
            E('div', { class: 'gp-daten' }, E('span', {}, q.text))
          )
        )
      );

    // ---------------- the page ----------------
    async function zeichne() {
      const lauf = ++Z.lauf,
        [K, weg, z] = await Promise.all([ABLAGE.liste(), ABLAGE.geloescht(), ABLAGE.zustand()]);
      if (lauf !== Z.lauf || ab.signal.aborted) return; // (a newer call is on its way)
      if (menueZu) menueZu();
      const neuB = E('button', { type: 'button', class: 'gp-neu', onclick: () => neu() });
      neuB.innerHTML = `<span class="gp-plan">${LEER}</span>`;
      neuB.append(
        E(
          'div',
          { class: 'gp-unter' },
          E('div', { class: 'gp-name' }, T('Neuer Garten')),
          E('div', { class: 'gp-daten' }, E('span', {}, T('Ort suchen, Grundstück anklicken')))
        )
      );
      const sichern = E('button', { type: 'button', 'data-tu': 'alle', onclick: () => sichere(K.map(k => k.id)) }, T('Alle als Datei sichern')); // prettier-ignore
      sichern.className = z.text ? 'gp-knopf' : 'gp-text';
      const S = [
        E(
          'header',
          { class: 'gp-kopf' },
          E('h2', {}, K.length ? T('Meine Gärten') : T('Welchen Garten möchtest du planen?')),
          E('button', { type: 'button', class: 'gp-knopf', 'data-tu': 'oeffne', onclick: () => wahl.click() }, T('Garten-Datei öffnen')) // prettier-ignore
        ),
        z.text && E('div', { class: 'gp-hinweis', role: 'status' }, E('p', {}, z.text), K.length > 0 && sichern),
        E('div', { class: 'gp-reihe' }, neuB, ...K.map(blatt), ...(K.length ? [] : Z.bsp.map(q => beispiel(q, true)))),
        K.length > 0 && Z.bsp.length > 0 && E('h3', { class: 'gp-zwischen' }, T('Zum Ausprobieren')),
        K.length > 0 && E('div', { class: 'gp-schmal' }, ...Z.bsp.map(q => beispiel(q, false))),
        E(
          'footer',
          { class: 'gp-fuss' },
          K.length > 0 && !z.text && E('span', {}, T('Deine Gärten liegen nur in diesem Browser.')),
          K.length > 0 && !z.text && sichern,
          weg.length > 0 && E('button', { type: 'button', class: 'gp-text', 'data-tu': 'korb', onclick: korb }, T('Gelöschte Gärten ({n})', { n: weg.length })) // prettier-ignore
        ),
        wahl,
      ];
      // (what is open stays: a window, the line at the bottom)
      for (const e of [...wurzel.children]) if (!e.matches('dialog,.gp-meldung')) e.remove();
      wurzel.prepend(...S.filter(Boolean));
    }

    // ---------------- a file dropped on the page; coming back from another window ----------------
    const o = { signal: ab.signal },
      hatDatei = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    window.addEventListener('dragover', e => hatDatei(e) && (e.preventDefault(), wurzel.classList.add('gp-zieht')), o);
    window.addEventListener('dragleave', e => !e.relatedTarget && wurzel.classList.remove('gp-zieht'), o);
    window.addEventListener('drop', e => hatDatei(e) && (e.preventDefault(), wurzel.classList.remove('gp-zieht'), nimm([...e.dataTransfer.files])), o); // prettier-ignore
    window.addEventListener('focus', () => !Z.nenne && !menueZu && zeichne(), o);
    const still = ABLAGE.hoer(() => !Z.nenne && zeichne());
    const da = holeBeispiele().then(L => {
      Z.bsp = L.filter(Boolean);
      return zeichne();
    });
    zeichne();
    return {
      da, // everything is shown for the first time
      zeichne,
      melde,
      nimm,
      weg() {
        ab.abort();
        still();
        meldWeg();
        wurzel.remove();
      },
    };
  }
  return { baue };
})();

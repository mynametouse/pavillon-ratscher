// ===================== planer: „Meine Gärten“, the page one starts from (GAERTEN) =====================
// Every garden of this browser as a small site plan with its name; rename, copy, share, go back to an earlier state, throw away and take back; the four examples to try.
// What is kept and how: ablage.js. Every word that may come from somebody else goes in as text, never as HTML.
// A garden somebody sent as a link (…#garten=1.…: teilen.js) is shown first, when the page is built and when such a link is opened in the page that is already there.
// Who has no garden yet sees one: a picture of the planner's own, by day and in the evening, with the field for one's address on it, and the examples below.
//   const g = GAERTEN.baue(el, { oeffne(paket), neu(ort), aendere(id, 'aendern' | 'g'), beispiele: 'beispiele/' })
//     oeffne   gets a checked packet with a name of its own on the shelf; whoever plans in it calls ABLAGE.schreib(paket) after every change (an example is kept from then on)
//     neu      „Neuer Garten“: the way to a new property begins (ort: what was typed into the field, or nothing)
//     aendere  a garden of the shelf (its name there) on the map once more: its border (aendern) or what stands there (g); without it the menu has no such lines
//     film     the product film, if there is one: { datei, dauer, poster, untertitel } (film_fenster.js)
//   g.zeichne() shows what is there now (it also follows the shelf by itself)       g.melde(text, knopf?, fn?) a line at the bottom       g.weg()
// (window.PLANER_NAME: how a website calls itself, planer/erprobung/bauen.py)
// On a website with accounts window.PLANER_KONTO says who is logged in and opens the window for it (planer/konto/konto.js); elsewhere there is none, and nothing here speaks of it.
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { GGSTAENDEREIN } from '../../gg/gg_staende_rein.js'; // „gestern, 21:14“
import { ABLAGE } from './ablage.js';
import { RISS } from './ablage_riss.js';
import { RAUM } from './raum.js';
import { TEILEN } from './teilen.js';
import { TEILFENSTER } from './teilen_fenster.js';
import { GPFENSTER } from './gaerten_fenster.js';
import { FILMFENSTER } from './film_fenster.js';
import { ZURUECK } from './zurueck.js';
import { IDEINGANG } from '../ideen/id_eingang.js';
export const GAERTEN = (() => {
  const { E, knopf, zeichen } = GPFENSTER;
  const wann = t => GGSTAENDEREIN.wann(t, Date.now());
  // the examples (viz3/planer/beispiele/<b>.json) and what one finds there
  const BEISPIELE = () => [
    ['eben', T('Eben und sandig, mit Obstbäumen und Hecke')],
    ['hang', T('Am Hang, mit Mauer und Bach')],
    ['l-form', T('Um die Ecke, mit großem Walnussbaum')],
    ['schrebergarten', T('300 m² mit Laube, mitten in der Anlage')],
  ];
  const MEHR = '<circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/>';
  // a plot nobody has measured yet, drawn like the plans beside it
  const LEER =
    '<svg viewBox="0 0 320 214" aria-hidden="true"><path class="gp-luft" d="M92 44L214 36L236 152L104 176Z" fill="#cddab2" fill-opacity=".55" stroke="#23241f" stroke-width="1.4"/>' +
    '<g fill="#fff" stroke="#23241f"><circle cx="92" cy="44" r="3"/><circle cx="214" cy="36" r="3"/><circle cx="236" cy="152" r="3"/><circle cx="104" cy="176" r="3"/></g>' +
    '<path d="M162 84v42m-21-21h42" stroke="#23241f" stroke-width="2.6" stroke-linecap="round"/></svg>';
  // a picture out of the 3D garden (viz3/planer/beispiele/start/)
  const foto = (src, o = {}) => E('img', { src, alt: '', draggable: 'false', decoding: 'async', ...o });
  const plan = svg => E('span', { class: 'gp-plan' }, E('img', { src: RISS.bild(svg), alt: '', draggable: 'false' }));

  function baue(el, { oeffne, neu, aendere, film, beispiele = 'beispiele/' } = {}) {
    const wurzel = E('section', { class: 'gp-gaerten', 'data-zieh': T('Garten-Datei hier loslassen') }),
      ab = new AbortController(),
      Z = { nenne: '', bsp: [], lauf: 0, gast: 0 },
      W = GPFENSTER.auf(wurzel),
      { fenster, melde } = W,
      idee = IDEINGANG.auf({ W, signal: ab.signal });
    el.append(wurzel);

    // ---------------- windows ----------------
    const FEHLT = () => T('Dieser Garten ließ sich nicht öffnen. Lade die Seite neu und versuche es noch einmal.');
    const zeile = (svg, name, unten, taste) =>
      E(
        'div',
        { class: 'gp-zeile' },
        plan(svg),
        E('div', {}, E('div', { class: 'gp-name' }, name), E('div', { class: 'gp-daten' }, E('span', {}, unten))),
        taste
      );
    async function teile(k) {
      const p = await ABLAGE.lies(k.id);
      if (p) TEILFENSTER.zeig(p, W);
      else melde(FEHLT());
    }
    // a garden that came by a link: looked at first, then taken in beside one's own
    async function empfange() {
      const lauf = ++Z.gast,
        r = TEILEN.ausLink(location.hash),
        p = r && r.paket,
        so = p && (await ABLAGE.habe(p, true)), // here already, as it came …
        id = so || (p && (await ABLAGE.habe(p))), // … or planned in since
        mein = id && (await ABLAGE.lies(id));
      if (!r || lauf !== Z.gast || ab.signal.aborted) return;
      for (const d of wurzel.querySelectorAll('dialog.gp-gast')) d.close();
      // the address is short again once one has decided: loading the page anew does not ask twice (but it leaves alone a link that has come meanwhile)
      let hash = location.hash;
      const kurz = () => {
          if (hash && location.hash === hash) history.replaceState(history.state, '', location.pathname + location.search); // prettier-ignore
          hash = '';
        },
        zu = () => (kurz(), d.close()),
        geh = q => () => (zu(), oeffne(q)),
        nicht = knopf(T('Nicht jetzt'), { tu: 'nicht', onclick: zu });
      let L;
      if (!p)
        L = [T('Dieser Link geht nicht auf'), E('p', {}, r.fehler.join(' ')), [knopf(T('Schließen'), { tu: 'nicht', onclick: zu })]]; // prettier-ignore
      else {
        const was = !mein
          ? T('Öffnest du ihn, liegt er bei deinen Gärten, und du kannst darin planen. Das Original ändert sich nicht.')
          : so
            ? T('Du hast ihn schon.')
            : T('Bei dir liegt er schon als „{name}“, mit allem, was du seitdem geplant hast.', { name: mein.name });
        L = [
          p.name,
          plan(RISS.svg(p, { b: 476, h: 236 })),
          E('p', {}, T('Dieser Garten mit {f} m² steckt in dem Link, den du geöffnet hast.', { f: Math.round(GRUND.inhalt(p.grenze)) }) + ' ' + was), // prettier-ignore
          r.hinweise.length > 0 && E('p', { class: 'gp-klein' }, r.hinweise.slice(0, 2).join(' ')),
          mein && !so
            ? [knopf(T('Wie im Link öffnen'), { tu: 'link', onclick: geh(p) }), knopf(T('Meinen öffnen'), { tu: 'nimm', pri: true, onclick: geh(mein) })] // prettier-ignore
            : [nicht, knopf(T('Garten öffnen'), { tu: 'nimm', pri: true, onclick: geh(mein || p) })],
        ];
      }
      const tasten = L.pop(),
        d = fenster(...L, E('div', { class: 'gp-tasten' }, ...tasten));
      d.classList.add('gp-gast');
      d.addEventListener('close', kurz);
      tasten[tasten.length - 1].focus();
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
            knopf(T('Zurückholen'), { 'data-stand': s.t, onclick: () => zurueck(k, s.t, d) })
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
              knopf(T('Zurückholen'), { 'data-hole': k.id, onclick: () => (d.close(), ABLAGE.hole(k.id)) })
            )
          ),
          E('p', { class: 'gp-klein' }, T('Nach 30 Tagen sind sie endgültig weg.'))
        );
    }

    // ---------------- files ----------------
    async function sichere(ids) {
      const L = (await Promise.all(ids.map(id => ABLAGE.lies(id)))).filter(Boolean);
      if (!L.length) return melde(FEHLT());
      const name = TEILEN.lade(TEILEN.alsDatei(L.length === 1 ? L[0] : L));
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
          // (planned in since: then the file is an earlier state, and comes in beside it)
          if (await ABLAGE.habe(p, true)) da = p.name;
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
    function menue(k, mehr) {
      if (menueZu) return menueZu();
      const tun = {
        nenne: [T('Umbenennen'), () => benenne(k)],
        kopiere: [T('Kopieren'), () => ABLAGE.kopiere(k.id)],
        teile: [T('Teilen'), () => teile(k)],
        // (on the map once more: planer/start.js, aendern_rein.js; an invented property is on none)
        ...(aendere && !k.erfunden
          ? {
              grenze: [T('Grenze ändern'), () => aendere(k.id, 'aendern')],
              dinge: [T('Haus, Bäume, Wege ändern'), () => aendere(k.id, 'g')],
            }
          : {}),
        ...(k.staende ? { staende: [T('Frühere Stände'), () => fruehere(k)] } : {}),
        weg: [T('Löschen'), () => loesche(k)],
      };
      const M = E('div', { class: 'gp-menue', role: 'menu' }),
        zu = zurueck => {
          M.remove();
          menueZu = null;
          mehr.setAttribute('aria-expanded', 'false');
          document.removeEventListener('pointerdown', raus, true);
          if (zurueck) mehr.focus();
        },
        raus = e => !M.contains(e.target) && !mehr.contains(e.target) && zu();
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
      mehr.after(M);
      mehr.setAttribute('aria-expanded', 'true');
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
      else melde(FEHLT());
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
          // the name opens it, too (for the mouse: the picture above is the button)
          E('div', { class: 'gp-name', title: k.name, style: 'cursor:pointer', onclick: () => zeige(k) }, k.name),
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

    // the garden at the main address, for whom came from there: one of the others, only that a click leaves the planner
    function daheim(q) {
      const bild = foto(q.bild, { onerror: () => bild.remove() });
      return E(
        'a',
        { class: 'gp-blatt gp-auf gp-daheim', href: q.ziel, 'aria-label': T('{name} öffnen', { name: q.name }) },
        E('span', { class: 'gp-plan gp-foto' }, bild),
        E(
          'span',
          { class: 'gp-unter' },
          E('span', { class: 'gp-name' }, q.name),
          E('span', { class: 'gp-daten' }, q.text)
        )
      );
    }

    // ---------------- the examples ----------------
    const holeBeispiele = () =>
      Promise.all(
        BEISPIELE().map(async ([b, text]) => {
          try {
            const p = GRUND.lies(await (await fetch(`${beispiele}${b}.json`)).text()).paket;
            return p && { b, text, p };
          } catch (e) {
            return null;
          }
        })
      );
    // each time a fresh one – but no second one as long as the first is as it was
    async function probiere(p) {
      const id = await ABLAGE.habe(p, true);
      oeffne(id ? await ABLAGE.lies(id) : { ...JSON.parse(JSON.stringify(p)), id: ABLAGE.neueId() });
    }
    const beispiel = q =>
      E(
        'article',
        { class: 'gp-beispiel', 'data-b': q.b },
        E(
          'button',
          { type: 'button', class: 'gp-auf', onclick: () => probiere(q.p) },
          E('span', { class: 'gp-plan gp-foto' }, foto(`${beispiele}start/${q.b}.webp`)),
          E(
            'span',
            { class: 'gp-neben' },
            E('div', { class: 'gp-name' }, q.p.name),
            E('div', { class: 'gp-daten' }, E('span', {}, q.text))
          )
        )
      );

    // the page that lists what one can do in a garden and opens each of it with a click (viz3/planer/alles.html)
    const alles = () => E('a', { class: 'gp-text', href: 'alles.html', title: T('Alles der Reihe nach ausprobieren') }, T('Was alles geht')); // prettier-ignore

    // ---------------- who is here for the first time ----------------
    // the same garden by day and in the evening: the second picture is fetched when somebody asks for it
    let zeit = 'tag';
    function willkommen() {
      const B = E('div', { class: 'gp-bild' }, foto(`${beispiele}start/garten-tag.webp`, { 'data-zeit': 'tag', fetchpriority: 'high' })), // prettier-ignore
        stelle = z => {
          zeit = z;
          let i = B.querySelector(`[data-zeit=${z}]`);
          if (!i) B.append((i = foto(`${beispiele}start/garten-${z}.webp`, { 'data-zeit': z })));
          for (const t of W.querySelectorAll('button')) t.setAttribute('aria-pressed', String(t.dataset.z === z));
          const zeig = () => zeit === z && B.querySelectorAll('img').forEach(q => q.classList.toggle('gp-da', q === i));
          if (z === 'tag' || i.complete) zeig();
          else i.addEventListener('load', zeig, { once: true });
        },
        taste = (z, text) => E('button', { type: 'button', 'data-z': z, onclick: () => stelle(z) }, text),
        W = E('div', { class: 'gp-zeit', role: 'group', 'aria-label': T('Tageszeit im Bild') }, taste('tag', T('Bei Tag')), taste('abend', T('Am Abend'))), // prettier-ignore
        feld = E('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', placeholder: T('Ort oder Adresse'), 'aria-label': T('Ort oder Adresse') }), // prettier-ignore
        los = e => {
          e.preventDefault();
          if (feld.value.trim()) neu(feld.value.trim());
          else feld.focus();
        };
      stelle(zeit);
      const kino = FILMFENSTER.knopf(film, { fenster });
      if (kino) B.append(kino);
      return E(
        'section',
        { class: 'gp-held' },
        B,
        E(
          'div',
          { class: 'gp-tafel' },
          E('h2', {}, T('Plane deinen Garten in 3D')),
          E('p', {}, T('Such deine Adresse und klick dein Grundstück an. Gleich danach stehst du in deinem Garten und kannst alles ausprobieren.')), // prettier-ignore
          E('form', { class: 'gp-suche', role: 'search', onsubmit: los }, feld, E('button', { type: 'submit' }, T('Suchen'))), // prettier-ignore
          E(
            'button',
            { type: 'button', class: 'gp-neu gp-text', onclick: () => neu() },
            T('Lieber auf der Karte suchen')
          )
        ),
        W
      );
    }

    // ---------------- the page ----------------
    let held = null; // (one and the same: what somebody types into its field stays when the page is drawn anew)
    // Never a white page: a shelf that does not answer – another window or a page one came from holds the browser's database – is not waited for longer than this. What one can do without it
    // stands there, with a word about the gardens, and the page is drawn anew as soon as the answer comes
    const STUMM = 4000,
      geduld = (p, sonst) => Promise.race([p, new Promise(ja => setTimeout(ja, STUMM, sonst))]),
      stumm = () => [[], [], { text: T('Deine Gärten antworten gerade nicht. Es ist nichts verloren: Schließe andere Fenster mit dem Gartenplaner und lade diese Seite neu.'), stumm: true }]; // prettier-ignore
    async function zeichne() {
      const lauf = ++Z.lauf,
        regalDa = Promise.all([ABLAGE.liste(), ABLAGE.geloescht(), ABLAGE.zustand()]),
        [K, weg, z] = await geduld(regalDa, null).then(a => a || stumm(), stumm);
      if (lauf !== Z.lauf || ab.signal.aborted) return; // (a newer call is on its way)
      if (Z.nenne) return; // (somebody began to type a name while the shelf was asked: the field stays, and the page is drawn anew as soon as the name is kept)
      if (z.stumm) regalDa.then(() => lauf === Z.lauf && !Z.nenne && !menueZu && zeichne()).catch(() => 0);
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
      const D = ZURUECK.garten(),
        regal = K.length > 0 || !!D;
      const KO = window.PLANER_KONTO,
        ohne = KO && !KO.mail; // (nobody is logged in)
      const sichern = E('button', { type: 'button', 'data-tu': 'alle', onclick: () => sichere(K.map(k => k.id)) }, T('Alle als Datei sichern')); // prettier-ignore
      sichern.className = z.text ? 'gp-knopf' : 'gp-text';
      const S = [
        E(
          'header',
          { class: 'gp-kopf' },
          regal ? E('h2', {}, T('Meine Gärten')) : E('div', { class: 'gp-marke' }, window.PLANER_NAME || T('Gartenplaner')), // prettier-ignore
          regal && idee.knopf(),
          KO && knopf(ohne ? T('Anmelden') : T('Mein Konto'), { tu: 'konto', onclick: () => KO.oeffne(ohne ? 'an' : '') }), // prettier-ignore
          knopf(T('Garten-Datei öffnen'), { tu: 'oeffne', onclick: () => wahl.click() })
        ),
        z.text && E('div', { class: 'gp-hinweis', role: 'status' }, E('p', {}, z.text), K.length > 0 && sichern, z.stumm && knopf(T('Neu laden'), { tu: 'neu', onclick: () => location.reload() })), // prettier-ignore
        ohne && K.length > 0 && !z.text && E('div', { class: 'gp-ruhig' }, E('p', {}, T('Deine Gärten liegen nur in diesem Browser.')), knopf(T('Im Konto sichern'), { tu: 'kontoneu', onclick: () => KO.oeffne('neu') })), // prettier-ignore
        regal ? E('div', { class: 'gp-reihe' }, D && daheim(D), neuB, ...K.map(blatt)) : held || (held = willkommen()), // prettier-ignore
        !regal && idee.band(),
        // (four examples in one row, the list of everything in the line above them: nothing to roll on a laptop)
        Z.bsp.length > 0 && E('div', { class: 'gp-zwischen' }, E('h3', {}, T('Zum Ausprobieren')), E('div', { class: 'gp-links' }, regal && FILMFENSTER.knopf(film, W, true), alles())), // prettier-ignore
        E('div', { class: 'gp-schmal' }, ...Z.bsp.map(beispiel)),
        E(
          'footer',
          { class: 'gp-fuss' },
          K.length > 0 && !z.text && !ohne && E('span', {}, KO ? KO.stand() : T('Deine Gärten liegen nur in diesem Browser.')), // prettier-ignore
          K.length > 0 && !z.text && sichern,
          // (on a telephone the head holds only what everybody needs: gaerten_stil.js)
          E('button', { type: 'button', class: 'gp-text gp-schmaldatei', onclick: () => wahl.click() }, T('Garten-Datei öffnen')), // prettier-ignore
          weg.length > 0 && E('button', { type: 'button', class: 'gp-text', 'data-tu': 'korb', onclick: korb }, T('Gelöschte Gärten ({n})', { n: weg.length })) // prettier-ignore
        ),
        wahl,
      ];
      // (what is open stays: a window, the line at the bottom)
      const neueS = S.filter(Boolean);
      for (const e of [...wurzel.children]) if (e !== held || regal) if (!e.matches('dialog,.gp-meldung')) e.remove();
      const da = held && held.parentNode === wurzel ? neueS.indexOf(held) : -1;
      if (da < 0) wurzel.prepend(...neueS);
      else {
        held.before(...neueS.slice(0, da));
        held.after(...neueS.slice(da + 1));
      }
    }

    // ---------------- a file dropped on the page; coming back from another window ----------------
    const o = { signal: ab.signal },
      hatDatei = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    window.addEventListener('dragover', e => hatDatei(e) && (e.preventDefault(), wurzel.classList.add('gp-zieht')), o);
    window.addEventListener('dragleave', e => !e.relatedTarget && wurzel.classList.remove('gp-zieht'), o);
    window.addEventListener('drop', e => hatDatei(e) && (e.preventDefault(), wurzel.classList.remove('gp-zieht'), nimm([...e.dataTransfer.files])), o); // prettier-ignore
    window.addEventListener('hashchange', empfange, o);
    window.addEventListener('gp-konto', () => !Z.nenne && !menueZu && zeichne(), o);
    // (first what was planned last in 3D and has not reached the shelf: raum.js)
    const komm = async () => {
      await geduld(RAUM.heim().catch(() => 0));
      if (!Z.nenne && !menueZu) await zeichne();
    };
    window.addEventListener('focus', komm, o);
    window.addEventListener('pageshow', e => e.persisted && komm(), o); // („back“ shows the page as it was)
    const still = ABLAGE.hoer(() => !Z.nenne && zeichne());
    const erst = komm();
    erst.then(empfange);
    const da = holeBeispiele().then(async L => {
      Z.bsp = L.filter(Boolean);
      await erst;
      return zeichne();
    });
    return {
      da, // everything is shown for the first time
      zeichne,
      melde,
      nimm,
      weg() {
        ab.abort();
        still();
        W.still();
        wurzel.remove();
      },
    };
  }
  return { baue };
})();

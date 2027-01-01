// ===================== planer: „Claude direkt im Planer“ (IDDIREKT) =====================
// One tap instead of copying to and fro (id_ki.js): Claude looks at the thing (id_claude.js), the planner builds it, and one sees it grow while the plan is being written. It costs money,
// so nobody is led into it: everybody brings a key of their own, sets the limit at Anthropic and pays there. The key lies in this browser only (gp-claude: no room of a garden has that name,
// so it is in no link, no file and no account), and nothing leaves this device before „Von Claude nachbauen lassen“. As long as the switch is closed (funktionen.js 'claude') nothing of it
// is to be seen; as long as there is no key, one line at the foot of the other way.
//   IDDIREKT.haenge({ S, neu, denke, behalte, nimm, foto, daneben, zweite })      what id_ding.js and id_ki.js lend: the thing at hand, „draw the window anew“, whoever is asked for a plan, keep
//                                          one for a thing that is not at hand any more, take one of two that were built, the picture, photograph and built side by side, is it the second round
//   IDDIREKT.feld({ el, knopf, nach })     its part of the window, or null: then the other way has it      nach: something built stands there already
//   IDDIREKT.sagt({ el, knopf })           what it cost, or why nothing came of it: right below the thing
//   IDDIREKT.tuer({ el, knopf })           the line that leads here                IDDIREKT.fuss({ el, knopf })      what is said about it where all ideas are
//   IDDIREKT.klick(what) → true            the click was one of its own            IDDIREKT.offen(), .laeuft()       key and limit are being set; Claude is at work
import { toast } from '../../audio/audio.js';
import { FUNKTIONEN } from '../funktionen.js';
import { T } from '../grund_text.js';
import { IDAUFTRAG } from './id_auftrag.js';
import { IDCLAUDE } from './id_claude.js';
import { IDWERK } from './id_werk.js';
export const IDDIREKT = (() => {
  const NAME = 'gp-claude',
    // v: the tap it belongs to (S.v)      auf: '' | 'ding' | 'liste', where key and limit are shown      was: '' | 'bild' | 'hin' | 'wartet' | 'denkt' | 'schreibt' | 'baut'      halt: how to stop it
    // kam: what the last one cost      B, davor: what was built last, and before that      tipp: what stands in the field for the key      sagt: what is said about that
    H = { v: -1, auf: '', was: '', weit: 0, text: '', seit: 0, grund: '', kam: 0, ganz: true, antwort: '', B: null, davor: null, halt: null, uhr: 0, name: '', tipp: '', sagt: '', prueft: false }; // prettier-ignore
  const KONTO = 'https://platform.claude.com/',
    WEG = {
      key: KONTO + 'keys/api-keys',
      grenze: KONTO + 'spending/spend-limits',
      guthaben: KONTO + 'spending/billing',
    },
    lies = s => KONTO + `docs/${T.sprache === 'en' ? 'en' : 'de'}/` + s;
  let D = null,
    nurHier = null; // (a browser that keeps nothing: as long as this page is open)
  // { k: the key, cent, n: what it has cost so far, and how often }
  const lager = () => {
      if (nurHier) return nurHier;
      try {
        return JSON.parse(localStorage.getItem(NAME)) || {};
      } catch {
        return {};
      }
    },
    merke = q => {
      try {
        if (q) localStorage.setItem(NAME, JSON.stringify(q));
        else localStorage.removeItem(NAME);
        nurHier = null;
      } catch {
        nurHier = q;
      }
    },
    darf = () => FUNKTIONEN.hat('claude'),
    sprache = () => document.documentElement.lang || 'de',
    laeuft = () => !!H.halt,
    seins = () => H.v === D.S.v,
    offen = () => darf() && H.auf === 'ding' && seins();
  const geld = c =>
    c < 0.95
      ? T('unter 1 US-Cent')
      : c < 99.5
        ? T('rund {n} US-Cent', { n: Math.round(c) })
        : T('rund {n} US-Dollar', { n: (c / 100).toLocaleString(T.sprache === 'en' ? 'en-GB' : 'de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }); // prettier-ignore

  // ---------------- how far it is ----------------
  const teile = () => (H.text.match(/"is"\s*:/g) || []).length;
  function satz() {
    if (H.was === 'wartet') return T('Bei Claude ist viel los, gleich noch einmal …');
    if (H.was === 'denkt') return T('Claude sieht sich das Ding genau an …');
    if (H.was === 'schreibt') return T('Claude beschreibt, wie es gebaut ist …');
    return H.was === 'baut' ? T('Der Planer baut es …') : T('Schickt Claude das Bild …');
  }
  // (nobody knows how long it thinks and how much it writes: it goes on ever slower and never back. Twelve plans had 3,900 to 10,400 letters)
  function weit() {
    const sek = (Date.now() - H.seit) / 1000,
      q = H.was === 'baut' ? 0.97 : H.was === 'schreibt' ? 0.44 + 0.5 * (1 - Math.exp(-H.text.length / 3200)) : 0.42 * (1 - Math.exp(-sek / 16)); // prettier-ignore
    return (H.weit = Math.max(H.weit, q));
  }
  // (in place: the window is not drawn anew for it)
  function tick() {
    const e = document.querySelector('#gpideen .gp-id-direkt.laeuft');
    if (!e) return;
    const s = e.querySelector('[role=status]'),
      b = e.querySelector('.gp-id-balken'),
      p = Math.round(weit() * 100);
    if (s.textContent !== satz()) s.textContent = satz();
    e.querySelector('.n').textContent = nr();
    b.setAttribute('aria-valuenow', p);
    b.firstChild.style.width = p + '%';
  }
  const nr = () => (H.was === 'schreibt' && teile() ? T('Teil {n}', { n: teile() }) : '');

  // ---------------- there and back ----------------
  const jpeg = k => k.toDataURL('image/jpeg', 0.92).split(',')[1];
  async function los() {
    if (laeuft() || !lager().k) return;
    const { S } = D,
      v = S.v,
      halt = new AbortController(),
      alt = D.zweite() ? S.B : null,
      da = { c: IDWERK.lauf(S.I).bild.c, M: S.M },
      ding = { was: S.was, name: S.benannt ? S.name : '', url: S.I.url || S.I.adr || '' };
    Object.assign(H, { v, auf: '', was: 'bild', weit: 0, text: '', seit: Date.now(), grund: '', kam: 0, ganz: true, halt, name: S.name, uhr: setInterval(tick, 500) }); // prettier-ignore
    let antwort = '';
    await D.denke(async ({ halb }) => {
      try {
        const runden = [{ bild: jpeg(await D.foto(1536)), text: IDAUFTRAG.text({ sprache: sprache(), name: ding.name }) }]; // prettier-ignore
        // (the second round is one conversation: what it was shown, what it wrote, and what became of it)
        if (alt) runden.push(alt === H.B ? H.antwort : alt.text, { bild: jpeg(await D.daneben()), text: IDAUFTRAG.besser({ sprache: sprache() }) }); // prettier-ignore
        const r = await IDCLAUDE.frag({
          schluessel: lager().k,
          runden,
          aus: halt.signal,
          sag: q => {
            H.was = q.was;
            if (q.text) halb((H.text = q.text));
          },
        });
        zahle(r.cent);
        Object.assign(H, { was: 'baut', kam: r.cent, ganz: r.ganz });
        tick();
        return (antwort = r.text);
      } catch (e) {
        if (!e.grund) console.warn('ideen/id_direkt', e);
        zahle(e.cent);
        Object.assign(H, { grund: e.grund || 'nichts', kam: e.cent || 0 });
        return null;
      }
    });
    if (S.v === v && antwort) {
      if (S.bau === 'da' && S.B !== alt) Object.assign(H, { antwort, B: S.B, davor: alt });
      else H.grund = 'plan';
    }
    // (whoever has gone on to another thing finds it among the ones made before, and hears of it)
    const R = S.v !== v && antwort && (await D.behalte(antwort, da, ding).catch(() => null));
    clearInterval(H.uhr);
    Object.assign(H, { halt: null, was: '' });
    if (R) toast(T('{name} ist nachgebaut. Du findest es im Fenster „Ideen“ unter deinen Dingen.', { name: R.name }), 6000, true); // prettier-ignore
    else if (S.v !== v && H.grund !== 'ab') toast(T(SAGT[H.grund || 'plan']), 5200, true);
    else if (S.v === v && !H.grund && !document.querySelector('#gpideen:not([hidden]) .gp-id-stueck')) toast(T('{name} ist nachgebaut. Du findest es im Fenster „Ideen“.', { name: S.name }), 5200, true); // prettier-ignore
    D.neu();
  }
  function zahle(c) {
    if (!(c > 0)) return;
    const q = lager();
    merke({ ...q, cent: (q.cent || 0) + c, n: (q.n || 0) + 1 });
  }

  // ---------------- the key ----------------
  const KEIN = {
    leer: 'Füge hier deinen Schlüssel ein.',
    form: 'Das sieht nicht nach einem Schlüssel aus. Er beginnt mit sk-ant- und wird nur einmal ganz gezeigt.',
    andere: 'Das ist ein Schlüssel für etwas anderes. Gebraucht wird ein API-Schlüssel.',
  };
  async function speichere() {
    const k = H.tipp.trim(),
      nein = IDCLAUDE.ist(k);
    if (H.prueft) return;
    if (nein) return void ((H.sagt = T(KEIN[nein])), D.neu());
    Object.assign(H, { prueft: true, sagt: '' });
    D.neu();
    // (only its name for the model is asked for: that costs nothing)
    const grund = await IDCLAUDE.prueft(k);
    H.prueft = false;
    if (grund) H.sagt = T(SAGT[grund]);
    else {
      merke({ ...lager(), k });
      Object.assign(H, { auf: '', tipp: '', grund: '' });
      toast(T('Gespeichert. Jetzt genügt ein Tipp.'), 3600);
    }
    D.neu();
  }
  addEventListener('input', e => {
    if (e.target && e.target.matches && e.target.matches('[data-dkey]')) H.tipp = e.target.value;
  });
  addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('[data-dkey]')) speichere();
  });

  // ---------------- its part of the window ----------------
  const SAGT = {
    schluessel: 'Dein Schlüssel gilt nicht, oder nicht mehr. Lege bei Anthropic einen neuen an.',
    sperre: 'Dieses Konto bei Anthropic lässt keine Anfragen aus einem Browser zu. Nimm ein anderes oder deinen eigenen Chat.', // prettier-ignore
    darf: 'Dieser Schlüssel darf Claude nicht fragen. Lege bei Anthropic einen neuen an.',
    modell:
      'Für diesen Schlüssel ist Claude Sonnet nicht freigegeben. Erlaube es bei Anthropic oder nimm einen anderen.',
    guthaben: 'Dein Guthaben bei Anthropic ist aufgebraucht.',
    grenze: 'Deine Obergrenze bei Anthropic ist erreicht.',
    voll: 'Bei Claude ist gerade zu viel los. Versuch es in ein paar Minuten noch einmal.',
    nein: 'Dieses Bild möchte Claude nicht beschreiben. Nimm ein anderes Foto von dem Ding.',
    netz: 'Die Verbindung zu Claude ist abgerissen. Versuch es noch einmal.',
    ab: 'Abgebrochen. Was Claude bis dahin gerechnet hat, kann Anthropic berechnen.',
    plan: 'Daraus ließ sich nichts bauen. Versuch es noch einmal.',
    nichts: 'Claude konnte damit nichts anfangen. Versuch es noch einmal oder mit einem anderen Foto.',
  };
  const DORT = {
    schluessel: ['key', 'Zu den Schlüsseln'],
    darf: ['key', 'Zu den Schlüsseln'],
    guthaben: ['guthaben', 'Zum Guthaben'],
    grenze: ['grenze', 'Zur Obergrenze'],
  };
  function feld({ el, knopf, nach }) {
    if (!darf()) return null;
    if (laeuft()) return stand({ el, knopf });
    if (offen()) return einrichten({ el, knopf });
    if (!lager().k) return null;
    return el(
      'div',
      { class: 'gp-id-direkt' },
      nach
        ? knopf('dilos', { class: 'gp-id-mehr' }, T('Noch genauer? Claude vergleicht Foto und Nachbau, etwa 10 US-Cent.'))
        : knopf('dilos', { class: 'gp-id-kiauf' }, el('b', {}, T('Von Claude nachbauen lassen')), el('span', {}, T('Ein Tipp, rund eine Minute, etwa 10 US-Cent. Das Bild geht an Anthropic.'))), // prettier-ignore
      el(
        'p',
        { class: 'neben' },
        knopf('kiauf', {}, T('Im eigenen Chat')),
        knopf('diauf', {}, T('Schlüssel und Kosten'))
      )
    );
  }
  // right below the thing: what it cost, or why nothing came of it
  function sagt({ el, knopf }) {
    if (!darf() || laeuft() || !seins()) return null;
    const { B } = D.S,
      dort = DORT[H.grund];
    if (H.grund)
      return el('p', { class: 'gp-id-dsagt f', role: 'alert' }, T(SAGT[H.grund]), H.kam > 0 && ' ' + T('Das hat {x} gekostet.', { x: geld(H.kam) }), dort && ' ', dort && link(el, WEG[dort[0]], T(dort[1]))); // prettier-ignore
    if (!H.B || D.S.bau !== 'da' || (B !== H.B && B !== H.davor)) return null;
    const x = { x: geld(H.kam) };
    return el(
      'p',
      { class: 'gp-id-dsagt' },
      H.davor ? T('Claude hat nachgebessert, für {x}.', x) : T('Von Claude nachgebaut, für {x}.', x),
      !H.ganz && ' ' + T('Die Antwort wurde zu lang und bricht ab, vielleicht fehlt etwas.'),
      H.davor && ' ',
      H.davor && knopf('ditausch', {}, B === H.B ? T('Lieber die Fassung davor') : T('Lieber die neue Fassung'))
    );
  }
  const stand = ({ el, knopf }) =>
    el(
      'div',
      { class: 'gp-id-direkt laeuft' },
      el('p', { class: 'stand' }, el('span', { role: 'status' }, satz()), el('span', { class: 'n', 'aria-hidden': 'true' }, nr())), // prettier-ignore
      el('div', { class: 'gp-id-balken', role: 'progressbar', 'aria-label': T('Fortschritt'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(weit() * 100)) }, el('i', { style: `width:${Math.round(weit() * 100)}%` })), // prettier-ignore
      el('div', { class: 'tu' }, el('span', { class: 'leise' }, seins() ? T('Meist dauert es rund eine Minute.') : T('Das ist für {name}.', { name: H.name || T('Ding aus einem Bild') })), knopf('dihalt', { class: 'gg-btn sm' }, T('Abbrechen'))) // prettier-ignore
    );
  const link = (el, url, text) => el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, text, ' ↗');
  // what it is, what it costs, and the three things one does for it once
  function einrichten({ el, knopf }) {
    const q = lager(),
      schritt = (...k) => el('li', {}, ...k),
      sagt = H.sagt && el('p', { class: 'f', role: 'alert' }, H.sagt);
    return el(
      'div',
      { class: 'gp-id-ki gp-id-direkt', role: 'group', 'aria-label': T('Claude direkt im Planer') },
      el('b', {}, T('Claude direkt im Planer')),
      knopf('dizu', { class: 'zu', 'aria-label': T('Schließen') }, '×'),
      el('p', {}, T('Ein Tipp statt Kopieren: Claude sieht sich das Ding an, der Planer baut es. Das dauert rund eine Minute und kostet geschätzt 10 US-Cent je Ding. Du zahlst bei Anthropic, der Firma hinter Claude, mit deinem eigenen Schlüssel.')), // prettier-ignore
      q.k
        ? el('p', { class: 'da' }, T('Dein Schlüssel liegt in diesem Browser. Er endet auf {k}.', { k: q.k.slice(-4) }) + ' ', knopf('diweg', { class: 'gg-btn sm' }, T('Löschen'))) // prettier-ignore
        : el(
            'ol',
            {},
            schritt(T('Guthaben aufladen, ab 5 US-Dollar.') + ' ', link(el, WEG.guthaben, T('Zum Guthaben')), el('small', {}, T('In Claude Max sind 100 US-Dollar im Monat schon dabei.') + ' ', link(el, lies('about-claude/api-credits-for-subscribers'), T('So holst du sie')))), // prettier-ignore
            schritt(T('Obergrenze setzen, zum Beispiel 5 US-Dollar im Monat.') + ' ', link(el, WEG.grenze, T('Zur Obergrenze'))), // prettier-ignore
            schritt(
              T('Schlüssel anlegen, am besten mit Ablaufdatum, kopieren und hier einfügen.') + ' ',
              link(el, WEG.key, T('Zu den Schlüsseln')),
              // (no field for a password: a browser would offer to keep it with the others, and those go to other devices)
              el('div', { class: 'ein' }, el('input', { type: 'text', 'data-dkey': '', value: H.tipp, placeholder: 'sk-ant-…', 'aria-label': T('Dein Schlüssel'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-1p-ignore': '', 'data-lpignore': 'true' }), knopf('disichern', { class: 'gg-btn pri', 'aria-busy': String(H.prueft) }, H.prueft ? T('Prüft …') : T('Hier speichern'))) // prettier-ignore
            )
          ),
      sagt,
      q.n > 0 && el('p', {}, T('Bisher {n} Mal gefragt, zusammen für {x}. So zählt es der Planer, genau steht es bei Anthropic:', { n: q.n, x: geld(q.cent) }) + ' ', link(el, WEG.guthaben, T('Zur Abrechnung')), ' ', link(el, WEG.grenze, T('Zur Obergrenze'))), // prettier-ignore
      el('p', { class: 'leise' }, T('Der Schlüssel bleibt in diesem Browser und geht nur an Anthropic, nie in geteilte Gärten. Richte ihn nur auf deinem eigenen Gerät ein.')), // prettier-ignore
      el('p', { class: 'leise' }, T('Bei jedem Tipp gehen das Bild mit dem Ding und der Auftrag an Anthropic, nichts von deinem Garten. Gelernt wird daraus nur, wenn du es dort erlaubst.') + ' ', link(el, lies('manage-claude/api-and-data-retention'), T('Nachlesen'))) // prettier-ignore
    );
  }
  const tuer = ({ el, knopf }) => darf() && el('p', { class: 'leise' }, T('Ohne Kopieren geht es mit eigenem Schlüssel:') + ' ', knopf('diauf', {}, T('Claude direkt im Planer'))); // prettier-ignore
  // (where all ideas are it is said that pictures stay here: with a key there is one exception)
  function fuss({ el, knopf }) {
    if (!darf() || (!lager().k && H.auf !== 'liste')) return null;
    return H.auf === 'liste'
      ? einrichten({ el, knopf })
      : el('p', { class: 'leise gp-id-direkt' }, T('Lässt du ein Ding von Claude nachbauen, geht sein Bild an Anthropic.') + ' ', knopf('diliste', {}, T('Schlüssel und Kosten'))); // prettier-ignore
  }
  function klick(w) {
    if (w === 'dilos') los();
    else if (w === 'dihalt') H.halt && H.halt.abort();
    else if (w === 'diauf' || w === 'diliste') {
      Object.assign(H, { auf: w === 'diauf' ? 'ding' : 'liste', sagt: '', ...(seins() ? {} : { v: D.S.v, grund: '', B: null }) }); // prettier-ignore
      D.neu();
      requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#gpideen .gp-id-ki.gp-id-direkt')?.scrollIntoView({ block: w === 'diauf' ? 'start' : 'nearest' }))); // prettier-ignore
    } else if (w === 'dizu') (Object.assign(H, { auf: '', sagt: '', tipp: '' }), D.neu());
    else if (w === 'disichern') speichere();
    else if (w === 'diweg') {
      merke(null);
      H.sagt = T('Hier ist er gelöscht. Bei Anthropic gilt er weiter, bis du ihn auch dort löschst.');
      D.neu();
    } else if (w === 'ditausch') D.nimm(D.S.B === H.B ? H.davor : H.B);
    else return false;
    return true;
  }
  const stil = document.createElement('style');
  stil.id = 'gp-id-direkt-stil';
  stil.textContent = `
.gp-id-direkt:not(.gp-id-ki,p){display:grid;gap:8px}
#gpideen .gp-id-direkt .neben{display:flex;flex-wrap:wrap;gap:2px 16px;margin:0}
.gp-id-direkt .neben button,.gp-id-dsagt button,p.gp-id-direkt button{padding:0;border:0;background:none;color:inherit;font:400 12.5px/1.5 var(--f-body);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px;cursor:pointer}
.gp-id-direkt .neben button{color:var(--muted)}
.gp-id-direkt .neben button:hover,p.gp-id-direkt button:hover{color:var(--ink)}
#gpideen .gp-id-dsagt{margin:0;font-size:13px;line-height:1.5}
#gpideen :is(.gp-id-dsagt,.gp-id-direkt .f).f{padding:8px 11px 9px;border-radius:9px;background:color-mix(in srgb,#b4552f 14%,var(--paper))}
:is(.gp-id-direkt,.gp-id-dsagt) a{color:inherit;font-weight:500;text-underline-offset:3px;white-space:nowrap}
#gpideen .gp-id-direkt .stand{display:flex;justify-content:space-between;gap:12px;margin:0;font-size:13.5px}
.gp-id-direkt .n{color:var(--muted);font-variant-numeric:tabular-nums}
.gp-id-direkt .gp-id-balken{height:6px}
.gp-id-direkt .gp-id-balken i{transition:width .6s linear}
.gp-id-direkt .tu{display:flex;align-items:center;justify-content:space-between;gap:12px}
.gp-id-direkt ol{grid-template-columns:minmax(0,1fr)}
.gp-id-direkt .ein{display:flex;gap:8px;margin-top:7px}
.gp-id-direkt .ein input{flex:1;width:0;min-width:0;box-sizing:border-box;height:36px;padding:0 10px;border:1px solid var(--line);border-radius:9px;background:var(--paper);color:var(--ink);font:400 16px/1 var(--f-body);-webkit-text-security:disc}
.gp-id-direkt .ein input:placeholder-shown{-webkit-text-security:none}
#gpideen .gp-id-ki.gp-id-direkt li .gg-btn{display:inline-flex;height:36px;margin:0}
.gp-id-direkt .da .gg-btn{margin-left:4px}
@media (max-width:900px){.gp-id-direkt .ein input,#gpideen .gp-id-ki.gp-id-direkt li .gg-btn{height:42px}}
@media (prefers-reduced-motion:reduce){.gp-id-direkt .gp-id-balken i{transition:none}}`;
  document.head.append(stil);
  return { S: H, haenge: d => void (D = d), feld, sagt, tuer, fuss, klick, offen, laeuft };
})();

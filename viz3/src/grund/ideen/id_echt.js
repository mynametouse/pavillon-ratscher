// ===================== planer: „Noch echter, mit allen Seiten?“ (IDECHT) =====================
// The part of the thing's window (id_ding.js) that lets a free demo make a model of it (id_dienst.js): what goes where, one click, how far it is, what came of it. Nothing leaves this
// device before that click, and then only the piece that is shown here. What was made on the device stays, one can go back to it. While it is being made the thing may already be put
// into the garden: the model takes its place there by itself. Somebody who has gone on to another thing finds it among the ones made before.
//   IDECHT.haenge({ S, neu, bild, ersetze, stell })      what id_ding.js lends: its state, draw anew, the piece as a canvas, the model in its place, the form chosen anew
//   IDECHT.feld({ el, knopf })      its part of the window            IDECHT.klick(what) → true when the click was one of its own            IDECHT.laeuft(), .bleibt()
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDBILD } from './id_bild.js';
import { IDDIENST } from './id_dienst.js';
import { IDEIGEN } from './id_eigen.js';
import { IDKONTO } from './id_konto.js';
import { IDMODELL } from './id_modell.js';
const STIL = document.createElement('style');
STIL.textContent = `
.gp-id-dienst{display:grid;gap:9px}
.gp-id-dienst p+p{margin:0}
.gp-id-dienst .wohin{display:grid;grid-template-columns:74px minmax(0,1fr);gap:12px;align-items:center}
.gp-id-dienst .wohin canvas{width:74px;height:74px;border-radius:9px;background:var(--plate)}
.gp-id-dienst .tu{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.gp-id-dienst .leise{margin:0;color:var(--muted);font-size:12.5px}
.gp-id-dienst .nein{color:var(--ink);font-weight:500}
.gp-id-dienst .weg{height:4px;border-radius:9px;background:var(--line);overflow:hidden}
.gp-id-dienst .weg i{display:block;width:0;height:100%;background:var(--larch);transition:width .9s linear}
.gp-id-dienst summary{width:fit-content;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.gp-id-dienst details a{color:inherit}
.gp-id-dienst details ul{margin:5px 0 0;padding-left:17px}
#gpideen .gp-id-da{display:flex;flex-wrap:wrap;gap:2px 14px;margin:0;color:var(--muted);font-size:12.5px;line-height:1.45}
#gpideen .gp-id-da button{padding:0;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px;cursor:pointer}
#gpideen .gp-id-da button:hover{color:var(--ink)}
@media (prefers-reduced-motion:reduce){.gp-id-dienst .weg i{transition:none}}`;
document.head.append(STIL);
export const IDECHT = (() => {
  // v: the tap it belongs to (S.v)      was: '' | 'rand' | 'hin' | 'wartet' | 'rechnet' | 'holt' | 'baut'      halt: how to stop it      vorher: what stood in the window before
  const H = { v: 0, was: '', name: '', vor: 0, rest: 0, seit: 0, teil: 0, grund: '', wieder: 0, samen: 0, halt: null, vorher: null, R: null, uhr: 0, kann: false, meldet: '' }; // prettier-ignore
  const SAGT = {
    zeit: 'Deine freie Rechenzeit dort ist für heute verbraucht.',
    konto: 'Die Anmeldung bei Hugging Face gilt nicht mehr. Melde dich noch einmal an.',
    voll: 'Dort rechnen gerade zu viele. Versuch es in ein paar Minuten noch einmal.',
    zu: 'Die Vorführung antwortet gerade nicht. Versuch es später noch einmal.',
    netz: 'Gerade keine Verbindung ins Netz.',
    nichts: 'Daraus ist dort kein Modell geworden. Ein größeres, schärferes Bild hilft oft.',
    kaputt: 'Das Modell kam nicht heil an. Versuch es noch einmal.',
  };
  let D = null;
  const laeuft = () => !!H.halt,
    seins = () => H.v === D.S.v;

  // ---------------- how far it is ----------------
  const weit = () => {
    if (H.was === 'rechnet') return 0.06 + 0.84 * Math.min(1, (Date.now() - H.seit) / 1000 / Math.max(5, H.rest));
    return { rand: 0, hin: 0.02, wartet: 0.05, holt: 0.9 + 0.08 * H.teil, baut: 0.99 }[H.was] || 0;
  };
  function satz() {
    if (H.was === 'rand') return T('Schneidet es aus …');
    if (H.was === 'hin') return T('Schickt den Ausschnitt hin …');
    if (H.was === 'wartet') return H.vor > 1 ? T('Wartet, {n} sind vor dir …', { n: H.vor }) : H.vor ? T('Wartet, einer ist vor dir …') : T('Wartet auf einen freien Rechner …'); // prettier-ignore
    if (H.was === 'holt') return T('Holt das Modell …');
    if (H.was === 'baut') return T('Stellt es auf …');
    const n = Math.ceil((H.rest - (Date.now() - H.seit) / 1000) / 5) * 5;
    return n > 0 ? T('Rechnet, noch etwa {n} Sekunden …', { n }) : T('Rechnet, gleich fertig …');
  }
  // (in place: the window is not drawn anew every second)
  function tick() {
    const e = document.querySelector('#gpideen .gp-id-dienst.laeuft');
    if (!e) return;
    e.querySelector('.stand').textContent = satz();
    e.querySelector('.weg i').style.width = Math.round(weit() * 100) + '%';
  }

  // ---------------- there and back ----------------
  async function schick() {
    const { S } = D,
      v = S.v,
      halt = new AbortController(),
      dann = { was: S.was, name: S.name, hoehe: S.hoehe },
      ab = () => halt.signal.aborted;
    Object.assign(H, { v, was: 'rand', name: S.name, grund: '', teil: 0, halt, uhr: setInterval(tick, 1000) });
    D.neu();
    try {
      // (the second outline, made with how far away everything is, is the better one: it is waited for)
      if (S.dort) await S.dort;
      if (ab() || S.v !== v) return;
      const bild = await IDBILD.blob(D.bild(1024), 'image/png'),
        { datei, von } = await IDDIENST.mache({
          bild,
          konto: IDKONTO.schluessel(),
          aus: halt.signal,
          samen: H.samen++,
          sag: q => {
            if (q.was !== H.was) H.seit = Date.now();
            Object.assign(H, { was: q.was, vor: q.vor || 0, rest: q.rest || 0, teil: q.teil || 0 });
            tick();
          },
        });
      H.was = 'baut';
      tick();
      const R = await IDMODELL.neu(datei).catch(e => {
        throw Object.assign(e, { grund: 'kaputt' });
      });
      R.dienst = von.name;
      if (ab()) return;
      if (S.v === v) {
        H.vorher = S.R3 && S.R3.dienst ? H.vorher : { R3: S.R3, K: S.K, raum: S.raum, art: S.art };
        H.R = R;
        if (!S.name) R.name = T('Ding aus einem Bild');
        D.ersetze(R);
      } else {
        Object.assign(R, { ...dann, name: dann.name || T('Ding aus einem Bild') });
        IDEIGEN.merke(R);
        toast(T('{name} ist fertig, mit allen Seiten. Du findest es im Fenster „Ideen“ unter deinen Dingen.', { name: R.name }), 6000, true); // prettier-ignore
      }
    } catch (e) {
      if (!e.grund) console.warn('ideen/id_echt', e);
      if (e.grund === 'konto') IDKONTO.ab();
      if (e.grund !== 'ab') Object.assign(H, { grund: e.grund || 'nichts', wieder: e.wieder || 0 });
      if (e.grund !== 'ab' && !seins()) toast(T(SAGT[H.grund]), 5200, true);
    } finally {
      clearInterval(H.uhr);
      Object.assign(H, { halt: null, was: '' });
      D.neu();
    }
  }
  // between the one made here and the one from there, as often as one likes
  function tausche(hin) {
    const { S } = D;
    if (hin) D.ersetze(H.R);
    else (Object.assign(S, H.vorher), D.stell());
  }

  // ---------------- its part of the window ----------------
  function wann() {
    const h = Math.round(H.wieder / 3600);
    return H.wieder > 5400 ? T('In etwa {n} Stunden geht es wieder.', { n: h }) : H.wieder > 0 ? T('In etwa einer Stunde geht es wieder.') : T('Morgen geht es wieder.'); // prettier-ignore
  }
  function feld({ el, knopf }) {
    const { S } = D;
    if (laeuft())
      return el(
        'div',
        { class: 'gp-id-echter gp-id-dienst laeuft' },
        el('p', { class: 'stand', role: 'status' }, satz()),
        el('div', { class: 'weg' }, el('i', { style: `width:${Math.round(weit() * 100)}%` })),
        el('div', { class: 'tu' }, el('p', { class: 'leise' }, seins() ? T('Stell es ruhig schon hin, das Modell tauscht sich dann von selbst ein.') : T('Das ist für {name}.', { name: H.name || T('Ding aus einem Bild') })), knopf('dhalt', {}, T('Abbrechen'))) // prettier-ignore
      );
    if (S.R3 && S.R3.dienst && S.art === 'raum' && !S.echter)
      return el('p', { class: 'gp-id-da' }, el('span', {}, T('Mit allen Seiten, gerechnet von {name}.', { name: S.R3.dienst })), seins() && H.vorher && knopf('dalt', {}, T('Lieber das vom eigenen Gerät')), knopf('dechter', {}, T('Noch ein Versuch'))); // prettier-ignore
    if (!S.echter)
      return el('p', { class: 'gp-id-da' }, knopf('dechter', {}, T('Noch echter, mit allen Seiten?')), seins() && H.R && H.vorher && knopf('dvoll', {}, T('Wieder das mit allen Seiten'))); // prettier-ignore
    const wer = IDKONTO.wer(),
      k = D.bild(148),
      warnt = H.grund && seins();
    return el(
      'div',
      { class: 'gp-id-echter gp-id-dienst' },
      warnt && el('p', { class: 'nein', role: 'alert' }, T(SAGT[H.grund]) + (H.grund === 'zeit' ? ' ' + wann() : '')),
      el('div', { class: 'wohin' }, k, el('p', {}, T('In einer freien Vorführung bei Hugging Face macht TRELLIS.2 von Microsoft daraus ein Modell mit allen Seiten. Das dauert etwa eine Minute und gelingt mal besser, mal schlechter.'))), // prettier-ignore
      el('p', {}, T('Dorthin geht nur dieser Ausschnitt, nichts von deinem Garten. Schick nichts hin, was niemand sehen soll.')), // prettier-ignore
      el('div', { class: 'tu' }, knopf('dschick', { class: 'gg-btn pri' }, T('Ausschnitt hinschicken'))),
      wer
        ? el('p', { class: 'leise' }, wer.name ? T('Angemeldet als {name}.', { name: wer.name }) : T('Angemeldet bei Hugging Face.'), ' ', knopf('dkontoab', {}, T('Abmelden'))) // prettier-ignore
        : H.kann && el('p', { class: 'leise' }, H.meldet === 'laeuft' ? T('Melde dich im kleinen Fenster an.') : H.meldet || T('Die Rechenzeit dort ist frei, aber knapp. Mit einem kostenlosen Konto bekommst du mehr.'), ' ', knopf('dkonto', {}, T('Anmelden'))), // prettier-ignore
      el(
        'details',
        { class: 'leise' },
        el('summary', {}, T('Wer rechnet da, und geht es auch von Hand?')),
        el('ul', {}, IDDIENST.LISTE.map(q => el('li', {}, el('a', { href: q.seite, target: '_blank', rel: 'noopener noreferrer' }, q.name + ' ↗'), ' ' + T('bereitgestellt von {name}', { name: q.von })))), // prettier-ignore
        el('p', {}, T('Gefragt wird die erste, die offen ist. Alle sind frei (MIT).')),
        el('p', {}, knopf('dbild', {}, T('Ausschnitt speichern')), ' ' + T('und selbst dort hochladen. Ein fertiges Modell (GLB) ziehst du einfach hier herein.')) // prettier-ignore
      )
    );
  }
  async function melde() {
    H.meldet = 'laeuft';
    D.neu();
    const g = await IDKONTO.auf();
    H.meldet = g === 'zu' ? T('Dein Browser hat das Fenster zurückgehalten. Erlaub es für diese Seite.') : g === 'netz' ? T('Gerade keine Verbindung ins Netz.') : ''; // prettier-ignore
    if (!g) H.grund = '';
    D.neu();
  }
  function klick(w) {
    if (w === 'dschick') schick();
    else if (w === 'dhalt') H.halt && H.halt.abort();
    else if (w === 'dalt') tausche(false);
    else if (w === 'dvoll') tausche(true);
    else if (w === 'dkonto') melde();
    else if (w === 'dkontoab') (IDKONTO.ab(), D.neu());
    else return false;
    return true;
  }
  // opened: from here on it matters whether one can sign in from this address
  function offen() {
    if (!H.kann) IDKONTO.geht().then(v => v && ((H.kann = true), D.neu()));
  }
  // also beside a thing that stands in the garden already: while one is being made, and when there are two to choose from
  const bleibt = () => laeuft() || (seins() && !!H.R);
  return { S: H, dienst: IDDIENST, haenge: d => void (D = d), feld, klick, offen, laeuft, bleibt };
})();

// ===================== planer: „Alle mit meiner KI nachbauen“ (IDBLATT) =====================
// The person, 1.1.2027: whole collections have to be „auch sehr einfach“. What id_ki.js does for one thing, this does for a board (id_sammlung.js): four of its pictures lie on one sheet, each
// under its number, sheet and question go into the clipboard with one click, somebody puts both into their own chat, and one answer builds all four. Then the next sheet; while the chat is still
// writing the next one may go into a second chat. It costs nothing here, and the planner itself sends nothing anywhere.
// A picture's number is its place on the board: it stands on the tile too, and every answer finds its tiles by it, in whatever order the answers come.
// The pictures lie there whole: the chat sees better than the small eye here what each of them is about. Where somebody has tapped in one, a thin ring says what is meant.
//   IDBLATT.haenge({ hier, hin })       hier(): the board is what the window shows      hin(): go there
//   IDBLATT.feld(B, { el, knopf })      its part of the window, above the tiles: the same element as long as the board is open
//   IDBLATT.klick(what) → true          when the click was one of its own
//   IDBLATT.meint(text) → true          is what was put in meant for here        await IDBLATT.nimm(text)
//   IDBLATT.ohne(text) → pins or null   several plans, and no board they belong to (a telephone loads the page anew when one comes back to it): a board of their own
//   await IDBLATT.fuelle(B)             … and what is on it, one after the other
// On a board: B.blatt = { auf, L: the sheets that are gone, neu: the next one, … }      a sheet: { N: its numbers, R: those with a ring, da: those that stand there built, png, jpg, zeig, weg }
import { toast } from '../../audio/audio.js';
import { T } from '../grund_text.js';
import { IDAUFTRAG } from './id_auftrag.js';
import { IDBAU } from './id_bau.js';
import { IDBILD } from './id_bild.js';
import { IDKOPIE } from './id_kopie.js';
import { IDSAMMLUNG } from './id_sammlung.js';
import { IDVIELE } from './id_viele.js';
export const IDBLATT = (() => {
  const CHATS = [
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Claude', 'https://claude.ai/new'],
    ['Gemini', 'https://gemini.google.com/app'],
  ];
  let H = { hier: () => false, hin: () => {} },
    F = null; // { el, knopf } of ideen.js
  const sprache = () => document.documentElement.lang || 'de',
    pause = ms => new Promise(gut => setTimeout(gut, ms)),
    brett = () => (IDSAMMLUNG.geht(IDSAMMLUNG.S.B) ? IDSAMMLUNG.S.B : null);

  // ---------------- which pictures, on which sheet ----------------
  // (what the planner draws itself, the greenhouse of old windows, it draws better; and what has its plan already has it)
  const kann = p => !!(p.bild && p.bild.lesbar) && !(p.b && p.b.altglas >= 0.5) && !(p.d && (p.d.ki || p.d.was === 'altglas')), // prettier-ignore
    fehlen = s => s.N.filter(n => !s.da.has(n)),
    warten = Z => Z.L.filter(s => fehlen(s).length),
    rest = B => B.pins.map((p, i) => i + 1).filter(n => kann(B.pins[n - 1]) && !B.blatt.L.some(s => s.N.includes(n))), // prettier-ignore
    // the sheet the steps are about: the last one that is in a chat, else the next one
    hand = Z => warten(Z).pop() || Z.neu,
    satz = Z => (Z.fehler === 'fehlt' ? IDVIELE.fehlt(Z.fehlt, sprache()) : Z.fehler === 'kein' ? IDAUFTRAG.nochmal('kein', sprache()) : ''); // prettier-ignore

  // the photographs as they are, as large as a chat looks at them, each under its number
  function zeichne(B, N) {
    const P = N.map(n => B.pins[n - 1]),
      A = IDVIELE.anordnung(P.map(p => p.bild.c.width / p.bild.c.height)),
      z = IDVIELE.KOPF,
      k = IDBILD.flaeche(A.b, A.h),
      g = k.getContext('2d');
    g.fillStyle = '#eeeeec';
    g.fillRect(0, 0, A.b, A.h);
    g.imageSmoothingQuality = 'high';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${Math.round(z * 0.66)}px sans-serif`;
    A.L.forEach((q, i) => {
      g.drawImage(P[i].bild.c, q.x, q.y, q.b, q.h);
      g.fillStyle = '#1d1d1b';
      g.fillRect(q.x, q.y - z + 8, z * 1.5, z - 8);
      g.fillStyle = '#fff';
      g.fillText(String(N[i]), q.x + z * 0.75, q.y - z / 2 + 6);
      for (const [x, y] of wo(P[i])) {
        const r = Math.max(q.b, q.h) / 45;
        for (const [b, f] of [
          [r / 3.4, '#fff'],
          [r / 6, '#ff2f92'],
        ]) {
          // prettier-ignore
          g.beginPath();
          g.arc(q.x + x * q.b, q.y + y * q.h, r, 0, 7);
          g.lineWidth = b;
          g.strokeStyle = f;
          g.stroke();
        }
      }
    });
    return k;
  }
  const wo = p => (p.d && p.d.wo) || [],
    // (two sheets with the same key look the same)
    kenn = (B, N) => JSON.stringify(N.map(n => [n, wo(B.pins[n - 1])]));
  // (more pictures came, or somebody tapped in one of them: the sheet that lies ready is not the one it would be now)
  const frischer = B => {
    const N = IDVIELE.blaetter(rest(B))[0];
    return !!N && !(B.blatt.neu && B.blatt.neu.kenn === kenn(B, N));
  };
  async function bereite(B) {
    const Z = B.blatt,
      nr = ++Z.nr,
      gilt = () => Z.auf && nr === Z.nr;
    // (which of them it draws itself it knows when it has looked at all of them)
    while (B.laeuft && gilt()) await pause(100);
    if (!gilt()) return;
    const N = IDVIELE.blaetter(rest(B))[0];
    if (!frischer(B)) return void ((Z.neu = N ? Z.neu : null), male(B));
    const k = zeichne(B, N),
      png = await IDBILD.blob(k, 'image/png'),
      jpg = IDKOPIE.finger() ? await IDBILD.blob(k, 'image/jpeg', 0.92) : null;
    if (!gilt()) return;
    Z.neu = { N, kenn: kenn(B, N), R: N.filter(n => wo(B.pins[n - 1]).length), da: new Set(), png, jpg: jpg && new File([jpg], 'bilder.jpg', { type: 'image/jpeg' }), zeig: IDBILD.klein(k, 480).toDataURL('image/jpeg', 0.85), weg: '' }; // prettier-ignore
    male(B);
  }

  // ---------------- there ----------------
  const frage = s => IDVIELE.text({ sprache: sprache(), nummern: s.N, ringe: s.R });
  async function kopiere(B, s, was) {
    const beides = was === 'beides',
      da = await IDKOPIE.gib({ png: was === 'text' ? null : s.png, text: was === 'bild' ? '' : frage(s) });
    // (a browser that lets no picture into the clipboard: as a file)
    if (!da && was !== 'text') {
      IDKOPIE.datei(s.png, T('Bilder für meine KI') + '.png');
      if (beides) await IDKOPIE.gib({ text: frage(s) });
      toast(T('Das Bild liegt in deinen Downloads. Zieh es in den Chat, der Auftrag ist kopiert.'), 6000, true);
    } else if (!da) return void toast(T('Kopieren geht in diesem Browser nicht.'), 4000, true);
    else if (!beides) toast(T('Kopiert'), 1800);
    fort(B, s, was);
  }
  async function teile(B, s) {
    if (await IDKOPIE.teile(s.jpg, frage(s))) fort(B, s, 'geteilt');
  }
  // it is on its way: from now on its answer is waited for, and the next one is made
  function fort(B, s, was) {
    const Z = B.blatt;
    s.weg = s.weg || was;
    if (Z.neu === s) ((Z.neu = null), Z.L.push(s));
    Z.fehler = '';
    male(B);
    bereite(B);
    rueck('[data-id=blhol]');
  }

  // ---------------- and back ----------------
  // (the same words, whatever a page or the clipboard did to their blanks)
  const kern = t => t.replace(/\s+/g, ''),
    kennt = (Z, n) => Z.L.some(s => s.N.includes(n));
  function meint(t) {
    const B = brett(),
      Z = B && B.blatt;
    if (!Z || typeof t !== 'string') return false;
    if (Z.auf && H.hier()) return IDAUFTRAG.ist(t) || IDBAU.kennt(t) || /["“”„]parts/.test(t) || (warten(Z).length > 0 && t.trim().length > 40 && (/[{}]/.test(t) || !/https?:\/\//.test(t))); // prettier-ignore
    // (the steps are closed, or the window shows something else: only what names one of its numbers)
    const rein = Z.L.length ? IDAUFTRAG.danach(t) : '';
    return IDBAU.kennt(rein) && IDVIELE.teile(rein).some(q => q.nr && kennt(Z, q.nr));
  }
  async function nimm(text) {
    const B = brett(),
      Z = B.blatt,
      t = IDAUFTRAG.danach(String(text || ''));
    if (!H.hier()) H.hin();
    Object.assign(Z, { fehler: '', fehlt: [], feld: false });
    const sagt = f => ((Z.fehler = f), male(B), rueck('.gp-id-blatt .f'));
    if (!t.trim()) return sagt(text && text.trim() ? 'frage' : 'leer');
    if (Z.alt.has(kern(t))) return sagt('alt');
    // which sheet: its numbers say it. Without any, or counted from one again, it is for the one that waits for so many
    const W = warten(Z),
      roh = IDVIELE.teile(t),
      S = roh.some(q => q.nr && kennt(Z, q.nr)) ? null : W.find(s => fehlen(s).length === roh.length) || W[0],
      P = (S ? IDVIELE.teile(t, fehlen(S)) : roh).filter(q => q.nr && kennt(Z, q.nr)),
      ganz = P.filter(q => q.ganz);
    if (!P.length) return sagt('kein');
    Z.alt.add(kern(t));
    Z.geht++;
    male(B);
    if (ganz.length) rueck(`.gp-id-samm li:nth-child(${Math.min(...ganz.map(q => q.nr))})`);
    for (const q of ganz) {
      const s = Z.L.find(e => e.N.includes(q.nr));
      if (await IDSAMMLUNG.nachPlan(B.pins[q.nr - 1], q.plan)) s.da.add(q.nr);
    }
    Z.geht--;
    // (of the sheets this answer was for)
    Z.fehlt = Z.L.filter(s => P.some(q => s.N.includes(q.nr))).flatMap(fehlen);
    if (Z.fehlt.length) return sagt('fehlt');
    if (!warten(Z).length && !rest(B).length) {
      auf(B, false);
      const n = B.pins.filter(p => p.d && p.d.ki).length;
      toast(n > 1 ? T('Alle {n} sind mit deiner KI nachgebaut.', { n }) : T('Mit deiner KI nachgebaut.'), 4200, true);
    } else {
      male(B);
      bereite(B);
    }
  }
  async function hole(B) {
    const t = await IDKOPIE.hole();
    if (t !== null) return nimm(t);
    // (not allowed, or not known to this browser: a field one puts it into by hand)
    B.blatt.feld = true;
    male(B);
    requestAnimationFrame(() => document.querySelector('#gpideen textarea[data-bltext]')?.focus());
  }
  // whoever has allowed it once only has to come back. Nothing else that lies there is looked at any further
  async function zurueck() {
    const B = brett(),
      Z = B && B.blatt;
    if (!Z || !Z.auf || Z.geht || !H.hier() || !warten(Z).length) return;
    const t = await IDKOPIE.still();
    if (t && !IDAUFTRAG.ist(t) && IDBAU.kennt(t) && !Z.alt.has(kern(t)) && Z.auf) await nimm(t);
  }
  addEventListener('focus', () => setTimeout(zurueck, 120));
  addEventListener('input', e => {
    if (e.target && e.target.matches && e.target.matches('textarea[data-bltext]') && e.target.value.length > 20) nimm(e.target.value); // prettier-ignore
  });

  // ---------------- several plans, and no board ----------------
  function ohne(text) {
    const P = typeof text === 'string' && IDBAU.kennt(text) ? IDVIELE.teile(IDAUFTRAG.danach(text)).filter(q => q.ganz) : []; // prettier-ignore
    return P.length > 1 ? P.map(({ plan }) => ({ bild: null, text: '', b: {}, plan, d: { stand: 'baut', nach: true, name: plan.name } })) : null; // prettier-ignore
  }
  async function fuelle(B) {
    for (const p of B.pins) if (p.plan && !p.d.ki) await IDSAMMLUNG.nachPlan(p, p.plan);
  }

  // ---------------- its part of the window ----------------
  const SAGT = {
    kein: 'Darin ist keine Bauanleitung. Schreib deiner KI:',
    frage: 'Das ist noch der Auftrag. Füge ihn in deinen Chat ein und kopiere dann die Antwort.',
    leer: 'In der Zwischenablage ist noch keine Antwort. Kopiere sie im Chat und komm zurück.',
    alt: 'Diese Antwort ist schon eingebaut. Kopiere im Chat die neue.',
  };
  // (drawn in the next frame)
  const rueck = (s, block = 'nearest') => requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#gpideen ' + s)?.scrollIntoView({ block }))); // prettier-ignore
  function auf(B, ja) {
    const Z = B.blatt;
    Object.assign(Z, { auf: ja, fehler: '', fehlt: [], feld: false });
    IDSAMMLUNG.S.ki = ja;
    male(B);
    IDSAMMLUNG.frisch(B);
    if (ja) bereite(B);
  }
  function feld(B, h) {
    F = h;
    B.blatt = B.blatt || { auf: false, L: [], neu: null, nr: 0, geht: 0, fehler: '', fehlt: [], feld: false, alt: new Set(), el: h.el('div', { class: 'gp-id-blatt' }), wie: '' }; // prettier-ignore
    IDSAMMLUNG.S.ki = B.blatt.auf;
    if (B.blatt.auf && !B.laeuft && frischer(B)) bereite(B);
    male(B);
    return B.blatt.el;
  }
  // drawn anew only when something is different: a click must not fall between two drawings
  function male(B) {
    const Z = B.blatt,
      n = rest(B).length,
      s = hand(Z),
      wie = JSON.stringify([Z.auf, n > 0 || warten(Z).length > 0, Z.geht, Z.fehler, Z.fehlt, Z.feld, Z.auf && n, s && [s.N, s.weg], Z.neu && Z.neu.N]); // prettier-ignore
    nummeriere(B);
    if (wie === Z.wie) return;
    Z.wie = wie;
    Z.el.replaceChildren(...[Z.auf ? schritte(B, s) : n || warten(Z).length ? tuer() : null].filter(Boolean));
  }
  const tuer = () => F.knopf('blauf', { class: 'gp-id-kiauf' }, F.el('b', {}, T('Alle mit meiner KI nachbauen')), F.el('span', {}, T('Teil für Teil, auch die Rückseiten. Vier Bilder auf einmal.'))); // prettier-ignore
  function nummeriere(B) {
    const Z = B.blatt,
      da = new Set(Z.auf ? [...rest(B), ...Z.L.flatMap(fehlen)] : []);
    if (B.feld)
      [...B.feld.ul.children].forEach((li, i) => (da.has(i + 1) ? (li.dataset.nr = i + 1) : delete li.dataset.nr));
  }
  function schritte(B, s) {
    const { el, knopf } = F,
      Z = B.blatt,
      n = Z.L.length + IDVIELE.blaetter(rest(B)).length,
      i = s && s.weg ? Z.L.indexOf(s) + 1 : Z.L.length + 1,
      weg = !!(s && s.weg),
      handy = IDKOPIE.finger() && (!s || IDKOPIE.teilbar(s.jpg)),
      bereit = { 'aria-busy': String(!s) },
      pri = ja => ({ class: 'gg-btn' + (ja ? ' pri' : '') }),
      kopf = (eins, viele, q) => (n > 1 ? T(viele, { i: q, n }) : T(eins)),
      chats = CHATS.flatMap(([w, a], k) => [k ? ' ' : '', el('a', { href: a, target: '_blank', rel: 'noopener noreferrer' }, w + ' ↗')]), // prettier-ignore
      schritt = (da, ...k) => el('li', { class: da ? 'da' : '' }, ...k),
      bitte = satz(Z);
    return el(
      'div',
      { class: 'gp-id-ki' + (weg ? ' wartet' : ''), role: 'group', 'aria-label': T('Alle mit meiner KI nachbauen') },
      el('b', {}, T('Alle mit meiner KI nachbauen')),
      knopf('blzu', { class: 'zu', 'aria-label': T('Schließen') }, '×'),
      // (the very sheet the chat gets to see)
      el('div', { class: 'blatt' }, el('div', { class: 'b' }, s && el('img', { src: s.zeig, alt: '' })), el('p', {}, T('Deine KI sieht sich die Bilder an und schreibt für jedes eine Bauanleitung. Danach baut der Planer.'))), // prettier-ignore
      el(
        'ol',
        {},
        handy
          ? schritt(weg, knopf('blteil', { ...pri(!weg), ...bereit }, kopf('Bilder an meine KI schicken', 'Blatt {i} von {n} an meine KI schicken', i)), !weg && el('small', {}, T('In der Liste deine KI wählen, etwa ChatGPT, Claude oder Gemini.'))) // prettier-ignore
          : schritt(weg, knopf('blkopie', { ...pri(!weg), ...bereit }, weg ? T('Kopiert') + ' ✓' : kopf('Bilder und Auftrag kopieren', 'Blatt {i} von {n} kopieren', i))), // prettier-ignore
        handy
          ? schritt(false, T('Im Chat den Auftrag einfügen, er liegt schon in der Zwischenablage, und abschicken.'), weg && el('small', {}, knopf('bltext', {}, T('Auftrag noch einmal kopieren')))) // prettier-ignore
          : schritt(
              false,
              T('In deinem Chat einfügen ({t}) und abschicken:', { t: IDKOPIE.taste() }),
              el('div', { class: 'l' }, chats),
              weg && el('small', {}, T('Kommt dort nur eins von beiden an? Kopiere das andere einzeln:') + ' ', knopf('blbild', {}, T('Bild')), ' ', knopf('bltext', {}, T('Auftrag'))) // prettier-ignore
            ),
        schritt(
          false,
          T('Die ganze Antwort kopieren und hierher zurückkommen.') + ' ',
          Z.feld
            ? el('textarea', { rows: '2', 'data-bltext': '', placeholder: T('Antwort hier einfügen'), 'aria-label': T('Antwort hier einfügen') }) // prettier-ignore
            : knopf('blhol', pri(weg), T('Antwort einfügen'))
        )
      ),
      Z.fehler && el('div', { class: 'f', role: 'status' }, Z.fehler === 'fehlt' ? (Z.fehlt.length > 1 ? T('In der Antwort fehlen die Nummern {n}. Schreib deiner KI:', { n: Z.fehlt.join(', ') }) : T('In der Antwort fehlt die Nummer {n}. Schreib deiner KI:', { n: Z.fehlt[0] })) : T(SAGT[Z.fehler]), bitte && el('q', {}, bitte), bitte && knopf('blsatz', {}, T('Satz kopieren'))), // prettier-ignore
      // (it writes for a minute or two: meanwhile the next sheet may go into a second chat)
      weg && Z.neu && el('p', { class: 'mehr' }, T('Deine KI schreibt ein bis zwei Minuten. Inzwischen geht das nächste Blatt in einen zweiten Chat:') + ' ', knopf(handy ? 'blteilneu' : 'blneu', { class: 'gg-btn sm' }, T('Blatt {i} von {n}', { i: Z.L.length + 1, n }))), // prettier-ignore
      el('p', { class: 'leise' }, T('Die Bilder sieht nur der Chat, in den du sie einfügst.'))
    );
  }
  function klick(w) {
    if (!w.startsWith('bl')) return false;
    const B = brett();
    if (!B || !B.blatt) return true;
    const Z = B.blatt,
      s = hand(Z);
    if (w === 'blauf') {
      auf(B, true);
      rueck('.gp-id-blatt .gp-id-ki', 'start');
    } else if (w === 'blzu') auf(B, false);
    else if (w === 'blhol') hole(B);
    else if (w === 'blsatz')
      IDKOPIE.gib({ text: satz(Z) }).then(da => toast(da ? T('Kopiert. Füge den Satz in deinen Chat ein.') : T('Kopieren geht in diesem Browser nicht.'), 3600)); // prettier-ignore
    else if (w === 'blneu') Z.neu && kopiere(B, Z.neu, 'beides');
    else if (w === 'blteilneu') Z.neu && teile(B, Z.neu);
    else if (!s) return true;
    else if (w === 'blkopie') kopiere(B, s, 'beides');
    else if (w === 'blbild') kopiere(B, s, 'bild');
    else if (w === 'bltext') kopiere(B, s, 'text');
    else if (w === 'blteil') teile(B, s);
    return true;
  }
  const stil = document.createElement('style');
  stil.id = 'gp-id-blatt-stil';
  stil.textContent = `
.gp-id-blatt{display:grid}
.gp-id-blatt:empty{display:none}
.gp-id-blatt .blatt{display:grid;grid-template-columns:104px 1fr;gap:12px;align-items:center;margin-top:9px}
#gpideen .gp-id-blatt .blatt :is(p,.b){margin:0}
#gpideen .gp-id-blatt small button+button{margin-left:8px}
.gp-id-blatt .blatt .b{height:84px;border-radius:7px}
#gpideen .gp-id-blatt .mehr{display:block;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.gp-id-blatt .mehr .gg-btn{display:block;margin-top:6px}
.gp-id-samm li{position:relative}
.gp-id-samm li[data-nr]::before{content:attr(data-nr);position:absolute;z-index:2;top:7px;right:7px;min-width:12px;padding:0 6px;border-radius:6px;background:var(--ink);color:var(--paper);font:600 13px/24px var(--f-body);text-align:center}
.gp-id-samm .nach .f{inset:0;width:100%;height:100%;border:0;border-radius:0;opacity:1}
.gp-id-samm .nach :is(.s,.d){opacity:0;animation:none}
.gp-id-samm img.f[src=""]{display:none}
@media (max-width:900px){#gpideen .gp-id-blatt .gp-id-ki.wartet .blatt{display:none}}`;
  document.head.append(stil);
  return { haenge: h => void (H = h), feld, klick, meint, nimm, ohne, fuelle };
})();

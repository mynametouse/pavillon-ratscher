// ===================== planer: „… teilen“ – the window with the link and the file (TEILFENSTER) =====================
// Opens over „Meine Gärten“ and over the garden in 3D: there the page gives the packet with the plan as it is now (raum.js)
//   window.PLANER_TEILEN = () => TEILFENSTER.zeig({ ...paket, entwurf: RAUM.nach(paket.id) || paket.entwurf });
//   TEILFENSTER.zeig(paket, W?) → the <dialog>          W: the windows of the page (gaerten_fenster.js); none: its own
import { T } from '../grund_text.js';
import { ABLAGE } from './ablage.js';
import { GPFENSTER } from './gaerten_fenster.js';
import { TEILEN } from './teilen.js';
export const TEILFENSTER = (() => {
  const { E, knopf } = GPFENSTER;
  let eigen = null;
  function zeig(p, W = (eigen = eigen || GPFENSTER.auf())) {
    const sag = E('p', {}, T('Der ganze Garten steckt im Link, nichts wird hochgeladen.')),
      // (a phone hands the link straight to the messages: the sheet of the system)
      handy = !!navigator.share && matchMedia('(hover: none) and (pointer: coarse)').matches,
      schick = handy && knopf(T('Verschicken …'), { tu: 'schick', pri: true, disabled: true }),
      kopiere = knopf(T('Link kopieren'), { tu: 'link', pri: !handy, disabled: true }),
      d = W.fenster(
        T('„{name}“ teilen', { name: p.name }),
        E('div', { class: 'gp-weg' }, E('b', {}, T('Als Link')), sag, ...(handy ? [schick] : []), kopiere),
        E(
          'div',
          { class: 'gp-weg' },
          E('b', {}, T('Als Datei')),
          E('p', {}, T('Zum Verschicken oder Aufheben. Öffnen lässt sie sich bei „Meine Gärten“.')),
          knopf(T('Datei sichern'), { tu: 'datei', onclick: sichere })
        ),
        E('p', { class: 'gp-klein' }, T('Wer den Garten bekommt, sieht auch, wo das Grundstück liegt.'))
      );
    function sichere() {
      const name = TEILEN.lade(TEILEN.alsDatei(p));
      d.close();
      W.melde(T('Gesichert als {name}, im Ordner für Downloads.', { name }));
    }
    async function kopier(link) {
      let kopiert = true;
      try {
        await navigator.clipboard.writeText(link);
      } catch (e) {
        kopiert = false; // (the browser does not let the page do it: by hand)
        const feld = E('input', { class: 'gp-namefeld', readonly: true, 'aria-label': T('Link zum Garten') }),
          taste = /Mac|iP(hone|ad)/.test(navigator.platform) ? '⌘ + C' : 'Strg + C';
        feld.value = link;
        sag.replaceChildren(T('Kopiere ihn mit {taste}:', { taste }), feld);
        kopiere.remove();
        feld.select();
      }
      if (!kopiert) return;
      d.close();
      W.melde(T('Der Link zu „{name}“ ist kopiert. Füg ihn in eine Nachricht ein.', { name: p.name }));
    }
    // (the window first: packing a large garden takes a moment)
    setTimeout(() => {
      let r = null,
        q = null;
      try {
        r = TEILEN.alsLink(p);
        // (read before it is given away: no link that does not open)
        q = r.passt && TEILEN.ausLink(r.link).paket;
      } catch (e) {
        console.warn('teilen', e);
      }
      if (!q) {
        sag.textContent = r && !r.passt ? T('Dieser Garten ist zu groß für einen Link. Schick ihn als Datei.') : T('Dieser Garten ließ sich nicht in einen Link packen. Schick ihn als Datei.'); // prettier-ignore
        if (handy) schick.remove();
        return kopiere.remove();
      }
      // (whoever opens his own link to see what it does has this garden already)
      ABLAGE.merke(p, q);
      const dazu = r.weggelassen.slice();
      if (r.laenge > TEILEN.KURZ) dazu.push(T('Er ist {n} Zeichen lang. Passt er nicht in eine Nachricht, schick lieber die Datei.', { n: r.laenge })); // prettier-ignore
      if (dazu.length) sag.append(' ' + dazu.join(' '));
      kopiere.disabled = false;
      kopiere.addEventListener('click', () => kopier(r.link));
      if (!handy) return;
      schick.disabled = false;
      schick.addEventListener('click', () =>
        navigator.share({ title: p.name, url: r.link }).then(
          () => d.close(),
          e => e.name === 'AbortError' || kopier(r.link)
        )
      );
    }, 60);
    return d;
  }
  return { zeig };
})();

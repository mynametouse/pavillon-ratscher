// The library of rebuilt things in the evaluation (dienst/dinge.js, src/grund/ideen/id_regal.js): what lies there, the newest first, with a picture out of its plan. Falko gives a thing another
// name or another place, hides it or deletes it; what he has said himself stays so, whatever is built later. Who has built it stands nowhere.
//   const B = BIBLIOTHEK({ E, frage, zweimal, neu })        zweimal(text, sure?, do): a button that asks twice          neu() draws the page again
//   await B.hole()          B.seite() → elements
import { REGALREIN } from '../../src/grund/ideen/regal_rein.js';
import { dingbild } from './dingbild.js';
export function BIBLIOTHEK({ E, frage, zweimal, neu }) {
  const FACH = { bauten: 'Bauten', wege: 'Wege', dinge: 'Dinge', technik: 'Technik' }, AUF_EINMAL = 40;
  let L = null, grund = '', suche = '', wieviel = AUF_EINMAL;
  const zahl = v => v.toLocaleString('de-DE', { maximumFractionDigits: 2 }),
    tag = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' });
  async function hole() {
    try {
      L = (await frage('dinge?alle=1')).L;
      grund = '';
    } catch (e) {
      if (e.status === 401) throw e;
      L = null;
      grund = e.message;
    }
  }
  const tu = async d => {
    await frage('dinge', { method: 'POST', body: JSON.stringify(d) });
    await hole();
    neu();
  };
  // ---------------- pictures: one after the other, of what is to be seen; twelve plans in one question ----------------
  const BILD = new Map(), PLAN = new Map();
  let dran = false;
  const sicht = new IntersectionObserver(Z => { if (Z.some(z => z.isIntersecting)) male(); }, { rootMargin: '200px' });
  const leere = () => [...document.querySelectorAll('.dinge canvas[data-nr]')].filter(c => !BILD.has(c.dataset.nr)),
    nah = c => { const q = c.getBoundingClientRect(); return q.bottom > -200 && q.top < innerHeight + 200; },
    zeig = c => { const r = BILD.get(c.dataset.nr); if (r) c.getContext('2d').putImageData(new ImageData(r.px, r.b, r.h), 0, 0); };
  async function male() {
    if (dran) return;
    dran = true;
    try {
      for (let c; (c = leere().find(nah)); ) {
        const nr = c.dataset.nr;
        if (!PLAN.has(nr)) {
          const N = [nr, ...leere().map(q => q.dataset.nr).filter(n => n !== nr && !PLAN.has(n))].slice(0, 12), { P } = await frage('dinge?alle=1&nr=' + N).catch(() => ({ P: {} }));
          for (const n of N) PLAN.set(n, P[n] || null);
        }
        const p = PLAN.get(nr);
        let r = null;
        try { r = p && dingbild(p.plan, p.view); } catch (e) { console.warn(nr, e); }
        BILD.set(nr, r);
        for (const q of document.querySelectorAll(`.dinge canvas[data-nr="${nr}"]`)) zeig(q);
        await new Promise(g => setTimeout(g, 20));
      }
    } finally { dran = false; }
  }
  function karte(e) {
    const sagt = E('p', { role: 'alert', class: 'schwach' }), bild = E('canvas', { width: 220, height: 165, 'data-nr': e.nr, role: 'img', 'aria-label': e.name }),
      mit = fn => async q => { sagt.textContent = ''; try { await fn(q.target); } catch (f) { sagt.textContent = f.message; } },
      weg = e.stand === 'weg';
    zeig(bild);
    sicht.observe(bild);
    return E('article', { class: weg ? 'weg' : null }, bild,
      E('header', {}, weg && E('span', { class: 'chip aus' }, 'Ausgeblendet'), E('span', {}, e.mass.map(zahl).join(' × ') + ' m'), e.preis && E('span', {}, `etwa ${zahl(e.preis[0])} bis ${zahl(e.preis[1])} €`), E('span', {}, tag(e.tag))),
      E('input', { type: 'text', maxlength: 40, value: e.name, 'aria-label': 'Name', onchange: mit(q => tu({ nr: e.nr, name: q.value })) }),
      E('select', { 'aria-label': 'Kategorie', onchange: mit(q => tu({ nr: e.nr, kat: q.value })) }, Object.entries(FACH).map(([f, n]) => E('optgroup', { label: n }, Object.entries(REGALREIN.PLATZ).filter(([k]) => k.startsWith(f + '/')).map(([k, t]) => E('option', { value: k, selected: k === e.kat }, t))))),
      E('div', { class: 'tu' }, E('button', { class: 'taste leicht', onclick: mit(() => tu({ nr: e.nr, stand: weg ? 'da' : 'weg' })) }, weg ? 'Wieder zeigen' : 'Ausblenden'), zweimal('Löschen', 'Wirklich löschen?', () => tu({ nr: e.nr, loeschen: true }))), sagt);
  }
  function seite() {
    sicht.disconnect();
    const da = (L || []).filter(e => e.stand === 'da').length,
      Z = (L || []).filter(e => (e.name + ' ' + REGALREIN.PLATZ[e.kat]).toLowerCase().includes(suche));
    return [
      E('h2', {}, 'Nachgebaute Dinge'),
      E('p', {}, !L ? (grund === 'zu' ? 'Die Datenbank dafür ist noch nicht angelegt. Das geschieht mit der nächsten Fassung der Testseite.' : 'Die Bibliothek antwortet gerade nicht. Lade die Seite neu.') : L.length ? `${da === 1 ? 'Ein Ding steht' : da + ' Dinge stehen'} für alle in der Bibliothek.` : 'Noch nichts. Sobald jemand ein Ding genau nachbauen lässt, steht es hier und in der Bibliothek.'),
      E('p', { class: 'leise' }, 'Gespeichert ist nur der Bauplan, nie das Bild und nicht, wer es war. Was du umbenennst oder umstellst, bleibt so. Ausgeblendetes verschwindet aus der Bibliothek. In Gärten, in denen es schon steht, bleibt es stehen.'),
      L && L.length > 8 && E('div', { class: 'leiste' }, E('input', { type: 'search', placeholder: 'Ding suchen', 'aria-label': 'Ding suchen', value: suche, onchange: e => ((suche = e.target.value.trim().toLowerCase()), (wieviel = AUF_EINMAL), neu()) })),
      Z.length > 0 && E('div', { class: 'zettel themen dinge' }, Z.slice(0, wieviel).map(karte)),
      Z.length > wieviel && E('div', { class: 'leiste' }, E('button', { class: 'taste leicht', onclick: () => ((wieviel += AUF_EINMAL), neu()) }, `${Z.length - wieviel} weitere zeigen`)),
    ];
  }
  return { hole, seite };
}

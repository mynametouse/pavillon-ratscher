// The sign-up of the landing page (docs/planer/landingpage.md). An e-mail address goes to the service, two or three questions may follow on the same spot. Where the service is not there, or
// closed, the page says so, and nothing is kept: neither here nor there. What the service answers: { ok, token, brief: a mail is on its way } or { ok: false, grund: 'mail' | 'zu' | 'voll' }.
import { adresse } from '../../konto/schluessel.js';
import { FRAGEN } from './fragen.js';
const $ = (s, o = document) => o.querySelector(s),
  alle = (s, o = document) => [...o.querySelectorAll(s)],
  ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  // where somebody has the link from: a short word behind it, the same as on the test's own page
  von = ((new URLSearchParams(location.search).get('von') || '').toLowerCase().match(/^[a-z0-9-]{1,20}$/) || [''])[0];
const SAGT = {
  leer: 'Trag hier deine E-Mail-Adresse ein.',
  mail: 'Da fehlt noch etwas. Richtig ist zum Beispiel name@beispiel.de',
  zu: 'Die Anmeldung öffnet in den nächsten Tagen. Deine Adresse wurde nicht gespeichert.',
  voll: 'Heute haben sich schon sehr viele eingetragen. Versuch es morgen noch einmal.',
  netz: 'Das kam nicht an. Prüf deine Internetverbindung und versuch es noch einmal.',
};
async function frag(wohin, was) {
  try {
    const r = await fetch(wohin, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(was) });
    return /json/.test(r.headers.get('content-type') || '') ? await r.json() : { ok: false, grund: 'zu' }; // (a page instead of an answer: no service there)
  } catch (e) {
    return { ok: false, grund: 'netz' };
  }
}

for (const f of alle('form.dabei')) {
  const feld = $('input', f),
    taste = $('button', f),
    sage = w => {
      f.classList.toggle('nochnicht', w === 'mail' || w === 'leer');
      feld.toggleAttribute('aria-invalid', w === 'mail' || w === 'leer');
      $('.sagt', f).textContent = w ? SAGT[w] || SAGT.netz : '';
    };
  feld.addEventListener('input', () => sage(''));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const mail = adresse(feld.value);
    if (!mail) return (sage(feld.value.trim() ? 'mail' : 'leer'), feld.focus());
    taste.disabled = true;
    const r = await frag('api/dabei', { mail, von });
    taste.disabled = false;
    if (r.ok) danke(f, mail, r);
    else (sage(r.grund), r.grund === 'mail' && feld.focus());
  });
}

// ---- the same spot afterwards: where the link goes, two or three questions, and the page to pass on ----
function danke(form, mail, { token, brief }) {
  const d = $('#danke').content.firstElementChild.cloneNode(true),
    f = $('form', d);
  $('i', d).textContent = mail;
  if (brief) $('span', d).textContent = 'Eine E-Mail ist unterwegs an';
  $('.spam', d).hidden = !brief;
  for (const k of alle('.knoepfe', d))
    for (const [id, name] of FRAGEN[k.dataset.frage]) {
      const l = document.createElement('label'),
        i = document.createElement('input'),
        s = document.createElement('span');
      Object.assign(i, { type: 'radio', name: k.dataset.frage, value: id });
      s.textContent = name;
      l.append(i, s);
      k.append(l);
    }
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const r = await frag('api/dabei/mehr', { token, ...Object.fromEntries(new FormData(f)) }),
      p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.textContent = r.ok ? 'Danke, das hilft.' : SAGT.netz;
    if (r.ok) return f.replaceWith(p);
    $('[role=status]', f)?.remove();
    f.append(p);
  });
  if (!token) f.remove();
  $('.weiter button', d).addEventListener('click', e => weiter(e.currentTarget));
  for (const g of alle('form.dabei')) if (g !== form) g.replaceWith(Object.assign(document.createElement('p'), { className: 'steht', textContent: 'Du stehst schon auf der Liste.' })); // prettier-ignore
  form.replaceWith(d);
  mit.hidden = true;
  augen.disconnect();
  d.focus({ preventScroll: true });
  const y = d.getBoundingClientRect();
  if (y.top < 0 || y.top > innerHeight * 0.7) d.scrollIntoView({ block: 'center', behavior: ruhig ? 'auto' : 'smooth' });
}
async function weiter(b) {
  const url = location.origin + location.pathname + '?von=empfohlen';
  try {
    if (navigator.share) return await navigator.share({ title: document.title, text: 'Ein Gartenplaner, der dein Grundstück schon kennt. Tester gesucht:', url });
    await navigator.clipboard.writeText(url);
    b.textContent = 'Link kopiert';
  } catch (e) {
    if (e.name !== 'AbortError') b.replaceWith(url); // (neither sharing nor copying: then the address itself, to be marked)
  }
}

// ---- on a telephone the button goes along while neither a field nor the film is to be seen ----
const mit = $('.unterwegs'),
  zuSehen = new Set(),
  augen = new IntersectionObserver(E => {
    for (const e of E) zuSehen[e.isIntersecting ? 'add' : 'delete'](e.target);
    mit.hidden = zuSehen.size > 0;
  });
for (const f of alle('form.dabei span, #saal')) augen.observe(f); // (the field and its button: the form itself touches the screen's edge before anything of it is to be seen)
for (const a of alle('a[href="#mail"]'))
  a.addEventListener('click', e => {
    const feld = $('#mail');
    if (!feld) return;
    e.preventDefault();
    feld.focus({ preventScroll: true });
    feld.scrollIntoView({ block: 'center', behavior: ruhig ? 'auto' : 'smooth' });
  });

// The public start page: the address goes to the map, and the minute runs along the folding rule (docs/planer/startseite.md). The landing page of the test phase has the same minute, and
// another field (dabei.js, docs/planer/landingpage.md).
import { SEKUNDEN, bei, kapitelBei } from './minute.js';
const $ = s => document.querySelector(s),
  ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches,
  sparsam = !!(
    navigator.connection &&
    (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''))
  ),
  schmal = matchMedia('(max-width: 900px)').matches;

// ---- the address: behind the #, so that it never reaches a server's list of visits ----
for (const f of document.querySelectorAll('form.adresse:not(.dabei)'))
  f.addEventListener('submit', e => {
    e.preventDefault();
    const feld = f.querySelector('input'),
      ort = feld.value.trim();
    if (!ort) return feld.focus();
    location.href = 'planer/neu.html#suche=' + encodeURIComponent(ort);
  });

// ---- an idea can be brought here already (ideen.js): its window comes instead of the example garden the button leads to otherwise ----
if (/Mac/.test(navigator.platform || '')) for (const k of document.querySelectorAll('[data-strg]')) k.textContent = '⌘';
{
  const knopf = $('#idee');
  let da = null;
  const hole = () => (da ||= import('./ideen.js').then(m => m.auf()).catch(() => null)); // (not there: the link does it)
  if (knopf?.dataset.eingang !== undefined) {
    knopf.addEventListener('click', async e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const q = await hole();
      if (q) q.zeige();
      else location.href = knopf.href;
    });
    for (const e of ['pointerenter', 'focus']) knopf.addEventListener(e, hole, { once: true });
    if (!sparsam) addEventListener('load', () => setTimeout(hole, 3500)); // (from then on Ctrl + V works on this page)
  }
}

// ---- the product film, with its voice, over the page (film.js; without the film there is no button). Its player is here before the click: Safari lets a film begin only within one ----
if ($('#ton')) {
  const da = import('./film.js').catch(() => null);
  let F = null;
  da.then(m => (F = m));
  $('#ton').addEventListener('click', async () => {
    selbst = true;
    if (laeuft()) film.pause();
    if (!F) await da;
    F?.auf();
  });
}

// ---- the rule: a line each fifth of a centimetre, a longer one at the half and the whole, a number every five ----
const stab = $('.stab'),
  striche = document.createElement('div');
striche.className = 'striche';
{
  let d = ['', '', ''];
  for (let i = 1; i < SEKUNDEN * 5; i++) {
    const art = i % 25 === 0 ? 2 : i % 5 === 0 ? 1 : 0;
    d[art] += `M${i} 0v${[5.5, 9.5, 13][art]}`;
  }
  striche.innerHTML =
    `<svg viewBox="0 0 ${SEKUNDEN * 5} 31" preserveAspectRatio="none">` +
    d
      .map(
        (q, i) =>
          `<path d="${q}" stroke="currentColor" stroke-width="${[0.8, 1, 1.3][i]}" vector-effect="non-scaling-stroke" opacity="${[0.5, 0.75, 1][i]}"/>`
      )
      .join('') + // prettier-ignore
    '</svg>';
  for (let s = 5; s < SEKUNDEN; s += 5) {
    const b = document.createElement('b');
    b.textContent = s;
    b.style.left = (s / SEKUNDEN) * 100 + '%';
    if (s % 20 === 0) b.style.marginLeft = '-19px'; // (beside the rivet)
    if (s % 10) b.className = 'halb';
    striche.append(b);
  }
  stab.querySelector('.holz').after(striche);
}

// ---- the minute ----
const M = $('#minute'),
  F = $('#fenster'),
  zeit = $('#zeit'),
  wort = $('#wort'),
  spiel = $('#spiel'),
  K = [...document.querySelectorAll('#kapitel button')];
let film = null,
  zieht = false,
  gesagt = '';
function sage(t, ende) {
  const q = ende ? { titel: 'Und jetzt deiner.', satz: document.body.dataset.ende || 'Gib deine Adresse ein, dann beginnt es von vorn, nur in deinem Garten.' } : bei(t), // prettier-ignore
    neu = q.titel + q.satz;
  if (neu !== gesagt) {
    gesagt = neu;
    wort.innerHTML = '';
    const b = document.createElement('b'),
      s = document.createElement('span');
    b.textContent = q.titel;
    s.textContent = q.satz;
    wort.append(b, ' ', s);
  }
  const k = kapitelBei(t);
  K.forEach((b, i) => (i === k && !ende ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
}
function stelle(t) {
  if (!zieht) zeit.value = t;
  zeit.setAttribute('aria-valuetext', `Sekunde ${Math.round(t)}, ${K[kapitelBei(t)].textContent}`);
}
const laeuft = () => film && !film.paused && !film.ended;
function knopf() {
  M.classList.toggle('an', !!laeuft());
  spiel.setAttribute('aria-label', laeuft() ? 'Anhalten' : film && film.currentTime > 0 && !film.ended ? 'Weiter' : 'Eine Minute ansehen'); // prettier-ignore
}
// The film is fetched when somebody wants it, in the size of his screen. A server that sends parts of a file is asked for the parts as they are needed. Cloudflare's sends whole files
// only (Safari would then show nothing, and nobody could jump): there the whole is fetched first, the ring round the button tells how far it is, and the browser keeps it for the next visit.
async function quelle() {
  const q =
      new URL(`film/minute-${schmal ? 'klein' : 'gross'}.mp4`, import.meta.url).href + new URL(import.meta.url).search,
    halt = new AbortController(),
    r = await fetch(q, { headers: { range: 'bytes=0-1' }, cache: 'no-store', signal: halt.signal });
  if (!r.ok) throw new Error(r.status);
  if (r.status === 206) return q;
  halt.abort();
  const g = await fetch(q),
    ganz = +g.headers.get('content-length'),
    teile = [];
  if (!g.ok) throw new Error(g.status);
  let da = 0;
  for (const leser = g.body.getReader(); ;) {
    const { done, value } = await leser.read();
    if (done) break;
    teile.push(value);
    da += value.length;
    if (ganz) (M.classList.add('misst'), M.style.setProperty('--weit', Math.min(1, da / ganz).toFixed(3)));
  }
  M.classList.remove('misst');
  return URL.createObjectURL(new Blob(teile, { type: 'video/mp4' }));
}
let bereit = null;
function hole() {
  if (bereit) return bereit;
  film = document.createElement('video');
  Object.assign(film, { muted: true, playsInline: true, preload: 'auto', disablePictureInPicture: true, tabIndex: -1 });
  for (const a of ['muted', 'playsinline']) film.setAttribute(a, '');
  film.setAttribute('aria-hidden', 'true');
  film.addEventListener('timeupdate', () => laeuft() || takt());
  film.addEventListener('playing', () => (F.classList.add('laeuft'), M.classList.remove('holt'), knopf(), takt()));
  film.addEventListener('seeked', () => (F.classList.add('laeuft'), takt()));
  film.addEventListener('waiting', () => M.classList.add('holt'));
  film.addEventListener('pause', knopf);
  film.addEventListener('ended', () => {
    F.classList.remove('laeuft'); // (back to the garden in the evening)
    stelle(SEKUNDEN);
    sage(SEKUNDEN, true);
    knopf();
    $('form.adresse').classList.add('dran'); // (the yellow of the border runs once round the field)
  });
  F.append(film);
  bereit = quelle().then(
    q =>
      new Promise((ok, nein) => {
        film.addEventListener('loadedmetadata', ok, { once: true });
        film.addEventListener('error', nein, { once: true });
        film.src = q;
      })
  );
  // the way to the film is cut, or it cannot be played: the picture stays, and the words say so
  bereit.catch(() => {
    film.remove();
    film = null;
    M.classList.add('ohne');
    wort.textContent = 'Der Film lässt sich gerade nicht abspielen. Der Planer selbst geht trotzdem.';
  });
  return bereit;
}
let bild = 0;
function takt() {
  cancelAnimationFrame(bild);
  if (!film || film.ended) return;
  stelle(film.currentTime);
  sage(film.currentTime);
  if (laeuft()) bild = requestAnimationFrame(takt);
}
async function spiele(ab) {
  const dreht = setTimeout(() => M.classList.add('holt'), 250); // (only if it takes a moment)
  try {
    await hole();
    if (ab !== undefined) film.currentTime = ab;
    else if (film.ended) film.currentTime = 0;
    await film.play();
  } catch (e) {
    film && knopf(); // (the browser wants to be pressed once more)
  }
  clearTimeout(dreht);
  M.classList.remove('holt');
}
let hin = 0;
async function springe(t) {
  hin = t = Math.min(t, SEKUNDEN - 0.05);
  stelle(t);
  sage(t);
  await hole().catch(() => {});
  if (film && hin === t) film.currentTime = t;
}
let selbst = false; // (somebody has taken it into his own hands)
spiel.addEventListener('click', () => {
  selbst = true;
  if (laeuft()) film.pause();
  else spiele();
});
F.addEventListener('click', () => spiel.click()); // (the picture is as good a place to press)
K.forEach(b =>
  b.addEventListener('click', () => ((selbst = true), stelle(+b.dataset.t), sage(+b.dataset.t), spiele(+b.dataset.t)))
);
zeit.addEventListener('input', () => {
  selbst = zieht = true;
  springe(+zeit.value);
});
for (const e of ['change', 'pointerup', 'blur']) zeit.addEventListener(e, () => (zieht = false));
zeit.addEventListener('keydown', e => {
  const weit = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (weit) (e.preventDefault(), (selbst = true), springe(Math.max(0, Math.min(SEKUNDEN, +zeit.value + weit))));
  if (e.key === ' ' || e.key === 'Enter') (e.preventDefault(), spiel.click());
});
document.addEventListener('visibilitychange', () => document.hidden && laeuft() && film.pause());
// on a computer it begins by itself once the page stands, unless somebody wants less movement, saves data or is already typing; the button stops it
if (!ruhig && !sparsam && !schmal)
  addEventListener('load', () => {
    const darf = () =>
      !selbst && !document.hidden && scrollY < 200 && !document.querySelector('input:not([type=range]):focus');
    if (darf()) hole().catch(() => {}); // (on its way while the page is read)
    setTimeout(() => darf() && spiele(), 1600);
  });

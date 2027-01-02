// The film on the landing page (docs/planer/landingpage.md): one film, in its place, with its sound. Falko, 2.1.2027, 1:23, on his iPhone: „dass es nicht sofort bei Klick startet und man denkt
// es funktioniert nicht und dann mehrmals tippt bis es los geht. Und nach Start ist der Button ständig im Bild!“ So the film stands in the page from the beginning and is told to play within the
// tap itself; the button is gone with the same tap, a ring says that the film is on its way, and from then on there is only the browser's own bar.
const $ = s => document.querySelector(s),
  S = $('#saal'),
  V = $('#kino'),
  A = $('#aus'),
  sag = t => ($('#laedt').textContent = t);
let holt = 0, // (the ring comes only when it takes a moment)
  geholt = false;
const wartet = () => {
  clearTimeout(holt);
  holt = setTimeout(() => (S.classList.add('holt'), sag('Der Film lädt …')), 200);
};
const da = () => {
  clearTimeout(holt);
  S.classList.remove('holt');
  sag('');
};
function spiele(ab) {
  S.classList.add('an');
  A.hidden = true;
  V.controls = true;
  if (ab !== undefined) V.currentTime = ab;
  if (V.readyState < 3) wartet();
  V.play().catch(e => e.name === 'NotAllowedError' && da()); // (then the browser's own button stands in the middle)
}
// Safari plays a film only from a server that hands out parts of a file. Ours does, Cloudflare's own address (…pages.dev) does not: there the whole is fetched, and one sees how far it is
async function ganz() {
  if (geholt) return (da(), sag('Der Film lässt sich in diesem Browser nicht abspielen.'));
  geholt = true;
  const q = [...V.querySelectorAll('source')].pop().src,
    r = await fetch(q),
    soll = +r.headers.get('content-length'),
    teile = [];
  let n = 0;
  clearTimeout(holt);
  S.classList.add('holt');
  for (const leser = r.body.getReader(); ;) {
    const { done, value } = await leser.read();
    if (done) break;
    teile.push(value);
    n += value.length;
    if (soll) sag(`Der Film lädt, ${Math.round((100 * n) / soll)} %`);
  }
  V.src = URL.createObjectURL(new Blob(teile, { type: 'video/mp4' }));
  V.play().catch(da);
}
if (V) {
  $('#spiel').addEventListener('click', () => spiele());
  $('#nochmal').addEventListener('click', () => spiele(0));
  for (const b of document.querySelectorAll('#stellen button')) b.addEventListener('click', () => (spiele(+b.dataset.t), S.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))); // prettier-ignore
  // (the link in the first view goes there and begins, in one tap)
  for (const a of document.querySelectorAll('a[href="#film"]')) a.addEventListener('click', () => spiele());
  V.addEventListener('playing', da);
  V.addEventListener('waiting', wartet);
  V.addEventListener('ended', () => {
    V.controls = false;
    A.hidden = false;
    if (document.fullscreenElement) document.exitFullscreen();
    V.webkitExitFullscreen?.();
  });
  (V.querySelector('source:last-of-type') || V).addEventListener('error', () => S.classList.contains('an') && ganz().catch(() => (da(), sag('Der Film lässt sich gerade nicht laden.')))); // prettier-ignore
  // somebody without sound reads along
  const lies = () => [...V.textTracks].forEach((t, i) => (t.mode = i === 0 && (V.muted || V.volume === 0) ? 'showing' : t.mode === 'showing' && i === 0 ? 'hidden' : t.mode)); // prettier-ignore
  V.addEventListener('volumechange', lies);
  // its picture, and where the film begins, are fetched when somebody is on the way there
  const spart =
    navigator.connection && (navigator.connection.saveData || /2g|3g/.test(navigator.connection.effectiveType || ''));
  const nah = new IntersectionObserver(
    (E, o) => {
      if (!E.some(e => e.isIntersecting)) return;
      o.disconnect();
      V.poster = matchMedia('(max-width: 760px)').matches ? V.dataset.schmal : V.dataset.bild;
      if (!spart && V.paused) V.preload = 'metadata';
    },
    { rootMargin: '200px' }
  );
  // (looked at once the page stands: while its first pictures are still on their way it is short, and the film seems near)
  if (document.readyState === 'complete') nah.observe(S);
  else addEventListener('load', () => nah.observe(S));
  // whose address ends with #film (…/video leads here) stands in front of it
  if (location.hash === '#film') S.classList.add('hier');
}

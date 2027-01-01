// ===================== planer: a film in a <video> that somebody has just asked for (FILMSPIEL) =====================
// Safari plays a film only from a server that hands out parts of a file, and Cloudflare's hands out whole ones: then all of it is fetched first, and one sees how far it is.
// Used by the planner's first page (film_fenster.js) and by the first page of the product test (planer/erprobung/willkommen.js).
//   FILMSPIEL.spiele(v, datei, sag) → stop(): pauses and gives everything back       called within the click       sag('holt', percent) | sag('') it plays | sag('nicht') it cannot be played here
export const FILMSPIEL = (() => {
  // → an address to play from (blob: – to be given back), or the film's own where parts are to be had
  async function holen(datei, signal, sag) {
    const a = await fetch(datei, { headers: { Range: 'bytes=0-1' }, signal });
    if (a.status !== 200 || !a.body) return datei;
    const soll = +a.headers.get('content-length') || 0,
      teile = [];
    let n = 0;
    for (const leser = a.body.getReader(); ;) {
      const { done, value } = await leser.read();
      if (done) break;
      teile.push(value);
      n += value.length;
      if (soll) sag('holt', Math.min(90, 10 * Math.floor((10 * n) / soll)));
    }
    return URL.createObjectURL(new Blob(teile, { type: 'video/mp4' }));
  }
  function spiele(v, datei, sag) {
    const ende = new AbortController();
    let blob = '';
    const los = url => {
      if (ende.signal.aborted) return url.startsWith('blob:') && URL.revokeObjectURL(url);
      if (url.startsWith('blob:')) blob = url;
      sag('');
      v.src = url;
      v.play().catch(() => 0); // (then there is the button in its middle)
    };
    v.addEventListener('error', () => v.getAttribute('src') && sag('nicht'), { signal: ende.signal });
    if (/Apple/.test(navigator.vendor)) {
      v.load(); // (within the tap: from here on the page may start it, even after a while)
      holen(datei, ende.signal, sag).then(los, () => los(datei));
    } else los(datei);
    return () => {
      ende.abort();
      v.pause();
      v.replaceChildren();
      v.removeAttribute('src');
      v.load();
      if (blob) URL.revokeObjectURL(blob);
    };
  }
  // the small copy for a small screen and for somebody who saves data
  const welche = film => (film.klein && (matchMedia('(max-width: 700px)').matches || (navigator.connection && navigator.connection.saveData)) ? film.klein : film.datei); // prettier-ignore
  return { spiele, welche };
})();

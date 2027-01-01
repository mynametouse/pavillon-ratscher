// planer: lighter versions of the website's pictures (docs/planer/tempo.md, „Leichte Bilder“). They lie in …/planer/leicht/<how often halved>/<path>.avif, leicht/machen.py makes them and
// leicht/liste.json says which there are. A page asks for one of them first; a browser that cannot read AVIF, or a file that is broken or missing, leads to the picture itself.
// A model (models/) keeps its name, there it is the pictures inside that are AVIF; the light of a sky (hdri/) is kept as a picture; a recording (snd/) stays an MP3, half as fine.
//   L.fuer(url, teil) → the light file's address | null      teil: it may be halved that often (without: on a phone once, on a laptop not at all)
//   L.teil(url)       → how often the picture behind this address is halved already
//   L.fehlt(url)      it could not be read: never again, and after the third none at all           L.ton(url) → the mean colour of a photo (0xrrggbb) | null
//   L.licht(url)      the light of a sky (hdri/) → Promise { width, height, data: red, green, blue, 1 as linear numbers } | null: there is no light version
//   L.an, L.bereit    can this browser read them (false until it is known; the promise says when)      L.klein   a phone or a tablet (core/assets.js TEXHALF says so once it runs)
//   leichtVon(list, { wurzel, ort }) → L       list: { 'tex/lawn_col.jpg': '012#6b7a3c' } the versions there are, and the mean colour. „1“ alone: half the size will do for everybody
// the light of a sky out of the numbers of its picture (leicht/machen.py himmel: the cube root of it, 6 is white). ton: the mean of these numbers as the list knows it – a browser that
// hides from a page what is in a picture gives back others, and the garden would lie in a blaze: an error, the light itself comes
export function lichtAus(p, ton) {
  const K = Float32Array.from({ length: 256 }, (_, i) => 6 * (i / 255) ** 3),
    d = new Float32Array(p.length),
    S = [0, 0, 0];
  for (let i = 0; i < p.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      d[i + k] = K[p[i + k]];
      S[k] += p[i + k];
    }
    d[i + 3] = 1;
  }
  if (S.some((s, k) => !(Math.abs((s * 4) / p.length - ((ton >> (16 - 8 * k)) & 255)) < 3)))
    throw Error('not the picture that was packed');
  return d;
}
export function leichtVon(D, { wurzel = '../', ort = 'leicht/' } = {}) {
  const WEG = new Set(),
    datei = (p, t) => `${ort}${t}/${/^(models|snd)\//.test(p) ? p : p.replace(/\.\w+$/, '') + '.avif'}`,
    kurz = url => (url && url.startsWith(wurzel) ? url.slice(wurzel.length).split('?')[0] : '');
  const L = {
    an: false,
    klein: false,
    fuer(url, teil = L.klein ? 1 : 0) {
      const p = kurz(url),
        e = L.an && Object.hasOwn(D, p) && D[p];
      if (!e) return null;
      const T = e.split('#')[0].split('').map(Number),
        u = datei(p, T.filter(t => t <= teil).pop() ?? T[0]);
      return WEG.has(u) ? null : u;
    },
    teil: url => (url.startsWith(ort) ? +url.slice(ort.length).split('/')[0] : 0),
    fehlt(u) {
      WEG.add(u);
      if (WEG.size > 2) L.an = false;
    },
    ton(url) {
      const p = kurz(url),
        f = Object.hasOwn(D, p) && D[p].split('#')[1];
      return f ? parseInt(f, 16) : null;
    },
    licht(url) {
      const u = L.fuer(url);
      if (!u) return null;
      const im = new Image();
      im.src = u;
      return im
        .decode()
        .then(() => {
          const { width, height } = im,
            q = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true }); // prettier-ignore
          q.drawImage(im, 0, 0);
          return { width, height, data: lichtAus(q.getImageData(0, 0, width, height).data, L.ton(url)) };
        })
        .catch(e => {
          L.fehlt(u);
          throw e;
        });
    },
  };
  return L;
}
// (a picture as ours are: every colour at every point, and see-through. The rule for phones is that of core/assets.js)
const PROBE = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUEAAAGGbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAACxpbG9jAAAAAEQAAAIAAQAAAAEAAAHPAAAAMwACAAAAAQAAAa4AAAAhAAAAQmlpbmYAAAAAAAIAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAABppbmZlAgAAAAACAABhdjAxQWxwaGEAAAAAGmlyZWYAAAAAAAAADmF1eGwAAgABAAEAAADDaXBycAAAAJ1pcGNvAAAAFGlzcGUAAAAAAAAACAAAAAgAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBIAAAAAAAE2NvbHJuY2x4AAEADQAGgAAAAA5waXhpAAAAAAEIAAAADGF2MUOBABwAAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAeaXBtYQAAAAAAAAACAAEEAQKDBAACBAEFhgcAAABcbWRhdBIACgUYCL9lUDIWFkAAAQAGr3AMzao4GTC2PUJx7T4ClBIACgg4CL9tAQ0GkDIlF4JjBMAAMoAAAAAASFRV9w1F31qF//r6F+vxkm9E5ZesmPs0mA=='; // prettier-ignore
export function leicht(D, o) {
  const L = leichtVon(D, o),
    im = new Image();
  L.klein =
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  L.bereit = new Promise(fertig => {
    im.onload = () => fertig((L.an = im.width === 8));
    im.onerror = () => fertig(false);
    im.src = PROBE;
  });
  return L;
}

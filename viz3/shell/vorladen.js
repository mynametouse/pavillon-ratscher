// laden (natur-laden, 23.12.2026; put behind the model's code by viz3/build.py page()): the page has arrived, now its code runs for some ten seconds – and
// all that time the line stood idle: a browser sends for the pictures only when the script that asked for them has come to its end. Here the files the
// start is going to need are sent for at once (<link rel="preload">, the later request finds them there or on their way). Which ones: those of the last
// start of this very version in this browser (pav-ladeliste-v1, boot/boot.js), else the list measured on GitHub (viz3/extra/natur-laden/ladeliste.json).
// Not on the test servers and not in the preview (other textures there, tex2/); ?vorladen=1 there too, ?vorladen=0 nowhere.
(function () {
  try {
    var q = new URLSearchParams(location.search),
      an = q.get('vorladen'),
      L = null;
    if (window.OFFLINE || window.EMBED_URL || window.ASSET_BASE || an === '0') return;
    window.PAV_LADEKEY = ['tex2', 'tex', 'nogeo', 'lage', 'lowfig']
      .map(function (k) {
        return q.get(k) || '';
      })
      .join('|');
    try {
      var s = JSON.parse(localStorage.getItem('pav-ladeliste-v1') || 'null');
      if (s && s.b === (window.PAV_BUILD || {}).src && s.q === window.PAV_LADEKEY && Array.isArray(s.l)) L = s.l;
    } catch (e) {}
    if (!L && (an === '1' || (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/\/vorschau\//.test(location.pathname) && q.get('tex2') !== '1')))
      L = window.PAV_LADELISTE;
    if (!L) return;
    window.PAV_VORGELADEN = L.length;
    L.forEach(function (f) {
      var k = document.createElement('link');
      k.rel = 'preload';
      k.as = f[1] === 'i' ? 'image' : 'fetch';
      k.crossOrigin = 'anonymous';
      k.fetchPriority = 'low';
      k.href = f[0];
      document.head.appendChild(k);
    });
  } catch (e) {}
})();

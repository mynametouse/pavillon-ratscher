// ===================== OHNE3D: the browser gives no 3D picture – say so, and what helps (V55) =====================
// Falko, 28.12.2026, 14:00: „gerade scheint der garten nicht zu laden in 3d“. The page stood there grey and empty: after a crash of the graphics (too many 3D tabs, too little memory) a
// browser refuses every page a new 3D picture for a while, or until it is started again. core/head.js makes its renderer through here: when that fails, the loading screen says what
// has happened, that nothing is lost, and what helps, in the order in which it helps. It looks by itself every ten seconds whether there is 3D again, and then the page loads anew.
//   OHNE3D.maler(fn)   → fn() (a renderer); when it throws the message stands there and the error goes on
//   OHNE3D.zeige()     the message (boot/boot.js: when the picture was lost while the garden stood there and has not come back)      .weg()   it has come back
//   OHNE3D.geht()      is there a 3D picture for this page right now?          OHNE3D.grund   the browser's own words for why not
// Imports nothing: it runs before all others.
export const OHNE3D = (() => {
  const S = { an: false, grund: '', timer: 0, neu: 0 };
  // (sessionStorage: how often this tab has loaded anew by itself; the name as core/save.js makes it, which is not there yet)
  const KEY = (window.PAV_RAUM || 'pav') + '-ohne3d';
  function geht() {
    try {
      const c = document.createElement('canvas');
      c.addEventListener('webglcontextcreationerror', e => (S.grund = String(e.statusMessage || '').trim()), false);
      const g = c.getContext('webgl2');
      if (!g || g.isContextLost()) return false;
      const l = g.getExtension('WEBGL_lose_context'); // (given back at once: a browser has only sixteen)
      if (l) l.loseContext();
      return true;
    } catch (e) {
      S.grund = String((e && e.message) || e);
      return false;
    }
  }
  const zahl = n => {
    try {
      if (n === undefined) return +sessionStorage.getItem(KEY) || 0;
      sessionStorage.setItem(KEY, String(n));
    } catch (e) {}
    return n || 0;
  };
  // what the person's browser calls it
  function browser() {
    const u = navigator.userAgent;
    if (/Edg\//.test(u)) return { neu: 'edge://restart', ein: 'edge://settings/system', wort: 'Grafikbeschleunigung' };
    if (/Firefox\//.test(u))
      return { neu: '', ein: '', wort: 'Hardwarebeschleunigung', wo: 'Einstellungen → Allgemein → Leistung' };
    if (/Chrome\//.test(u))
      return { neu: 'chrome://restart', ein: 'chrome://settings/system', wort: 'Grafikbeschleunigung' };
    return { neu: '', ein: '', wort: 'Hardwarebeschleunigung', wo: 'Einstellungen des Browsers' };
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const adresse = a =>
    `<span class="o3-adr"><code>${esc(a)}</code><button type="button" data-o3="kopie" data-a="${esc(a)}">Kopieren</button></span>`;
  function zeige() {
    const el = document.getElementById('loading');
    if (!el || S.an) return;
    S.an = true;
    window.PAV_OHNE3D = true; // (the line of viz3/build.py that names an error leaves this message alone)
    const B = browser();
    el.hidden = false;
    el.innerHTML =
      '<div class="o3" role="alertdialog" aria-labelledby="o3-t"><h2 id="o3-t">Gerade kommt kein 3D-Bild</h2>' +
      '<p>Dein Browser gibt dieser Seite im Moment keine 3D-Grafik. Meist ist die Grafik kurz abgestürzt, zum Beispiel weil mehrere 3D-Seiten offen waren. <b>Deine Gärten sind gespeichert.</b></p>' +
      '<ol><li>Schließ andere Tabs mit 3D und versuch es noch einmal.<span class="o3-z"><button type="button" class="o3-haupt" data-o3="nochmal">Nochmal versuchen</button><span role="status" data-o3-s></span></span></li>' +
      (B.neu
        ? `<li>Sonst starte den Browser neu: diese Adresse in die Adresszeile einfügen, dann Enter. Deine Tabs kommen zurück.${adresse(B.neu)}</li>`
        : '<li>Sonst schließ den Browser ganz und öffne ihn wieder.</li>') +
      `<li>Kommt auch danach kein Bild: „${B.wort} verwenden“ einschalten und den Rechner neu starten. Die Einstellung steht ${B.ein ? 'hier:' + adresse(B.ein) : `unter ${B.wo}.`}</li></ol>` +
      '<small>Die Seite sieht alle zehn Sekunden selbst nach und lädt neu, sobald es wieder geht.</small></div>';
    document.body.classList.add('lade-meldung', 'ohne-3d');
    el.firstChild.addEventListener('click', e => {
      const b = e.target.closest('[data-o3]');
      if (!b) return;
      if (b.dataset.o3 === 'kopie') return void kopiere(b);
      const s = el.querySelector('[data-o3-s]');
      if (geht()) {
        s.textContent = 'Es geht wieder, die Seite lädt neu …';
        zahl(0);
        location.reload();
      } else s.textContent = 'Noch nicht. Der nächste Punkt hilft fast immer.';
    });
    S.timer = setInterval(() => {
      if (document.hidden || zahl() >= 2 || !geht()) return;
      clearInterval(S.timer);
      zahl(zahl() + 1); // (twice at most: a page that loses its picture again and again must not load for ever)
      location.reload();
    }, 10000);
  }
  function weg() {
    if (!S.an) return;
    S.an = window.PAV_OHNE3D = false;
    clearInterval(S.timer);
    document.body.classList.remove('lade-meldung', 'ohne-3d');
    const el = document.getElementById('loading');
    el.textContent = '';
    el.hidden = true;
  }
  async function kopiere(b) {
    const t = b.dataset.a;
    let ok = false;
    try {
      await navigator.clipboard.writeText(t);
      ok = true;
    } catch (e) {
      const r = document.createRange();
      r.selectNodeContents(b.previousElementSibling);
      const w = getSelection();
      w.removeAllRanges();
      w.addRange(r);
    }
    b.textContent = ok ? 'Kopiert' : 'Markiert: Strg+C';
  }
  function maler(fn) {
    try {
      return fn();
    } catch (e) {
      geht();
      zeige();
      throw e;
    }
  }
  return {
    maler,
    geht,
    zeige,
    weg,
    S,
    get grund() {
      return S.grund;
    },
  };
})();
window.OHNE3D = OHNE3D;

// ===================== OHNE3D: the browser gives no 3D picture – say so, and what helps (V55) =====================
// Falko, 28.12.2026, 14:00: „gerade scheint der garten nicht zu laden in 3d“. The page stood there grey and empty: after a crash of the graphics (too many 3D tabs, too little memory) a
// browser refuses every page a new 3D picture for a while, or until it is started again. core/head.js makes its renderer through here: when that fails, the loading screen says what
// has happened, that nothing is lost, and what helps, in the order in which it helps. It looks by itself every ten seconds whether there is 3D again, and then the page loads anew.
//   OHNE3D.maler(fn)   → fn() (a renderer); when it throws the message stands there and the error goes on
//   OHNE3D.zeige()     the message (boot/boot.js: when the picture was lost while the garden stood there and has not come back)      .weg()   it has come back
//   OHNE3D.geht()      is there a 3D picture for this page right now?          OHNE3D.grund   the browser's own words for why not
// Planner, 28.12.2026 (docs/planer/grafik.md): a graphics that gives up while the garden is loading gives up again over the same programs, and after the third time a browser switches 3D
// off until it is started anew. So the first time is remembered – one name for all gardens of this address –, and the page loads by itself as the simple view (boot/einfach.js). That
// holds for thirty days, or until somebody asks for the full one: the note at the first sight of the garden, and Menü → Einstellungen → Grafik.
//   OHNE3D.einfach     is this visit the simple view? (?einfach: for this visit alone)          .stell(an)   the simple view or the full one, from now on (loads anew)
//   OHNE3D.bilder(anders)   are the pictures taken the other way, as images (core/assets.js TEX2)?      .S.abbruch   how often in a row the phone cut a visit off (V60)
//   OHNE3D.fertig()    the garden stands there (boot/boot.js): from here on a lost picture is what it was before, unless it is lost again and again
// Runs before all others, imports only what imports nothing.
import { EINFACH } from './einfach.js';
export const OHNE3D = (() => {
  const S = { an: false, grund: '', timer: 0, neu: 0, sturz: false, weg: 0, fertig: 0, maler: null, alt: null };
  const EKEY = String(window.PAV_RAUM || 'pav').split('-')[0] + '-einfach-v1',
    FRAGE = /[?&]einfach(?=[&=]|$)/;
  const merk = e => {
    try {
      if (e) localStorage.setItem(EKEY, JSON.stringify(e));
      else if (e === null) localStorage.removeItem(EKEY);
      const g = JSON.parse(localStorage.getItem(EKEY) || 'null');
      return g && Date.now() - g.at < 30 * 86400e3 ? g : null;
    } catch (x) {
      return null;
    }
  };
  // ---- V60: the phone cut the last visit off ----
  // Safari closes a page that takes too much memory and loads it anew by itself; the second time in a short while it gives up and says so. So on a phone or a tablet the page notes every
  // four seconds that it is there and can be seen, and takes the note back when it is left or covered. A note that still stands, and is fresh, says: cut off. Then this visit and those of
  // the next thirty days are the simple view, with pictures of a quarter of their size (core/assets.js TEXHALF). S.abbruch: how often in a row
  function abbruch() {
    if (!(window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches)) return 0;
    const name = (window.PAV_RAUM || 'pav') + '-da';
    let n = 0,
      fort = false;
    const da = () => {
      try {
        if (fort || document.hidden) localStorage.removeItem(name);
        else localStorage.setItem(name, JSON.stringify({ t: Date.now(), n }));
      } catch (e) {}
    };
    try {
      const v = JSON.parse(localStorage.getItem(name) || 'null');
      if (v && Date.now() - v.t < 25000) n = (v.n || 0) + 1;
    } catch (e) {}
    da();
    setInterval(da, 4000);
    document.addEventListener('visibilitychange', da);
    window.addEventListener('pagehide', () => ((fort = true), da()));
    window.addEventListener('pageshow', () => ((fort = false), da()));
    return n;
  }
  S.abbruch = abbruch();
  if (S.abbruch) merk({ at: Date.now(), speicher: S.abbruch });
  const einfach = FRAGE.test(location.search) || !!merk();
  // (sessionStorage: how often this tab has loaded anew by itself; the name as core/save.js makes it, which is not there yet)
  const KEY = (window.PAV_RAUM || 'pav') + '-ohne3d';
  // (v60: the simple view gave up as well – on a phone the next try takes the pictures another way, core/assets.js TEX2; the one after that the first way again)
  function bilder(anders) {
    const name = (window.PAV_RAUM || 'pav') + '-als-bilder';
    try {
      if (anders) sessionStorage.setItem(name, sessionStorage.getItem(name) === '1' ? '' : '1');
      return sessionStorage.getItem(name) === '1';
    } catch (e) {
      return false;
    }
  }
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
    // (v60) on a phone there is neither a page to restart the browser nor a switch for its graphics
    if (/iPhone|iPod|iPad|Android/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
      return { handy: true };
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
  // (the program of the page may name a way back: window.PAV_ZURUECK = { href, text })
  function platz(html) {
    const el = document.getElementById('loading');
    window.PAV_OHNE3D = true; // (the line of viz3/build.py that names an error leaves this message alone)
    el.hidden = false;
    el.innerHTML = html;
    el.firstChild.addEventListener('click', e => {
      const b = e.target.closest('[data-o3="kopie"]');
      if (b) kopiere(b);
    });
    document.body.classList.add('lade-meldung', 'ohne-3d');
    return el;
  }
  // a browser gives a lost picture back by itself. After a crash nothing is drawn on it any more: the loading would make the very programs again that have just brought the graphics down
  const STILL = { render() {}, compile: () => new Set() };
  function still(an) {
    const r = S.maler;
    if (!r) return;
    S.alt ||= { render: r.render, compile: r.compile };
    Object.assign(r, an ? STILL : S.alt);
  }
  const zurueck = () => {
    const Z = window.PAV_ZURUECK;
    return Z ? `<p class="o3-weg"><a href="${esc(Z.href)}">${esc(Z.text)}</a></p>` : '';
  };
  // the graphics gave up. → true: this visit is over – the page loads anew as the simple view, or, when that is what gave up, the message stands there
  function verloren() {
    const t = performance.now(),
      laedt = !S.fertig || t - S.fertig < 60000,
      wieder = S.weg && t - S.weg < 600000;
    S.weg = t;
    if (S.sturz || !(laedt || wieder) || !document.getElementById('loading')) return S.sturz;
    S.sturz = true;
    still(true);
    if (einfach) return (zeige(), true);
    merk({ at: Date.now() });
    // (v63: whoever still counts files writes his line over it – then it stands there again. In Safari's simulator the garden never came back: the second sentence had lost its place)
    const sag = (h, el = document.querySelector('#loading [data-o3-w]')) => {
      el ||= platz(
        '<div class="o3" role="alertdialog" aria-labelledby="o3-t"><h2 id="o3-t">Die Grafik ist abgestürzt</h2><div data-o3-w></div></div>'
      ).querySelector('[data-o3-w]');
      if (el && el.wort !== h) el.innerHTML = el.wort = h;
    };
    let wort =
      '<p><b>Dein Garten ist gespeichert.</b> Er lädt gleich von selbst neu, diesmal in der einfachen Ansicht.</p>';
    sag(wort);
    const neu = browser().neu;
    // (Chrome and Edge keep 3D back from the whole address for about two minutes after a crash; a new start of the browser ends that at once)
    let lang = false;
    const los = () => {
      const s = performance.now() - t;
      if (geht()) return location.reload();
      if (s > 150000) return ((S.sturz = false), still(false), zeige());
      if (s > 8000 && !lang) {
        lang = true;
        wort =
          '<p><b>Dein Garten ist gespeichert.</b> Nach einem Absturz sperrt der Browser 3D für etwa zwei Minuten. Danach lädt der Garten von selbst, in der einfachen Ansicht.</p>' +
          (neu
            ? `<p>Schneller geht es mit einem Neustart des Browsers: diese Adresse in die Adresszeile einfügen, dann Enter. Deine Tabs kommen zurück.${adresse(neu)}</p>`
            : '') +
          zurueck();
      }
      setTimeout(los, 2500);
      sag(wort);
    };
    setTimeout(los, 4000); // (long enough to be read)
    return true;
  }
  // the graphics are back, but not what only the card had. → true: the page loads anew for it (the garden is kept at every step), at most once a minute
  function neu() {
    try {
      const k = KEY + '-neu';
      if (Date.now() - (+sessionStorage.getItem(k) || 0) < 60000) return false;
      sessionStorage.setItem(k, String(Date.now()));
    } catch (e) {
      return false;
    }
    location.reload();
    return true;
  }
  function stell(an) {
    merk(an ? { at: Date.now(), hand: 1 } : null);
    if (FRAGE.test(location.search))
      location.replace(location.href.replace(/([?&])einfach(=[^&#]*)?(&|(?=#|$))/, '$1'));
    else location.reload();
  }
  function fertig() {
    S.fertig = performance.now();
    const e = einfach && merk(),
      b = document.getElementById('einfachbtn');
    if (b) {
      b.setAttribute('aria-pressed', String(einfach));
      b.querySelector('span').textContent = einfach ? 'an' : 'aus';
      b.addEventListener('click', () => stell(!einfach));
    }
    if (!e || e.hand || e.ok) return;
    const d = document.createElement('div');
    d.className = 'o3-hin';
    d.setAttribute('role', 'status');
    d.innerHTML =
      (e.speicher > 1
        ? '<p><b>Dein Gerät hat sehr wenig Speicher frei.</b> Schließ andere Apps und Tabs, dann läuft der Garten ruhiger.</p>'
        : e.speicher
          ? '<p><b>Einfache Ansicht.</b> Für die volle war auf deinem Gerät zu wenig Speicher frei. Deshalb zeichnet der Garten jetzt ohne Glanz und mit weniger Feinheiten. Planen kannst du wie immer.</p>'
          : '<p><b>Einfache Ansicht.</b> Beim Laden war die Grafik deines Browsers abgestürzt. Deshalb zeichnet der Garten jetzt ohne Glanz und mit weniger Feinheiten. Planen kannst du wie immer.</p>') +
      '<div><button type="button" class="o3-haupt" data-o3="ok">In Ordnung</button><button type="button" data-o3="voll">Volle Ansicht versuchen</button></div>';
    d.addEventListener('click', x => {
      const w = x.target.closest('[data-o3]');
      if (!w) return;
      if (w.dataset.o3 === 'voll') return void stell(false);
      merk({ ...e, ok: 1 });
      d.remove();
    });
    document.body.append(d);
  }
  function zeige() {
    if (!document.getElementById('loading') || S.an) return;
    S.an = true;
    const B = browser(),
      aus = S.sturz && einfach; // (the simple view gave up as well: nothing loads by itself any more)
    const el = platz(
      `<div class="o3" role="alertdialog" aria-labelledby="o3-t"><h2 id="o3-t">${aus ? 'Die Grafik ist wieder abgestürzt' : 'Gerade kommt kein 3D-Bild'}</h2>` +
        (aus
          ? '<p>Auch die einfache Ansicht läuft hier gerade nicht. <b>Deine Gärten sind gespeichert.</b></p>'
          : '<p>Dein Browser gibt dieser Seite im Moment keine 3D-Grafik. Meist ist die Grafik kurz abgestürzt, zum Beispiel weil mehrere 3D-Seiten offen waren. <b>Deine Gärten sind gespeichert.</b></p>') +
        '<ol><li>Schließ andere Tabs mit 3D und versuch es noch einmal.<span class="o3-z"><button type="button" class="o3-haupt" data-o3="nochmal">Nochmal versuchen</button><span role="status" data-o3-s></span></span></li>' +
        (B.neu
          ? `<li>Sonst starte den Browser neu: diese Adresse in die Adresszeile einfügen, dann Enter. Deine Tabs kommen zurück.${adresse(B.neu)}</li>`
          : B.handy
            ? '<li>Sonst schließ den Browser ganz: vom unteren Rand nach oben wischen, kurz halten, seine Karte wegschieben. Dann neu öffnen.</li>'
            : '<li>Sonst schließ den Browser ganz und öffne ihn wieder.</li>') +
        (B.handy
          ? '<li>Kommt auch danach kein Bild: das Handy einmal aus- und wieder einschalten. Das räumt den Speicher der Grafik frei.</li></ol>'
          : `<li>Kommt auch danach kein Bild: „${B.wort} verwenden“ einschalten und den Rechner neu starten. Die Einstellung steht ${B.ein ? 'hier:' + adresse(B.ein) : `unter ${B.wo}.`}</li></ol>`) +
        (aus
          ? ''
          : '<small>Die Seite sieht alle zehn Sekunden selbst nach und lädt neu, sobald es wieder geht.</small>') +
        zurueck() +
        '</div>'
    );
    el.firstChild.addEventListener('click', e => {
      if (!e.target.closest('[data-o3="nochmal"]')) return;
      const s = el.querySelector('[data-o3-s]');
      if (geht()) {
        s.textContent = 'Es geht wieder, die Seite lädt neu …';
        zahl(0);
        if (aus) bilder(true);
        location.reload();
      } else s.textContent = 'Noch nicht. Der nächste Punkt hilft fast immer.';
    });
    if (aus) return;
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
    let r;
    try {
      r = fn();
    } catch (e) {
      geht();
      zeige();
      throw e;
    }
    const gl = r.getContext(),
      quelle = gl.shaderSource;
    if (einfach) gl.shaderSource = (s, t) => quelle.call(gl, s, EINFACH.text(t));
    S.maler = r;
    r.domElement.addEventListener('webglcontextlost', verloren);
    return r;
  }
  return {
    maler,
    einfach,
    bilder,
    stell,
    fertig,
    geht,
    zeige,
    weg,
    neu,
    S,
    get grund() {
      return S.grund;
    },
  };
})();
window.OHNE3D = OHNE3D;

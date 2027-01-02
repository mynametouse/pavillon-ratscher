// What a page measures of itself while a finger is at work on it, and the line of JavaScript the finger may send it (finger.sh, server.py). In the test's own page (vollbild.html), and put into the
// page of the 3D garden by the server.
//   mess('name')        writes down how things stand: sizes, bars, scrolling (<out>/seite.jsonl)          STAND   the last of them
//   bis(() => …, s)     → promise: as soon as it is true, or after so many seconds
const D = document, H = D.documentElement, W = window, M = [], px = v => Math.round(parseFloat(v) * 10) / 10; // prettier-ignore
const latte = h => { const e = D.createElement('i'); e.style.cssText = `position:fixed;left:0;top:0;width:0;height:${h};visibility:hidden`; D.body.append(e); return e; }; // prettier-ignore
const L = { lvh: latte('100lvh'), svh: latte('100svh'), dvh: latte('100dvh'), vh: latte('100vh') },
  rand = latte('0');
rand.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
let geholt = -1, fertig = -1, zuletzt = '', N = 0; // prettier-ignore
const lager = () => { try { return localStorage.getItem('probe'); } catch (e) { return String(e); } }; // prettier-ignore
function mass() {
  const vv = W.visualViewport, c = getComputedStyle(rand), b = D.body.getBoundingClientRect(), V = W.VOLLBILD, stage = D.getElementById('stage'), cv = stage && stage.querySelector('canvas'), s = (stage || D.body).getBoundingClientRect(); // prettier-ignore
  return { w: innerWidth, h: innerHeight, lvh: L.lvh.offsetHeight, svh: L.svh.offsetHeight, dvh: L.dvh.offsetHeight, vh: L.vh.offsetHeight, html: H.clientHeight, body: [px(b.top), px(b.height)], stage: [px(s.left), px(s.top), px(s.width), px(s.height)], cv: cv ? [cv.width, cv.height] : null,
    sy: px(scrollY), sh: D.scrollingElement.scrollHeight, vv: vv ? [px(vv.width), px(vv.height), px(vv.offsetTop), px(vv.pageTop), px(vv.scale)] : null, rand: [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(px),
    out: [outerWidth, outerHeight], scr: [screen.width, screen.height], o: (screen.orientation || {}).type, allein: navigator.standalone === true, dm: ['standalone', 'fullscreen', 'minimal-ui', 'browser'].find(k => matchMedia(`(display-mode: ${k})`).matches),
    art: V ? V.art() : '', an: !!V && V.an(), klasse: H.className, blatt: !!D.getElementById('gpvoll'), oben: getComputedStyle(H).getPropertyValue('--voll-oben').trim(), hier: location.pathname + location.search + location.hash.slice(0, 60), hash: location.hash.length, lager: lager(), keks: D.cookie, liste: px((D.getElementById('liste') || H).scrollTop) }; // prettier-ignore
}
const frei = m => (m.lvh - m.svh > 8 ? m.h > m.lvh - 4 : m.h > Math.min(screen.width, screen.height) - 4);
export function mess(e, immer = true) {
  const m = mass();
  m.frei = frei(m);
  m.bereit = !!(W.VOLLBILD && W.VOLLBILD.S.bereit);
  const k = JSON.stringify(m);
  if (!immer && k === zuletzt) return;
  zuletzt = k;
  W.STAND = m;
  M.push({ nr: ++N, e, ms: Math.round(performance.now()), ...m, befehl: fertig });
  if (W.gemessen) W.gemessen(m);
}
W.mess = mess;
W.bis = async (f, s = 60) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < s * 1000) await new Promise(ja => setTimeout(ja, 300)); return f() ? 'ja' : 'NEIN'; }; // prettier-ignore
for (const k of ['resize', 'orientationchange', 'scroll', 'scrollend', 'touchstart', 'touchend', 'touchcancel', 'focusin', 'focusout', 'pagehide', 'pageshow'])
  addEventListener(k, () => mess(k, k !== 'scroll'), { passive: true, capture: k.startsWith('touch') });
let bewegt = 0;
addEventListener('touchmove', e => { if (Date.now() - bewegt < 150) return; bewegt = Date.now(); const f = e.touches[0]; mess(`touchmove ${px(f.clientX)} ${px(f.clientY)} ${e.cancelable ? '' : 'fest'}${e.defaultPrevented ? 'verhindert' : ''} ${e.target.id || e.target.className || e.target.tagName}`); }, { passive: true, capture: true }); // prettier-ignore
if (W.visualViewport) for (const k of ['resize', 'scroll']) visualViewport.addEventListener(k, () => mess('vv-' + k, false));
D.addEventListener('visibilitychange', () => mess('sichtbar ' + D.visibilityState));
addEventListener('error', e => mess('FEHLER ' + e.message));
setInterval(() => mess('uhr', false), 250);
setInterval(() => { if (M.length) fetch('/log', { method: 'POST', body: JSON.stringify(M.splice(0)) }).catch(() => {}); }, 120); // prettier-ignore
// (a page that has just opened does not do what the one before it was told)
(async () => {
  for (;;) {
    try {
      const r = await (await fetch('/befehl?nach=' + geholt)).json();
      if (geholt < 0) geholt = fertig = r.n;
      else if (r.n > geholt) {
        geholt = r.n;
        W.zeile = r.js.slice(0, 90);
        let was;
        try {
          const v = await (0, eval)(r.js);
          was = 'befehl ' + r.js.slice(0, 120) + (v === undefined || typeof v === 'object' ? '' : ' → ' + v);
        } catch (e) {
          was = 'FEHLER ' + r.js.slice(0, 120) + ' → ' + e;
        }
        fertig = r.n;
        mess(was);
      }
    } catch (e) {}
    await new Promise(f => setTimeout(f, 200));
  }
})();
let gehoert = null;
(function horch() { if (W.VOLLBILD) gehoert = W.VOLLBILD.hoer(v => mess('hoer ' + v)); else setTimeout(horch, 400); })(); // prettier-ignore
mess('start ' + navigator.userAgent);

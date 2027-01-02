// planer: is this browser too old? A plain script in the words of 2012, inline at the very top of every page, before everything else: a browser from before spring 2023 cannot even read the planner's
// program, it would simply not start, and one would sit in front of an empty page without a word. Asked is for what the planner cannot do without (Safari and iOS 16.4, Firefox 113, Chrome and Edge 103).
// What is missing stands in window.ZU_ALT. The product test's first page has it too (erprobung/seiten/index.html). docs/features/auf-dem-handy.md, rule 19
(function () {
  var w = window,
    nav = w.navigator || {},
    wer = String(nav.userAgent || ''),
    fehlt = [];
  try {
    new RegExp('(?<=a)b');
  } catch (e) {
    fehlt.push('lookbehind');
  }
  if (!w.DecompressionStream) fehlt.push('DecompressionStream');
  if (!w.AbortSignal || !w.AbortSignal.timeout) fehlt.push('AbortSignal.timeout');
  if (![].findLast) fehlt.push('findLast');
  if (!w.WebGL2RenderingContext) fehlt.push('WebGL2');
  if (!fehlt.length) return;
  w.ZU_ALT = fehlt;
  var mac = /Macintosh/.test(wer),
    // (an iPad calls itself a Mac, but a Mac has no fingers on it)
    apfel =
      /iPhone|iPad|iPod/.test(wer) || (mac && 'ontouchend' in w.document)
        ? 0
        : mac && !/Chrom|Firefox/.test(wer)
          ? 1
          : 2,
    deutsch = /^de/i.test(nav.language || 'de'),
    titel = deutsch ? 'Dein Browser ist leider zu alt dafür' : 'Your browser is too old for this',
    saetze = deutsch
      ? [
          'Der 3D-Garten braucht iOS 16.4 oder neuer. Schau in den Einstellungen unter „Allgemein“ und „Softwareupdate“ nach, ob es für dein Gerät etwas Neueres gibt. Wenn nicht, öffne den Link auf einem anderen Handy oder an einem Laptop.',
          'Der 3D-Garten braucht Safari 16.4 oder neuer. Auf diesem Mac geht es auch mit Chrome oder Firefox: Öffne den Link einfach dort.',
          'Der 3D-Garten braucht einen Browser, der nicht älter ist als Mitte 2023. Bring Chrome, Edge oder Firefox auf den neuesten Stand und lade die Seite dann neu.',
        ]
      : [
          'The 3D garden needs iOS 16.4 or newer. Look in Settings under “General” and “Software Update” whether there is something newer for your device. If not, open the link on another phone or on a laptop.',
          'The 3D garden needs Safari 16.4 or newer. On this Mac it also works in Chrome or Firefox: just open the link there.',
          'The 3D garden needs a browser no older than mid-2023. Bring Chrome, Edge or Firefox up to date, then load this page again.',
        ];
  function sag() {
    var d = w.document,
      k = d.createElement('div'),
      h = d.createElement('h1'),
      p = d.createElement('p');
    k.id = 'zu-alt';
    k.setAttribute('role', 'alert');
    k.style.cssText =
      'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;overflow:auto;box-sizing:border-box;padding:14vh 24px 40px;background:#ebeee7;color:#22231e;font:17px/1.55 -apple-system,"Segoe UI",Roboto,sans-serif';
    h.style.cssText = 'max-width:520px;margin:0 auto 14px;font-size:27px;line-height:1.2;font-weight:600';
    p.style.cssText = 'max-width:520px;margin:0 auto';
    h.appendChild(d.createTextNode(titel));
    p.appendChild(d.createTextNode(saetze[apfel]));
    k.appendChild(h);
    k.appendChild(p);
    d.body.appendChild(k);
  }
  if (w.document.body) sag();
  else w.document.addEventListener('DOMContentLoaded', sag);
})();

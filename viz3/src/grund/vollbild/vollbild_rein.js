// ===================== planer: the whole screen – which way there is on this device (VOLLBILDREIN, pure) =====================
// Apple lets no page on an iPhone have the whole screen (only a film: WebKit bug 206854, still open in iOS 27). Everything else has the real thing: an iPad since iPadOS 16.4, Chrome on
// Android, every laptop. What a page does on the iPhone instead stands in vollbild.js.
//   VOLLBILDREIN.art({ ua, platt, tipp, kann, allein })  → 'api' | 'wisch' | 'app' | ''
//        ua, platt, tipp   navigator.userAgent, .platform, .maxTouchPoints      kann   the browser gives a page the whole screen      allein   opened from the home screen
//   VOLLBILDREIN.frei({ hoch, gross, klein, vorher })   are the bars away? hoch: how high the page is now · gross, klein: without bars and with them (100lvh, 100svh – the same where a browser
//        does not know) · vorher: how high it was when the swipe was asked for
//   VOLLBILDREIN.safari(ua)   Safari itself, not one of the others that call themselves so
export const VOLLBILDREIN = (() => {
  function art({ ua = '', platt = '', tipp = 0, kann = false, allein = false } = {}) {
    const telefon = /iPhone|iPod/.test(ua),
      tafel = /iPad/.test(ua) || (/^Mac/.test(platt) && tipp > 1); // (an iPad says it is a Mac)
    if (allein && (telefon || tafel)) return 'app';
    if (kann) return 'api';
    // (every browser on the iPhone calls itself Safari as well; a page shown inside another app does not, and has bars that stay)
    if (telefon && /\bSafari\//.test(ua)) return 'wisch';
    return allein ? 'app' : '';
  }
  const frei = ({ hoch = 0, gross = 0, klein = 0, vorher = 0 } = {}) =>
    gross - klein > 8 ? hoch > gross - 4 : vorher > 0 && hoch > vorher + 20;
  const safari = (ua = '') => /\bVersion\/\d/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPT\/|DuckDuckGo|GSA\//.test(ua);
  return { art, frei, safari };
})();

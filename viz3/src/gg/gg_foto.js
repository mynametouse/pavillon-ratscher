// ===================== natur-menue: a picture of the garden to send to somebody (GGFOTO) =====================
// „Nur der Garten“ (gg_nur.js) shows the garden without a menu; a small camera above its button keeps exactly that as a JPEG in the downloads, as large as it is on
// this screen, with nothing on it. It comes and fades with the button. Not in the plan: that one is printed („Plan & Listen“).
import { KERN } from '../core/kern.js';
import { GBAU } from '../gbau/gb_modus.js';
export const GGFOTO = (() => {
  const KAMERA =
    '<svg class="gg-ic" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.300h2.700L5.800 3.500h4.400l1.100 1.800H14v7.200H2z"/><circle cx="8" cy="8.700" r="2.300"/></svg>';
  let el = null,
    t = 0;
  // „Laube am Bach“ → „Laube-am-Bach“: a name every computer takes
  const sauber = s =>
    String(s || '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  const name = (d = new Date()) => {
    const z = v => String(v).padStart(2, '0'),
      e = GBAU.state.entw.cur;
    return `Garten-${sauber(GBAU.draftName(e)) || 'Entwurf-' + e}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}.jpg`;
  };
  // what one sees now, drawn once more without the colours of the place finder → a JPEG, or null
  function bild() {
    const G = window.GAME,
      cv = G && G.R && G.R.domElement;
    if (!cv || !G.shot) return Promise.resolve(null);
    if (window.GGZONEN) window.GGZONEN.ohne(() => G.shot());
    else G.shot();
    return new Promise(ja => cv.toBlob(ja, 'image/jpeg', 0.92));
  }
  const sage = s => {
    el.querySelector('span').textContent = s;
    clearTimeout(t);
    if (s !== 'Bild sichern')
      t = setTimeout(() => {
        el.classList.remove('wort');
        sage('Bild sichern');
      }, 2600);
  };
  async function sichere() {
    let b = null;
    try {
      b = await bild();
    } catch (e) {
      console.warn('GGFOTO', e);
    }
    el.classList.add('wort');
    // (an empty picture is a few kilobytes: the graphics card was just taken away)
    if (!b || b.size < 20000) return (sage('Das Bild ist nichts geworden'), null);
    const a = document.createElement('a'),
      url = URL.createObjectURL(b);
    a.href = url;
    a.download = name();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
    sage('Gesichert unter „Downloads“');
    return a.download;
  }
  KERN.on('gg:nur', d => {
    const nur = document.getElementById('ggnur');
    if (!nur) return;
    if (!el) {
      el = document.createElement('button');
      el.type = 'button';
      el.id = 'ggfoto';
      el.title = 'Das Bild ohne Menüs als Datei sichern, zum Verschicken';
      el.innerHTML = `${KAMERA}<span>Bild sichern</span>`;
      el.addEventListener('click', e => {
        e.stopPropagation();
        el.blur();
        sichere();
      });
      for (const k of ['pointerdown', 'pointerup', 'dblclick']) el.addEventListener(k, e => e.stopPropagation());
      nur.after(el);
    }
    el.hidden = !(d && d.an);
  });
  return { sichere, bild, name };
})();
window.GGFOTO = GGFOTO;

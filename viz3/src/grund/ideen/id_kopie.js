// ===================== planer: into a chat and back (IDKOPIE) =====================
// What somebody carries into their own chat by their own hand, and what they bring back: the clipboard, „Teilen“ on a telephone, and a file where a browser lets no picture in.
//   await IDKOPIE.gib({ png, text })       one thing with two faces (a chat that takes both has both with one Ctrl + V), or one of them alone      → false: not in this browser
//   IDKOPIE.datei(png, name)               as a file, to be dragged into the chat
//   await IDKOPIE.hole()                   → what lies there, as text; null: nobody may look
//   await IDKOPIE.still()                  → the same, '' when it is not allowed yet or the page is not the one in front: nobody is asked
//   IDKOPIE.teilbar(file)                  a finger, and a telephone that hands pictures on         await IDKOPIE.teile(file, text) → false: closed again; the text lies in the clipboard
//   IDKOPIE.finger()   IDKOPIE.taste()     how one puts it in here
import { T } from '../grund_text.js';
export const IDKOPIE = (() => {
  const warnt = e => (console.warn('ideen/id_kopie', e), false),
    finger = () => document.body.dataset.finger === '1' || matchMedia('(pointer:coarse)').matches,
    taste = () => (/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘ V' : T('Strg') + ' + V');
  const gib = ({ png = null, text = '' }) =>
    (async () => {
      const C = navigator.clipboard;
      if (!png) await C.writeText(text);
      else await C.write([new ClipboardItem({ 'image/png': png, ...(text ? { 'text/plain': new Blob([text], { type: 'text/plain' }) } : {}) })]); // prettier-ignore
      return true;
    })().catch(warnt);
  function datei(png, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(png);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const hole = () => (async () => navigator.clipboard.readText())().catch(() => null);
  async function still() {
    if (document.hidden) return '';
    try {
      const p = await navigator.permissions.query({ name: 'clipboard-read' });
      return p.state === 'granted' && document.hasFocus() ? (await navigator.clipboard.readText()) || '' : '';
    } catch {
      return '';
    }
  }
  const teilbar = f => !!(finger() && f && navigator.canShare && navigator.canShare({ files: [f] }));
  // (the text lies in the clipboard before the sheet „Teilen“ covers the page)
  async function teile(f, text) {
    await Promise.race([gib({ text }), new Promise(r => setTimeout(r, 500))]);
    try {
      await navigator.share({ files: [f] });
    } catch (e) {
      if (e && e.name === 'AbortError') return false;
      warnt(e);
    }
    return true;
  }
  return { gib, datei, hole, still, teilbar, teile, finger, taste };
})();

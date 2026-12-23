// ===================== natur-verweilen: the keys while one rests (GGVTASTEN) =====================
// Resting in the garden (gg/gg_verweilen.js) has keys of its own – B the book, M music, T till the evening, C eyes closed, Space, the arrows, Esc. The
// garden mode's frame, its tools and the game listen for the same ones; listeners run in the order they were made, so this one is made before theirs:
// a module without imports, above them in modules.txt. It does nothing until somebody rests.
export const GGVTASTEN = { runter: null, hoch: null };
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => GGVTASTEN.runter && GGVTASTEN.runter(e), true);
  window.addEventListener('keyup', e => GGVTASTEN.hoch && GGVTASTEN.hoch(e), true);
}

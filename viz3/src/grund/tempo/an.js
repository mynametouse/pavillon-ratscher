// ===================== tempo: does this garden let its first picture wait only for what that picture shows? (TEMPO, NACHHER) =====================
// SITE.tempo (true: the general planner; not set: everything is there at the start, as it always was) decides for everything in this folder and for the places in the program that
// ask it: photos of things nobody has placed yet, relief and shine, the photos in the ground, the pictures of the blossoms, the kinds of tree nobody has planted, the way the
// ground's two sheets are painted. docs/planer/tempo.md has the numbers
//   TEMPO.an
//   NACHHER.dann(f)      f runs when no file is waited for any more (from then on the network is free: the page makes its shader programs); without SITE.tempo at once
//   NACHHER.jetzt()      now is that moment (tempo/bilder.js)
export const TEMPO = { an: !!(globalThis.window && window.SITE && window.SITE.tempo) };
export const NACHHER = { los: !TEMPO.an, L: [] };
NACHHER.dann = f => (NACHHER.los ? f() : NACHHER.L.push(f));
NACHHER.jetzt = () => {
  NACHHER.los = true;
  for (const f of NACHHER.L.splice(0)) f();
};

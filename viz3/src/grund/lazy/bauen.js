// A thing built after its plan, beside the page (grund/ideen/bau_*.js; asked by id_bau.js): reading the plan, its parts as geometry and the surfaces drawn for it take a few tenths of a
// second, and nobody should feel them.
//   { nr, op: 'baue', plan: a text with the plan in it, or the plan, ziel, foto } → { nr, plan, text, hinweise, L, B, mass, farbe, dreiecke, stuecke, geraten, passt, ms } or { nr, fehler }
//     foto: { breit, hoch, M, px }, the picture it stands in, and what was cut out of it: then it is laid over that (bau_passt.js), and takes its colours from there. passt: how it lies
//     halb: [names of materials drawn before]: the plan is still being written. What stands in it so far, where the plan says and as large as it is going to be, so that nothing moves when more comes
//     orte: where on it one can sit, what shines and burns, where one walks in and through which doors (bau_orte.js; not while it is still being written)
//     mats: the materials that are not in the plan: a house that was drawn as a block has been given an inside (bau_haus.js)
//     L: its bodies, B: its drawn surfaces (bau_stoff.js netze takes both); in metres, in the middle and on the ground, its front to −z as every thing of the garden has it
//   { nr, op: 'waehle', buch: the address of our own patterns (bau_muster.js), nah: { id: how near the picture is to it }, wort: { concept: how much of it is there }, ziel, foto }
//     → the same, and muster: which one it is, auswahl: with which details, deckt, kanten, z, p; einig: how sure it is that it is such a thing (0 … 1, bau_sicher.js)
//     gegen: how likely something of another kind is beside it, hat: the concepts that have patterns of their own
//     or { nr, keins: true, hat }: none of them (bau_wahl.js)      vorher: { id, wahl, deckt }: what was built of it from a poorer cut; bleibt: true: it is that one still
//     auf: in which order it is put together, and why (bau_schritte.js film): for whoever wants to watch it (bau_schau.js)
//     text: the plan as short as it goes, to be kept      farbe: the colour of it all together      geraten: how much of it no picture showed (0 … 1)
import { BAUBILD } from '../ideen/bau_bild.js';
import { BAUFORM } from '../ideen/bau_form.js';
import { BAUHAUS } from '../ideen/bau_haus.js';
import { BAUORTE } from '../ideen/bau_orte.js';
import { BAUPASST } from '../ideen/bau_passt.js';
import { BAUPLAN } from '../ideen/bau_plan.js';
import { BAUPROFIL } from '../ideen/bau_profil.js';
import { BAUSCHRITTE } from '../ideen/bau_schritte.js';
import { BAUSICHER } from '../ideen/bau_sicher.js';
import { BAUWAHL } from '../ideen/bau_wahl.js';

// into the middle, onto the ground, its front where the garden has it     (mass: as large as it is going to be. Then it is not all there yet and stands where its plan says)
function stelle({ L, box }, mass) {
  const [x, y, z] = mass ? [0, 0, 0] : [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2];
  for (const { pos, nor } of L)
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = x - pos[i];
      pos[i + 1] -= y;
      pos[i + 2] = z - pos[i + 2];
      nor[i] = -nor[i];
      nor[i + 2] = -nor[i + 2];
    }
  return mass || [box[3] - box[0], box[4] - box[1], box[5] - box[2]];
}
// what colour it is from far away: every material by how much of it there is
function farbe(L, mats) {
  const Q = [0, 0, 0];
  let g = 1e-9;
  for (const { mat, pos, idx } of L) {
    const m = mats[mat];
    if (!m || /glass|water|glow/.test(m.kind)) continue;
    let f = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3],
        u = [0, 1, 2].map(e => pos[b + e] - pos[a + e]),
        v = [0, 1, 2].map(e => pos[c + e] - pos[a + e]);
      f += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    }
    for (let e = 0; e < 3; e++) Q[e] += f * parseInt(m.color.slice(e * 2, e * 2 + 2), 16);
    g += f;
  }
  return g > 1e-6 ? Q.map(v => Math.min(255, Math.round(v / g)).toString(16).padStart(2, '0')).join('') : '9a9a90'; // prettier-ignore
}
// seen from where the photograph was taken, and as coloured as it has it. How broad and how deep it is the plan says: whoever wrote it has seen the whole photograph, and what was cut out of it
// may end at a bush that hangs over the hut, or be its roof alone (19 plans after real photographs, 1.1.2027: laid over it freely seven of them came out a fifth to a third too narrow, too
// broad or oval, and none came out better)
function passe(plan, foto) {
  const E = BAUFORM.baue(plan, { ziel: 4000, schatten: false });
  if (!E.dreiecke) return null;
  const q = BAUPASST.passe(E, foto.M, plan.view, foto, { frei: false });
  // (another thing than the one in the picture, or a cut that took a piece of it: then the plan is right as it is. Below four fifths the side is a matter of luck,
  // and the colours are those of the bush in front; measured with 72 cut houses and the plans of 19 real photographs)
  if (q.deckt < 0.8 || !BAUPASST.gilt(q, plan.view)) return null;
  for (const [k, f] of Object.entries(BAUPASST.farben(E, q, foto.M, plan.mats, foto))) plan.mats[k].color = f;
  plan.view = { turn: q.turn, tilt: q.tilt };
  return q;
}
function baue({ plan: roh, ziel, foto, halb }) {
  const t = performance.now(),
    { plan, hinweise, fehler } = BAUPLAN.lies(roh);
  if (!plan) return { fehler };
  return {
    hinweise,
    ...fertig(plan, halb ? 12000 : ziel, foto && plan.cut !== 'part' ? passe(plan, foto) : null, halb),
    ms: Math.round(performance.now() - t),
  };
}
// (a thing that cannot be looked through, or taken apart, stands there all the same)
function versuch(f) {
  try {
    return f();
  } catch (e) {
    return void console.warn('lazy/bauen', e);
  }
}
// what one does with it, and where one walks in
function schau(plan) {
  const K = BAUORTE.koerper(plan),
    R = BAUORTE.raster(K);
  return { K, R, H: versuch(() => BAUHAUS.sieh(plan, K, R)) };
}
// its bodies and its surfaces
function fertig(plan, ziel, passt, halb) {
  const { K, R, H = null } = (!halb && versuch(() => schau(plan))) || {},
    E = BAUFORM.baue(plan, { ...(ziel ? { ziel } : {}), ...(H ? { trenne: H.trenne } : {}) });
  if (!E.dreiecke) return { fehler: 'keine Teile' };
  const orte = K ? versuch(() => BAUORTE.tut(plan, K, R, H, E.box)) || null : null,
    mats = H ? BAUHAUS.mach(plan, E, H) : {},
    // how it is put together, step by step (looked at as long as its bodies lie where the plan has them)
    auf = halb ? null : versuch(() => BAUSCHRITTE.film(plan, H, E.L)) || null,
    B = {};
  for (const { mat, idx } of E.L) {
    const m = mat === '·k' ? BAUBILD.LAUB : mats[mat] || plan.mats[mat],
      b = idx.length && m && !B[mat] && !(halb && halb.includes(mat)) && BAUBILD.male(m);
    if (b) B[mat] = b;
  }
  return { plan, text: BAUPLAN.kurz(plan), L: E.L, B, mats, mass: stelle(E, halb && plan.size), farbe: farbe(E.L, plan.mats), dreiecke: E.dreiecke, stuecke: E.stuecke, geraten: E.geraten, passt, auf, orte }; // prettier-ignore
}
// nobody has written a plan: which of our own is it?
let BUCH = null;
async function waehle({ buch, nah, wort, vorher, ziel, foto }) {
  const t = performance.now();
  BUCH =
    BUCH ||
    fetch(buch, { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error('muster.json: ' + r.status))))
      .catch(e => ((BUCH = null), Promise.reject(e)));
  const alle = await BUCH,
    W = BAUWAHL.waehle(alle, nah, foto, { wort, vorher });
  if (!W) return { keins: true, hat: BAUSICHER.hat(alle) };
  const plan = BAUWAHL.fertig(W, foto),
    { m, wahl, q, deckt, erklaert, kanten, z, p, liste, bleibt } = W,
    // (a pot, a vase, a bowl: its own belly and its own rim)
    form = BAUPROFIL.form(plan, { ...q, sx: 1, sz: 1, k0: 0, k1: 0 }, foto);
  if (form) plan.form = form;
  return { muster: m.id, auswahl: wahl, kinds: m.kinds, deckt, kanten, z, p, liste, bleibt, einig: BAUSICHER.wie(alle, nah, wort || {}, W), gegen: BAUSICHER.gegen(alle, wort || {}, m), hat: BAUSICHER.hat(alle), ...fertig(plan, ziel, { ...q, sx: 1, sz: 1, deckt, erklaert }), ms: Math.round(performance.now() - t) }; // prettier-ignore
}
self.onmessage = async ({ data: { nr, op, ...q } }) => {
  let aus;
  try {
    aus = await { baue, waehle }[op](q);
  } catch (e) {
    aus = { fehler: String((e && e.message) || e) };
  }
  const mit = (aus.L || []).flatMap(t => [t.pos.buffer, t.nor.buffer, t.uv.buffer, t.far.buffer, t.idx.buffer]);
  for (const b of Object.values(aus.B || {})) mit.push(b.farbe.buffer, b.normal.buffer);
  // (whoever asked waits for an answer, whatever goes wrong)
  try {
    self.postMessage({ nr, ...aus }, [...new Set(mit)]);
  } catch (e) {
    self.postMessage({ nr, fehler: String((e && e.message) || e) });
  }
};

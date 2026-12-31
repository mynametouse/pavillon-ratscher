// ===================== planer: another border for a garden that is there already (GRENZENEU) =====================
// Falko, 30.12.2026, 21:53: „… die automatische Vorauswahl, aber auch spätere Anpassungen“. „Grenze ändern“ on the card of a garden (ablage/gaerten.js) opens the map with its border
// (planer/start.js, neu.html?aendern=<id>). Whatever is planned keeps its place: the metres go on counting from the same spot (paket.ort).
//   GRENZENEU.ring(paket)              the border as it holds now: put right in the 3D garden (its store pav-site), else the packet's
//   GRENZENEU.nah(paket, ring)         does it stay where the surroundings are known, 20 m round the old one? Else houses, trees and heights are asked for again
//   GRENZENEU.setze(paket, neu, { hand, jetzt })   the garden with the border of the packet neu (same place, other ring): what belongs to the border comes from neu, all the rest stays
export const GRENZENEU = (() => {
  const WEIT = 20, // m
    kopie = v => JSON.parse(JSON.stringify(v)),
    paar = p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]),
    lager = p => ((p || {}).entwurf || {}).lager || {},
    // the store of the 3D garden: { heute: { grenze: { echt: [[x, y] …] } } } (garden/site_lage.js)
    site = p => {
      try {
        const st = JSON.parse(lager(p).site || 'null');
        return st && typeof st === 'object' ? st : null;
      } catch (e) {
        return null;
      }
    },
    vomRand = q => /^(Grenze|Flurstücke)/.test((q && q.was) || '');
  function ring(p) {
    const st = site(p),
      R = st && st.heute && st.heute.grenze && st.heute.grenze.echt;
    return (Array.isArray(R) && R.length > 2 && R.every(paar) ? R : p.grenze).map(q => [q[0], q[1]]);
  }
  function nah(p, R) {
    const X = p.grenze.map(q => q[0]),
      Y = p.grenze.map(q => q[1]),
      K = [Math.min(...X) - WEIT, Math.max(...X) + WEIT, Math.min(...Y) - WEIT, Math.max(...Y) + WEIT];
    return R.every(q => q[0] >= K[0] && q[0] <= K[1] && q[1] >= K[2] && q[1] <= K[3]);
  }
  function setze(p, neu, { hand = false, jetzt = Date.now() } = {}) {
    const q = kopie(p);
    q.grenze = kopie(neu.grenze);
    // (an official border that was only pulled about still rests on what the office gave: it goes on being named)
    const N = (neu.quellen || []).filter(vomRand),
      alte = hand ? (p.quellen || []).filter(a => vomRand(a) && a.lizenz) : [],
      Q = !alte.length ? N : [...alte.map(a => (/von Hand geändert/.test(a.was) ? a : { ...a, was: a.was + ', von Hand geändert' })), ...N.filter(a => a.lizenz && !alte.some(b => b.von === a.von))]; // prettier-ignore
    q.quellen = [...Q, ...(p.quellen || []).filter(a => !vomRand(a))];
    // (another garden was chosen on the map: whether it is an allotment is said anew; one that was only drawn along stays what it was)
    if (neu.kleingarten) q.kleingarten = kopie(neu.kleingarten);
    else if (!hand) delete q.kleingarten;
    if (q.entwurf) {
      const st = site(q);
      if (st && st.heute && st.heute.grenze) {
        delete st.heute.grenze;
        q.entwurf.lager.site = JSON.stringify(st);
      }
      // (newer than what lies in the browser's small store: ablage/raum.js takes the packet's)
      q.entwurf.stand = Math.max(jetzt, (q.entwurf.stand || 0) + 1);
    }
    return q;
  }
  return { ring, nah, setze };
})();

// ===================== planer: what the border of a garden rests on (HERKUNFT, pure) =====================
// Said on the map (grenze.js worte), kept with the packet's sources and named again in the 3D garden (welt/luftboden.js): official, read off the official picture, put right by hand, drawn.
//   HERKUNFT.eintraege([FLUR.quelle(land) …], by hand?) → the entries for paket.quellen        HERKUNFT.zeile(paket.quellen, { hand }) → 'Grenze: amtlich, © …' | ''       hand: put right since
import { T } from '../grund_text.js';
export const HERKUNFT = (() => {
  const HAND = ', von Hand geändert',
    GEZEICHNET = 'von Hand gezeichnet'; // (kept in the packet: German, whatever the page speaks)
  const eintraege = (Q, hand) =>
    Q.length
      ? Q.map(q => (hand ? { ...q, was: q.was + HAND } : q))
      : [{ was: 'Grenze', von: GEZEICHNET, lizenz: '', stand: new Date().toISOString().slice(0, 10), link: '' }];
  function zeile(quellen, { hand = false } = {}) {
    const Q = (quellen || []).filter(q => q && /^(Grenze|Flurstücke)/.test(q.was || ''));
    if (!Q.length) return '';
    if (Q.every(q => q.von === GEZEICHNET)) return T('Grenze: von Hand gezeichnet');
    const was = Q.map(q => q.was).join(),
      art = /abgelesen/.test(was)
        ? T('vom amtlichen Kartenbild abgelesen')
        : /Flurstücke \(ALKIS\)/.test(was) && !/amtliche/.test(was) && !hand
          ? T('nach amtlichen Flurstücken') // (a garden of the first days does not tell whether the border was moved)
          : T('amtlich'),
      von = [...new Set(Q.filter(q => q.lizenz).map(q => `${q.von.replace(/ \(Daten bearbeitet\)$/, '')}, ${q.lizenz}`))].join(' · '); // prettier-ignore
    return [T('Grenze: {art}', { art }), (hand || was.includes(HAND)) && T('von Hand geändert'), von].filter(Boolean).join(', '); // prettier-ignore
  }
  return { eintraege, zeile };
})();

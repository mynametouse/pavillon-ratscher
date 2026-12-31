// ===================== planer: what a garden rests on (HERKUNFT, pure) =====================
// The border: said on the map (grenze.js worte), kept with the packet's sources and named again in the 3D garden (welt/luftboden.js): official, read off the official picture, put right by hand, drawn.
//   HERKUNFT.eintraege([FLUR.quelle(land) …], by hand?) → the entries for paket.quellen        HERKUNFT.zeile(paket.quellen, { hand }) → 'Grenze: amtlich, © …' | ''       hand: put right since
//   HERKUNFT.nachher(paket.quellen, [FLUR.quelle(land) …], by hand?) → its entries after the border was put right: with those parcels, or by hand
//   HERKUNFT.statt(paket.quellen, entries) → all of the packet's, these for the ones of its border        HERKUNFT.gezeichnet(paket.quellen): was all of the border drawn by hand?
// Everything else: HERKUNFT.liste(paket.quellen) → [{ was: ['Schutzgebiete' …], von, lizenz, stand: '28.12.2026', link, wo: 'basemap.de' } …]  one row for each giver, what nobody has to be named for left out
import { T } from '../grund_text.js';
export const HERKUNFT = (() => {
  const HAND = ', von Hand geändert',
    GEZEICHNET = 'von Hand gezeichnet'; // (kept in the packet: German, whatever the page speaks)
  const eintraege = (Q, hand) =>
    Q.length
      ? Q.map(q => (hand ? { ...q, was: q.was + HAND } : q))
      : [{ was: 'Grenze', von: GEZEICHNET, lizenz: '', stand: new Date().toISOString().slice(0, 10), link: '' }];
  const istGrenze = q => !!q && /^(Grenze|Flurstücke)/.test(q.was || '');
  const gezeichnet = quellen => {
    const Q = (quellen || []).filter(istGrenze);
    return Q.length > 0 && Q.every(q => q.von === GEZEICHNET);
  };
  const statt = (quellen, E) => [...E, ...(quellen || []).filter(q => !istGrenze(q))];
  function nachher(quellen, Q, hand) {
    const alt = (quellen || []).filter(istGrenze).map(q => (!hand || q.von === GEZEICHNET || q.was.includes(HAND) ? q : { ...q, was: q.was + HAND })); // prettier-ignore
    return [...alt, ...Q.filter(q => !alt.some(a => a.von === q.von))];
  }
  function zeile(quellen, { hand = false } = {}) {
    const Q = (quellen || []).filter(istGrenze);
    if (!Q.length) return '';
    if (gezeichnet(Q)) return T('Grenze: von Hand gezeichnet');
    const was = Q.map(q => q.was).join(),
      art = /vom Luftbild/.test(was)
        ? T('vom Luftbild abgelesen') // (V65: one garden of a colony of allotments, schreber.js)
        : /Schrebergarten/.test(was)
        ? T('in OpenStreetMap eingezeichnet')
        : /abgelesen/.test(was)
        ? T('vom amtlichen Kartenbild abgelesen')
        : /Flurstücke \(ALKIS\)/.test(was) && !/amtliche/.test(was) && !hand
          ? T('nach amtlichen Flurstücken') // (a garden of the first days does not tell whether the border was moved)
          : T('amtlich'),
      von = [...new Set(Q.filter(q => q.lizenz).map(q => `${q.von.replace(/ \(Daten bearbeitet\)$/, '')}, ${q.lizenz}`))].join(' · '); // prettier-ignore
    return [T('Grenze: {art}', { art }), (hand || was.includes(HAND) || Q.some(q => q.von === GEZEICHNET)) && T('von Hand geändert'), von].filter(Boolean).join(', '); // prettier-ignore
  }
  // the packet may come from somebody else: text stays text, a link leads to the web and one sees where
  const text = s => (typeof s === 'object' && !Array.isArray(s) ? '' : String(s ?? '')).replace(/\s+/g, ' ').trim().slice(0, 200), // prettier-ignore
    tag = s => (/^\d{4}-\d\d-\d\d$/.test(s) ? new Date(s + 'T12:00').toLocaleDateString(T.sprache === 'de' ? 'de-DE' : 'en-GB', T.sprache === 'de' ? {} : { day: 'numeric', month: 'short', year: 'numeric' }) : s); // prettier-ignore
  function ziel(s) {
    try {
      const u = new URL(s);
      return u.protocol === 'https:' && !u.username && u.hostname.includes('.') ? { link: u.href, wo: u.hostname.replace(/^www\./, '') } : { link: '', wo: '' }; // prettier-ignore
    } catch {
      return { link: '', wo: '' };
    }
  }
  // names go into the language of the page where there are words for them; without any they stay as they are and are no sentences that wait for their English
  function wort(s) {
    const offen = T.offen.has(s),
      t = s && T(s);
    if (!offen) T.offen.delete(s);
    return t;
  }
  const ZUSATZ = { bearbeitet: () => T('Daten bearbeitet'), verändert: () => T('Daten verändert') },
    geber = s => {
      const [, name, z] = /^(.*?)(?: \(Daten (bearbeitet|verändert)\))?$/.exec(s);
      return wort(name) + (z ? ` (${ZUSATZ[z]()})` : '');
    };
  function liste(quellen) {
    const R = new Map();
    for (const q of Array.isArray(quellen) ? quellen : []) {
      const von = text(q && q.von),
        lizenz = text(q && q.lizenz);
      if (!von || !lizenz || lizenz === 'frei') continue;
      const z = ziel(q.link),
        k = [von, lizenz, z.link].join('\n'),
        r = R.get(k) || { was: [], von: geber(von), lizenz: wort(lizenz), stand: [], ...z },
        w = text(q.was),
        hand = w.endsWith(HAND),
        was = [w === 'Boden' ? T('Bodenart') : wort(hand ? w.slice(0, -HAND.length) : w), hand && T('von Hand geändert')].filter(Boolean).join(' · '), // prettier-ignore
        stand = tag(text(q.stand));
      if (was && !r.was.includes(was)) r.was.push(was);
      if (stand && !r.stand.includes(stand)) r.stand.push(stand);
      R.set(k, r);
    }
    return [...R.values()].map(r => ({ ...r, stand: r.stand.join(', ') }));
  }
  return { eintraege, nachher, statt, gezeichnet, zeile, liste };
})();

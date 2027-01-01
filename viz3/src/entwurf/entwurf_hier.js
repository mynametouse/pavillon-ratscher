// ===================== entwurf 23: what is special about a garden on this very plot, in one sentence (ENTHIER, pure) =====================
// 30.12.2026: three cards in a row said „So viel Fläche pflegt sich als Wiese und Waldrand fast von selbst.“ – that is said of the lines three gardens have in common, not of any of them. Now
// a card says what the garden is about (the template's own idea) and then what its main piece finds here: the fire its evening sun, the pond its light, the vegetables their way to the table.
//   ENTHIER.saetze(D)       all there is to say, the best first: [{ art: what it speaks of, satz, kern: that is what the garden is about }]
//   ENTHIER.satz(D)         the first of them
//   ENTHIER.verteile(L)     one sentence for each design of a list: neighbours do not speak of the same thing
import { ENTWORTE } from './entwurf_worte.js';
export const ENTHIER = (() => {
  const T = ENTWORTE.T,
    rund = Math.round;
  function saetze(D) {
    const { L, raum, K } = D,
      R = L.R,
      aus = [],
      bei = (F, m) => {
        const k = m ? R.zelle(m[0], m[1]) : -1;
        return k < 0 || !F ? 0 : F[k];
      },
      // a piece of the garden: how far from the terrace, how much sun in May, how much of it in the evening, does anybody see in?
      an = f => f && f.m && { m: Math.max(1, rund(bei(D.dT, f.m))), h: rund(bei(L.sonne, f.m)), abend: rund(2 * bei(L.abend, f.m)) / 2, schau: bei(L.schau, f.m), m2: rund(f.m2 || 0), name: T(f.name) }, // prettier-ignore
      kern = () => aus.length && (aus[0].kern = true),
      sag = (art, satz, werte) => aus.push({ art, satz: T(satz, werte) }),
      // (an hour and less is not worth a word)
      spaet = q => q.abend >= 1.5,
      SAG = {
        feuer: q => (spaet(q) ? sag('feuer', 'Am Feuer scheint abends noch rund {abend} Stunden die Sonne, {m} m von der Terrasse.', q) : sag('feuer', 'Das Feuer brennt {m} m von der Terrasse, weit genug von Haus und Bäumen.', q)), // prettier-ignore
        wasser: q => q.h > 4 && sag('wasser', 'Der Teich liegt {m} m von der Terrasse und bekommt im Mai rund {h} Stunden Sonne.', q), // prettier-ignore
        kueche: q => q.h > 5 && sag('kueche', 'Das Gemüse bekommt im Mai rund {h} Stunden Sonne, zur Terrasse sind es {m} m.', q), // prettier-ignore
        tafel: q => (spaet(q) ? sag('tafel', 'Die lange Tafel steht {m} m von der Terrasse, abends noch rund {abend} Stunden in der Sonne.', q) : sag('tafel', 'Die lange Tafel steht {m} m von der Terrasse, mal in der Sonne, mal im Schatten.', q)), // prettier-ignore
        tisch: q => spaet(q) && sag('tisch', 'Am kleinen Tisch scheint abends noch rund {abend} Stunden die Sonne.', q),
        rosen: q => (q.h > 5 ? sag('rosen', 'Am Rosenbogen scheint im Mai rund {h} Stunden die Sonne, das mögen Rosen.', q) : sag('rosen', 'Der Rosenbogen steht {m} m von der Terrasse, dahinter beginnt der Garten.', q)), // prettier-ignore
        matte: q => (q.schau < 0.35 ? sag('matte', 'An der Hängematte sieht von außen niemand herein, {m} m von der Terrasse.', q) : sag('matte', q.allein ? 'Die Hängematte steht {m} m von der Terrasse.' : 'Die Hängematte hängt {m} m von der Terrasse zwischen jungen Bäumen.', q)), // prettier-ignore
        obst: q => q.h > 5 && sag('obst', 'Das Obst bekommt im Mai rund {h} Stunden Sonne, {m} m von der Terrasse.', q),
        wand: q => q.h > 5 && sag('wand', 'An der warmen Mauer scheint im Mai rund {h} Stunden die Sonne.', q),
        bank: q => spaet(q) && sag('bank', 'Auf der Bank scheint abends noch rund {abend} Stunden die Sonne.', q),
        haus: q => sag('haus', '{name} am Rand, {m} m von der Terrasse, mit Blick in den Garten.', q),
        picknick: q => sag('picknick', 'Für die Picknickdecke sind {m2} m² frei, {m} m von der Terrasse.', q),
        frueh: q =>
          q.h > 5 && sag('frueh', 'Zum Frühstück sind es {m} m, im Mai scheint dort rund {h} Stunden die Sonne.', q),
        bienen: q => sag('bienen', 'Die Bienen wohnen {m} m von der Terrasse, dort stören sie niemanden.', q),
        ziel: q => (spaet(q) ? sag('ziel', 'Der zweite Sitzplatz liegt {m} m von der Terrasse, abends noch rund {abend} Stunden in der Sonne.', q) : sag('ziel', 'Der zweite Sitzplatz liegt {m} m von der Terrasse: Man geht wirklich in den Garten.', q)), // prettier-ignore
      },
      ECKE = { feuerplatz: 'feuer', teich: 'wasser', kaffeetafel: 'tafel', grillabend: 'tafel', kerzentisch: 'tisch', rosenbogen: 'rosen', haengematte: 'matte', 'insel-apfel': 'obst', 'insel-beeren': 'obst', 'insel-nuss': 'obst', trockenmauer: 'wand', sueden: 'wand', abendbank: 'bank', picknick: 'picknick', fruehstueck: 'frueh', bienenplatz: 'bienen' }, // prettier-ignore
      M = raum.mitte,
      // the open middle has no single place: all of it
      mitte = F => {
        let [s, n] = [0, 0];
        for (let k = 0; k < R.n; k++) if (D.art[k] === M.nr) [s, n] = [s + (+F[k] || 0), n + 1];
        return n ? s / n : 0;
      };
    // what this plot itself says to the theme comes first: its soil, its rain, its measure (entwurf_vorlagen.js mal, ERDE)
    if (D.eignungEigen && D.eignungSatz) aus.push({ art: 'eigen', satz: D.eignungSatz });
    // then the piece the garden is about
    const STUECK = { selbstversorger: 'kueche', bauerngarten: 'kueche', naturgarten: 'wasser', japanisch: 'wasser', skandinavisch: 'haeuschen' }, // prettier-ignore
      // (and the large pond before the terrace, wherever there is one)
      stueck = (raum.wasser || {}).weiher ? 'wasser' : STUECK[K.id];
    if (stueck && an(raum[stueck])) SAG[stueck === 'haeuschen' ? 'haus' : stueck](an(raum[stueck]));
    if (M && M.nr && D.art) {
      const q = { m2: rund(M.m2), h: rund(mitte(L.sonne)) };
      // (whoever plays is seen from the terrace)
      if (K.id === 'familiengarten' && D.sicht && mitte(D.sicht) > 0.8) sag('mitte', 'Von der Terrasse aus ist die Spielwiese ganz zu sehen, {m2} m².', q); // prettier-ignore
      if (K.id === 'landhaus' && q.m2 > 90) sag('mitte', 'Der Rasen hat {m2} m², genug für breite Beete an beiden Seiten.', q); // prettier-ignore
      if (K.id === 'modern' && K.form === 'klar') sag('mitte', 'Terrasse, Rasen und Beete liegen in einer Linie mit dem Haus.'); // prettier-ignore
      if (K.id === 'kiesgarten' && q.h > 5) sag('mitte', 'Auf den Kies scheint im Mai rund {h} Stunden die Sonne, das mögen Gräser und Lavendel.', q); // prettier-ignore
    }
    if (K.ecken && K.ecken.length && !aus.length && ECKE[K.ecken[0][0]] && an(raum['ecke-' + K.ecken[0][0]])) SAG[ECKE[K.ecken[0][0]]](an(raum['ecke-' + K.ecken[0][0]])); // prettier-ignore
    // (a small garden has no room for the grove: the hammock alone)
    const matte = K.id === 'haengematte' && !aus.length && (D.moebel || []).find(q => q.was === 'haengematte');
    if (matte) SAG.matte({ ...an({ m: R.lok(matte.x, matte.y), name: 'Hängematte' }), allein: true });
    kern();
    for (const [id] of K.ecken || []) if (ECKE[id] && an(raum['ecke-' + id])) SAG[ECKE[id]](an(raum['ecke-' + id]));
    // (a large plot: the parts it is shared out in)
    const Z = ((D.ausbau || {}).zonen || []).map(z => T(z.name));
    if (Z.length > 1) sag('bereiche', 'Hier ist Platz für {namen} und {letzter}.', { namen: Z.slice(0, -1).join(', '), letzter: Z.at(-1) }); // prettier-ignore
    // … whatever else it has
    for (const [r, wie] of [['feuer', 'feuer'], ['wasser', 'wasser'], ['haeuschen', 'haus'], ['ziel', 'ziel'], ['kueche', 'kueche']]) if (an(raum[r]) && !raum[r].bank) SAG[wie](an(raum[r])); // prettier-ignore
    if (M && M.nr) sag('offen', M.art === 'rasen' ? 'In der Mitte bleiben {m2} m² Rasen frei.' : M.art === 'wiese' ? 'In der Mitte bleiben {m2} m² Wiese frei.' : 'In der Mitte bleiben {m2} m² Platz frei.', { m2: rund(M.m2) }); // prettier-ignore
    if (D.eignungSatz) aus.push({ art: 'linien', satz: D.eignungSatz });
    return aus.filter((q, i) => aus.findIndex(a => a.satz === q.satz) === i);
  }
  const satz = D => (saetze(D)[0] || { satz: '' }).satz;
  // first those that have a piece of their own to speak of, then the others: of what is told the least often, and not of what one of the two cards on either side tells already
  function verteile(L) {
    const A = L.map(saetze),
      wahl = [],
      mal = new Map(),
      nimm = (i, q) => {
        wahl[i] = q;
        mal.set(q.art, (mal.get(q.art) || 0) + 1);
      };
    A.forEach(([q], i) => q && q.kern && !(wahl[i - 1] && wahl[i - 1].art === q.art) && nimm(i, q));
    A.forEach((S, i) => {
      if (wahl[i] || !S.length) return;
      const nah = (q, d) => [d, -d].some(e => wahl[i + e] && wahl[i + e].art === q.art),
        wert = S.map((q, k) => k + 0.9 * (mal.get(q.art) || 0) + (nah(q, 1) ? 7 : nah(q, 2) ? 4 : 0));
      nimm(i, S[wert.indexOf(Math.min(...wert))]);
    });
    return A.map((_, i) => (wahl[i] ? wahl[i].satz : ''));
  }
  return { saetze, satz, verteile };
})();

// ===================== natur versorgung: how a device is installed, step by step (VSWERK, pure) =====================
// The words come with the device, the grips from here: a device type (vs/vs_strom.js …) names its parts with K.teil('Name') while it is built and says in
//   vs.phasen    [[name, short name, text of 60 – 430 characters] …]: two or three, phase 1 first – K.phase(1), K.phase(2) while it is built
//   vs.schritte  [{ ph, titel, was, achten, fehler, sicher?, werkzeug: […], material: […], leute?, minuten?, teile: ['Name' …], art?, fest? }] or a function (o, B) → that list
//                teile: the names of the parts this step sets, in this order; art, fest: 'setzen' | 'legen', 'schrauben' | 'klopfen' | null
// The general rest of a step (parts nobody named) goes in at the end of its phase. A device with grips of its own hands in vs.werk(W, K, S) instead – the
// tools are those of gbau/gb_werk_klein.js.
export const VSWERK = (() => {
  const vorn = [0, 1];
  function plan(W, K, S) {
    // v25-maschinen (werk), v25-fertigung (auf): a machine of the workshop brings its steps along too, in the same words
    const v = W.T0.vs || W.T0.werk || W.T0.auf;
    if (!v) return false;
    if (v.werk) {
      v.werk(W, K, S);
      return true;
    }
    const L = typeof v.schritte === 'function' ? v.schritte(W.o, W.B) : v.schritte;
    if (!L || !L.length) return false;
    const mitte = [0, W.o.d / 2, 0.02];
    L.forEach((s, i) => {
      const X = K.film(),
        T = W.leute(s.leute || 2),
        setzt = [];
      for (const n of s.teile || []) {
        const by = new Map();
        for (const p of W.nimm(n)) by.set(p.bg || '', [...(by.get(p.bg || '') || []), p]);
        let k = 0;
        for (const P of by.values()) {
          k++;
          setzt.push(
            W.teil(
              `t${i + 1}-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}${by.size > 1 ? '-' + k : ''}`,
              by.size > 1 ? `${n} ${k}` : n,
              P
            )
          );
        }
      }
      if (i === L.length - 1) {
        // what nobody named goes with the last step
        const rest = [...W.frei].map(j => Object.assign({}, W.B.parts[j], { von_: j }));
        W.frei.clear();
        if (rest.length) setzt.push(W.teil('rest', 'Kleinteile', rest));
      }
      if (setzt.length)
        K.serie(X, setzt, T, {
          art: s.art || 'setzen',
          fest: s.fest === undefined ? 'schrauben' : s.fest,
          n: vorn,
          an: t => {
            const m = K.mitte(K.huelleVon(t.p));
            return [m, m];
          },
          orte: t => [K.mitte(K.huelleVon(t.p))],
        });
      else X.mal(K.griff(T[0], s.art || (i ? 'schauen' : 'messen'), mitte, vorn, { dauer: 6 }));
      if (T[1] != null && !setzt.length) X.mal(K.griff(T[1], 'halten', mitte, [0.4, 1], { dauer: 5 }));
      W.schritt(
        'schritt' + (i + 1),
        s.ph || 0,
        S(s.titel, s.was, s.achten, s.fehler, s.sicher || '', s.werkzeug || [], s.material || []),
        {
          setzt,
          film: X,
          minuten: s.minuten || 30,
          nimmt: [],
        }
      );
    });
    return true;
  }
  // the names of the phases as gbau/gb_aufbau.js reads them (B.phasen)
  const phasen = v =>
    v.phasen ? Object.fromEntries(v.phasen.map((p, i) => [i + 1, ['schritt' + (i + 1), ...p]])) : null;
  return { plan, phasen };
})();
if (typeof window !== 'undefined') window.VSWERK = VSWERK;

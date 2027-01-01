// ===================== planer: what can be switched on and off, and for whom (FUNKTIONEN, pure) =====================
// One program, two websites (docs/planer/konten.md): the test site has everything, the public one only what Falko has released. A new function comes with a line here and with
// `FUNKTIONEN.hat('<id>')` where it begins; from then on it is his switch in the administration that decides, not a second version of the program.
//   stand   'test'    being tried out: on the test site only
//           'frei'    for everybody
//           'zusatz'  only for accounts that have it (given, bought, subscribed)
//           'aus'     nowhere: the emergency brake
//   probe   'alle' | 'einige'    on the test site: everybody (as a rule) or only the accounts that have it
// The list says how a function starts; what Falko has switched since stands in the database of the accounts (planer/konto/dienst/konten.js).
//   FUNKTIONEN.LISTE      [{ id, name, was, seit, stand, weg?: [selectors of what leads to it], tor?: ['GLOBAL.function' that is closed with it] }]
//   FUNKTIONEN.an({ seite: 'test' | 'offen', schalter: { id: { stand, probe } }, rechte: [ids] }) → [ids]     what one visitor has
//   FUNKTIONEN.hat(id)    in a page: does this visitor have it? A page without a service (GitHub, a test) goes by the list
export const FUNKTIONEN = (() => {
  const STAND = ['test', 'frei', 'zusatz', 'aus'],
    PROBE = ['alle', 'einige'];
  // (the names and the sentences are read by Falko, in the administration)
  const LISTE = [
    {
      id: 'konto',
      name: 'Konto',
      was: 'Mit E-Mail und Passwort anmelden, Gärten sichern und auf jedem Gerät weiter planen.',
      seit: '2026-12-31',
      stand: 'test',
    },
    {
      id: 'mappe',
      name: 'Gartenplan drucken',
      was: 'Die Mappe wie vom Gartenbüro: Plan im Maßstab, Bauplan, Bauzeitenplan, Pflanzen je Beet, Einkauf.',
      seit: '2026-12-30',
      stand: 'frei',
      weg: ['[data-akt="gartenplan"]'],
      tor: ['GGPAPIER.drucke'],
    },
    {
      id: 'abstecken',
      name: 'Pflöcke am Handy abhaken',
      was: 'Auf dem Blatt „Abstecken“ steht ein Code: Das Handy zeigt jeden Pflock mit seinen zwei Längen, zum Abhaken im Garten.',
      seit: '2026-12-31',
      stand: 'test',
    },
    {
      id: 'claude',
      name: 'Genau nachbauen mit Claude',
      was: 'Ein Ding in einem Bild antippen, und der Planer baut genau dieses nach, auch von hinten: Claude schreibt im Hintergrund die Bauanleitung. Auf der Testseite braucht dafür niemand einen eigenen Schlüssel: höchstens 12 Dinge je Tester und Tag, 600 im Monat zusammen, geschätzt 10 Cent je Ding. Das Bild geht an Anthropic.',
      seit: '2027-01-01',
      stand: 'test',
    },
  ];
  const da = id => LISTE.find(f => f.id === id);
  // how a function stands now: as switched, else as the list says
  const wie = (f, schalter = {}) => {
    const s = schalter[f.id] || {};
    return { stand: STAND.includes(s.stand) ? s.stand : f.stand, probe: PROBE.includes(s.probe) ? s.probe : 'alle' };
  };
  function an({ seite = 'offen', schalter, rechte = [] } = {}) {
    return LISTE.filter(f => {
      const { stand, probe } = wie(f, schalter);
      if (stand === 'aus') return false;
      if (rechte.includes(f.id)) return true;
      return seite === 'test' ? probe === 'alle' : stand === 'frei';
    }).map(f => f.id);
  }
  function hat(id) {
    const L = globalThis.SEITE_FUNKTIONEN;
    if (Array.isArray(L)) return L.includes(id);
    const f = da(id);
    return !!f && f.stand === 'frei';
  }
  return { LISTE, STAND, PROBE, da, wie, an, hat };
})();

// ===================== planer: the planning program's own store, garden by garden (RAUM) =====================
// The program keeps what one plans through SAVE (core/save.js) in the browser's small store (localStorage). Every garden has a room of its own there: the page sets
// window.PAV_RAUM = 'gp-' + id, and all names begin with gp-<id>-. The packet of the garden carries a copy of the room, word for word:
//   entwurf: { v: 1, stand: ms, lager: { '<name without pav- and room, gbau-v1>': '<the text as it lies there>', … } }
//   RAUM.vor(paket)           → { ok, neu, grund: '' | 'voll' | 'weg' }   before the program starts, without waiting: the packet's plan goes into the room if it is the newer one
//   RAUM.nach(id)             → entwurf | null (nothing there)            what lies in the room now; `stand` is a new one only when something is different
//   await RAUM.heim()         → how many. A garden left in a hurry: the browser ends a page before the shelf has written. What lies in the rooms and is newer goes onto the
//                               shelf now („Meine Gärten“ does that when it is shown, gaerten.js); the rooms stay
//   await RAUM.raeum(ausser)  → how many went. The small store holds about 5 MB for all pages of this address: the rooms of other gardens go, once the shelf (ablage.js) has
//                               what is in them. One that is open in another window stays, and one no garden belongs to stays for thirty days
//   RAUM.gilt(id)             the shelf's version is opened next, whatever the program still writes into the room until its page is gone (konto.js: „Neuen Stand laden“)
//   RAUM.vergiss([ids])       these rooms go, whatever is in them
//   RAUM.nie(name)            what never gets into a packet: keys to other services, and what belongs to this device and not to the garden (its graphics, its sound)
// Only names that begin with gp- are touched. Pure but for the store: RAUM.mach({ speicher, ablage, jetzt, schloss }) runs in node.
import { ABLAGE } from './ablage.js';
export const RAUM = (() => {
  const TAG = 864e5,
    RUHE = 60e3, // (somebody may just have come in)
    MARKE = 'gp-raum:', // gp-raum:<id> → { stand, zeichen (of what lay in it then), t (when it was last touched) }
    GEHEIM = /token|passw|secret|(^|-)key(-|$)|^(ki|ms|gh|netz)-/i,
    // (a garden goes from the phone to the computer: planer/konto. The phone's simple pictures stay where they are)
    GERAET = new Set(['tier', 'stufe-v1', 'einfach-v1', 'texlevel', 'cockpit-v1', 'sound', 'ton-v1', 'lock']),
    // what the program writes about itself, every few seconds (boot/haenger.js), and a photo it takes anew by itself
    LAUF = new Set(['puls', 'haenger', 'loadlog', 'modus-garten-v1']),
    nie = n => GEHEIM.test(n) || GERAET.has(n) || LAUF.has(n),
    erlaubt = n => /^[a-z0-9][\w.~-]{0,63}$/i.test(n) && !nie(n);
  const zeichen = L => ABLAGE.abdruck(JSON.stringify(Object.keys(L).sort().map(n => [n, L[n]]))); // prettier-ignore

  function mach({
    speicher = () => globalThis.localStorage,
    ablage = ABLAGE,
    jetzt = Date.now,
    schloss = globalThis.navigator && globalThis.navigator.locks,
  } = {}) {
    // (blocked cookies: asking for the store throws)
    const lager = () => {
      try {
        return speicher() || null;
      } catch (e) {
        return null;
      }
    };
    const namen = S => Array.from({ length: S.length }, (_, i) => S.key(i) || '');
    // what lies in a room, as [name, text]
    const drin = (S, id) => {
      const vorn = `gp-${id}-`;
      return namen(S)
        .filter(k => k.startsWith(vorn))
        .map(k => [k.slice(vorn.length), S.getItem(k)]);
    };
    function marke(S, id) {
      try {
        const m = JSON.parse(S.getItem(MARKE + id));
        return m && Number.isFinite(m.stand) ? m : null;
      } catch (e) {
        return null;
      }
    }
    const merke = (S, id, m) => S.setItem(MARKE + id, JSON.stringify({ ...m, t: jetzt() }));
    // as long as this page is open, others see that the room is in use
    const gehalten = new Set();
    function halte(id) {
      if (!schloss || gehalten.has(id)) return;
      gehalten.add(id);
      try {
        schloss.request(MARKE + id, { mode: 'shared' }, () => new Promise(() => {})).catch(() => {});
      } catch (e) {}
    }
    async function offene() {
      try {
        return new Set((await schloss.query()).held.map(l => l.name.slice(MARKE.length)));
      } catch (e) {
        return null; // nobody can say
      }
    }

    function vor({ id, entwurf: e }) {
      const S = lager();
      if (!S) return { ok: false, neu: false, grund: 'weg' };
      halte(id);
      const m = marke(S, id),
        stand = e && Number.isFinite(e.stand) ? e.stand : 1;
      if (!e || !e.lager || (m && stand <= m.stand)) {
        try {
          merke(S, id, { stand: 0, zeichen: '', ...m, alt: undefined });
        } catch (x) {}
        return { ok: true, neu: false, grund: '' };
      }
      const alt = drin(S, id).filter(([n]) => !nie(n)),
        neu = Object.entries(e.lager).filter(([n, t]) => erlaubt(n) && typeof t === 'string'),
        leg = L => L.forEach(([n, t]) => S.setItem(`gp-${id}-${n}`, t)),
        nimm = L => L.forEach(([n]) => S.removeItem(`gp-${id}-${n}`));
      nimm(alt);
      try {
        leg(neu);
        merke(S, id, { stand, zeichen: zeichen(Object.fromEntries(neu)) });
        return { ok: true, neu: true, grund: '' };
      } catch (x) {
        nimm(neu);
        leg(alt); // (it fitted a moment ago)
        return { ok: false, neu: false, grund: 'voll' };
      }
    }
    function nach(id) {
      const S = lager(),
        m = S && marke(S, id),
        L = S ? drin(S, id).filter(([n]) => erlaubt(n)).sort((a, b) => (a[0] < b[0] ? -1 : 1)) : [], // prettier-ignore
        o = Object.fromEntries(L),
        z = zeichen(o);
      if ((!L.length && !m) || (m && m.alt)) return null;
      if (m && m.zeichen === z) return { v: 1, stand: m.stand, lager: o };
      const stand = Math.max(jetzt(), (m ? m.stand : 0) + 1);
      try {
        merke(S, id, { stand, zeichen: z });
      } catch (e) {}
      return { v: 1, stand, lager: o };
    }
    const alle = S => namen(S).filter(k => k.startsWith(MARKE)).map(k => k.slice(MARKE.length)); // prettier-ignore
    // what lies in the room and is newer than the shelf's goes onto the shelf → 'da': it was there already | 'neu' | '' (no such garden, or it could not be written)
    async function bringe(id) {
      const p = await ablage.lies(id),
        e = p && nach(id);
      if (!p) return '';
      if (!e || (p.entwurf && p.entwurf.stand >= e.stand)) return 'da';
      return (await ablage.schreib({ ...p, entwurf: e })).ok ? 'neu' : '';
    }
    async function heim() {
      const S = lager();
      let n = 0;
      for (const id of S ? alle(S) : []) if ((await bringe(id)) === 'neu') n++;
      return n;
    }
    async function raeum(ausser = '') {
      const S = lager();
      if (!S || (await ablage.zustand()).art !== 'browser') return 0;
      const fest = new Set((await ablage.liste()).filter(k => !k.nurHier).map(k => k.id));
      let n = 0;
      for (const id of alle(S)) {
        const auf = await offene(),
          m = marke(S, id) || { stand: 0, t: 0 },
          still = jetzt() - (m.t || 0);
        if (id === ausser || (auf && auf.has(id)) || still < (auf ? RUHE : TAG)) continue;
        if (fest.has(id)) {
          if (!(await bringe(id))) continue;
        } else if (still < 30 * TAG) continue;
        for (const [k] of drin(S, id))
          if (!GEHEIM.test(k) && !(fest.has(id) && GERAET.has(k))) S.removeItem(`gp-${id}-${k}`);
        S.removeItem(MARKE + id);
        n++;
      }
      return n;
    }
    function gilt(id) {
      const S = lager();
      try {
        if (S) merke(S, id, { stand: 0, zeichen: '', alt: true });
      } catch (e) {}
    }
    function vergiss(ids) {
      const S = lager();
      if (!S) return;
      for (const id of ids) {
        for (const [k] of drin(S, id)) S.removeItem(`gp-${id}-${k}`);
        S.removeItem(MARKE + id);
      }
    }
    return { vor, nach, heim, raeum, gilt, vergiss };
  }
  return { mach, nie, erlaubt, ...mach() };
})();

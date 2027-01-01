// ===================== planer: a click where nothing is marked (TIPPEN) =====================
// „Das habe ich gefunden“ (funde.js) misses a tree now and then. Whoever sees it on the photo clicks on it and it stands there: no tool has to be chosen first. Under the mouse a crown that is
// not marked shows its rim, so that one knows before. Where the photo shows no crown, a small choice asks what stands there; the next click anywhere, or Esc, and it is gone.
//   TIPPEN.baue(karte, { krone(p, known) → { typ, x, y, krone … } | null, darf(p), arten: [[id, name, drawing]], setze(thing), waehle(id, p), neu() }) → T       p: a place in metres
//     known: only crowns the search has come across (fast enough for a moving pointer); else the photo is looked at once more.   waehle: what was chosen in „Was steht hier?“
//     T.schwebe(p | null) → true: what is under the pointer has changed     T.unter → the crown a click would set there | null
//     T.klick(p, holds) → true: used up. holds: something is chosen, and a click beside it only lets go of it
//     T.doppelt() → true: the two clicks of a double click meant the map, what the first of them did is undone (zurueck())
//     T.male(lage) puts the choice beside its place     T.ort → that place | null     T.zu() → true: it was open     T.taste(event) → true: used up
import { T } from '../grund_text.js';
export const TIPPEN = (() => {
  const ZEIT = 600, // ms: two clicks within them are one double click
    RUND = 12; // pixels between the place and the choice
  function baue(karte, { krone, darf, arten, setze, waehle, zurueck, neu }) {
    let unter = null,
      ort = null,
      blase = null,
      eben = null; // what the last click did, and when
    function zu() {
      if (!blase) return false;
      blase.remove();
      blase = ort = null;
      return true;
    }
    function frage(p) {
      const titel = T('Was steht hier?'),
        b = document.createElement('b'),
        kopf = document.createElement('p'),
        reihe = document.createElement('div');
      b.textContent = titel;
      kopf.append(b);
      for (const [id, name, bildchen] of arten) {
        const k = document.createElement('button');
        k.type = 'button';
        k.dataset.was = id;
        k.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${bildchen}</svg>`;
        k.append(T(name));
        k.onclick = () => (zu(), waehle(id, p));
        reihe.append(k);
      }
      blase = document.createElement('div');
      blase.className = 'gp-tw gp-fu-was'; // (the looks of the choice beside a door: karte/tueren.js)
      blase.setAttribute('role', 'group');
      blase.setAttribute('aria-label', titel);
      blase.append(kopf, reihe);
      karte.el.append(blase);
      ort = p;
    }
    return {
      schwebe(p) {
        const k = p && !blase && darf(p) ? krone(p, true) : null,
          gleich = k && unter && k.x === unter.x && k.y === unter.y;
        if (gleich || (!k && !unter)) return false;
        unter = k;
        return true;
      },
      get unter() {
        return unter;
      },
      get ort() {
        return ort;
      },
      klick(p, haelt) {
        const offen = zu(),
          k = darf(p) ? krone(p, false) : null;
        unter = null;
        eben = null;
        if (k) {
          eben = { wann: performance.now(), gesetzt: true };
          setze(k);
          return true;
        }
        if (offen) return (neu(), true);
        if (haelt || !darf(p)) return false;
        frage(p);
        eben = { wann: performance.now() };
        neu();
        return true;
      },
      doppelt() {
        const e = eben;
        eben = null;
        if (!e || performance.now() - e.wann > ZEIT) return false;
        zu();
        if (e.gesetzt) zurueck();
        neu();
        return true;
      },
      // above its place if there is room, else below it, and never beyond the map's rim
      male(L) {
        if (!blase) return;
        const [x, y] = L.auf(...ort),
          [w, h] = [blase.offsetWidth, blase.offsetHeight],
          rein = (v, g) => Math.round(Math.max(8, Math.min(g - 8, v))),
          oben = y - RUND - h;
        blase.style.transform = `translate(${rein(x - w / 2, karte.el.clientWidth - w)}px,${rein(oben > 8 ? oben : y + RUND, karte.el.clientHeight - h)}px)`;
      },
      zu,
      taste: e => e.key === 'Escape' && zu() && (neu(), true),
    };
  }
  return { baue };
})();

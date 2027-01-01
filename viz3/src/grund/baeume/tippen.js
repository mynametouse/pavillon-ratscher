// ===================== planer: a click where nothing is marked (TIPPEN) =====================
// „Das habe ich gefunden“ (funde.js) misses a tree now and then. Whoever sees it on the photo clicks on it and it stands there: no tool has to be chosen first. Where the photo shows no tree, a
// small choice asks what stands there; the next click anywhere, or Esc, and it is gone.
//   TIPPEN.baue(karte, { krone(p) → { typ, x, y, krone … } | null, darf(p), arten: [[id, name, drawing]], setze(thing), waehle(id, p), zurueck(), neu() }) → Z       p: a place in metres
//     krone: the tree one sees there     darf: does that place belong to the plot     waehle: what was chosen in „Was steht hier?“     zurueck: what setze() did is undone
//     Z.klick(p, holds) → true: used up. holds: something is chosen, and a click beside it, where no tree is, only lets go of it
//     Z.doppelt() → true: the two clicks of a double click meant the map, what the first of them did is undone
//     Z.male(lage) puts the choice beside its place     Z.ort → that place | null     Z.zu() → true: it was open     Z.taste(event) → true: used up
import { T } from '../grund_text.js';
export const TIPPEN = (() => {
  const ZEIT = 600, // ms: two clicks within them are one double click
    RUND = 12; // pixels between the place and the choice
  function baue(karte, { krone, darf, arten, setze, waehle, zurueck, neu }) {
    let ort = null,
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
      get ort() {
        return ort;
      },
      klick(p, haelt) {
        const offen = zu(),
          k = krone(p);
        eben = { wann: performance.now(), gesetzt: !!k };
        if (k) setze(k);
        // (the choice stood open: a click beside it closes it, and nothing else)
        else if (offen) neu();
        else if (haelt || !darf(p)) return false;
        else (frage(p), neu());
        return true;
      },
      doppelt() {
        const e = eben;
        eben = null;
        if (!e || performance.now() - e.wann > ZEIT) return false;
        if (e.gesetzt) zurueck();
        if (zu() || e.gesetzt) neu();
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
